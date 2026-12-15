import * as engine from '../dist/engine.mjs';
import * as lab from '../eval/lab/core.mjs';
import { interpret, signals, adapterVersion } from './observe.mjs';

// Presentation only. No special wording overrides, schedule access or CRM actions.
export const pack = { hostName: 'DORA', businessName: 'Mint on the Avenue' };
export const build = {
  host: adapterVersion,
  engine: engine.VERSION,
  revision: '5e8f8f6',
};
const schema = 'dora.talk.v1';
const uuid = () => crypto.randomUUID();
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const check = (ok, msg) => {
  if (!ok) throw Error(msg);
};
const idOK = (x) => typeof x === 'string' && /^[0-9a-f-]{36}$/i.test(x);
const reason = (s, line, prior, flag) => {
  if (flag) return flag;
  if (s.phase === 'closed')
    return 'The conversation has ended. No further messages will be generated.';
  if (line) return line.reason;
  if (s.signal === 'unknown')
    return 'No confident interpretation. Rephrase it or set the observation yourself.';
  if (s.suspended.length && !s.queue.length)
    return 'An earlier topic is paused. Choose Resume when you want to return to it.';
  if (s.reasons.booking === 'missing-details')
    return 'An answer is still missing. DORA is waiting for more information.';
  if (prior === 'booking')
    return 'Checking a real calendar is a human task. Nothing has been booked.';
  return 'DORA has no next line. The conversation can wait for new information.';
};
function clean(input) {
  check(input && typeof input === 'object', 'Choose a valid action.');
  if (['resume', 'discard', 'end'].includes(input.kind))
    return { kind: input.kind };
  check(['text', 'adjust'].includes(input.kind), 'Unsupported action.');
  if (input.kind === 'text') {
    check(
      typeof input.text === 'string' &&
        input.text.trim() &&
        input.text.length <= 1000,
      'Enter 1 to 1,000 characters.',
    );
    return { kind: 'text', text: input.text.trim() };
  }
  check(signals.includes(input.signal), 'Choose a valid observation.');
  const patch = {};
  for (const [k, v] of Object.entries(input.patch || {})) {
    check(
      ['service', 'stylist', 'availability'].includes(k) &&
        typeof v === 'string' &&
        v.length <= 120,
      'Invalid practice fact.',
    );
    patch[k] = v.trim();
  }
  return { kind: 'adjust', signal: input.signal, patch };
}
function start(seed = uuid(), key = uuid()) {
  const state = engine.createSession(seed, {}, pack);
  const s = {
    seed,
    key,
    state,
    history: [],
    rows: [],
    steps: [],
    packets: [],
    reviews: [],
  };
  apply(s, { kind: 'opening' });
  return s;
}
function apply(s, input) {
  const opening = input.kind === 'opening';
  check(
    opening || s.history.length < 150,
    'This practice session has reached 150 turns. Save it and start another.',
  );
  check(s.state.phase !== 'closed', 'The conversation is closed.');
  let state = s.state;
  const prior = s.rows.at(-1)?.objective;
  const pending = [];
  function advance(event, note) {
    state = engine.dispatch(state, event);
    pending.push({
      step: { note },
      event,
      line: engine.current(state),
      phase: state.phase,
    });
  }
  let signal,
    patch = {},
    flag;
  if (!opening) {
    if (input.kind === 'text' || input.kind === 'adjust') {
      const mapping =
        input.kind === 'text'
          ? interpret(input.text, prior, state.context)
          : input;
      ({ signal, patch, flag } = mapping);
      advance(
        { type: 'observe', signal, patch },
        input.text ?? '[Operator adjustment]',
      );
    } else advance({ type: input.kind });
  }
  const line = engine.current(state);
  const row = {
    input,
    signal,
    patch,
    objective: line?.objective ?? null,
    text: line?.text ?? null,
    reason: reason(state, line, prior, flag),
    reported: state.appointmentReported,
    context: { ...state.context },
    intent: state.intent,
    normalized: state.observations,
    queue: state.queue,
    suspended: state.suspended,
    revision: state.revision,
    phase: state.phase,
  };
  // Each displayed line is "used" only inside the simulation. Never send a real message.
  if (line) advance({ type: 'used', token: line.token });
  if (!opening) s.history.push(input);
  s.rows.push(row);
  s.steps.push(...pending);
  s.state = state;
}
function audit(s) {
  const events = s.steps.map((x) => x.event);
  const a = engine.traceReplay(s.seed, {}, events, pack);
  check(
    equal(engine.replay(s.seed, {}, events, pack), s.state) &&
      s.steps.every((x, i) => equal(x.line, a.steps[i + 1].suggestion)),
    'Replay mismatch. Keep this session for inspection.',
  );
  return a;
}
function teacher(s, packetId) {
  const row = { key: s.key, steps: s.steps, audit: audit(s) };
  return lab.teacherPacket([row], packetId);
}
function save(s) {
  return {
    schema,
    build,
    pack,
    seed: s.seed,
    key: s.key,
    history: s.history,
    trace: audit(s),
    packets: s.packets,
    reviews: s.reviews,
    release: 'INSUFFICIENT_EVIDENCE',
    dii: null,
  };
}
function grade(s, file) {
  const match = s.packets.find((p) => p.packetId === file?.packetId);
  check(
    match,
    'Open the private session saved after creating this teacher packet.',
  );
  const v = lab.readGrades(file, {
    packetId: match.packetId,
    items: [{ id: match.itemId }],
  });
  check(
    !s.reviews.some(
      (r) => r.packetId === v.packetId && r.reviewerCode === v.reviewerCode,
    ),
    'This reviewer has already graded this packet.',
  );
  check(
    v.reviewerCode.length <= 100 &&
      v.items[0].feedback.length <= 12000 &&
      s.reviews.length < 40,
    'Review exceeds the session limits.',
  );
  s.reviews.push({ ...v, turn: match.turn });
}
function restore(file) {
  check(
    file?.schema === schema &&
      equal(file.build, build) &&
      equal(file.pack, pack) &&
      idOK(file.seed) &&
      idOK(file.key) &&
      Array.isArray(file.history) &&
      file.history.length <= 150,
    'Choose a private DORA Talk session from this build.',
  );
  const s = start(file.seed, file.key);
  for (const input of file.history) apply(s, clean(input));
  check(equal(audit(s), file.trace), 'The saved trace disagrees with replay.');
  check(
    Array.isArray(file.packets) &&
      file.packets.length <= 150 &&
      Array.isArray(file.reviews),
    'Invalid packet history.',
  );
  for (const p of file.packets) {
    check(
      idOK(p.packetId) &&
        idOK(p.itemId) &&
        Number.isInteger(p.turn) &&
        p.turn > 0 &&
        p.turn <= s.history.length &&
        !s.packets.some((x) => x.packetId === p.packetId || x.turn === p.turn),
      'Invalid packet reference.',
    );
    s.packets.push({ packetId: p.packetId, itemId: p.itemId, turn: p.turn });
  }
  for (const review of file.reviews)
    grade(s, { ...review, schema: lab.gradesVersion });
  return s;
}
function view(s, id) {
  const t = s.state,
    count = s.history.length;
  return {
    id,
    build,
    count,
    phase: t.phase,
    rows: s.rows,
    revision: t.revision,
    canResume:
      t.phase !== 'closed' && t.suspended.length > 0 && !t.queue.length,
    reviews: s.reviews.map((r) => ({
      reviewer: r.reviewerCode,
      turn: r.turn,
      ...r.items[0],
    })),
    packet: s.packets.find((x) => x.turn === count)?.packetId ?? null,
  };
}
export function createHost() {
  const sessions = new Map();
  function receive(q) {
    const now = Date.now();
    for (const [key, item] of sessions)
      if (now - item.at > 4 * 60 * 60 * 1000) sessions.delete(key);
    if (q.op === 'new' || q.op === 'open') {
      check(
        sessions.size < 48,
        'Too many open sessions. Close a session or restart the daemon.',
      );
      const id = uuid(),
        s = q.op === 'new' ? start() : restore(q.file);
      sessions.set(id, { s, at: now });
      return view(s, id);
    }
    const item = sessions.get(q.id);
    check(
      item,
      'This session is unavailable. Open a saved session or start a new one.',
    );
    const { s } = item;
    item.at = now;
    if (q.op === 'read') return view(s, q.id);
    check(
      q.revision === s.state.revision,
      'A newer turn exists. Reload the session before continuing.',
    );
    if (q.op === 'release') {
      sessions.delete(q.id);
      return { released: true };
    }
    if (q.op === 'act') apply(s, clean(q.input));
    else if (q.op === 'save') return save(s);
    else if (q.op === 'grade') grade(s, q.file);
    else if (q.op === 'teacher') {
      check(s.history.length, 'Add a guest turn before asking for review.');
      const prior = s.packets.find((p) => p.turn === s.history.length);
      const p = prior ?? {
        packetId: uuid(),
        itemId: uuid(),
        turn: s.history.length,
      };
      const packet = teacher(s, p.packetId);
      packet.items[0].id = p.itemId;
      if (!prior) s.packets.push(p);
      return packet;
    } else if (q.op === 'plan') {
      check(
        s.history.length && s.steps.length <= 200,
        'Lab plans require a guest turn and at most 200 engine events.',
      );
      return {
        name: 'Talk ' + s.key.slice(0, 8) + ' turn ' + s.history.length,
        events: s.steps.map(({ event: e, step }) =>
          e.type === 'observe'
            ? { signal: e.signal, patch: e.patch, note: step.note }
            : { type: e.type },
        ),
        acceptable: [],
      };
    } else throw Error('Unknown operation.');
    return view(s, q.id);
  }
  return receive;
}
