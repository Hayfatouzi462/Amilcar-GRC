# Current domain object audit

Source paths refer to `product/`. Runtime observations come from the [Phase 1 data audit](../runtime/05-data-model-runtime-observations.md) and [Phase 1B hardening](../runtime/08-baseline-hardening.md).

| Kind | Canonical locator and ownership | Initial disposition and lifecycle |
|---|---|---|
| Task | `Task.id` plus immutable owner `Task.teamId`. Human route uses team slug and task number. `prisma/schema.prisma`, `models/task.ts`. | Eligible. Resolve by teamId and id. Task status or title updates preserve identity. Missing task blocks reads immediately. Verify deletes and restore/import semantics before enabling writes. |
| Risk | One `rm_risk` slot on the owning task. `models/rm.ts`, `lib/properties/schemas/rm.ts`. `rm_audit_logs` records changes. | Eligible only after atomic occurrence tracking. Updates preserve the occurrence. Delete removes the slot while task and audit may remain. Re-add gets a new ID. `pages/api/teams/[slug]/rm/import.ts` creates a new task already containing the slot. |
| Framework control | Versioned framework key plus control ID, materialized separately for each team where the framework is enabled. Catalog in `lib/csc/frameworks/`; enabled state and status in Team JSON via `models/team.ts` and property selectors. | Eligible as a catalog-backed team control, subject to an approved key policy. Status changes preserve identity. Disabling a framework hides its control endpoints. Explicit catalog rekeys need a verified alias or retire-and-create decision. |
| Control assignment | Task property mapping from task to catalog control. `models/csc.ts`, `lib/properties/selectors.ts`. | Defer projection. It shows assignment, not implementation or mitigation. Verify both native provenance and removal behavior before promoting it to an edge. |
| Requirement/framework | Static catalog and crosswalk in `lib/csc/frameworks/` and `lib/csc/framework-mappings.ts`. No independent requirement row in the inspected Prisma schema. | Defer independent requirement endpoints. Confirm canonical catalog grain and ownership. Avoid representing the same catalog item as an independent requirement solely to create a link. |
| Asset | Fleet-backed devices. Local models `FleetConnection` and `FleetEnrollment`; resolution through `lib/fleet/`. | Defer. Verify stable remote device and tenant mapping, removal/reprovisioning, plan gates and behavior during connector outages. Device identity does not establish a canonical business asset. |
| Privacy | Task JSON slots PIA, RPA and TIA, maintained by `models/pia.ts`, `models/rpa.ts`, `models/tia.ts`. | Defer. Inventory slot deletion, import and permission semantics before adding occurrence tracking. |
| Process and evidence | The schema has task attachments, with Phase 1B scoped bytes access. No dedicated process or governed evidence record was found. | Defer. A task attachment does not establish an evidence lifecycle or a process identity. |

The audited application risk routes and import are known writers. Before implementation, inventory other property writers, imports, maintenance commands, task deletion and database restore paths. Direct database edits and whole-JSON replacement are outside supported runtime mutation and must be handled by controlled reconciliation.

Task ownership immutability is a launch prerequisite. The task metadata schema explicitly excludes direct property writes, and `models/task.ts` forwards metadata to Prisma after selecting a task by slug and number. Verify that accepted mutations preserve Task.id and Team.id association before enabling reference creation. Re-resolve the canonical row within the current team on every read even after this invariant is established.

