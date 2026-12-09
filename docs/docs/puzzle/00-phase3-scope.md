# Phase 3 scope

This is the accepted design scope. The subsequent approved vertical slice and its differences from the design are recorded in [Phase 3A implementation](08-phase3a-implementation.md).

Design a team-scoped Puzzle foundation for Amilcar GRC. The accepted Phase 1B and Phase 2 product work remains the baseline. This phase delivers a design for review. Implementation, Prisma generation, migrations, database writes, commits and pushes require a later instruction.

Canonical domain data remains in Unicis. Puzzle owns opaque identities for canonical objects, typed relationship assertions and their history. Object 360, graph exploration, impact analysis, AI, imports of relationship assertions and a graph database are outside the initial implementation slice.

```mermaid
flowchart TD
  D["Canonical GRC Domains"] --> I["Puzzle Object Index"]
  I --> R["Typed Relationship Layer"]
  R --> V["Object 360 / Relationship Explorer / Impact Analysis"]
```

The arrows describe information flow. Every future read of the relationship layer must re-resolve canonical endpoints and apply current permissions. The existing Puzzle placeholder remains the only UI for now.

