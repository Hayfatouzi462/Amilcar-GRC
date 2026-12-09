# Puzzle and Object 360

Isolated registers can show a risk rating or a control status. Following that risk to affected assets, dependent processes, requirements and evidence requires stable references and shared relationship semantics. Puzzle makes these paths inspectable from the records users already maintain.

| Term | Definition |
|---|---|
| GRC object | A canonical record addressed by tenant, object type and stable domain identifier. |
| Relationship | A directed assertion between two canonical objects, with actor, provenance and lifecycle. |
| Relationship type | Registered predicate with permitted endpoint kinds, inverse label and traversal rules. |
| Incoming relationship | An edge whose target is the current object. |
| Outgoing relationship | An edge whose source is the current object. |
| Object 360 | Authorized object summary with both directions, provenance and links back to canonical records. |
| Dependency traversal | A bounded walk using selected predicates and directions, with cycle handling. |
| Impact analysis | An explanation of potentially affected objects and paths under an explicit scenario. |

```mermaid
flowchart LR
  F["ISO 27001"] -->|contains| Q["Strong Authentication"]
  Q -->|implemented by| C["Multi-Factor Authentication"]
  C -->|mitigates| R["Unauthorized Access Risk"]
  R -->|affects| A["Customer Portal"]
  A -->|supports| B["User Access Management"]
```

The chain is illustrative and does not assert an official ISO control title. Store a requirement-to-control inverse as a display label when the canonical direction is control implements requirement. Other candidate predicates include evidence supports control, process depends on asset, user or organizational unit owns object, vendor provides service, and incident impacts process. Reuse native ownership or framework mappings as projection sources where their semantics match.

| Criterion | A. Generic nodes and typed edges | B. Explicit domain tables | C. Canonical domains and generic index |
|---|---|---|---|
| Integrity | Edge-to-node FKs. Resolver validates real domain record. | Native FKs and pair-specific constraints. | Native constraints preserved. Adapter validates custom endpoints and projection repair. |
| Tenant isolation | Composite tenant keys and resolver checks. | Composite scope across every participating pair. | Composite scope plus tenant-aware per-domain resolver. |
| Extensibility | Register new types and adapters. | New table and API per pair. | Native relation preserved and projected via new adapter. |
| Query complexity | Uniform adjacency, heterogeneous hydration. | Per-pair SQL or unions. | Uniform adjacency plus source reconciliation. |
| Migration impact | Add registry and edge schema. | Repeated migrations coupled to domains. | Additive extension schema and optional backfill. |
| Upstream compatibility | Good with stable IDs; drift needs reconciliation. | Lowest when FKs depend on upstream table lifecycle. | Good with narrow versioned adapters and no core schema rewrites. |
| Performance | Indexed adjacency and batched hydration. | Efficient for a known pair, expensive for broad walks. | Indexed adjacency with projection cost and freshness lag. |
| Auditability | Central history for generic assertions. | Per-table audit design or shared writer. | Unified provenance distinguishes native and user assertions. |
| Object 360 | Strong with complete adapters. | Requires fan-out by domain. | Strong with native and custom edges in one view. |
| Graph visualization | Natural uniform contract. | Needs normalization at read time. | Natural uniform contract with provenance and direction. |

Choose C. Use existing domain rows as canonical, including Risk, Control and any supported Asset. Amilcar may own a canonical asset register only after the native asset capability is ruled out for the required use case. A typed edge can use composite endpoint keys and indexes in both directions. Store extension assertions transactionally with append-only audit events and idempotency controls. Project native mappings with stable source keys, replay and reconciliation. Validate endpoint existence, scope and permissions on writes and reads, suppress orphaned and inaccessible edges, and distinguish an empty view from any internally detected projection error without exposing hidden objects. Recheck authorization during traversal before expansion, apply depth and fan-out limits, and deduplicate cycles. Impact output should explain paths and predicate rules, with no automatic change to risk or control status.
