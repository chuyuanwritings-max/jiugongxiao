// 画零件（段 4，细设计附录 A-2）：方块 / 障碍 / 砖 / 坑、四个符号（爆炸星、箭头、脚印、计数器）、三样涂鸦零件（爆炸星、喷漆点、涂鸦线）、黄铜刻度环。
// 颜色全从 palette.js 取。main.js 只调用，不再自己拼路径。规矩：平涂 + 一层硬影 + 墨线描边 + 一道高光（新皮肤《风格规矩表 1.0》第三节；通用画法见下面「新皮肤第 1 块」那一节）。
// 方块、障碍第一次用时画到离屏小画布上存着，之后只 drawImage（保证 60 帧）。不用 shadowBlur，不每帧建渐变。
const PAL = require('./palette.js');
let mk = null, DPR = 1, now = 0, log = null;
let sizes = { cell: 40, mini: 22 };
const TILE_ART = {}; // 贴图槽：TILE_ART[kind] = { img }，有图就把图画进缓存，别处不用知道
const cache = {};
let cacheN = 0;
function init(o) { mk = o.makeCanvas || null; DPR = o.dpr || 1; }
function setClock(t) { now = t; }
function setSizes(cell, mini) { if (cell !== sizes.cell || mini !== sizes.mini) { sizes = { cell, mini }; clearCache(); } }
function clearCache() { for (const k in cache) delete cache[k]; cacheN = 0; }
// 测试用的画图记录（G.drawLog）：每画一个零件记 { what, x, y, w, h, ... }
let logTiles = false;
function setLog(arr, o) { log = arr; logTiles = !!(o && o.tiles); } // 方块零件每帧画几十块，默认不记（要查再开 tiles）
function rec(what, x, y, w, h, extra) {
  if (!log || (what === 'tile' && !logTiles)) return;
  const o = { what, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, w: Math.round(w * 10) / 10, h: Math.round(h * 10) / 10, t: Math.round(now * 1000) };
  if (extra) Object.assign(o, extra);
  log.push(o); if (log.length > 60000) log.splice(0, 10000);
}
function rrp(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}
const L = PAL.BASE.line, CREAM = PAL.BASE.cream;

