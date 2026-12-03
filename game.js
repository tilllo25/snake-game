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

// Berlin U-Bahn stations where passengers are waiting
const STATIONS = [
  'Schönleinstraße', 'Kottbusser Tor', 'Hermannplatz', 'Görlitzer Bahnhof',
  'Schlesisches Tor', 'Warschauer Straße', 'Prinzenstraße', 'Hallesches Tor',
  'Mehringdamm', 'Gneisenaustraße', 'Südstern', 'Moritzplatz',
  'Rathaus Neukölln', 'Boddinstraße', 'Hermannstraße', 'Alexanderplatz',
  'Rosa-Luxemburg-Platz', 'Eberswalder Straße', 'Nollendorfplatz', 'Zoologischer Garten',
];

const PASSENGERS = ['🧍', '🧍‍♀️', '🧍‍♂️', '🧑‍🦯', '💃', '🕺'];

// Bonus groups: appear sometimes after a pickup and leave again after a while.
// Bigger groups are rarer, worth more and wait less long. A group is drawn
// as several small passengers (family emojis render grey on some systems).
const BONUS_CHANCE = 0.35;
const BONUS_GROUPS = [
  { size: 2, weight: 5, timeMs: 7000 },
  { size: 3, weight: 3, timeMs: 6000 },
  { size: 4, weight: 2, timeMs: 5000 },
];

// Where each person of a group stands inside the cell (fractions of a cell)
const GROUP_LAYOUTS = {
  2: [[0.3, 0.5], [0.7, 0.5]],
  3: [[0.25, 0.62], [0.5, 0.38], [0.75, 0.62]],
  4: [[0.3, 0.3], [0.7, 0.3], [0.3, 0.72], [0.7, 0.72]],
};

const THEME_KEY = 'snake-theme';

// Canvas colors per theme; the page colors live in style.css
const THEME_COLORS = {
  dark: {
    board: '#1b1b22',
    gridLine: '#24242e',
    wagon: '#f7d117', // U-Bahn yellow
    locomotive: '#f7d117',
    locoStripe: '#e2362c',
    window: '#1b1b22',
    coupling: '#6b6b7a',
    headlight: '#ffffff',
    stationSign: '#0a5aa8', // U-Bahn sign blue
    stationLetter: '#ffffff',
    bonusRing: '#f7d117',
    bonusBadge: '#e2362c',
    overlay: 'rgba(15, 15, 20, 0.75)',
    overlayText: '#f7d117',
  },
  light: {
    board: '#fbfaf6',
    gridLine: '#ece8dd',
    wagon: '#f7d117',
    locomotive: '#f7d117',
    locoStripe: '#e2362c',
    window: '#2a2a33',
    coupling: '#9a9aab',
    headlight: '#ffffff',
    stationSign: '#0a5aa8',
    stationLetter: '#ffffff',
    bonusRing: '#d4b000',
    bonusBadge: '#e2362c',
    overlay: 'rgba(251, 250, 246, 0.8)',
    overlayText: '#18181d',
  },
  sunset: {
    board: null, // painted sky, see drawSunsetSky()
    gridLine: 'rgba(255, 255, 255, 0.07)',
    wagon: '#f7d117',
    locomotive: '#f7d117',
    locoStripe: '#e2362c',
    window: '#2b1640',
    coupling: '#8a6a9a',
    headlight: '#fff4c2',
    stationSign: '#0a5aa8',
    stationLetter: '#ffffff',
    bonusRing: '#ffc94d',
    bonusBadge: '#e2362c',
    overlay: 'rgba(30, 14, 50, 0.7)',
    overlayText: '#ffc94d',
  },
};

// Sunset board: purple clouds (x, y, width in px of the 600px canvas)
const SUNSET_CLOUDS = [
  { x: 90, y: 80, w: 190 },
  { x: 420, y: 130, w: 230 },
  { x: 230, y: 230, w: 160 },
  { x: 520, y: 300, w: 140 },
  { x: 70, y: 340, w: 180 },
];
const SKYLINE_COLOR = '#1a0d2b';

const THEMES = Object.keys(THEME_COLORS);
let currentTheme = THEMES.includes(document.documentElement.dataset.theme)
  ? document.documentElement.dataset.theme
  : 'dark';
let COLORS = THEME_COLORS[currentTheme];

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

// Phones and tablets get touch hints instead of keyboard hints
const IS_TOUCH = window.matchMedia('(pointer: coarse)').matches;
const SWIPE_MIN_PX = 24;

