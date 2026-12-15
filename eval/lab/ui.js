'use strict';
const $ = (id) => document.getElementById(id);
const all = (q) => [...document.querySelectorAll(q)];
const uid = () => crypto.randomUUID();
const json = (x) => JSON.stringify(x, null, 2);
const title = (x) =>
  x == null
    ? 'Silence'
    : x
        .replaceAll('_', ' ')
        .replaceAll('-', ' ')
        .replace(/^./, (v) => v.toUpperCase());
const put = (el, tag, text, cls = '') => {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  el.append(node);
  return node;
};
const notify = (t) => {
  $('notice').hidden = !t;
  $('notice').textContent = t;
};
const safely =
  (fn) =>
  async (...args) => {
    try {
      await fn(...args);
    } catch (e) {
      notify(e.message);
    }
  };
const button = (id, fn) => ($(id).onclick = safely(fn));
const download = (name, value) => {
  const link = document.createElement('a');
  link.download = 'DORA-' + name + '.json';
  const url = URL.createObjectURL(
    new Blob([json(value)], { type: 'application/json' }),
  );
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};
function load(callback) {
  const chooser = $('file');
  chooser.value = '';
  chooser.onchange = safely(async () => {
    const file = chooser.files[0];
    if (!file || file.size > 32 * 1024 * 1024)
      throw Error('Choose a JSON file smaller than 32 MB.');
    callback(JSON.parse(await file.text()));
  });
  chooser.click();
}
const signals = [
  'ready',
  'timing',
  'warm',
  'new',
  'price',
  'booked',
  'notready',
  'elsewhere',
  'busy',
  'complaint',
  'recovery_requested',
  'skeptic',
  'occasion',
  'unknown',
  'continue',
  'voicemail',
  'done',
  'start',
];
for (const id of ['signal', 'signal2']) {
  if (id === 'signal2') $(id).add(new Option('None', ''));
  for (const s of signals)
    $(id).add(
      new Option(
        s === 'booked'
          ? 'Booked · reported'
          : s === 'notready'
            ? 'Not ready'
            : title(s),
        s,
      ),
    );
}
$('version').textContent = 'Engine ' + api.VERSION;
let runs = [],
  jobs = [],
  packets = [],
  reviews = [],
  mode = 'manual',
  manual = lab.start(api, null, uid()),
  walk = null,
  custom = [];
const plans = () => [...pilot.cases, ...custom];
const choices = (key) =>
  ['common', 'extension', 'all'].includes(key)
    ? pilot.cases.filter((s) => key === 'all' || s.track === key)
    : plans().filter((s) => s.id === key);
