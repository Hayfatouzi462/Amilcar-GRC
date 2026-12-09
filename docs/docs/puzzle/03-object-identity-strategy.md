# Object identity strategy

A Puzzle object ID is an opaque UUID. `teamId`, `kind`, `canonicalKey` and `generation` identify a specific domain occurrence. Store no full task, risk or control content in Puzzle. Canonical keys are normalized server-side by registered adapters.

| Kind | Canonical key | Lifecycle rule |
|---|---|---|
| TASK | Decimal Task.id | Generation 1 for a new canonical ID. Missing task is immediately excluded. Hard deletion retires any indexed object and incident relationships. A restore that reuses IDs requires an explicit policy. |
| RISK | Decimal backing Task.id | Generation identifies occupancy of the risk slot. Field edits preserve the UUID. Removal retires it. Re-creation uses a new UUID and incremented generation, even if content is identical. |
| CONTROL | Versioned framework key and control ID, encoded as an unambiguous tuple | Generation 1 for the catalog item. Framework disable hides availability, and re-enable restores visibility for the same catalog identity. Published replacement with distinct identity creates a new object. |

For risk, capture absent-to-present, present-to-present and present-to-absent from the persisted value in the same serializable transaction as the canonical write. Use the existing `models/rm.ts` and `models/properties.ts` boundary with the transaction client passed to an Amilcar lifecycle adapter. The first create (or first authorized reference to a pre-existing occupied slot) establishes a generation. A delete of an indexed occurrence sets retiredAt and deactivates active incident assertions with audit events in the same transaction. Re-add creates the next generation. Unindexed historical transitions have no Puzzle references to preserve. New-task risk imports can be indexed lazily as their task IDs are new.

Use a partial unique index for one nonretired object per team, kind and canonical key. Serialize generation allocation and retry serialization conflicts in the existing transaction pattern. Read-side canonical checks still fail closed. Reconciliation may retire a stale object or quarantine an ambiguous one. It cannot infer a missed remove-and-replace if only the final JSON was observed. Never infer identity from titles, payload equality or audit timestamps. Any unverified mutation path blocks rollout of durable Risk edges.

