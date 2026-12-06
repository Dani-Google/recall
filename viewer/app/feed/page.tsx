import Feed from '@/components/Feed';
import Filters from '@/components/Filters';
import { getRecent, getStats, resolveProject } from '@/lib/recall';

export default async function FeedPage({ searchParams }: { searchParams: Promise<{ project?: string; type?: string }> }) {
  const { project: pid, type } = await searchParams;
  const project = resolveProject(pid);
  return (
    <>
      <h1 className="mb-5 font-display text-3xl font-bold tracking-tight">Feed</h1>
      <Filters base="/feed" project={project} type={type} projects={getStats().projects.map((p) => p.project)} />
      <Feed initial={getRecent({ project, type, limit: 100 })} project={pid && project ? pid : undefined} type={type} />
    </>
  );
}
