# Recommended Prisma data model

Proposed schema excerpt for design review. Types and relation fields are concrete. The existing `Team.id` is a Prisma String backed by PostgreSQL text, so every `teamId` uses String. Add `puzzleObjects PuzzleObject[]` and `puzzleRelationshipTypes PuzzleRelationshipType[]` to the existing Team model.

```prisma
enum PuzzleProvenanceKind {
  USER_AUTHORED
  NATIVE
  IMPORT
  AI_SUGGESTION
}

enum PuzzleRelationshipEventKind {
  CREATED
  DEACTIVATED
}

model PuzzleObject {
  id             String   @id @default(uuid()) @db.Uuid
  teamId         String
  kind           String
  canonicalKey   String
  generation     Int      @default(1)
  registeredAt   DateTime @default(now())
  retiredAt      DateTime?
  retirementCode String?

  team     Team                 @relation(fields: [teamId], references: [id], onDelete: Cascade)
  outgoing PuzzleRelationship[] @relation("PuzzleSource")
  incoming PuzzleRelationship[] @relation("PuzzleTarget")

  @@unique([teamId, id, kind])
  @@unique([teamId, kind, canonicalKey, generation])
  @@index([teamId, kind, retiredAt, id])
}

model PuzzleRelationshipType {
  teamId       String
  code         String
  label        String
  inverseLabel String?
  enabled      Boolean @default(true)

  team  Team                         @relation(fields: [teamId], references: [id], onDelete: Cascade)
  pairs PuzzleRelationshipTypePair[]

  @@id([teamId, code])
}

model PuzzleRelationshipTypePair {
  teamId     String
  typeCode   String
  sourceKind String
  targetKind String
  enabled    Boolean @default(true)

  type          PuzzleRelationshipType @relation(fields: [teamId, typeCode], references: [teamId, code], onDelete: Cascade)
  relationships PuzzleRelationship[]

  @@id([teamId, typeCode, sourceKind, targetKind])
}

model PuzzleRelationship {
  id                  String               @id @default(uuid()) @db.Uuid
  teamId              String
  sourceId            String               @db.Uuid
  sourceKind          String
  targetId            String               @db.Uuid
  targetKind          String
  typeCode            String
  provenanceKind      PuzzleProvenanceKind
  provenanceKey       String
  provenanceReference String?
  createdByUserId     String?
  createdAt           DateTime             @default(now())
  deactivatedByUserId String?
  deactivatedAt       DateTime?
  deactivationCode    String?

  source   PuzzleObject               @relation("PuzzleSource", fields: [teamId, sourceId, sourceKind], references: [teamId, id, kind], onDelete: NoAction)
  target   PuzzleObject               @relation("PuzzleTarget", fields: [teamId, targetId, targetKind], references: [teamId, id, kind], onDelete: NoAction)
  typePair PuzzleRelationshipTypePair @relation(fields: [teamId, typeCode, sourceKind, targetKind], references: [teamId, typeCode, sourceKind, targetKind], onDelete: Cascade)
  events   PuzzleRelationshipEvent[]

  @@unique([teamId, id])
  @@index([teamId, sourceId, deactivatedAt, createdAt, id])
  @@index([teamId, targetId, deactivatedAt, createdAt, id])
}

model PuzzleRelationshipEvent {
  id             String                      @id @default(uuid()) @db.Uuid
  teamId         String
  relationshipId String                      @db.Uuid
  kind           PuzzleRelationshipEventKind
  actorUserId    String?
  systemActor    String?
  occurredAt     DateTime                    @default(now())
  reason         String?

  relationship PuzzleRelationship @relation(fields: [teamId, relationshipId], references: [teamId, id], onDelete: Cascade)

  @@unique([teamId, relationshipId, kind])
  @@index([teamId, relationshipId, occurredAt, id])
}
```

## PostgreSQL constraints and lifecycle

Use SQL in the future additive migration for the following constraints.

- Partial unique object index on `(teamId, kind, canonicalKey) WHERE retiredAt IS NULL`.
- Partial unique assertion index on `(teamId, sourceId, typeCode, targetId, provenanceKind, provenanceKey) WHERE deactivatedAt IS NULL`.
- Checks for positive generation, differing endpoint IDs, exactly one event actor (human user ID or stable system actor code), and timestamp ordering. Bound input lengths and validate code syntax and allowed kinds in the server registry.
- Composite FKs share the same team ID, prove endpoint kinds and require a registered pair. SQL cannot decide whether the canonical domain still exists or whether a role can read it. Current access and liveness checks remain in the service.

An assertion is active when `deactivatedAt` is null. Provenance and endpoints are immutable. A material correction deactivates the old assertion and creates a replacement with two auditable transitions. The initial API has no arbitrary edit or reactivation. The event journal records every supported mutation and is written atomically. Actor strings preserve history through user deletion and are not a second identity system. A null summary actor denotes system activity, with the system identity in the event.

Normal application paths archive objects and assertions, and do not physically remove types, pairs or events. Team deletion is the sole proposed hard purge through the cascading type hierarchy and event FK. This preserves existing team deletion behavior if approved. Confirm retention or export requirements before enabling this path and test the actual Prisma-generated PostgreSQL DDL, including the shared FK fields and team cascade. If retention is required after tenant deletion, agree on an explicit archive boundary before implementation.
