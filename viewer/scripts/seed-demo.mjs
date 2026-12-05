// Fills a DEMO Recall database. Usage: RECALL_HOME=<temp folder> node scripts/seed-demo.mjs
import { open, touchSession, saveObservation, saveSummary, addEvent } from '../../plugin/scripts/db.mjs';

if (!process.env.RECALL_HOME) {
  console.error('Refusing to run: set RECALL_HOME to a throwaway folder so the real ~/.recall is never touched.');
  process.exit(1);
}

const db = open();
const H = 3600e3, D = 24 * H, now = Date.now();
const P = ['storefront-api', 'mobile-app', 'docs-site'];

// [project, type, title, narrative, facts, files, concepts, daysAgo, hoursOffset]
const OBS = [
  [0, 'decision', 'Use cursor pagination for the orders endpoint', 'Offset pagination skipped rows whenever new orders arrived mid-scroll. Switched the list endpoint to an opaque cursor built from (created_at, id), which stays stable under inserts.', ['Cursor encodes created_at and id', 'Page size capped at 100', 'Old offset parameter still accepted for one release'], ['src/routes/orders.ts', 'src/lib/cursor.ts'], ['pagination', 'api-design'], 24, 2],
  [0, 'bugfix', 'Fix duplicate charge when payment webhook retries', 'The webhook handler was not idempotent, so a provider retry created a second ledger entry. Added a unique key on the provider event id and made the insert a no-op on conflict.', ['Retries arrive up to 3 times within 10 minutes', 'Unique index on provider_event_id'], ['src/webhooks/payment.ts', 'migrations/0042_event_id.sql'], ['idempotency', 'webhooks'], 22, 5],
  [0, 'feature', 'Add rate limiting to the public catalogue routes', 'Token bucket per API key with a shared store, returning 429 with a Retry-After header.', ['60 requests per minute per key', 'Bucket state kept in the cache layer'], ['src/middleware/rate-limit.ts'], ['rate-limiting', 'middleware'], 19, 1],
  [0, 'discovery', 'Slow checkout traced to an unindexed join', 'Profiling showed the cart total query scanning the line items table. An index on (cart_id, product_id) cut p95 from 840 ms to 60 ms.', ['p95 840 ms before, 60 ms after', 'Query planner was choosing a sequential scan'], ['src/db/cart.ts', 'migrations/0044_cart_index.sql'], ['performance', 'indexing'], 15, 3],
  [0, 'refactor', 'Split the pricing module into rules and rounding', 'Rounding logic was mixed into discount rules, making tax tests brittle. Extracted a pure rounding helper and left rules declarative.', ['No behaviour change', '14 tests moved'], ['src/pricing/rules.ts', 'src/pricing/round.ts'], ['pricing', 'separation-of-concerns'], 9, 4],
  [0, 'change', 'Bump the runtime to the current LTS release', 'Updated the base image and CI matrix; no code changes were needed.', ['CI matrix now covers two LTS lines'], ['Dockerfile', '.github/workflows/ci.yml'], ['tooling'], 5, 2],
  [0, 'bugfix', 'Stop refund totals drifting by one cent', 'Summing floats caused rounding drift on partial refunds. Amounts are now integer minor units end to end.', ['Affected refunds over 5 line items', 'Added a property test for sums'], ['src/refunds/total.ts'], ['money', 'rounding'], 1, 3],
  [0, 'decision', 'Keep search in the database for now', 'Evaluated a dedicated search service. Catalogue is under 50k rows, so full-text search in the existing database is enough and avoids another moving part.', ['Revisit above 500k rows'], ['docs/adr/012-search.md'], ['search', 'architecture'], 0, 3],
  [1, 'feature', 'Offline queue for the field report form', 'Reports submitted without a connection are stored locally and sent in order when the network returns, with a visible pending badge.', ['Queue survives app restarts', 'Retries use exponential backoff'], ['src/offline/queue.ts', 'src/screens/ReportForm.tsx'], ['offline-first', 'sync'], 26, 1],
  [1, 'bugfix', 'Keyboard covered the submit button on small screens', 'The form container ignored the keyboard inset. Wrapped it in an avoiding view with a platform-specific behaviour.', ['Reproduced on 5-inch viewport', 'Android needs height behaviour, iOS needs padding'], ['src/screens/ReportForm.tsx'], ['layout', 'keyboard'], 20, 6],
  [1, 'discovery', 'Image uploads fail silently above 10 MB', 'The gateway rejected large bodies with a generic error the client swallowed. Added a client-side size check and surfaced the server message.', ['Gateway limit is 10 MB', 'Error body was never parsed'], ['src/api/upload.ts'], ['uploads', 'error-handling'], 17, 2],
  [1, 'refactor', 'Replace manual fetch calls with a typed client', 'Generated a typed client from the API schema and removed 31 hand-written request functions.', ['31 call sites migrated', 'Response types now checked at build time'], ['src/api/client.ts', 'src/api/schema.json'], ['typing', 'api-client'], 12, 5],
  [1, 'decision', 'Store drafts in local storage, not the cache layer', 'Drafts must survive a cache clear, so they live in durable storage with a version field for future migrations.', ['Draft schema version starts at 1'], ['src/storage/drafts.ts'], ['storage', 'migrations'], 8, 1],
  [1, 'change', 'Update app icons and splash screen', 'Replaced placeholder assets with final artwork at all required densities.', ['Adaptive icon added for Android'], ['assets/icon.png', 'assets/splash.png'], ['assets'], 6, 3],
  [1, 'feature', 'Add pull to refresh on the task list', 'Task list refreshes on pull, with a throttle so quick repeats do not hit the API.', ['Throttle of 5 seconds'], ['src/screens/TaskList.tsx'], ['ux', 'lists'], 2, 4],
  [1, 'bugfix', 'Crash when opening a task with no assignee', 'Assignee name was read without a null check. Added a fallback label and a regression test.', ['Crash only for unassigned tasks'], ['src/screens/TaskDetail.tsx'], ['null-safety'], 0, 2],
  [2, 'change', 'Move the docs build to incremental static generation', 'Pages are regenerated on demand rather than on every deploy, cutting deploy time noticeably.', ['Deploy time from 9 min to 2 min'], ['next.config.js'], ['build', 'caching'], 25, 2],
  [2, 'discovery', 'Broken anchors came from duplicate heading slugs', 'Two sections shared a title, so the second anchor silently collided. Slugs now get a numeric suffix.', ['11 broken links found by the checker'], ['scripts/slugify.mjs'], ['links', 'slugs'], 21, 4],
  [2, 'feature', 'Add a version switcher to the sidebar', 'Readers can switch between the current and previous major version of every page, falling back to the version index when a page is missing.', ['Two versions supported'], ['src/components/VersionSwitcher.tsx'], ['navigation', 'versioning'], 14, 2],
  [2, 'decision', 'Write guides in plain Markdown with front matter only', 'Avoided embedding components in content so writers do not need a build setup to preview changes.', ['Components limited to callouts and tabs'], ['docs/CONTRIBUTING.md'], ['content', 'workflow'], 11, 5],
  [2, 'refactor', 'Consolidate the three search index builders', 'One builder now emits the index for all locales, removing duplicated tokenising code.', ['About 200 lines removed'], ['scripts/build-index.mjs'], ['search', 'dedup'], 7, 1],
  [2, 'bugfix', 'Code blocks overflowed on narrow screens', 'Long lines forced horizontal page scroll. Blocks now scroll inside their own container.', ['Fixed for widths under 400px'], ['src/styles/code.css'], ['css', 'responsive'], 3, 3],
  [2, 'change', 'Add a link checker to the pull request pipeline', 'Pull requests fail when an internal link breaks.', ['Runs in about 40 seconds'], ['.github/workflows/links.yml'], ['ci'], 1, 1],
];

