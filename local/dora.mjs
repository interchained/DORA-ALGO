import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { createInterface } from 'node:readline/promises';
import { createHost, build } from './session.mjs';
import { selectStore } from './embedded/store.mjs';
import { render } from './render.mjs';

const port = Number(process.env.DORA_PORT || 43117);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw Error('Set DORA_PORT between 1024 and 65535.');
const addr = '127.0.0.1:' + port,
  url = 'http://' + addr;
const name = 'dora.local.v1';
const cmd = process.argv[2] || 'serve';
const identity = { name, build, hostVersion: '1.2.1' };
const maxBytes = 12 * 1024 * 1024;

function serve() {
  let host;
  const token = randomUUID(),
    page = render(false);
  const server = createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; img-src data:",
    );
    const reply = (code, payload) => {
      res.statusCode = code;
      res.end(JSON.stringify(payload));
    };
    const h = req.headers;
    if (
      h.host !== addr ||
      (h.origin && h.origin !== url) ||
      (h['sec-fetch-site'] &&
        !['none', 'same-origin'].includes(h['sec-fetch-site']))
    )
      return reply(403, { error: 'Local requests only.' });
    if (req.method === 'GET') {
      if (req.url === '/') {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.end(page);
      }
      if (req.url === '/health') return reply(200, identity);
      if (req.url === '/api/key' && h['x-dora-client'] === 'talk')
        return reply(200, { token });
      return reply(404, { error: 'Unknown path.' });
    }
    if (req.method !== 'POST' || req.url !== '/api')
      return reply(404, { error: 'Unknown path.' });
    if (h['x-dora-key'] !== token || h['content-type'] !== 'application/json')
      return reply(403, { error: 'Restart or reload your local client.' });
    if (Number(h['content-length'] || 0) > maxBytes)
      return reply(413, { error: 'File is too large.' });
    try {
      let size = 0;
      const data = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size > maxBytes) return reply(413, { error: 'File is too large.' });
        data.push(chunk);
      }
      const q = JSON.parse(Buffer.concat(data).toString('utf8'));
      if (q.op === 'stop') {
        reply(200, { stopped: true });
        server.close();
        return;
      }
      return reply(200, host(q));
    } catch (e) {
      reply(400, {
        error: e instanceof SyntaxError ? 'Invalid JSON.' : e.message,
      });
    }
  });
  server.requestTimeout = 15000;
  server.on('error', (e) => {
    console.error(
      e.code === 'EADDRINUSE'
        ? 'Port already in use. Check status or set DORA_PORT.'
        : e.message,
    );
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => {
    try {
      const store = selectStore(port);
      host = createHost(store);
      identity.storage = store.kind;
      if (store.settings) identity.nedb = store.settings;
    } catch (error) {
      console.error(error.message);
      server.close();
      process.exitCode = 1;
      return;
    }
    console.log(
      'DORA Talk running at ' + url + '\nCtrl+C stops this foreground process.',
    );
  });
}
async function get(path, options) {
  const r = await fetch(url + path, {
    signal: AbortSignal.timeout(3000),
    redirect: 'error',
    ...options,
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error || 'Local daemon error.');
  return data;
}
async function active() {
  try {
    const r = await get('/health');
    if (r.name !== name) return false;
    if (cmd === 'stop' || cmd === 'status') return true;
    return (
      r.hostVersion === identity.hostVersion &&
      JSON.stringify(r.build) === JSON.stringify(build) &&
      (!['nedb', 'json'].includes(process.env.DORA_STORAGE) ||
        r.storage === process.env.DORA_STORAGE)
    );
  } catch {
    return false;
  }
}
async function start() {
  if (!(await active())) {
    const child = spawn(
      process.execPath,
      [fileURLToPath(import.meta.url), 'serve'],
      {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      },
    );
    child.unref();
    for (let i = 0; i < 50; i++) {
      await sleep(100);
      if (await active()) return;
      if (child.exitCode !== null) break;
    }
    throw Error(
      'Could not start DORA. Run node local/dora.mjs serve to see the cause.',
    );
  }
}
async function client() {
  if (cmd === 'serve') return serve();
  if (!['start', 'stop', 'status', 'chat'].includes(cmd))
    throw Error('Choose start, serve, status, chat or stop.');
  if (cmd === 'start' || cmd === 'chat') await start();
  else if (!(await active())) {
    console.log('DORA Talk is not running at ' + url);
    return;
  }
  if (['status', 'start'].includes(cmd))
    return console.log(
      'DORA Talk running at ' +
        url +
        ' (' +
        (await get('/health')).storage +
        ')',
    );
  const { token } = await get('/api/key', {
    headers: { 'x-dora-client': 'talk' },
  });
  const request = (q) =>
    get('/api', {
      method: 'POST',
      headers: { 'x-dora-key': token, 'content-type': 'application/json' },
      body: JSON.stringify(q),
    });
  if (cmd === 'stop') {
    await request({ op: 'stop' });
    console.log('DORA Talk stopped.');
    return;
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  console.log(
    'DORA 1.1 | Simulation only. Sessions saved on this machine.\nAuto mark used is on. Use /manual or /auto to switch.\nEnter /warm Hello, /ready I want to book, /answer Cut, /memory, /threads, /open ID, /used, /replace, /why, /new, /end or /quit. Plain text defaults to unknown.',
  );
  let auto = true;
  let s = process.argv[3]
    ? await request({ op: 'read', id: process.argv[3] })
    : await request({ op: 'new' });
  const ask = (q) => request({ ...q, id: s.id, revision: s.revision });
  try {
    for (;;) {
      const row = s.rows.at(-1);
      console.log(row.text ? 'DORA  ' + row.text : 'Pause  ' + row.reason);
      if (s.memory.answer)
        console.log(
          '/answer sets ' +
            s.memory.answer.field +
            ' using ' +
            s.memory.answer.signal +
            '.',
        );
      if (s.phase === 'closed') break;
      let text = (await rl.question('You   ')).trim();
      if (text === '/quit') break;
      if (text === '/manual' || text === '/auto') {
        auto = text === '/auto';
        console.log('Auto mark used is ' + (auto ? 'on.' : 'off.'));
        continue;
      }
      if (text === '/memory') {
        console.log(s.id, s.head, s.memory);
        continue;
      }
      if (text === '/threads') {
        console.table(await request({ op: 'list' }));
        continue;
      }
      if (text === '/new') {
        s = await request({ op: 'new' });
        continue;
      }
      if (text === '/why') {
        console.log(row.reason, row.normalized, row.context);
        continue;
      }
      if (!text) continue;
      try {
        let input = { kind: 'text', text };
        if (text.startsWith('/')) {
          const [code, ...rest] = text.slice(1).split(' ');
          const body = rest.join(' ');
          if (code === 'open') {
            s = await request({ op: 'read', id: body });
            continue;
          }
          if (
            ['used', 'replace', 'suspend', 'resume', 'discard', 'end'].includes(
              code,
            )
          )
            input = { kind: code };
          else if (code === 'answer')
            input = {
              kind: 'answer',
              field: s.memory.answer?.field,
              text: body,
            };
          else if (code === 'observe') {
            const { signal, patch, text: note = '' } = JSON.parse(body);
            input = { kind: 'text', text: note, signal, patch };
          } else input = { kind: 'text', text: body, signal: code };
        }
        const reply =
          auto &&
          (input.kind === 'answer' ||
            (input.kind === 'text' && !text.startsWith('/observe ')));
        s = await ask({ op: reply ? 'reply' : 'act', input });
      } catch (e) {
        console.log(e.message);
      }
    }
  } finally {
    rl.close();
  }
}
client().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
