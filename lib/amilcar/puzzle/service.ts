import type {
  Prisma,
  PuzzleObject,
  PuzzleProvenanceKind,
  Role,
} from '@/generated/client';
import { ApiError } from '@/lib/errors';
import { runSerializableTransaction } from '@/lib/prisma-transaction';
import { isAllowed } from 'models/user';
import { visiblePage, type PageQuery } from './pagination';

import { controls, resolve, type Scope, type Viewer } from './domain-context';

export type { Viewer } from './domain-context';

const typeCode = 'MITIGATED_BY';
const provenanceKind = 'AMILCAR_MANUAL';
const provenanceKey = 'manual';

const missing = () => new ApiError(404, 'Not found');
export const mayAuthor = (role: Role) => role === 'OWNER' || role === 'ADMIN';

export function requireAuthor(role: Role) {
  if (!mayAuthor(role)) throw new ApiError(403, 'Forbidden');
}

export function inPuzzleTeam<T>(
  viewer: Viewer,
  run: (tx: Prisma.TransactionClient, team: Scope) => Promise<T>
) {
  return runSerializableTransaction(async (tx) => {
    const team = await tx.team.findUnique({
      where: { id: viewer.teamId },
      select: { id: true, slug: true, properties: true },
    });
    if (!team) throw missing();
    return run(tx, team);
  });
}

function inPuzzleRead<T>(
  viewer: Viewer,
  run: (tx: Prisma.TransactionClient, team: Scope) => Promise<T>
) {
  return inPuzzleTeam(viewer, async (tx, team) => {
    const membership = await tx.teamMember.findUnique({
      where: {
        teamId_userId: { teamId: viewer.teamId, userId: viewer.userId },
      },
      select: { role: true },
    });
    if (membership?.role !== viewer.role) throw missing();
    return run(tx, team);
  });
}

const summarize = (
  object: PuzzleObject,
  domain: Pick<
    NonNullable<Awaited<ReturnType<typeof resolve>>>,
    'name' | 'reference'
  >
) => ({
  id: object.id,
  kind: object.kind,
  name: domain.name,
  reference: domain.reference,
  generation: object.generation,
  registeredAt: object.registeredAt,
  active: true,
  identitySource: 'UPSTREAM',
});

type ObjectSummary = ReturnType<typeof summarize>;
type EdgeSummary = {
  id: string;
  type: string;
  provenance: PuzzleProvenanceKind;
  createdAt: Date;
  endpoint: ObjectSummary;
  canDeactivate: boolean;
};

async function visible(
  tx: Prisma.TransactionClient,
  viewer: Viewer,
  team: Scope,
  object: PuzzleObject | null
) {
  if (!object || object.teamId !== viewer.teamId || object.retiredAt)
    return null;
  const domain = await resolve(
    tx,
    viewer,
    team,
    object.kind,
    object.canonicalKey
  );
  return domain ? summarize(object, domain) : null;
}

export function listCandidates(viewer: Viewer, query: PageQuery = {}) {
  return inPuzzleRead(viewer, async (tx, team) => {
    const canRead =
      isAllowed(viewer.role, 'rm', 'read') &&
      isAllowed(viewer.role, 'task', 'read');
    const risks = await visiblePage(
      query,
      pageScope(viewer, 'candidates'),
      (after, take) =>
        canRead
          ? tx.puzzleObject.findMany({
              where: {
                teamId: viewer.teamId,
                kind: 'RISK',
                retiredAt: null,
                OR: after
                  ? [
                      { registeredAt: { lt: after.at } },
                      { registeredAt: after.at, id: { lt: after.id } },
                    ]
                  : undefined,
              },
              orderBy: [{ registeredAt: 'desc' }, { id: 'desc' }],
              take,
            })
          : Promise.resolve([]),
      (row) => ({ id: row.id, at: row.registeredAt }),
      (row) => visible(tx, viewer, team, row)
    );
    return {
      risks: risks.items,
      nextCursor: risks.nextCursor,
      controls:
        mayAuthor(viewer.role) && isAllowed(viewer.role, 'csc', 'read')
          ? controls(team)
          : [],
      canAuthor: mayAuthor(viewer.role),
    };
  });
}
export type RelationshipQuery = PageQuery & {
  sourceKind?: 'RISK';
  targetKind?: 'CONTROL';
  relationshipType?: 'MITIGATED_BY';
  provenance?: 'AMILCAR_MANUAL' | 'UPSTREAM' | 'IMPORT';
  active?: boolean;
};

