// 段 6 第 10 步：局外教学 8 项 + 新宠物出场（细设计第五节甲局外、戊，第四节第 10 步，第六节 T658–T663；R-088 局外、R-097）
// T658 出场五步 / T659 顺序照第 145 条 / T660 中途关掉会补演 / T661 三处手指各只出一次 / T662 新手全流程（newplayer 测试） / T663 第 2 关以后两段不抢
const S6 = require('./seg6_lib.js');
const { ok, done } = S6.counter();
const { boot } = require('./wx-env.js');
(async () => {
  const { REELS } = S6.nodeReels();
  const E0 = REELS.byId('E'), at = (d, k) => (E0.beats.find((b) => b.do === d && (!k || k(b))) || {}).at;
  const steps = [at('prop.tint', (b) => b.id === 'glow'), at('prop.move', (b) => b.id === 'sil' && b.y !== undefined), at('prop.add', (b) => b.id === 'halo'), at('flash'), at('prop.move', (b) => b.reveal === 1), at('prop.move', (b) => b.pk === 1)];
  ok(E0.lock && E0.len === 2800 && steps.join() === '0,300,1000,1500,1700,2300', 'T658 出场六步照旧、按段 7 C（全量设计第 292 条）压短：黑处 0、剪影出来 300、剪影定住 1000、一闪 1500、现身 1700、亮相 2300，共 2800 毫秒、第一次锁着（' + steps.join('、') + '）');
  const browser = await S6.launch();
  const page = await S6.open(browser, 390, 844), tag = '390×844';
  const off = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const act = () => page.evaluate(() => { const G = window.__game, a = G.TEACH.active; return { mode: G.mode, id: a && a.id, lock: a && a.lock, t: a ? a.r.t : -1, ok: G.buttons().some((b) => b.id === 'introOk'), pet: a && a.params && a.params.pet }; });
  // T658：五只各一遍。段 7 C 起出场和技能壁画合成一段：出场演完不出 ▶、直接接它技能壁画的第三格（锁着），合起来约 5 秒，期间点 20 下不动；演完才出 ▶
  const r58 = [];
  for (const [pet, K] of [['tongque', 'K01'], ['huli', 'K02'], ['baozhu', 'K03'], ['modou', 'K04'], ['lvgui', 'K05']]) {
    await S6.setState(page, ['', S6.SAVE({ pets: { [pet]: { lv: 1, exp: 0 } }, petOrder: [pet], activePet: pet }), '(G) => { G.openCamp(); G.save.seen = {}; G.playEntrance("' + pet + '"); }'], 200);
    const t0 = Date.now(); let still = true, okE = false, k = null; const seenIds = [];
    for (let i = 0; i < 20; i++) { await page.mouse.click(off.x + 30 + (i % 5) * 80, off.y + 150 + Math.floor(i / 5) * 150); await page.waitForTimeout(190); const a = await act(); if (seenIds[seenIds.length - 1] !== a.id) seenIds.push(a.id); if (a.id === 'E' && a.ok) okE = true; if (a.id !== 'E' && a.id !== K) still = false; if (a.id === K && !k) k = a; }
    for (let w = 0; w < 40 && !(await act()).ok; w++) await page.waitForTimeout(100);
    const kEnd = await act(), ms = Date.now() - t0, kFrom = (await page.evaluate((K) => window.__game.REELS.byId(K).panes[2][0], K));
    r58.push({ pet, still, okE, seq: seenIds.join('>'), k: (k || {}).id, lock: (k || {}).lock, kt: k ? k.t : -1, kFrom, end: kEnd.id === K && kEnd.ok, ms }); await page.evaluate(() => window.__game.skipShow());
  }
  ok(r58.every((x) => x.still && !x.okE && x.seq === 'E>' + x.k && x.k === ({ tongque: 'K01', huli: 'K02', baozhu: 'K03', modou: 'K04', lvgui: 'K05' })[x.pet] && x.lock && x.kt >= x.kFrom - 1 && x.end && x.ms <= 7500), 'T658 五只各一遍：出场演完不出 ▶、直接接技能壁画第三格（锁着），合起来点 20 下不动；演完才出 ▶（' + r58.map((x) => x.pet + ' ' + x.seq + ' ' + (x.ms / 1000).toFixed(1) + ' 秒').join('、') + '）');
  // T659 第 5、10、13、17 关第一次过：结算 →（第 10 关多一幅章末壁画）→ 出场 → 技能壁画 → 宠物园；下一关关牌上手指先指新的那只
  const r59 = [];
  for (const [i, gift] of [[4, 'huli'], [9, 'baozhu'], [12, 'modou'], [16, 'lvgui']]) {
    const own = { 4: ['tongque'], 9: ['tongque', 'huli'], 12: ['tongque', 'huli', 'baozhu'], 16: ['tongque', 'huli', 'baozhu', 'modou'] }[i], pets = {}; own.forEach((p) => { pets[p] = { lv: 3, exp: 0 }; });
    await S6.setState(page, ['', S6.SAVE({ petStage: i, pets, petOrder: own.slice(), activePet: 'tongque', slots: S6.slots(i), seen: {} }), '(G) => { G.save.seen = { M04: 1, M05: 1, M06: 1, M08: 1, M09: 1 }; G.demoWin(' + i + '); }'], 2800);
    const seq = ['over']; await S6.click(page, 'tocamp');
    for (let w = 0; w < 200; w++) { await page.waitForTimeout(150); const s = await page.evaluate(() => { const G = window.__game, a = G.TEACH.active; return G.mode === 'cut' ? 'cut' : G.mode === 'show' ? (a ? a.id : 'show') : G.mode; }); if (s !== seq[seq.length - 1]) seq.push(s); if (s === 'cut') await page.evaluate(() => window.__game.skipCuts()); if (/^(E|K|S)/.test(s) && (await S6.snap(page)).buttons.some((b) => b.id === 'introOk')) await S6.click(page, 'introOk'); else if (/^S0[1-3]/.test(s) && (await S6.snap(page)).buttons.some((b) => b.id === 'showTap')) await S6.click(page, 'showTap'); /* 段 7 C：S01–S03 不锁，点一下就关 */ if (s === 'camp' && seq.length > 3) break; }
    const card = await page.evaluate(async () => { const G = window.__game; G.mode = 'map'; G.openCard(Math.min(G.save.petStage, 19), null, 'map'); G.cardSettle(); await new Promise((r) => setTimeout(r, 300)); G.setDrawLog(true); G.redraw(); const d = G.drawLog.filter((e) => e.what === 'hand'); G.setDrawLog(false); const tch = G.save.switchTeach; const b = tch && G.buttons().find((x) => x.id === 'cardPet_' + tch.id); return { tch: tch && tch.id, near: !!(b && d.some((h) => h.x + 12 >= b.x && h.x <= b.x + b.w)) }; });
    r59.push({ i: i + 1, seq: seq.join('→'), card });
  }
  const want59 = (i, gift) => (i === 10 ? ['over', 'cut', 'E', 'K0'] : ['over', 'E', 'K0']);
  ok(r59.every((x) => /^over→(cut→|S0\d→)?(camp→)?E→K0\d→camp/.test(x.seq) && (x.i !== 10 || /cut|S03/.test(x.seq)) && x.card.near), 'T659 第 5、10、13、17 关第一次过：结算 →（第 10 关多一幅章末壁画）→ 出场 → 技能壁画 → 宠物园；下一关关牌上手指先指新的那只（' + r59.map((x) => x.i + '关 ' + x.seq + (x.card.near ? '' : ' 关牌手指不对')).join('；') + '）');
  // T661 三处手指各只出一次（O02、O05、O06）：第一次用空的教学记录；照做以后把那份记录原样带进下一次（setState 会整份换存档）
  const has = async (what) => page.evaluate((w) => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return d.some((e) => e.what === w); }, what);
  const taughtNow = () => page.evaluate(() => JSON.stringify(window.__game.save.taught || {}));
  await S6.setState(page, ['', S6.SAVE({ petStage: 3, slots: S6.slots(3), dan: 40, taught: {} }), '(G) => { G.save.taught = {}; G.demoWin(3); }'], 2600);
  const o2a = await has('hand'); await S6.click(page, 'tocamp'); await page.waitForTimeout(300); const t2 = JSON.parse(await taughtNow());
  await S6.setState(page, ['', S6.SAVE({ petStage: 4, slots: S6.slots(4), dan: 40, taught: t2 }), '(G) => { G.demoWin(4); }'], 2600); const o2b = await has('hand');
  await S6.setState(page, ['', S6.SAVE({ petStage: 7, taught: {} }), '(G) => { G.newPetLevel(7); G.CUT.clear(); G.cardSettle(); }'], 700); const o5a = await has('o05Line'); await page.waitForTimeout(1500); const t5 = JSON.parse(await taughtNow());
  await S6.setState(page, ['', S6.SAVE({ petStage: 7, taught: t5 }), '(G) => { G.newPetLevel(7); G.CUT.clear(); G.cardSettle(); }'], 700); const o5b = await has('o05Line');
  await S6.setState(page, ['', S6.SAVE({ petStage: 5, slots: S6.slots(5), danDay: {}, taught: {} }), '(G) => { G.resetMap(); G.mode = "map"; }'], 500); const o6a = await has('hand');
  const cellB = (await S6.snap(page)).buttons.find((b) => b.id === 'cell1'); if (cellB) await S6.click(page, 'cell1'); await page.waitForTimeout(400); const t6 = JSON.parse(await taughtNow());
  await S6.setState(page, ['', S6.SAVE({ petStage: 5, slots: S6.slots(5), taught: t6 }), '(G) => { G.resetMap(); G.mode = "map"; }'], 500); const o6b = await has('hand');
  const tg = { O02: t2.O02, O05: t5.O05, O06: t6.O06 };
  ok(o2a && !o2b && o5a && !o5b && o6a && !o6b && tg.O02 && tg.O02.ok && tg.O05 && tg.O05.ok && tg.O06 && tg.O06.ok, 'T661 O02（结算页手指点回宠物园）、O05（第 8 关关牌那条亮线）、O06（章页手指点能重打拿丹的那格）：第一次出现，照做以后同样的情况不再出（' + [o2a, o2b, o5a, o5b, o6a, o6b].join('/') + '）');
  // T663 第 2 关过完：出场 → 技能壁画 → 宠物园 → 段 5 那五步引导，顺序固定，任何时刻屏幕上只有一段在演
  await page.evaluate(() => { const G = window.__game; localStorage.removeItem('luoshu_run_v1'); G.reset(); G.skipCuts(); G.setSave({ seenVer: 1, petTutDone: true, tutorialDone: true, petStage: 1, slots: { 0: { s: 3, got: 4 } }, dan: 4, seen: { M02: 1 } }); G.demoWin(1); });
  await page.waitForTimeout(2800); await S6.click(page, 'tocamp');
  const seq3 = [], both = []; for (let w = 0; w < 100; w++) { await page.waitForTimeout(120); const s = await page.evaluate(() => { const G = window.__game, a = G.TEACH.active; return { k: a ? a.id : G.guide ? 'guide:' + G.guide.step : G.mode, both: !!(a && G.guide) }; }); if (s.both) both.push(w); if (s.k !== seq3[seq3.length - 1]) seq3.push(s.k); if (/^guide/.test(s.k)) break; if (s.k === 'E' || s.k === 'K01') { const okB = await page.evaluate(() => window.__game.buttons().some((b) => b.id === 'introOk')); if (okB) await S6.click(page, 'introOk'); } }
  ok(seq3.indexOf('E') >= 0 && seq3.indexOf('K01') > seq3.indexOf('E') && seq3.some((x) => /^guide/.test(x)) && !both.length, 'T663 第 2 关过完：' + seq3.join(' → ') + '；任何时刻屏幕上只有一段在演');
  ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
  await page.close(); await browser.close();
  // T660 中途关掉会补演（模拟微信）
  const SAVE = JSON.stringify({ ch1new: 1, econ: 2, seenVer: 1, seen: {}, petTutDone: true, tutorialDone: true, gardenTaught: true, petStage: 5, pets: { tongque: { lv: 3, exp: 0 }, huli: { lv: 1, exp: 0 } }, petOrder: ['tongque', 'huli'], activePet: 'tongque', petSeen: { tongque: true, huli: false }, cutSeen: { chapter0: true } });
  const E = boot({ seed: 4, store: { luoshu_save_v1: SAVE } }); E.G.mode = 'map'; E.run(10); const a1 = E.G.TEACH.active && E.G.TEACH.active.id; E.run(125); const t1 = E.G.TEACH.active ? E.G.TEACH.active.r.t : -1; const st = Object.assign({}, E.store); E.restore();
  const E2 = boot({ seed: 5, store: st }); const seen0 = E2.G.save.petSeen.huli; E2.G.mode = 'map'; E2.run(10); const a2 = E2.G.TEACH.active && E2.G.TEACH.active.id; E2.G.skipShow(); E2.run(5); const seen1 = E2.G.save.petSeen.huli; E2.restore();
  ok(a1 === 'E' && t1 >= 1800 && seen0 === false && a2 === 'E' && seen1 === true, 'T660 出场演到第 ' + Math.round(t1) + ' 毫秒时重开游戏：进章页补演一遍（' + a2 + '），演完才记成看过（' + seen0 + ' → ' + seen1 + '）');
  process.exit(done() ? 1 : 0);
})();
