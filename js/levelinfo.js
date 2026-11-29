// 段 5（细设计附录 A-7）：一关的「简报」——要干什么、一拨一拨来几只什么怪、盘上有几块金属 / 土堆、头目是谁、是不是冲锋关。
// 关牌第一、二行，宠物园的预告条，关里「后面还有几拨」都从这里拿，不各算各的（T514、T519、T529 对得上）。
// 只读关卡表，不依赖别的文件，Node 里也能直接 require。
const MON_CHAR = { m: 'ink', G: 'moss', N: 'sticky' }; // 和 petgame.js 的 MON_CHAR 一样
const ORDER = ['ink', 'moss', 'sticky'];
function countMons(rows) {
  const n = {};
  (rows || []).join('').split('').forEach((ch) => { const t = MON_CHAR[ch]; if (t) n[t] = (n[t] || 0) + 1; });
  return ORDER.filter((t) => n[t]).map((t) => ({ t, n: n[t] }));
}
// → { task: { key, n }, waves: [[{ t, n }, …], …], obstacles: { metal, dirt }, boss: 'spit' | 'mud' | null, rush }
function levelInfo(st) {
  if (!st) return null;
  const goal = st.goal || {}, key = Object.keys(goal).filter((k) => k !== 'score')[0] || 'lines';
  const boss = goal.boss ? st.bossKind || 'spit' : null;
  const task = { key, n: key === 'boss' ? st.bigHp || 3 : key === 'all' ? 0 : goal[key] || 0 };
  const all = [countMons(st.board)].concat((st.waves || []).map(countMons)), waves = all.some((w) => w.length) ? all : [];
  const flat = (st.board || []).join('');
  const obstacles = { metal: (flat.match(/Z/g) || []).length, dirt: (flat.match(/D/g) || []).length };
  return { task, waves, obstacles, boss, rush: !!st.rush };
}
// 一共几拨（和 petgame.waveTotalOf 一样：开局那一拨 + stage.waves）
const waveTotal = (st) => 1 + ((st && st.waves) || []).length;
module.exports = { levelInfo, waveTotal, MON_CHAR };
