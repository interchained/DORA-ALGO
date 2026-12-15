import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { mkdtempSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { render } from './render.mjs';
import { Script } from 'node:vm';
test('both browser scripts compile and the offline file forbids connections', () => {
  for (const offline of [true, false]) {
    const html = render(offline);
    assert.match(html, /Welcome, /);
    assert.ok(
      html.includes(offline ? "connect-src 'none'" : "connect-src 'self'"),
    );
    const script = html.split('<script>')[1].split('</script>')[0];
    new Script(script);
    assert.equal(script.includes('function createSession('), offline);
  }
});
test(
  'local API rejects foreign origins and preserves a session across a process restart',
  { timeout: 25000 },
  async (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'dora-local-'));
    const probe = createServer().listen(0, '127.0.0.1');
    await once(probe, 'listening');
    const port = probe.address().port;
    await new Promise((r) => probe.close(r));
    const url = 'http://127.0.0.1:' + port;
    let child, key;
    t.after(() => {
      if (child?.exitCode === null) child.kill();
      rmSync(dir, { recursive: true, force: true });
    });
    async function launch() {
      child = spawn(
        process.execPath,
        [fileURLToPath(new URL('dora.mjs', import.meta.url)), 'serve'],
        { env: { ...process.env, DORA_HOME: dir, DORA_PORT: String(port) } },
      );
      await Promise.race([
        once(child.stdout, 'data'),
        once(child, 'exit').then(() => {
          throw Error('Server exited early');
        }),
      ]);
      key = (
        await (
          await fetch(url + '/api/key', {
            headers: { 'x-dora-client': 'talk' },
          })
        ).json()
      ).token;
      assert.ok(key);
    }
    const post = (q, headers = {}) =>
      fetch(url + '/api', {
        method: 'POST',
        headers: {
          'x-dora-key': key,
          'content-type': 'application/json',
          ...headers,
        },
        body: JSON.stringify(q),
      });
    const ok = async (q) => {
      const r = await post(q);
      assert.equal(r.status, 200);
      return r.json();
    };
    async function shutdown() {
      const closed = once(child, 'exit');
      await ok({ op: 'stop' });
      await closed;
    }
    await launch();
    assert.equal(await (await fetch(url)).text(), render(false));
    assert.equal(
      (await post({ op: 'new' }, { origin: 'https://example.org' })).status,
      403,
    );
    assert.equal(
      (await post({ op: 'new' }, { 'x-dora-key': 'invalid' })).status,
      403,
    );
    const a = await ok({ op: 'new' });
    const q = {
      op: 'act',
      id: a.id,
      revision: a.revision,
      input: { kind: 'replace' },
    };
    const b = await ok(q);
    assert.equal((await post(q)).status, 400);
    await shutdown();
    await launch();
    assert.deepEqual(await ok({ op: 'read', id: a.id }), b);
    assert.equal((await ok({ op: 'list' })).length, 1);
    const file = await ok({ op: 'save', id: b.id, revision: b.revision });
    assert.equal(file.events[0].type, 'replace');
    await ok({ ...q, revision: b.revision, input: { kind: 'end' } });
    await shutdown();
  },
);
