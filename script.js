
const $ = id => document.getElementById(id);

const rooms = [
    ['bedroom', 'the house is loud again', 'family conflict', '#514a50'],
    ['study', 'the classroom after midnight', 'academic pressure', '#545d59'],
    ['missing', 'the last train', 'grief / missing someone', '#6b5144'],
    ['lonely', 'a city full of strangers', 'loneliness', '#454e69'],
    ['worth', 'the broken mirror', 'self-worth', '#695568'],
    ['tired', 'a room without clocks', 'exhaustion', '#4b555f'],
    ['quiet', 'nowhere in particular', 'just wander', '#526d59'],
    ['strange', 'the forgotten corridor', 'weirdcore exploration', '#695b7d']
];

let current = 'field';
let audio = null;
let source = null;
let enabled = false;
let quiet = false;

// ========================================
// NAVIGATION
// ========================================

function page(id, world) {
    for (const x of ['intro', 'directory', 'room']) {
        $(x).hidden = x !== id;
    }

    document.body.dataset.world = world;
    window.scrollTo(0, 0);
}

function stopSound() {
    if (source) {
        source.stop();
        source = null;
    }

    enabled = false;

    $('sound').textContent = 'sound off';
    $('sound').setAttribute('aria-pressed', 'false');
}

function directory() {
    stopSound();
    page('directory', 'field');
}

$('enter').onclick = directory;
$('enterText').onclick = directory;
$('back').onclick = directory;

$('home').onclick = () => {
    stopSound();
    page('intro', 'field');
};

// ========================================
// WORLD DIRECTORY
// ========================================

for (const [id, title, desc, tone] of rooms) {
    const b = document.createElement('button');

    b.className = 'place';

    b.style.setProperty('--tone', tone);
    b.style.setProperty(
        '--picture',
        `url('images/${id}.jpg')`
    );

    const t = document.createElement('strong');
    t.textContent = title;

    const d = document.createElement('small');

    d.textContent = desc + (
        ['bedroom', 'quiet', 'strange'].includes(id)
            ? ' / enter →'
            : ' / unfinished'
    );

    b.append(t, d);

    b.onclick = () => openRoom(id);

    $('places').append(b);
}

// ========================================
// STORY SYSTEM
// ========================================

function story(title, text, choices = []) {
    const a = $('story');

    a.replaceChildren();

    const h = document.createElement('h2');

    h.textContent = title;
    a.append(h);

    for (const line of text) {
        const p = document.createElement('p');

        p.textContent = line;
        a.append(p);
    }

    for (const [label, fn] of choices) {
        const b = document.createElement('button');

        b.textContent = label;
        b.onclick = fn;

        a.append(b);
    }

    a.focus({ preventScroll: true });
}

function objects(items) {
    $('objects').replaceChildren();

    for (const [label, fn] of items) {
        const b = document.createElement('button');

        b.textContent = label;
        b.onclick = fn;

        $('objects').append(b);
    }
}

// ========================================
// OPEN WORLD
// ========================================

function openRoom(id) {
    stopSound();

    current = id;

    const r = rooms.find(x => x[0] === id);

    page(
        'room',
        ['bedroom', 'quiet', 'strange'].includes(id)
            ? id
            : 'field'
    );

    $('roomLabel').textContent = 'place / ' + id;
    $('roomTitle').textContent = r[1];
    $('roomDescription').textContent = r[2];

    if (id === 'bedroom') {

        objects([
            ['the window', rain],
            ['the notebook', journal],
            ['the telephone', contact],
            ['the bed', () => ground(0)],
            ['the lamp', lamp],
            ['the letter', letter]
        ]);

        bedroom();

    } else if (id === 'quiet') {

        objects([
            ['listen to rain', rain],
            ['a blank page', journal]
        ]);

        story(
            'nothing is expected here.',
            [
                'Watch the sky for a while. You can leave whenever you like.'
            ]
        );

    } else if (id === 'strange') {

        objects([
            [
                'a folded note',
                () => story(
                    'a note from nowhere',
                    [
                        'Someone has drawn a tiny house on the back of this paper.'
                    ],
                    [
                        [
                            'return to the corridor',
                            () => openRoom('strange')
                        ]
                    ]
                )
            ],
            ['a door to the field', directory]
        ]);

        story(
            'a corridor with no destination.',
            [
                'An optional imaginary place to explore. No jump scares, no hidden tasks.'
            ]
        );

    } else {

        objects([
            ['write', journal],
            ['grounding', () => ground(0)],
            ['contact someone', contact]
        ]);

        story(
            'this place is still being built.',
            [
                'You can use the tools above in the meantime.'
            ]
        );
    }
}

