import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto';
import { z } from 'zod';
import { ApiError } from '@/lib/errors';

export const pageQuery = z.object({
  limit: z
    .string()
    .regex(/^\d{1,3}$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(100))
    .optional(),
  cursor: z.string().min(1).max(256).optional(),
});

export type PageQuery = z.infer<typeof pageQuery>;
export type Anchor = { id: string; at: Date };

const anchorSchema = z.tuple([z.string().uuid(), z.string().datetime()]);

function key() {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error('Puzzle cursor secret unavailable');
  return createHash('sha256')
    .update('amilcar:puzzle:cursor:v1\0')
    .update(secret)
    .digest();
}

function encode(scope: string, anchor: Anchor) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  cipher.setAAD(Buffer.from(scope));
  const payload = JSON.stringify([anchor.id, anchor.at.toISOString()]);
  return Buffer.concat([
    iv,
    cipher.update(payload),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString('base64url');
}

function decode(scope: string, token: string): Anchor {
  try {
    const bytes = Buffer.from(token, 'base64url');
    if (
      bytes.toString('base64url') !== token ||
      bytes.length <= 28 ||
      token.length > 256
    )
      throw new Error();
    const cipher = createDecipheriv(
      'aes-256-gcm',
      key(),
      bytes.subarray(0, 12)
    );
    cipher.setAAD(Buffer.from(scope));
    cipher.setAuthTag(bytes.subarray(-16));
    const [id, at] = anchorSchema.parse(
      JSON.parse(
        Buffer.concat([
          cipher.update(bytes.subarray(12, -16)),
          cipher.final(),
        ]).toString('utf8')
      )
    );
    return { id, at: new Date(at) };
  } catch {
    throw new ApiError(400, 'Invalid Puzzle cursor');
  }
}

export async function visiblePage<Row, Item>(
  query: PageQuery,
  scope: readonly unknown[],
  load: (after: Anchor | undefined, take: number) => Promise<Row[]>,
  position: (row: Row) => Anchor,
  authorize: (row: Row) => Promise<Item | null>
) {
  const binding = JSON.stringify(scope);
  let after = query.cursor ? decode(binding, query.cursor) : undefined;
  const limit = query.limit ?? 25;
  const batch = 100;
  const items: Item[] = [];
  let lastVisible: Anchor | undefined;
  for (;;) {
    const rows = await load(after, batch);
    for (const row of rows) {
      after = position(row);
      const item = await authorize(row);
      if (item === null) continue;
      if (items.length === limit && lastVisible) {
        return { items, nextCursor: encode(binding, lastVisible) };
      }
      items.push(item);
      lastVisible = after;
    }
    if (rows.length < batch) return { items, nextCursor: null };
  }
}
