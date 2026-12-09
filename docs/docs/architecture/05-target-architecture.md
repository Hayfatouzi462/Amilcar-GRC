# Target architecture

Unicis CE supplies the initial authenticated application and canonical GRC records. Amilcar owns extension services, Puzzle and genuinely missing GRC modules. Optional integrations have separate credentials and failure domains. Future AI is behind a policy-controlled tool gateway.

```mermaid
flowchart TD
  UI[Presentation layer] --> APP[Application and domain layer]
  APP --> CORE[Upstream Unicis core modules]
  APP --> EXT[Amilcar extension layer]
  EXT --> P[Puzzle relationship layer]
  P --> AD[Canonical object adapters]
  AD --> CORE
  AD --> EXT
  CORE --> DB[(Unicis persistence)]
  EXT --> EDB[(Amilcar persistence)]
  P --> EDB
  INT[Optional integrations] --> APP
  AI[Future AI layer] --> GW[Scoped tool gateway]
  GW --> APP
```

| Layer | Responsibility |
|---|---|
| Presentation | Unicis pages and Amilcar routes for Object 360, graph and impact views. |
| Application / domain | Session, tenant resolution, use cases, input validation and authorization. |
| Unicis core modules | Own existing domain objects, business rules and native relationships. |
| Amilcar extension | Own new domains and integration adapters. |
| Puzzle | Typed cross-domain assertions, projection of native relationships and authorized traversal. |
| Persistence | PostgreSQL for canonical records and extension-owned tables. Independent migration ownership. |
| Integrations | Explicit per-tenant configuration, scoped credentials, retries and connector audit records. |
| Future AI | Scoped retrieval, evidence-backed drafts and human decision queues. |

```mermaid
sequenceDiagram
  actor User
  participant App as Amilcar API
  participant Policy as Canonical adapters and policy
  participant Puzzle as Puzzle store
  User->>App: Request Object 360
  App->>Policy: Resolve tenant and authorize root
  App->>Puzzle: Query tenant-scoped adjacent edges
  App->>Policy: Batch authorize endpoints
  App-->>User: Visible objects and relationships
```

The first deployment can use one PostgreSQL instance with separated migration ownership. Decide between an extension schema and a separate database after validating the pinned Unicis deployment and identity contract. Application-level endpoint authorization remains mandatory in either topology.
