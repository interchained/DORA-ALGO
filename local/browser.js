// Original vector mark. The decorative geometry is independent of conversation state.
function drawMark() {
  function path(target, d, opacity, angle = 0) {
    const v = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    v.setAttribute('d', d);
    v.setAttribute('stroke-opacity', opacity);
    if (angle) v.setAttribute('transform', 'rotate(' + angle + ' 420 124)');
    document.getElementById(target).append(v);
  }
  for (let i = -15; i <= 15; i++) {
    const v = i * 3.7;
    path(
      'waves',
      'M 0 ' +
        (124 + v * 0.24) +
        ' C 106 ' +
        (124 - v) +
        ' 194 ' +
        (124 + v * 1.05) +
        ' 296 124 S 362 ' +
        (124 - v * 1.7) +
        ' 420 ' +
        (124 - v * 1.7) +
        ' S 480 124 544 124 S 700 ' +
        (124 - v * 0.9) +
        ' 840 ' +
        (124 + v * 0.28),
      0.12 + Math.abs(i) * 0.009,
    );
  }
  for (let i = 0; i < 120; i++)
    path(
      'rays',
      'M420 29 V' + (i % 10 ? (i % 5 ? 34 : 39) : 43),
      i % 5 ? 0.48 : 0.98,
      i * 3,
    );
  for (let i = 0; i < 90; i++)
    path(
      'lens',
      'M420 87 L421 ' + (92 + ((i * 17) % 9)),
      0.5 + (i % 4) * 0.14,
      i * 4,
    );
}
drawMark();
const $ = (id) => document.getElementById(id);
// The portable file is tab-scoped. The daemon stores conversations outside
// the browser. Only a local thread ID is used to return to a selected chat.
function tabStore() {
  const prefix = 'dora.talk.tab.v2.';
  try {
    sessionStorage.setItem(prefix + 'test', '1');
    sessionStorage.removeItem(prefix + 'test');
  } catch {
    return undefined;
  }
  const read = (id) => JSON.parse(sessionStorage.getItem(prefix + id));
  return {
    kind: 'tab',
    read,
    write(id, file) {
      try {
        sessionStorage.setItem(prefix + id, JSON.stringify(file));
      } catch {
        throw Error(
          'Tab storage is full. Export this session and open it with the local daemon.',
        );
      }
    },
    list() {
      return Object.keys(sessionStorage)
        .filter(
          (key) =>
            key.startsWith(prefix) &&
            /^[0-9a-f-]{36}$/.test(key.slice(prefix.length)),
        )
        .map((key) => {
          const id = key.slice(prefix.length);
          try {
            return summary(id, read(id));
          } catch {
            return {
              id,
              title: 'Unreadable chat',
              updated: '',
              unavailable: true,
            };
          }
        });
    },
  };
}
const memory = offline ? createHost(tabStore()) : null;
const drafts = new Map();
const selectionKey = offline ? 'dora.talk.file.selected' : 'dora.talk.selected';
function selection(id) {
  try {
    if (id) {
      sessionStorage.setItem(selectionKey, id);
      if (!offline) localStorage.setItem(selectionKey, id);
    }
    return (
      sessionStorage.getItem(selectionKey) ||
      (!offline && localStorage.getItem(selectionKey))
    );
  } catch {
    return null;
  }
}
function rememberDraft() {
  if (!session) return;
  const values = Object.fromEntries(
    ['text', 'signal', ...fields].map((k) => [k, $(k).value]),
  );
  if (Object.values(values).some(Boolean))
    drafts.set(session.id, {
      values,
      expanded: !$('facts').hidden,
      revision: session.revision,
    });
  else drafts.delete(session.id);
}
function restoreDraft() {
  const draft = drafts.get(session.id);
  if (!draft) return;
  drafts.delete(session.id);
  if (session.revision !== draft.revision) {
    note(
      'The thread changed. Review the latest turn before re-entering any facts.',
    );
    return;
  }
  for (const [key, v] of Object.entries(draft.values)) $(key).value = v;
  $('facts').hidden = !draft.expanded;
  $('text').oninput();
}
function memoryBar(s) {
  const bar = $('remembered');
  bar.replaceChildren();
  const { facts, paused, answer, reported } = s.memory;
  if (facts.length) put(bar, 'small', 'In this chat');
  for (const { field, value, turn } of facts) {
    const b = put(bar, 'button', title(field) + ' · ' + value);
    b.title = 'Event ' + turn + ' · ' + value + ' · Edit this fact';
    b.disabled = s.phase === 'closed';
    b.onclick = () => {
      $('facts').hidden = false;
      $(field).focus();
      if (!$(field).value) $(field).placeholder = value;
      preview();
    };
  }
  if (reported) put(bar, 'span', 'Reported appointment · Unverified');
  if (paused.length)
    put(bar, 'span', 'Paused · ' + paused.map(title).join(' → '), 'dim');
  if (answer?.mode === 'answer')
    put(bar, 'span', 'Waiting for ' + answer.field, 'dim');
  bar.hidden = !bar.childElementCount;
  $('resume').textContent = paused.length
    ? 'Resume · ' + title(paused.at(-1))
    : 'Resume';
}
function answerValue() {
  const raw = $('text').value;
  if (raw.trim()) return raw;
  const last = session.rows.at(-1);
  if (
    last.input.kind === 'text' &&
    last.signal === 'unknown' &&
    !Object.keys(last.patch).length
  )
    return last.input.text;
  return '';
}
function showAnswer() {
  const a = session?.memory?.answer;
  const v = a ? answerValue() : '';
  const b = $('answer');
  if (
    session &&
    Object.keys(patch()).length &&
    !$('signal').value &&
    !$('text').value.trim()
  ) {
    b.hidden = false;
    b.textContent = 'Apply facts and continue';
    b.title = 'Send your explicit corrections with the continue signal';
    return;
  }
  b.hidden =
    !a ||
    !v.trim() ||
    v.length > 120 ||
    !!$('signal').value ||
    !!Object.keys(patch()).length;
  if (b.hidden) return;
  const action =
    a.mode === 'start'
      ? 'Start booking · '
      : a.mode === 'resume'
        ? 'Resume · '
        : '';
  b.textContent =
    action +
    'Use ' +
    ($('text').value.trim() ? 'reply' : 'last note') +
    ' as ' +
    a.field;
  b.title =
    'Use the full text as ' + a.field + ' with the ' + a.signal + ' signal';
}

