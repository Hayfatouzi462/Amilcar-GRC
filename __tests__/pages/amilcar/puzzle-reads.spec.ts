/** @jest-environment node */
import { runSerializableTransaction } from 'lib/prisma-transaction';
import { isAllowed } from 'models/user';
import { permissions } from '@/lib/permissions';
import {
  listHistory,
  listRelationships,
  object360,
} from 'lib/amilcar/puzzle/service';
import type { Viewer } from 'lib/amilcar/puzzle/service';

jest.mock('lib/prisma-transaction', () => ({
  runSerializableTransaction: jest.fn(),
}));
jest.mock('models/user', () => ({ isAllowed: jest.fn() }));

const createdAt = new Date('2026-12-08T09:00:00.000Z');
const revokedAt = new Date('2026-12-09T09:00:00.000Z');
const source = {
  id: 'risk-id',
  kind: 'RISK',
  teamId: 'a',
  canonicalKey: '1',
  generation: 1,
  registeredAt: createdAt,
  retiredAt: null,
};
const target = {
  ...source,
  id: 'control-id',
  kind: 'CONTROL',
  canonicalKey: '["iso-2022","iso-2022-a-8-5"]',
};
const foreign = { ...target, teamId: 'b', id: 'foreign-id' };
const foreignRisk = { ...source, teamId: 'b', id: 'foreign-risk' };
const disabled = {
  ...target,
  id: 'hidden-id',
  canonicalKey: '["disabled","hidden-source"]',
};
const edge = {
  id: 'edge-id',
  teamId: 'a',
  sourceId: source.id,
  targetId: target.id,
  sourceKind: 'RISK',
  targetKind: 'CONTROL',
  typeCode: 'MITIGATED_BY',
  source,
  target,
  createdAt,
  provenanceKind: 'AMILCAR_MANUAL',
  deactivatedAt: revokedAt as Date | null,
};
const viewer: Viewer = { teamId: 'a', userId: 'actor-id', role: 'OWNER' };
let role: Viewer['role'];
let rows: Array<typeof edge>;
let events: Array<{
  id: string;
  teamId: string;
  object: typeof source;
  relationship: typeof edge;
  relationshipId: string;
  occurredAt: Date;
  kind: string;
  actorUserId: string | null;
  systemActor: string | null;
}>;
const risk = [
  {
    Risk: 'Portal access',
    AssetOwner: 'Business',
    Impact: 'Access',
    RawProbability: 50,
    RawImpact: 40,
  },
  {
    RiskTreatment: 'Mitigate',
    TreatmentCost: '0',
    TreatmentStatus: 1,
    TreatedProbability: 30,
    TreatedImpact: 20,
  },
];

const tx = {
  team: {
    findUnique: jest.fn(
      ({ where }): { id: string; slug: string; properties: object } => ({
        id: where.id,
        slug: 'canonical-team',
        properties: { csc_iso: ['iso-2022'] },
      })
    ),
  },
  teamMember: {
    findUnique: jest.fn(async ({ where, select }) => {
      if (where.teamId_userId.teamId !== 'a') return null;
      if (select.role) return { role };
      return where.teamId_userId.userId === 'actor-id'
        ? { user: { name: 'Demo Owner' } }
        : null;
    }),
  },
  task: {
    findFirst: jest.fn(
      ({
        where,
      }): { title: string; properties: object; taskNumber: number } | null =>
        where.teamId === 'a' && where.id === 1
          ? { title: 'Task', properties: { rm_risk: risk }, taskNumber: 1 }
          : null
    ),
  },
  puzzleObject: {
    findFirst: jest.fn(({ where }) =>
      [source, target, foreign, foreignRisk, disabled].find(
        (item) => item.teamId === where.teamId && item.id === where.id
      )
    ),
  },
  puzzleRelationship: {
    findMany: jest.fn(({ where }) =>
      rows.filter(
        (item) =>
          where.teamId === item.teamId &&
          (!where.sourceId || where.sourceId === item.sourceId) &&
          (!where.targetId || where.targetId === item.targetId) &&
          (!where.provenanceKind ||
            where.provenanceKind === item.provenanceKind) &&
          (where.deactivatedAt === undefined ||
            (where.deactivatedAt === null
              ? !item.deactivatedAt
              : Boolean(item.deactivatedAt)))
      )
    ),
  },
  puzzleRelationshipEvent: {
    findMany: jest.fn(({ where }) =>
      events.filter((event) => event.teamId === where.teamId)
    ),
  },
};

