
const content = document.getElementById("content");

let inspected = {
  recorder: false,
  audio: false,
  radar: false
};

let reportSubmitted = false;

const tabs = document.querySelectorAll(".tab");

function showTab(name) {
  tabs.forEach(tab => {
    tab.classList.toggle("active", tab.dataset.tab === name);
  });

  if (name === "recorder") showRecorder();
  if (name === "audio") showAudio();
  if (name === "radar") showRadar();
  if (name === "report") showReport();
}

tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    showTab(tab.dataset.tab);
  });
});

function showRecorder() {
  inspected.recorder = true;

  content.innerHTML = `
    <p class="section-label">01 / FLIGHT DATA RECORDER</p>

    <div class="data-grid">
      <div class="data-card">
        <span>ALTITUDE</span>
        <strong>31,400 FT</strong>
      </div>

      <div class="data-card">
        <span>AIRSPEED</span>
        <strong>462 KT</strong>
      </div>

      <div class="data-card">
        <span>ENGINE 1</span>
        <strong>94%</strong>
      </div>

      <div class="data-card">
        <span>ENGINE 2</span>
        <strong>94%</strong>
      </div>

      <div class="data-card">
        <span>HEADING</span>
        <strong>274°</strong>
      </div>

      <div class="data-card">
        <span>RECORDER</span>
        <strong>PARTIAL</strong>
      </div>
    </div>

    <div class="log">
02:42:10 — NORMAL FLIGHT
02:42:24 — MINOR PRESSURE VARIATION
02:42:39 — AUTOPILOT DISENGAGED
02:42:51 — UNKNOWN SIGNAL DETECTED
02:43:00 — DATA INTERRUPTION
    </div>

    <p class="entry">
      The recorder indicates that the aircraft was operating normally
      before an unexpected signal appeared.
    </p>
  `;
}

function showAudio() {
  inspected.audio = true;

  content.innerHTML = `
    <p class="section-label">02 / COCKPIT VOICE RECORDER</p>

    <div class="entry">
      <time>02:42:24 — CAPTAIN</time>
      <p>"Check the pressure readings. Something isn't right."</p>
    </div>

    <div class="entry">
      <time>02:42:39 — FIRST OFFICER</time>
      <p>"Autopilot is off. I didn't disengage it."</p>
    </div>

    <div class="entry">
      <time>02:42:51 — UNKNOWN VOICE</time>
      <p>"Flight 702, do not change your heading."</p>
    </div>

    <div class="entry">
      <time>02:42:56 — CAPTAIN</time>
      <p>"Who is transmitting? We're not receiving any traffic."</p>
    </div>

    <div class="entry">
      <time>02:43:00 — UNKNOWN</time>
      <p> [RECORDING CORRUPTED]</p>
    </div>

    <div class="log">
AUDIO ANALYSIS:
The unknown voice does not match either
registered crew member.
    </div>
  `;
}

function showRadar() {
  inspected.radar = true;

  content.innerHTML = `
    <p class="section-label">03 / RADAR RECONSTRUCTION</p>

    <div class="log">
02:42:10 — FLIGHT 702 DETECTED
02:42:30 — TRACK STABLE
02:42:51 — SECOND SIGNAL DETECTED
02:42:55 — SECOND SIGNAL MERGES
02:43:00 — FLIGHT 702 LOST
    </div>

    <div class="entry">
      <time>RADAR OPERATOR REPORT</time>
      <p>
        A second unidentified signal appeared close to Flight 702.
        The signal appeared to merge with the aircraft's position
        immediately before contact was lost.
      </p>
    </div>

    <div class="entry">
      <time>IMPORTANT DISCREPANCY</time>
      <p>
        The second signal was not visible on the neighboring
        radar station's records.
      </p>
    </div>
  `;
}

function showReport() {
  content.innerHTML = `
    <p class="section-label">04 / OFFICIAL INVESTIGATION REPORT</p>

    <p style="font-size:12px;color:#82949b;line-height:2">
      Review all three evidence sources and submit your explanation.
      Your conclusion determines the case outcome.
    </p>

    <label for="theory">PRIMARY THEORY</label>
    <select id="theory">
      <option value="">Choose your theory</option>
      <option value="mechanical">Mechanical failure</option>
      <option value="interference">External signal interference</option>
      <option value="crew">Crew intervention</option>
      <option value="unknown">Unidentified event</option>
    </select>

    <label for="notes">INVESTIGATOR NOTES</label>
    <textarea id="notes" placeholder="Explain what you believe happened..."></textarea>

    <button class="action" id="submit">SUBMIT FINAL REPORT ↗</button>

    <div id="outcome" class="log">
${reportSubmitted ? "REPORT ALREADY SUBMITTED." : "AWAITING INVESTIGATOR CONCLUSION."}
    </div>
  `;

  document.getElementById("submit").addEventListener("click", submitReport);
}

function submitReport() {
  if (reportSubmitted) return;

  const theory = document.getElementById("theory").value;
  const notes = document.getElementById("notes").value.trim();

  if (!theory || notes.length < 10) {
    alert("Select a theory and write at least 10 characters of notes.");
    return;
  }

  if (!Object.values(inspected).every(Boolean)) {
    alert("You must inspect the recorder, audio and radar first.");
    return;
  }

  reportSubmitted = true;

  const outcomes = {
    mechanical: "The mechanical failure theory is inconsistent with the simultaneous unknown signal. CASE UNRESOLVED.",
    interference: "External signal interference is the strongest available explanation. But the second radar signal remains unexplained.",
    crew: "The crew intervention theory does not explain the second signal. Additional evidence is required.",
    unknown: "You refused to force a conclusion. The event remains officially unexplained."
  };

  document.getElementById("outcome").textContent =
    "REPORT ACCEPTED\n\n" + outcomes[theory] +
    "\n\nNEW EVIDENCE RECEIVED:\nA message was recovered from the recorder.\n\n'WE WERE NOT THE FIRST FLIGHT.'";
}

showTab("recorder");
