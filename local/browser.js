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
const memory = offline ? createHost() : null;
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
  const text = $('text').value,
    signal = $('signal').value || literal(text);
  const changes = Object.keys(patch()).length;
  $('guide').textContent =
    !text && !$('signal').value
      ? 'Choose the observation yourself, or type a signal like “ready”.'
      : signal === 'unknown'
        ? 'Unknown · No intent assumed. Choose a signal to guide DORA.'
        : 'Sending “' + signal + '” · Guest words remain a note.';
  $('factButton').textContent = changes
    ? 'Facts (' + changes + ')'
    : $('facts').hidden
      ? '+ Facts'
      : 'Hide facts';
  $('send').disabled = !text.trim() && !$('signal').value && !changes;
}
function render() {
  const s = session;
  $('hello').hidden = s.count > 0;
  $('mode').textContent =
    (offline ? 'Offline file' : 'Local API') + ' · DORA ' + s.build.engine;
  $('caption').textContent =
    (offline
      ? 'This tab only. Export before closing.'
      : 'Saved locally on this device.') +
    '  ·  Simulation only. Use fictional data.';
  const log = $('messages');
  log.replaceChildren();
  for (const r of s.rows) {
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
      put(body, 'div', r.text, 'copy');
    } else if (!['end', 'used', 'suspend', 'discard'].includes(r.input.kind)) {
      put(log, 'p', 'No suggestion. ' + r.reason, 'pause');
    }
  }
  const closed = s.phase === 'closed';
  $('end').disabled = closed;
  $('composer').hidden = $('actions').hidden = closed;
  $('closed').hidden = !closed;
  $('replace').hidden = $('used').hidden = s.phase !== 'active';
  $('resume').hidden = !s.canResume;
  $('suspend').hidden = !s.canSuspend;
  $('discard').hidden = !s.canDiscard;
  $('tally').textContent = s.revision + ' events  ·  ' + title(s.phase);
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
  session = loaded;
  document.body.classList.remove('menu');
  $('dialog').close();
  clear();
  render();
  await list();
}
async function act(input) {
  session = await ask('act', { input });
  clear();
  render();
  await list();
  if (innerWidth > 850 && session.phase !== 'closed') $('text').focus();
}
function send() {
  if ($('send').disabled || session.phase === 'closed') return;
  const text = $('text').value;
  return act({
    kind: 'text',
    text,
    signal: $('signal').value || literal(text),
    patch: patch(),
  });
}
const select = $('signal');
select.add(new Option('Literal input', ''));
for (const sig of signals) select.add(new Option(title(sig), sig));
for (const id of ['signal', 'text', ...fields]) $(id).oninput = preview;
select.onchange = preview;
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
  const first = (await request({ op: 'list' })).find((x) => !x.unavailable);
  await switchTo(first ? { op: 'read', id: first.id } : { op: 'new' });
})();
