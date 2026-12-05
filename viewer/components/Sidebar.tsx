import Link from 'next/link';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';
import { projectLink } from '@/lib/format';

const nav = [['/', 'Overview'], ['/feed', 'Feed'], ['/search', 'Search']];

export default function Sidebar({ projects }: { projects: { project: string; observations: number }[] }) {
  return (
    <aside className="border-b border-line md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:overflow-y-auto md:border-b-0 md:border-r">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 md:block md:py-6">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo />
          <span className="font-display text-xl font-bold tracking-tight">Recall</span>
        </Link>
        <nav className="flex gap-4 md:mt-8 md:flex-col md:gap-1">
          {nav.map(([href, name]) => (
            <Link key={href} href={href} className="rounded-md py-1 text-sm font-medium text-muted hover:text-ink md:px-2 md:hover:bg-line/50">{name}</Link>
          ))}
        </nav>
        <div className="mt-8 hidden md:block">
          <p className="label mb-2 px-2">Projects</p>
          {projects.map((p) => (
            <Link key={p.project} href={projectLink(p.project)} className="flex justify-between rounded-md px-2 py-1 text-sm text-muted hover:bg-line/50 hover:text-ink">
              <span className="truncate">{p.project}</span><span className="tabular-nums">{p.observations}</span>
            </Link>
          ))}
        </div>
        <div className="md:mt-8 md:px-2"><ThemeToggle /></div>
      </div>
    </aside>
  );
}
