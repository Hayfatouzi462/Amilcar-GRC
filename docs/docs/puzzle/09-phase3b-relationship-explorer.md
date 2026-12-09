# Phase 3B relationship explorer

Puzzle retains its Graph, with Relationships and History alongside it. Relationships shows source, target, type, provenance, lifecycle status and creation time. Selecting either endpoint opens Object 360 in the graph workspace. The selected relationship's source anchors the canvas when the target is inspected. Active relationships are the default view. Owners and admins can deactivate eligible manual relationships from the table or graph with confirmation. History presents the recorded event time, provenance, lifecycle transition and actor display name when available.

## API

Routes are relative to `/api/teams/[slug]/amilcar/puzzle`.

| GET route | Parameters | Response |
| --- | --- | --- |
| `/relationships` | `limit`, `cursor`, `sourceKind=RISK`, `targetKind=CONTROL`, `relationshipType=MITIGATED_BY`, `provenance`, `active=true\|false` | `items` and `nextCursor` |
| `/history` | `limit`, `cursor` | Event `items` and `nextCursor` |
| `/objects/:id` | `limit`, `incomingCursor`, `outgoingCursor` | Object and both directions with independent continuations |
| `/objects/:id/relationships` | Same as object | Both relationship arrays and independently scoped cursors |
| `/candidates` | `limit`, `cursor` | Candidate risks, stable continuation, enabled controls and author capability |

Page sizes default to 25 and accept 1 through 100. Explorer filters are optional, and API clients can request both statuses by omitting `active`. Provenance filters accept `AMILCAR_MANUAL`, `UPSTREAM` and `IMPORT`. Existing POST and DELETE behavior continues to use the Phase 3A handlers.

## Continuation and authorization

Each list orders descending by its recorded timestamp and UUID. A continuation uses an exclusive timestamp and UUID boundary. AES-256-GCM encrypts and authenticates the boundary using a versioned key derived from `NEXTAUTH_SECRET`. Authenticated scope includes the team, user, current role, endpoint, normalized filters and, for Object 360, the root and direction. Invalid, modified and mismatched cursors return a uniform 400. A deployment secret rotation invalidates outstanding cursors.

The handler resolves a session and team membership. Read services recheck membership in the same serializable transaction as the records. Coarse domain permissions and catalog membership restrict SQL reads where applicable. Existing domain resolution then checks current Risk and Control access before assembling each result. The keyset reader consumes internal batches, and issues a cursor only after finding another authorized row. Its boundary is the last row already returned. A historical anchor can remain usable within its original scope while authorization is applied anew to every subsequent row. An explicit role change invalidates earlier cursors.

Responses carry no total, page count, scan position or timing metadata. Hidden rows never fill visible slots or determine continuation. Foreign and unknown objects share the same 404. Read operations use private, no-store responses. PostgreSQL keeps the approved composite foreign keys and append-only event guards.

## History visibility

Relationship events require current access to both endpoints. Object events require current access to the same Puzzle identity. Actors resolve to current same-team display names when possible. The API reports known system events generically, and the timeline displays unavailable for unresolved user actors. Object events use Upstream provenance and relationship events use the retained edge provenance. The activity status reflects the transition recorded by the event.

Retired identities whose current domain labels cannot be authorized are omitted, including retired Risk generations after removal or recreation. The event model has no historical label snapshot. This avoids attributing a retired identity to a successor that shares its Task. Same-team actors who left the team can become unavailable in the timeline. Each request uses current visibility. Changes between requests can naturally change the visible list. This is a one-hop view with live data.

## Validation

The Jest suites cover stable and tied ordering, page-size bounds, cursor scoping, hidden rows, role changes, both endpoint gates, event attribution and timestamps, localized workspace views and continuation. The Puzzle PostgreSQL integration test checks independent Risk identity, cross-team and wrong-kind foreign keys, audit append-only protection, and team cascade using rollback-scoped fixtures. Browser verification uses the real portal-access risk and the ISO 27001 A.8.5 control in the local demo.

The implementation passed 301 Jest tests across 41 suites. The production preview verified English and French views, both Object 360 endpoints, the four team roles, cursor validation and foreign-team requests. The demo owner deactivated the portal mitigation and verified its timeline entry, then re-added the mitigation as a new active relationship. The earlier creation and deactivation events were retained.

The current team-scoped indexes were retained. Whole-team query latency depends on team size and current authorization checks. Measure query plans and throughput on representative team data before adding an index.
