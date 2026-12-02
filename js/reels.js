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
// 闪两下再从落点往两边碎（真的消除同一个四拍）
const fill = (t, cells, from) => [b(t, 'unit.flash', { cells }, 240), b(t + 240, 'unit.clear', { cells, from })];
const box = (br, bc) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push([br * 3 + r, bc * 3 + c]); return o; };
const solidBox = (rows, bc) => box(0, bc).filter(([r, c]) => rows[r][c] !== '.');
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
  { id: 'M01', group: 'mural', lock: true, len: 5000, panes: [[0, 1600], [1600, 3200], [3200, 5000]], reset: { 1: 0, 2: 0 },
    stage: { cols: 6, rows: 3, rowsAt: ['01234.', '2.341.', '340..0'], tray: ['1', '1', '1'] },
    beats: [b(0, 'pane')].concat(place(80, 0, [0, 5], '1', { sp: 450, fast: true }), fill(760, row(0, 0, 5), [0, 5]), [b(1600, 'pane')], place(1680, 1, [2, 4], '1', { sp: 450, fast: true }), fill(2360, [[0, 4], [1, 4], [2, 4]], [2, 4]), [b(3200, 'pane'), b(3240, 'cell.edge', { cells: box(0, 0) }, 1500)], place(3300, 2, [1, 1], '1', { sp: 500, fast: true }), fill(4030, box(0, 0), [1, 1])) },
  { id: 'M02', group: 'mural', lock: true, len: 4800, panes: [[0, 1500], [1500, 3200], [3200, 4800]],
    stage: { cols: 5, rows: 2, rowsAt: ['0m1.2', '.....'], tray: ['1'], counter: { key: 'mon', n: 4 } },
    beats: [b(0, 'pane'), b(100, 'cell.edge', { who: [0, 3], n: 3 }, 1300), b(1500, 'pane')].concat(place(1560, 0, [0, 3], '1', { sp: 600 }), fill(2540, row(0, 0, 4), [0, 3]), [b(3200, 'pane'), b(3300, 'mon.fly', { who: [0, 1], to: 'counter' }), b(3800, 'counter.hit', { d: 1 })]) },
  { id: 'M04', group: 'mural', lock: true, len: 5200, panes: [[0, 1700], [1700, 3300], [3300, 5200]],
    stage: { cols: 5, rows: 2, rowsAt: ['01o2.', '.....'], tray: ['1'] },
    beats: [b(0, 'pane'), b(0, 'mon.shake', { who: [0, 2], lv: 1 }, 400), b(400, 'mon.shake', { who: [0, 2], lv: 2 }, 400), b(800, 'mon.shake', { who: [0, 2], lv: 3 }, 400), b(1000, 'mon.foot', { who: [0, 2], to: [1, 2] }),
      b(1700, 'pane'), b(1900, 'mon.hop', { who: [0, 2], to: [1, 2], ink: true }), b(2400, 'cell.edge', { who: [0, 2], n: 2 }, 800), b(3300, 'pane')].concat(place(3360, 0, [0, 4], '1', { sp: 600 }), fill(4340, row(0, 0, 4), [0, 4])) },
  { id: 'M05', group: 'mural', lock: true, len: 5600, panes: [[0, 1800], [1800, 3400], [3400, 5600]],
    stage: { cols: 5, rows: 2, rowsAt: ['01n..', '.....'], tray: ['2h', '1'] },
    beats: [b(0, 'pane'), b(100, 'mon.shake', { who: [0, 2], lv: 1 }, 500), b(600, 'mon.shake', { who: [0, 2], lv: 2 }, 500), b(1100, 'mon.shake', { who: [0, 2], lv: 3 }, 500),
      b(1800, 'pane'), b(1900, 'mon.spit', { who: [0, 2], i: 0, cell: [0, 2] }), b(2700, 'mon.hop', { who: [0, 2], to: [1, 2] }), b(3400, 'pane')].concat(place(3440, 0, [0, 2], '3h', { sp: 600 }), fill(4420, row(0, 0, 4), [0, 2])) },
  { id: 'M06', group: 'mural', lock: true, len: 5800, panes: [[0, 1800], [1800, 3600], [3600, 5800]],
    stage: { cols: 6, rows: 3, rowsAt: ['..Xx..', '01xx2.', '1203..'], tray: ['1'], counter: { key: 'boss', n: 9 } },
    beats: [b(0, 'pane')].concat(place(60, 0, [1, 5], '1', { sp: 500, fast: true }), fill(800, row(1, 0, 5), [1, 5]), [b(1100, 'mon.fly', { who: [1, 3], to: 'counter', what: 'star' }), b(1575, 'counter.hit', { d: 1 }),
      b(1800, 'pane')], ...[1850, 2350].map((t) => [b(t, 'cell.set', { cells: [[1, 0], [1, 1], [1, 4], [1, 5]] }, 120), b(t + 120, 'unit.flash', { cells: row(1, 0, 5) }, 120), b(t + 240, 'unit.clear', { cells: row(1, 0, 5), from: [1, 5] }, 300), b(t + 260, 'mon.fly', { who: [1, 3], to: 'counter', what: 'star' }, 300), b(t + 560, 'counter.hit', { d: 1 })]),
      [b(2900, 'mon.shake', { who: [0, 2], lv: 3 }, 680), b(3000, 'boss.foot', { who: [0, 2], to: [1, 4] }), b(3600, 'pane'), b(3700, 'boss.leap', { who: [0, 2], to: [1, 4] }, 1100)]) },
  { id: 'M07', group: 'mural', lock: true, len: 5600, panes: [[0, 1800], [1800, 3600], [3600, 5600]], params: { boss: 'mud' },
    stage: { cols: 6, rows: 3, rowsAt: ['..Xx..', '01xx2.', '1203..'], tray: ['1', '1'], counter: { key: 'boss', n: 9 } },
    beats: [b(0, 'pane'), b(100, 'mon.shake', { who: [0, 2], lv: 1 }, 350), b(450, 'mon.shake', { who: [0, 2], lv: 2 }, 350), b(800, 'mon.shake', { who: [0, 2], lv: 3 }, 300), b(1050, 'mon.spit', { who: [0, 2], i: 0, cell: [0, 1] }),
      b(1800, 'pane')].concat(place(1840, 1, [1, 5], '1', { sp: 600, fast: true }), fill(2700, row(1, 0, 5), [1, 5]), [b(2880, 'mon.fly', { who: [1, 3], to: 'counter', what: 'star' }), b(3370, 'counter.hit', { d: 1 }),
      b(3600, 'pane'), b(3650, 'mon.fly', { who: [1, 3], to: 'counter', what: 'star' }, 300), b(3950, 'counter.hit', { d: 1 }), b(3800, 'mon.fly', { who: [1, 2], to: 'counter', what: 'star' }, 300), b(4100, 'counter.hit', { d: 1 }), b(4150, 'boss.foot', { who: [0, 2], to: [1, 4] }), b(4400, 'boss.leap', { who: [0, 2], to: [1, 4] }, 1100)]) },
  { id: 'M08', group: 'mural', lock: true, len: 5600, panes: [[0, 1900], [1900, 3600], [3600, 5600]], params: { pet: 'tongque', lv: 3 },
    stage: { cols: 5, rows: 2, rowsAt: ['.....', '01Z2.'], tray: ['1'], ring: { pet: '$form', max: '$ring', lit: '$ring' } },
    beats: [b(0, 'pane')].concat(place(60, 0, [1, 4], '1', { sp: 560 }), [b(1000, 'unit.dull', { who: [1, 2], cells: row(1, 0, 4) }, 500), b(1330, 'pet.pose', { pose: 'shake' }, 560),
      b(1900, 'pane'), b(1900, 'ring.full', { keep: true }, 400)], skillDrag(2300, [1, 2]), [b(2600, 'cell.edge', { who: [1, 2], n: 3 }, 900),
      b(3600, 'pane'), b(3650, 'skill.use', { kind: 'peck', who: [1, 2], n: 1 }), b(3650, 'hand.lift', { hide: true })], fill(4300, row(1, 0, 4), [1, 2])) },
  { id: 'M09', group: 'mural', lock: true, len: 5800, panes: [[0, 1900], [1900, 3800], [3800, 5800]], params: { pet: 'baozhu', lv: 3 },
    stage: { cols: 5, rows: 2, rowsAt: ['.....', '01D23'], tray: ['2h'], ring: { pet: '$form', max: '$ring', lit: '$ring' } },
    beats: [b(0, 'pane'), b(200, 'unit.dull', { who: [1, 2], cells: row(1, 0, 4) }, 600), b(900, 'pet.pose', { pose: 'shake' }, 560),
      b(1900, 'pane'), b(1900, 'ring.full', { keep: true }, 400)].concat(skillToTray(2300, 0, { sp: 600 }), [b(3200, 'skill.use', { kind: 'gnaw', i: 0, cell: 1 }, 400), b(3200, 'hand.lift', { hide: true }),
      b(3800, 'pane')], place(3850, 0, [0, 2], '1', { sp: 520, fast: true }), fill(4700, row(1, 0, 4), [1, 2])) },
  { id: 'M10', group: 'mural', lock: true, len: 5800, panes: [[0, 1800], [1800, 3600], [3600, 5800]], reset: { 2: 900 },
    stage: { cols: 6, rows: 3, rowsAt: ['BB0.B1', '1B.BB0', 'BBB02B'], tray: ['1', '1', '1'], ring: { pet: '$form', max: '$ring', lit: '$ring' }, bar: true, counter: { key: 'block', n: 24 } },
    beats: [b(0, 'pane'), b(150, 'pet.fly', { to: [2, 4] }, 260), b(410, 'skill.use', { kind: 'peck', who: [2, 4], n: 1, snd: 'fixDing' }, 300), b(720, 'pet.back', {}, 260), b(900, 'cell.edge', { cells: [[0, 3], [1, 2], [2, 4]], n: 3 }, 850),
      b(1800, 'pane')].concat(...[[0, [0, 3]], [1, [1, 2]], [2, [2, 4]]].map(([i, rc], n) => { const t = 1830 + n * 480, rr = rc[0]; return place(t, i, rc, '1', { sp: 200, fast: true }).concat([b(t + 430, 'unit.clear', { cells: row(rr, 0, 5), from: rc }, 300), b(t + 450, 'mon.fly', { who: rc, to: 'counter', what: 'block' }, 250), b(t + 700, 'counter.hit', { d: 1 }, 100)]); }),
      [b(3600, 'pane'), b(3650, 'hand.show', { to: 'tray1' }, 200), b(5150, 'dim', { to: 0.6 }, 400), b(5300, 'pet.pose', { pose: 'sad', hold: true }, 400)]) },
  { id: 'M11', group: 'mural', lock: true, len: 5000, panes: [[0, 1700], [1700, 3300], [3300, 5000]],
    stage: { cols: 5, rows: 2, rowsAt: ['0123.', '1234.'], tray: ['1', '1'], ring: { pet: '$form', max: '$ring', lit: '$ring-2' } },
    beats: [b(0, 'pane')].concat(place(60, 0, [0, 4], '1', { sp: 450, fast: true }), [b(730, 'unit.flash', { cells: row(0, 0, 4) }, 200), b(930, 'unit.clear', { cells: row(0, 0, 4), from: [0, 4] }), b(950, 'ring.light', { from: [0, 2] }, 380),
      b(1700, 'pane')], place(1700, 1, [1, 4], '1', { sp: 450, fast: true }), [b(2370, 'unit.flash', { cells: row(1, 0, 4) }, 100), b(2470, 'unit.clear', { cells: row(1, 0, 4), from: [1, 4] }), b(2480, 'ring.light', { from: [1, 2] }, 380), b(2850, 'ring.full', {}, 400),
      b(3300, 'pane')], skillDrag(3350, [0, 2]), [b(4100, 'cell.edge', { cells: row(0, 0, 4).concat(row(1, 0, 4)), n: 2 }, 800)]) },
  { id: 'M12', group: 'mural', lock: true, len: 4800, panes: [[0, 1600], [1600, 3200], [3200, 4800]],
    stage: { cols: 5, rows: 3, rowsAt: ['0..m2', '.....', '....1'], tray: ['1', '1', '2h'], slots: true },
    beats: [b(0, 'pane')].concat(place(40, 0, [1, 1], '1', { sp: 380, fast: true }), [b(660, 'slot.bite', { i: 2 })], place(760, 1, [2, 1], '1', { sp: 380, fast: true }), [b(1380, 'slot.bite', { i: 2 }),
      b(1600, 'pane'), b(1700, 'cell.set', { who: [1, 3], e: 2 }, 120), b(2000, 'cell.set', { who: [2, 3], e: 3 }, 120), b(2050, 'slot.bite', { i: 2 }), b(2300, 'cell.set', { who: [1, 0], e: 4 }, 120), b(2600, 'cell.set', { who: [2, 4 - 4], e: 0 }, 120), b(2650, 'slot.bite', { i: 1 }),
      b(3200, 'pane')], place(3220, 2, [0, 1], '2h', { sp: 420, fast: true }), [b(3870, 'unit.flash', { cells: row(0, 0, 4) }, 160), b(4030, 'unit.clear', { cells: row(0, 0, 4), from: [0, 1] }, 300), b(4100, 'mon.fly', { who: [0, 3], to: 'bag' }, 300), b(4300, 'slot.fly', {}, 480)]) },
  { id: 'M13', group: 'mural', lock: true, len: 4600, panes: [[0, 1500], [1500, 3100], [3100, 4600]],
    stage: { cols: 5, rows: 2, rowsAt: ['01m2.', '.....'], tray: ['1'], waves: 2 },
    beats: [b(0, 'pane')].concat(place(40, 0, [0, 4], '1', { sp: 450, fast: true }), [b(720, 'unit.flash', { cells: row(0, 0, 4) }, 160), b(880, 'unit.clear', { cells: row(0, 0, 4), from: [0, 4] }), b(960, 'mon.fly', { who: [0, 2], to: { x: 0.85, y: 0.05 } }),
      b(1500, 'pane'), b(1650, 'cell.set', { cells: [[0, 1], [1, 3]], t: 'm', wave: 1 }, 300),
      b(3100, 'pane'), b(3150, 'cell.set', { who: [1, 1], t: 'm', wave: 1 }, 250), b(3450, 'cell.set', { cells: [[0, 0], [0, 2], [0, 3], [0, 4], [1, 0], [1, 2], [1, 4]] }, 160), b(3650, 'unit.flash', { cells: row(0, 0, 4).concat(row(1, 0, 4)) }, 160), b(3810, 'unit.clear', { cells: row(0, 0, 4).concat(row(1, 0, 4)), from: [0, 2] }, 360),
      b(3900, 'mon.fly', { who: [0, 1], to: { x: 0.85, y: 0.05 } }, 350), b(3950, 'mon.fly', { who: [1, 1], to: { x: 0.85, y: 0.05 } }, 350), b(4000, 'mon.fly', { who: [1, 3], to: { x: 0.85, y: 0.05 } }, 350), b(4250, 'flash', {}, 350)]) },
  { id: 'M14', group: 'mural', lock: true, len: 5400, panes: [[0, 1600], [1600, 3200], [3200, 5400]],
    stage: { cols: 9, rows: 3, rowsAt: ['012.34012', '3.4012.40', '12340.123'], tray: ['3h', 'O4', 'L4'], ring: { pet: '$form', max: '$ring' }, btn: 'tv' },
    beats: [b(0, 'pane'), b(300, 'unit.dull', { tray: 0 }), b(700, 'unit.dull', { tray: 1 }), b(1100, 'unit.dull', { tray: 2 }),
      b(1600, 'pane'), b(1700, 'cell.edge', { who: 'btn' }, 500), b(1800, 'hand.tap', { to: 'btn' }), b(2150, 'slot.bite', { who: 'btn' }),
      b(3200, 'pane'), b(3250, 'pet.fly', { to: [1, 1] }, 260), b(3510, 'unit.clear', { cells: solidBox(['012.34012', '3.4012.40', '12340.123'], 0), from: [1, 1] }, 300), b(3520, 'pet.pose', { pose: 'squash' }, 120),
      b(3800, 'pet.fly', { to: [1, 4] }, 280), b(4080, 'unit.clear', { cells: solidBox(['012.34012', '3.4012.40', '12340.123'], 1), from: [1, 4] }, 300), b(4370, 'pet.fly', { to: [1, 7] }, 280), b(4650, 'unit.clear', { cells: solidBox(['012.34012', '3.4012.40', '12340.123'], 2), from: [1, 7] }, 300),
      b(4950, 'pet.back', {}, 260), b(5000, 'piece.morph', { i: 0, to: '1' }), b(5050, 'piece.morph', { i: 1, to: '1' }), b(5100, 'piece.morph', { i: 2, to: '2h' })] },
  { id: 'M15', group: 'mural', lock: true, len: 5200, panes: [[0, 1700], [1700, 3300], [3300, 5200]], params: { pet: 'huli', lv: 3, helper: 'tongque', obstacle: 'metal' },
    stage: { cols: 5, rows: 2, rowsAt: ['.....', '01Z23'], ring: { pet: '$form', max: '$ring' }, btn: '$helper' },
    beats: [b(0, 'pane'), b(200, 'unit.dull', { who: [1, 2], cells: row(1, 0, 4) }, 500), b(750, 'pet.pose', { pose: 'look', dir: Math.PI }, 300), b(1100, 'pet.pose', { pose: 'sad', hold: true }, 400),
      b(1700, 'pane'), b(1750, 'cell.edge', { who: 'btn' }, 500), b(2000, 'hand.tap', { to: 'btn' }),
      b(3300, 'pane'), b(3350, 'pet.swap', { to: '$helper' }, 300), b(3700, 'skill.pop', { kind: 'peck', n: 1 }), b(3950, 'skill.use', { kind: 'peck', who: [1, 2], n: 1 }), b(4500, 'unit.flash', { cells: row(1, 0, 4) }, 200), b(4700, 'unit.clear', { cells: row(1, 0, 4), from: [1, 2] })] },
  // ---------- 丙 技能壁画 ----------
  { id: 'K01', group: 'skill', lock: true, len: 5000, panes: [[0, 1500], [1500, 3200], [3200, 5000]], params: { pet: 'tongque' }, lvs: [1, 4],
    stage: { cols: 5, rows: 3, rowsAt: [chargeRow(5), '.....', '01.34'], runs: [{ r: 1, c: 2, n: '$n', center: false }], tray: ['1', '2v'], ring: RING },
    beats: [b(0, 'pane')].concat(charge(5), [b(1500, 'pane'), b(1820, 'cell.edge', { cells: row(1, 0, 4).concat(row(2, 0, 4)), solid: true }, 1300)], skillDrag(1550, [1, 2]),
      [b(3200, 'pane'), b(3250, 'skill.use', { kind: 'peck', who: [1, 2] }), b(3250, 'hand.lift', { hide: true })], place(3750, 1, [1, 2], '2v', { sp: 500, fast: true }), [b(4560, 'unit.clear', { cells: row(2, 0, 4), from: [2, 2] })]) },
  { id: 'K02', group: 'skill', lock: true, len: 4600, panes: [[0, 1500], [1500, 3100], [3100, 4600]], params: { pet: 'huli' }, lvs: [1, 4],
    stage: { cols: 5, rows: 3, rowsAt: [chargeRow(5), '.m.m.', '.....'], tray: ['1'], ring: RING, counter: { key: 'mon', n: 3 } },
    beats: [b(0, 'pane')].concat(charge(5), [b(1500, 'pane'), b(1800, 'cell.edge', { cells: [[1, 1], [1, 3]] }, 1200)], skillDrag(1550, [1, 1]), [b(3100, 'pane'), b(3150, 'skill.use', { kind: 'fire', who: [1, 1] }, 700), b(3150, 'hand.lift', { hide: true }), b(3790, 'counter.hit', { d: 1 })]) },
  { id: 'K03', group: 'skill', lock: true, len: 5200, panes: [[0, 1500], [1500, 3300], [3300, 5200]], params: { pet: 'baozhu' }, lvs: [1, 4],
    stage: { cols: 5, rows: 3, rowsAt: [chargeRow(5), '.....', '0..12'], tray: ['1', 'L3'], ring: RING },
    beats: [b(0, 'pane')].concat(charge(5), [b(1500, 'pane')], skillToTray(1550, 1), [b(2600, 'skill.use', { kind: 'gnaw', i: 1, cell: 0 }, 600), b(2600, 'hand.lift', { hide: true }), b(3300, 'pane')], place(3350, 1, [2, 1], '2h', { sp: 500, fast: true }), fill(4080, row(2, 0, 4), [2, 1])) },
  { id: 'K04', group: 'skill', lock: true, len: 4800, panes: [[0, 1500], [1500, 3100], [3100, 4800]], params: { pet: 'modou' }, lvs: [1, 4],
    stage: { cols: 5, rows: 3, rowsAt: [chargeRow(5), '.....', '01234'], runs: [{ r: 2, c: 1, n: '$n', t: '.' }], tray: ['1'], ring: RING },
    beats: [b(0, 'pane')].concat(charge(5), [b(1500, 'pane'), b(1800, 'cell.edge', { cells: row(2, 1, 3), n: 3 }, 1200)], skillDrag(1550, [2, 1]), [b(3100, 'pane'), b(3150, 'skill.use', { kind: 'silk', run: { who: [2, 1] } }, 450), b(3150, 'hand.lift', { hide: true })], fill(3700, row(2, 0, 4), [2, 1])) },
  { id: 'K05', group: 'skill', lock: true, len: 5000, panes: [[0, 1500], [1500, 3300], [3300, 5000]], params: { pet: 'lvgui' },
    stage: { cols: 5, rows: 3, rowsAt: [chargeRow(5), '.....', '0...4'], tray: ['1', '3v'], ring: RING },
    beats: [b(0, 'pane')].concat(charge(5), [b(1500, 'pane')], skillToTray(1550, 1), [b(2600, 'skill.use', { kind: 'turn', i: 1 }, 500), b(2600, 'hand.lift', { hide: true }), b(3300, 'pane')], place(3350, 1, [2, 1], '3h', { sp: 500, fast: true }), fill(4080, row(2, 0, 4), [2, 1])) },
  { id: 'K06', group: 'skill', lock: true, len: 5200, panes: [[0, 1500], [1500, 3400], [3400, 5200]], params: { pet: 'tongque' }, lvs: [5, 7],
    stage: { cols: 5, rows: 4, rowsAt: [chargeRow(5), '0.1.2', '.324.', '1.0.3'], tray: ['1'], ring: RING },
    beats: [b(0, 'pane')].concat(charge(5), [b(1500, 'pane')], skillDrag(1550, [2, 2]), [b(2530, 'line.show', { from: [2, 2], dir: 'u', len: 2 }, 280), b(2820, 'line.show', { from: [2, 2], dir: 'r', len: 2 }, 280), b(3110, 'line.show', { from: [2, 2], dir: 'u', len: 2 }, 280),
      b(3400, 'pane'), b(3450, 'skill.use', { kind: 'peck', who: [2, 2], dir: 'v' }, 600), b(3450, 'hand.lift', { hide: true })]) },
  { id: 'K07', group: 'skill', lock: true, len: 5400, panes: [[0, 1500], [1500, 3400], [3400, 5400]], params: { pet: 'huli' }, lvs: [5, 8],
    stage: { cols: 5, rows: 4, rowsAt: [chargeRow(5), '.....', 'm..m.', '.....'], tray: ['1'], ring: RING, counter: { key: 'mon', n: 3 } },
    beats: [b(0, 'pane')].concat(charge(5), [b(1500, 'pane')], skillDrag(1550, [2, 0]), [b(2600, 'line.show', { from: [2, 0], dir: 'r', len: 3, fire: true }, 700),
      b(3400, 'pane'), b(3450, 'skill.use', { kind: 'fire', who: [2, 0], also: [[2, 3]], line: true, dir: 'r', len: 3 }, 900), b(3450, 'hand.lift', { hide: true }), b(4090, 'counter.hit', { d: 1 }), b(4250, 'counter.hit', { d: 1 })]) },
  { id: 'K08', group: 'skill', lock: true, len: 5600, panes: [[0, 1500], [1500, 3200], [3200, 5600]], params: { pet: 'baozhu' }, lvs: [5],
    stage: { cols: 5, rows: 4, rowsAt: [chargeRow(5), '.....', '01D23', '.....'], tray: ['1', '2h'], ring: RING },
    beats: [b(0, 'pane')].concat(charge(5), [b(1500, 'pane')], skillToTray(1550, 1, { sp: 500 }), [b(2350, 'skill.use', { kind: 'gnaw', i: 1, cell: 1 }, 500), b(2350, 'hand.lift', { hide: true }), b(3200, 'pane')],
      place(3250, 1, [3, 3], '1', { sp: 500, fast: true }).map((x) => (x.do === 'piece.drop' ? Object.assign(x, { wide: true }) : x)), fill(4100, row(2, 0, 4), [2, 2])) },
  { id: 'K09', group: 'skill', lock: true, len: 5600, panes: [[0, 1500], [1500, 3200], [3200, 5600]], params: { pet: 'modou' }, lvs: [5],
    stage: { cols: 5, rows: 3, rowsAt: [chargeRow(5), '.....', '0m..4'], tray: ['1'], ring: RING },
    beats: [b(0, 'pane')].concat(charge(5), [b(1500, 'pane'), b(1800, 'cell.edge', { cells: [[2, 1]], n: 3 }, 1200)], skillDrag(1550, [2, 2]), [b(3200, 'pane'), b(3250, 'skill.use', { kind: 'silk', cells: [[2, 2]] }, 300), b(3250, 'hand.lift', { hide: true }),
      b(3600, 'mon.tie', { who: [2, 1], n: 3 }), b(4100, 'mon.shake', { who: [2, 1], lv: 3 }, 700), b(4300, 'mon.foot', { who: [2, 1], to: [1, 1] }), b(4900, 'mon.tie', { who: [2, 1], n: 2 }, 200)]) },
  { id: 'K10', group: 'skill', lock: true, len: 5400, panes: [[0, 1500], [1500, 3400], [3400, 5400]], params: { pet: 'lvgui' }, lvs: [5],
    stage: { cols: 5, rows: 3, rowsAt: [chargeRow(5), '0123.', '012..'], tray: ['1', 'L3'], ring: RING },
    beats: [b(0, 'pane')].concat(charge(5), [b(1500, 'pane')], skillToTray(1550, 1), [b(2600, 'skill.use', { kind: 'flip', i: 1 }, 500), b(2600, 'hand.lift', { hide: true }), b(3400, 'pane')], place(3450, 1, [1, 3], 'J3', { sp: 500, fast: true }), fill(4180, row(1, 0, 4).concat(row(2, 0, 4)), [2, 4])) },
  { id: 'K11', group: 'skill', lock: true, len: 5800, panes: [[0, 1500], [1500, 3600], [3600, 5800]], params: { pet: 'tongque' }, lvs: [10],
    stage: { cols: 5, rows: 4, rowsAt: [chargeRow(5), '.0.1.', '2...3', '.4.0.'], tray: ['1', '1'], ring: RING },
    beats: [b(0, 'pane')].concat(charge(5), [b(1500, 'pane')], skillDrag(1550, [1, 1], { sp: 400 }), [b(2230, 'skill.use', { kind: 'peck', who: [1, 1], n: 1, keep: true }, 350)], skillDrag(2600, [2, 0], { sp: 400 }), [b(3280, 'skill.use', { kind: 'peck', who: [2, 0], n: 1, keep: true }, 300),
      b(3600, 'pane')], place(3650, 1, [1, 2], '1', { sp: 500, fast: true }), skillDrag(4450, [3, 1], { sp: 450 }), [b(5180, 'skill.use', { kind: 'peck', who: [3, 1], n: 1 }, 400), b(5180, 'hand.lift', { hide: true })]) },
  { id: 'K12', group: 'skill', lock: true, len: 5600, panes: [[0, 1500], [1500, 3200], [3200, 5600]], params: { pet: 'baozhu' }, lvs: [10],
    stage: { cols: 5, rows: 3, rowsAt: [chargeRow(5), '.....', '01.23'], tray: ['1', '2h'], ring: RING },
    beats: [b(0, 'pane')].concat(charge(5), [b(1500, 'pane')], skillToTray(1550, 1, { sp: 500 }), [b(2330, 'skill.use', { kind: 'gnaw', i: 1, cell: 1 }, 500), b(2330, 'hand.lift', { hide: true }), b(2850, 'skill.pop', { kind: 'crumb' }, 300),
      b(3200, 'pane')], skillDrag(3250, [2, 2]), [b(4250, 'skill.use', { kind: 'crumb', who: [2, 2] }, 300), b(4250, 'hand.lift', { hide: true })], fill(4600, row(2, 0, 4), [2, 2])) },
  { id: 'K13', group: 'skill', lock: true, len: 5800, panes: [[0, 1500], [1500, 3200], [3200, 5800]], params: { pet: 'modou' }, lvs: [10],
    stage: { cols: 5, rows: 3, rowsAt: [chargeRow(5), '.....', '01.23'], tray: ['1'], ring: RING },
    beats: [b(0, 'pane')].concat(charge(5), [b(1500, 'pane')], skillDrag(1550, [2, 2], { sp: 450 }), [b(2280, 'skill.use', { kind: 'silk', cells: [[2, 2]] }, 200), b(2280, 'hand.lift', { hide: true }), b(2490, 'unit.flash', { cells: row(2, 0, 4) }, 240), b(2730, 'unit.clear', { cells: row(2, 0, 4), from: [2, 2], oldsilk: true }),
      b(3200, 'pane'), b(3300, 'cell.set', { who: [2, 0], e: 1 }, 160), b(3500, 'cell.set', { who: [2, 1], e: 3 }, 160), b(3700, 'cell.set', { who: [2, 3], e: 4 }, 160), b(3900, 'cell.set', { who: [2, 4], e: 0 }, 160)], fill(4150, row(2, 0, 4), [2, 4])) },
  { id: 'K14', group: 'skill', lock: true, len: 5800, panes: [[0, 1500], [1500, 3400], [3400, 5800]], params: { pet: 'huli' }, lvs: [10],
    stage: { cols: 6, rows: 4, rowsAt: [chargeRow(6), '..Xx..', '01xx2.', '1.02..'], tray: ['1', '1'], ring: RING, counter: { key: 'boss', n: 9 } },
    beats: [b(0, 'pane')].concat(charge(6), [b(1500, 'pane')], skillDrag(1550, [1, 2]), [b(2550, 'skill.use', { kind: 'fire', who: [1, 2], flames: '$n-1' }, 500), b(2550, 'hand.lift', { hide: true }), b(2700, 'mon.fly', { who: [1, 2], to: 'counter', what: 'star' }, 400), b(3100, 'counter.hit', { d: 1 }),
      b(3400, 'pane')], place(3450, 1, [2, 5], '1', { sp: 500, fast: true }), fill(4180, row(2, 0, 5), [2, 5]), [b(4450, 'mon.fly', { who: [2, 3], to: 'counter', what: 'star' }, 400), b(4850, 'counter.hit', { d: 1 }), b(4700, 'mon.fly', { who: [1, 3], to: 'counter', what: 'flame' }, 400), b(5100, 'counter.hit', { d: 1 })]) },
  { id: 'K15', group: 'skill', lock: true, len: 5600, panes: [[0, 1500], [1500, 3400], [3400, 5600]], params: { pet: 'lvgui' }, lvs: [10],
    stage: { cols: 5, rows: 3, rowsAt: [chargeRow(5), '0.123', '1..34'], tray: ['1', '3h'], ring: RING },
    beats: [b(0, 'pane')].concat(charge(5), [b(1500, 'pane')], skillToTray(1550, 1), [b(2600, 'skill.use', { kind: 'morph', i: 1, to: 'L3' }, 600), b(2600, 'hand.lift', { hide: true }), b(3400, 'pane')], place(3450, 1, [1, 1], 'L3', { sp: 500, fast: true }), fill(4180, row(1, 0, 4).concat(row(2, 0, 4)), [2, 1])) },
  // ---------- 丁 升级演示（两格并排：左升级前、右升级后）----------
  { id: 'G_ring', group: 'gain', gain: 'ring', sides: true, len: 3600,
    stage: { cols: 4, rows: 1, rowsAt: ['....'], ring: { pet: '$form', max: '$ring0', lit: '$ring0-4' } },
    beats: [b(500, 'ring.merge', { side: 1, snd: 'ringMerge' })].concat(...[1100, 1700, 2300].map((t) => [b(t, 'cell.set', { cells: row(0, 0, 3), e: 0 }, 120), b(t + 120, 'unit.flash', { cells: row(0, 0, 3) }, 160), b(t + 240, 'unit.clear', { cells: row(0, 0, 3), from: [0, 0] }), b(t + 240, 'ring.light', { from: [0, 2] }, 360)]), [b(2900, 'ring.full', { side: 1, keep: true }, 400), b(3300, 'pet.pose', { side: 1, pose: 'hop' }, 300)]) },
  { id: 'G_peck', group: 'gain', gain: 'n', pets: ['tongque'], sides: true, len: 3200,
    stage: { cols: 5, rows: 1, rowsAt: ['.123.'], ring: { pet: '$form', max: '$ring', lit: '$ring' } },
    beats: [b(0, 'skill.pop', {}, 200), b(600, 'hand.show', { to: 'ring' }, 100), b(650, 'hand.drag', { to: { rc: [0, 2], dx: 0.5, dy: 2.1 }, carry: 'skill' }, 700), b(1400, 'skill.use', { kind: 'peck', who: [0, 2] }, 700), b(1400, 'hand.lift', { hide: true }), b(2200, 'cell.edge', { side: 1, cells: [[0, 1], [0, 3]], n: 3 }, 900)] },
  { id: 'G_gnaw', group: 'gain', gain: 'n', pets: ['baozhu'], sides: true, len: 3400,
    stage: { cols: 4, rows: 1, rowsAt: ['....'], tray: ['2h', '2v', 'L3'], ring: { pet: '$form', max: '$ring', lit: '$ring' } },
    beats: [b(0, 'skill.pop', {}, 200)].concat(...[0, 1, 2].map((k) => [b(600 + k * 450, 'skill.use', { kind: 'gnaw', i: k, cell: 0, min: k + 1, keep: true }, 420)]), [b(2400, 'cell.edge', { side: 1, who: 'ring', n: 3 }, 900)]) },
  { id: 'G_fill', group: 'gain', gain: 'n', pets: ['modou'], sides: true, len: 3600,
    stage: { cols: 5, rows: 1, rowsAt: ['01234'], runs: [{ r: 0, c: 1, n: '$n1', t: '.' }], ring: { pet: '$form', max: '$ring', lit: '$ring' } },
    beats: [b(0, 'skill.pop', {}, 200), b(600, 'hand.show', { to: 'ring' }, 100), b(650, 'hand.drag', { to: { rc: [0, 1], dx: 0.5, dy: 2.1 }, carry: 'skill' }, 600), b(1300, 'skill.use', { kind: 'silk', run: { who: [0, 1] } }, 500), b(1300, 'hand.lift', { hide: true }), b(1900, 'unit.flash', { side: 1, cells: row(0, 0, 4) }, 240), b(2140, 'unit.clear', { side: 1, cells: row(0, 0, 4), from: [0, 1] })] },
  { id: 'G_burn', group: 'gain', gain: 'n', pets: ['huli'], sides: true, len: 3600, params: { boss: 'spit' },
    stage: { cols: 5, rows: 2, rowsAt: ['.Xx..', '.xx..'], tray: ['1', '1'], ring: { pet: '$form', max: '$ring', lit: '$ring' }, counter: { key: 'boss', n: 9 } },
    beats: [b(0, 'skill.pop', {}, 200), b(600, 'skill.use', { kind: 'fire', who: [0, 1], flames: '$n-1' }, 500), b(900, 'counter.hit', { d: 1 }), b(1400, 'cell.set', { who: [1, 4], e: 2 }, 160), b(1600, 'counter.hit', { d: 1, min: 2, burn: [0, 1] }), b(2000, 'cell.set', { who: [0, 4], e: 3 }, 160), b(2200, 'counter.hit', { d: 1, min: 3, burn: [0, 1] })] },
  // ---------- 戊 新宠物出场（五只共用一段，换宠物）：黑处 → 剪影出来 → 剪影定住 → 一闪 → 现身 → 亮相 ----------
  // 12-01 画面验收第 1 条：黑影后面垫一圈慢慢转的放射光（rays，进化那段同一种画法），剪影出来时亮到六成、定住时全亮、现身后退到三成，黑影才看得见
  // 段 7 C（全量设计第 292 条，Cc 定 B）：出场和它的技能壁画合成一段约 5 秒——这段压到 2800（六步照旧：黑处 300 → 剪影出来 700 → 定住 500 → 一闪 → 现身 800 → 亮相 500），
  // 演完不等 ▶，直接接它技能壁画的第三格（放本事那一格，见 main.js playEntrance）。原来 4600
  { id: 'E', group: 'scene', lock: true, len: 2800, params: { pet: 'tongque' },
    beats: [b(0, 'prop.add', { id: 'glow', kind: 'glow', x: 0.5, y: 0.66, s: 0.7, lit: 0 }, 50), b(0, 'prop.tint', { id: 'glow', lit: 1 }, 300), b(0, 'sound', { name: 'ent1' }),
      b(0, 'prop.add', { id: 'rays', kind: 'rays', x: 0.5, y: 0.5, s: 0.9, lit: 0 }, 1), b(300, 'prop.tint', { id: 'rays', lit: 0.6 }, 700), b(1000, 'prop.tint', { id: 'rays', lit: 1 }, 500), b(1700, 'prop.tint', { id: 'rays', lit: 0.3 }, 800),
      b(300, 'prop.add', { id: 'sil', kind: 'sil', pet: '$pet', x: 0.5, y: 0.78, s: 0.3, reveal: 0, pose: 'idle' }, 100), b(300, 'prop.move', { id: 'sil', y: 0.5, s: 0.55 }, 700), b(300, 'prop.add', { id: 'dots', kind: 'dots', x: 0.5, y: 0.5, s: 0.7, lit: 0 }, 100), b(350, 'prop.tint', { id: 'dots', lit: 1 }, 550),
      b(1000, 'prop.add', { id: 'halo', kind: 'halo', x: 0.5, y: 0.5, s: 0.72, lit: 0.4, fast: 0 }, 100), b(1000, 'prop.move', { id: 'halo', fast: 1 }, 500), b(1000, 'sound', { name: 'ent2' }), b(1250, 'sound', { name: 'ent2' }), b(1000, 'prop.tint', { id: 'dots', lit: 0 }, 500),
      b(1500, 'flash', { snd: 'ent3', hap: 'heavy' }, 400),
      b(1700, 'prop.add', { id: 'spray', kind: 'spray', x: 0.5, y: 0.5, s: 0.6, tone: '$tone', a: 0 }, 50), b(1700, 'prop.move', { id: 'spray', a: 1 }, 300), b(1700, 'prop.move', { id: 'sil', reveal: 1 }, 600), b(1700, 'prop.move', { id: 'sil', sq: 0.08 }, 300), b(2000, 'prop.move', { id: 'sil', sq: 0 }, 300), b(1700, 'sound', { name: 'ent4', hap: 'medium' }), b(1850, 'sound', { name: 'chirp' }),
      b(2300, 'prop.add', { id: 'sil', kind: 'sil', pet: '$pet', x: 0.5, y: 0.5, s: 0.55, reveal: 1, pose: 'hop2', pk: 0 }, 1), b(2300, 'prop.move', { id: 'sil', pk: 1, lin: true }, 500)] },
  // ---------- 庚 无字主线（细设计第五节庚，方案 A：不出人，只出五行轮、墨、地方、宠物和墨怪；Cc 12-01 定）----------
  // 坐标：x、y 是一屏宽、一屏高的几分之几，s 是短边的几分之几；镜头 layer.pan id 'cam'（dx 横走、dy 竖走、z 推近），天那一层 par 0 不跟镜头走
  // S01 第一章开场（4400，第一次锁着）：远山顶上的五行轮慢慢转 → 咔，裂开一道缝、五瓣从金开始一瓣瓣暗掉 → 墨从裂缝淌下来顺着山流，镜头跟着往下走到山脚的工坊 →
  // 工坊暗下去、地上鼓起三个墨泡睁开眼变成小墨怪 → 镜头推近中间那只，它眨一下眼，周围的线条收成盘面的格子，它正好坐在一格里
  // 段 7 C（全量设计第 292 条，Cc 定 B）：S01–S03 第一次也不锁——照样自己演，点一下就关（讲故事，不教新规矩）；S04 照旧锁着
  { id: 'S01', group: 'story', lock: false, len: 4400,
    beats: [b(0, 'layer.add', { id: 'sky', kind: 'sky', col: 'sky', e: 0, par: 0 }, 1), b(0, 'layer.add', { id: 'far', kind: 'hills', col: 'far', y: 0.5, h: 0.16, seed: 2.5 }, 1), b(0, 'layer.add', { id: 'mid', kind: 'hills', col: 'mid', e: 0, y: 1.25, h: 0.1, seed: 3 }, 1), b(0, 'layer.add', { id: 'gnd', kind: 'ground', col: 'near', y: 1.7 }, 1),
      b(0, 'prop.add', { id: 'shop', kind: 'workshop', x: 0.5, y: 1.66, s: 0.5, lit: 1 }, 1), b(0, 'prop.add', { id: 'wh', kind: 'wheel', x: 0.5, y: 0.26, s: 0.34, petals: [1, 1, 1, 1, 1] }, 1), b(0, 'prop.move', { id: 'wh', rot: 1.2566, lin: true }, 800),
      b(800, 'prop.tint', { id: 'wh', crack: 1, snd: 'wheelCrack', hap: 'medium' }, 160)].concat([0, 1, 2, 3, 4].map((i) => b(880 + i * 110, 'prop.tint', { id: 'wh', petal: i, off: true }, 140)),
      [b(1500, 'ink.flow', { id: 'ink', path: [[0.5, 0.19], [0.47, 0.36], [0.42, 0.56], [0.47, 0.8], [0.43, 1.05], [0.5, 1.3], [0.46, 1.5], [0.5, 1.64]], w: 0.035, snd: 'inkFlow' }, 1200), b(1500, 'layer.pan', { id: 'cam', dy: 1 }, 1200),
        b(2700, 'prop.tint', { id: 'shop', lit: 0.12 }, 600)],
      ...[0, 1, 2].map((i) => [b(2800 + i * 120, 'prop.add', { id: 'bb' + i, kind: 'bubble', x: 0.35 + 0.15 * i, y: 1.84, s: 0.03, open: 0, mon: 'ink' }, 120), b(2800 + i * 120, 'prop.move', { id: 'bb' + i, s: 0.12 }, 350), b(3250 + i * 100, 'prop.move', { id: 'bb' + i, open: 1, snd: 'plop' }, 250)]),
      [b(3700, 'layer.pan', { id: 'cam', dy: 1.34, z: 2.4, zx: 0.5, zy: 0.5 }, 500), b(3700, 'prop.move', { id: 'shop', a: 0 }, 400), b(3700, 'prop.move', { id: 'ink', a: 0 }, 400), b(3950, 'prop.add', { id: 'bb1', kind: 'bubble', x: 0.5, y: 1.84, s: 0.12, open: 1, mon: 'ink', blink: true }, 1), b(4120, 'prop.add', { id: 'bb1', kind: 'bubble', x: 0.5, y: 1.84, s: 0.12, open: 1, mon: 'ink' }, 1),
        b(4000, 'prop.add', { id: 'cells', kind: 'cells', x: 0.5, y: 1.84, s: 0.75, lit: 0 }, 1), b(4000, 'prop.tint', { id: 'cells', lit: 1 }, 400)]) },
  // 12-01 画面验收第 13 条：推近的时候工坊和那道墨淡掉，推到盘面上最上面不再剩半个工坊、半截墨
  // S02 第二章开场（5400，R-099）：工坊（颜色回来了，远处轮上金那一瓣亮着），镜头沿地上一道墨迹往右走 → 正午的梯田，墨泥从最上面一层往下一层层糊过去 →
  // 田埂边小洞里小穿山甲探头看一眼缩回去 → 最上面那层鼓起一个大泥包，睁眼（泥沼怪），朝镜头吐一团泥 → 泥糊住画面，被一下擦开，露出第 11 关的盘面
  { id: 'S02', group: 'story', lock: false, len: 5400,
    beats: [b(0, 'layer.add', { id: 'sky', kind: 'sky', col: 'sky', e: 0, par: 0 }, 1), b(0, 'layer.add', { id: 'far', kind: 'hills', col: 'far', y: 0.52, h: 0.14, seed: 0.7, par: 0.3 }, 1), b(0, 'prop.add', { id: 'wh', kind: 'wheel', x: 0.24, y: 0.3, s: 0.14, upTo: 1, par: 0.3 }, 1),
      b(0, 'layer.add', { id: 'gnd', kind: 'ground', col: 'near', y: 0.74 }, 1), b(0, 'prop.add', { id: 'shop', kind: 'workshop', x: 0.42, y: 0.7, s: 0.46, lit: 1 }, 1), b(0, 'ink.flow', { id: 'trail', path: [[0.62, 0.8], [0.9, 0.82], [1.2, 0.79], [1.5, 0.83], [1.9, 0.8]], w: 0.02 }, 1), b(0, 'layer.pan', { id: 'cam', dx: 1 }, 1200),
      b(1100, 'layer.add', { id: 'sky2', kind: 'sky', col: 'sky', e: 1, par: 0 }, 300), b(1100, 'layer.add', { id: 'ter', kind: 'terrace', y: 0.3, mud: 0, par: 0 }, 300), b(1300, 'prop.tint', { id: 'ter', mud: 0.62, snd: 'inkFlow' }, 1300),
      b(1100, 'prop.add', { id: 'hole', kind: 'hole', x: 0.72, y: 0.92, s: 0.24, par: 0 }, 300), b(1100, 'prop.add', { id: 'pet', kind: 'pet', pet: 'baozhu', x: 0.72, y: 1.04, s: 0.22, pose: 'look', pk: 0, par: 0 }, 300), b(1100, 'prop.add', { id: 'lip', kind: 'lip', x: 0.72, y: 0.925, s: 0.3, par: 0 }, 300),
      b(2600, 'prop.move', { id: 'pet', y: 0.87 }, 200), b(2800, 'prop.move', { id: 'pet', pk: 1 }, 150), b(2950, 'prop.move', { id: 'pet', y: 1.04 }, 200),
      b(3200, 'prop.add', { id: 'boss', kind: 'bubble', x: 0.5, y: 0.3, s: 0.05, open: 0, mon: 'boss_mud', par: 0 }, 150), b(3200, 'prop.move', { id: 'boss', s: 0.4 }, 500), b(3700, 'prop.move', { id: 'boss', open: 1 }, 300),
      b(4250, 'prop.add', { id: 'bd', kind: 'board', x: 0.5, y: 0.5, s: 0.86, ch: 1, bg: true, a: 0, par: 0 }, 1), b(4250, 'prop.add', { id: 'blob', kind: 'mud', x: 0.5, y: 0.34, s: 0.06, par: 0 }, 1), b(4250, 'prop.move', { id: 'blob', s: 3.2, y: 0.5, snd: 'spit' }, 250),
      b(4500, 'prop.move', { id: 'bd', a: 1 }, 1), b(4700, 'prop.move', { id: 'blob', a: 0 }, 1), b(4700, 'wipe', {}, 600)] },
  // S03 第一章章末壁画（5600）：一面铜板墙，三格一格格亮起来（每格亮起 300、看 1100）：轮裂了墨流进工坊 / 你现在有的宠物站在一排方块上对着大墨怪 / 大墨怪碎成墨点、工坊的颜色回来；
  // 最后三格上方的五行轮，金那一瓣亮起来，一点光从这一瓣飞出画面。第二格画的是存档里真的有的那几只（params.owned）
  { id: 'S03', group: 'story', lock: false, len: 5600,
    beats: [b(0, 'layer.add', { id: 'wall', kind: 'wall', col: 'wall', par: 0 }, 1), b(0, 'prop.add', { id: 'wh', kind: 'wheel', x: 0.5, y: 0.12, s: 0.2, upTo: 0 }, 1)].concat(
      ...['crack', 'face', 'win'].map((sc, i) => [b(0, 'prop.add', { id: 'p' + i, kind: 'plate', x: 0.5, y: 0.33 + i * 0.22, s: 0.6, lit: 0, scene: sc }, 1), b(i * 1400, 'prop.tint', { id: 'p' + i, lit: 1, snd: 'pane' + (i + 1) }, 300)]),
      [b(4300, 'prop.tint', { id: 'wh', petal: 0, snd: 'wheelLit' }, 300), b(4700, 'prop.add', { id: 'sp', kind: 'spark', x: 0.53, y: 0.1, s: 0.12, tone: 'jin' }, 100), b(4800, 'prop.move', { id: 'sp', x: 0.6, y: -0.1 }, 600)]) },
  // S04 第二章章末壁画（6000）：同 S03 的排法——墨泥糊住梯田 / 你现在有的宠物（最多五只）对着泥沼怪 / 泥散开、梯田变回一层层的土黄和绿；土那一瓣亮起来，一点光飞出去。
  // R-207（全量设计第 270 条，Cc 12-01 定 A）：光飞出画面以后多 1.2 秒——光落到一片树林的黑剪影上，林子里亮起一双眼睛，然后暗掉（第三章是木）。
  // 会锁的段不许超过 6 秒，所以三格各压到 1250（亮起 300、看 950），轮亮一瓣 + 光飞走 1050，树林 1200，正好 6000
  // 段 7 C（全量设计第 292 条）：S04 照旧锁着、不许点掉（第 270 条的眼睛要保证看到）；前两格各压 100（1150），后面整体提前 200，总长 5800。最后树林 + 眼睛那 1200 一点没动
  { id: 'S04', group: 'story', lock: true, len: 5800,
    beats: [b(0, 'layer.add', { id: 'wall', kind: 'wall', col: 'wall', par: 0 }, 1), b(0, 'prop.add', { id: 'wh', kind: 'wheel', x: 0.5, y: 0.12, s: 0.2, upTo: 1 }, 1)].concat(
      ...['mud', 'faceMud', 'terrace'].map((sc, i) => [b(0, 'prop.add', { id: 'p' + i, kind: 'plate', x: 0.5, y: 0.33 + i * 0.22, s: 0.6, lit: 0, scene: sc }, 1), b(i * 1150, 'prop.tint', { id: 'p' + i, lit: 1, snd: 'pane' + (i + 1) }, 300)]),
      [b(3650, 'prop.tint', { id: 'wh', petal: 1, snd: 'wheelLit' }, 300), b(3950, 'prop.add', { id: 'sp', kind: 'spark', x: 0.55, y: 0.13, s: 0.12, tone: 'tu' }, 100), b(4000, 'prop.move', { id: 'sp', x: 0.62, y: -0.1 }, 600),
        b(4600, 'prop.add', { id: 'nt', kind: 'veil' }, 200), b(4600, 'prop.add', { id: 'fo', kind: 'forest', x: 0.5, y: 0.64, s: 1.1, lit: 0 }, 200),
        b(4650, 'prop.add', { id: 'sp2', kind: 'spark', x: 0.5, y: -0.05, s: 0.12, tone: 'tu' }, 1), b(4650, 'prop.move', { id: 'sp2', y: 0.5 }, 400), b(5050, 'prop.move', { id: 'sp2', s: 0.3, a: 0 }, 250), b(5050, 'prop.tint', { id: 'fo', lit: 0.6 }, 250),
        b(5150, 'prop.add', { id: 'ey', kind: 'eyes', x: 0.56, y: 0.69, s: 0.2, open: 0 }, 1), b(5150, 'prop.move', { id: 'ey', open: 1 }, 150), b(5400, 'prop.move', { id: 'ey', open: 0.1 }, 80), b(5480, 'prop.move', { id: 'ey', open: 1 }, 80),
        b(5550, 'prop.tint', { id: 'fo', lit: 0 }, 250), b(5600, 'prop.move', { id: 'ey', a: 0 }, 150)]) },
  // 五行轮亮一瓣（940，放映室用；章页上真的那一下画在章页的轮上，同一组数 TIMING.reel.wheelFly / wheelHit / wheelOn）：光从上边飞进来 420 → 撞上轮子，轮子缩一下再弹回 220 → 那一瓣从灰变成它的五行亮色 300
  { id: 'W', group: 'story', len: 940, params: { chapter: 0, tone: 'jin' },
    beats: [b(0, 'layer.add', { id: 'sky', kind: 'sky', col: 'sky', e: '$chapter', par: 0 }, 1), b(0, 'layer.add', { id: 'far', kind: 'hills', col: 'far', y: 0.62, h: 0.1, seed: 2.5 }, 1), b(0, 'prop.add', { id: 'wh', kind: 'wheel', x: 0.5, y: 0.45, s: 0.4, upTo: '$chapter' }, 1),
      b(0, 'prop.add', { id: 'sp', kind: 'spark', x: 0.5, y: 0.06, s: 0.14, tone: '$tone' }, 80), b(0, 'prop.move', { id: 'sp', y: 0.4, lin: true }, 420), b(420, 'prop.move', { id: 'sp', a: 0 }, 60),
      b(420, 'prop.move', { id: 'wh', s: 0.36 }, 110), b(530, 'prop.move', { id: 'wh', s: 0.4 }, 110), b(420, 'prop.tint', { id: 'wh', petal: '$chapter', snd: 'wheelLit' }, 300)] },
];
// 段 7 C（全量设计第 292 条，Cc 定 B）：说明壁画每段压到 4.5 秒以内（第 2 关的 M02 压到 4.2 秒，那关贴着 12 秒的线）。
// 整段按比例压：拍子的起点、写明的拍长、三格起止、重放点一起乘同一个数；没写拍长的拍照词表默认长度（体检会查有没有演到下一格去）
const SQUEEZE = { M01: 4500, M02: 4200, M03: 4500, M04: 4500, M05: 4500, M06: 4500, M07: 4500, M08: 4500, M09: 4500, M10: 4500, M11: 4500, M12: 4500, M13: 4500, M14: 4500, M15: 4500 };
function squeeze(c, len) {
  if (!c || !(c.len > len)) return;
  const f = len / c.len, q = (v) => Math.round(v * f);
  c.beats.forEach((x) => { x.at = q(x.at); if (x.dur !== undefined) x.dur = Math.max(1, q(x.dur)); });
  if (c.panes) c.panes = c.panes.map((p) => [q(p[0]), q(p[1])]);
  if (c.reset) Object.keys(c.reset).forEach((k) => { c.reset[k] = q(c.reset[k]); });
  c.len = len;
  if (c.panes) c.beats.forEach((x) => { // 压完以后还演到下一格去的拍：碎的那一下整拍往前挪到正好演完；别的拍把拍长截到这一格结束
    const p = c.panes.find((pp) => x.at >= pp[0] && x.at < pp[1]) || c.panes[c.panes.length - 1], d = x.dur !== undefined ? x.dur : x.do === 'unit.clear' ? clearMs(x) : DUR0[x.do] || 0;
    if (x.at + d <= p[1]) return;
    if (x.do === 'unit.clear') x.at = Math.max(p[0], p[1] - d); else x.dur = Math.max(1, p[1] - x.at);
  });
}
const DUR0 = require('./reel.js').DUR;
const clearMs = (x) => { const f = x.from || (x.cells && x.cells[0]) || [0, 0]; return 45 * Math.max(0, ...(x.cells || []).map((rc) => Math.max(Math.abs(rc[0] - f[0]), Math.abs(rc[1] - f[1])))) + 260; }; // 和 reel.js 体检里碎一排要多久同一个算法
CLIPS.forEach((c) => { if (SQUEEZE[c.id]) squeeze(c, SQUEEZE[c.id]); });
module.exports = { CLIPS, b, place, skillDrag, skillToTray, charge, row };
module.exports.byId = (id) => CLIPS.find((c) => c.id === id) || null;
module.exports.GAIN_N = { tongque: 'G_peck', baozhu: 'G_gnaw', modou: 'G_fill', huli: 'G_burn' };
// ---------- 放映室的目录（附录 B，146 项；0.9.27 局外多 3 项 = 149）：编号、分组、种类（clip 小棋盘 / full 整屏 / evo 进化动画 / live 真盘面上演）----------
// 实景段：setup = 临时存档摆到哪一关、带谁几级；script = 照写好的脚本自己走几手（place 放最好的一手、skill 用技能块、lose 堵死、revive 救命、tap 点按钮、pose 宠物做姿势）
const PETS5 = ['tongque', 'huli', 'baozhu', 'modou', 'lvgui'];
const LIVE = {};
const live = (id, group, setup, script, len, o) => { LIVE[id] = Object.assign({ id, group, setup, script, len }, o || {}); };
// 关里演出：开局先演 7 段（每次进关都演，不走闸门）
[[4, 'A04'], [8, 'A08'], [10, 'A10'], [12, 'A12'], [13, 'A13'], [17, 'A17'], [20, 'A20']].forEach(([lv, id]) => live(id, 'live', { level: lv, pet: lv === 12 ? 'baozhu' : 'tongque', lv: 3, stage: 20 }, [{ at: 3000, do: 'place' }], 4200, { free: true })); // 段 6 第 12 步：摆成重打（不弹壁画、不教），开局先演照演；从盘面空下来起算
live('X03_tongque', 'live', { level: 7, pet: 'tongque', lv: 3, stage: 20 }, [{ at: 2600, do: 'place' }, { at: 3400, do: 'place' }], 4200, { free: true });
// ---------- 段 6 第 12 步：剩下的 42 段实景（局内 20、局外 8、关里演出 14），放映室里每段都能放 ----------
// 多出来的写法：free = 脚本从「盘面空下来」那一刻起算（壁画演完、开局先演开始以后），len 也从那一刻起算；
// go(H) = 不进关，换成摆到别的页面（关牌、宠物园、结算、章页），modes = 这一段允许停在哪几页（别的页 = 被点回去了，收场）；
// setup.save = 临时存档里多放的几样；script 里 do: 'gift' 宠物格直接给一块技能块（环满那一下照演）、'lose' 堵死、'fn' 调 H（游戏给测试用的那套口子）
const giftAt = (at) => ({ at, do: 'gift' });
const skillAt = (at) => ({ at, do: 'skill' });
const placeAt = (...ats) => ats.map((at) => ({ at, do: 'place' }));
const tapAt = (at, id) => ({ at, do: 'tap', id });
// 局内 20 项：照第五节甲的表摆到那一关、那一手。带壁画的几项先放壁画（放映室里不锁，演完自己收），手指、宠物示范照真的教学走
live('L01', 'lesson', { level: 1, stage: 0, tutDone: false }, placeAt(4600), 6200, { free: true });
live('L02', 'lesson', { level: 1, stage: 0, tutDone: true, taught: { L01: { ok: 1 } } }, placeAt(300, 3200, 5600), 7200, { free: true });
live('L03', 'lesson', { level: 2, owned: [] }, placeAt(2800, 4200), 5400, { free: true });
live('L04', 'lesson', { level: 3, lv: 1 }, placeAt(1200, 2600, 4000), 5400, { free: true });
live('L05', 'lesson', { level: 3, lv: 1, seen: { M11: 1 }, taught: { L04: { ok: 1 } } }, [giftAt(200), skillAt(5600)], 7400, { free: true });
live('L06', 'lesson', { level: 4 }, placeAt(2200, 3600), 5200, { free: true });
live('L07', 'lesson', { level: 6, pet: 'tongque', owned: ['tongque', 'huli'], lvs: { huli: 1 }, save: { switchTeach: { id: 'huli' } } }, [tapAt(2600, 'cardPet_huli'), tapAt(4800, 'cardPet_tongque')], 6600, { go: (H) => H.newPetLevel(5), modes: ['start'] });
live('L08', 'lesson', { level: 6, pet: 'huli', seen: { M12: 1 } }, [giftAt(200), skillAt(5600)], 7400, { free: true });
live('L09', 'lesson', { level: 7 }, placeAt(2600), 4400, { free: true });
live('L10', 'lesson', { level: 8 }, [giftAt(1600), skillAt(7000)], 8600, { free: true });
live('L11', 'lesson', { level: 10, lv: 4 }, placeAt(2400, 3800, 5200), 6800, { free: true });
live('L12', 'lesson', { level: 11, pet: 'baozhu' }, [giftAt(200), skillAt(5600)], 7400, { free: true });
live('L13', 'lesson', { level: 12, pet: 'baozhu', taught: { L12: { ok: 1 } } }, [giftAt(1600), skillAt(2000)].concat(placeAt(6200)), 7600, { free: true });
live('L14', 'lesson', { level: 13, lv: 4 }, placeAt(2400, 3800), 5400, { free: true });
live('L15', 'lesson', { level: 13, pet: 'modou', seen: { M04: 1 }, taught: { L14: { ok: 1 } } }, [giftAt(200), skillAt(5600)], 7400, { free: true });
live('L16', 'lesson', { level: 17, lv: 4 }, placeAt(2400, 3800), 5400, { free: true });
live('L17', 'lesson', { level: 18, pet: 'lvgui' }, [giftAt(200), skillAt(5600)], 7400, { free: true });
live('L18', 'lesson', { level: 20, lv: 4 }, placeAt(2600, 4000), 5800, { free: true });
live('L19', 'lesson', { level: 4, seen: { M03: 1 }, taught: { L06: { ok: 1 } } }, [{ at: 400, do: 'lose' }], 400 + 1500 + 5400 + 3600, { free: true, modes: ['over'] });
live('L20', 'lesson', { level: 8, pet: 'huli', owned: ['huli', 'tongque'], stage: 9, loss: { 7: 2 }, seen: { M08: 1 } }, [{ at: 400, do: 'lose' }], 400 + 1500 + 5200 + 3600, { free: true, modes: ['over'] });
// 局外 8 项：临时存档摆到那个时刻
live('O01', 'out', { level: 3, lv: 1, stage: 2, dan: 6, save: { gardenTaught: false, feedTaught: false } }, [tapAt(2400, 'gpet_tongque'), tapAt(4400, 'feedG')], 13000, { go: (H) => H.openCamp(), modes: ['camp'] });
live('O02', 'out', { level: 4, stage: 3, dan: 40, slots: 3 }, [tapAt(3600, 'tocamp')], 5200, { go: (H) => H.demoWin(3), modes: ['over', 'camp'] });
live('O03', 'out', { level: 6, owned: ['tongque', 'huli'], lvs: { huli: 1 } }, [], 11000, { go: (H) => { H.openCamp(); H.playEntrance('huli'); }, modes: ['camp'] });
live('O04', 'out', { level: 11, owned: ['tongque', 'huli', 'baozhu'], lvs: { baozhu: 1 }, save: { switchTeach: { id: 'baozhu' } } }, [tapAt(2800, 'cardPet_baozhu')], 4600, { go: (H) => H.newPetLevel(10), modes: ['start'] });
live('O05', 'out', { level: 8, owned: ['tongque', 'huli'] }, [], 4200, { go: (H) => { H.newPetLevel(7); if (H.cardSettle) H.cardSettle(); }, modes: ['start'] });
live('O06', 'out', { level: 6, stage: 5, slots: 5, save: { danDay: {} } }, [tapAt(2800, 'cell1')], 4800, { go: (H) => { H.resetMap(); H.mode = 'map'; }, modes: ['map', 'start'] });
live('O07', 'out', { level: 6, stage: 5, slots: 5 }, [{ at: 500, do: 'fn', fn: (g, H) => { H.save.petStage = 5; } }], 3600, { go: (H) => { H.resetMap(); H.save.petStage = 4; H.mode = 'map'; }, modes: ['map'] }); // 先摆成第 5 关没过，0.5 秒后算过了：章页演「那一格丹槽一个个亮、下一格亮起来」
live('O08', 'out', { level: 6, lv: 4, dan: 999, seen: { V_first: 1 } }, [{ at: 1200, do: 'fn', fn: (g, H) => H.campSelect(H.save.activePet) }, tapAt(2200, 'feedG'), { at: 2200 + 600 + 5400 + 400, do: 'fn', fn: (g, H) => H.closeEvo() }], 2200 + 600 + 5400 + 400 + 5900, { go: (H) => H.openCamp(), modes: ['camp'] });
// 0.9.27 three retain bits (design row 275, R-212): next-day dan relight on the chapter page / next pet silhouette walks off / first loss, the pet looks at you
live('O09', 'out', { level: 6, stage: 6, slots: 6, taught: { O06: { ok: 1 } }, save: { danShow: 20000101, danDay: {} } }, [], 3200, { go: (H) => { H.resetMap(); H.mode = 'map'; }, modes: ['map'] });
live('O10', 'out', { level: 6, stage: 5, slots: 5, taught: { O06: { ok: 1 } } }, [{ at: 600, do: 'fn', fn: (g, H) => { H.save.petStage = 5; } }], 2400, { go: (H) => { H.resetMap(); H.save.petStage = 4; H.mode = 'map'; }, modes: ['map'] });
live('O11', 'out', { level: 4, seen: { M03: 1 }, taught: { L06: { ok: 1 }, L19: { ok: 1 } } }, [{ at: 400, do: 'lose' }], 400 + 1500 + 1200, { free: true, modes: ['over'] });
// 关里演出：堵住、救命跳 × 3、另外四只的冲锋修、比划样张 × 5、卡住提示
live('X01', 'live', { level: 4, stage: 20 }, [{ at: 1600, do: 'fn', fn: (g, H) => { const C = H.core.CELL; let k0 = -1, t = -1; for (let k = 0; k < 81 && k0 < 0; k++) if (g.board[k] === C.MON && g.mon[k] && g.mon[k].t === 'ink') for (const d of [9, -9, 1, -1]) { const x = k + d; if (x >= 0 && x < 81 && g.board[x] === 0 && (Math.abs(d) === 9 || Math.floor(x / 9) === Math.floor(k / 9))) { k0 = k; t = x; break; } } if (k0 < 0) return; g.mon[k0].step = t; g.mon[k0].walk = 3; g.hand[0] = H.core.PIECES['1']; H.placeLater(0, Math.floor(t / 9), t % 9, 0); } }], 3400, { free: true });
[1, 2, 3].forEach((n) => live('X02_' + n, 'live', { level: 4, stage: 20 }, [{ at: 800, do: 'fn', fn: (g, H) => { g.adsUsed = n - 1; g.revivesUsed = n - 1; for (let k = 0; k < 81; k++) if (g.board[k] === 0 && (k % 4)) { g.board[k] = 1; g.color[k] = k % 5; } g.over = true; g.won = false; H.reviveFx(); } }], 800 + [1720, 1320, 920][n - 1] + 900, { free: true }));
PETS5.slice(1).forEach((pet) => live('X03_' + pet, 'live', { level: 7, pet, lv: 3, stage: 20 }, placeAt(2600, 3400), 4200, { free: true }));
PETS5.forEach((pet) => live('P_' + pet, 'live', { level: 3, pet, lv: 3, stage: 20 }, ['nod', 'shake', 'bristle', 'look', 'carry', 'hop2', 'sad'].map((pose, k) => ({ at: 400 + k * 800, do: 'fn', fn: (g, H) => H.petPose(pose, 0) })), 400 + 7 * 800 + 400, { free: true }));
live('X04', 'live', { level: 3, stage: 20 }, [{ at: 600, do: 'fn', fn: (g, H) => H.idleFor(25100) }], 5200, { free: true });
function catalog(PG) {
  const out = [], add = (id, group, kind, o) => out.push(Object.assign({ id, group, kind }, o || {}));
  for (let i = 1; i <= 20; i++) add('L' + String(i).padStart(2, '0'), 'lesson', 'live');
  for (let i = 1; i <= 11; i++) add('O' + String(i).padStart(2, '0'), 'out', 'live'); // O09-O11: 0.9.27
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
  ['S01', 'S02', 'S03', 'S04'].forEach((id, i) => add(id, 'story', 'full', { clip: id, params: { chapter: i % 2, owned: i === 2 ? ['tongque', 'huli'] : PETS5.slice() } })); // 章末壁画第二格：放映室里摆第 10 关时有的两只、第 20 关时有的五只
  add('W1', 'story', 'full', { clip: 'W', params: { chapter: 0, tone: 'jin' } }); add('W2', 'story', 'full', { clip: 'W', params: { chapter: 1, tone: 'tu' } });
  out.forEach((e) => { if (e.kind === 'live') e.live = LIVE[e.id] || null; });
  return out;
}
module.exports.LIVE = LIVE;
module.exports.catalog = catalog;
module.exports.PETS5 = PETS5;
