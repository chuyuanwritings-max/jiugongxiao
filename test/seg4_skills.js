// 段 4 第 5 步（细设计第三节第 7–9、18 项）：小龟的水珠像指南针（在哪边、块的头就朝哪边）；10 级地龙的小土块拖得动、放下算一手；
// 小铜雀 5 级起啄线横竖跟着手偏。三种尺寸都试。测的是 preview.html
const path = require('path');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
const url = 'file://' + path.join(__dirname, '..', 'preview.html');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
const SAVE = { petTutDone: true, tutorialDone: true, petStage: 20, introSeen: { catch: true, pet: true, crawl: true, metal: true, rush: true, moss: true, boss: true, baozhu: true, dirt: true, sticky: true, boss2: true } };
(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  for (const [w, h] of [[375, 667], [390, 844], [412, 915]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.goto(url); await page.waitForTimeout(300);
    const start = (pet, lv, li) => page.evaluate(([s, pet, lv, li]) => { const G = window.__game; G.setSave(Object.assign(JSON.parse(s), { pets: { [pet]: { lv, exp: 0 } }, petOrder: [pet], activePet: pet })); G.newPetLevel(li); G.skipCuts(); G.CUT.clear(); G.mode = 'play'; }, [JSON.stringify(SAVE), pet, lv, li]);
    const drag = async (pts) => { await page.mouse.move(pts[0].x, pts[0].y); await page.mouse.down(); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; for (let k = 1; k <= 5; k++) { await page.mouse.move(a.x + (b.x - a.x) * k / 5, a.y + (b.y - a.y) * k / 5); await page.waitForTimeout(10); } } await page.waitForTimeout(60); await page.mouse.up(); await page.waitForTimeout(250); };
    // 小龟：右 = 转 1 下、下 = 2 下、左 = 3 下；上 = 没转（灰，松手不用）
    const res = [];
    for (const rot of [1, 2, 3, 0]) {
      await start('lvgui', 3, 16); await page.waitForTimeout(500);
      const s = await page.evaluate((rot) => { const G = window.__game, g = G.g; g.hand[3] = Object.assign({}, G.PG.SKILL_PIECE, { pet: 'lvgui', kind: 'turn', n: 1, uses: 1, lv: 3, special: 'skill' }); g.hand[0] = G.core.PIECES.L4a; const f = G.fingerForHand(0, rot || 1), o = G.L; let aim = { x: f.x, y: f.y }; if (!rot) { aim = { x: f.x, y: f.y }; } return { from: G.slotCenter(3), f, aim, want: rot ? G.PG.turnPieceOf(G.core.PIECES.L4a, rot, false).cells.map((c) => c.join()).sort().join(';') : G.core.PIECES.L4a.cells.map((c) => c.join()).sort().join(';') }; }, rot);
      let aim = s.aim;
      if (!rot) aim = await page.evaluate((f) => { const G = window.__game; const d = { x: f.enter.x, y: f.enter.y }; G.skillTarget(d); const lift = G.liftOf({ w: 1, h: 1 }); return { x: f.enter.x, y: f.y - G.L.cell * 0.9 }; }, s.f); // 水珠在块的上边
      await drag([s.from, s.f.enter, aim]);
      const got = await page.evaluate(() => { const g = window.__game.g; return { cells: g.hand[0] ? g.hand[0].cells.map((c) => c.join()).sort().join(';') : '', skill: !!g.hand[3] }; });
      res.push(rot ? got.cells === s.want && !got.skill : got.cells === s.want && got.skill);
    }
    ok(res.every(Boolean), w + '×' + h + ' 小龟：水珠在右 / 下 / 左，块的头就朝右 / 下 / 左（转 1 / 2 / 3 下）；水珠在上边 = 没转，灰的，松手不用（' + res.map((x) => (x ? '对' : '错')).join('、') + '）');
    // 10 级地龙：小土块停在宠物格左上角，拖到盘上放下算一手；点宠物格别处不会拿起小土块
    await start('dilong', 10, 11); await page.waitForTimeout(500);
    const c = await page.evaluate(() => { const G = window.__game, g = G.g; g.crumb = { id: 'crumb', cat: 0, cells: [[0, 0]], h: 1, w: 1, crumb: true }; let k = 0; while (g.board[k]) k++; const f = G.fingerFor(g.crumb, Math.floor(k / 9), k % 9); const pc = G.slotCenter(3); return { k, f, moves: g.moves, from: { x: pc.x - (G.L.trayH > 0 ? 0 : 0), y: pc.y } }; });
    const cr = await page.evaluate(() => { const G = window.__game, c3 = G.slotCenter(3); return { x: c3.x, y: c3.y + 30 }; });
    await drag([cr, { x: cr.x - 60, y: cr.y - 120 }]); // 从宠物格别处拖：不会拿起小土块
    const still = await page.evaluate(() => !!window.__game.g.crumb);
    const from = await page.evaluate(() => { const G = window.__game, c3 = G.slotCenter(3), w3 = (window.innerWidth - 16) * 0.24 - 8, h3 = G.L.trayH - 12; return { x: c3.x - w3 / 2 + 24, y: c3.y - h3 / 2 + 24 }; });
    await drag([from, c.f]);
    const after = await page.evaluate(() => { const g = window.__game.g; return { crumb: !!g.crumb, moves: g.moves }; });
    ok(still && !after.crumb && after.moves === c.moves + 1, w + '×' + h + ' 10 级小土块：点宠物格别处拿不起来；从左上角那 44×44 拖到盘上放下，算正常的一手（手数 ' + c.moves + ' → ' + after.moves + '）');
    // 小铜雀 5 级：手往上下偏，啄线竖着扫
    await start('jinchique', 6, 13); await page.waitForTimeout(500);
    const pk = await page.evaluate(() => { const G = window.__game, g = G.g; g.hand[3] = Object.assign({}, G.PG.SKILL_PIECE, { pet: 'jinchique', kind: 'peck', n: 2, uses: 1, lv: 6, special: 'skill' }); for (let r = 2; r <= 6; r++) { g.board[r * 9 + 4] = 1; g.mon[r * 9 + 4] = null; } const f = G.fingerFor(g.hand[3], 4, 4); return { from: G.slotCenter(3), f, cell: G.L.cell }; });
    await page.mouse.move(pk.from.x, pk.from.y); await page.mouse.down();
    for (let k = 1; k <= 6; k++) { await page.mouse.move(pk.from.x + (pk.f.x - pk.from.x) * k / 6, pk.from.y + (pk.f.y - pk.from.y) * k / 6); await page.waitForTimeout(10); }
    await page.mouse.move(pk.f.x, pk.f.y + pk.cell * 0.38); await page.waitForTimeout(60);
    const dir = await page.evaluate(() => window.__game.drag && window.__game.drag.dir);
    await page.mouse.up(); await page.waitForTimeout(250);
    ok(dir === 'v', w + '×' + h + ' 小铜雀 5 级：手往下偏，啄线转成竖的（' + dir + '）');
    await page.close();
  }
  console.log(pass + ' 项通过，' + fail + ' 项没过');
  await browser.close(); process.exit(fail ? 1 : 0);
})();
