// 宠物 / 墨怪的画法表（段 4 第 10 步，细设计第三节第 13–15 项、附录 A-6）。加一只宠物 = 填一行。
// 这一段画的全是代码占位：目的只有三个——颜色对、符号对、剪影对。三个样子的剪影不一样（比例变、姿态变、换型，不是加装备）；
// 同一只的五行主色、招牌部位、眼睛颜色不变。动作全靠整只一起动（跳、压扁、歪头、抖），不拆手脚，所以以后换上 MJ 的图动作原样能用。
// 贴图槽规矩：透明底 PNG 512×512（小头像 96×96）；脚底踩在 (50%, 88%)，整只画在中间 80%；脸朝左前方，光从左上来。
// img / imgTiny 写上文件名（放 images/ 里）就自动换上，别的代码不用动。
const PAL = require('./palette.js');
const CREAM = PAL.BASE.cream, LINE = PAL.BASE.line, B = PAL.brass;

// body：bird 鸟 / quad 四脚兽 / worm 虫 / cocoon 茧 / wing 蝶 / shell 龟；heads 几头身；box 剪影宽高（格）；sig 招牌部位；mech 黄铜零件；eye 圆 / 锐
const PET_ART = {
  tongque: { elem: 0, stage: 1, body: 'bird', heads: 2.5, box: [1, 1], sig: { part: 'crest', n: 1 }, mech: ['chest'], eye: 'round', img: '', imgTiny: '' },
  jinchique: { elem: 0, stage: 2, body: 'bird', heads: 3.2, box: [1.1, 1.3], sig: { part: 'crest', n: 3 }, mech: ['shoulder'], eye: 'sharp', img: '', imgTiny: '' },
  dapeng: { elem: 0, stage: 3, body: 'bird', heads: 4, box: [1.6, 1.4], sig: { part: 'crest', n: 5 }, mech: ['chestLight'], eye: 'sharp', wings: 'spread', img: '', imgTiny: '' },
  baozhu: { elem: 1, stage: 1, body: 'quad', heads: 2.5, box: [1, 0.8], sig: { part: 'scale', n: 3 }, mech: ['claw'], eye: 'round', img: '', imgTiny: '' },
  baozhuwang: { elem: 1, stage: 2, body: 'quad', heads: 3.2, box: [1.4, 1], sig: { part: 'scale', n: 6 }, mech: ['claw'], eye: 'round', img: '', imgTiny: '' },
  dilong: { elem: 1, stage: 3, body: 'quad', heads: 4, box: [1.3, 1.5], sig: { part: 'scale', n: 9 }, mech: ['drill', 'horn'], eye: 'sharp', serpent: true, img: '', imgTiny: '' },
  modou: { elem: 2, stage: 1, body: 'worm', heads: 2.5, box: [1, 0.7], sig: { part: 'antenna', n: 2 }, mech: ['spool'], eye: 'round', img: '', imgTiny: '' },
  canjian: { elem: 2, stage: 2, body: 'cocoon', heads: 3, box: [0.8, 1.2], sig: { part: 'antenna', n: 2 }, mech: ['buckle'], eye: 'round', img: '', imgTiny: '' },
  hudie: { elem: 2, stage: 3, body: 'wing', heads: 4, box: [1.5, 1.3], sig: { part: 'antenna', n: 2 }, mech: ['gearVein'], eye: 'round', img: '', imgTiny: '' },
  huli: { elem: 3, stage: 1, body: 'quad', heads: 2.5, box: [1, 1], sig: { part: 'tail', n: 1 }, mech: ['collar'], eye: 'round', sit: true, img: '', imgTiny: '' },
  sanweihu: { elem: 3, stage: 2, body: 'quad', heads: 3.4, box: [1.4, 1.1], sig: { part: 'tail', n: 3 }, mech: ['earPlate'], eye: 'sharp', img: '', imgTiny: '' },
  jiuweihu: { elem: 3, stage: 3, body: 'quad', heads: 4, box: [1.7, 1.5], sig: { part: 'tail', n: 9 }, mech: ['headpiece'], eye: 'sharp', tails: 9, sit: true, img: '', imgTiny: '' },
  lvgui: { elem: 4, stage: 1, body: 'shell', heads: 2.5, box: [1, 0.8], sig: { part: 'shell', n: 1 }, mech: ['valve'], eye: 'round', img: '', imgTiny: '' },
  dagui: { elem: 4, stage: 2, body: 'shell', heads: 3.2, box: [1.3, 1.1], sig: { part: 'shell', n: 1 }, mech: ['pipes'], eye: 'round', img: '', imgTiny: '' },
  xuanwu: { elem: 4, stage: 3, body: 'shell', heads: 4, box: [1.5, 1.4], sig: { part: 'shell', n: 1 }, mech: ['pipes'], eye: 'sharp', snake: true, img: '', imgTiny: '' },
};
// 墨怪、头目：同样的表和贴图槽
const MON_ART = {
  ink: { img: '' }, moss: { img: '' }, sticky: { img: '' }, boss_spit: { img: '' }, boss_mud: { img: '' },
};

let mk = null, DPR = 1, loadImage = null;
const imgs = {}, cache = {};
function init(o) {
  mk = o.makeCanvas || null; DPR = o.dpr || 1; loadImage = o.loadImage || null;
  if (loadImage) Object.keys(MON_ART).forEach((k) => { const n = MON_ART[k].img; if (n) loadImage('images/' + n, (im) => { MON_ART[k].im = im; }); }); // 墨怪、头目的贴图槽
  if (loadImage) Object.keys(PET_ART).forEach((id) => ['img', 'imgTiny'].forEach((f) => { const n = PET_ART[id][f]; if (n) loadImage('images/' + n, (im) => { imgs[id + f] = im; clear(); }); }));
}
function clear() { for (const k in cache) delete cache[k]; }
// 测试用：直接塞一张图进贴图槽
function setImg(id, im, tiny) { imgs[id + (tiny ? 'imgTiny' : 'img')] = im; clear(); }

