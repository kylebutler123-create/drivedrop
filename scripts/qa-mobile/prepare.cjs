// Creates a private project-bound deployment bundle. Does not apply SQL or connect anywhere.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {createFixtureBundle, validateProjectRef} = require('./fixtures.cjs');
const manifest = require('./schema-manifest.json');
const root = path.resolve(__dirname, '../..');
const sha256 = text => createHash('sha256').update(text).digest('hex');

function renderBaseline(projectRef) {
  validateProjectRef(projectRef);
  const template = fs.readFileSync(path.join(__dirname, 'baseline.sql'), 'utf8');
  if (sha256(template) !== manifest.baselineSha256
    || sha256(fs.readFileSync(path.join(root, 'prisma/schema.prisma'))) !== manifest.schemaSha256
    || sha256(fs.readFileSync(path.join(__dirname, 'raw-supplement.sql'))) !== manifest.supplementSha256) {
    throw new Error('QA baseline source/manifest drift; regenerate and rehearse before preparing');
  }
  if ((template.match(/__QA_PROJECT_REF__/g) || []).length !== 2) throw new Error('QA baseline target placeholders changed');
  return template.replaceAll('__QA_PROJECT_REF__', projectRef);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length !== 4 || args[0] !== '--project-ref' || args[2] !== '--output-dir') {
    throw new Error('Usage: node scripts/qa-mobile/prepare.cjs --project-ref NEW_PROJECT_REF --output-dir NEW_ABSOLUTE_PRIVATE_DIRECTORY');
  }
  const projectRef = validateProjectRef(args[1]);
  if (!path.isAbsolute(args[3])) throw new Error('Output directory must be absolute and outside the repository');
  const output = path.resolve(fs.realpathSync(path.dirname(args[3])), path.basename(args[3]));
  if (output === root || output.startsWith(root + path.sep)) throw new Error('Private QA bundle must stay outside the repository');
  const baseline = renderBaseline(projectRef);
  // Refuse overwriting/reusing a directory: generated passwords must not silently rotate.
  fs.mkdirSync(output, {mode: 0o700});
  fs.chmodSync(output, 0o700);
  const bundle = await createFixtureBundle(projectRef);
  const files = {
    'baseline.sql': baseline,
    'seed.sql': bundle.sql,
    'credentials.json': JSON.stringify({projectRef, origin: 'https://qa.moveamotor.co.uk', accounts: bundle.credentials}, null, 2) + '\n',
    'manifest.json': JSON.stringify({projectRef, status: 'prepared-not-applied', baselineVersion: manifest.baselineVersion,
      sourceSchemaSha256: manifest.schemaSha256, baselineSha256: sha256(baseline), seedSha256: sha256(bundle.sql),
      expectedCounts: bundle.expectedCounts}, null, 2) + '\n',
  };
  for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(output, name), content, {mode: 0o600, flag: 'wx'});
  console.log(`Prepared private QA bundle at ${output}; 4 account credentials stored separately. No database calls made.`);
}
if (require.main === module) main().catch(error => {console.error(error.message); process.exitCode = 1;});
module.exports = {renderBaseline};
