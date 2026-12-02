// 段 7 块 B（只读，不进 check-all）：新存档从头打到第 20 关，逐帧（16 毫秒）记「玩家被锁着、什么也做不了」的时间，按关、按种类分。
// 和 seg6_wrap.js 的 T679 不同：T679 只把分镜表里锁着的段的长度加起来；这里真跑游戏（test/wx-env.js 的假微信，读 js/ 源文件，不读打包件），
// 照 test/newplayer.js 的走法（只点真按钮、锁着的演示一演完 ▶ 亮就马上点 = 最快的玩家），所以多算了：▶ 亮之前那 150 毫秒和淡入、开局先演的等待、进化动画第一次、升级小场面头 0.9 秒、开场动画。
// 用法：node test/p7_measure/locked_time.js [打到第几关=20] [--json]
const { boot } = require('../wx-env.js');
const TARGET = +process.argv.find((a) => /^\d+$/.test(a)) || 20, JSON_OUT = process.argv.includes('--json');
const E = boot({ seed: +process.env.SEED || 3, store: {} }), { G, step, touch, btn } = E;
const per = {}; // 关号 → { 种类 → 毫秒 }
const segs = []; // 连着锁的一段：{ lv, cat, ms }
let cur = null, frames = 0, hist = [];
const lvNow = () => (G.petIdx | 0) + 1;
function cat() {
  const a = G.TEACH.active;
  if (a && a.lock && !G.TEACH.okLit()) return '演示:' + a.id;
  if (a && a.closeAt >= 0 && a.lock) return '演示收起:' + a.id;
  if (G.evoAnim && G.evoAnim.lock && G.clock - G.evoAnim.t < 5.4 + 0.15) return '进化动画';
  if (G.cutPlaying) return '开场动画';
  const g = G.g;
  if (G.mode === 'play' && g && !g.over && (g._mural || (g._dragAt && G.clock < g._dragAt))) return '开局等待';
  if (G.lvScene && G.lvScene.holdAt === undefined && G.clock - G.lvScene.t0 < 0.9) return '升级小场面'; // 段 7 C：上面在演别的、它停着等的时候不算（那时锁不锁归上面那段）
  return null;
}
let lastTr = '';
const wins = {}, firstMove = {};
function tick() {
  step(); frames++;
  { const g = G.g, lv = lvNow(); if (G.mode === 'over' && g && g.won && !wins[lv]) wins[lv] = frames; if (G.mode === 'play' && g && g.moves >= 1 && !firstMove[lv]) firstMove[lv] = frames; }
  if (process.env.TRACE && +process.env.TRACE === lvNow()) { const g = G.g, a = G.TEACH.active; const tr = [G.mode, a ? a.id + (a.lock ? '*' : '') : '-', g ? 'moves=' + g.moves + ' mural=' + g._mural + ' openAt=' + (g._openAt ? (g._openAt - G.clock).toFixed(1) : 0) + ' dragAt=' + (g._dragAt ? (g._dragAt - G.clock).toFixed(1) : 0) + ' opened=' + !!g._opened + ' tried=' + !!g._openTried + ' over=' + g.over + ' clock=' + G.clock.toFixed(2) + ' playAt=' + (g._playAt||0).toFixed(2) + ' pets=' + !!g.pets + ' fast=' + !!g._fastOpen + ' les=' + (G.les ? G.les.id : '-') + ' handHide=' + (g._handHide ? (g._handHide - G.clock).toFixed(1) : 0) : ''].join(' | '); const k = tr.replace(/-?[0-9.]+/g, '#'); if (k !== lastTr || (process.env.TRACEALL && frames % 6 === 0 && g && !g.moves && G.mode === 'play')) { console.log('TR ' + (frames * 16 / 1000).toFixed(2) + ' ' + tr); lastTr = k; } }
  const c = cat(), lv = lvNow();
  if (c) { const k = c.replace(/:.*/, '') === '演示' ? c : c.replace(/:.*/, ''); (per[lv] = per[lv] || {})[k] = ((per[lv] || {})[k] || 0) + 16; }
  const key = c ? lv + '|' + c.replace(/^演示收起:/, '演示:') : null;
  if (key && cur && cur.key === key) cur.ms += 16;
  else { if (cur) segs.push(cur); cur = key ? { key, lv, cat: c.replace(/^演示收起:/, '演示:'), ms: 16, at: frames } : null; }
}
const run = (n) => { for (let i = 0; i < n; i++) tick(); };
const tapB = (b) => { if (!b) return false; touch('down', b.x + b.w / 2, b.y + b.h / 2, 1); tick(); touch('up', b.x + b.w / 2, b.y + b.h / 2, 1); run(2); return true; };
const tapId = (id) => tapB(btn(id));
const tapXY = (x, y) => { touch('down', x, y, 1); tick(); touch('up', x, y, 1); run(2); };
function drag(from, to, via) {
  touch('down', from.x, from.y, 1); run(2);
  const pts = via ? [via, to] : [to]; let p0 = from;
  for (const p of pts) { for (let k = 1; k <= 6; k++) { touch('move', p0.x + ((p.x - p0.x) * k) / 6, p0.y + ((p.y - p0.y) * k) / 6, 1); tick(); } p0 = p; }
  touch('up', to.x, to.y, 1); run(3);
}
const tries = {}; let guard = 0, last = '', same = 0, stuck = null;
run(10);
while (guard++ < 200000) {
  const g = G.g, mode = G.mode;
  if (G.save.petStage >= TARGET && (mode === 'map' || mode === 'camp' || mode === 'home') && !G.TEACH.active && !G.evoAnim) { run(60); if (!G.TEACH.active) break; }
  const bs = G.buttons().map((b) => b.id);
  const key = mode + '|' + G.petIdx + '|' + (g && g.moves) + '|' + bs.join(',') + '|' + (G.TEACH.active ? G.TEACH.active.id : '');
  same = key === last ? same + 1 : 0; last = key;
  if (same > 3000) { stuck = key; break; }
  if (G.TEACH.active) { if (G.TEACH.active.lock && !G.TEACH.okLit()) { tick(); continue; } const b = bs.find((x) => x === 'introOk' || x === 'guideOk' || x === 'showTap' || x === 'entOk'); if (b) tapId(b); else if (G.TEACH.okLit()) { const a = G.TEACH.active; tapXY(E.W / 2, E.H / 2); } else tick(); continue; }
  if (bs.includes('evoTap')) { tapId('evoTap'); continue; }
  if (G.cutPlaying) { tick(); continue; }
  if (mode === 'start' && G.save.switchTeach) { const s = G.save.switchTeach, id = s.step ? s.from : s.id; if (bs.includes('cardPet_' + id)) tapId('cardPet_' + id); run(5); continue; }
  if (mode === 'start') { if (!tapId('startGo')) run(5); continue; }
  if (mode === 'home') { if (!tapId('homePlay')) run(5); continue; }
  if (mode === 'map') { if (!tapId('cell' + Math.min(G.save.petStage, G.PLV.length - 1))) run(5); else run(5); continue; }
  if (mode === 'camp') {
    const B = G.buttons(); if (B.find((x) => x.id === 'guideOk')) { tapId('guideOk'); continue; }
    const act = G.save.activePet || G.save.petOrder[0]; const ev = B.find((x) => x.id === 'evolveG');
    const fd = B.find((x) => x.id === 'feedG') && G.save.dan >= G.danToLevel(act) ? 'feedG' : null;
    const open = B.find((x) => x.id === 'gpet_' + act) && !B.find((x) => x.id === 'feedG' || x.id === 'evolveG') && (G.save.dan >= G.danToLevel(act) || (G.PG.PETS[act].evo && G.save.pets[act].lv >= G.PG.PETS[act].evoLv)) ? 'gpet_' + act : null;
    const id = (ev && ev.id) || fd || open || 'campPlay'; if (!tapId(id)) run(5); else run(3); continue;
  }
  if (mode === 'over') {
    if (g.won) { let w = 0; while (!btn('tocamp') && w++ < 400) tick(); if (!tapId('tocamp') && !tapId('map')) run(5); } // 像 newplayer：等「继续」出来再点（点左上角回地图会跳过章末壁画）
    else { tries[G.petIdx + 1] = (tries[G.petIdx + 1] || 1) + 1; if (!tapId('lend') && !tapId('again')) run(5); }
    continue;
  }
  if (mode === 'play') {
    if (!g || g.over) { tick(); continue; }
    let m = null;
    if (g.moves === 0 && G.petIdx === 0 && !G.save.petTutDone) { const t = G.tutorialTarget(); if (t) m = { from: G.slotCenter(0), to: G.fingerFor(g.hand[0], t.r, t.c) }; }
    if (!m) {
      const sk = g.hand[3] && G.PG.skillBest(g);
      if (sk && (sk.v >= 100 || G.petIdx === 2 || ![0, 1, 2].some((i) => g.hand[i] && G.core.anyPlacement(g.board, g.hand[i])))) {
        if (sk.hand !== undefined) { const f = G.fingerForHand(sk.hand, sk.cell || 0); m = { from: G.slotCenter(3), via: f.enter, to: f }; }
        else m = { from: G.slotCenter(3), to: G.fingerFor(g.hand[3], sk.r, sk.c) };
      } else { const b = G.PG.bestMove(g, 1); if (b) m = { from: G.slotCenter(b.i), to: G.fingerFor(g.hand[b.i], b.r, b.c) }; }
    }
    if (!m) { tick(); continue; }
    // 段 7 C：原来这里让机器人等开局先演演完再拖（壁画关掉后 0.1 秒内拖会把开局先演挤掉，R-216）；修好以后不等，壁画一关就拖，正好每次都撞那个窗口
    if (cat()) { tick(); continue; } // 锁着的时候不拖（拖了也拖不动），等它放开
    drag(m.from, m.to, m.via); continue;
  }
  run(5);
}
if (cur) segs.push(cur);
// 汇总
const LOCKCATS = (k) => true;
const rows = [];
for (let lv = 1; lv <= TARGET; lv++) { const o = per[lv] || {}; const tot = Object.values(o).reduce((a, b) => a + b, 0); rows.push({ lv, tot, o }); }
const total = rows.reduce((a, r) => a + r.tot, 0);
// 「连着锁」：同一关里，中间玩家只点了一下 ▶（间隔 ≤ 0.5 秒）的几段算连着
const chains = {}; let prev = null;
segs.forEach((s) => { const gap = prev ? (s.at - (prev.at + prev.ms / 16)) * 16 : 1e9; if (prev && prev.lv === s.lv && gap <= 500) { prev.chain.push(s); prev.ms2 += s.ms; prev.at = s.at; prev.ms = s.ms; } else { prev = { lv: s.lv, chain: [s], ms2: s.ms, at: s.at, ms: s.ms }; (chains[s.lv] = chains[s.lv] || []).push(prev); } });
const out = { total, rows, chains: Object.fromEntries(Object.entries(chains).map(([lv, cs]) => [lv, cs.map((c) => ({ ms: c.ms2, parts: c.chain.map((s) => s.cat + ' ' + s.ms) }))])), tries, stuck, frames, stage: G.save.petStage };
if (JSON_OUT) { console.log(JSON.stringify(out)); process.exit(0); }
console.log('打到 petStage=' + G.save.petStage + '，一共 ' + (frames * 16 / 60000).toFixed(1) + ' 分钟（游戏时间）' + (stuck ? '；卡住：' + stuck : '') + '；重打：' + JSON.stringify(tries));
rows.forEach((r) => console.log('第 ' + String(r.lv).padStart(2) + ' 关 锁着 ' + (r.tot / 1000).toFixed(1).padStart(5) + ' 秒  ' + Object.entries(r.o).map(([k, v]) => k + ' ' + (v / 1000).toFixed(2)).join('，')));
console.log('合计锁着 ' + (total / 1000).toFixed(1) + ' 秒');
Object.entries(out.chains).forEach(([lv, cs]) => cs.filter((c) => c.ms > 3000).forEach((c) => console.log('  连着锁 第 ' + lv + ' 关 ' + (c.ms / 1000).toFixed(1) + ' 秒：' + c.parts.join(' → '))));
{ const cats = {}; rows.forEach((r) => Object.entries(r.o).forEach(([k, v]) => { const kk = /^演示:/.test(k) ? '演示:' + k.slice(3, 4) : k; cats[kk] = (cats[kk] || 0) + v; })); console.log('按种类：' + Object.entries(cats).map(([k, v]) => k + ' ' + (v / 1000).toFixed(1)).join('，'));
  const gaps = []; for (let lv = 1; lv < TARGET; lv++) if (wins[lv] && firstMove[lv + 1]) { let lock = 0; segs.forEach((sg) => { if (sg.at >= wins[lv] && sg.at < firstMove[lv + 1]) lock += sg.ms; }); gaps.push('第 ' + lv + '→' + (lv + 1) + ' 关 ' + ((firstMove[lv + 1] - wins[lv]) * 16 / 1000).toFixed(1) + ' 秒（锁着 ' + (lock / 1000).toFixed(1) + '）'); } console.log('赢了到下一关第一手（机器人点得最快）：' + gaps.join('；')); }
if (process.env.ERRS) { const es = E.errs(); console.log('报错 ' + es.length + ' 条：' + JSON.stringify(es.slice(0, 5)).slice(0, 1500)); }
