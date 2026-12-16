
const $ = id => document.getElementById(id);

let lastResult = null;

const demoA = `function calculateTotal(price, quantity) {
  const tax = 0.18;
  const total = price * quantity;
  return total + total * tax;
}

function greet(name) {
  return "Hello " + name;
}

console.log(calculateTotal(100, 2));`;

const demoB = `function calculateTotal(price, quantity) {
  const tax = 0.12;
  const discount = 10;
  const total = price * quantity;
  return total + total * tax - discount;
}

function greet(name) {
  return "Welcome " + name;
}

function farewell(name) {
  return "Goodbye " + name;
}

console.log(calculateTotal(100, 2));`;

function tokenize(text) {
  return text.match(/\s+|[^\s]+/g) || [];
}

// Find an optimal line alignment using longest common subsequence.
// A fallback prevents excessive memory use for very large inputs.
function alignLines(a, b) {
  const n = a.length;
  const m = b.length;

  if ((n + 1) * (m + 1) > 4000000) {
    const result = [];
    const limit = Math.min(n, m);

    for (let i = 0; i < limit; i++) {
      if (a[i] === b[i]) result.push({ type: "same", a: a[i], b: b[i] });
      else {
        result.push({ type: "remove", a: a[i] });
        result.push({ type: "add", b: b[i] });
      }
    }

    for (let i = limit; i < n; i++) result.push({ type: "remove", a: a[i] });
    for (let i = limit; i < m; i++) result.push({ type: "add", b: b[i] });

    return result;
  }

  const dp = Array.from({ length: n + 1 }, () =>
    new Uint32Array(m + 1)
  );

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j]
        ? 1 + dp[i + 1][j + 1]
        : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const result = [];
  let i = 0;
  let j = 0;

  while (i < n && j < m) {
    if (a[i] === b[j]) {
      result.push({ type: "same", a: a[i], b: b[j] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: "remove", a: a[i] });
      i++;
    } else {
      result.push({ type: "add", b: b[j] });
      j++;
    }
  }

  while (i < n) result.push({ type: "remove", a: a[i++] });
  while (j < m) result.push({ type: "add", b: b[j++] });

  return result;
}

function compare() {
  const a = $("inputA").value.split("\n");
  const b = $("inputB").value.split("\n");

  const aligned = alignLines(a, b);

  let added = 0;
  let removed = 0;
  let same = 0;
  let changed = 0;

  const display = [];

  // Pair adjacent removed and added lines as modifications.
  for (let i = 0; i < aligned.length;) {
    if (aligned[i].type === "same") {
      display.push({
        type: "same",
        old: aligned[i].a,
        new: aligned[i].b
      });
      same++;
      i++;
      continue;
    }

    const removals = [];
    const additions = [];

    while (i < aligned.length && aligned[i].type !== "same") {
      if (aligned[i].type === "remove") removals.push(aligned[i].a);
      else additions.push(aligned[i].b);
      i++;
    }

    const pairs = Math.min(removals.length, additions.length);

    for (let j = 0; j < pairs; j++) {
      display.push({
        type: "changed",
        old: removals[j],
        new: additions[j]
      });
      changed++;
    }

    for (let j = pairs; j < removals.length; j++) {
      display.push({ type: "remove", old: removals[j] });
      removed++;
    }

    for (let j = pairs; j < additions.length; j++) {
      display.push({ type: "add", new: additions[j] });
      added++;
    }
  }

  const onlyRemovals = display.filter(item => item.type === "remove").length;
  const onlyAdditions = display.filter(item => item.type === "add").length;

  $("added").textContent = onlyAdditions;
  $("removed").textContent = onlyRemovals;
  $("same").textContent = same;
  $("changed").textContent = changed;

  renderOutput(display);

  lastResult = {
    display,
    names: [$("nameA").value, $("nameB").value],
    totals: { added: onlyAdditions, removed: onlyRemovals, same, changed }
  };

  $("status").textContent = "COMPARISON COMPLETE";
}

function wordDifference(oldText, newText) {
  const oldWords = tokenize(oldText);
  const newWords = tokenize(newText);

  const aligned = alignLines(oldWords, newWords);

  const oldHTML = [];
  const newHTML = [];

  aligned.forEach(item => {
    if (item.type === "same") {
      oldHTML.push(escapeHTML(item.a));
      newHTML.push(escapeHTML(item.b));
    } else if (item.type === "remove") {
      oldHTML.push(`<mark class="word-removed">${escapeHTML(item.a)}</mark>`);
    } else {
      newHTML.push(`<mark class="word-added">${escapeHTML(item.b)}</mark>`);
    }
  });

  return [oldHTML.join(""), newHTML.join("")];
}