// ---------- 新皮肤第 2 块：方块、障碍、泥巴格（《风格规矩表 1.0》第三节、第四节；全量设计第 272 条）----------
// 一格里：方块四边各留 padOf(s)（盘上 3、375 屏 2；托盘小格 1），四层 = 正面平涂 + 影带 + 左上高光（五种小图案）+ 墨线，再加往右下错开的墨色硬影（盘上 3、托盘 2、拖在手上 3→7）。
// 硬影会伸出这一格右下角一点点，所以缓存的小画布比格子大 MARGIN（画的时候照比例一起放大），格子坐标、点的范围都不变。
const padOf = (s) => (s >= 28 ? (s < 38 ? 2 : 3) : 1);
const isMini = (s) => s < 28;
const MARGIN = 8;
let lift = 0; // 拖在手上的方块：硬影错开多远（0 = 照盘上 / 托盘的默认值）。main.js 画手上那块前 setLift(…)，画完 setLift(0)
function setLift(v) { lift = Math.max(0, Math.min(OFF.drag, Math.round(v || 0))); }
// 方块高光的五种小图案（第 272 条，Cc 12-01 定 B）：面板色实心、不描边，画在框 (x, y, w, h) 里（离左 14%、离上 12%，框宽 34%、高 40%）；最细笔画不小于 2；托盘小方块省掉叶脉
// 金一道斜杠、木一片叶子、水一道弧、火一个火苗尖、土两个小圆点
function glyph(c, e, x, y, w, h, s) {
  const sw = Math.max(2, s * 0.09), mini = isMini(s);
  c.fillStyle = PAL.A.panel; c.strokeStyle = PAL.A.panel; c.lineCap = 'round'; c.lineJoin = 'round';
  if (e === 0) { c.lineWidth = sw; c.beginPath(); c.moveTo(x + w * 0.18, y + h * 0.84); c.lineTo(x + w * 0.82, y + h * 0.16); c.stroke(); }
  else if (e === 2) {
    const x0 = x + w * 0.08, y0 = y + h * 0.92, x1 = x + w * 0.94, y1 = y + h * 0.08;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x - w * 0.05, y + h * 0.1, x1, y1); c.quadraticCurveTo(x + w * 1.0, y + h * 0.95, x0, y0); c.fill();
    if (!mini) { c.strokeStyle = c.vein || PAL.A.panel; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0 + w * 0.12, y0 - h * 0.12); c.lineTo(x1 - w * 0.22, y1 + h * 0.22); c.stroke(); }
  } else if (e === 4) { c.lineWidth = sw; c.beginPath(); c.arc(x + w * 0.98, y + h * 0.98, Math.min(w, h) * 0.78, Math.PI * 1.02, Math.PI * 1.48); c.stroke(); }
  else if (e === 3) {
    const cx = x + w * 0.5, cy = y + h * 0.68, r = w * 0.36;
    c.beginPath(); c.moveTo(x + w * 0.58, y + h * 0.02); c.quadraticCurveTo(cx + r * 1.15, cy - r * 0.6, cx + r, cy); c.arc(cx, cy, r, 0, Math.PI); c.quadraticCurveTo(cx - r * 0.95, cy - r * 1.1, x + w * 0.58, y + h * 0.02); c.fill();
  } else if (e === 1) {
    c.beginPath(); c.arc(x + w * 0.34, y + h * 0.66, Math.max(1.6, w * 0.3), 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x + w * 0.78, y + h * 0.24, Math.max(1.2, w * 0.19), 0, Math.PI * 2); c.fill();
  }
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
// 一块方块：state 'lit'（这一排马上会消：正面换高光色）/ 'dim'（放不下：正面不行灰，去掉影带和高光，描边灰线）
// 新皮肤第 4 块：头目关 / 进化转暗时方块的描边、硬影换深墨（main.js 每帧照转暗的状态设；缓存键里带着）
// 同一个开关也是按钮、板子、计数器、能量环、按钮上的字没写 dark 时的默认（main.js 一处设，各处不用一个个传）
let darkTiles = false;
function setDark(b) { darkTiles = !!b; }
const dk = (v) => (v === undefined ? darkTiles : !!v);
function paintBlock(c, tn, s, state, e) {
  const p = padOf(s), b = s - p * 2, mini = isMini(s), dim = state === 'dim';
  const off = lift || (mini ? OFF.blockMini : OFF.block);
  const t = dim ? { face: PAL.A.no, shade: PAL.A.no, hi: PAL.A.no } : state === 'lit' ? { face: tn.hi || tn.lit, shade: tn.shade, hi: tn.face || tn.base } : tn;
  layers(c, p, p, b, b, t, {
    lw: mini ? LW.blockMini : LW.block, off, shadow: dim ? PAL.roles(darkTiles).noLine : PAL.roles(darkTiles).line, line: dim ? PAL.roles(darkTiles).noLine : PAL.roles(darkTiles).line, noHi: dim, noBand: dim, // 新皮肤第 4 块：转暗时方块的描边、硬影换深墨（正面色不变，规矩表第一节第 3 张表）
    hiShape: e !== undefined && !dim ? (cc, x, y, w, h) => { cc.vein = t.face; glyph(cc, e, x, y, w, h, b); cc.vein = null; } : undefined,
  });
}
// 障碍石（预放的旧块）：和方块同样大小、同样内边距；圆角 16%；没有影带；高光是一条横的白条（宽 50%、高 10%、透明度 18%）；纸影色硬影（自己宽度的 8%）；石线 1.5
function paintStone(c, s, state) {
  if (state === 'dim') { paintBlock(c, null, s, 'dim'); return; }
  const p = padOf(s), b = s - p * 2, r = b * 0.16, off = unitOff(b);
  c.fillStyle = PAL.roles(darkTiles).paperShadow; rrp(c, p + off, p + off, b, b, r); c.fill();
  c.fillStyle = PAL.roles(darkTiles).stone; rrp(c, p, p, b, b, r); c.fill(); // 新皮肤第 4 块：转暗 = #6E5866、描边深墨
  c.fillStyle = PAL.a(PAL.A.white, state === 'lit' ? 0.4 : 0.18); rrp(c, p + b * 0.14, p + b * 0.12, b * 0.5, b * 0.1, b * 0.05); c.fill();
  c.strokeStyle = PAL.roles(darkTiles).stoneLine; c.lineWidth = LW.stone; rrp(c, p, p, b, b, r); c.stroke();
}
// 坑：障碍坐的凹坑 = 纸影色，左上内沿一道灰线色的影（凹下去）
function paintPit(c, s) {
  const p = padOf(s), b = s - p * 2, r = b * 0.16, w = Math.max(1.5, b * 0.09);
  c.fillStyle = PAL.roles(darkTiles).paperShadow; rrp(c, p, p, b, b, r); c.fill(); // 新皮肤第 4 块：转暗时凹坑 = 深墨
  c.save(); rrp(c, p, p, b, b, r); c.clip(); c.fillStyle = PAL.roles(darkTiles).noLine; c.fillRect(p, p, b, w); c.fillRect(p, p, w, b); c.restore();
}
// 金属：坑里坐一块金色的锭子（四层：正面、贴底影带、左上高光条 + 白芯、墨线 1.5）
function paintMetal(c, s, lit) {
  paintPit(c, s);
  const t = PAL.TONES.jin, top = s * 0.3, bot = s * 0.76, l = s * 0.15, r = s * 0.85, ins = s * 0.13;
  const path = () => { c.beginPath(); c.moveTo(l, bot); c.lineTo(r, bot); c.lineTo(r - ins, top); c.lineTo(l + ins, top); c.closePath(); };
  path(); c.fillStyle = lit ? t.hi : t.face; c.fill();
  c.save(); path(); c.clip(); c.fillStyle = t.shade; c.fillRect(0, bot - (bot - top) * 0.32, s, s); c.restore();
  c.fillStyle = lit ? t.face : t.hi; rrp(c, l + ins + s * 0.03, top + s * 0.05, (r - l - ins * 2) * 0.5, Math.max(2, s * 0.08), s * 0.03); c.fill();
  c.fillStyle = PAL.A.white; rrp(c, l + ins + s * 0.05, top + s * 0.06, Math.max(1.5, s * 0.06), Math.max(1.2, s * 0.05), s * 0.02); c.fill();
  path(); c.strokeStyle = PAL.A.ink; c.lineWidth = LW.stone; c.lineJoin = 'round'; c.stroke(); c.lineJoin = 'miter';
}
// 土堆：坑里一座土色的小土包（正面、右下一块影、左上一个高光圆点、墨线 1.5），上面三粒墨色石子
function paintDirt(c, s, lit) {
  paintPit(c, s);
  const t = PAL.TONES.tu;
  const hump = () => { c.beginPath(); c.moveTo(s * 0.13, s * 0.78); c.quadraticCurveTo(s * 0.26, s * 0.22, s * 0.52, s * 0.26); c.quadraticCurveTo(s * 0.8, s * 0.3, s * 0.87, s * 0.78); c.closePath(); };
  hump(); c.fillStyle = lit ? t.hi : t.face; c.fill();
  c.save(); hump(); c.clip(); c.fillStyle = t.shade; c.fillRect(0, s * 0.6, s, s); c.restore();
  c.fillStyle = lit ? t.face : t.hi; c.beginPath(); c.arc(s * 0.33, s * 0.4, Math.max(1.6, s * 0.07), 0, Math.PI * 2); c.fill();
  hump(); c.strokeStyle = PAL.A.ink; c.lineWidth = LW.stone; c.lineJoin = 'round'; c.stroke(); c.lineJoin = 'miter';
  c.fillStyle = PAL.A.ink; [[0.5, 0.48, 0.045], [0.66, 0.54, 0.04], [0.42, 0.66, 0.035]].forEach(([x, y, r]) => { c.beginPath(); c.arc(s * x, s * y, Math.max(1, s * r), 0, Math.PI * 2); c.fill(); });
}
// 泥巴格、墨块：满格，墨怪身体色平涂，上沿往下淌两道墨滴色的泥，左上一道玫红湿光，墨线 2（托盘里 1.5）
function paintInk(c, s, state) {
  if (state === 'dim') { paintBlock(c, null, s, 'dim'); return; }
  const lw = isMini(s) ? LW.blockMini : LW.block, r = s * 0.18, lit = state === 'lit';
  const box = () => rrp(c, lw / 2, lw / 2, s - lw, s - lw, r);
  box(); c.fillStyle = lit ? PAL.A.inkDrip : PAL.A.inkBody; c.fill();
  c.save(); box(); c.clip(); c.fillStyle = lit ? PAL.A.inkBody : PAL.A.inkDrip;
  [[0.36, 0.42], [0.66, 0.3]].forEach(([x, len]) => { c.fillRect(s * x - s * 0.06, 0, s * 0.12, s * len); c.beginPath(); c.arc(s * x, s * len, s * 0.085, 0, Math.PI * 2); c.fill(); });
  c.restore();
  c.strokeStyle = PAL.A.horn; c.lineWidth = Math.max(2, s * 0.07); c.lineCap = 'round';
  c.beginPath(); c.arc(s * 0.5, s * 0.5, s * 0.32, Math.PI * 1.06, Math.PI * 1.36); c.stroke(); c.lineCap = 'butt';
  c.strokeStyle = PAL.A.ink; c.lineWidth = lw; box(); c.stroke();
}
// 冲锋关的砖：黄铜正面、左上一道黄铜亮的高光条（色板 A 里黄铜没有影色，所以不画影带），两行错开的墨线砖缝、四颗铆钉，墨线 2，纸影色硬影
function paintBrick(c, s) {
  const p = padOf(s), b = s - p * 2, off = unitOff(b);
  layers(c, p, p, b, b, { face: PAL.A.brass, shade: PAL.A.brass, hi: PAL.A.brassLit }, { lw: isMini(s) ? LW.blockMini : LW.block, off, shadow: PAL.A.paperShade, noBand: true,
    hiShape: (cc, x, y, w, h) => { cc.fillStyle = PAL.A.brassLit; rrp(cc, x, y, w * 1.4, Math.max(2, h * 0.22), 2); cc.fill(); } });
  const lw = 1; c.fillStyle = PAL.A.ink;
  c.fillRect(p + b * 0.08, p + b * 0.5 - lw / 2, b * 0.84, lw);
  c.fillRect(p + b * 0.5 - lw / 2, p + b * 0.5, lw, b * 0.4); c.fillRect(p + b * 0.28 - lw / 2, p + b * 0.12, lw, b * 0.38); c.fillRect(p + b * 0.72 - lw / 2, p + b * 0.12, lw, b * 0.38);
  [[0.16, 0.84], [0.84, 0.84]].forEach(([x, y]) => { c.beginPath(); c.arc(p + b * x, p + b * y, Math.max(1, b * 0.045), 0, Math.PI * 2); c.fill(); });
}
function paintTile(c, kind, s, state) {
  const art = TILE_ART[kind];
  if (art && art.img) { c.drawImage(art.img, 0, 0, s, s); return; }
  if (/^b\d$/.test(kind)) { const e = +kind[1]; paintBlock(c, PAL.elem(e), s, state, e); return; }
  if (kind === 'old') { paintStone(c, s, state); return; }
  if (kind === 'ink') { paintInk(c, s, state); return; }
  if (kind === 'metal') { paintMetal(c, s, state === 'lit'); return; }
  if (kind === 'dirt') { paintDirt(c, s, state === 'lit'); return; }
  if (kind === 'brick') { paintBrick(c, s); return; }
  if (kind === 'pit') { paintPit(c, s); return; }
}
// 落点预览（第四节）：要落下的那几格里画一块正面色、不描边的方块（四成），和方块同样的内边距、圆角
function ghost(ctx, x, y, s, tn, alpha) {
  const p = padOf(s), b = s - p * 2;
  rec('ghost', x, y, s, s);
  ctx.save(); ctx.globalAlpha *= alpha === undefined ? 0.4 : alpha; ctx.fillStyle = tn.face || tn.base; rrp(ctx, x + p, y + p, b, b, b * 0.18); ctx.fill(); ctx.restore();
}
// 方块颜色编号 → 零件名：0–4 五行；-1 预放的旧块；-2 墨块、-3 泥巴格（同一种画法）
const kindOf = (ci) => (ci === -2 || ci === -3 ? 'ink' : ci === -1 ? 'old' : 'b' + (ci >= 0 && ci <= 4 ? ci : 0));
function tile(ctx, kind, x, y, s, state, noLog) {
  state = state || '';
  if (!noLog) rec('tile', x, y, s, s, { kind, state, lift });
  if (s <= 0.5) return;
  if (!mk) { ctx.save(); ctx.translate(x, y); paintTile(ctx, kind, s, state); ctx.restore(); return; }
  const S = s <= sizes.mini * 1.25 ? sizes.mini : s <= sizes.cell * 1.3 ? sizes.cell : Math.round(s);
  const key = kind + '|' + state + '|' + S + '|' + lift + (darkTiles ? '|d' : '');
  let cv = cache[key];
  const T = S + MARGIN;
  if (!cv) {
    if (cacheN > 300) clearCache();
    const px = Math.max(2, Math.ceil(T * DPR));
    try { cv = mk(px, px); } catch (e) { cv = null; }
    if (!cv || !cv.getContext) { mk = null; ctx.save(); ctx.translate(x, y); ctx.scale(s / S, s / S); paintTile(ctx, kind, S, state); ctx.restore(); return; } // 开不出新画布（老机型内存紧）：以后不缓存，直接画
    const c = cv.getContext('2d'); c.scale(px / T, px / T); paintTile(c, kind, S, state);
    cache[key] = cv; cacheN++;
  }
  const k = s / S; ctx.drawImage(cv, x, y, T * k, T * k);
}

