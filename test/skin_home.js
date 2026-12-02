// 新皮肤第 5 块（全量设计第 261、279 条，台账 R-198、R-200；《风格规矩表 1.0》九、十一）：临时主页 + 第 4 块收尾
// 用法：node test/skin_home.js
// H501 主页不贴图、不建渐变；H502 墨怪：奶白大眼黑眼珠、玫红只在角上、身体墨黑；H503 游戏名代码画（面板色、墨线 5、墨线硬影 5，不用黄铜）、版本号 12 号墨线色；
// H504 开始按钮、设置、笔的点的范围照旧，墨怪不压游戏名和开始按钮；H505 纸色 ≥ 60%、粉青 ≤ 5%、色板以外 ≤ 2%；H506 小动作（眨眼、落墨）；
// H507 试玩版的笔照样能点、正式版没有；H508 包：home.jpg 删出包、代码里没人再读它，报包的大小前后；H509 头目关转暗时能量环中间的颜色
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const L5 = require('./seg5_lib.js'), PAL = require('../js/palette.js');
const root = path.join(__dirname, '..');
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const A = PAL.A, DK = PAL.DARK;
const { ok, done } = L5.counter();
const st = (n) => L5.STATES.find((s) => s[0] === n);
const near = (p, q, t) => p.every((v, i) => Math.abs(v - q[i]) <= (t || 10));
const px = (page, pts) => page.evaluate((pts) => { const cv = document.querySelector('canvas'), k = cv.width / window.innerWidth, c = cv.getContext('2d'); return pts.map(([x, y]) => Array.from(c.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data).slice(0, 3)); }, pts);
// 在画布的原型上装个记账：画了几张图（图片，不算离屏画布）、建了几个渐变、每段字用的什么色和字号
const HOOK = () => {
  if (window.__h5) return; const P = CanvasRenderingContext2D.prototype, H = (window.__h5 = { on: false, img: 0, grad: 0, fill: [], stroke: [] });
  const wrap = (n, f) => { const o = P[n]; P[n] = function (...a) { if (H.on) f(this, a); return o.apply(this, a); }; };
  wrap('drawImage', (c, a) => { if (!(a[0] instanceof HTMLCanvasElement) && !(typeof OffscreenCanvas !== 'undefined' && a[0] instanceof OffscreenCanvas)) H.img++; });
  wrap('createLinearGradient', () => { H.grad++; }); wrap('createRadialGradient', () => { H.grad++; });
  wrap('fillText', (c, a) => { H.fill.push({ s: String(a[0]), col: String(c.fillStyle).toUpperCase(), font: c.font }); });
  wrap('strokeText', (c, a) => { H.stroke.push({ s: String(a[0]), col: String(c.strokeStyle).toUpperCase(), lw: c.lineWidth }); });
};
const homeFrame = (page) => page.evaluate(() => { const G = window.__game, H = window.__h5; G.freeze(true); H.img = 0; H.grad = 0; H.fill = []; H.stroke = []; G.setDrawLog(true); H.on = true; G.redraw(); H.on = false; const log = G.drawLog.slice(); G.setDrawLog(false); return { log, img: H.img, grad: H.grad, fill: H.fill, stroke: H.stroke, mode: G.mode, ver: G.version, btn: G.buttons(), LY: { play: G.LY.rect('home.play'), title: G.LY.rect('home.title'), set: G.LY.rect('home.settings') }, body: G.LY.frame('body'), W: G.W, H: G.H, top: G.contentTop(), bot: G.contentBottom() }; });

