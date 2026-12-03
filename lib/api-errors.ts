import type { NextApiHandler, NextApiResponse } from 'next';
import { ApiError } from './errors';

export function sendApiError(res: NextApiResponse, error: unknown) {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: { message: error.message } });
  }

  console.error(error);
  if (!res.headersSent) {
    return res
      .status(500)
      .json({ error: { message: 'Internal server error.' } });
  }
}

export function withApiErrors(handler: NextApiHandler): NextApiHandler {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (error) {
      sendApiError(res, error);
    }
  };
}
