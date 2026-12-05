// Minimal MCP server over stdio (newline-delimited JSON-RPC 2.0). Read-only access to memory.
import { createInterface } from 'node:readline';
import * as store from './db.mjs';

const TOOLS = [
  {
    name: 'recall_search',
    description: 'Full-text search over memory from earlier sessions. Returns compact results; use recall_get for full detail.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Words to search for' },
        project: { type: 'string', description: 'Project folder name; omit to search all projects' },
        type: { type: 'string', enum: ['decision', 'bugfix', 'feature', 'refactor', 'discovery', 'change'] },
        limit: { type: 'number', description: 'Max results, default 10' },
      },
      required: ['query'],
    },
  },
  {
    name: 'recall_get',
    description: 'Full observations (narrative, facts, files, concepts) by id.',
    inputSchema: {
      type: 'object',
      properties: { ids: { type: 'array', items: { type: 'number' } } },
      required: ['ids'],
    },
  },
  {
    name: 'recall_recent',
    description: 'Latest observations and session summaries, optionally for one project.',
    inputSchema: {
      type: 'object',
      properties: { project: { type: 'string' }, limit: { type: 'number' } },
    },
  },
];

const line = (o) => `#${o.id} [${o.type}] ${o.title} · ${o.project} · ${new Date(o.created_at).toISOString().slice(0, 10)}`;

export function callTool(db, name, a = {}) {
  switch (name) {
    case 'recall_search': {
      const rows = store.search(db, { query: a.query, project: a.project, type: a.type, limit: a.limit || 10 });
      return rows.length ? rows.map(line).join('\n') : 'No matches.';
    }
    case 'recall_get':
      return JSON.stringify(store.getObservations(db, a.ids || []), null, 2);
    case 'recall_recent': {
      const out = store.recent(db, { project: a.project, limit: a.limit || 15 }).map(line);
      if (a.project) {
        for (const s of store.recentSummaries(db, a.project, 3)) {
          out.unshift(`summary ${new Date(s.created_at).toISOString().slice(0, 10)}: ${s.request} → ${s.completed}`);
        }
      }
      return out.join('\n') || 'No memory yet.';
    }
    default:
      throw new Error(`unknown tool: ${name}`);
  }
}

export function handle(db, msg, version = '1.0.0') {
  const { id, method, params } = msg;
  if (id === undefined) return null; // notification
  const ok = (result) => ({ jsonrpc: '2.0', id, result });
  switch (method) {
    case 'initialize':
      return ok({
        protocolVersion: params?.protocolVersion || '2025-06-18',
        capabilities: { tools: {} },
        serverInfo: { name: 'recall', version },
      });
    case 'ping':
      return ok({});
    case 'tools/list':
      return ok({ tools: TOOLS });
    case 'tools/call':
      try {
        return ok({ content: [{ type: 'text', text: callTool(db, params?.name, params?.arguments) }] });
      } catch (e) {
        return ok({ content: [{ type: 'text', text: `Error: ${e.message}` }], isError: true });
      }
    default:
      return { jsonrpc: '2.0', id, error: { code: -32601, message: `method not found: ${method}` } };
  }
}

export function serveMcp() {
  const db = store.open();
  const rl = createInterface({ input: process.stdin });
  rl.on('line', (text) => {
    if (!text.trim()) return;
    let msg;
    try { msg = JSON.parse(text); } catch {
      process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'parse error' } }) + '\n');
      return;
    }
    const res = handle(db, msg);
    if (res) process.stdout.write(JSON.stringify(res) + '\n');
  });
}