// ========================================
// ROOM 01: THE BEDROOM
// ========================================

function bedroom() {
    story(
        'the noise on the other side of the door.',
        [
            'Maybe you came here because home feels difficult tonight. You can tell me what brought you here, or simply explore.'
        ],
        [
            ['they are fighting right now', safety],
            ['it stopped, but i still feel scared', after],
            ['i think it is because of me', guilt],
            ['i am angry at them', anger],
            ['i just want some quiet', rest]
        ]
    );
}

// ========================================
// SAFETY
// ========================================

function safety() {
    story(
        'are you physically safe right now?',
        [
            'Before anything else, check your actual surroundings.'
        ],
        [
            [
                'yes, i am somewhere safe',
                () => story(
                    'you do not have to mediate.',
                    [
                        'If it is safe, stay away from the argument and keep your phone nearby. You can ask someone you trust to check in on you.'
                    ],
                    [
                        ['help me settle', () => ground(0)],
                        ['help me message someone', contact],
                        ['back to the room', bedroom]
                    ]
                )
            ],
            ['no / i am not sure', urgent]
        ]
    );
}

function urgent() {
    stopSound();

    story(
        'your immediate safety matters.',
        [
            'If someone is being hurt or threatened, move somewhere safer if you can. Do not put yourself between people fighting.',
            'Contact emergency services if anyone is in immediate danger (112 in the EU).',
            'If possible, reach a trusted adult or neighbour. This website cannot monitor or protect you.'
        ],
        [
            ['help me contact someone', contact],
            ['support resources', help],
            ['quick exit', exit]
        ]
    );
}

// ========================================
// AFTER THE ARGUMENT
// ========================================

function after() {
    story(
        'the house is quiet. your body might not be.',
        [
            'You might still be listening for footsteps or replaying the argument.',
            'Stress can linger after a conflict ends. If you are physically safe, try noticing something steady around you.'
        ],
        [
            ['notice my surroundings', () => ground(0)],
            ['write what happened', journal],
            ['back', bedroom]
        ]
    );
}

// ========================================
// GUILT
// ========================================

function guilt() {
    story(
        'what is yours to carry?',
        [
            'Even if the argument concerns something you did, adults are responsible for how they behave toward each other.',
            'You can take responsibility for your own actions without taking responsibility for their relationship.'
        ],
        [
            ['write what i wish i could say', journal],
            ['talk to someone', contact],
            ['back', bedroom]
        ]
    );
}

// ========================================
// ANGER
// ========================================

function anger() {
    story(
        'anger can tell you something matters.',
        [
            'You may wish someone had protected you, listened to you, or stopped shouting.',
            'If safe, give yourself some distance before deciding what to do next.'
        ],
        [
            ['write without sending', journal],
            ['back', bedroom]
        ]
    );
}

// ========================================
// REST
// ========================================

function rest() {
    story(
        'nothing to finish.',
        [
            'You can sit here without answering another question.',
            'Keep awareness of your surroundings if you need to.'
        ],
        [
            ['back to the room', bedroom]
        ]
    );
}

// ========================================
// HIDDEN LETTER
// ========================================

function letter() {
    story(
        'a letter left on the desk.',
        [
            'Dear stranger,',
            'I hope you get to experience ordinary evenings where the biggest problem is deciding what to eat.',
            'You deserve support in the real world, too. You do not need to wait until things get worse to ask for it.'
        ],
        [
            ['back', bedroom]
        ]
    );
}

// ========================================
// PRIVATE NOTEBOOK
// ========================================

function journal() {
    story(
        'the words you never sent.',
        [
            'Write anything, or nothing.',
            'This page does not save or transmit your writing. Your browser or device may still retain traces.'
        ]
    );

    const t = document.createElement('textarea');

    t.placeholder = 'i wish someone understood…';
    t.setAttribute('aria-label', 'Private writing');
    t.autocomplete = 'off';

    $('story').append(t);

    const b = document.createElement('button');

    b.textContent = 'erase these words';

    b.onclick = () => {
        t.value = '';
        t.focus();
    };

    $('story').append(b);
}

// ========================================
// GROUNDING
// ========================================

