
const SIZE = 8;

const boardElement = document.getElementById("board");
const piecesContainer = document.getElementById("piecesContainer");
const scoreElement = document.getElementById("score");
const bestScoreElement = document.getElementById("bestScore");
const gameMessage = document.getElementById("gameMessage");
const comboLabel = document.getElementById("comboLabel");
const dragGhost = document.getElementById("dragGhost");

const gameOverModal = document.getElementById("gameOverModal");
const settingsModal = document.getElementById("settingsModal");

const finalScore = document.getElementById("finalScore");
const finalBest = document.getElementById("finalBest");

let board = [];
let pieces = [];
let score = 0;
let bestScore = Number(localStorage.getItem("blockBlastBest")) || 0;

let soundEnabled = true;
let animationEnabled = true;
let dragging = null;

let audioContext = null;

const SHAPES = [
  [[0, 0]],

  [[0, 0], [0, 1]],
  [[0, 0], [1, 0]],

  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [2, 0]],

  [[0, 0], [0, 1], [1, 0], [1, 1]],

  [[0, 0], [0, 1], [0, 2], [0, 3]],
  [[0, 0], [1, 0], [2, 0], [3, 0]],

  [[0, 0], [0, 1], [0, 2], [1, 1]],

  [[0, 0], [1, 0], [2, 0], [2, 1]],

  [[0, 1], [1, 0], [1, 1], [1, 2]],

  [[0, 0], [0, 1], [1, 1], [1, 2]],

  [[0, 1], [1, 0], [1, 1], [2, 0]],

  [[0, 0], [0, 1], [0, 2],
   [1, 0], [1, 1], [1, 2],
   [2, 0], [2, 1], [2, 2]]
];

// SOUND

function playSound(frequency = 450) {
  if (!soundEnabled) return;

  try {
    audioContext ||= new (
      window.AudioContext || window.webkitAudioContext
    )();

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = "sine";

    gain.gain.setValueAtTime(0.12, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + 0.15
    );

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.15);
  } catch (error) {
    console.log("Audio unavailable");
  }
}

// INITIALIZE

function createEmptyBoard() {
  board = Array.from(
    { length: SIZE },
    () => Array(SIZE).fill(false)
  );
}

function createBoard() {
  boardElement.innerHTML = "";

  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      const cell = document.createElement("div");

      cell.className = "cell";
      cell.dataset.row = row;
      cell.dataset.col = col;

      boardElement.appendChild(cell);
    }
  }

  renderBoard();
}

function renderBoard() {
  const cells = boardElement.querySelectorAll(".cell");

  cells.forEach(cell => {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);

    cell.classList.toggle("filled", board[row][col]);
    cell.classList.remove(
      "preview-valid",
      "preview-invalid"
    );
  });
}

// SCORE

function updateScore(points) {
  score += points;

  scoreElement.textContent = score;

  if (score > bestScore) {
    bestScore = score;

    localStorage.setItem(
      "blockBlastBest",
      bestScore
    );
  }

  bestScoreElement.textContent = bestScore;

  scoreElement.classList.remove("score-pop");

  void scoreElement.offsetWidth;

  scoreElement.classList.add("score-pop");
}

// PIECES

function generatePiece() {
  const shape = SHAPES[
    Math.floor(Math.random() * SHAPES.length)
  ];

  return {
    shape: shape.map(cell => [...cell]),
    used: false
  };
}

function generatePieces() {
  pieces = [
    generatePiece(),
    generatePiece(),
    generatePiece()
  ];

  renderPieces();
}

function renderPieces() {
  piecesContainer.innerHTML = "";

  pieces.forEach((piece, index) => {
    const slot = document.createElement("div");

    slot.className = "piece-slot";

    if (piece.used) {
      slot.classList.add("used");
    }

    slot.dataset.index = index;

    const grid = document.createElement("div");
    grid.className = "piece-grid";

    const maxRow = Math.max(
      ...piece.shape.map(cell => cell[0])
    );

    const maxCol = Math.max(
      ...piece.shape.map(cell => cell[1])
    );

    grid.style.gridTemplateColumns =
      `repeat(${maxCol + 1}, 1fr)`;

    grid.style.gridTemplateRows =
      `repeat(${maxRow + 1}, 1fr)`;

    for (let r = 0; r <= maxRow; r++) {
      for (let c = 0; c <= maxCol; c++) {
        const block = document.createElement("div");

        if (
          piece.shape.some(
            cell => cell[0] === r && cell[1] === c
          )
        ) {
          block.className = "piece-block";
        } else {
          block.style.visibility = "hidden";
        }

        grid.appendChild(block);
      }
    }

    slot.appendChild(grid);

    if (!piece.used) {
      slot.addEventListener(
        "pointerdown",
        event => startDrag(event, index)
      );
    }

    piecesContainer.appendChild(slot);
  });
}

