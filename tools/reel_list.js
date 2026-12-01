// 段 6「清单逐项打钩」（段 6 细设计第四节第 12 步第 4 条、附录 B、第六节 T677）。用法：node tools/reel_list.js [--quiet]
// 打印「清单项 → 段的编号 → 放映室里有没有 → 多长」：局内 20、局外 11（0.9.27 加 O09–O11 留人小东西三样）、壁画 15、技能 15、升级 45、出场进化 15、关里演出 22、主线 6，共 149 项。
// 缺一项（目录里没有、或者点了放不出来：小棋盘 / 整屏段的分镜不在表里、实景段没写脚本）、或者分镜体检报错，就退出码 1。
const path = require('path');
const root = path.join(__dirname, '..');
const PG = require(path.join(root, 'js/petgame.js')), core = require(path.join(root, 'js/core.js'));
const REELS = require(path.join(root, 'js/reels.js')), REEL = require(path.join(root, 'js/reel.js')), REELN = require(path.join(root, 'js/reelnames.js'));
const WANT = [['lesson', '局内教学', 20], ['out', '局外教学', 11], ['mural', '说明壁画', 15], ['skill', '技能壁画', 15], ['gain', '升级演示', 45], ['scene', '出场进化', 15], ['live', '关里演出', 22], ['story', '无字主线', 6]];
const EVO_MS = 5400; // 进化动画（main.js 的 EVO_LEN）
const quiet = process.argv.includes('--quiet');
const cat = REELS.catalog(PG), bad = [];
const kindName = { clip: '小棋盘', full: '整屏', evo: '进化', live: '实景' };
function lenOf(e) {
  if (e.kind === 'live') return e.live ? e.live.len : 0;
  if (e.kind === 'evo') return EVO_MS + (REELS.byId(e.then) ? REELS.byId(e.then).len : 0);
  const c = REELS.byId(e.clip); return c ? c.len + (e.then && REELS.byId(e.then) ? REELS.byId(e.then).len : 0) : 0;
}
function ready(e) {
  if (e.kind === 'live') return !!(e.live && Array.isArray(e.live.script) && (e.live.setup || e.live.go));
  if (e.kind === 'evo') return !!REELS.byId(e.then);
  return !!REELS.byId(e.clip) && (!e.then || !!REELS.byId(e.then));
}
const lint = REEL.lint(REELS.CLIPS, { PG, core });
lint.forEach((x) => bad.push('分镜体检：' + x.id + ' ' + x.msg));
for (const [grp, label, n] of WANT) {
  const list = cat.filter((e) => e.group === grp);
  if (list.length !== n) bad.push(label + ' 应该 ' + n + ' 项，目录里 ' + list.length + ' 项');
  if (!quiet) console.log('\n【' + label + '】' + list.length + ' / ' + n);
  list.forEach((e) => {
    const okE = ready(e), ms = lenOf(e);
    if (!okE) bad.push(label + ' ' + e.id + ' 放映室里放不出来');
    if (!quiet) console.log('  ' + (okE ? '✓' : '✗') + ' ' + REELN.nameOf(e, PG).padEnd(10, '　') + ' → ' + e.id.padEnd(12) + ' ' + (kindName[e.kind] || e.kind) + ' ' + (ms / 1000).toFixed(1) + ' 秒' + (e.kind === 'live' && e.live && e.live.free ? '（盘面空下来起算）' : ''));
  });
}
const ids = cat.map((e) => e.id), dup = ids.filter((x, i) => ids.indexOf(x) !== i);
if (dup.length) bad.push('编号重复：' + dup.join('、'));
const total = WANT.reduce((a, w) => a + w[2], 0);
if (bad.length) { console.log('\n✗ 清单没打满：' + bad.slice(0, 12).join('；')); process.exit(1); }
console.log('\n✓ 清单逐项打钩：' + cat.length + ' / ' + total + ' 项，每项对到一个编号、放映室里都放得出来；分镜体检 0 个错');
