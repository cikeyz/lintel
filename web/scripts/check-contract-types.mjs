// Drift check: src/api/schema.d.ts must equal a fresh generation from
// contracts/openapi.yaml. Regenerate with `npm run contract:types`.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const fresh = join(mkdtempSync(join(tmpdir(), 'lintel-web-')), 'schema.d.ts');
execFileSync(process.execPath, ['node_modules/openapi-typescript/bin/cli.js', '../contracts/openapi.yaml', '-o', fresh], { stdio: 'ignore' });
const same = readFileSync(fresh, 'utf8') === readFileSync('src/api/schema.d.ts', 'utf8');
console.log(JSON.stringify({ check: 'web contract types', source: 'contracts/openapi.yaml', inSync: same }));
process.exit(same ? 0 : 1);