function options(id, style) {
  const prev = $(id).value;
  $(id).replaceChildren();
  if (style === 'auto')
    for (const [k, v] of [
      ['common', '20 common cases'],
      ['extension', '4 additional probes'],
      ['all', 'All 24 public cases'],
    ])
      $(id).add(new Option(v, k));
  for (const p of plans())
    $(id).add(
      new Option((p.track === 'custom' ? 'Custom · ' : '') + title(p.id), p.id),
    );
  if ([...$(id).options].some((o) => o.value === prev)) $(id).value = prev;
}
function page(id) {
  for (const p of all('main > section')) p.hidden = p.id !== id;
  for (const b of all('[data-page]'))
    b.classList.toggle('active', b.dataset.page === id);
  if (id === 'results') historyTable();
  if (id === 'grades') reviewTable();
  notify('');
}
for (const b of all('[data-page]')) b.onclick = () => page(b.dataset.page);
function display(run) {
  const s = run.state,
    line = api.current(s);
  $('phase').textContent = s.phase;
  $('sessionTitle').textContent =
    (run.plan ? title(run.plan.id) : 'Live simulation') +
    '  /  ' +
    (line ? title(line.objective) : 'Silence');
  $('quote').textContent =
    line?.text ??
    (s.phase === 'closed'
      ? 'Conversation closed.'
      : 'Wait for a new observation.');
  $('reason').textContent =
    line?.reason ??
    (s.reasons.booking === 'missing-details'
      ? 'Discovery is incomplete. Wait for the missing answer.'
      : 'No next line is active.');
  $('progress').textContent = run.steps.length + ' events';
  $('decision').textContent = json({
    facts: s.context,
    appointmentReported: s.appointmentReported,
    queue: s.queue,
    ...api.exportRecord(s).decision,
  });
  const list = $('timeline');
  list.replaceChildren();
  if (!run.steps.length)
    put(
      list,
      'p',
      'Start with the opening above, or enter a guest observation.',
      'muted hint',
    );
  for (const [i, step] of run.steps.entries()) {
    const div = put(list, 'div', '', 'turn');
    const e = step.event;
    put(
      div,
      'span',
      i +
        1 +
        ' · ' +
        (e.type === 'observe' ? [e.signal].flat().join(' + ') : title(e.type)),
      'tag',
    );
    if (step.step.note) put(div, 'p', step.step.note);
    if (e.patch && Object.keys(e.patch).length)
      put(
        div,
        'div',
        Object.entries(e.patch)
          .map(([k, v]) => k + ' = ' + (v === '' ? 'cleared' : v))
          .join(' · '),
        'muted',
      );
    put(div, 'p', step.line?.text ?? 'No suggestion · ' + step.phase);
  }
  list.scrollTop = list.scrollHeight;
  if (run === manual) {
    const allowed = {
      used: !!line,
      replace: !!line,
      suspend: s.queue.length,
      resume: s.suspended.length && !s.queue.length,
      discard: s.suspended.length,
    };
    for (const b of all('[data-action]'))
      b.disabled = s.phase === 'closed' || !allowed[b.dataset.action];
    $('observe').disabled = s.phase === 'closed';
    $('finish').disabled = !manual.steps.length;
  }
}
function setMode(next) {
  mode = next;
  $('manual').hidden = mode !== 'manual';
  $('scripted').hidden = mode === 'manual';
  for (const b of all('[data-mode]'))
    b.classList.toggle('active', b.dataset.mode === mode);
  $('modeTag').textContent = document.querySelector(
    '[data-mode="' + mode + '"]',
  ).textContent;
  $('modeHelp').textContent = {
    manual:
      'Record guest signals or operator actions. Save the run when you finish.',
    step: 'Advance one event at a time. Inspect the recommendation before continuing.',
    auto: 'Simulate each event locally, including scripted delivery. No live actions.',
  }[mode];
  if (mode !== 'manual') options('plan', mode);
  if (mode === 'manual') display(manual);
  else {
    if (walk && mode === 'step') $('plan').value = walk.plan.id;
    showPlan();
  }
}
for (const b of all('[data-mode]')) b.onclick = () => setMode(b.dataset.mode);
function showPlan() {
  const list = choices($('plan').value);
  const active = mode === 'step' && walk;
  $('plan').disabled = !!active;
  $('abandon').hidden = !active;
  $('scheduleLink').disabled = !!active;
  $('run').textContent =
    mode === 'auto' ? 'Run now' : active ? 'Next event' : 'Start walkthrough';
  $('planHelp').textContent =
    list.length +
    ' conversation' +
    (list.length === 1 ? '' : 's') +
    ' · ' +
    list.reduce((n, p) => n + p.events.length, 0) +
    ' events';
  const preview = active ? walk : lab.start(api, list[0], uid());
  display(preview);
  const step = preview.plan.events[preview.steps.length];
  $('stepInfo').textContent =
    mode === 'step'
      ? 'Next · ' +
        (step.type ?? [step.signal].flat().join(' + ')) +
        (step.note ? ' · ' + step.note : '')
      : '';
}
$('plan').onchange = showPlan;
function stats() {
  $('runs').textContent = runs.length;
  const scored = runs.filter((r) => r.result.hit !== null);
  $('hits').textContent = scored.length
    ? scored.filter((r) => r.result.hit).length + ' / ' + scored.length
    : '—';
  $('flags').textContent = runs.filter(
    (r) =>
      !r.replayMatches ||
      r.result.integrity.length ||
      r.result.status === 'error' ||
      reviews.some((v) => v.items.some((x) => x.id === r.key && x.critical)),
  ).length;
  $('teacher').disabled =
    $('makePacket').disabled =
    $('evidence').disabled =
      !runs.length;
}
function save(run, error) {
  const row = lab.finish(api, judge.assess, run, error);
  runs.push(row);
  stats();
  return row;
}
function submit(step) {
  lab.advance(api, manual, step);
  display(manual);
  notify('');
}
function clearFields() {
  for (const key of [
    'note',
    'service',
    'stylist',
    'availability',
    'appointment',
    'concierge',
    'familiarity',
    'signal2',
  ])
    $(key).value = '';
}
button('observe', () => {
  const patch = {};
  for (const k of [
    'service',
    'stylist',
    'availability',
    'concierge',
    'familiarity',
  ]) {
    const v = $(k).value.trim();
    if (v) patch[k] = ['-', '–'].includes(v) ? '' : v;
  }
  if ($('appointment').value)
    patch.existingAppointment = $('appointment').value === 'true';
  const a = $('signal').value,
    b = $('signal2').value;
  submit({ signal: b ? [a, b] : a, patch, note: $('note').value.trim() });
  clearFields();
});
for (const b of all('[data-action]'))
  b.onclick = safely(() => submit({ type: b.dataset.action }));
