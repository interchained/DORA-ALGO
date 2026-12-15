"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VERSION = void 0;
exports.createSession = createSession;
exports.current = current;
exports.dispatch = dispatch;
exports.replay = replay;
exports.catalog = catalog;
exports.exportRecord = exportRecord;
exports.traceReplay = traceReplay;
/** Concierge Intelligence — offline deterministic engine, no I/O. */
exports.VERSION = '1.1.0';
const BANK = {
    open: {
        label: 'Warm introduction',
        why: 'Identify yourself and the salon without assuming the guest knows you.',
        a: [
            'Hi{guest}, it’s {{hostName}} over at {{businessName}}.',
            'Hey{guest}, {{hostName}} here from {{businessName}}.',
            'Hello{guest}, this is {{hostName}} calling from {{businessName}}.',
        ],
        b: [
            'How have you been?',
            'How are you doing today?',
            'Do you have a quick moment to talk?',
        ],
    },
    owner: {
        label: 'Establish ownership',
        why: 'Clarify who you are only when familiarity is absent or uncertain.',
        a: [
            'I wanted to introduce myself as one of the owners of {{businessName}}.',
            'I’m one of the owners here at {{businessName}}.',
            'I’m {{hostName}}, one of the owners of {{businessName}}, alongside {{cohostName}}.',
        ],
        b: [
            'I wanted to personally introduce myself and let you know we’re here if you need anything.',
            'We’d love to make it easier for you to reach us directly.',
            'I’m reaching out personally to reconnect with our guests and share our updated contact information.',
        ],
    },
    cohost: {
        label: 'Bridge through your co-host',
        why: 'Build on the existing relationship rather than restarting it.',
        a: [
            'I’m {{hostName}}, and I run {{businessName}} together with my co-host, {{cohostName}}.',
            'You may know my co-host, {{cohostName}}. I’m {{hostName}}, and we’re the owners of {{businessName}}.',
        ],
        b: [
            'I wanted to make sure you have a direct way to reach us.',
            'I’m happy to help coordinate anything you need with the salon.',
            'I wanted to say hello and let you know I’m available to assist you.',
        ],
    },
    reconnect: {
        label: 'Reconnect naturally',
        why: 'Acknowledge familiarity and give the guest room to speak.',
        a: [
            'It’s great to catch up with you.',
            'I’m glad I caught you.',
            'It’s lovely to hear from you.',
        ],
        b: [
            'How have things been with you lately?',
            'How’s everything going on your end?',
            'What have you been up to lately?',
        ],
    },
    concierge: {
        label: 'Establish concierge access',
        why: 'Provide a useful contact channel without making an appointment a condition.',
        a: [
            'We’ve set up a dedicated concierge line: {{conciergeNumber}}.',
            'Our new direct call and text number is {{conciergeNumber}}.',
            'You can now reach our concierge directly at {{conciergeNumber}}.',
        ],
        b: [
            'Please feel free to save it for when you need us.',
            'You’re welcome to call or text whenever you need help with an appointment or a question.',
            'We’d be happy to help coordinate your visits whenever you need us.',
        ],
    },
    discover: {
        label: 'Discover an actual need',
        why: 'Ask one open question; avoid assuming service or readiness.',
        a: [
            'Is there anything we could help you with at the moment?',
            'Have you been thinking about anything different for your hair?',
            'Is there anything you’ve been wanting to ask us about?',
        ],
        b: [
            'I’m happy to help if you’d like.',
            'We can always explore options together.',
            'Whenever it’s useful to you, we’re here.',
        ],
    },
    service: {
        label: 'Clarify service',
        why: 'Establish the desired service before offering an appointment.',
        a: [
            'What were you hoping to have done?',
            'Were you thinking about maintaining your current look or trying something different?',
            'What would you like us to help you with?',
        ],
        b: [
            'I’d be happy to help find the right service.',
            'We can work out what makes sense for you.',
            'That will help me coordinate the right appointment.',
        ],
    },
    style: {
        label: 'Clarify stylist preference',
        why: 'Preserve the guest’s relationship with a preferred stylist.',
        a: [
            'Is there someone on our team you’d prefer to see?',
            'Do you have a preferred stylist, or are you flexible?',
            'Would you like me to help pair you with someone?',
        ],
        b: [
            'We can work around your preference.',
            'I’d be happy to help coordinate that.',
        ],
    },
    time: {
        label: 'Establish timing',
        why: 'Discover scheduling needs; no unverified promises of availability.',
        a: [
            'What days or times usually work best for you?',
            'Would you prefer something sooner or a little further out?',
            'When would be most convenient for you?',
        ],
        b: [
            'I can check what we actually have available.',
            'I’d be happy to look at options for you.',
            'We can see what works around your schedule.',
        ],
    },
    booking: {
        label: 'Offer booking assistance',
        why: 'Only offer to check availability; confirm the actual booking in the CRM.',
        a: [
            'Would you like me to check our availability for you?',
            'I’d be happy to look at the schedule with you.',
            'If you’re ready, I can help coordinate your next visit.',
        ],
        b: [
            'We’ll confirm the details together before booking.',
            'We can see what works without committing you to anything.',
            'I’ll check the actual openings before making any promises.',
        ],
    },
    busy: {
        label: 'Respect their time',
        why: 'The guest said they cannot talk; acknowledge and allow a callback preference to be observed.',
        a: [
            'Of course, I don’t want to interrupt your day.',
            'Absolutely, I’ll let you get back to what you’re doing.',
            'No worries at all.',
        ],
        b: [
            'Would you prefer to reach out to us when it’s convenient, or would you like me to call another time?',
            'Is there a better time you’d like me to reach you, or shall I leave it with you?',
            'You’re welcome to contact {{businessName}} whenever it works for you.',
        ],
    },
    price: {
        label: 'Explore service and budget transparently',
        why: 'Offer consultation or pricing clarity without inventing discounts.',
        a: [
            'I understand. We can look at service options that make sense for what you need.',
            'Absolutely, I want you to know the cost before you decide.',
            'I appreciate you telling me that.',
        ],
        b: [
            'Would it help if we looked at suitable services and confirmed the pricing first?',
            'If you’d like, we can arrange a consultation to explore options within your budget.',
            'Would you like me to check what options are appropriate before you make any decision?',
        ],
    },
    elsewhere: {
        label: 'Respect their current stylist',
        why: 'Do not pressure the guest to leave a relationship they value.',
        a: [
            'I’m glad you’ve found someone you’re comfortable with.',
            'I understand; finding a stylist you trust is very personal.',
            'I appreciate you letting me know.',
        ],
        b: [
            'Our door is always open if you ever need something we can help with.',
            'You’re always welcome to reach out if you need a product or a service in the future.',
            'I mainly wanted you to know that we’re available if you ever need us.',
        ],
    },
    complaint: {
        label: 'Listen to service feedback',
        why: 'Prioritize listening and accountability over booking.',
        a: [
            'I’m sorry to hear your experience wasn’t what you hoped for.',
            'I appreciate you being candid with me.',
            'I’m sorry that happened.',
        ],
        b: [
            'Would you be comfortable telling me a little more about what happened?',
            'I’d like to understand your experience better, if you’re comfortable sharing it.',
            'What would you have liked us to do differently?',
        ],
    },
    recovery: {
        label: 'Offer an appropriate recovery path',
        why: 'Offer owner assistance without promising compensation or a result.',
        a: [
            'Thank you for explaining that to me.',
            'I appreciate the opportunity to understand your experience.',
            'That’s something I take seriously as an owner.',
        ],
        b: [
            'If you’d like, I can look into it and discuss an appropriate next step with you.',
            'Would you be comfortable with me reviewing this and following up?',
            'If you ever want to explore a return visit, I’d be happy to personally coordinate a consultation.',
        ],
    },
    occasion: {
        label: 'Explore future timing',
        why: 'Let the guest determine the timeline and whether a consultation is helpful.',
        a: [
            'That sounds like something we could help you plan for.',
            'We’d love to help whenever the timing is right.',
            'I’d be happy to discuss your timeline.',
        ],
        b: [
            'Would a consultation ahead of time be useful to you?',
            'When would you ideally want to start planning your hair?',
            'Is there a timeframe you’d like us to keep in mind?',
        ],
    },
    booked: {
        label: 'Support existing appointment',
        why: 'Avoid duplicate bookings; offer preparation or changes only if requested.',
        a: [
            'Thanks for letting me know.',
            'I appreciate the update.',
            'I’m glad we could connect.',
        ],
        b: [
            'Would you like me to check the details?',
            'If you need to make any changes, we’d be happy to help.',
            'Is there anything you’d like me to look into?',
        ],
    },
    notready: {
        label: 'Leave the door open',
        why: 'Respect that the guest does not currently want to book.',
        a: [
            'Of course, there’s no rush.',
            'That’s absolutely fine.',
            'I completely understand.',
        ],
        b: [
            'We’d love to see you whenever the time is right for you.',
            'I mainly wanted you to know we’re here whenever you need us.',
            'Feel free to reach out whenever it’s convenient for you.',
        ],
    },
    verify: {
        label: 'Offer independent verification',
        why: 'Clearly explain the owner outreach and allow verification via established channels.',
        a: [
            'That’s a fair question. I’m calling as an owner of {{businessName}} to reconnect with previous guests and share our concierge contact information.',
            'I understand your caution. This is personal outreach from {{businessName}}, and we’d love to welcome you back if you’re interested.',
        ],
        b: [
            'You can verify us through our established main salon number or official website; I’m not asking for payment or personal information.',
            'Please feel free to look us up independently. There’s no obligation to continue this call.',
        ],
    },
    voicemail: {
        label: 'Brief voicemail',
        why: 'Keep the message non-sensitive and do not assume permission for further outreach.',
        a: [
            'Hi, this is {{hostName}} from {{businessName}}.',
            'Hello, {{hostName}} here from {{businessName}}.',
        ],
        b: [
            'I wanted to share our updated concierge contact information. If you’d like to reach us, call or text {{conciergeNumber}}. Have a lovely day.',
            'I was reaching out personally to say hello. You can reach our concierge at {{conciergeNumber}} whenever you need us. Thank you.',
        ],
    },
    close: {
        label: 'Warm close',
        why: 'Close the conversation without introducing unnecessary new asks.',
        a: [
            'It was lovely speaking with you.',
            'Thank you for taking a moment to talk with me.',
            'I appreciate your time today.',
        ],
        b: [
            'Have a wonderful day.',
            'We’re here whenever you need us.',
            'Take care, and enjoy the rest of your day.',
        ],
    },
};
const DEFAULT = {
    guest: '',
    familiarity: 'unknown',
    concierge: 'unknown',
    service: '',
    stylist: '',
    availability: '',
    existingAppointment: false,
};
const P = {
    unknown: [],
    start: ['open'],
    warm: ['reconnect', 'concierge', 'discover'],
    new: ['owner', 'concierge', 'discover'],
    ready: ['service', 'style', 'time', 'booking'],
    busy: ['busy'],
    // Prioritize timing without losing the other discovery questions.
    timing: ['time', 'service', 'style', 'booking'],
    price: ['price'],
    elsewhere: ['elsewhere', 'close'],
    complaint: ['complaint'],
    occasion: ['occasion'],
    booked: ['booked', 'concierge', 'close'],
    notready: ['notready', 'close'],
    skeptic: ['verify'],
    voicemail: ['voicemail'],
    done: [],
    continue: [],
    recovery_requested: ['recovery'],
};
function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}
function plain(x) {
    return (!!x &&
        typeof x === 'object' &&
        [Object.prototype, null].includes(Object.getPrototypeOf(x)) &&
        Reflect.ownKeys(x).every((k) => typeof k === 'string' &&
            Object.getOwnPropertyDescriptor(x, k)?.enumerable &&
            Object.hasOwn(Object.getOwnPropertyDescriptor(x, k), 'value')));
}
function validateEvent(e) {
    if (!plain(e) || !Object.hasOwn(e, 'type') || typeof e.type !== 'string')
        throw new Error('Invalid event');
    const keys = e.type === 'observe'
        ? ['type', 'signal', 'patch']
        : ['end', 'suspend', 'resume', 'discard'].includes(e.type)
            ? ['type']
            : ['type', 'token'];
    if (Object.keys(e).some((k) => !keys.includes(k)))
        throw new Error('Unexpected event field');
}
function patchContext(c, p = {}) {
    if (!plain(p))
        throw new Error('Invalid context patch');
    for (const [k, v] of Object.entries(p)) {
        if (!Object.hasOwn(DEFAULT, k))
            throw new Error('Unknown context field: ' + k);
        if (k === 'existingAppointment') {
            if (typeof v !== 'boolean')
                throw new Error('Invalid appointment flag');
            continue;
        }
        if (typeof v !== 'string' ||
            /[{}]/.test(v) ||
            v.length > 500 ||
            /[\u0000-\u001f\u007f]/.test(v))
            throw new Error('Invalid context value: ' + k);
        const allowed = {
            familiarity: ['unknown', 'new', 'host', 'cohost', 'both'],
            concierge: ['unknown', 'provided', 'known', 'declined'],
        };
        if (allowed[k] && !allowed[k].includes(v))
            throw new Error('Invalid context enum: ' + k);
    }
    const next = { ...c, ...p };
    for (const k of ['guest', 'service', 'stylist', 'availability'])
        next[k] = next[k].trim();
    return next;
}
const defaults = {
    hostName: 'your host',
    businessName: 'our salon',
    cohostName: 'my colleague',
    conciergeNumber: 'this number',
};
const placeholders = /\{\{(hostName|businessName|cohostName|conciergeNumber)\}\}|\{guest\}/g;
function render(line, pack, guest) {
    return line.replace(placeholders, (_, key) => key ? (pack[key] ?? defaults[key]) : guest ? ', ' + guest : '');
}
function cleanText(x) {
    return (typeof x === 'string' &&
        !!x.trim() &&
        x.length <= 500 &&
        !/[{}\u0000-\u001f\u007f]/.test(x));
}
function validatePack(pack, guest) {
    if (!plain(pack))
        throw new Error('Invalid pack');
    for (const [k, v] of Object.entries(pack)) {
        if (k === 'wording')
            continue;
        if (!Object.hasOwn(defaults, k) || !cleanText(v))
            throw new Error('Invalid identity field');
    }
    if (pack.wording !== undefined) {
        if (!plain(pack.wording))
            throw new Error('Invalid wording');
        for (const [id, lines] of Object.entries(pack.wording)) {
            if (!Object.hasOwn(BANK, id) ||
                !Array.isArray(lines) ||
                !lines.length ||
                lines.length > 100)
                throw new Error('Invalid variants');
            const seen = new Set();
            for (const line of lines) {
                if (typeof line !== 'string' || line.length > 500)
                    throw new Error('Invalid template');
                const text = render(line, pack, guest);
                if (!cleanText(text) || seen.has(text))
                    throw new Error('Invalid or duplicate rendered variant');
                seen.add(text);
            }
        }
    }
    return JSON.parse(JSON.stringify(pack));
}
// A compound turn is one observation. Consent and disengagement outrank intent.
const precedence = [
    'done',
    'voicemail',
    'notready',
    'elsewhere',
    'busy',
    'complaint',
    'skeptic',
    'recovery_requested',
    'unknown',
    'booked',
    'price',
    'occasion',
    'ready',
    'timing',
    'new',
    'warm',
    'start',
    'continue',
];
function normalize(input) {
    const list = typeof input === 'string' ? [input] : input;
    if (!Array.isArray(list) || !list.length || list.length > precedence.length)
        throw new Error('Invalid observation');
    for (const x of list)
        if (!precedence.includes(x))
            throw new Error('Unknown signal');
    return precedence.filter((x) => list.includes(x));
}
const fields = {
    service: 'service',
    stylist: 'style',
    availability: 'time',
    concierge: 'concierge',
    existingAppointment: 'booking',
};
function facts(c) {
    const result = [];
    for (const key of Object.keys(fields)) {
        if (key === 'concierge' ? ['known', 'provided'].includes(c[key]) : !!c[key])
            result.push(fields[key]);
    }
    return result;
}
function activate(s) {
    const c = s.context;
    let q = [...P[s.intent]];
    if (s.intent === 'new' || s.intent === 'warm') {
        q[0] =
            c.familiarity === 'cohost'
                ? 'cohost'
                : ['host', 'both'].includes(c.familiarity) ||
                    (s.intent === 'warm' && c.familiarity === 'unknown')
                    ? 'reconnect'
                    : 'owner';
    }
    s.suppressed = [];
    s.reasons = {};
    if ((s.appointmentReported || c.existingAppointment) &&
        q.includes('booking')) {
        s.suppressed = q;
        for (const x of q)
            s.reasons[x] = c.existingAppointment
                ? 'verified-appointment'
                : 'reported-appointment';
        q = ['booked'];
    }
    s.queue = q.filter((x) => {
        const reason = x === 'concierge' && c.concierge === 'declined'
            ? 'declined'
            : s.achieved.includes(x)
                ? 'known'
                : s.completed.includes(x)
                    ? 'delivered'
                    : null;
        if (reason) {
            s.reasons[x] = reason;
            s.suppressed.push(x);
            return false;
        }
        return true;
    });
    // A delivered question is suppressed, but its answer may still be missing.
    // Keep the future plan visible until booking would become actionable.
    if (s.queue[0] === 'booking' && !(c.service && c.stylist && c.availability)) {
        s.queue.shift();
        s.suppressed.push('booking');
        s.reasons.booking = 'missing-details';
    }
    s.phase = s.queue.length ? 'active' : 'awaiting';
    return s;
}
function createSession(seed, context = {}, pack = {}) {
    if (typeof seed !== 'string' || !seed.trim() || seed.length > 500)
        throw new Error('A stable session seed is required');
    const c = patchContext(DEFAULT, context);
    return activate({
        version: exports.VERSION,
        seed,
        pack: validatePack(pack, c.guest),
        appointmentReported: false,
        context: c,
        signal: 'start',
        intent: 'start',
        observations: [],
        suspended: [],
        achieved: facts(c),
        reasons: {},
        suppressed: [],
        queue: [],
        completed: [],
        rotations: {},
        phase: 'awaiting',
        revision: 0,
        history: [],
    });
}
function check(s) {
    if (!s || s.version !== exports.VERSION)
        throw new Error('Unsupported state version');
    if (!['active', 'awaiting', 'closed'].includes(s.phase) ||
        !Number.isSafeInteger(s.revision) ||
        s.revision < 0 ||
        !precedence.includes(s.intent) ||
        !Array.isArray(s.queue) ||
        s.queue.some((x) => !Object.hasOwn(BANK, x)) ||
        (s.phase === 'active' && !s.queue.length) ||
        (s.phase === 'closed' && (s.queue.length || s.suspended.length)))
        throw new Error('Invalid state');
}
function current(s) {
    check(s);
    if (s.phase !== 'active')
        return null;
    const objective = s.queue[0], o = BANK[objective], n = s.rotations[objective] ?? 0;
    const lines = s.pack.wording?.[objective];
    const total = lines?.length ?? o.a.length * o.b.length, i = (hash(s.seed + '|' + objective) + n) % total;
    const text = render(lines?.[i] ?? o.a[Math.floor(i / o.b.length)] + ' ' + o.b[i % o.b.length], s.pack, s.context.guest);
    return {
        objective,
        text,
        reason: o.why,
        variant: i + 1,
        total,
        cycle: Math.floor(n / total) + 1,
        token: JSON.stringify([exports.VERSION, s.seed, s.revision, objective, n, text]),
    };
}
function close(s) {
    s.queue = [];
    s.suppressed = [];
    s.reasons = {};
    s.suspended = [];
    s.phase = 'closed';
    return s;
}
function suspend(s) {
    if (!s.queue.length)
        throw new Error('Nothing to suspend');
    s.suspended = s.suspended.filter((x) => x !== s.intent);
    s.suspended.push(s.intent);
    s.intent = 'unknown';
    s.suppressed = [];
    s.reasons = {};
    s.queue = [];
    s.phase = 'awaiting';
}
const interruptions = [
    'price',
    'skeptic',
    'complaint',
    'occasion',
    'recovery_requested',
    'unknown',
];
function observe(s, event) {
    const before = s.context;
    const c = patchContext(before, event.patch);
    if (c.guest !== before.guest)
        validatePack(s.pack, c.guest);
    s.context = c;
    s.achieved = facts(c);
    const signals = normalize(event.signal);
    s.observations = signals;
    const signal = (s.signal = signals[0]);
    if (signals.includes('booked')) {
        if (!s.appointmentReported)
            s.completed = s.completed.filter((x) => x !== 'booked');
        s.appointmentReported = true;
    }
    // Explicit host correction takes priority over a simultaneous report.
    if (event.patch?.existingAppointment === false) {
        s.appointmentReported = false;
        s.suspended = s.suspended.filter((x) => x !== 'booked');
        if (s.intent === 'booked')
            s.intent = 'unknown';
    }
    for (const key of Object.keys(fields)) {
        if (before[key] !== c[key]) {
            s.completed = s.completed.filter((x) => x !== fields[key] && (key === 'concierge' || x !== 'booking'));
        }
    }
    if (signal === 'done')
        return close(s);
    if (signal === 'continue')
        return activate(s);
    if (interruptions.includes(signal)) {
        const deferred = signals.find((x) => x === 'ready' || x === 'timing');
        if (deferred && signal !== 'unknown') {
            s.suspended = [deferred];
            s.queue = [];
        }
        if (s.queue.length && s.intent !== signal && s.intent !== 'start')
            suspend(s);
        if (s.intent !== signal && ['price', 'complaint'].includes(signal))
            s.completed = s.completed.filter((x) => x !== signal && !(signal === 'complaint' && x === 'recovery'));
    }
    else
        s.suspended = [];
    s.suspended = s.suspended.filter((x) => x !== signal);
    s.intent = signal === 'booked' && !s.appointmentReported ? 'unknown' : signal;
    return activate(s);
}
/** Pure transition. No timestamps, randomness, I/O or external actions. */
function dispatch(state, event) {
    check(state);
    if (state.phase === 'closed')
        throw new Error('Session closed');
    validateEvent(event);
    const s = {
        ...state,
        context: { ...state.context },
        pack: JSON.parse(JSON.stringify(state.pack)),
        queue: [...state.queue],
        observations: [...state.observations],
        suspended: [...state.suspended],
        reasons: { ...state.reasons },
        suppressed: [...state.suppressed],
        achieved: [...state.achieved],
        completed: [...state.completed],
        rotations: { ...state.rotations },
        history: state.history.map(({ signal, script }) => ({
            signal,
            script: { ...script },
        })),
    };
    s.revision++;
    switch (event.type) {
        case 'observe':
            return observe(s, event);
        case 'suspend':
            suspend(s);
            return s;
        case 'discard':
        case 'resume': {
            if (!s.suspended.length)
                throw new Error('Nothing suspended');
            if (event.type === 'discard') {
                s.suspended.pop();
                return s;
            }
            if (s.queue.length)
                throw new Error('Finish the current objective first');
            s.intent = s.suspended.pop();
            return activate(s);
        }
        case 'replace':
        case 'used': {
            const script = current(state);
            if (!script || script.token !== event.token)
                throw new Error('Stale or unavailable script token');
            s.rotations[script.objective] = (s.rotations[script.objective] ?? 0) + 1;
            if (event.type === 'replace')
                return s;
            s.history.push({ signal: s.intent, script });
            s.completed.push(script.objective);
            s.queue.shift();
            // Delivery is not consent, comprehension, or a confirmed booking.
            if (['voicemail', 'close'].includes(script.objective))
                return close(s);
            else
                s.phase = 'awaiting';
            return s;
        }
        case 'end':
            return close(s);
        default:
            throw new Error('Unknown event type');
    }
}
function replay(seed, context, events, pack = {}) {
    if (!Array.isArray(events))
        throw new Error('Invalid events');
    let state = createSession(seed, context, pack);
    for (const event of events)
        state = dispatch(state, event);
    return state;
}
function catalog(pack = {}) {
    validatePack(pack, '');
    return Object.entries(BANK).map(([id, x]) => ({
        id: id,
        label: x.label,
        reason: x.why,
        variants: pack.wording?.[id]?.length ?? x.a.length * x.b.length,
    }));
}
function exportRecord(s) {
    check(s);
    return {
        decision: {
            intent: s.intent,
            observations: [...s.observations],
            suspended: [...s.suspended],
            achieved: [...s.achieved],
            reasons: { ...s.reasons },
            suppressed: [...s.suppressed],
            revision: s.revision,
        },
        schema: 'concierge.engine.v1',
        engineVersion: exports.VERSION,
        appointmentReported: s.appointmentReported,
        context: { ...s.context },
        observedSignal: s.signal,
        phase: s.phase,
        operatorMarkedScripts: s.history.map((x) => ({
            signal: x.signal,
            script: { ...x.script },
        })),
        nextObjectives: [...s.queue],
    };
}
/** Opt-in evidence reconstruction. No audit trail is retained by live dispatch. */
function traceReplay(seed, context, events, pack = {}) {
    if (!Array.isArray(events))
        throw new Error('Invalid events');
    let s = createSession(seed, context, pack);
    const inputs = { seed, context: { ...context }, pack: s.pack };
    const sources = {};
    function recordSources(p) {
        for (const k of Object.keys(p))
            sources[k] = s.revision;
    }
    recordSources(context);
    let reportRevision = null;
    function snapshot(event) {
        return {
            revision: s.revision,
            event,
            phase: s.phase,
            intent: s.intent,
            context: { ...s.context },
            sources: { ...sources },
            reportRevision,
            observations: [...s.observations],
            suspended: [...s.suspended],
            achieved: [...s.achieved],
            delivered: [...s.completed],
            suppression: { ...s.reasons },
            queue: [...s.queue],
            suggestion: current(s),
        };
    }
    const steps = [snapshot(null)];
    for (const event of events) {
        s = dispatch(s, event);
        if (event.type === 'observe') {
            recordSources(event.patch ?? {});
            if (s.observations.includes('booked'))
                reportRevision = s.revision;
            if (!s.appointmentReported)
                reportRevision = null;
        }
        steps.push(snapshot(JSON.parse(JSON.stringify(event))));
    }
    return { schema: 'dora.trace.v1', engineVersion: exports.VERSION, inputs, steps };
}
