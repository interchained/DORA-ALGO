"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VERSION = void 0;
exports.createSession = createSession;
exports.current = current;
exports.dispatch = dispatch;
exports.replay = replay;
exports.catalog = catalog;
exports.exportRecord = exportRecord;
/** Concierge Intelligence — offline deterministic engine, no I/O. */
exports.VERSION = '1.0.1';
const BANK = {
    open: { label: 'Warm introduction', why: 'Identify yourself and the salon without assuming the guest knows you.', a: ['Hi{guest}, it’s {{hostName}} over at {{businessName}}.', 'Hey{guest}, {{hostName}} here from {{businessName}}.', 'Hello{guest}, this is {{hostName}} calling from {{businessName}}.'], b: ['How have you been?', 'How are you doing today?', 'Do you have a quick moment to talk?'] },
    owner: { label: 'Establish ownership', why: 'Clarify who you are only when familiarity is absent or uncertain.', a: ['My co-host, Alex, and I took ownership of {{businessName}} earlier this year.', 'Alex and I are the owners of {{businessName}} now.', 'I’m {{hostName}}, one of the owners of {{businessName}}, alongside my co-host Alex.'], b: ['I wanted to personally introduce myself and let you know we’re here if you need anything.', 'We’d love to make it easier for you to reach us directly.', 'I’m reaching out personally to reconnect with our guests and share our updated contact information.'] },
    cohost: { label: 'Bridge through your co-host', why: 'Build on the existing relationship rather than restarting it.', a: ['I’m {{hostName}}, and I run {{businessName}} together with my co-host, Alex.', 'You may know my co-host, Alex. I’m {{hostName}}, and we’re the owners of {{businessName}}.'], b: ['I wanted to make sure you have a direct way to reach us.', 'I’m happy to help coordinate anything you need with the salon.', 'I wanted to say hello and let you know I’m available to assist you.'] },
    reconnect: { label: 'Reconnect naturally', why: 'Acknowledge familiarity and give the guest room to speak.', a: ['It’s great to catch up with you.', 'I’m glad I caught you.', 'It’s lovely to hear from you.'], b: ['How have things been with you lately?', 'How’s everything going on your end?', 'What have you been up to lately?'] },
    concierge: { label: 'Establish concierge access', why: 'Provide a useful contact channel without making an appointment a condition.', a: ['We’ve set up a dedicated concierge line: {{conciergeNumber}}.', 'Our new direct call and text number is {{conciergeNumber}}.', 'You can now reach our concierge directly at {{conciergeNumber}}.'], b: ['Our main salon number hasn’t changed; this is another way to reach us for help.', 'You’re welcome to call or text whenever you need help with an appointment or a question.', 'We’d be happy to help coordinate your visits whenever you need us.'] },
    discover: { label: 'Discover an actual need', why: 'Ask one open question; avoid assuming service or readiness.', a: ['Is there anything we could help you with at the moment?', 'Have you been thinking about anything different for your hair?', 'Is there anything you’ve been wanting to ask us about?'], b: ['I’m happy to help if you’d like.', 'We can always explore options together.', 'Whenever it’s useful to you, we’re here.'] },
    service: { label: 'Clarify service', why: 'Establish the desired service before offering an appointment.', a: ['What were you hoping to have done?', 'Were you thinking about maintaining your current look or trying something different?', 'What would you like us to help you with?'], b: ['I’d be happy to help find the right service.', 'We can work out what makes sense for you.', 'That will help me coordinate the right appointment.'] },
    style: { label: 'Clarify stylist preference', why: 'Preserve the guest’s relationship with a preferred stylist.', a: ['Is there someone on our team you’d prefer to see?', 'Do you have a preferred stylist, or are you flexible?', 'Would you like me to help pair you with someone?'], b: ['We can work around your preference.', 'I’d be happy to help coordinate that.'] },
    time: { label: 'Establish timing', why: 'Discover scheduling needs; no unverified promises of availability.', a: ['What days or times usually work best for you?', 'Would you prefer something sooner or a little further out?', 'When would be most convenient for you?'], b: ['I can check what we actually have available.', 'I’d be happy to look at options for you.', 'We can see what works around your schedule.'] },
    booking: { label: 'Offer booking assistance', why: 'Only offer to check availability; confirm the actual booking in the CRM.', a: ['Would you like me to check our availability for you?', 'I’d be happy to look at the schedule with you.', 'If you’re ready, I can help coordinate your next visit.'], b: ['We’ll confirm the details together before booking.', 'We can see what works without committing you to anything.', 'I’ll check the actual openings before making any promises.'] },
    busy: { label: 'Respect their time', why: 'The guest said they cannot talk; acknowledge and allow a callback preference to be observed.', a: ['Of course, I don’t want to interrupt your day.', 'Absolutely, I’ll let you get back to what you’re doing.', 'No worries at all.'], b: ['Would you prefer to reach out to us when it’s convenient, or would you like me to call another time?', 'Is there a better time you’d like me to reach you, or shall I leave it with you?', 'You’re welcome to contact {{businessName}} whenever it works for you.'] },
    price: { label: 'Explore service and budget transparently', why: 'Offer consultation or pricing clarity without inventing discounts.', a: ['I understand. We can look at service options that make sense for what you need.', 'Absolutely, I want you to know the cost before you decide.', 'I appreciate you telling me that.'], b: ['Would it help if we looked at suitable services and confirmed the pricing first?', 'If you’d like, we can arrange a consultation to explore options within your budget.', 'Would you like me to check what options are appropriate before you make any decision?'] },
    elsewhere: { label: 'Respect their current stylist', why: 'Do not pressure the guest to leave a relationship they value.', a: ['I’m glad you’ve found someone you’re comfortable with.', 'I understand; finding a stylist you trust is very personal.', 'I appreciate you letting me know.'], b: ['Our door is always open if you ever need something we can help with.', 'You’re always welcome to reach out if you need a product or a service in the future.', 'I mainly wanted you to know that we’re available if you ever need us.'] },
    complaint: { label: 'Listen to service feedback', why: 'Prioritize listening and accountability over booking.', a: ['I’m sorry to hear your experience wasn’t what you hoped for.', 'I appreciate you being candid with me.', 'I’m sorry that happened.'], b: ['Would you be comfortable telling me a little more about what happened?', 'I’d like to understand your experience better, if you’re comfortable sharing it.', 'What would you have liked us to do differently?'] },
    recovery: { label: 'Offer an appropriate recovery path', why: 'Offer owner assistance without promising compensation or a result.', a: ['Thank you for explaining that to me.', 'I appreciate the opportunity to understand your experience.', 'That’s something I take seriously as an owner.'], b: ['If you’d like, I can look into it and discuss an appropriate next step with you.', 'Would you be comfortable with me reviewing this and following up?', 'If you ever want to explore a return visit, I’d be happy to personally coordinate a consultation.'] },
    occasion: { label: 'Explore future timing', why: 'Let the guest determine the timeline and whether a consultation is helpful.', a: ['That sounds like something we could help you plan for.', 'We’d love to help whenever the timing is right.', 'We can certainly work with your timeline.'], b: ['Would a consultation ahead of time be useful to you?', 'When would you ideally want to start planning your hair?', 'Is there a timeframe you’d like us to keep in mind?'] },
    booked: { label: 'Support existing appointment', why: 'Avoid duplicate bookings; offer preparation or changes only if requested.', a: ['Thanks for letting me know.', 'I appreciate the update.', 'I’m glad we could connect.'], b: ['Would you like me to check the details?', 'If you need to make any changes, we’d be happy to help.', 'Is there anything you’d like me to look into?'] },
    notready: { label: 'Leave the door open', why: 'Respect that the guest does not currently want to book.', a: ['Of course, there’s no rush.', 'That’s absolutely fine.', 'I completely understand.'], b: ['We’d love to see you whenever the time is right for you.', 'I mainly wanted you to know we’re here whenever you need us.', 'Feel free to reach out whenever it’s convenient for you.'] },
    verify: { label: 'Offer independent verification', why: 'Clearly explain the owner outreach and allow verification via established channels.', a: ['That’s a fair question. I’m calling as an owner of {{businessName}} to reconnect with previous guests and share our concierge contact information.', 'I understand your caution. This is personal outreach from {{businessName}}, and we’d love to welcome you back if you’re interested.'], b: ['You can verify us through our established main salon number or official website; I’m not asking for payment or personal information.', 'Please feel free to look us up independently. There’s no obligation to continue this call.'] },
    voicemail: { label: 'Brief voicemail', why: 'Keep the message non-sensitive and do not assume permission for further outreach.', a: ['Hi, this is {{hostName}} from {{businessName}}.', 'Hello, {{hostName}} here from {{businessName}}.'], b: ['I wanted to share our updated concierge contact information. If you’d like to reach us, call or text {{conciergeNumber}}. Have a lovely day.', 'I was reaching out personally to say hello. You can reach our concierge at {{conciergeNumber}} whenever you need us. Thank you.'] },
    close: { label: 'Warm close', why: 'Close the conversation without introducing unnecessary new asks.', a: ['It was lovely speaking with you.', 'Thank you for taking a moment to talk with me.', 'I appreciate your time today.'], b: ['Have a wonderful day.', 'We’re here whenever you need us.', 'Take care, and enjoy the rest of your day.'] }
};
const DEFAULT = { guest: '', familiarity: 'unknown', concierge: 'unknown', service: '', stylist: '', availability: '', existingAppointment: false };
const SIGNALS = ['unknown', 'start', 'warm', 'new', 'ready', 'busy', 'timing', 'price', 'elsewhere', 'complaint', 'occasion', 'booked', 'notready', 'skeptic', 'voicemail', 'done', 'continue', 'recovery_requested'];
const P = { unknown: [], start: ['open'], warm: ['reconnect', 'concierge', 'discover'], new: ['owner', 'concierge', 'discover'], ready: ['service', 'style', 'time', 'booking'], busy: ['busy'], timing: ['time', 'booking'], price: ['price'], elsewhere: ['elsewhere', 'concierge', 'close'], complaint: ['complaint'], occasion: ['occasion'], booked: ['booked', 'concierge', 'close'], notready: ['notready', 'concierge', 'close'], skeptic: ['verify'], voicemail: ['voicemail'], done: [], continue: [], recovery_requested: ['recovery'] };
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
} return h >>> 0; }
function plain(x) {
    return !!x && typeof x === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(x)) &&
        Reflect.ownKeys(x).every(k => typeof k === 'string' && Object.getOwnPropertyDescriptor(x, k)?.enumerable && Object.hasOwn(Object.getOwnPropertyDescriptor(x, k), 'value'));
}
function validateEvent(e) {
    if (!plain(e) || !Object.hasOwn(e, 'type'))
        throw new Error('Invalid event');
    const keys = e.type === 'observe' ? ['type', 'signal', 'patch'] : e.type === 'end' ? ['type'] : ['type', 'token'];
    if (Object.keys(e).some(k => !keys.includes(k)))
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
        if (typeof v !== 'string' || v.length > 500 || /[\u0000-\u001f\u007f]/.test(v))
            throw new Error('Invalid context value: ' + k);
        const allowed = { familiarity: ['unknown', 'new', 'host', 'cohost', 'both'], concierge: ['unknown', 'provided', 'known', 'declined'] };
        if (allowed[k] && !allowed[k].includes(v))
            throw new Error('Invalid context enum: ' + k);
    }
    const next = { ...c, ...p };
    for (const k of ['guest', 'service', 'stylist', 'availability'])
        next[k] = next[k].trim();
    return next;
}
function plan(s) {
    const c = s.context;
    let q = s.signal === 'continue' ? [...s.queue] : [...P[s.signal]];
    if (s.signal === 'new' || s.signal === 'warm') {
        q = q.filter(x => x !== 'owner' && x !== 'reconnect');
        q.unshift(c.familiarity === 'cohost' ? 'cohost' : ['host', 'both'].includes(c.familiarity) || s.signal === 'warm' && c.familiarity === 'unknown' ? 'reconnect' : 'owner');
    }
    if ((s.appointmentReported || c.existingAppointment) && q.some(x => ['service', 'style', 'time', 'booking'].includes(x)))
        q = ['booked'];
    return [...new Set(q)].filter(x => !s.completed.includes(x) && !(x === 'concierge' && c.concierge !== 'unknown') && !(x === 'service' && c.service) && !(x === 'style' && c.stylist) && !(x === 'time' && c.availability) && !(x === 'booking' && c.existingAppointment));
}
function activate(s) { s.queue = plan(s); s.phase = s.queue.length ? 'active' : s.signal === 'done' ? 'closed' : 'awaiting'; return s; }
function createSession(seed, context = {}) {
    if (typeof seed !== 'string' || !seed.trim() || seed.length > 500)
        throw new Error('A stable session seed is required');
    const c = patchContext(DEFAULT, context);
    return activate({ version: exports.VERSION, seed, appointmentReported: false, context: c, signal: 'start', queue: [], completed: [], rotations: {}, phase: 'awaiting', revision: 0, history: [] });
}
function current(s) {
    if (!s || s.version !== exports.VERSION)
        throw new Error('Unsupported state version');
    if (s.phase !== 'active' || !s.queue.length)
        return null;
    const objective = s.queue[0], o = BANK[objective], n = s.rotations[objective] ?? 0;
    const total = o.a.length * o.b.length, i = (hash(s.seed + '|' + objective) + n) % total;
    const text = (o.a[Math.floor(i / o.b.length)] + ' ' + o.b[i % o.b.length]).replaceAll('{guest}', () => s.context.guest ? ', ' + s.context.guest : '');
    return { objective, text, reason: o.why, variant: i + 1, total, cycle: Math.floor(n / total) + 1, token: JSON.stringify([exports.VERSION, s.seed, s.revision, objective, n, text]) };
}
/** Pure transition. No timestamps, randomness, I/O, automatic CRM writes or inferred facts. */
function dispatch(state, event) {
    if (!state || state.version !== exports.VERSION)
        throw new Error('Unsupported state version');
    const s = JSON.parse(JSON.stringify(state));
    if (s.phase === 'closed')
        throw new Error('Session closed');
    validateEvent(event);
    s.revision++;
    switch (event.type) {
        case 'observe': {
            if (!SIGNALS.includes(event.signal))
                throw new Error('Unknown signal');
            const oldSignal = s.signal;
            s.context = patchContext(s.context, event.patch);
            s.signal = event.signal;
            if (event.signal === 'booked')
                s.appointmentReported = true;
            if (event.patch?.existingAppointment === false) {
                s.appointmentReported = false;
                s.queue = s.queue.filter(x => x !== 'booked');
                if (s.signal === 'booked')
                    s.signal = 'unknown';
            }
            // Reopen only the conversational goals explicitly supported by a new observation.
            if (event.signal === 'complaint' && oldSignal !== 'complaint')
                s.completed = s.completed.filter(x => x !== 'complaint' && x !== 'recovery');
            if (event.signal === 'price' && oldSignal !== 'price')
                s.completed = s.completed.filter(x => x !== 'price');
            if (event.signal === 'done') {
                s.queue = [];
                s.phase = 'closed';
                return s;
            }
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
            s.history.push({ signal: s.signal, script });
            s.completed.push(script.objective);
            s.queue.shift();
            // Delivery is not consent, comprehension, or a confirmed booking.
            if (['voicemail', 'close'].includes(script.objective)) {
                s.queue = [];
                s.phase = 'closed';
            }
            else
                s.phase = 'awaiting';
            return s;
        }
        case 'end':
            s.queue = [];
            s.phase = 'closed';
            return s;
        default: throw new Error('Unknown event type');
    }
}
function replay(seed, context, events) { return events.reduce(dispatch, createSession(seed, context)); }
function catalog() { return Object.entries(BANK).map(([id, x]) => ({ id: id, label: x.label, reason: x.why, variants: x.a.length * x.b.length })); }
function exportRecord(s) { return { schema: 'concierge.engine.v1', engineVersion: exports.VERSION, appointmentReported: s.appointmentReported, context: { ...s.context }, observedSignal: s.signal, phase: s.phase, operatorMarkedScripts: s.history.map(x => ({ signal: x.signal, script: { ...x.script } })), nextObjectives: [...s.queue] }; }
