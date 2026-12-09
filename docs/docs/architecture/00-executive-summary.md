# Executive summary

Use Unicis Platform CE as the provisional Amilcar foundation and advance to a clean local deployment. The earlier prototype established domain vocabulary and workflows. Reuse can now avoid rebuilding team membership, authentication, risk assessments, control mappings, privacy assessments and task collaboration. Unicis is the preferred candidate because these workflows have implementation evidence and its root license is Apache-2.0. Production adoption depends on deployment, isolation, integration, upgrade and component-license validation.

Amilcar should differentiate with Puzzle, starting with Object 360 and typed, auditable relationships across existing domains. Risks and control assignments already live in task properties in Unicis. Adapters must preserve those records and their lifecycle. Fleet provides a device-oriented asset surface. Confirm whether it meets asset requirements before introducing canonical business asset records.

GigaChad and OpenGRC provide architecture and workflow references. grcskills is a future optional AI input. Keep each checkout isolated and treat the AI layer as a drafting and retrieval aid with accountable humans making decisions.

See [source audit](02-unicis-as-is-architecture.md), [capability matrix](03-capability-matrix.md), [Puzzle recommendation](06-puzzle-object360-concept.md) and [Phase 1 task](10-implementation-roadmap.md).

## Technical risks

| Risk | Gate |
|---|---|
| Privileged API-key context and inconsistent authorization at extension boundaries | Prove actor-bound reads and writes across two teams, then require authorization for each endpoint and graph expansion. |
| Task JSON identifiers can change meaning across delete, import or framework rekey operations | Verify stable references and reconcile stale projections before exposing Object 360. |
| Fleet, Svix and Retraced are separate integration dependencies | Document which capabilities work in the clean deployment and verify any required service independently. |
| API and schema drift across upstream versions | Pin the deployed commit and rehearse upgrades against pre-existing data and adapter contract tests. |
| Framework data, assets and dependencies may carry separate terms | Review the shipping manifest and attribution before commercial delivery. |
