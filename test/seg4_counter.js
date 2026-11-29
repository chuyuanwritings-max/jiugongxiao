// 段 4 第 6 步（细设计第三节第 3 项、第四节 T409）：数一变就有东西撞——计数器每次变数之前 700 毫秒内都有一次「撞上」，没有不撞就变的数；
// 打完一段，画面上的数和规则层的数对得上。第 3 关（抓墨怪）、第 10 关（头目）、第 7 关（冲锋关还剩几块）各打一段。测的是 preview.html
const path = require('path');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
const url = 'file://' + path.join(__dirname, '..', 'preview.html');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
const SAVE = { petTutDone: true, tutorialDone: true, petStage: 20, introSeen: { catch: true, pet: true, crawl: true, metal: true, rush: true, moss: true, boss: true, baozhu: true, dirt: true, sticky: true, boss2: true }, pets: { tongque: { lv: 4, exp: 0 } }, petOrder: ['tongque'], activePet: 'tongque' };
(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(url); await page.waitForTimeout(300);
  for (const [li, key, moves] of [[2, 'monster', 30], [9, 'boss', 30], [6, 'lines', 14]]) {
    await page.evaluate(([s, li]) => { const G = window.__game; G.setSave(JSON.parse(s)); G.newPetLevel(li); G.skipCuts(); G.CUT.clear(); G.mode = 'play'; G.setDrawLog(true); }, [JSON.stringify(SAVE), li]);
    await page.waitForTimeout(1500);
    let n = 0;
    for (; n < moves; n++) {
      const mv = await page.evaluate(() => { const G = window.__game, g = G.g; if (g.over) return null; if (g.rush) { for (let i = 0; i < 3; i++) { const at = g.hand[i] && g.rushGap[i]; if (at && g.rushOK(i, at.r, at.c)) return { from: G.slotCenter(i), to: G.fingerFor(g.hand[i], at.r, at.c) }; } return null; } const b = G.PG.bestMove(g, 1); return b && { from: G.slotCenter(b.i), to: G.fingerFor(g.hand[b.i], b.r, b.c) }; });
      if (!mv) break;
      await page.mouse.move(mv.from.x, mv.from.y); await page.mouse.down();
      for (let k = 1; k <= 4; k++) await page.mouse.move(mv.from.x + (mv.to.x - mv.from.x) * k / 4, mv.from.y + (mv.to.y - mv.from.y) * k / 4);
      await page.mouse.up(); await page.waitForTimeout(260);
    }
    await page.waitForTimeout(1800);
    const r = await page.evaluate((key) => {
      const G = window.__game, log = G.drawLog || [], left = G.g.goalLeft()[key];
      const hits = log.filter((x) => x.what === 'hit' && x.id === key), shown = log.filter((x) => x.what === 'counter' && x.id === key);
      let changes = 0, bad = 0, prev = shown.length ? shown[0].n : null;
      shown.forEach((x) => { if (x.n !== prev) { changes++; if (!hits.some((h) => h.t <= x.t && x.t - h.t <= 700 && h.n === x.n)) bad++; prev = x.n; } });
      const last = shown.length ? shown[shown.length - 1].n : null;
      return { changes, bad, hits: hits.length, last, left, flying: log.filter((x) => x.what === 'fly').length };
    }, key);
    ok(r.changes > 0 && r.bad === 0, '第 ' + (li + 1) + ' 关（' + key + '）打了 ' + n + ' 手：计数器变了 ' + r.changes + ' 次，每次之前 700 毫秒内都有一次撞上（撞了 ' + r.hits + ' 次，画了 ' + r.flying + ' 帧飞的东西）');
    ok(r.last === r.left, '第 ' + (li + 1) + ' 关打完这一段：画面上的数 ' + r.last + ' = 规则层的数 ' + r.left);
  }
  ok(!errs.length, '没有报错' + (errs.length ? '：' + errs.slice(0, 2).join(' | ') : ''));
  console.log(pass + ' 项通过，' + fail + ' 项没过');
  await browser.close(); process.exit(fail ? 1 : 0);
})();
