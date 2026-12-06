export function ago(ms: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 36) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d < 60 ? `${d}d ago` : new Date(ms).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' });
}
export const full = (ms: number) =>
  new Date(ms).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' });
import { projectId } from '../../plugin/scripts/pid.mjs';

export { projectId };
export const projectLink = (p: string) => `/project?p=${projectId(p)}`;
