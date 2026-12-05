import { getRecent } from '@/lib/recall';

export const dynamic = 'force-dynamic';

export function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  return Response.json(getRecent({ project: q.get('project') || undefined, type: q.get('type') || undefined, limit: 100 }));
}
