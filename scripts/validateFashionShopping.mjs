import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const {build} = createRequire(import.meta.resolve('vite'))('esbuild');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fashion-shops-'));
try {
  const out=path.join(dir,'test.cjs');
  await build({stdin:{contents:`export * from './src/utils/fashionShopping2027'; export {loadInitialState} from './src/hooks/useTripStore'; export {candidateZonePlacesForDay} from './src/utils/itineraryIntelligence'; export {captureActivityBlackBox} from './src/utils/activityBlackBox';`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',outfile:out});
  const m=require(out), values=new Map();
  globalThis.localStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
  const state=m.loadInitialState(), options=state.zonePlaces.filter(p=>p.id.startsWith('fashion-option-'));
  assert.equal(options.length,m.FASHION_SHOPS.length);
  assert.ok(options.every(p=>!p.selected && p.priceOriginal===null));
  assert.ok(options.every(p=>!p.zoneId.includes('kyoto') && !p.zoneId.includes('hakone')));
  for (const k of ['activities','days','purchases','reservations','costs','activityBlackBox']) {
    const pre=structuredClone(state); delete pre.notes[m.FASHION_SHOPPING_KEY];
    assert.deepEqual(m.applyFashionShopping2027(pre)[k],pre[k],`${k} unchanged`);
  }
  const ids=day=>new Set(m.candidateZonePlacesForDay(state,day).map(p=>p.id));
  for (const [day,id] of [['2026-12-28','parco-osaka'],['2026-12-29','grand-front'],['2026-12-31','parco-osaka'],['2027-01-02','lumine-yurakucho'],['2027-01-05','shibuya-parco'],['2027-01-06','isetan-shinjuku'],['2027-01-07','oao-haus'],['2027-01-08','matsuya']]) assert.ok(ids(day).has('fashion-option-'+id),`${day}: ${id}`);
  assert.ok(!ids('2027-01-02').has('fashion-option-matsuya') && !ids('2027-01-02').has('fashion-option-ginza-six'),'closed on January 2');
  assert.ok(options.find(p=>p.id==='fashion-option-oao-haus').reservationRequired);
  assert.ok(options.find(p=>p.id==='fashion-option-michino').reservationRequired);
  assert.match(options.find(p=>p.id==='fashion-option-yello-osaka').description,/envían después/);
  assert.ok(state.zonePlaces.some(p=>p.id==='bag-option-vasic-aoyama'));
  const legacy=structuredClone(state); legacy.zonePlaces=legacy.zonePlaces.filter(p=>!p.id.startsWith('fashion-option-'));
  assert.ok(ids('2027-01-05').has('fashion-option-shibuya-parco'));
  assert.ok(m.candidateZonePlacesForDay(legacy,'2027-01-05').some(p=>p.id==='fashion-option-shibuya-parco'),'old cloud state fallback');
  const picked=state.zonePlaces.find(p=>p.id==='fashion-option-lumine-yurakucho'); picked.selected=true;
  state.activityBlackBox=m.captureActivityBlackBox(state);
  values.set('japan-trip-2026-2027-state-v1',JSON.stringify(state)); values.set('japan-trip-2026-2027-recovery-baseline','protected-124-2026-09-27');
  const reload=m.loadInitialState(); assert.ok(reload.zonePlaces.find(p=>p.id===picked.id).selected,'user selection survives reload');
  assert.ok(!m.candidateZonePlacesForDay(reload,'2027-01-02').some(p=>p.id===picked.id));
  console.log(`Fashion options verified: ${options.length} grouped stops, holiday closures, booking requirements, user selections and reload.`);
} finally {fs.rmSync(dir,{recursive:true,force:true});}
