# Extension strategy

Keep upstream checkout pristine as the baseline. Put Amilcar modules, dependencies and migrations under separate ownership. Prefer a sidecar for capabilities that can use supported APIs with equivalent identity and authorization. Use a thin host adapter only where an authenticated UI mount, domain policy access or lifecycle event has no stable external seam.

| Surface | Proposed contract |
|---|---|
| Modules | Separate application packages for Amilcar domains and Puzzle. Domain adapter exposes resolve, scoped search, authorization and lifecycle handling. |
| Prisma | Extension-owned endpoint references, relationships, projection metadata and audit journal. Isolate migration ownership. Avoid changes to upstream columns and enums. |
| API | Versioned Amilcar namespace such as /api/amilcar/v1, with actor and tenant derived from authenticated context. |
| UI | Dedicated Amilcar routes and a small navigation seam. Use authorized canonical links and documented branding configuration where available. |
| Events and hooks | Prefer existing events only after proving payload, scope and delivery semantics. Use idempotent jobs, reconciliation and transactional outbox for extension-owned changes. |
| Adapters | Scope by tenant and check each canonical kind against domain authorization. Batch reads and fail closed when a contract breaks. |
| Upgrades | Pin upstream SHA and image digest, review schema and API diffs, rehearse restore and migration on a disposable data copy, then run compatibility and two-team isolation tests. |

High-maintenance changes include rewrites of session and permissions, wholesale navigation or page forks, direct edits to upstream migrations, hot patches to core models, and integrations built on undocumented internal database joins. Document any indispensable host patch with its owner, justification, tests and removal conditions. Regression fixtures should cover pre-existing data, team membership removal, object deletion, role changes, and projections across a version upgrade.

The current bearer path in `lib/api-key-auth.ts` yields an ADMIN context. A sidecar cannot infer the user's permissions from that credential. Use an actor-bound backend contract or a thin host adapter that applies the same domain policy to authenticated users. Existing task events in `lib/tasks/task-events.ts` and Svix in `lib/svix.ts` are candidates for projection triggers. Verify event completeness for JSON edits, imports and deletes and include reconciliation for missed events.
