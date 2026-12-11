
const evidenceData = [
  {
    id: 1,
    title: "The Arrival",
    description: "A taxi receipt stamped 21:10.",
    symbol: "🚕",
    time: 2110
  },
  {
    id: 2,
    title: "The Key",
    description: "Room 404's spare key. Missing from reception.",
    symbol: "🗝️",
    time: 2120
  },
  {
    id: 3,
    title: "The Photograph",
    description: "Two shadows. Only one person visible.",
    symbol: "📷",
    time: 2135
  },
  {
    id: 4,
    title: "The Message",
    description: "A handwritten note: 'I know what you did.'",
    symbol: "✉️",
    time: 2140
  },
  {
    id: 5,
    title: "The Footprint",
    description: "Wet footprints leading away from the room.",
    symbol: "👣",
    time: 2205
  },
  {
    id: 6,
    title: "The Last Light",
    description: "The building's power failed at 22:17.",
    symbol: "💡",
    time: 2217
  }
];

const evidence = document.getElementById("evidence");
const timeline = document.getElementById("timeline");
const found = document.getElementById("found");
const connections = document.getElementById("connections");
const result = document.getElementById("result");
const resultText = document.getElementById("result-text");

let placed = [];
let draggingId = null;

function createCard(item, inTimeline = false) {
  const card = document.createElement("article");

  card.className = "card";
  card.draggable = true;
  card.dataset.id = item.id;

  card.innerHTML = `
    <div class="photo photo-${item.id}">
      ${item.symbol}
    </div>
    <h4>${item.title}</h4>
    <p>${item.description}</p>
  `;

  card.addEventListener("dragstart", () => {
    draggingId = item.id;
    card.classList.add("dragging");
  });

  card.addEventListener("dragend", () => {
    draggingId = null;
    card.classList.remove("dragging");
  });

  if (inTimeline) {
    card.addEventListener("click", () => removeCard(item.id));
  }

  return card;
}

function renderArchive() {
  evidence.innerHTML = "";

  evidenceData.forEach(item => {
    if (!placed.includes(item.id)) {
      evidence.appendChild(createCard(item));
    }
  });

  found.textContent = `${placed.length} / 6`;
}

function renderTimeline() {
  timeline.innerHTML = "";

  if (placed.length === 0) {
    timeline.innerHTML =
      '<div class="empty">DROP YOUR PHOTOGRAPHS HERE</div>';
  }

  placed.forEach(id => {
    const item = evidenceData.find(e => e.id === id);

    if (item) {
      timeline.appendChild(createCard(item, true));
    }
  });

  updateConnections();
}

timeline.addEventListener("dragover", event => {
  event.preventDefault();
});

timeline.addEventListener("drop", event => {
  event.preventDefault();

  if (draggingId === null) return;
  if (placed.includes(draggingId)) return;

  placed.push(draggingId);

  renderArchive();
  renderTimeline();
});

function removeCard(id) {
  placed = placed.filter(item => item !== id);

  renderArchive();
  renderTimeline();
}

function updateConnections() {
  const count = Math.max(0, placed.length - 1);
  connections.textContent = count;
}

function analyze() {
  if (placed.length < 6) {
    result.querySelector("h2").textContent = "Not enough evidence.";
    resultText.textContent =
      "All six photographs must be placed before the investigation can be completed.";
    return;
  }

  const correctOrder = [...evidenceData]
    .sort((a, b) => a.time - b.time)
    .map(item => item.id);

  const perfect = placed.every(
    (id, index) => id === correctOrder[index]
  );

  result.querySelector("p").textContent =
    perfect ? "CASE SOLVED" : "EVIDENCE INCONSISTENCY";

  result.querySelector("h2").textContent =
    perfect
      ? "You found the missing night."
      : "Something doesn't add up.";

  if (perfect) {
    resultText.textContent =
      "21:10 — The visitor arrived. " +
      "21:20 — The spare key disappeared. " +
      "21:35 — A second shadow appeared. " +
      "21:40 — The warning was written. " +
      "22:05 — Someone left the building. " +
      "22:17 — The lights went out. " +
      "But there is one problem: the photographs show two shadows, " +
      "and the hotel only recorded one guest. " +
      "CASE 001 REMAINS OPEN.";
  } else {
    resultText.textContent =
      "Your timeline contradicts the evidence. " +
      "The photographs must be arranged chronologically. " +
      "Try again.";
  }
}

document.getElementById("analyze").addEventListener("click", analyze);

document.getElementById("reset").addEventListener("click", () => {
  placed = [];
  renderArchive();
  renderTimeline();

  result.querySelector("p").textContent = "INVESTIGATION PENDING";
  result.querySelector("h2").textContent = "The truth is incomplete.";
  resultText.textContent =
    "Place the photographs in chronological order.";
});

renderArchive();
renderTimeline();