// ---------- 画法小工具：单位坐标（整只占 0–1 的方框，脚底在 0.5, 0.88）----------
let c = null, U = 1; // 当前画布、1 单位 = 几像素
const lw = () => Math.max(1.1, 2.2 / U * (U < 40 ? 1.5 : 1)) * 1; // 描边粗细（单位）：小图粗一点
function shape(path, tn, noShade) {
  if (!noShade) { path(); c.fillStyle = tn.shade; c.fill(); c.save(); path(); c.clip(); c.translate(-0.035, -0.035); path(); c.fillStyle = tn.base; c.fill(); c.restore(); }
  else { path(); c.fillStyle = tn.base; c.fill(); }
  path(); c.strokeStyle = tn.edge; c.lineWidth = lw() / U * 1.2; c.lineJoin = 'round'; c.stroke();
}
const E = (x, y, rx, ry, rot) => () => { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); };
const Cc = (x, y, r) => E(x, y, r, r);
const P = (pts) => () => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const flat = (path, col) => { path(); c.fillStyle = col; c.fill(); };
const line = (pts, col, w) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); c.lineCap = 'butt'; };
function eye(x, y, kind, tn) {
  if (kind === 'sharp') { line([[x - 0.04, y - 0.015], [x + 0.035, y + 0.012]], LINE, Math.max(0.03, 2.4 / U)); return; }
  flat(Cc(x, y, Math.max(0.03, 1.6 / U)), LINE);
  if (U > 30) flat(Cc(x - 0.01, y - 0.012, 0.011), CREAM);
}
const legs = (xs, y0, y1, col, w) => xs.forEach((x) => line([[x, y0], [x, y1]], col, w));

