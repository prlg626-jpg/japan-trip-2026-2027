import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { build } = createRequire(import.meta.resolve('vite'))('esbuild');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'osaka-vintage-'));

try {
  const out = path.join(dir, 'check.cjs');
  await build({
    stdin: {
      contents: `
        export * from './src/utils/osakaVintageShopping2026';
        export { loadInitialState } from './src/hooks/useTripStore';
        export { candidateZonePlacesForDay } from './src/utils/itineraryIntelligence';
        export { captureActivityBlackBox } from './src/utils/activityBlackBox';
        export { ZoneExplorer } from './src/components/ZoneExplorer';
        export { renderToStaticMarkup } from 'react-dom/server';
        export { createElement } from 'react';
      `,
      resolveDir: process.cwd(),
    },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    loader: { '.css': 'empty' },
    outfile: out,
  });

  const m = require(out);
  const values = new Map();
  globalThis.localStorage = {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
  };

  const state = m.loadInitialState();
  const options = state.zonePlaces.filter((p) => p.id.startsWith('osaka-vintage-option-'));
  assert.equal(options.length, 5);
  assert.ok(options.every((p) => !p.selected && p.priceOriginal === null && p.lat != null && p.lon != null));
  assert.ok(!state.activities.some((a) => a.id.includes('osaka-vintage-option-')));
  assert.ok(!state.purchases.some((p) => p.activityId?.includes('osaka-vintage-option-')));

  const before = structuredClone(state);
  delete before.notes[m.OSAKA_VINTAGE_KEY];
  const after = m.applyOsakaVintageShopping2026(before);
  for (const key of ['activities', 'days', 'purchases', 'reservations', 'costs', 'activityBlackBox']) {
    assert.deepEqual(after[key], before[key], `${key} remains unchanged`);
  }
  assert.equal(m.applyOsakaVintageShopping2026(after), after, 'migration is idempotent');

  const ids = (day) => new Set(m.candidateZonePlacesForDay(state, day).map((p) => p.id));
  const expectedIds = m.OSAKA_VINTAGE_SHOPS.map((s) => `osaka-vintage-option-${s.id}`);

  for (const day of ['2026-12-26', '2026-12-28', '2026-12-30', '2026-12-31']) {
    const dayIds = ids(day);
    for (const id of expectedIds) {
      assert.ok(dayIds.has(id), `${day} should include ${id}`);
    }
  }

  for (const day of ['2026-12-25', '2026-12-27', '2026-12-29', '2027-01-01', '2027-01-02', '2027-01-07']) {
    assert.ok(
      ![...ids(day)].some((id) => id.startsWith('osaka-vintage-option-')),
      `should not show Osaka vintage shops on ${day}`,
    );
  }

  const dec30 = m.candidateZonePlacesForDay(state, '2026-12-30');
  const komehyo30 = dec30.find((p) => p.id === 'osaka-vintage-option-komehyo-shinsaibashi');
  assert.ok(komehyo30.holidayNote.startsWith('CERRADO el 30/12 (miércoles)'), 'Wednesday closure shown for KOMEHYO');

  const dec31 = m.candidateZonePlacesForDay(state, '2026-12-31');
  for (const id of expectedIds) {
    assert.match(dec31.find((p) => p.id === id).holidayNote, /Nochevieja \(31 dic\)/);
  }

  const render = (day) => {
    const places = m.candidateZonePlacesForDay(state, day);
    return m.renderToStaticMarkup(
      m.createElement(m.ZoneExplorer, {
        zones: state.zones.filter((z) => places.some((p) => p.zoneId === z.id)),
        places,
        dayId: day,
        dayLabel: day,
        onAdd: () => {},
      }),
    );
  };
  for (const day of ['2026-12-26', '2026-12-28', '2026-12-30', '2026-12-31']) {
    const html = render(day);
    assert.ok(html.includes('KOMEHYO Shinsaibashi'), `${day} renders KOMEHYO`);
    assert.ok(html.includes('LUCA VINTAGE'), `${day} renders LUCA VINTAGE`);
    assert.ok(html.includes('kindal minamisenba second hand store'), `${day} renders kindal`);
  }
  assert.ok(render('2026-12-30').includes('CERRADO el 30/12 (miércoles)'));

  // Cloud fallback & user removal
  const legacy = structuredClone(state);
  legacy.zonePlaces = legacy.zonePlaces.filter((p) => !p.id.startsWith('osaka-vintage-option-'));
  assert.ok(m.candidateZonePlacesForDay(legacy, '2026-12-26').some((p) => p.id === expectedIds[0]), 'cloud fallback');
  legacy.removedItems.push({
    id: expectedIds[0],
    type: 'zonePlace',
    title: 'KOMEHYO Shinsaibashi',
    reason: 'User removed',
    removedAt: '2026-12-19',
  });
  assert.ok(!m.candidateZonePlacesForDay(legacy, '2026-12-26').some((p) => p.id === expectedIds[0]), 'respects removedItems');

  // Selecting one assigns it and hides it from other days
  const picked = state.zonePlaces.find((p) => p.id === 'osaka-vintage-option-luca-vintage');
  picked.selected = true;
  picked.suggestedDayId = '2026-12-28';
  state.activityBlackBox = m.captureActivityBlackBox(state);
  values.set('japan-trip-2026-2027-state-v1', JSON.stringify(state));
  values.set('japan-trip-2026-2027-recovery-baseline', 'protected-124-2026-09-27');
  const reload = m.loadInitialState();
  assert.ok(reload.zonePlaces.find((p) => p.id === picked.id).selected);
  assert.ok(!m.candidateZonePlacesForDay(reload, '2026-12-26').some((p) => p.id === picked.id));

  console.log('Osaka vintage shops verified: 5 unselected shops with exact coordinates, 4 feasible days (26/28/30/31 dic), Wednesday closure warning on KOMEHYO, Nochevieja warnings, cloud fallback, and reload persistence.');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
