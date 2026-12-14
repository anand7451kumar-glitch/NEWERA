
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

let master;
let analyser;
let filterNode;
let animationId;

function setupAudio() {
  if (master) return;

  master = audioContext.createGain();
  filterNode = audioContext.createBiquadFilter();
  analyser = audioContext.createAnalyser();

  filterNode.type = "lowpass";
  filterNode.frequency.value = 1500;

  master.gain.value = 0.3;
  analyser.fftSize = 256;

  filterNode.connect(master);
  master.connect(analyser);
  analyser.connect(audioContext.destination);

  document.getElementById("engineStatus").textContent = "ENGINE ONLINE";
  visualize();
}

async function activateAudio() {
  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }
  setupAudio();
}

const notes = [
  { key: "A", name: "C4", freq: 261.63 },
  { key: "S", name: "D4", freq: 293.66 },
  { key: "D", name: "E4", freq: 329.63 },
  { key: "F", name: "F4", freq: 349.23 },
  { key: "G", name: "G4", freq: 392.00 },
  { key: "H", name: "A4", freq: 440.00 },
  { key: "J", name: "B4", freq: 493.88 },
  { key: "K", name: "C5", freq: 523.25 }
];

const keysContainer = document.getElementById("keys");
const activeNotes = new Map();

notes.forEach(note => {
  const button = document.createElement("button");
  button.className = "key";
  button.innerHTML = `${note.key}<span>${note.name}</span>`;

  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    playNote(note);
  });

  button.addEventListener("pointerup", () => stopNote(note.key));
  button.addEventListener("pointerleave", () => stopNote(note.key));

  keysContainer.appendChild(button);
});

function playNote(note) {
  activateAudio();

  stopNote(note.key);

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = document.getElementById("wave").value;
  oscillator.frequency.value = note.freq;

  gain.gain.setValueAtTime(0, audioContext.currentTime);
  gain.gain.linearRampToValueAtTime(
    Number(document.getElementById("volume").value) / 100,
    audioContext.currentTime + 0.02
  );

  oscillator.connect(gain);
  gain.connect(filterNode);

  oscillator.start();

  activeNotes.set(note.key, { oscillator, gain });

  const button = [...keysContainer.children].find(
    item => item.textContent.startsWith(note.key)
  );
  if (button) button.classList.add("active");
}

function stopNote(key) {
  const voice = activeNotes.get(key);
  if (!voice) return;

  const now = audioContext.currentTime;
  voice.gain.gain.cancelScheduledValues(now);
  voice.gain.gain.setTargetAtTime(0, now, 0.04);

  voice.oscillator.stop(now + 0.2);
  activeNotes.delete(key);

  const button = [...keysContainer.children].find(
    item => item.textContent.startsWith(key)
  );
  if (button) button.classList.remove("active");
}

window.addEventListener("keydown", event => {
  if (event.repeat || event.target.tagName === "INPUT" ||
      event.target.tagName === "SELECT") return;

  const note = notes.find(n => n.key.toLowerCase() === event.key.toLowerCase());
  if (note) playNote(note);
});

window.addEventListener("keyup", event => {
  const note = notes.find(n => n.key.toLowerCase() === event.key.toLowerCase());
  if (note) stopNote(note.key);
});

document.getElementById("volume").oninput = event => {
  const value = Number(event.target.value);
  document.getElementById("volumeValue").textContent = value + "%";
  if (master) master.gain.setTargetAtTime(value / 100, audioContext.currentTime, 0.03);
};

document.getElementById("filter").oninput = event => {
  const value = Number(event.target.value);
  document.getElementById("filterValue").textContent = value + " Hz";
  if (filterNode) filterNode.frequency.setTargetAtTime(value, audioContext.currentTime, 0.03);
};