function readableEndpoints(
  tx: Prisma.TransactionClient,
  viewer: Viewer,
  team: Scope
) {
  const cache = new Map<string, Promise<ObjectSummary | null>>();
  return (object: PuzzleObject) => {
    const existing = cache.get(object.id);
    if (existing) return existing;
    const result = visible(tx, viewer, team, object);
    cache.set(object.id, result);
    return result;
  };
}

function pageScope(viewer: Viewer, ...filters: unknown[]) {
  return [viewer.teamId, viewer.userId, viewer.role, ...filters];
}

function readMitigations(
  tx: Prisma.TransactionClient,
  viewer: Viewer,
  team: Scope,
  query: RelationshipQuery,
  direction?: { id: string; kind: 'incoming' | 'outgoing' }
) {
  const resolve = readableEndpoints(tx, viewer, team);
  const canRead =
    isAllowed(viewer.role, 'rm', 'read') &&
    isAllowed(viewer.role, 'task', 'read') &&
    isAllowed(viewer.role, 'csc', 'read');
  const catalog = canRead
    ? controls(team).map((control) => control.reference)
    : [];
  const filter = [
    query.sourceKind ?? 'RISK',
    query.targetKind ?? 'CONTROL',
    query.relationshipType ?? typeCode,
    query.provenance ?? null,
    query.active ?? null,
  ];
  return visiblePage(
    query,
    pageScope(
      viewer,
      'relationships',
      direction?.id ?? null,
      direction?.kind ?? null,
      ...filter
    ),
    (after, take) =>
      catalog.length
        ? tx.puzzleRelationship.findMany({
            where: {
              teamId: viewer.teamId,
              sourceKind: 'RISK',
              targetKind: 'CONTROL',
              typeCode,
              provenanceKind: query.provenance,
              deactivatedAt:
                query.active === undefined
                  ? undefined
                  : query.active
                    ? null
                    : { not: null },
              sourceId:
                direction?.kind === 'outgoing' ? direction.id : undefined,
              targetId:
                direction?.kind === 'incoming' ? direction.id : undefined,
              source: { retiredAt: null },
              target: { retiredAt: null, canonicalKey: { in: catalog } },
              OR: after
                ? [
                    { createdAt: { lt: after.at } },
                    { createdAt: after.at, id: { lt: after.id } },
                  ]
                : undefined,
            },
            include: { source: true, target: true },
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            take,
          })
        : Promise.resolve([]),
    (row) => ({ id: row.id, at: row.createdAt }),
    async (row) => {
      const [source, target] = await Promise.all([
        resolve(row.source),
        resolve(row.target),
      ]);
      if (!source || !target) return null;
      return {
        id: row.id,
        type: row.typeCode,
        provenance: row.provenanceKind,
        createdAt: row.createdAt,
        source,
        target,
        active: !row.deactivatedAt,
        canDeactivate:
          !row.deactivatedAt &&
          mayAuthor(viewer.role) &&
          row.provenanceKind === provenanceKind,
      };
    }
  );
}

export function listRelationships(viewer: Viewer, query: RelationshipQuery) {
  return inPuzzleRead(viewer, (tx, team) =>
    readMitigations(tx, viewer, team, query)
  );
}

