# Runtime validation

| Check | Status and evidence |
|---|---|
| Docker engine and PostgreSQL | PASS. PostgreSQL 18.6 accepted connections on dedicated database `unicis_phase1`. |
| Prisma client and schema | PASS. Prisma 7.10.1 generated the client and `db push` synchronized the schema. Catalog query returned 25 public tables including Team, TeamMember, User, Task, Comment, Attachment and ApiKey. |
| Locked npm install | PASS on retry with 2,075 packages. Initially the sqlite3 Windows prebuild aborted and node-gyp 11.5.0 reported no supported Visual C++ toolset. Cached the exact sqlite3 5.1.7 Windows x64 N-API v6 release binary, then reran `npm ci --prefer-offline --no-audit --no-fund --foreground-scripts`. |
| Web startup | PASS. Next.js 16.3.8 Ready on `http://127.0.0.1:4002`. `GET /api/health` returned 200 and version 0.3.0. |
| Worker startup | PASS after ignored env adjustment. Initial startup failed with Resend `Missing API key`. With a non-credential placeholder and loopback Resend URL, Graphile connected and registered three task handlers. |
| Credentials | PASS. Signup returned 201 for both creators. Credentials callback and session read returned 200 and yielded distinct user IDs. Signup used synthetic `example.com` identities. |
| Two-team isolation | PARTIAL. Synthetic lists were scoped. Four cross-team task list/detail requests returned 500 without foreign fixtures. Cross-team page requests returned 200 without the foreign fixture. See [tenant evidence](04-tenant-isolation.md). |
| Risk management | PASS for API CRUD. Created both assessments, changed raw and treated impact from 75 to 50 for Team A, and deleted a temporary risk while preserving its task. No separate category field was required or introduced. |
| Framework, controls and SoA | PASS for selected ISO 27001:2022, stored `planned` status and assigned a shipped control ID to Task 1. Browser exported an 18,105-byte XLSX locally. |
| Tasks and comments | PASS for task creation, reading, status update and comment create/read. The pinned Prisma task model has an author and no supported assignee field surfaced in this validation. Control-to-task assignment was verified separately. |
| Attachment | PARTIAL. Multipart upload with the task ID returned 200 and the attachment appeared on task readback. Download returned 500 on Windows. The handler stages downloads in a hard-coded `/tmp` path. No external storage was used. |
| Auditability | PASS for observed task/risk changes and control assignment history. Centralized Retraced stream was disabled. See [data observations](05-data-model-runtime-observations.md). |
| API keys | PASS for same-team read/write, cross-team rejection and revocation. The negative test got 401. See [RBAC and key evidence](03-rbac-validation.md). |
| Restart and persistence | PASS. Web and worker were stopped with their console interrupt and restarted against the same PostgreSQL container and volume. Health returned 200 and Graphile reconnected. |

Next dev emitted the upstream middleware deprecation warning and OpenTelemetry diagnostic logger warnings. Invitation email attempts against the intentionally unreachable local delivery endpoint returned 500 after persisting invitation records. Role acceptance was completed using the application's authenticated invitation list and acceptance APIs. The synthetic credential hashes were refreshed in the dedicated DB when test processes needed to re-use credentials that had existed only in memory. Application records and membership changes were exercised through the application APIs.

## Quality gates

| Command | Result |
|---|---|
| `npm run check-lint` | PASS, with Babel's large-file formatting note for the framework mapping file. |
| `npm run check-types` | PASS. |
| `npm test -- --runInBand --runTestsByPath __tests__/lib/prisma-transaction.spec.ts __tests__/src/mcp-server/task-properties.spec.ts` | PASS, 2 suites and 6 tests. |
| `npm run build` | BLOCKED at webpack. All 17 migrations applied to the separate `unicis_phase1_build` DB and TypeScript completed. Next rejected global CSS imports from `@uiw/react-markdown-preview/esm/styles/markdown.css` and `@uiw/react-md-editor/esm/components/{DragBar,TextArea}/index.css`, reached through `components/shared/uiw/Markdown.tsx` and IAP administration. Exact message was `Global CSS cannot be imported from within node_modules.` |

Automatic approval review initially rejected standalone OpenAPI generation over a potential tracked-file write. Git inspection proved `public/openapi.json` is untracked and ignored by `.gitignore:25`. The verified upstream predev and build hooks subsequently generated it.

## Persistence after restart

The read-only snapshot before and after restart matched: 2 teams, 5 users, 5 memberships (2 OWNER, 1 ADMIN, 1 MEMBER, 1 AUDITOR), 9 tasks, 6 risks, 1 comment, 1 attachment and 0 remaining test API keys. Checksums of team JSON (including control state), task IDs and JSON, attachment bytes and the ignored environment matched. The database and volume were retained. The restarted web and worker remained active at the end of validation.
