// 段 4 第 7 步（细设计第三节第 4 项、第四节 T410）：黄铜刻度环格数对——五只 × 10 级，环的格数 = 数值表（攒满要消几排）；亮的格数 = 现在的能量；
// 消一排：一点光飞过去撞上，环才亮一格；攒满：闪两下、技能块冒出来、环一格格熄掉。测的是 preview.html
const path = require('path');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
const url = 'file://' + path.join(__dirname, '..', 'preview.html');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
const SAVE = { petTutDone: true, tutorialDone: true, petStage: 20, introSeen: { catch: true, pet: true, crawl: true, metal: true, rush: true, moss: true, boss: true, baozhu: true, dirt: true, sticky: true, boss2: true }, pets: { tongque: { lv: 1, exp: 0 } }, petOrder: ['tongque'], activePet: 'tongque' };
(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(url); await page.waitForTimeout(300);
  await page.evaluate((s) => { const G = window.__game; G.setSave(JSON.parse(s)); G.newPetLevel(13); G.skipCuts(); G.CUT.clear(); G.mode = 'play'; G.setDrawLog(true); }, JSON.stringify(SAVE));
  await page.waitForTimeout(600);
  const bad = [];
  for (const base of ['tongque', 'baozhu', 'modou', 'huli', 'lvgui']) for (let lv = 1; lv <= 10; lv++) {
    const id = await page.evaluate(([base, lv]) => { const G = window.__game, g = G.g, PG = G.PG; let id = base; if (lv >= PG.EVO_LV) id = PG.PETS[id].evo; if (lv >= PG.ULT_LV) id = PG.PETS[id].evo; const max = PG.ringOf(id, lv); g.team[0] = { id, lv, energy: Math.min(max - 1, lv % max) }; g.hand[3] = null; G.drawLog.length = 0; return { id, max, e: g.team[0].energy }; }, [base, lv]);
    await page.waitForTimeout(90);
    const r = await page.evaluate(() => { const l = window.__game.drawLog.filter((x) => x.what === 'ring'); return l[l.length - 1]; });
    if (!r || r.max !== id.max || r.lit !== id.e) bad.push(id.id + ' ' + lv + ' 级：环 ' + (r ? r.max + ' 格亮 ' + r.lit : '没画') + '，应该 ' + id.max + ' 格亮 ' + id.e);
  }
  ok(!bad.length, 'T410 五只 × 10 级：环的格数 = 数值表、亮的格数 = 现在的能量' + (bad.length ? '：' + bad.slice(0, 4).join('；') : '（50 个都对）'));
  // 消一排：先飞、撞上才亮；攒满：技能块晚一点才冒出来，环熄回剩下的能量
  const before = await page.evaluate(() => { const G = window.__game, g = G.g; g.team[0] = { id: 'tongque', lv: 1, energy: 7 }; g.hand[3] = null; for (let k = 0; k < 81; k++) { g.board[k] = 0; g.mon[k] = null; } for (let c = 0; c < 8; c++) g.board[c] = 1; g.hand[0] = G.core.PIECES['1']; G.drawLog.length = 0; return { from: G.slotCenter(0), to: G.fingerFor(g.hand[0], 0, 8) }; });
  await page.waitForTimeout(150);
  await page.mouse.move(before.from.x, before.from.y); await page.mouse.down(); for (let k = 1; k <= 4; k++) await page.mouse.move(before.from.x + (before.to.x - before.from.x) * k / 4, before.from.y + (before.to.y - before.from.y) * k / 4); await page.mouse.up();
  await page.waitForTimeout(120);
  const mid = await page.evaluate(() => { const l = window.__game.drawLog, r = l.filter((x) => x.what === 'ring'); return { lit: r[r.length - 1].lit, skill: !!window.__game.g.hand[3] }; });
  await page.waitForTimeout(400);
  mid.fly = await page.evaluate(() => window.__game.drawLog.some((x) => x.what === 'fly' && x.to === 'ring'));
  await page.waitForTimeout(1800); // 光 0.33 + 0.38 秒撞上 → 闪两下 0.4 → 跳 0.26 → 8 格每格 0.04 熄掉
  const end = await page.evaluate(() => { const G = window.__game, l = G.drawLog, r = l.filter((x) => x.what === 'ring'), flash = r.some((x) => x.lit === 8); return { lit: r[r.length - 1].lit, e: G.g.team[0].energy, flash, skillShown: l.some((x) => x.what === 'skill') }; });
  ok(mid.lit === 7 && mid.fly && mid.skill, '消一排：光还在飞的时候环不亮（7 格），规则层已经给了技能块');
  ok(end.flash && end.lit === end.e && end.skillShown, '撞上 → 攒满（亮到 8 格）→ 技能块冒出来 → 环熄回剩下的能量（' + end.lit + ' 格，能量 ' + end.e + '）');
  ok(!errs.length, '没有报错' + (errs.length ? '：' + errs.slice(0, 2).join(' | ') : ''));
  console.log(pass + ' 项通过，' + fail + ' 项没过');
  await browser.close(); process.exit(fail ? 1 : 0);
})();
