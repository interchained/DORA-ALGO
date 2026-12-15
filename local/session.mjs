import * as engine from '../dist/engine.mjs';
import * as lab from '../eval/lab/core.mjs';
import { clean, adapterVersion } from './observe.mjs';

// Presentation only. No special wording overrides, schedule access or CRM actions.
export const pack = { hostName: 'DORA', businessName: 'Mint on the Avenue' };
export const build = {
  host: adapterVersion,
  engine: engine.VERSION,
  revision: '5e8f8f6',
};
const schema = 'dora.talk.v2';
const uuid = () => crypto.randomUUID();
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const check = (ok, msg) => {
  if (!ok) throw Error(msg);
};
const idOK = (x) => typeof x === 'string' && /^[0-9a-f-]{36}$/i.test(x);
const reason = (s, line, prior) => {
  if (s.phase === 'closed')
    return 'The conversation has ended. No further messages will be generated.';
  if (line) return line.reason;
  if (s.signal === 'unknown')
    return 'No specific observation was supplied. Choose the signal you observed to continue.';
  if (s.suspended.length && !s.queue.length)
    return 'An earlier topic is paused. Choose Resume when you want to return to it.';
  if (s.reasons.booking === 'missing-details')
    return 'An answer is still missing. DORA is waiting for more information.';
  if (prior === 'booking')
    return 'Checking a real calendar is a human task. Nothing has been booked.';
  return 'DORA has no next line. The conversation can wait for new information.';
};
function start(seed = uuid(), key = uuid()) {
  const initial = {};
  const state = engine.createSession(seed, initial, pack);
  const s = {
    seed,
    initial,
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
    patch = {};
  if (!opening) {
    if (input.kind === 'text') {
      ({ signal, patch } = input);
      advance({ type: 'observe', signal, patch }, input.text);
    } else if (input.kind === 'replace' || input.kind === 'used') {
      const script = engine.current(state);
      check(script, 'No current line.');
      advance({ type: input.kind, token: script.token });
    } else advance({ type: input.kind });
  }
  const line = engine.current(state);
  const row = {
    input,
    signal,
    patch,
    objective: line?.objective ?? null,
    text: line?.text ?? null,
    reason: reason(state, line, prior),
    reported: state.appointmentReported,
    context: { ...state.context },
    intent: state.intent,
    normalized: state.observations,
    queue: state.queue,
    suspended: state.suspended,
    revision: state.revision,
    phase: state.phase,
  };
  // Viewing a recommendation never records delivery. Replay only the recorded events.
  if (!opening) s.history.push(input);
  s.rows.push(row);
  s.steps.push(...pending);
  s.state = state;
}
function audit(s) {
  const events = s.steps.map((x) => x.event);
  const a = engine.traceReplay(s.seed, s.initial, events, pack);
  check(
    equal(engine.replay(s.seed, s.initial, events, pack), s.state) &&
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
    initial: s.initial,
    events: s.steps.map((x) => x.event),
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
      equal(file.initial, {}) &&
      idOK(file.seed) &&
      idOK(file.key) &&
      Array.isArray(file.history) &&
      file.history.length <= 150,
    'Choose a private DORA Talk session from this build.',
  );
  const s = start(file.seed, file.key);
  for (const input of file.history) apply(s, clean(input));
  check(
    equal(
      s.steps.map((x) => x.event),
      file.events,
    ) && equal(audit(s), file.trace),
    'The saved trace disagrees with replay.',
  );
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
// Pure projection of this one replay. A note can be recalled for an explicit
// answer, but cannot, by itself, establish a fact or advance an objective.
function continuity(s) {
  const t = s.state;
  const facts = [];
  for (const field of ['service', 'stylist', 'availability']) {
    if (!t.context[field]) continue;
    const source = s.rows.findLast((r) => Object.hasOwn(r.patch, field));
    facts.push({ field, value: t.context[field], turn: source?.revision ?? 0 });
  }
  const last = s.rows.at(-1);
  const note = s.rows.findLast(
    (r) => r.input.kind === 'text' && r.input.text.trim(),
  );
  const data = {
    facts,
    paused: [...t.suspended],
    reported: t.appointmentReported,
    lastNote: note ? { text: note.input.text, turn: note.revision } : null,
    answer: null,
  };
  if (
    t.phase === 'closed' ||
    t.appointmentReported ||
    t.context.existingAppointment
  )
    return data;
  const booking = (intent) => ['ready', 'timing'].includes(intent);
  const recall =
    t.intent === 'unknown' &&
    t.signal === 'unknown' &&
    t.suspended.length === 1 &&
    booking(t.suspended[0]) &&
    last.input.kind === 'text';
  const intent = recall ? t.suspended[0] : t.intent;
  if (booking(intent)) {
    const row = recall ? s.rows.findLast((r) => r.intent === intent) : last;
    // Mark used means the question was spoken. Its answer may still be missing.
    const question =
      row?.input.kind === 'used' ? s.rows[row.revision - 1] : row;
    const field =
      { style: 'stylist', service: 'service', time: 'availability' }[
        question?.objective
      ] ??
      (!question?.objective
        ? ['service', 'stylist', 'availability'].find((k) => !t.context[k])
        : null);
    if (field && !t.context[field]) {
      data.answer = {
        field,
        signal: recall ? intent : 'continue',
        mode: recall ? 'resume' : 'answer',
      };
    }
  } else if (
    !t.suspended.length &&
    !t.context.service &&
    s.rows.every((r) => ['start', 'unknown', 'warm', 'new'].includes(r.intent))
  ) {
    data.answer = { field: 'service', signal: 'ready', mode: 'start' };
  }
  return data;
}
function operatorInput(s, input) {
  if (input?.kind !== 'answer') return clean(input);
  const { answer } = continuity(s);
  check(
    answer && input.field === answer.field,
    'That question is no longer pending.',
  );
  const fromNote = Object.hasOwn(input, 'fromTurn');
  check(
    Object.keys(input).every((k) =>
      ['kind', 'field', fromNote ? 'fromTurn' : 'text'].includes(k),
    ),
    'Provide just the answer to the selected question.',
  );
  const latest = s.rows.at(-1);
  if (fromNote)
    check(
      latest.revision === input.fromTurn &&
        latest.signal === 'unknown' &&
        latest.input.kind === 'text' &&
        !Object.keys(latest.patch).length,
      'Choose the latest unclassified note.',
    );
  const value = fromNote ? latest.input.text : input.text;
  check(
    typeof value === 'string' && value.trim(),
    'Provide just the answer to the selected question.',
  );
  // Save the ordinary literal observation, so private v2 sessions and plans
  // replay independently of this UI shortcut.
  return clean({
    kind: 'text',
    text: fromNote ? '' : value,
    signal: answer.signal,
    patch: { [answer.field]: value },
  });
}
function view(s, id) {
  const t = s.state,
    count = s.history.length;
  return {
    id,
    build,
    count,
    memory: continuity(s),
    phase: t.phase,
    rows: s.rows,
    revision: t.revision,
    canSuspend: t.queue.length > 0,
    canDiscard: t.suspended.length > 0,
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
export function memoryStore() {
  const rows = new Map();
  return {
    read: (id) => structuredClone(rows.get(id)),
    write: (id, f) => rows.set(id, structuredClone(f)),
    list: () => [...rows].map(([id, f]) => summary(id, f)),
  };
}
export function summary(id, f) {
  const first = f.history.find((e) => e.kind === 'text' && e.text.trim());
  return {
    id,
    title:
      (f.forkedFrom ? 'Branch #' + f.forkedFrom.sequence + ' · ' : '') +
      (first?.text.trim().slice(0, 52) || 'New conversation'),
    updated: f.updated,
    count: f.history.length,
    phase: f.trace.steps.at(-1).phase,
  };
}
export function createHost(store = memoryStore()) {
  const withStore = (s, id, revision = s.state.revision) => ({
    ...view(s, id),
    storage: store.kind || 'memory',
    engineRevision: s.state.revision,
    revision,
    head: store.sequence?.(id) ?? null,
  });
  function persist(id, s, revision = s.state.revision, transition = null) {
    const f = save(s);
    if (s.forkedFrom) f.forkedFrom = s.forkedFrom;
    f.updated = new Date().toISOString();
    f.hostRevision = revision;
    f.transition = transition;
    store.write(id, f);
  }
  function receive(q) {
    if (q.op === 'list')
      return store.list().sort((a, b) => b.updated.localeCompare(a.updated));
    if (q.op === 'new' || q.op === 'open') {
      const id = uuid(),
        s = q.op === 'new' ? start() : restore(q.file);
      persist(id, s);
      return withStore(s, id);
    }
    check(idOK(q.id), 'Invalid session ID.');
    if (q.op === 'checkpoints') {
      check(store.checkpoints, 'NEDB is not enabled.');
      return store.checkpoints(q.id);
    }
    if (q.op === 'atTime') {
      check(store.atTime, 'NEDB is not enabled.');
      const hit = store.atTime(q.id, q.when);
      if (!hit) return null;
      restore(hit.file);
      return hit;
    }
    if (q.op === 'asOf') {
      check(store.at, 'NEDB is not enabled.');
      const record = store.at(q.id, q.sequence);
      restore(record);
      return record;
    }
    const saved = store.read(q.id);
    check(saved, 'Session unavailable.');
    const s = restore(saved);
    s.forkedFrom = saved.forkedFrom;
    let rev = saved.hostRevision ?? s.state.revision;
    check(
      Number.isSafeInteger(rev) && rev >= s.state.revision,
      'Invalid host revision.',
    );
    if (q.op === 'read') return withStore(s, q.id, rev);
    check(
      q.revision === rev,
      'A newer turn exists. Reload the session before continuing.',
    );
    if (q.op === 'checkpoint') {
      check(
        store.sequence && !store.sequence(q.id),
        'Only a legacy thread needs an initial checkpoint.',
      );
      persist(q.id, s, rev, { kind: 'import' });
      return withStore(s, q.id, rev);
    }
    if (q.op === 'fork' || q.op === 'rollback') {
      check(store.at && store.sequence, 'NEDB is not enabled.');
      const tip = store.sequence(q.id);
      check(
        tip && tip === q.head,
        'History has changed. Reopen this thread first.',
      );
      const earlier = restore(store.at(q.id, q.sequence));
      const move = {
        kind: q.op,
        source: q.id,
        sequence: q.sequence,
        previous: tip,
      };
      if (q.op === 'fork') {
        const id = uuid();
        earlier.forkedFrom = { id: q.id, sequence: q.sequence };
        earlier.key = uuid();
        earlier.packets = [];
        earlier.reviews = [];
        persist(id, earlier, earlier.state.revision, move);
        return withStore(earlier, id);
      }
      check(q.sequence !== tip, 'Choose an earlier checkpoint.');
      earlier.forkedFrom = s.forkedFrom;
      persist(q.id, earlier, rev + 1, move);
      return withStore(earlier, q.id, rev + 1);
    }
    if (q.op === 'act' || q.op === 'reply') {
      // Resolve an answer against the question the guest saw, before advancing.
      // Both events run on this private replay and share one durable write.
      const input = operatorInput(s, q.input);
      if (q.op === 'reply') {
        check(
          input.kind === 'text' &&
            (input.text.trim() || q.input.signal || q.input.kind === 'answer'),
          'Send a guest reply or choose an observation.',
        );
        const line = engine.current(s.state);
        // Delivering either terminal line closes the engine. An incoming reply
        // interrupts that ending. Only explicitly finishing can deliver it.
        if (line && !['close', 'voicemail'].includes(line.objective)) {
          apply(s, { kind: 'used' });
          rev++;
        }
      }
      apply(s, input);
      rev++;
    } else if (q.op === 'save') return save(s);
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
      if (!prior) persist(q.id, s, rev, { kind: 'teacher' });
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
    persist(
      q.id,
      s,
      rev,
      ['grade', 'reply'].includes(q.op) ? { kind: q.op } : null,
    );
    return withStore(s, q.id, rev);
  }
  return receive;
}
