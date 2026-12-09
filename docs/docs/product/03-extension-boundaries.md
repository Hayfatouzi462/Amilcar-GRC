# Extension boundaries

| Ownership | Convention |
|---|---|
| Upstream Unicis | `platform/main` is the untouched audited checkout. Third-party and upstream code retain their paths and notices. |
| Generic baseline fixes | The accepted build, error and attachment fixes were recorded in `3f769f60ace4c3f9048235e06cdc825c7a1dfd18` on `amilcar/baseline-hardening`. |
| Amilcar product shell | Metadata in `lib/amilcar/`, UI in `components/amilcar/`, assets in `public/amilcar/` and thin mounts in existing Pages Router and shell components. |
| Future extensions | Team UI routes under `pages/teams/[slug]/amilcar/`. Add server adapters and implementation under Amilcar-owned modules after the feature's design is accepted. |

Rebase or replay the generic baseline first when accepting an upstream update, then verify shell mounts, upstream access gates and product smoke tests. Pages delegate membership checks to existing Unicis helpers. Phase 2 has no schema migration, API redesign, domain model or worker changes. Puzzle design still requires a risk identity strategy across deletion and re-creation.
