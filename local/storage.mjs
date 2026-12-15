import {
  mkdirSync,
  readdirSync,
  writeFileSync,
  readFileSync,
  renameSync,
  rmSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { summary } from './session.mjs';

export const rootFor = (port) =>
  join(
    resolve(process.env.DORA_HOME || join(homedir(), '.dora-talk')),
    String(port),
    'sessions',
  );
export function diskStore(root) {
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const pattern = /^[0-9a-f-]{36}$/;
  function path(id) {
    if (!pattern.test(id)) throw Error('Invalid session ID.');
    return join(root, id + '.json');
  }
  function read(id) {
    try {
      return JSON.parse(readFileSync(path(id), 'utf8'));
    } catch {
      throw Error(
        'Session unavailable or damaged. The original file has been preserved.',
      );
    }
  }
  return {
    read,
    write(id, file) {
      const dest = path(id);
      const tmp = dest + '.' + randomUUID() + '.tmp';
      try {
        writeFileSync(tmp, JSON.stringify(file), {
          mode: 0o600,
          flag: 'wx',
          flush: true,
        });
        renameSync(tmp, dest);
      } catch {
        rmSync(tmp, { force: true });
        throw Error(
          'Cannot save this turn. Check the local session directory and disk space.',
        );
      }
    },
    list() {
      return readdirSync(root)
        .filter((n) => n.endsWith('.json') && pattern.test(n.slice(0, -5)))
        .map((n) => {
          const id = n.slice(0, -5);
          try {
            const f = read(id);
            if (typeof f.updated !== 'string') throw Error();
            return summary(id, f);
          } catch {
            return {
              id,
              title: 'Unreadable session',
              updated: '',
              unavailable: true,
            };
          }
        });
    },
  };
}
