const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const stateTextEl = document.getElementById("stateText");
const messageEl = document.getElementById("message");

const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const restartBtn = document.getElementById("restartBtn");

const CELL_SIZE = 20;
const COLS = canvas.width / CELL_SIZE;
const ROWS = canvas.height / CELL_SIZE;

const GAME_STATE = {
  READY: "Ready",
  RUNNING: "Running",
  PAUSED: "Paused",
  GAME_OVER: "Game Over",
};

const state = {
  gameState: GAME_STATE.READY,
  score: 0,
  best: Number(localStorage.getItem("snakeBestScore") || 0),
  snake: [],
  direction: { x: 1, y: 0 },
  nextDirection: { x: 1, y: 0 },
  food: { x: 0, y: 0 },
  accumulator: 0,
  moveIntervalMs: 140,
  rafId: 0,
  lastFrame: 0,
};

function initGameData() {
  state.score = 0;
  state.accumulator = 0;
  state.moveIntervalMs = 140;
  state.direction = { x: 1, y: 0 };
  state.nextDirection = { x: 1, y: 0 };

  const centerX = Math.floor(COLS / 2);
  const centerY = Math.floor(ROWS / 2);
  state.snake = [
    { x: centerX, y: centerY },
    { x: centerX - 1, y: centerY },
    { x: centerX - 2, y: centerY },
  ];

  spawnFood();
  syncHud();
}

function syncHud() {
  scoreEl.textContent = String(state.score);
  bestEl.textContent = String(state.best);
  stateTextEl.textContent = state.gameState;
}

function setMessage(text) {
  messageEl.textContent = text;
}

function spawnFood() {
  let x = 0;
  let y = 0;
  do {
    x = randomInt(0, COLS - 1);
    y = randomInt(0, ROWS - 1);
  } while (state.snake.some((segment) => segment.x === x && segment.y === y));

  state.food = { x, y };
}

function startGame() {
  if (state.gameState === GAME_STATE.RUNNING) {
    return;
  }

  if (state.gameState === GAME_STATE.READY || state.gameState === GAME_STATE.GAME_OVER) {
    initGameData();
  }

  state.gameState = GAME_STATE.RUNNING;
  syncHud();
  setMessage("Stay focused. Speed rises with score.");
  pauseBtn.disabled = false;
}

function togglePause() {
  if (state.gameState === GAME_STATE.RUNNING) {
    state.gameState = GAME_STATE.PAUSED;
    setMessage("Paused. Press Pause again to continue.");
    syncHud();
    return;
  }

  if (state.gameState === GAME_STATE.PAUSED) {
    state.gameState = GAME_STATE.RUNNING;
    setMessage("Back in action.");
    syncHud();
  }
}

function restartGame() {
  initGameData();
  state.gameState = GAME_STATE.RUNNING;
  setMessage("Game restarted.");
  pauseBtn.disabled = false;
  syncHud();
}

function endGame() {
  state.gameState = GAME_STATE.GAME_OVER;
  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem("snakeBestScore", String(state.best));
  }
  pauseBtn.disabled = true;
  setMessage(`Game over. Final score: ${state.score}. Press Start or Restart.`);
  syncHud();
}

function update(deltaMs) {
  if (state.gameState !== GAME_STATE.RUNNING) {
    return;
  }

  state.accumulator += deltaMs;
  while (state.accumulator >= state.moveIntervalMs) {
    state.accumulator -= state.moveIntervalMs;
    stepSnake();
    if (state.gameState !== GAME_STATE.RUNNING) {
      break;
    }
  }
}

function stepSnake() {
  const isReverse =
    state.nextDirection.x === -state.direction.x &&
    state.nextDirection.y === -state.direction.y;
  if (!isReverse) {
    state.direction = { ...state.nextDirection };
  }

  const head = state.snake[0];
  const newHead = {
    x: head.x + state.direction.x,
    y: head.y + state.direction.y,
  };

  const hitWall =
    newHead.x < 0 ||
    newHead.x >= COLS ||
    newHead.y < 0 ||
    newHead.y >= ROWS;

  const hitSelf = state.snake.some(
    (segment) => segment.x === newHead.x && segment.y === newHead.y
  );

  if (hitWall || hitSelf) {
    endGame();
    return;
  }

  state.snake.unshift(newHead);

  const ateFood = newHead.x === state.food.x && newHead.y === state.food.y;
  if (ateFood) {
    state.score += 10;
    state.moveIntervalMs = Math.max(76, state.moveIntervalMs - 1.6);
    spawnFood();
    setMessage("Nice! Keep it going.");
  } else {
    state.snake.pop();
  }

  syncHud();
}