// DRAG AND DROP

function startDrag(event, index) {
  if (pieces[index].used || dragging) return;

  event.preventDefault();

  const piece = pieces[index];

  dragging = {
    index,
    shape: piece.shape,
    pointerId: event.pointerId
  };

  createDragGhost(piece.shape);

  moveDragGhost(event.clientX, event.clientY);

  dragGhost.style.display = "grid";

  document.addEventListener(
    "pointermove",
    moveDrag,
    { passive: false }
  );

  document.addEventListener(
    "pointerup",
    endDrag
  );

  document.addEventListener(
    "pointercancel",
    cancelDrag
  );

  playSound(350);
}

function createDragGhost(shape) {
  dragGhost.innerHTML = "";

  const maxRow = Math.max(...shape.map(x => x[0]));
  const maxCol = Math.max(...shape.map(x => x[1]));

  dragGhost.style.gridTemplateColumns =
    `repeat(${maxCol + 1}, 30px)`;

  dragGhost.style.gridTemplateRows =
    `repeat(${maxRow + 1}, 30px)`;

  shape.forEach(([r, c]) => {
    const block = document.createElement("div");

    block.className = "piece-block";
    block.style.gridRow = r + 1;
    block.style.gridColumn = c + 1;

    dragGhost.appendChild(block);
  });
}

function moveDragGhost(x, y) {
  dragGhost.style.left = x + "px";
  dragGhost.style.top = y + "px";
}

function moveDrag(event) {
  if (!dragging) return;

  event.preventDefault();

  moveDragGhost(event.clientX, event.clientY);

  showPreview(event.clientX, event.clientY);
}

function getBoardPosition(x, y) {
  const rect = boardElement.getBoundingClientRect();

  const styles = getComputedStyle(boardElement);
  const gap = parseFloat(styles.gap) || 0;

  const cellSize =
    (rect.width - gap * (SIZE - 1)) / SIZE;

  const col = Math.floor(
    (x - rect.left) / (cellSize + gap)
  );

  const row = Math.floor(
    (y - rect.top) / (cellSize + gap)
  );

  return { row, col };
}

// CHECK POSITION

function canPlace(shape, startRow, startCol) {
  return shape.every(([r, c]) => {
    const row = startRow + r;
    const col = startCol + c;

    return (
      row >= 0 &&
      row < SIZE &&
      col >= 0 &&
      col < SIZE &&
      !board[row][col]
    );
  });
}

// PREVIEW

function showPreview(x, y) {
  clearPreview();

  const position = getBoardPosition(x, y);

  const valid = canPlace(
    dragging.shape,
    position.row,
    position.col
  );

  dragging.position = position;

  const cells = boardElement.querySelectorAll(".cell");

  dragging.shape.forEach(([r, c]) => {
    const row = position.row + r;
    const col = position.col + c;

    if (
      row < 0 ||
      row >= SIZE ||
      col < 0 ||
      col >= SIZE
    ) return;

    const cell = cells[row * SIZE + col];

    cell.classList.add(
      valid ? "preview-valid" : "preview-invalid"
    );
  });
}

function clearPreview() {
  boardElement.querySelectorAll(".cell").forEach(cell => {
    cell.classList.remove(
      "preview-valid",
      "preview-invalid"
    );
  });
}

// DROP

function endDrag(event) {
  if (!dragging) return;

  const position = dragging.position;

  if (
    position &&
    canPlace(
      dragging.shape,
      position.row,
      position.col
    )
  ) {
    placePiece(
      dragging.shape,
      position.row,
      position.col,
      dragging.index
    );
  }

  finishDrag();
}

function cancelDrag() {
  finishDrag();
}

function finishDrag() {
  dragging = null;

  dragGhost.style.display = "none";

  clearPreview();

  document.removeEventListener(
    "pointermove",
    moveDrag
  );

  document.removeEventListener(
    "pointerup",
    endDrag
  );

  document.removeEventListener(
    "pointercancel",
    cancelDrag
  );
}

// PLACE PIECE

function placePiece(shape, startRow, startCol, index) {
  shape.forEach(([r, c]) => {
    board[startRow + r][startCol + c] = true;
  });

  pieces[index].used = true;

  updateScore(shape.length);

  playSound(550);

  clearLines();

  renderBoard();
  renderPieces();

  if (pieces.every(piece => piece.used)) {
    generatePieces();
  }

  checkGameOver();
}