beforeEach(() => {
  jest.clearAllMocks();
  role = 'OWNER';
  rows = [edge];
  events = [
    {
      id: 'created-event',
      teamId: 'a',
      object: source,
      relationship: edge,
      relationshipId: edge.id,
      occurredAt: createdAt,
      kind: 'RELATIONSHIP_CREATED',
      actorUserId: 'actor-id',
      systemActor: null,
    },
    {
      id: 'deactivated-event',
      teamId: 'a',
      object: source,
      relationship: edge,
      relationshipId: edge.id,
      occurredAt: revokedAt,
      kind: 'RELATIONSHIP_DEACTIVATED',
      actorUserId: 'left-team',
      systemActor: null,
    },
  ];
  jest.mocked(isAllowed).mockReturnValue(true);
  jest
    .mocked(runSerializableTransaction)
    .mockImplementation((run) =>
      run(tx as unknown as Parameters<typeof run>[0])
    );
});

it.each(['OWNER', 'ADMIN', 'MEMBER', 'AUDITOR'] as const)(
  'serves authorized relationships to %s with the existing author capability',
  async (memberRole) => {
    role = memberRole;
    rows = [{ ...edge, deactivatedAt: null }];
    const result = await listRelationships(
      { ...viewer, role },
      { active: true, provenance: 'AMILCAR_MANUAL' }
    );
    expect(result.items).toHaveLength(1);
    expect(result.items[0].canDeactivate).toBe(
      role === 'OWNER' || role === 'ADMIN'
    );
    expect(
      (await listRelationships({ ...viewer, role }, { active: false })).items
    ).toEqual([]);
  }
);

it('omits disabled, inaccessible and foreign endpoints before returning the Explorer or Object 360', async () => {
  rows = [
    { ...edge, deactivatedAt: null },
    { ...edge, id: 'hidden-edge', target: disabled, deactivatedAt: null },
    { ...edge, id: 'foreign-edge', target: foreign, deactivatedAt: null },
    { ...edge, teamId: 'b' },
  ];
  expect(
    (await listRelationships(viewer, {})).items.map((item) => item.id)
  ).toEqual([edge.id]);
  expect(
    (await object360(viewer, source.id)).outgoing.map((item) => item.id)
  ).toEqual([edge.id]);
  for (const id of [foreign.id, 'unknown'])
    await expect(object360(viewer, id)).rejects.toMatchObject({ status: 404 });
  jest
    .mocked(isAllowed)
    .mockImplementation((_role, resource) => resource !== 'csc');
  expect(await listRelationships(viewer, {})).toEqual({
    items: [],
    nextCursor: null,
  });
  expect((await object360(viewer, source.id)).outgoing).toEqual([]);
});

it('serves only authorized audit events with original timestamps, provenance and same-team display names', async () => {
  const first = events[0];
  events.push(
    {
      ...first,
      id: 'hidden-event',
      relationship: { ...edge, target: disabled },
    },
    {
      ...first,
      id: 'foreign-endpoint-event',
      relationship: { ...edge, target: foreign },
    },
    { ...first, teamId: 'b', id: 'foreign-team-event' }
  );
  const result = await listHistory(viewer, {});
  expect(result.items).toMatchObject([
    {
      kind: 'RELATIONSHIP_CREATED',
      occurredAt: createdAt,
      active: true,
      provenance: 'AMILCAR_MANUAL',
      actor: 'Demo Owner',
    },
    {
      kind: 'RELATIONSHIP_DEACTIVATED',
      occurredAt: revokedAt,
      active: false,
      provenance: 'AMILCAR_MANUAL',
      actor: null,
    },
  ]);
  const serialized = JSON.stringify(result);
  for (const sensitive of [
    'foreign',
    'hidden',
    source.id,
    target.id,
    'actor-id',
    'left-team',
  ])
    expect(serialized).not.toContain(sensitive);
  expect(tx.teamMember.findUnique).toHaveBeenCalledWith(
    expect.objectContaining({
      where: { teamId_userId: { teamId: 'a', userId: 'actor-id' } },
    })
  );
  jest
    .mocked(isAllowed)
    .mockImplementation((_role, resource) => resource !== 'rm');
  expect(await listHistory(viewer, {})).toEqual({
    items: [],
    nextCursor: null,
  });
});

it('rechecks membership in the same read transaction', async () => {
  role = 'MEMBER';
  await expect(listHistory(viewer, {})).rejects.toMatchObject({ status: 404 });
  expect(tx.puzzleRelationshipEvent.findMany).not.toHaveBeenCalled();
});

it('projects stored Risk values and refreshes the context under the same Puzzle identity', async () => {
  const original = await object360(viewer, source.id);
  expect(original.businessContext).toEqual({
    kind: 'RISK',
    navigation: {
      href: '/teams/canonical-team/tasks/1?tab=risk-management',
      labelKey: 'open-risk-management',
    },
    assetOwner: 'Business',
    impactDescription: 'Access',
    likelihood: 50,
    impact: 40,
    treatment: 'Mitigate',
    treatmentStatus: 1,
  });

  tx.task.findFirst.mockReturnValueOnce({
    title: 'Task',
    taskNumber: 1,
    properties: {
      rm_risk: [
        { ...risk[0], Risk: 'Updated Risk', RawProbability: 0, Rating: 'HIGH' },
        risk[1],
      ],
    },
  });
  const updated = await object360(viewer, source.id);
  expect(updated.object).toMatchObject({
    id: original.object.id,
    name: 'Updated Risk',
  });
  expect(updated.businessContext).toMatchObject({ likelihood: 0 });
  expect(updated.businessContext?.navigation).toEqual(
    original.businessContext?.navigation
  );
  expect(updated.businessContext).not.toHaveProperty('rating');
});

