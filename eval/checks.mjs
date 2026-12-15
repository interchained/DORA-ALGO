import { createHash } from 'node:crypto';
import { isDeepStrictEqual as equal } from 'node:util';
import { config, corpus } from './contracts.mjs';

function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object')
    return (
      '{' +
      Object.keys(value)
        .sort()
        .map((k) => JSON.stringify(k) + ':' + canonical(value[k]))
        .join(',') +
      '}'
    );
  return JSON.stringify(value);
}
export const hashBytes = (bytes) =>
  createHash('sha512-256').update(bytes).digest('hex');
export const digest = (value) => hashBytes(canonical(value));

export function verifyContracts(lock) {
  if (digest(config) !== lock.config || digest(corpus) !== lock.corpus)
    throw Error(
      'Evaluation contracts changed. Version and review the protocol before running.',
    );
  const ids = new Set();
  for (const c of corpus) {
    if (!c.id || ids.has(c.id) || !c.turns.length || !c.final || !c.seed)
      throw Error('Invalid scenario ' + c.id);
    ids.add(c.id);
    for (const turn of c.turns) {
      if (
        !turn.event.type ||
        !(
          turn.objective === null ||
          Object.hasOwn(config.variants, turn.objective)
        )
      )
        throw Error('Missing decision contract for ' + c.id);
    }
  }
}

function recorder() {
  const failures = [];
  let assertions = 0;
  return {
    check(rule, actual, expected = true) {
      assertions++;
      if (!equal(actual, expected)) failures.push({ rule, actual, expected });
    },
    result: () => ({ assertions, failures }),
  };
}

function checkText(check, text) {
  check('nonempty wording', typeof text === 'string' && text.trim().length > 0);
  check('unresolved placeholder', /[{}]/.test(text), false);
  for (const fragment of config.forbiddenClaims)
    check(
      'unsupported claim: ' + fragment,
      text.toLowerCase().includes(fragment),
      false,
    );
}

function rotate(api, initial, total) {
  const { check, result } = recorder();
  let s = structuredClone(initial);
  const first = api.current(s);
  const texts = new Set(),
    variants = new Set();
  for (let i = 0; i < total; i++) {
    const line = api.current(s);
    check('objective', line.objective, first.objective);
    check('variant count', line.total, total);
    check(
      'variant range',
      Number.isInteger(line.variant) &&
        line.variant >= 1 &&
        line.variant <= total,
    );
    checkText(check, line.text);
    texts.add(line.text);
    variants.add(line.variant);
    const previous = structuredClone(s);
    s = api.dispatch(s, { type: 'replace', token: line.token });
    for (const key of [
      'context',
      'history',
      'queue',
      'completed',
      'suspended',
      'appointmentReported',
      'achieved',
      'phase',
    ])
      check('replacement preserves ' + key, s[key], previous[key]);
  }
  const wrap = api.current(s);
  check('distinct texts', texts.size, total);
  check('distinct variants', variants.size, total);
  check(
    'wrap',
    [wrap.variant, wrap.text, wrap.cycle],
    [first.variant, first.text, first.cycle + 1],
  );
  return { total, ...result() };
}

const defaults = {
  guest: '',
  familiarity: 'unknown',
  concierge: 'unknown',
  service: '',
  stylist: '',
  availability: '',
  existingAppointment: false,
};