// ---------- 15 个样子 ----------
const DRAW = {
  tongque(T, d, tiny) {
    shape(P([[0.7, 0.6], [0.88, 0.52], [0.82, 0.72]]), T);
    shape(E(0.53, 0.64, 0.25, 0.22), T);
    flat(E(0.47, 0.7, 0.13, 0.11), CREAM);
    if (!tiny) shape(E(0.63, 0.62, 0.12, 0.08, -0.3), T);
    shape(P([[0.42, 0.26], [0.49, 0.08], [0.53, 0.27]]), T); // 冠：1 根
    shape(Cc(0.42, 0.4, 0.17), T);
    flat(E(0.38, 0.44, 0.08, 0.07), CREAM);
    shape(P([[0.25, 0.43], [0.32, 0.38], [0.33, 0.47]]), B);
    if (!tiny) shape(() => { c.beginPath(); c.rect(0.4, 0.57, 0.12, 0.09); }, B); // 胸前 1 片黄铜甲
    if (!tiny) legs([0.47, 0.58], 0.83, 0.88, B.edge, 0.03);
    eye(0.39, 0.38, d.eye, T);
  },
  jinchique(T, d, tiny) {
    shape(P([[0.6, 0.68], [0.88, 0.86], [0.8, 0.9], [0.55, 0.78]]), T);
    shape(E(0.52, 0.58, 0.14, 0.26, 0.18), T);
    flat(E(0.47, 0.62, 0.07, 0.16, 0.18), CREAM);
    shape(P([[0.5, 0.4], [0.86, 0.56], [0.92, 0.78], [0.62, 0.64]]), T); // 翅膀尖往后掠
    if (!tiny) shape(E(0.56, 0.44, 0.07, 0.05), B); // 肩甲长进翅膀根
    [[0.48, 0.18, 0.68, 0.06], [0.5, 0.21, 0.72, 0.13], [0.5, 0.24, 0.7, 0.2]].forEach(([x0, y0, x1, y1]) => shape(P([[x0, y0 - 0.02], [x1, y1], [x0 + 0.02, y0 + 0.03]]), T)); // 冠羽 3 根往后倒
    shape(Cc(0.43, 0.27, 0.12), T);
    flat(E(0.4, 0.31, 0.06, 0.05), CREAM);
    shape(P([[0.26, 0.29], [0.34, 0.23], [0.34, 0.33]]), B);
    if (!tiny) legs([0.48, 0.56], 0.82, 0.88, B.edge, 0.03);
    eye(0.4, 0.26, d.eye, T);
  },
  dapeng(T, d, tiny) {
    shape(P([[0.46, 0.42], [0.04, 0.16], [0.08, 0.32], [0.0, 0.36], [0.1, 0.46], [0.04, 0.52], [0.42, 0.58]]), T); // 翅膀完全展开
    shape(P([[0.54, 0.42], [0.96, 0.16], [0.92, 0.32], [1.0, 0.36], [0.9, 0.46], [0.96, 0.52], [0.58, 0.58]]), T);
    [[0.42, 0.93], [0.5, 0.97], [0.58, 0.93]].forEach(([x, y]) => shape(P([[0.47, 0.7], [x, y], [0.53, 0.7]]), T)); // 长尾羽
    shape(E(0.5, 0.56, 0.12, 0.2), T);
    flat(E(0.48, 0.6, 0.06, 0.13), CREAM);
    shape(P([[0.38, 0.22], [0.4, 0.08], [0.45, 0.18], [0.5, 0.04], [0.55, 0.18], [0.6, 0.08], [0.6, 0.24]]), T); // 冠羽成一顶冠
    shape(Cc(0.47, 0.29, 0.1), T);
    shape(P([[0.31, 0.31], [0.38, 0.26], [0.38, 0.34]]), B);
    flat(Cc(0.5, 0.5, 0.04), T.lit); if (!tiny) flat(Cc(0.49, 0.49, 0.015), CREAM); // 胸口一点光
    eye(0.44, 0.28, d.eye, T);
  },
  baozhu(T, d, tiny) { // 缩成半个球，背上 3 片大鳞甲，短鼻子，小爪
    shape(() => { c.beginPath(); c.arc(0.54, 0.84, 0.33, Math.PI, 0); c.closePath(); }, T);
    [[0.34, 0.66], [0.54, 0.58], [0.74, 0.66]].forEach(([x, y]) => shape(E(x, y, 0.13, 0.11), T));
    shape(Cc(0.25, 0.73, 0.11), T);
    shape(P([[0.17, 0.7], [0.07, 0.78], [0.18, 0.8]]), T);
    if (!tiny) [[0.32, 0.84], [0.66, 0.84]].forEach(([x, y]) => shape(P([[x - 0.04, y], [x + 0.04, y], [x, y + 0.05]]), B)); // 黄铜小爪
    eye(0.23, 0.7, d.eye, T);
  },
  baozhuwang(T, d, tiny) { // 四脚站着，身子拉长，背上一排 6 片鳞，长尾巴，前爪变大
    shape(P([[0.72, 0.5], [0.97, 0.64], [0.95, 0.74], [0.7, 0.64]]), T);
    [0.3, 0.4, 0.62, 0.72].forEach((x) => shape(() => { c.beginPath(); c.rect(x - 0.035, 0.6, 0.07, 0.24); }, T));
    shape(E(0.5, 0.55, 0.32, 0.16), T);
    for (let i = 0; i < 6; i++) { const x = 0.26 + i * 0.095; shape(E(x, 0.44 + Math.abs(i - 2.5) * 0.012, 0.06, 0.05), T); }
    shape(P([[0.22, 0.48], [0.05, 0.6], [0.22, 0.64]]), T);
    if (!tiny) [0.3, 0.4].forEach((x) => shape(P([[x - 0.06, 0.84], [x + 0.05, 0.84], [x - 0.03, 0.9]]), B)); // 前爪变大
    eye(0.18, 0.54, d.eye, T);
  },
  dilong(T, d, tiny) { // 身子立起来成 S 形，全身鳞甲，头上有角，尾巴尖是个钻头
    const s = () => { c.beginPath(); c.moveTo(0.72, 0.86); c.bezierCurveTo(1.0, 0.66, 0.2, 0.62, 0.42, 0.24); };
    s(); c.strokeStyle = T.edge; c.lineWidth = 0.21; c.lineCap = 'round'; c.stroke();
    s(); c.strokeStyle = T.base; c.lineWidth = 0.17; c.stroke();
    s(); c.strokeStyle = T.shade; c.lineWidth = 0.05; c.save(); c.translate(0.03, 0.02); s(); c.stroke(); c.restore(); c.lineCap = 'butt';
    if (!tiny) for (let i = 1; i < 8; i++) { const t = i / 8, x = Math.pow(1 - t, 3) * 0.72 + 3 * Math.pow(1 - t, 2) * t * 1.0 + 3 * (1 - t) * t * t * 0.2 + t * t * t * 0.42, y = Math.pow(1 - t, 3) * 0.86 + 3 * Math.pow(1 - t, 2) * t * 0.66 + 3 * (1 - t) * t * t * 0.62 + t * t * t * 0.24; c.beginPath(); c.arc(x, y, 0.045, Math.PI * 1.1, Math.PI * 1.9); c.strokeStyle = T.edge; c.lineWidth = 0.018; c.stroke(); }
    shape(P([[0.74, 0.84], [0.9, 0.95], [0.8, 0.8]]), B); // 钻头
    [[0.4, 0.14, 0.34, 0.02], [0.5, 0.14, 0.56, 0.02]].forEach(([x0, y0, x1, y1]) => shape(P([[x0 - 0.03, y0], [x1, y1], [x0 + 0.03, y0 + 0.01]]), B)); // 角
    shape(E(0.4, 0.2, 0.13, 0.09, -0.2), T);
    shape(P([[0.29, 0.19], [0.18, 0.24], [0.3, 0.26]]), T);
    eye(0.37, 0.18, d.eye, T);
  },
  modou(T, d, tiny) { // 三节胖身子，两根触角，背上背一个黄铜线轴
    shape(Cc(0.7, 0.72, 0.13), T); shape(Cc(0.53, 0.68, 0.15), T);
    if (!tiny) { shape(() => { c.beginPath(); c.rect(0.47, 0.44, 0.14, 0.1); }, B); flat(E(0.47, 0.49, 0.025, 0.07), B.edge); flat(E(0.61, 0.49, 0.025, 0.07), B.edge); } // 黄铜线轴
    shape(Cc(0.35, 0.65, 0.16), T);
    flat(E(0.3, 0.69, 0.07, 0.06), CREAM);
    line([[0.3, 0.52], [0.22, 0.34]], T.edge, 0.025); line([[0.38, 0.5], [0.4, 0.32]], T.edge, 0.025);
    flat(Cc(0.22, 0.34, 0.03), T.lit); flat(Cc(0.4, 0.32, 0.03), T.lit);
    eye(0.29, 0.62, d.eye, T);
  },
  canjian(T, d, tiny) { // 竖着的椭圆茧，外面缠几道丝、扣着黄铜搭扣，触角和眼睛从上面露出来
    line([[0.44, 0.24], [0.36, 0.08]], T.edge, 0.025); line([[0.54, 0.24], [0.6, 0.08]], T.edge, 0.025);
    flat(Cc(0.36, 0.08, 0.028), T.lit); flat(Cc(0.6, 0.08, 0.028), T.lit);
    shape(Cc(0.49, 0.28, 0.1), T);
    shape(E(0.5, 0.58, 0.22, 0.31), T);
    if (!tiny) [0.46, 0.58, 0.7].forEach((y) => { c.beginPath(); c.ellipse(0.5, y, 0.22, 0.05, 0.15, 0, Math.PI); c.strokeStyle = T.lit; c.lineWidth = 0.02; c.stroke(); });
    shape(() => { c.beginPath(); c.rect(0.44, 0.6, 0.12, 0.08); }, B);
    eye(0.45, 0.28, d.eye, T); eye(0.53, 0.28, d.eye, T);
  },
  hudie(T, d, tiny) { // 四片大翅膀（翅脉是齿轮纹），身子细，长触角
    shape(E(0.29, 0.4, 0.25, 0.19, -0.5), T); shape(E(0.71, 0.4, 0.25, 0.19, 0.5), T);
    shape(E(0.33, 0.68, 0.16, 0.13, 0.5), T); shape(E(0.67, 0.68, 0.16, 0.13, -0.5), T);
    if (!tiny) [[0.27, 0.38, 0.08], [0.73, 0.38, 0.08], [0.33, 0.68, 0.05], [0.67, 0.68, 0.05]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.strokeStyle = T.edge; c.lineWidth = 0.018; c.stroke(); for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; flat(Cc(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.012), T.edge); } });
    shape(E(0.5, 0.56, 0.05, 0.26), B);
    line([[0.47, 0.32], [0.34, 0.06]], LINE, 0.02); line([[0.53, 0.32], [0.66, 0.06]], LINE, 0.02);
    flat(Cc(0.34, 0.06, 0.025), T.lit); flat(Cc(0.66, 0.06, 0.025), T.lit);
    eye(0.48, 0.34, d.eye, T);
  },
  huli(T, d, tiny) { // 坐着，大耳朵，1 条尾巴、尖上一团火，脖子上黄铜项圈
    shape(P([[0.62, 0.86], [0.86, 0.74], [0.92, 0.5], [0.82, 0.44], [0.78, 0.66], [0.6, 0.76]]), T);
    shape(P([[0.82, 0.48], [0.88, 0.3], [0.96, 0.46], [0.92, 0.52]]), PAL.tone(T.lit, CREAM)); // 尖上一团火
    shape(E(0.54, 0.66, 0.18, 0.22), T);
    flat(E(0.47, 0.68, 0.08, 0.13), CREAM);
    shape(P([[0.31, 0.3], [0.28, 0.08], [0.42, 0.24]]), T); shape(P([[0.45, 0.24], [0.52, 0.06], [0.57, 0.28]]), T);
    shape(Cc(0.42, 0.38, 0.15), T);
    shape(P([[0.3, 0.36], [0.17, 0.45], [0.32, 0.48]]), T);
    flat(E(0.36, 0.44, 0.07, 0.05), CREAM);
    if (!tiny) shape(E(0.46, 0.53, 0.13, 0.035), B); // 黄铜项圈
    eye(0.38, 0.36, d.eye, T);
  },
  sanweihu(T, d, tiny) { // 四脚站着，身子修长，3 条尾巴扇开，嘴变长，耳朵上有甲片
    [[0.98, 0.28], [1.0, 0.48], [0.96, 0.68]].forEach(([x, y]) => { shape(P([[0.7, 0.5], [x, y], [x - 0.06, y + 0.08], [0.7, 0.6]]), T); flat(Cc(x - 0.02, y + 0.03, 0.035), T.lit); });
    [0.28, 0.38, 0.6, 0.7].forEach((x) => shape(() => { c.beginPath(); c.rect(x - 0.03, 0.58, 0.06, 0.28); }, T));
    shape(E(0.5, 0.54, 0.26, 0.12), T);
    flat(E(0.4, 0.58, 0.1, 0.05), CREAM);
    shape(P([[0.2, 0.26], [0.18, 0.08], [0.3, 0.24]]), T); shape(P([[0.3, 0.24], [0.36, 0.08], [0.4, 0.28]]), T);
    if (!tiny) { shape(P([[0.19, 0.2], [0.18, 0.12], [0.25, 0.2]]), B); shape(P([[0.33, 0.2], [0.36, 0.12], [0.38, 0.22]]), B); } // 耳朵上的甲片
    shape(Cc(0.28, 0.34, 0.11), T);
    shape(P([[0.2, 0.3], [0.02, 0.4], [0.2, 0.43]]), T); // 嘴变长
    eye(0.25, 0.32, d.eye, T);
  },
  jiuweihu(T, d, tiny) { // 昂首端坐，9 条尾巴在身后展成一面扇（剪影最大），额上黄铜头饰
    for (let i = 0; i < 9; i++) { const a = Math.PI * (1.08 + (i / 8) * 0.84), x = 0.55 + Math.cos(a) * 0.46, y = 0.66 + Math.sin(a) * 0.5; const nx = Math.cos(a + Math.PI / 2) * 0.05, ny = Math.sin(a + Math.PI / 2) * 0.05; shape(P([[0.55 + nx, 0.66 + ny], [x, y], [0.55 - nx, 0.66 - ny]]), T); flat(Cc(x * 0.9 + 0.055, y * 0.9 + 0.066, 0.03), T.lit); }
    shape(E(0.5, 0.66, 0.14, 0.22), T);
    flat(E(0.45, 0.68, 0.06, 0.13), CREAM);
    shape(P([[0.38, 0.24], [0.36, 0.06], [0.46, 0.2]]), T); shape(P([[0.49, 0.2], [0.56, 0.05], [0.58, 0.25]]), T);
    shape(Cc(0.47, 0.31, 0.11), T);
    shape(P([[0.37, 0.3], [0.24, 0.37], [0.38, 0.4]]), T);
    shape(P([[0.47, 0.18], [0.5, 0.23], [0.47, 0.28], [0.44, 0.23]]), B); // 额上黄铜头饰
    eye(0.43, 0.3, d.eye, T);
  },
  lvgui(T, d, tiny) { // 圆顶壳（六角甲片），短腿，探着头，壳顶一个小阀门
    [0.36, 0.72].forEach((x) => shape(E(x, 0.85, 0.07, 0.05), T));
    shape(Cc(0.2, 0.68, 0.1), T);
    shape(() => { c.beginPath(); c.arc(0.55, 0.82, 0.32, Math.PI, 0); c.closePath(); }, T);
    if (!tiny) [[0.44, 0.68], [0.6, 0.62], [0.72, 0.72]].forEach(([x, y]) => { c.beginPath(); for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; c.lineTo(x + Math.cos(a) * 0.07, y + Math.sin(a) * 0.06); } c.closePath(); c.strokeStyle = T.edge; c.lineWidth = 0.02; c.stroke(); });
    shape(() => { c.beginPath(); c.rect(0.52, 0.44, 0.06, 0.07); }, B); flat(Cc(0.55, 0.43, 0.035), B.base); // 小阀门
    flat(E(0.55, 0.82, 0.3, 0.025), CREAM);
    eye(0.17, 0.66, d.eye, T);
  },
  dagui(T, d, tiny) { // 壳变大变尖，脖子伸长昂起，壳上有管子，有尾巴
    shape(P([[0.86, 0.78], [0.98, 0.84], [0.86, 0.84]]), T);
    [0.36, 0.76].forEach((x) => shape(E(x, 0.86, 0.08, 0.05), T));
    shape(P([[0.3, 0.74], [0.16, 0.42], [0.24, 0.4], [0.4, 0.72]]), T);
    shape(E(0.17, 0.36, 0.1, 0.07, -0.3), T);
    shape(P([[0.26, 0.82], [0.36, 0.48], [0.56, 0.28], [0.76, 0.46], [0.9, 0.82]]), T);
    if (!tiny) { line([[0.48, 0.5], [0.48, 0.3], [0.56, 0.24]], B.edge, 0.05); line([[0.48, 0.5], [0.48, 0.3], [0.56, 0.24]], B.base, 0.03); line([[0.68, 0.52], [0.72, 0.36]], B.edge, 0.05); line([[0.68, 0.52], [0.72, 0.36]], B.base, 0.03); } // 壳上的管子
    flat(E(0.58, 0.82, 0.32, 0.025), CREAM);
    eye(0.13, 0.34, d.eye, T);
  },
  xuanwu(T, d, tiny) { // 龟背上盘着一条蛇，蛇头昂起（剪影多一个头）
    [0.3, 0.74].forEach((x) => shape(E(x, 0.86, 0.08, 0.05), T));
    shape(E(0.12, 0.66, 0.1, 0.07), T);
    shape(P([[0.18, 0.84], [0.28, 0.56], [0.52, 0.44], [0.76, 0.54], [0.9, 0.84]]), T);
    if (!tiny) { line([[0.4, 0.56], [0.4, 0.46]], B.edge, 0.045); line([[0.4, 0.56], [0.4, 0.46]], B.base, 0.025); }
    const sn = () => { c.beginPath(); c.moveTo(0.34, 0.56); c.bezierCurveTo(0.5, 0.34, 0.86, 0.6, 0.74, 0.3); c.quadraticCurveTo(0.68, 0.14, 0.76, 0.12); };
    sn(); c.strokeStyle = T.edge; c.lineWidth = 0.1; c.lineCap = 'round'; c.stroke(); sn(); c.strokeStyle = T.lit; c.lineWidth = 0.065; c.stroke(); c.lineCap = 'butt';
    shape(E(0.78, 0.12, 0.08, 0.055, 0.2), PAL.tone(T.lit, CREAM)); // 蛇头
    flat(E(0.54, 0.84, 0.34, 0.025), CREAM);
    eye(0.09, 0.64, d.eye, T); eye(0.8, 0.1, 'sharp', T);
  },
};

