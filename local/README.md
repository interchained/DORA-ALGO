# DORA Talk · local chat hub and API

This optional application runs the unmodified DORA 1.1.0 reasoning module on your computer. The core has zero runtime dependencies. The optional embedded store lives in the Node host. There is no remote model, scheduler connection or live CRM. The guest conversation is simulated. Use fictional details. The built-in script bank contains salon identity and availability language for review. A line cannot prove the claim it makes.

## Windows quick start

1. Install Node.js 24 or 22. Check with `node --version`. Download the [source ZIP](https://github.com/interchained/DORA-ALGO/archive/refs/heads/main.zip) and extract it.
2. Double-click **Start DORA.cmd** in the extracted folder. It starts a background process and opens [the chat hub](http://127.0.0.1:43117/). Reopening the launcher reuses a matching running server.
3. Choose **New chat**. Type “I want a haircut”, select **Ready**, open **+ Facts**, enter **Cut** under Service and send. Expect a stylist question. **Replace** rotates that question. **Mark used** records simulated delivery only when you choose it.
4. Try **Timing** with Availability set to **Thursday**. Open **Inspect** to review the resulting facts, suspended intentions and objective. Use **End chat** to finish one conversation. Select a previous chat to review its history.
5. **DORA Terminal.cmd** opens a separate text session on the same API. **Stop DORA.cmd** stops the process. Closing a browser tab leaves the server running. Nothing registers for startup at login.

## Commands on any platform

From the repository root, use `node local/dora.mjs start`, `status`, `chat` or `stop`, substituting the last word. Use `node local/dora.mjs serve` in a terminal to see startup errors and stop with Ctrl+C. The Windows launchers select port 43117. For CLI use, the optional environment variable `DORA_PORT` sets a port between 1024 and 65535. Use the same value with each command. The basic JSON store works with Node alone.

A separate portable file can be built with `node local/render.mjs DORA-Talk.html`. It runs the engine in the browser. It uses tab storage when available and memory otherwise. Export before closing the tab. The standalone file cannot open NEDB or access the daemon.

## Thread memory

Try a short conversation with fictional details.

1. Enter **Cut** and choose **Start booking · Use reply as service**. This explicitly sends `ready` and the literal service. DORA asks about the stylist.
2. Choose **Mark used** if you actually spoke that line. Enter **the owner** and choose **Use reply as stylist**. DORA keeps those words. It has no roster to look up a name.
3. Switch to another chat and back. The draft stays with its thread while this page is open. Enter **Fridays** and choose **Use reply as availability**. The conversation can now reach the calendar check. There is no booking action.
4. Select the availability chip, enter **Tuesdays** and choose **Apply facts and continue**. **Inspect** shows where the fact changed. Use a single dash in a fact field to clear it.
5. To interrupt the conversation, choose **Price**, then **Mark used** and **Resume**. Follow the paused topics in reverse order. A refusal, reported appointment or closed session blocks the booking answer shortcut.

**Send** and Enter still use the displayed signal or the literal rules below. If a reply went in as an unknown note, choose **Use last note as** when offered. This adds an explicit observation without repeating the guest's words as a second utterance. For a full sentence use **+ Facts** to supply just the detail the guest confirmed. The answer shortcut applies the whole trimmed reply (up to 120 characters).

## Time travel with embedded NEDB

On Windows, stop an older daemon with **Stop DORA.cmd**, then launch **Start DORA with NEDB.cmd**. The first launch needs npm and network access for the pinned `nedb-engine@30.10.901030` package (BUSL-1.1). Native binaries come from the package. No separate database server, Python or Rust toolchain is required. For other platforms run these commands in the project root.

```sh
npm ci --prefix local/embedded --ignore-scripts --no-audit --no-fund
node local/dora.mjs start
```

Check for **NEDB** in the chat header. The daemon sets the following defaults before loading the native binding. Explicit process settings take precedence. Restart the daemon to change them. Check the actual values in `GET /health` under `nedb`.

```sh
export NEDB_PORTAL_READS=1
export NITRO_NEDB_HYDRATION=true
export NEDB_FAST_FSYNC=1
```

- Select a chat, then **Time travel** in the sidebar. An old JSON chat can be checkpointed with **Start history here**. Its original file stays in place. Historical write times begin with the first NEDB save. Previous per-turn timestamps cannot be reconstructed from a single JSON record.
- Select a checkpoint by sequence, or enter a local date and time and choose **Find as of**. The preview shows the exact version, timestamp, facts, suspended topics and transcript. The lookup uses the latest write at or before the requested instant. For same-millisecond writes and repeated local clock times, select the exact sequence.
- **Return to present** closes the preview without a write. **Branch here** creates a chat with its own ID and the same replay prefix. Grades and teacher packet references stay with the source.
- **Roll back** requires confirmation. It appends a new version to this thread. To undo, open **Time travel**, choose **Preview before rollback**, then **Roll back** again. Older and later checkpoints remain readable even if you continue the conversation. Stale tabs must reopen the thread before writing.

Time travel uses NEDB transaction history. A timestamp is unrelated to when a guest says an appointment happened. A restart test found that the native write-time index can remain deferred even with live hydration enabled. Talk uses native `AS OF` when available. On that specific deferred-index error it walks the thread's native `getAsOf` versions by descending sequence and compares recorded UTC save times. The preview labels the clock. A save time precedes the native write and can differ at a boundary. Use sequence for exact replay. No automatic repair, deletion or history rewrite runs.

The daemon keeps full unencrypted versions under `~/.dora-talk/43117/nedb/`. Each save stores a complete replay snapshot and flushes it. Versions consume disk space as history grows. Exporting a private session saves only the selected current conversation. To preserve **all** branches and versions, stop DORA and copy the entire port directory, including the JSON folder. A process-restart test does not establish sudden power-loss durability.

`DORA_STORAGE=auto` uses the embedded package when installed, otherwise JSON. Use `DORA_STORAGE=nedb` to require the package. An existing NEDB directory cannot silently fall back to JSON. For a separate JSON exercise, set `DORA_STORAGE=json` and choose a fresh `DORA_HOME`. Protect that directory. Do not share the files between running daemons.

## Operator authority

**Literal input** recognizes only a complete, case-insensitive signal ID such as `ready`, `price`, `booked` or `done`. Free text defaults to `unknown`. Choose a signal to attach it to the guest's words. A blank fact keeps its previous value. Type a single dash in a fact field to clear it. The host never guesses a name, converts a date into inventory, infers willingness from “yes” or verifies an appointment from prose. A typed `booked` is a report. This demo exposes no verified-booking action.

Use **Mark used** for a spoken line, **Suspend** to pause pending work and **Resume** after the interruption has cleared. A displayed suggestion alone never creates a delivery. A refusal and a hard stop are distinct signals. The host makes no calls, sends no messages and cannot schedule an appointment.

Terminal example, one line at a time

```text
/replace
/used
/observe {"text":"I would like a trim","signal":"ready","patch":{"service":"Trim"}}
/price How much?
/used
/resume
/why
/end
```

`/quit` leaves the terminal without closing the record. `/new` starts another. `/end` closes the active record. `/why` shows the latest state. Use `/threads` and `/open ID` to revisit a thread, or pass the ID after `node local/dora.mjs chat`. `/memory` shows the working context. `/answer Cut` explicitly assigns the reply to the displayed field. Use `/SIGNAL note` or `/observe` with explicit JSON. The actions `/used`, `/replace`, `/suspend`, `/resume` and `/discard` operate on the current decision.

## Local data and replay

The server listens only on IPv4 loopback. It is intended for one trusted user. Other processes on that computer may be able to access it. Do not expose the port through a tunnel or proxy. The client key checks local browser requests. It is not user authentication.

With JSON storage the server saves **plaintext** records after creation and each accepted change, outside the checkout at `~/.dora-talk/43117/sessions/` or `%USERPROFILE%\.dora-talk\43117\sessions\` on Windows. Set `DORA_HOME` to choose another base directory. Each port has its own directory. Protect these files and exports. Stop the daemon before moving or deleting a saved file. Restart after updating the code.

Each record includes the seed, initial context, pack, version, ordered engine events including every `replace` and token, operator notes, trace, packet references and attached reviews. To reproduce an engine run, pass `record.seed, record.initial, record.events, record.pack` to `replay` or `traceReplay` on the same engine build. Each load checks the reconstructed trace before continuing. A corrupt file is preserved. Validation checks consistency, not authorship. Keep build-specific backups. Sessions allow up to 150 accepted actions. Start a new chat for a longer trial.

Under **Evaluate**, export the teacher packet, then the private session. Share only the reviewed-for-privacy teacher JSON. After the reviewer returns a completed file, use **Load graded JSON** on the original session. Grades belong to the specific exported prefix. Export again after grading. The private session format is `dora.talk.v2`. To use the [evaluation lab](../DORA-Eval-Lab.html), choose **Export lab plan** and import it under **Import custom conversations**. Lab plans use the lab seed and wording. They are unscored. Teacher packets use the existing `dora.teacher.v1` schema. DII remains unscored.

## HTTP API

`GET /health` reports the build. Fetch `GET /api/key` with header `X-Dora-Client: talk` once per process. Send JSON to `POST /api` with `Content-Type: application/json` and `X-Dora-Key` set to the returned token. The server checks host, browser origin, revision and key. Use the numeric loopback address. Do not log request keys or session records.

Run this Node.js example as an ES module while the daemon is up.

```js
const url = 'http://127.0.0.1:43117'
const { token } = await (await fetch(url + '/api/key', {
  headers: { 'X-Dora-Client': 'talk' }
})).json()
async function call(body) {
  const result = await fetch(url + '/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Dora-Key': token },
    body: JSON.stringify(body)
  })
  const data = await result.json()
  if (!result.ok) throw Error(data.error)
  return data
}
let s = await call({ op: 'new' })
async function act(input) {
  s = await call({ op: 'act', id: s.id, revision: s.revision, input })
  return s.rows.at(-1)
}
await act({ kind: 'replace' })
await act({ kind: 'used' })
const reply = await act({
  kind: 'text', text: 'A trim please', signal: 'ready', patch: { service: 'Trim' }
})
console.log(reply.objective, reply.text)
await act({ kind: 'end' })
```

| Operation | Fields beyond `op` | Result |
| --- | --- | --- |
| `new` or `list` | None | New session or saved chat summaries |
| `open` | `file` | Replayed private session under a new local ID |
| `read` | `id` | Reopened session with current revision |
| `act` | `id`, `revision`, `input` | Updated session. Kind may be `text`, `replace`, `used`, `suspend`, `resume`, `discard` or `end`. |
| `save`, `teacher` or `plan` | `id`, `revision` | Private session, blind review packet or unscored lab plan |
| `grade` | `id`, `revision`, `file` | Updated session with a validated review |
| `checkpoints` | `id` | NEDB versions, newest first |
| `checkpoint` | `id`, `revision` | First NEDB snapshot of a legacy thread |
| `asOf` | `id`, `sequence` | Exact replay-validated version of this thread. Use a decimal string. |
| `atTime` | `id`, `when` | UTC instant with milliseconds, e.g. `2026-12-15T15:30:00.000Z`. Returns `{sequence,file,clock}` or `null`. |
| `fork` or `rollback` | `id`, `revision`, `head`, `sequence` | New branch or updated thread. Pass the current head and the target sequence. |
| `stop` | None | Shuts down the server |

For `act` the additional input `{"kind":"answer","field":"stylist","text":"the owner"}` is accepted only when the returned `memory.answer` names that field. Substitute `fromTurn` for `text` to reuse the latest unclassified note by its event number. The exported event is an ordinary observation. The daemon's `revision` protects writes across rollbacks. `engineRevision` counts replayed events. `head` identifies the NEDB version including grading changes.

For `text` supply a string `text`, optional explicit `signal` or signal array, and an optional `patch` with `service`, `stylist` or `availability` strings. Use the latest revision for writes. If another client advanced it, read and reconsider the action. Do not silently resubmit.

## Verification

After installing the optional package, run `node --test local/embedded/embedded.test.mjs` for native restart, search, rollback, fork, stale-client and packet isolation cases. For the base suite run `node --test local/*.test.mjs` or `npm run test:lab`. The suite covers exact literal inputs, interruption replay, versioned evidence, isolation, file corruption, failed saves, teacher review and HTTP restart. A prototype test initially expected price to repeat after its line had been marked used. The engine correctly skipped delivered work. Current tests keep delivery explicit and exercise nested interruptions before delivery. No production or intelligence claim follows from these tests.