const MESSAGES = {
  start: IS_TOUCH
    ? 'Wisch übers Spielfeld oder tipp auf die Pfeile zum Losfahren.'
    : 'Pfeiltasten oder WASD zum Losfahren. Leertaste = Pause.',
  paused: IS_TOUCH ? 'Pause. Tipp auf „Weiter“.' : 'Pause. Leertaste zum Weiterfahren.',
  record: (score) => `Jeil! Neuer WG-Rekord: ${score} Fahrgäste! Trag dich in die Bestenliste ein.`,
  keepTrying: (score, best) =>
    `Endstation mit ${score} Fahrgästen. Da geht noch wat${best > 0 ? ` – der Rekord liegt bei ${best}` : ''}! Trag dich ein.`,
  saved: IS_TOUCH ? 'Eingetragen! Tipp auf „Neue Runde“.' : 'Eingetragen! Enter für die nächste Runde.',
  skipped: IS_TOUCH ? 'Tipp auf „Neue Runde“.' : 'Enter für die nächste Runde.',
  confirmClear: 'Wirklich die ganze WG-Bestenliste löschen?',
  bonusWaiting: (bonus) =>
    `${bonus.people.join('')} ${bonus.size}er-Gruppe wartet – schnell, noch ${Math.ceil(bonus.remainingMs / 1000)} s!`,
  bonusCaught: (size) => `+${size}! Die ${size}er-Gruppe ist eingestiegen. 🎉`,
  bonusMissed: 'Zu spät – die Gruppe hat die nächste Bahn genommen.',
};

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const recordEl = document.getElementById('record');
const nextStopEl = document.getElementById('next-stop');
const messageEl = document.getElementById('message');
const saveForm = document.getElementById('save-form');
const nameInput = document.getElementById('player-name');
const skipButton = document.getElementById('skip-button');
const leaderboardEl = document.getElementById('leaderboard');
const leaderboardEmptyEl = document.getElementById('leaderboard-empty');
const clearButton = document.getElementById('clear-button');
const pauseButton = document.getElementById('pause-button');
const restartButton = document.getElementById('restart-button');
const dpadButtons = document.querySelectorAll('[data-direction]');
const themeButtons = document.querySelectorAll('[data-theme-option]');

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
    pickup: spawnPickup(snake),
    bonus: null, // { x, y, size, people, timeMs, remainingMs }
    pendingGrowth: 0, // wagons still to add after picking up a group
    score: 0,
    status: 'ready', // ready | running | paused | over
  };
}

function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function randomFreeCell(blocked) {
  const free = [];
  for (let x = 0; x < GRID_SIZE; x++) {
    for (let y = 0; y < GRID_SIZE; y++) {
      if (!blocked.some((cell) => cell && cell.x === x && cell.y === y)) free.push({ x, y });
    }
  }
  return randomItem(free);
}

// A passenger waiting at a random free cell, at a named station
function spawnPickup(snake, previousName, bonus = null) {
  const cell = randomFreeCell([...snake, bonus]);
  const names = STATIONS.filter((name) => name !== previousName);
  return { ...cell, name: randomItem(names), passenger: randomItem(PASSENGERS) };
}

