
const story = {

    start: {
        chapter: "EPISODE 01",
        title: "THE INCIDENT",
        location: "SECTOR 09",
        time: "03:17 AM",

        text: `Your computer receives an unknown transmission.

The world's communication networks have gone silent.

A message appears on your screen:

<span class="warning">DO NOT OPEN THE DOOR.</span>

You are inside an abandoned underground research facility.

A terminal is running nearby.`,

        choices: [
            ["terminal", "INVESTIGATE THE TERMINAL"],
            ["door", "OPEN THE SECURITY DOOR"],
            ["radio", "ANSWER THE RADIO"],
            ["hide", "HIDE IN THE STORAGE ROOM"]
        ]
    },

    terminal: {
        chapter: "EPISODE 01",
        title: "THE TERMINAL",
        location: "CONTROL ROOM",
        time: "03:18 AM",

        text: `You approach the terminal.

A folder named PROJECT_LAZARUS is open.

The files reveal something disturbing.`,

        terminal: `SYSTEM RECOVERY: 12%
USER: UNKNOWN
LAST OPERATOR: DR. ELIAS VOSS
FACILITY: COMPROMISED

PROJECT LAZARUS
incident_09.log
personnel_missing.csv
DO_NOT_TRUST_THE_VOICE.txt`,

        choices: [
            ["log", "RUN INCIDENT LOG"],
            ["security", "OVERRIDE SECURITY DOORS"],
            ["network", "RESTORE EXTERNAL NETWORK"]
        ]
    },

    log: {
        chapter: "EPISODE 01",
        title: "THE INCIDENT",
        location: "CONTROL ROOM",
        time: "03:18 AM",

        text: `The incident log opens.

A recording begins.

DR. ELIAS VOSS:
"We received a response. But it isn't coming from space.

It's coming from tomorrow."

The recording ends.

A new message appears.`,

        terminal: `SUBJECT 001: ELIAS VOSS
STATUS: ACTIVE

LOCATION: SECTOR 09
DISTANCE FROM OPERATOR: 8 METERS`,

        choices: [
            ["power", "CUT THE POWER"],
            ["confront", "CONFRONT YOUR DOUBLE"],
            ["escape", "RUN FOR THE EXIT"]
        ]
    },

    power: {
        chapter: "EPISODE 01",
        title: "POWER FAILURE",
        location: "SECTOR 09",
        time: "03:18 AM",

        text: `You sprint towards the emergency power panel.

Behind you, the chamber door slides open.

A voice calls your name.

You pull the emergency lever.

Everything dies.

The ventilation stops. The monitors go black.

The chamber door slams shut.

Then your phone lights up.

An unknown caller.

Your own voice speaks:

"Good. You shut it down."

You ask who it is.

"The power wasn't keeping me inside.

It was keeping the other thing asleep."`,

        terminal: `MAIN POWER: OFF
CONTAINMENT: SEALED
BACKUP SYSTEM: ACTIVATED

SUBJECT 002: UNKNOWN
STATUS: RELEASED`,

        choices: [
            ["elevator", "APPROACH THE ELEVATOR"],
            ["voss", "FOLLOW THE VOICE OF VOSS"],
            ["monitor", "INVESTIGATE SUBJECT 002"]
        ]
    },

    elevator: {
        chapter: "EPISODE 01",
        title: "TWO PASSENGERS",
        location: "ELEVATOR",
        time: "03:19 AM",

        text: `The elevator powers on.

Its display shows:

DESTINATION: SURFACE
PASSENGERS: 2

You are alone.

The doors open.

Dr. Elias Voss stands inside.

He looks exhausted.

"Don't get in," he whispers.

"I came here to warn you."

Behind him, the mirror reflects something.

A second version of you.

Smiling.

Voss looks at the reflection.

"Whatever happens, don't let it see your face."`,

        terminal: `ELEVATOR STATUS: ACTIVE
PASSENGERS DETECTED: 2
MIRROR REFLECTION: UNRECOGNIZED`,

        choices: [
            ["follow", "FOLLOW VOSS"],
            ["enter", "ENTER THE ELEVATOR"],
            ["mirror", "BREAK THE MIRROR"],
            ["terminal2", "RETURN TO THE TERMINAL"]
        ]
    },

    follow: {
        chapter: "EPISODE 02",
        title: "THE SCIENTIST",
        location: "MAINTENANCE CORRIDOR",
        time: "03:20 AM",

        text: `You follow Voss into the maintenance corridor.

He locks the elevator behind you.

"I made a mistake fourteen years ago," he says.

"I didn't create the signal. I answered it."

He hands you an old photograph.

It shows the facility.

And standing in front of it...

You.

But the photograph is dated 2041.`,

        choices: [
            ["photo", "ASK ABOUT THE PHOTOGRAPH"],
            ["trust", "TRUST VOSS"],
            ["leave", "LEAVE HIM BEHIND"]
        ]
    },

    enter: {
        chapter: "EPISODE 02",
        title: "THE ASCENT",
        location: "ELEVATOR",
        time: "03:20 AM",

        text: `You step into the elevator.

Voss screams behind you.

The doors close.

The elevator begins moving upwards.

The passenger counter changes.

2...

3...

4...

You are not alone in here.

Something is standing directly behind you.`,

        choices: [
            ["turn", "TURN AROUND"],
            ["buttons", "PRESS EVERY BUTTON"],
            ["closeeyes", "CLOSE YOUR EYES"]
        ]
    },

    mirror: {
        chapter: "EPISODE 02",
        title: "THE REFLECTION",
        location: "ELEVATOR",
        time: "03:20 AM",

        text: `You grab a metal emergency tool and smash the mirror.

The glass shatters.

But the reflection doesn't disappear.

Every broken piece shows a different version of you.

One is crying.

One is screaming.

One mouths a single sentence:

"YOU HAVE DONE THIS BEFORE."`,

        choices: [
            ["pieces", "EXAMINE THE BROKEN GLASS"],
            ["run", "RUN INTO THE CORRIDOR"]
        ]
    },

    terminal2: {
        chapter: "EPISODE 02",
        title: "SUBJECT 002",
        location: "CONTROL ROOM",
        time: "03:21 AM",

        text: `You return to the terminal.

The screen displays a personnel photograph.

It is you.

But the date beneath it reads:

17 OCTOBER 2041.

A new file appears.

SUBJECT_002_ORIGIN.

The file is password protected.

The password hint says:

"THE DAY YOU FIRST HEARD IT."`,

        choices: [
            ["17", "TRY 17 OCTOBER"],
            ["signal", "TRY THE WORD SIGNAL"],
            ["voice", "TRY YOUR OWN NAME"]
        ]
    }
};

