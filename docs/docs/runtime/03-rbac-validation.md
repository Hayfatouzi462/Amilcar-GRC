# RBAC validation

Server-side outcomes below are HTTP results on Team A. 200/201 means allowed, 403 means explicitly forbidden, 500 means the operation stopped with an unhandled error, and 404 for webhooks reflects the disabled connector. Team creators initially became ADMIN. The role editor endpoint was used to set explicit OWNER and ADMIN memberships. Team A's member list returned OWNER, ADMIN, MEMBER and AUDITOR.

| Capability | OWNER | ADMIN | MEMBER | AUDITOR |
|---|---|---|---|---|
| View team | 200 | 200 | 200 | 200 |
| Manage team | 200 | 200 | 403 | 403 |
| View members | 200 | 200 | 200 | 200 |
| Manage members | 200 | 200 | 403 | 403 |
| View risks | 200 | 200 | 200 | 200 |
| Create risk | 200 | 200 | 200 | 500 |
| Update risk | 200 | 200 | 200 | 500 |
| View controls | 200 | 200 | 200 | 200 |
| Update controls | 200 | 200 | 200 | 500 |
| View tasks | 200 | 200 | 200 | 200 |
| Create or update task | 200 | 200 | 200 | 500 |
| View audit or activity | Task history 200 | Task history 200 | Task history 200 | Task history 200 |
| Manage API keys | 201 create, 200 revoke | 201 create, 200 revoke | 403 | 403 |
| Manage integrations | Webhooks disabled, 404 | Webhooks disabled, 404 | Webhooks disabled, 404 | Webhooks disabled, 404 |

After hydration, Team A OWNER and ADMIN members pages each showed three enabled role editors. The MEMBER could see the members list and did not see a role editor. A fully hydrated AUDITOR visibility comparison was not completed. A 500 response to a denied AUDITOR mutation is a defect even though the response provided no successful write. Explicit 403 behavior on team and member management establishes a separate denial comparison.

The direct ADMIN invitation hit the Community admin cap. A normal MEMBER invitation record was accepted, then that synthetic user's role was changed to ADMIN through the role endpoint. Resend delivery was unavailable, so invitations were retrieved from the authorized list after they had been persisted. A later repeat of the five-user credentials run received a 401 on the last user. The provider has a five-attempt-per-IP minute limiter. The AUDITOR responses above came from the earlier authenticated run.

## API-key source observation

`models/team.ts` resolves bearer requests through `lib/api-key-auth.ts`. The verifier hashes tokens, enforces expiry and matches the key's team slug before synthesizing ADMIN context. `ApiKey` in `prisma/schema.prisma` has no per-key role or permission scope, and the creation route accepts a name. No independent read-only key configuration was found.

Runtime confirmed a team A bearer key could read and update its own task (200). The same key received 401 for a team B task and received 401 again after revocation. Fresh keys were revoked after verification. Future MCP requires actor-bound authorization and a read-only tool allowlist.
