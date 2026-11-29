// 段 4（第四节 T419）：画一帧够快——第 20 关机器人连打 40 手、特效全开，每帧画图用时的第 95 百分位 ≤ 8 毫秒（电脑上）；同屏碎片数 ≤ 120
const path = require('path');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
const url = 'file://' + path.join(__dirname, '..', 'preview.html');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(url); await page.waitForTimeout(300);
  await page.evaluate(() => { const G = window.__game; G.setSave({ petTutDone: true, tutorialDone: true, petStage: 20, introSeen: { boss2: true, sticky: true, dirt: true, moss: true }, pets: { baozhu: { lv: 4, exp: 0 } }, petOrder: ['baozhu'], activePet: 'baozhu' }); G.newPetLevel(19); G.skipCuts(); G.CUT.clear(); G.mode = 'play'; });
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.__game.setFrameTimes(true));
  let n = 0;
  for (; n < 40; n++) {
    const mv = await page.evaluate(() => { const G = window.__game, g = G.g; if (g.over) { g.over = false; g.won = false; } let b = G.PG.bestMove(g, 1); if (!b) { g.revive && g.revive(); b = G.PG.bestMove(g, 1); } return b && { from: G.slotCenter(b.i), to: G.fingerFor(g.hand[b.i], b.r, b.c) }; });
    if (!mv) break;
    await page.mouse.move(mv.from.x, mv.from.y); await page.mouse.down(); for (let k = 1; k <= 3; k++) await page.mouse.move(mv.from.x + (mv.to.x - mv.from.x) * k / 3, mv.from.y + (mv.to.y - mv.from.y) * k / 3); await page.mouse.up();
    await page.waitForTimeout(180);
  }
  await page.waitForTimeout(800);
  const r = await page.evaluate(() => { const t = window.__game.frameTimes.slice(), ms = t.map((x) => x.ms).sort((a, b) => a - b); return { n: ms.length, p95: ms[Math.floor(ms.length * 0.95)], p50: ms[Math.floor(ms.length * 0.5)], fx: Math.max(...t.map((x) => x.fx)) }; });
  ok(r.p95 <= 8, 'T419 第 20 关打了 ' + n + ' 手（' + r.n + ' 帧）：每帧画图第 95 百分位 ' + r.p95.toFixed(2) + ' 毫秒（≤ 8；中位 ' + r.p50.toFixed(2) + '）');
  ok(r.fx <= 120, 'T419 同屏碎片最多 ' + r.fx + ' 个（≤ 120）');
  ok(!errs.length, '不报错' + (errs.length ? '：' + errs.slice(0, 2).join(' | ') : ''));
  console.log(pass + ' 项通过，' + fail + ' 项没过');
  await browser.close(); process.exit(fail ? 1 : 0);
})();
