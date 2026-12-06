import Link from 'next/link';
import { TYPES } from '@/lib/recall';
import { projectId } from '@/lib/format';

const href = (base: string, p: Record<string, string | undefined>) => {
  const qs = new URLSearchParams(Object.entries(p).filter(([, v]) => v) as [string, string][]).toString();
  return qs ? `${base}?${qs}` : base;
};

export default function Filters({ base, project, type, projects }: { base: string; project?: string; type?: string; projects: string[] }) {
  const pill = (on: boolean) =>
    `rounded-full border px-3 py-1 text-xs font-medium ${on ? 'border-ink bg-ink text-bg' : 'border-line text-muted hover:text-ink'}`;
  return (
    <div className="mb-5 space-y-2">
      <div className="flex flex-wrap gap-2">
        <Link href={href(base, { project: project && projectId(project) })} className={pill(!type)}>All types</Link>
        {TYPES.map((t) => <Link key={t} href={href(base, { project: project && projectId(project), type: t })} className={pill(type === t)}>{t}</Link>)}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={href(base, { type })} className={pill(!project)}>All projects</Link>
        {projects.map((p) => <Link key={p} href={href(base, { project: projectId(p), type })} className={pill(project === p)}>{p}</Link>)}
      </div>
    </div>
  );
}
