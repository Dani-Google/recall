import Link from 'next/link';
import { getSample, getStats } from '@/lib/recall';
import { ago, projectLink } from '@/lib/format';
import { Activity, Spectrum } from '@/components/Charts';
import { ObsList } from '@/components/ObsRow';

export default function Overview() {
  const s = getStats();
  const sample = getSample();
  const top = s.projects[0];
  return (
    <>
      <p className="label">What Recall remembers</p>
      <div className="mt-2 flex flex-wrap items-end gap-x-12 gap-y-6">
        <div>
          <div className="font-display text-7xl font-bold leading-none tracking-tight tabular-nums">{s.observations}</div>
          <p className="mt-2 text-sm text-muted">
            observations{top && <> across {s.projects.length} projects, latest in <b className="text-ink">{top.project}</b> {ago(top.last)}</>}
          </p>
        </div>
        {([['Sessions', s.sessions], ['Summaries', s.summaries], ['Pending', s.pending]] as const).map(([k, v]) => (
          <div key={k}>
            <div className={`font-display text-3xl font-semibold tabular-nums ${k === 'Pending' && v > 0 ? 'text-accent' : ''}`}>{v}</div>
            <p className="text-sm text-muted">{k === 'Pending' ? 'events awaiting compression' : k.toLowerCase()}</p>
          </div>
        ))}
      </div>

      <div className="mt-8"><Spectrum items={sample} className="h-3" /></div>

      <section className="mt-10 rounded-xl border border-line bg-panel p-5">
        <h2 className="mb-4 font-display text-lg font-semibold">Activity, last 30 days</h2>
        <Activity items={sample} />
      </section>

      <section className="mt-10">
        <h2 className="mb-2 font-display text-lg font-semibold">Projects</h2>
        <table className="w-full text-sm">
          <thead><tr className="label border-b border-line text-left">
            <th className="py-2 font-semibold">Project</th><th className="w-40 py-2 font-semibold max-sm:hidden">Mix</th>
            <th className="py-2 text-right font-semibold">Observations</th><th className="py-2 text-right font-semibold">Last activity</th>
          </tr></thead>
          <tbody>
            {s.projects.map((p) => (
              <tr key={p.project} className="border-b border-line">
                <td className="py-3"><Link href={projectLink(p.project)} className="font-medium hover:underline">{p.project}</Link></td>
                <td className="max-sm:hidden"><Spectrum items={sample.filter((o) => o.project === p.project)} /></td>
                <td className="text-right tabular-nums">{p.observations}</td>
                <td className="text-right text-muted tabular-nums"><span suppressHydrationWarning>{ago(p.last)}</span></td>
              </tr>
            ))}
            {!s.projects.length && <tr><td colSpan={4} className="py-8 text-center text-muted">Nothing recorded yet.</td></tr>}
          </tbody>
        </table>
      </section>

      <section className="mt-10">
        <div className="mb-1 flex items-baseline justify-between">
          <h2 className="font-display text-lg font-semibold">Latest</h2>
          <Link href="/feed" className="text-sm text-accent hover:underline">Open feed</Link>
        </div>
        <ObsList items={sample.slice(0, 5)} empty="Nothing recorded yet." />
      </section>
    </>
  );
}
