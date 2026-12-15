# DORA Talk · local chat hub and API

This optional application runs the unmodified DORA 1.1.0 reasoning module on your computer. It has no runtime packages, remote model, scheduler connection or live CRM. The guest conversation is simulated. Use fictional details. The built-in script bank contains salon identity and availability language for review. A line cannot prove the claim it makes.

## Windows quick start

1. Install Node.js 24 or 22. Check with `node --version`. Download the [source ZIP](https://github.com/interchained/DORA-ALGO/archive/refs/heads/main.zip) and extract it.
2. Double-click **Start DORA.cmd** in the extracted folder. It starts a background process and opens [the chat hub](http://127.0.0.1:43117/). Reopening the launcher reuses a matching running server.
3. Choose **New chat**. Type “I want a haircut”, select **Ready**, open **+ Facts**, enter **Cut** under Service and send. Expect a stylist question. **Replace** rotates that question. **Mark used** records simulated delivery only when you choose it.
4. Try **Timing** with Availability set to **Thursday**. Open **Inspect** to review the resulting facts, suspended intentions and objective. Use **End chat** to finish one conversation. Select a previous chat to review its history.
5. **DORA Terminal.cmd** opens a separate text session on the same API. **Stop DORA.cmd** stops the process. Closing a browser tab leaves the server running. Nothing registers for startup at login.

## Commands on any platform

From the repository root, use `node local/dora.mjs start`, `status`, `chat` or `stop`, substituting the last word. Use `node local/dora.mjs serve` in a terminal to see startup errors and stop with Ctrl+C. The Windows launchers select port 43117. For CLI use, the optional environment variable `DORA_PORT` sets a port between 1024 and 65535. Use the same value with each command. No npm install, Python or Rust is needed.

A separate portable file can be built with `node local/render.mjs DORA-Talk.html`. It runs the engine in the browser. Save a private session before refreshing that file. Only the daemon automatically writes to disk.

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

`/quit` leaves the terminal without closing the record. `/new` starts another. `/end` closes the active record. `/why` shows the latest state. Use `/SIGNAL note` or `/observe` with explicit JSON. The actions `/used`, `/replace`, `/suspend`, `/resume` and `/discard` operate on the current decision.

## Local data and replay

The server listens only on IPv4 loopback. It is intended for one trusted user. Other processes on that computer may be able to access it. Do not expose the port through a tunnel or proxy. The client key checks local browser requests. It is not user authentication.

The server saves **plaintext** JSON after creation and each accepted change, outside the checkout at `~/.dora-talk/43117/sessions/` or `%USERPROFILE%\.dora-talk\43117\sessions\` on Windows. Set `DORA_HOME` to choose another base directory. Each port has its own directory. Protect these files and exports. Stop the daemon before moving or deleting a saved file. Restart after updating the code.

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
| `stop` | None | Shuts down the server |

For `text` supply a string `text`, optional explicit `signal` or signal array, and an optional `patch` with `service`, `stylist` or `availability` strings. Use the latest revision for writes. If another client advanced it, read and reconsider the action. Do not silently resubmit.

## Verification

Run `node --test local/*.test.mjs` or `npm run test:lab`. The suite covers exact literal inputs, interruption replay, versioned evidence, isolation, file corruption, failed saves, teacher review and HTTP restart. A prototype test initially expected price to repeat after its line had been marked used. The engine correctly skipped delivered work. Current tests keep delivery explicit and exercise nested interruptions before delivery. No production or intelligence claim follows from these tests.
