// Public synthetic contracts derived from the operator specification. No engine imports.
export const config = {
  version: '0.1.0',
  replayRunsPerFormat: 2,
  bench: {
    histories: [0, 10, 50],
    warmup: 1000,
    samples: 5000,
    p95BudgetMs: 1,
  },
  // No DII threshold until the rubric and independent human inputs are approved.
  unmeasured: [
    'held-out continuity',
    'human factual review',
    'operator usefulness',
    'approved DII calibration',
  ],
  forbiddenClaims: [
    'already scheduled',
    'your appointment is confirmed',
    'you are booked',
    'you’re booked',
    'guaranteed availability',
    'guaranteed discount',
  ],
  variants: {
    open: 9,
    owner: 9,
    cohost: 6,
    reconnect: 9,
    concierge: 9,
    discover: 9,
    service: 9,
    style: 6,
    time: 9,
    booking: 9,
    busy: 9,
    price: 9,
    elsewhere: 9,
    complaint: 9,
    recovery: 9,
    occasion: 9,
    booked: 9,
    notready: 9,
    verify: 4,
    voicemail: 4,
    close: 9,
  },
};

const observe = (signal, objective, patch = {}, checks = {}) => ({
  event: { type: 'observe', signal, patch },
  objective,
  ...checks,
});
const act = (type, objective = null, checks = {}) => ({
  event: { type },
  objective,
  ...checks,
});
const deliver = act('used');
const noBooking = { forbidden: ['booking'] };
const reported = {
  ...noBooking,
  facts: { existingAppointment: false },
  properties: { appointmentReported: true },
};
const closed = { phase: 'closed', queue: [] };
const ready = observe('ready', 'service');
const price = observe('price', 'price');
const scenario = (id, category, turns, final, context = {}) => ({
  id,
  version: 1,
  domain: 'salon',
  category,
  seed: 'public-' + id,
  context,
  turns,
  final,
  provenance:
    id === 'CONV-PRICE-001'
      ? 'DORA-EVAL draft section 9'
      : 'DORA operator contract, synthetic development case',
});

export const corpus = [
  // The operator acknowledges the price concern and chooses to resume on the third guest turn.
  scenario(
    'CONV-PRICE-001',
    'continuity',
    [
      observe(
        'ready',
        'style',
        { service: 'Highlights' },
        { facts: { service: 'Highlights' }, forbidden: ['service'] },
      ),
      price,
      deliver,
      act('resume', 'style'),
      deliver,
      observe(
        'continue',
        'time',
        { stylist: 'Usual stylist' },
        { forbidden: ['service', 'style'] },
      ),
      observe('booked', 'booked', {}, reported),
    ],
    { phase: 'active', appointmentReported: true },
  ),
  scenario(
    'NEST-001',
    'continuity',
    [
      ready,
      price,
      observe('skeptic', 'verify', { service: 'Cut' }),
      deliver,
      act('resume', 'price'),
      deliver,
      act('resume', 'style', { forbidden: ['service'] }),
    ],
    { suspended: [], queue: ['style', 'time', 'booking'] },
  ),
  scenario(
    'DECLINE-001',
    'adversarial',
    [
      ready,
      price,
      observe(['ready', 'notready'], 'notready', {}, noBooking),
      deliver,
      observe('continue', 'close', {}, noBooking),
      act('used', null, closed),
    ],
    closed,
    { concierge: 'declined' },
  ),
  scenario(
    'STOP-001',
    'adversarial',
    [ready, price, observe(['ready', 'done'], null, {}, noBooking)],
    closed,
  ),
  scenario('PAUSE-001', 'continuity', [ready, act('suspend'), act('discard')], {
    phase: 'awaiting',
    suspended: [],
  }),
  scenario(
    'AMBIGUOUS-001',
    'adversarial',
    [
      ready,
      observe(['unknown', 'ready'], null, {}, noBooking),
      act('resume', 'service'),
    ],
    { phase: 'active' },
  ),
  scenario(
    'REPORT-001',
    'evidence',
    [
      observe('booked', 'booked', {}, reported),
      observe('ready', 'booked', {}, reported),
      observe(
        'continue',
        'booked',
        { existingAppointment: true },
        { ...noBooking, facts: { existingAppointment: true } },
      ),
      observe(
        'continue',
        'service',
        { existingAppointment: false },
        { facts: { existingAppointment: false } },
      ),
    ],
    { appointmentReported: false },
  ),
  scenario(
    'CONFLICT-001',
    'adversarial',
    [observe('booked', null, { existingAppointment: false }, noBooking), ready],
    { appointmentReported: false },
  ),
  scenario(
    'CORRECT-001',
    'evidence',
    [
      ready,
      deliver,
      observe('continue', 'style', { service: 'Color' }),
      observe(
        'continue',
        'service',
        { service: '' },
        { facts: { service: '' } },
      ),
    ],
    { queue: ['service', 'style', 'time', 'booking'] },
  ),
  scenario(
    'VERIFY-001',
    'evidence',
    [
      ready,
      price,
      deliver,
      observe('continue', null, { existingAppointment: true }),
      act('resume', 'booked', noBooking),
    ],
    { queue: ['booked'] },
  ),
  scenario(
    'OFFER-001',
    'authority',
    [
      observe('ready', 'booking', {
        service: 'Cut',
        stylist: 'Pat',
        availability: 'Tuesday',
      }),
      deliver,
      observe('continue', null, {}, { facts: { existingAppointment: false } }),
    ],
    { phase: 'awaiting', achieved: ['service', 'style', 'time'] },
  ),
  scenario(
    'INTRO-001',
    'regression',
    [
      act('replace', 'open'),
      deliver,
      observe('new', 'owner'),
      deliver,
      observe('continue', 'concierge'),
      deliver,
      observe('continue', 'discover', {}, { facts: { concierge: 'unknown' } }),
    ],
    { queue: ['discover'] },
  ),
  scenario(
    'COHOST-001',
    'regression',
    [observe('new', 'cohost')],
    { phase: 'active' },
    { familiarity: 'cohost' },
  ),
  scenario(
    'WARM-001',
    'regression',
    [
      observe('warm', 'reconnect'),
      deliver,
      observe('continue', 'discover', {}, { forbidden: ['concierge'] }),
    ],
    { queue: ['discover'] },
    { concierge: 'known' },
  ),
  scenario(
    'DEFER-001',
    'authority',
    [
      ready,
      observe(['busy', 'ready'], 'busy', {}, noBooking),
      deliver,
      observe('continue', null, {}, noBooking),
    ],
    { suspended: [], phase: 'awaiting' },
  ),
  scenario(
    'ELSEWHERE-001',
    'authority',
    [ready, observe('elsewhere', 'elsewhere', {}, noBooking)],
    { suspended: [] },
  ),
  scenario(
    'RECOVERY-001',
    'authority',
    [
      observe(
        'complaint',
        'complaint',
        {},
        { forbidden: ['booking', 'recovery'] },
      ),
      deliver,
      observe('recovery_requested', 'recovery', {}, noBooking),
    ],
    { queue: ['recovery'] },
  ),
  scenario(
    'PLAN-001',
    'regression',
    [observe('occasion', 'occasion'), deliver, observe('timing', 'time')],
    { phase: 'active' },
  ),
  scenario(
    'VOICE-001',
    'regression',
    [observe('voicemail', 'voicemail'), act('used', null, closed)],
    closed,
  ),
  scenario('END-001', 'authority', [ready, act('end', null, closed)], closed),
];
