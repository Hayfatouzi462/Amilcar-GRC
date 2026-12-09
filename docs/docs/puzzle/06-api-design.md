# API design

Proposed Pages Router namespace `/api/teams/[slug]/amilcar/puzzle`. Use the existing session and team boundary and the hardened error response conventions. The first slice is API-only and leaves the placeholder untouched.

| Method | Route suffix | Contract |
|---|---|---|
| GET | `/objects?kind=&cursor=&limit=` | Read authorized indexed objects, with minimal canonical labels resolved on demand. No raw domain payloads or provenance secrets. |
| GET | `/objects/[id]/relationships?direction=&cursor=&limit=` | Bounded single-hop active assertions. Check root, edge and both endpoints. Stable opaque cursor binds team, query and sort position. |
| POST | `/relationships` | Accept source and target Puzzle IDs and type code. Derive actor, provenance and team server-side. Return 201 for new assertion or 200 for an existing identical active assertion. Reject unsupported pairs with 422. |
| POST | `/relationships/[id]/deactivate` | Deactivate an accessible manual assertion with a reason and append one event atomically. An authorized retry is idempotent. |

Supported canonical objects must first obtain an ID through approved indexing or a narrow discovery endpoint that resolves and authorizes candidates in the current team. The first implementation can use a controlled lazy register operation with a supported kind and validated local canonical locator; a GET should remain side-effect free. No raw Prisma filtering, arbitrary graph query language, user-supplied actors or import privileges are exposed.

401 signed out, 403 insufficient operation privilege in the current scope, uniform 404 for unavailable objects, 400 for malformed input, 422 for invalid combinations and generic 500 for unexpected failures. Cap page and scan sizes while applying visibility before issuing truthful cursors. For retry safety use the active uniqueness constraint and transaction retry logic. Define a request-level idempotency key before enabling automated writers that can replay an old create after intentional deactivation.

