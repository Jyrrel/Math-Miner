# Math Miner ⛏️

A Minecraft-themed math practice game for kids, built for the browser. Pick a math operation, pick a difficulty "world," mine blocks by solving problems, and level up your inventory. No installation, no accounts, no backend — just open `index.html`.

## Features

- **Choose your tool (operation):** Addition, Subtraction, Multiplication, Division, or Random (mixes all four).
- **Choose your world (difficulty):**
  - 🌳 Overworld — numbers 0–5
  - 🔥 Nether — numbers 0–10
  - 🌌 The End — numbers 0–15
- **Hearts / lives:** start with 3 hearts. A wrong answer (or a timeout in speedrun mode) costs a heart; 3 wrong answers ends the game.
- **Combo & leveling:** every 5 correct answers in a row levels you up, fills an inventory slot with loot, and heals a heart.
- **Speedrun mode:** optional 15-second timer per problem for an extra challenge.
- **Hints:** an "Ask Villager" button gives a hint for the current problem (usable once per problem).
- **Sound & music toggles:** click, correct/wrong answer sound effects, and looping background music — all independently switchable.
- **Stats panel:** tracks blocks mined, current combo, best combo, and levels reached.

## Getting Started

1. Unzip the project (keep all files together — the audio and image files are required).
2. Open `index.html` in a browser.
3. Pick a tool and a world, then tap **"⛏️ MINE A NEW BLOCK"** to get your first problem.

## How to Play

1. Choose an operation (or Random) and a difficulty world.
2. Optionally turn on Speedrun mode (15s per problem), and toggle sound/music to taste.
3. Tap **MINE A NEW BLOCK** to generate a problem.
4. Type your answer and tap **CHECK** (or use **ASK VILLAGER** for a hint first).
5. Correct answers build your combo, fill inventory slots, and level you up every 5 in a row.
6. Wrong answers (or running out of time) cost a heart. Lose all 3 hearts and it's game over — tap **RESPAWN** to try again.

## Project Structure

```
├── index.html            # Page structure and UI
├── styles.css             # Minecraft-inspired pixel-art styling
├── script.js               # Game logic (problems, scoring, hearts, XP, audio)
├── heart.png              # Heart icon (health display)
├── click.mp3                # UI click sound
├── correct-answer.mp3       # Correct-answer sound
├── wrong-answer.mp3          # Wrong-answer sound
└── background-music.mp3       # Looping background music
```

## Notes

- All progress (score, combo, level, hearts) lives in memory only — refreshing the page starts a new game.
- Designed to work well on phones and tablets as well as desktop.
- No frameworks or build tools — plain HTML, CSS, and vanilla JavaScript. Fonts (Press Start 2P, VT323) are loaded from Google Fonts.
