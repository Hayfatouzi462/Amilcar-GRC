# Capability matrix

I = IMPLEMENTED IN UNICIS, P = PARTIAL IN UNICIS, N = NOT FOUND IN UNICIS, R = REFERENCE IDEA ONLY, V = NEEDS VERIFICATION. In reference columns P indicates partial coverage of the named capability. U paths are within Unicis, G within GigaChad and O within OpenGRC. The [Unicis audit](02-unicis-as-is-architecture.md) resolves team routes and source details. Findings describe source at the [audited revisions](01-open-source-benchmark.md).

| Capability | Unicis | GigaChad | OpenGRC | Target Platform | Decision | Source / Code Evidence |
|---|---|---|---|---|---|---|
| Organization | P · Team boundary and settings | Organization, Workspace and departments | V · verify tenant equivalence | Team plus optional org units | Reuse team, assess hierarchy | U schema; G Organization/Workspace; O Program |
| Users | I · NextAuth and membership | Organization and workspace users | User administration | Reuse Unicis identities | Reuse | U auth route; G/O User models |
| RBAC | I · four team roles | Workspace roles and permission groups | Policies and Spatie permissions | Unicis policy plus extension checks | Reuse and test coverage | U lib/permissions.ts; G PermissionGroup; O app/Policies/ |
| Frameworks | I · static catalog and crosswalk | Framework catalog | Standard and Program | Canonical versioned catalog adapters | Reuse | U lib/csc/frameworks/; G frameworks controller; O Standard.php |
| Requirements | P · embedded catalog entries | FrameworkRequirement | Standard and Control hierarchy, V for independent requirement | Framework adapter | Reuse catalog, assess custom requirements | U lib/csc/frameworks/; G FrameworkRequirement; O Standard.php |
| Controls | I · CSC catalog and task assignments | Control and implementation lifecycle | Control and Implementation | Reuse CSC assignment semantics | Reuse | U models/csc.ts; G controls controller; O Control.php |
| Evidence | P · task attachments | Evidence and control links | Attachments and audit evidence export | Attachment reuse with governed evidence | Extend only missing lifecycle | U models/attachment.ts; G EvidenceControlLink; O FileAttachment.php and ExportAuditEvidenceJob.php |
| Risks | I · task-backed register | Risk assessment and treatment | Risk and Mitigation | Canonical task risk adapter | Reuse | U models/rm.ts; G risk controller; O Risk.php |
| Assets | P · Fleet devices | Asset inventory | Asset and Application | Fleet plus validated missing asset scopes | Assess canonical coverage | U asset-management/index.tsx; G Asset; O Asset.php |
| Business Processes | N · dedicated register | BCDR process controller | V · process register | Process register if required | R · reference dependencies | G business-processes.controller.ts; O app/Models/ |
| BCM | N · dedicated lifecycle | Plans, exercises and attestation | V · BCM lifecycle | Later BCM extension | R · recovery plans and exercises | G bcdr-plans.controller.ts and dr-tests.controller.ts |
| Audit Management | N · engagement lifecycle | Audit requests, findings and workpapers | Audit and AuditItem | Audit engagement extension | R · evidence request and remediation | G services/audit/; O Audit.php and AuditItem.php |
| Policy Management | N · governed lifecycle | Policy controller and Policy model | Policy and PolicyException | Versioned policy and approval if prioritized | R · exception lifecycle | G policies.controller.ts; O Policy.php and PolicyException.php |
| Vendor Risk | N · supplier due diligence | Vendor and supplier assessments | Vendor, surveys and documents | Supplier extension if prioritized | R · tiering and assessments | G services/tprm/; O Vendor.php and Survey.php |
| Incident Management | N · incident lifecycle | BCDR incidents and timeline | V · landing claims vs audited implementation | Incident extension if required | R · incident impact and timeline | G BCDRIncident; O routes/api.php and app/Models/ |
| Tasks | I · board, recurrence and collaboration | Tasks and workflow tasks | P · audit items and checklists | Reuse Unicis tasks | Reuse | U Task/TaskRecurrence; G tasks controller; O routes/api.php |
| Approval Workflows | N · generalized approvals | ApprovalWorkflow and ApprovalStep | Approval and Approvable | Human approval when required | R · decision and actor records | G ApprovalWorkflow; O Approval.php and Concerns/Approvable.php |
| Audit Logs | I · JSON history and Retraced | AuditLog model | V · scope and audit completeness | Upstream history plus Puzzle journal | Reuse and add edge audit | U lib/retraced.ts and models/rm.ts; G AuditLog |
| Reporting | P · dashboards, module export and SoA | Dashboards, custom and scheduled reports | Filament exports and audit evidence job | Preserve module reports and add scoped rollups | Extend selectively | U lib/soa/ and dashboard.tsx; G scheduled-reports controller; O app/Filament/Exports/ |
| Integrations | I · Fleet, Svix, Retraced, SSO/SCIM | Connector services and collectors | DataManager and API; V for connector parity | Optional connector layer | Reuse supported integrations | U lib/fleet/, lib/jackson/, lib/svix.ts; G integrations controller; O Modules/DataManager/ |
| API | I · Next.js API and OpenAPI generation | NestJS controllers | Sanctum API resources | Versioned Amilcar namespace over domain services | Reuse APIs and verify auth | U pages/api/ and scripts/generate-openapi.ts; G controllers; O routes/api.php |
| MCP | I · stdio and HTTP tool server | MCP controller and workflows | OAuth and MCP routes | Policy gateway in future phase | Evaluate tool subset | U src/mcp-server/src/; G mcp.controller.ts; O routes/ai.php |
| AI | P · chatbot and MCP tooling | AI controllers | MCP prompts and tools | Drafting and retrieval with human review | Defer | U lib/chatbot.ts; G controls AI controller; O app/Mcp/ |
| Graph / Relationships | P · native references and crosswalk | Explicit joins and mappings | Typed and polymorphic domain links | Hybrid Puzzle projection and assertions | Build extension | U Task JSON and framework mappings; G RiskAsset; O Control.php and Approval.php |
| Object 360 | N · cross-module object view | V · whole-object context beyond domain UI | V · whole-object context beyond domain UI | Authorized incoming and outgoing view | Build extension | U team page tree; G/O domain controllers and UI inventories |
| Control testing | P · control status and task history | ControlTest and associated evidence | AuditItem and audit evidence / V for standalone control testing | Governed test run only if required | R · test result and evidence | U models/csc.ts; G ControlTest; O AuditItem.php |
| Dashboards | I · team dashboards and domain views | Custom dashboard and analytics controllers | AuditListWidget and Filament widgets | Reuse and add scoped rollups | Reuse | U dashboard.tsx; G custom-dashboards controller; O app/Filament/Widgets/ |

## Verify before relying on the matrix

- For OpenGRC incident, BCM and process coverage, compare the audited branch to the intended release and inspect its migrations, Filament resources, module registration and route inventory. Confirm tenancy by tracing scoping from auth to reads and mutations.
- For Object 360 in the reference products, inspect detail-page relationship panels and navigation, and check whether they span authorized modules in both directions.
- For Unicis results classified as N, validate against product requirements and any enabled external modules before committing to a new domain. Interpret I as observed source implementation. Test execution and persistence in Phase 1.
