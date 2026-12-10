
const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");

const SIZE = 7;
const CELL = 80;

const levels = [
  {
    target: [6, 1],
    mirrors: [
      [2, 3, "\\"],
      [2, 1, "\\"]
    ],
    hint: "Two mirrors. Find the route to the crystal."
  },
  {
    target: [6, 1],
    mirrors: [
      [2, 3, "\\"],
      [2, 1, "\\"],
      [5, 5, "/"]
    ],
    hint: "A decoy mirror has entered the board."
  },
  {
    target: [6, 1],
    mirrors: [
      [2, 3, "\\"],
      [2, 1, "\\"],
      [4, 5, "\\"],
      [5, 3, "/"]
    ],
    hint: "Four mirrors. Only two are on the correct route."
  },
  {
    target: [6, 1],
    mirrors: [
      [2, 3, "\\"],
      [2, 1, "\\"],
      [4, 5, "/"],
      [5, 3, "\\"],
      [1, 5, "/"]
    ],
    hint: "More distractions. Watch the beam carefully."
  },
  {
    target: [6, 1],
    mirrors: [
      [2, 3, "\\"],
      [2, 1, "\\"],
      [4, 5, "\\"],
      [5, 3, "/"],
      [1, 5, "\\"],
      [5, 5, "/"]
    ],
    hint: "Final experiment. Complete the light path."
  }
];

let levelIndex = 0;
let mirrors = [];
let moves = 0;
let history = [];
let completed = false;

const levelText = document.getElementById("level");
const movesText = document.getElementById("moves");
const message = document.getElementById("message");
const hint = document.getElementById("hint");
const nextButton = document.getElementById("next");

function loadLevel(index) {
  levelIndex = index;

  mirrors = levels[index].mirrors.map(([x, y, dir]) => ({
    x, y, dir
  }));

  moves = 0;
  history = [];
  completed = false;

  levelText.textContent =
    `${String(index + 1).padStart(2, "0")} / 05`;

  movesText.textContent = moves;
  message.textContent = "CONNECT THE LIGHT TO THE CRYSTAL";
  hint.textContent = levels[index].hint;
  nextButton.disabled = true;

  draw();
}

function saveHistory() {
  history.push({
    mirrors: mirrors.map(m => ({ ...m })),
    moves
  });
}

function rotateMirror(mirror) {
  mirror.dir = mirror.dir === "/" ? "\\" : "/";
}

function traceBeam() {
  const path = [];

  // Light starts at the left edge, travelling right.
  let x = 0;
  let y = 3;
  let dx = 1;
  let dy = 0;

  const visited = new Set();
  const target = levels[levelIndex].target;

  for (let step = 0; step < 100; step++) {
    const key = `${x},${y},${dx},${dy}`;

    if (visited.has(key)) break;
    visited.add(key);

    path.push({ x, y });

    if (x === target[0] && y === target[1]) {
      return { path, success: true };
    }

    const mirror = mirrors.find(m => m.x === x && m.y === y);

    if (mirror) {
      if (mirror.dir === "/") {
        const oldDx = dx;
        dx = -dy;
        dy = -oldDx;
      } else {
        const oldDx = dx;
        dx = dy;
        dy = oldDx;
      }
    }

    x += dx;
    y += dy;

    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) {
      break;
    }
  }

  return { path, success: false };
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Background.
  ctx.fillStyle = "#090f1b";
  ctx.fillRect(0, 0, 560, 560);

  // Grid.
  ctx.strokeStyle = "#1a2b40";
  ctx.lineWidth = 1;

  for (let i = 0; i <= SIZE; i++) {
    ctx.beginPath();
    ctx.moveTo(i * CELL, 0);
    ctx.lineTo(i * CELL, 560);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i * CELL);
    ctx.lineTo(560, i * CELL);
    ctx.stroke();
  }

  const target = levels[levelIndex].target;

  // Crystal.
  const tx = target[0] * CELL + CELL / 2;
  const ty = target[1] * CELL + CELL / 2;

  ctx.save();
  ctx.shadowBlur = 24;
  ctx.shadowColor = "#b58aff";
  ctx.fillStyle = "#b58aff";
  ctx.beginPath();
  ctx.moveTo(tx, ty - 19);
  ctx.lineTo(tx + 17, ty);
  ctx.lineTo(tx, ty + 19);
  ctx.lineTo(tx - 17, ty);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Emitter.
  ctx.save();
  ctx.shadowBlur = 20;
  ctx.shadowColor = "#56f5e9";
  ctx.fillStyle = "#56f5e9";
  ctx.beginPath();
  ctx.arc(CELL / 2, 3 * CELL + CELL / 2, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Laser beam.
  const result = traceBeam();

  if (result.path.length > 0) {
    ctx.save();
    ctx.beginPath();

    result.path.forEach((point, index) => {
      const px = point.x * CELL + CELL / 2;
      const py = point.y * CELL + CELL / 2;

      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });

    ctx.strokeStyle = "#56f5e9";
    ctx.lineWidth = 4;
    ctx.shadowBlur = 18;
    ctx.shadowColor = "#56f5e9";
    ctx.stroke();
    ctx.restore();
  }

  // Mirrors.
  mirrors.forEach(mirror => {
    const cx = mirror.x * CELL + CELL / 2;
    const cy = mirror.y * CELL + CELL / 2;

    ctx.save();
    ctx.strokeStyle = "#ff7bc8";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#ff7bc8";

    ctx.beginPath();

    if (mirror.dir === "/") {
      ctx.moveTo(cx - 19, cy + 19);
      ctx.lineTo(cx + 19, cy - 19);
    } else {
      ctx.moveTo(cx - 19, cy - 19);
      ctx.lineTo(cx + 19, cy + 19);
    }

    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#ffffff";
    ctx.font = "10px monospace";
    ctx.textAlign = "center";
    ctx.fillText("↻", cx, cy + 32);
  });

  if (result.success && !completed) {
    completeLevel();
  }
}

function completeLevel() {
  completed = true;

  message.textContent = "CRYSTAL ACTIVATED";
  hint.textContent =
    `LEVEL COMPLETE — ${moves} MIRROR ROTATIONS`;

  nextButton.disabled = false;
}

canvas.addEventListener("click", event => {
  if (completed) return;

  const rect = canvas.getBoundingClientRect();

  const x = Math.floor(
    ((event.clientX - rect.left) / rect.width) * SIZE
  );

  const y = Math.floor(
    ((event.clientY - rect.top) / rect.height) * SIZE
  );

  const mirror = mirrors.find(m => m.x === x && m.y === y);

  if (!mirror) return;

  saveHistory();
  rotateMirror(mirror);
  moves++;

  movesText.textContent = moves;
  message.textContent = "BEAM ROUTE UPDATED";

  draw();
});

document.getElementById("undo").addEventListener("click", () => {
  if (history.length === 0 || completed) return;

  const previous = history.pop();

  mirrors = previous.mirrors;
  moves = previous.moves;

  movesText.textContent = moves;
  message.textContent = "LAST MOVE REVERSED";

  draw();
});

document.getElementById("restart").addEventListener("click", () => {
  loadLevel(levelIndex);
});

nextButton.addEventListener("click", () => {
  if (!completed) return;

  if (levelIndex < levels.length - 1) {
    loadLevel(levelIndex + 1);
  } else {
    message.textContent = "ALL EXPERIMENTS COMPLETE";
    hint.textContent =
      "You mastered all five experiments. The light is yours.";
    nextButton.disabled = true;
  }
});

loadLevel(0);
