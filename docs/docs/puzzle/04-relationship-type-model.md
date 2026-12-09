# Relationship types and provenance

Directed many-to-many between Puzzle objects. A row is one assertion. Multiple independent sources may assert the same directed triple. Consumers may group visible assertions by triple without merging provenance. Self-edges are disallowed initially. Direction is significant and an inverse label is presentation metadata rather than another stored assertion.

| Code | Source | Target | Meaning |
|---|---|---|---|
| MITIGATED_BY | RISK | CONTROL | An author asserts that the selected enabled catalog control mitigates the risk. This captures the link and does not attest implementation or operating effectiveness. |
| IMPLEMENTS | CONTROL | REQUIREMENT | Future, after an independent requirement identity is available. |
| USES | PROCESS | ASSET | Future, after both domains have stable authorized adapters. |
| AFFECTS | RISK | ASSET or PROCESS | Future directed impact assertion. |

Type rules are rows of allowed source/target kinds. Multiple pairs per type are supported, without changing the schema. Type codes and pair semantics become immutable once used. Changes in meaning get a new type code. Disabling a type blocks new assertions while preserving existing history. Team custom type administration is deferred. Reject unknown kinds and disabled pairs even if a caller can supply their strings.

Provenance holds a source kind, stable source key and optional reference. USER_AUTHORED uses a server-derived constant key such as `manual` for one active manual assertion per triple. NATIVE uses the canonical connector or route and source record identity. IMPORT uses a stable import namespace and upstream row reference. Reserve AI_SUGGESTION as a future vocabulary value, with no producer, API or processing now. Audit events record the actor and status transitions. Manual deactivation does not retract assertions from another provenance source.

