/** @jest-environment node */

import handler from '../../../../../pages/api/teams/[slug]/tasks/[taskNumber]/attachments';
import { prisma } from 'lib/prisma';
import { throwIfNoTeamAccess } from 'models/team';
import {
  createMockReq,
  createMockRes,
  mockTeamMember,
} from '../../../../helpers/mockReqRes';

jest.mock('lib/prisma', () => ({
  prisma: { attachment: { findFirst: jest.fn(), deleteMany: jest.fn() } },
}));
jest.mock('models/team', () => ({ throwIfNoTeamAccess: jest.fn() }));
jest.mock('models/user', () => ({ throwIfNotAllowed: jest.fn() }));
jest.mock('lib/notifications/notification-service', () => ({
  notificationService: { sendBulk: jest.fn() },
}));
jest.mock('lib/notifications/recipients', () => ({
  getTeamRecipientsBySlug: jest.fn(),
}));

const attachment = {
  filename: 'proof é.txt',
  fileData: Uint8Array.from([0, 42, 255]),
};

const request = (id: string, method = 'GET') =>
  createMockReq({ method, query: { id, slug: 'test-team', taskNumber: '7' } });

describe('task attachment scope and downloads', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest
      .mocked(throwIfNoTeamAccess)
      .mockResolvedValue(
        mockTeamMember as Awaited<ReturnType<typeof throwIfNoTeamAccess>>
      );
  });

  it('sends database bytes with a portable download header', async () => {
    jest
      .mocked(prisma.attachment.findFirst)
      .mockResolvedValue(attachment as never);
    const res = createMockRes();
    await handler(request('own'), res);

    expect(res._getStatusCode()).toBe(200);
    expect(res._getBody()).toEqual(Buffer.from(attachment.fileData));
    expect(res._getHeaders()['Content-Disposition']).toContain(
      'proof%20%C3%A9.txt'
    );
  });

  it.each(['foreign', 'missing'])(
    'returns the same 404 for %s references',
    async (id) => {
      jest.mocked(prisma.attachment.findFirst).mockResolvedValue(null);
      const res = createMockRes();
      await handler(request(id), res);

      expect(prisma.attachment.findFirst).toHaveBeenCalledWith({
        where: { id, task: { teamId: 'team-1', taskNumber: 7 } },
        select: { filename: true, fileData: true },
      });
      expect(res._getStatusCode()).toBe(404);
      expect(res._getBody()).toEqual({ error: { message: 'Not found' } });
    }
  );

  it('uses the same parent scope for deletion', async () => {
    jest.mocked(prisma.attachment.deleteMany).mockResolvedValue({ count: 0 });
    const res = createMockRes();
    await handler(request('foreign', 'DELETE'), res);

    expect(prisma.attachment.deleteMany).toHaveBeenCalledWith({
      where: { id: 'foreign', task: { teamId: 'team-1', taskNumber: 7 } },
    });
    expect(res._getStatusCode()).toBe(404);
  });
});
