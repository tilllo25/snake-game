// --- Settings ---
const GRID_SIZE = 20;
const CELL_SIZE = 30; // canvas is drawn at 600px and scaled down by CSS for sharp edges
const START_SPEED_MS = 150;
const SPEED_STEP_MS = 10;
const MIN_SPEED_MS = 60;
const POINTS_PER_SPEEDUP = 5;
const LEADERBOARD_KEY = 'snake-leaderboard';
const LEADERBOARD_SIZE = 10;
const DEFAULT_NAME = 'Anonym';

// Berlin snacks the snake eats
const FOODS = ['🥙', '🌭', '🍺', '🍟', '🥨'];

const COLORS = {
  board: '#1b1b22',
  gridLine: '#24242e',
  snakeBody: '#f7d117', // U-Bahn yellow
  snakeHead: '#ffb800',
  window: '#1b1b22',
  headlight: '#ffffff',
  overlay: 'rgba(15, 15, 20, 0.75)',
  overlayText: '#f7d117',
};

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

const MESSAGES = {
  start: 'Pfeiltasten oder WASD zum Losfahren. Leertaste = Pause.',
  paused: 'Pause. Leertaste zum Weiterfahren.',
  record: (score) => `Jeil! Neuer WG-Rekord: ${score} Punkte! Trag dich in die Bestenliste ein.`,
  keepTrying: (score, best) =>
    `Endstation bei ${score} Punkten. Da geht noch wat${best > 0 ? ` – der Rekord liegt bei ${best}` : ''}! Trag dich ein.`,
  saved: 'Eingetragen! Enter für die nächste Runde.',
  skipped: 'Enter für die nächste Runde.',
  confirmClear: 'Wirklich die ganze WG-Bestenliste löschen?',
};

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const recordEl = document.getElementById('record');
const messageEl = document.getElementById('message');
const saveForm = document.getElementById('save-form');
const nameInput = document.getElementById('player-name');
const skipButton = document.getElementById('skip-button');
const leaderboardEl = document.getElementById('leaderboard');
const leaderboardEmptyEl = document.getElementById('leaderboard-empty');
const clearButton = document.getElementById('clear-button');

canvas.width = GRID_SIZE * CELL_SIZE;
canvas.height = GRID_SIZE * CELL_SIZE;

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
    food: spawnFood(snake),
    score: 0,
    status: 'ready', // ready | running | paused | over
  };
}

function spawnFood(snake) {
  const free = [];
  for (let x = 0; x < GRID_SIZE; x++) {
    for (let y = 0; y < GRID_SIZE; y++) {
      if (!snake.some((part) => part.x === x && part.y === y)) free.push({ x, y });
    }
  }
  const cell = free[Math.floor(Math.random() * free.length)];
  const emoji = FOODS[Math.floor(Math.random() * FOODS.length)];
  return { ...cell, emoji };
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
    state.food = spawnFood(state.snake);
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
  messageEl.textContent = isNewRecord ? MESSAGES.record(state.score) : MESSAGES.keepTrying(state.score, best);
  messageEl.classList.toggle('is-record', isNewRecord);

  saveForm.hidden = false;
  nameInput.focus();
  draw();
}

function resetGame() {
  stopTimer();
  saveForm.hidden = true;
  state = createInitialState();
  setMessage(MESSAGES.start);
  draw();
}

function setMessage(text) {
  messageEl.textContent = text;
  messageEl.classList.remove('is-record');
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
      setMessage('');
      startTimer();
    }
    return;
  }

  if (event.key === ' ') {
    event.preventDefault();
    if (state.status === 'running') {
      state.status = 'paused';
      stopTimer();
      setMessage(MESSAGES.paused);
      draw();
    } else if (state.status === 'paused') {
      state.status = 'running';
      setMessage('');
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
      const name = document.createElement('span');
      name.className = 'entry-name';
      name.textContent = entry.name;
      const date = document.createElement('span');
      date.className = 'entry-date';
      date.textContent = new Date(entry.date).toLocaleDateString('de-DE');
      const score = document.createElement('span');
      score.className = 'entry-score';
      score.textContent = entry.score;
      li.append(name, date, score);
      return li;
    })
  );
  leaderboardEmptyEl.hidden = entries.length > 0;
  recordEl.textContent = bestScore();
}

function handleSave(event) {
  event.preventDefault();
  const name = nameInput.value.trim().slice(0, 12) || DEFAULT_NAME;
  addScore(name, state.score);
  renderLeaderboard();
  finishSaveStep(MESSAGES.saved);
}

function handleSkip() {
  finishSaveStep(MESSAGES.skipped);
}

function finishSaveStep(message) {
  saveForm.hidden = true;
  nameInput.blur();
  setMessage(message);
}

function handleClear() {
  clearButton.blur(); // so Space/Enter during the game don't press it again
  if (!confirm(MESSAGES.confirmClear)) return;
  saveLeaderboard([]);
  renderLeaderboard();
}

// --- Drawing ---
function drawBoard() {
  ctx.fillStyle = COLORS.board;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = COLORS.gridLine;
  ctx.lineWidth = 1;
  for (let i = 1; i < GRID_SIZE; i++) {
    const pos = i * CELL_SIZE + 0.5;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, canvas.height);
    ctx.moveTo(0, pos);
    ctx.lineTo(canvas.width, pos);
    ctx.stroke();
  }
}

function roundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

// Each snake segment is drawn like a small U-Bahn car with a window
function drawSnake() {
  const pad = 2;
  const size = CELL_SIZE - pad * 2;

  state.snake.forEach((part, i) => {
    const x = part.x * CELL_SIZE + pad;
    const y = part.y * CELL_SIZE + pad;
    const isHead = i === 0;

    ctx.fillStyle = isHead ? COLORS.snakeHead : COLORS.snakeBody;
    roundedRect(x, y, size, size, 6);

    ctx.fillStyle = COLORS.window;
    roundedRect(x + size * 0.32, y + size * 0.32, size * 0.36, size * 0.36, 2);

    if (isHead) drawHeadlights(x, y, size);
  });
}

function drawHeadlights(x, y, size) {
  const { x: dx, y: dy } = state.direction;
  const r = size * 0.1;
  // Two lights on the front edge of the head, facing the direction of travel
  const frontX = x + size / 2 + dx * size * 0.38;
  const frontY = y + size / 2 + dy * size * 0.38;
  const spread = size * 0.28;
  ctx.fillStyle = COLORS.headlight;
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.arc(frontX + dy * spread * side, frontY + dx * spread * side, r, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawFood() {
  ctx.font = `${CELL_SIZE * 0.8}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.food.emoji, (state.food.x + 0.5) * CELL_SIZE, (state.food.y + 0.55) * CELL_SIZE);
}

function drawOverlay(title) {
  ctx.fillStyle = COLORS.overlay;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = COLORS.overlayText;
  ctx.font = `${CELL_SIZE * 1.6}px "Archivo Black", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, canvas.width / 2, canvas.height / 2);
}

function draw() {
  drawBoard();
  drawFood();
  drawSnake();
  if (state.status === 'paused') drawOverlay('PAUSE');
  if (state.status === 'over') drawOverlay('ENDSTATION');
  scoreEl.textContent = state.score;
}

document.addEventListener('keydown', handleKey);
saveForm.addEventListener('submit', handleSave);
skipButton.addEventListener('click', handleSkip);
clearButton.addEventListener('click', handleClear);
renderLeaderboard();
resetGame();
// Redraw once the web font has loaded so overlay text uses it
document.fonts?.ready.then(() => draw());
