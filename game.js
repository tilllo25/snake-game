// --- Settings ---
const GRID_SIZE = 20;
const CELL_SIZE = 20;
const START_SPEED_MS = 150;
const SPEED_STEP_MS = 10;
const MIN_SPEED_MS = 60;
const POINTS_PER_SPEEDUP = 5;
const LEADERBOARD_KEY = 'snake-leaderboard';
const LEADERBOARD_SIZE = 10;
const DEFAULT_NAME = 'Player';

const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const KEY_TO_DIRECTION = {
  ArrowUp: 'up', w: 'up', W: 'up',
  ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right',
};

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const messageEl = document.getElementById('message');
const saveForm = document.getElementById('save-form');
const nameInput = document.getElementById('player-name');
const skipButton = document.getElementById('skip-button');
const leaderboardEl = document.getElementById('leaderboard');
const leaderboardEmptyEl = document.getElementById('leaderboard-empty');
const clearButton = document.getElementById('clear-button');

let state;
let timerId = null;

// --- State ---
function createInitialState() {
  const mid = Math.floor(GRID_SIZE / 2);
  const snake = [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];
  return {
    snake,
    direction: DIRECTIONS.right,
    nextDirection: DIRECTIONS.right,
    food: randomFreeCell(snake),
    score: 0,
    status: 'ready', // ready | running | paused | over
  };
}

function randomFreeCell(snake) {
  const free = [];
  for (let x = 0; x < GRID_SIZE; x++) {
    for (let y = 0; y < GRID_SIZE; y++) {
      if (!snake.some((part) => part.x === x && part.y === y)) free.push({ x, y });
    }
  }
  return free[Math.floor(Math.random() * free.length)];
}

function currentSpeed() {
  const speedups = Math.floor(state.score / POINTS_PER_SPEEDUP);
  return Math.max(MIN_SPEED_MS, START_SPEED_MS - speedups * SPEED_STEP_MS);
}

// --- Game loop ---
function step() {
  state.direction = state.nextDirection;
  const head = state.snake[0];
  const newHead = { x: head.x + state.direction.x, y: head.y + state.direction.y };

  const willEat = newHead.x === state.food.x && newHead.y === state.food.y;
  // The tail moves away this step unless we eat, so it doesn't count as a collision
  const body = willEat ? state.snake : state.snake.slice(0, -1);

  const hitWall = newHead.x < 0 || newHead.y < 0 || newHead.x >= GRID_SIZE || newHead.y >= GRID_SIZE;
  const hitSelf = body.some((part) => part.x === newHead.x && part.y === newHead.y);
  if (hitWall || hitSelf) {
    gameOver();
    return;
  }

  state.snake = [newHead, ...body];

  if (willEat) {
    state.score += 1;
    state.food = randomFreeCell(state.snake);
    restartTimer(); // speed may have changed
  }

  draw();
}

function startTimer() {
  timerId = setInterval(step, currentSpeed());
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
}

function restartTimer() {
  stopTimer();
  startTimer();
}

function gameOver() {
  stopTimer();
  state.status = 'over';

  const best = bestScore();
  const isNewRecord = state.score > 0 && state.score > best;
  messageEl.textContent = isNewRecord
    ? `Congratulations, new record: ${state.score} points! Enter your name to save it.`
    : `Game over! Score: ${state.score}. Keep trying${best > 0 ? `, the record is ${best}` : ''}! Enter your name to save your score.`;

  saveForm.hidden = false;
  nameInput.focus();
  draw();
}

function resetGame() {
  stopTimer();
  saveForm.hidden = true;
  state = createInitialState();
  messageEl.textContent = 'Use arrow keys or WASD to start. Space pauses.';
  draw();
}

// --- Input ---
function handleKey(event) {
  // Let the player type their name without steering or restarting the game
  if (event.target === nameInput) return;

  const dirName = KEY_TO_DIRECTION[event.key];

  if (dirName) {
    event.preventDefault();
    if (state.status === 'over' || state.status === 'paused') return;

    const newDir = DIRECTIONS[dirName];
    const isReverse = newDir.x === -state.direction.x && newDir.y === -state.direction.y;
    if (!isReverse) state.nextDirection = newDir;

    if (state.status === 'ready') {
      state.status = 'running';
      messageEl.textContent = '';
      startTimer();
    }
    return;
  }

  if (event.key === ' ') {
    event.preventDefault();
    if (state.status === 'running') {
      state.status = 'paused';
      stopTimer();
      messageEl.textContent = 'Paused. Press Space to continue.';
    } else if (state.status === 'paused') {
      state.status = 'running';
      messageEl.textContent = '';
      startTimer();
    }
    return;
  }

  if (event.key === 'Enter' && state.status === 'over') {
    resetGame();
  }
}

// --- Leaderboard ---
function loadLeaderboard() {
  try {
    const data = JSON.parse(localStorage.getItem(LEADERBOARD_KEY));
    if (!Array.isArray(data)) return [];
    return data.filter((entry) => typeof entry?.name === 'string' && Number.isFinite(entry?.score));
  } catch {
    return []; // missing, corrupted or blocked storage
  }
}

function saveLeaderboard(entries) {
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries));
  } catch {
    // Storage unavailable (e.g. private mode) — the game still works without saving
  }
}

function bestScore() {
  const entries = loadLeaderboard();
  return entries.length ? Math.max(...entries.map((entry) => entry.score)) : 0;
}

function addScore(name, score) {
  const entries = loadLeaderboard();
  entries.push({ name, score, date: new Date().toISOString() });
  entries.sort((a, b) => b.score - a.score);
  saveLeaderboard(entries.slice(0, LEADERBOARD_SIZE));
}

function renderLeaderboard() {
  const entries = loadLeaderboard();
  leaderboardEl.replaceChildren(
    ...entries.map((entry) => {
      const li = document.createElement('li');
      const date = new Date(entry.date).toLocaleDateString();
      li.textContent = `${entry.name} — ${entry.score} (${date})`;
      return li;
    })
  );
  leaderboardEmptyEl.hidden = entries.length > 0;
}

function handleSave(event) {
  event.preventDefault();
  const name = nameInput.value.trim().slice(0, 12) || DEFAULT_NAME;
  addScore(name, state.score);
  renderLeaderboard();
  finishSaveStep('Score saved! Press Enter to play again.');
}

function handleSkip() {
  finishSaveStep('Press Enter to play again.');
}

function finishSaveStep(message) {
  saveForm.hidden = true;
  nameInput.blur();
  messageEl.textContent = message;
}

function handleClear() {
  clearButton.blur(); // so Space/Enter during the game don't press it again
  if (!confirm('Clear the whole leaderboard?')) return;
  saveLeaderboard([]);
  renderLeaderboard();
}

// --- Drawing ---
function drawCell(cell, color) {
  ctx.fillStyle = color;
  ctx.fillRect(cell.x * CELL_SIZE, cell.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
}

function draw() {
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawCell(state.food, 'red');
  state.snake.forEach((part, i) => drawCell(part, i === 0 ? 'darkgreen' : 'green'));
  scoreEl.textContent = state.score;
}

document.addEventListener('keydown', handleKey);
saveForm.addEventListener('submit', handleSave);
skipButton.addEventListener('click', handleSkip);
clearButton.addEventListener('click', handleClear);
renderLeaderboard();
resetGame();