// ---------- 符号 1：爆炸星（八个尖、一长一短交错；平涂 + 深边 + 一道奶白高光）----------
function starPath(c, cx, cy, r) {
  c.beginPath();
  for (let n = 0; n < 16; n++) { const a = -Math.PI / 2 + (n * Math.PI) / 8, rr = n % 2 ? r * 0.44 : (n / 2) % 2 ? r * 0.72 : r; c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  c.closePath();
}
function star(ctx, cx, cy, r, tn, hollow) {
  rec('star', cx - r, cy - r, r * 2, r * 2, { hollow: !!hollow });
  if (r < 0.5) return;
  tn = tn || PAL.TONES.jin;
  if (!hollow && mk) { // 实心星提前画好存起来（同屏碎片多的时候保证 60 帧）：按 4 像素一档缓存
    const R = Math.max(4, Math.ceil(r / 4) * 4), key = 'star|' + tn.lit + '|' + R;
    let cv = cache[key];
    if (!cv) { if (cacheN > 300) clearCache(); const px = Math.ceil((R * 2 + 4) * DPR); try { cv = mk(px, px); } catch (e) { cv = null; } if (!cv || !cv.getContext) { mk = null; paintStar(ctx, cx, cy, r, tn); return; } const c = cv.getContext('2d'); c.scale(px / (R * 2 + 4), px / (R * 2 + 4)); paintStar(c, R + 2, R + 2, R, tn); cache[key] = cv; cacheN++; }
    const sz = (r / R) * (R * 2 + 4); ctx.drawImage(cv, cx - sz / 2, cy - sz / 2, sz, sz); return;
  }
  if (hollow) {
    starPath(ctx, cx, cy, r); ctx.lineJoin = 'round'; ctx.strokeStyle = tn.edge; ctx.lineWidth = Math.max(3, r * 0.22); ctx.stroke();
    starPath(ctx, cx, cy, r); ctx.strokeStyle = tn.lit; ctx.lineWidth = Math.max(1.5, r * 0.11); ctx.stroke(); ctx.lineJoin = 'miter';
    return;
  }
  paintStar(ctx, cx, cy, r, tn);
}
function paintStar(c, cx, cy, r, tn) {
  starPath(c, cx, cy, r); c.fillStyle = tn.lit; c.fill(); c.strokeStyle = tn.edge; c.lineWidth = Math.max(1, r * 0.1); c.stroke();
  if (r > 5) { c.strokeStyle = CREAM; c.lineWidth = Math.max(1, r * 0.12); c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - r * 0.3, cy - r * 0.05); c.lineTo(cx - r * 0.08, cy - r * 0.32); c.stroke(); c.lineCap = 'butt'; }
}
// ---------- 符号 2：箭头（粗短、三角头、方尾）----------
function arrow(ctx, cx, cy, len, ang, tn) {
  rec('arrow', cx - len / 2, cy - len / 2, len, len);
  tn = tn || PAL.TONES.jin;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang || 0);
  const w = len * 0.26, hw = len * 0.3;
  const path = () => { ctx.beginPath(); ctx.moveTo(-len / 2, -w / 2); ctx.lineTo(len * 0.05, -w / 2); ctx.lineTo(len * 0.05, -hw); ctx.lineTo(len / 2, 0); ctx.lineTo(len * 0.05, hw); ctx.lineTo(len * 0.05, w / 2); ctx.lineTo(-len / 2, w / 2); ctx.closePath(); };
  path(); ctx.fillStyle = tn.lit; ctx.fill(); ctx.strokeStyle = tn.edge; ctx.lineWidth = Math.max(1, len * 0.07); ctx.lineJoin = 'round'; ctx.stroke(); ctx.lineJoin = 'miter';
  if (len > 10) { ctx.fillStyle = CREAM; ctx.fillRect(-len * 0.42, -w * 0.32, len * 0.36, Math.max(1, w * 0.22)); }
  ctx.restore();
}
// 弧形箭头（小龟转块时旁边闪一道）
function arcArrow(ctx, cx, cy, r, a0, a1, tn) {
  tn = tn || PAL.TONES.shui;
  ctx.lineCap = 'round'; ctx.strokeStyle = tn.edge; ctx.lineWidth = Math.max(4, r * 0.24); ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke();
  ctx.strokeStyle = tn.lit; ctx.lineWidth = Math.max(2, r * 0.13); ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke(); ctx.lineCap = 'butt';
  arrow(ctx, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, r * 0.7, a1 + Math.PI / 2, tn);
}
// ---------- 符号 3：脚印（一个脚掌 + 三个趾，左右错开半步）。size = 一对脚印占多大（小墨怪约 0.5 格，头目 2 格）----------
function foot(ctx, cx, cy, size, ang, tn, alpha) {
  rec('foot', cx - size / 2, cy - size / 2, size, size);
  tn = tn || PAL.foe;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang || 0); if (alpha !== undefined) ctx.globalAlpha *= alpha;
  const one = (fx, fy) => {
    ctx.fillStyle = tn === PAL.foe ? PAL.A.inkBody : tn.lit; ctx.strokeStyle = tn === PAL.foe ? PAL.A.inkDrip : tn.edge; ctx.lineWidth = size >= 30 ? LW.fx : LW.dot; // 新皮肤第 2 块：墨怪的脚印 = 墨怪身体色（规矩表第一节），描一圈墨滴色（墨线落在墨黑上看不见），线宽 2（第二节）
    ctx.beginPath(); ctx.ellipse(fx, fy, size * 0.11, size * 0.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (let t = -1; t <= 1; t++) { ctx.beginPath(); ctx.arc(fx + t * size * 0.085, fy - size * 0.2 - (t ? 0 : size * 0.03), size * 0.052, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  };
  one(-size * 0.16, size * 0.13); one(size * 0.16, -size * 0.1);
  ctx.restore();
}

// ---------- 符号 4：计数器（新皮肤第 3 块，规矩表第五节第 2 条「计数器」）：面板色圆角牌 81×36（= 高 × 2.25）、圆角 9、描边 2.5、纸影 4；
// 左边画被数的东西本身，右边一块墨线色小牌 36×22、圆角 6，上面是面板色的数字（不描边）。被撞的那一下压一下 + 顺时针歪 6 度再回正（220 毫秒）----------
// state[id] = { n 画面上的数, oldN, bumpT 被撞的时刻 }。数不会自己变：只有 counter.hit（有东西飞过去撞上）才改
const counter = {
  state: {},
  reset(id, n) { counter.state[id] = { n, oldN: n, bumpT: -9 }; },
  hit(id, n) { const s = counter.state[id] || (counter.state[id] = { n, oldN: n, bumpT: -9 }); s.oldN = s.n; s.n = n; s.bumpT = now; rec('hit', 0, 0, 0, 0, { id, n }); },
  // 位置登记（飞过去撞的目标、界面编辑器、T414 查重叠）
  pos: {},
  draw(ctx, id, x, y, h, icon, dark) { // dark：头目关转暗（新皮肤第 4 块）：牌子 #3A2742、黄铜描边、深墨硬影；小牌 = 面板色、数字 = 暗面板色（PAL.DARK 的 text / panel 正好对调）
    const s = counter.state[id]; if (!s) return;
    const w = h * 2.25, t = now - s.bumpT;
    const sq = t < 0 ? 1 : t < 0.07 ? 1 - 0.15 * (t / 0.07) : t < 0.15 ? 0.85 + 0.27 * ((t - 0.07) / 0.08) : t < 0.22 ? 1.12 - 0.12 * ((t - 0.15) / 0.07) : 1;
    const tilt = t >= 0 && t < 0.22 ? Math.sin((t / 0.22) * Math.PI) * (6 * Math.PI / 180) : 0;
    counter.pos[id] = { x, y, w, h, cx: x + h * 0.55, cy: y + h / 2 };
    rec('counter', x, y, w, h, { id, n: s.n });
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(tilt); ctx.scale(sq, sq); ctx.translate(-w / 2, -h / 2);
    const R = PAL.roles(dk(dark)), r = h * 0.25, sh = Math.max(2, Math.round(h * OFF.panel / 36 * 2) / 2);
    ctx.fillStyle = R.paperShadow; rrp(ctx, sh, sh, w, h, r); ctx.fill();
    ctx.fillStyle = R.panel; rrp(ctx, 0, 0, w, h, r); ctx.fill();
    ctx.strokeStyle = R.frameLine; ctx.lineWidth = h >= 24 ? LW.panel : LW.blockMini; rrp(ctx, 0, 0, w, h, r); ctx.stroke();
    const pw = h, ph = h * 0.61, px = w - pw - h * 0.14, py = (h - ph) / 2; // 墨色小牌
    ctx.fillStyle = R.text; rrp(ctx, px, py, pw, ph, h * 0.17); ctx.fill();
    if (icon) { ctx.save(); icon(ctx, h * 0.55, h * 0.5, h * 0.78); ctx.restore(); }
    const fs = Math.max(9, Math.round(h * 0.52)), nx = px + pw / 2, ny = h * 0.5 + 1;
    ctx.font = 'bold ' + fs + 'px "PingFang SC", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const digit = (v, dx, dy, rot, al) => { ctx.save(); ctx.globalAlpha *= al; ctx.translate(nx + dx, ny + dy); ctx.rotate(rot); ctx.fillStyle = R.panel; ctx.fillText(String(v), 0, 0); ctx.restore(); };
    ctx.save(); rrp(ctx, px, py, pw, ph, h * 0.17); ctx.clip(); // 数字只在小牌里换（旧的飞出去、新的掉下来都不出牌）
    if (t >= 0 && t < 0.3 && s.oldN !== s.n) { const k = t / 0.3; digit(s.oldN, k * h * 0.7, -k * h * 0.9, k * 1.4, 1 - k); } // 旧数字被撞飞（往右上转着飞出去、变淡）
    if (t >= 0 && t < 0.06 && s.oldN !== s.n) { /* 新数字还没掉下来 */ }
    else if (t >= 0.06 && t < 0.24 && s.oldN !== s.n) { const k = (t - 0.06) / 0.18, e = 1 - Math.pow(1 - k, 3), bounce = k > 0.7 ? Math.sin(((k - 0.7) / 0.3) * Math.PI) * h * 0.06 : 0; digit(s.n, 0, -(1 - e) * h * 0.8 - bounce, 0, 1); }
    else digit(s.n, 0, 0, 0, 1);
    ctx.restore();
    ctx.restore();
    return { x, y, w, h };
  },
  // 段 6：播放器画的计数器（不登记位置、不碰游戏里那几块的状态）：since = 被撞以后过了几秒，画出来只跟它有关（任何一毫秒画两遍一样）
  drawAt(ctx, x, y, h, icon, n, oldN, since) {
    const ks = counter.state.__reel, kp = counter.pos.__reel;
    counter.state.__reel = { n, oldN: oldN === undefined ? n : oldN, bumpT: now - (since === undefined ? 9 : since) };
    const r = counter.draw(ctx, '__reel', x, y, h, icon);
    if (ks) counter.state.__reel = ks; else delete counter.state.__reel;
    if (kp) counter.pos.__reel = kp; else delete counter.pos.__reel;
    return r;
  },
};

// ---------- 涂鸦零件：喷漆点、涂鸦线（爆炸星就是符号 1）。每个特效最多两个色：一个五行亮色 + 奶白 ----------
function spray(ctx, x, y, r, col, seed, alpha) {
  const rnd = (n) => { const v = Math.sin((seed || 1) * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
  ctx.save(); if (alpha !== undefined) ctx.globalAlpha *= alpha; ctx.fillStyle = col;
  for (let n = 0; n < 5; n++) { const a = rnd(n) * Math.PI * 2, d = rnd(n + 9) * r, rr = r * (0.12 + rnd(n + 3) * 0.22); ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, rr, 0, Math.PI * 2); ctx.fill(); }
  const dx = x + (rnd(20) - 0.5) * r, dl = r * (0.5 + rnd(21) * 0.6); ctx.fillRect(dx - r * 0.06, y, r * 0.12, dl); ctx.beginPath(); ctx.arc(dx, y + dl, r * 0.1, 0, Math.PI * 2); ctx.fill(); // 一道往下淌的漆
  ctx.restore();
}
// pts：折线；prog 0–1 画到多少；起笔奶白、收笔 col（五行亮色）；粗细有变化
function stroke(ctx, pts, w, col, prog) {
  if (!pts || pts.length < 2) return;
  const n = pts.length - 1, upto = Math.max(0, Math.min(1, prog === undefined ? 1 : prog)) * n;
  ctx.lineCap = 'round';
  for (let i = 0; i < n && i < upto; i++) {
    const a = pts[i], b = pts[i + 1], k = Math.min(1, upto - i);
    ctx.strokeStyle = i / n < 0.35 ? CREAM : col; ctx.lineWidth = w * (0.65 + 0.35 * Math.sin(i * 1.7 + 0.5));
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k); ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

// ---------- 新皮肤第 1 块：线、硬影、高光的通用画法（《风格规矩表 1.0》第二、三节）----------
// 线宽和影子距离不跟屏幕大小变（三种屏一样）。颜色一律从 palette.js 取；头目关 / 进化转暗时传 dark: true，换成 PAL.DARK 那一套。
// 第 2 块（方块）、第 3 块（按钮、面板、卡片）照这里调；这一块只把数值和画法放好，具体的东西还没换过来。
// 线宽（第二节那张表）：外线 / 里面的线
const LW = {
  art: 3, artIn: 1.5, // 宠物、墨怪的大图 160–240
  card: 2, cardIn: 1, // 卡片上的宠物 96–120
  unit: 1.5, unitIn: 1, // 局内的宠物、墨怪（60 左右）；小头像 36–44 同一档
  face: 1, // 最小的图标脸 18–24（里面不画线）
  block: 2, blockMini: 1.5, stone: 1.5, // 盘面上的方块 / 托盘里的小方块 / 障碍石（高光和影带不描线）
  board: 3.5, boardBox: 2.5, boardCell: 1, // 盘面外框 / 3×3 大格线（墨线）/ 小格线（格线色）
  panel: 2.5, // 面板、托盘、计数器、图标按钮、小按钮
  float: 3.5, // 浮起来的卡（关牌、结算板、气泡）
  mainBtn: 3, // 主按钮（开始、回宠物园）
  icon: 2, // 图标的笔画（齿轮、地图、▶、笔），圆头
  fx: 2, // 爆炸星、喷漆花、箭头、脚印
  tape: 1.5, dot: 1, // 胶带、小墨点
  title: 5, // 只有游戏名的字描边
};
const LW_SET = [1, 1.5, 2, 2.5, 3, 3.5, 5]; // 全游戏只许出现这几档（验收清单第 7 项）
// 硬影：往右下 45 度错开（横竖挪一样多），不虚化、不透明（第三节第 2 条）。ink = 能按、能拖、浮起来的（墨色影）；否则摆着不动（纸色影）
const OFF = {
  blockMini: 2, block: 3, drag: 7, // 托盘里的小方块 / 盘面上的方块 / 拖在手上的方块
  iconBtn: 3, smallBtn: 4, mainBtn: 6, // 图标按钮 / 小按钮 / 主按钮
  panel: 4, board: 5, float: 8, // 托盘、计数器、不浮起来的面板 / 盘面 / 浮起来的卡
  homeMon: 10, // 临时主页的大墨怪
};
const OFF_INK = { blockMini: 1, block: 1, drag: 1, smallBtn: 1, mainBtn: 1, float: 1 };
// 局内的宠物、墨怪、障碍、丹：影子 = 自己宽度的 8%（纸影）
const unitOff = (w) => Math.max(1, Math.round(w * 0.08 * 2) / 2);
// 这一种东西的硬影：{ off 错开多远, col 影子色 }
function shadow(kind, dark) {
  const R = PAL.roles(dk(dark)), off = OFF[kind] !== undefined ? OFF[kind] : 0;
  return { off, col: OFF_INK[kind] ? R.inkShadow : R.paperShadow };
}
// 一块板子：硬影 + 平涂 + 一圈线（面板、托盘、卡片、按钮的底子都是它）。o：{ face, line, lw, off, shadow（影子色）, kind（照 OFF 表取影子）, dark }
function slab(ctx, x, y, w, h, r, o) {
  o = o || {};
  const R = PAL.roles(dk(o.dark)), sh = o.kind ? shadow(o.kind, o.dark) : { off: o.off || 0, col: o.shadow || R.paperShadow };
  const off = o.off !== undefined ? o.off : sh.off, lw = o.lw !== undefined ? o.lw : LW.panel;
  rec('slab', x, y, w, h, { lw, off, kind: o.kind || '' });
  if (off > 0) { ctx.fillStyle = o.shadow || sh.col; rrp(ctx, x + off, y + off, w, h, r); ctx.fill(); }
  ctx.fillStyle = o.face || R.panel; rrp(ctx, x, y, w, h, r); ctx.fill();
  if (lw > 0) { ctx.strokeStyle = o.line || R.frameLine; ctx.lineWidth = lw; rrp(ctx, x, y, w, h, r); ctx.stroke(); }
}
// 方的东西的四层（第三节第 1 条）：正面平涂 64%、影带 27%（贴底，左右各缩 8%，高 32%，圆角 12%）、高光 8%（左上竖条：离左 14%、离上 12%，宽 20%、高 40%，圆角 9%）、
// 白芯 1.4%（宽 8%、高 18%）、外面一圈墨线，再加往右下错开的硬影。tn = PAL.TONES 里的一组（或 { face, shade, hi }）。
// o：{ lw, off, shadow, r（圆角，默认边长 18%）, hiShape(c, x, y, w, h) 换高光的形状（第 2 块的五种小图案用）, noHi, noBand, dark }
function layers(ctx, x, y, w, h, tn, o) {
  o = o || {};
  const R = PAL.roles(o.dark), s = Math.min(w, h), r = o.r !== undefined ? o.r : s * 0.18, lw = o.lw !== undefined ? o.lw : LW.block, off = o.off !== undefined ? o.off : 0;
  if (off > 0) { ctx.fillStyle = o.shadow || R.inkShadow; rrp(ctx, x + off, y + off, w, h, r); ctx.fill(); }
  ctx.fillStyle = tn.face || tn.base; rrp(ctx, x, y, w, h, r); ctx.fill();
  if (!o.noBand) { ctx.fillStyle = tn.shade; rrp(ctx, x + w * 0.08, y + h * 0.62, w * 0.84, h * 0.32, s * 0.12); ctx.fill(); }
  if (!o.noHi) {
    if (o.hiShape) o.hiShape(ctx, x + w * 0.14, y + h * 0.12, w * 0.34, h * 0.4);
    else { ctx.fillStyle = tn.hi || tn.lit; rrp(ctx, x + w * 0.14, y + h * 0.12, w * 0.2, h * 0.4, s * 0.09); ctx.fill(); ctx.fillStyle = PAL.A.white; rrp(ctx, x + w * 0.17, y + h * 0.15, w * 0.08, h * 0.18, s * 0.04); ctx.fill(); }
  }
  if (lw > 0) { ctx.strokeStyle = o.line || R.line; ctx.lineWidth = lw; rrp(ctx, x, y, w, h, r); ctx.stroke(); }
}
// 圆的东西的高光（丹、墨怪、宠物的头）：左上一个圆点，直径 = 这样东西直径的 28%，圆心在中心往左 30%、往上 32%（按半径算）；里面再一个白点
function roundHi(ctx, cx, cy, r, col, white) {
  ctx.fillStyle = col || PAL.TONES.jin.hi; ctx.beginPath(); ctx.arc(cx - r * 0.3, cy - r * 0.32, r * 0.28, 0, Math.PI * 2); ctx.fill();
  if (white !== false) { ctx.fillStyle = PAL.A.white; ctx.beginPath(); ctx.arc(cx - r * 0.36, cy - r * 0.38, r * 0.12, 0, Math.PI * 2); ctx.fill(); }
}
// 主按钮的高光改成横的（第三节第 3 条）：离左右各 12、离上边 8、高 14、圆角 7
function barHi(ctx, x, y, w, h, col) { ctx.fillStyle = col || PAL.TONES.jin.hi; rrp(ctx, x + 12, y + 8, w - 24, Math.min(14, h * 0.25), 7); ctx.fill(); }
// 「可以点」= 按钮上那道高光一明一暗（段 4「一件事一种画法」第 17 行新画法，1.2 秒一轮）：k 0–1，在高光色和面板色之间走
const hiPulse = (tn, k) => PAL.mix((tn || PAL.TONES.jin).hi, PAL.A.panel, 1 - Math.max(0, Math.min(1, k)));
// ---------- 新皮肤第 3 块：按钮三种（规矩表第五节第 1 条）----------
// main 主按钮（开始、回宠物园、关牌的 ▶）：金正面、金影影带贴底高 18%、横高光条、圆角 14、描边 3、墨线硬影 6
// small 小按钮（设置页、换一组、试玩版按钮、宠物园入口这类面板色的按钮）：面板色、圆角 12、描边 2.5、墨线硬影 4
// icon 图标按钮（设置、回去、地图）：面板色、圆角 9、描边 2.5、纸影硬影 3
// 按下去：整个往右下沉（主 4 / 小 3 / 图标 2），影子只剩 2 / 1 / 1（硬影落的地方不动）；用不了：不行灰底、灰线描边、没有高光影带、不画硬影
// 「可以点」：主按钮的高光条在高光色和面板色之间一明一暗；面板色的按钮没有高光条，亮的时候左上加一道金色高光条、在金正面和金高光之间一明一暗（lit = 0–1 的拍子）
const BTN = {
  main: { r: 14, lw: LW.mainBtn, off: OFF.mainBtn, rest: 2, ink: true },
  small: { r: 12, lw: LW.panel, off: OFF.smallBtn, rest: 1, ink: true },
  icon: { r: 9, lw: LW.panel, off: OFF.iconBtn, rest: 1, ink: false },
};
// 亮的那道高光条：主按钮照第三节第 3 条（离左右 12、离上 8、高 14）；o.x0 = 左边让开多少（关卡格让开关号），o.h = 条高
function litBar(ctx, x, y, w, h, k, o) {
  o = o || {}; const J = PAL.TONES.jin, x0 = o.x0 !== undefined ? o.x0 : 12, bh = o.h || Math.min(14, h * 0.25);
  ctx.fillStyle = PAL.mix(J.face, J.hi, Math.max(0, Math.min(1, k))); rrp(ctx, x + x0, y + (o.top !== undefined ? o.top : 8), Math.max(4, w - x0 - 12), bh, Math.min(7, bh / 2)); ctx.fill();
  rec('litBar', x, y, w, h, { k: Math.round(k * 100) / 100 });
}
// 画一个按钮的底子。st：{ pressed, off（用不了）, lit（0–1 = 可以点、一明一暗的拍子；不写 = 不亮）, sel（选中：纸底色）, dark, id }。返回 { dx, dy }：按下去沉了多少，上面的图标跟着挪
// 新皮肤第 4 块（规矩表第五节第 1 条「按下去 60 毫秒内……松手 80 毫秒弹回」）：按下去那一帧马上沉一半（手指一碰就看得见），60 毫秒沉到底；
// 松手 80 毫秒弹回（先快后慢）。走真实时间（不跟游戏的钟：顿帧、冻住的时候按钮照样跟手）。没写 id 的（测试直接画的）不过渡，按下就到底
const press = {};
const wall = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) / 1000;
function pressK(id, down) {
  if (!id) return down ? 1 : 0;
  const t = wall(); let p = press[id];
  if (!p) { if (!down) return 0; p = press[id] = { down: false, t, k0: 0, k: 0 }; }
  if (p.down !== down) { p.down = down; p.t = t; p.k0 = p.k; }
  const e = t - p.t;
  p.k = down ? Math.min(1, Math.max(p.k0, 0.5) + (e / (BTN_MS.press / 1000)) * 0.5) : p.k0 * Math.pow(Math.max(0, 1 - e / (BTN_MS.release / 1000)), 2);
  if (!down && p.k <= 0.001) { delete press[id]; return 0; }
  return p.k;
}
const BTN_MS = { press: 60, release: 80 };
function btn(ctx, x, y, w, h, kind, st) {
  st = st || {}; const B = BTN[kind] || BTN.small, R = PAL.roles(dk(st.dark)), r = Math.min(B.r, h / 2), J = PAL.TONES.jin;
  const dis = !!st.off, lit = !dis && typeof st.lit === 'number', pk = dis ? 0 : pressK(st.id, !!st.pressed), d = Math.round((B.off - B.rest) * pk * 2) / 2, off = dis ? 0 : B.off - d, X = x + d, Y = y + d;
  rec('btn', x, y, w, h, { kind, lw: B.lw, off, pressed: d > 0 ? 1 : 0, dis: dis ? 1 : 0, lit: lit ? 1 : 0, sel: st.sel ? 1 : 0, id: st.id || '' });
  if (off > 0) { ctx.fillStyle = B.ink ? R.inkShadow : R.paperShadow; rrp(ctx, X + off, Y + off, w, h, r); ctx.fill(); }
  ctx.fillStyle = dis ? R.no : kind === 'main' ? J.face : st.sel ? R.paper : R.panel; rrp(ctx, X, Y, w, h, r); ctx.fill();
  if (!dis && kind === 'main') {
    ctx.save(); rrp(ctx, X, Y, w, h, r); ctx.clip(); ctx.fillStyle = J.shade; ctx.fillRect(X, Y + h * 0.82, w, h * 0.18 + 1); ctx.restore();
    barHi(ctx, X, Y, w, h, lit ? hiPulse(J, st.lit) : J.hi);
  } else if (lit) litBar(ctx, X, Y, w, h, st.lit, { h: Math.min(10, h * 0.2), top: Math.min(8, h * 0.14) });
  ctx.strokeStyle = dis ? R.noLine : R.frameLine; ctx.lineWidth = B.lw; rrp(ctx, X, Y, w, h, r); ctx.stroke();
  return { dx: d, dy: d };
}
// 字、图标的颜色：用不了 = 灰线，别的一律墨线（规矩表第六节字色：纸底、面板、金按钮上都是墨线）
const inkOf = (dis, dark) => (dis ? PAL.roles(dk(dark)).noLine : PAL.roles(dk(dark)).text);
// 胶带（第五节第 3 条）：60×26（逻辑像素，跟屏幕倍数走由调用的人乘），圆角 4，描边 1.5，可以斜着贴
function tape(ctx, cx, cy, w, h, ang, col) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang || 0);
  ctx.fillStyle = col; rrp(ctx, -w / 2, -h / 2, w, h, 4); ctx.fill();
  ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = LW.tape; rrp(ctx, -w / 2, -h / 2, w, h, 4); ctx.stroke();
  ctx.restore();
}
// ---------- 纸底 + 九宫暗纹（规矩表第八节第 1 条）：画一次存成一张图，之后只贴，不每帧重画 ----------
// 小格 13×13，每 3 格一条三格线（一个九宫 39×39）；细线宽 1、色 = 暗纹细线 #EBD4AC；三格线宽 1、色 = 这一章的点缀线色。只铺纸底，盘面、托盘、面板、卡片自己是实心的，盖在上面
const paperCache = { key: '', cv: null, slots: {} }; // 新皮肤第 4 块：平时、转暗两张都留着（漫墨那 360 毫秒两张一起贴，不许每帧重画）
function paperTile(c, w, h, accent, dark) {
  const R = PAL.roles(dark);
  c.fillStyle = R.paper; c.fillRect(0, 0, w, h);
  if (dark) return; // 头目关的暗底不画暗纹（第 4 块定）
  c.lineWidth = 1;
  c.strokeStyle = PAL.A.dot; c.beginPath();
  for (let x = 13; x < w; x += 13) if (x % 39) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, h); }
  for (let y = 13; y < h; y += 13) if (y % 39) { c.moveTo(0, y + 0.5); c.lineTo(w, y + 0.5); }
  c.stroke();
  c.strokeStyle = accent || PAL.A.gridLine; c.beginPath();
  for (let x = 39; x < w; x += 39) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, h); }
  for (let y = 39; y < h; y += 39) { c.moveTo(0, y + 0.5); c.lineTo(w, y + 0.5); }
  c.stroke();
}
// 整屏的纸底：画好的图（离屏画布）贴上去。开不出新画布（老机型内存紧）就每次直接画（只有平涂 + 几十条线）
function paper(ctx, w, h, accent, dark) {
  const key = (accent || '') + '|' + (dark ? 1 : 0) + '|' + w + 'x' + h + '@' + DPR;
  rec('paper', 0, 0, w, h, { accent: accent || '', dark: !!dark });
  if (paperCache.key !== key && paperCache.slots[key]) { paperCache.key = key; paperCache.cv = paperCache.slots[key]; }
  if (paperCache.key !== key) {
    let cv = null; if (mk) { try { cv = mk(Math.max(1, Math.round(w * DPR)), Math.max(1, Math.round(h * DPR))); } catch (e) { cv = null; } }
    if (!cv || !cv.getContext) { paperCache.key = ''; paperCache.cv = null; paperTile(ctx, w, h, accent, dark); return; }
    const c = cv.getContext('2d'); c.scale(DPR, DPR); paperTile(c, w, h, accent, dark);
    if (Object.keys(paperCache.slots).length >= 4) paperCache.slots = {};
    paperCache.key = key; paperCache.cv = cv; paperCache.slots[key] = cv; paperCache.built = (paperCache.built || 0) + 1;
  }
  ctx.drawImage(paperCache.cv, 0, 0, w, h);
}

