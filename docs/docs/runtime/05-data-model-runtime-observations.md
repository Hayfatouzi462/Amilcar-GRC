# Data model observations

The table describes the pinned implementation. Runtime observations are recorded below.

| Object | Shape and source | Identity and lifecycle |
|---|---|---|
| Risk | A two-step assessment in `Task.properties.rm_risk`. `models/rm.ts`, `lib/properties/schemas/rm.ts`. The core schema contains likelihood/impact and treatment fields. | There is no independent risk ID. A candidate reference is `Team.id + Task.id + risk kind` while the risk exists. Risk deletion removes the property and appends deletion history. The task can persist. Delete/re-add can reuse the same slot, so key alone cannot distinguish generations. |
| Task | Numeric `Task.id`, team FK and per-team task number. `prisma/schema.prisma`, `models/task.ts`. | Routes resolve by team slug and task number. Use immutable IDs for future references and verify imports and updates. |
| Task properties | Typed JSON selectors and writers. `lib/properties/`, `models/properties.ts`. | Ordinary field edits preserve the task ID. Dedicated region mutations run serializable transactions. Verify import/replacement and how to detect logical deletion or repeated assignments. |
| Controls and framework mappings | Shipped catalog and static mappings under `lib/csc/`, team JSON for enabled frameworks and statuses, task JSON for assignments. | Key catalog entries by framework version and control ID. Assignment identity depends on the task and native assignment key. Verify disable, rekey and removal. |
| Comments and attachments | Relational comment and attachment rows, task links, attachment bytes in PostgreSQL. `models/comment.ts`, `models/attachment.ts`. | Verify scoped IDs, download permissions, deletion and count after restart. |
| Audit histories | Task and module JSON have actor, event/time and selected before/after detail. Retraced is a separate optional team stream. | Verify each operation independently. Generic control maturity updates and task assignment audit entries should be assessed separately. |

Do not attach a persistent Puzzle edge to a risk slot until its lifecycle and re-creation semantics are verified. No parallel Risk or Control model is required by this finding.

## Observed runtime behavior

- Amilcar Cyber Demo's risk was stored on Task.id 1, task number 1. Northstar had a different Task.id with task number 1. Risk creation and updates kept the owning task ID. The request used the shipped risk name, impact description, owner and treatment fields. Both risk screens displayed their corresponding synthetic risk after hydration. No independent category field surfaced.
- Updating risk changed raw and treated impact from 75 to 50. Readback showed both before/after values in `rm_audit_logs`, with actor, time and event. A temporary risk was deleted from Task.id 5. The task retained ID 5 and its risk audit list retained `created` and `deleted`. A key of team ID, task ID and kind identifies the slot while occupied. The observed deletion leaves a dangling logical reference if a future edge independently targets that slot.
- Updating the task from `todo` to `done` preserved the risk JSON and appended a `task_audit_logs` update with actor, timestamp and before/after status. Property writes through dedicated module routes preserved unrelated records in this test. Re-add and import behavior need separate verification.
- ISO 27001:2022 selection and control maturity persisted in team JSON. Task 1 readback contained `csc_controls_iso-2022` and `csc_audit_logs`. The assignment generated an `added` audit event with actor, time and diff. The maturity update had a status readback. A distinct maturity-change audit event was unverified.
- A comment was accepted and read locally. A text attachment was stored and counted under its owning task. Own-team download returned 500 on this host. Retraced was disabled, so the local histories shown above are the observed sources for the audit results.
