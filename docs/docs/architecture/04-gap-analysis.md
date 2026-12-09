# Gap analysis

## Must Have

- Validate every identity and tenant boundary on the two-team deployment. The current design uses Team and TeamMember in Prisma, session helpers in `lib/teams.ts` and email or API-key identity depending on the route. Treat the team API key's ADMIN context as privileged.
- Prove stable endpoints for risk and control assignments held inside `Task.properties`. Phase 4 needs change and deletion detection, a canonical key strategy and reconciliation. Establish who can view both ends of an edge.
- Build tenant-scoped relationship auditing and Object 360. Unicis framework mappings and task references cover specific cases. The inspected schema has no general edge store.
- Decide whether the first release needs governed business assets and business processes. Fleet covers devices. Add only the object types that Phase 1 and stakeholder workflows show are missing.
- Review build provenance, attribution, restore and secret management before deployment outside a local environment.

## Should Have

- Turn task attachments into evidence workflows when evidence requires provenance, review, retention and many-to-many control links. Start with `models/attachment.ts` and test storage constraints before proposing a store.
- Define audit engagements, findings, policy lifecycle, supplier diligence and incident lifecycle as independent business requirements where needed. Reference sources include GigaChad's `services/audit/`, `services/tprm/`, `services/policies/` and OpenGRC's audit and approval models.
- Add workflow approvals and effective-control testing where a status change alone cannot capture the reviewer, decision basis and segregation of duties. Keep approvals separate from mere task state changes.
- Add service inventories and organizational units only when ownership and process dependency requirements justify them.

## Could Have

- Connect evidence collectors and reporting schedules. Evaluate GigaChad's collectors and scheduled-report controllers as reference patterns.
- Add BCM plans and exercise tracking after mapping the core process dependencies. GigaChad's BCDR controllers provide reference concepts.
- Add cross-module dashboards and audit packs after source adapters can enforce consistent scope.

## Future

- Graph exploration and explainable impact scenarios after Object 360 permissions and latency are demonstrated.
- MCP-mediated evidence retrieval and reviewed AI drafts after the policy gateway and assessment controls are in place.
