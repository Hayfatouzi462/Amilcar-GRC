# Phase 3A implementation

## Schema and rollout

The product schema adds PuzzleObject, PuzzleRelationshipType, PuzzleRelationshipTypePair, PuzzleRelationship and PuzzleRelationshipEvent. The last table journals both object and relationship transitions. Both endpoint lookups and the type pair use composite tenant keys. PostgreSQL checks one active identity per canonical locator, one active assertion per provenance key, actor attribution, and event subject and timestamp consistency. Prisma holds the relational model and the migration adds the SQL-only constraints and triggers.

Risk registration and retirement run inside the canonical Task transaction. The Task trigger covers new risks on task insertion, risk addition or editing in task properties, risk removal and task deletion. It preserves an active Puzzle Risk UUID across edits. Re-creation allocates the next generation with a new UUID. A registered TASK uses a different kind and UUID. The trigger also prevents mutation of Task primary ID or team ownership. Supported writes were found to retain both. The migration backfills currently occupied risk slots and leaves canonical data intact. Read adapters still validate risk shape and catalog availability. Out-of-band writes and restores need an explicit identity reconciliation policy.

The audit journal records registration, object deactivation, relationship creation and relationship deactivation. Automatic transitions use a system actor and manual relationship transitions capture the authenticated user. Audit rows are append-only while the team exists. Permanent team deletion cascades through its index and assertions as approved.

The existing Phase 1B database was initialized by schema push and has no Prisma history. The additive SQL was applied directly to that fixture database inside a transaction rather than running old migrations against it. During verification the two new endpoint FK delete actions were aligned with the final cascade design. The original Phase 1 database and Docker volume were preserved. The final versioned migration is for the normal migration-backed deployment path.

## API and UI

Base path: `/api/teams/[slug]/amilcar/puzzle`.

| Method and suffix | Behavior |
|---|---|
| GET `/candidates` | Authorized Risk choices and enabled Control options for authors. |
| GET `/objects/[id]` | Endpoint-authorized Object 360. |
| GET `/objects/[id]/relationships` | Authorized incoming and outgoing assertions. |
| POST `/objects` | Register a scoped TASK or enabled CONTROL identity for an authorized author. |
| POST `/relationships` | Create a manual mitigation from a Puzzle Risk UUID and an enabled catalog Control reference. An active duplicate returns the existing ID. |
| DELETE `/relationships/[id]` | Deactivate a manual assertion and append history. Repeat requests remain successful while both endpoints remain accessible. |

The UI offers a Risk selector, Object 360 identity and provenance, incoming and outgoing lists, and author controls for OWNER and ADMIN. MEMBER and AUDITOR have no author actions. Risk read requires existing task and rm permission and Control read requires existing csc permission, so default MEMBER does not see Risk or Control entries while AUDITOR can read but cannot write. Bearer ADMIN context is excluded. Endpoints re-resolve the canonical team, record and domain permission. Foreign and missing identifiers share a 404.

Known limits include 100 Risk choices and 100 visible assertions per direction, with no pagination or arbitrary graph traversal. Controls use their canonical catalog identifiers. The UI is single-hop and the link is an authored assertion rather than evidence of effectiveness. No public history endpoint, AI producer, graph canvas or other relationship types are included.

## Verification commands

- `npm run check-types`, `npm run check-lint`, `npm test -- --runInBand` and `npm run build` against a fresh isolated build database.
- `node --env-file=.env tests/integration/puzzle-foundation.cjs` verifies the Phase 1B fixture database in a rolled-back transaction.

The PostgreSQL integration test passed same-team and kind constraints, an edit retaining its Risk UUID, deletion and re-creation, append-only audit protection and the permanent-team cascade. The live app at port 4006 passed the two-team and four-role checks, duplicate and invalid-kind behavior, retirement and recreation, and actor/timestamp checks. Edge authored a mitigation through the UI, displayed it in Object 360 and the API confirmed the reciprocal incoming relationship. The smoke run used one new synthetic task and restored the temporary credentials it used.

Prisma validation, lint, type checking, 261 Jest tests in 38 suites, and the production webpack build passed. All 18 migrations applied to a fresh, separate build database. The build retained existing i18next, middleware and page-data warnings. Git diff validation passed. Phase 3A remains uncommitted on `amilcar/product-shell`.
