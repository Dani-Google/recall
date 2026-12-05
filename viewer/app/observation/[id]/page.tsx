import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TypeChip } from '@/components/ObsRow';
import { getObservation } from '@/lib/recall';
import { full, projectLink } from '@/lib/format';

export default async function ObservationPage({ params }: { params: Promise<{ id: string }> }) {
  const o = getObservation(Number((await params).id));
  if (!o) notFound();
  const c = `var(--t-${o.type})`;
  return (
    <article>
      <Link href="/feed" className="text-sm text-muted hover:text-ink">&larr; Feed</Link>
      <div className="mt-4 border-l-4 pl-5" style={{ borderColor: c }}>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
          <TypeChip type={o.type} />
          <Link href={projectLink(o.project)} className="font-medium hover:text-ink">{o.project}</Link>
          <span>{full(o.created_at)}</span>
          <span className="font-mono text-xs">#{o.id} &middot; session {o.session_id.slice(0, 8)}</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight">{o.title}</h1>
      </div>

      {o.narrative && <p className="mt-8 max-w-2xl whitespace-pre-line text-lg leading-relaxed">{o.narrative}</p>}

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <section>
          <h2 className="label mb-2">Facts</h2>
          {o.facts.length ? <ul className="space-y-2 text-sm">{o.facts.map((f, i) => (
            <li key={i} className="flex gap-3 border-b border-line pb-2"><span className="font-mono text-xs text-muted">{String(i + 1).padStart(2, '0')}</span>{f}</li>
          ))}</ul> : <p className="text-sm text-muted">&mdash;</p>}
        </section>
        <section>
          <h2 className="label mb-2">Files</h2>
          {o.files.length ? <ul className="space-y-1.5 font-mono text-xs">{o.files.map((f) => <li key={f} className="break-all border-b border-line pb-1.5">{f}</li>)}</ul> : <p className="text-sm text-muted">&mdash;</p>}
          <h2 className="label mb-2 mt-8">Concepts</h2>
          {o.concepts.length ? <div className="flex flex-wrap gap-2">{o.concepts.map((k) => (
            <Link key={k} href={`/search?q=${encodeURIComponent(k)}`} className="rounded-md border border-line px-2 py-0.5 text-xs text-muted hover:text-ink">{k}</Link>
          ))}</div> : <p className="text-sm text-muted">&mdash;</p>}
        </section>
      </div>
    </article>
  );
}