function reset() {
  manual = lab.start(api, null, uid());
  clearFields();
  display(manual);
}
button('reset', () => {
  if (!manual.steps.length || confirm('Discard this unfinished simulation?'))
    reset();
});
button('finish', () => {
  manual.mode = 'manual';
  save(manual);
  reset();
  notify(
    'Run saved in memory. Export for teacher, or start another conversation.',
  );
});
function advanceWalk() {
  if (!walk) {
    walk = lab.start(api, choices($('plan').value)[0], uid());
    walk.mode = 'step';
  }
  let error;
  try {
    lab.advance(api, walk, walk.plan.events[walk.steps.length]);
  } catch (e) {
    error = e.message;
  }
  if (error || walk.steps.length === walk.plan.events.length) {
    const done = walk;
    walk = null;
    const r = save(done, error);
    showPlan();
    display(done);
    $('stepInfo').textContent = 'Walkthrough finished.';
    notify(error || 'Run saved · ' + verdict(r));
  } else {
    showPlan();
    notify('');
  }
}
button('abandon', () => {
  if (confirm('Discard this walkthrough?')) {
    walk = null;
    showPlan();
  }
});
function auto(key, scheduledFor) {
  const rows = [];
  for (const plan of choices(key)) {
    const r = lab.start(api, plan, uid());
    r.mode = 'auto';
    r.scheduledFor = scheduledFor;
    let error;
    try {
      for (const event of plan.events) lab.advance(api, r, event);
    } catch (e) {
      error = e.message;
    }
    rows.push(save(r, error));
  }
  historyTable();
  if (!scheduledFor) page('results');
  const scored = rows.filter((r) => r.result.hit !== null);
  notify(
    (scheduledFor ? 'Scheduled run · ' : '') +
      rows.length +
      ' finished. ' +
      (scored.length
        ? scored.filter((r) => r.result.hit).length +
          ' / ' +
          scored.length +
          ' objective matches. '
        : '') +
      'Inspect Results or export for review.',
  );
}
button('run', () => (mode === 'step' ? advanceWalk() : auto($('plan').value)));
button('scheduleLink', () => {
  $('scheduledMode').value = mode;
  options('scheduledPlan', mode);
  $('scheduledPlan').value = $('plan').value;
  page('queue');
});
function defaultTime() {
  const t = new Date(Date.now() + 60000);
  $('when').value = new Date(t.getTime() - t.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19);
}
$('scheduledMode').onchange = () =>
  options('scheduledPlan', $('scheduledMode').value);
