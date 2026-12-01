// 段 6 第 7 步：局内教学 20 项（细设计第五节甲、第四节第 7 步，第六节 T637–T645；R-088 局内）
// T637 20 项都触发得到 / T638 一关最多自动弹一块壁画 / T639 第 1 关三手 / T640 手指按毫秒走 / T641 五种技能第一次用 / T642 一按就让开 / T643 记下「演了几遍才做对」/ T644 重打不教 / T645 冲锋关只带第一块
const S6 = require('./seg6_lib.js');
const { boot, playStep } = require('./wx-env.js');
const D = require('./decode_log.js');
const { ok, done } = S6.counter();
const BASE = { ch1new: 1, econ: 2, seenVer: 1, petTutDone: true, tutorialDone: true, gardenTaught: true, feedTaught: true, cutSeen: { chapter0: true, chapter1: true }, slots: {} };
const form = (pet, lv) => (lv >= 5 ? { tongque: 'jinchique', huli: 'sanweihu', baozhu: 'baozhuwang', modou: 'canjian', lvgui: 'dagui' }[pet] : pet);
// 进第 i 关（0 起）：关牌点 ▶，壁画记下来再点掉；返回 { E, murals }
function enter(i, o) {
  o = o || {}; const pet = o.pet || 'tongque', lv = o.lv || 3, id = form(pet, lv);
  const sv = Object.assign({}, BASE, { petStage: o.stage !== undefined ? o.stage : i, pets: { [id]: { lv, exp: 0 } }, petOrder: [id], activePet: id, petSeen: { [id]: true }, seen: o.seen || {}, taught: o.taught || {}, freshPet: o.fresh ? { [pet]: true } : {}, loss: o.loss || {} }, o.extra || {});
  if (o.owned) o.owned.forEach((p) => { sv.pets[p] = { lv: 3, exp: 0 }; sv.petOrder.push(p); sv.petSeen[p] = true; });
  const E = boot({ seed: o.seed || 7, store: { luoshu_save_v1: JSON.stringify(sv) } }), { G, run, tap, btn } = E, murals = [];
  if (G.mode === 'show') G.skipShow();
  G.newPetLevel(i); run(40);
  for (let n = 0; n < 200 && (G.mode !== 'play' || G.mural); n++) { if (G.mode === 'start') { const b = btn('startGo'); if (b) tap(b); else run(10); } else if (G.mode === 'show') { const a = G.TEACH.active; if (a && !murals.includes(a.id)) murals.push(a.id); G.skipShow(); } else if (G.mode === 'cut') G.skipCuts(); else run(5); }
  for (let n = 0; n < 60 && !G.g._openTried; n++) run(2);
  run(70);
  return { E, G, murals };
}
const shows = (E) => E.events().filter((e) => e[1] === 'b' && /^teachShow_/.test(e[2])).map((e) => e[2].slice(10));
const oks = (E) => E.events().filter((e) => e[1] === 'b' && /^teachOk_/.test(e[2])).map((e) => e[2].slice(8));
// 打几手：把演示点掉，直到某一项出现或做对
function useAt(E, tg) { const { G, run, touch } = E, from = G.slotCenter(3), to = tg.hand !== undefined ? G.fingerForHand(tg.hand, tg.cell || 0) : G.fingerFor(G.g.hand[3], tg.r, tg.c); touch('down', from.x, from.y); run(2); if (tg.hand !== undefined) { const f = G.fingerForHand(tg.hand, tg.cell || 0); touch('move', f.enter ? f.enter.x : f.x, f.enter ? f.enter.y : f.y); run(2); } touch('move', to.x, to.y); run(2); touch('up', to.x, to.y); run(30); }
function playUntil(E, done2, n) { const { G, run } = E; for (let k = 0; k < (n || 30) && !G.g.over; k++) { if (done2()) return true; if (G.mode === 'show') { G.skipShow(); run(3); continue; } if (G.mode !== 'play') { run(10); continue; } if (!playStep(E, 1)) run(20); run(10); } return done2(); }
(async () => {
  // ---------- 开画面的：T639、T640、T642、T643 ----------
  const browser = await S6.launch();
  const page = await S6.open(browser, 390, 844), tag = '390×844';
  await page.evaluate(() => { const G = window.__game; G.reset(); G.skipCuts(); }); await page.waitForTimeout(1600);
  const look = () => page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); const h = d.filter((e) => e.what === 'lesHand').pop(); return { les: G.les && G.les.id, kind: G.les && G.les.kind, hand: h || null, hands: d.filter((e) => e.what === 'hand').length, edge: d.some((e) => e.what === 'lesEdge'), moves: G.g.moves, mode: G.mode }; });
  // T639 第 1 关三手
  let a = await look(); const s0 = await page.evaluate(() => { const G = window.__game, s = G.slotCenter(0), t = G.tutorialTarget(), f = G.fingerFor(G.g.hand[0], t.r, t.c); return { s, f, t }; });
  // 放别处：被弹回
  const off = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const dragTo = async (from, to) => { await page.mouse.move(off.x + from.x, off.y + from.y); await page.mouse.down(); for (let k = 1; k <= 8; k++) { await page.mouse.move(off.x + from.x + (to.x - from.x) * k / 8, off.y + from.y + (to.y - from.y) * k / 8); await page.waitForTimeout(16); } await page.mouse.up(); await page.waitForTimeout(500); };
  const wrong = await page.evaluate(() => { const G = window.__game, g = G.g, t = G.tutorialTarget(); for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if ((r !== t.r || c !== t.c) && G.core.canPlace(g.board, g.hand[0], r, c)) return G.fingerFor(g.hand[0], r, c); return null; });
  if (wrong) await dragTo(s0.s, wrong); const m0 = (await look()).moves;
  await dragTo(s0.s, s0.f); await page.waitForTimeout(150); const a1 = await look();
  await page.waitForTimeout(700); const a2 = await look();
  const seenHand2 = [], t2 = Date.now(); while (Date.now() - t2 < 5200) { const x = await look(); seenHand2.push(x.hand ? x.hand.cyc : -1); await page.waitForTimeout(250); }
  const second = await page.evaluate(() => { const G = window.__game, b = G.PG.bestMove(G.g, 1); return b && { from: G.slotCenter(b.i), to: G.fingerFor(G.g.hand[b.i], b.r, b.c) }; });
  if (second) await dragTo(second.from, second.to); await page.waitForTimeout(400); const a3 = await look();
  ok(a.les === 'L01' && a.kind === 'tray' && m0 === 0 && a1.moves === 1 && !(a1.hand && a1.hand.id === 'L01') && a2.les === 'L02' && seenHand2.includes(0) && !seenHand2.includes(1) && seenHand2[seenHand2.length - 1] === -1 && a3.les === 'L02' && a3.edge && !a3.hand, 'T639 第 1 关：第一手手指从托盘第一块走到那 3 个空、放别处被弹回；做对以后手指不见；第二手手指只走一轮（' + [...new Set(seenHand2)].join(',') + '）；第三手没有手指、那个大格在亮');
  // T640 手指按毫秒走：每秒 30 帧和每秒 120 帧，手指一轮都是 2200 毫秒（±50）
  const per = await page.evaluate(() => { const G = window.__game, out = []; for (const fps of [30, 120]) { localStorage.removeItem('luoshu_run_v1'); G.reset(); G.skipCuts(); for (let i = 0; i < 90; i++) G.teachTick(1 / 30); const marks = []; let last = null, ms = 0; for (let i = 0; i < fps * 7; i++) { G.setDrawLog(true); G.teachTick(1 / fps); const h = G.drawLog.filter((e) => e.what === 'lesHand').pop(); G.setDrawLog(false); ms += 1000 / fps; if (h && last !== null && h.cyc !== last) marks.push(ms); if (h) last = h.cyc; } out.push(marks.length >= 2 ? marks[1] - marks[0] : -1); } return out; });
  ok(per.every((x) => Math.abs(x - 2200) <= 50), 'T640 把画面调成每秒 30 帧和每秒 120 帧：手指一轮都是 2200 毫秒（' + per.map((x) => Math.round(x)).join(' / ') + '）');
  // T642 一按就让开：手指、叼影子的宠物在演时按下屏幕，250 毫秒内两样都不在画图记录里；紧接着拖一块，放得下去
  await page.evaluate(() => { const G = window.__game; localStorage.removeItem('luoshu_run_v1'); G.reset(); G.skipCuts(); }); await page.waitForTimeout(1800);
  const h0 = await look(); await page.mouse.move(off.x + 30, off.y + 400); await page.mouse.down(); await page.waitForTimeout(260);
  const h1 = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return d.filter((e) => e.what === 'hand' || e.what === 'carry').length; }); await page.mouse.up();
  const s1 = await page.evaluate(() => { const G = window.__game, t = G.tutorialTarget(); return { s: G.slotCenter(0), f: G.fingerFor(G.g.hand[0], t.r, t.c) }; }); await dragTo(s1.s, s1.f); const h2 = await look();
  ok(h0.hand && h1 === 0 && h2.moves === 1, 'T642 手指在演时按下屏幕：250 毫秒内手指不在画图记录里；紧接着拖一块，放得下去（手数 ' + h2.moves + '）');
  // T643 试玩记录里每项有 teachShow_编号、teachOk_编号；解码工具认得，能算出遍数和隔了几秒
  const t43 = await page.evaluate(() => { const G = window.__game; G.T.flush(); return G.T._all().filter((e) => e[1] === 'b' && /^teach(Show|Ok)_/.test(e[2])).map((e) => e[2]); });
  const names = t43.map((x) => D.buttonName(x)), taught = await page.evaluate(() => window.__game.save.taught.L01);
  ok(t43.includes('teachShow_L01') && t43.includes('teachOk_L01') && names.every(Boolean) && taught && taught.shows >= 1 && taught.ok && taught.okAt >= taught.t0, 'T643 试玩记录里有 teachShow_L01、teachOk_L01，解码工具认得（' + names.slice(0, 2).join('、') + '）；存档里记着演了 ' + (taught && taught.shows) + ' 遍、隔了 ' + (taught ? ((taught.okAt - taught.t0) / 1000).toFixed(1) : '?') + ' 秒');
  ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
  await page.close(); await browser.close();
  const trig = {}, mural = {}, bad = [];
  const note = (lv, E, m) => { shows(E).forEach((id) => { trig[id] = trig[id] || lv; }); mural[lv] = (mural[lv] || []).concat(m); };
  // 第 1 关（新存档）：L01、L02
  { const E = boot({ seed: 3 }), { G, run } = E; for (let n = 0; n < 60 && G.mode !== 'play'; n++) { if (G.mode === 'show') G.skipShow(); else if (G.mode === 'cut') G.skipCuts(); run(5); } run(80); playUntil(E, () => G.lesOk('L02'), 8); note(1, E, []); E.restore(); }
  // 每一关照表摆：[关号 0 起, 带谁, 几级, 要触发的项, 额外]
  const CASES = [[1, 'tongque', 3, ['L03']], [2, 'tongque', 3, ['L04', 'L05'], { fresh: 1 }], [3, 'tongque', 3, ['L06']], [5, 'huli', 3, ['L08'], { fresh: 1, seen: { M12: 1 } }], [6, 'tongque', 3, ['L09']], [7, 'tongque', 3, ['L10'], { fresh: 1 }], [9, 'tongque', 4, ['L11']], [10, 'baozhu', 3, ['L12'], { fresh: 1 }], [11, 'baozhu', 3, ['L13'], { taught: { L12: { ok: 1 } } }], [12, 'tongque', 4, ['L14']], [12, 'modou', 3, ['L15'], { fresh: 1, seen: { M04: 1 } }], [16, 'tongque', 4, ['L16']], [17, 'lvgui', 3, ['L17'], { fresh: 1 }], [19, 'tongque', 6, ['L18']]];
  for (const [i, pet, lv, want, o] of CASES) {
    const { E, G, murals } = enter(i, Object.assign({ pet, lv }, o || {}));
    playUntil(E, () => want.every((id) => shows(E).includes(id)), 40);
    note(i + 1, E, murals); if (!want.every((id) => shows(E).includes(id))) bad.push((i + 1) + ' 关 ' + want.filter((id) => !shows(E).includes(id)).join('、') + ' 没出（' + shows(E).join(',') + '）');
    E.restore();
  }
  // 第 6 关关牌：换宠物（L07）
  { const E = boot({ seed: 8, store: { luoshu_save_v1: JSON.stringify(Object.assign({}, BASE, { petStage: 5, pets: { tongque: { lv: 3, exp: 0 }, huli: { lv: 1, exp: 0 } }, petOrder: ['tongque', 'huli'], activePet: 'tongque', petSeen: { tongque: true, huli: true }, switchTeach: { id: 'huli' } })) } }); const { G, run, tap, btn } = E; G.newPetLevel(5); run(60); const b1 = btn('cardPet_huli'); if (b1) tap(b1); run(40); const b2 = btn('cardPet_tongque'); if (b2) tap(b2); run(10); note(6, E, []); if (!oks(E).includes('L07')) bad.push('L07 两下点完没算做对'); E.restore(); }
  // 第一次堵死、还能救（L19）；同一关连输两次、能请帮手（L20）
  for (const [i, o, lid, mid] of [[3, {}, 'L19', 'M14'], [7, { pet: 'huli', owned: ['tongque'], loss: { 7: 2 }, seen: { M08: 1 } }, 'L20', 'M15']]) {
    const { E, G } = enter(i, Object.assign({ stage: lid === 'L19' ? i : 9 }, o)); const { run } = E; const ms = [];
    G.g.over = true; G.g.won = false; G.g.reason = 'stuck'; G.endGame(); for (let n = 0; n < 150; n++) { run(2); if (G.mode === 'show') { ms.push(G.TEACH.active.id); G.skipShow(); } }
    run(30); note(i + 1, E, []); if (!ms.includes(mid) || !shows(E).includes(lid)) bad.push(lid + '（' + ms.join(',') + ' / ' + shows(E).join(',') + '）'); E.restore();
  }
  const all = Array.from({ length: 20 }, (_, k) => 'L' + String(k + 1).padStart(2, '0')), miss = all.filter((id) => !trig[id]);
  const LV = { L01: 1, L02: 1, L03: 2, L04: 3, L05: 3, L06: 4, L07: 6, L09: 7, L10: 8, L11: 10, L13: 12, L14: 13, L16: 17, L18: 20 };
  const wrongLv = Object.keys(LV).filter((id) => trig[id] && trig[id] !== LV[id]);
  ok(!miss.length && !bad.length && !wrongLv.length, 'T637 20 项都触发得到，触发的关和第五节甲的表一致（技能第一次用的五项、救命、请帮手照条件触发）' + (miss.length ? '：没出 ' + miss.join('、') : '') + (bad.length ? '；' + bad.join('；') : '') + (wrongLv.length ? '；关不对 ' + wrongLv.map((id) => id + '@' + trig[id]).join('、') : ''));
  const many = Object.keys(mural).filter((lv) => new Set(mural[lv].filter((x) => /^M/.test(x))).size > 1);
  ok(!many.length, 'T638 上面这几遍里任何一关自动弹的壁画 ≤ 1 块' + (many.length ? '：' + many.map((lv) => lv + ' 关 ' + mural[lv].join('、')).join('；') : '（' + Object.keys(mural).filter((lv) => mural[lv].length).map((lv) => lv + ':' + mural[lv].join('')).join(' ') + '）'));
  // T641 五种技能第一次用：先宠物叼着影子、再手指；落点规则认；用过一次以后同一关、下一关都不再出
  const r41 = [];
  for (const [i, pet, lid] of [[2, 'tongque', 'L05'], [5, 'huli', 'L08'], [10, 'baozhu', 'L12'], [12, 'modou', 'L15'], [17, 'lvgui', 'L17']]) {
    const { E, G } = enter(i, { pet, lv: 3, fresh: 1, seen: { M04: 1, M12: 1 } }); const { run } = E; G.setDrawLog(true);
    playUntil(E, () => G.les && G.les.id === lid, 30); let carryAt = -1, handAt = -1, valid = false;
    if (G.les && G.les.id === lid) { valid = !!G.g.skillPlan(G.les.tg); for (let n = 0; n < 220; n++) { run(1); const d = G.drawLog; if (carryAt < 0 && d.some((e) => e.what === 'carry' && e.id === lid)) carryAt = n; if (handAt < 0 && d.some((e) => e.what === 'lesHand' && e.id === lid)) handAt = n; G.drawLog.length = 0; if (handAt >= 0) break; } }
    if (G.les && G.les.id === lid) useAt(E, G.les.tg); playUntil(E, () => G.lesOk(lid), 20); const after = shows(E).filter((x) => x === lid).length; G.setDrawLog(false);
    const okd = G.lesOk(lid); E.restore();
    const E2 = enter(i + 1 < 20 ? i + 1 : i, { pet, lv: 3, fresh: 1, taught: { [lid]: { ok: 1 } }, seen: { M04: 1, M12: 1, M05: 1, M07: 1 } }); playUntil(E2.E, () => !!E2.G.g.hand[3], 25); E2.E.run(100); const again = shows(E2.E).includes(lid); E2.E.restore();
    r41.push({ lid, carryAt, handAt, valid, okd, after, again });
  }
  const bad41 = r41.filter((x) => !(x.carryAt >= 0 && x.handAt > x.carryAt && x.valid && x.okd && x.after === 1 && !x.again));
  ok(!bad41.length, 'T641 L05、L08、L12、L15、L17：环第一次满 → 画图记录里先有宠物叼着影子、再有手指；手指的落点规则认；用过一次以后同一关、下一关都不再出' + (bad41.length ? '：' + bad41.map((x) => JSON.stringify(x)).join('；') : ''));
  // T644 重打不教：过了第 8 关以后重进第 4、8 关
  const r44 = [];
  for (const i of [3, 7]) { const { E, G, murals } = enter(i, { stage: 8, lv: 4 }); E.run(60); r44.push({ i, murals: murals.length, les: G.les && G.les.kind !== 'none' ? G.les.id : null, open: G.g._openTried, act: E.events().some((e) => e[1] === 'A') }); E.restore(); }
  ok(r44.every((x) => !x.murals && !x.les && x.open && x.act), 'T644 过了第 8 关以后重进第 4、8 关：不弹壁画、不出手指；开局先演照演（' + JSON.stringify(r44) + '）');
  // T645 冲锋关只带第一块
  { const { E, G } = enter(6, {}); const first = G.les && G.les.id === 'L09' && G.les.kind === 'tray', tg = first && G.les.tg, can = tg && G.core.canPlace(G.g.board, G.g.hand[tg.i], tg.r, tg.c); playStep(E, 1); E.run(40); let more = false; for (let k = 0; k < 4 && !G.g.over; k++) { playStep(E, 1); E.run(20); if (G.les && G.les.id === 'L09') more = true; } ok(first && can && !more && G.lesOk('L09'), 'T645 第 7 关：第一轮手指指向一个塞得进的空；塞了一块以后整关不再有手指'); E.restore(); }
  process.exit(done() ? 1 : 0);
})();