const sid = (p, n) => `demo-${P[p]}-session-${n}`;
const touched = new Set();
let n = 0;
for (const [p, type, title, narrative, facts, files, concepts, days, off] of OBS) {
  const session = sid(p, Math.floor(days / 6));
  const at = now - days * D - off * H;
  if (!touched.has(session)) { touchSession(db, session, P[p]); touched.add(session); }
  saveObservation(db, session, P[p], { type, title, narrative, facts, files, concepts }, at);
  n++;
}
// One extra fresh observation a few minutes old, so the live feed has something recent.
saveObservation(db, sid(0, 0), P[0], { type: 'discovery', title: 'Cache hit rate doubled after normalising query keys', narrative: 'Keys differed only by parameter order. Sorting parameters before hashing raised the hit rate from 38% to 81%.', facts: ['Hit rate 38% before, 81% after'], files: ['src/cache/key.ts'], concepts: ['caching'] }, now - 4 * 60e3);

const SUM = [
  [0, 3, { request: 'Make order listing reliable while orders are being created.', completed: 'Cursor pagination shipped, duplicate webhook charges fixed with a unique event key.', learned: 'Provider retries can arrive minutes apart, so idempotency must live in the database.', next_steps: 'Remove the deprecated offset parameter after one release.' }],
  [0, 1, { request: 'Speed up checkout and tidy pricing code.', completed: 'Added the cart index, split pricing into rules and rounding.', learned: 'Float arithmetic on money is the root of several small bugs.', next_steps: 'Migrate the remaining endpoints to integer minor units.' }],
  [1, 4, { request: 'Let field staff file reports without a connection.', completed: 'Offline queue with a pending badge, keyboard layout fix.', learned: 'Large uploads fail at the gateway with an unhelpful error.', next_steps: 'Add resumable uploads.' }],
  [1, 1, { request: 'Reduce hand-written API code.', completed: 'Typed client generated from the schema; drafts moved to durable storage.', learned: 'Schema-first clients catch drift at build time.', next_steps: 'Cover the new client with contract tests.' }],
  [2, 3, { request: 'Cut docs deploy time and fix broken links.', completed: 'Incremental generation and slug de-duplication.', learned: 'Duplicate headings silently break anchors.', next_steps: 'Add the link checker to every pull request.' }],
  [2, 0, { request: 'Support two documentation versions.', completed: 'Version switcher in the sidebar, link checker in CI.', learned: 'Missing pages need a sensible fallback, not a 404.', next_steps: 'Archive the oldest version.' }],
];
for (const [p, days, s] of SUM) saveSummary(db, sid(p, days), P[p], s, now - days * D - 8 * H);

// A few unprocessed tool events so the Pending figure shows a real value.
for (let i = 0; i < 3; i++) addEvent(db, sid(0, 0), P[0], 'Edit', { file: 'src/cache/key.ts' }, 'ok');

console.log(`Seeded ${n + 1} observations, ${SUM.length} summaries into ${process.env.RECALL_HOME}`);
db.close();
