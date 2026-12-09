# License boundaries

This document provides engineering guidance. Obtain legal advice before commercial distribution or SaaS delivery.

| Input | Boundary |
|---|---|
| Unicis CE | Verify the pinned LICENSE and inventory component-specific terms. Apache-2.0 permits commercial use, modification and distribution subject to its terms. Redistribution requires the license, prominent notices on modified files, preservation of applicable notices, and reproduction of NOTICE material if supplied. Review patent termination and the absence of a general trademark grant. |
| GigaChad and OpenGRC | Architectural references only. Do not copy or merge code, schemas, assets or seeded content. Check the license in both the audited commit and any relevant release. Elastic License 2.0 restricts providing the software as a hosted or managed service that exposes a substantial set of its features or functionality, circumvention of license key protections, and removal or obscuring of notices. Different versions or paths may have different terms. |
| grcskills | MIT in the audited LICENSE. Preserve the copyright and permission notice in copies or substantial portions. Review separately any external standards, linked materials and bundled content. |

Keep checkouts isolated and exclude reference repositories from build contexts, images and dependency graphs. Implement business concepts independently from requirements and observed behavior. Maintain provenance for the pinned foundation, custom changes, third-party assets, dependencies, framework text and attribution files. Review commercial redistribution, appliance packaging, sublicensing, SaaS and contractor deployment terms, product naming and trademarks, third-party standards text and the permitted use of paid integrations with counsel.

The audited declaration files are `platform/LICENSE`, `references/gigachad-grc/LICENSE`, `references/opengrc/LICENSE.txt` and `references/grcskills/LICENSE`. **NEEDS VERIFICATION** before distribution: inventory individual framework datasets, bundled assets, npm and Composer dependencies, container base images and connector dependencies against the proposed shipping manifest. Confirm what license and NOTICE files accompany the exact distribution and which product marks require permission.

[Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0) · [Elastic License 2.0](https://www.elastic.co/licensing/elastic-license)
