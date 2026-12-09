# Phase 1 findings

The results below describe the original upstream baseline. [Phase 1B hardening](08-baseline-hardening.md) records the follow-up verification in the separate product worktree.

In Phase 1B, the production build, tenant isolation, explicit AUDITOR denial, attachment upload/download and attachment authorization gates passed. The earlier upstream results below remain the historical baseline. Repository-wide formatting and localization still report pre-existing issues.

| Area | Status |
|---|---|
| Pin and pre-flight | PASS |
| Database and Prisma client | PASS |
| Locked dependency install, local web, worker and sign-in | PASS |
| Two-team isolation | PARTIAL. Sampled requests exposed no foreign fixtures. Cross-team API calls returned 500 and page response was 200. |
| Four-role RBAC | PARTIAL. Team/member denials returned 403. Denied AUDITOR domain writes returned 500. |
| API-key team scope and revocation | PASS. Same-team read/write and 401 for cross-team or revoked key. |
| Risk management, ISO 27001:2022, control assignment and SoA export | PASS |
| Tasks and comments | PASS for tested task create/read/update, status change and comment create/read. Dedicated task assignment was not available in the inspected model. |
| Attachments | PARTIAL. Upload and DB readback passed. Windows download returned 500. |
| Audit coverage | PARTIAL. Local task, risk and assignment events verified. Central stream and separate maturity change event unverified. |
| Restart and persistence | PASS. The web and worker restarted against the retained volume. Fixture counts, domain data digests and configuration matched. |
| Production webpack build | BLOCKED. Vendor global CSS error. All 17 migrations, lint, type checks and focused tests passed. |
| Optional connector runtime | NOT TESTED for actual delivery or provisioning. |

## Blockers for Puzzle

- Make membership and role denial status deterministic before adding cross-module reads. Runtime confirmed cross-team 500 responses and an HTTP 200 page shell.
- A Risk is stored in `Task.properties.rm_risk`, and risk deletion can remove that property while preserving the task. Task ID alone does not establish stable risk identity across deletion and re-creation. Validate risk lifecycle and control assignment identity in the Puzzle design phase.
- Validate whether native control changes, imports and lifecycle events provide sufficient projection evidence.
- An API key currently maps to an ADMIN context in source. Prove runtime scope and design an actor-bound extension contract.
- Confirm a canonical business-asset source before linking devices or processes.

## Safe extension points confirmed at runtime

Scoped task lists, task readback, dedicated risk and CSC routes, team membership management, and local task histories worked in positive runtime tests. These are candidate adapter boundaries with tested positive behavior. An actor-bound extension still needs explicit error handling and verified authorization across every endpoint. Generic webhook delivery and a stable event contract remain unverified.

## Phase 2 task

Keep Phase 2 gated by consistent nonmember and AUDITOR denials and a passing supported production build. Record the attachment download disposition for the target OS. Once the baseline is accepted, add the minimal Amilcar product shell using supported branding configuration and a thin navigation mount. Preserve core session, team selection and existing module flows. Repeat the two-team and role smoke tests and production build after the shell change.
