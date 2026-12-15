
const fields = [
  "locationInput",
  "characterInput",
  "dialogueInput",
  "subtitleInput",
  "environment",
  "camera",
  "lighting",
  "grain"
];

const defaults = {
  locationInput: "NEW YORK — 02:13 AM",
  characterInput: "THE STRANGER",
  dialogueInput: '"You weren\'t supposed to come back."',
  subtitleInput: "THE NIGHT NEVER FORGETS.",
  environment: "city",
  camera: "wide",
  lighting: "dramatic",
  grain: 35
};

let scenes = [{ ...defaults }];
let current = 0;

const $ = id => document.getElementById(id);

function saveCurrent() {
  fields.forEach(id => {
    scenes[current][id] = $(id).value;
  });
}

function loadScene(index) {
  current = index;

  fields.forEach(id => {
    $(id).value = scenes[current][id];
  });

  render();
  renderStoryboard();
}

function render() {
  const scene = scenes[current];

  $("sceneLocation").textContent = scene.locationInput;
  $("character").textContent = scene.characterInput;
  $("dialogue").textContent = scene.dialogueInput;
  $("subtitle").textContent = scene.subtitleInput;

  $("sceneNumber").textContent =
    `SCENE ${String(current + 1).padStart(2, "0")}`;

  $("cameraLabel").textContent =
    scene.camera.toUpperCase() + " SHOT";

  const frame = $("filmFrame");

  const environments = {
    city: "radial-gradient(ellipse at 50% 90%, #a04d32, transparent 60%), linear-gradient(130deg,#101a28,#35404b,#08090e)",
    desert: "radial-gradient(ellipse at 50% 80%, #f5a34f, transparent 60%), linear-gradient(#5c2c32,#b56a44,#17151c)",
    forest: "radial-gradient(ellipse at 50% 85%, #416d42, transparent 65%), linear-gradient(135deg,#091a13,#273c2c,#050a08)",
    space: "radial-gradient(circle at 65% 40%,#754baf,transparent 30%), linear-gradient(135deg,#060716,#1c1741,#020208)",
    warehouse: "radial-gradient(ellipse at 50% 75%,#a17d4a,transparent 55%), linear-gradient(135deg,#27231c,#555044,#090909)",
    ocean: "radial-gradient(ellipse at 50% 85%,#3d9ba7,transparent 60%), linear-gradient(135deg,#081a30,#164b6b,#020b16)"
  };

  frame.style.background = environments[scene.environment];

  const lighting = {
    dramatic: "brightness(.7) contrast(1.4)",
    soft: "brightness(1.15) saturate(.8)",
    cold: "brightness(.85) hue-rotate(20deg)",
    warm: "brightness(1.05) sepia(.35)"
  };

  frame.style.filter = lighting[scene.lighting];

  frame.style.transform =
    scene.camera === "close" ? "scale(1.03)" :
    scene.camera === "low" ? "perspective(500px) rotateX(-3deg)" :
    scene.camera === "overhead" ? "perspective(500px) rotateX(3deg)" :
    "none";

  frame.style.setProperty("--grain", scene.grain / 100);
}

function renderStoryboard() {
  $("sceneList").innerHTML = "";

  scenes.forEach((scene, index) => {
    const card = document.createElement("button");
    card.className = "scene-card" +
      (index === current ? " selected" : "");

    const thumb = document.createElement("div");
    thumb.className = "scene-thumb";

    const title = document.createElement("strong");
    title.textContent = `SCENE ${String(index + 1).padStart(2, "0")}`;

    const subtitle = document.createElement("small");
    subtitle.textContent = scene.locationInput;

    card.append(thumb, title, subtitle);
    card.onclick = () => {
      saveCurrent();
      loadScene(index);
    };

    $("sceneList").appendChild(card);
  });

  $("sceneCount").textContent =
    `${scenes.length} SCENE${scenes.length === 1 ? "" : "S"}`;
}

fields.forEach(id => {
  $(id).addEventListener("input", () => {
    saveCurrent();
    render();
    renderStoryboard();
  });
});

$("addScene").onclick = () => {
  saveCurrent();

  scenes.push({ ...defaults });
  loadScene(scenes.length - 1);
};

$("deleteScene").onclick = () => {
  if (scenes.length === 1) {
    alert("A storyboard must have at least one scene.");
    return;
  }

  scenes.splice(current, 1);
  loadScene(Math.max(0, current - 1));
};

$("export").onclick = () => {
  saveCurrent();

  const width = 960;
  const height = 540;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  canvas.width = width * 2;
  canvas.height = height * Math.ceil(scenes.length / 2);

  scenes.forEach((scene, index) => {
    const x = (index % 2) * width;
    const y = Math.floor(index / 2) * height;

    const palettes = {
      city: ["#101a28", "#a04d32"],
      desert: ["#5c2c32", "#f5a34f"],
      forest: ["#091a13", "#416d42"],
      space: ["#060716", "#754baf"],
      warehouse: ["#27231c", "#a17d4a"],
      ocean: ["#081a30", "#3d9ba7"]
    };

    const palette = palettes[scene.environment] || palettes.city;
    const gradient = ctx.createLinearGradient(x, y, x + width, y + height);
    gradient.addColorStop(0, palette[0]);
    gradient.addColorStop(1, palette[1]);

    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, width, height);

    ctx.fillStyle = "#000";
    ctx.fillRect(x, y, width, 48);
    ctx.fillRect(x, y + height - 48, width, 48);

    ctx.textAlign = "center";
    ctx.fillStyle = "#e6b879";
    ctx.font = "18px Arial";
    ctx.fillText(scene.locationInput, x + width / 2, y + 130);

    ctx.fillStyle = "#fff";
    ctx.font = "bold 50px Georgia";
    ctx.fillText(scene.characterInput, x + width / 2, y + 250, width - 70);

    ctx.font = "italic 24px Georgia";
    ctx.fillText(scene.dialogueInput, x + width / 2, y + 320, width - 90);

    ctx.fillStyle = "#e6b879";
    ctx.font = "16px Arial";
    ctx.fillText(scene.subtitleInput, x + width / 2, y + 420);

    ctx.textAlign = "left";
    ctx.fillStyle = "#aaa";
    ctx.font = "13px Arial";
    ctx.fillText(`SCENE ${index + 1}`, x + 25, y + 28);
  });

  const link = document.createElement("a");
  link.download = "framebreak-storyboard.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
};

render();
renderStoryboard();
