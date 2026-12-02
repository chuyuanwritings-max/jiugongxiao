// 段 7 块 C（台账 R-215、R-216，全量设计第 292 条）：两个毛病的回归测试。模拟微信环境（test/wx-env.js，读 js/ 源文件），全用真触摸。用法：node test/p7_lock.js
// R-216：开局先演的 7 关第一次进关，壁画刚关的那一下（约 0.1 秒内）就按住手上的块放下去——原来开局先演被挤掉、手上的块 9 秒拖不了；现在先演再拿块，从头到尾不锁
// R-215：新宠物出场正在演的时候，喂丹引出来的升级小场面 / 升级演示不许把它顶掉，要排在出场（连技能壁画）后面；丹还在飞的时候点「去下一关」先不走
const { boot } = require('./wx-env.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
const section = (name, fn) => { try { fn(); } catch (e) { fail++; console.log('✗ ' + name + '：抛出异常 ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : e)); } };
const MUR = { 4: 'M03', 8: 'M08', 10: 'M06', 12: 'M09', 13: 'M04', 17: 'M05', 20: 'M07' };
const OWN = (lv) => ['tongque', 'huli', 'baozhu', 'modou', 'lvgui'].slice(0, lv > 17 ? 5 : lv > 13 ? 4 : lv > 10 ? 3 : lv > 5 ? 2 : 1);
function saveAt(lv, extra) {
  const own = OWN(lv), pets = {}, petSeen = {}; own.forEach((p) => { pets[p] = { lv: 2, exp: 0 }; petSeen[p] = true; });
  const seen = { K01: 1, K02: 1, K03: 1, K04: 1, K05: 1, G_tongque_ring: 1, G_tongque_n: 1, S01: 1, S02: 1, S03: 1, M02: 1, M11: 1, M12: 1, M10: 1, E: 1 };
  Object.values(MUR).forEach((m) => { if (m !== MUR[lv]) seen[m] = 1; });
  return JSON.stringify(Object.assign({ ch1new: 1, econ: 2, seenVer: 1, petTutDone: true, tutorialDone: true, feedTaught: true, gardenTaught: true, petStage: lv - 1, pets, petOrder: own, petSeen, activePet: 'tongque', dan: 0, seen, cutSeen: { chapter0: true, chapter1: true, clear0: true },
    taught: { L01: { ok: 1 }, L02: { ok: 1 }, L03: { ok: 1 }, L04: { ok: 1 }, L05: { ok: 1 }, O06: { ok: 1 } } }, extra || {}));
}
// ---- R-216 ----
for (const lv of [4, 8, 10, 12, 13, 17, 20]) section('R-216 第 ' + lv + ' 关', () => {
  const E = boot({ seed: 5, store: { luoshu_save_v1: saveAt(lv) } }), { G, step, touch, btn, tap } = E;
  for (let i = 0; i < 30; i++) step();
  let shown = false, closedAt = -1;
  for (let t = 0; t < 2000 && closedAt < 0; t++) {
    if (G.mode === 'map' && btn('cell' + (lv - 1))) tap(btn('cell' + (lv - 1)));
    else if (G.mode === 'start' && btn('startGo')) tap(btn('startGo'));
    else if (G.mode === 'home' && btn('homePlay')) tap(btn('homePlay'));
    else if (G.TEACH.active) { if (G.TEACH.active.id === MUR[lv]) shown = true; if (G.TEACH.okLit()) { const b = G.buttons().find((x) => x.id === 'introOk' || x.id === 'showTap'); if (b) tap(b); } }
    else if (shown && G.mode === 'play') closedAt = G.clock;
    step();
  }
  const g = G.g, lockLog = []; const watch = () => { if ((g._dragAt && G.clock < g._dragAt) || (g._handHide && G.clock < g._handHide)) lockLog.push(+(G.clock - closedAt).toFixed(2)); };
  // 壁画刚关、开局先演还没演（那 400 毫秒里）：马上按住手上的块拖到放得下的地方
  const before = { opened: !!g._opened, tried: !!g._openTried, dt: +(G.clock - closedAt).toFixed(3) };
  const mv = G.PG.bestMove(g, 1), from = G.slotCenter(mv.i), to = G.fingerFor(g.hand[mv.i], mv.r, mv.c);
  touch('down', from.x, from.y, 1); step(); watch(); const openedAtDown = !!g._opened;
  for (let k = 1; k <= 6; k++) { touch('move', from.x + ((to.x - from.x) * k) / 6, from.y + ((to.y - from.y) * k) / 6, 1); step(); watch(); }
  touch('up', to.x, to.y, 1); for (let k = 0; k < 20; k++) { step(); watch(); }
  const moves1 = g.moves;
  // 再拖一块（开局先演还在演 / 刚演完）：照样拖得动
  const mv2 = G.PG.bestMove(g, 1); let moves2 = moves1;
  if (mv2) { const f2 = G.slotCenter(mv2.i), t2 = G.fingerFor(g.hand[mv2.i], mv2.r, mv2.c); touch('down', f2.x, f2.y, 1); step(); for (let k = 1; k <= 6; k++) { touch('move', f2.x + ((t2.x - f2.x) * k) / 6, f2.y + ((t2.y - f2.y) * k) / 6, 1); step(); watch(); } touch('up', t2.x, t2.y, 1); for (let k = 0; k < 10; k++) { step(); watch(); } moves2 = g.moves; }
  for (let k = 0; k < 200; k++) { step(); watch(); }
  const acts = E.events ? null : null; // （开局先演记在 g._opened；画面那一下 juiceOpening 也只在开局先演真演了才走）
  ok(shown && !before.opened && !before.tried && openedAtDown && g._opened && moves1 === 1 && moves2 === 2 && !lockLog.length && !E.errs().length,
    'R-216 第 ' + lv + ' 关（' + MUR[lv] + '）壁画关掉后 ' + before.dt + ' 秒就按住块放下：开局先演照样演（按下那一刻先演，' + (openedAtDown ? '演了' : '没演') + '）、这一手算数（' + moves1 + ' 手）、紧接着再拖一块也拖得动（' + moves2 + ' 手）；从头到尾手上的块没藏、没锁' + (lockLog.length ? '（锁着的时刻 ' + lockLog.slice(0, 3).join('、') + ' 秒）' : '') + (E.errs().length ? '；报错 ' + JSON.stringify(E.errs()[0]).slice(0, 200) : ''));
  E.restore();
});
// ---- R-215 ----
section('R-215 出场和升级演示排队', () => {
  // 存档：刚打完第 12 关（第 13 关送蚕），小铜雀丹够升一级（3 → 4 级，「打得多」那一种，这只第一次）；出场还没演
  const sv = JSON.parse(saveAt(13, { petStage: 13, dan: 60 }));
  sv.pets = { tongque: { lv: 3, exp: 0 }, huli: { lv: 2, exp: 0 }, baozhu: { lv: 2, exp: 0 }, modou: { lv: 1, exp: 0 } }; sv.petOrder = ['tongque', 'huli', 'baozhu', 'modou']; sv.petSeen = { tongque: true, huli: true, baozhu: true, modou: true }; // 先当看过（园子不自己补演），等丹飞起来再开出场
  sv.seen = Object.assign({}, sv.seen, { M04: 1 }); delete sv.seen.K04; delete sv.seen.G_tongque_n; delete sv.seen.E;
  const E = boot({ seed: 7, store: { luoshu_save_v1: JSON.stringify(sv) } }), { G, step, tap, btn } = E;
  for (let i = 0; i < 20; i++) step();
  G.CUT.clear(); G.skipShow(); G.openCamp(); for (let i = 0; i < 3; i++) step();
  for (let i = 0; i < 5; i++) step();
  const gp = btn('gpet_tongque'); if (gp) tap(gp); for (let i = 0; i < 5; i++) step();
  const fd = btn('feedG'); if (fd) tap(fd); step();
  const flying = G.mode === 'camp';
  // 丹还在飞：点「去下一关」先不走
  const cp = btn('campPlay'); if (cp) tap(cp); step();
  const stayed = G.mode === 'camp' && !G.startCard;
  // 丹还在飞的时候出场开始（中途关掉游戏回来补演、老存档补发的就是这样）
  G.save.petSeen.modou = false; G.playEntrance('modou');
  const seq = []; let eMax = 0, kSeenAt = -1, gSeenAt = -1;
  for (let f = 0; f < 1500; f++) {
    const a = G.TEACH.active, id = a ? a.id : '-';
    if (id === 'E') eMax = Math.max(eMax, a.r.t);
    if (seq[seq.length - 1] !== id) { seq.push(id); if (id === 'K04') kSeenAt = f; if (/^G_/.test(id)) gSeenAt = f; }
    if (a && G.TEACH.okLit()) { const b = G.buttons().find((x) => x.id === 'introOk' || x.id === 'showTap'); if (b) tap(b); }
    step();
    if (gSeenAt >= 0 && !G.TEACH.active && f > gSeenAt + 30) break;
  }
  const clean = seq.filter((x) => x !== '-'), Elen = G.REELS.byId('E').len;
  ok(flying && stayed, 'R-215 丹还在往宠物嘴里飞的时候点「去下一关」先不走（和升级小场面一样），升级小场面、升级演示不会拖到下一关打完才演（' + (flying ? '' : '没喂上；') + (stayed ? '' : '走了') + '）');
  ok(eMax >= Elen - 40 && clean[0] === 'E' && clean[1] === 'K04' && /^G_/.test(clean[2] || '') && kSeenAt < gSeenAt, 'R-215 出场在演的时候丹落肚：出场演完整（' + Math.round(eMax) + ' / ' + Elen + ' 毫秒）→ 技能壁画 → 才轮到升级演示；原来 1.5 秒就被升级演示顶掉（顺序：' + clean.join(' → ') + '）');
  ok(!E.errs().length, 'R-215 没有报错' + (E.errs().length ? '：' + JSON.stringify(E.errs()[0]).slice(0, 200) : ''));
  E.restore();
});
console.log('\n' + pass + ' 项通过，' + fail + ' 项没过');
process.exit(fail ? 1 : 0);
