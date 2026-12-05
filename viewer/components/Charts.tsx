import { TYPES, type Observation } from '@/lib/recall';

export function Spectrum({ items, className = 'h-2' }: { items: Observation[]; className?: string }) {
  const n = items.length || 1;
  return (
    <div className={`flex w-full gap-px overflow-hidden rounded-full bg-line ${className}`}>
      {TYPES.map((t) => {
        const c = items.filter((o) => o.type === t).length;
        return c ? <span key={t} title={`${t}: ${c}`} style={{ width: `${(c / n) * 100}%`, background: `var(--t-${t})` }} /> : null;
      })}
    </div>
  );
}

const dayKey = (ms: number) => new Date(ms).toLocaleDateString('en-CA');

export function Activity({ items, days = 30 }: { items: Observation[]; days?: number }) {
  const cols = Array.from({ length: days }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (days - 1 - i));
    return { key: dayKey(+d), date: d, counts: Object.fromEntries(TYPES.map((t) => [t, 0])) as Record<string, number> };
  });
  const byKey = new Map(cols.map((c) => [c.key, c]));
  for (const o of items) { const c = byKey.get(dayKey(o.created_at)); if (c) c.counts[o.type]++; }
  const total = (c: (typeof cols)[number]) => Object.values(c.counts).reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...cols.map(total));
  const fmt = (d: Date) => d.toLocaleDateString('en', { month: 'short', day: 'numeric' });
  return (
    <div>
      <div className="relative flex h-40 items-end gap-[3px] border-b border-line">
        {[0.5, 1].map((f) => <div key={f} className="absolute inset-x-0 border-t border-dashed border-line/70" style={{ bottom: `${f * 100}%` }} />)}
        {cols.map((c) => (
          <div key={c.key} className="relative flex h-full flex-1 flex-col-reverse" title={`${fmt(c.date)}: ${total(c)}`}>
            {TYPES.map((t) => c.counts[t] ? <span key={t} style={{ height: `${(c.counts[t] / max) * 100}%`, background: `var(--t-${t})` }} /> : null)}
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-muted">
        <span>{fmt(cols[0].date)}</span><span>peak {max}/day</span><span>today</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {TYPES.map((t) => <span key={t} className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm" style={{ background: `var(--t-${t})` }} />{t}</span>)}
      </div>
    </div>
  );
}
