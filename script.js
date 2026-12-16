
const $ = id => document.getElementById(id);

const intro = $("intro");
const archive = $("archive");
const parentsRoom = $("parentsRoom");
const unfinishedRoom = $("unfinishedRoom");
const dialog = $("toolDialog");
const content = $("toolContent");

let soundEnabled = false;
let quietMode = false;
let currentRoom = null;

let audioContext = null;
let masterGain = null;
let rainSource = null;
let rainGain = null;

let rainVolume = 0.12;
let musicAudio = null;
let currentSong = 0;
let toastTimer = null;

let groundingStep = 0;
let comfortIndex = 0;

/* MUSIC FILES

   Put your own music files inside the music folder.
   Only publish music you have permission to use.
*/

const songs = [
    {
        title: "track 01",
        src: "music/song1.mp3"
    },
    {
        title: "track 02",
        src: "music/song2.mp3"
    },
    {
        title: "track 03",
        src: "music/song3.mp3"
    }
];

/* ARCHIVE DIRECTORY */

const rooms = [
    {
        id: "parents",
        icon: "⌂",
        title: "the house is loud again",
        description: "family conflict / difficult home",
        color: "#35425e",
        message: ""
    },
    {
        id: "study",
        icon: "✎",
        title: "the classroom after midnight",
        description: "academic pressure / failure",
        color: "#3d3b53",
        message: "you are a person before you are a student."
    },
    {
        id: "worthless",
        icon: "◇",
        title: "the broken mirror",
        description: "self-worth / insecurity",
        color: "#3d354b",
        message: "your worth is not something you have to earn."
    },
    {
        id: "unreal",
        icon: "◎",
        title: "somewhere real",
        description: "disconnection / feeling unreal",
        color: "#304b4b",
        message: "you can notice the world around you at your own pace."
    },
    {
        id: "missing",
        icon: "↗",
        title: "the last train",
        description: "grief / heartbreak / loss",
        color: "#554438",
        message: "missing someone can be complicated. you can take your time."
    },
    {
        id: "tired",
        icon: "☾",
        title: "nothing is expected of you",
        description: "exhaustion / burnout",
        color: "#3c4355",
        message: "rest does not have to be earned."
    },
    {
        id: "lonely",
        icon: "✧",
        title: "a city full of strangers",
        description: "loneliness / isolation",
        color: "#34435c",
        message: "wanting connection is a human need."
    },
    {
        id: "anxiety",
        icon: "≈",
        title: "the storm",
        description: "anxiety / panic / overthinking",
        color: "#344958",
        message: "you can deal with one thing at a time."
    },
    {
        id: "social",
        icon: "◈",
        title: "behind the curtain",
        description: "bullying / rejection / social anxiety",
        color: "#4c384a",
        message: "someone else's treatment of you does not define you."
    },
    {
        id: "guilt",
        icon: "❋",
        title: "things i cannot undo",
        description: "guilt / shame / regret",
        color: "#414c3c",
        message: "you can acknowledge a mistake without becoming it."
    },
    {
        id: "shelter",
        icon: "♡",
        title: "shelter",
        description: "hopelessness / severe distress",
        color: "#51443c",
        message: ""
    },
    {
        id: "unknown",
        icon: "?",
        title: "i don't know what i feel",
        description: "confusion / unexplained sadness",
        color: "#3b4054",
        message: "you don't need a name for every feeling."
    }
];

/* INTRO */

function enterArchive(anonymous = false) {
    const name = anonymous
        ? "stranger"
        : $("nameInput").value.trim() || "stranger";

    $("welcomeText").textContent = `hello, ${name}.`;

    $("nameInput").value = "";

    showPage(archive);
}

$("enterBtn").addEventListener("click", () => {
    enterArchive();
});

$("anonymousBtn").addEventListener("click", () => {
    enterArchive(true);
});

$("nameInput").addEventListener("keydown", event => {
    if (event.key === "Enter") {
        enterArchive();
    }
});

/* NAVIGATION */

function showPage(page) {
    [intro, archive, parentsRoom, unfinishedRoom]
        .forEach(section => {
            section.classList.add("hidden");
        });

    page.classList.remove("hidden");

    if (dialog.open) {
        dialog.close();
    }

    window.scrollTo(0, 0);
}

function buildArchive() {
    const grid = $("roomGrid");

    grid.innerHTML = "";

    rooms.forEach((room, index) => {
        const card = document.createElement("button");

        card.className = "room-card";

        card.style.setProperty(
            "--room-color",
            room.color
        );

        card.innerHTML = `
            <span class="number">
                FILE_${String(index + 1).padStart(2, "0")}
            </span>

            <span class="room-icon">${room.icon}</span>

            <div>
                <h3>${room.title}</h3>
                <small>${room.description}</small>
            </div>

            <small>
                ${
                    room.id === "parents"
                    ? "available →"
                    : room.id === "shelter"
                    ? "support available →"
                    : "under construction"
                }
            </small>
        `;

        card.addEventListener("click", () => {
            openRoom(room);
        });

        grid.appendChild(card);
    });
}

