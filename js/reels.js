// 全部分镜的表（段 6，细设计第五节、附录 A-2）。一段 = 台子 + 开场摆什么 + 时间轴（一行一拍：第几毫秒、多长、做什么）+ 分格。
// 规矩：这个文件去掉注释以后不许有汉字（T606）；格数、环格数只许写占位（'$n'、'$ring'、'$ring0-4' 这类），播的时候照这只宠物这一级从规则表取（T605）。
// 台子的字：'.' 空、'#' 方块（'0'–'4' 指定五行色）、'm' 小墨怪、'o' 墨苔怪、'n' 粘墨怪、'Z' 金属、'D' 土堆、'I' 墨块 / 泥格、'B' 铜砖、'X' 头目（左上角，占 2×2，另外三格写 'x'）。
const SH = require('./reel.js').SHAPES;
const b = (at, d, o, dur) => Object.assign({ at, do: d }, o || {}, dur !== undefined ? { dur } : {});
const dims = (shape) => { const cs = SH[shape] || SH[1]; return { h: Math.max(...cs.map((q) => q[0])) + 1, w: Math.max(...cs.map((q) => q[1])) + 1 }; };
// 手指拖托盘第 i 块放到 [行, 列]（块浮在指尖上方 1.6 格，和真的一样）。t 起点；sp 拖多快（默认 700）。返回拍子和结束时刻
function place(t, i, rc, shape, o) {
  o = o || {}; const d = dims(shape), sp = o.sp || 700, tg = { rc, dx: d.w / 2, dy: d.h + 1.1 };
  const out = [b(t, 'hand.show', { to: 'tray' + i }, o.fast ? 120 : 200), b(t + (o.fast ? 120 : 200), 'hand.press', {}, o.fast ? 100 : 160), b(t + (o.fast ? 120 : 200), 'piece.pick', { i }), b(t + (o.fast ? 220 : 360), 'hand.drag', { to: tg, carry: 'tray' + i }, sp)];
  const e = t + (o.fast ? 220 : 360) + sp; out.push(b(e, 'piece.drop', { i, who: rc }), b(e, 'hand.lift', { hide: true }));
  out.end = e; return out;
}
// 手指从环里拖起技能块，停在 [行, 列] 上（落点那格黄铜亮边）
function skillDrag(t, rc, o) { o = o || {}; const sp = o.sp || 700; const out = [b(t, 'hand.show', { to: 'ring' }, 150), b(t + 150, 'hand.press', {}, 120), b(t + 270, 'hand.drag', { to: { rc, dx: 0.5, dy: 2.1 }, carry: 'skill' }, sp)]; out.end = t + 270 + sp; return out; }
function skillToTray(t, i, o) { o = o || {}; const sp = o.sp || 700; const out = [b(t, 'hand.show', { to: 'ring' }, 150), b(t + 150, 'hand.press', {}, 120), b(t + 270, 'hand.drag', { to: 'tray' + i, carry: 'skill' }, sp)]; out.end = t + 270 + sp; return out; }
const row = (r, c0, c1) => { const o = []; for (let c = c0; c <= c1; c++) o.push([r, c]); return o; };
// 技能壁画、技能演示的第一格（五只一样）：手指补满最上面那排 → 碎 → 光飞进环，亮最后一格 → 整圈闪 → 技能块从环正中冒出来（0–1500）
function charge(cols) {
  const gap = [0, cols - 1], cells = row(0, 0, cols - 1);
  return [b(0, 'hand.show', { to: 'tray0' }, 150), b(150, 'hand.press', {}, 100), b(150, 'piece.pick', { i: 0 }), b(250, 'hand.drag', { to: { rc: gap, dx: 0.5, dy: 2.1 }, carry: 'tray0' }, 450), b(700, 'piece.drop', { i: 0, who: gap }), b(700, 'hand.lift', { hide: true }), b(700, 'unit.flash', { cells }, 200), b(900, 'unit.clear', { cells, from: gap }), b(950, 'ring.light', { from: [0, Math.floor(cols / 2)] }, 380), b(1100, 'ring.full', {}, 400)];
}
const chargeRow = (cols) => '#'.repeat(cols - 1) + '.';
const RING = { pet: '$form', max: '$ring', lit: '$ring-1' };
const CLIPS = [
  // ---------- 乙 说明壁画 ----------
  { id: 'M03', group: 'mural', lock: true, len: 5200, panes: [[0, 1700], [1700, 3300], [3300, 5200]], reset: { 2: 1200 },
    stage: { cols: 5, rows: 2, rowsAt: ['01m23', '.....'], tray: ['1'] },
    beats: [b(0, 'pane'), b(0, 'mon.shake', { who: [0, 2], lv: 1 }, 400), b(400, 'mon.shake', { who: [0, 2], lv: 2 }, 400), b(800, 'mon.shake', { who: [0, 2], lv: 3 }, 400), b(1000, 'mon.foot', { who: [0, 2], to: [1, 2] }),
      b(1700, 'pane'), b(1700, 'mon.shake', { who: [0, 2], lv: 3 }, 200), b(1900, 'mon.hop', { who: [0, 2], to: [1, 2] }),
      b(3300, 'pane')].concat(place(3350, 0, [1, 2], '1', { sp: 600 }), [b(4400, 'mon.bump', { who: [0, 2], to: [1, 2] })]) },
  // ---------- 丙 技能壁画 ----------
  { id: 'K01', group: 'skill', lock: true, len: 5000, panes: [[0, 1500], [1500, 3200], [3200, 5000]], params: { pet: 'tongque' }, lvs: [1, 4],
    stage: { cols: 5, rows: 3, rowsAt: [chargeRow(5), '.....', '01.34'], runs: [{ r: 1, c: 2, n: '$n', center: false }], tray: ['1', '2v'], ring: RING },
    beats: [b(0, 'pane')].concat(charge(5), [b(1500, 'pane'), b(1820, 'cell.edge', { cells: row(1, 0, 4).concat(row(2, 0, 4)), solid: true }, 1300)], skillDrag(1550, [1, 2]),
      [b(3200, 'pane'), b(3250, 'skill.use', { kind: 'peck', who: [1, 2] }), b(3250, 'hand.lift', { hide: true })], place(3750, 1, [1, 2], '2v', { sp: 500, fast: true }), [b(4560, 'unit.clear', { cells: row(2, 0, 4), from: [2, 2] })]) },
  // ---------- 丁 升级演示（两格并排：左升级前、右升级后）----------
  { id: 'G_ring', group: 'gain', gain: 'ring', sides: true, len: 3600,
    stage: { cols: 4, rows: 1, rowsAt: ['....'], ring: { pet: '$form', max: '$ring0', lit: '$ring0-4' } },
    beats: [b(500, 'ring.merge', { side: 1, snd: 'ringMerge' })].concat(...[1100, 1700, 2300].map((t) => [b(t, 'cell.set', { cells: row(0, 0, 3), e: 0 }, 120), b(t + 120, 'unit.flash', { cells: row(0, 0, 3) }, 160), b(t + 240, 'unit.clear', { cells: row(0, 0, 3), from: [0, 0] }), b(t + 240, 'ring.light', { from: [0, 2] }, 360)]), [b(2900, 'ring.full', { side: 1, keep: true }, 400), b(3300, 'pet.pose', { side: 1, pose: 'hop' }, 300)]) },
];
module.exports = { CLIPS, b, place, skillDrag, skillToTray, charge, row };
module.exports.byId = (id) => CLIPS.find((c) => c.id === id) || null;
module.exports.GAIN_N = { tongque: 'G_peck', baozhu: 'G_gnaw', modou: 'G_fill', huli: 'G_burn' };
// ---------- 放映室的目录（附录 B，146 项）：编号、分组、种类（clip 小棋盘 / full 整屏 / evo 进化动画 / live 真盘面上演）----------
// 实景段：setup = 临时存档摆到哪一关、带谁几级；script = 照写好的脚本自己走几手（place 放最好的一手、skill 用技能块、lose 堵死、revive 救命、tap 点按钮、pose 宠物做姿势）
const PETS5 = ['tongque', 'huli', 'baozhu', 'modou', 'lvgui'];
const LIVE = {};
const live = (id, group, setup, script, len) => { LIVE[id] = { id, group, setup, script, len }; };
// 关里演出：开局先演 7 段（每次进关都演，不走闸门）
[[4, 'A04'], [8, 'A08'], [10, 'A10'], [12, 'A12'], [13, 'A13'], [17, 'A17'], [20, 'A20']].forEach(([lv, id]) => live(id, 'live', { level: lv, pet: lv === 12 ? 'baozhu' : 'tongque', lv: 3 }, [{ at: 3000, do: 'place' }], 4200));
live('X03_tongque', 'live', { level: 7, pet: 'tongque', lv: 3 }, [{ at: 2600, do: 'place' }, { at: 3400, do: 'place' }], 4200);
function catalog(PG) {
  const out = [], add = (id, group, kind, o) => out.push(Object.assign({ id, group, kind }, o || {}));
  for (let i = 1; i <= 20; i++) add('L' + String(i).padStart(2, '0'), 'lesson', 'live');
  for (let i = 1; i <= 8; i++) add('O' + String(i).padStart(2, '0'), 'out', 'live');
  for (let i = 1; i <= 15; i++) add('M' + String(i).padStart(2, '0'), 'mural', 'clip', { clip: 'M' + String(i).padStart(2, '0') });
  const KS = { tongque: ['K01', 'K06', 'K11'], huli: ['K02', 'K07', 'K14'], baozhu: ['K03', 'K08', 'K12'], modou: ['K04', 'K09', 'K13'], lvgui: ['K05', 'K10', 'K15'] }, KLV = [3, 7, 10];
  for (let i = 1; i <= 15; i++) { const id = 'K' + String(i).padStart(2, '0'); const pet = PETS5.find((p) => KS[p].indexOf(id) >= 0), f = KS[pet].indexOf(id); add(id, 'skill', 'clip', { clip: id, params: { pet, lv: KLV[f] } }); }
  PETS5.forEach((pet) => { for (let lv = 2; lv <= 10; lv++) { const g = PG ? PG.petGain(pet, lv - 1) : 'ring'; add('G_' + pet + '_' + lv, 'gain', g === 'evo' || g === 'ult' ? 'evo' : 'clip', { clip: g === 'ring' ? 'G_ring' : g === 'n' ? module.exports.GAIN_N[pet] : null, params: { pet, lv0: lv - 1, lv1: lv }, then: g === 'evo' ? KS[pet][1] : g === 'ult' ? KS[pet][2] : null, pet, lv }); } });
  PETS5.forEach((pet) => add('E_' + pet, 'scene', 'full', { clip: 'E', params: { pet } }));
  PETS5.forEach((pet) => [5, 10].forEach((lv) => add('V_' + pet + '_' + lv, 'scene', 'evo', { params: { pet, lv }, then: KS[pet][lv === 5 ? 1 : 2], pet, lv })));
  ['A04', 'A08', 'A10', 'A12', 'A13', 'A17', 'A20', 'X01', 'X02_1', 'X02_2', 'X02_3'].forEach((id) => add(id, 'live', 'live'));
  PETS5.forEach((pet) => add('X03_' + pet, 'live', 'live'));
  PETS5.forEach((pet) => add('P_' + pet, 'live', 'live'));
  add('X04', 'live', 'live');
  ['S01', 'S02', 'S03', 'S04'].forEach((id, i) => add(id, 'story', 'full', { clip: id, params: { chapter: i % 2 } }));
  add('W1', 'story', 'full', { clip: 'W', params: { chapter: 0 } }); add('W2', 'story', 'full', { clip: 'W', params: { chapter: 1 } });
  out.forEach((e) => { if (e.kind === 'live') e.live = LIVE[e.id] || null; });
  return out;
}
module.exports.LIVE = LIVE;
module.exports.catalog = catalog;
module.exports.PETS5 = PETS5;
