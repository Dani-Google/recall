'use client';
import { useEffect, useState } from 'react';
import type { Observation } from '@/lib/recall';
import { ObsList } from './ObsRow';

export default function Feed({ initial, project, type }: { initial: Observation[]; project?: string; type?: string }) {
  const [items, setItems] = useState(initial);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    const qs = new URLSearchParams({ ...(project && { project }), ...(type && { type }) }).toString();
    const tick = () =>
      fetch(`/api/observations?${qs}`, { cache: 'no-store' })
        .then((r) => r.json()).then((d) => { setItems(d); setOk(true); }).catch(() => setOk(false));
    const t = setInterval(tick, 5000);
    return () => clearInterval(t);
  }, [project, type]);
  return (
    <>
      <p className="mb-1 flex items-center gap-2 text-xs text-muted">
        <span className={`live-dot h-2 w-2 rounded-full ${ok ? 'bg-[var(--t-feature)]' : 'bg-[var(--t-bugfix)]'}`} />
        {ok ? 'Live, refreshing every 5 s' : 'Connection lost, retrying'}
      </p>
      <ObsList items={items} empty="No observations match these filters." />
    </>
  );
}
