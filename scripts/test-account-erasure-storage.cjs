// Use the same optional local PGlite installation as test-login-rate-limit.cjs.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const swc = require('next/dist/build/swc');

test('account storage cleanup is fenced, owner-scoped, retryable and verified after signed uploads expire',
  {skip: !process.env.PGLITE_MODULE}, async () => {
  const {PGlite} = require(process.env.PGLITE_MODULE);
  const db = await PGlite.create();
  try {
    await db.exec(`CREATE TABLE "User" (id text PRIMARY KEY, "accountStatus" text);
      CREATE SCHEMA storage; CREATE TABLE storage.objects (bucket_id text, name text, PRIMARY KEY (bucket_id, name));
      CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO PUBLIC, anon, authenticated, service_role;`);
    const root = path.join(__dirname,'..');
    await db.exec(fs.readFileSync(path.join(root,'prisma/migrations/20261203051000_account_erasure_storage/migration.sql'),'utf8'));
    const query = (strings,...values) => db.query(strings.reduce((q,s,i) => q+(i ? '$'+i : '')+s,''),values);
    const prisma = {
      $queryRaw: async (...args) => (await query(...args)).rows,
      $executeRaw: async (...args) => (await query(...args)).affectedRows
    };
    let storageAvailable = false;
    const storage = {
      MESSAGE_BUCKET:'message-attachments', PROFILE_BUCKET:'transporter-profiles',
      VEHICLE_PHOTO_BUCKET:'vehicle-photos', VERIFICATION_BUCKET:'transporter-verification',
      removeStorageObjects: async (bucket,paths) => {
        if (!storageAvailable) return new Response(null,{status:503});
        for (const name of paths) {
          await db.query('DELETE FROM storage.objects WHERE bucket_id=$1 AND name=$2',[bucket,name]);
        }
        return new Response(null,{status:200});
      }
    };
    const module = {exports:{}};
    const source = path.join(root,'src/lib/account-erasure-storage.ts');
    const {code} = swc.transformSync(fs.readFileSync(source,'utf8'),{
      filename:source,jsc:{parser:{syntax:'typescript'},target:'es2022'},module:{type:'commonjs'}
    });
    const injected = {'./prisma':{prisma},
      './customer-photo-storage':{CUSTOMER_PHOTO_BUCKET:'customer-avatars'},'./supabase-storage':storage};
    new Function('require','module','exports',code)(name=>injected[name]??require(name),module,module.exports);
    const {enqueueAccountErasureStorage,getAccountErasureProgress,processAccountErasureStorage} = module.exports;

    const userId = 'customer-a';
    await db.query('INSERT INTO "User" VALUES ($1,\'ACTIVE\')',[userId]);
    const scope = process.env.VERCEL_ENV === 'production' ? 'production' : 'preview';
    const otherScope = scope==='production'?'preview':'production';
    const owned = [['vehicle-photos','customer-a/car.jpg'],['transporter-verification','customer-a/verification/file'],
      ['transporter-profiles','customer-a/legacy-profile'],['message-attachments','booking/customer-a/attachment.jpg'],
      ['customer-avatars',scope+'/customer-a/avatar'],['transporter-profiles','customer-avatars/'+scope+'/customer-a/avatar']];
    const keep = [['vehicle-photos','customer-a2/car.jpg'],['transporter-verification','other/customer-a/file'],
      ['message-attachments','customer-a/customer-b/attachment.jpg'],['delivery-evidence','booking/customer-a/proof.jpg'],
      ['customer-avatars',otherScope+'/customer-a/avatar'],['transporter-profiles','customer-avatars/'+scope+'/other/avatar']];
    for (const row of [...owned,...keep]) await db.query('INSERT INTO storage.objects VALUES ($1,$2)',row);
    const token = await enqueueAccountErasureStorage(prisma,userId);
    assert.match(token,/^[\w-]{43}$/);
    assert.equal(await getAccountErasureProgress(token),'pending');
    assert.equal(await getAccountErasureProgress('not-a-receipt'),null);
    assert.equal(await getAccountErasureProgress('x'.repeat(43)),null);
    const jobs = () => db.query('SELECT * FROM "AccountErasureStorage"').then(result=>result.rows);
    assert(!JSON.stringify(await jobs()).includes(token));
    assert.equal((await processAccountErasureStorage(userId)).batches,0);
    await db.query('UPDATE "User" SET "accountStatus"=\'DELETED\' WHERE id=$1',[userId]);
    assert.equal((await processAccountErasureStorage()).failures,1);
    assert.equal(await getAccountErasureProgress(token),'pending');
    storageAvailable = true;
    const makeDue = () => db.exec('UPDATE "AccountErasureStorage" SET "nextAttemptAt"=now()');
    await makeDue();
    assert.equal((await processAccountErasureStorage()).failures,0);
    const listed = () => db.query('SELECT bucket_id,name FROM storage.objects').then(result=>result.rows.map(r=>[r.bucket_id,r.name]).sort());
    assert.deepEqual(await listed(),[...keep].sort());
    assert.equal(await getAccountErasureProgress(token),'pending');
    await db.query('INSERT INTO storage.objects VALUES ($1,$2)',['transporter-verification','customer-a/verification/late-signed-upload']);
    await db.exec('UPDATE "AccountErasureStorage" SET "createdAt"=now()-interval \'4 hours\', "nextAttemptAt"=now()');
    assert.equal((await processAccountErasureStorage()).failures,0);
    assert.deepEqual(await listed(),[...keep].sort());
    assert.equal(await getAccountErasureProgress(token),'completed');
    assert.equal((await jobs())[0].userId,null);
    await db.exec('UPDATE "AccountErasureStorage" SET "completedAt"=now()-interval \'31 days\'');
    assert.equal(await getAccountErasureProgress(token),null);
    await processAccountErasureStorage();
    assert.equal((await jobs()).length,0);
    for (const role of ['anon','authenticated','service_role']) {
      const {rows} = await db.query(`SELECT has_table_privilege($1,'public."AccountErasureStorage"','SELECT,INSERT,UPDATE,DELETE') AS allowed`,[role]);
      assert.equal(rows[0].allowed,false);
    }
  } finally {await db.close();}
});
