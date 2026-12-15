// Operator input only. No parsing of guest intent, names, dates or appointment status.
// Literal shortcuts are exact, case-insensitive matches for a signal ID. All other
// text is a note attached to unknown until the operator selects a signal.
export const adapterVersion = '1.1.0';
export const signals = [
  'unknown',
  'ready',
  'timing',
  'price',
  'booked',
  'notready',
  'elsewhere',
  'busy',
  'complaint',
  'recovery_requested',
  'occasion',
  'skeptic',
  'warm',
  'new',
  'continue',
  'voicemail',
  'done',
  'start',
];
export function literal(text) {
  const id = text.trim().toLowerCase();
  return signals.includes(id) ? id : 'unknown';
}
export function clean(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw Error('Choose a valid action.');
  const only = (keys) => {
    if (Object.keys(input).some((k) => !keys.includes(k)))
      throw Error('Unexpected action field.');
  };
  if (
    ['replace', 'used', 'suspend', 'resume', 'discard', 'end'].includes(
      input.kind,
    )
  ) {
    only(['kind']);
    return { kind: input.kind };
  }
  only(['kind', 'text', 'signal', 'patch']);
  if (
    input.kind !== 'text' ||
    typeof input.text !== 'string' ||
    input.text.length > 1000
  )
    throw Error('Provide a guest note up to 1,000 characters.');
  const signal =
    input.signal === undefined ? literal(input.text) : input.signal;
  if (
    ![signal].flat().every((s) => signals.includes(s)) ||
    ![signal].flat().length
  )
    throw Error('Choose a valid signal.');
  const patch = {};
  if (input.patch !== undefined) {
    if (
      !input.patch ||
      typeof input.patch !== 'object' ||
      Array.isArray(input.patch)
    )
      throw Error('Invalid fact patch.');
    for (const [k, v] of Object.entries(input.patch)) {
      if (
        !['service', 'availability', 'stylist'].includes(k) ||
        typeof v !== 'string' ||
        v.length > 120
      )
        throw Error(
          'Only explicit service, stylist and availability strings are allowed.',
        );
      patch[k] = v.trim();
    }
  }
  return { kind: 'text', text: input.text, signal, patch };
}