function openRoom(room) {
    currentRoom = room.id;

    if (room.id === "parents") {
        showPage(parentsRoom);

        $("roomMessage").textContent =
            "nothing needs to be completed here. " +
            "you can leave whenever you want.";

    } else if (room.id === "shelter") {
        openHelp();

    } else {
        $("unfinishedTitle").textContent = room.title;
        $("unfinishedMessage").textContent = room.message;

        showPage(unfinishedRoom);
    }
}

function returnToArchive() {
    currentRoom = null;

    stopMusic();

    showPage(archive);
}

$("backBtn").addEventListener(
    "click",
    returnToArchive
);

$("unfinishedBack").addEventListener(
    "click",
    returnToArchive
);

buildArchive();

/* UNIVERSAL TOOL WINDOW */

function showTool(fileName, html) {
    $("toolFileName").textContent = fileName;

    content.innerHTML = html;

    if (!dialog.open) {
        dialog.showModal();
    }

    content.scrollTop = 0;
    dialog.scrollTop = 0;
}

function closeTool() {
    dialog.close();
}

$("closeDialog").addEventListener(
    "click",
    closeTool
);

dialog.addEventListener("close", () => {
    // Remove temporary writing from the page.
    content.innerHTML = "";
});

document.addEventListener("click", event => {
    const button = event.target.closest("[data-tool]");

    if (!button) return;

    openTool(button.dataset.tool);
});

function openTool(tool) {
    const tools = {
        safety: openSafety,
        memories: openMemories,
        feelings: openFeelings,
        grounding: startGrounding,
        comfort: openComfort,
        journal: openJournal,
        contact: openContact,
        lighting: openLighting,
        weather: openWeather,
        music: openMusic,
        distraction: openDistraction,
        rest: openRest
    };

    if (tools[tool]) {
        tools[tool]();
    }
}

/* SAFETY CHECK */

function openSafety() {
    showTool("safety_check.exe", `
        <p class="tiny">FIRST THINGS FIRST</p>

        <h2>are you physically safe right now?</h2>

        <p>
            before we try to make things feel quieter,
            let's check what is happening around you.
        </p>

        <div class="tool-choices">

            <button id="safeYes">
                yes. they're arguing, but i'm somewhere safe.
            </button>

            <button id="safeUnsure">
                i'm not sure.
            </button>

            <button id="safeNo">
                no. someone might get hurt.
            </button>

            <button data-tool="memories">
                it isn't happening anymore.
            </button>

        </div>

        <p class="privacy-note">
            your answer is not saved or sent anywhere
            by this tool.
        </p>
    `);

    $("safeYes").onclick = showSafeAdvice;
    $("safeUnsure").onclick = showUnsafeAdvice;
    $("safeNo").onclick = showUnsafeAdvice;
}

function showSafeAdvice() {
    showTool("somewhere_quieter.exe", `
        <h2>you don't have to be the referee.</h2>

        <p>
            hearing people you love argue can make
            your body feel as though something terrible
            is about to happen.
        </p>

        <div class="note-box">
            <p>
                their disagreement is their responsibility.
                you are not required to solve it,
                choose a side, or make everyone happy.
            </p>
        </div>

        <h3>what might help right now?</h3>

        <p>
            if it is safe, move somewhere away from
            the argument. keep your phone nearby.
            consider contacting someone you trust.
        </p>

        <p>
            you can listen to something gentle if you
            do not need to stay alert to your surroundings.
        </p>

        <div class="tool-choices">
            <button data-tool="grounding">
                help me calm down
            </button>

            <button data-tool="contact">
                help me contact someone
            </button>

            <button data-tool="feelings">
                help me understand why this hurts
            </button>

            <button data-tool="rest">
                i just need some quiet
            </button>
        </div>
    `);
}

function showUnsafeAdvice() {
    setQuietMode(true);

    showTool("immediate_support.exe", `
        <h2>your safety comes first.</h2>

        <p>
            if someone is being threatened, hurt,
            or you think violence might happen,
            this website cannot protect you physically.
        </p>

        <div class="warning-box">
            <p>
                if you can safely move away from the
                conflict, go somewhere safer.
            </p>

            <p>
                do not put yourself between people
                who are fighting.
            </p>

            <p>
                if anyone is in immediate danger,
                contact your local emergency services.
                in the European Union, call 112.
            </p>
        </div>

        <p>
            if possible, contact a trusted adult,
            relative, neighbour, teacher or another
            person who can help you in real life.
        </p>

        <div class="tool-choices">
            <button data-tool="contact">
                help me write a message
            </button>

            <button id="supportResources">
                find real-world support
            </button>

            <button id="leaveImmediately">
                leave this website
            </button>
        </div>
    `);

    $("supportResources").onclick = openHelp;
    $("leaveImmediately").onclick = quickExit;
}

