# Phase 3D domain deep links

Object 360 links authorized users to the existing Unicis pages that own selected Risks and Controls. Puzzle stores identity, relationships, provenance and audit history. The destination is derived on each selected-object read, with no stored URL, schema change or duplicate canonical identifier.

## Supported destinations

| Source | Existing route | Landing behavior |
| --- | --- | --- |
| Risk | `/teams/{slug}/tasks/{taskNumber}` | Opens the exact owning task. The Risk Management table already uses this route. Open the task's Risk Management tab to see the record. The existing task route has no URL parameter for selecting that tab. |
| Control | `/teams/{slug}/csc?framework={framework}&section={sectionId}` | Selects the enabled framework and filters to the catalog section that contains the control. The existing Cybersecurity Controls page has no single-Control deep link. The control may be on a later page of the filtered table. |

Task numbers come from the validated Risk's owning task. The Control route uses the framework and section identifiers from the exact enabled catalog entry. Titles and translated labels play no part in destination selection. The same application-relative route works from both locales. The client preserves the active locale through Next.js navigation.

## Authorization and API

The existing Object 360 API authenticates the session and verifies membership. The read transaction rechecks membership and role and retrieves the Puzzle object by both team ID and Puzzle UUID. The adapter applies the owning-domain permissions, resolves the Risk or Control, and derives the href from the same transaction's canonical team slug and source. Risk requires task and RM read permission. Control requires CSC read permission and team read permission for business context. The destination applies its own existing route and data-access checks when opened.

The selected object's `businessContext.navigation` contains `href` and `labelKey`. The inspector renders a secondary link below the business context. Graph nodes and Explorer endpoints still select Object 360. Candidates, relationship continuation, Explorer, and History have no source actions. Link construction reuses the selected adapter result and performs no extra database or catalog lookup.

OWNER, ADMIN and AUDITOR have both underlying read permissions in the current policy. MEMBER has neither module read permission and receives no source action. Foreign, unknown, retired, disabled and inaccessible sources return the existing indistinguishable 404 when the selected object cannot be resolved. The inspector shows the generic source-unavailable state, with no canonical source identifier or link. Puzzle history is retained and its established endpoint visibility applies.

## Verification

Service tests check exact hrefs, stable Risk navigation across edits, canonical Control identifiers, all four roles using the product permission matrix, and uniform denial for foreign and unknown IDs. Existing lifecycle tests cover deleted Risks and disabled or missing Controls. Workspace tests verify both localized action labels and the same canonical hrefs in English and French. The existing rollback-scoped PostgreSQL Puzzle test covers identity, relationship, tenant and audit integrity.

The demo uses the portal-access Risk and A.8.5 Secure authentication at `http://127.0.0.1:4004/teams/amilcar-cyber-demo/amilcar/puzzle`. Production build verification uses the separate `unicis_phase3a_build` database. The demo database is left intact.

Prisma validation, lint, type checking, 313 Jest tests across 41 suites, the PostgreSQL Puzzle integration test and Git whitespace checks passed. Prisma Client generation and migration deployment ran against the isolated build database, which had all 18 migrations applied. The standard build wrapper then stopped in the TSX launcher with Windows `uv_os_get_passwd` ENOMEM. Generating the same OpenAPI JSON directly from the existing YAML and running the production Next.js webpack build separately succeeded.

Playwright verified the production preview with the current demo records. OWNER, ADMIN and AUDITOR followed both links, opened the exact task's Risk Management tab and found A.8.5 in the framework section. Both French labels and French destination URLs worked. MEMBER had no links and received the same response for known and unknown Puzzle IDs. A user from the other demo team received 404 for both Puzzle objects and destination routes, including attempts to use the same IDs under the other team's slug.
