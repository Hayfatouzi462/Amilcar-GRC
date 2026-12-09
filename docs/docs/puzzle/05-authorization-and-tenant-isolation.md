# Authorization and tenant isolation

Authenticate through the existing session and use `lib/teams.ts` and the current membership and permission helpers in `models/team.ts`, `models/user.ts` and `lib/permissions.ts`. Team slug is a routing value. The resolved Team.id is the partition key for every read, write, type lookup and audit query. Do not accept a team ID override. Use session identities only for the first slice. Existing bearer ADMIN context is unsuitable for attributing a manual assertion to a human.

| Gate | Proposed rule |
|---|---|
| Task | Existing task read plus canonical team scope. |
| Risk | Existing task read and risk read plus valid current risk occurrence. |
| Control | Existing CSC read plus team catalog availability. |
| Manual write | Permission to read both endpoints and existing task update authority. Confirm this mapping with the product owner before rollout. AUDITOR remains read-only. |
| History | Apply current endpoint access for live-object history. Retired-object history stays outside the first public API pending a dedicated policy. |

Audit found a policy mismatch worth preserving explicitly in the decision log. `TeamNavigation.tsx` checks rm/csc resources, while the backing task APIs can return task JSON under task read. MEMBER has task permissions and lacks explicit rm/csc read in the inspected matrix. Puzzle uses the stricter intersection proposed above. Any change to MEMBER eligibility needs explicit approval and does not require relaxing upstream permissions.

PostgreSQL enforces composite foreign keys from assertions to both object endpoints and allowed type pairs within the same team. The service additionally checks object kind, current canonical state and user authorization, including on writes and after hydration. Filter both ends before computing counts or returning neighbors. Unknown and unauthorized endpoint IDs return the same 404. Traversal expands only authorized nodes, and must not disclose hidden neighbors via counts, errors, pagination, references or metadata. Defer multi-hop traversal, caching and graph exports.