// 画一张静止的样子到缓存（整只一起动，所以只缓存静止样）
function sprite(id, px, sil, tiny) {
  const key = id + '|' + px + '|' + (sil ? 's' : '') + (tiny ? 't' : '');
  if (cache[key]) return cache[key];
  const d = PET_ART[id] || PET_ART.tongque, T = PAL.elem(d.elem);
  let cv = null; try { cv = mk(Math.ceil(px * DPR), Math.ceil(px * DPR)); } catch (e) { cv = null; }
  if (!cv || !cv.getContext) { mk = null; return null; } // 开不出新画布：以后直接画
  const cx = cv.getContext('2d');
  cx.scale((px * DPR), (px * DPR));
  const im = imgs[id + (tiny && imgs[id + 'imgTiny'] ? 'imgTiny' : 'img')];
  if (im) cx.drawImage(im, 0, 0, 1, 1);
  else { c = cx; U = px; try { (DRAW[id] || DRAW.tongque)(T, d, tiny); } finally { c = null; } }
  if (sil) { cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = LINE; cx.fillRect(0, 0, 1, 1); cx.globalCompositeOperation = 'source-over'; }
  cache[key] = cv;
  return cv;
}
const BUCKETS = [24, 46, 96, 240];
// (x, y) = 方框正中；size = 方框边长（像素）。pose：idle 站着 / hop 跳 / act 出手 / sad 低头 / sil 黑影（进化用）；k = 这个动作做到哪 0–1
// 段 6 第 8 步（细设计第四节第 8 步，R-090、R-091）加 5 个比划的姿势，全是整只一起动（不拆手脚，以后换正式美术原样能用）：
//   nod 点头（往前倾 10°、往下沉 6%，两下）/ shake 摇头（左右平移 ±6%、反向歪 5°，两个来回）/ bristle 炸毛（身子压低 12%，身外一圈 9 根刺，朝着目标那一侧的 3 根长 1.6 倍，整只朝目标倾 6°；刺是它自己的五行亮色）
//   look 看一眼（朝目标倾 8°，停一下回正）/ carry 叼着（身子前面带一块半透明、虚线边的影子块）。o.dir = 目标的方向（弧度，0 = 右边）
const RECS = { log: null };
function drawPet(ctx, id, x, y, size, pose, k, o) {
  if (!PET_ART[id]) id = 'tongque';
  const tiny = size < 44, px = BUCKETS.find((b) => b >= size) || Math.ceil(size);
  let dy = 0, dx = 0, sx = 1, sy = 1, rot = 0; k = Math.min(1, Math.max(0, k || 0)); const dir = o && o.dir !== undefined ? o.dir : Math.PI;
  if (pose === 'hop') { const h = Math.sin(k * Math.PI); dy = -h * size * 0.18; sy = 1 + h * 0.06; sx = 1 - h * 0.04; }
  else if (pose === 'hop2') { const h = Math.abs(Math.sin(k * Math.PI * 2)); dy = -h * size * 0.18; sy = 1 + h * 0.06; sx = 1 - h * 0.04; }
  else if (pose === 'act') { const h = Math.sin(k * Math.PI); sy = 1 - h * 0.12; sx = 1 + h * 0.1; }
  else if (pose === 'sad') rot = 0.12;
  else if (pose === 'squash') { sy = 1 - k * 0.2; sx = 1 + k * 0.12; }
  else if (pose === 'nod') { const t = k * 560, h = t < 120 ? 0 : Math.abs(Math.sin(((t - 120) / 220) * Math.PI)); rot = -h * 0.175; dy = h * size * 0.06; }
  else if (pose === 'shake') { const h = Math.sin(k * Math.PI * 4); dx = h * size * 0.06; rot = -h * 0.087; }
  else if (pose === 'look') { const h = Math.sin(k * Math.PI); rot = (Math.cos(dir) >= 0 ? 1 : -1) * h * 0.14; }
  else if (pose === 'bristle') { const t = k * 600, pre = t < 120 ? t / 120 : 0, on = t < 120 ? 0 : Math.min(1, (t - 120) / 100); sy = 1 - 0.12 * on + 0.04 * pre; sx = 1 + 0.06 * on; rot = (Math.cos(dir) >= 0 ? 1 : -1) * 0.105 * on - (Math.cos(dir) >= 0 ? 1 : -1) * 0.05 * pre; if (on > 0) spikes(ctx, id, x, y, size, dir, on); }
  if (pose === 'carry') carryGhost(ctx, x, y, size, dir, id);
  if (RECS.log && pose && pose !== 'idle') RECS.log({ pose, x, y, size, dir, k });
  if (!mk) { // 没有离屏画布（Node 测试）：直接画
    ctx.save(); ctx.translate(x - size / 2 + dx, y - size / 2 + dy); ctx.scale(size, size); c = ctx; U = size; try { (DRAW[id])(PAL.elem(PET_ART[id].elem), PET_ART[id], tiny); } finally { c = null; } ctx.restore(); return;
  }
  const cv = sprite(id, px, pose === 'sil', tiny);
  if (!cv) { drawPet(ctx, id, x, y, size, pose, k, o); return; }
  const fx = x + dx, fy = y + size * 0.38; // 脚底
  ctx.save(); ctx.translate(fx, fy + dy); if (rot) ctx.rotate(rot); ctx.scale(sx, sy);
  ctx.drawImage(cv, -size / 2, -size * 0.88, size, size);
  ctx.restore();
}
// 炸毛的 9 根刺：它自己的五行亮色、线色描边；朝着目标那一侧最近的 3 根长 1.6 倍（R-091 要的是「有朝向」，红只当火用）
function spikeAngles(dir) { const out = []; for (let i = 0; i < 9; i++) out.push(dir + ((i - 4) * Math.PI * 2) / 9); return out; }
function spikes(ctx, id, x, y, size, dir, on) {
  const T = PAL.elem(PET_ART[id] ? PET_ART[id].elem : 0), r0 = size * 0.36;
  spikeAngles(dir).forEach((a, i) => { const long = Math.abs(i - 4) <= 1, len = size * 0.14 * (long ? 1.6 : 1) * on, w = size * 0.07;
    const bx = x + Math.cos(a) * r0, by = y + Math.sin(a) * r0, tx = x + Math.cos(a) * (r0 + len), ty = y + Math.sin(a) * (r0 + len), nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
    ctx.beginPath(); ctx.moveTo(bx + nx, by + ny); ctx.lineTo(tx, ty); ctx.lineTo(bx - nx, by - ny); ctx.closePath(); ctx.fillStyle = T.lit; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = Math.max(1, size * 0.02); ctx.stroke(); });
}
// 宠物叼着的块的影子（新皮肤第 2 块：和落点预览同一种画法 = 这只宠物的五行正面色、四成、不描边的圆角方块，规矩表第四节）
function carryGhost(ctx, x, y, size, dir, id) { const s = size * 0.42, gx = x + Math.cos(dir) * size * 0.45 - s / 2, gy = y + size * 0.15 - s / 2, tn = PAL.elem(PET_ART[id] ? PET_ART[id].elem : 0); ctx.save(); ctx.globalAlpha *= 0.4; ctx.fillStyle = tn.face; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(gx, gy, s, s, s * 0.18); else ctx.rect(gx, gy, s, s); ctx.fill(); ctx.restore(); }