export function object360(
  viewer: Viewer,
  id: string,
  options: {
    limit?: number;
    incomingCursor?: string;
    outgoingCursor?: string;
    includeContext?: boolean;
  } = {}
) {
  return inPuzzleRead(viewer, async (tx, team) => {
    const root = await tx.puzzleObject.findFirst({
      where: { teamId: viewer.teamId, id },
    });
    if (!root || root.teamId !== viewer.teamId || root.retiredAt)
      throw missing();
    const domain = await resolve(
      tx,
      viewer,
      team,
      root.kind,
      root.canonicalKey,
      options.includeContext ?? true
    );
    if (!domain) throw missing();
    const object = summarize(root, domain);
    const incoming = await readMitigations(
      tx,
      viewer,
      team,
      { active: true, limit: options.limit, cursor: options.incomingCursor },
      { id, kind: 'incoming' }
    );
    const outgoing = await readMitigations(
      tx,
      viewer,
      team,
      { active: true, limit: options.limit, cursor: options.outgoingCursor },
      { id, kind: 'outgoing' }
    );
    return {
      object,
      businessContext: domain.businessContext,
      incoming: incoming.items.map(
        ({ target: _target, source, ...edge }): EdgeSummary => ({
          ...edge,
          endpoint: source,
        })
      ),
      outgoing: outgoing.items.map(
        ({ source: _source, target, ...edge }): EdgeSummary => ({
          ...edge,
          endpoint: target,
        })
      ),
      incomingCursor: incoming.nextCursor,
      outgoingCursor: outgoing.nextCursor,
    };
  });
}

export function listHistory(viewer: Viewer, query: PageQuery) {
  return inPuzzleRead(viewer, (tx, team) => {
    const resolve = readableEndpoints(tx, viewer, team);
    const kinds: string[] = [];
    if (isAllowed(viewer.role, 'task', 'read')) {
      kinds.push('TASK');
      if (isAllowed(viewer.role, 'rm', 'read')) kinds.push('RISK');
    }
    const catalog = isAllowed(viewer.role, 'csc', 'read')
      ? controls(team).map((control) => control.reference)
      : [];
    if (catalog.length) kinds.push('CONTROL');
    const eventSubjects: Prisma.PuzzleRelationshipEventWhereInput[] = [
      { relationshipId: null },
    ];
    if (kinds.includes('RISK') && catalog.length) {
      eventSubjects.push({
        relationship: {
          typeCode,
          sourceKind: 'RISK',
          targetKind: 'CONTROL',
          source: { retiredAt: null },
          target: { retiredAt: null, canonicalKey: { in: catalog } },
        },
      });
    }
    const actors = new Map<string, Promise<string | null>>();
    function actorName(id: string) {
      const existing = actors.get(id);
      if (existing) return existing;
      const name = tx.teamMember
        .findUnique({
          where: { teamId_userId: { teamId: viewer.teamId, userId: id } },
          select: { user: { select: { name: true } } },
        })
        .then((member) => member?.user.name ?? null);
      actors.set(id, name);
      return name;
    }
    return visiblePage(
      query,
      pageScope(viewer, 'history'),
      (after, take) =>
        tx.puzzleRelationshipEvent.findMany({
          where: {
            teamId: viewer.teamId,
            object: { retiredAt: null, kind: { in: kinds } },
            AND: [
              { OR: eventSubjects },
              ...(after
                ? [
                    {
                      OR: [
                        { occurredAt: { lt: after.at } },
                        { occurredAt: after.at, id: { lt: after.id } },
                      ],
                    },
                  ]
                : []),
            ],
          },
          include: {
            object: true,
            relationship: { include: { source: true, target: true } },
          },
          orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
          take,
        }),
      (row) => ({ id: row.id, at: row.occurredAt }),
      async (row) => {
        const edge = row.relationship;
        const object = await resolve(row.object);
        if (!object || (row.relationshipId && !edge)) return null;
        if (
          edge &&
          (edge.typeCode !== typeCode ||
            edge.sourceKind !== 'RISK' ||
            edge.targetKind !== 'CONTROL')
        )
          return null;
        const source = edge ? await resolve(edge.source) : object;
        const target = edge ? await resolve(edge.target) : null;
        if (!source || (edge && !target)) return null;
        const label = ({ kind, name, reference }: ObjectSummary) => ({
          kind,
          name,
          reference: kind === 'CONTROL' ? reference : undefined,
        });
        const actor = row.actorUserId ? await actorName(row.actorUserId) : null;
        return {
          id: row.id,
          kind: row.kind,
          occurredAt: row.occurredAt,
          type: edge?.typeCode ?? null,
          provenance: edge?.provenanceKind ?? 'UPSTREAM',
          active:
            row.kind === 'RELATIONSHIP_CREATED' ||
            row.kind === 'OBJECT_REGISTERED',
          source: label(source),
          target: target ? label(target) : null,
          actor,
          system: !row.actorUserId && Boolean(row.systemActor),
        };
      }
    );
  });
}
async function register(
  tx: Prisma.TransactionClient,
  viewer: Viewer,
  team: Scope,
  kind: 'CONTROL' | 'TASK',
  reference: string
) {
  if (!(await resolve(tx, viewer, team, kind, reference))) throw missing();
  const key = {
    teamId: viewer.teamId,
    kind,
    canonicalKey: reference,
    generation: 1,
  };
  await tx.puzzleObject.createMany({ data: key, skipDuplicates: true });
  const object = await tx.puzzleObject.findFirst({
    where: { ...key, retiredAt: null },
  });
  if (!object) throw missing();
  return object;
}

