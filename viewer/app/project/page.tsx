import { notFound } from 'next/navigation';
import { ObsList } from '@/components/ObsRow';
import { Spectrum } from '@/components/Charts';
import { getProjectPath, getRecent, getSummaries, resolveProject } from '@/lib/recall';
import { ago, full } from '@/lib/format';

export default async function ProjectPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const p = resolveProject((await searchParams).p);
  if (!p) notFound();
  const path = getProjectPath(p);
  const obs = getRecent({ project: p, limit: 100 });
  const sums = getSummaries(p, 5);
  if (!obs.length && !sums.length) notFound();
  const sections = [['request', 'Asked'], ['completed', 'Done'], ['learned', 'Learned'], ['next_steps', 'Next']] as const;
  return (
    <>
      <header className="border-b border-line pb-5">
        <p className="label">Project</p>
        <h1 className="mt-1 font-display text-4xl font-bold tracking-tight">{p}</h1>
        <p className="mt-2 break-all font-mono text-xs text-muted" title="Working folder">{path ?? 'Folder not recorded yet (imported memory)'}</p>
      </header>
      <p className="mt-2 text-sm text-muted">{obs.length} observations, {sums.length} recent summaries{obs[0] && <>, last activity <span suppressHydrationWarning>{ago(obs[0].created_at)}</span></>}</p>
      <div className="mt-5"><Spectrum items={obs} className="h-3" /></div>

      <h2 className="mb-3 mt-10 font-display text-lg font-semibold">Session summaries</h2>
      <div className="space-y-4">
        {sums.map((s) => (
          <section key={s.id} className="rounded-xl border border-line bg-panel p-5">
            <p className="mb-3 text-xs text-muted">{full(s.created_at)} &middot; <span className="font-mono">{s.session_id.slice(0, 8)}</span></p>
            <dl className="grid gap-x-8 gap-y-3 md:grid-cols-2">
              {sections.filter(([k]) => s[k]).map(([k, name]) => (
                <div key={k}><dt className="label mb-1">{name}</dt><dd className="whitespace-pre-line text-sm leading-relaxed">{s[k]}</dd></div>
              ))}
            </dl>
          </section>
        ))}
        {!sums.length && <p className="text-sm text-muted">No summaries yet.</p>}
      </div>

      <h2 className="mb-1 mt-10 font-display text-lg font-semibold">Observations</h2>
      <ObsList items={obs} empty="No observations yet." />
    </>
  );
}
