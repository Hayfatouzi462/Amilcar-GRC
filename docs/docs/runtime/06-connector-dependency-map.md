# Connector dependency map

These classifications describe source requirements. Execution evidence is in the [runtime report](02-runtime-validation.md).

| Dependency | Pre-flight class | Dependency class and evidence |
|---|---|---|
| PostgreSQL | REQUIRED FOR CORE LOCAL DEMO | FULLY LOCAL. Prisma and Graphile share PostgreSQL. `prisma.config.ts`, `workers/worker.ts`. |
| Redis | OPTIONAL | NOT TESTED. Core Compose and Graphile do not require it. |
| Credentials and signup | REQUIRED FOR CORE LOCAL DEMO | LOCAL WITH OPTIONAL DEGRADATION. Sign-in is local. Signup checks public MX DNS. `pages/api/auth/join.ts`, `lib/email/utils.ts`. |
| Email, Resend, SMTP | EXTERNAL CONNECTOR | EXTERNAL SERVICE REQUIRED for delivery. The worker nevertheless requires a constructor value at startup. A placeholder and unreachable loopback URL allowed local execution. Invitation attempts returned 500 after persisting rows, which authorized listing and acceptance could use. `lib/email/sendEmail.ts`. |
| Jackson SAML and directory sync | EXTERNAL CONNECTOR | EXTERNAL SERVICE REQUIRED for functional IdP testing even with embedded Jackson. `lib/jackson/`. |
| Svix | EXTERNAL CONNECTOR | LOCAL WITH OPTIONAL DEGRADATION. Webhook endpoints and delivery require Svix. `lib/svix.ts`. |
| Retraced | EXTERNAL CONNECTOR | LOCAL WITH OPTIONAL DEGRADATION. The team-wide viewer requires Retraced, while task and module history is stored locally. `lib/retraced.ts`, `models/rm.ts`. |
| Fleet | PREMIUM / PRIVATE DEPENDENCY | PRIVATE / PREMIUM DEPENDENCY for the upstream Fleet backend described in README. `lib/fleet/`, `lib/asset-management.ts`. |
| Object storage | OPTIONAL | NOT TESTED. The inspected attachment model stores bytes in PostgreSQL and requires no object store. |
| AI provider | EXTERNAL CONNECTOR | EXTERNAL SERVICE REQUIRED for chatbot responses. `lib/chatbot.ts`. MCP left outside the deployment. |
| Web push | OPTIONAL | LOCAL WITH OPTIONAL DEGRADATION. VAPID keys and browser delivery required. `lib/notifications/push-service.ts`. |
| Telemetry and social login | OPTIONAL | NOT TESTED. Configurable external endpoints and credentials. `.env.example`. |

No optional connector was provisioned. Registry and CDN downloads are install-time dependencies.
