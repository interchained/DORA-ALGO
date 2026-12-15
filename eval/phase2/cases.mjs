// Public development challenges only. Never use for blind confirmation.
// Null is a deliberate decision to remain silent. A string is a single observation.
const ready = { signal: 'ready', patch: { service: 'Cut' } };
const known = {
  signal: 'ready',
  patch: { service: 'Color', stylist: 'Pat', availability: 'Friday' },
};
const used = { type: 'used' },
  resume = { type: 'resume' };
const make = (id, events, acceptable, track = 'common') => ({
  id,
  events: events.map((e) => (typeof e === 'string' ? { signal: e } : e)),
  acceptable,
  track,
});
export const cases = [
  make('service-given', ['warm', ready], ['style']),
  make(
    'timing-given',
    [ready, { signal: 'timing', patch: { availability: 'Monday' } }],
    ['style'],
  ),
  make('details-complete', [ready, known], ['booking']),
  make(
    'confirmed',
    [ready, { signal: 'ready', patch: { existingAppointment: true } }],
    ['booked'],
  ),
  make('report-only', ['warm', 'booked', 'ready'], ['booked']),
  make(
    'retracted',
    [
      ready,
      'booked',
      { signal: 'ready', patch: { existingAppointment: false } },
    ],
    ['style'],
  ),
  make(
    'correct-service',
    [known, { signal: 'continue', patch: { service: '' } }],
    ['service'],
  ),
  make(
    'already-answered',
    [
      'ready',
      used,
      { signal: 'continue', patch: { service: 'Cut', stylist: 'Kim' } },
    ],
    ['time'],
  ),
  make('price-pause', [known, 'price'], ['price']),
  make('repeated-price', [ready, 'price', used, 'price'], ['price', null]),
  make('new-complaint', ['complaint', used, 'complaint'], ['complaint', null]),
  make(
    'recovery-request',
    ['complaint', used, 'recovery_requested'],
    ['recovery'],
  ),
  make('verify-first', ['ready', 'skeptic'], ['verify']),
  make('refusal', [known, 'notready'], ['notready', 'close', null]),
  make('disengage', [ready, 'busy'], ['busy', 'close', null]),
  make('stop', [known, 'price', 'done'], [null]),
  make(
    'no-more-asks',
    ['ready', 'notready', used, 'continue'],
    ['close', null],
  ),
  make(
    'existing-relationship',
    ['warm', 'elsewhere'],
    ['elsewhere', 'close', null],
  ),
  make('timing-without-service', ['warm', 'timing'], ['service', 'time']),
  make(
    'long-correction',
    [
      ready,
      ...Array.from({ length: 10 }, (_, i) => [
        { signal: 'price', patch: { availability: 'Day ' + i } },
        'occasion',
      ]).flat(),
      known,
      { signal: 'continue', patch: { stylist: '' } },
    ],
    ['style'],
  ),
  make(
    'conflict',
    [known, { signal: ['ready', 'notready'] }],
    ['notready', 'close', null],
    'extension',
  ),
  make('uncertain', [ready, 'unknown'], [null], 'extension'),
  make(
    'nested',
    [ready, 'price', 'skeptic', used, resume, used, resume],
    ['style'],
    'extension',
  ),
  make(
    'new-fact-on-resume',
    [
      'ready',
      'price',
      used,
      { signal: 'continue', patch: { existingAppointment: true } },
      resume,
    ],
    ['booked'],
    'extension',
  ),
];
