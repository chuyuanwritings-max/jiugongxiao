// 新皮肤第 2 块（全量设计第 272、277、279 条，台账 R-198）：方块四层画法 + 五种字形高光、墨怪奶白大眼、障碍、盘面。对着《风格规矩表 1.0》第二、三、四节、第十一节
// S201 方块内边距（盘上 3、375 屏 2、托盘 1）、硬影错开（盘上 3、托盘 2、拖着 7）都是墨线色；四层（正面、影带、高光图案、墨线）都在
// S202 五种高光图案：面板色实心、位置在左上那个框里、五种形状两两不一样（第 272 条）；放不下的灰块没有图案、没有影带，描边灰线
// S203 障碍石：石色、石线、纸影色硬影、没有影带；泥巴格满格墨黑 + 玫红湿光；金属、土堆坐在纸影色的坑里
// S204 墨怪五种剪影各不一样；局内墨怪的眼睛是奶白 + 黑眼珠、眼睛里没有玫红（第 277 条）；身上有纸影色硬影
// S205 盘面：板底 #FFF3DA、外框墨线 3.5、纸影色硬影 5、大格线墨线 2.5（第二节）；落点预览 = 正面色四成、不描边（第四节）
// 用法：node test/skin_blocks.js [--shots] （--shots：顺手把宠物格里的技能块、墨怪飞向计数器半路各截一张，存进 test/baseline/shots/skin2/）
const path = require('path'), fs = require('fs');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
const PAL = require('../js/palette.js'), D = require('../js/draw.js'), ART = require('../js/pets_art.js');
const url = 'file://' + path.join(__dirname, '..', 'preview.html');
const SHOTS = process.argv.includes('--shots');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };

// ---------- 不开画面的 ----------
ok(D.padOf(41) === 3 && D.padOf(43) === 3 && D.padOf(35) === 2 && D.padOf(23) === 1 && D.padOf(20) === 1, 'S201 方块在格子里的内边距：390 / 412 屏 3、375 屏 2、托盘小格 1（第四节）');
ok(typeof D.setLift === 'function' && typeof D.ghost === 'function' && typeof D.glyph === 'function', 'S201 画图工具：setLift（拖着的硬影）、ghost（落点预览）、glyph（五种高光图案）');
const MS = ART.MON_SHAPE, sig = (k) => JSON.stringify([MS[k].sx, MS[k].sy, MS[k].horns, !!MS[k].tear, !!MS[k].moss, !!MS[k].nozzle, !!MS[k].puddle, MS[k].drips.length]);
const kinds = ['ink', 'moss', 'sticky', 'boss_spit', 'boss_mud'];
ok(kinds.every((k) => MS[k]) && new Set(kinds.map(sig)).size === 5, 'S204 墨怪五种剪影各不一样：小墨怪圆 + 一对角、墨苔怪扁圆 + 三团苔、粘墨怪尖顶 + 独角、吐墨头目喷嘴、泥头目脚下一摊泥');

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const C = { ink: PAL.A.ink, panel: PAL.A.panel, no: PAL.A.no, noLine: PAL.A.noLine, stone: PAL.A.stone, stoneLine: PAL.A.stoneLine, paperShade: PAL.A.paperShade, inkBody: PAL.A.inkBody, horn: PAL.A.horn, board: PAL.A.board, eye: PAL.A.eyeWhite };
const CH = {}; Object.keys(C).forEach((k) => { CH[k] = hex(C[k]); });
const FACES = [0, 1, 2, 3, 4].map((e) => hex(PAL.elem(e).face)), SHADES = [0, 1, 2, 3, 4].map((e) => hex(PAL.elem(e).shade));

