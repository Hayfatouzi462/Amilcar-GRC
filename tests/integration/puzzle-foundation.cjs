const { Pool } = require('pg'),
  { randomUUID } = require('crypto'),
  assert = require('node:assert/strict');
const cs = process.env.DATABASE_URL;
if (!cs?.endsWith('@127.0.0.1:5433/unicis_phase1b'))
  throw Error('Unexpected database');
const pool = new Pool({ connectionString: cs });
(async () => {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const q = (sql, args) => db.query(sql, args);
    const a = randomUUID(),
      b = randomUUID(),
      sourceId = randomUUID(),
      controlId = randomUUID(),
      edgeId = randomUUID();
    for (const id of [a, b]) {
      await q(
        'INSERT INTO "Team" (id,name,slug,"updatedAt") VALUES ($1,$1,$1,now())',
        [id]
      );
      await q(
        'INSERT INTO "PuzzleRelationshipType" ("teamId",code,label) VALUES ($1,\'MITIGATED_BY\',\'Mitigated by\')',
        [id]
      );
      await q(
        'INSERT INTO "PuzzleRelationshipTypePair" ("teamId","typeCode","sourceKind","targetKind") VALUES ($1,\'MITIGATED_BY\',\'RISK\',\'CONTROL\')',
        [id]
      );
    }
    const {
      rows: [{ id: author }],
    } = await q('SELECT id FROM "User" WHERE email=$1', [
      'phase1-owner-a@example.com',
    ]);
    const risk = [
      {
        Risk: 'SQL integration risk',
        AssetOwner: 'Synthetic',
        Impact: 'Synthetic',
        RawProbability: 50,
        RawImpact: 50,
      },
      {
        RiskTreatment: 'Mitigate',
        TreatmentCost: '0',
        TreatmentStatus: 1,
        TreatedProbability: 25,
        TreatedImpact: 25,
      },
    ];
    const {
      rows: [{ id: task }],
    } = await q(
      'INSERT INTO "Task" ("teamId","authorId","taskNumber",title,status,description,properties) VALUES ($1,$2,1,\'Ephemeral Puzzle migration test\',\'todo\',\'\',$3) RETURNING id',
      [a, author, JSON.stringify({ rm_risk: risk })]
    );
    const current = async () =>
      (
        await q(
          'SELECT id,generation FROM "PuzzleObject" WHERE "teamId"=$1 AND kind=\'RISK\' AND "canonicalKey"=$2 AND "retiredAt" IS NULL',
          [a, String(task)]
        )
      ).rows[0];
    const r1 = await current();
    assert.equal(r1.generation, 1);
    risk[0].Risk = 'SQL integration risk edited';
    await q('UPDATE "Task" SET properties=$2 WHERE id=$1', [
      task,
      JSON.stringify({ rm_risk: risk }),
    ]);
    assert.deepEqual(await current(), r1);
    for (const [id, team, kind] of [
      [sourceId, a, 'CONTROL'],
      [controlId, b, 'CONTROL'],
    ]) {
      await q(
        'INSERT INTO "PuzzleObject" (id,"teamId",kind,"canonicalKey") VALUES ($1,$2,$3,\'control-test\')',
        [id, team, kind]
      );
    }
    const link = (target, kind = 'CONTROL') =>
      q(
        'INSERT INTO "PuzzleRelationship" (id,"teamId","sourceId","sourceKind","targetId","targetKind","typeCode","provenanceKind","provenanceKey","createdByUserId") VALUES ($1,$2,$3,\'RISK\',$4,$5,\'MITIGATED_BY\',\'AMILCAR_MANUAL\',\'manual\',$6)',
        [edgeId, a, r1.id, target, kind, author]
      );
    for (const [target, kind] of [
      [controlId, 'CONTROL'],
      [sourceId, 'TASK'],
    ]) {
      await q('SAVEPOINT invalid_edge');
      await assert.rejects(link(target, kind), { code: '23503' });
      await q('ROLLBACK TO SAVEPOINT invalid_edge');
    }
    await link(sourceId);
    await q('UPDATE "Task" SET properties=\'{}\' WHERE id=$1', [task]);
    assert.equal(await current(), undefined);
    await q('UPDATE "Task" SET properties=$2 WHERE id=$1', [
      task,
      JSON.stringify({ rm_risk: risk }),
    ]);
    const r2 = await current();
    assert.equal(r2.generation, 2);
    assert.notEqual(r2.id, r1.id);
    const history = (
      await q(
        'SELECT kind,"actorUserId","systemActor","occurredAt" FROM "PuzzleRelationshipEvent" WHERE "relationshipId"=$1 ORDER BY "occurredAt",kind',
        [edgeId]
      )
    ).rows;
    assert.deepEqual(
      history.map((x) => x.kind),
      ['RELATIONSHIP_CREATED', 'RELATIONSHIP_DEACTIVATED']
    );
    assert.equal(history[0].actorUserId, author);
    assert.ok(history.every((x) => x.occurredAt));
    assert.equal(
      (
        await q(
          'SELECT count(*)::int AS total FROM "PuzzleRelationshipEvent" WHERE "teamId"=$1 AND kind=\'OBJECT_DEACTIVATED\'',
          [a]
        )
      ).rows[0].total,
      1
    );
    await q('SAVEPOINT audit_guard');
    await assert.rejects(
      q('DELETE FROM "PuzzleRelationshipEvent" WHERE "relationshipId"=$1', [
        edgeId,
      ])
    );
    await q('ROLLBACK TO SAVEPOINT audit_guard');
    await q('DELETE FROM "Team" WHERE id=$1', [a]);
    assert.equal(
      (
        await q(
          'SELECT count(*)::int AS total FROM "PuzzleRelationshipEvent" WHERE "teamId"=$1',
          [a]
        )
      ).rows[0].total,
      0
    );
    console.log(
      'Database assertions passed: risk lifecycle, foreign and wrong-kind FK denials, audit and team cascade.'
    );
  } finally {
    await db.query('ROLLBACK');
    db.release();
    await pool.end();
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