let session,
  token,
  working = false,
  timer;
const area = $('details');
function put(parent, tag, value = '', cls = '') {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = value;
  parent.append(n);
  return n;
}
function icon(parent, name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#' + name);
  svg.append(use);
  parent.append(svg);
}
function note(message) {
  if ($('dialog').open) {
    $('dialogNotice').textContent = message;
    return;
  }
  clearTimeout(timer);
  $('notice').textContent = message;
  $('notice').hidden = false;
  timer = setTimeout(() => ($('notice').hidden = true), 5200);
}
const safe =
  (fn) =>
  async (...args) => {
    if (working) return;
    working = true;
    try {
      await fn(...args);
    } catch (error) {
      note(error.message);
    } finally {
      working = false;
    }
  };
function bind(id, fn) {
  $(id).onclick = safe(fn);
}
async function request(q) {
  if (offline) return memory(structuredClone(q));
  if (!token) {
    const key = await fetch('/api/key', {
      headers: { 'x-dora-client': 'talk' },
    });
    if (!key.ok) throw Error('Cannot connect to the local daemon.');
    token = (await key.json()).token;
  }
  let response;
  try {
    response = await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-dora-key': token },
      body: JSON.stringify(q),
    });
  } catch {
    throw Error('Daemon unavailable. Start it and refresh this page.');
  }
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
}
const ask = (op, props = {}) =>
  request({ op, id: session.id, revision: session.revision, ...props });
