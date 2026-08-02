(function(){
  // ---------- background motes ----------
  const motesWrap = document.getElementById('motes');
  for(let i=0;i<26;i++){
    const m=document.createElement('div');
    m.className='mote';
    m.style.left=Math.random()*100+'%';
    m.style.top=(Math.random()*80)+'%';
    m.style.animationDelay=(Math.random()*5)+'s';
    motesWrap.appendChild(m);
  }

  // ---------- state ----------
  const state = {
    op: 'add',
    diff: 'medium',
    a:0, b:0, answer:0, opSymbol:'+',
    score:0, total:0, streak:0, best:0, level:0,
    health:3,
    timerEnabled:false, timeLeft:15, timerId:null,
    soundOn:true,
    solved:false
  };

  const MAX_HEALTH = 3;

  const RANGES = { easy:5, medium:10, hard:15 };
  const XP_TO_LEVEL = 5;
  const LOOT = ['💎','🟢','🟡','🍎','🧪','⚡','🪶','🔥','🦴'];

  // ---------- elements ----------
  const opRow = document.getElementById('opRow');
  const diffRow = document.getElementById('diffRow');
  const generateBtn = document.getElementById('generateBtn');
  const problemDisplay = document.getElementById('problemDisplay');
  const answerInput = document.getElementById('answerInput');
  const checkBtn = document.getElementById('checkBtn');
  const hintBtn = document.getElementById('hintBtn');
  const hintText = document.getElementById('hintText');
  const feedback = document.getElementById('feedback');
  const timerToggle = document.getElementById('timerToggle');
  const soundToggle = document.getElementById('soundToggle');
  const timerBarWrap = document.getElementById('timerBarWrap');
  const timerBar = document.getElementById('timerBar');
  const scoreStat = document.getElementById('scoreStat');
  const streakStat = document.getElementById('streakStat');
  const bestStat = document.getElementById('bestStat');
  const missionStat = document.getElementById('missionStat');
  const xpFill = document.getElementById('xpFill');
  const xpLevel = document.getElementById('xpLevel');
  const inventoryGrid = document.getElementById('inventoryGrid');
  const inventorySlots = Array.from(inventoryGrid.querySelectorAll('.inventory-slot'));
  const heartEls = Array.from(document.querySelectorAll('#heartsRow .heart'));
  const respawnBtn = document.getElementById('respawnBtn');

  // defaults
  opRow.querySelector('[data-op="add"]').classList.add('active');
  diffRow.querySelector('[data-diff="medium"]').classList.add('active');

  // ---------- operator / difficulty selection ----------
  opRow.addEventListener('click', (e)=>{
    const btn = e.target.closest('.chip');
    if(!btn) return;
    opRow.querySelectorAll('.chip').forEach(c=>c.classList.remove('active'));
    btn.classList.add('active');
    state.op = btn.dataset.op;
  });

  diffRow.addEventListener('click', (e)=>{
    const btn = e.target.closest('.chip');
    if(!btn) return;
    diffRow.querySelectorAll('.chip').forEach(c=>c.classList.remove('active'));
    btn.classList.add('active');
    state.diff = btn.dataset.diff;
  });

  timerToggle.addEventListener('change', ()=>{ state.timerEnabled = timerToggle.checked; });
  soundToggle.addEventListener('change', ()=>{ state.soundOn = soundToggle.checked; });

  // ---------- background music ----------
  const musicToggle = document.getElementById('musicToggle');
  const bgMusic = document.getElementById('bgMusic');
  bgMusic.volume = 0.35;
  musicToggle.addEventListener('change', ()=>{
    if(musicToggle.checked){
      bgMusic.play().catch(()=>{
        // Autoplay was blocked; uncheck so the UI reflects reality
        musicToggle.checked = false;
      });
    } else {
      bgMusic.pause();
    }
  });

  // ---------- chiptune sound (WebAudio, no external files) ----------
  let audioCtx;
  function beep(freq, dur, type){
    if(!state.soundOn) return;
    try{
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(); osc.stop(audioCtx.currentTime + dur);
    }catch(e){/* audio unsupported, ignore */}
  }
  const correctSound = document.getElementById('correctSound');
  const wrongSound = document.getElementById('wrongSound');
  function playCorrect(){
    if(!state.soundOn) return;
    correctSound.currentTime = 0;
    correctSound.play().catch(()=>{});
  }
  function playWrong(){
    if(!state.soundOn) return;
    wrongSound.currentTime = 0;
    wrongSound.play().catch(()=>{});
  }
  function playLevelUp(){
    [523,659,784,1047].forEach((f,i)=> setTimeout(()=>beep(f,0.14,'square'), i*90));
  }

  // ---------- button click sound (delegated, covers every button) ----------
  const clickSound = document.getElementById('clickSound');
  document.addEventListener('click', (e)=>{
    if(!state.soundOn) return;
    if(e.target.closest('button')){
      clickSound.currentTime = 0;
      clickSound.play().catch(()=>{});
    }
  });

  // ---------- health / hearts ----------
  function renderHearts(animateIndex, animateClass){
    heartEls.forEach((el, i)=>{
      el.classList.toggle('lost', i >= state.health);
      if(i === animateIndex && animateClass){
        el.classList.remove('losing','gaining');
        void el.offsetWidth;
        el.classList.add(animateClass);
      }
    });
  }

  function loseHeart(){
    const lostIndex = state.health - 1;
    state.health = Math.max(0, state.health - 1);
    renderHearts(lostIndex, 'losing');
    if(state.health <= 0){
      gameOver();
    }
  }

  function gainHeart(){
    if(state.health >= MAX_HEALTH) return;
    const gainedIndex = state.health;
    state.health += 1;
    renderHearts(gainedIndex, 'gaining');
  }

  function gameOver(){
    stopTimer();
    answerInput.disabled = true;
    checkBtn.disabled = true;
    hintBtn.disabled = true;
    generateBtn.disabled = true;
    respawnBtn.style.display = 'inline-block';
    problemDisplay.innerHTML = '<span class="placeholder">💀 GAME OVER — Respawn to keep mining!</span>';

    // Full reset of current progress (combo, XP bar, level) — best combo and totals are kept
    state.streak = 0;
    state.level = 0;
    xpFill.style.width = '0%';
    xpLevel.textContent = 'Lv 0';
    updateStats();
  }

  respawnBtn.addEventListener('click', ()=>{
    state.health = MAX_HEALTH;
    renderHearts();
    respawnBtn.style.display = 'none';
    generateBtn.disabled = false;
    feedback.className = 'feedback';
    feedback.textContent = '';
    problemDisplay.innerHTML = '<span class="placeholder">Mine a block to get your first problem!</span>';
  });

  // ---------- problem generation ----------
  function randInt(max){ return Math.floor(Math.random()*(max+1)); }

  function generateProblem(){
    if(state.health <= 0) return;
    stopTimer();
    const max = RANGES[state.diff];
    let op = state.op;
    if(op === 'random'){
      const ops = ['add','sub','mul','div'];
      op = ops[randInt(3)];
    }
    let a,b,answer,symbol;

    if(op === 'add'){
      a = randInt(max); b = randInt(max); answer = a+b; symbol='+';
    } else if(op === 'sub'){
      a = randInt(max); b = randInt(max);
      if(b>a){ const t=a; a=b; b=t; }
      answer = a-b; symbol='−';
    } else if(op === 'mul'){
      a = randInt(max); b = randInt(max); answer = a*b; symbol='×';
    } else { // division, ensure whole number result, divisor != 0
      const divisor = 1 + randInt(Math.max(1,Math.min(max,10)-1)); // 1..max(<=10)
      const quotient = randInt(max);
      const dividend = divisor*quotient;
      a = dividend; b = divisor; answer = quotient; symbol='÷';
    }

    state.a=a; state.b=b; state.answer=answer; state.opSymbol=symbol; state.solved=false;

    problemDisplay.innerHTML = `<span>${a}</span><span>${symbol}</span><span>${b}</span><span>=</span><span style="color:#6b4a24">?</span>`;
    answerInput.disabled = false;
    answerInput.value = '';
    answerInput.focus();
    checkBtn.disabled = false;
    hintBtn.disabled = false;
    hintText.textContent = '';
    feedback.className = 'feedback';
    feedback.textContent = '';

    if(state.timerEnabled){
      startTimer();
    } else {
      timerBarWrap.classList.remove('show');
    }
  }

  // ---------- timer ----------
  function startTimer(){
    state.timeLeft = 15;
    timerBarWrap.classList.add('show');
    timerBar.style.transition = 'none';
    timerBar.style.width = '100%';
    requestAnimationFrame(()=>{ timerBar.style.transition='width 1s linear'; });
    clearInterval(state.timerId);
    state.timerId = setInterval(()=>{
      state.timeLeft -= 1;
      const pct = Math.max(0, (state.timeLeft/15)*100);
      timerBar.style.width = pct+'%';
      if(state.timeLeft <= 0){
        clearInterval(state.timerId);
        if(!state.solved){ timeUp(); }
      }
    },1000);
  }
  function stopTimer(){ clearInterval(state.timerId); timerBarWrap.classList.remove('show'); }

  function timeUp(){
    state.solved = true;
    answerInput.disabled = true;
    checkBtn.disabled = true;
    hintBtn.disabled = true;
    registerResult(false, true);
  }

  // ---------- checking answers ----------
  checkBtn.addEventListener('click', submitAnswer);
  answerInput.addEventListener('keydown', (e)=>{ if(e.key==='Enter') submitAnswer(); });

  function submitAnswer(){
    if(state.solved) return;
    if(answerInput.value === '' ){
      feedback.className = 'feedback show bad';
      feedback.textContent = 'Type a number first!';
      return;
    }
    const userVal = Number(answerInput.value);
    const correct = userVal === state.answer;
    state.solved = true;
    stopTimer();
    answerInput.disabled = true;
    checkBtn.disabled = true;
    hintBtn.disabled = true;
    registerResult(correct, false);
  }

  function registerResult(correct, timedOut){
    state.total += 1;
    if(correct){
      state.score += 1;
      state.streak += 1;
      state.best = Math.max(state.best, state.streak);
      feedback.className = 'feedback show good';
      feedback.textContent = 'CORRECT! ⛏️';
      playCorrect();
      launchConfetti();
      growXp();
    } else {
      feedback.className = 'feedback show bad';
      feedback.textContent = timedOut
        ? `Time's up! Answer: ${state.answer}`
        : `Wrong, try again. (Answer: ${state.answer})`;
      playWrong();
      shakeCard();
      loseHeart();
    }
    updateStats();
  }

  function updateStats(){
    scoreStat.textContent = `${state.score}/${state.total}`;
    streakStat.textContent = state.streak;
    bestStat.textContent = state.best;
    missionStat.textContent = state.level;
  }

  function shakeCard(){
    const card = document.querySelector('.problem-card');
    card.animate([
      {transform:'translateX(0)'},{transform:'translateX(-6px)'},
      {transform:'translateX(6px)'},{transform:'translateX(-4px)'},
      {transform:'translateX(4px)'},{transform:'translateX(0)'}
    ], {duration:320, easing:'ease-in-out'});
  }

  // ---------- hint ----------
  hintBtn.addEventListener('click', ()=>{
    const op = state.opSymbol;
    let msg = '';
    if(op==='+') msg = `Try counting up from ${Math.max(state.a,state.b)}.`;
    else if(op==='−') msg = `Try counting back from ${state.a}, ${state.b} times.`;
    else if(op==='×') msg = `Think of it as ${state.a} added together ${state.b} times.`;
    else msg = `Think: how many times does ${state.b} fit into ${state.a}?`;
    hintText.textContent = '📖 ' + msg;
    hintBtn.disabled = true;
  });

  // ---------- XP bar + inventory (level-up system) ----------
  function growXp(){
    const progress = state.streak % XP_TO_LEVEL === 0 ? XP_TO_LEVEL : state.streak % XP_TO_LEVEL;
    const pct = (progress / XP_TO_LEVEL) * 100;
    xpFill.style.width = pct + '%';

    if(state.streak > 0 && state.streak % XP_TO_LEVEL === 0){
      setTimeout(()=>{
        state.level += 1;
        xpLevel.textContent = 'Lv ' + state.level;
        xpFill.classList.add('leveling');
        playLevelUp();
        launchConfetti(true);
        fillInventorySlot();
        gainHeart();
        updateStats();
        setTimeout(()=>{
          xpFill.classList.remove('leveling');
          xpFill.style.width = '0%';
        }, 500);
      }, 300);
    }
  }
  function fillInventorySlot(){
    const idx = (state.level - 1) % inventorySlots.length;
    const slot = inventorySlots[idx];
    slot.textContent = LOOT[randInt(LOOT.length-1)];
    slot.classList.remove('filled');
    void slot.offsetWidth; // restart animation
    slot.classList.add('filled');
  }

  // ---------- confetti (block-particle burst) ----------
  const confettiColors = ['#4DE8E8','#3ED65D','#FFD700','#B8823E','#E03C3C'];
  function launchConfetti(big){
    const count = big ? 34 : 14;
    for(let i=0;i<count;i++){
      const el = document.createElement('div');
      el.className = 'confetti-piece';
      el.style.left = (40 + Math.random()*20) + '%';
      el.style.background = confettiColors[randInt(confettiColors.length-1)];
      el.style.animationDuration = (1.6 + Math.random()*1.2) + 's';
      el.style.opacity = String(0.7 + Math.random()*0.3);
      document.body.appendChild(el);
      setTimeout(()=>el.remove(), 3000);
    }
  }

  // ---------- generate button ----------
  generateBtn.addEventListener('click', generateProblem);

})();
