/** @jest-environment node */
import type { GetServerSidePropsContext } from 'next';
import { getServerSideProps as openTask } from '@/pages/teams/[slug]/tasks/[taskNumber]';
import { getServerSideProps as openCsc } from '@/pages/teams/[slug]/csc';
import { prisma } from '@/lib/prisma';
import { getTeamAccess } from '@/lib/teams';
import type { Role } from '@/generated/client';
import type { ISO } from 'types/csc';
import { createMockReq, createMockRes } from '../../helpers/mockReqRes';

jest.mock('lib/prisma', () => ({
  prisma: { task: { findFirst: jest.fn() } },
}));
jest.mock('lib/teams', () => ({ getTeamAccess: jest.fn() }));
jest.mock('components/interfaces/csc', () => ({}));
jest.mock('components/shared', () => ({}));
jest.mock('components/interfaces/Task', () => ({}));
jest.mock('components/interfaces/rpa', () => ({}));
jest.mock('components/interfaces/tia', () => ({}));
jest.mock('components/interfaces/pia', () => ({}));
jest.mock('components/interfaces/risk-management', () => ({}));
jest.mock('hooks/useRpaCreation', () => ({}));

const denied = { notFound: true };
const taskQuery = { taskNumber: '6', tab: 'risk-management' };
const controlQuery = {
  framework: 'iso-2022',
  section: 'technological',
  control: 'iso-2022-a-8-5',
};
const storedTask = {
  properties: {
    rm_risk: [
      {
        Risk: 'Risk',
        AssetOwner: '',
        Impact: '',
        RawProbability: 0,
        RawImpact: 0,
      },
      {
        RiskTreatment: '',
        TreatmentCost: '',
        TreatmentStatus: 0,
        TreatedProbability: 0,
        TreatedImpact: 0,
      },
    ],
  },
};

function context(
  query: GetServerSidePropsContext['query']
): GetServerSidePropsContext {
  return {
    req: createMockReq(),
    res: createMockRes(),
    query: { slug: 'team-a', ...query },
    resolvedUrl: '/teams/team-a',
  };
}

function access(role: Role, frameworks: ISO[] = ['iso-2022']) {
  jest.mocked(getTeamAccess).mockResolvedValue({
    team: { id: 'authorized-team' },
    teamMember: { role },
    teamProperties: { csc_iso: frameworks },
  } as NonNullable<Awaited<ReturnType<typeof getTeamAccess>>>);
}

beforeEach(() => {
  jest.resetAllMocks();
  access('OWNER');
  jest.mocked(prisma.task.findFirst).mockResolvedValue(storedTask as never);
});

it.each(['OWNER', 'ADMIN', 'AUDITOR'] as const)(
  'authorizes both precise destinations for %s',
  async (role) => {
    access(role);
    await expect(openTask(context(taskQuery))).resolves.toMatchObject({
      props: { canReadRisk: true, riskLanding: true },
    });
    expect(prisma.task.findFirst).toHaveBeenCalledWith({
      where: { teamId: 'authorized-team', taskNumber: 6 },
      select: { properties: true },
    });
    await expect(openCsc(context(controlQuery))).resolves.toMatchObject({
      props: { selectedControl: controlQuery },
    });
  }
);

it('denies both direct URLs to MEMBER without a task read and preserves the normal task URL', async () => {
  access('MEMBER');
  await expect(openTask(context(taskQuery))).resolves.toEqual(denied);
  await expect(openCsc(context(controlQuery))).resolves.toEqual(denied);
  expect(prisma.task.findFirst).not.toHaveBeenCalled();
  await expect(openTask(context({ taskNumber: '6' }))).resolves.toMatchObject({
    props: { canReadRisk: false, riskLanding: false },
  });
});

it('denies foreign teams before resolving destination objects', async () => {
  jest.mocked(getTeamAccess).mockResolvedValue(null);
  await expect(
    openTask(context({ ...taskQuery, slug: 'team-b' }))
  ).resolves.toEqual(denied);
  await expect(
    openCsc(context({ ...controlQuery, slug: 'team-b' }))
  ).resolves.toEqual(denied);
  expect(prisma.task.findFirst).not.toHaveBeenCalled();
});

it('keeps invalid tabs and ordinary routes safe and denies missing Risks', async () => {
  await expect(
    openTask(context({ ...taskQuery, tab: 'fake-tab' }))
  ).resolves.toMatchObject({
    props: { riskLanding: false },
  });
  expect(prisma.task.findFirst).not.toHaveBeenCalled();
  await expect(
    openTask(context({ ...taskQuery, tab: ['risk-management', 'other'] }))
  ).resolves.toEqual(denied);
  await expect(
    openTask(context({ ...taskQuery, taskNumber: '6.1' }))
  ).resolves.toEqual(denied);
  jest
    .mocked(prisma.task.findFirst)
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ properties: {} } as never);
  await expect(openTask(context(taskQuery))).resolves.toEqual(denied);
  await expect(openTask(context(taskQuery))).resolves.toEqual(denied);
  await expect(openCsc(context({}))).resolves.toMatchObject({
    props: { selectedControl: null },
  });
});

it('gives the same denial to unknown, disabled, mismatched and repeated Control selectors', async () => {
  access('OWNER', ['iso-2022', 'iso-2013']);
  for (const override of [
    { control: 'missing' },
    { framework: 'iso-2013' },
    { framework: 'matrix' },
    { framework: undefined },
    { section: 'organizational' },
    { section: undefined },
    { control: [controlQuery.control, 'missing'] },
  ]) {
    await expect(
      openCsc(context({ ...controlQuery, ...override }))
    ).resolves.toEqual(denied);
  }
  access('OWNER', []);
  await expect(openCsc(context(controlQuery))).resolves.toEqual(denied);
});