const ending = {
    chapter: "EPISODE 01",
    title: "THE SIGNAL REMAINS",
    location: "UNKNOWN",
    time: "03:22 AM",
    text: `The facility disappears from the monitor.

A final transmission arrives.

"Operator, this is not your first attempt."

The screen turns black.

Then three words appear:

WE FOUND YOU.

THE END... FOR NOW.`,
    choices: [
        ["start", "RESTART THE STORY"]
    ]
};

let currentScene = "start";
let history = [];

const storyElement = document.getElementById("story");
const choicesElement = document.getElementById("choices");

function saveGame() {
    localStorage.setItem("lastSignalSave", JSON.stringify({
        currentScene,
        history
    }));

    document.getElementById("save-status").textContent =
        "PROGRESS SAVED";
}

function loadGame() {
    const saved = localStorage.getItem("lastSignalSave");

    if (!saved) return false;

    try {
        const data = JSON.parse(saved);

        if (!story[data.currentScene] && data.currentScene !== "ending") {
            return false;
        }

        currentScene = data.currentScene;
        history = Array.isArray(data.history) ? data.history : [];
        return true;
    } catch {
        return false;
    }
}

function renderScene(sceneName) {
    const scene = sceneName === "ending"
        ? ending
        : story[sceneName];

    if (!scene) return;

    currentScene = sceneName;

    document.getElementById("chapter").textContent = scene.chapter;
    document.getElementById("title").textContent = scene.title;
    document.getElementById("location").textContent = scene.location;
    document.getElementById("clock").textContent = scene.time;

    storyElement.innerHTML = scene.text;

    if (scene.terminal) {
        const terminal = document.createElement("div");
        terminal.className = "terminal";
        terminal.textContent = scene.terminal;
        storyElement.appendChild(terminal);
    }

    choicesElement.innerHTML = "";

    scene.choices.forEach(([next, label]) => {
        const button = document.createElement("button");

        button.className = "choice";
        button.textContent = "▸ " + label;

        button.addEventListener("click", () => {
            if (next === "start") {
                history = [];
            } else {
                history.push({
                    scene: currentScene,
                    choice: next
                });
            }

            // Later scenes lead into new branching paths.
            if (!story[next]) {
                renderScene("ending");
            } else {
                renderScene(next);
            }

            saveGame();
        });

        choicesElement.appendChild(button);
    });

    saveGame();
}

document.getElementById("reset").addEventListener("click", () => {
    const confirmed = confirm(
        "Erase your saved progress and restart?"
    );

    if (!confirmed) return;

    localStorage.removeItem("lastSignalSave");
    history = [];
    renderScene("start");
});

if (loadGame()) {
    renderScene(currentScene);
} else {
    renderScene("start");
}