export function registerObject(
  viewer: Viewer,
  kind: 'CONTROL' | 'TASK',
  reference: string
) {
  requireAuthor(viewer.role);
  return inPuzzleTeam(viewer, async (tx, team) => {
    let key = reference;
    if (kind === 'TASK') {
      const id = Number(reference);
      await lockTask(tx, viewer.teamId, id);
      key = String(id);
    }
    return { id: (await register(tx, viewer, team, kind, key)).id };
  });
}

async function lockTask(
  tx: Prisma.TransactionClient,
  teamId: string,
  id: number
) {
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw missing();
  const rows = await tx.$queryRaw<{ id: number }[]>`
    SELECT id FROM "Task" WHERE "teamId" = ${teamId} AND id = ${id} FOR SHARE
  `;
  if (!rows.length) throw missing();
}

export function createMitigation(
  viewer: Viewer,
  riskId: string,
  reference: string
) {
  requireAuthor(viewer.role);
  return inPuzzleTeam(viewer, async (tx, team) => {
    const source = await tx.puzzleObject.findFirst({
      where: { teamId: viewer.teamId, id: riskId },
    });
    if (!source || !(await visible(tx, viewer, team, source))) throw missing();
    if (source.kind !== 'RISK')
      throw new ApiError(422, 'A mitigation must start at a risk');
    await lockTask(tx, viewer.teamId, Number(source.canonicalKey));
    const target = await register(tx, viewer, team, 'CONTROL', reference);

    const type = { teamId: viewer.teamId, code: typeCode };
    const pair = {
      teamId: viewer.teamId,
      typeCode,
      sourceKind: 'RISK',
      targetKind: 'CONTROL',
    };
    await tx.puzzleRelationshipType.createMany({
      data: { ...type, label: 'Mitigated by', inverseLabel: 'Mitigates' },
      skipDuplicates: true,
    });
    await tx.puzzleRelationshipTypePair.createMany({
      data: pair,
      skipDuplicates: true,
    });
    if (
      !(await tx.puzzleRelationshipTypePair.findFirst({
        where: { ...pair, enabled: true, type: { enabled: true } },
      }))
    )
      throw new ApiError(422, 'Mitigation relationships are disabled');

    const key = {
      ...pair,
      sourceId: source.id,
      targetId: target.id,
      provenanceKind,
      provenanceKey,
    } as const;
    const { count } = await tx.puzzleRelationship.createMany({
      data: { ...key, createdByUserId: viewer.userId },
      skipDuplicates: true,
    });
    const edge = await tx.puzzleRelationship.findFirstOrThrow({
      where: { ...key, deactivatedAt: null },
    });
    return { id: edge.id, created: count === 1 };
  });
}

export function deactivateMitigation(viewer: Viewer, id: string) {
  requireAuthor(viewer.role);
  return inPuzzleTeam(viewer, async (tx, team) => {
    const edge = await tx.puzzleRelationship.findFirst({
      where: { teamId: viewer.teamId, id, provenanceKind },
      include: { source: true, target: true },
    });
    if (
      !edge ||
      !(await visible(tx, viewer, team, edge.source)) ||
      !(await visible(tx, viewer, team, edge.target))
    )
      throw missing();

    await tx.puzzleRelationship.updateMany({
      where: { teamId: viewer.teamId, id, deactivatedAt: null },
      data: {
        deactivatedAt: new Date(),
        deactivatedByUserId: viewer.userId,
        deactivationCode: 'MANUAL',
      },
    });
  });
}