const steps = [
    'Notice five things you can see in your actual surroundings.',
    'Notice four comfortable or neutral physical sensations.',
    'Notice three sounds, if listening feels comfortable.',
    'Notice two smells, if available.',
    'Notice one taste, or take a sip of water.'
];

function ground(i) {

    if (i === steps.length) {
        story(
            'how do you feel now?',
            [
                'There is no required result. You can stop here or reach out to someone.'
            ],
            [
                ['contact someone', contact],
                ['return', () => openRoom(current)]
            ]
        );

        return;
    }

    story(
        'return to the present / ' + (i + 1),
        [
            steps[i],
            'Keep your eyes open if you prefer. Skip anything uncomfortable.',
            'If you are in danger, prioritize safety.'
        ],
        [
            ['continue', () => ground(i + 1)],
            ['skip', () => ground(i + 1)],
            ['stop', () => openRoom(current)]
        ]
    );
}

// ========================================
// TELEPHONE
// ========================================

function contact() {
    story(
        'a message to someone you trust.',
        [
            'Choose someone who is safe to contact.',
            'You can adapt this message:',
            '“Things at home are difficult right now. Could you talk to me or help me find somewhere safe?”',
            'If anyone is in immediate danger, contact local emergency services.'
        ],
        [
            ['support resources', help],
            ['return', () => openRoom(current)]
        ]
    );
}

// ========================================
// REAL-WORLD SUPPORT
// ========================================

function help() {
    stopSound();

    if ($('room').hidden) {
        page('room', 'quiet');

        $('roomTitle').textContent = 'real-world support';
        $('roomLabel').textContent = 'support';
        $('roomDescription').textContent = '';

        objects([]);
    }

    story(
        'you can reach someone.',
        [
            'Immediate danger: contact local emergency services (112 in the EU).',
            'In Austria, children and young people can call 147 (Rat auf Draht).',
            'For other countries, use the directory below.',
            'This website is not a crisis service.'
        ]
    );

    const a = document.createElement('a');

    a.href = 'https://findahelpline.com/';
    a.textContent = 'Find a helpline in your country ↗';
    a.rel = 'noreferrer';

    $('story').append(a);
}

// ========================================
// QUICK EXIT
// ========================================

function exit() {
    stopSound();

    location.replace('https://www.google.com/');
}

$('exit').onclick = exit;
$('help').onclick = help;

// ========================================
// LAMP
// ========================================

function lamp() {
    const landscape = document.querySelector('.landscape');

    landscape.style.filter = landscape.style.filter
        ? ''
        : 'sepia(.4) brightness(1.25)';
}

// ========================================
// AMBIENT SOUND GENERATOR
// ========================================

async function toggleSound() {

    if (enabled) {
        stopSound();
        return;
    }

    if (quiet) return;

    try {
        audio = audio || new (
            window.AudioContext ||
            window.webkitAudioContext
        )();

        await audio.resume();

        const buffer = audio.createBuffer(
            1,
            audio.sampleRate * 3,
            audio.sampleRate
        );

        const data = buffer.getChannelData(0);

        let last = 0;

        for (let i = 0; i < data.length; i++) {
            last = (
                last + .025 * (Math.random() * 2 - 1)
            ) / 1.025;

            data[i] = last * 3;
        }

        source = audio.createBufferSource();

        source.buffer = buffer;
        source.loop = true;

        const gain = audio.createGain();

        gain.gain.value = .18;

        source.connect(gain).connect(audio.destination);
        source.start();

        enabled = true;

        $('sound').textContent = 'sound on';
        $('sound').setAttribute('aria-pressed', 'true');

    } catch {
        stopSound();
    }
}

$('sound').onclick = toggleSound;

// ========================================
// THE WINDOW
// ========================================

function rain() {
    story(
        'outside the window.',
        [
            'An optional soft noise soundscape.',
            'Only use sound if you do not need to stay alert to what is happening around you.'
        ],
        [
            ['toggle ambient sound', toggleSound],
            ['return', () => openRoom(current)]
        ]
    );
}

// ========================================
// QUIET MODE
// ========================================

$('quiet').onclick = () => {

    quiet = !quiet;

    document.body.classList.toggle('quiet', quiet);

    $('quiet').setAttribute(
        'aria-pressed',
        String(quiet)
    );

    $('quiet').textContent = quiet
        ? 'quiet mode on'
        : 'quiet mode';

    if (quiet) {
        stopSound();
    }
};
