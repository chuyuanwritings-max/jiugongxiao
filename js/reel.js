// 小棋盘动画播放器（段 6 第 1 步，细设计第三节、附录 A-1、A-2）。只管「照表演」：给它一段（js/reels.js 里的一张表）和一个框，它就在框里把这段画出来。
// 不懂规则、不认存档；只 require draw.js、pets_art.js、palette.js（规则的数由 init 时传进来的 rules = { PG } 取），Node 里也能读（体检用）。
// 规矩：draw 只读 r.t，每帧从开头把这段「算到现在」（每拍都是从开头到现在的纯算式），任何一毫秒都画得出来、画两遍一样（T602）；
// 时间一律毫秒（T601）；不写字（T606）；颜色只从色表取（T607）；不建渐变、不用阴影模糊、不新建离屏画布（T608）。
const D = require('./draw.js'), ART = require('./pets_art.js'), PAL = require('./palette.js');
const IO = { sound() {}, haptic() {}, rules: null, u: () => 1 };
function init(o) { Object.assign(IO, o || {}); }
const C01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), ease = (k) => k * k * (3 - 2 * k), lerp = (a, b, e) => a + (b - a) * e;
const B = PAL.brass, CREAM = PAL.BASE.cream, LINE = PAL.BASE.line;
// 新皮肤收尾块（全量设计第 289 条；规矩表第七节「不许用半透明的大片颜色」）：显隐一律不用透明度，三种画法——
// stripes = 细横纹显隐（k 0–1 = 每 6 个屏幕像素里亮几行，一档一档走；和「褪色 = 面板色细横纹」同一种语言）；popAt = 从中心弹出 / 缩没（先冲过头再回）；burstPath = 爆炸星的形状
const backOut = (k) => { k = C01(k); return 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); };
function stripes(ctx, k, fn) {
  if (k <= 0.001) return; if (k >= 0.999) { fn(); return; }
  if (!ctx.getTransform || !ctx.setTransform || !ctx.canvas) { if (k >= 0.5) fn(); return; } // Node 里的假画布：过半才画
  const P = 6, h = Math.max(1, Math.round(k * P)); if (h >= P) { fn(); return; }
  ctx.save(); const T = ctx.getTransform(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); const H = ctx.canvas.height, W = ctx.canvas.width; for (let y = 0; y < H; y += P) ctx.rect(0, y, W, h); ctx.clip(); ctx.setTransform(T); fn(); ctx.restore();
}
function popAt(ctx, x, y, k) { const s = Math.max(0.001, backOut(k)); ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-x, -y); }
function burstPath(ctx, cx, cy, r) { ctx.beginPath(); for (let n = 0; n < 16; n++) { const a = -Math.PI / 2 + (n * Math.PI) / 8, rr = n % 2 ? r * 0.44 : (n / 2) % 2 ? r * 0.72 : r; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); }
const STRIPE_PROPS = ['ink', 'hole', 'lip', 'veil', 'forest', 'board', 'grid', 'cells']; // 大片的、贴地的零件用细横纹显隐；别的（宠物、墨怪、星、轮子……）用弹出 / 缩没
// 块的形状（格子 [行, 列]）
const SHAPES = { 1: [[0, 0]], '2h': [[0, 0], [0, 1]], '2v': [[0, 0], [1, 0]], '3h': [[0, 0], [0, 1], [0, 2]], '3v': [[0, 0], [1, 0], [2, 0]], L3: [[0, 0], [1, 0], [1, 1]], J3: [[0, 1], [1, 1], [1, 0]], F3: [[0, 0], [0, 1], [1, 0]], Q3: [[0, 0], [0, 1], [1, 1]], T4: [[0, 0], [0, 1], [0, 2], [1, 1]], O4: [[0, 0], [0, 1], [1, 0], [1, 1]], L4: [[0, 0], [1, 0], [2, 0], [2, 1]], J4: [[0, 1], [1, 1], [2, 1], [2, 0]], '4h': [[0, 0], [0, 1], [0, 2], [0, 3]], S4: [[0, 1], [0, 2], [1, 0], [1, 1]], Z4: [[0, 0], [0, 1], [1, 1], [1, 2]] };
// 默认长度（细设计第四节第 1 步那张表；skill.use、unit.clear、mon.hop、boss.leap、counter.hit、ring.light 和真盘面同一组数）
const DUR = { 'hand.show': 200, 'hand.press': 160, 'hand.drag': 700, 'hand.lift': 120, 'hand.tap': 480, 'piece.pick': 90, 'piece.drop': 90, 'piece.back': 160, 'piece.grow': 160, 'piece.bite': 300, 'piece.turn': 280, 'piece.flip': 280, 'piece.morph': 300, 'cell.set': 160, 'cell.edge': 600, 'unit.flash': 240, 'unit.dull': 400, 'mon.shake': 400, 'mon.foot': 200, 'mon.hop': 500, 'mon.bump': 580, 'mon.spit': 700, 'mon.fly': 500, 'mon.tie': 420, 'boss.foot': 300, 'boss.leap': 700, 'pet.pose': 560, 'pet.fly': 700, 'pet.back': 260, 'pet.swap': 300, 'ring.light': 540, 'ring.full': 400, 'ring.merge': 400, 'counter.hit': 220, 'slot.bite': 160, 'slot.fly': 600, 'skill.pop': 300, 'skill.use': 500, 'line.show': 400, pane: 180, wait: 0, sound: 0, haptic: 0, dim: 300, 'layer.add': 300, 'layer.pan': 1000, 'prop.add': 300, 'prop.move': 600, 'prop.tint': 400, 'ink.flow': 1000, flash: 500, wipe: 600 };
const VOCAB = Object.keys(DUR).concat(['unit.clear']); // 53 个词（T603：do 只许用这些）
const SND = { 'unit.clear': 'clear0', 'ring.light': 'ringtick', 'ring.full': 'ringfull', 'ring.merge': 'ringMerge', 'mon.hop': 'skitter', 'mon.bump': 'bump2', 'mon.spit': 'spit', 'boss.leap': 'stomp', 'counter.hit': 'bump', 'piece.drop': 'place', 'piece.bite': 'claw', 'piece.turn': 'turn', 'piece.flip': 'turn', 'hand.tap': 'handTap', 'slot.fly': 'danIn1', 'flash': 'ent3' };
const SKILL_SND = { peck: 'peck', fire: 'shing', gnaw: 'claw', silk: 'plop', turn: 'turn', flip: 'turn', morph: 'turn', crumb: 'place' };
const TONE_OF = { tongque: 'jin', baozhu: 'tu', modou: 'mu', huli: 'huo', lvgui: 'shui' };
// ---------- 占位：'$n'、'$ring0'、'$ring1-4'、'$pet' 这类，照 params 换（$n 一类从规则表取，分镜里不许写死）----------
function paramsOf(p) {
  const PG = IO.rules && IO.rules.PG, o = Object.assign({ pet: 'tongque', lv: 1 }, p || {});
  const base = PG ? PG.baseId(o.pet) : o.pet, lv = o.lv || 1;
  const formAt = (L) => { let id = base; for (let k = 0; PG && k < 2; k++) { const d = PG.PETS[id]; if (d && d.evo && L >= d.evoLv) id = d.evo; } return id; };
  const lv0 = o.lv0 || lv, lv1 = o.lv1 || lv0 + 1;
  return Object.assign({ base, form: o.form || formAt(lv), form0: formAt(lv0), form1: formAt(lv1), kind: PG ? PG.skillKind(base) : 'peck', tone: TONE_OF[base] || 'jin',
    n: PG ? PG.skillN(base, lv) : 1, ring: PG ? PG.ringOf(base, lv) : 6, n0: PG ? PG.skillN(base, lv0) : 1, n1: PG ? PG.skillN(base, lv1) : 2, ring0: PG ? PG.ringOf(base, lv0) : 6, ring1: PG ? PG.ringOf(base, lv1) : 5,
    owned: o.owned || [base], boss: o.boss || 'spit', obstacle: o.obstacle || 'metal', helper: o.helper || 'tongque' }, o, { lv, lv0, lv1 });
}
function sub(v, P) {
  if (typeof v === 'string' && v[0] === '$') { const m = v.match(/^\$(\w+)([+-]\d+)?$/); if (!m || !(m[1] in P)) return v; const x = P[m[1]]; return m[2] ? x + (+m[2]) : x; }
  if (Array.isArray(v)) return v.map((x) => sub(x, P));
  if (v && typeof v === 'object' && typeof v !== 'function') { const o = {}; for (const k in v) o[k] = sub(v[k], P); return o; }
  return v;
}
function sideParams(P, side) { return side === 0 ? Object.assign({}, P, { n: P.n0, ring: P.ring0, form: P.form0, lv: P.lv0 }) : side === 1 ? Object.assign({}, P, { n: P.n1, ring: P.ring1, form: P.form1, lv: P.lv1 }) : P; }
// ---------- 台子 ----------
const MONS = { m: 'ink', o: 'moss', n: 'sticky' };
function pieceOf(spec, n) {
  if (!spec) return null;
  const s = typeof spec === 'string' ? { shape: spec } : spec, cells = (SHAPES[s.shape] || SHAPES[1]).map(([r, c]) => ({ r, c, t: '#' }));
  (s.mud || []).forEach((i) => { if (cells[i]) cells[i].t = 'I'; });
  return { cells, e: s.e !== undefined ? s.e : (n * 2 + 1) % 5, claw: !!s.claw, lift: 0, gone: false, skill: s.skill || null };
}
function initState(clip, P) {
  const sg = clip.stage || {}, cols = sg.cols || 0, rows = sg.rows || 0, cells = [];
  for (let r = 0; r < rows; r++) { const row = (sg.rowsAt && sg.rowsAt[r]) || ''; for (let c = 0; c < cols; c++) { const ch = row[c] || '.'; const o = { t: ch, e: /[0-4]/.test(ch) ? +ch : (r * 2 + c * 3) % 5 }; if (/[0-4]/.test(ch)) o.t = '#'; cells.push(o); } }
  (sg.runs || []).forEach((u) => { const n = u.n | 0, c0 = u.c - (u.center ? Math.floor((n - 1) / 2) : 0); for (let j = 0; j < n; j++) { const c = u.dir === 'v' ? u.c : c0 + j, r = u.dir === 'v' ? u.r + j : u.r; if (r < rows && c >= 0 && c < cols) cells[r * cols + c] = { t: u.t || '#', e: u.e !== undefined ? u.e : (r + c) % 5 }; } });
  const ring = sg.ring ? { pet: sg.ring.pet || P.form, max: sg.ring.max || P.ring, lit: sg.ring.lit !== undefined ? sg.ring.lit : 0, flash: 0, merge: 0 } : null;
  return { cols, rows, cells, tray: (sg.tray || []).map(pieceOf), ring, pet: sg.pet ? { id: sg.pet } : ring ? { id: ring.pet } : null, petFx: null,
    counter: sg.counter ? { key: sg.counter.key || 'mon', n: sg.counter.n, old: sg.counter.n, since: 9 } : null, slots: sg.slots ? [3, 3, 3] : null, bag: sg.bag || 0, waves: sg.waves || 0, bar: sg.bar ? 1 : 0, btn: sg.btn || null,
    len: clip.len, feet: [], fx: [], hand: null, skill: null, dim: 0, ties: {}, flames: {}, layers: {}, props: {}, order: [], flash: 0, wipe: 0, line: null, P };
}
const idx = (st, rc) => (rc && rc[0] >= 0 && rc[0] < st.rows && rc[1] >= 0 && rc[1] < st.cols ? rc[0] * st.cols + rc[1] : -1);
const cellAt = (st, rc) => st.cells[idx(st, rc)] || null;
const isMon = (t) => t === 'm' || t === 'o' || t === 'n';
const solid = (t) => t === '#' || t === 'I' || t === 'S' || t === 's' || t === 'B';
// ---------- 动作：fn(st, k 0–1, 这一拍, 从这一拍开头过了几毫秒) ----------
const fxPush = (st, o) => st.fx.push(o);
const V = {
  'hand.show'(st, k, b) { const h = st.hand || {}; st.hand = { to: b.to || h.to || 'mid', from: b.to || h.to || 'mid', k: 1, press: 0, alpha: b.hide ? 1 - k : Math.max(k, h.alpha || 0), carry: b.hide ? null : h.carry || null }; if (b.hide && k >= 1) st.hand = null; },
  'hand.press'(st, k) { if (!st.hand) return; st.hand.press = Math.sin(k * Math.PI / 2); if (k > 0.4 && k < 1) fxPush(st, { kind: 'ripple', at: st.hand.to, k: (k - 0.4) / 0.6 }); },
  'hand.drag'(st, k, b) { const h = st.hand || (st.hand = { to: b.from || 'mid', alpha: 1, press: 1 }); const e = ease(k); h.from = h.to === b.to && h.from ? h.from : h.to; h.to = b.to; h.k = e; h.press = 1; h.alpha = 1; if (b.carry !== undefined) h.carry = b.carry; if (k >= 1) h.from = b.to; },
  'hand.lift'(st, k, b) { if (!st.hand) return; st.hand.press = 1 - k; if (k >= 1) st.hand.carry = null; if (b.hide) { st.hand.alpha = 1 - k; if (k >= 1) st.hand = null; } },
  'hand.tap'(st, k, b) { if (b.to === 'btn') st.btnLit = true; st.hand = { to: b.to, from: b.to, k: 1, alpha: k < 0.15 ? k / 0.15 : k > 0.85 ? (1 - k) / 0.15 : 1, press: Math.sin(C01((k - 0.25) / 0.4) * Math.PI), carry: null }; if (k > 0.45 && k < 0.85) fxPush(st, { kind: 'ripple', at: b.to, k: (k - 0.45) / 0.4 }); if (k >= 1) st.hand = null; },
  'piece.pick'(st, k, b) { const p = st.tray[b.i]; if (p) p.lift = k; },
  'piece.drop'(st, k, b) { const p = st.tray[b.i]; if (!p) return; p.gone = true; p.lift = 0; if (st.hand && st.hand.carry === 'tray' + b.i) st.hand.carry = null; const [r0, c0] = b.who; p.cells.forEach((q) => { const x = cellAt(st, [r0 + q.r, c0 + q.c]); if (x) { x.t = q.t; x.e = p.e; x.claw = p.claw; x.pop = 1 - k; } if (p.claw && k >= 1) (b.wide ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]]).forEach(([a, c]) => { const y = cellAt(st, [r0 + q.r + a, c0 + q.c + c]); if (y && y.t === 'D') { y.t = '#'; y.e = 1; y.opened = 1; } }); }); },
  'piece.back'(st, k, b) { const p = st.tray[b.i]; if (!p) return; p.lift = 1 - k; if (st.hand && st.hand.carry === 'tray' + b.i) st.hand.carry = null; },
  'piece.grow'(st, k, b) { const p = st.tray[b.i]; if (!p) return; let q = p.cells.find((x) => x.r === b.cell[0] && x.c === b.cell[1]); if (!q) { q = { r: b.cell[0], c: b.cell[1], t: 'I' }; p.cells.push(q); } q.t = 'I'; q.s = k; },
  'piece.bite'(st, k, b) { const p = st.tray[b.i]; if (!p) return; p.big = Math.sin(Math.min(1, k * 1.4) * Math.PI / 2) * (k < 0.85 ? 1 : (1 - k) / 0.15); const q = p.cells[b.cell]; if (q) { q.bite = k; if (k >= 1) { p.cells.splice(b.cell, 1); p.cells = norm(p.cells); p.claw = true; } } },
  'piece.turn'(st, k, b) { const p = st.tray[b.i]; if (!p) return; p.rot = (b.dir || 1) * k * Math.PI / 2; if (k >= 1) { p.rot = 0; p.cells = norm(p.cells.map((q) => Object.assign({}, q, { r: q.c, c: -q.r }))); } fxPush(st, { kind: 'arc', at: 'tray' + b.i, k }); },
  'piece.flip'(st, k, b) { const p = st.tray[b.i]; if (!p) return; p.flip = 1 - 2 * k; if (k >= 1) { p.flip = 1; p.cells = norm(p.cells.map((q) => Object.assign({}, q, { c: -q.c }))); } },
  'piece.morph'(st, k, b) { const p = st.tray[b.i]; if (!p) return; p.morph = Math.sin(k * Math.PI); if (k >= 0.5 && b.to) { const np = pieceOf(b.to, b.i); p.cells = np.cells; p.dim = false; p.claw = false; } },
  'cell.set'(st, k, b) { (b.cells || [b.who]).forEach((rc) => { const x = cellAt(st, rc); if (x) { x.t = b.t || '#'; if (b.e !== undefined) x.e = b.e; x.pop = 1 - k; x.claw = false; } }); if (b.wave && st.waves > 0) st.waves--; },
  'cell.edge'(st, k, b) { if (k >= 1 && !b.keep) return; (b.cells || [b.who]).filter((rc) => !b.solid || (cellAt(st, rc) && (solid(cellAt(st, rc).t) || cellAt(st, rc).t === 'Z'))).forEach((rc) => fxPush(st, { kind: 'edge', at: rc, a: 0.5 + 0.5 * Math.sin(k * Math.PI * 2 * (b.n || 2)) })); },
  'unit.flash'(st, k, b, ms) { if (k >= 1) return; const on = ms % 120 < 70; (b.cells || []).forEach((rc) => { const x = cellAt(st, rc); if (x) x.lit = on; }); },
  'unit.clear'(st, k, b, ms) { const from = b.from || b.cells[0]; (b.cells || []).forEach((rc) => { const x = cellAt(st, rc); if (!x) return; const d = Math.max(Math.abs(rc[0] - from[0]), Math.abs(rc[1] - from[1])), a = ms - d * 45; if (isMon(x.t) || x.t === 'X' || x.t === 'x') { if (a > 0 && a < 120) x.jump = Math.sin(a / 120 * Math.PI); return; } if (a >= 0 && a < 260) fxPush(st, { kind: 'break', at: rc, e: x.e, t: x.t, k: a / 260 }); if (a >= 80) { if (x.t === 'S' && b.oldsilk) x.t = 's'; else if (solid(x.t)) x.t = '.'; } else if (a >= 0) x.lit = true; }); },
  'unit.dull'(st, k, b) { if (b.tray !== undefined) { const p = st.tray[b.tray]; if (p) p.dim = true; return; } if (k >= 1) return; const x = cellAt(st, b.who); if (x) x.lit = Math.floor(k * 6) % 2 === 0; (b.cells || []).forEach((rc) => { const y = cellAt(st, rc); if (y) y.dull = true; }); },
  'mon.shake'(st, k, b) { if (k >= 1) return; const x = cellAt(st, b.who); if (x) x.shake = b.lv || 1; },
  'mon.foot'(st, k, b) { st.feet = st.feet.filter((f) => !(f.from[0] === b.who[0] && f.from[1] === b.who[1])); st.feet.push({ from: b.who, to: b.to, a: k, big: false }); },
  'mon.hop'(st, k, b) { const x = cellAt(st, b.who), y = cellAt(st, b.to); if (!x || !y) return; if (k < 1) { x.hop = { to: b.to, k }; return; } y.t = x.t; y.e = x.e; x.t = b.ink ? 'I' : '.'; x.pop = 0; st.feet = st.feet.filter((f) => !(f.to[0] === b.to[0] && f.to[1] === b.to[1])); },
  'mon.bump'(st, k, b, ms) { const x = cellAt(st, b.who); if (!x) return; const lean = 120, go = 140, back = 120; x.bump = { to: b.to, d: ms < lean ? -0.08 * (ms / lean) : ms < lean + go ? 0.5 * ((ms - lean) / go) : ms < lean + go + back ? 0.5 * (1 - (ms - lean - go) / back) : 0, sq: ms > lean + go && ms < lean + go + back + 80 ? 1 : 0 }; const y = cellAt(st, b.to); if (y && ms > 260 && ms < 420) y.pop = -0.08 * Math.sin((ms - 260) / 160 * Math.PI); if (ms > 260 && ms < 420) fxPush(st, { kind: 'edge', at: b.to, a: 1 }); const f = st.feet.find((q) => q.to[0] === b.to[0] && q.to[1] === b.to[1]); if (f) { if (ms >= 380) { f.a = 0; if (ms < 580) fxPush(st, { kind: 'shatter', at: b.to, k: (ms - 380) / 200 }); } } if (k >= 1) st.feet = st.feet.filter((q) => q !== f); },
  'mon.spit'(st, k, b) { const x = cellAt(st, b.who); if (x && k < 0.17) x.lean = k / 0.17; if (k >= 0.17 && k < 0.63) fxPush(st, { kind: 'blob', from: b.who, to: 'tray' + b.i, k: (k - 0.17) / 0.46 }); if (k >= 0.63) V['piece.grow'](st, C01((k - 0.77) / 0.23), b); },
  'mon.fly'(st, k, b) { const x = cellAt(st, b.who); if (!x) return; const t = x.t; if (!st.flyMon) st.flyMon = {}; if (k < 1) { if (isMon(t)) { st.flyMon[idx(st, b.who)] = t; x.t = '.'; } fxPush(st, { kind: 'fly', from: b.who, to: b.to || 'counter', k, what: b.what || 'mon' }); } else if (isMon(t)) x.t = '.'; },
  'mon.tie'(st, k, b) { st.ties[idx(st, b.who)] = { n: b.n || 3, k }; },
  'boss.foot'(st, k, b) { st.feet.push({ from: b.who, to: b.to, a: k, big: true }); },
  'boss.leap'(st, k, b, ms) { const a = idx(st, b.who); if (a < 0) return; const c0 = 160, l = 420; if (ms < c0 + l) { st.bossHop = { from: b.who, to: b.to, k: ms < c0 ? 0 : (ms - c0) / l, crouch: ms < c0 ? ms / c0 : 0 }; return; } st.bossHop = null; moveBoss(st, b.who, b.to); st.feet = st.feet.filter((f) => !f.big); const land = ms - c0 - l; for (let ring = 0; ring < 3; ring++) { const t2 = land - ring * 90; if (t2 < 0) continue; ringCells(st, b.to, ring).forEach((rc) => { const x = cellAt(st, rc); if (!x) return; if (solid(x.t) && t2 < 260) fxPush(st, { kind: 'break', at: rc, e: x.e, t: x.t, k: t2 / 260 }); if (solid(x.t) && t2 >= 80) x.t = '.'; }); } },
  'pet.pose'(st, k, b) { if (st.pet) st.petFx = k < 1 ? { pose: b.pose || 'hop', k, dir: b.dir } : st.petFx && st.petFx.pose === b.pose ? null : st.petFx; if (k >= 1 && b.hold) st.petFx = { pose: b.pose, k: 1, dir: b.dir }; },
  'pet.fly'(st, k, b) { if (st.pet) st.pet.fly = { from: st.pet.at || 'ring', to: b.to, k: ease(k), carry: b.carry || null }; if (k >= 1 && st.pet) { st.pet.at = b.to; st.pet.fly = { from: b.to, to: b.to, k: 1, carry: b.carry || null }; } },
  'pet.back'(st, k) { if (!st.pet || !st.pet.at) return; st.pet.fly = { from: st.pet.at, to: 'ring', k: ease(k), carry: null }; if (k >= 1) { st.pet.at = null; st.pet.fly = null; } },
  'pet.swap'(st, k, b) { if (!st.pet) return; if (k >= 0.5) { st.pet.id = b.to; if (st.ring) st.ring.pet = b.to; } st.petFx = k < 1 ? { pose: 'hop', k } : null; },
  'ring.light'(st, k, b) { if (!st.ring) return; const fk = C01(k / 0.7); if (k < 0.7) fxPush(st, { kind: 'light', from: b.from || 'mid', to: 'ring', k: fk }); if (k >= 0.7) { st.ring.lit = Math.min(st.ring.max, (st.ring.lit0 = st.ring.lit) + (b.n || 1)); st.ring.pop = [st.ring.lit - 1, Math.sin(C01((k - 0.7) / 0.3) * Math.PI)]; if (k >= 1) st.ring.pop = null; } },
  'ring.full'(st, k, b) { if (!st.ring) return; st.ring.lit = st.ring.max; const ms = k * 400; st.ring.flash = ms < 240 ? (ms % 120 < 70 ? 1 : -1) : 0; if (ms >= 200) { st.petFx = k < 1 ? { pose: 'hop', k: (ms - 200) / 200 } : null; st.skill = { kind: b.kind || st.P.kind, n: b.n !== undefined ? b.n : st.P.n, s: C01((ms - 200) / 200), at: 'ring' }; } if (k >= 1) { st.ring.flash = 0; st.ring.lit = b.keep ? st.ring.max : 0; } },
  'ring.merge'(st, k) { if (!st.ring) return; st.ring.merge = k < 1 ? k : 0; if (k >= 0.5 && !st.ring.merged) { st.ring.merged = true; st.ring.max = Math.max(1, st.ring.max - 1); st.ring.lit = Math.min(st.ring.lit, st.ring.max); } },
  'counter.hit'(st, k, b, ms) { const c = st.counter; if (!c) return; if (ms === 0 || c.lastHit !== b) { c.old = c.n; c.n = b.n !== undefined ? b.n : c.n - (b.d || 1); c.lastHit = b; if (b.burn) { const bi = idx(st, b.burn); if (st.flames[bi] > 0) st.flames[bi]--; } } c.since = ms / 1000; },
  'slot.bite'(st, k, b) { if (b.who === 'btn') { if (st.dotB !== b) { st.btnDots = (st.btnDots === undefined ? 3 : st.btnDots) - 1; st.dotB = b; } return; } if (!st.slots) return; const i = b.i !== undefined ? b.i : st.slots.reduce((a, v, j) => (v > 0 ? j : a), -1); if (i < 0) return; if (!st.biting || st.biting.b !== b) { st.slots[i] = Math.max(0, st.slots[i] - (b.d || 1)); st.biting = { b, i }; } fxPush(st, { kind: 'bite', i, k }); },
  'slot.fly'(st, k, b) { if (!st.slots) return; const lit = st.slots.map((v, i) => (v > 0 ? i : -1)).filter((i) => i >= 0); lit.forEach((i, j) => { const kk = C01((k * (lit.length + 1) - j) / 1.5); if (kk > 0 && kk < 1) fxPush(st, { kind: 'dan', from: 'slot' + i, to: 'bag', k: kk }); }); if (k >= 1) { st.bag += lit.length; st.slots = st.slots.map(() => 0); st.slotsDone = true; } },
  'skill.pop'(st, k, b) { st.skill = { kind: b.kind || st.P.kind, n: b.n !== undefined ? b.n : st.P.n, s: k, at: b.who || 'ring' }; },
  'skill.use'(st, k, b, ms) { useSkill(st, k, b, ms); },
  'line.show'(st, k, b) { st.line = k < 1 || b.keep ? { from: b.from, dir: b.dir, len: b.len || 4, k, fire: !!b.fire } : null; },
  pane() {}, wait() {}, sound() {}, haptic() {},
  dim(st, k, b) { st.dim = (b.to !== undefined ? b.to : 0.6) * k; },
  'layer.add'(st, k, b) { st.layers[b.id] = Object.assign({}, b, { a: k, dx: 0, dy: 0 }); if (st.order.indexOf(b.id) < 0) st.order.push(b.id); },
  'layer.pan'(st, k, b) { const L = b.id === 'cam' ? (st.cam || (st.cam = { dx: 0, dy: 0, z: 1, zx: 0.5, zy: 0.5 })) : st.layers[b.id] || st.props[b.id]; if (!L) return; const e = b.lin ? k : ease(k); if (b.zx !== undefined) L.zx = b.zx; if (b.zy !== undefined) L.zy = b.zy; ['dx', 'dy', 'z'].forEach((f) => { if (b[f] === undefined) return; if (L['_' + f + 'b'] !== b) { L['_' + f + '0'] = L[f] === undefined ? (f === 'z' ? 1 : 0) : L[f]; L['_' + f + 'b'] = b; } L[f] = lerp(L['_' + f + '0'], b[f], e); }); }, // 段 6 第 11 步：id 写 'cam' = 整个镜头（横走、竖走、推近 z）
  'prop.add'(st, k, b) { if (st.props[b.id] && st.props[b.id].a > 0 && b.dur !== undefined && b.dur <= 1) k = 1; st.props[b.id] = Object.assign({ a: 1, s: 0.2, rot: 0, lit: 1 }, b, { a: (b.a !== undefined ? b.a : 1) * k }, b.upTo !== undefined ? { petals: [0, 1, 2, 3, 4].map((i) => (i < b.upTo ? 1 : 0)) } : {}); if (st.order.indexOf(b.id) < 0) st.order.push(b.id); }, // 12-01：同一个 id 换样子（写明 1 毫秒的那种）当场换好，不闪一帧空
  'prop.move'(st, k, b) { const p = st.props[b.id]; if (!p) return; const e = b.lin ? k : ease(k); ['x', 'y', 's', 'rot', 'a', 'sq', 'reveal', 'pk', 'fast', 'open'].forEach((f) => { if (b[f] === undefined) return; if (p['_' + f + '0'] === undefined || p['_' + f + 'b'] !== b) { p['_' + f + '0'] = p[f] === undefined ? (f === 'sq' ? 0 : 0) : p[f]; p['_' + f + 'b'] = b; } p[f] = lerp(p['_' + f + '0'], b[f], e); }); },
  'prop.tint'(st, k, b) { const p = st.props[b.id] || st.layers[b.id]; if (!p) return; if (p._tb !== b) { p._t0 = p.lit; p._m0 = p.mud || 0; p._tb = b; } if (b.lit !== undefined) p.lit = lerp(p._t0, b.lit, k); if (b.mud !== undefined) p.mud = lerp(p._m0, b.mud, k); if (b.petal !== undefined) { p.petals = Object.assign({}, p.petals); p.petals[b.petal] = b.off ? 1 - k : k; } if (b.crack !== undefined) p.crack = k; }, // mud：梯田一层层糊上墨泥（0–1）；petal + off：那一瓣暗掉
  'ink.flow'(st, k, b) { st.props[b.id || 'ink' + b.who] = { kind: 'ink', path: b.path, w: b.w || 0.04, k: ease(k), a: 1 }; const id = b.id || 'ink' + b.who; if (st.order.indexOf(id) < 0) st.order.push(id); },
  flash(st, k, b) { st.flash = k < 0.4 ? k / 0.4 : 1 - (k - 0.4) / 0.6; if (k >= 1) st.flash = 0; st.flashCol = b.col; },
  wipe(st, k) { st.wipe = k < 1 ? k : 0; st.wiped = k >= 1; },
};
function norm(cells) { const r0 = Math.min(...cells.map((q) => q.r)), c0 = Math.min(...cells.map((q) => q.c)); return cells.map((q) => Object.assign({}, q, { r: q.r - r0, c: q.c - c0 })); }
function ringCells(st, at, ring) { const out = []; for (let r = at[0] - ring; r <= at[0] + 1 + ring; r++) for (let c = at[1] - ring; c <= at[1] + 1 + ring; c++) { const onRing = Math.max(r < at[0] ? at[0] - r : r > at[0] + 1 ? r - at[0] - 1 : 0, c < at[1] ? at[1] - c : c > at[1] + 1 ? c - at[1] - 1 : 0) === ring; if (onRing && ring > 0) out.push([r, c]); } return out; }
function moveBoss(st, from, to) { const kind = cellAt(st, from) && cellAt(st, from).boss; [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([dr, dc]) => { const x = cellAt(st, [from[0] + dr, from[1] + dc]); if (x) x.t = '.'; }); [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([dr, dc]) => { const x = cellAt(st, [to[0] + dr, to[1] + dc]); if (x) { x.t = dr || dc ? 'x' : 'X'; x.boss = kind; } }); }
// 技能：啄 / 烧 / 挖 / 补 / 转（以及长大、绝招的样子）。哪几格由这里照规则的样子挑（啄 = 落点 + 同一排最近的同类）
function useSkill(st, k, b, ms) {
  const kind = b.kind || st.P.kind, n = b.n !== undefined ? b.n : st.P.n;
  if (st.skill && k > 0) st.skill.s = 1 - C01(k * 3);
  if (k >= 1 && st.skill) { if (b.keep) st.skill.s = 1; else st.skill = null; }
  if (st.hand && st.hand.carry === 'skill' && k > 0.2) st.hand.carry = null;
  if (kind === 'peck' || kind === 'crumb') {
    const tg = kind === 'crumb' ? [] : pickPeck(st, b.who, n, b.dir);
    tg.forEach((rc, j) => { const x = cellAt(st, rc); if (!x) return; const a = ms - j * 100; if (a >= 0 && a < 260) fxPush(st, { kind: x.t === 'Z' ? 'crack' : 'break', at: rc, e: x.e, t: x.t, k: a / 260 }); if (a >= 100) { if (x.t === 'Z') { x.t = '#'; x.e = 0; x.opened = 1; } else if (x.t !== '.') x.t = '.'; } });
    if (kind === 'crumb' && k >= 1) { const x = cellAt(st, b.who); if (x) { x.t = '#'; x.e = 1; } }
  } else if (kind === 'fire') {
    const tg = [b.who].concat(b.also || []);
    tg.forEach((rc, j) => { const x = cellAt(st, rc); if (!x) return; const a = ms - j * 160; if (a >= 0 && a < 260) fxPush(st, { kind: 'flame', at: rc, k: a / 260 }); if (x.t === 'X') { if (a >= 200 && b.flames !== undefined) st.flames[idx(st, rc)] = b.flames; return; } if (a >= 140 && isMon(x.t)) { st.flyMon = st.flyMon || {}; x.t = '.'; } if (a >= 140 && a < 640) fxPush(st, { kind: 'fly', from: rc, to: 'counter', k: (a - 140) / 500, what: 'flame' }); });
    if (b.line && k < 1) st.line = { from: b.who, dir: b.dir || 'r', len: b.len || 3, k: 1, fire: true };
  } else if (kind === 'gnaw') {
    V['piece.bite'](st, k, b);
  } else if (kind === 'silk' || kind === 'oldsilk') {
    const tg = silkCells(b, n); tg.forEach((rc, j) => { const x = cellAt(st, rc); if (!x) return; if (ms >= j * 140) { x.t = kind === 'oldsilk' ? 's' : 'S'; x.e = 2; x.pop = 1 - C01((ms - j * 140) / 140); } });
  } else if (kind === 'turn') { V['piece.turn'](st, k, b); }
  else if (kind === 'flip') { V['piece.flip'](st, k, b); }
  else if (kind === 'morph') { V['piece.morph'](st, k, b); }
  else if (kind === 'tie') { st.ties[idx(st, b.who)] = { n: b.n || 3, k }; }
}
function silkCells(b, n) { if (b.cells) return b.cells; if (!b.run) return []; const o = []; for (let j = 0; j < (b.run.n !== undefined ? b.run.n : n); j++) o.push([b.run.who[0], b.run.who[1] + j]); return o; }
function pickPeck(st, at, n, dir) {
  const out = [at]; if (n <= 1) return out;
  if (dir === 'v' || dir === 'h') { for (let d = 1; out.length < n && d < 9; d++) for (const s of [1, -1]) { const rc = dir === 'v' ? [at[0] + s * d, at[1]] : [at[0], at[1] + s * d]; const x = cellAt(st, rc); if (x && out.length < n && (solid(x.t) || x.t === 'Z')) out.push(rc); } return out; }
  for (let d = 1; out.length < n && d < st.cols; d++) for (const s of [1, -1]) { const rc = [at[0], at[1] + s * d], x = cellAt(st, rc); if (x && out.length < n && (solid(x.t) || x.t === 'Z')) out.push(rc); }
  return out;
}
// ---------- 算到某一毫秒 ----------
function paneOf(clip, t) { const P = clip.panes; if (!P) return 0; for (let i = P.length - 1; i >= 0; i--) if (t >= P[i][0]) return i; return 0; }
function stateAt(R, t, side, stop) {
  const clip = R.sides ? R.sides[side] : R.clip, st = initState(clip, R.P[side === undefined ? 'base' : side]);
  st.t = t; const p = paneOf(clip, t), rs = clip.reset && clip.reset[p] !== undefined ? clip.reset[p] : null, p0 = clip.panes ? clip.panes[p][0] : 0;
  for (const b of clip.beats) {
    if (b.at > t || b === stop) break;
    if (b.side !== undefined && side !== undefined && b.side !== side) continue;
    if (b.min !== undefined && !(st.P.n >= b.min)) continue;
    let tt = t;
    if (rs !== null && b.at < p0) { if (b.at >= rs) continue; tt = Math.min(t, rs); }
    const dur = b.dur !== undefined ? b.dur : DUR[b.do] || 0, ms = tt - b.at, k = dur ? C01(ms / dur) : 1;
    const f = V[b.do]; if (f) f(st, k, b, Math.min(ms, dur || ms));
  }
  return st;
}
// ---------- 画 ----------
let REC = null; // 这一帧画的是哪一段（画图记录用）
const rec = (actor, x, y, w, h, o) => D.rec('reel', x, y, w, h, Object.assign({ clip: REC, actor }, o || {}));
function geomOf(st, F) {
  const side = st.ring || st.pet ? 2 : 0, tray = st.tray.length ? 1.3 : 0, top = st.counter || st.slots || st.waves || st.bar || st.btn ? 1 : 0;
  const cell = Math.max(4, Math.min(36 * IO.u(), F.w / (st.cols + side + 0.4), F.h / (st.rows + tray + top + 0.3)));
  const tw = (st.cols + side) * cell, th = (st.rows + tray + top) * cell, ox = F.x + (F.w - tw) / 2, oy = F.y + (F.h - th) / 2 + top * cell;
  return { cell, ox, oy, bw: st.cols * cell, side, tray, top, F, ring: { x: ox + st.cols * cell + cell, y: oy + (st.rows * cell) / 2, r: cell * 0.82 }, trayY: oy + st.rows * cell + cell * 0.2 };
}
function pos(G, st, tg) {
  if (Array.isArray(tg)) return { x: G.ox + (tg[1] + 0.5) * G.cell, y: G.oy + (tg[0] + 0.5) * G.cell };
  if (tg && typeof tg === 'object') return tg.rc ? { x: G.ox + (tg.rc[1] + (tg.dx || 0.5)) * G.cell, y: G.oy + (tg.rc[0] + (tg.dy || 0.5)) * G.cell } : { x: G.F.x + tg.x * G.F.w, y: G.F.y + tg.y * G.F.h };
  if (typeof tg === 'string') {
    if (tg === 'ring' || tg === 'skill') return { x: G.ring.x, y: G.ring.y };
    if (tg.startsWith('tray')) { const i = +tg.slice(4), n = Math.max(3, st.tray.length), w = G.bw / n; const p = st.tray[i]; const pc = p ? pieceCenter(p) : { r: 0, c: 0 }; return { x: G.ox + w * (i + 0.5), y: G.trayY + G.cell * 0.5 + (pc.r - pc.r) }; }
    if (tg === 'counter') return { x: G.ox + G.bw + G.side * G.cell - G.cell * 2.0, y: G.oy - G.cell * 0.55 };
    if (tg.startsWith('slot')) return { x: G.ox + G.cell * (0.45 + (+tg.slice(4)) * 0.8), y: G.oy - G.cell * 0.55 };
    if (tg === 'bag') return { x: G.ox + G.bw + G.cell, y: G.oy - G.cell * 0.55 };
    if (tg === 'btn') return { x: G.ox + G.bw / 2, y: G.oy - G.cell * 0.55 };
    if (tg === 'bar') return { x: G.ox + G.cell, y: G.oy - G.cell * 0.55 };
  }
  return { x: G.ox + G.bw / 2, y: G.oy + (st.rows * G.cell) / 2 };
}
function pieceCenter(p) { const rs = p.cells.map((q) => q.r), cs = p.cells.map((q) => q.c); return { r: (Math.min(...rs) + Math.max(...rs) + 1) / 2, c: (Math.min(...cs) + Math.max(...cs) + 1) / 2 }; }
function drawPieceAt(ctx, p, cx, cy, s, alpha) {
  if (!p || !p.cells.length) return;
  const pc = pieceCenter(p); ctx.save(); ctx.globalAlpha *= alpha === undefined ? 1 : alpha; ctx.translate(cx, cy);
  if (p.rot) ctx.rotate(p.rot); if (p.flip !== undefined && p.flip !== 1) ctx.scale(p.flip || 0.05, 1); const big = 1 + (p.big || 0) * 0.25 + (p.morph || 0) * 0.15; ctx.scale(big, big);
  p.cells.forEach((q) => { const sz = s * (q.s !== undefined ? q.s : 1) * (q.bite ? 1 - q.bite * 0.6 : 1), x = (q.c - pc.c + 0.5) * s - sz / 2, y = (q.r - pc.r + 0.5) * s - sz / 2; D.tile(ctx, q.t === 'I' ? 'ink' : 'b' + p.e, x, y, sz, p.dim ? 'dim' : '', true); if (p.claw && q.t !== 'I') claw(ctx, x, y, sz); });
  ctx.restore();
}
function claw(ctx, x, y, s) { ctx.strokeStyle = PAL.TONES.tu.edge; ctx.lineWidth = Math.max(1, s * 0.07); for (let n = 0; n < 3; n++) { ctx.beginPath(); ctx.moveTo(x + s * (0.28 + n * 0.2), y + s * 0.2); ctx.lineTo(x + s * (0.18 + n * 0.2), y + s * 0.8); ctx.stroke(); } }
function drawHand(ctx, x, y, press, alpha, s) {
  s = s || 1; const d = (press || 0) * 6 * s; ctx.save(); if (alpha !== undefined && alpha < 0.999) popAt(ctx, x + 4 * s, y + 12 * s, alpha); // 新皮肤收尾块：手实心（原来 95% 透明），出现 / 收起 = 弹出 / 缩没
  ctx.fillStyle = CREAM; ctx.strokeStyle = LINE; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 4 * s, y + 20 * s + d, 12 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillRect(x - 4 * s, y - 2 * s + d, 8 * s, 22 * s); ctx.strokeRect(x - 4 * s, y - 2 * s + d, 8 * s, 22 * s);
  ctx.restore(); D.rec('hand', x - 12 * s, y - 4 * s, 28 * s, 38 * s, { press: press || 0 });
}
function drawStage(ctx, st, F, alpha) {
  const G = geomOf(st, F), c = G.cell; ctx.save(); ctx.globalAlpha *= alpha;
  // 台子底：一块黄铜框里的暗板
  // 新皮肤第 4 块：小棋盘照真盘面的画法（盘面板底、3×3 深浅两种格、格线色细线、墨线外框、纸影硬影），原来是纸影暗板 + 面板 / 纸底棋盘格（错开半像素，叠出色板以外的色）
  ctx.fillStyle = PAL.A.paperShade; D.rrp(ctx, G.ox - 3 + 3, G.oy - 3 + 3, G.bw + 6, st.rows * c + 6, 5); ctx.fill();
  ctx.fillStyle = PAL.A.board; D.rrp(ctx, G.ox - 3, G.oy - 3, G.bw + 6, st.rows * c + 6, 5); ctx.fill();
  for (let r = 0; r < st.rows; r++) for (let q = 0; q < st.cols; q++) { ctx.fillStyle = (Math.floor(r / 3) + Math.floor(q / 3)) % 2 ? PAL.A.cellDark : PAL.A.cellLight; ctx.fillRect(G.ox + q * c, G.oy + r * c, c, c); }
  ctx.strokeStyle = PAL.A.gridLine; ctx.lineWidth = 1; ctx.beginPath(); for (let q = 1; q < st.cols; q++) { ctx.moveTo(G.ox + q * c, G.oy); ctx.lineTo(G.ox + q * c, G.oy + st.rows * c); } for (let r = 1; r < st.rows; r++) { ctx.moveTo(G.ox, G.oy + r * c); ctx.lineTo(G.ox + G.bw, G.oy + r * c); } ctx.stroke();
  ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.blockMini; D.rrp(ctx, G.ox - 3, G.oy - 3, G.bw + 6, st.rows * c + 6, 5); ctx.stroke();
  rec('board', G.ox, G.oy, G.bw, st.rows * c, { cols: st.cols, rows: st.rows });
  st.feet.forEach((f) => { if (f.a <= 0) return; const p = pos(G, st, f.to), a = pos(G, st, f.from); D.foot(ctx, p.x + (f.big ? c / 2 : 0), p.y + (f.big ? c / 2 : 0), f.big ? c * 1.8 : c * 0.6, Math.atan2(p.y - a.y, p.x - a.x) + Math.PI / 2, PAL.foe, f.a); });
  st.cells.forEach((x, i) => {
    const r = Math.floor(i / st.cols), q = i % st.cols; let px = G.ox + q * c, py = G.oy + r * c;
    if (x.t === '.' || x.t === 'x') return;
    const sc = 1 + (x.pop > 0 ? -0.4 * x.pop : x.pop || 0);
    if (x.t === 'X') { const bh = st.bossHop; let bx = px + c, by = py + c; if (bh && bh.from[0] === r && bh.from[1] === q) { const to = pos(G, st, bh.to); bx = lerp(bx, to.x + c / 2, ease(bh.k)); by = lerp(by, to.y + c / 2, ease(bh.k)) - Math.sin(bh.k * Math.PI) * c * 1.2 + bh.crouch * c * 0.1; } ART.drawMon(ctx, x.boss === 'mud' || st.P.boss === 'mud' ? 'boss_mud' : 'boss_spit', bx, by + (x.jump ? -x.jump * c * 0.2 : 0), c * 0.82, { wob: x.shake ? Math.sin(st.t * 0.02 * [6, 10, 16][x.shake - 1]) * c * 0.06 * x.shake : 0 }); rec('boss', bx - c, by - c, c * 2, c * 2); const fl = st.flames[i]; if (fl) for (let n = 0; n < fl; n++) flame(ctx, bx - c * 0.5 + n * c * 0.4, by - c * 0.8, c * 0.3); return; }
    if (isMon(x.t)) { let mx = px + c / 2, my = py + c / 2; if (x.hop) { const to = pos(G, st, x.hop.to), e = x.hop.k; const cr = e < 0.24 ? e / 0.24 : 0, jk = C01((e - 0.24) / 0.56); mx = lerp(mx, to.x, ease(jk)); my = lerp(my, to.y, ease(jk)) - Math.sin(jk * Math.PI) * c * 0.6 + cr * c * 0.08; } if (x.bump) { const to = pos(G, st, x.bump.to); mx = lerp(mx, to.x, x.bump.d); my = lerp(my, to.y, x.bump.d); } if (x.jump) my -= x.jump * c * 0.35; const sh = x.shake ? Math.sin(st.t * 0.001 * Math.PI * 2 * [6, 10, 16][x.shake - 1]) * [1, 1.5, 2][x.shake - 1] * c / 24 : 0; ctx.save(); if (x.bump && x.bump.sq) { ctx.translate(mx, my + c * 0.3); ctx.scale(1.15, 0.85); ctx.translate(-mx, -my - c * 0.3); } if (x.lean) { ctx.translate(mx, my); ctx.rotate(-0.25 * x.lean); ctx.translate(-mx, -my); } ART.drawMon(ctx, MONS[x.t], mx + sh, my, c * 0.4, { scared: !!x.jump }); ctx.restore(); rec('mon', mx - c / 2, my - c / 2, c, c, { kind: MONS[x.t] }); const tie = st.ties[i]; if (tie) silkRings(ctx, mx, my, c, tie); return; }
    const kind = x.t === 'Z' ? 'metal' : x.t === 'D' ? 'dirt' : x.t === 'I' ? 'ink' : x.t === 'B' ? 'brick' : 'b' + x.e;
    const sz = c * sc; ctx.save(); if (x.t === 's') ctx.globalAlpha *= 0.5; D.tile(ctx, x.t === 'S' || x.t === 's' ? 'b2' : kind, px + (c - sz) / 2, py + (c - sz) / 2, sz, x.lit ? 'lit' : x.dull ? 'dim' : ''); if (x.t === 'S' || x.t === 's') silkMark(ctx, px, py, c); if (x.claw) claw(ctx, px, py, c); ctx.restore();
    rec('cell', px, py, c, c, { t: x.t });
  });
  // 托盘
  st.tray.forEach((p, i) => { if (!p || p.gone || (p.lift >= 1 && st.hand && st.hand.carry === 'tray' + i)) return; const pp = pos(G, st, 'tray' + i), ph = Math.max(1, ...p.cells.map((q) => q.r + 1)), pw = Math.max(1, ...p.cells.map((q) => q.c + 1)), s0 = Math.min(0.62, 1.05 / ph, (G.bw / Math.max(3, st.tray.length) / c - 0.2) / pw), s = c * (s0 + (1 - s0) * (p.lift || 0)) * (1 + (p.big || 0) * 0.3); drawPieceAt(ctx, p, pp.x, pp.y - (p.lift || 0) * c * 0.4, s); rec('tray', pp.x - c, pp.y - c / 2, c * 2, c, { i, n: p.cells.length }); });
  // 顶栏：计数器 / 丹槽 / 几拨 / 倒计时条 / 按钮
  if (st.counter) { const cp = pos(G, st, 'counter'), h = c * 0.86, x0 = cp.x - h * 0.55, y0 = cp.y - h / 2, key = st.counter.key; D.counter.drawAt(ctx, x0, y0, h, (c2, x, y, sz) => (key === 'block' ? D.tile(ctx, 'b0', x - sz * 0.34, y - sz * 0.34, sz * 0.68, '', true) : ART.drawMon(ctx, key === 'boss' ? (st.P.boss === 'mud' ? 'boss_mud' : 'boss_spit') : 'ink', x, y + sz * 0.05, sz * 0.36)), st.counter.n, st.counter.old, st.counter.since); rec('counter', x0, y0, h * 2.25, h, { n: st.counter.n }); }
  if (st.slots) st.slots.forEach((v, i) => { const sp = pos(G, st, 'slot' + i), rr = c * 0.3; ctx.fillStyle = PAL.pit; ctx.beginPath(); ctx.arc(sp.x, sp.y, rr + 2, 0, Math.PI * 2); ctx.fill(); if (v > 0) { ctx.fillStyle = PAL.TONES.jin.lit; ctx.beginPath(); ctx.moveTo(sp.x, sp.y); ctx.arc(sp.x, sp.y, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (v / 3)); ctx.closePath(); ctx.fill(); ctx.fillStyle = CREAM; ctx.beginPath(); ctx.arc(sp.x - rr * 0.3, sp.y - rr * 0.3, rr * 0.2, 0, Math.PI * 2); ctx.fill(); } rec('slot', sp.x - rr, sp.y - rr, rr * 2, rr * 2, { v }); });
  if (st.slots || st.slotsDone) { const bp = pos(G, st, 'bag'); ctx.fillStyle = B.base; ctx.beginPath(); ctx.ellipse(bp.x, bp.y + c * 0.05, c * 0.34, c * 0.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = B.edge; ctx.lineWidth = 1.5; ctx.stroke(); for (let n = 0; n < Math.min(6, st.bag); n++) { ctx.fillStyle = PAL.TONES.jin.lit; ctx.beginPath(); ctx.arc(bp.x - c * 0.2 + (n % 3) * c * 0.2, bp.y - c * 0.32 - Math.floor(n / 3) * c * 0.16, c * 0.08, 0, Math.PI * 2); ctx.fill(); } rec('bag', bp.x - c * 0.4, bp.y - c * 0.4, c * 0.8, c * 0.8, { n: st.bag }); }
  if (st.waves) for (let n = 0; n < st.waves; n++) { const x = G.ox + G.bw - c * (0.5 + n * 0.75), y = G.oy - c * 0.55; ctx.fillStyle = LINE; ctx.beginPath(); ctx.arc(x, y, c * 0.24, 0, Math.PI * 2); ctx.fill(); rec('wave', x - c * 0.25, y - c * 0.25, c * 0.5, c * 0.5); }
  if (st.bar) { const left = C01(1 - st.t / Math.max(1, (st.len || 6000) - 700)), x = G.ox, y = G.oy - c * 0.78, w = G.bw * 0.62; ctx.fillStyle = PAL.pit; D.rrp(ctx, x, y, w, c * 0.4, c * 0.2); ctx.fill(); ctx.fillStyle = left < 0.25 ? PAL.TONES.huo.lit : B.lit; D.rrp(ctx, x + 2, y + 2, Math.max(0, (w - 4) * left), c * 0.4 - 4, c * 0.18); ctx.fill(); rec('bar', x, y, w, c * 0.4, { left: Math.round(left * 100) / 100 }); }
  if (st.btn) { const bp = pos(G, st, 'btn'), w = c * 2.2, h = c * 0.8; ctx.fillStyle = PAL.panelOn; D.rrp(ctx, bp.x - w / 2, bp.y - h / 2, w, h, h * 0.3); ctx.fill(); ctx.strokeStyle = st.btnLit ? B.lit : PAL.greyDim; ctx.lineWidth = 2; ctx.stroke(); if (st.btn === 'tv') { tv(ctx, bp.x - c * 0.35, bp.y, c * 0.5); arcBack(ctx, bp.x + c * 0.35, bp.y, c * 0.22); for (let n = 0; n < 3; n++) { ctx.fillStyle = n < (st.btnDots === undefined ? 3 : st.btnDots) ? B.lit : PAL.greyDim; ctx.beginPath(); ctx.arc(bp.x + w / 2 + c * 0.2, bp.y - c * 0.25 + n * c * 0.25, c * 0.08, 0, Math.PI * 2); ctx.fill(); } } else { ART.drawPet(ctx, st.btn, bp.x - c * 0.4, bp.y, c * 0.7, 'idle'); D.tile(ctx, st.P.obstacle === 'dirt' ? 'dirt' : 'metal', bp.x + c * 0.15, bp.y - c * 0.3, c * 0.6, '', true); } rec('btn', bp.x - w / 2, bp.y - h / 2, w, h); }
  // 宠物环
  if (st.ring) { const R = G.ring, tn = PAL.TONES[TONE_OF[IO.rules ? IO.rules.PG.baseId(st.ring.pet) : st.ring.pet] || 'jin']; const o = {}; if (st.ring.flash) o.flash = st.ring.flash > 0; if (st.ring.pop) o.pop = st.ring.pop; const mx = st.ring.merge ? st.ring.max + (st.ring.merge < 0.5 ? 0 : 0) : st.ring.max; D.ring.draw(ctx, R.x, R.y, R.r, mx, Math.min(st.ring.lit, mx), tn, o); rec('ring', R.x - R.r, R.y - R.r, R.r * 2, R.r * 2, { max: mx, lit: st.ring.lit }); if (st.ring.merge && st.ring.merge < 1) { ctx.strokeStyle = PAL.A.panel; ctx.lineWidth = st.ring.merge < 0.7 ? 3 : 0.01; ctx.beginPath(); ctx.arc(R.x, R.y, R.r, -Math.PI / 2 - 0.2, -Math.PI / 2 + 0.2); ctx.stroke(); } }
  if (st.pet && !(st.pet.fly)) drawPetIn(ctx, st, G, G.ring.x, G.ring.y, c * 1.05);
  if (st.skill && st.skill.s > 0 && !(st.hand && st.hand.carry === 'skill')) { const sp = pos(G, st, st.skill.at); skillBlock(ctx, st, sp.x, sp.y + (st.skill.at === 'ring' ? 0 : 0), c * 0.8 * st.skill.s, st.skill.kind); rec('skill', sp.x - c / 2, sp.y - c / 2, c, c, { kind: st.skill.kind, n: st.skill.n }); }
  // 特效
  if (st.line) { const a = pos(G, st, st.line.from), d = { r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] }[st.line.dir] || [1, 0]; ctx.strokeStyle = st.line.fire ? PAL.TONES.huo.lit : B.lit; ctx.lineWidth = c * 0.18 * Math.min(1, st.line.k * 3); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + d[0] * c * st.line.len, a.y + d[1] * c * st.line.len); ctx.stroke(); ctx.lineCap = 'butt'; rec('line', a.x, a.y, d[0] * c * st.line.len, d[1] * c * st.line.len, { dir: st.line.dir }); }
  st.fx.forEach((f) => drawFx(ctx, st, G, f));
  if (st.pet && st.pet.fly) { const fl = st.pet.fly, a = pos(G, st, fl.from === 'ring' ? 'ring' : fl.from), b2 = pos(G, st, fl.to === 'ring' ? 'ring' : fl.to), x = lerp(a.x, b2.x, fl.k), y = lerp(a.y, b2.y, fl.k) - Math.sin(fl.k * Math.PI) * c * 1.2; if (fl.carry) { ctx.save(); ctx.globalAlpha *= 0.5; ctx.setLineDash([3, 3]); if (fl.carry === 'skill') skillBlock(ctx, st, x, y + c * 0.5, c * 0.7, st.P.kind); else drawPieceAt(ctx, st.tray[+String(fl.carry).slice(4)] || pieceOf('1', 0), x, y + c * 0.6, c * 0.7, 0.8); ctx.setLineDash([]); ctx.restore(); } drawPetIn(ctx, st, G, x, y - c * 0.2, c * 0.9); }
  if (st.hand) { const h = st.hand, a = pos(G, st, h.from || h.to), b2 = pos(G, st, h.to), k = h.k === undefined ? 1 : h.k, x = lerp(a.x, b2.x, k), y = lerp(a.y, b2.y, k);
    if (h.carry) { const lift = c * 1.6; if (h.carry === 'skill') skillBlock(ctx, st, x, y - lift, c * 0.9, st.P.kind); else { const p = st.tray[+String(h.carry).slice(4)]; if (p) drawPieceAt(ctx, p, x, y - lift - (pieceCenter(p).r - 0.5) * c, c); } }
    const hy = Math.min(y, F.y + F.h - 36 * (c / 30)); // 12-01 画面验收第 11 条：手指点托盘时手掌不伸出这一格的框（往上收，指尖压在块上）
    drawHand(ctx, x, hy, h.press, h.alpha, c / 30); rec('hand', x - 10, hy - 10, 20, 20, { press: Math.round((h.press || 0) * 100) / 100 }); }
  if (st.flash > 0) stripes(ctx, st.flash, () => { ctx.fillStyle = PAL.A.panel; ctx.fillRect(G.ox - 4, G.oy - 4, G.bw + 8, st.rows * c + 8); }); // 新皮肤收尾块：盘面闪 / 压暗 = 细横纹（原来半透明盖色）
  if (st.dim) stripes(ctx, st.dim, () => { ctx.fillStyle = LINE; ctx.fillRect(G.ox - 4, G.oy - 4 - G.top * c, G.bw + G.side * c + 8, (st.rows + G.top + G.tray) * c + 8); });
  ctx.restore();
}
function drawPetIn(ctx, st, G, x, y, s) { const f = st.petFx; ART.drawPet(ctx, st.pet.id, x, y, s, f ? f.pose : 'idle', f ? f.k : 0, f && f.dir !== undefined ? { dir: f.dir } : undefined); rec('pet', x - s / 2, y - s / 2, s, s, { id: st.pet.id, pose: f ? f.pose : 'idle' }); }
function skillBlock(ctx, st, x, y, s, kind) { if (s <= 0.5) return; const tn = PAL.TONES[st.P.tone] || PAL.TONES.jin; ctx.fillStyle = tn.edge; D.rrp(ctx, x - s / 2, y - s / 2, s, s, s * 0.2); ctx.fill(); ctx.fillStyle = PAL.panelOn; D.rrp(ctx, x - s / 2 + 1.5, y - s / 2 + 1.5, s - 3, s - 3, s * 0.18); ctx.fill(); ART.skillIcon(ctx, kind === 'crumb' ? 'gnaw' : kind === 'flip' || kind === 'morph' ? 'turn' : kind === 'tie' || kind === 'oldsilk' ? 'silk' : kind, x, y, s * 0.8, tn); }
function flame(ctx, x, y, s) { const t = PAL.TONES.huo; ctx.fillStyle = t.lit; ctx.strokeStyle = t.edge; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - s * 0.5); ctx.quadraticCurveTo(x + s * 0.4, y, x, y + s * 0.4); ctx.quadraticCurveTo(x - s * 0.4, y, x, y - s * 0.5); ctx.fill(); ctx.stroke(); }
function silkMark(ctx, x, y, c) { ctx.strokeStyle = PAL.A.panel; ctx.lineWidth = Math.max(1, c * 0.05); for (let n = 0; n < 3; n++) { ctx.beginPath(); ctx.moveTo(x + c * 0.15, y + c * (0.3 + n * 0.2)); ctx.lineTo(x + c * 0.85, y + c * (0.25 + n * 0.2)); ctx.stroke(); } }
function silkRings(ctx, x, y, c, tie) { ctx.strokeStyle = PAL.TONES.mu.lit; ctx.lineWidth = Math.max(1.5, c * 0.07); for (let n = 0; n < tie.n; n++) { if (tie.k < n / tie.n) break; ctx.beginPath(); ctx.ellipse(x, y - c * 0.2 + n * c * 0.18, c * 0.45, c * 0.12, 0.2, 0, Math.PI * 2); ctx.stroke(); } }
function tv(ctx, x, y, s) { ctx.fillStyle = B.base; D.rrp(ctx, x - s / 2, y - s * 0.36, s, s * 0.72, s * 0.12); ctx.fill(); ctx.fillStyle = CREAM; ctx.beginPath(); ctx.moveTo(x - s * 0.12, y - s * 0.18); ctx.lineTo(x + s * 0.2, y); ctx.lineTo(x - s * 0.12, y + s * 0.18); ctx.fill(); }
function arcBack(ctx, x, y, r) { ctx.strokeStyle = CREAM; ctx.lineWidth = Math.max(1.5, r * 0.25); ctx.beginPath(); ctx.arc(x, y, r, -Math.PI * 0.3, Math.PI * 1.4); ctx.stroke(); }
function drawFx(ctx, st, G, f) {
  const c = G.cell;
  if (f.kind === 'break') { const p = pos(G, st, f.at), tn = f.t === 'I' ? PAL.foe : PAL.elem(f.e || 0); if (f.k < 0.3) { const s = c * (1 + 0.15 * f.k / 0.3); D.tile(ctx, f.t === 'I' ? 'ink' : 'b' + (f.e || 0), p.x - s / 2, p.y - s / 2, s, 'lit', true); } else { const out = 1 - (f.k - 0.3) / 0.7; if (out < 0.6) D.spray(ctx, p.x, p.y, c * 0.3 * out / 0.6, tn.lit, 3); D.star(ctx, p.x, p.y, c * (0.3 + 0.4 * f.k) * Math.min(1, out * 2), tn); } /* 新皮肤收尾块：星长大后缩没、底下的喷漆印实心缩没（原来变淡） */ rec('break', p.x - c / 2, p.y - c / 2, c, c); }
  else if (f.kind === 'crack') { const p = pos(G, st, f.at); ctx.strokeStyle = CREAM; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x - c * 0.3, p.y - c * 0.3 * f.k); ctx.lineTo(p.x, p.y); ctx.lineTo(p.x + c * 0.3 * f.k, p.y + c * 0.3); ctx.stroke(); rec('crack', p.x - c / 2, p.y - c / 2, c, c); }
  else if (f.kind === 'edge') { const p = pos(G, st, f.at); ctx.strokeStyle = B.lit; ctx.lineWidth = f.a > 0.5 ? 3 : f.a > 0.1 ? 1.5 : 0.01; ctx.strokeRect(p.x - c / 2 + 1.5, p.y - c / 2 + 1.5, c - 3, c - 3); rec('edge', p.x - c / 2, p.y - c / 2, c, c); }
  else if (f.kind === 'ripple') { const p = pos(G, st, f.at); ctx.strokeStyle = B.lit; ctx.lineWidth = f.k < 0.5 ? 2.5 : f.k < 0.8 ? 1.5 : 0.01; ctx.beginPath(); ctx.arc(p.x, p.y, c * (0.3 + f.k * 0.5), 0, Math.PI * 2); ctx.stroke(); }
  else if (f.kind === 'light' || f.kind === 'fly' || f.kind === 'blob' || f.kind === 'dan') { const a = pos(G, st, f.from), b = pos(G, st, f.to), e = f.k * f.k, x = lerp(a.x, b.x, e), y = lerp(a.y, b.y, e) - Math.sin(f.k * Math.PI) * c * 0.8; if (f.kind === 'light') { ctx.fillStyle = PAL.A.panel; ctx.beginPath(); ctx.arc(x, y, c * 0.14, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = B.lit; ctx.lineWidth = c * 0.08; ctx.beginPath(); ctx.moveTo(lerp(a.x, b.x, e * 0.7), lerp(a.y, b.y, e * 0.7)); ctx.lineTo(x, y); ctx.stroke(); } else if (f.kind === 'blob') { ctx.fillStyle = PAL.inkBody; ctx.beginPath(); ctx.arc(x, y, c * 0.22, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = PAL.foe.lit; ctx.lineWidth = 1.5; ctx.stroke(); } else if (f.kind === 'dan') { ctx.fillStyle = PAL.TONES.jin.lit; ctx.beginPath(); ctx.arc(x, y, c * 0.2, 0, Math.PI * 2); ctx.fill(); } else if (f.what === 'flame') flame(ctx, x, y, c * 0.5); else if (f.what === 'star') D.star(ctx, x, y, c * 0.3, PAL.TONES.jin); else if (f.what === 'block') D.tile(ctx, 'b0', x - c * 0.25, y - c * 0.25, c * 0.5, '', true); else ART.drawMon(ctx, 'ink', x, y, c * 0.32, { scared: true }); rec(f.kind, x - 4, y - 4, 8, 8, { what: f.what }); }
  else if (f.kind === 'flame') { const p = pos(G, st, f.at); flame(ctx, p.x, p.y - c * 0.1, c * (0.6 + f.k * 0.5)); rec('flame', p.x - c / 2, p.y - c / 2, c, c); }
  else if (f.kind === 'shatter') { const p = pos(G, st, f.at); for (let n = 0; n < 5; n++) { const a = n * 1.26, d = f.k * c * 0.6; ctx.fillStyle = PAL.foe.lit; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, c * 0.07 * (1 - f.k), 0, Math.PI * 2); ctx.fill(); } }
  else if (f.kind === 'arc') { const p = pos(G, st, f.at); D.arcArrow(ctx, p.x, p.y, c * 0.7, -Math.PI * 0.9, -Math.PI * 0.9 + Math.PI * 0.7 * Math.max(0.3, f.k), PAL.TONES.shui); }
  else if (f.kind === 'bite') { const sp = pos(G, st, 'slot' + f.i); ctx.strokeStyle = B.lit; ctx.lineWidth = f.k < 0.7 ? 2 : 0.01; ctx.beginPath(); ctx.arc(sp.x, sp.y, c * (0.32 + f.k * 0.2), 0, Math.PI * 2); ctx.stroke(); }
}
// ---------- 整屏段（出场、主线）：几层剪影 + 能整体缓动的小零件。坐标是框的 0–1 ----------
const ELEM5 = ['jin', 'tu', 'mu', 'huo', 'shui'];
function drawFull(ctx, st, F) {
  const W = F.w, H = F.h, X = (v) => F.x + v * W, Y = (v) => F.y + v * H, S = Math.min(W, H);
  ctx.save(); ctx.beginPath(); ctx.rect(F.x, F.y, W, H); ctx.clip();
  ctx.fillStyle = LINE; ctx.fillRect(F.x, F.y, W, H);
  // 镜头（段 6 第 11 步）：横走 dx、竖走 dy（单位：一屏宽、一屏高），推近 z（以 zx、zy 那一点为中心）。par = 这一层跟镜头走多少（天 0 = 不动）
  const cam = st.cam || { dx: 0, dy: 0, z: 1, zx: 0.5, zy: 0.5 }, view = (par) => { const z = 1 + (cam.z - 1) * par, cx = X(cam.zx), cy = Y(cam.zy); ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy); ctx.translate(-cam.dx * W * par, -cam.dy * H * par); };
  st.order.forEach((id) => { const L = st.layers[id], p = st.props[id]; ctx.save(); view(L ? (L.par !== undefined ? L.par : 1) : p && p.par !== undefined ? p.par : 1); if (L) drawLayer(ctx, L, F, X, Y, W, H); else if (p) drawProp(ctx, st, p, F, X, Y, S); ctx.restore(); });
  if (st.flash > 0) { const r = (st.flash * Math.hypot(W, H)) / 2 / 0.44 * 1.02; burstPath(ctx, F.x + W / 2, F.y + H / 2, r); ctx.fillStyle = st.flashCol === 'ink' ? PAL.inkBody : PAL.A.panel; ctx.fill(); if (st.flashCol !== 'ink') { ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.mainBtn; ctx.lineJoin = 'round'; ctx.stroke(); ctx.lineJoin = 'miter'; } rec('flash', F.x, F.y, W, H, { a: Math.round(st.flash * 100) / 100 }); }
  if (st.wipe > 0) { ctx.fillStyle = PAL.inkBody; ctx.fillRect(F.x + W * st.wipe, F.y, W * (1 - st.wipe), H); }
  ctx.restore();
}
function drawLayer(ctx, L, F, X, Y, W, H) {
  if (L.a <= 0) return;
  stripes(ctx, C01(L.a), () => layerBody(ctx, L, F, X, Y, W, H)); // 新皮肤收尾块：一层淡入淡出 = 细横纹显隐（原来整层半透明）
}
function layerBody(ctx, L, F, X, Y, W, H) {
  ctx.save(); ctx.translate((L.dx || 0) * W, (L.dy || 0) * H);
  // 新皮肤收尾块：每层直接取色板里的色（原来纸底往五行色、墨线兑出来的过渡色）：天 = 纸底，远山 = 浅格，近山 = 这一章的高光色，地 = 灰线，夜 = 墨线，铜板墙 = 深格；山、地的上沿描一道墨线 2
  const col = L.col === 'sky' ? PAL.A.paper : L.col === 'far' ? PAL.A.cellLight : L.col === 'mid' ? PAL.TONES[ELEM5[L.e || 0]].hi : L.col === 'near' ? PAL.A.noLine : L.col === 'night' ? PAL.A.ink : L.col === 'wall' ? PAL.A.cellDark : PAL.panel;
  ctx.fillStyle = col; ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.fx; ctx.lineJoin = 'round';
  if (L.kind === 'sky') ctx.fillRect(X(-0.5), Y(-1), W * 3, H * 3);
  else if (L.kind === 'hills') { ctx.beginPath(); ctx.moveTo(X(-0.5), Y((L.y || 0.5) + 2)); for (let i = 0; i <= 12; i++) { const x = -0.5 + i * 0.2; ctx.lineTo(X(x), Y((L.y || 0.5) - (L.h || 0.12) * Math.abs(Math.sin(i * 1.7 + (L.seed || 0))))); } ctx.lineTo(X(2), Y((L.y || 0.5) + 2)); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (L.kind === 'terrace') { for (let i = 0; i < 6; i++) { const y = (L.y || 0.35) + i * 0.1, mud = L.mud !== undefined ? C01(L.mud * 6 - i) : 0; ctx.fillStyle = mud > 0.5 ? PAL.inkBody : i % 2 ? PAL.TONES.tu.hi : PAL.TONES.mu.hi; ctx.beginPath(); ctx.moveTo(X(-0.5), Y(y + 0.1)); ctx.quadraticCurveTo(X(0.5), Y(y - 0.03), X(1.5), Y(y + 0.1)); ctx.lineTo(X(1.5), Y(y + 0.3)); ctx.lineTo(X(-0.5), Y(y + 0.3)); ctx.fill(); ctx.strokeStyle = mud > 0.5 ? PAL.foe.shade : PAL.A.ink; ctx.lineWidth = D.LW.fx; ctx.beginPath(); ctx.moveTo(X(-0.5), Y(y + 0.1)); ctx.quadraticCurveTo(X(0.5), Y(y - 0.03), X(1.5), Y(y + 0.1)); ctx.stroke(); } } // 每层田埂的上沿一道细线（糊上泥的那几层是紫的）
  else if (L.kind === 'ground') { ctx.fillRect(X(-0.5), Y(L.y || 0.75), W * 3, H * 2); ctx.beginPath(); ctx.moveTo(X(-0.5), Y(L.y || 0.75)); ctx.lineTo(X(2.5), Y(L.y || 0.75)); ctx.stroke(); }
  else if (L.kind === 'wall') { ctx.fillRect(X(-0.5), Y(-1), W * 3, H * 3); ctx.fillStyle = B.edge; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { ctx.beginPath(); ctx.arc(X(0.06 + j * 0.88), Y(0.08 + i * 0.17), Math.max(2, W * 0.008), 0, Math.PI * 2); ctx.fill(); } } // 铜板墙：四边几颗铆钉
  D.rec('reel', F.x, F.y, W, H, { clip: REC, actor: 'layer', kind: L.kind, id: L.id, mud: L.mud !== undefined ? Math.round(L.mud * 100) / 100 : undefined });
  ctx.restore();
}
// 新皮肤第 1 块（规矩表第八节第 2 条）：亮的那一瓣用它的正面色，没亮的用格线色；cur = 章页上正在看的那一章（也用正面色）
function wheel(ctx, x, y, r, rot, petals, crack, lit, cur) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  for (let i = 0; i < 5; i++) { const a0 = -Math.PI / 2 + i * (Math.PI * 2 / 5) + 0.06, a1 = a0 + Math.PI * 2 / 5 - 0.12, on = i === cur ? 1 : petals ? petals[i] : lit; const tn = PAL.TONES[ELEM5[i]], petal = () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, a0, a1); ctx.closePath(); }; ctx.fillStyle = on >= 0.999 ? tn.face : PAL.A.gridLine; petal(); ctx.fill(); if (on > 0 && on < 0.999) stripes(ctx, on, () => { ctx.fillStyle = tn.face; petal(); ctx.fill(); }); petal(); ctx.strokeStyle = B.edge; /* 新皮肤收尾块：一瓣亮起来 / 暗掉的半路 = 细横纹（原来格线色往正面色兑的过渡色） */ ctx.lineWidth = Math.max(1.5, r * 0.06); ctx.stroke(); }
  ctx.fillStyle = B.base; ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = B.edge; ctx.stroke();
  if (crack) { ctx.strokeStyle = LINE; ctx.lineWidth = Math.max(2, r * 0.08); ctx.beginPath(); ctx.moveTo(0, -r * 1.02); ctx.lineTo(r * 0.12 * crack, -r * 0.6); ctx.lineTo(-r * 0.1 * crack, -r * 0.3); ctx.lineTo(r * 0.05, -r * 0.05 * crack); ctx.stroke(); }
  ctx.restore();
}
function drawProp(ctx, st, p, F, X, Y, S) {
  if (p.a <= 0) return;
  const x = X(p.x || 0), y = Y(p.y || 0), s = (p.s || 0.2) * S, pa = C01(p.a);
  ctx.save(); // 新皮肤收尾块：零件淡入淡出 = 弹出 / 缩没，大片贴地的零件用细横纹（原来整个零件半透明）
  if (pa < 0.999 && STRIPE_PROPS.indexOf(p.kind) >= 0) stripes(ctx, pa, () => propBody(ctx, st, p, F, X, Y, S, x, y, s));
  else { if (pa < 0.999) popAt(ctx, x, y, pa); propBody(ctx, st, p, F, X, Y, S, x, y, s); }
  D.rec('reel', x - s / 2, y - s / 2, s, s, { clip: REC, actor: 'prop', kind: p.kind, id: p.id, pet: p.pet, mon: p.mon, lit: p.lit !== undefined ? Math.round(p.lit * 100) / 100 : undefined, petals: p.petals ? [0, 1, 2, 3, 4].map((i) => Math.round((p.petals[i] || 0) * 100) / 100) : undefined, open: p.open !== undefined ? Math.round(p.open * 100) / 100 : undefined, scene: p.scene });
  ctx.restore();
}
function propBody(ctx, st, p, F, X, Y, S, x, y, s) {
  const k = p.kind;
  if (k === 'wheel') wheel(ctx, x, y, s / 2, p.rot, p.petals, p.crack, p.lit);
  else if (k === 'workshop') { // 新皮肤收尾块：灰的工坊 / 有颜色的工坊两套实色，亮到一半 = 细横纹叠上去（原来灰往金、土兑的过渡色）；墙、屋顶描墨线 2
    const shop = (on) => { ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.fx; ctx.lineJoin = 'round'; ctx.fillStyle = on ? PAL.TONES.tu.face : PAL.pit; ctx.fillRect(x + s * 0.25, y - s * 0.85, s * 0.1, s * 0.3); ctx.strokeRect(x + s * 0.25, y - s * 0.85, s * 0.1, s * 0.3); ctx.fillStyle = on ? PAL.TONES.jin.face : PAL.greyDim; ctx.fillRect(x - s * 0.5, y - s * 0.4, s, s * 0.5); ctx.strokeRect(x - s * 0.5, y - s * 0.4, s, s * 0.5); ctx.fillStyle = on ? PAL.TONES.tu.face : PAL.pit; ctx.beginPath(); ctx.moveTo(x - s * 0.6, y - s * 0.4); ctx.lineTo(x, y - s * 0.75); ctx.lineTo(x + s * 0.6, y - s * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.save(); ctx.translate(x - s * 0.2, y - s * 0.16); ctx.fillStyle = on ? B.lit : PAL.grey; for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-s * 0.03, -s * 0.14, s * 0.06, s * 0.05); } ctx.beginPath(); ctx.arc(0, 0, s * 0.1, 0, Math.PI * 2); ctx.fill(); ctx.restore(); ctx.lineJoin = 'miter'; };
    const L = C01(p.lit); if (L < 0.999) shop(false); if (L > 0) stripes(ctx, L, () => shop(true)); }
  else if (k === 'bubble' || k === 'mon') { if (k === 'bubble' && (p.open || 0) < 1) { ctx.fillStyle = PAL.inkBody; ctx.beginPath(); ctx.ellipse(x, y, s * 0.5, s * 0.5 * (0.6 + 0.4 * (p.open || 0)), 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = PAL.foe.lit; ctx.lineWidth = 1.5; ctx.stroke(); } else ART.drawMon(ctx, p.mon || 'ink', x, y, s * 0.5, { blink: !!p.blink, scared: !!p.scared }); }
  else if (k === 'boss') { ctx.save(); ctx.translate(x, y); ctx.scale(1 + (p.sq || 0) * 0.2, 1 - (p.sq || 0) * 0.2); ART.drawMon(ctx, p.mon || 'boss_spit', 0, 0, s * 0.5, {}); ctx.restore(); }
  else if (k === 'pet' || k === 'sil') { ctx.save(); ctx.translate(x, y); ctx.scale(1 + (p.sq || 0), 1 + (p.sq || 0)); ART.drawPet(ctx, p.pet || 'tongque', 0, 0, s, k === 'sil' && (p.reveal || 0) < 1 ? 'sil' : p.pose || 'idle', p.pk || 0); if (k === 'sil' && p.reveal > 0 && p.reveal < 1) { ctx.save(); burstPath(ctx, 0, 0, s * 1.3 * p.reveal); ctx.clip(); ART.drawPet(ctx, p.pet, 0, 0, s, 'idle'); ctx.restore(); } /* 新皮肤收尾块：现身 = 颜色从正中一颗爆炸星里长出来盖过黑影（原来两张叠着淡入） */ ctx.restore(); }
  else if (k === 'rays') { const L = C01(p.lit); if (L > 0) { // 新皮肤收尾块（和进化那段同一种画法）：12 道暗格线色实心光柱慢慢转，长短跟着亮度；正中垫一块面板色圆 + 黄铜 3 描边（黑影落在上面才看得见），圆从小弹到满。原来半透明光柱 + 径向渐变光晕
      ctx.save(); ctx.translate(x, y); ctx.save(); ctx.rotate((st.t / 1000) * 0.6); ctx.fillStyle = PAL.DARK.gridLine; const len = s * 1.4 * (0.35 + 0.65 * L); for (let n = 0; n < 12; n++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-s * 0.12, -len); ctx.lineTo(s * 0.12, -len); ctx.fill(); } ctx.restore();
      const R = s * 0.46 * backOut(L / 0.3); if (R > 1) { ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fillStyle = PAL.A.panel; ctx.fill(); ctx.strokeStyle = B.base; ctx.lineWidth = D.LW.art; ctx.stroke(); } ctx.restore(); } }
  else if (k === 'glow') { const L = C01(p.lit); if (L > 0) { ctx.fillStyle = PAL.DARK.cellLight; ctx.beginPath(); ctx.ellipse(x, y, s * 0.6 * L, s * 0.18 * L, 0, 0, Math.PI * 2); ctx.fill(); } } // 脚下一圈：深格色实心椭圆，从小长大（原来面板色 18% 透明）
  else if (k === 'halo') { ctx.strokeStyle = B.lit; ctx.lineWidth = C01(p.lit) > 0.7 ? D.LW.mainBtn : D.LW.fx; ctx.beginPath(); ctx.arc(x, y, s * 0.5 * (1 + 0.05 * Math.sin((st.t / 1000) * Math.PI * 2 * (1 + (p.fast || 0) * 3))), 0, Math.PI * 2); ctx.stroke(); } // 黄铜亮实线（原来面板色半透明）
  else if (k === 'dots') { const L = C01(p.lit); for (let n = 0; n < 12; n++) { const t2 = ((st.t / 900) + n / 12) % 1, a = n * 2.4, d = (1 - t2) * s, r = (0.5 + t2 * 2.5) * L; if (r < 0.5) continue; ctx.fillStyle = PAL.A.panel; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r, 0, Math.PI * 2); ctx.fill(); } } // 往里聚的小点：面板色实心，越近越大（原来越近越不透明）
  else if (k === 'spray') { const tn = PAL.TONES[p.tone || 'jin']; for (let n = 0; n < 10; n++) { const a = n * 0.63; D.spray(ctx, x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.14, tn.face, n + 1); } } // 喷漆：这只宠物的五行正面色实心（原来高光色 60% 透明）
  else if (k === 'ink') { const pts = p.path.map(([px, py]) => ({ x: X(px), y: Y(py) })), n = pts.length - 1, up = p.k * n; ctx.strokeStyle = PAL.inkBody; ctx.lineWidth = p.w * S; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let i = 0; i < n && i < up; i++) { const kk = Math.min(1, up - i); ctx.lineTo(lerp(pts[i].x, pts[i + 1].x, kk), lerp(pts[i].y, pts[i + 1].y, kk)); } ctx.stroke(); ctx.lineCap = 'butt'; }
  else if (k === 'plate') { ctx.fillStyle = PAL.A.paperShade; D.rrp(ctx, x - s / 2, y - s * 0.32, s, s * 0.64, s * 0.05); ctx.fill(); ctx.strokeStyle = C01(p.lit) > 0.5 ? B.lit : B.edge; ctx.lineWidth = 2; ctx.stroke(); if (p.scene && p.lit > 0) vignette(ctx, st, p, x, y, s); }
  else if (k === 'block') D.tile(ctx, 'b' + (p.e || 0), x - s / 2, y - s / 2, s, '', true);
  else if (k === 'mud') { ctx.fillStyle = PAL.inkBody; ctx.beginPath(); ctx.arc(x, y, s / 2, 0, Math.PI * 2); ctx.fill(); }
  else if (k === 'spark') { D.star(ctx, x, y, s * 0.3, PAL.TONES[p.tone || 'jin']); } // 一点光 = 一颗小爆炸星（高光色 + 墨线；原来三层半透明圆）
  else if (k === 'grid') { const L = C01(p.lit), h = s * 0.5 * L; if (L > 0) { ctx.strokeStyle = B.lit; ctx.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * s * 0.2, y - h); ctx.lineTo(x + i * s * 0.2, y + h); ctx.moveTo(x - h, y + i * s * 0.2); ctx.lineTo(x + h, y + i * s * 0.2); ctx.stroke(); } } } // 线从正中往两头画出来（原来淡入）
  else if (k === 'board') { const n = p.n || 9, c = s / n, tint = PAL.chapter(p.ch || 0); if (p.bg) { ctx.fillStyle = tint.bgTop; ctx.fillRect(F.x - F.w, F.y - F.h, F.w * 3, F.h * 3); } for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) { ctx.fillStyle = (Math.floor(r / 3) + Math.floor(q / 3)) % 2 ? tint.cellB : tint.cellA; ctx.fillRect(x - s / 2 + q * c, y - s / 2 + r * c, c - 1, c - 1); } ctx.strokeStyle = tint.grid; ctx.lineWidth = 2; ctx.strokeRect(x - s / 2, y - s / 2, s, s); } // 盘面（第 11 关被擦开露出来的那一块）
  else if (k === 'cells') { const L = C01(p.lit), h = s * 0.5 * L; if (L > 0) { ctx.strokeStyle = B.lit; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i <= 5; i++) { const o = (i - 2.5) * s * 0.2; ctx.moveTo(x + o, y - h); ctx.lineTo(x + o, y + h); ctx.moveTo(x - h, y + o); ctx.lineTo(x + h, y + o); } ctx.stroke(); } } // 线条收成盘面的格子：正中那一格框住墨怪
  else if (k === 'hole') { ctx.fillStyle = PAL.BASE.line; ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.45); ctx.beginPath(); ctx.arc(0, 0, s / 2, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  else if (k === 'lip') { ctx.fillStyle = PAL.TONES.tu.hi; ctx.fillRect(x - s / 2, y, s, s * 0.6); } // 洞口前沿（挡住缩回去的那一截）
  else if (k === 'forest') forest(ctx, x, y, s, p.lit);
  else if (k === 'veil') { ctx.fillStyle = PAL.A.ink; ctx.fillRect(F.x - F.w, F.y - F.h, F.w * 3, F.h * 3); } // 整屏暗下去（换到夜里的树林）
  else if (k === 'eyes') { const op = C01(p.open === undefined ? 1 : p.open), tn = PAL.TONES.mu; [-1, 1].forEach((d) => { ctx.fillStyle = tn.lit; ctx.save(); ctx.translate(x + d * s * 0.28, y); ctx.scale(1, Math.max(0.08, op)); ctx.beginPath(); ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }); } // 林子里一双眼睛（第三章的东西，木的亮色）
}
// 一片树林的黑剪影（S04 末尾露第三章、章页第二章后面锁着的那一格都用它）：一排高矮不一的尖顶树，lit 0–1 = 透出多少木的颜色
function forest(ctx, x, y, s, lit) {
  // 新皮肤收尾块：黑剪影 = 墨怪身体色实心，透出木色 = 细横纹叠上木的影色（原来墨线往木色兑的过渡色）
  const path = () => { ctx.beginPath(); ctx.moveTo(x - s / 2, y + s * 0.2); for (let i = 0; i <= 8; i++) { const tx = x - s / 2 + (i / 8) * s, h = s * (0.22 + 0.14 * Math.abs(Math.sin(i * 2.3 + 1))); ctx.lineTo(tx - s * 0.045, y + s * 0.05); ctx.lineTo(tx, y + s * 0.05 - h); ctx.lineTo(tx + s * 0.045, y + s * 0.05); } ctx.lineTo(x + s / 2, y + s * 0.2); ctx.closePath(); };
  ctx.fillStyle = PAL.inkBody; path(); ctx.fill();
  const L = C01(lit || 0); if (L > 0) stripes(ctx, L, () => { ctx.fillStyle = PAL.TONES.mu.shade; path(); ctx.fill(); });
}
// 章末壁画一格里的小场面：crack 轮裂了墨流进工坊 / face 你的宠物对着头目 / win 头目碎了颜色回来 / mud 墨泥糊住梯田 / terrace 梯田变回来
function vignette(ctx, st, p, x, y, s) {
  ctx.save(); ctx.beginPath(); ctx.rect(x - s * 0.47, y - s * 0.29, s * 0.94 * C01(p.lit), s * 0.58); ctx.clip(); // 新皮肤收尾块：一格亮起来 = 从左往右画出来（原来整格淡入）
  const owned = (st.P.owned || []).slice(0, 5);
  if (p.scene === 'crack') { wheel(ctx, x, y - s * 0.12, s * 0.12, 0, [0, 0, 0, 0, 0], 1, 0); ctx.strokeStyle = PAL.inkBody; ctx.lineWidth = s * 0.04; ctx.beginPath(); ctx.moveTo(x, y - s * 0.02); ctx.lineTo(x - s * 0.1, y + s * 0.12); ctx.lineTo(x - s * 0.25, y + s * 0.2); ctx.stroke(); ctx.fillStyle = PAL.greyDim; ctx.fillRect(x - s * 0.38, y + s * 0.12, s * 0.2, s * 0.12); }
  else if (p.scene === 'face' || p.scene === 'faceMud') { owned.forEach((id, n) => { ART.drawPet(ctx, id, x - s * 0.36 + n * s * 0.1, y + s * 0.04, s * 0.14, 'idle'); rec('owned', x - s * 0.43 + n * s * 0.1, y - s * 0.03, s * 0.14, s * 0.14, { pet: id }); }); for (let n = 0; n < 5; n++) D.tile(ctx, 'b' + n, x - s * 0.42 + n * s * 0.1, y + s * 0.13, s * 0.09, '', true); ART.drawMon(ctx, p.scene === 'faceMud' ? 'boss_mud' : 'boss_spit', x + s * 0.28, y, s * 0.12, {}); }
  else if (p.scene === 'win') { for (let n = 0; n < 6; n++) { ctx.fillStyle = PAL.foe.lit; ctx.beginPath(); ctx.arc(x + Math.cos(n) * s * 0.2, y + Math.sin(n * 2) * s * 0.12, s * 0.02, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = PAL.ELEM.jin[0]; ctx.fillRect(x - s * 0.15, y + s * 0.02, s * 0.3, s * 0.15); ctx.fillStyle = PAL.ELEM.tu[0]; ctx.beginPath(); ctx.moveTo(x - s * 0.2, y + s * 0.02); ctx.lineTo(x, y - s * 0.12); ctx.lineTo(x + s * 0.2, y + s * 0.02); ctx.fill(); }
  else if (p.scene === 'mud' || p.scene === 'terrace') { for (let i = 0; i < 4; i++) { ctx.fillStyle = p.scene === 'mud' && i < 3 ? PAL.inkBody : i % 2 ? PAL.ELEM.tu[0] : PAL.ELEM.mu[0]; ctx.fillRect(x - s * 0.46, y - s * 0.2 + i * s * 0.12, s * 0.92, s * 0.1); } }
  ctx.restore();
}
// ---------- 对外 ----------
function prep(clip, params) {
  const P = paramsOf(Object.assign({}, clip.params || {}, params || {})), base = sub(clip, P);
  const R = { clip: base, P: { base: P }, sides: null };
  if (clip.sides) { R.sides = [sub(clip, sideParams(P, 0)), sub(clip, sideParams(P, 1))]; R.P[0] = sideParams(P, 0); R.P[1] = sideParams(P, 1); }
  [R.clip].concat(R.sides || []).forEach((c) => { c.beats = (c.beats || []).slice().sort((a, b) => a.at - b.at); });
  return R;
}
function open(clip, o) {
  o = o || {};
  const R = prep(clip, o.params);
  const r = { clip, id: clip.id, R, frame: o.frame || { x: 0, y: 0, w: 300, h: 300 }, layout: o.layout || (clip.sides ? 'pair' : clip.panes ? 'mural' : 'full'), rate: o.rate || 1, mute: !!o.mute, t: 0, len: clip.len, done: false, pane: 0, held: false,
    update(dt) { if (r.held) return; const t0 = r.t; r.t = Math.min(r.len, r.t + dt * r.rate); if (!r.mute) cues(r, t0, r.t); r.done = r.t >= r.len; r.pane = paneOf(R.clip, r.t); },
    seek(ms) { r.t = Math.max(0, Math.min(r.len, ms)); r.done = r.t >= r.len; r.pane = paneOf(R.clip, r.t); },
    stepBeat() { const nx = R.clip.beats.find((b) => b.at > r.t + 0.5); const to = nx ? nx.at : r.len; const t0 = r.t; r.t = to; if (!r.mute) cues(r, t0, r.t); r.done = r.t >= r.len; r.pane = paneOf(R.clip, r.t); r.held = true; },
    restart() { r.t = 0; r.done = false; r.pane = 0; r.held = false; },
    close() { r.closed = true; },
    draw(ctx) { REC = clip.id; try { drawReel(ctx, r); } finally { REC = null; } },
  };
  return r;
}
function cues(r, t0, t1) {
  const R = r.R; if (t1 <= t0 && t0 > 0) return;
  R.clip.beats.forEach((b) => { if (b.at < t0 || b.at >= t1 || (t0 > 0 && b.at === t0)) return; const nm = b.do === 'sound' ? b.name : b.snd !== undefined ? b.snd : b.do === 'pane' ? 'pane' + Math.min(3, (b.n || paneOf(R.clip, b.at)) + 1) : b.do === 'skill.use' ? SKILL_SND[b.kind || R.P.base.kind] : SND[b.do]; if (nm) IO.sound(nm, b.vol || 0.5); if (b.do === 'haptic' || b.hap) IO.haptic(b.level || b.hap || 'light'); });
}
function drawReel(ctx, r) {
  const F = r.frame, R = r.R, t = r.t;
  if (r.layout === 'full') { drawFull(ctx, stateAt(R, t), F); rec('frame', F.x, F.y, F.w, F.h, { t: Math.round(t) }); return; }
  if (r.layout === 'pair') { // 前 → 后左右两块；12-01 画面验收第 9 条：两块各让出箭头那一截，箭头尖不扎进右边那块
    const half = F.w / 2, al = Math.min(26, F.w * 0.08), gap = al / 2 + 4;
    [0, 1].forEach((side) => { const st = stateAt(R, t, side), P = { x: side ? F.x + half + gap : F.x + 4, y: F.y + 4, w: half - 4 - gap, h: F.h - 8 }; drawStage(ctx, st, P, 1); rec('side', P.x, P.y, P.w, P.h, { side }); });
    D.arrow(ctx, F.x + half, F.y + F.h / 2, al, 0, PAL.TONES.jin);
    return;
  }
  if (r.layout === 'stack') { // 12-01 画面验收第 4 条：放映室里放升级演示，前在上、后在下，各占半个放映框（左右并排只剩一条细条）
    const half = F.h / 2, al = Math.min(26, F.h * 0.08), gap = al / 2 + 4;
    [0, 1].forEach((side) => { const st = stateAt(R, t, side), P = { x: F.x + 4, y: side ? F.y + half + gap : F.y + 4, w: F.w - 8, h: half - 4 - gap }; drawStage(ctx, st, P, 1); rec('side', P.x, P.y, P.w, P.h, { side }); });
    D.arrow(ctx, F.x + F.w / 2, F.y + half, al, Math.PI / 2, PAL.TONES.jin);
    return;
  }
  const P = R.clip.panes || [[0, r.len]], n = P.length, gap = 6, ph = (F.h - gap * (n - 1)) / n, cur = paneOf(R.clip, t);
  P.forEach(([a, b], i) => {
    const box = { x: F.x, y: F.y + i * (ph + gap), w: F.w, h: ph };
    ctx.fillStyle = PAL.A.panel; D.rrp(ctx, box.x, box.y, box.w, box.h, 8); ctx.fill(); ctx.strokeStyle = i === cur ? PAL.A.ink : PAL.A.gridLine; ctx.lineWidth = i === cur ? D.LW.panel : D.LW.unit; ctx.stroke(); // 新皮肤第 4 块：壁画格 = 面板色、正在演的那格墨线 2.5、别的格线色 1.5（原来纸影兑纸底的暗格 + 黄铜边）
    let alpha = 0;
    if (t >= a) { const sw = Math.min(1, (t - a) / 180); alpha = i === cur ? (i === 0 ? 1 : 0.35 + 0.65 * sw) : 0.35; if (i < cur && t - P[cur][0] < 180) alpha = 1 - 0.65 * Math.min(1, (t - P[cur][0]) / 180); const st = stateAt(R, Math.min(t, b - 0.01), undefined); if (t >= b && st.counter) st.counter.since = 9; drawStage(ctx, st, { x: box.x + 4, y: box.y + 4, w: box.w - 8, h: box.h - 8 }, alpha > 0 ? 1 : 0); if (alpha > 0 && alpha < 0.99) { ctx.save(); D.rrp(ctx, box.x + 2, box.y + 2, box.w - 4, box.h - 4, 7); ctx.clip(); ctx.fillStyle = PAL.A.panel; const step = alpha < 0.5 ? 3 : 4; for (let yy = Math.round(box.y); yy < box.y + box.h; yy += step) ctx.fillRect(box.x, yy, box.w, 1.5); ctx.restore(); } } // 新皮肤第 4 块：不是正在演的格 = 盖面板色细横纹（「褪色」，和关牌里没选中的宠物同一个画法），原来压三成五透明 // 12-01 画面验收第 10 条：放过的那格停在演完的样子（计数器的数字滚完，不停在半路）
    rec('pane', box.x, box.y, box.w, box.h, { i, a: Math.round(alpha * 100) / 100, cur: i === cur });
  });
}
// ---------- 体检（T603 格式、T604 不撒谎）。开机跑一遍，有错的那一段换成一格空板 ----------
const GROUPS = ['lesson', 'out', 'mural', 'skill', 'gain', 'scene', 'live', 'story'];
function lint(clips, rules) {
  const out = [], ids = new Set(), keep = IO.rules; if (rules) IO.rules = rules;
  try {
    (clips || []).forEach((c) => {
      const bad = (msg) => out.push({ id: c && c.id, msg });
      if (!c || !c.id) return bad('没有编号');
      if (ids.has(c.id)) bad('编号重复'); ids.add(c.id);
      if (GROUPS.indexOf(c.group) < 0) bad('分组不在名单里：' + c.group);
      if (c.script) return; // 实景段（真盘面上演）：只查编号、分组
      if (!(c.len > 0)) bad('没有总长');
      if (c.lock && c.len > 6000) bad('会锁的段超过 6 秒');
      if (c.group === 'mural' || (c.group === 'skill')) { if (!c.panes || c.panes.length !== 3) bad('壁画要正好 3 格'); }
      if (c.sides && (c.panes)) bad('演示板不分格');
      (c.beats || []).forEach((b, i) => { if (VOCAB.indexOf(b.do) < 0) bad('第 ' + i + ' 拍的动作不在词表里：' + b.do); if (b.at < 0 || b.at > c.len) bad('第 ' + i + ' 拍超出总长'); });
      if (c.panes) (c.beats || []).forEach((b, i) => { const pi = paneOf(c, b.at), end = c.panes[pi][1], d = b.dur !== undefined ? b.dur : b.do === 'unit.clear' ? clearLen(b) : DUR[b.do] || 0; if (b.at + d > end + 1) bad('第 ' + i + ' 拍（' + b.do + '）演到下一格去了'); });
      if (c.panes) c.panes.forEach((p, i) => { if (p[1] > c.len || p[0] >= p[1] || (i && p[0] < c.panes[i - 1][1] - 0.5)) bad('第 ' + i + ' 格的起止不对'); });
      truth(c, bad);
    });
  } finally { IO.rules = keep; }
  return out;
}
// 分镜不撒谎：照规则的样子逐拍核（羽毛只啄方块墨块金属；火只落墨怪头目；丝只补空格且同一排；爪子只夹手上的块、夹完还连着、不夹 1 格的；水珠只碰手上的块；碎的那排确实满了、没有没打开的障碍）
function truth(c, bad) {
  const samples = c.sides ? [0, 1] : [undefined], PG = IO.rules && IO.rules.PG, cases = [];
  if (c.gain && PG) ['tongque', 'baozhu', 'modou', 'huli', 'lvgui'].forEach((pet) => { if (c.pets && c.pets.indexOf(pet) < 0) return; for (let lv = 1; lv < 10; lv++) if (PG.petGain(pet, lv) === c.gain) cases.push({ pet, lv, lv0: lv, lv1: lv + 1 }); });
  else (c.lvs || [c.lv || (c.params && c.params.lv) || 3]).forEach((lv) => cases.push(Object.assign({}, c.params || {}, { lv })));
  cases.forEach((params) => { const pet = params.pet, lv = params.lv; {
      let R; try { R = prep(c, params); } catch (e) { bad('占位换不了：' + e.message); return; }
      samples.forEach((side) => { const clip = R.sides ? R.sides[side] : R.clip;
        clip.beats.forEach((b, i) => {
          if (b.side !== undefined && side !== undefined && b.side !== side) return;
          if (b.min !== undefined && !(R.P[side === undefined ? 'base' : side].n >= b.min)) return;
          const st = stateAt(R, b.at, side, b), at = (rc) => cellAt(st, rc), kind = b.kind || st.P.kind;
          const W = (m) => bad('第 ' + i + ' 拍（' + b.do + (pet ? '，' + pet + ' ' + lv + ' 级' : '') + (side !== undefined ? '，' + (side ? '右' : '左') : '') + '）' + m);
          if (b.do === 'skill.use') {
            if (kind === 'peck' && b.who && !(at(b.who) && (solid(at(b.who).t) || at(b.who).t === 'Z'))) W('羽毛的目标不是方块、墨块、金属');
            if (kind === 'fire') [b.who].concat(b.also || []).forEach((rc) => { const x = at(rc); if (!x || !(isMon(x.t) || x.t === 'X')) W('火没落在墨怪、头目身上'); });
            if (kind === 'silk' || kind === 'oldsilk') { const cs = silkCells(b, st.P.n); if (cs.some((rc) => !at(rc) || at(rc).t !== '.')) W('丝落在不是空格的地方'); if (cs.some((rc) => rc[0] !== cs[0][0])) W('丝补的格不在同一排'); }
            if (kind === 'gnaw') { const p = st.tray[b.i]; if (!p || p.gone) W('爪子没夹手上的块'); else if (p.cells.length < 2) W('爪子夹了只剩 1 格的块'); else if (!connected(p.cells.filter((_, j) => j !== b.cell))) W('夹完那块断成两截'); }
            if ((kind === 'turn' || kind === 'flip' || kind === 'morph') && !(st.tray[b.i] && !st.tray[b.i].gone)) W('水珠没碰手上的块');
          }
          if (b.do === 'unit.clear') (b.cells || []).forEach((rc) => { const x = at(rc); if (!x || x.t === '.' || x.t === 'Z' || x.t === 'D') W('碎的那排没摆满或有没打开的障碍（' + rc + '）'); });
          if (b.do === 'cell.set' && (b.cells || [b.who]).some((rc) => at(rc) && (at(rc).t === 'Z' || at(rc).t === 'D'))) W('障碍被直接换掉（金属只许羽毛打开、土堆只许带爪痕的块打开）');
          if (b.do === 'piece.drop') { const p = st.tray[b.i]; if (!p || p.gone) W('放的块不在手上'); else p.cells.forEach((q) => { const x = at([b.who[0] + q.r, b.who[1] + q.c]); if (!x || x.t !== '.') W('块放在不空的地方'); }); }
          if (b.do === 'mon.hop' && !(at(b.to) && at(b.to).t === '.')) W('墨怪跳到不空的格');
          if (b.do === 'mon.bump' && !(at(b.to) && at(b.to).t !== '.')) W('撞上的那格是空的');
        });
      });
    }
  });
}
function clearLen(b) { const f = b.from || (b.cells && b.cells[0]) || [0, 0]; return 45 * Math.max(0, ...(b.cells || []).map((rc) => Math.max(Math.abs(rc[0] - f[0]), Math.abs(rc[1] - f[1])))) + 260; }
function connected(cells) { if (!cells.length) return false; const key = (q) => q.r + ',' + q.c, set = new Set(cells.map(key)), seen = new Set([key(cells[0])]), st = [cells[0]]; while (st.length) { const q = st.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const k2 = (q.r + a) + ',' + (q.c + b); if (set.has(k2) && !seen.has(k2)) { seen.add(k2); st.push({ r: q.r + a, c: q.c + b }); } }); } return seen.size === cells.length; }
// 一段报错时换上的「一格空板」
const EMPTY = { id: '_empty', group: 'mural', len: 600, panes: [[0, 200], [200, 400], [400, 600]], stage: { cols: 5, rows: 2 }, beats: [] };
module.exports = { init, open, lint, prep, stateAt, paramsOf, drawHand, VOCAB, DUR, SHAPES, GROUPS, EMPTY, pieceOf, wheel, forest, stripes, backOut, burstPath };