function download(label, file) {
  const u = URL.createObjectURL(
    new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }),
  );
  const link = put(document.body, 'a');
  link.href = u;
  link.download =
    'DORA-' + label + '-' + (file.packetId || session.id).slice(0, 8) + '.json';
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
}
const friendly = {
  style: 'Stylist preference',
  open: 'Opening',
  notready: 'Not ready',
  recovery_requested: 'Recovery requested',
  time: 'Timing',
  verify: 'Verification',
  booked: 'Appointment report',
  used: 'Marked used',
  replace: 'New wording',
  end: 'End chat',
};
const title = (s) =>
  friendly[s] ?? (s ? s[0].toUpperCase() + s.slice(1) : 'Silence');
function clear() {
  for (const id of ['text', 'service', 'stylist', 'availability', 'signal'])
    $(id).value = '';
  $('facts').hidden = true;
  $('text').style.height = '';
  preview();
}
const fields = ['service', 'stylist', 'availability'];
function patch() {
  const data = {};
  for (const id of fields) {
    const v = $(id).value.trim();
    if (v) data[id] = v === '-' ? '' : v;
  }
  return data;
}
function preview() {
  showAnswer();
  const text = $('text').value,
    signal = $('signal').value || literal(text);
  const changes = Object.keys(patch()).length;
  const last = session?.rows.at(-1);
  const recall =
    !text.trim() &&
    last?.signal === 'unknown' &&
    last.input.kind === 'text' &&
    last.input.text.trim();
  const choosing =
    !$('signal').value &&
    !changes &&
    (recall ||
      (text.trim() &&
        signal === 'unknown' &&
        text.trim().toLowerCase() !== 'unknown'));
  $('choices').hidden = !choosing;
  $('guide').textContent = choosing
    ? recall
      ? 'Choose a topic for the saved reply. No need to retype it.'
      : 'Choose a topic to send with your reply, or press Enter to save a note.'
    : !text && !$('signal').value
      ? $('autoUse').checked
        ? 'Type a reply to see topics. Sending it marks the previous line used.'
        : 'Manual delivery · Mark used when you speak a line.'
      : signal === 'unknown'
        ? 'Save a note without assuming intent.'
        : 'Sending “' + signal + '” · Guest words remain a note.';
  $('factButton').textContent = changes
    ? 'Facts (' + changes + ')'
    : $('facts').hidden
      ? '+ Facts'
      : 'Hide facts';
  $('send').disabled = !text.trim() && !$('signal').value && !changes;
}
function deliveryControls() {
  const last = session.rows.at(-1);
  const finish = ['close', 'voicemail'].includes(last.objective);
  $('used').hidden =
    session.phase !== 'active' || ($('autoUse').checked && !finish);
  $('used').textContent = finish ? 'Deliver and close' : 'Mark used';
  if (finish && !$('text').value.trim())
    $('guide').textContent =
      'Deliver and close to finish, or send a new guest reply to interrupt the ending.';
}
function render() {
  const s = session;
  memoryBar(s);
  $('travel').hidden = s.storage !== 'nedb';
  $('hello').hidden = s.count > 0;
  $('mode').textContent =
    (offline ? 'Offline file' : s.storage === 'nedb' ? 'NEDB' : 'Local API') +
    ' · DORA ' +
    s.build.engine;
  $('caption').textContent =
    (offline
      ? s.storage === 'tab'
        ? 'Kept in this tab. Export before closing.'
        : 'Export before refreshing.'
      : 'Saved locally on this device.') +
    '  ·  Simulation only. Use fictional data.';
  const log = $('messages');
  log.replaceChildren();
  for (const [i, r] of s.rows.entries()) {
    const next = s.rows[i + 1];
    if (r.input.kind === 'used' && next?.input.kind === 'text') continue;
    if (r.input.kind === 'text') {
      const guest = put(log, 'div', '', 'guest');
      put(guest, 'div', r.input.text || 'Observation', 'copy');
      const facts = Object.entries(r.patch).map(
        ([k, v]) => title(k) + ' · ' + (v || 'cleared'),
      );
      put(
        guest,
        'small',
        [[r.signal].flat().join(' + '), ...facts].join('   /   '),
      );
    } else if (r.input.kind !== 'opening')
      put(log, 'small', title(r.input.kind), 'divider');
    if (r.text) {
      const row = put(log, 'div', '', 'message');
      icon(put(row, 'div', '', 'avatar'), 'eye');
      const body = put(row, 'div', '', 'grow');
      const label = put(body, 'div', 'DORA', 'speaker');
      put(label, 'span', title(r.objective));
      if (next?.input.kind === 'used')
        put(label, 'span', '✓ Used', 'delivered');
      put(body, 'div', r.text, 'copy');
    } else if (r.signal === 'unknown') {
      if (!next && r.input.text.trim())
        put(log, 'p', 'Reply saved. Which topic fits?', 'pause');
      else if (!next)
        put(log, 'p', 'Waiting for another observation.', 'pause');
    } else if (!['end', 'used', 'suspend', 'discard'].includes(r.input.kind)) {
      put(log, 'p', 'No suggestion. ' + r.reason, 'pause');
    }
  }
  const closed = s.phase === 'closed';
  $('end').disabled = closed;
  $('composer').hidden = $('actions').hidden = closed;
  $('closed').hidden = !closed;
  $('replace').hidden = s.phase !== 'active';
  deliveryControls();
  $('resume').hidden = !s.canResume;
  $('suspend').hidden = !s.canSuspend;
  $('discard').hidden = !s.canDiscard;
  $('tally').textContent =
    s.engineRevision +
    (s.engineRevision === 1 ? ' event' : ' events') +
    '  ·  ' +
    title(s.phase);
  requestAnimationFrame(() => {
    $('scroll').scrollTop = $('scroll').scrollHeight;
  });
}
async function list(items) {
  const data = items || (await request({ op: 'list' }));
  const w = $('threads');
  w.replaceChildren();
  for (const item of data) {
    const b = put(w, 'button', '', item.id === session.id ? 'active' : '');
    icon(b, 'chat');
    put(b, 'span', item.title, 'trim');
    b.disabled = !!item.unavailable;
    b.title =
      item.title +
      ' · ' +
      (item.updated ? new Date(item.updated).toLocaleString() : '');
    b.onclick = safe(() => switchTo({ op: 'read', id: item.id }));
  }
}
async function switchTo(q) {
  const loaded = await request(q);
  rememberDraft();
  session = loaded;
  selection(session.id);
  document.body.classList.remove('menu');
  $('dialog').close();
  clear();
  render();
  restoreDraft();
  await list();
}
async function act(input, guestReply = false) {
  session = await ask(guestReply && $('autoUse').checked ? 'reply' : 'act', {
    input,
  });
  clear();
  render();
  await list();
  if (innerWidth > 850 && session.phase !== 'closed') $('text').focus();
}
function send() {
  if ($('send').disabled || session.phase === 'closed') return;
  const text = $('text').value;
  return act(
    {
      kind: 'text',
      text,
      signal: $('signal').value || literal(text),
      patch: patch(),
    },
    Boolean(text.trim() || $('signal').value),
  );
}
const select = $('signal');
select.add(new Option('Literal input', ''));
for (const sig of signals) select.add(new Option(title(sig), sig));
for (const id of ['signal', 'text', ...fields]) $(id).oninput = preview;
select.onchange = preview;
const deliveryKey = selectionKey + '.delivery';
try {
  $('autoUse').checked = sessionStorage.getItem(deliveryKey) !== 'manual';
} catch {
  /* Tab storage is optional. */
}
$('autoUse').onchange = () => {
  try {
    sessionStorage.setItem(
      deliveryKey,
      $('autoUse').checked ? 'auto' : 'manual',
    );
  } catch {
    /* Keep the in-page setting. */
  }
  preview();
  deliveryControls();
};
for (const button of $('choices').querySelectorAll('button')) {
  button.onclick = safe(() => {
    if ($('choices').hidden) return;
    const text = $('text').value;
    return act(
      { kind: 'text', text, signal: button.dataset.signal },
      Boolean(text.trim()),
    );
  });
}
$('text').oninput = () => {
  const el = $('text');
  el.style.height = 'auto';
  el.style.height = el.scrollHeight + 'px';
  preview();
};
$('text').onkeydown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    safe(send)();
  }
};
bind('send', send);
bind('answer', () =>
  Object.keys(patch()).length
    ? act({ kind: 'text', signal: 'continue', text: '', patch: patch() })
    : act(
        {
          kind: 'answer',
          field: session.memory.answer.field,
          ...($('text').value.trim()
            ? { text: answerValue() }
            : { fromTurn: session.memory.lastNote.turn }),
        },
        Boolean($('text').value.trim()),
      ),
);
bind('factButton', () => {
  $('facts').hidden = !$('facts').hidden;
  preview();
});
bind('menu', () => document.body.classList.toggle('menu'));
bind('shade', () => document.body.classList.remove('menu'));
for (const id of ['new', 'again']) bind(id, () => switchTo({ op: 'new' }));
for (const kind of ['replace', 'used', 'suspend', 'resume', 'discard', 'end'])
  bind(kind, () => {
    if (
      kind === 'end' &&
      !confirm('End this simulation? Its history will stay available.')
    )
      return;
    return act({ kind });
  });
