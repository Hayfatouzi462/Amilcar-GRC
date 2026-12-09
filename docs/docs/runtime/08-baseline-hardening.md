# Phase 1B baseline hardening

## HTTP security semantics

- 401 means there is no valid credential for the request. The existing bearer verifier rejects invalid, revoked, expired or otherwise unusable keys with 401.
- 403 means a current team member lacks the requested resource/action permission.
- 404 means the requested object is unavailable within the caller's authorized scope. A session with no membership gets the same result for a foreign team and an unknown team.
- 500 is reserved for unexpected failures. Log details server-side and send a generic response.

The pinned baseline is `873e8685779b9779d1d90ab6b7332b59cf293b36`. Product changes belong to `product/` on `amilcar/baseline-hardening`. Runtime checks use a logical copy of the original Phase 1 fixtures in `unicis_phase1b`, served on loopback port 4003. The original DB and volume are retained. The production build uses the separate migration-backed build database.

## Baseline reproductions and root causes

| Blocker | Reproduction | Expected | Baseline evidence and source |
|---|---|---|---|
| A. Production CSS | Run `npm run build` with the separate build database. | Successful webpack build. | Next's dependency-global-CSS error traces `@uiw/react-markdown-preview/esm/styles/markdown.css` and editor component CSS through `components/shared/uiw/Markdown.tsx` and IAP administration. The existing `next.config.js` loader pattern only matches forward-slash dependency paths. |
| B. Authorization | Team A session GET `/api/teams/northstar-finance-demo/tasks/1`. Team A AUDITOR PUT `/api/teams/amilcar-cyber-demo/tasks/1` with a normal status update. | 404 and 403 respectively. | Both returned 500. Prisma logged P2025 at `models/team.ts` because `findFirstOrThrow` models missing membership as an exception. The task handler let rejected promises reach Next, including the 403 from `throwIfNotAllowed` in `models/user.ts`. |
| C. Attachment | Multipart POST to Team A task 1 attachments with a synthetic text file, then GET the returned attachment by its stored ID. | 200 with stored bytes. | Upload returned 200 and task readback found the row. Download returned 500. The attachment route logged `ENOENT` while opening `C:\tmp\phase1b-baseline.txt`, because it stages existing DB bytes in a hard-coded POSIX temp path. |

## Selected fixes and upstream impact