function spawnBonus() {
  const totalWeight = BONUS_GROUPS.reduce((sum, group) => sum + group.weight, 0);
  let roll = Math.random() * totalWeight;
  const group = BONUS_GROUPS.find((g) => (roll -= g.weight) < 0) ?? BONUS_GROUPS[0];
  const cell = randomFreeCell([...state.snake, state.pickup]);
  return {
    ...cell,
    size: group.size,
    people: Array.from({ length: group.size }, () => randomItem(PASSENGERS)),
    timeMs: group.timeMs,
    remainingMs: group.timeMs,
  };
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

  const isAt = (cell) => cell !== null && newHead.x === cell.x && newHead.y === cell.y;
  const gotPassenger = isAt(state.pickup);
  const gotBonus = isAt(state.bonus);
  const points = (gotPassenger ? 1 : 0) + (gotBonus ? state.bonus.size : 0);

  // Each point adds one wagon, one per step. The tail only stays put while
  // the train is growing, otherwise it moves away and doesn't count as a collision.
  const growing = state.pendingGrowth + points > 0;
  const body = growing ? state.snake : state.snake.slice(0, -1);

  const hitWall = newHead.x < 0 || newHead.y < 0 || newHead.x >= GRID_SIZE || newHead.y >= GRID_SIZE;
  const hitSelf = body.some((part) => part.x === newHead.x && part.y === newHead.y);
  if (hitWall || hitSelf) {
    gameOver();
    return;
  }

  state.snake = [newHead, ...body];
  state.pendingGrowth = Math.max(0, state.pendingGrowth + points - 1);
  state.score += points;

  if (gotBonus) {
    setMessage(MESSAGES.bonusCaught(state.bonus.size));
    state.bonus = null;
  } else if (state.bonus) {
    state.bonus.remainingMs -= currentSpeed();
    if (state.bonus.remainingMs <= 0) {
      state.bonus = null;
      setMessage(MESSAGES.bonusMissed);
    } else {
      setMessage(MESSAGES.bonusWaiting(state.bonus));
    }
  }

  if (gotPassenger) {
    state.pickup = spawnPickup(state.snake, state.pickup.name, state.bonus);
    if (!state.bonus && Math.random() < BONUS_CHANCE) {
      state.bonus = spawnBonus();
      setMessage(MESSAGES.bonusWaiting(state.bonus));
    }
  }

  if (points > 0) restartTimer(); // speed may have changed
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
  // On phones, focusing would pop up the keyboard over the game-over screen
  if (!IS_TOUCH) nameInput.focus();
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

// --- Actions (shared by keyboard, touch and buttons) ---
function steer(dirName) {
  if (state.status === 'over' || state.status === 'paused') return;

  const newDir = DIRECTIONS[dirName];
  const isReverse = newDir.x === -state.direction.x && newDir.y === -state.direction.y;
  if (!isReverse) state.nextDirection = newDir;

  if (state.status === 'ready') {
    state.status = 'running';
    setMessage('');
    startTimer();
    updateButtons();
  }
}

function togglePause() {
  if (state.status === 'running') {
    state.status = 'paused';
    stopTimer();
    setMessage(MESSAGES.paused);
    draw();
  } else if (state.status === 'paused') {
    state.status = 'running';
    setMessage('');
    startTimer();
    updateButtons();
  }
}

function restart() {
  if (state.status === 'over') resetGame();
}

// Pause is only useful while driving, restart only after game over
function updateButtons() {
  pauseButton.hidden = state.status !== 'running' && state.status !== 'paused';
  pauseButton.textContent = state.status === 'paused' ? 'Weiter' : 'Pause';
  restartButton.hidden = state.status !== 'over';
}

// --- Keyboard ---
function handleKey(event) {
  // Let the player type their name without steering or restarting the game
  if (event.target === nameInput) return;

  const dirName = KEY_TO_DIRECTION[event.key];
  if (dirName) {
    event.preventDefault();
    steer(dirName);
  } else if (event.key === ' ') {
    event.preventDefault();
    togglePause();
  } else if (event.key === 'Enter' && state.status === 'over') {
    event.preventDefault();
    restart();
  }
}

// --- Touch: swipe on the board ---
let swipeStart = null;

function handleTouchStart(event) {
  const touch = event.touches[0];
  swipeStart = { x: touch.clientX, y: touch.clientY };
}

function handleTouchMove(event) {
  event.preventDefault(); // don't scroll the page while swiping on the board
  if (!swipeStart) return;
  const touch = event.touches[0];
  const dx = touch.clientX - swipeStart.x;
  const dy = touch.clientY - swipeStart.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN_PX) return;

  if (Math.abs(dx) > Math.abs(dy)) steer(dx > 0 ? 'right' : 'left');
  else steer(dy > 0 ? 'down' : 'up');
  // Start a new swipe from here, so one long finger movement can make several turns
  swipeStart = { x: touch.clientX, y: touch.clientY };
}

function handleTouchEnd() {
  swipeStart = null;
}

