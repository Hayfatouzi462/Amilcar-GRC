# Open-source and source-available benchmark

Source evidence is pinned to the commits below. Deployment observations come from repository configuration. Runtime maturity, operating cost and production readiness require deployment evidence.

| Project and revision | Purpose and stack | License and deployment | Strengths and limitations | Amilcar role |
|---|---|---|---|---|
| Unicis CE `873e8685779b9779d1d90ab6b7332b59cf293b36` | GRC, privacy and collaboration. Next.js Pages Router, TypeScript, Prisma and PostgreSQL. | Apache-2.0 root LICENSE. Dockerfile and development PostgreSQL Compose. Separate Graphile worker entry. | Team collaboration, risk and control views, SoA and API tools. Task JSON stores several domain records. Device inventory and some audit/webhook functions depend on integrations. | Foundation candidate. |
| GigaChad `e61e39b64a779e3ba931aba40d3bb00458e1324d` | Broader GRC suite. TypeScript/NestJS services, web frontend and shared Prisma schema. | Elastic License 2.0 in LICENSE. Docker Compose files for development and deployment. | Explicit audit, supplier, workflow and BCM capabilities. More service boundaries to operate and version. | Architecture and workflow reference only. |
| OpenGRC `69c4f88a39ef8f3c45e6dabb11425a27449a4a30` | GRC application built with PHP, Laravel and Filament. | Elastic License 2.0 in LICENSE.txt. Docker Compose plus application and worker setup. | Explicit audit, approval, vendor, asset and evidence models. Tenant equivalence and licensing of any non-root components require review before drawing comparison conclusions. | Data-model and workflow reference only. |
| grcskills `ee3c95a09143dca0d67d55d16da1f08f74fcb9ec` | Versioned Markdown instructions and examples for GRC agents, with JavaScript validation tools. | MIT root LICENSE. Load reviewed skills into a compatible agent. | Reusable task playbooks and test material. Relies on the host for storage, identity and permissions. | Future optional AI skill catalog. |

Evidence paths include Unicis `package.json`, `prisma/schema.prisma`, `Dockerfile` and `workers/worker.ts`, GigaChad `services/shared/prisma/schema.prisma` and `docker-compose.prod.yml`, OpenGRC `composer.json`, `app/Models/` and `docker-compose.yml`, and grcskills `SKILL-LIST.md` and `tools/validate.mjs`.

GigaChad uses a React/Vite frontend (`frontend/package.json`). Its audit controller distinguishes organization scoping from role checks, and the shared Prisma schema separates control test evidence, audit evidence and evidence-to-control links. Its BCDR controllers separate planned recovery and exercise records from incident timelines. These are business concepts for independent design.

OpenGRC models reusable approval subjects using polymorphism in `app/Models/Approval.php`, and control-to-policy pivots and polymorphic audit items in `app/Models/Control.php`. `routes/api.php` protects resource routes with Sanctum and exposes checklist approval. `routes/ai.php` feature-gates an MCP endpoint. Validate identity and deployment assumptions independently before adopting corresponding concepts.

[Unicis source](https://github.com/UnicisTech/unicis-platform-ce) · [GigaChad source](https://github.com/grcengineering/gigachad-grc) · [OpenGRC source](https://github.com/LeeMangold/OpenGRC) · [grcskills source](https://github.com/better-isms/grcskills)