function visualize() {
  if (!analyser) return;

  const canvas = document.getElementById("visualizer");
  const ctx = canvas.getContext("2d");
  const data = new Uint8Array(analyser.frequencyBinCount);

  function draw() {
    animationId = requestAnimationFrame(draw);
    analyser.getByteFrequencyData(data);

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const dpr = window.devicePixelRatio || 1;

    if (canvas.width !== Math.floor(width * dpr) ||
        canvas.height !== Math.floor(height * dpr)) {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const barWidth = width / data.length;

    data.forEach((value, index) => {
      const barHeight = value / 255 * height;
      ctx.fillStyle = index < 15 ? "#b8ff70" :
                      index < 45 ? "#38d9c5" : "#9b82ff";

      ctx.fillRect(
        index * barWidth,
        height - barHeight,
        Math.max(1, barWidth - 2),
        barHeight
      );
    });

    const average = (start, end) => {
      const part = data.slice(start, end);
      return part.length
        ? Math.round(part.reduce((a, b) => a + b, 0) / part.length)
        : 0;
    };

    document.getElementById("low").textContent = average(0, 15);
    document.getElementById("mid").textContent = average(15, 45);
    document.getElementById("high").textContent = average(45, 100);
  }

  cancelAnimationFrame(animationId);
  draw();
}

// Beat machine
const tracks = [
  { name: "KICK", frequency: 65, type: "kick" },
  { name: "SNARE", frequency: 180, type: "snare" },
  { name: "HI-HAT", frequency: 900, type: "hat" }
];

const pattern = tracks.map(() => Array(16).fill(false));
const sequencer = document.getElementById("sequencer");

let step = 0;
let beatTimer = null;
let beatPlaying = false;

tracks.forEach((track, row) => {
  const container = document.createElement("div");
  container.className = "track";

  const name = document.createElement("div");
  name.className = "track-name";
  name.textContent = track.name;

  const steps = document.createElement("div");
  steps.className = "steps";

  pattern[row].forEach((_, column) => {
    const button = document.createElement("button");
    button.className = "step";

    button.onclick = () => {
      pattern[row][column] = !pattern[row][column];
      button.classList.toggle("on", pattern[row][column]);
    };

    steps.appendChild(button);
  });

  container.append(name, steps);
  sequencer.appendChild(container);
});

function drumSound(type) {
  activateAudio();

  const now = audioContext.currentTime;
  const gain = audioContext.createGain();
  gain.connect(master);

  if (type === "kick") {
    const oscillator = audioContext.createOscillator();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(150, now);
    oscillator.frequency.exponentialRampToValueAtTime(40, now + 0.12);

    gain.gain.setValueAtTime(0.9, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    oscillator.connect(gain);
    oscillator.start(now);
    oscillator.stop(now + 0.25);
  } else {
    const buffer = audioContext.createBuffer(
      1, audioContext.sampleRate * 0.15, audioContext.sampleRate
    );

    const channel = buffer.getChannelData(0);
    for (let i = 0; i < channel.length; i++) {
      channel[i] = Math.random() * 2 - 1;
    }

    const noise = audioContext.createBufferSource();
    noise.buffer = buffer;

    const filter = audioContext.createBiquadFilter();
    filter.type = type === "hat" ? "highpass" : "lowpass";
    filter.frequency.value = type === "hat" ? 7000 : 1800;

    gain.gain.setValueAtTime(type === "hat" ? 0.25 : 0.55, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (type === "hat" ? 0.06 : 0.15));

    noise.connect(filter);
    filter.connect(gain);
    noise.start(now);
  }
}

function updateStepDisplay() {
  document.querySelectorAll(".step").forEach(button => {
    button.classList.remove("current");
  });

  document.querySelectorAll(".track").forEach(track => {
    track.children[1].children[step].classList.add("current");
  });
}

function tick() {
  tracks.forEach((track, row) => {
    if (pattern[row][step]) drumSound(track.type);
  });

  updateStepDisplay();
  step = (step + 1) % 16;
}

function startBeat() {
  stopBeat();
  activateAudio();

  beatPlaying = true;
  step = 0;

  const bpm = Math.max(50, Math.min(200,
    Number(document.getElementById("bpm").value) || 110
  ));

  tick();
  beatTimer = setInterval(tick, 60000 / bpm / 4);

  document.getElementById("playBeat").textContent = "▶ RESTART";
}

function stopBeat() {
  clearInterval(beatTimer);
  beatTimer = null;
  beatPlaying = false;

  document.querySelectorAll(".step").forEach(button => {
    button.classList.remove("current");
  });

  document.getElementById("playBeat").textContent = "▶ PLAY BEAT";
}

document.getElementById("playBeat").onclick = startBeat;
document.getElementById("stopBeat").onclick = stopBeat;

document.getElementById("clearBeat").onclick = () => {
  stopBeat();

  pattern.forEach((row, r) => {
    row.fill(false);
    document.querySelectorAll(".track")[r]
      .querySelectorAll(".step")
      .forEach(button => button.classList.remove("on"));
  });
};

document.getElementById("saveBeat").onclick = () => {
  const file = {
    bpm: Number(document.getElementById("bpm").value),
    tracks: tracks.map((track, index) => ({
      name: track.name,
      steps: [...pattern[index]]
    }))
  };

  const blob = new Blob([JSON.stringify(file, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "frequency-beat.json";
  link.click();
  URL.revokeObjectURL(url);
};