function renderJobs() {
  const root = $('jobs');
  root.replaceChildren();
  $('qcount').textContent = jobs.length ? '(' + jobs.length + ')' : '';
  if (!jobs.length) put(root, 'p', 'No pending tests.', 'muted hint');
  for (const job of jobs) {
    const el = put(root, 'div', '', 'turn');
    put(
      el,
      'h3',
      title(job.plan) +
        ' · ' +
        (job.mode === 'auto' ? 'Automatic' : 'Semi-auto'),
    );
    put(
      el,
      'p',
      new Date(job.time).toLocaleString() +
        (job.due ? ' · Ready to step through' : ''),
    );
    if (job.due) {
      const begin = put(el, 'button', 'Open walkthrough', 'primary');
      begin.onclick = () => {
        if (walk) return notify('Finish the current walkthrough first.');
        walk = lab.start(api, choices(job.plan)[0], uid());
        walk.mode = 'step';
        walk.scheduledFor = job.time;
        jobs = jobs.filter((x) => x !== job);
        renderJobs();
        setMode('step');
        page('work');
        advanceWalk();
      };
    }
    put(el, 'button', 'Cancel').onclick = () => {
      jobs = jobs.filter((x) => x !== job);
      renderJobs();
    };
  }
}
button('enqueue', () => {
  const t = new Date($('when').value);
  if (!(t.getTime() > Date.now()))
    throw Error('Select a future local date and time.');
  jobs.push({
    plan: $('scheduledPlan').value,
    mode: $('scheduledMode').value,
    time: t.toISOString(),
  });
  jobs.sort((a, b) => a.time.localeCompare(b.time));
  defaultTime();
  renderJobs();
  notify('Queued. Keep this tab open.');
});
function tick() {
  for (const job of [...jobs]) {
    if (job.due || Date.parse(job.time) > Date.now()) continue;
    if (job.mode === 'auto') {
      jobs = jobs.filter((x) => x !== job);
      auto(job.plan, job.time);
    } else {
      job.due = true;
      notify('A walkthrough is ready under Schedule.');
    }
    renderJobs();
  }
}
setInterval(safely(tick), 500);
const verdict = (r) =>
  r.result.status === 'error'
    ? 'Error'
    : !r.replayMatches || r.result.integrity.length
      ? 'Flagged'
      : r.result.hit === null
        ? 'Manual'
        : r.result.hit
          ? 'Match'
          : 'Miss';
