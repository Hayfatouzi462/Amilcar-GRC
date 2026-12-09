import type { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';
import { withApiErrors } from '@/lib/api-errors';
import { ApiError } from '@/lib/errors';
import { getSession } from '@/lib/session';
import { getTeamMember } from 'models/team';
import {
  createMitigation,
  deactivateMitigation,
  listCandidates,
  listHistory,
  listRelationships,
  object360,
  registerObject,
} from '@/lib/amilcar/puzzle/service';
import { pageQuery } from '@/lib/amilcar/puzzle/pagination';

const idSchema = z.string().uuid();
const referenceSchema = z.string().min(1).max(512);
const relationshipQuery = pageQuery
  .extend({
    sourceKind: z.literal('RISK').optional(),
    targetKind: z.literal('CONTROL').optional(),
    relationshipType: z.literal('MITIGATED_BY').optional(),
    provenance: z.enum(['AMILCAR_MANUAL', 'UPSTREAM', 'IMPORT']).optional(),
    active: z
      .enum(['true', 'false'])
      .transform((value) => value === 'true')
      .optional(),
  })
  .strict();
const objectQuery = pageQuery
  .pick({ limit: true })
  .extend({
    incomingCursor: pageQuery.shape.cursor,
    outgoingCursor: pageQuery.shape.cursor,
  })
  .strict();
const createSchema = z
  .object({ riskId: idSchema, control: referenceSchema })
  .strict();
const registerSchema = z
  .object({ kind: z.enum(['TASK', 'CONTROL']), reference: referenceSchema })
  .strict();

function parse<T>(
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  data: unknown
): T {
  const result = schema.safeParse(data);
  if (!result.success) throw new ApiError(400, 'Invalid Puzzle request');
  return result.data;
}

async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  const session = await getSession(req, res);
  if (!session?.user?.id) throw new ApiError(401, 'Unauthorized');

  const { slug, operation, ...query } = req.query;
  if (typeof slug !== 'string' || !Array.isArray(operation))
    throw new ApiError(404, 'Not found');
  const member = await getTeamMember(session.user.id, slug);
  if (!member) throw new ApiError(404, 'Not found');
  const viewer = {
    teamId: member.teamId,
    role: member.role,
    userId: session.user.id,
  };
  const [resource, id, action] = operation;

  if (req.method === 'GET' && operation.length === 1) {
    if (resource === 'relationships')
      return res
        .status(200)
        .json(await listRelationships(viewer, parse(relationshipQuery, query)));
    if (resource === 'history')
      return res
        .status(200)
        .json(await listHistory(viewer, parse(pageQuery.strict(), query)));
  }

  if (
    req.method === 'GET' &&
    operation.length === 1 &&
    resource === 'candidates'
  ) {
    return res
      .status(200)
      .json(await listCandidates(viewer, parse(pageQuery.strict(), query)));
  }
  if (
    req.method === 'GET' &&
    resource === 'objects' &&
    id &&
    (operation.length === 2 ||
      (operation.length === 3 && action === 'relationships'))
  ) {
    const result = await object360(viewer, parse(idSchema, id), {
      ...parse(objectQuery, query),
      includeContext: !action,
    });
    return res.status(200).json(
      action
        ? {
            incoming: result.incoming,
            outgoing: result.outgoing,
            incomingCursor: result.incomingCursor,
            outgoingCursor: result.outgoingCursor,
          }
        : result
    );
  }
  if (
    req.method === 'POST' &&
    resource === 'objects' &&
    operation.length === 1
  ) {
    const { kind, reference } = parse(registerSchema, req.body);
    return res.status(200).json(await registerObject(viewer, kind, reference));
  }
  if (
    req.method === 'POST' &&
    resource === 'relationships' &&
    operation.length === 1
  ) {
    const { riskId, control } = parse(createSchema, req.body);
    const edge = await createMitigation(viewer, riskId, control);
    return res.status(edge.created ? 201 : 200).json({ id: edge.id });
  }
  if (
    req.method === 'DELETE' &&
    resource === 'relationships' &&
    operation.length === 2
  ) {
    await deactivateMitigation(viewer, parse(idSchema, id));
    return res.status(204).end();
  }

  throw new ApiError(404, 'Not found');
}

export default withApiErrors(handler);
