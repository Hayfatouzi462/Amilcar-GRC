BEGIN;

-- CreateEnum
CREATE TYPE "PuzzleProvenanceKind" AS ENUM ('AMILCAR_MANUAL', 'UPSTREAM', 'IMPORT', 'AI_SUGGESTION');

-- CreateEnum
CREATE TYPE "PuzzleRelationshipEventKind" AS ENUM ('OBJECT_REGISTERED', 'OBJECT_DEACTIVATED', 'RELATIONSHIP_CREATED', 'RELATIONSHIP_DEACTIVATED');

-- CreateTable
CREATE TABLE "PuzzleObject" (
    "id" UUID NOT NULL,
    "teamId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "canonicalKey" TEXT NOT NULL,
    "generation" INTEGER NOT NULL DEFAULT 1,
    "registeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "retiredAt" TIMESTAMP(3),
    "retirementCode" TEXT,
    CONSTRAINT "PuzzleObject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PuzzleRelationshipType" (
    "teamId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "inverseLabel" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "PuzzleRelationshipType_pkey" PRIMARY KEY ("teamId", "code")
);

-- CreateTable
CREATE TABLE "PuzzleRelationshipTypePair" (
    "teamId" TEXT NOT NULL,
    "typeCode" TEXT NOT NULL,
    "sourceKind" TEXT NOT NULL,
    "targetKind" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "PuzzleRelationshipTypePair_pkey" PRIMARY KEY ("teamId", "typeCode", "sourceKind", "targetKind")
);

-- CreateTable
CREATE TABLE "PuzzleRelationship" (
    "id" UUID NOT NULL,
    "teamId" TEXT NOT NULL,
    "sourceId" UUID NOT NULL,
    "sourceKind" TEXT NOT NULL,
    "targetId" UUID NOT NULL,
    "targetKind" TEXT NOT NULL,
    "typeCode" TEXT NOT NULL,
    "provenanceKind" "PuzzleProvenanceKind" NOT NULL,
    "provenanceKey" TEXT NOT NULL,
    "provenanceReference" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deactivatedByUserId" TEXT,
    "deactivatedAt" TIMESTAMP(3),
    "deactivationCode" TEXT,
    CONSTRAINT "PuzzleRelationship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PuzzleRelationshipEvent" (
    "id" UUID NOT NULL,
    "teamId" TEXT NOT NULL,
    "relationshipId" UUID,
    "objectId" UUID NOT NULL,
    "kind" "PuzzleRelationshipEventKind" NOT NULL,
    "actorUserId" TEXT,
    "systemActor" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reason" TEXT,
    CONSTRAINT "PuzzleRelationshipEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PuzzleObject_teamId_kind_retiredAt_id_idx" ON "PuzzleObject"("teamId", "kind", "retiredAt", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PuzzleObject_teamId_id_key" ON "PuzzleObject"("teamId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PuzzleObject_teamId_id_kind_key" ON "PuzzleObject"("teamId", "id", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "PuzzleObject_teamId_kind_canonicalKey_generation_key" ON "PuzzleObject"("teamId", "kind", "canonicalKey", "generation");

-- CreateIndex
CREATE INDEX "PuzzleRelationship_teamId_sourceId_deactivatedAt_createdAt__idx" ON "PuzzleRelationship"("teamId", "sourceId", "deactivatedAt", "createdAt", "id");

-- CreateIndex
CREATE INDEX "PuzzleRelationship_teamId_targetId_deactivatedAt_createdAt__idx" ON "PuzzleRelationship"("teamId", "targetId", "deactivatedAt", "createdAt", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PuzzleRelationship_teamId_id_key" ON "PuzzleRelationship"("teamId", "id");

-- CreateIndex
CREATE INDEX "PuzzleRelationshipEvent_teamId_relationshipId_occurredAt_id_idx" ON "PuzzleRelationshipEvent"("teamId", "relationshipId", "occurredAt", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PuzzleRelationshipEvent_teamId_relationshipId_kind_key" ON "PuzzleRelationshipEvent"("teamId", "relationshipId", "kind");

-- AddForeignKey
ALTER TABLE "PuzzleObject" ADD CONSTRAINT "PuzzleObject_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PuzzleRelationshipType" ADD CONSTRAINT "PuzzleRelationshipType_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PuzzleRelationshipTypePair" ADD CONSTRAINT "PuzzleRelationshipTypePair_teamId_typeCode_fkey" FOREIGN KEY ("teamId", "typeCode") REFERENCES "PuzzleRelationshipType"("teamId", "code") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PuzzleRelationship" ADD CONSTRAINT "PuzzleRelationship_teamId_sourceId_sourceKind_fkey" FOREIGN KEY ("teamId", "sourceId", "sourceKind") REFERENCES "PuzzleObject"("teamId", "id", "kind") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PuzzleRelationship" ADD CONSTRAINT "PuzzleRelationship_teamId_targetId_targetKind_fkey" FOREIGN KEY ("teamId", "targetId", "targetKind") REFERENCES "PuzzleObject"("teamId", "id", "kind") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PuzzleRelationship" ADD CONSTRAINT "PuzzleRelationship_teamId_typeCode_sourceKind_targetKind_fkey" FOREIGN KEY ("teamId", "typeCode", "sourceKind", "targetKind") REFERENCES "PuzzleRelationshipTypePair"("teamId", "typeCode", "sourceKind", "targetKind") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PuzzleRelationshipEvent" ADD CONSTRAINT "PuzzleRelationshipEvent_teamId_objectId_fkey" FOREIGN KEY ("teamId", "objectId") REFERENCES "PuzzleObject"("teamId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PuzzleRelationshipEvent" ADD CONSTRAINT "PuzzleRelationshipEvent_teamId_relationshipId_fkey" FOREIGN KEY ("teamId", "relationshipId") REFERENCES "PuzzleRelationship"("teamId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "PuzzleObject_one_active" ON "PuzzleObject" ("teamId", "kind", "canonicalKey") WHERE "retiredAt" IS NULL;
CREATE UNIQUE INDEX "PuzzleRelationship_one_active" ON "PuzzleRelationship" ("teamId", "sourceId", "typeCode", "targetId", "provenanceKind", "provenanceKey") WHERE "deactivatedAt" IS NULL;

ALTER TABLE "PuzzleObject" ADD CONSTRAINT "PuzzleObject_lifecycle" CHECK ("generation" > 0 AND ("retiredAt" IS NULL OR "retiredAt" >= "registeredAt"));
ALTER TABLE "PuzzleRelationship" ADD CONSTRAINT "PuzzleRelationship_lifecycle" CHECK ("sourceId" <> "targetId" AND ("deactivatedAt" IS NULL OR "deactivatedAt" >= "createdAt"));
ALTER TABLE "PuzzleRelationshipEvent" ADD CONSTRAINT "PuzzleEvent_actor" CHECK (("actorUserId" IS NULL) <> ("systemActor" IS NULL)),
  ADD CONSTRAINT "PuzzleEvent_subject" CHECK (("relationshipId" IS NULL) = ("kind" IN ('OBJECT_REGISTERED', 'OBJECT_DEACTIVATED')));
CREATE UNIQUE INDEX "PuzzleEvent_object_transition" ON "PuzzleRelationshipEvent" ("teamId", "objectId", "kind") WHERE "relationshipId" IS NULL;

CREATE FUNCTION amilcar_puzzle_audit_object() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO "PuzzleRelationshipEvent" ("id","teamId","objectId","kind","systemActor","occurredAt")
    VALUES (gen_random_uuid(), NEW."teamId", NEW."id", 'OBJECT_REGISTERED', 'puzzle-index', NEW."registeredAt");
  ELSIF OLD."retiredAt" IS NULL AND NEW."retiredAt" IS NOT NULL THEN
    INSERT INTO "PuzzleRelationshipEvent" ("id","teamId","objectId","kind","systemActor","occurredAt","reason")
    VALUES (gen_random_uuid(), NEW."teamId", NEW."id", 'OBJECT_DEACTIVATED', 'puzzle-index', NEW."retiredAt", NEW."retirementCode");
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION amilcar_puzzle_audit_relationship() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO "PuzzleRelationshipEvent" ("id","teamId","objectId","relationshipId","kind","actorUserId","systemActor","occurredAt")
    VALUES (gen_random_uuid(), NEW."teamId", NEW."sourceId", NEW."id", 'RELATIONSHIP_CREATED', NEW."createdByUserId",
      CASE WHEN NEW."createdByUserId" IS NULL THEN 'puzzle-index' END, NEW."createdAt");
  ELSIF OLD."deactivatedAt" IS NULL AND NEW."deactivatedAt" IS NOT NULL THEN
    INSERT INTO "PuzzleRelationshipEvent" ("id","teamId","objectId","relationshipId","kind","actorUserId","systemActor","occurredAt","reason")
    VALUES (gen_random_uuid(), NEW."teamId", NEW."sourceId", NEW."id", 'RELATIONSHIP_DEACTIVATED', NEW."deactivatedByUserId",
      CASE WHEN NEW."deactivatedByUserId" IS NULL THEN 'puzzle-index' END, NEW."deactivatedAt", NEW."deactivationCode");
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER amilcar_puzzle_object_audit AFTER INSERT OR UPDATE ON "PuzzleObject" FOR EACH ROW EXECUTE FUNCTION amilcar_puzzle_audit_object();
CREATE TRIGGER amilcar_puzzle_relationship_audit AFTER INSERT OR UPDATE ON "PuzzleRelationship" FOR EACH ROW EXECUTE FUNCTION amilcar_puzzle_audit_relationship();

CREATE FUNCTION amilcar_puzzle_protect_event() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' OR EXISTS (SELECT 1 FROM "Team" WHERE id = OLD."teamId") THEN
    RAISE EXCEPTION 'Puzzle audit events are append-only for an existing team';
  END IF;
  RETURN OLD;
END;
$$;
CREATE TRIGGER amilcar_puzzle_event_protect BEFORE UPDATE OR DELETE ON "PuzzleRelationshipEvent" FOR EACH ROW EXECUTE FUNCTION amilcar_puzzle_protect_event();

CREATE FUNCTION amilcar_puzzle_track_task() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  has_risk boolean := false;
  next_generation integer;
  retired_id uuid;
  transition_time timestamp := clock_timestamp();
BEGIN
  IF TG_OP <> 'DELETE' THEN
    has_risk := coalesce(jsonb_typeof(NEW.properties->'rm_risk') = 'array', false);
    IF has_risk THEN
      has_risk := jsonb_array_length(NEW.properties->'rm_risk') = 2;
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND (OLD.id <> NEW.id OR OLD."teamId" <> NEW."teamId") THEN
    RAISE EXCEPTION 'Task identity and team ownership are immutable';
  END IF;

  IF TG_OP = 'DELETE' OR (TG_OP = 'UPDATE' AND NOT has_risk) THEN
    FOR retired_id IN
      UPDATE "PuzzleObject" SET "retiredAt" = transition_time,
        "retirementCode" = CASE WHEN TG_OP = 'DELETE' THEN 'TASK_DELETED' ELSE 'RISK_REMOVED' END
      WHERE "teamId" = OLD."teamId" AND "canonicalKey" = OLD.id::text
        AND ("kind" = 'RISK' OR (TG_OP = 'DELETE' AND "kind" = 'TASK')) AND "retiredAt" IS NULL
      RETURNING id
    LOOP
      UPDATE "PuzzleRelationship" SET "deactivatedAt" = transition_time, "deactivationCode" = 'ENDPOINT_RETIRED'
      WHERE "teamId" = OLD."teamId" AND ("sourceId" = retired_id OR "targetId" = retired_id)
        AND "deactivatedAt" IS NULL;
    END LOOP;
  END IF;

  IF TG_OP <> 'DELETE' AND has_risk AND NOT EXISTS (
    SELECT 1 FROM "PuzzleObject" WHERE "teamId" = NEW."teamId" AND "kind" = 'RISK'
      AND "canonicalKey" = NEW.id::text AND "retiredAt" IS NULL
  ) THEN
    SELECT coalesce(max("generation"), 0) + 1 INTO next_generation FROM "PuzzleObject"
    WHERE "teamId" = NEW."teamId" AND "kind" = 'RISK' AND "canonicalKey" = NEW.id::text;
    INSERT INTO "PuzzleObject" ("id","teamId","kind","canonicalKey","generation","registeredAt")
    VALUES (gen_random_uuid(), NEW."teamId", 'RISK', NEW.id::text, next_generation, transition_time);
  END IF;
  RETURN NULL;
END;
$$;
CREATE TRIGGER amilcar_puzzle_task_lifecycle
AFTER INSERT OR UPDATE OF properties, id, "teamId" OR DELETE ON "Task"
FOR EACH ROW EXECUTE FUNCTION amilcar_puzzle_track_task();

-- Register current risk slots without rewriting any canonical task.
INSERT INTO "PuzzleObject" ("id","teamId","kind","canonicalKey","generation")
SELECT gen_random_uuid(), "teamId", 'RISK', id::text, 1 FROM "Task"
WHERE CASE WHEN jsonb_typeof(properties->'rm_risk') = 'array'
  THEN jsonb_array_length(properties->'rm_risk') = 2 ELSE false END;


COMMIT;