function escapeHTML(text) {
  return String(text).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function renderOutput(display) {
  const output = $("output");
  output.innerHTML = "";

  let oldLine = 0;
  let newLine = 0;

  display.forEach(item => {
    const row = document.createElement("div");
    row.className = "diff-line";

    let type = item.type;
    let oldHTML = "";
    let newHTML = "";
    let symbol = " ";

    if (type === "same") {
      oldLine++;
      newLine++;
      oldHTML = escapeHTML(item.old);
      newHTML = escapeHTML(item.new);
    } else if (type === "changed") {
      oldLine++;
      newLine++;
      symbol = "~";

      const [left, right] = wordDifference(item.old, item.new);
      oldHTML = left;
      newHTML = right;
    } else if (type === "remove") {
      oldLine++;
      symbol = "-";
      oldHTML = escapeHTML(item.old);
    } else {
      newLine++;
      symbol = "+";
      newHTML = escapeHTML(item.new);
    }

    const leftNumber = type === "add" ? "" : oldLine;
    const rightNumber = type === "remove" ? "" : newLine;

    row.classList.add(type === "changed" ? "remove" : type);

    const values = [
      leftNumber,
      rightNumber,
      symbol,
      oldHTML || newHTML
    ];

    values.forEach((value, index) => {
      const span = document.createElement("span");
      span.className = index < 2 ? "number" : index === 2 ? "symbol" : "";
      if (index === 3) span.innerHTML = value;
      else span.textContent = value;
      row.appendChild(span);
    });

    if (type === "changed") {
      const newRow = document.createElement("div");
      newRow.className = "diff-line add";

      const values2 = ["", newLine, "+", newHTML];

      values2.forEach((value, index) => {
        const span = document.createElement("span");
        span.className = index < 2 ? "number" : index === 2 ? "symbol" : "";
        if (index === 3) span.innerHTML = value;
        else span.textContent = value;
        newRow.appendChild(span);
      });

      output.append(row, newRow);
    } else {
      output.appendChild(row);
    }
  });

  if (!display.length) {
    output.innerHTML = '<div class="empty">No differences found.</div>';
  }
}

async function loadFile(inputId, nameId, textareaId) {
  const file = $(inputId).files[0];
  if (!file) return;

  if (file.size > 2 * 1024 * 1024) {
    alert("For this version, choose a text file under 2 MB.");
    $(inputId).value = "";
    return;
  }

  const content = await file.text();
  $(nameId).value = file.name;
  $(textareaId).value = content;
}

$("fileA").onchange = () => loadFile("fileA", "nameA", "inputA");
$("fileB").onchange = () => loadFile("fileB", "nameB", "inputB");

$("compare").onclick = compare;

$("example").onclick = () => {
  $("inputA").value = demoA;
  $("inputB").value = demoB;
  $("nameA").value = "original.js";
  $("nameB").value = "modified.js";
  compare();
};

$("clear").onclick = () => {
  $("inputA").value = "";
  $("inputB").value = "";
  $("nameA").value = "original.txt";
  $("nameB").value = "modified.txt";

  ["added", "removed", "same", "changed"].forEach(id => {
    $(id).textContent = "0";
  });

  $("output").innerHTML =
    '<div class="empty">No comparison performed yet.</div>';

  $("status").textContent = "AWAITING INPUT";
  lastResult = null;
};

$("report").onclick = () => {
  if (!lastResult) {
    alert("Run a comparison first.");
    return;
  }

  const { display, names, totals } = lastResult;

  const report = [
    "FORENSIC//DIFF — INVESTIGATION REPORT",
    "======================================",
    `Original: ${names[0]}`,
    `Modified: ${names[1]}`,
    "",
    `Added lines: ${totals.added}`,
    `Removed lines: ${totals.removed}`,
    `Changed lines: ${totals.changed}`,
    `Unchanged lines: ${totals.same}`,
    "",
    "COMPARISON:",
    "-----------",
    ...display.map(item => {
      if (item.type === "same") return `  ${item.old}`;
      if (item.type === "changed") {
        return `- ${item.old}\n+ ${item.new}`;
      }
      if (item.type === "remove") return `- ${item.old}`;
      return `+ ${item.new}`;
    })
  ].join("\n");

  const blob = new Blob([report], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "forensic-diff-report.txt";
  link.click();

  URL.revokeObjectURL(url);
};
