# Phase 2 product shell

Amilcar GRC is the working name. Amilcar Cyber SA is identified on About. The shell uses the existing responsive drawer, header, account layout, controls, design tokens and dark mode. The new brand mark is a locally generated lettermark used in navigation, authentication, the browser icon and shared email templates. The shared product configuration supplies browser metadata, email subject branding and the API documentation page title.

| Inventory class | Surfaces and disposition |
|---|---|
| A. User-facing branding | App title and metadata, sidebar identity, login and account recovery shell, favicon and shared email identity are branded centrally. |
| B. Required open-source attribution | Root LICENSE, source notices, upstream references and changelog stay in the source distribution. About links to the pinned source and license. |
| C. Internal code identifier | npm package, Prisma models, service aliases, theme token keys, telemetry identifiers, integration contracts and existing URLs retain technical names. |
| D. Third-party notice | Dependency manifest and applicable package and asset notices retain their original names. |
| E. Should not be changed | Upstream product references within documentation/help resources, sample data, native exports and existing module artwork remain contextual upstream references. Amilcar legal and support URLs have yet to be supplied. Existing upstream legal links are not adopted as Amilcar terms. |

The new screens are `/amilcar/about` and `/teams/[slug]/amilcar/puzzle`. The latter has an informative empty state with Object 360, Relationship Explorer and Impact Analysis descriptions. It uses the existing team access check and adds no domain data or actions.

## Browser and runtime verification

Edge exercised the login shell, Dashboard, Risk Management, Tasks and Puzzle at 375, 768, 1280 and 1536 pixels. The tested routes returned 200. Dashboard, Risk Management, Tasks and Puzzle had no document-level horizontal overflow. The mobile drawer opened, showed Puzzle as the active link and closed by Escape. Desktop showed the Puzzle link.

The 375 px login also passed dark mode, theme switching and keyboard focus with the upstream flag enabled for the preview process. The checked-in settings and ignored environment file were preserved.

Same-team Puzzle returned 200, a foreign team returned 404, and a signed-out request redirected to login. OWNER, ADMIN, MEMBER and AUDITOR read permitted risks and tasks. An AUDITOR task write returned 403. Sampled cross-team task and attachment reads returned 404. Own-team attachment download worked. A temporary API key worked within its team and was rejected for foreign-team and revoked requests. The Phase 1B fixture copy was used for testing.

The new explanatory copy uses English defaults through the existing translation hook. Translated copy and Amilcar support and legal URLs remain release work. Email branding was updated in shared templates. Real delivery was outside local validation.

Lint, standalone type checking, all 255 Jest tests in 37 suites, the production build and `git diff --check` passed. The build completed with warnings, including the Next.js page-data size advisory for About. The runtime preview on port 4004 uses the copied Phase 1B database. The production build ran against the separate build database.

## Product worktree files

- `components/emailTemplates/EmailLayout.tsx`
- `components/layouts/AuthLayout.tsx`
- `components/shared/shell/Brand.tsx`
- `components/shared/shell/Header.tsx`
- `components/shared/shell/Navigation.tsx`
- `components/shared/shell/NavigationItems.tsx`
- `components/shared/shell/TeamNavigation.tsx`
- `lib/app.ts`
- `pages/_app.tsx`
- `pages/api-docs.tsx`
- `__tests__/components/amilcar/product-shell.spec.tsx`
- `components/amilcar/ProductIdentity.tsx`
- `lib/amilcar/product.ts`
- `pages/amilcar/about.tsx`
- `pages/teams/[slug]/amilcar/puzzle.tsx`
- `public/amilcar/icon.png`