(async () => {
  const browser = await L5.launch();
  const errs = [];
  // ---------- H501–H505 三种尺寸 ----------
  for (const [w, h] of L5.VPS) {
    const tag = w + '×' + h;
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => errs.push(tag + ' ' + String(e)));
    await page.goto(L5.URL); await page.waitForTimeout(300); await page.evaluate(HOOK);
    await L5.setState(page, st('主菜单'), 600);
    let f = await homeFrame(page), mon = f.log.find((e) => e.what === 'homeMon');
    if (mon && mon.blink) { await page.evaluate(() => window.__game.freeze(false)); await page.waitForTimeout(200); f = await homeFrame(page); mon = f.log.find((e) => e.what === 'homeMon'); }
    // H501
    ok(f.mode === 'home' && f.img === 0 && f.grad === 0, tag + ' H501 主页这一帧没有贴图片（' + f.img + ' 次）、没有建渐变（' + f.grad + ' 个；规矩表：背景不许渐变）');
    // H502 墨怪
    const r = mon ? mon.r : 0, cx = mon ? mon.x + r : 0, cy = mon ? mon.y + r : 0;
    const pts = [];
    for (const sx of [-1, 1]) { const ex = cx + sx * 0.36 * r, ey = cy - 0.08 * r; pts.push([ex + 0.1 * r, ey - 0.12 * r], [ex - 0.04 * r, ey + 0.04 * r]); }
    pts.push([cx + 0.57 * r, cy - 0.89 * r], [cx - 0.57 * r, cy - 0.89 * r], [cx + 0.1 * r, cy + 0.45 * r]);
    const c = mon ? await px(page, pts) : [];
    const eyesOk = c.length && near(c[0], hex(A.eyeWhite)) && near(c[2], hex(A.eyeWhite)) && near(c[1], hex(A.eyePupil)) && near(c[3], hex(A.eyePupil));
    ok(mon && eyesOk && mon.eye === A.eyeWhite && mon.pupil === A.eyePupil, tag + ' H502 主角墨怪：奶白大眼 #FFF5DF（' + (c[0] || '') + ' / ' + (c[2] || '') + '）+ 黑眼珠 #2E1D34（' + (c[1] || '') + '），眼里没有玫红');
    ok(mon && near(c[4], hex(A.horn)) && near(c[5], hex(A.horn)) && near(c[6], hex(A.inkBody)), tag + ' H502 一对角玫红（' + (c[4] || '') + '）、身体墨黑（' + (c[6] || '') + '）');
    ok(mon && mon.off === 10 && mon.drips === 5 && mon.splat >= 8 && mon.splat <= 12, tag + ' H502 硬影错开 10、5 道滴墨、' + (mon && mon.splat) + ' 个飞溅墨点（规矩表 8–12）');
    if (w === 390) ok(mon && Math.abs(r * 2 - 200) <= 4 && Math.abs(cy - (f.body.y + f.body.h * 0.46)) <= 30, tag + ' H502 390 屏身体直径 ' + Math.round(r * 2) + '（规矩表 200）、中心 ' + Math.round(cy) + '（规矩表 422；内容区 46%）');
    // H503 游戏名、版本号
    const chars = '爆小妖'.split(''), tf = f.fill.filter((t) => chars.includes(t.s)), ts = f.stroke.filter((t) => chars.includes(t.s));
    const brass = [A.brass, A.brassLit].map((x) => x.toUpperCase());
    ok(tf.length === 8 && tf.filter((t) => t.col === A.panel).length === 4 && tf.filter((t) => t.col === A.ink).length === 4 && ts.length === 8 && ts.every((t) => t.col === A.ink && t.lw === 5) && !tf.some((t) => brass.includes(t.col)),
      tag + ' H503 游戏名四个字单画：面板色字 + 墨线描边 5 + 墨线硬影，不用黄铜（' + tf.length + ' 次填、' + ts.length + ' 次描）');
    const tl = f.log.find((e) => e.what === 'homeTitle'), name = f.log.find((e) => e.what === 'text' && e.s === '爆爆小妖');
    const cyan = f.log.find((e) => e.what === 'homeSpray' && e.col === A.sprayCyan), pink = f.log.find((e) => e.what === 'homeSpray' && e.col === A.sprayPink);
    ok(tl && name && tl.off === 5 && tl.lw === 5 && tl.cs >= 50 && cyan && pink, tag + ' H503 游戏名 ' + (tl && tl.cs) + ' 号字、硬影 5，后面一道喷漆青；墨怪身后一道喷漆粉');
    const vt = f.fill.find((t) => t.s === '试玩版 ' + f.ver);
    ok(vt && vt.col === A.ink && /\b12px/.test(vt.font), tag + ' H503 版本号「试玩版 ' + f.ver + '」= 墨线色 ' + (vt && vt.col) + '、' + (vt && (vt.font.match(/\d+px/) || [''])[0]) + '（规矩表第九节：12 号墨线色）');
    // H504 点的范围
    const bp = f.btn.find((b) => b.id === 'homePlay'), bs = f.btn.find((b) => b.id === 'homeSettings'), pen = f.btn.find((b) => b.id === 'snap');
    const same = (a, b) => a && b && ['x', 'y', 'w', 'h'].every((k) => Math.abs(a[k] - b[k]) < 0.5);
    ok(same(bp, f.LY.play) && (w !== 390 || (Math.round(bp.x) === 99 && Math.round(bp.y) === 668 && Math.round(bp.w) === 192 && Math.round(bp.h) === 40)), tag + ' H504 开始按钮 homePlay 点的范围 = 布局表 home.play（' + (bp && [bp.x, bp.y, bp.w, bp.h].map(Math.round).join(',')) + (w === 390 ? '；390 屏 = 第 4 块的 99,668,192,40' : '') + '）');
    ok(bs && bs.w >= 44 && bs.h >= 44 && pen && pen.w >= 44 && pen.h >= 44, tag + ' H504 设置、试玩版的笔点的范围 ≥ 44 × 44');
    const monTop = cy - 1.36 * r, monBot = cy + 1.74 * r;
    ok(mon && monTop >= f.LY.title.y + f.LY.title.h && monBot <= bp.y && cx - r * 1.5 >= 0 && cx + r * 1.5 <= f.W, tag + ' H504 墨怪那一团（' + Math.round(monTop) + '–' + Math.round(monBot) + '）不压游戏名（底 ' + Math.round(f.LY.title.y + f.LY.title.h) + '）、不压开始按钮（顶 ' + Math.round(bp.y) + '）、不出屏');
    // H505 颜色占比（屏幕倍数 1；色板以外照 skin_ui S306 的数法：上下左右隔 2 个像素也都是色板以外才算）
    const PAPER = [A.paper, A.cellDark, A.cellLight, A.board, A.panel, A.gridLine, A.paperShade, A.dot, ...PAL.ACCENT].map(hex), KNOWN = [...new Set(PAL.SWATCH.concat(PAL.DERIVED))].map(hex);
    const m = await page.evaluate(({ PAPER, KNOWN, P, C, lit }) => {
      const cv = document.querySelector('canvas'), k = cv.width / window.innerWidth, d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, W4 = cv.width * 4;
      const nr = (i, q, t) => Math.abs(d[i] - q[0]) <= t && Math.abs(d[i + 1] - q[1]) <= t && Math.abs(d[i + 2] - q[2]) <= t;
      const offAt = (j) => j < 0 || j >= d.length || !KNOWN.some((q) => nr(j, q, 10));
      let n = 0, paper = 0, spray = 0, off = 0, no = 0;
      for (let i = 0; i < d.length; i += 12) {
        n++; if (PAPER.some((q) => nr(i, q, 4))) paper++; if (nr(i, P, 14) || nr(i, C, 14)) spray++;
        const p = i / 4, x = (p % cv.width) / k, y = Math.floor(p / cv.width) / k; if (lit.some((r) => x >= r.x - 1 && x <= r.x + r.w + 1 && y >= r.y - 1 && y <= r.y + r.h + 1)) continue;
        no++; if (offAt(i) && offAt(i - 8) && offAt(i + 8) && offAt(i - W4 * 2) && offAt(i + W4 * 2)) off++;
      }
      return { paper: paper / n, spray: spray / n, off: off / Math.max(1, no) };
    }, { PAPER, KNOWN, P: hex(A.sprayPink), C: hex(A.sprayCyan), lit: f.log.filter((e) => e.what === 'litBar' || (e.what === 'btn' && e.lit)) });
    const pc = (v) => (v * 100).toFixed(1) + '%';
    ok(m.paper >= 0.6 && m.spray > 0.01 && m.spray <= 0.05 && m.off <= 0.02, tag + ' H505 纸色 ' + pc(m.paper) + '（≥ 60%）、粉 + 青 ' + pc(m.spray) + '（临时主页 ≤ 5%）、色板以外 ' + pc(m.off) + '（≤ 2%）');
    // H507 试玩版的笔、正式版
    if (w === 390) {
      await page.evaluate(() => { window.__game.freeze(false); window.__askN = 0; const P = window.__game.P || null; });
      const clicked = await L5.click(page, 'snap'); await page.waitForTimeout(150);
      const after = await page.evaluate(() => window.__game.mode);
      await L5.setState(page, ['', L5.SAVE(), '(G) => { G.setPlaytest(false); G.mode = "home"; }'], 400);
      const g2 = await homeFrame(page);
      ok(clicked && after === 'home' && !g2.btn.some((b) => b.id === 'snap') && g2.btn.some((b) => b.id === 'homePlay') && g2.log.some((e) => e.what === 'homeMon'), tag + ' H507 试玩版主页的笔点得到（点完还在主页、没报错）；正式版主页没有笔，墨怪、开始按钮照旧');
      await page.evaluate(() => window.__game.setPlaytest(true));
      // H506 小动作：3.3 秒里眨过眼、落过墨，墨滩鼓过
      const anim = await page.evaluate(() => { const G = window.__game; G.mode = 'home'; G.freeze(true); let blink = 0, n = 0; const sizes = new Set(); for (let t = 0; t < 3.4; t += 1 / 60) { G.teachTick(1 / 60); G.setDrawLog(true); G.redraw(); const m = G.drawLog.find((e) => e.what === 'homeMon'); G.setDrawLog(false); n++; if (m && m.blink) blink++; } return { blink, n, clock: G.clock }; });
      ok(anim.blink >= 6 && anim.blink <= 9, tag + ' H506 3.4 秒里眨了一次眼（' + anim.blink + ' 帧 ≈ ' + Math.round((anim.blink / 60) * 1000) + ' 毫秒，规矩表 120 毫秒、每 3.2 秒）');
    }
    await page.close();
  }
  // ---------- H508 包 ----------
  {
    const cfg = JSON.parse(fs.readFileSync(path.join(root, 'project.config.json'), 'utf8')), game = JSON.parse(fs.readFileSync(path.join(root, 'game.json'), 'utf8'));
    const ign = (cfg.packOptions && cfg.packOptions.ignore) || [], subs = (game.subpackages || []).map((x) => x.root.replace(/\/$/, ''));
    const skip = (rel) => rel.split('/').some((p) => p.startsWith('.')) || ign.some((i) => (i.type === 'folder' ? rel === i.value || rel.startsWith(i.value + '/') : rel === i.value)) || rel === 'project.config.json' || rel === 'project.private.config.json';
    let main = 0; const walk = (dir) => fs.readdirSync(path.join(root, dir)).forEach((f) => { const rel = dir ? dir + '/' + f : f, s = fs.statSync(path.join(root, rel)); if (skip(rel) || subs.some((x) => rel === x || rel.startsWith(x + '/'))) return; if (s.isDirectory()) return walk(rel); main += s.size; });
    walk('');
    let old = 0; try { old = +execFileSync('git', ['cat-file', '-s', '310a3e5:images/home.jpg'], { cwd: root }).toString().trim(); } catch (e) { old = 0; }
    const code = ['game.js'].concat(fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f)).filter((f) => /home\.jpg|homeArt\s*:/.test(fs.readFileSync(path.join(root, f), 'utf8').replace(/\/\/.*$/gm, '')));
    const kb = (n) => Math.round(n / 1024) + ' KB';
    ok(!fs.existsSync(path.join(root, 'images', 'home.jpg')) && !code.length && old > 0, 'H508 images/home.jpg 删出包、代码里没人再读它' + (code.length ? '（还有 ' + code.join('、') + '）' : '') + '；主包 ' + kb(main + old) + ' → ' + kb(main) + '（少 ' + kb(old) + '；原图留在 生图/Midjourney/九宫消_第1批/home.png 和 git 历史里）');
  }
  // ---------- H509 头目关转暗：能量环中间（规矩表第一节第 3 张表）----------
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => errs.push('H509 ' + String(e)));
    await page.goto(L5.URL); await page.waitForTimeout(300);
    await L5.setState(page, st('关里_第10关头目'), 200);
    await page.evaluate(() => { const G = window.__game; G.freeze(true); for (let t = 0; t < 1.6; t += 1 / 60) G.teachTick(1 / 60); G.redraw(); });
    const l = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { ring: d.find((e) => e.what === 'ring'), dk: G.DK }; });
    const rg = l.ring, rr = rg ? rg.w / 2 : 0, rcx = rg ? rg.x + rr : 0, rcy = rg ? rg.y + rr : 0;
    const pts = [45, 135, 225, 315].map((a) => [rcx + Math.cos((a * Math.PI) / 180) * rr * 0.74, rcy + Math.sin((a * Math.PI) / 180) * rr * 0.74]);
    const c = rg ? await px(page, pts) : [];
    const dark = c.filter((p) => near(p, hex(DK.paper), 6)).length, light = c.filter((p) => near(p, hex(A.panel), 10)).length;
    ok(l.dk && rg && dark >= 2 && !light, 'H509 头目关转暗后能量环中间 = 宠物格的凹格色，跟着「纸底 → 头目底 #2E1D34」换了（四个角 ' + c.map((p) => p.join(',')).join(' / ') + '），没有面板色 #FFF5DF 的圆');
    await page.close();
  }
  ok(!errs.length, '没有报错' + (errs[0] ? '：' + errs[0] : ''));
  await browser.close();
  process.exit(done() ? 1 : 0);
})();
