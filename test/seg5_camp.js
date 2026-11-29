// 段 5 第 6 步：宠物园排版（细设计三-4，第四节 T526、T527、T529、T533）
// T526 宠物园的丹数是计数器、不压胶囊（R-174）：画的是计数器零件；三种尺寸 × 4 种胶囊位置，和胶囊的距离 ≥ 6
// T527 气泡：丹够，按钮亮、点了升级；丹不够，按钮灰、点了丹数不变、等级不变；按钮上的数 = 升这一级要的丹
// T529 预告条 = 关牌前两行：20 关，预告条上的任务数、每拨几只，和这一关关牌上的一样
// T533 园子里的东西不出园子：5 只宠物放一阵（每半秒看一次），宠物、等级珠、头顶的丹、气泡都在园子的框里
const L5 = require('./seg5_lib.js');
const LVI = require('../js/levelinfo.js'), PLV = require('../js/petlevels.js');
const { ok, done } = L5.counter();
const inR = (a, r, e) => a.x >= r.x - (e || 1) && a.y >= r.y - (e || 1) && a.x + a.w <= r.x + r.w + (e || 1) && a.y + a.h <= r.y + r.h + (e || 1);
(async () => {
  const browser = await L5.launch();
  // T526
  const bad26 = [];
  for (const [w, h] of L5.VPS) for (const [cn, cf] of L5.CAP_VARIANTS) {
    const page = await L5.open(browser, w, h, cn === '表里' ? null : cf);
    await L5.setState(page, L5.STATES.find((s) => s[0] === '宠物园_5只'), 600);
    const r = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { bag: d.find((e) => e.what === 'counter' && e.id === 'bag'), texts: d.filter((e) => e.what === 'text').map((e) => e.s), cap: G.LY.capsule() }; });
    if (!r.bag) bad26.push(w + '×' + h + cn + ' 没画丹袋计数器');
    else { const c = r.cap, dx = Math.max(c.left - (r.bag.x + r.bag.w), r.bag.x - c.right, 0), dy = Math.max(c.top - (r.bag.y + r.bag.h), r.bag.y - c.bottom, 0); if (Math.max(dx, dy) < 6) bad26.push(w + '×' + h + ' 胶囊' + cn + ' 离胶囊 ' + Math.max(dx, dy).toFixed(1)); }
    if (r.texts.some((s) => /×/.test(s))) bad26.push(w + '×' + h + ' 还有「×」');
    await page.close();
  }
  ok(!bad26.length, 'T526 宠物园的丹数是丹袋计数器，三种尺寸 × 4 种胶囊位置离胶囊都 ≥ 6、没有「×」' + (bad26.length ? '：' + bad26.join('；') : ''));
  const page = await L5.open(browser, 390, 844), tag = '390×844';
  // T527 丹够
  await L5.setState(page, ['', L5.SAVE({ dan: 40, pets: { tongque: { lv: 2, exp: 0 }, baozhu: { lv: 3, exp: 0 } } }), '(G) => { G.openCamp(); G.campSelect("tongque"); }'], 600);
  const a0 = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { lv: G.save.pets.tongque.lv, dan: G.save.dan, cost: G.danToLevel('tongque'), shown: (d.find((e) => e.what === 'counter' && e.id === 'cost') || {}).n, btn: !!G.buttons().find((b) => b.id === 'feedG') }; });
  await L5.click(page, 'feedG'); await page.waitForTimeout(400);
  const a1 = await page.evaluate(() => ({ lv: window.__game.save.pets.tongque ? window.__game.save.pets.tongque.lv : -1, dan: window.__game.save.dan }));
  ok(a0.btn && a0.shown === a0.cost && a1.lv === a0.lv + 1 && a1.dan === a0.dan - a0.cost, tag + ' T527 丹够：按钮上的数 = 升这一级要的丹（' + a0.shown + '），点了升一级（' + a0.lv + ' → ' + a1.lv + '）、丹少 ' + a0.cost);
  await page.waitForTimeout(3000); // 等升级小场面演完（演的时候点别处只会跳到最后）
  // 丹不够
  await L5.setState(page, L5.STATES.find((s) => s[0] === '宠物园_气泡丹不够'), 600);
  const b0 = await page.evaluate(() => ({ lv: window.__game.save.pets.tongque.lv, dan: window.__game.save.dan }));
  await L5.click(page, 'feedG'); await page.waitForTimeout(300);
  const b1 = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { lv: G.save.pets.tongque.lv, dan: G.save.dan, sel: G.gardenSel, snd: G.soundLog().slice(-12) }; });
  ok(b1.lv === b0.lv && b1.dan === b0.dan && b1.sel === 'tongque' && b1.snd.includes('deny'), tag + ' T527 丹不够：按钮是灰的，点了只抖一下，丹数、等级都不变' + JSON.stringify([b0, b1]));
  // T529 预告条 = 关牌前两行
  const bad29 = [];
  for (let i = 0; i < 20; i++) {
    await page.evaluate(([sv]) => { const G = window.__game; G.setSave(JSON.parse(sv)); G.fixSave(); G.openCamp(); }, [JSON.stringify(L5.SAVE({ petStage: i, slots: L5.slots(i) }))]);
    await page.waitForTimeout(80);
    const s = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { strip: d.find((e) => e.what === 'brief' && e.kind === 'strip'), task: d.find((e) => e.what === 'counter' && e.id === 'strip_task') }; });
    const info = LVI.levelInfo(PLV[i]), want = info.waves.map((wv) => wv.reduce((a, e) => a + e.n, 0));
    if (!s.strip || s.strip.i !== i || JSON.stringify(s.strip.waves) !== JSON.stringify(want) || !s.task || s.task.n !== info.task.n) bad29.push('第 ' + (i + 1) + ' 关：' + JSON.stringify(s));
  }
  ok(!bad29.length, tag + ' T529 20 关的预告条：任务数、每拨几只和这一关关牌上的一样（同一个 levelinfo）' + (bad29.length ? '：' + bad29.slice(0, 3).join('；') : ''));
  // T533 5 只宠物放一阵
  await L5.setState(page, L5.STATES.find((s) => s[0] === '宠物园_5只'), 300);
  const bad33 = [];
  for (let n = 0; n < 20; n++) {
    if (n === 10) await page.evaluate(() => window.__game.campSelect('lvgui'));
    await page.waitForTimeout(500);
    const s = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { F: G.LY.used['camp.field'], B: G.LY.used['camp.bubble'], d: d.filter((e) => ['pet', 'pips', 'dan'].includes(e.what) && !e.fly) }; });
    s.d.forEach((e) => { if (!inR(e, s.F, 2)) bad33.push(e.what + ' @' + Math.round(e.x) + ',' + Math.round(e.y)); });
    if (s.B && !inR(s.B, s.F, 0.5)) bad33.push('气泡出园子');
  }
  ok(!bad33.length, tag + ' T533 5 只宠物放 10 秒（中间点开一个气泡）：宠物、等级珠、头顶的丹、气泡都在园子里' + (bad33.length ? '：' + [...new Set(bad33)].slice(0, 5).join('；') : ''));
  ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
  await page.close(); await browser.close();
  process.exit(done() ? 1 : 0);
})();
