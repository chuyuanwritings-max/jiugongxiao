// 段 7 块 B 量数（只读，不进 check-all）：「一局之内五项」+ 关长 + 假选择，跑新 20 关（冲锋关 7、16 不量）。黄灯：机器人没拿真人校准过。
// 用法：node test/p7_measure/inlevel5.js [每格几局，默认 200] > test/p7_measure/inlevel5_out.json
// 机器人、宠物等级、对口规矩全照 test/seg3_lib.js（手熟 skill 1 / 手生 skill 0.6，平摊等级 WIDE，fastCharge 只给对口或刚来那只）
// 每局多记：第几手第一次消 firstClear、第一次碰到目标 firstGoal、最长连着没消 maxDry、最长连着「什么都没发生」maxQuiet（没消、没抓到、没打到头目、宠物没动、没用技能）、
// 输的时候完成了几成 prog、险胜（赢前最后两手里出现过「手上的块只剩 ≤1 块放得下」，11-25 检验报告的量法）
const L = require('../seg3_lib.js'), { PG, core, EC, PLV, BASE, pct, ownedAt, debutOf, evoId, WIDE } = L;
const N = +process.argv.find((a) => /^\d+$/.test(a)) || 200;
// policy: 'smart'（照 seg3：技能值 ≥100 或放不下才用）| 'now'（技能块一来就用）| 'hold'（只在放不下时用）
function play(li, pet, lv, seed, skill, policy) {
  const st0 = PLV[li], fast = !!pet && (st0.fastCharge === pet || debutOf(pet) === li);
  const st = Object.assign({}, st0, { fastCharge: fast });
  const g = PG.createPetGame({ stage: st, team: pet ? [{ id: evoId(pet, lv), lv }] : [], seed });
  g.openingAct();
  let guard = 0, soft = false, quiet = 0, maxQuiet = 0; const tight = [];
  const react = (ev) => !!ev && ((ev.units && ev.units.length) || (ev.collected && ev.collected.length) || (ev.bigHits && ev.bigHits.length) || (ev.petActs && ev.petActs.length));
  const step = (ev, isSkill) => { if (isSkill || react(ev)) quiet = 0; else { quiet++; maxQuiet = Math.max(maxQuiet, quiet); } };
  while (!g.over && guard++ < 401) {
    const fitsN = [0, 1, 2].filter((i) => g.hand[i] && core.anyPlacement(g.board, g.hand[i])).length;
    const handN = [0, 1, 2].filter((i) => g.hand[i]).length;
    if (g.hand[3]) {
      const fits = fitsN > 0; let s = null;
      if (policy === 'now') s = PG.skillBest(g);
      else if (policy === 'hold') s = fits ? null : PG.skillBest(g);
      else { const t = PG.smartSkill(g); if (t && (t.v >= 100 || !fits)) s = t; }
      if (s) { const ev = g.useSkill(s); if (ev) { step(ev, true); continue; } }
    }
    const m = PG.bestMove(g, skill);
    if (!m) { if (g.hand[3]) { const s = PG.skillBest(g); if (s) { const ev = g.useSkill(s); if (ev) { step(ev, true); continue; } } } soft = true; break; }
    tight.push(handN >= 2 && fitsN <= 1);
    step(g.place(m.i, m.r, m.c), false);
  }
  const ps = g.playStats;
  return { won: !!g.won, moves: g.moves, firstClear: ps.firstClear || 99, firstGoal: ps.firstGoal || 99, maxDry: ps.maxDry, maxQuiet, prog: g.progressFrac(), close: !!g.won && tight.slice(-2).some(Boolean), soft: soft && !g.over, skills: g.skillUses || 0 };
}
function cell(li, pet, lv, skill, n, policy) {
  const rs = [];
  for (let i = 0; i < n; i++) rs.push(play(li, pet, lv, 5000 + li * 977 + i * 31 + (pet ? BASE.indexOf(pet) : 9) * 7 + lv * 3 + (skill < 1 ? 1 : 0), skill, policy || 'smart'));
  return rs;
}
function sum(rs) {
  const W = rs.filter((r) => r.won), Ls = rs.filter((r) => !r.won);
  return {
    n: rs.length, rate: Math.round((W.length / rs.length) * 1000) / 10,
    fc50: pct(rs.map((r) => r.firstClear), 0.5), fc90: pct(rs.map((r) => r.firstClear), 0.9), fcIn3: Math.round(rs.filter((r) => r.firstClear <= 3).length / rs.length * 100),
    fg50: pct(rs.map((r) => r.firstGoal), 0.5), fg90: pct(rs.map((r) => r.firstGoal), 0.9),
    dry50: pct(rs.map((r) => r.maxDry), 0.5), dry90: pct(rs.map((r) => r.maxDry), 0.9), dryIn6: Math.round(rs.filter((r) => r.maxDry <= 6).length / rs.length * 100),
    q50: pct(rs.map((r) => r.maxQuiet), 0.5), q90: pct(rs.map((r) => r.maxQuiet), 0.9), qIn6: Math.round(rs.filter((r) => r.maxQuiet <= 6).length / rs.length * 100),
    losses: Ls.length, near: Ls.length ? Math.round(Ls.filter((r) => r.prog >= 0.8).length / Ls.length * 100) : null, lossProg50: Ls.length ? Math.round(pct(Ls.map((r) => r.prog), 0.5) * 100) : null,
    close: W.length ? Math.round(W.filter((r) => r.close).length / W.length * 100) : null,
    wm50: pct(W.map((r) => r.moves), 0.5), wmAll: W.map((r) => r.moves), soft: rs.filter((r) => r.soft).length,
  };
}
const t0 = Date.now(), out = { N, levels: [] };
PLV.forEach((st, li) => {
  const kind = EC.kindOf(st); if (kind === 'rush') { out.levels.push({ n: li + 1, kind }); return; }
  const owned = ownedAt(li), pets = owned.length ? owned : [null], lv = Math.max(1, WIDE[li]);
  const rows = pets.map((p) => { const A = cell(li, p, lv, 1, N), B = cell(li, p, lv, 0.6, N); return { pet: p, lv, a: sum(A), b: sum(B), rawA: A, rawB: B }; });
  // 全关合并（所有已有宠物各 N 局）
  const allA = sum([].concat(...rows.map((r) => r.rawA))), allB = sum([].concat(...rows.map((r) => r.rawB)));
  // 关长：平摊档所有宠物手熟赢局手数中位 × 0.7（和 seg3_measure 的 T333 同一取法）
  const human = Math.round(pct([].concat(...rows.map((r) => r.a.wmAll)), 0.5) * 0.7);
  // 技能时机：第一只宠物，「一来就用」对「放不下才用」（手生）
  let timing = null;
  if (owned.length) { const now = sum(cell(li, owned[0], lv, 0.6, N, 'now')), hold = sum(cell(li, owned[0], lv, 0.6, N, 'hold')); timing = { pet: owned[0], now: { rate: now.rate, wm50: now.wm50 }, hold: { rate: hold.rate, wm50: hold.wm50 } }; }
  rows.forEach((r) => { delete r.rawA; delete r.rawB; delete r.a.wmAll; delete r.b.wmAll; });
  delete allA.wmAll; delete allB.wmAll;
  out.levels.push({ n: li + 1, kind, goal: st.goal, par: st.par, human, allA, allB, rows, timing });
  process.stderr.write('lv ' + (li + 1) + ' done ' + Math.round((Date.now() - t0) / 1000) + 's\n');
});
out.sec = Math.round((Date.now() - t0) / 1000);
console.log(JSON.stringify(out));