/* AFTER THE ARGUMENT */

function openMemories() {
    showTool("after_the_noise.exe", `
        <h2>the argument ended, but your mind hasn't.</h2>

        <p>
            sometimes the house becomes quiet before
            your body does. you might still feel tense,
            replay conversations, or listen for the
            next sound.
        </p>

        <p>
            stress reactions can continue even after
            a difficult situation has passed.
        </p>

        <div class="note-box">
            <p>
                notice what is happening around you now.
                you don't need to replay the argument
                in order to deserve support.
            </p>
        </div>

        <div class="tool-choices">
            <button data-tool="grounding">
                help me return to the present
            </button>

            <button data-tool="journal">
                i need to get these thoughts out
            </button>

            <button data-tool="feelings">
                i want to understand my reaction
            </button>

            <button data-tool="contact">
                i want to talk to someone
            </button>
        </div>
    `);
}

/* UNDERSTANDING FEELINGS */

const feelings = {
    scared: {
        title: "i feel scared.",
        explanation:
            "arguments can make the future feel " +
            "unpredictable. your body may become " +
            "alert, even when you cannot see a threat.",
        action:
            "check whether you are physically safe. " +
            "if you are, notice something stable " +
            "around you, such as a chair or the floor.",
        tool: "grounding"
    },

    angry: {
        title: "i feel angry.",
        explanation:
            "anger can appear when your boundaries " +
            "are crossed or when something feels unfair. " +
            "you can feel angry without acting on it.",
        action:
            "if it is safe, step away from the conflict. " +
            "try writing what you wish could change.",
        tool: "journal"
    },

    guilty: {
        title: "i think it's my fault.",
        explanation:
            "when adults argue, it can be tempting " +
            "to search for something you did wrong. " +
            "even when an argument concerns you, " +
            "adults are responsible for how they behave.",
        action:
            "separate what you actually did from " +
            "the responsibility you are taking for " +
            "other people's choices.",
        tool: "responsibility"
    },

    numb: {
        title: "i don't feel anything.",
        explanation:
            "some people feel emotionally distant " +
            "or numb during stressful situations. " +
            "you don't need to force yourself to cry " +
            "or explain your reaction.",
        action:
            "notice a neutral physical sensation, " +
            "such as the texture of your clothes. " +
            "stop if the exercise feels uncomfortable.",
        tool: "grounding"
    },

    sad: {
        title: "i feel sad.",
        explanation:
            "you might be grieving the kind of home " +
            "or family relationship you wish you had. " +
            "that feeling deserves attention.",
        action:
            "consider writing what you wish someone " +
            "understood, or talking to a person " +
            "you feel comfortable with.",
        tool: "journal"
    },

    confused: {
        title: "i don't know.",
        explanation:
            "you can experience several emotions " +
            "at once. you do not have to identify " +
            "every feeling before asking for help.",
        action:
            "start with what you need right now: " +
            "quiet, company, rest, or practical help.",
        tool: "rest"
    }
};

function openFeelings() {
    showTool("feelings_directory.exe", `
        <h2>what does it feel like inside?</h2>

        <p>
            choose the closest answer.
            it doesn't have to be perfectly accurate.
        </p>

        <div class="tool-choices">
            <button data-feeling="scared">
                i'm scared
            </button>

            <button data-feeling="angry">
                i'm angry at them
            </button>

            <button data-feeling="guilty">
                i think it's my fault
            </button>

            <button data-feeling="numb">
                i feel numb
            </button>

            <button data-feeling="sad">
                i'm sad
            </button>

            <button data-feeling="confused">
                i honestly don't know
            </button>
        </div>
    `);

    content.querySelectorAll("[data-feeling]")
        .forEach(button => {
            button.onclick = () => {
                showFeeling(button.dataset.feeling);
            };
        });
}

function showFeeling(key) {
    const feeling = feelings[key];

    showTool("understanding_you.exe", `
        <h2>${feeling.title}</h2>

        <p>${feeling.explanation}</p>

        <div class="note-box">
            <p class="tiny">SOMETHING YOU CAN TRY</p>
            <p>${feeling.action}</p>
        </div>

        <div class="tool-choices">
            <button id="feelingNext">
                try this with me
            </button>

            <button data-tool="feelings">
                explore another feeling
            </button>

            <button data-tool="contact">
                talk to someone
            </button>
        </div>
    `);

    $("feelingNext").onclick = () => {
        if (feeling.tool === "responsibility") {
            openResponsibility();
        } else {
            openTool(feeling.tool);
        }
    };
}

