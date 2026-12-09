# Two-team tenant isolation

| Fixture | Team A | Team B |
|---|---|---|
| Team | Amilcar Cyber Demo | Northstar Finance Demo |
| Risk | Unauthorized Access to Customer Portal | Third-Party Payment Provider Outage |

| Check | Evidence |
|---|---|
| Team A creator lists A records | HTTP 200. Contains the A fixture and no B fixture. |
| Team B creator lists B records | HTTP 200. Contains the B fixture and no A fixture. |
| A requests B and B requests A via team API | Both list and detail return HTTP 500. The sampled responses contained neither fixture. Server logs show Prisma P2025 from the membership lookup. |
| Direct task URLs with the same task number | Both teams had task number 1. Cross-team page navigation remained on the requested path, HTTP 200, with no foreign risk fixture in the rendered page. |
| MEMBER and AUDITOR permission restrictions | Same-team reads passed. See [RBAC results](03-rbac-validation.md) for mutation differences. |
| API key and cross-team denial | A key read and wrote a task in A with 200. B task read returned 401 and no B fixture. Revoked key returned 401. |

**PARTIAL.** No foreign fixture leaked in the sampled responses. Session-based nonmembership needs an explicit denial response and a consistent user-facing access state before the isolation gate can pass. The exercise used normal route navigation and fixture queries.
