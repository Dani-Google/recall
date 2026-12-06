// Opaque, stable project id for URLs, so folder names do not show in the address bar.
// Two FNV-1a passes with different seeds give 64 bits. Pure JS, so the viewer's browser code can use it too.
const fnv = (s, h) => { for (const ch of String(s)) h = Math.imul(h ^ ch.codePointAt(0), 16777619); return (h >>> 0).toString(36).padStart(7, '0'); };
export const projectId = (name) => fnv(name, 2166136261) + fnv(name, 0x9747b28c);