// ---------- 墨怪、头目（新皮肤第 2 块；规矩表第一节、第二节、第三节第 2–3 条；全量设计第 277 条）----------
// 墨黑身体平涂 + 玫红角 + 奶白大眼黑眼珠；身下几道墨滴色的滴墨，滴墨末端一个玫红亮点；左上一道白高光弧；墨线描边；往右下错开的纸影色硬影（自己宽度的 8%）。
// 玫红只给角、滴墨的亮点、泥巴的湿光，眼睛不用它。五种剪影各不一样：小墨怪 = 圆 + 一对短角；墨苔怪 = 扁圆、头顶三团苔；粘墨怪 = 尖顶水滴 + 独角 + 嘴边挂一大滴泥；
// 吐墨头目 = 大圆 + 一对弯大角 + 头顶喷嘴；泥头目 = 更宽的扁圆 + 一对弯大角 + 脚下一摊泥。
// (cx, cy) 中心、r 半径；o：{ scared 吓一跳的脸, blink, wob 晃, dark 转暗（第 4 块用：身体换玫红，眼睛不变）, noShadow, drips 换一套滴墨、off 硬影错开多远（第 5 块主页用）}
const MON_SHAPE = {
  ink: { sx: 1, sy: 1, horns: 2, hr: 1, drips: [[-0.42, 0.34], [0.3, 0.26]] },
  moss: { sx: 1.12, sy: 0.9, horns: 2, hr: 0.8, drips: [[-0.5, 0.26], [0.1, 0.36], [0.55, 0.22]], moss: true },
  sticky: { sx: 0.95, sy: 1, horns: 1, hr: 1.1, drips: [[-0.38, 0.28]], tear: true },
  boss_spit: { sx: 1, sy: 1, horns: 2, hr: 1.5, curl: true, drips: [[-0.55, 0.3], [-0.12, 0.42], [0.42, 0.34]], nozzle: true },
  boss_mud: { sx: 1.16, sy: 0.92, horns: 2, hr: 1.4, curl: true, drips: [[-0.6, 0.26], [0.0, 0.34], [0.58, 0.28]], puddle: true },
};
// 线宽照第二节：大图（160 以上）3、卡片上（96 以上）2、局内（26 以上）1.5、最小的图标脸 1
const monLW = (r) => (r * 2 >= 160 ? 3 : r * 2 >= 96 ? 2 : r * 2 >= 26 ? 1.5 : 1);
function drawMon(ctx, kind, cx, cy, r, o) {
  o = o || {};
  const R = PAL.roles(o.dark), S = MON_SHAPE[kind] || MON_SHAPE.ink;
  const im = MON_ART[kind] && MON_ART[kind].im;
  if (im) { ctx.drawImage(im, cx - r * 1.25, cy - r * 1.4, r * 2.5, r * 2.5); return; }
  const wob = o.wob || 0, lw = monLW(r), rx = r * S.sx, ry = r * S.sy;
  ctx.save(); ctx.translate(cx, cy + wob);
  // 身体的路径（不含角）：圆 / 扁圆 / 尖顶水滴；墨苔怪头顶三团苔、吐墨头目头顶的喷嘴算身体的一部分
  const bodyParts = [];
  if (S.tear) bodyParts.push(() => { ctx.beginPath(); ctx.moveTo(0, -ry * 1.28); ctx.bezierCurveTo(rx * 0.55, -ry * 0.9, rx * 1.02, -ry * 0.35, rx, ry * 0.08); ctx.arc(0, ry * 0.08, rx, 0, Math.PI); ctx.bezierCurveTo(-rx * 1.02, -ry * 0.35, -rx * 0.55, -ry * 0.9, 0, -ry * 1.28); ctx.closePath(); });
  else bodyParts.push(() => { ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); });
  if (S.moss) [[-0.42, -0.78, 0.26], [0.02, -0.92, 0.3], [0.44, -0.76, 0.24]].forEach(([x, y, rr]) => bodyParts.push(() => { ctx.beginPath(); ctx.arc(x * r, y * r, rr * r, 0, Math.PI * 2); }));
  if (S.nozzle) { bodyParts.push(() => { ctx.beginPath(); ctx.rect(-r * 0.16, -r * 1.24, r * 0.32, r * 0.4); }); bodyParts.push(() => { ctx.beginPath(); ctx.ellipse(0, -r * 1.24, r * 0.25, r * 0.1, 0, 0, Math.PI * 2); }); }
  // 角：玫红，墨线
  const hornParts = [];
  const hornAt = (sx, len) => () => {
    ctx.beginPath();
    if (S.curl) { ctx.moveTo(sx * r * 0.3, -ry * 0.78); ctx.quadraticCurveTo(sx * r * 0.62, -ry * (1.05 + 0.3 * len), sx * r * (0.98 + 0.05 * len), -ry * (1.12 + 0.28 * len)); ctx.quadraticCurveTo(sx * r * 0.86, -ry * 0.82, sx * r * 0.72, -ry * 0.52); }
    else { ctx.moveTo(sx * r * 0.3, -ry * 0.8); ctx.lineTo(sx * r * (0.58 + 0.12 * len), -ry * (1.04 + 0.3 * len)); ctx.lineTo(sx * r * 0.7, -ry * 0.52); }
    ctx.closePath();
  };
  if (S.horns === 1) hornParts.push(() => { ctx.beginPath(); ctx.moveTo(-r * 0.2, -ry * 1.0); ctx.lineTo(r * 0.1, -ry * (1.5 + 0.2 * S.hr)); ctx.lineTo(r * 0.24, -ry * 0.92); ctx.closePath(); });
  else { hornParts.push(hornAt(-1, S.hr)); hornParts.push(hornAt(1, S.hr)); }
  // 滴墨：从身体下沿往下淌（墨滴色），末端一个圆头
  // o.drips（新皮肤第 5 块，主页那只大墨怪用）：换一套滴墨 [x, 长, 宽（× 半径，不写 0.17）, 1 = 用墨怪身体色（不写 = 墨滴色）]
  const drips = o.drips || S.drips;
  const dripParts = drips.map(([x, len, dw]) => () => { const w = r * (dw || 0.17), x0 = x * rx, y0 = ry * Math.sqrt(Math.max(0, 1 - x * x)) - w * 0.9; ctx.beginPath(); ctx.moveTo(x0 - w / 2, y0); ctx.lineTo(x0 - w / 2, y0 + len * r); ctx.arc(x0, y0 + len * r, w / 2, Math.PI, 0, true); ctx.lineTo(x0 + w / 2, y0); ctx.closePath(); });
  const dripTip = (n) => { const [x, len, dw] = drips[n], w = r * (dw || 0.17), y0 = ry * Math.sqrt(Math.max(0, 1 - x * x)) - w * 0.9; return [x * rx, y0 + len * r]; };
  // 硬影：纸影色，往右下错开自己宽度的 8%
  if (!o.noShadow) {
    const off = o.off || Math.max(1, Math.round(rx * 2 * 0.08 * 2) / 2); // o.off：主页大墨怪照规矩表第九节错开 10
    ctx.save(); ctx.translate(off, off); ctx.fillStyle = R.paperShadow; [...hornParts, ...bodyParts, ...dripParts].forEach((p) => { p(); ctx.fill(); }); if (S.puddle) { ctx.beginPath(); ctx.ellipse(0, ry * 0.98, rx * 1.12, r * 0.26, 0, 0, Math.PI * 2); ctx.fill(); } ctx.restore();
  }
  // 泥头目脚下一摊泥：墨滴色，墨线，左边一道玫红湿光
  if (S.puddle) {
    ctx.beginPath(); ctx.ellipse(0, ry * 0.98, rx * 1.12, r * 0.26, 0, 0, Math.PI * 2); ctx.fillStyle = R.drip; ctx.fill(); ctx.strokeStyle = R.line; ctx.lineWidth = lw; ctx.stroke();
    ctx.strokeStyle = R.monHorn; ctx.lineWidth = Math.max(1.5, r * 0.06); ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(0, ry * 0.98, rx * 0.9, r * 0.15, 0, Math.PI * 1.05, Math.PI * 1.3); ctx.stroke(); ctx.lineCap = 'butt';
  }
  // 角（压在身体后面）
  hornParts.forEach((p) => { p(); ctx.fillStyle = R.monHorn; ctx.fill(); ctx.strokeStyle = R.line; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); });
  // 身体：几块拼起来的剪影只描外沿（先每块描两倍宽的线，再整体平涂盖掉里面那半）
  // 新皮肤总复查：和身体同色的滴墨（主页大墨怪那 3 道墨黑的）也算身体的一块，一起「先描两倍宽、再平涂」——原来单独描一整圈，顶头那段线落在墨黑身体上，看着像一道接缝
  const sameBody = (n) => !!drips[n][3];
  ctx.lineJoin = 'round'; ctx.strokeStyle = R.line; ctx.lineWidth = lw * 2; bodyParts.forEach((p) => { p(); ctx.stroke(); }); dripParts.forEach((p, n) => { if (sameBody(n)) { p(); ctx.stroke(); } });
  ctx.fillStyle = R.monBody; bodyParts.forEach((p) => { p(); ctx.fill(); });
  // 滴墨（压在身体前面）+ 末端玫红亮点
  dripParts.forEach((p, n) => { p(); ctx.fillStyle = sameBody(n) ? R.monBody : R.drip; ctx.fill(); if (!sameBody(n)) { ctx.strokeStyle = R.line; ctx.lineWidth = lw; ctx.stroke(); } if (r >= 8) { const [tx, ty] = dripTip(n); ctx.fillStyle = R.monHorn; ctx.beginPath(); ctx.arc(tx - r * 0.03, ty - r * 0.01, Math.max(0.8, r * 0.045), 0, Math.PI * 2); ctx.fill(); } });
  ctx.lineJoin = 'miter';
  // 左上一道白高光弧（规矩表第三节第 3 条、第九节）
  if (r >= 6) { ctx.strokeStyle = PAL.A.white; ctx.lineWidth = Math.max(1, r * 0.09); ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.74, ry * 0.74, 0, Math.PI * 1.1, Math.PI * 1.36); ctx.stroke(); ctx.lineCap = 'butt'; }
  // 眼睛：奶白大眼 + 黑眼珠（第 277 条）。吓一跳 = 眼睛更圆更大、眼珠缩小；眨眼 = 一条缝
  const sc = o.scared, blink = o.blink, ey = S.tear ? ry * 0.02 : -ry * 0.08, ex = rx * (S.sx > 1.05 ? 0.4 : 0.36), er = r * (sc ? 0.25 : 0.22);
  for (const sx of [-1, 1]) {
    ctx.fillStyle = R.monEye; ctx.beginPath(); ctx.ellipse(sx * ex, ey, er * (sc ? 0.96 : 0.9), blink ? r * 0.04 : er * (sc ? 1.12 : 1.05), 0, 0, Math.PI * 2); ctx.fill();
    if (!blink) { ctx.fillStyle = R.monPupil; ctx.beginPath(); ctx.arc(sx * ex - (sc ? 0 : r * 0.04), ey + r * 0.04, r * (sc ? 0.07 : 0.11), 0, Math.PI * 2); ctx.fill(); }
  }
  if (sc) { ctx.fillStyle = R.drip; ctx.beginPath(); ctx.ellipse(0, ry * 0.45, r * 0.13, r * 0.17, 0, 0, Math.PI * 2); ctx.fill(); } // 吓一跳张开的嘴（墨滴色：墨线落在墨黑身体上看不见）
  if (S.tear) { // 粘墨怪嘴边挂一大滴泥（靠剪影和小墨怪分开）
    ctx.fillStyle = R.drip; ctx.strokeStyle = R.line; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(r * 0.08, r * 0.4); ctx.bezierCurveTo(r * 0.5, r * 0.36, r * 0.72, r * 0.86, r * 0.44, r * 1.14); ctx.bezierCurveTo(r * 0.22, r * 1.3, r * 0.0, r * 0.98, r * 0.08, r * 0.4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = R.monHorn; ctx.beginPath(); ctx.arc(r * 0.3, r * 0.86, Math.max(0.8, r * 0.07), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---------- 技能块上画的东西：小铜雀的羽毛 / 小穿山甲的一对黄铜爪子 / 蚕的线轴 / 狐的火团 / 小龟的水珠 ----------
function skillIcon(ctx, kind, cx, cy, s, tn, closed) {
  ctx.save(); ctx.translate(cx, cy);
  const st = (path, fill, edge, w) => { path(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = w || Math.max(1, s * 0.06); ctx.lineJoin = 'round'; ctx.stroke(); };
  if (kind === 'peck') { // 羽毛
    ctx.rotate(-0.6);
    st(() => { ctx.beginPath(); ctx.moveTo(0, -s * 0.42); ctx.quadraticCurveTo(s * 0.26, -s * 0.05, 0, s * 0.3); ctx.quadraticCurveTo(-s * 0.26, -s * 0.05, 0, -s * 0.42); }, tn.lit, tn.edge);
    ctx.strokeStyle = CREAM; ctx.lineWidth = Math.max(1, s * 0.05); ctx.beginPath(); ctx.moveTo(0, -s * 0.34); ctx.lineTo(0, s * 0.42); ctx.stroke();
  } else if (kind === 'gnaw') { // 一对黄铜爪子：上下夹住那一格（closed = 合拢）
    const gap = closed ? s * 0.04 : s * 0.16;
    for (const sy of [-1, 1]) {
      ctx.save(); ctx.translate(0, sy * gap); ctx.scale(1, sy);
      st(() => { ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.06); ctx.lineTo(-s * 0.36, -s * 0.3); ctx.lineTo(s * 0.36, -s * 0.3); ctx.lineTo(s * 0.4, -s * 0.06); for (let n = 2; n >= 0; n--) { const x = -s * 0.26 + n * s * 0.26; ctx.lineTo(x + s * 0.09, -s * 0.06); ctx.lineTo(x, s * 0.08); ctx.lineTo(x - s * 0.09, -s * 0.06); } ctx.closePath(); }, tn.base, tn.edge);
      ctx.fillStyle = CREAM; ctx.fillRect(-s * 0.3, -s * 0.26, s * 0.4, Math.max(1, s * 0.04));
      ctx.restore();
    }
  } else if (kind === 'silk') { // 线轴
    st(() => { ctx.beginPath(); ctx.rect(-s * 0.2, -s * 0.24, s * 0.4, s * 0.48); }, tn.lit, tn.edge);
    st(() => { ctx.beginPath(); ctx.ellipse(0, -s * 0.28, s * 0.3, s * 0.08, 0, 0, Math.PI * 2); }, B.base, B.edge);
    st(() => { ctx.beginPath(); ctx.ellipse(0, s * 0.28, s * 0.3, s * 0.08, 0, 0, Math.PI * 2); }, B.base, B.edge);
    ctx.strokeStyle = CREAM; ctx.lineWidth = Math.max(1, s * 0.04); for (let n = 0; n < 3; n++) { ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.12 + n * s * 0.12); ctx.lineTo(s * 0.2, -s * 0.06 + n * s * 0.12); ctx.stroke(); }
  } else if (kind === 'fire') { // 火团
    st(() => { ctx.beginPath(); ctx.moveTo(0, -s * 0.42); ctx.quadraticCurveTo(s * 0.36, -s * 0.02, s * 0.2, s * 0.26); ctx.quadraticCurveTo(0, s * 0.42, -s * 0.2, s * 0.26); ctx.quadraticCurveTo(-s * 0.36, -s * 0.02, 0, -s * 0.42); }, tn.lit, tn.edge);
    ctx.fillStyle = CREAM; ctx.beginPath(); ctx.ellipse(0, s * 0.12, s * 0.1, s * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  } else { // 水珠
    st(() => { ctx.beginPath(); ctx.moveTo(0, -s * 0.42); ctx.quadraticCurveTo(s * 0.34, s * 0.02, s * 0.26, s * 0.18); ctx.arc(0, s * 0.16, s * 0.26, 0, Math.PI); ctx.quadraticCurveTo(-s * 0.34, s * 0.02, 0, -s * 0.42); }, tn.lit, tn.edge);
    ctx.strokeStyle = CREAM; ctx.lineWidth = Math.max(1, s * 0.06); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, s * 0.14, s * 0.16, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke(); ctx.lineCap = 'butt';
  }
  ctx.restore();
}

module.exports = { MON_SHAPE, PET_ART, MON_ART, init, drawPet, drawMon, skillIcon, setImg, clear, BUCKETS, spikeAngles, POSES: ['nod', 'shake', 'bristle', 'look', 'carry', 'hop2', 'sad'], RECS };