it('withholds Risk context when the source was deleted or fails canonical validation', async () => {
  for (const properties of [
    {},
    { rm_risk: [{ Risk: 'Incomplete' }, risk[1]] },
  ]) {
    tx.task.findFirst.mockReturnValueOnce({
      title: 'Task',
      taskNumber: 1,
      properties,
    });
    await expect(object360(viewer, source.id)).rejects.toMatchObject({
      status: 404,
    });
  }
  await expect(object360(viewer, foreignRisk.id)).rejects.toMatchObject({
    status: 404,
  });

  tx.task.findFirst.mockClear();
  jest
    .mocked(isAllowed)
    .mockImplementation((_role, resource) => resource !== 'rm');
  await expect(object360(viewer, source.id)).rejects.toMatchObject({
    status: 404,
  });
  expect(tx.task.findFirst).not.toHaveBeenCalled();
});

it('returns enabled Control metadata and only explicitly stored implementation status', async () => {
  const control = await object360(viewer, target.id);
  expect(control.businessContext).toEqual({
    kind: 'CONTROL',
    navigation: {
      href: '/teams/canonical-team/csc?framework=iso-2022&section=technological&control=iso-2022-a-8-5',
      labelKey: 'open-cybersecurity-controls',
    },
    framework: 'iso-2022',
    controlId: 'iso-2022-a-8-5',
    sectionId: 'technological',
  });

  const team = {
    id: 'a',
    slug: 'canonical-team',
    properties: {
      csc_iso: ['iso-2022'],
      'csc_statuses_iso-2022': { 'iso-2022-a-8-5': 'planned' },
    },
  };
  tx.team.findUnique.mockReturnValueOnce(team);
  expect((await object360(viewer, target.id)).businessContext).toMatchObject({
    implementationStatus: 'planned',
  });
  tx.team.findUnique.mockReturnValueOnce(team);
  expect(
    (await object360(viewer, target.id, { includeContext: false }))
      .businessContext
  ).toBeUndefined();
  tx.team.findUnique.mockReturnValueOnce(team);
  jest
    .mocked(isAllowed)
    .mockImplementation((_role, resource) => resource !== 'team');
  expect((await object360(viewer, target.id)).businessContext).toBeUndefined();
  jest
    .mocked(isAllowed)
    .mockImplementation((_role, resource) => resource !== 'csc');
  await expect(object360(viewer, target.id)).rejects.toMatchObject({
    status: 404,
  });
});

it('hides a Control when its framework is disabled even with a residual status', async () => {
  tx.team.findUnique.mockReturnValueOnce({
    id: 'a',
    slug: 'canonical-team',
    properties: {
      csc_iso: [],
      'csc_statuses_iso-2022': { 'iso-2022-a-8-5': 'planned' },
    },
  });
  await expect(object360(viewer, target.id)).rejects.toMatchObject({
    status: 404,
  });
  await expect(object360(viewer, disabled.id)).rejects.toMatchObject({
    status: 404,
  });
});

it.each([
  ['OWNER', true],
  ['ADMIN', true],
  ['MEMBER', false],
  ['AUDITOR', true],
] as const)(
  'uses owning-domain permissions for both %s source links',
  async (memberRole, canRead) => {
    role = memberRole;
    jest
      .mocked(isAllowed)
      .mockImplementation((role, resource, action) =>
        permissions[role].some(
          (permission) =>
            permission.resource === resource &&
            (permission.actions === '*' || permission.actions.includes(action))
        )
      );
    for (const id of [source.id, target.id]) {
      const response = object360({ ...viewer, role }, id);
      if (canRead) {
        expect((await response).businessContext?.navigation.href).toMatch(
          /^\/teams\/canonical-team\//
        );
      } else {
        await expect(response).rejects.toMatchObject({
          status: 404,
          message: 'Not found',
        });
      }
    }
  }
);

it('uses the same denial for foreign and unknown IDs and sends no navigation in history', async () => {
  for (const id of [foreignRisk.id, foreign.id, 'unknown']) {
    await expect(object360(viewer, id)).rejects.toMatchObject({
      status: 404,
      message: 'Not found',
    });
  }
  const history = await listHistory(viewer, {});
  expect(history.items.length).toBeGreaterThan(0);
  expect(JSON.stringify(history)).not.toContain('navigation');
});