// Buttons shouldn't keep focus, or Space/Enter on the keyboard would press them again
function blurAfter(action) {
  return (event) => {
    event.currentTarget.blur();
    action();
  };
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
  if (currentTheme === 'sunset') {
    ctx.drawImage(sunsetSky(), 0, 0);
  } else {
    ctx.fillStyle = COLORS.board;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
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

// The sunset sky never changes, so it is painted once and reused every frame
let sunsetSkyCanvas = null;

function sunsetSky() {
  if (sunsetSkyCanvas) return sunsetSkyCanvas;
  sunsetSkyCanvas = document.createElement('canvas');
  sunsetSkyCanvas.width = canvas.width;
  sunsetSkyCanvas.height = canvas.height;
  drawSunsetSky(sunsetSkyCanvas.getContext('2d'), canvas.width, canvas.height);
  return sunsetSkyCanvas;
}

function drawSunsetSky(c, w, h) {
  // Sky from deep purple to a glowing orange horizon
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#22103e');
  sky.addColorStop(0.45, '#562a80');
  sky.addColorStop(0.75, '#a8448a');
  sky.addColorStop(1, '#ee8452');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);

  // Low sun behind the city
  const sun = c.createRadialGradient(w * 0.7, h, 0, w * 0.7, h, w * 0.45);
  sun.addColorStop(0, 'rgba(255, 214, 120, 0.9)');
  sun.addColorStop(1, 'rgba(255, 214, 120, 0)');
  c.fillStyle = sun;
  c.fillRect(0, 0, w, h);

  // Purple clouds, lit pink from below by the setting sun
  SUNSET_CLOUDS.forEach((cloud) => {
    drawCloud(c, cloud, 5, 'rgba(255, 150, 190, 0.55)');
    drawCloud(c, cloud, 0, 'rgba(120, 66, 170, 0.85)');
  });

  drawSkyline(c, w, h);
}

function drawCloud(c, { x, y, w }, offsetY, color) {
  c.fillStyle = color;
  c.beginPath();
  // A flat base with a few puffs on top
  c.ellipse(x, y + offsetY, w / 2, w / 10, 0, 0, Math.PI * 2);
  c.ellipse(x - w * 0.18, y - w * 0.06 + offsetY, w / 6, w / 9, 0, 0, Math.PI * 2);
  c.ellipse(x + w * 0.1, y - w * 0.09 + offsetY, w / 5, w / 7, 0, 0, Math.PI * 2);
  c.fill();
}

// Berlin rooftops and the Fernsehturm as a dark silhouette
function drawSkyline(c, w, h) {
  c.fillStyle = SKYLINE_COLOR;
  const roofs = [44, 62, 38, 80, 54, 70, 40, 92, 58, 46, 74, 50, 66, 36, 84, 56];
  const roofWidth = w / roofs.length;
  roofs.forEach((height, i) => c.fillRect(i * roofWidth, h - height, roofWidth + 1, height));

  const towerX = w * 0.24;
  c.beginPath();
  c.moveTo(towerX - 9, h);
  c.lineTo(towerX - 4, h - 200);
  c.lineTo(towerX + 4, h - 200);
  c.lineTo(towerX + 9, h);
  c.fill();
  c.beginPath();
  c.arc(towerX, h - 212, 20, 0, Math.PI * 2);
  c.fill();
  c.fillRect(towerX - 3, h - 250, 6, 20);
  c.fillRect(towerX - 1.5, h - 300, 3, 52);
}

function roundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

// The snake is a U-Bahn train: a locomotive at the front, wagons behind it.
// Each part is drawn facing right in local coordinates, then rotated to its direction.
function drawSnake() {
  // Draw from the back so couplings sit under the car in front
  for (let i = state.snake.length - 1; i >= 0; i--) {
    const part = state.snake[i];
    const ahead = i === 0 ? null : state.snake[i - 1];
    const dir = ahead ? { x: ahead.x - part.x, y: ahead.y - part.y } : state.direction;

    ctx.save();
    ctx.translate((part.x + 0.5) * CELL_SIZE, (part.y + 0.5) * CELL_SIZE);
    ctx.rotate(Math.atan2(dir.y, dir.x));
    if (i === 0) drawLocomotive();
    else drawWagon();
    ctx.restore();
  }
}

function drawLocomotive() {
  const h = CELL_SIZE / 2;
  // Body with a rounded nose at the front
  ctx.fillStyle = COLORS.locomotive;
  ctx.beginPath();
  ctx.roundRect(-h * 0.9, -h * 0.8, h * 1.85, h * 1.6, [3, h * 0.7, h * 0.7, 3]);
  ctx.fill();
  // Red stripe along the side
  ctx.fillStyle = COLORS.locoStripe;
  ctx.fillRect(-h * 0.9, -h * 0.12, h * 1.2, h * 0.24);
  // Driver's windshield
  ctx.fillStyle = COLORS.window;
  ctx.beginPath();
  ctx.roundRect(h * 0.3, -h * 0.55, h * 0.3, h * 1.1, 2);
  ctx.fill();
  // Headlights
  ctx.fillStyle = COLORS.headlight;
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.arc(h * 0.78, side * h * 0.45, h * 0.12, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawWagon() {
  const h = CELL_SIZE / 2;
  // Coupling to the car in front
  ctx.fillStyle = COLORS.coupling;
  ctx.fillRect(h * 0.8, -h * 0.12, h * 0.45, h * 0.24);
  // Body
  ctx.fillStyle = COLORS.wagon;
  ctx.beginPath();
  ctx.roundRect(-h * 0.85, -h * 0.8, h * 1.7, h * 1.6, 3);
  ctx.fill();
  // Two windows
  ctx.fillStyle = COLORS.window;
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.roundRect(side > 0 ? h * 0.1 : -h * 0.6, -h * 0.4, h * 0.5, h * 0.8, 2);
    ctx.fill();
  });
}

// A waiting passenger with a small blue U-Bahn sign in the corner
function drawPickup() {
  const cellX = state.pickup.x * CELL_SIZE;
  const cellY = state.pickup.y * CELL_SIZE;

  ctx.font = `${CELL_SIZE * 0.8}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.pickup.passenger, cellX + CELL_SIZE * 0.45, cellY + CELL_SIZE * 0.55);

  const sign = CELL_SIZE * 0.4;
  const signX = cellX + CELL_SIZE - sign;
  const signY = cellY;
  ctx.fillStyle = COLORS.stationSign;
  ctx.beginPath();
  ctx.roundRect(signX, signY, sign, sign, 2);
  ctx.fill();
  ctx.fillStyle = COLORS.stationLetter;
  ctx.font = `bold ${sign * 0.8}px "Inter", Arial, sans-serif`;
  ctx.fillText('U', signX + sign / 2, signY + sign / 2 + sign * 0.05);
}

// A waiting group with a countdown ring and a "+n" badge
function drawBonus() {
  const { bonus } = state;
  const centerX = (bonus.x + 0.5) * CELL_SIZE;
  const centerY = (bonus.y + 0.5) * CELL_SIZE;

  // Smaller figures for bigger groups so they fit in one cell
  ctx.font = `${CELL_SIZE * (0.6 - bonus.size * 0.05)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  GROUP_LAYOUTS[bonus.size].forEach(([fx, fy], i) => {
    ctx.fillText(bonus.people[i], (bonus.x + fx) * CELL_SIZE, (bonus.y + fy) * CELL_SIZE);
  });

  // Ring shrinks as time runs out
  const share = bonus.remainingMs / bonus.timeMs;
  ctx.strokeStyle = COLORS.bonusRing;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(centerX, centerY, CELL_SIZE * 0.6, -Math.PI / 2, -Math.PI / 2 + share * Math.PI * 2);
  ctx.stroke();

  const badge = CELL_SIZE * 0.25;
  const badgeX = centerX + CELL_SIZE * 0.45;
  const badgeY = centerY - CELL_SIZE * 0.45;
  ctx.fillStyle = COLORS.bonusBadge;
  ctx.beginPath();
  ctx.arc(badgeX, badgeY, badge, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold ${badge * 1.1}px "Inter", Arial, sans-serif`;
  ctx.fillText(`+${bonus.size}`, badgeX, badgeY + 1);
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

function applyTheme(theme) {
  currentTheme = theme;
  document.documentElement.dataset.theme = theme;
  COLORS = THEME_COLORS[theme];
  themeButtons.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.themeOption === theme));
  });
  draw();
}

function chooseTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage blocked: the theme still switches for this visit
  }
  applyTheme(theme);
}

function draw() {
  updateButtons();
  drawBoard();
  drawPickup();
  if (state.bonus) drawBonus();
  drawSnake();
  if (state.status === 'paused') drawOverlay('PAUSE');
  if (state.status === 'over') drawOverlay('ENDSTATION');
  scoreEl.textContent = state.score;
  nextStopEl.textContent = state.pickup.name;
}

document.addEventListener('keydown', handleKey);
saveForm.addEventListener('submit', handleSave);
skipButton.addEventListener('click', handleSkip);
clearButton.addEventListener('click', handleClear);
pauseButton.addEventListener('click', blurAfter(togglePause));
restartButton.addEventListener('click', blurAfter(restart));
themeButtons.forEach((button) => {
  button.addEventListener('click', blurAfter(() => chooseTheme(button.dataset.themeOption)));
});
dpadButtons.forEach((button) => {
  // pointerdown reacts faster than click on phones
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    steer(button.dataset.direction);
  });
});
canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
canvas.addEventListener('touchend', handleTouchEnd);
renderLeaderboard();
resetGame();
applyTheme(currentTheme);
// Redraw once the web font has loaded so overlay text uses it
document.fonts?.ready.then(() => draw());
