# CLAUDE.md — Snake Game

## Project overview

A small, simple and straightforward browser game: classic Snake with a leaderboard saved in the browser's `localStorage`. The player steers a snake around a grid, eats food to grow, and loses when the snake hits a wall or itself. Built as part of Sprint 1 of the "Building with AI" course.

**Theme: "Berlin Challenge"** — a Berlin version for the user's shared flat (WG). Dark Berlin-night look with U-Bahn yellow and red accents; the snake is a U-Bahn train (a locomotive at the front, wagons behind) that picks up passengers waiting at U-Bahn stations (a passenger emoji with a small blue "U" sign; real Berlin station names, the HUD shows the next stop). The score counts passengers. No food. All UI text is in German with a little Berlin slang ("Jeil!", "Da geht noch wat"). Fonts: Archivo Black (headings) and Inter (Google Fonts).

**Looks (dark / light / sunset):** a small switch in the header with three buttons (🌙 dark Berlin night, ☀️ light "Berlin by day", 🌇 sunset) picks the look. Sunset mode shows a purple-to-orange evening sky with purple clouds (lit pink from below) over a dark Berlin skyline with the Fernsehturm — on the page background (CSS gradients + inline SVG in `style.css`) and on the game board (painted once into an offscreen canvas by `drawSunsetSky()` in `game.js`). The choice is saved in `localStorage` under `snake-theme`; without a saved choice the system setting (`prefers-color-scheme`) picks dark or light. Page colors are CSS variables overridden by `:root[data-theme='light']` / `:root[data-theme='sunset']` in `style.css`; canvas colors are in `THEME_COLORS` in `game.js`. A small inline script in `index.html` sets the theme before the page paints.

Keep it simple: no extra features beyond what is described here unless asked.

## Tech stack

- Plain HTML, CSS and JavaScript — no framework, no build step, no dependencies
- Rendering with the HTML `<canvas>` element
- Leaderboard stored in `localStorage`

## Project structure

```
snake-game/
├── CLAUDE.md      # This file
├── README.md      # Short description and how to play
├── index.html     # Page markup, canvas and leaderboard
├── style.css      # Layout and styling
├── preview.png    # Link preview image (og:image) for sharing
└── game.js        # Game logic: loop, input, collision, scoring, leaderboard, rendering
```

## How to run

Open `index.html` directly in a browser, or serve the folder locally:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Hosting

Published with GitHub Pages from the `main` branch: https://tilllo25.github.io/snake-game/ — every merge into `main` goes live after about a minute. Keep all paths relative. If the look changes a lot, regenerate `preview.png` (1200 × 630 screenshot of the page).

## Game rules

- Grid of 20 × 20 cells; the snake starts with 3 segments in the middle, moving right
- Controls: arrow keys and WASD; Space pauses and resumes
- Phones/tablets (`pointer: coarse`): swipe on the board or tap the on-screen arrow pad; Pause/Weiter and "Neue Runde" buttons replace Space and Enter. Touch hints replace keyboard hints in the texts
- The snake cannot reverse directly into itself (e.g. pressing Left while moving Right is ignored)
- Eating food adds 1 segment and 1 point; new food never spawns on the snake
- Game over on hitting a wall or the snake's own body
- Speed increases slightly every 5 points
- Bonus groups: after picking up a passenger there is a 35% chance that a group appears (2, 3 or 4 people, drawn as several small passenger emojis because family emojis render grey on macOS). It is worth as many points as people and adds as many wagons, but leaves after a few seconds (7 s / 6 s / 5 s); a countdown ring shows the time left. Bigger groups are rarer
- After game over: show the score and "Press Enter to restart"

## Leaderboard

- Shows the top 10 scores, highest first, next to or below the game
- Each entry: player name, score and date
- After every game, the player can enter a name (max 12 characters, default "Player") and save the score, or skip; only the top 10 are kept
- After game over, show a congratulations message if the score beats the best score on the leaderboard (new record), otherwise a "Keep trying!" message
- Stored in `localStorage` under the key `snake-leaderboard` as a JSON array
- Handle missing or corrupted data safely (fall back to an empty leaderboard)
- A "Clear leaderboard" button resets it after a confirmation

## Coding conventions

- Modern JavaScript (ES6+): `const`/`let`, arrow functions, no `var`
- Keep game state in one object (snake, direction, food, score, status) and separate updating state from drawing
- Use a fixed-step game loop, not one move per keypress
- Constants (grid size, cell size, speeds, colors) at the top of `game.js`
- Descriptive names, small functions, comments only where the logic is not obvious

## Testing

There are no automated tests. After each change, open the game in the browser and check:

- The snake moves and turns correctly, including the no-reverse rule
- Eating food grows the snake and updates the score
- Wall and self collisions end the game
- Pause and restart work
- Leaderboard entries are saved, sorted, limited to 10 and still there after reloading the page

## Git workflow

- This project gets its own git repository, separate from the private parent `Sprint 1` repo (the parent repo ignores `snake-game/`)
- Start every new feature on its own branch: `feature/<name>` — never commit directly to `main`
- Write short, clear commit messages describing what changed
- Push the feature branch to GitHub; do not merge into `main` — the user merges manually on GitHub
- Exception: the `/ship-feature` command (`.claude/commands/ship-feature.md`) may squash-merge via `gh pr merge`, but only after the user's explicit OK in that command's review step
