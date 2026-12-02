// 调试：第 4 关（开局先演）第一次进关，逐帧看壁画、开局先演、能拖的时刻。用法：node test/p7_measure/debug_open.js [关号=4] [seen=1 表示壁画看过]
const { boot } = require('../wx-env.js');
const LV = +process.argv[2] || 4, SEEN = process.argv[3] === '1';
const MUR = { 4: 'M03', 8: 'M08', 10: 'M06', 12: 'M09', 13: 'M04', 17: 'M05', 20: 'M07' };
const seen = { K01: 1, G_tongque_ring: 1, G_tongque_n: 1, S01: 1, M02: 1, M11: 1, E: 1 }; if (SEEN) seen[MUR[LV]] = 1;
const SAVE = JSON.stringify({ ch1new: 1, econ: 2, seenVer: 1, petTutDone: true, tutorialDone: true, feedTaught: true, gardenTaught: true, petStage: LV - 1, pets: { tongque: { lv: 2, exp: 0 } }, petOrder: ['tongque'], petSeen: { tongque: true }, activePet: 'tongque', dan: 0, seen, cutSeen: { chapter0: true }, taught: { L01: { ok: 1 }, L02: { ok: 1 }, L03: { ok: 1 }, L04: { ok: 1 }, L05: { ok: 1 }, O06: { ok: 1 } } });
const E = boot({ seed: 5, store: { luoshu_save_v1: SAVE } }), { G, step, btn, tap } = E;
for (let i = 0; i < 30; i++) step();
let t = 0, lastS = '';
const log = () => { const g = G.g, a = G.TEACH.active; const s = [G.mode, a ? a.id + (a.lock ? '*' : '') + (G.TEACH.okLit() ? '▶' : '') : '-', g ? 'mural=' + g._mural + ' openAt=' + (g._openAt ? (g._openAt - G.clock).toFixed(2) : 0) + ' dragAt=' + (g._dragAt ? (g._dragAt - G.clock).toFixed(1) : 0) + ' opened=' + !!g._opened + ' tried=' + !!g._openTried + ' fast=' + !!g._fastOpen : ''].join(' | '); const k = s.replace(/-?[0-9.]+/g, '#'); if (k !== lastS) { console.log((t * 16 / 1000).toFixed(2) + 's ' + s); lastS = k; } };
for (; t < 1200; t++) {
  if (G.mode === 'map' && btn('cell' + (LV - 1))) tap(btn('cell' + (LV - 1)));
  else if (G.mode === 'start' && btn('startGo')) tap(btn('startGo'));
  else if (G.TEACH.active && G.TEACH.okLit()) { const b = G.buttons().find((x) => x.id === 'introOk' || x.id === 'showTap'); if (b) tap(b); }
  else if (G.mode === 'home' && btn('homePlay')) tap(btn('homePlay'));
  step(); log();
  if (G.mode === 'play' && G.g && G.g._openTried && G.g._dragAt && G.clock > G.g._dragAt + 0.5) break;
}
