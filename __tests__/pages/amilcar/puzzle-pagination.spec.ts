/** @jest-environment node */
import {
  pageQuery,
  visiblePage,
  type Anchor,
} from 'lib/amilcar/puzzle/pagination';

const make = (id: number, at: number, visible = true) => ({
  id: '349ecb60-ea17-4816-9a93-' + String(id).padStart(12, '0'),
  at: new Date(at),
  visible,
});

const scope = ['team-a', 'user-a', 'OWNER', 'relationships', true];
const data = [
  make(1, 1000),
  make(4, 2000),
  make(5, 2000, false),
  make(3, 2000),
];
let rows = data;

function page(cursor?: string, binding = scope, limit = 2) {
  const load = async (after: Anchor | undefined, take: number) =>
    rows
      .filter(
        (row) =>
          !after ||
          row.at < after.at ||
          (+row.at === +after.at && row.id < after.id)
      )
      .sort((a, b) => +b.at - +a.at || b.id.localeCompare(a.id))
      .slice(0, take);
  return visiblePage(
    { cursor, limit },
    binding,
    load,
    (row) => row,
    async (row) => (row.visible ? row.id : null)
  );
}

const originalSecret = process.env.NEXTAUTH_SECRET;
beforeEach(() => {
  process.env.NEXTAUTH_SECRET = 'test-only-key';
  rows = data;
});
afterAll(() => {
  if (originalSecret === undefined) delete process.env.NEXTAUTH_SECRET;
  else process.env.NEXTAUTH_SECRET = originalSecret;
});

it('orders by timestamp and unique ID and continues without duplicate rows', async () => {
  const first = await page();
  expect(first.items).toEqual([data[1].id, data[3].id]);
  expect(first).not.toHaveProperty('total');
  expect(first.nextCursor).not.toContain(data[2].id);
  expect(first.nextCursor).not.toContain(data[3].id);
  const next = await page(first.nextCursor!);
  expect(next).toEqual({ items: [data[0].id], nextCursor: null });
});

it('skips entire internal batches and uses visible lookahead only', async () => {
  rows = [
    ...Array.from({ length: 205 }, (_, index) =>
      make(100 + index, 3000, false)
    ),
    ...data,
  ];
  expect((await page()).items).toEqual([data[1].id, data[3].id]);
  rows = rows.filter((row) => row.id !== data[0].id);
  expect(await page()).toEqual({
    items: [data[1].id, data[3].id],
    nextCursor: null,
  });
});

it('rejects malformed, tampered, other-team, other-user, other-role and other-filter cursors uniformly', async () => {
  const { nextCursor } = await page();
  for (const other of [
    ['team-b', ...scope.slice(1)],
    [scope[0], 'user-b', ...scope.slice(2)],
    [...scope.slice(0, 2), 'MEMBER', ...scope.slice(3)],
    [...scope.slice(0, -1), false],
  ])
    await expect(page(nextCursor!, other)).rejects.toMatchObject({
      message: 'Invalid Puzzle cursor',
    });
  await expect(page('bogus')).rejects.toMatchObject({
    message: 'Invalid Puzzle cursor',
  });
  await expect(page(nextCursor! + 'A')).rejects.toMatchObject({
    message: 'Invalid Puzzle cursor',
  });
});

it('re-evaluates visibility after a cursor has been issued without requiring the anchor to still be readable', async () => {
  const { nextCursor } = await page(undefined, scope, 1);
  rows = rows.map((row) => ({ ...row, visible: row.id === data[0].id }));
  expect(await page(nextCursor!, scope, 1)).toEqual({
    items: [data[0].id],
    nextCursor: null,
  });
});

it.each(['0', '101', '-1', '2.5', 'many', ['2']])(
  'rejects an invalid page size %p',
  (limit) => {
    expect(pageQuery.safeParse({ limit }).success).toBe(false);
  }
);

it('defaults to 25 and accepts at most 100 visible entries', async () => {
  rows = Array.from({ length: 105 }, (_, i) => make(i, 1000));
  expect((await page()).items).toHaveLength(2);
  expect((await page(undefined, scope, 100)).items).toHaveLength(100);
  expect(pageQuery.parse({ limit: '100' })).toEqual({ limit: 100 });
  const items = await visiblePage(
    {},
    scope,
    async () => rows,
    (row) => row,
    async (row) => row.id
  );
  expect(items.items).toHaveLength(25);
});
