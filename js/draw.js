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
const GREY = { base: PAL.grey, lit: PAL.grey, shade: PAL.greyDim, edge: L };
const OLD = { base: PAL.A.stone, lit: PAL.A.stone, shade: PAL.A.stone, edge: PAL.A.stoneLine }; // 新皮肤第 1 块：预放的旧块 = 障碍石色 + 石线（浅底上原来的面板色和空格分不清）；正式画法（没有影带、横白条、纸影）第 2 块做
const INK = { base: PAL.inkBody, lit: PAL.mix(PAL.inkBody, PAL.foe.base, 0.45), shade: PAL.inkShade, edge: L };

// ---------- 方块的高光：五行各一种形状（给色弱的人分，第三节第 1 项）----------
function highlight(c, e, s) {
  c.fillStyle = CREAM; c.strokeStyle = CREAM; c.lineCap = 'round';
  if (e === 0) { // 金：一道斜杠
    c.lineWidth = Math.max(1.2, s * 0.09); c.beginPath(); c.moveTo(s * 0.2, s * 0.42); c.lineTo(s * 0.42, s * 0.2); c.stroke();
  } else if (e === 2) { // 木：一片叶子
    c.save(); c.translate(s * 0.32, s * 0.3); c.rotate(-Math.PI / 4); c.beginPath(); c.ellipse(0, 0, s * 0.15, s * 0.065, 0, 0, Math.PI * 2); c.fill(); c.restore();
  } else if (e === 4) { // 水：一道弧
    c.lineWidth = Math.max(1.2, s * 0.075); c.beginPath(); c.arc(s * 0.48, s * 0.48, s * 0.27, Math.PI * 1.02, Math.PI * 1.48); c.stroke();
  } else if (e === 3) { // 火：一个火苗尖
    c.beginPath(); c.moveTo(s * 0.3, s * 0.13); c.quadraticCurveTo(s * 0.4, s * 0.3, s * 0.32, s * 0.4); c.quadraticCurveTo(s * 0.22, s * 0.42, s * 0.21, s * 0.33); c.quadraticCurveTo(s * 0.21, s * 0.24, s * 0.3, s * 0.13); c.fill();
  } else if (e === 1) { // 土：两个小圆点
    c.beginPath(); c.arc(s * 0.25, s * 0.27, s * 0.06, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(s * 0.4, s * 0.21, s * 0.045, 0, Math.PI * 2); c.fill();
  }
  c.lineCap = 'butt';
}
// 一块满格的方块（盘格描 1.5 像素，托盘小格描 1 像素）
function paintBlock(c, tn, s, state, e) {
  const lw = s >= 28 ? 1.5 : 1, rad = Math.max(2, s * 0.14), lit = state === 'lit';
  c.fillStyle = tn.edge; rrp(c, 0, 0, s, s, rad); c.fill();
  c.save(); rrp(c, lw, lw, s - lw * 2, s - lw * 2, rad - lw); c.clip();
  c.fillStyle = lit ? tn.lit : tn.base; c.fillRect(0, 0, s, s);
  const w = s * 0.16; c.fillStyle = lit ? tn.base : tn.shade; // 右下一条 L 形硬影
  c.fillRect(s - lw - w, 0, w + lw, s); c.fillRect(0, s - lw - w, s, w + lw);
  c.restore();
  if (s > 10 && e !== undefined && state !== 'dim') highlight(c, e, s);
}
// 坑：比别的格暗一层，内沿一圈影子（表里第 11 行「这格被挡着」）
function paintPit(c, s) {
  c.fillStyle = PAL.pit; rrp(c, 1, 1, s - 2, s - 2, Math.max(2, s * 0.1)); c.fill();
  c.fillStyle = L; c.fillRect(2, 2, s - 4, Math.max(1.5, s * 0.1)); c.fillRect(2, 2, Math.max(1.5, s * 0.1), s - 4);
}
function paintMetal(c, s, lit) { // 坑里坐一块金色的锭子（梯形，一道奶白高光）
  paintPit(c, s);
  const t = PAL.TONES.jin, top = s * 0.32, bot = s * 0.76, l = s * 0.14, r = s * 0.86, ins = s * 0.15;
  const path = () => { c.beginPath(); c.moveTo(l, bot); c.lineTo(r, bot); c.lineTo(r - ins, top); c.lineTo(l + ins, top); c.closePath(); };
  path(); c.fillStyle = t.edge; c.lineWidth = Math.max(1.5, s * 0.05); c.strokeStyle = t.edge; c.stroke();
  path(); c.fillStyle = lit ? t.lit : t.base; c.fill();
  c.fillStyle = lit ? t.base : t.shade; c.fillRect(l + 1, bot - (bot - top) * 0.3, r - l - 2, (bot - top) * 0.3 - 1);
  c.fillStyle = CREAM; c.fillRect(l + ins + s * 0.04, top + s * 0.06, (r - l - ins * 2) * 0.55, Math.max(1.2, s * 0.05));
}
function paintDirt(c, s, lit) { // 坑里一座土色的小土包，上面三粒石子
  paintPit(c, s);
  const t = PAL.TONES.tu;
  const hump = () => { c.beginPath(); c.moveTo(s * 0.12, s * 0.78); c.quadraticCurveTo(s * 0.26, s * 0.22, s * 0.52, s * 0.26); c.quadraticCurveTo(s * 0.8, s * 0.3, s * 0.88, s * 0.78); c.closePath(); };
  hump(); c.strokeStyle = t.edge; c.lineWidth = Math.max(1.5, s * 0.05); c.stroke();
  hump(); c.fillStyle = lit ? t.lit : t.base; c.fill();
  c.save(); hump(); c.clip(); c.fillStyle = lit ? t.base : t.shade; c.fillRect(s * 0.5, 0, s, s); c.restore();
  c.fillStyle = t.edge; [[0.34, 0.52, 0.05], [0.58, 0.46, 0.045], [0.48, 0.64, 0.04]].forEach(([x, y, r]) => { c.beginPath(); c.arc(s * x, s * y, s * r, 0, Math.PI * 2); c.fill(); });
}
function paintInk(c, s, state) { // 泥巴格、墨块：满格的紫黑色块，上沿往下淌两道泥，左上一道敌亮色的湿光
  paintBlock(c, state === 'lit' ? Object.assign({}, INK, { base: INK.lit }) : INK, s, '', undefined);
  c.fillStyle = PAL.inkShade; const lw = s >= 28 ? 1.5 : 1;
  [[0.3, 0.42], [0.62, 0.3]].forEach(([x, len]) => { c.fillRect(s * x - s * 0.05, lw, s * 0.1, s * len); c.beginPath(); c.arc(s * x, lw + s * len, s * 0.07, 0, Math.PI * 2); c.fill(); });
  c.strokeStyle = PAL.foe.lit; c.lineWidth = Math.max(1, s * 0.05); c.lineCap = 'round';
  c.beginPath(); c.arc(s * 0.5, s * 0.5, s * 0.33, Math.PI * 1.05, Math.PI * 1.42); c.stroke(); c.lineCap = 'butt';
}
function paintBrick(c, s) { // 冲锋关的砖：黄铜色，两行错开的砖缝，四角四颗铆钉，没有高光
  paintBlock(c, PAL.brass, s, '', undefined);
  const t = PAL.brass, lw = Math.max(1, s * 0.04);
  c.fillStyle = t.edge; c.fillRect(s * 0.08, s * 0.48, s * 0.84, lw);
  c.fillRect(s * 0.5 - lw / 2, s * 0.1, lw, s * 0.38); c.fillRect(s * 0.28 - lw / 2, s * 0.5, lw, s * 0.36); c.fillRect(s * 0.72 - lw / 2, s * 0.5, lw, s * 0.36);
  [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]].forEach(([x, y]) => { c.beginPath(); c.arc(s * x, s * y, Math.max(1, s * 0.05), 0, Math.PI * 2); c.fill(); });
}
function paintTile(c, kind, s, state) {
  const art = TILE_ART[kind];
  if (art && art.img) { c.drawImage(art.img, 0, 0, s, s); return; }
  if (/^b\d$/.test(kind)) { const e = +kind[1]; paintBlock(c, state === 'dim' ? GREY : PAL.elem(e), s, state, e); return; }
  if (kind === 'old') { paintBlock(c, state === 'dim' ? GREY : OLD, s, state, undefined); return; }
  if (kind === 'ink') { if (state === 'dim') paintBlock(c, GREY, s, '', undefined); else paintInk(c, s, state); return; }
  if (kind === 'metal') { paintMetal(c, s, state === 'lit'); return; }
  if (kind === 'dirt') { paintDirt(c, s, state === 'lit'); return; }
  if (kind === 'brick') { paintBrick(c, s); return; }
  if (kind === 'pit') { paintPit(c, s); return; }
}
// 方块颜色编号 → 零件名：0–4 五行；-1 预放的旧块；-2 墨块、-3 泥巴格（同一种画法）
const kindOf = (ci) => (ci === -2 || ci === -3 ? 'ink' : ci === -1 ? 'old' : 'b' + (ci >= 0 && ci <= 4 ? ci : 0));
function tile(ctx, kind, x, y, s, state, noLog) {
  state = state || '';
  if (!noLog) rec('tile', x, y, s, s, { kind, state });
  if (s <= 0.5) return;
  if (!mk) { ctx.save(); ctx.translate(x, y); paintTile(ctx, kind, s, state); ctx.restore(); return; }
  const S = s <= sizes.mini * 1.25 ? sizes.mini : s <= sizes.cell * 1.3 ? sizes.cell : Math.round(s);
  const key = kind + '|' + state + '|' + S;
  let cv = cache[key];
  if (!cv) {
    if (cacheN > 300) clearCache();
    const px = Math.max(2, Math.ceil(S * DPR));
    try { cv = mk(px, px); } catch (e) { cv = null; }
    if (!cv || !cv.getContext) { mk = null; ctx.save(); ctx.translate(x, y); ctx.scale(s / S, s / S); paintTile(ctx, kind, S, state); ctx.restore(); return; } // 开不出新画布（老机型内存紧）：以后不缓存，直接画
    const c = cv.getContext('2d'); c.scale(px / S, px / S); paintTile(c, kind, S, state);
    cache[key] = cv; cacheN++;
  }
  ctx.drawImage(cv, x, y, s, s);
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
    ctx.fillStyle = tn.lit; ctx.strokeStyle = tn.edge; ctx.lineWidth = Math.max(1, size * 0.035);
    ctx.beginPath(); ctx.ellipse(fx, fy, size * 0.11, size * 0.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (let t = -1; t <= 1; t++) { ctx.beginPath(); ctx.arc(fx + t * size * 0.085, fy - size * 0.2 - (t ? 0 : size * 0.03), size * 0.052, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  };
  one(-size * 0.16, size * 0.13); one(size * 0.16, -size * 0.1);
  ctx.restore();
}

// ---------- 符号 4：计数器（圆角黄铜牌：左边画被数的东西本身，右边一个奶白数字）----------
// state[id] = { n 画面上的数, oldN, bumpT 被撞的时刻 }。数不会自己变：只有 counter.hit（有东西飞过去撞上）才改
const counter = {
  state: {},
  reset(id, n) { counter.state[id] = { n, oldN: n, bumpT: -9 }; },
  hit(id, n) { const s = counter.state[id] || (counter.state[id] = { n, oldN: n, bumpT: -9 }); s.oldN = s.n; s.n = n; s.bumpT = now; rec('hit', 0, 0, 0, 0, { id, n }); },
  // 位置登记（飞过去撞的目标、界面编辑器、T414 查重叠）
  pos: {},
  draw(ctx, id, x, y, h, icon) {
    const s = counter.state[id]; if (!s) return;
    const w = h * 2.25, t = now - s.bumpT;
    const sq = t < 0 ? 1 : t < 0.07 ? 1 - 0.15 * (t / 0.07) : t < 0.15 ? 0.85 + 0.27 * ((t - 0.07) / 0.08) : t < 0.22 ? 1.12 - 0.12 * ((t - 0.15) / 0.07) : 1;
    counter.pos[id] = { x, y, w, h, cx: x + h * 0.55, cy: y + h / 2 };
    rec('counter', x, y, w, h, { id, n: s.n });
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(sq, sq); ctx.translate(-w / 2, -h / 2);
    const b = PAL.brass, r = h * 0.3;
    ctx.fillStyle = b.edge; rrp(ctx, 0, 0, w, h, r); ctx.fill();
    ctx.fillStyle = b.base; rrp(ctx, 1.5, 1.5, w - 3, h - 3, r - 1.5); ctx.fill();
    ctx.fillStyle = b.shade; rrp(ctx, 1.5, h * 0.66, w - 3, h * 0.34 - 1.5, r * 0.5); ctx.fill();
    ctx.fillStyle = PAL.a(CREAM, 0.55); ctx.fillRect(r, 3, w - r * 2, Math.max(1, h * 0.05));
    ctx.fillStyle = PAL.pit; rrp(ctx, h * 1.05, h * 0.14, w - h * 1.18, h * 0.72, h * 0.18); ctx.fill(); // 数字底下的凹槽
    if (icon) { ctx.save(); icon(ctx, h * 0.55, h * 0.5, h * 0.78); ctx.restore(); }
    const fs = Math.round(h * 0.6), nx = h * 1.05 + (w - h * 1.18) / 2, ny = h * 0.5 + 1;
    ctx.font = 'bold ' + fs + 'px "PingFang SC", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const digit = (v, dx, dy, rot, al) => { ctx.save(); ctx.globalAlpha *= al; ctx.translate(nx + dx, ny + dy); ctx.rotate(rot); ctx.lineWidth = 3; ctx.strokeStyle = L; ctx.strokeText(String(v), 0, 0); ctx.fillStyle = CREAM; ctx.fillText(String(v), 0, 0); ctx.restore(); };
    if (t >= 0 && t < 0.3 && s.oldN !== s.n) { const k = t / 0.3; digit(s.oldN, k * h * 0.7, -k * h * 0.9, k * 1.4, 1 - k); } // 旧数字被撞飞（往右上转着飞出去、变淡）
    if (t >= 0 && t < 0.06 && s.oldN !== s.n) { /* 新数字还没掉下来 */ }
    else if (t >= 0.06 && t < 0.24 && s.oldN !== s.n) { const k = (t - 0.06) / 0.18, e = 1 - Math.pow(1 - k, 3), bounce = k > 0.7 ? Math.sin(((k - 0.7) / 0.3) * Math.PI) * h * 0.06 : 0; ctx.save(); ctx.beginPath(); ctx.rect(h * 1.05, 0, w, h); ctx.clip(); digit(s.n, 0, -(1 - e) * h * 0.8 - bounce, 0, 1); ctx.restore(); }
    else digit(s.n, 0, 0, 0, 1);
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
  const R = PAL.roles(dark), off = OFF[kind] !== undefined ? OFF[kind] : 0;
  return { off, col: OFF_INK[kind] ? R.inkShadow : R.paperShadow };
}
// 一块板子：硬影 + 平涂 + 一圈线（面板、托盘、卡片、按钮的底子都是它）。o：{ face, line, lw, off, shadow（影子色）, kind（照 OFF 表取影子）, dark }
function slab(ctx, x, y, w, h, r, o) {
  o = o || {};
  const R = PAL.roles(o.dark), sh = o.kind ? shadow(o.kind, o.dark) : { off: o.off || 0, col: o.shadow || R.paperShadow };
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
// 胶带（第五节第 3 条）：60×26（逻辑像素，跟屏幕倍数走由调用的人乘），圆角 4，描边 1.5，可以斜着贴
function tape(ctx, cx, cy, w, h, ang, col) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang || 0);
  ctx.fillStyle = col; rrp(ctx, -w / 2, -h / 2, w, h, 4); ctx.fill();
  ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = LW.tape; rrp(ctx, -w / 2, -h / 2, w, h, 4); ctx.stroke();
  ctx.restore();
}
// ---------- 纸底 + 九宫暗纹（规矩表第八节第 1 条）：画一次存成一张图，之后只贴，不每帧重画 ----------
// 小格 13×13，每 3 格一条三格线（一个九宫 39×39）；细线宽 1、色 = 暗纹细线 #EBD4AC；三格线宽 1、色 = 这一章的点缀线色。只铺纸底，盘面、托盘、面板、卡片自己是实心的，盖在上面
const paperCache = { key: '', cv: null };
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
  if (paperCache.key !== key) {
    let cv = null; if (mk) { try { cv = mk(Math.max(1, Math.round(w * DPR)), Math.max(1, Math.round(h * DPR))); } catch (e) { cv = null; } }
    if (!cv || !cv.getContext) { paperCache.key = ''; paperCache.cv = null; paperTile(ctx, w, h, accent, dark); return; }
    const c = cv.getContext('2d'); c.scale(DPR, DPR); paperTile(c, w, h, accent, dark);
    paperCache.key = key; paperCache.cv = cv; paperCache.built = (paperCache.built || 0) + 1;
  }
  ctx.drawImage(paperCache.cv, 0, 0, w, h);
}

// ---------- 黄铜刻度环（第三节第 4 项，附录 A-5）：12 点钟方向起、顺时针，格数 = 攒满要消几排 ----------
// o：{ pop: [格号, 0–1 鼓到多大], flash: true 整圈闪亮, off: 从第几格起已经熄了（攒满后一格格熄）}
const ring = {
  draw(ctx, cx, cy, r, max, lit, tn, o) {
    o = o || {}; max = Math.max(1, max | 0);
    rec('ring', cx - r, cy - r, r * 2, r * 2, { max, lit });
    const w = Math.max(5, r * 0.18), gap = (3 * Math.PI) / 180, seg = (Math.PI * 2) / max, b = PAL.brass;
    ctx.lineWidth = w + 4; ctx.strokeStyle = b.edge; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = w + 1.5; ctx.strokeStyle = b.base; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < max; k++) {
      const a0 = -Math.PI / 2 + k * seg + gap / 2, a1 = a0 + seg - gap, on = o.flash !== undefined ? o.flash : k < lit;
      const pop = o.pop && o.pop[0] === k ? o.pop[1] : 0;
      ctx.lineWidth = w * (1 + pop * 0.45); ctx.strokeStyle = on ? tn.lit : PAL.greyDim;
      ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke();
    }
  },
  merge() { /* 段 6：升级后少一格的合并动画，这一段只留接口 */ },
};

module.exports = { LW, LW_SET, OFF, OFF_INK, unitOff, shadow, slab, layers, roundHi, barHi, hiPulse, tape, paper, paperBuilt: () => paperCache.built || 0, cacheCount: () => cacheN, init, setClock, setSizes, setLog, rec, tile, kindOf, TILE_ART, star, arrow, arcArrow, foot, counter, spray, stroke, ring, rrp, sizes: () => sizes };
