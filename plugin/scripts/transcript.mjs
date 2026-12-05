// Offline recording: turn a Claude Code transcript (.jsonl) into prompts + tool events.
import { readFileSync } from 'node:fs';
import { addEvent, addPrompt, projectOf, sessionHasEvents, settings } from './db.mjs';

const text = (c) =>
  typeof c === 'string' ? c : Array.isArray(c) ? c.map((p) => (p.type === 'text' ? p.text : '')).join('\n') : '';

export function parseTranscript(raw) {
  let sessionId = null, cwd = null;
  const prompts = [];
  const calls = new Map(); // tool_use id -> { name, input, output }
  for (const lineText of raw.split(/\r?\n/)) {
    if (!lineText.trim()) continue;
    let e;
    try { e = JSON.parse(lineText); } catch { continue; } // tolerate a half-written last line
    sessionId ??= e.sessionId;
    cwd ??= e.cwd;
    const content = e.message?.content;
    if (e.type === 'user' && !e.isMeta) {
      if (typeof content === 'string') prompts.push(content);
      else if (Array.isArray(content)) {
        for (const p of content) {
          if (p.type === 'tool_result' && calls.has(p.tool_use_id)) calls.get(p.tool_use_id).output = text(p.content) || p.content;
          else if (p.type === 'text' && p.text) prompts.push(p.text);
        }
      }
    } else if (e.type === 'assistant' && Array.isArray(content)) {
      for (const p of content) if (p.type === 'tool_use') calls.set(p.id, { name: p.name, input: p.input, output: null });
    }
  }
  // Slash-command wrappers and interrupt markers are not real requests.
  const real = prompts.filter((p) => !/^<(command-|local-command)|^\[Request interrupted/.test(p.trim()));
  return { sessionId, cwd, prompts: real, calls: [...calls.values()] };
}

// Returns { sessionId, project, prompts, events } or { skipped: reason }.
export function recordTranscript(db, file) {
  const t = parseTranscript(readFileSync(file, 'utf8'));
  if (!t.sessionId) return { skipped: 'no session id in transcript' };
  if (sessionHasEvents(db, t.sessionId)) return { skipped: 'session already captured', sessionId: t.sessionId };
  const cfg = settings();
  const project = projectOf(t.cwd);
  db.exec('BEGIN');
  try {
    for (const p of t.prompts) addPrompt(db, t.sessionId, project, p);
    let events = 0;
    for (const c of t.calls) {
      if (cfg.skipTools.includes(c.name) || /(^|__)recall_/.test(c.name)) continue;
      addEvent(db, t.sessionId, project, c.name, c.input, c.output, cfg.maxEventChars);
      events++;
    }
    db.exec('COMMIT');
    return { sessionId: t.sessionId, project, prompts: t.prompts.length, events };
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