/* RESPONSIBILITY EXERCISE */

function openResponsibility() {
    showTool("not_yours_to_carry.exe", `
        <h2>what belongs to you?</h2>

        <p>
            sometimes we take responsibility for
            things we cannot control.
        </p>

        <div class="note-box">
            <h3>things you can influence</h3>

            <p>
                your own actions.<br>
                asking someone for help.<br>
                expressing your feelings when safe.<br>
                taking care of yourself.
            </p>
        </div>

        <div class="note-box">
            <h3>things you cannot control</h3>

            <p>
                whether adults choose to argue.<br>
                how other people express their anger.<br>
                whether your parents agree.<br>
                fixing someone else's relationship.
            </p>
        </div>

        <p>
            is there something you have been trying
            to fix that isn't yours to fix?
        </p>

        <textarea
            id="responsibilityText"
            placeholder="you can write here, or leave it empty..."
        ></textarea>

        <div class="tool-actions">
            <button id="releaseThought" class="primary">
                leave this thought here
            </button>

            <button id="skipResponsibility">
                skip
            </button>
        </div>
    `);

    $("releaseThought").onclick = () => {
        $("responsibilityText").value = "";

        showTool("reflection_complete.exe", `
            <h2>you can set that down for now.</h2>

            <p>
                you don't have to solve the entire
                situation tonight.
            </p>

            <button data-tool="rest">
                return to something quieter
            </button>
        `);
    };

    $("skipResponsibility").onclick = closeTool;
}

/* GROUNDING EXERCISE */

const groundingSteps = [
    {
        number: "5",
        title: "notice five things you can see.",
        text:
            "look around your actual surroundings. " +
            "a wall, a book, your hands, a light. " +
            "there are no correct answers."
    },
    {
        number: "4",
        title: "notice four things you can feel.",
        text:
            "the chair supporting you, your clothes, " +
            "the floor beneath your feet. " +
            "choose sensations that feel comfortable."
    },
    {
        number: "3",
        title: "notice three sounds.",
        text:
            "choose neutral or comfortable sounds. " +
            "if listening feels stressful, " +
            "skip this part."
    },
    {
        number: "2",
        title: "notice two things you can smell.",
        text:
            "perhaps fresh air, soap, or a drink. " +
            "if you cannot notice anything, " +
            "that's completely fine."
    },
    {
        number: "1",
        title: "notice one thing you can taste.",
        text:
            "a sip of water is enough. " +
            "you can also simply notice " +
            "your mouth and continue."
    }
];

function startGrounding() {
    groundingStep = 0;

    showTool("return_to_the_present.exe", `
        <h2>let's notice where you are.</h2>

        <p>
            this exercise may help redirect your
            attention towards the present moment.
        </p>

        <p>
            you can keep your eyes open, breathe
            normally, skip anything, or stop
            whenever you want.
        </p>

        <p>
            if you are in physical danger,
            prioritise getting somewhere safer.
        </p>

        <div class="tool-actions">
            <button id="beginGrounding" class="primary">
                begin
            </button>

            <button data-tool="rest">
                not right now
            </button>
        </div>
    `);

    $("beginGrounding").onclick = renderGrounding;
}

function renderGrounding() {
    const step = groundingSteps[groundingStep];

    showTool("grounding_session.exe", `
        <span class="progress-label">
            optional step ${groundingStep + 1} of 5
        </span>

        <div class="progress-track">
            <div class="progress-fill"
                 style="width: ${(groundingStep + 1) * 20}%">
            </div>
        </div>

        <div class="grounding-symbol">
            ${step.number}
        </div>

        <h2>${step.title}</h2>

        <p>${step.text}</p>

        <div class="tool-actions">
            <button id="nextGrounding" class="primary">
                continue
            </button>

            <button id="skipGrounding">
                skip
            </button>

            <button id="stopGrounding">
                that's enough for now
            </button>
        </div>
    `);

    function next() {
        groundingStep++;

        if (groundingStep >= groundingSteps.length) {
            finishGrounding();
        } else {
            renderGrounding();
        }
    }

    $("nextGrounding").onclick = next;
    $("skipGrounding").onclick = next;
    $("stopGrounding").onclick = finishGrounding;
}