// ---------- 黄铜刻度环（第三节第 4 项，附录 A-5）：12 点钟方向起、顺时针，格数 = 攒满要消几排 ----------
// o：{ pop: [格号, 0–1 鼓到多大], flash: true 整圈闪亮, off: 从第几格起已经熄了（攒满后一格格熄）}
const ring = {
  draw(ctx, cx, cy, r, max, lit, tn, o) {
    o = o || {}; max = Math.max(1, max | 0);
    rec('ring', cx - r, cy - r, r * 2, r * 2, { max, lit });
    // 新皮肤第 3 块（规矩表第一节色表）：底座 = 黄铜、外面一圈墨线；没亮的格 = 格线色，亮起来的格 = 金正面（色表「金 … 亮起来的能量环格」）
    const R = PAL.roles(dk(o.dark)), w = Math.max(5, r * 0.18), gap = (4 * Math.PI) / 180, seg = (Math.PI * 2) / max, J = PAL.TONES.jin;
    ctx.lineWidth = w + 2 * LW.panel; ctx.strokeStyle = R.frameLine; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = w; ctx.strokeStyle = PAL.A.brass; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < max; k++) {
      const a0 = -Math.PI / 2 + k * seg + gap / 2, a1 = a0 + seg - gap, on = o.flash !== undefined ? o.flash : k < lit;
      const pop = o.pop && o.pop[0] === k ? o.pop[1] : 0;
      ctx.lineWidth = Math.max(2.5, w * 0.5) * (1 + pop * 0.45); ctx.strokeStyle = on ? (o.flash ? J.hi : J.face) : R.gridLine;
      ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke();
    }
  },
  merge() { /* 段 6：升级后少一格的合并动画，这一段只留接口 */ },
};

module.exports = { BTN, BTN_MS, pressK, setDark, isDark: () => darkTiles, btn, litBar, inkOf, padOf, setLift, ghost, glyph, LW, LW_SET, OFF, OFF_INK, unitOff, shadow, slab, layers, roundHi, barHi, hiPulse, tape, paper, paperBuilt: () => paperCache.built || 0, cacheCount: () => cacheN, init, setClock, setSizes, setLog, rec, tile, kindOf, TILE_ART, star, arrow, arcArrow, foot, counter, spray, stroke, ring, rrp, sizes: () => sizes };
