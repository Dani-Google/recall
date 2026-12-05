import Link from 'next/link';
import type { Observation } from '@/lib/recall';
import { ago, full, projectLink } from '@/lib/format';

export function TypeChip({ type }: { type: string }) {
  return <span className="chip" style={{ '--c': `var(--t-${type})` } as React.CSSProperties}>{type}</span>;
}

export default function ObsRow({ o }: { o: Observation }) {
  return (
    <li className="relative border-b border-line last:border-b-0">
      <span className="absolute inset-y-3 left-0 w-[3px] rounded-full" style={{ background: `var(--t-${o.type})` }} />
      <div className="py-3.5 pl-4">
        <div className="flex items-center gap-3 text-xs text-muted">
          <TypeChip type={o.type} />
          <Link href={projectLink(o.project)} className="font-medium hover:text-ink">{o.project}</Link>
          <time suppressHydrationWarning title={full(o.created_at)} className="ml-auto tabular-nums">{ago(o.created_at)}</time>
        </div>
        <Link href={`/observation/${o.id}`} className="mt-1.5 block font-medium leading-snug hover:underline">{o.title}</Link>
      </div>
    </li>
  );
}

export const ObsList = ({ items, empty }: { items: Observation[]; empty: string }) =>
  items.length ? <ul>{items.map((o) => <ObsRow key={o.id} o={o} />)}</ul> : <p className="py-10 text-center text-sm text-muted">{empty}</p>;