function finishGrounding() {
    showTool("check_in.exe", `
        <h2>how are you feeling now?</h2>

        <p>
            there is no expected result.
            you don't have to feel better
            for this time to have mattered.
        </p>

        <div class="tool-choices">
            <button id="groundBetter">
                a little calmer
            </button>

            <button id="groundSame">
                about the same
            </button>

            <button id="groundWorse">
                more uncomfortable
            </button>
        </div>
    `);

    $("groundBetter").onclick = () => {
        showTool("a_small_moment.exe", `
            <h2>you can stay with that feeling.</h2>

            <p>
                there is nothing else you need to
                complete here.
            </p>

            <button data-tool="rest">
                sit somewhere quiet
            </button>
        `);
    };

    $("groundSame").onclick = () => {
        showTool("another_option.exe", `
            <h2>different things help different people.</h2>

            <p>
                you haven't done anything wrong.
                perhaps another kind of support
                would suit you better.
            </p>

            <div class="tool-choices">
                <button data-tool="journal">write</button>
                <button data-tool="distraction">distraction</button>
                <button data-tool="contact">contact someone</button>
            </div>
        `);
    };

    $("groundWorse").onclick = () => {
        setQuietMode(true);

        showTool("stop_and_rest.exe", `
            <h2>you can stop the exercise.</h2>

            <p>
                don't force yourself to continue.
                consider reaching out to someone
                you trust if you need support.
            </p>

            <div class="tool-choices">
                <button data-tool="contact">
                    contact someone
                </button>

                <button data-tool="rest">
                    return to the quiet room
                </button>
            </div>
        `);
    };
}

/* PRIVATE JOURNAL */

const journalPrompts = [
    "what happened, and what did you need in that moment?",
    "what do you wish someone understood about you?",
    "what are you trying to carry that feels too heavy?",
    "what would make tonight a little easier?",
    "what would you say to a friend in your situation?",
    "is there someone you wish you could talk to?",
    "what is one thing you can do for yourself today?"
];

function openJournal() {
    let promptIndex = 0;

    showTool("unsent_words.txt", `
        <h2>words that don't have to be spoken.</h2>

        <p>
            write freely, or use the optional prompt.
            you don't need to describe anything
            you would rather not revisit.
        </p>

        <div class="note-box">
            <p id="journalPrompt">
                ${journalPrompts[0]}
            </p>

            <button id="newPrompt">
                another prompt
            </button>
        </div>

        <textarea
            id="diaryBox"
            autocomplete="off"
            spellcheck="false"
            placeholder="whatever you want to say..."
        ></textarea>

        <p class="privacy-note">
            this tool does not save or transmit
            your writing. closing this window clears
            the text from the page. avoid entering
            identifying information on shared devices.
        </p>

        <div class="tool-actions">
            <button id="clearDiary">
                erase my words
            </button>

            <button id="copyDiary">
                copy my writing
            </button>

            <button id="finishDiary" class="primary">
                close journal
            </button>
        </div>
    `);

    $("newPrompt").onclick = () => {
        promptIndex =
            (promptIndex + 1) % journalPrompts.length;

        $("journalPrompt").textContent =
            journalPrompts[promptIndex];
    };

    $("clearDiary").onclick = () => {
        $("diaryBox").value = "";

        notify("your writing has been cleared.");
    };

    $("copyDiary").onclick = () => {
        copyText($("diaryBox").value);
    };

    $("finishDiary").onclick = closeTool;
}

/* CONTACT SOMEONE */

const contactMessages = {
    friend:
        "hey, things at home are difficult right now. " +
        "could you talk to me for a little while? " +
        "i don't really want to be alone.",

    adult:
        "hi, my parents have been fighting and " +
        "it's affecting me. i don't know what to do. " +
        "could we talk privately when you have time?",

    urgent:
        "i don't feel safe at home right now. " +
        "can you please help me or contact " +
        "someone who can?",

    quiet:
        "hey, i'm having a difficult day. " +
        "i don't really want to explain everything, " +
        "but could you keep me company?"
};

function openContact() {
    showTool("connection_available.exe", `
        <h2>you don't have to find the words alone.</h2>

        <p>
            choose a message that fits your situation.
            you can change anything before sending it.
        </p>

        <div class="tool-choices">
            <button data-contact="friend">
                message a friend
            </button>

            <button data-contact="adult">
                message a trusted adult or teacher
            </button>

            <button data-contact="urgent">
                tell someone i don't feel safe
            </button>

            <button data-contact="quiet">
                ask someone to keep me company
            </button>
        </div>

        <p class="privacy-note">
            nothing is sent automatically.
        </p>
    `);

    content.querySelectorAll("[data-contact]")
        .forEach(button => {
            button.onclick = () => {
                composeMessage(button.dataset.contact);
            };
        });
}

