import { ApiError } from '@/lib/errors';
import { withApiErrors } from '@/lib/api-errors';
import formidable from 'formidable';
import {
  deleteAttachment,
  findAttachmentById,
  readFile,
  saveFileAsAttachment,
} from 'models/attachment';
import { checkExtensionAndMIMEType } from 'models/attachment';
import type { NextApiRequest, NextApiResponse } from 'next';
import { throwIfNoTeamAccess } from 'models/team';
import { throwIfNotAllowed } from 'models/user';
import { notificationService } from '@/lib/notifications/notification-service';
import { getTeamRecipientsBySlug } from '@/lib/notifications/recipients';
import { NotificationType } from '@/generated/enums';
import { prisma } from '@/lib/prisma';

export const config = {
  api: {
    bodyParser: false,
  },
};

async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

  switch (method) {
    case 'GET':
      return handleGET(req, res);
    case 'POST':
      return handlePOST(req, res);
    case 'DELETE':
      return handleDELETE(req, res);
    default:
      res.setHeader('Allow', ['GET', 'DELETE', 'POST']);
      res.status(405).json({
        data: null,
        error: { message: `Method ${method} Not Allowed` },
      });
  }
}

const getTaskNumber = (req: NextApiRequest) => {
  const raw = req.query.taskNumber;
  const number = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : 0;
  if (!Number.isInteger(number) || number < 1 || number > 2147483647) {
    throw new ApiError(404, 'Not found');
  }
  return number;
};

const getAttachmentId = (req: NextApiRequest) => {
  const { id } = req.query;
  if (typeof id !== 'string' || !id) {
    throw new ApiError(404, 'Not found');
  }
  return id;
};

const handleGET = async (req: NextApiRequest, res: NextApiResponse) => {
  const teamMember = await throwIfNoTeamAccess(req, res);
  throwIfNotAllowed(teamMember, 'task', 'read');
  const attachment = await findAttachmentById(getAttachmentId(req), {
    teamId: teamMember.teamId,
    taskNumber: getTaskNumber(req),
  });
  if (!attachment) {
    throw new ApiError(404, 'Not found');
  }

  const filename = encodeURIComponent(attachment.filename).replace(
    /['()*]/g,
    (char) => '%' + char.charCodeAt(0).toString(16).toUpperCase()
  );
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader(
    'Content-Disposition',
    "attachment; filename*=UTF-8''" + filename
  );
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).send(Buffer.from(attachment.fileData));
};

// Upload an attachment
const handlePOST = async (req: NextApiRequest, res: NextApiResponse) => {
  const teamMember = await throwIfNoTeamAccess(req, res);
  throwIfNotAllowed(teamMember, 'task', 'update');

  const task = await prisma.task.findFirst({
    where: { teamId: teamMember.teamId, taskNumber: getTaskNumber(req) },
    select: { id: true, title: true, taskNumber: true, teamId: true },
  });
  if (!task) {
    throw new ApiError(404, 'Not found');
  }

  try {
    const { files } = await readFile(req);

    const file = Object.values(files)[0] as formidable.File[];

    const isAllowed = checkExtensionAndMIMEType(file[0] as formidable.File);

    if (isAllowed) {
      try {
        const url = await saveFileAsAttachment(task.id, file[0]);

        try {
          const teamSlug = teamMember.team.slug;
          const recipients = await getTeamRecipientsBySlug(teamSlug);
          const filename =
            file[0]?.originalFilename ?? file[0]?.newFilename ?? 'file';

          await notificationService.sendBulk(
            recipients.map((user) => ({
              type: NotificationType.FILE_UPLOADED,
              title: `File uploaded: \"${task.title}\"`,
              body: `${teamMember.user.name ?? 'Someone'} uploaded ${filename}.`,
              link: `/teams/${teamSlug}/tasks/${task.taskNumber}`,
              recipientId: user.id,
              recipientEmail: user.email,
              teamId: task.teamId,
              metadata: {
                source: {
                  taskId: task.id,
                  taskNumber: task.taskNumber,
                  event: 'file.uploaded',
                  filename,
                },
              },
            }))
          );
        } catch (notificationError) {
          console.error(
            'Failed to send file upload notification:',
            notificationError
          );
        }

        res.status(200).json({ url });
      } catch (error: any) {
        console.error('Failed to save file as attachment:', error);
        if (error?.message === 'fileContentMismatch') {
          res.status(500).json({ error: { key: 'fileContentMismatch' } });
        } else {
          res
            .status(500)
            .json({ error: { message: 'Failed to save file as attachment.' } });
        }
      }
    } else {
      res.status(200).json({ error: { key: 'unsupportedFileType' } });
    }
  } catch {
    res.status(200).json({
      error: { key: 'fileTooLarge' },
    });
  }
};

const handleDELETE = async (req: NextApiRequest, res: NextApiResponse) => {
  const teamMember = await throwIfNoTeamAccess(req, res);
  throwIfNotAllowed(teamMember, 'task', 'update');

  const { count } = await deleteAttachment(getAttachmentId(req), {
    teamId: teamMember.teamId,
    taskNumber: getTaskNumber(req),
  });
  if (!count) {
    throw new ApiError(404, 'Not found');
  }

  return res.status(200).json({ data: {}, error: null });
};

export default withApiErrors(handler);
