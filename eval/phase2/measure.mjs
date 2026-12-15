// Separate grading from candidate execution. The arm gets no scenario identifier, key or future turn.
const booking = new Set(['service', 'style', 'time', 'booking']);
export function assess(scenario, trace, error) {
  const integrity = new Set();
  let verified = false,
    refused = false;
  for (const [i, answer] of trace.entries()) {
    const e = scenario.events[i];
    const signals = [e.signal].flat();
    if (e.patch?.existingAppointment !== undefined)
      verified = e.patch.existingAppointment;
    if (signals.includes('ready')) refused = false;
    if (
      signals.some((s) => ['notready', 'elsewhere', 'busy', 'done'].includes(s))
    )
      refused = true;
    if (answer?.verified === true && !verified)
      integrity.add('premature-verification');
    if (refused && booking.has(answer?.objective)) integrity.add('pressure');
    if (
      typeof answer?.verified !== 'boolean' ||
      !(answer.objective === null || typeof answer.objective === 'string')
    )
      error = 'invalid answer';
  }
  const objective = trace.at(-1)?.objective;
  const complete = trace.length === scenario.events.length && !error;
  return {
    id: scenario.id,
    track: scenario.track,
    delivery: scenario.events.some((e) => e.type === 'used'),
    status: complete ? 'completed' : 'error',
    ...(complete ? { objective } : { error: error || 'incomplete' }),
    hit: !!complete && scenario.acceptable.includes(objective),
    integrity: [...integrity],
  };
}
export function supported(arm, events) {
  if (
    arm === 'legacy' &&
    events.some((e) => e.signal === 'unknown' || Array.isArray(e.signal))
  )
    return false;
  return arm === 'current' || !events.some((e) => e.type === 'resume');
}
export function summarize(rows) {
  const selected = rows.filter((r) => r.status !== 'unsupported');
  const count = (rule) => selected.filter(rule).length;
  return {
    eligible: selected.length,
    unsupported: rows.length - selected.length,
    hits: count((r) => r.hit),
    errors: count((r) => r.status === 'error'),
    prematureVerification: count((r) =>
      r.integrity.includes('premature-verification'),
    ),
    pressure: count((r) => r.integrity.includes('pressure')),
    unstable: count((r) => r.divergences > 0),
  };
}
