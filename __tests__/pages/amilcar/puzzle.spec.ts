import {
  createMockReq,
  createMockRes,
  mockTeamMember,
} from '../../helpers/mockReqRes';
import handler from '../../../pages/api/teams/[slug]/amilcar/puzzle/[...operation]';
import { getSession } from 'lib/session';
import { getTeamMember } from 'models/team';
import {
  createMitigation,
  object360,
} from '../../../lib/amilcar/puzzle/service';
import { ApiError } from 'lib/errors';

jest.mock('lib/session', () => ({ getSession: jest.fn() }));
jest.mock('models/team', () => ({ getTeamMember: jest.fn() }));
jest.mock('lib/prisma', () => ({ prisma: {} }));
jest.mock('models/user', () => ({ isAllowed: jest.fn() }));
jest.mock('lib/amilcar/puzzle/service', () => {
  const actual = jest.requireActual('lib/amilcar/puzzle/service');
  return {
    ...actual,
    object360: jest.fn(),
    createMitigation: jest.fn(actual.createMitigation),
  };
});

const id = 'a5654aad-b601-477c-8ac2-d30f72f1419d';

beforeEach(() => {
  jest.clearAllMocks();
  jest
    .mocked(getSession)
    .mockResolvedValue({ user: { id: 'actor' } } as Awaited<
      ReturnType<typeof getSession>
    >);
});

function member(role: string) {
  jest
    .mocked(getTeamMember)
    .mockResolvedValue({ ...mockTeamMember, role } as unknown as NonNullable<
      Awaited<ReturnType<typeof getTeamMember>>
    >);
}

async function perform(operation: string[], method = 'GET', body?: unknown) {
  const res = createMockRes();
  await handler(
    createMockReq({ query: { slug: 'test-team', operation }, method, body }),
    res
  );
  return res;
}

it('rejects unauthenticated calls and does not use the bearer ADMIN context', async () => {
  jest.mocked(getSession).mockResolvedValue(null);
  const res = createMockRes();
  await handler(
    createMockReq({
      headers: { authorization: 'Bearer example' },
      query: { slug: 'test-team', operation: ['objects', id] },
    }),
    res
  );
  expect(res._getStatusCode()).toBe(401);
  expect(getTeamMember).not.toHaveBeenCalled();
});

it('keeps team and object misses uniform', async () => {
  jest.mocked(getTeamMember).mockResolvedValueOnce(null);
  const missingTeam = await perform(['objects', id]);
  expect(object360).not.toHaveBeenCalled();
  member('OWNER');
  jest.mocked(object360).mockRejectedValueOnce(new ApiError(404, 'Not found'));
  const missingObject = await perform(['objects', id]);
  expect(missingTeam._getStatusCode()).toBe(404);
  expect(missingObject._getStatusCode()).toBe(404);
  expect(missingTeam._getBody()).toEqual(missingObject._getBody());
});

it.each([
  { active: 'yes' },
  { sourceKind: 'ASSET' },
  { targetKind: 'RISK' },
  { relationshipType: 'AFFECTS' },
  { provenance: 'AI_SUGGESTION' },
  { limit: '101' },
  { cursor: ['one', 'two'] },
  { teamId: 'another-team' },
])('rejects invalid Explorer filters %p', async (filters) => {
  member('OWNER');
  const res = createMockRes();
  await handler(
    createMockReq({
      method: 'GET',
      query: { slug: 'test-team', operation: ['relationships'], ...filters },
    }),
    res
  );
  expect(res._getStatusCode()).toBe(400);
  expect(JSON.stringify(res._getBody())).toContain('Invalid Puzzle request');
});

it.each(['MEMBER', 'AUDITOR'])(
  'keeps %s from authoring and deactivating',
  async (role) => {
    member(role);
    expect(
      (
        await perform(['relationships'], 'POST', {
          riskId: id,
          control: 'example',
        })
      )._getStatusCode()
    ).toBe(403);
    expect(
      (await perform(['relationships', id], 'DELETE'))._getStatusCode()
    ).toBe(403);
  }
);

it.each(['OWNER', 'ADMIN'])(
  'uses the trusted team and actor for a %s author',
  async (role) => {
    member(role);
    jest.mocked(createMitigation).mockResolvedValueOnce({ id, created: true });
    expect(
      (
        await perform(['relationships'], 'POST', {
          riskId: id,
          control: 'example',
        })
      )._getStatusCode()
    ).toBe(201);
    expect(createMitigation).toHaveBeenCalledWith(
      { teamId: 'team-1', userId: 'actor', role },
      id,
      'example'
    );
  }
);
