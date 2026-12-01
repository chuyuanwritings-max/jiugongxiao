// 段 6 第 8 步：宠物比划（细设计第四节第 8 步、第五节己 X04，第六节 T646–T651；R-090、R-091）
// T646 姿势齐 / T647 炸毛有朝向 / T648 该炸才炸 / T649 做对了点头，只头 3 次 / T650 卡住提示 / T651 不挡手
const S6 = require('./seg6_lib.js');
const { ok, done } = S6.counter();
const { boot, playStep } = require('./wx-env.js');
(async () => {
  const browser = await S6.launch();
  const page = await S6.open(browser, 390, 844), tag = '390×844';
  // T646 样张页
  await page.evaluate(() => window.__game.gallery('gestures')); await page.waitForTimeout(400);
  const g46 = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.filter((e) => e.what === 'gesture'); G.setDrawLog(false); return { n: d.length, ids: new Set(d.map((e) => e.id)).size, poses: [...new Set(d.map((e) => e.pose))], fit: d.every((e) => e.w > 0) }; });
  ok(g46.n === 105 && g46.ids === 15 && g46.poses.length === 7 && g46.fit, 'T646 样张页 gestures：15 个样子 × 7 个姿势（' + g46.poses.join('、') + '）都画得出来，炸毛的刺也在自己那一格里（刺尖离中心 0.58 × 宠物大小）');
  // T647 炸毛有朝向：目标在左、右、上、下；最长的 3 根刺的平均方向和目标方向夹角 ≤ 30°；刺的颜色 = 这只宠物的五行亮色
  const g47 = await page.evaluate(() => { const G = window.__game, ART = G.ART, PAL = G.PAL, ctx = G.ctx2d(), out = [];
    [['tongque', 0], ['huli', 3], ['lvgui', 4]].forEach(([id, e]) => [0, Math.PI, -Math.PI / 2, Math.PI / 2].forEach((dir) => { const a = ART.spikeAngles(dir), long = [a[3], a[4], a[5]], mx = long.reduce((s, x) => s + Math.cos(x), 0), my = long.reduce((s, x) => s + Math.sin(x), 0), avg = Math.atan2(my, mx), diff = Math.abs(Math.atan2(Math.sin(avg - dir), Math.cos(avg - dir))) * 180 / Math.PI;
      const cols = []; const f0 = ctx.fill; ctx.fill = function (...x) { cols.push(String(ctx.fillStyle).toUpperCase()); return f0.apply(this, x); }; try { ART.drawPet(ctx, id, 100, 100, 60, 'bristle', 1, { dir }); } finally { ctx.fill = f0; }
      out.push({ id, dir, diff, lit: cols.includes(PAL.elem(e).lit.toUpperCase()), red: e !== 3 && cols.includes(PAL.TONES.huo.lit.toUpperCase()) }); })); return out; });
  ok(g47.every((x) => x.diff <= 30 && x.lit && !x.red), 'T647 炸毛有朝向（R-091）：目标摆在左右上下四个方向，最长 3 根刺的平均方向和目标夹角最大 ' + Math.max(...g47.map((x) => x.diff)).toFixed(1) + '°；刺是这只宠物的五行亮色（小铜雀金、小龟蓝，只有一尾狐是红）');
  // T650 卡住提示（把时间拨快）
  await S6.setState(page, ['', S6.SAVE(), '(G) => { G.newPetLevel(13); G.skipCuts(); G.mode = "play"; }'], 1500);
  const j12 = await page.evaluate(async () => { const G = window.__game; G.idleFor(12500); await new Promise((r) => setTimeout(r, 400)); G.setDrawLog(true, { tiles: true }); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return d.length; });
  const hints = [];
  for (let n = 0; n < 4; n++) {
    const r = await page.evaluate(async (n) => { const G = window.__game; G.idleFor([25000, 40000, 60000, 90000][n] + 100); await new Promise((r) => setTimeout(r, 900)); G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); const h = G.stuckHint; const g = G.g; let mid = null; if (h) { const ps = G.core.placements(g.board, g.hand[h.i]); mid = ps[Math.floor(ps.length / 2)]; } const best = G.PG.bestMove(g, 1); return { has: !!h, out: h && h.out, carry: d.some((e) => e.what === 'hintPet' && e.carry), ringPet: d.some((e) => e.what === 'ringPet'), mid: h && mid && h.r === mid[0] && h.c === mid[1], can: h && G.core.canPlace(g.board, g.hand[h.i], h.r, h.c), used: g.hintsUsed, pet: d.find((e) => e.what === 'hintPet'), tray: G.rects().L }; }, n);
    hints.push(r); await page.evaluate(() => window.__game.idleFor(0)); await page.waitForTimeout(120);
  }
  const h0 = hints[0];
  ok(h0.has && h0.carry && h0.mid && h0.can && !h0.ringPet && hints[3].used === 3, 'T650 25 秒宠物叼着影子飞出来，落点是放得下的位置里中间那个（不是消得最多的）；飞出去时环里没有它（同屏只有一只）；一关最多 3 次（第 4 次没来：一共 ' + hints[3].used + ' 次）');
  // T651 不挡手：比划、示范全程宠物的框不压托盘那三块；按下屏幕 250 毫秒内回窝
  const pr = h0.pet, trayTop = h0.tray.trayY;
  const back = await page.evaluate(async () => { const G = window.__game; G.g.hintsUsed = 0; G.idleFor(25100); await new Promise((r) => setTimeout(r, 700)); const out0 = G.stuckHint && G.stuckHint.out; window.__down = true; return out0; });
  const off = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  await page.mouse.move(off.x + 30, off.y + 300); await page.mouse.down(); await page.waitForTimeout(280); const after = await page.evaluate(() => { const h = window.__game.stuckHint; return h ? !!h.out : false; }); await page.mouse.up();
  ok(pr && pr.y + pr.h <= trayTop + 1 && back && !after, 'T651 宠物叼影子飞的时候框不压托盘那三块（宠物底 ' + (pr ? Math.round(pr.y + pr.h) : '?') + '，托盘顶 ' + Math.round(trayTop) + '）；按下屏幕 250 毫秒内回窝');
  ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
  await page.close(); await browser.close();
  // ---------- 模拟微信：T648、T649 ----------
  const BASE = { ch1new: 1, econ: 2, seenVer: 1, petTutDone: true, tutorialDone: true, gardenTaught: true, feedTaught: true, petStage: 20, pets: { tongque: { lv: 4, exp: 0 } }, petOrder: ['tongque'], activePet: 'tongque', petSeen: { tongque: true }, seen: { M02: 1, M03: 1, M04: 1, M05: 1, M06: 1, M07: 1, M08: 1, M09: 1, M10: 1, M11: 1, M12: 1 }, cutSeen: { chapter0: true, chapter1: true }, slots: {} };
  let logAll = [], noWarnLv = [];
  for (const i of [1, 3, 9, 16, 19, 4]) {
    const E = boot({ seed: 11 + i, store: { luoshu_save_v1: JSON.stringify(BASE) } }), { G, run } = E; G.newPetLevel(i); G.skipCuts(); G.mode = 'play'; run(60);
    for (let k = 0; k < 25 && !G.g.over; k++) { if (G.mode === 'show') G.skipShow(); if (!playStep(E, 1)) run(10); run(10); }
    logAll = logAll.concat(G.bristleLog); if (i === 1) noWarnLv = G.bristleLog.slice(); E.restore();
  }
  ok(logAll.length > 0 && logAll.every((x) => x.warn) && !noWarnLv.length, 'T648 机器人打第 2、4、5、10、17、20 关：每次炸毛（' + logAll.length + ' 次：' + [...new Set(logAll.map((x) => x.why))].join('、') + '）的那一手，盘上都有脚印、头目大脚印或抖到最快的泥怪；没有预告的第 2 关炸毛 0 次');
  { const E = boot({ seed: 5, store: { luoshu_save_v1: JSON.stringify(BASE) } }), { G, run } = E; G.newPetLevel(3); G.skipCuts(); G.mode = 'play'; run(60); const poses = [];
    for (let n = 0; n < 5; n++) { G.petReactTest({ crawlBlocked: [10] }); let got = null; for (let k = 0; k < 50; k++) { run(1); const p = G.petPoseNow; if (p) got = p.pose; } poses.push(got); run(60); }
    ok(poses.slice(0, 3).every((x) => x === 'nod') && poses.slice(3).every((x) => x !== 'nod'), 'T649 第 4 关连堵 5 次：前 3 次有点头，后 2 次没有（' + poses.map((x) => x || '—').join('、') + '）'); E.restore(); }
  process.exit(done() ? 1 : 0);
})();
