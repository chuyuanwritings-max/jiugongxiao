// 三种手机尺寸各截一遍画面（0.9.25 收拾第 1 步；段 5 换成细设计附录 A-5 的 34 个画面状态 + 段 4 的 5 个「正拖着」）。用法：node tools/shots.js 目录名（存到 test/baseline/shots/目录名/）
// 小屏 375×667、常见 390×844、安卓大屏 412×915；微信胶囊、底部横杠照 js/platform.js 那张表摆（游戏自己画虚线，和真机同一条公式）
const path = require('path'), fs = require('fs');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
const L5 = require('../test/seg5_lib.js');
const tag = process.argv[2] || 'now', root = path.join(__dirname, '..'), out = path.join(root, 'test', 'baseline', 'shots', tag);
const VPS = [[375, 667], [390, 844], [412, 915]];
// 段 4 留下的「正拖着」五个画面（用 simDrag 摆一个正拖着的样子）
const DRAG = [
  ['50_拖着五格竖条到最下一排', '(G) => { G.newPetLevel(13); G.skipCuts(); G.mode = "play"; const g = G.g; g.hand[0] = G.core.PIECES["5v"]; for (let k = 0; k < 81; k++) if (Math.floor(k / 9) >= 4 && k % 9 === 4) { g.board[k] = 0; g.mon[k] = null; } const f = G.fingerFor(g.hand[0], 4, 4); G.simDrag({ slot: 0, x: f.x, y: f.y }); }'],
  ['51_拖着羽毛对最右下角', '(G) => { G.newPetLevel(13); G.skipCuts(); G.mode = "play"; const g = G.g; g.board[80] = 1; g.color[80] = 2; g.board[79] = 1; g.mon[80] = null; g.hand[3] = Object.assign({}, G.PG.SKILL_PIECE, { pet: "tongque", kind: "peck", n: 2, uses: 1, lv: 6, special: "skill" }); const f = G.fingerFor(g.hand[3], 8, 8); G.simDrag({ slot: 3, x: f.x, y: f.y }); }'],
  ['52_能量环刚攒满', '(G) => { G.newPetLevel(13); G.skipCuts(); G.mode = "play"; const g = G.g, pt = g.team[0]; pt.energy = 0; G.ringFullDemo(1.22); }'], // 每个画面等 1.3 秒才截：1.22 秒攒满，截图落在攒满后 80 毫秒、整圈闪的「亮」那一拍
  ['53_墨怪飞向计数器的半路', '(G) => { G.newPetLevel(2); G.skipCuts(); G.mode = "play"; G.demoFly("monster", 58, 1.3); G.demoFly("monster", 61, 1.39); }'],
  ['54_关牌飞到一半', '(G) => { G.openCamp(); setTimeout(() => { G.openCard(Math.min(G.save.petStage, 19), G.LY.peek("camp.strip"), "camp"); G.startCard.t = G.clock - 0.24; G.freeze(true); G.redraw(); }, 800); }'], // 先让宠物园自己淡入完（钟冻住时换页那层暗退不掉），再飞关牌、冻在第 240 毫秒
];
// 0.9.27 留人小东西三样（全量设计第 275 条，台账 R-212）：第二天亮丹演到一半冻住 / 章页上下一只宠物的黑剪影 / 第一次输宠物抬头看你那一下冻住
const RETAIN = [
  ['60_章页_第二天亮丹演出中', L5.SAVE({ petStage: 15, slots: L5.slots(15), danDay: {}, danShow: 20000101 }), '(G) => { G.resetMap(); G.mode = "map"; setTimeout(() => { G.freeze(true); G.redraw(); }, 560); }'],
  ['61_章页_下一只宠物剪影', L5.SAVE({ petStage: 3, slots: L5.slots(3), pets: { tongque: { lv: 2, exp: 0 } }, petOrder: ['tongque'] }), '(G) => { G.mode = "map"; }'],
  ['62_结算_第一次输宠物看一眼', L5.SAVE({ petStage: 3, slots: L5.slots(3) }), '(G) => { delete G.save.lossLook; G.demoLose(3); setTimeout(() => { G.freeze(true); G.redraw(); }, 470); }'],
];
(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  let n = 0, bad = 0;
  const scenes = L5.STATES.map((s, i) => [String(i + 1).padStart(2, '0') + '_' + s[0], s[1], s[2]]).concat(DRAG.map((d) => [d[0], L5.SAVE(), d[1]]), RETAIN);
  for (const [w, h] of VPS) {
    const dir = path.join(out, w + 'x' + h); fs.mkdirSync(dir, { recursive: true });
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto('file://' + path.join(root, 'preview.html')); await page.waitForTimeout(400);
    await page.evaluate(() => window.__game.guides(true));
    for (const [name, save, go] of scenes) {
      await page.evaluate(() => window.__game.freeze(false));
      await L5.setState(page, [name, save, go], name.includes('结算_赢') ? 2600 : 1300);
      // 正拖着的画面再画一个 48 像素的假手指，人眼核对挡不挡、撞不撞
      await page.evaluate(() => { document.querySelectorAll('.seg4ov').forEach((e) => e.remove()); const G = window.__game, d = G.drag; if (d && G.mode === 'play') { const e = document.createElement('div'); e.className = 'seg4ov'; e.style.cssText = 'position:fixed;pointer-events:none;z-index:99;left:' + (d.x - 24) + 'px;top:' + (d.y - 24) + 'px;width:48px;height:48px;border-radius:24px;background:rgba(242,238,228,0.35);border:2px solid rgba(242,238,228,0.8);'; document.body.appendChild(e); } });
      await page.screenshot({ path: path.join(dir, name + '.png') }); n++;
      await page.evaluate(() => { document.querySelectorAll('.seg4ov').forEach((e) => e.remove()); window.__game.simDrag(null); window.__game.holdReset(null); });
    }
    if (errs.length) { bad += errs.length; console.log('✗ ' + w + 'x' + h + ' 报错：' + errs.slice(0, 3).join(' | ')); }
    await page.close();
  }
  await browser.close();
  console.log((bad ? '✗ ' : '✓ ') + '截好 ' + n + ' 张：' + out + (bad ? '（有 ' + bad + ' 个报错）' : '，没有报错'));
  process.exit(bad ? 1 : 0);
})();
