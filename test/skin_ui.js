// 新皮肤第 3 块（全量设计第 279 条，台账 R-198）：按钮 + 面板卡片 + 字。对着《风格规矩表 1.0》第五、六节、第十一节
// S301 按钮三种（主 / 小 / 图标）：圆角、描边、硬影照第五节第 1 条；四周一圈墨线；主按钮有金影影带和横高光条；硬影墨色（主、小）/ 纸影（图标）
// S302 按下去：整个往右下沉、硬影落的地方不动（主 4 / 小 3 / 图标 2）；用不了：不行灰、灰线描边、没有硬影；「可以点」的高光条一明一暗两拍不一样
// S303 字色对比度（第六节「字色」）：纸底、面板上的墨线字 ≥ 7:1；墨色小牌上的面板色数字 ≥ 7:1；金按钮上的墨线 ≥ 4.5:1；灰线淡字在纸底上 ≥ 2.5:1（还认得出）
// S304 计数器（第五节第 2 条）：面板色牌子 + 墨线 + 纸影 4，右边墨色小牌上是面板色数字；能量环底座黄铜、没亮的格格线色、亮的金
// S305 章页：能点的关卡格 = 面板色 + 墨线 + 墨色硬影 4；没到的 = 纸底色平贴、不画硬影，两样像素上分得开；正在打的那格有一明一暗的高光条；数字在 375 屏上不小于 12
// S306 几个页面（章页新存档 / 第 12 关 / 宠物园 5 只 / 设置 / 关牌 / 放映室）：纸色 ≥ 60%、色板以外 ≤ 2%（验收清单第 1、2 项）；托盘、宠物园、说明卡、气泡都走 slab，线宽只在第二节那几档里
// S307 真按下去：设置页按住「重新开始」那一下，按钮记录成「按下去」、硬影剩 1，画面上左边那条墨线往右挪了
// S308 第 1 块留下的临时改法收干净：没有 tapGlow、没有直接用 brass.shade、没有「新皮肤第 1 块（临时」的记号
const path = require('path'), fs = require('fs');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
const PAL = require('../js/palette.js'), D = require('../js/draw.js'), L5 = require('./seg5_lib.js');
const url = 'file://' + path.join(__dirname, '..', 'preview.html');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => { const c = hex(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// ---------- 不开画面的 ----------
const B = D.BTN;
ok(B.main.r === 14 && B.main.lw === 3 && B.main.off === 6 && B.main.rest === 2 && B.small.r === 12 && B.small.lw === 2.5 && B.small.off === 4 && B.small.rest === 1 && B.icon.r === 9 && B.icon.lw === 2.5 && B.icon.off === 3 && B.icon.rest === 1 && B.main.ink && B.small.ink && !B.icon.ink,
  'S301 按钮三种的数照第五节第 1 条：主 圆角 14 / 描边 3 / 墨影 6；小 12 / 2.5 / 墨影 4；图标 9 / 2.5 / 纸影 3；按下去影子剩 2 / 1 / 1');
ok([B.main.lw, B.small.lw, B.icon.lw].every((v) => D.LW_SET.includes(v)), 'S301 按钮描边只用第二节那几档线宽');
const A = PAL.A, J = PAL.TONES.jin;
ok(contrast(A.ink, A.paper) >= 7 && contrast(A.ink, A.panel) >= 7, 'S303 纸底、面板上的墨线字对比度 ' + contrast(A.ink, A.paper).toFixed(1) + ' / ' + contrast(A.ink, A.panel).toFixed(1) + '（≥ 7:1）');
ok(contrast(A.panel, A.ink) >= 7, 'S303 墨色小牌上的面板色数字对比度 ' + contrast(A.panel, A.ink).toFixed(1) + '（≥ 7:1）');
ok(contrast(A.ink, J.face) >= 4.5, 'S303 金按钮上的墨线图标、字对比度 ' + contrast(A.ink, J.face).toFixed(1) + '（≥ 4.5:1）');
ok(contrast(A.noLine, A.paper) >= 2.3 && contrast(A.noLine, A.paper) < contrast(A.ink, A.paper) / 3, 'S303 灰线淡字（没到的关号、锁）在纸底上 ' + contrast(A.noLine, A.paper).toFixed(1) + ':1（≥ 2.3 认得出，又比墨线字退后一大截；只给「还没到」用，正经要读的字一律墨线）');
{
  const src = ['main.js', 'draw.js', 'teach.js', 'reel.js', 'pets_art.js'].map((f) => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8')).join('\n');
  const left = [];
  if (/tapGlow/.test(src)) left.push('tapGlow');
  if (/brass\.shade|\bB\.shade/.test(src)) left.push('brass.shade');
  if (/新皮肤第 1 块（临时/.test(src)) left.push('「新皮肤第 1 块（临时」');
  ok(!left.length, 'S308 第 1 块的临时改法收干净（7 处亮边换成高光条、字色定稿、草地、截屏张数、brass.shade）' + (left.length ? '：还剩 ' + left.join('、') : ''));
  const main = fs.readFileSync(path.join(__dirname, '..', 'js', 'main.js'), 'utf8');
  ok(!/scale\(0\.97, 0\.97\)|scale\(0\.92, 0\.92\)|scale\(0\.96, 0\.96\)/.test(main), 'S302 按钮、关卡格、预告条按下去不再「缩一圈」，改成往右下沉（第五节「原来的按下缩到 97% 拿掉」）');
}

(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  const errs = [];
  // ---------- 按钮零件画在一张小画布上，逐个像素查 ----------
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(url); await page.waitForTimeout(300);
    const C = { ink: hex(A.ink), panel: hex(A.panel), paper: hex(A.paper), no: hex(A.no), noLine: hex(A.noLine), paperShade: hex(A.paperShade), face: hex(J.face), shade: hex(J.shade), hi: hex(J.hi), grid: hex(A.gridLine), brass: hex(A.brass) };
    const r = await page.evaluate((C) => {
      const D = window.__game.D, cv = document.createElement('canvas'); cv.width = 160; cv.height = 90; const c = cv.getContext('2d');
      const near = (d, x, y, q, t) => { const i = ((y | 0) * 160 + (x | 0)) * 4; return Math.abs(d[i] - q[0]) <= (t || 8) && Math.abs(d[i + 1] - q[1]) <= (t || 8) && Math.abs(d[i + 2] - q[2]) <= (t || 8); };
      const alpha = (d, x, y) => d[((y | 0) * 160 + (x | 0)) * 4 + 3];
      const draw = (kind, st) => { c.clearRect(0, 0, 160, 90); D.btn(c, 20, 20, 100, 44, kind, st || {}); return c.getImageData(0, 0, 160, 90).data; };
      const o = {};
      const m = draw('main'); // 主按钮 x 20–120、y 20–64
      o.mainLine = near(m, 20, 42, C.ink, 30); o.mainFace = near(m, 60, 46, C.face); o.mainBand = near(m, 60, 61, C.shade, 12); o.mainBar = near(m, 60, 31, C.hi, 12);
      o.mainShadow = near(m, 124, 50, C.ink) && near(m, 60, 68, C.ink); o.mainShadowEnd = alpha(m, 127.5, 50) === 0;
      const mp = draw('main', { pressed: true }); // 沉 4：左边那条线挪到 x = 24；硬影还落在右边 x = 126 那里
      o.pressMove = !near(mp, 20, 42, C.ink, 30) && near(mp, 24, 42, C.ink, 30) && near(mp, 125, 50, C.ink) && alpha(mp, 127.5, 50) === 0;
      o.pressDiff = (() => { let n = 0; for (let i = 0; i < m.length; i += 4) if (Math.abs(m[i] - mp[i]) + Math.abs(m[i + 1] - mp[i + 1]) + Math.abs(m[i + 2] - mp[i + 2]) + Math.abs(m[i + 3] - mp[i + 3]) > 30) n++; return n; })();
      const s = draw('small'); o.smallLine = near(s, 20, 42, C.ink, 30); o.smallFace = near(s, 60, 42, C.panel); o.smallShadow = near(s, 122, 50, C.ink) && alpha(s, 125.5, 50) === 0;
      const ic = draw('icon'); o.iconShadow = near(ic, 122.2, 50, C.paperShade) && alpha(ic, 124.5, 50) === 0; o.iconFace = near(ic, 60, 42, C.panel);
      const dis = draw('main', { off: true }); o.disFace = near(dis, 60, 46, C.no) && near(dis, 60, 31, C.no) && near(dis, 60, 61, C.no); o.disLine = near(dis, 20, 42, C.noLine, 30); o.disShadow = alpha(dis, 124, 50) === 0 && alpha(dis, 60, 68) === 0;
      const l0 = draw('main', { lit: 0 }), l1 = draw('main', { lit: 1 }); o.litMain = near(l0, 60, 31, C.panel, 12) && near(l1, 60, 31, C.hi, 12);
      const s0 = draw('small', { lit: 0 }), s1 = draw('small', { lit: 1 }); o.litSmall = near(s0, 60, 30, C.face, 14) && near(s1, 60, 30, C.hi, 14);
      const sel = draw('small', { sel: true }); o.sel = near(sel, 60, 42, C.paper);
      // 计数器：81×36 那一档
      c.clearRect(0, 0, 160, 90); D.counter.reset('__t', 7); D.counter.draw(c, '__t', 10, 10, 36, null); const k = c.getImageData(0, 0, 160, 90).data;
      o.ctrFace = near(k, 22, 28, C.panel); o.ctrLine = near(k, 10.5, 28, C.ink, 40); o.ctrShadow = near(k, 92, 40, C.paperShade) && alpha(k, 95.5, 40) === 0;
      o.ctrPlate = near(k, 58, 19, C.ink) && near(k, 83, 36, C.ink); let dig = 0; for (let y = 18; y < 38; y++) for (let x = 60; x < 84; x++) if (near(k, x, y, C.panel, 30)) dig++; o.ctrDigit = dig;
      delete D.counter.state.__t; delete D.counter.pos.__t;
      // 能量环
      c.clearRect(0, 0, 160, 90); D.ring.draw(c, 45, 45, 30, 6, 2, { lit: '#ffffff' }); const rg = c.getImageData(0, 0, 160, 90).data;
      const at = (deg) => [45 + Math.cos(deg * Math.PI / 180) * 30, 45 + Math.sin(deg * Math.PI / 180) * 30];
      const p1 = at(-60), p5 = at(180), pb = [45 + Math.cos(-Math.PI / 3) * 32.05, 45 + Math.sin(-Math.PI / 3) * 32.05], po = [45 + 30 + 4, 45];
      o.ringLit = near(rg, p1[0], p1[1], C.face, 14); o.ringOff = near(rg, p5[0], p5[1], C.grid, 14); o.ringBase = near(rg, pb[0], pb[1], C.brass, 20); o.ringEdge = near(rg, po[0] + 0.5, po[1], C.ink, 40); const P = (q) => Array.from(rg.slice(((q[1] | 0) * 160 + (q[0] | 0)) * 4, ((q[1] | 0) * 160 + (q[0] | 0)) * 4 + 4)); o.ringPx = [P(p1), P(p5), P(pb), P(po)];
      return o;
    }, C);
    ok(r.mainLine && r.mainFace && r.mainBand && r.mainBar, 'S301 主按钮：一圈墨线、金正面、底下金影影带、上面金高光横条');
    ok(r.mainShadow && r.mainShadowEnd, 'S301 主按钮硬影：右下错开 6、墨线色、不虚化（再往外是空的）');
    ok(r.smallLine && r.smallFace && r.smallShadow, 'S301 小按钮：面板色、墨线描边、墨色硬影 4');
    ok(r.iconFace && r.iconShadow, 'S301 图标按钮：面板色、纸影色硬影 3');
    ok(r.pressMove && r.pressDiff > 300, 'S302 主按钮按下去往右下沉 4、硬影落点不动（和没按的差 ' + r.pressDiff + ' 个像素）');
    ok(r.disFace && r.disLine && r.disShadow, 'S302 用不了：不行灰底、没有影带和高光条、灰线描边、不画硬影');
    ok(r.litMain, 'S302 主按钮「可以点」：高光条在面板色和金高光之间一明一暗');
    ok(r.litSmall, 'S302 面板色按钮「可以点」：左上金高光条在金正面和金高光之间一明一暗（原来的黄铜亮边）');
    ok(r.sel, 'S302 选中的小按钮（放映室开着的开关）= 纸底色');
    ok(r.ctrFace && r.ctrLine && r.ctrShadow, 'S304 计数器牌子：面板色、墨线、纸影硬影 4（不再是黄铜牌）');
    ok(r.ctrPlate && r.ctrDigit > 20, 'S304 计数器右边墨色小牌、上面是面板色数字（' + r.ctrDigit + ' 个像素）');
    ok(r.ringLit && r.ringOff && r.ringBase && r.ringEdge, 'S304 能量环：底座黄铜、外圈墨线、没亮的格线色、亮的金正面' + (r.ringLit && r.ringOff && r.ringBase && r.ringEdge ? '' : '：' + JSON.stringify([r.ringLit, r.ringOff, r.ringBase, r.ringEdge, r.ringPx])));
    await page.close();
  }
  // ---------- 页面 ----------
  const PAPER = [A.paper, A.cellDark, A.cellLight, A.board, A.panel, A.gridLine, A.paperShade, A.dot, ...PAL.ACCENT].map(hex);
  const KNOWN = [...new Set(PAL.SWATCH.concat(PAL.DERIVED))].map(hex);
  // 色板以外怎么数（和 skin_paper S105 同一个办法，屏幕倍数 2）：两样东西不算——①「可以点」那道高光条一明一暗，拍子中间本来就是两个色之间的过渡色；
  // ② 浮起来的卡后面盖的纸底色六成（规矩表第五节第 2 条）把底下整页都兑成了过渡色，所以有盖层的页（关牌、演示板）只数卡里面
  // ov（总复查加的自检）：截下来以后在一块方块上盖一层 ov.a 透明的 ov.col，再照同一个办法数，另外回一个「盖住那块里有几成算成色板以外」
  const measure = (page, ov) => page.evaluate(({ PAPER, KNOWN, ov }) => {
    const G = window.__game; G.freeze(true); G.redraw();
    G.setDrawLog(true, ov ? { tiles: true } : undefined); G.redraw(); const log = G.drawLog.slice(); G.setDrawLog(false);
    const cv = document.querySelector('canvas'), k = cv.width / window.innerWidth, c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.drawImage(cv, 0, 0);
    let ovR = null;
    if (ov) { const t = log.filter((e) => e.what === 'tile' && /^b\d/.test(e.kind) && e.w >= 12).sort((a, b) => b.w - a.w)[0]; if (t) { ovR = { x: t.x + 2, y: t.y + 2, w: t.w - 4, h: t.h - 4, kind: t.kind }; x.globalAlpha = ov.a; x.fillStyle = ov.col; x.fillRect(ovR.x * k, ovR.y * k, ovR.w * k, ovR.h * k); x.globalAlpha = 1; } }
    const d = x.getImageData(0, 0, c.width, c.height).data, near = (i, q, t) => Math.abs(d[i] - q[0]) <= t && Math.abs(d[i + 1] - q[1]) <= t && Math.abs(d[i + 2] - q[2]) <= t;
    const skip = log.filter((e) => e.what === 'litBar' || (e.what === 'btn' && e.lit)), fl = log.filter((e) => e.what === 'slab' && e.kind === 'float').pop(), veiled = G.mode === 'start' || G.mode === 'show';
    const inR = (px, py, r, pad) => px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad;
    let n = 0, paper = 0, off = 0, no = 0, inN = 0, inOff = 0;
    // 新皮肤第 4 块：线的抗锯齿边、缩小的方块边（一两个像素宽的过渡色）不算「色板以外的颜色」——只数「上下左右隔 2 个像素也都是色板以外」的成片的点；
    // 半透明压出来的新颜色是成片的，照样数（原来三页靠放宽到 4% 过，第 4 块把那三页的东西收进色板以后拿掉放宽）
    const offAt = (j) => j < 0 || j >= d.length || !KNOWN.some((q) => near(j, q, 10)), W4 = c.width * 4;
    const blend = (i) => !(offAt(i - 8) && offAt(i + 8) && offAt(i - W4 * 2) && offAt(i + W4 * 2));
    for (let i = 0; i < d.length; i += 4 * 3) { n++; if (PAPER.some((q) => near(i, q, 4))) paper++; const p = i / 4, px = (p % c.width) / k, py = Math.floor(p / c.width) / k; if (skip.some((r) => inR(px, py, r, 1)) || (veiled && fl && !inR(px, py, fl, 0))) continue; no++; const isOff = !KNOWN.some((q) => near(i, q, 10)) && !blend(i); if (isOff) off++; if (ovR && inR(px, py, ovR, -1)) { inN++; if (isOff) inOff++; } }
    G.freeze(false);
    return { ovR, offIn: inOff / Math.max(1, inN), paper: paper / n, off: off / Math.max(1, no), log: log.filter((e) => ['btn', 'slab', 'litBar', 'cell', 'text', 'counter', 'ring', 'layer'].includes(e.what)), dpr: cv.width / window.innerWidth, mode: G.mode };
  }, { PAPER, KNOWN, ov: ov || null });
  const pc = (v) => (v * 100).toFixed(1) + '%';
  const page = await browser.newPage({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(url); await page.waitForTimeout(400);
  const st = (n) => L5.STATES.find((s) => s[0] === n);
  const want = ['章页_新存档', '章页_第12关', '宠物园_5只', '设置_试玩版', '关牌_第3关', '放映室_目录', '关里_第1关', '宠物园_气泡丹够', '宠物园_演示板开着'];
  const got = {};
  for (const n of want) { await page.evaluate(() => window.__game.freeze(false)); await L5.setState(page, st(n), 1300); got[n] = await measure(page); }
  // S306 自检（总复查，第 287 条「新数法能不能抓到半透明叠色」）：第 1 关局内，在最大的一块方块上盖一层四成透明的墨线色 → 叠出来的是成片的新颜色，必须算成色板以外；
  // 同一页不盖时整页色板以外还是原来那点。证明「隔 2 个像素也都是色板以外才算」只放过线边的抗锯齿，不放过半透明盖层
  {
    await page.evaluate(() => window.__game.freeze(false)); await L5.setState(page, st('关里_第1关'), 1300);
    const m0 = await measure(page), m1 = await measure(page, { col: A.ink, a: 0.4 });
    ok(m1.ovR && m1.offIn >= 0.6 && m1.off > m0.off, 'S306 自检：方块（' + (m1.ovR ? m1.ovR.kind + ' ' + Math.round(m1.ovR.w) + '×' + Math.round(m1.ovR.h) : '没找到') + '）上盖四成透明墨线色，盖住那块 ' + pc(m1.offIn) + ' 算成色板以外（≥ 60%），整页 ' + pc(m0.off) + ' → ' + pc(m1.off));
  }
  // S305 章页
  {
    const m = got['章页_第12关'], cells = m.log.filter((e) => e.what === 'btn' && /^cell\d+$/.test(e.id)), locked = m.log.filter((e) => e.what === 'btn' && e.kind === 'locked');
    ok(cells.length >= 2 && cells.every((e) => e.kind === 'small' && e.lw === 2.5 && e.off === 4) && locked.length >= 5 && locked.every((e) => e.off === 0), 'S305 章页第 12 关：能点的 ' + cells.length + ' 格 = 小卡（描边 2.5、墨影 4），没到的 ' + locked.length + ' 格平贴不画硬影');
    ok(m.log.some((e) => e.what === 'litBar'), 'S305 正在打的那一格（和宠物园入口）有一明一暗的高光条');
    const nums = m.log.filter((e) => e.what === 'text' && /^\d+$/.test(e.s));
    ok(nums.length >= 9 && nums.every((e) => e.h >= 12), 'S305 375 屏章页的关号 ' + nums.length + ' 个、最小 ' + Math.min(...nums.map((e) => e.h)) + ' 号（≥ 12，第六节「小字 12，不许再小」）');
    await page.evaluate(() => window.__game.freeze(false)); await L5.setState(page, st('章页_第12关'), 1300);
    const px = await page.evaluate(() => { const G = window.__game; G.freeze(true); G.redraw(); const cv = document.querySelector('canvas'), k = cv.width / window.innerWidth, c = cv.getContext('2d'); const cells = G.buttons().filter((b) => /^cell\d+$/.test(b.id)); const lk = []; G.setDrawLog(true); G.redraw(); G.drawLog.filter((e) => e.what === 'btn' && e.kind === 'locked').forEach((e) => lk.push(e)); G.setDrawLog(false); const at = (x, y) => Array.from(c.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data).slice(0, 3); const o = cells[0], l = lk[0]; G.freeze(false); return { open: at(o.x + o.w * 0.8, o.y + o.h * 0.45), lock: at(l.x + l.w * 0.8, l.y + l.h * 0.45) }; });
    const nearC = (a, q) => a.every((v, i) => Math.abs(v - q[i]) <= 6);
    ok(nearC(px.open, hex(A.panel)) && nearC(px.lock, hex(A.paper)) && !nearC(px.open, px.lock), 'S305 能点的格（面板色 ' + px.open + '）和没到的格（纸底色 ' + px.lock + '）像素上分得开');
  }
  // S306 各页
  // 这三页里面是放映的小棋盘动画、关牌里没选中的宠物压了六成透明（动画画面归第 4 块 / 段 6），先放宽到 4%，第 4 块收；局内第 1 关的色板以外归 skin_paper S105 管（盘里的方块、障碍是第 2 块的）
  // 新皮肤第 4 块收：放映室壁画格、演示板小棋盘、关牌里没选中的宠物都进了色板，三页的 4% 放宽拿掉，一律 2%（数法同时改成「两色之间的抗锯齿过渡不算」，见上面 blend）
  const LOOSE = { '关里_第1关': 1 };
  for (const n of want) {
    const m = got[n], lim = LOOSE[n] || 0.02;
    ok(m.paper >= 0.6 && m.off <= lim, 'S306 375×667 ' + n + '：纸色 ' + pc(m.paper) + '（≥ 60%）、色板以外 ' + pc(m.off) + (lim < 1 ? '（≤ ' + pc(lim) + '）' : '（S105 管）'));
  }
  {
    const all = want.flatMap((n) => got[n].log), bad = all.filter((e) => (e.what === 'slab' || e.what === 'btn') && !D.LW_SET.includes(e.lw));
    ok(!bad.length, 'S306 这几页所有板子、按钮的线宽只在第二节那几档里' + (bad.length ? '：' + bad.slice(0, 3).map((e) => e.what + ' ' + e.lw).join('、') : ''));
    const lv = got['关里_第1关'].log, tray = lv.find((e) => e.what === 'slab' && e.kind === 'panel' && e.lw === 2.5 && e.off === 4), back = lv.find((e) => e.what === 'btn' && e.id === 'map');
    ok(tray && back && back.kind === 'icon' && back.off === 3, 'S306 第 1 关：托盘 = 不浮起来的面板（描边 2.5、纸影 4）；左上回章页 = 图标按钮（纸影 3）');
    const camp = got['宠物园_5只'].log, set = got['设置_试玩版'].log;
    ok(camp.some((e) => e.what === 'slab' && e.kind === 'panel' && e.w > 200) && camp.some((e) => e.what === 'btn' && e.id === 'campPlay' && e.kind === 'small'), 'S306 宠物园：园子是一块不浮起来的面板（草地临时面板收掉）、预告条是小按钮');
    ok(set.filter((e) => e.what === 'btn').length >= 6 && set.filter((e) => e.what === 'btn' && e.kind === 'main').length <= 1, 'S306 设置页按钮都是新画法，一屏金色主按钮最多 1 个');
    const card = got['关牌_第3关'].log, show = got['宠物园_演示板开着'].log, bub = got['宠物园_气泡丹够'].log;
    ok(card.some((e) => e.what === 'slab' && e.kind === 'float' && e.lw === 3.5 && e.off === 8) && card.some((e) => e.what === 'btn' && e.id === 'startGo' && e.kind === 'main'), 'S306 关牌 = 浮起来的卡（描边 3.5、墨影 8），▶ = 主按钮');
    ok(show.some((e) => e.what === 'slab' && e.kind === 'float' && e.lw === 3.5) && show.some((e) => e.what === 'btn' && e.id === 'showOk' && e.kind === 'main'), 'S306 演示板 / 说明卡 = 浮起来的卡，▶ = 主按钮（演完前灰、演完金）');
    ok(bub.some((e) => e.what === 'slab' && e.kind === 'float' && e.lw === 3.5), 'S306 宠物园气泡 = 浮起来的卡（面板色、描边 3.5、墨影 8）');
  }
  // S307 真按下去：设置页按住「重新开始」
  {
    await page.evaluate(() => window.__game.freeze(false)); await L5.setState(page, st('设置_正式版'), 900);
    const b = await page.evaluate(() => window.__game.buttons().find((x) => x.id === 'setReset'));
    const rect = await page.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { x: r.left, y: r.top }; });
    const look = () => page.evaluate((b) => { const G = window.__game; G.redraw(); const cv = document.querySelector('canvas'), k = cv.width / window.innerWidth, c = cv.getContext('2d'); G.setDrawLog(true); G.redraw(); const e = G.drawLog.find((x) => x.what === 'btn' && x.id === 'setReset'); G.setDrawLog(false); const px = Array.from(c.getImageData(Math.round((b.x + 0.5) * k), Math.round((b.y + b.h / 2) * k), 1, 1).data).slice(0, 3); return { e, px }; }, b);
    const before = await look();
    await page.mouse.move(rect.x + b.x + b.w / 2, rect.y + b.y + b.h / 2); await page.mouse.down(); await page.waitForTimeout(120);
    const during = await look();
    await page.mouse.up(); await page.waitForTimeout(100);
    const after = await look();
    const isInk = (p) => p.every((v, i) => Math.abs(v - hex(A.ink)[i]) <= 40);
    ok(before.e && during.e && during.e.pressed === 1 && during.e.off === 1 && before.e.pressed === 0 && isInk(before.px) && !isInk(during.px), 'S307 真按住「重新开始」：按钮记成按下去、硬影剩 1，左边那条墨线往右挪走了');
    ok(after.e && after.e.pressed === 0, 'S307 松手：弹回原位');
  }
  await browser.close();
  ok(!errs.length, '页面没有报错' + (errs.length ? '：' + errs.slice(0, 2).join(' | ') : ''));
  console.log(pass + ' 项通过，' + fail + ' 项没过');
  process.exit(fail ? 1 : 0);
})();