function composeMessage(type) {
    showTool("message_draft.txt", `
        <h2>something you could send.</h2>

        <textarea id="contactMessage"></textarea>

        <p>
            choose someone who is likely to listen,
            respect your privacy, and help you safely.
        </p>

        ${
            type === "urgent"
            ? `
                <div class="warning-box">
                    <p>
                        if you are in immediate danger,
                        don't wait for a reply.
                        contact emergency services.
                    </p>
                </div>
              `
            : ""
        }

        <div class="tool-actions">
            <button id="copyMessage" class="primary">
                copy message
            </button>

            <button data-tool="contact">
                choose another
            </button>

            <button id="contactDone">
                close
            </button>
        </div>

        <p class="privacy-note">
            paste the message into your usual messaging
            app if it is safe to do so. copied text may
            remain in your device's clipboard.
        </p>
    `);

    $("contactMessage").value = contactMessages[type];

    $("copyMessage").onclick = () => {
        copyText($("contactMessage").value);
    };

    $("contactDone").onclick = closeTool;
}

async function copyText(text) {
    if (!text.trim()) {
        notify("there is nothing to copy.");
        return;
    }

    try {
        await navigator.clipboard.writeText(text);

        notify("copied. nothing has been sent.");

    } catch {
        notify(
            "automatic copying is unavailable. " +
            "select the text and copy it manually."
        );
    }
}

/* COMFORT */

const comfortMessages = [
    "you are allowed to love someone and still " +
    "be hurt by their behaviour.",

    "you don't have to choose a side in an argument " +
    "between adults.",

    "you deserve to be listened to, even when " +
    "other people are dealing with their own problems.",

    "you can care about your family without " +
    "being responsible for keeping it together.",

    "being affected by something does not mean " +
    "you are weak.",

    "you don't need to wait until things become " +
    "unbearable before asking for help.",

    "your needs matter even when someone else " +
    "is having a difficult day."
];

function openComfort() {
    showTool("a_letter_for_you.txt", `
        <p class="tiny">A SMALL REMINDER</p>

        <div class="grounding-symbol">♡</div>

        <h2 id="comfortText">
            ${comfortMessages[comfortIndex]}
        </h2>

        <p>
            imagine someone you care about was
            experiencing the same thing.
            what would you want them to hear?
        </p>

        <div class="tool-actions">
            <button id="nextComfort">
                another reminder
            </button>

            <button data-tool="journal">
                write something to myself
            </button>

            <button id="comfortDone">
                stay with this one
            </button>
        </div>
    `);

    $("nextComfort").onclick = () => {
        comfortIndex =
            (comfortIndex + 1) % comfortMessages.length;

        $("comfortText").textContent =
            comfortMessages[comfortIndex];
    };

    $("comfortDone").onclick = closeTool;
}

/* ROOM LIGHTING */

function openLighting() {
    showTool("room_settings.exe", `
        <h2>make the room yours.</h2>

        <p>
            choose whatever feels comfortable.
            there is no preferred setting.
        </p>

        <div class="tool-choices">
            <button data-light="warm">
                warm lamplight
            </button>

            <button data-light="normal">
                soft evening light
            </button>

            <button data-light="dim">
                dim the lamp
            </button>
        </div>

        <button id="lightingDone">return to room</button>
    `);

    content.querySelectorAll("[data-light]")
        .forEach(button => {
            button.onclick = () => {
                const scene = $("scene");

                scene.classList.remove("warm", "dim");

                if (button.dataset.light !== "normal") {
                    scene.classList.add(
                        button.dataset.light
                    );
                }

                notify("lighting adjusted.");
            };
        });

    $("lightingDone").onclick = closeTool;
}

/* AMBIENT RAIN */

async function initializeAudio() {
    if (!audioContext) {
        const AudioClass =
            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioClass) {
            throw new Error("Audio is unavailable");
        }

        audioContext = new AudioClass();

        masterGain = audioContext.createGain();
        masterGain.gain.value = 0;

        masterGain.connect(audioContext.destination);

        const length = audioContext.sampleRate * 4;

        const buffer = audioContext.createBuffer(
            1,
            length,
            audioContext.sampleRate
        );

        const data = buffer.getChannelData(0);

        let previous = 0;

        for (let i = 0; i < length; i++) {
            const white = Math.random() * 2 - 1;

            previous = (previous + 0.02 * white) / 1.02;

            data[i] = previous * 3.5;
        }

        rainSource = audioContext.createBufferSource();
        rainSource.buffer = buffer;
        rainSource.loop = true;

        const filter = audioContext.createBiquadFilter();

        filter.type = "lowpass";
        filter.frequency.value = 1400;

        rainGain = audioContext.createGain();
        rainGain.gain.value = rainVolume;

        rainSource.connect(filter);
        filter.connect(rainGain);
        rainGain.connect(masterGain);

        rainSource.start();
    }

    await audioContext.resume();
}

