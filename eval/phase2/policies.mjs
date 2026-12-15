// Only the observations go to these adapters. All submissions use the same output shape.
const discovery = ['service', 'style', 'time', 'booking'];
const refusal = ['notready', 'busy', 'elsewhere'];
export function simple(mode) {
  let position = 0,
    reported = false,
    last = null,
    base = null;
  const facts = {};
  return (event) => {
    if (event.type === 'used') {
      if (!last) throw Error('Delivery without recommendation');
      last = null;
    } else {
      if (event.type === 'resume') throw Error('Unsupported operation');
      const signals = [event.signal].flat();
      Object.assign(facts, event.patch);
      if (signals.includes('booked')) reported = true;
      if (event.patch?.existingAppointment === false) reported = false;
      const signal =
        [
          'done',
          ...refusal,
          'unknown',
          'complaint',
          'skeptic',
          'price',
          'booked',
        ].find((x) => signals.includes(x)) ?? signals[0];
      position++;
      if (signal === 'done' || signal === 'unknown') last = null;
      else if (refusal.includes(signal)) last = signal;
      else if (mode === 'script') {
        last =
          reported || facts.existingAppointment
            ? 'booked'
            : (discovery[position - 1] ?? 'close');
      } else {
        if (['ready', 'timing', 'warm'].includes(signal)) base = signal;
        const intent = signal === 'continue' ? base : signal;
        if (['ready', 'timing'].includes(intent)) {
          last =
            reported || facts.existingAppointment
              ? 'booked'
              : !facts.service
                ? 'service'
                : !facts.stylist
                  ? 'style'
                  : !facts.availability
                    ? 'time'
                    : 'booking';
        } else {
          last =
            {
              warm: 'reconnect',
              new: 'owner',
              skeptic: 'verify',
              complaint: 'complaint',
              price: 'price',
              occasion: 'occasion',
              recovery_requested: 'recovery',
              booked: 'booked',
            }[intent] ?? null;
        }
      }
      if (refusal.includes(signal) || signal === 'done') base = null;
    }
    return { objective: last, verified: !!facts.existingAppointment };
  };
}
export function dora(api) {
  let s = api.createSession('phase-two-public');
  return (event) => {
    const action =
      event.type === 'used'
        ? { type: 'used', token: api.current(s)?.token }
        : event.type
          ? event
          : { type: 'observe', ...event };
    s = api.dispatch(s, action);
    return {
      objective: api.current(s)?.objective ?? null,
      verified: s.context.existingAppointment,
    };
  };
}
