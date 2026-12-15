import { createRequire } from 'node:module';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { summary } from '../session.mjs';
import { diskStore, rootFor } from '../storage.mjs';
const binding = new URL(
  './node_modules/nedb-engine/package.json',
  import.meta.url,
);
export const installed = () => existsSync(binding);
const collection = 'dora_threads';
const validId = (id) => typeof id === 'string' && /^[0-9a-f-]{36}$/.test(id);
function parse(raw, id) {
  const v = JSON.parse(raw);
  if (
    !v ||
    v._id !== id ||
    !Number.isSafeInteger(v._seq) ||
    v._seq < 1 ||
    typeof v.payload !== 'string'
  )
    throw Error('Invalid NEDB session document.');
  return v;
}

// Bind the port before opening the single-writer store. The file history stays
// in place. Opening the first NEDB session on an old installation is additive.
export function selectStore(port) {
  const dir = rootFor(port);
  const root = join(dir, '..', 'nedb');
  const choice = process.env.DORA_STORAGE || 'auto';
  if (!['auto', 'json', 'nedb'].includes(choice))
    throw Error('DORA_STORAGE must be auto, json or nedb.');
  if (!installed() && (choice === 'nedb' || existsSync(root)))
    throw Error(
      'NEDB required. Run npm ci --prefix local/embedded --ignore-scripts and restart.',
    );
  if (choice === 'json' && existsSync(root))
    throw Error(
      'This data directory has NEDB history. Choose another DORA_HOME for JSON.',
    );
  const json = diskStore(dir);
  if (choice === 'json' || !installed()) return { ...json, kind: 'json' };
  // Set these in the embedded host before loading the native binding so
  // all launch paths (including Windows and a detached child) agree.
  process.env.NEDB_PORTAL_READS ??= '1';
  process.env.NITRO_NEDB_HYDRATION ??= 'true';
  process.env.NEDB_FAST_FSYNC ??= '1';
  const settings = {
    NEDB_PORTAL_READS: process.env.NEDB_PORTAL_READS,
    NITRO_NEDB_HYDRATION: process.env.NITRO_NEDB_HYDRATION,
    NEDB_FAST_FSYNC: process.env.NEDB_FAST_FSYNC,
  };
  const { NedbCore } = createRequire(import.meta.url)('nedb-engine');
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const db = NedbCore.open(root);
  if (!db.verify()) throw Error('NEDB verification failed. Store preserved.');
  const cached = new Map();
  for (const raw of db.query('FROM ' + collection)) {
    const id = JSON.parse(raw)._id;
    if (!validId(id)) throw Error('Invalid NEDB session key.');
    const row = parse(raw, id);
    const data = JSON.parse(row.payload);
    cached.set(id, { ...summary(id, data), sequence: String(row._seq) });
  }
  const earlier = new Map(
    json
      .list()
      .filter((i) => !cached.has(i.id))
      .map((i) => [i.id, i]),
  );
  let failed = false;
  function check() {
    if (failed)
      throw Error(
        'NEDB write failed. Restart and verify the existing records.',
      );
  }
  // A warm reopen may defer NEDB's native write-time index. getAsOf
  // remains available. Walk just this thread, newest sequence first.
  function* versions(id) {
    check();
    if (!validId(id)) throw Error('Invalid thread ID.');
    let seq = cached.get(id)?.sequence;
    while (seq) {
      const r = parse(db.getAsOf(collection, id, BigInt(seq)), id);
      if (
        String(r._seq) !== seq ||
        (r.previous !== null && !(BigInt(r.previous) < BigInt(seq)))
      )
        throw Error('Invalid checkpoint chain.');
      yield { sequence: seq, file: JSON.parse(r.payload) };
      seq = r.previous;
    }
  }
  return {
    kind: 'nedb',
    settings,
    sequence(id) {
      check();
      return cached.get(id)?.sequence ?? null;
    },
    list() {
      check();
      return [...cached.values(), ...earlier.values()];
    },
    read(id) {
      check();
      if (!validId(id)) throw Error('Invalid thread ID.');
      if (earlier.has(id)) return json.read(id);
      return JSON.parse(parse(db.get(collection, id), id).payload);
    },
    write(id, file) {
      check();
      if (!validId(id)) throw Error('Invalid thread ID.');
      const payload = JSON.stringify(file);
      try {
        // Record the sequence of this document, never the database's next sequence.
        const row = parse(
          db.put(
            collection,
            id,
            JSON.stringify({
              payload,
              previous: cached.get(id)?.sequence || null,
            }),
          ),
          id,
        );
        db.flush();
        if (row.payload !== payload) throw Error('Stored payload mismatch.');
        cached.set(id, { ...summary(id, file), sequence: String(row._seq) });
        earlier.delete(id);
      } catch (e) {
        failed = true;
        throw e;
      }
    },
    checkpoints(id) {
      const rows = [];
      for (const { sequence: seq, file: f } of versions(id)) {
        rows.push({
          sequence: seq,
          revision: f.events.length,
          updated: f.updated,
          transition: f.transition ?? null,
          action: f.transition?.kind || f.events.at(-1)?.type || 'opening',
          note: f.history.at(-1)?.text?.slice(0, 100) || '',
          objective: f.trace.steps.at(-1).suggestion?.objective ?? null,
        });
      }
      return rows;
    },
    atTime(id, when) {
      check();
      if (
        !validId(id) ||
        typeof when !== 'string' ||
        when.length !== 24 ||
        !Number.isFinite(Date.parse(when)) ||
        new Date(when).toISOString() !== when
      )
        throw Error('Choose a valid UTC instant with milliseconds.');
      // Use the native transaction clock. No timestamp is inferred from guest text.
      let hits;
      try {
        hits = db.query(
          'FROM ' +
            collection +
            ' AS OF "' +
            when +
            '" WHERE _id = "' +
            id +
            '"',
        );
      } catch (e) {
        if (/no writes at or before/i.test(e.message)) return null;
        if (/write-time index is not ready/i.test(e.message)) {
          for (const version of versions(id)) {
            if (Date.parse(version.file.updated) <= Date.parse(when))
              return { ...version, clock: 'session-save' };
          }
          return null;
        }
        throw e;
      }
      if (!hits.length) return null;
      if (hits.length !== 1) throw Error('Ambiguous point in time.');
      const row = parse(hits[0], id);
      return {
        sequence: String(row._seq),
        file: JSON.parse(row.payload),
        clock: 'nedb-write',
      };
    },
    at(id, sequence) {
      check();
      if (
        !validId(id) ||
        typeof sequence !== 'string' ||
        !/^\d{1,16}$/.test(sequence)
      )
        throw Error('Invalid sequence.');
      const row = parse(db.getAsOf(collection, id, BigInt(sequence)), id);
      if (String(row._seq) !== sequence)
        throw Error('No exact checkpoint for that thread.');
      return JSON.parse(row.payload);
    },
  };
}
