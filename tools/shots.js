// 三种手机尺寸各截 12 个主要画面（0.9.25 收拾第 1 步）。用法：node tools/shots.js 目录名（存到 test/baseline/shots/目录名/）
// 小屏 375×667、常见 390×844、安卓大屏 412×915；顶上留 88 像素当微信胶囊（真机右上角那颗）
const path = require('path'), fs = require('fs');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
const tag = process.argv[2] || 'now', root = path.join(__dirname, '..'), out = path.join(root, 'test', 'baseline', 'shots', tag);
const VPS = [[375, 667], [390, 844], [412, 915]];
const SAVE = { petTutDone: true, tutorialDone: true, petStage: 20, introSeen: { catch: true, pet: true, crawl: true, metal: true, rush: true, moss: true, boss: true, baozhu: true, dirt: true, sticky: true, boss2: true }, cutSeen: {}, pets: { tongque: { lv: 3, exp: 0 }, baozhu: { lv: 2, exp: 0 } }, petOrder: ['tongque', 'baozhu'], activePet: 'tongque', dan: 5, slots: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [i, { s: 1 + (i % 3), got: 1 + (i % 3) }])) }; // 段 2：每关最好亮过 1–3 个丹槽（章页格子、关牌上画）
const SCENES = [
  ['01_主菜单', (G) => { G.mode = 'home'; }],
  ['02_章页', (G) => { G.mode = 'map'; }],
  ['03_宠物园', (G) => { G.openCamp(); }],
  ['04_设置', (G) => { G.mode = 'settings'; }],
  ['05_第1关', (G) => { G.newPetLevel(0); G.skipCuts(); G.mode = 'play'; }],
  ['06_进关卡片_第12关', (G) => { G.newPetLevel(11); G.CUT.clear(); }],
  ['07_第7关冲锋', (G) => { G.newPetLevel(6); G.skipCuts(); G.mode = 'play'; }],
  ['08_第10关头目', (G) => { G.newPetLevel(9); G.skipCuts(); G.mode = 'play'; }],
  ['09_第12关土堆', (G) => { G.newPetLevel(11); G.skipCuts(); G.mode = 'play'; }],
  ['10_第14关粘墨怪', (G) => { G.newPetLevel(13); G.skipCuts(); G.mode = 'play'; }],
  ['11_第20关头目', (G) => { G.newPetLevel(19); G.skipCuts(); G.mode = 'play'; }],
  // 段 4 加的画面（细设计第四节）：用 simDrag 摆一个「正拖着」的样子
  ['30_拖着五格竖条到最下一排', (G) => { G.newPetLevel(13); G.skipCuts(); G.mode = 'play'; const g = G.g; g.hand[0] = G.core.PIECES['5v']; for (let k = 0; k < 81; k++) if (Math.floor(k / 9) >= 4 && k % 9 === 4) { g.board[k] = 0; g.mon[k] = null; } const f = G.fingerFor(g.hand[0], 4, 4); G.simDrag({ slot: 0, x: f.x, y: f.y }); }],
  ['31_拖着羽毛对最右下角', (G) => { G.newPetLevel(13); G.skipCuts(); G.mode = 'play'; const g = G.g; g.board[80] = 1; g.color[80] = 2; g.board[79] = 1; g.mon[80] = null; g.hand[3] = Object.assign({}, G.PG.SKILL_PIECE, { pet: 'tongque', kind: 'peck', n: 2, uses: 1, lv: 6, special: 'skill' }); const f = G.fingerFor(g.hand[3], 8, 8); G.simDrag({ slot: 3, x: f.x, y: f.y }); }],
  ['32_夹子夹着最下一格', (G) => { G.newPetLevel(13); G.skipCuts(); G.mode = 'play'; const g = G.g; g.hand[3] = Object.assign({}, G.PG.SKILL_PIECE, { pet: 'baozhu', kind: 'gnaw', n: 2, uses: 2, lv: 4, special: 'skill' }); g.hand[1] = G.core.PIECES['5v']; const f = G.fingerForHand(1, 4); G.simDrag({ slot: 3, x: f.enter.x, y: f.enter.y }); G.skillTarget(G.drag); G.drag.x = f.x; G.drag.y = f.y; G.drag.hlT = -9; }],
  ['33_水珠转着一块', (G) => { G.setSave({ pets: { tongque: { lv: 3, exp: 0 }, lvgui: { lv: 6, exp: 0 } }, petOrder: ['tongque', 'lvgui'], activePet: 'lvgui' }); G.newPetLevel(17); G.skipCuts(); G.mode = 'play'; const g = G.g; g.hand[3] = Object.assign({}, G.PG.SKILL_PIECE, { pet: 'dagui', kind: 'turn', n: 1, uses: 1, lv: 6, special: 'skill' }); g.hand[0] = G.core.PIECES.L4a; const f = G.fingerForHand(0, 1); G.simDrag({ slot: 3, x: f.enter.x, y: f.enter.y }); G.skillTarget(G.drag); G.drag.x = f.x; G.drag.y = f.y; G.skillTarget(G.drag); G.drag.hlT = -9; }],
  ['34_小土块在宠物格里', (G) => { G.setSave({ pets: { dilong: { lv: 10, exp: 0 } }, petOrder: ['dilong'], activePet: 'dilong' }); G.newPetLevel(11); G.skipCuts(); G.mode = 'play'; G.g.crumb = { id: 'crumb', cat: 0, cells: [[0, 0]], h: 1, w: 1, crumb: true }; }],
  ['35_墨怪飞向计数器的半路', (G) => { G.newPetLevel(2); G.skipCuts(); G.mode = 'play'; G.demoFly('monster', 58, 1.3); G.demoFly('monster', 61, 1.39); }],
  ['36_能量环差一格满', (G) => { G.newPetLevel(13); G.skipCuts(); G.mode = 'play'; const g = G.g; g.team[0].energy = G.PG.energyMax(g, g.team[0]) - 1; g.hand[3] = null; }],
  ['37_能量环刚攒满', (G) => { G.newPetLevel(13); G.skipCuts(); G.mode = 'play'; const g = G.g, pt = g.team[0], max = G.PG.energyMax(g, pt); pt.energy = 0; G.ringFullDemo(1.52); }], // 截图落在攒满后 80 毫秒：整圈闪的「亮」那一拍（1.45 落在「暗」那一拍，看着像没攒）
  ['38_头目亮出大脚印', (G) => { G.newPetLevel(9); G.skipCuts(); G.mode = 'play'; const g = G.g, b0 = g.bigCells[0]; g.boss.jumpTo = b0 % 9 < 6 ? b0 + 3 : b0 - 3; g.boss.planMove = g.moves; }],
  ['39_消除碎到一半', (G) => { G.newPetLevel(13); G.skipCuts(); G.mode = 'play'; const g = G.g; for (let k = 0; k < 81; k++) { g.board[k] = 0; g.mon[k] = null; } for (let c = 0; c < 9; c++) if (c !== 2) { g.board[36 + c] = 1; g.color[36 + c] = c % 7; } g.board[38 + 9] = 0; g.mon[44] = null; g.board[44] = 3; g.mon[44] = { t: 'ink', cd: 0 }; g.hand[0] = G.core.PIECES['1']; G.placeLater(0, 4, 2, 1.12); }],
  ['40_泥巴格挨着土堆', (G) => { G.newPetLevel(11); G.skipCuts(); G.mode = 'play'; const g = G.g; for (let k = 0; k < 81; k++) if (g.board[k] === 7) { [k + 1, k - 1, k + 9].forEach((j) => { if (j >= 0 && j < 81 && !g.board[j]) { g.board[j] = 1; g.color[j] = -3; } }); } }],
  ['20_样张_方块符号', (G) => { G.gallery('tiles'); }],
  ['21_样张_宠物15个', (G) => { G.gallery('pets'); }],
  ['22_样张_宠物黑影', (G) => { G.gallery('sil'); }],
  ['23_样张_墨怪和宠物', (G) => { G.gallery('foes'); }],
  ['12_结算', (G) => { G.newPetLevel(3); G.skipCuts(); G.mode = 'play'; const g = G.g; g.over = true; g.won = true; g.reason = 'win'; G.endGame(); G.skipCuts(); }],
];
(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  let n = 0, bad = 0;
  for (const [w, h] of VPS) {
    const dir = path.join(out, w + 'x' + h); fs.mkdirSync(dir, { recursive: true });
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto('file://' + path.join(root, 'preview.html')); await page.waitForTimeout(400);
    for (const [name, go] of SCENES) {
      await page.evaluate((s) => { const G = window.__game; G.setSave(JSON.parse(s)); }, JSON.stringify(SAVE));
      await page.evaluate('(' + go.toString() + ')(window.__game)');
      await page.waitForTimeout(1600);
      // 段 4：截图上摆一个微信胶囊（右边留 7、宽 87、高 32）的虚框，正拖着的画面再画一个 48 像素的假手指，人眼核对挡不挡、撞不撞
      await page.evaluate(([w, h]) => { document.querySelectorAll('.seg4ov').forEach((e) => e.remove()); const mk = (css) => { const d = document.createElement('div'); d.className = 'seg4ov'; d.style.cssText = 'position:fixed;pointer-events:none;z-index:99;' + css; document.body.appendChild(d); }; mk('left:' + (w - 94) + 'px;top:' + (h > 800 ? 48 : 24) + 'px;width:87px;height:32px;border:1.5px dashed rgba(255,255,255,0.6);border-radius:16px;'); const G = window.__game, d = G.drag; if (d && G.mode === 'play') mk('left:' + (d.x - 24) + 'px;top:' + (d.y - 24) + 'px;width:48px;height:48px;border-radius:24px;background:rgba(242,238,228,0.35);border:2px solid rgba(242,238,228,0.8);'); }, [w, h]);
      await page.screenshot({ path: path.join(dir, name + '.png') }); n++;
      await page.evaluate(() => document.querySelectorAll('.seg4ov').forEach((e) => e.remove()));
    }
    if (errs.length) { bad += errs.length; console.log('✗ ' + w + 'x' + h + ' 报错：' + errs.slice(0, 3).join(' | ')); }
    await page.close();
  }
  await browser.close();
  console.log((bad ? '✗ ' : '✓ ') + '截好 ' + n + ' 张：' + out + (bad ? '（有 ' + bad + ' 个报错）' : '，没有报错'));
  process.exit(bad ? 1 : 0);
})();
