// 段 6 第 5 步：宠物技能壁画 K01–K15；点宠物弹（细设计第五节丙、第四节第 5 步，第六节 T627–T630；R-086）
// T627 15 个样子各一块 / T628 三个地方点宠物 / T629 点宠物重演刚教的 / T630 冲锋关开打后点宠物不弹
const S6 = require('./seg6_lib.js');
const { ok, done } = S6.counter();
(async () => {
  const { REEL, REELS } = S6.nodeReels();
  const ids = Array.from({ length: 15 }, (_, i) => 'K' + String(i + 1).padStart(2, '0'));
  const bad = [];
  ids.forEach((id) => { const c = REELS.byId(id); if (!c || c.panes.length !== 3) { bad.push(id + ' 不是三格'); return; } const [p1, p2, p3] = c.panes, inP = (b, p) => b.at >= p[0] && b.at < p[1];
    if (!c.beats.some((b) => inP(b, p1) && b.do === 'ring.full')) bad.push(id + ' 第一格没有环满、技能块冒出');
    if (!c.beats.some((b) => inP(b, p2) && b.do === 'hand.drag' && b.carry === 'skill')) bad.push(id + ' 第二格没有手指拖技能块');
    const act = c.beats.filter((b) => (inP(b, p3) || inP(b, p2)) && (b.do === 'skill.use' || (b.do === 'piece.drop' && b.wide)));
    if (!act.length) bad.push(id + ' 没有这种本事的动作'); });
  ok(!bad.length, 'T627 K01–K15 十五个样子：三格；第一格有「环满 + 技能块冒出」、第二格有手指拖技能块、后面有这种本事的那个动作' + (bad.length ? '：' + bad.join('；') : ''));
  const browser = await S6.launch();
  const page = await S6.open(browser, 390, 844), tag = '390×844';
  const off = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const act = () => page.evaluate(() => { const G = window.__game, a = G.TEACH.active; return { mode: G.mode, id: a && a.id, lock: a && a.lock, pet: a && a.params && a.params.pet }; });
  const clickAt = async (x, y) => { await page.mouse.click(off.x + x, off.y + y); await page.waitForTimeout(250); };
  // T628 关里：点环里的宠物（这一关没在教）→ 它现在样子的 K
  const res = [];
  for (const [pet, lv, want] of [['tongque', 3, 'K01'], ['jinchique', 6, 'K06'], ['huli', 2, 'K02'], ['dilong', 10, 'K12'], ['canjian', 7, 'K09']]) {
    await S6.setState(page, ['', S6.SAVE({ pets: { [pet]: { lv, exp: 0 } }, petOrder: [pet], activePet: pet }), '(G) => { G.newPetLevel(13); G.skipCuts(); G.mode = "play"; }'], 1200);
    const rc = await page.evaluate(() => window.__game.rects().ring); await clickAt(rc.x, rc.y); const a = await act(); res.push(pet + '→' + a.id); if (a.id !== want || a.lock) bad.push(pet + ' 弹了 ' + a.id);
    await clickAt(20, 120);
  }
  // 点环圈（不是宠物）→ M11
  const rc = await page.evaluate(() => window.__game.rects().ring); await clickAt(rc.x + rc.r * 0.85, rc.y); const ringA = await act(); await clickAt(20, 120);
  ok(!bad.length && ringA.id === 'M11', 'T628 关里点环里的宠物（这一关没在教）→ 它现在这个样子的技能壁画，不锁（' + res.join('、') + '）；点环圈 → M11（' + ringA.id + '）');
  // 关牌：点已选中的那只 → K；点没选中的 → 只是选它
  await S6.setState(page, ['', S6.SAVE(), '(G) => { G.newPetLevel(11); G.CUT.clear(); G.cardSettle(); }'], 1200);
  const sel = await page.evaluate(() => window.__game.g.team[0].id);
  const cardBtn = async (id) => (await S6.snap(page)).buttons.find((b) => b.id === 'cardPet_' + id);
  let b = await cardBtn(sel); await clickAt(b.x + b.w / 2, b.y + b.h / 2); const c1 = await act(); await clickAt(20, 120); await page.evaluate(() => window.__game.skipShow());
  const other = await page.evaluate(() => window.__game.save.petOrder.find((x) => x !== window.__game.g.team[0].id));
  b = await cardBtn(other); await clickAt(b.x + b.w / 2, b.y + b.h / 2); await page.waitForTimeout(200); const c2 = await act(); const nowSel = await page.evaluate(() => window.__game.g.team[0].id);
  ok(c1.id === 'K01' && c1.lock === false && c2.mode === 'start' && !c2.id && nowSel === other, 'T628 关牌：点已选中的那只（' + sel + '）→ ' + c1.id + '；点没选中的那只 → 只是选它（出战换成 ' + nowSel + '，没弹东西）');
  // 宠物园：气泡开着再点它 → K
  await S6.setState(page, ['', S6.SAVE({ dan: 0 }), '(G) => { G.openCamp(); }'], 1000);
  const gp = (await S6.snap(page)).buttons.find((x) => x.id === 'gpet_tongque'); await clickAt(gp.x + gp.w / 2, gp.y + gp.h / 2); const k1 = await act(); const bub = await page.evaluate(() => window.__game.gardenSel);
  const gp2 = (await S6.snap(page)).buttons.find((x) => x.id === 'gpet_tongque'); await clickAt(gp2.x + gp2.w / 2, gp2.y + gp2.h / 2); const k2 = await act();
  ok(!k1.id && bub === 'tongque' && k2.id === 'K01', 'T628 宠物园：点一下开气泡（不弹），气泡开着再点它 → ' + k2.id);
  await clickAt(20, 120);
  // T629 第 4 关刚看完 M03、还没堵住过：点宠物弹 M03；堵住一次以后再点，弹的是 K
  await page.evaluate(() => { const G = window.__game; G.reset(); G.skipCuts(); G.setSave({ seenVer: 1, petTutDone: true, tutorialDone: true, gardenTaught: true, petStage: 3, pets: { tongque: { lv: 3, exp: 0 } }, petOrder: ['tongque'], activePet: 'tongque', petSeen: { tongque: true }, cutSeen: { chapter0: true } }); G.newPetLevel(3); G.cardSettle(); });
  await page.waitForTimeout(200); await S6.click(page, 'startGo'); for (let w = 0; w < 30; w++) { await page.waitForTimeout(100); if ((await act()).id) break; }
  const m0 = await act(); await page.evaluate(() => window.__game.skipShow()); await page.waitForTimeout(800);
  const rc2 = await page.evaluate(() => window.__game.rects().ring); await clickAt(rc2.x, rc2.y); const t1 = await act(); await clickAt(20, 120);
  await page.evaluate(() => window.__game.lessonOk('L06')); await page.waitForTimeout(100);
  await clickAt(rc2.x, rc2.y); const t2 = await act(); await clickAt(20, 120);
  ok(m0.id === 'M03' && t1.id === 'M03' && t1.lock === false && t2.id === 'K01', 'T629 第 4 关刚看完 M03、还没堵住过：点宠物弹的是 ' + t1.id + '；堵住一次以后再点，弹的是 ' + t2.id);
  // T630 冲锋关表在走时点宠物：页面不变，表没停
  await S6.setState(page, ['', S6.SAVE(), '(G) => { G.newPetLevel(6); G.skipCuts(); G.mode = "play"; G.g.rushT0 = Date.now() - 2000; }'], 800);
  const s0 = await page.evaluate(() => window.__game.g.rushT0); const rc3 = await page.evaluate(() => window.__game.rects().ring); await clickAt(rc3.x, rc3.y); const r30 = await act(); const s1 = await page.evaluate(() => window.__game.g.rushT0);
  ok(r30.mode === 'play' && !r30.id && s0 === s1, 'T630 冲锋关表在走时点宠物：页面不变（' + r30.mode + '），表没停');
  ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
  await page.close(); await browser.close();
  process.exit(done() ? 1 : 0);
})();