function drawGrid() {
  ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
  ctx.lineWidth = 1;

  for (let x = 0; x <= canvas.width; x += CELL_SIZE) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, canvas.height);
    ctx.stroke();
  }

  for (let y = 0; y <= canvas.height; y += CELL_SIZE) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(canvas.width, y + 0.5);
    ctx.stroke();
  }
}

function drawSnake() {
  state.snake.forEach((segment, index) => {
    const isHead = index === 0;
    const hue = isHead ? 186 : 198;
    const light = isHead ? 62 : 54;
    ctx.fillStyle = `hsl(${hue} 88% ${light}%)`;

    const px = segment.x * CELL_SIZE;
    const py = segment.y * CELL_SIZE;
    roundRect(ctx, px + 2, py + 2, CELL_SIZE - 4, CELL_SIZE - 4, 5);
    ctx.fill();

    if (isHead) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      const eyeOffsetX = state.direction.x === 0 ? 4 : state.direction.x > 0 ? 11 : 7;
      const eyeOffsetYTop = state.direction.y > 0 ? 11 : 7;
      ctx.fillRect(px + eyeOffsetX, py + eyeOffsetYTop, 2.2, 2.2);
      ctx.fillRect(px + eyeOffsetX + (state.direction.x === 0 ? 8 : 0), py + eyeOffsetYTop, 2.2, 2.2);
    }
  });
}

function drawFood() {
  const px = state.food.x * CELL_SIZE;
  const py = state.food.y * CELL_SIZE;

  ctx.save();
  ctx.shadowColor = "rgba(217, 70, 239, 0.8)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#d946ef";
  roundRect(ctx, px + 3, py + 3, CELL_SIZE - 6, CELL_SIZE - 6, 6);
  ctx.fill();
  ctx.restore();
}

function drawBackdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
  g.addColorStop(0, "#101b31");
  g.addColorStop(1, "#0b1324");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function render() {
  drawBackdrop();
  drawGrid();
  drawFood();
  drawSnake();
}

function gameLoop(timestamp) {
  if (!state.lastFrame) {
    state.lastFrame = timestamp;
  }
  const deltaMs = Math.min(50, timestamp - state.lastFrame);
  state.lastFrame = timestamp;

  update(deltaMs);
  render();

  state.rafId = requestAnimationFrame(gameLoop);
}

function updateDirectionFromKey(key) {
  const map = {
    arrowup: { x: 0, y: -1 },
    w: { x: 0, y: -1 },
    arrowdown: { x: 0, y: 1 },
    s: { x: 0, y: 1 },
    arrowleft: { x: -1, y: 0 },
    a: { x: -1, y: 0 },
    arrowright: { x: 1, y: 0 },
    d: { x: 1, y: 0 },
  };

  if (map[key]) {
    state.nextDirection = map[key];
  }
}

function roundRect(target, x, y, width, height, radius) {
  target.beginPath();
  target.moveTo(x + radius, y);
  target.arcTo(x + width, y, x + width, y + height, radius);
  target.arcTo(x + width, y + height, x, y + height, radius);
  target.arcTo(x, y + height, x, y, radius);
  target.arcTo(x, y, x + width, y, radius);
  target.closePath();
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", " "].includes(key)) {
    event.preventDefault();
  }

  if (key === " ") {
    togglePause();
    return;
  }

  updateDirectionFromKey(key);
});

startBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", togglePause);
restartBtn.addEventListener("click", restartGame);

initGameData();
pauseBtn.disabled = true;
syncHud();
render();
state.rafId = requestAnimationFrame(gameLoop);
