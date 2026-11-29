// 穿山甲啃手上的块：什么时候算「不用」（段 4 T406 重写）
// 0.9.21 的规矩是「拖回自己的宠物格松手 = 取消」；段 4 改成一句话「灰的时候松手 = 不用」（细设计第三节第 6 项，R-137）：
// 夹子在盘面上、在盘面和托盘中间的缝里、回到宠物格都是灰的，松手都不啃；对准了能啃的那格（亮）松手照样啃；按下马上松开（没拖出半格）不啃
const path = require('path');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
// 注意：测的是 preview.html，改了 js/ 先跑 node tools/build-preview.js
const url = 'file://' + path.join(__dirname, '..', 'preview.html');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await page.goto(url); await page.waitForTimeout(400);
  const off = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const setup = () => page.evaluate(() => {
    const G = window.__game;
    G.setSave({ petTutDone: true, tutorialDone: true, petStage: 12, pets: { tongque: { lv: 2, exp: 0 }, baozhu: { lv: 1, exp: 0 } }, petOrder: ['tongque', 'baozhu'], activePet: 'baozhu' });
    G.newPetLevel(11); G.skipCuts(); G.CUT.clear(); G.mode = 'play';
    const g = G.g, pt = g.team[0]; pt.energy = 999;
    g.hand[3] = Object.assign({}, G.PG.SKILL_PIECE, { pet: pt.id, kind: 'gnaw', n: 1, uses: 1, special: 'skill' }); g.handColor[3] = 1;
    const j = 0; g.hand[0] = Object.assign({}, G.core.PIECES['3h']); g.handColor[0] = 0; // 固定一条 3 格横条：啃两头哪一格都行
    const L = G.L, lift = G.liftOf({ w: 1, h: 1 });
    return { j, cells: g.hand[j].cells.length, from: G.slotCenter(3), aim: G.fingerForHand(j, 0), board: { x: L.bx + L.cell * 4.5, y: L.by + L.cell * 4.5 + lift }, gap: { x: L.bx + L.cell * 1.5, y: L.trayY - 11 + lift } };
  });
  const move = async (pts, hold) => { await page.mouse.move(off.x + pts[0].x, off.y + pts[0].y); await page.mouse.down(); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; for (let k = 1; k <= 6; k++) { await page.mouse.move(off.x + a.x + (b.x - a.x) * k / 6, off.y + a.y + (b.y - a.y) * k / 6); await page.waitForTimeout(12); } } if (hold) await page.waitForTimeout(hold); await page.mouse.up(); await page.waitForTimeout(300); };
  const after = (j) => page.evaluate((j) => { const g = window.__game.g; return { cells: g.hand[j] ? g.hand[j].cells.length : -1, skill: !!g.hand[3] }; }, j);
  const liveAt = (pts) => page.evaluate(([a, b]) => { const G = window.__game, d = { x: a.x, y: a.y }; G.skillTarget(d); d.x = b.x; d.y = b.y; return G.skillLive(d); }, pts);
  let s = await setup();
  await move([s.from, s.aim.enter, s.aim, s.from]);
  let a = await after(s.j);
  ok(a.cells === s.cells && a.skill, '对准一块以后拖回宠物格松手（夹子是灰的）：没啃，技能块还在');
  s = await setup();
  await move([s.from, s.board]);
  a = await after(s.j);
  ok(a.cells === s.cells && a.skill, '夹子拖到盘面上松手（灰）：没啃');
  s = await setup();
  await move([s.from, s.gap]);
  a = await after(s.j);
  ok(a.cells === s.cells && a.skill, '夹子在盘面和托盘中间的缝里松手（灰）：没啃');
  s = await setup();
  ok(!(await liveAt([s.from, s.from])) && (await liveAt([s.aim.enter, s.aim])), '刚按在宠物格上是灰的；对准了能啃的那格是亮的');
  await move([s.from, s.aim.enter, s.aim]);
  a = await after(s.j);
  ok(a.cells === s.cells - 1 && !a.skill, '对准了松手：照样啃掉一格（' + s.cells + ' → ' + a.cells + '）');
  s = await setup();
  await page.mouse.move(off.x + s.from.x, off.y + s.from.y); await page.mouse.down(); await page.mouse.move(off.x + s.from.x + 3, off.y + s.from.y - 4); await page.mouse.up(); await page.waitForTimeout(300);
  a = await after(s.j);
  ok(a.cells === s.cells && a.skill, '按下马上松开（没拖出半格）：不啃');
  console.log(pass + ' 项通过，' + fail + ' 项没过');
  await browser.close(); process.exit(fail ? 1 : 0);
})();