export function runCase(api, c, rotations = {}) {
  const { check, result } = recorder();
  const context = structuredClone(c.context);
  let s = api.createSession(c.seed, context);
  check('initial context unchanged', context, c.context);
  let expectedFacts = { ...defaults, ...c.context };
  const steps = [];
  const events = [];
  function record(turn) {
    const before = structuredClone(s);
    const line = api.current(s);
    const prefix = c.id + '@' + steps.length + ' ';
    const verify = (rule, ...args) => check(prefix + rule, ...args);
    verify('read is pure', s, before);
    verify('objective', line?.objective ?? null, turn.objective);
    verify(
      'phase',
      s.phase,
      turn.phase ??
        (steps.length === c.turns.length ? c.final.phase : undefined) ??
        (turn.objective ? 'active' : 'awaiting'),
    );
    verify('facts change only by host patch', s.context, expectedFacts);
    verify('revision', s.revision, steps.length);
    if (line) {
      verify('queue head', s.queue[0], line.objective);
      checkText(verify, line.text);
      if (
        Object.hasOwn(config.variants, line.objective) &&
        !Object.hasOwn(rotations, line.objective)
      )
        rotations[line.objective] = rotate(
          api,
          s,
          config.variants[line.objective],
        );
    }
    for (const x of turn.forbidden ?? [])
      verify('forbidden objective ' + x, s.queue.includes(x), false);
    for (const [key, value] of Object.entries(turn.facts ?? {}))
      verify('required fact ' + key, s.context[key], value);
    for (const [key, value] of Object.entries(turn.properties ?? {}))
      verify('property ' + key, s[key], value);
    if (turn.queue) verify('queue', s.queue, turn.queue);
    steps.push({
      state: digest(s),
      suggestion: digest(line),
      objective: line?.objective ?? null,
      phase: s.phase,
    });
  }
  record({ objective: 'open' });
  for (const turn of c.turns) {
    const event = structuredClone(turn.event);
    if (['used', 'replace'].includes(event.type))
      event.token = api.current(s)?.token;
    const previous = structuredClone(s);
    const original = structuredClone(event);
    const next = api.dispatch(s, event);
    check('state input unchanged', s, previous);
    check('event input unchanged', event, original);
    if (original.type === 'observe')
      expectedFacts = { ...expectedFacts, ...original.patch };
    const history = previous.history;
    if (original.type === 'used') {
      const script = api.current(previous);
      history.push({ signal: previous.intent, script });
    }
    check('only operator delivery enters history', next.history, history);
    events.push(original);
    s = next;
    record(turn);
  }
  for (const [key, value] of Object.entries(c.final))
    check('final ' + key, s[key], value);
  // Compare the engine's audit API with independently captured dispatch steps.
  const trace = api.traceReplay(c.seed, c.context, structuredClone(events));
  check('trace length', trace.steps.length, steps.length);
  const sources = Object.fromEntries(Object.keys(c.context).map((k) => [k, 0]));
  for (const [i, step] of steps.entries()) {
    const event = events[i - 1] ?? null;
    for (const key of Object.keys(event?.patch ?? {})) sources[key] = i;
    const audit = trace.steps[i];
    check('trace event ' + i, audit?.event, event);
    check('trace source revisions ' + i, audit?.sources, { ...sources });
    check(
      'trace suggestion ' + i,
      digest(audit?.suggestion ?? null),
      step.suggestion,
    );
  }
  return {
    id: c.id,
    version: c.version,
    seed: c.seed,
    events,
    steps,
    ...result(),
  };
}

function probes(api) {
  const { check, result } = recorder();
  const start = (context = {}, seed = 'probe', pack = {}) =>
    api.createSession(seed, context, pack);
  const obs = (s, signal, patch = {}) =>
    api.dispatch(s, { type: 'observe', signal, patch });
  const ready = (s) => obs(s, 'ready');
  const action = (s, type) => api.dispatch(s, { type });
  const token = (s) => api.current(s).token;
  const reject = (label, s, event) => {
    const before = structuredClone(s);
    let rejected = false;
    try {
      api.dispatch(s, event);
    } catch {
      rejected = true;
    }
    check(label, rejected);
    check(label + ' preserves state', s, before);
  };
  const s = start();
  const replaced = api.dispatch(s, { type: 'replace', token: token(s) });
  for (const type of ['used', 'replace']) {
    reject('foreign ' + type, s, { type, token: token(start({}, 'other')) });
    reject('stale ' + type, replaced, { type, token: token(s) });
  }
  for (const type of ['resume', 'discard'])
    reject('empty stack ' + type, s, { type });
  reject('closed observation', action(s, 'end'), {
    type: 'observe',
    signal: 'ready',
  });
  reject('unknown patch', s, {
    type: 'observe',
    signal: 'ready',
    patch: { booked: true },
  });
  reject('ambiguous action', s, { type: 'end', token: 'invalid' });
  const base = ready(s);
  check('seed invariance', ready(start({}, 'alternate')).queue, base.queue);
  const branded = start({}, 'probe', { businessName: 'Example Studio' });
  check(
    'brand changes wording',
    api.current(branded).text.includes('Example Studio'),
  );
  check('brand invariance', ready(branded).queue, base.queue);
  const known = ready(start({ service: 'Cut' }));
  check(
    'known service',
    known.queue,
    base.queue.filter((x) => x !== 'service'),
  );
  check(
    'verified appointment',
    ready(start({ existingAppointment: true })).queue,
    ['booked'],
  );
  check(
    'corrected service',
    obs(known, 'continue', { service: '' }).queue,
    base.queue,
  );
  const price = obs(base, 'price');
  const answered = api.dispatch(price, { type: 'used', token: token(price) });
  check('resumed plan', action(answered, 'resume').queue, base.queue);
  return result();
}

export function evaluate(api) {
  const rotations = {};
  const cases = [...corpus]
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map((c) => runCase(api, c, rotations));
  const coverage = recorder();
  coverage.check(
    'objective coverage',
    Object.keys(rotations).sort(),
    Object.keys(config.variants).sort(),
  );
  return { cases, rotations, coverage: coverage.result(), probes: probes(api) };
}

export function replayPrefixes(api, cases) {
  return cases.map(({ id, seed, events }) => {
    const { context } = corpus.find((c) => c.id === id);
    return Array.from({ length: events.length + 1 }, (_, i) => {
      const s = api.replay(
        seed,
        structuredClone(context),
        structuredClone(events.slice(0, i)),
      );
      const line = api.current(s);
      return {
        state: digest(s),
        suggestion: digest(line),
        objective: line?.objective ?? null,
        phase: s.phase,
      };
    });
  });
}
