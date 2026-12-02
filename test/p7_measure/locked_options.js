// 段 7 块 B：拿 locked_time.js 真跑出来的每关「锁着的时间」（--json 存的那份），算几种改法各省多少秒、每关剩多少。只算账，不改游戏。
// 用法：node test/p7_measure/locked_options.js [test/p7_measure/locked_time_seed11.json]
// 先补两处跑出来偏短的（游戏的毛病，见报告）：第 13、17 关新宠物出场 E 被铜环演示打断只锁了 1.5 秒，照完整 4.77 秒算
const path = require('path');
const src = require(path.resolve(process.argv[2] || path.join(__dirname, 'locked_time_seed11.json')));
const FIRSTACT = [4, 8, 10, 12, 13, 17, 20], GIFT = { 2: 'K01', 5: 'K02', 10: 'K03', 13: 'K04', 17: 'K05' };
const base = () => src.rows.map((r) => { const o = Object.assign({}, r.o); if ((r.lv === 13 || r.lv === 17) && o['演示:E'] && o['演示:E'] < 4000) o['演示:E'] = 4768; return { lv: r.lv, o }; });
const sumL = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const OPS = {
  // 讲故事的四段（S01–S04）第一次也能点掉：照最快的人 0.3 秒点掉算
  storyTap: (L) => L.forEach((r) => Object.keys(r.o).filter((k) => /^演示:S0/.test(k)).forEach((k) => { r.o[k] = 300; })),
  // 重复的升级演示不锁：铜环涨了只第一次（第 2 关）锁；「打得多」只第一次（G_peck）锁；别的宠物再来一遍的不锁
  repeatFree: (L) => { let ring = false, n = false; L.forEach((r) => Object.keys(r.o).forEach((k) => { if (k === '演示:G_ring') { if (ring) { r.o[k] = 0; r.o['演示收起'] = Math.max(0, (r.o['演示收起'] || 0) - 176); } ring = true; } if (/^演示:G_(peck|gnaw|fill|burn)$/.test(k)) { if (n) { r.o[k] = 0; r.o['演示收起'] = Math.max(0, (r.o['演示收起'] || 0) - 176); } n = true; } })); },
  // 出场 E + 技能壁画 K 合成一段（出场最后一格就是它当场放一次本事），这段锁 ms 毫秒；K 留着，点宠物随时重看
  mergeEK: (ms) => (L) => L.forEach((r) => { const K = GIFT[r.lv]; if (K && r.o['演示:E']) { r.o['演示:E'] = 0; r.o['演示:' + K] = ms; r.o['演示收起'] = Math.max(0, (r.o['演示收起'] || 0) - 176); } }),
  // 开局先演的时候手上的块就滑上来（演的 1.4–1.6 秒里可以拖），这几关的开局等待只剩进场那 0.54 + 停的 0.4
  handInAct: (L) => L.forEach((r) => { if (FIRSTACT.includes(r.lv) && r.o['开局等待'] > 1000) r.o['开局等待'] = 940; }),
  // 说明壁画（M）每段压到 ms 毫秒以内（另加 ▶ 亮之前 150 毫秒）
  capM: (ms) => (L) => L.forEach((r) => Object.keys(r.o).filter((k) => /^演示:M/.test(k)).forEach((k) => { r.o[k] = Math.min(r.o[k], ms + 150); })),
  // 所有锁着的段（M、K、E、S、G）都压到 ms 毫秒以内
  capAll: (ms) => (L) => L.forEach((r) => Object.keys(r.o).filter((k) => /^演示:/.test(k)).forEach((k) => { r.o[k] = Math.min(r.o[k], ms + 150); })),
  // 第 2 关营地里的「铜环涨了」挪到第 3 关、接在能量环壁画 M11 后面（同一个东西放一起）
  ringTo3: (L) => { const a = L[1], b = L[2]; if (a.o['演示:G_ring']) { b.o['演示:G_ring'] = a.o['演示:G_ring']; a.o['演示:G_ring'] = 0; } },
};
const PLANS = [
  ['现在（真跑，补了第 13、17 关被打断的出场）', []],
  ['方案一 只压时长：所有锁着的段压到 3.5 秒、开局先演时块就滑上来（什么都不砍、不挪）', [OPS.capAll(3500), OPS.handInAct]],
  ['方案二 只锁真教东西的：故事四段能点掉 + 重复升级演示不锁 + 出场和技能壁画合成一段 6 秒', [OPS.storyTap, OPS.repeatFree, OPS.mergeEK(6000)]],
  ['方案三（推荐）= 方案二（合成的那段压到 5 秒）+ 说明壁画压到 4.5 秒 + 开局先演时块就滑上来 + 第 2 关铜环演示挪到第 3 关', [OPS.storyTap, OPS.repeatFree, OPS.mergeEK(5000), OPS.capM(4500), OPS.handInAct, OPS.ringTo3]],
  ['方案三-b = 方案三（合成 5 秒），但开局先演照旧锁着（不动 Cc 第 181 条的「先演完再动手」）', [OPS.storyTap, OPS.repeatFree, OPS.mergeEK(5000), OPS.capM(4500), OPS.ringTo3]],
];
const b0 = base(), t0 = b0.reduce((a, r) => a + sumL(r.o), 0);
for (const [name, ops] of PLANS) {
  const L = base(); ops.forEach((f) => f(L));
  const per = L.map((r) => sumL(r.o)), tot = per.reduce((a, b) => a + b, 0), over = per.map((v, i) => [i + 1, v]).filter((x) => x[1] > 12000);
  console.log(name + '\n  合计 ' + (tot / 1000).toFixed(1) + ' 秒（省 ' + ((t0 - tot) / 1000).toFixed(1) + '）；每关：' + per.map((v, i) => (i + 1) + ':' + (v / 1000).toFixed(1)).join(' ') + '\n  超 12 秒的关：' + (over.map((x) => '第 ' + x[0] + ' 关 ' + (x[1] / 1000).toFixed(1)).join('、') || '没有'));
}
