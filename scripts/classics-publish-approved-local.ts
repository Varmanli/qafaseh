/** Local-only publisher. Run only after the complete editorial audit and a fresh final backup. */
import { readFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { Pool } from 'pg';
import { executePublisher, type ApprovalManifest, type BackupProof } from '../lib/classics/text/audit-clone-publisher';

async function main() {
  const [manifestPath, confirmation] = process.argv.slice(2);
  if (!manifestPath || confirmation !== '--apply') throw Error('Usage: node --import tsx scripts/classics-publish-approved-local.ts manifest.json --apply');
  const input = JSON.parse(await readFile(manifestPath, 'utf8')) as { manifest: ApprovalManifest; backups: BackupProof };
  const env = parseEnv(await readFile('.env', 'utf8'));
  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) throw Error('DATABASE_URL missing from .env');
  const target = new URL(databaseUrl);
  if (!['localhost','127.0.0.1','::1'].includes(target.hostname) || target.port !== '5432' || target.pathname !== '/qafaseh') throw Error('Expected local qafaseh on port 5432');
  const pool = new Pool({connectionString:target.toString(),connectionTimeoutMillis:5000});
  const client = await pool.connect();
  try { await executePublisher(client,input.manifest,'local',input.backups); }
  finally { client.release(); await pool.end(); }
  console.log('Approved content published in local qafaseh.');
}
main().catch(error => { console.error(error.message); process.exitCode=1; });
