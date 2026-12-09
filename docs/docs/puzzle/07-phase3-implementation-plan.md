# Phase 3 implementation plan

First slice after approval: introduce team-scoped Object and typed Relationship storage and manual RISK → MITIGATED_BY → CONTROL assertions through an API. TASK identities may be registered to establish adapter coverage, with no task edge type until a use case exists. Support one-hop read and deactivation. Keep the current placeholder. Block Risk-edge enablement until lifecycle and roles are proven. If catalog-backed controls do not represent the intended target, resolve that semantic decision before seeding the type.

| Proposed path | Purpose |
|---|---|
| `product/prisma/schema.prisma` | Add five Puzzle models, the provenance and event enums, and two reverse Team relation fields. |
| `product/prisma/migrations/<timestamp>_amilcar_puzzle_foundation/migration.sql` | Additive tables, composite FKs, indexes and SQL-only integrity constraints. |
| `product/lib/amilcar/puzzle/` | Canonical adapters, lifecycle services, policy and input schemas. |
| `product/pages/api/teams/[slug]/amilcar/puzzle/` | Thin session-scoped endpoints. |
| `product/models/rm.ts`, `product/models/properties.ts`, `product/models/task.ts` | Minimal hooks to share the existing transaction with occurrence tracking and retirement for indexed objects. Review all delete paths before relying on this list. |
| `product/__tests__/lib/amilcar/puzzle/`, `product/__tests__/pages/api/teams/amilcar/puzzle/` | Domain lifecycle, DB constraints, contracts and authorization regressions. |

Migration strategy: create additive tables on a fresh and a copied representative database. Preserve existing rows, volume and references. Avoid a whole-domain backfill. Seed one type plus one pair idempotently per enabled team. Introduce lazy identity registration behind a release gate after canonical hooks are in place. Verify migration ordering and checksum against upstream updates. Roll back by disabling feature access and retaining new tables and history. A destructive downgrade requires separate review.

Tests: use real PostgreSQL for composite FKs, uniqueness under concurrency, same-transaction writes and rollback. Exercise updated risks, deletion, identical re-add, import, task deletion, framework disable and re-enable, and replay after a partial failure. Use two independent teams and OWNER, ADMIN, MEMBER and AUDITOR. Verify malformed queries, inaccessible endpoints, lifecycle races, idempotency, audit actor attribution, redaction of counts and cursor replay across teams. Run existing Phase 1B and Phase 2 smoke, Jest, lint, typecheck, and a production build using an isolated build database.

Decisions required: control catalog semantics versus actual implementation, stricter MEMBER read behavior and manual write authority, approved task/team retirement and retention workflow, catalog alias policy, and handling of taxonomy customization. Verify full mutation coverage and team-scoped data restoration before durable references are enabled.