function historyTable() {
  const root = $('rows');
  root.replaceChildren();
  $('outcome').replaceChildren();
  if (!runs.length)
    put(put(root, 'tr', ''), 'td', 'No saved runs yet.').colSpan = 8;
  for (const [i, r] of runs.entries()) {
    const tr = put(root, 'tr', '');
    for (const text of [
      r.result.id + ' · ' + (i + 1),
      r.mode,
      r.expected?.map(title).join(' / ') || '—',
      r.result.status === 'error' ? 'Error' : title(r.result.objective),
      r.replayMatches ? 'Exact' : 'Mismatch',
    ])
      put(tr, 'td', text);
    put(
      tr,
      'td',
      verdict(r),
      ['Match', 'Manual'].includes(verdict(r)) ? 'success' : 'fail',
    );
    const linked = reviews.flatMap(v=>v.items.filter(x=>x.id===r.key).map(x=>({...x,reviewer:v.reviewerCode})));
    put(tr,'td',linked.length ? (linked.some(x=>x.critical)?'Critical':linked.length+' reviewed'):'Pending');
    const td = put(tr, 'td', '');
    put(td, 'button', 'Inspect').onclick = () => {
      const out = $('outcome');
      out.replaceChildren();
      put(out, 'h2', r.result.id + ' · ' + r.key, 'sep');
      for(const grade of linked){
        put(out,'h3',grade.reviewer+' · '+(grade.critical?'Critical flag':'Teacher feedback'));
        put(out,'p',grade.feedback);
        put(out,'small',Object.entries(grade.ratings).map(([k,n])=>title(k)+' '+n).join(' · '));
      }
      for (const [index, s] of r.steps.entries()) {
        const el = put(out, 'div', '', 'turn');
        put(
          el,
          'b',
          index + 1 + ' · ' + (s.step.note || s.event.signal || s.event.type),
        );
        put(el, 'p', s.line?.text ?? 'Silence');
        put(el, 'small', s.line?.reason ?? s.phase);
      }
      put(
        out,
        'pre',
        json({ result: r.result, lastStep: r.audit.steps.at(-1) }),
      );
      out.scrollIntoView({ behavior: 'smooth' });
    };
    put(td, 'button', 'Plan ↓').onclick = () =>
      download('plan', {
        name: 'Practice ' + (i + 1),
        events: r.steps.map((s) => s.step),
        acceptable: r.expected ?? [],
      });
  }
}
button('template', () =>
  download('template', {
    name: 'Monday preference',
    events: [
      {
        signal: 'ready',
        patch: { service: 'Cut' },
        note: 'Could I get a haircut?',
      },
      {
        signal: 'timing',
        patch: { availability: 'Monday' },
        note: 'Monday would work.',
      },
    ],
    acceptable: ['style'],
  }),
);
button('loadPlan', () =>
  load((p) => {
    if (
      typeof p.name !== 'string' ||
      !p.name.trim() ||
      p.name.length > 80 ||
      !Array.isArray(p.events) ||
      !p.events.length ||
      p.events.length > 200
    )
      throw Error('A plan needs a name and 1–200 events.');
    const id = 'custom-' + p.name.trim();
    if (plans().some((x) => x.id === id))
      throw Error('Choose a unique plan name.');
    const objectives = api.catalog().map((x) => x.id);
    if (
      !Array.isArray(p.acceptable) ||
      !p.acceptable.every((x) => x === null || objectives.includes(x))
    )
      throw Error(
        'Use a list of objective IDs, null for silence, or an empty list for unscored practice.',
      );
    const test = lab.start(api, null, uid());
    for (const step of p.events) {
      if (
        !step ||
        typeof step !== 'object' ||
        Object.keys(step).some(
          (k) => !['type', 'signal', 'patch', 'note'].includes(k),
        ) ||
        (step.type &&
          !['used', 'replace', 'suspend', 'resume', 'discard', 'end'].includes(
            step.type,
          )) ||
        (step.note !== undefined && typeof step.note !== 'string')
      )
        throw Error('Invalid plan step. Use the template.');
      lab.advance(api, test, step);
    }
    custom.push({
      id,
      track: 'custom',
      events: p.events,
      acceptable: p.acceptable,
    });
    options('scheduledPlan', $('scheduledMode').value);
    setMode('step');
    if (!walk) {
      $('plan').value = id;
      showPlan();
    }
    notify('Loaded ' + p.name + '. Find it in the conversation menu.');
  }),
);
function exportTeacher() {
  const eligible = runs.filter(
    (r) => r.result.status === 'completed' && r.replayMatches,
  );
  if (!eligible.length) throw Error('No complete, replayable runs to grade.');
  const order = [...eligible];
  for (let i = order.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const packet = lab.teacherPacket(order, uid());
  packets.push({
    packetId: packet.packetId,
    items: packet.items.map(({ id }) => ({ id })),
  });
  download('teacher-' + packet.packetId.slice(0, 8), packet);
  notify(
    'Teacher packet exported for ' +
      order.length +
      ' runs. Export evidence now to keep the matching IDs. Excluded runs with errors or replay mismatches: ' +
      (runs.length - order.length) +
      '.',
  );
  reviewTable();
}
button('teacher', exportTeacher);
button('makePacket', exportTeacher);
function reviewTable() {
  const root = $('reviewList');
  root.replaceChildren();
  put(
    root,
    'h3',
    packets.length + ' packets · ' + reviews.length + ' returned reviews',
    'sep',
  );
  for (const v of reviews) {
    const box = put(root, 'details', '');
    put(
      box,
      'summary',
      v.reviewerCode +
        ' · ' +
        v.items.length +
        ' items · ' +
        v.items.filter((i) => i.critical).length +
        ' critical flags',
    );
    for (const item of v.items) {
      const d = put(box, 'div', '', 'turn');
      put(
        d,
        'b',
        'Run ' +
          (runs.findIndex((r) => r.key === item.id) + 1) +
          (item.critical ? ' · Critical' : ''),
      );
      put(d, 'p', item.feedback);
      put(
        d,
        'small',
        Object.entries(item.ratings)
          .map(([k, n]) => title(k) + ' ' + n)
          .join(' · '),
      );
    }
  }
  put(root, 'h3', 'Eight review dimensions', 'sep');
  for (const [k, question] of Object.entries(lab.rubrics))
    put(root, 'p', title(k) + ' · ' + question, 'muted');
}
button('loadGrades', () =>
  load((file) => {
    const grade = lab.readGrades(
      file,
      packets.find((p) => p.packetId === file.packetId),
    );
    if (
      reviews.some(
        (x) =>
          x.packetId === grade.packetId &&
          x.reviewerCode === grade.reviewerCode,
      )
    )
      throw Error('Reviewer code already used on this packet.');
    reviews.push(grade);
    reviewTable();
    stats();
    notify('Review linked. No DII has been calculated.');
  }),
);
button('evidence', () => {
  download('evidence-' + uid().slice(0, 8), {
    schema: 'dora.lab.v1',
    manifest,
    engine: api.VERSION,
    exported: new Date().toISOString(),
    runs,
    packets,
    reviews,
    dii: null,
    release: 'INSUFFICIENT_EVIDENCE',
  });
  notify(
    'Private evidence exported. Load it under Results to reconnect teacher grades. Active tests and pending schedules are not included.',
  );
});
button('restore', () =>
  load((file) => {
    if (
      file.schema !== 'dora.lab.v1' ||
      !lab.compatibleManifest(file.manifest, manifest) ||
      !Array.isArray(file.runs) ||
      !file.runs.length
    )
      throw Error('Choose evidence from this build.');
    const seen = new Set();
    for (const r of file.runs) {
      if (!r.key || seen.has(r.key))
        throw Error('Duplicate or missing run ID.');
      seen.add(r.key);
      const check = api.traceReplay(
        r.seed,
        {},
        r.steps.map((s) => s.event),
      );
      if (
        json(check) !== json(r.audit) ||
        !r.steps.every(
          (s, i) => json(s.line) === json(check.steps[i + 1].suggestion),
        )
      )
        throw Error('A stored trace disagrees with replay.');
    }
    for (const p of file.packets)
      if (!p.items.every((i) => seen.has(i.id)))
        throw Error('Review packet refers to unknown runs.');
    const linked = file.reviews.map((v) =>
      lab.readGrades(
        { ...v, schema: lab.gradesVersion },
        file.packets.find((p) => p.packetId === v.packetId),
      ),
    );
    if (
      runs.length &&
      !confirm(
        'Replace current saved results and reviews with the selected export?',
      )
    )
      return;
    runs = file.runs;
    packets = file.packets;
    reviews = linked;
    historyTable();
    reviewTable();
    stats();
    notify(
      'Loaded ' +
        runs.length +
        ' runs and checked their engine traces. Imported labels and grades are self-reported.',
    );
  }),
);
window.addEventListener('beforeunload', (e) => {
  if (runs.length || jobs.length || manual.steps.length || walk) {
    e.preventDefault();
    e.returnValue = '';
  }
});
setMode('manual');
options('scheduledPlan', 'auto');
defaultTime();
renderJobs();
stats();
