import Feed from '@/components/Feed';
import Filters from '@/components/Filters';
import { getRecent, getStats } from '@/lib/recall';

export default async function FeedPage({ searchParams }: { searchParams: Promise<{ project?: string; type?: string }> }) {
  const { project, type } = await searchParams;
  return (
    <>
      <h1 className="mb-5 font-display text-3xl font-bold tracking-tight">Feed</h1>
      <Filters base="/feed" project={project} type={type} projects={getStats().projects.map((p) => p.project)} />
      <Feed initial={getRecent({ project, type, limit: 100 })} project={project} type={type} />
    </>
  );
}