(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  const errs = [];
  // ---------- 零件画在一张单独的小画布上，逐个像素查 ----------
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(url); await page.waitForTimeout(300);
    const r = await page.evaluate(({ CH, FACES, SHADES }) => {
      const G = window.__game, D = G.D;
      D.setSizes(41, 23);
      const cv = document.createElement('canvas'); cv.width = 80; cv.height = 80; const c = cv.getContext('2d');
      const near = (d, i, q, t) => Math.abs(d[i] - q[0]) <= (t || 6) && Math.abs(d[i + 1] - q[1]) <= (t || 6) && Math.abs(d[i + 2] - q[2]) <= (t || 6);
      const draw = (kind, s, state, lift) => { c.clearRect(0, 0, 80, 80); D.setLift(lift || 0); D.tile(c, kind, 0, 0, s, state || '', true); D.setLift(0); return c.getImageData(0, 0, 80, 80).data; };
      const px = (d, x, y) => ((y | 0) * 80 + (x | 0)) * 4;
      const out = {};
      // 盘上一块金：内边距 3（左上角那 2 像素透明），右边 x = 3+35+1 处是墨线硬影，左上框里有面板色图案，下面有影带，正中间是正面色
      const b0 = draw('b0', 41);
      out.pad = b0[px(b0, 1, 20) + 3] === 0 && b0[px(b0, 20, 1) + 3] === 0;
      out.shadow = near(b0, px(b0, 39.5, 22), CH.ink) && near(b0, px(b0, 22, 39.5), CH.ink);
      out.noShadowFar = b0[px(b0, 43, 22) + 3] === 0;
      out.face = near(b0, px(b0, 30, 18), FACES[0]);
      out.band = near(b0, px(b0, 20, 34), SHADES[0]);
      out.line = near(b0, px(b0, 20, 3.5), CH.ink, 30);
      // 拖着：硬影 7（x = 3+35+5 还是墨线）；没拖的同一处是空的
      const dr = draw('b0', 41, '', 7);
      out.lift = near(dr, px(dr, 43, 24), CH.ink) && !near(b0, px(b0, 43, 24), CH.ink);
      // 托盘小格：内边距 1、硬影 2
      const mi = draw('b0', 23);
      out.mini = mi[px(mi, 0, 10) + 3] < 255 && mi[px(mi, 24, 0) + 3] === 0 && near(mi, px(mi, 23, 12), CH.ink) && near(mi, px(mi, 16, 10), FACES[0], 40);
      // 五种图案：框（离左 14%、离上 12%，宽 34%、高 40%）里面板色的像素 = 图案的样子
      const mask = (d) => { const m = []; const p = 3, b = 35; for (let y = Math.floor(p + b * 0.1); y < p + b * 0.56; y++) for (let x = Math.floor(p + b * 0.1); x < p + b * 0.52; x++) m.push(near(d, px(d, x, y), CH.panel, 30) ? 1 : 0); return m; };
      const masks = [0, 1, 2, 3, 4].map((e) => mask(draw('b' + e, 41)));
      out.glyphN = masks.map((m) => m.reduce((a, v) => a + v, 0));
      out.glyphDiff = []; for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) out.glyphDiff.push(masks[a].reduce((n, v, i) => n + (v !== masks[b][i] ? 1 : 0), 0));
      out.glyphMini = [0, 1, 2, 3, 4].map((e) => { const d = draw('b' + e, 23); let n = 0; for (let y = 2; y < 13; y++) for (let x = 2; x < 12; x++) if (near(d, px(d, x, y), CH.panel, 30)) n++; return n; });
      // 灰块：正面不行灰，没有图案，没有影带，描边灰线
      const dm = draw('b2', 41, 'dim');
      out.dim = near(dm, px(dm, 20, 20), CH.no) && near(dm, px(dm, 20, 34), CH.no) && mask(dm).every((v) => !v) && near(dm, px(dm, 20, 3.5), CH.noLine, 30);
      // 这一排会消：正面换高光色（不是正面色）
      const lt = draw('b4', 41, 'lit');
      out.lit = !near(lt, px(lt, 30, 18), FACES[4]) && !near(lt, px(lt, 30, 18), CH.no);
      // 障碍石：石色正面、没有影带（下面还是石色）、石线、纸影色硬影
      const st = draw('old', 41);
      out.stone = near(st, px(st, 20, 22), CH.stone) && near(st, px(st, 20, 34), CH.stone) && near(st, px(st, 20, 3.5), CH.stoneLine, 30) && near(st, px(st, 39.5, 22), CH.paperShade);
      // 泥巴格：满格（左上角 1 像素进来就有颜色），墨黑身体色 + 一道玫红湿光
      const ik = draw('ink', 41); let horn = 0; for (let i = 0; i < ik.length; i += 4) if (near(ik, i, CH.horn, 20)) horn++;
      out.ink = near(ik, px(ik, 8, 30), CH.inkBody) && ik[px(ik, 2, 20) + 3] > 0 && horn > 10;
      // 金属、土堆：坐在纸影色的坑里
      const mt = draw('metal', 41), dt = draw('dirt', 41);
      out.pit = near(mt, px(mt, 36, 34), CH.paperShade) && near(dt, px(dt, 36, 34), CH.paperShade) && near(mt, px(mt, 20, 22), FACES[0], 30) && near(dt, px(dt, 24, 20), FACES[1], 30);
      // 墨怪（局内大小 r = 16）：眼白奶白、眼珠墨怪身体色、眼睛那一圈没有玫红；右下有纸影色硬影
      const mon = (kind) => { c.clearRect(0, 0, 80, 80); G.ART.drawMon(c, kind, 40, 40, 16, {}); return c.getImageData(0, 0, 80, 80).data; };
      out.mon = ['ink', 'moss', 'sticky', 'boss_spit', 'boss_mud'].map((k) => {
        const d = mon(k); let eye = 0, pinkEye = 0, shade = 0;
        for (let y = 30; y < 46; y++) for (let x = 26; x < 54; x++) { const i = px(d, x, y); if (near(d, i, CH.eye, 8)) eye++; if (near(d, i, CH.horn, 40)) pinkEye++; }
        for (let i = 0; i < d.length; i += 4) if (near(d, i, CH.paperShade, 4)) shade++;
        return { k, eye, pinkEye, shade };
      });
      return out;
    }, { CH, FACES, SHADES });
    ok(r.pad && r.face && r.band && r.line, 'S201 盘上方块：四边留 3、正面平涂、贴底一条影带、外面一圈墨线');
    ok(r.shadow && r.noShadowFar, 'S201 盘上方块硬影往右下错开 3，墨线色（第三节第 2 条）');
    ok(r.lift, 'S201 拖在手上的方块硬影拉到 7（第四节）');
    ok(r.mini, 'S201 托盘小方块：四边留 1、硬影 2 墨线色');
    ok(r.glyphN.every((n) => n >= 12), 'S202 五种方块左上都有面板色实心的图案（框里面板色像素：' + r.glyphN.join(' / ') + '）');
    ok(r.glyphDiff.every((n) => n >= 18), 'S202 五种图案两两不一样（两两差的像素最少 ' + Math.min(...r.glyphDiff) + '，第 272 条）');
    ok(r.glyphMini.every((n) => n >= 4), 'S202 托盘 23 像素的小方块上图案也画出来了（' + r.glyphMini.join(' / ') + '）');
    ok(r.dim, 'S202 放不下的灰块：不行灰、没有图案、没有影带、描边灰线（第四节）');
    ok(r.lit, 'S201 这一排会消：正面换成高光色');
    ok(r.stone, 'S203 障碍石：石色、没有影带、石线、纸影色硬影（第四节）');
    ok(r.ink, 'S203 泥巴格：满格墨黑 + 玫红湿光');
    ok(r.pit, 'S203 金属锭、土堆坐在纸影色的坑里');
    ok(r.mon.every((m) => m.eye >= 20 && m.pinkEye === 0), 'S204 五种墨怪眼睛奶白、眼睛那一圈没有玫红（第 277 条；奶白像素 ' + r.mon.map((m) => m.k + ' ' + m.eye).join('、') + '）');
    ok(r.mon.every((m) => m.shade >= 20), 'S204 墨怪身上往右下有纸影色硬影');
    await page.close();
  }
  // ---------- 局内三种尺寸 ----------
  for (const [w, h] of [[375, 667], [390, 844], [412, 915]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(url); await page.waitForTimeout(300);
    await page.evaluate(() => { const G = window.__game; G.guides(false); G.setSave({ petTutDone: true, tutorialDone: true, petStage: 3 }); G.newPetLevel(1); G.skipCuts(); G.mode = 'play'; });
    await page.waitForTimeout(1500);
    const r = await page.evaluate(({ CH }) => {
      const G = window.__game; G.freeze(true); G.setDrawLog(true, { tiles: true }); G.redraw(); const log = G.drawLog.slice(); G.setDrawLog(false);
      const cv = document.querySelector('canvas'), k = cv.width / window.innerWidth, x = cv.getContext('2d');
      const near = (d, q, t) => Math.abs(d[0] - q[0]) <= t && Math.abs(d[1] - q[1]) <= t && Math.abs(d[2] - q[2]) <= t;
      const at = (X, Y) => x.getImageData(Math.round(X * k), Math.round(Y * k), 1, 1).data;
      const mons = log.filter((e) => e.what === 'mon' && e.kind === 'ink');
      let eye = 0, pink = 0;
      mons.forEach((m) => { const cx = m.x + m.w / 2, cy = m.y + m.h / 2, r = m.w / 2; const d = x.getImageData(Math.round((cx - r * 0.6) * k), Math.round((cy - r * 0.32) * k), Math.round(r * 1.2 * k), Math.round(r * 0.5 * k)).data; for (let i = 0; i < d.length; i += 4) { if (near([d[i], d[i + 1], d[i + 2]], CH.eye, 8)) eye++; if (near([d[i], d[i + 1], d[i + 2]], CH.horn, 40)) pink++; } });
      const fr = log.find((e) => e.what === 'boardFrame'), L = G.L || {};
      const frameOk = fr && fr.lw === 3.5 && fr.off === 5 && near(at(fr.x + fr.w + 2.5, fr.y + fr.h / 2), CH.paperShade, 6) && near(at(fr.x + 4, fr.y + fr.h / 2), CH.board, 6);
      const tiles = log.filter((e) => e.what === 'tile');
      G.freeze(false);
      return { mons: mons.length, eye, pink, frameOk, tiles: tiles.length };
    }, { CH });
    ok(r.mons >= 3 && r.eye > r.mons * 20 && r.pink === 0, 'S204 ' + w + '×' + h + ' 第 2 关局内 ' + r.mons + ' 只小墨怪：眼睛那一条奶白像素 ' + r.eye + '、玫红 ' + r.pink + '（= 0）');
    ok(r.frameOk, 'S205 ' + w + '×' + h + ' 盘面：外框墨线 3.5、纸影色硬影 5、板底 #FFF3DA（第二节、第三节第 2 条）');
    // 落点预览：拖着五格竖条，要落下的 5 格各画一块正面色的预览；手上那块的硬影是 7
    const g2 = await page.evaluate(async () => {
      const G = window.__game; G.newPetLevel(13); G.skipCuts(); G.mode = 'play'; const g = G.g; g.hand[0] = G.core.PIECES['5v'];
      for (let k = 0; k < 81; k++) if (Math.floor(k / 9) >= 4 && k % 9 === 4) { g.board[k] = 0; g.mon[k] = null; }
      const f = G.fingerFor(g.hand[0], 4, 4); G.simDrag({ slot: 0, x: f.x, y: f.y, t0: -9 });
      await new Promise((r) => setTimeout(r, 300));
      G.freeze(true); G.setDrawLog(true, { tiles: true }); G.redraw(); const log = G.drawLog.slice(); G.setDrawLog(false); G.freeze(false); G.simDrag(null);
      return { ghosts: log.filter((e) => e.what === 'ghost').length, lifted: log.filter((e) => e.what === 'tile' && e.lift >= 6).length, still: log.filter((e) => e.what === 'tile' && !e.lift).length };
    });
    ok(g2.ghosts === 5 && g2.lifted >= 5 && g2.still > 0, 'S205 ' + w + '×' + h + ' 拖着五格竖条：落点预览 ' + g2.ghosts + ' 格（= 5），手上那块 ' + g2.lifted + ' 格硬影拉到 7，盘上的照旧');
    if (SHOTS) {
      const dir = path.join(__dirname, 'baseline', 'shots', 'skin2', w + 'x' + h); fs.mkdirSync(dir, { recursive: true });
      const L5 = require('./seg5_lib.js');
      await page.evaluate(() => window.__game.freeze(false));
      await L5.setState(page, ['70', L5.SAVE(), '(G) => { G.newPetLevel(13); G.skipCuts(); G.mode = "play"; const g = G.g; g.hand[3] = Object.assign({}, G.PG.SKILL_PIECE, { pet: "tongque", kind: "peck", n: 2, uses: 1, lv: 6, special: "skill" }); }'], 1300);
      await page.evaluate(() => { window.__game.freeze(true); window.__game.redraw(); });
      await page.screenshot({ path: path.join(dir, '70_宠物格里的技能块.png') });
      await page.evaluate(() => window.__game.freeze(false));
      await L5.setState(page, ['71', L5.SAVE(), '(G) => { G.newPetLevel(2); G.skipCuts(); G.mode = "play"; G.demoFly("monster", 58, 0.9); G.demoFly("monster", 61, 0.98); }'], 1180);
      await page.evaluate(() => { window.__game.freeze(true); window.__game.redraw(); });
      await page.screenshot({ path: path.join(dir, '71_墨怪飞向计数器半路.png') });
      await page.evaluate(() => window.__game.freeze(false));
    }
    await page.close();
  }
  ok(!errs.length, '没有报错' + (errs.length ? '：' + errs.slice(0, 2).join(' | ') : ''));
  await browser.close();
  console.log(pass + ' 项通过，' + fail + ' 项没过');
  process.exit(fail ? 1 : 0);
})();
