# Phase 3C: Canonical domain context in Object 360

Puzzle stores identity, relationships, provenance and audit history. Object 360 reads current business data at request time through `product/lib/amilcar/puzzle/domain-context.ts`. This phase adds no Puzzle columns, migrations, object types or relationship types.

## Canonical sources and fields

| Domain | Source | Object 360 |
| --- | --- | --- |
| Risk | The current `Task.properties.rm_risk` slot on the team-owned task, validated by `getRmRisk` | Risk name, task number, impact description, asset owner, raw likelihood and impact percentages, treatment text and treatment progress percentage |
| Control | The exact enabled CSC framework and control in `lib/csc/frameworks`, with implementation status from `getTeamCscStatuses` | Framework, catalog identifier, localized code, title, section, requirements or guidance, and explicitly stored implementation status |

Risk likelihood, impact and treatment progress display the stored values, including zero. Empty optional text is omitted. The canonical Risk schema requires both numeric assessment inputs, so malformed or partial legacy slots are considered unavailable under the existing domain validation. The model has no stored rating, severity, category, Risk-specific timestamps or independent Risk owner identity. The asset owner is the domain's free-text value. Task timestamps, treatment cost and treated likelihood and impact are outside the inspector projection. No Risk rating badge is shown.

The Control adapter returns the framework, Control ID and section ID used by the product's existing CSC localization bundles. The inspector resolves localized catalog display text from those bundles and displays implementation status using the existing CSC status labels. Missing guidance or status is omitted. The existing CSC default of Unknown is not substituted for missing stored status. A Control node uses the localized code and title, while the Relationship Explorer retains concise business labels.

## Authorization and lifecycle

The existing Puzzle API authenticates the session and resolves team membership. The read service rechecks membership and role in the read transaction and selects the root by both team ID and Puzzle ID. Risk resolution requires task and RM read access and a tenant-scoped task lookup. Control resolution requires CSC read access and an enabled exact catalog match. Additional Control business fields require team read access, matching the CSC status endpoint. Relationship and History queries retain the Phase 3B visibility and cursor rules.

Unresolvable, retired, unauthorized and cross-team objects have the same Object 360 404 response. The inspector displays a localized generic source-unavailable state for that response. Disabled frameworks, missing controls and residual statuses from disabled frameworks cannot return canonical context. Re-enabling the same framework resolves the same exact key if the control still exists. No replacement is selected automatically. Puzzle history stays stored, with current endpoint visibility governing which events are returned.

Editing a Risk changes the next Object 360 read under the same Puzzle UUID. Deleting it retains the Phase 3A retirement and outgoing relationship deactivation behavior. Retired identities cannot resolve a Risk later added to the same task.

## API and performance

The existing `GET /api/teams/[slug]/amilcar/puzzle/objects/[id]` response includes an optional `businessContext` payload for the selected root. Objects and relationship endpoints keep their existing identity summary shape. Candidate, Explorer, History and relationship continuation reads skip the rich projection. The workspace fetches one root with its existing graph request and fetches rich Control context only when selected. The existing read-scoped endpoint cache deduplicates relationship endpoint resolution within a page. Control resolution uses the in-process catalog and the team properties already selected in the read transaction. The browser makes no additional owning-domain requests for context.

## Verification

Jest service tests cover canonical value projection, zero preservation, stable identity across an edit, deletion and malformed-slot handling, disabled Control framework and missing catalog entries, residual deployment status, domain read permissions and foreign-team IDs. The workspace test exercises localized Risk and Control fields against the shipped A.8.5 catalog entry. The existing rollback-scoped PostgreSQL integration test covers Risk lifecycle, tenant and kind integrity, audit append-only protection and team cascade.

The demo exercises the portal-access Risk and A.8.5 Secure authentication at `http://127.0.0.1:4002/teams/amilcar-cyber-demo/amilcar/puzzle`.


Prisma validation, lint, type checking, 306 Jest tests in 41 suites, the rollback-scoped integration test and Git whitespace validation passed. The Next.js production webpack build passed. The standard build wrapper stopped at Prisma P3005 because the existing demo schema has no migration baseline. It was left intact.

Browser verification covered both inspectors and graph nodes, Relationship Explorer, History and French labels. OWNER and ADMIN could open the authoring dialog and submit an idempotent request for the existing mitigation. MEMBER received the empty graph and 404s for both objects. AUDITOR could read context. Both non-author roles received 403 on relationship creation. A foreign team member received 404 for the demo page and both Object 360 objects.
