// 段 5 第 12 步：T547 一帧够快——关牌飞的那 0.5 秒、5 只宠物的园子、结算 10 颗丹一起飞：每帧画图用时第 95 百分位 ≤ 8 毫秒（电脑上）
const L5 = require('./seg5_lib.js');
const { ok, done } = L5.counter();
const p95 = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length * 0.95)] : 99; };
(async () => {
  const browser = await L5.launch();
  const page = await L5.open(browser, 390, 844);
  const res = [];
  for (const [nm, st, wait] of [
    ['关牌飞成（5 次）', ['', L5.SAVE({ petStage: 11, slots: L5.slots(11), pets: L5.P5, petOrder: Object.keys(L5.P5) }), '(G) => { G.openCamp(); }'], 0],
    ['5 只宠物的园子', L5.STATES.find((s) => s[0] === '宠物园_5只'), 2500],
    ['结算头目关 10 颗丹', L5.STATES.find((s) => s[0] === '结算_赢头目第一次拿满'), 4000],
  ]) {
    await L5.setState(page, st, 300);
    await page.evaluate(() => window.__game.setFrameTimes(true));
    if (nm.startsWith('关牌')) for (let n = 0; n < 5; n++) { await page.evaluate(() => { const G = window.__game; G.openCamp(); G.openCard(11, G.LY.peek('camp.strip'), 'camp'); }); await page.waitForTimeout(600); await page.evaluate(() => window.__game.closeCard()); await page.waitForTimeout(400); }
    else await page.waitForTimeout(wait);
    const t = await page.evaluate(() => { const G = window.__game, a = G.frameTimes.map((x) => x.ms); G.setFrameTimes(false); return a; });
    res.push([nm, p95(t), t.length]);
  }
  ok(res.every((r) => r[1] <= 8 && r[2] > 30), 'T547 每帧画图第 95 百分位：' + res.map((r) => r[0] + ' ' + r[1].toFixed(2) + ' 毫秒（' + r[2] + ' 帧）').join('；') + '（线 ≤ 8）');
  ok(!page.errs.length, '没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
  await browser.close();
  process.exit(done() ? 1 : 0);
})();
