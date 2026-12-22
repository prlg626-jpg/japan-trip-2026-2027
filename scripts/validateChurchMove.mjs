import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { build } = createRequire(import.meta.resolve('vite'))('esbuild');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'church-move-'));

try {
  const out = path.join(dir, 'check.cjs');
  await build({
    stdin: {
      contents: `
        export * from './src/utils/moveChurchJan8';
        export { loadInitialState } from './src/hooks/useTripStore';
      `,
      resolveDir: process.cwd(),
    },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: out,
  });

  const m = require(out);
  globalThis.localStorage = { getItem: () => null, setItem: () => {} };
  const state = m.loadInitialState();
  const church = state.activities.find((a) => a.id === 'd3-church');
  assert.ok(church, 'church activity exists');
  assert.equal(church.dayId, '2027-01-08');
  assert.equal(church.start, '19:00');
  assert.equal(church.end, '20:30');
  assert.equal(church.fixed, true);
  assert.equal(church.included, true);

  const jan3 = state.days.find((d) => d.id === '2027-01-03');
  const jan8 = state.days.find((d) => d.id === '2027-01-08');
  assert.ok(!jan3.activityIds.includes('d3-church'), 'removed from Jan 3');
  assert.ok(jan8.activityIds.includes('d3-church'), 'added to Jan 8');
  assert.ok(!jan3.title.includes('Iglesia'), 'Jan 3 title updated');
  assert.ok(jan8.title.includes('Iglesia'), 'Jan 8 title updated');

  const second = m.applyChurchMoveJan8(state);
  assert.equal(second.migrated, false, 'migration is idempotent');
  console.log('Church move verified: d3-church moved from Sun 2027-01-03 11:00 to Fri 2027-01-08 19:00–20:30.');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