function modal(title) {
  document.body.classList.remove('menu');
  area.replaceChildren();
  $('dialogTitle').textContent = title;
  $('dialogNotice').textContent = '';
  if (!$('dialog').open) $('dialog').showModal();
}
bind('dismiss', () => $('dialog').close());
bind('inspect', () => {
  modal('Decision history');
  put(
    area,
    'p',
    'The operator supplies the observation. DORA selects the objective and wording. Each entry shows the evidence available at that turn.',
  );
  session.rows
    .slice()
    .reverse()
    .forEach((r, i) => {
      const d = put(area, 'details');
      d.open = i === 0;
      put(d, 'summary', 'Event ' + r.revision + ' · ' + title(r.objective));
      put(d, 'p', r.reason);
      put(
        d,
        'pre',
        JSON.stringify(
          {
            action: r.input.kind,
            observations: r.normalized,
            changed: r.patch,
            context: r.context,
            appointmentReported: r.reported,
            suspended: r.suspended,
            queue: r.queue,
            phase: r.phase,
          },
          null,
          2,
        ),
      );
    });
});
function fileButton(block, text, fn) {
  const b = put(block, 'button', text, 'outline');
  b.onclick = safe(fn);
  return b;
}
async function saveSession() {
  const file = await ask('save');
  download('session', file);
  note('Replay checked. Keep the downloaded session private.');
}
function choose(kind) {
  $('file').dataset.kind = kind;
  $('file').value = '';
  $('file').click();
}
function review() {
  modal('Evaluate this chat');
  put(
    area,
    'p',
    'DII remains unscored. A teacher can review a snapshot of this conversation without seeing the engine trace.',
  );
  put(area, 'h3', '1   ·   Create a teacher packet');
  put(
    area,
    'p',
    'Guest notes and facts are visible to the reviewer. Use fictional details. Share only the teacher file.',
  );
  const a = put(area, 'div', '', 'dialogButtons');
  fileButton(a, 'Export for teacher', async () => {
    const packet = await ask('teacher');
    download('teacher', packet);
    session = await ask('read');
    render();
    preview();
    note('Teacher packet created. Export your private session next.');
  }).disabled = !session.count;
  fileButton(a, 'Export private session', saveSession);
  put(area, 'h3', '2   ·   Bring the review back');
  put(
    area,
    'p',
    'Open the same conversation or its private session file. Load the returned teacher JSON here. Each grade stays linked to the event it reviewed.',
  );
  const b = put(area, 'div', '', 'dialogButtons');
  fileButton(b, 'Load graded JSON', () => choose('grade'));
  fileButton(b, 'Open session file', () => choose('open'));
  for (const g of session.reviews) {
    put(
      area,
      'h3',
      g.reviewer + ' · Event ' + g.turn + (g.critical ? ' · Critical' : ''),
    );
    put(area, 'p', g.feedback);
    put(
      area,
      'small',
      Object.entries(g.ratings)
        .map(([key, value]) => title(key) + ' ' + value)
        .join('  ·  '),
    );
  }
  put(area, 'h3', 'Replay in the evaluation lab');
  put(
    area,
    'p',
    'Export an unscored plan to replay the actions with the lab’s default wording and seed. The private session retains the exact original wording.',
  );
  fileButton(area, 'Export lab plan', async () =>
    download('plan', await ask('plan')),
  ).disabled = !session.count;
}
for (const id of ['review', 'evaluate']) bind(id, review);
bind('openSession', () => choose('open'));
bind('data', saveSession);
$('file').onchange = safe(async () => {
  const file = $('file').files[0];
  if (!file) return;
  if (file.size > 10 * 1024 * 1024)
    throw Error('Choose a JSON file smaller than 10 MB.');
  const contents = JSON.parse(await file.text());
  if ($('file').dataset.kind === 'open')
    return switchTo({ op: 'open', file: contents });
  session = await ask('grade', { file: contents });
  review();
  note('Review linked. Save a new private export to keep a copy.');
});
if (offline)
  addEventListener('beforeunload', (e) => {
    if (session?.count) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
safe(async () => {
  const available = (await request({ op: 'list' })).filter(
    (x) => !x.unavailable,
  );
  const selected = selection();
  const first = available.find((x) => x.id === selected) ?? available[0];
  await switchTo(first ? { op: 'read', id: first.id } : { op: 'new' });
})();
function localInstant(d) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, -1);
}
bind('travel', async () => {
  const checkpoints = await ask('checkpoints');
  modal('Time travel');
  const panel = put(area, 'div', '', 'timeline');
  if (!checkpoints.length) {
    put(
      panel,
      'p',
      'This conversation predates NEDB. Save its current state as the first checkpoint. The original JSON stays in place.',
    );
    fileButton(panel, 'Start history here', async () => {
      session = await ask('checkpoint');
      render();
      $('dialog').close();
      note('First checkpoint saved. Open Time travel to explore it.');
    });
    return;
  }
  if (checkpoints[0].sequence !== session.head) {
    put(
      panel,
      'p',
      'A newer checkpoint exists. Reopen this conversation to see it.',
    );
    fileButton(panel, 'Reopen chat', () =>
      switchTo({ op: 'read', id: session.id }),
    );
    return;
  }
  put(
    panel,
    'p',
    'Preview this thread at a specific instant or choose a checkpoint. Browsing leaves the live conversation untouched.',
  );
  const label = put(panel, 'label', 'Saved checkpoints · newest first');
  const choices = put(label, 'select');
  for (const c of checkpoints) {
    const name = c.transition?.sequence
      ? title(c.action) + ' from #' + c.transition.sequence
      : title(c.action);
    choices.add(
      new Option(
        '#' +
          c.sequence +
          '   ·   ' +
          new Date(c.updated).toLocaleString() +
          '   ·   ' +
          name +
          (c.note ? '   ·   ' + c.note.slice(0, 40) : ''),
        c.sequence,
      ),
    );
  }
  const search = put(panel, 'div', '', 'instant');
  const date = put(
    put(
      search,
      'label',
      'Local date and time · ' +
        Intl.DateTimeFormat().resolvedOptions().timeZone,
    ),
    'input',
  );
  date.type = 'datetime-local';
  date.step = '0.001';
  date.value = localInstant(new Date());
  const result = put(panel, 'div');
  result.setAttribute('aria-live', 'polite');
  function reset() {
    $('dialogNotice').textContent = '';
    result.replaceChildren();
  }
  date.oninput = () => {
    reset();
    choices.selectedIndex = -1;
  };
  fileButton(search, 'Find as of', async () => {
    reset();
    choices.selectedIndex = -1;
    const d = new Date(date.value);
    if (!Number.isFinite(d.getTime()) || !date.validity.valid)
      throw Error('Enter a complete date and time.');
    const when = d.toISOString();
    const hit = await ask('atTime', { when });
    if (!hit) {
      put(
        result,
        'p',
        'No checkpoint for this conversation at or before ' + when + '.',
      );
      return;
    }
    choices.value = hit.sequence;
    show(
      hit.sequence,
      hit.file,
      when +
        ' · ' +
        (hit.clock === 'nedb-write'
          ? 'NEDB write time'
          : 'Session save time · NEDB time index deferred'),
    );
  });
  function show(seq, f, clock) {
    reset();
    const steps = f.trace.steps;
    const last = steps.at(-1);
    const current = seq === session.head;
    put(
      result,
      'h3',
      (current ? 'Present' : 'Preview') +
        '  ·  #' +
        seq +
        '  ·  ' +
        last.revision +
        ' events  ·  ' +
        title(last.phase),
    );
    put(result, 'small', (clock ? clock + ' • ' : '') + 'Saved ' + f.updated);
    const context = fields
      .filter((k) => last.context[k])
      .map((k) => title(k) + ' · ' + last.context[k]);
    if (last.reportRevision != null)
      context.push('Appointment reported · Unverified');
    if (last.suspended.length)
      context.push('Paused · ' + last.suspended.map(title).join(' → '));
    if (context.length) put(result, 'small', context.join('   /   '));
    const past = put(result, 'div', '', 'past');
    past.tabIndex = 0;
    for (const [i, step] of steps.entries()) {
      const input = f.history[i - 1];
      if (input) {
        put(
          past,
          'strong',
          i +
            '   ·   ' +
            (input.kind === 'text'
              ? (input.text ? 'Guest' : 'Observation') +
                '  /  ' +
                [input.signal].flat().join(' + ')
              : title(input.kind)),
        );
        if (input.text) put(past, 'p', input.text);
        if (input.patch)
          for (const [k, v] of Object.entries(input.patch))
            put(past, 'small', title(k) + ' · ' + (v || 'Cleared'));
      }
      if (step.suggestion) {
        put(past, 'strong', 'DORA   ·   ' + title(step.suggestion.objective));
        put(past, 'p', step.suggestion.text);
      } else if (input?.kind !== 'used')
        put(past, 'p', 'No suggestion · ' + title(step.phase));
    }
    past.scrollTop = past.scrollHeight;
    put(
      result,
      'p',
      'Branch creates a separate chat. Roll back adds a new version to this thread. Every later checkpoint stays available.',
    );
    const actions = put(result, 'div', '', 'dialogButtons');
    const move = async (op) => {
      if (
        op === 'rollback' &&
        !confirm(
          'Make #' +
            seq +
            ' current? You can return to #' +
            session.head +
            ' at any time.',
        )
      )
        return;
      await switchTo({
        op,
        id: session.id,
        revision: session.revision,
        head: session.head,
        sequence: seq,
      });
      note(
        op === 'fork'
          ? 'New chat branched from #' + seq + '.'
          : 'Restored #' +
              seq +
              ' as #' +
              session.head +
              '. All versions retained.',
      );
    };
    fileButton(actions, 'Branch here', () => move('fork')).classList.add(
      'highlight',
    );
    fileButton(actions, 'Roll back', () => move('rollback')).disabled = current;
    fileButton(actions, 'Return to present', () => $('dialog').close());
    if (current && f.transition?.kind === 'rollback')
      fileButton(
        result,
        'Preview before rollback · #' + f.transition.previous,
        () => previewVersion(f.transition.previous),
      );
  }
  async function previewVersion(sequence) {
    reset();
    choices.value = sequence;
    const file = await ask('asOf', { sequence });
    show(sequence, file, 'Exact NEDB sequence');
  }
  choices.onchange = safe(() => previewVersion(choices.value));
  await previewVersion(session.head);
});