// CLEAR ROWS AND COLUMNS

function clearLines() {
  const fullRows = [];
  const fullCols = [];

  for (let r = 0; r < SIZE; r++) {
    if (board[r].every(Boolean)) {
      fullRows.push(r);
    }
  }

  for (let c = 0; c < SIZE; c++) {
    if (board.every(row => row[c])) {
      fullCols.push(c);
    }
  }

  const cleared = new Set();

  fullRows.forEach(r => {
    for (let c = 0; c < SIZE; c++) {
      cleared.add(`${r}-${c}`);
    }
  });

  fullCols.forEach(c => {
    for (let r = 0; r < SIZE; r++) {
      cleared.add(`${r}-${c}`);
    }
  });

  if (cleared.size === 0) return;

  cleared.forEach(key => {
    const [r, c] = key.split("-").map(Number);
    board[r][c] = false;
  });

  const lines = fullRows.length + fullCols.length;

  updateScore(lines * 10 + cleared.size);

  showCombo(lines);

  playSound(750);
}

// COMBO

function showCombo(lines) {
  const messages = [
    "",
    "NICE!",
    "GREAT!",
    "AWESOME!",
    "AMAZING!",
    "UNBELIEVABLE!"
  ];

  comboLabel.textContent =
    messages[Math.min(lines, messages.length - 1)] ||
    "AWESOME!";

  if (animationEnabled) {
    comboLabel.classList.remove("show");

    void comboLabel.offsetWidth;

    comboLabel.classList.add("show");
  }

  gameMessage.innerHTML =
    `<span>✦</span> ${lines} LINE(S) CLEARED!`;
}

// GAME OVER

function checkGameOver() {
  const remaining = pieces.filter(piece => !piece.used);

  if (remaining.length === 0) return;

  const hasMove = remaining.some(piece => {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (canPlace(piece.shape, r, c)) {
          return true;
        }
      }
    }

    return false;
  });

  if (!hasMove) {
    setTimeout(showGameOver, 300);
  }
}

function showGameOver() {
  finalScore.textContent = score;
  finalBest.textContent = bestScore;

  gameOverModal.classList.add("active");

  playSound(250);
}

// RESTART

function restartGame() {
  score = 0;

  scoreElement.textContent = "0";
  bestScoreElement.textContent = bestScore;

  gameOverModal.classList.remove("active");

  gameMessage.innerHTML =
    "<span>✦</span> Drag blocks to the board";

  createEmptyBoard();
  createBoard();
  generatePieces();

  playSound(450);
}

// SETTINGS

document.getElementById("soundBtn").addEventListener(
  "click",
  () => {
    soundEnabled = !soundEnabled;

    document.getElementById("soundBtn").textContent =
      soundEnabled ? "🔊" : "🔇";

    document.getElementById("settingSound").textContent =
      soundEnabled ? "ON" : "OFF";

    document.getElementById("settingSound").classList.toggle(
      "active",
      soundEnabled
    );

    playSound(500);
  }
);

document.getElementById("settingsBtn").addEventListener(
  "click",
  () => {
    settingsModal.classList.add("active");
  }
);

document.getElementById("closeSettings").addEventListener(
  "click",
  closeSettings
);

document.getElementById("closeSettingsBtn").addEventListener(
  "click",
  closeSettings
);

function closeSettings() {
  settingsModal.classList.remove("active");
}

document.getElementById("settingSound").addEventListener(
  "click",
  () => {
    soundEnabled = !soundEnabled;

    const button = document.getElementById("settingSound");

    button.textContent = soundEnabled ? "ON" : "OFF";
    button.classList.toggle("active", soundEnabled);

    document.getElementById("soundBtn").textContent =
      soundEnabled ? "🔊" : "🔇";

    playSound(500);
  }
);

document.getElementById("settingAnimation").addEventListener(
  "click",
  () => {
    animationEnabled = !animationEnabled;

    const button = document.getElementById("settingAnimation");

    button.textContent = animationEnabled ? "ON" : "OFF";
    button.classList.toggle("active", animationEnabled);
  }
);

// BUTTONS

document.getElementById("restartBtn").addEventListener(
  "click",
  restartGame
);

document.getElementById("playAgainBtn").addEventListener(
  "click",
  restartGame
);

// START GAME

bestScoreElement.textContent = bestScore;

createEmptyBoard();
createBoard();
generatePieces();
