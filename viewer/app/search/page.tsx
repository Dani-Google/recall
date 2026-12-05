import { ObsList } from '@/components/ObsRow';
import { TYPES, searchObs } from '@/lib/recall';

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const { q = '', type } = await searchParams;
  const results = q.trim() ? searchObs({ query: q, type, limit: 50 }) : null;
  const field = 'rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-accent';
  return (
    <>
      <h1 className="mb-5 font-display text-3xl font-bold tracking-tight">Search</h1>
      <form className="mb-6 flex gap-2">
        <input name="q" defaultValue={q} autoFocus placeholder="Search titles, narratives, facts, files, concepts" className={`${field} flex-1`} />
        <select name="type" defaultValue={type ?? ''} className={field}>
          <option value="">All types</option>
          {TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <button className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-[#0f172a]">Search</button>
      </form>
      {results && <p className="mb-1 text-sm text-muted">{results.length} result{results.length === 1 ? '' : 's'} for &ldquo;{q}&rdquo;, best match first</p>}
      {results ? <ObsList items={results} empty="No matches. Try fewer or different words." /> : <p className="py-10 text-center text-sm text-muted">Type a word to search everything Recall has stored.</p>}
    </>
  );
}
