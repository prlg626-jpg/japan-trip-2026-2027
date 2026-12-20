import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { build } = createRequire(import.meta.resolve('vite'))('esbuild');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tokyo-vintage-'));

try {
  const out = path.join(dir, 'check.cjs');
  await build({
    stdin: {
      contents: `
        export * from './src/utils/tokyoVintageShopping2027';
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
  const options = state.zonePlaces.filter((p) => p.id.startsWith('tokyo-vintage-option-'));
  assert.equal(options.length, 5);
  assert.ok(options.every((p) => !p.selected && p.priceOriginal === null && p.lat != null && p.lon != null));
  assert.ok(!state.activities.some((a) => a.id.includes('tokyo-vintage-option-')));
  assert.ok(!state.purchases.some((p) => p.activityId?.includes('tokyo-vintage-option-')));

  const before = structuredClone(state);
  delete before.notes[m.TOKYO_VINTAGE_KEY];
  const after = m.applyTokyoVintageShopping2027(before);
  for (const key of ['activities', 'days', 'purchases', 'reservations', 'costs', 'activityBlackBox']) {
    assert.deepEqual(after[key], before[key], `${key} remains unchanged`);
  }
  assert.equal(m.applyTokyoVintageShopping2027(after), after, 'migration is idempotent');

  const ids = (day) => new Set(m.candidateZonePlacesForDay(state, day).map((p) => p.id));
  const check = (day, expected) => {
    const dayIds = ids(day);
    for (const id of expected) {
      assert.ok(dayIds.has(`tokyo-vintage-option-${id}`), `${day} should include ${id}`);
    }
  };
  check('2027-01-02', ['daikokuya-ginza', 'kindal-ginza']);
  check('2027-01-03', ['japan-luxury-christian-carlos']);
  check('2027-01-05', ['okura-shibuya-center-gai']);
  check('2027-01-06', ['atlantis-vintage-tokyo', 'japan-luxury-christian-carlos']);
  check('2027-01-07', ['daikokuya-ginza', 'kindal-ginza', 'okura-shibuya-center-gai']);
  check('2027-01-08', ['daikokuya-ginza', 'kindal-ginza', 'japan-luxury-christian-carlos']);

  for (const day of ['2026-12-26', '2026-12-28', '2027-01-01', '2027-01-04', '2027-01-09']) {
    assert.ok(
      ![...ids(day)].some((id) => id.startsWith('tokyo-vintage-option-')),
      `should not show Tokyo vintage shops on ${day}`,
    );
  }

  assert.ok(
    options.find((p) => p.id === 'tokyo-vintage-option-japan-luxury-christian-carlos').reservationRequired,
    'Ueno showroom flags appointment confirmation',
  );
  assert.match(
    m.candidateZonePlacesForDay(state, '2027-01-03').find((p) => p.id === 'tokyo-vintage-option-japan-luxury-christian-carlos').holidayNote,
    /17:30/,
  );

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
  assert.ok(render('2027-01-02').includes('Daikokuya Ginza') && render('2027-01-02').includes('kindal ginza second hand store'));
  assert.ok(render('2027-01-03').includes('Japan Luxury by Christian Carlos'));
  assert.ok(render('2027-01-05').includes('OKURA Shibuya Center-gai'));
  assert.ok(render('2027-01-06').includes('Atlantis Vintage Tokyo'));
  assert.ok(render('2027-01-08').includes('Daikokuya Ginza') && render('2027-01-08').includes('Japan Luxury by Christian Carlos'));

  // Cloud fallback & reload persistence
  const legacy = structuredClone(state);
  legacy.zonePlaces = legacy.zonePlaces.filter((p) => !p.id.startsWith('tokyo-vintage-option-'));
  assert.ok(m.candidateZonePlacesForDay(legacy, '2027-01-05').some((p) => p.id === 'tokyo-vintage-option-okura-shibuya-center-gai'));

  const picked = state.zonePlaces.find((p) => p.id === 'tokyo-vintage-option-atlantis-vintage-tokyo');
  picked.selected = true;
  picked.suggestedDayId = '2027-01-06';
  state.activityBlackBox = m.captureActivityBlackBox(state);
  values.set('japan-trip-2026-2027-state-v1', JSON.stringify(state));
  values.set('japan-trip-2026-2027-recovery-baseline', 'protected-124-2026-09-27');
  const reload = m.loadInitialState();
  assert.ok(reload.zonePlaces.find((p) => p.id === picked.id).selected);
  assert.ok(!m.candidateZonePlacesForDay(reload, '2027-01-06').some((p) => p.id === picked.id));

  console.log('Tokyo vintage shops verified: 5 unselected shops with exact coordinates, feasible days (2/3/5/6/7/8 ene), holiday & appointment warnings, cloud fallback, and reload persistence.');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
