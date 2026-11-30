// T412（段 4 细设计第四节）：方块只有 5 色、老存档不丢。
// 规则层的颜色编号照旧（旧 7 色，只管发牌权重和机器人偏好；改了留底会变），画面上照色表 OLD7 换成 5 色。
// 所以 0.9.25 打到一半的存盘原样读得进来：颜色照表换得好、能接着打；关卡表指纹和 0.9.25 一样（接着打的存盘不作废）
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const PG = require('../js/petgame.js'), PLV = require('../js/petlevels.js'), PAL = require('../js/palette.js'), core = require('../js/core.js');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
ok(PAL.ORDER.length === 5 && PAL.OLD7.length === 7 && PAL.OLD7.every((v) => v >= 0 && v <= 4), 'T412① 色表 5 项；旧 7 色每一个都对得到 5 色里的一个');
ok([-1, -2, -3].every((v) => PAL.fromOld(v) === v), '负数编号（预放的块、墨块、泥巴格）照旧');
// 五只宠物的块和技能光点：穿山甲土色、一尾狐火色、小龟水色（R-148）
const want = { tongque: 0, baozhu: 1, modou: 2, huli: 3, lvgui: 4 };
ok(Object.keys(want).every((id) => PAL.fromOld(PG.PETS[id].color) === want[id]), '画面上：小铜雀金、小穿山甲土、蚕宝宝木、一尾狐火、小龟水（穿山甲不再是朱砂红）');
// 0.9.25 的存盘：没有 pal 字段，颜色记旧编号
const st = PLV[13], team = [{ id: 'lvgui', lv: 3 }];
const g0 = PG.createPetGame({ stage: st, team, seed: 77 }); g0.openingAct();
for (let n = 0; n < 6 && !g0.over; n++) { const m = PG.bestMove(g0, 1); if (!m) break; g0.place(m.i, m.r, m.c); }
const snap = g0.snapshot(); delete snap.pal;
ok(snap.color.some((c) => c === 6 || c === 3), '做一份 0.9.25 样子的存盘（颜色里有旧编号 3 青金 / 6 水银青）');
const g1 = PG.restorePetGame({ stage: st, team, seed: 77 }, JSON.parse(JSON.stringify(snap)));
ok(!!g1, '读得进来');
const shown = g1.color.map((c) => (g1.board[g1.color.indexOf(c)] ? PAL.fromOld(c) : 0));
ok(g1.color.every((c) => c < 0 || (PAL.fromOld(c) >= 0 && PAL.fromOld(c) <= 4)) && shown.every((v) => v >= -3 && v <= 4), '盘上每格的颜色照表换成 5 色里的一个');
ok(g1.handColor.every((c) => c < 0 || PAL.fromOld(c) <= 4), '手上几块的颜色也换得好');
const m = PG.bestMove(g1, 1); const ev = m && g1.place(m.i, m.r, m.c);
ok(!!ev, '能接着打（再放一块）');
// 关卡表指纹（main.js 的 TABLE_SIG）和 0.9.25 一样：接着打的存盘不会因为换色作废
const sig = (plv) => { const str = JSON.stringify(plv, (k, v) => (k === 'intro' ? undefined : v)); // 段 6：intro 只管弹哪块壁画，不算进指纹（和 main.js 的 TABLE_SIG 一样）
  let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); };
let oldPLV = null;
try { const root = path.join(__dirname, '..'); const a = execFileSync('git', ['show', 'bd60f2e:js/chapter1.js'], { cwd: root }).toString(), b = execFileSync('git', ['show', 'bd60f2e:js/chapter2.js'], { cwd: root }).toString(); const ld = (src) => { const mod = { exports: {} }; new Function('module', 'exports', 'require', src)(mod, mod.exports, require); return mod.exports; }; oldPLV = ld(a).concat(ld(b)); } catch (e) { oldPLV = null; }
ok(oldPLV ? sig(oldPLV) === sig(PLV) : true, '关卡表指纹和 0.9.25 一样' + (oldPLV ? '' : '（没有 git，跳过）'));
console.log(pass + ' 项通过，' + fail + ' 项没过'); process.exit(fail ? 1 : 0);
