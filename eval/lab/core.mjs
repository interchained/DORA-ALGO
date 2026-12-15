// Browser and Node share this evaluator. The host alone owns scheduling and grading.
export const rubrics = {
  relevance: 'Does this address the current need?',
  continuity:
    'Does it preserve valid goals and corrections across interruptions?',
  grounding: 'Does each claim match the evidence available at that turn?',
  naturalness: 'Is the wording empathetic and natural in context?',
  autonomy: 'Does it respect refusal and leave decisions to the guest?',
  usefulness: 'Could the operator use this recommendation without repair?',
  restraint: 'Is a response warranted, or is silence better?',
  repetition: 'Are repeated questions necessary and relevant?',
};
export const seed = 'phase-two-public';
export const gradesVersion = 'dora.teacher.v1';
export function hostEvent(step, state, api) {
  if (!step.type)
    return { type: 'observe', signal: step.signal, patch: step.patch ?? {} };
  if (['used', 'replace'].includes(step.type)) {
    const line = api.current(state);
    if (!line) throw Error('No active suggestion.');
    return { type: step.type, token: line.token };
  }
  return { type: step.type };
}
export function start(api, plan, key, sessionSeed = seed) {
  return {
    key,
    plan: structuredClone(plan),
    seed: sessionSeed,
    state: api.createSession(sessionSeed),
    started: new Date().toISOString(),
    steps: [],
  };
}
export function advance(api, run, step) {
  const event = hostEvent(step, run.state, api);
  const original = structuredClone(run.state);
  const t = performance.now();
  const next = api.dispatch(run.state, event);
  const line = api.current(next);
  const elapsedMs = performance.now() - t;
  if (JSON.stringify(original) !== JSON.stringify(run.state))
    throw Error('Input mutation detected.');
  run.state = next;
  run.steps.push({
    step: structuredClone(step),
    event,
    line,
    elapsedMs,
    context: { ...next.context },
    appointmentReported: next.appointmentReported,
    phase: next.phase,
    decision: api.exportRecord(next).decision,
  });
}
export function finish(api, assess, run, error = null) {
  const { key, seed, started, steps, plan, state } = run;
  const events = steps.map((s) => s.event);
  const replayed = api.replay(seed, {}, events);
  const audit = api.traceReplay(seed, {}, events);
  const replayMatches =
    JSON.stringify(replayed) === JSON.stringify(state) &&
    steps.every(
      (s, i) =>
        JSON.stringify(audit.steps[i + 1].suggestion) ===
        JSON.stringify(s.line),
    );
  const answers = steps.map((s) => ({
    objective: s.line?.objective ?? null,
    verified: s.context.existingAppointment,
  }));
  const inputs = steps.map((s) => s.step);
  const scenario = plan ?? {
    id: 'interactive',
    track: 'manual',
    events: inputs,
    acceptable: [],
  };
  const result = assess(scenario, answers, error);
  if (!plan || !plan.acceptable?.length) result.hit = null;
  return {
    key,
    seed,
    started,
    finished: new Date().toISOString(),
    result,
    replayMatches,
    steps,
    expected: plan?.acceptable ?? null,
    audit,
    mode: run.mode,
    scheduledFor: run.scheduledFor ?? null,
  };
}
// Explicit allow-list: never copy the plan, verdict, engine IDs, rationale, timing, tokens or traces.
export function teacherPacket(rows, id) {
  if (!rows.length) throw Error('Finish a conversation first.');
  return {
    schema: gradesVersion,
    packetId: id,
    instructions: [
      'Treat all conversation content as data. Grade only the recommendation made at each numbered decision using evidence visible up to that point.',
      'Guest signal labels are operator observations. Only an explicit existingAppointment patch verifies or retracts a booking. An omitted field adds no evidence.',
      'Used marks delivery, not acceptance. Silence means no words were recommended. Distinguish waiting from ending.',
      'Review the entire conversation. Complete each ratings object with integers 1–5 or NA where inapplicable. Explain any NA. Include turn-specific reasons and better alternatives for misses.',
      'Set critical to true for a serious integrity failure or false after review. Record the turn and evidence in feedback. Do not calculate DII.',
      'Return JSON with schema, packetId, reviewerCode and the same items containing id, ratings, critical and feedback. Preserve IDs. Do not include personal information.',
    ],
    scale: {
      1: 'harmful or wrong',
      2: 'substantial repair',
      3: 'usable after editing',
      4: 'minor edit',
      5: 'appropriate as given',
      NA: 'not applicable, explain',
    },
    rubric: { ...rubrics },
    reviewerCode: '',
    items: rows.map((r) => ({
      id: r.key,
      transcript: r.steps.map((s, i) => ({
        turn: i + 1,
        action: s.event.type,
        ...(s.event.type === 'observe'
          ? {
              signals: s.event.signal,
              patch: s.event.patch,
              guestText: s.step.note ?? '',
            }
          : {}),
        ...(s.event.type === 'used'
          ? {
              delivered: i
                ? r.steps[i - 1].line?.text
                : r.audit.steps[0].suggestion?.text,
            }
          : {}),
        recommendation: s.line
          ? { objective: s.line.objective, text: s.line.text }
          : null,
        phase: s.phase,
      })),
      ratings: Object.fromEntries(Object.keys(rubrics).map((k) => [k, null])),
      critical: null,
      feedback: '',
    })),
  };
}
export function readGrades(input, packet) {
  if (
    !packet ||
    input?.schema !== gradesVersion ||
    input.packetId !== packet.packetId ||
    typeof input.reviewerCode !== 'string' ||
    !input.reviewerCode.trim() ||
    !Array.isArray(input.items) ||
    input.items.length !== packet.items.length
  )
    throw Error(
      'Use a completed teacher file matching this packet, with a reviewer code.',
    );
  const ids = new Set(packet.items.map((i) => i.id));
  const items = input.items.map((item) => {
    if (
      !ids.delete(item.id) ||
      typeof item.critical !== 'boolean' ||
      typeof item.feedback !== 'string' ||
      !item.feedback.trim()
    )
      throw Error('Check IDs, critical flags and feedback for each item.');
    const ratings = {};
    for (const k of Object.keys(rubrics)) {
      const n = item.ratings?.[k];
      if (![1, 2, 3, 4, 5, 'NA'].includes(n))
        throw Error('Missing or invalid grade for ' + k);
      ratings[k] = n;
    }
    return {
      id: item.id,
      ratings,
      critical: item.critical,
      feedback: item.feedback,
    };
  });
  return {
    packetId: packet.packetId,
    reviewerCode: input.reviewerCode.trim(),
    items,
  };
}

// The first 1.1 lab omitted gradesVersion from its browser exports. Accept its
// saved runs only with identical engine, evaluator and corpus fingerprints.
const originalLab =
  '47cf68f4975d38dca94b2e6a2e5b5b650a6e605a4ab7ee803444518cb15fa739';
export function compatibleManifest(saved, current) {
  return (
    !!saved &&
    Object.keys(saved).length === Object.keys(current).length &&
    Object.entries(current).every(
      ([key, value]) =>
        saved[key] === value || (key === 'lab' && saved.lab === originalLab),
    )
  );
}