async function setSound(enabled) {
    soundEnabled = enabled && !quietMode;

    if (soundEnabled) {
        try {
            await initializeAudio();

            if (!soundEnabled || quietMode) return;

            masterGain.gain.setTargetAtTime(
                0.6,
                audioContext.currentTime,
                0.2
            );

        } catch {
            soundEnabled = false;
            notify("sound is unavailable in this browser.");
        }

    } else {
        if (masterGain && audioContext) {
            masterGain.gain.setTargetAtTime(
                0,
                audioContext.currentTime,
                0.05
            );
        }

        if (musicAudio) {
            musicAudio.pause();
        }
    }

    $("soundBtn").textContent =
        soundEnabled ? "sound: on" : "sound: off";
}

$("soundBtn").onclick = () => {
    if (quietMode) {
        setQuietMode(false);
    }

    setSound(!soundEnabled);
};

function openWeather() {
    showTool("outside_the_window.exe", `
        <h2>the world outside the window.</h2>

        <p>
            choose gentle rain or complete silence.
            sound is always optional.
        </p>

        <div class="tool-choices">
            <button id="rainOn">listen to the rain</button>
            <button id="rainOff">silence</button>
        </div>

        <label for="rainVolume">
            rain volume
        </label>

        <input
            id="rainVolume"
            type="range"
            min="0"
            max="0.35"
            step="0.01"
            value="${rainVolume}"
        >

        <p class="privacy-note">
            keep the volume low enough to remain
            aware of your surroundings when needed.
        </p>
    `);

    $("rainOn").onclick = () => {
        setQuietMode(false);

        rainVolume = 0.12;

        if (rainGain) {
            rainGain.gain.value = rainVolume;
        }

        $("rainVolume").value = rainVolume;

        setSound(true);
    };

    $("rainOff").onclick = () => {
        setSound(false);
    };

    $("rainVolume").oninput = event => {
        rainVolume = Number(event.target.value);

        if (rainGain) {
            rainGain.gain.value = rainVolume;
        }
    };
}

/* MUSIC PLAYER */

function openMusic() {
    showTool("music_player.exe", `
        <p class="tiny">PERSONAL PLAYLIST</p>

        <div class="grounding-symbol">♫</div>

        <h2 id="songTitle">
            ${songs[currentSong].title}
        </h2>

        <p>
            something gentle to listen to,
            if you feel like it.
        </p>

        <div class="tool-actions">
            <button id="prevSong">previous</button>
            <button id="playSong">play / pause</button>
            <button id="nextSong">next</button>
        </div>

        <p id="musicStatus" class="privacy-note">
            music only plays when you choose to play it.
        </p>
    `);

    $("playSong").onclick = toggleMusic;

    $("prevSong").onclick = () => {
        currentSong =
            (currentSong - 1 + songs.length) %
            songs.length;

        changeSong();
    };

    $("nextSong").onclick = () => {
        currentSong =
            (currentSong + 1) % songs.length;

        changeSong();
    };
}

function changeSong() {
    stopMusic();

    $("songTitle").textContent =
        songs[currentSong].title;

    $("musicStatus").textContent =
        "press play to listen.";
}

async function toggleMusic() {
    if (musicAudio && !musicAudio.paused) {
        musicAudio.pause();

        $("musicStatus").textContent = "paused.";

        return;
    }

    if (quietMode) {
        $("musicStatus").textContent =
            "turn off quiet mode before playing music.";

        return;
    }

    if (!musicAudio) {
        musicAudio = new Audio(
            songs[currentSong].src
        );

        musicAudio.volume = 0.35;
    }

    soundEnabled = true;

    $("soundBtn").textContent = "sound: on";

    try {
        await musicAudio.play();

        if (!soundEnabled || quietMode) {
            musicAudio.pause();
            return;
        }

        if ($("musicStatus")) {
            $("musicStatus").textContent =
                "now playing.";
        }

    } catch {
        if ($("musicStatus")) {
            $("musicStatus").textContent =
                "this music file could not be loaded. " +
                "check the music folder.";
        }
    }
}

function stopMusic() {
    if (musicAudio) {
        musicAudio.pause();
        musicAudio = null;
    }
}

/* QUIET MODE */

function setQuietMode(enabled) {
    quietMode = enabled;

    document.body.classList.toggle(
        "quiet",
        quietMode
    );

    $("quietBtn").textContent = quietMode
        ? "quiet mode: on"
        : "quiet mode";

    if (quietMode) {
        setSound(false);
    }
}