| Area | Change and compatibility |
|---|---|
| Build | Follow the existing UIW Next integration. Match native slash and backslash paths in the existing narrowly scoped `next-remove-imports` filter and load the two legitimate global stylesheets from `pages/_app.tsx`. Moving only the explicit imports would leave vendor imports unfiltered on Windows. Additional transpilation, adapter replacement and vendor patching add maintenance without addressing the existing filter directly. Markdown components, versions and lockfile are preserved. [UIW Next integration](https://uiwjs.github.io/next-remove-imports/) |
| Access | Nullable team membership lookup, typed 401/404 errors, reusable API error boundary on the affected task/control/import routes and sanitized error responses for core team routes. Direct task pages check membership and task read permission during SSR. Expected denials keep meaningful statuses and unexpected exceptions log server-side. RBAC permissions and bearer ADMIN context are preserved. |
| Attachments | Send stored DB bytes directly, with a UTF-8 attachment filename and private no-store response. Resolve reads and deletes through attachment ID plus owning team and task number. Resolve the upload parent from the scoped route. Existing multipart clients can keep sending their legacy task ID field. No schema, filesystem storage or dependency migration is required. |
| Regressions | Added route and model assertions for 403, a uniform 404 before foreign task reads and writes, scoped attachment lookups/deletes and exact binary response with a portable download header. The production command is the CSS regression gate. |

All changed product source and test files are **GENERIC UPSTREAM BUG FIX**. There are zero **AMILCAR-SPECIFIC CHANGE** product behaviors. `product/` is an uncommitted worktree. The documentation remains outside the upstream checkout.

## Quality gates

| Gate | Result |
|---|---|
| Production `npm run build` | PASS, exit 0. The prior @uiw CSS errors disappeared. The build reported existing Edge API, middleware deprecation, i18next and page-size warnings. |
| `npm run check-lint` and `npm run check-types` | PASS. |
| `npm test -- --runInBand` | PASS, 36 suites and 252 tests. |
| Repository-wide `npm run check-format` | Existing failure on Windows. Prettier reported 1,051 files on pristine upstream and 1,018 on the product worktree. Formatting outside the touched files remains outside this change. |
| `npm run check-i18n` | Existing failure in both worktrees due to missing translated keys such as `fr/common: required`. |

The default upstream Playwright configuration fixes the server to port 4002, where the pristine Phase 1 server runs. Browser navigation and live HTTP checks instead targeted the separate product instance and copied data.

## Live regression

| Check | Result |
|---|---|
| Credentials and roles | Both synthetic team owners, ADMIN, MEMBER and AUDITOR signed in. ADMIN and MEMBER retained allowed own-team writes. |
| Tenant boundaries | Anonymous task API returned 401. Both owners read their own fixtures. Foreign and unknown team reads returned identical 404 JSON responses. Cross-team task writes and direct foreign pages returned 404 in both directions. |
| Auditor | Risk, task, control, member and API-key writes returned 403. |
| Domain behavior | ISO 27001:2022 selection, control status, task creation and status, comments and risk create/update/delete worked. Task and risk audit entries persisted. Risk removal preserved the backing task. |
| Attachments | Upload and Windows download returned 200. The downloaded bytes matched the upload. Foreign-team and missing attachments returned identical 404 responses. |
| API keys | Same-team read and write returned 200. Foreign-team and revoked keys returned 401. Scoped and read-only keys remain future design. |
| Persistence | Restarted the built web app and Graphile worker against the same copy. Health returned 200 on both ports. Phase 1B retained two teams, five users, ten tasks, six risks, two comments and three attachments. Digests matched before and after restart. The original Phase 1 fixture snapshot matched its saved baseline. |

## Product file inventory

Every file listed here is classified as GENERIC UPSTREAM BUG FIX.

- `__tests__/models/team.spec.ts`
- `__tests__/pages/api/teams/tasks/taskNumber.spec.ts`
- `components/shared/uiw/Markdown.tsx`
- `lib/teams.ts`
- `models/attachment.ts`
- `models/team.ts`
- `next.config.js`
- `pages/_app.tsx`
- `pages/api/teams/[slug]/api-keys/[apiKeyId].ts`
- `pages/api/teams/[slug]/api-keys/index.ts`
- `pages/api/teams/[slug]/csc/[iso]/index.ts`
- `pages/api/teams/[slug]/csc/index.ts`
- `pages/api/teams/[slug]/csc/iso.ts`
- `pages/api/teams/[slug]/index.ts`
- `pages/api/teams/[slug]/members.ts`
- `pages/api/teams/[slug]/permissions.ts`
- `pages/api/teams/[slug]/pia/import.ts`
- `pages/api/teams/[slug]/rm/import.ts`
- `pages/api/teams/[slug]/rpa/import.ts`
- `pages/api/teams/[slug]/tasks/[taskNumber]/attachments.ts`
- `pages/api/teams/[slug]/tasks/[taskNumber]/comments.ts`
- `pages/api/teams/[slug]/tasks/[taskNumber]/csc.ts`
- `pages/api/teams/[slug]/tasks/[taskNumber]/index.ts`
- `pages/api/teams/[slug]/tasks/[taskNumber]/pia.ts`
- `pages/api/teams/[slug]/tasks/[taskNumber]/reactions.ts`
- `pages/api/teams/[slug]/tasks/[taskNumber]/rm.ts`
- `pages/api/teams/[slug]/tasks/[taskNumber]/rpa.ts`
- `pages/api/teams/[slug]/tasks/[taskNumber]/tia.ts`
- `pages/api/teams/[slug]/tasks/import.ts`
- `pages/api/teams/[slug]/tasks/index.ts`
- `pages/api/teams/[slug]/tasks/reorder.ts`
- `pages/api/teams/[slug]/tia/import.ts`
- `pages/teams/[slug]/tasks/[taskNumber]/index.tsx`
- `__tests__/pages/api/teams/tasks/attachments.spec.ts`
- `lib/api-errors.ts`

## Puzzle architecture blocker

Risk is stored in `Task.properties.rm_risk`. Deletion can leave the original task and remove the risk property. A task ID identifies the backing task and cannot establish stable risk identity across deletion and re-creation.
