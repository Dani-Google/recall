// Turns raw tool events into structured observations + a turn summary via the headless Claude CLI.
import { spawnSync } from 'node:child_process';
import { addUsage, claimEvents, finishEvents, lastPrompt, saveObservation, saveSummary, settings } from './db.mjs';

const SYSTEM = `You are a memory recorder for a coding assistant. You read a log of tool calls from one work turn
and write durable memory a future session will need. Ignore noise (directory listings, failed retries, trivia).
Reply with ONLY a JSON object, no prose, no code fences:
{"observations":[{"type":"decision|bugfix|feature|refactor|discovery|change","title":"<=12 words, specific",
"narrative":"2-4 sentences: what and why","facts":["short verifiable facts"],"files":["paths touched"],
"concepts":["keywords"]}],
"summary":{"request":"what the user asked","completed":"what got done","learned":"non-obvious findings",
"next_steps":"what remains"}}
Write 0-6 observations. If nothing is worth remembering, return {"observations":[],"summary":null}.`;

export function buildPrompt(prompt, events) {
  const log = events
    .map((e, i) => `### ${i + 1}. ${e.tool}\ninput: ${e.input}\noutput: ${e.output}`)
    .join('\n\n');
  return `User request: ${prompt || '(unknown)'}\n\nTool log:\n${log}`;
}

// Pull the first {...} JSON object out of model text, tolerating fences or stray prose.
export function parseModelJson(text) {
  const s = String(text || '');
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('no JSON object in model output');
  const obj = JSON.parse(s.slice(start, end + 1));
  return { observations: Array.isArray(obj.observations) ? obj.observations : [], summary: obj.summary || null };
}

function askClaude(input, cfg) {
  const run = (args, stdin, shell) => spawnSync(cfg.claudePath, args, {
    input: stdin,
    encoding: 'utf8',
    timeout: 180_000,
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
    shell,
    env: { ...process.env, RECALL_CHILD: '1' }, // stops our own hooks firing inside the child session
  });
  const base = ['-p', '--model', cfg.model, '--output-format', 'json', '--no-session-persistence'];
  let r = run([...base, '--tools', '', '--system-prompt', SYSTEM], input, false);
  // npm installs ship claude as a .cmd shim that needs a shell; cmd mangles multi-line args, so send instructions on stdin.
  if (r.error?.code === 'ENOENT' && process.platform === 'win32') r = run(base, `${SYSTEM}\n\n${input}`, true);
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`claude exited ${r.status}: ${(r.stderr || r.stdout || '').slice(0, 500)}`);
  const envelope = JSON.parse(r.stdout);
  if (envelope.is_error) throw new Error(`claude error: ${envelope.result}`);
  const u = envelope.usage || {};
  return {
    text: envelope.result,
    usage: {
      input: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0),
      output: u.output_tokens || 0,
      cost: envelope.total_cost_usd || 0,
    },
  };
}

// Process every pending event (optionally for one session). Failures put events back to pending.
const CHUNK = 40;

export function compress(db, sessionId, ask = askClaude, onProgress = () => {}) {
  const cfg = settings();
  const events = claimEvents(db, sessionId);
  const bySession = Map.groupBy(events, (e) => e.session_id);
  let saved = 0, failed = 0, done = 0, lastError = '';
  // Long sessions are sent in chunks so one model call never gets an oversized log.
  const jobs = [];
  for (const [sid, all] of bySession) for (let i = 0; i < all.length; i += CHUNK) jobs.push([sid, all.slice(i, i + CHUNK)]);
  for (const [sid, evs] of jobs) {
    const ids = evs.map((e) => e.id);
    try {
      const res = ask(buildPrompt(lastPrompt(db, sid), evs), cfg); // a string, or { text, usage } from askClaude
      const out = parseModelJson(typeof res === 'string' ? res : res.text);
      const raw = evs.reduce((n, e) => n + (e.input?.length || 0) + (e.output?.length || 0), 0);
      db.exec('BEGIN');
      try {
        for (const o of out.observations) if (saveObservation(db, sid, evs[0].project, o)) saved++;
        saveSummary(db, sid, evs[0].project, out.summary);
        addUsage(db, sid, evs[0].project, { ...(typeof res === 'string' ? {} : res.usage), raw });
        finishEvents(db, ids, true);
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    } catch (e) {
      finishEvents(db, ids, false);
      failed++;
      lastError = e.message;
    }
    onProgress(++done, jobs.length);
  }
  if (failed) throw new Error(`${failed}/${jobs.length} batches failed, events kept for retry: ${lastError}`);
  return saved;
}