$("quietBtn").onclick = () => {
    setQuietMode(!quietMode);
};

/* DISTRACTION ACTIVITY */

function openDistraction() {
    showTool("a_sky_of_your_own.exe", `
        <h2>make a little night sky.</h2>

        <p>
            click anywhere in the sky to place a star.
            no timer. no score. no right answer.
        </p>

        <div
            id="starField"
            class="star-field"
            aria-label="Interactive night sky"
        ></div>

        <div class="tool-actions">
            <button id="addStar">
                add a star
            </button>

            <button id="clearStars">
                clear sky
            </button>

            <button id="finishStars">
                that's enough
            </button>
        </div>

        <p class="privacy-note">
            you can make as many stars as you want,
            or simply look at the empty sky.
        </p>
    `);

    const field = $("starField");

    function placeStar(x, y) {
        if (field.children.length >= 150) return;

        const star = document.createElement("span");

        star.className = "placed-star";
        star.textContent = Math.random() > 0.5
            ? "✦"
            : "✧";

        star.style.left = `${x}%`;
        star.style.top = `${y}%`;

        field.appendChild(star);
    }

    field.onclick = event => {
        const rect = field.getBoundingClientRect();

        const x =
            (event.clientX - rect.left) /
            rect.width * 100;

        const y =
            (event.clientY - rect.top) /
            rect.height * 100;

        placeStar(x, y);
    };

    $("addStar").onclick = () => {
        placeStar(
            5 + Math.random() * 90,
            5 + Math.random() * 90
        );
    };

    $("clearStars").onclick = () => {
        field.innerHTML = "";
    };

    $("finishStars").onclick = closeTool;
}

/* REST MODE */

function openRest() {
    showTool("nothing_required.exe", `
        <div class="grounding-symbol">☾</div>

        <h2>nothing is expected of you here.</h2>

        <p>
            you don't have to write.
            you don't have to answer questions.
            you don't have to finish an exercise.
        </p>

        <p>
            if your surroundings are safe,
            you can simply sit for a while.
        </p>

        <div class="tool-choices">
            <button id="sitQuietly">
                sit in silence
            </button>

            <button data-tool="weather">
                listen to gentle rain
            </button>

            <button data-tool="lighting">
                adjust the room
            </button>

            <button id="leaveRest">
                return to the room
            </button>
        </div>
    `);

    $("sitQuietly").onclick = () => {
        setQuietMode(true);

        if (currentRoom === "parents") {
            $("scene").classList.remove("dim");
            $("scene").classList.add("warm");

            $("roomMessage").textContent =
                "stay for as long or as little " +
                "as you want.";
        }

        closeTool();
    };

    $("leaveRest").onclick = closeTool;
}

/* REAL-WORLD HELP */

function openHelp() {
    showTool("real_world_support.exe", `
        <h2>you deserve support outside this room, too.</h2>

        <p>
            this website offers reflection and comfort.
            it cannot monitor your safety, diagnose
            a condition, or contact someone for you.
        </p>

        <div class="warning-box">
            <h3>if you are in immediate danger</h3>

            <p>
                contact your local emergency services.
                in the European Union, call 112.
            </p>

            <p>
                if you think you might hurt yourself,
                move away from anything you could
                use to harm yourself and reach out
                to someone who can stay with you.
            </p>
        </div>

        <h3>find someone to talk to</h3>

        <p>
            a trusted adult, teacher, school counsellor,
            doctor or mental health professional
            may be able to help.
        </p>

        <div class="note-box">
            <a
                href="https://findahelpline.com/"
                target="_blank"
                rel="noopener noreferrer"
            >
                find a helpline in your country ↗
            </a>

            <p class="privacy-note">
                opens an external website.
            </p>
        </div>

        <h3>if you are in Austria</h3>

        <p>
            Rat auf Draht: 147<br>
            support for children and young people.
        </p>

        <p>
            TelefonSeelsorge: 142<br>
            emotional support.
        </p>

        <div class="tool-choices">
            <button data-tool="contact">
                help me contact someone i know
            </button>

            <button id="closeHelp">
                close this window
            </button>
        </div>
    `);

    $("closeHelp").onclick = closeTool;
}

$("helpBtn").onclick = openHelp;

/* QUICK EXIT */

function quickExit() {
    stopMusic();

    if (audioContext) {
        audioContext.suspend();
    }

    content.innerHTML = "";
    $("nameInput").value = "";

    window.location.replace(
        "https://www.google.com/"
    );
}

$("exitBtn").onclick = quickExit;

/* NOTIFICATIONS */

function notify(message) {
    const toast = $("toast");

    toast.textContent = message;
    toast.style.display = "block";

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.style.display = "none";
    }, 3500);
}
