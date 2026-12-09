# Phase 3E precise source navigation

Object 360 uses the same permission-gated `businessContext.navigation` contract as Phase 3D. The adapter adds precise selectors to the existing application-relative hrefs. Puzzle persists neither URL state nor canonical domain data.

| Source | URL | Destination |
| --- | --- | --- |
| Risk | `/teams/{slug}/tasks/{taskNumber}?tab=risk-management` | Opens the exact owning task with its Risk Management tab active. |
| Control | `/teams/{slug}/csc?framework={framework}&section={sectionId}&control={controlId}` | Opens the framework and its section with only the matching Control in the existing table, visibly selected. Clear filter returns to the full section. |

The team slug comes from the authorized team record. Risk uses the task number and a fixed tab token. Control uses framework, section and Control IDs from the exact enabled catalog entry. Changing business names or locale leaves these identifiers intact. Next.js preserves the active locale on navigation.

## Destination authorization and query validation

The Task page independently verifies membership and task read access. The Risk selector also requires RM read access and a valid, current Risk slot on the task. The server checks the numeric task number against the authorized team ID and reads only the task properties for this decision. Missing or deleted Risks, malformed task numbers, repeated selectors containing the Risk token, and missing authorization all return the standard 404. Unrecognized tab values open the existing default task view. Ordinary task access remains governed by task permissions, and the Risk tab is hidden when RM read is denied.

The CSC page independently verifies membership and CSC and team read access. An exact request must identify one enabled framework, one section in that framework and one Control in that section. Duplicate, unknown, disabled or mismatched exact selectors return the same 404. Existing framework and section navigation still works, with invalid non-exact selectors safely falling back. The table only accepts a focused Control when the current router state and enabled catalog still match the validated server selection.

The current permission matrix allows OWNER, ADMIN and AUDITOR to open both precise destinations. MEMBER can still read ordinary tasks and cannot open the Risk or CSC destination. Foreign-team URL substitutions fail before the destination resolves a source.

## History and lifecycle

Refresh and direct entry resolve both precise URLs on the server. Browser Back and Forward restore the selected view from the URL. Leaving exact Control focus through the filter UI adds a browser history entry so Back restores the exact Control. Existing task tabs other than the precise Risk entry retain their normal interaction.

Puzzle continues to withhold source links for deleted or retired Risk identities and disabled or missing Controls. A Risk bookmark is scoped to the owning task and its current Risk slot. If a new Risk is later added to the same task, the bookmark reaches that current record under the caller's authorization. Puzzle retains its existing separate occurrence identity.

## Verification

Tests exercise the revised Puzzle hrefs, direct destination authorization for the four roles, tenant scoping, invalid and repeated selectors, missing Risk state, disabled frameworks, and ordinary routes. The PostgreSQL Puzzle integration test uses rollback-scoped fixtures. The production build uses the existing isolated `unicis_phase3a_build` database. The demo database is preserved.

[Production demo](http://127.0.0.1:4004/teams/amilcar-cyber-demo/amilcar/puzzle)


Prisma validation, lint, type checking, 320 Jest tests across 42 suites, the PostgreSQL integration test and Git whitespace validation passed. The production webpack build passed using direct Prisma, OpenAPI and Next.js steps. Prisma found all 18 existing migrations applied to the isolated build database. The standard npm wrapper was not rerun because Phase 3D reproduced its Windows TSX launcher failure.

Playwright verified the portal-access Risk and A.8.5 Secure authentication in the production preview. Both Puzzle links, refresh, Back and Forward passed in English and French. Clearing the exact Control filter and going Back restored focus. Direct-URL checks passed for all four roles, ordinary routes, invalid tab fallback, missing Risk, duplicate and mismatched selectors, and foreign slugs and Puzzle IDs.
