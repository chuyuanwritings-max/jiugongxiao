// 段 5 第 3 步：关里顶栏（细设计三-1，第四节 T512–T517；R-022 Cc 11-30 定 B「丹自己当表」）
// T512 顶栏只有一排：教学 / 普通 / 难 / 头目各开一关，丹槽、几拨、任务计数器三样的中线上下差 ≤ 2；这一排的下沿离盘面的框 6 ± 2
// T513 丹槽自己会缺：普通关每放一块，正在缺的那颗缺口多 1 ÷ 这一段的手数；缺完的那一手这个槽暗；教学关不缺；用过救命后第 3 颗当场暗、第 2 颗到标准手数才开始缺；关里画的字 0 段；没有手数计数器
// T514 后面还有几拨：小脸个数 = 还没打完的拨数；打完一拨少一个，少之前画了爆炸星；和关牌第二行的组数一样
// T515 冲锋关的顶栏：只有一个计数器，在倒计时条上面；390×844 上离胶囊底 ≥ 6
// T516 飞的落点跟着计数器：把任务计数器挪 30 像素，墨怪飞到的地方 = 新位置（差 ≤ 2）
// T517 能量环、小土块登记了：挪了宠物格，环和小土块跟着走，小土块的可点范围也跟着走
const L5 = require('./seg5_lib.js');
const { ok, done } = L5.counter();
const enter = (li, o) => ['', L5.SAVE(o), '(G) => { G.newPetLevel(' + li + '); G.skipCuts(); G.mode = "play"; }'];
(async () => {
  const browser = await L5.launch();
  for (const [w, h] of L5.VPS) {
    const page = await L5.open(browser, w, h), tag = w + '×' + h;
    // T512
    const bad = [];
    for (const li of [2, 10, 8, 9, 18, 19]) {
      await L5.setState(page, enter(li), 800);
      const u = await page.evaluate(() => window.__game.LY.used);
      const mids = ['play.dan', 'play.waves', 'play.goal'].filter((k) => u[k]).map((k) => u[k].y + u[k].h / 2);
      if (Math.max(...mids) - Math.min(...mids) > 2) bad.push('第 ' + (li + 1) + ' 关中线差 ' + (Math.max(...mids) - Math.min(...mids)).toFixed(1));
      const gap = u['play.board'].y - (u['play.hud'].y + u['play.hud'].h);
      if (Math.abs(gap - 6) > 2) bad.push('第 ' + (li + 1) + ' 关离盘面 ' + gap.toFixed(1));
      if (!u['play.dan'] || !u['play.goal']) bad.push('第 ' + (li + 1) + ' 关缺零件');
    }
    ok(!bad.length, tag + ' T512 第 3、11、9、10、19、20 关：丹槽、几拨、任务计数器在一条中线上，这一排离盘面的框 6' + (bad.length ? '：' + bad.join('；') : ''));
    if (w === 390) {
      // T513 普通关（第 11 关，标准手数 27）：真放一块 + 把手数推到各个位置看缺口
      await L5.setState(page, enter(10), 800);
      const r = await page.evaluate(async () => {
        const G = window.__game, g = G.g, p = g.stage.par, p2 = Math.floor(p * 1.5), out = [];
        const read = () => { G.setDrawLog(true); G.redraw(); const d = G.drawLog.filter((e) => e.what === 'dan'); G.setDrawLog(false); return d; };
        const b = G.PG.bestMove(g, 1); const m0 = g.moves; g.place(b.i, b.r, b.c); const real = read().find((e) => e.k === 2);
        for (const m of [0, 1, 5, p - 1, p, p + 1, p2 - 1, p2, p2 + 3]) { g.moves = m; await new Promise((ok) => setTimeout(ok, 400)); const d = read(); out.push({ m, on: d.map((e) => e.on), want: d.map((e) => e.want), bite: d.map((e) => e.bite) }); }
        return { p, p2, real, m0, out };
      });
      const exp = (m) => (m < r.p ? [true, true, true] : m < r.p2 ? [true, true, false] : [true, false, false]);
      const wantOf = (m) => (m < r.p ? [0, 0, m / r.p] : m < r.p2 ? [0, (m - r.p) / (r.p2 - r.p), 0] : [0, 0, 0]);
      const wrong = r.out.filter((o) => JSON.stringify(o.on) !== JSON.stringify(exp(o.m)) || o.want.some((v, k) => Math.abs(v - wantOf(o.m)[k]) > 0.002) || o.bite.some((v, k) => Math.abs(v - wantOf(o.m)[k]) > 0.02));
      ok(r.real && Math.abs(r.real.want - 1 / r.p) < 0.002 && !wrong.length, tag + ' T513 第 11 关（标准手数 ' + r.p + '）：放一块缺口 = 1/' + r.p + '；第 1–' + (r.p - 1) + ' 手第 3 颗越缺越多，第 ' + r.p + ' 手它暗、第 2 颗从 0 开始缺，第 ' + r.p2 + ' 手第 2 颗暗；第 1 颗永远不缺' + (wrong.length ? '：' + JSON.stringify(wrong[0]) : ''));
      // 用过救命：第 3 颗当场暗，第 2 颗到标准手数才开始缺
      const rv = await page.evaluate(async () => { const G = window.__game, g = G.g, p = g.stage.par; g.revivesUsed = 1; const out = []; for (const m of [3, p - 1, p + 2]) { g.moves = m; await new Promise((ok) => setTimeout(ok, 400)); G.setDrawLog(true); G.redraw(); out.push(G.drawLog.filter((e) => e.what === 'dan').map((e) => [e.on, e.bite])); G.setDrawLog(false); } g.revivesUsed = 0; return { p, out }; });
      ok(!rv.out[0][2][0] && rv.out[0][1][1] === 0 && rv.out[1][1][1] === 0 && rv.out[2][1][1] > 0.1 && rv.out[2][1][0], tag + ' T513 用过救命：第 3 颗当场暗，第 2 颗第 ' + rv.p + ' 手以前不缺、以后开始缺');
      // 教学关不缺；关里不画字、没有手数计数器
      await L5.setState(page, enter(11), 800);
      const te = await page.evaluate(async () => { const G = window.__game, g = G.g; g.moves = 20; await new Promise((ok) => setTimeout(ok, 400)); G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { bites: d.filter((e) => e.what === 'dan').map((e) => e.bite), texts: d.filter((e) => e.what === 'text' && e.mode === 'play').length, counters: [...new Set(d.filter((e) => e.what === 'counter').map((e) => e.id))] }; });
      ok(te.bites.every((b) => b === 0) && te.texts === 0 && te.counters.length === 1, tag + ' T513 教学关（第 12 关）走 20 手丹也不缺；关里画的字 0 段；顶栏只有任务一个计数器（没有手数计数器）：' + te.counters.join('、'));
      // T514 几拨（第 12 关 3 拨）
      const wv = await page.evaluate(() => {
        const G = window.__game, g = G.g, out = [];
        const read = () => { G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return d; };
        const w0 = read().find((e) => e.what === 'wave');
        g.waveNo = 2; G.redraw(); const d1 = read(); const w1 = d1.find((e) => e.what === 'wave'), star = d1.some((e) => e.what === 'star');
        const info = G.levelInfo ? G.levelInfo(g.stage) : null;
        return { n0: w0 && w0.n, n1: w1 && w1.n, star, tot: g.waveTotal, groups: info ? info.waves.length : g.waveTotal };
      });
      ok(wv.n0 === wv.tot && wv.n1 === wv.tot - 1 && wv.star && wv.groups === wv.tot, tag + ' T514 第 12 关 ' + wv.tot + ' 拨：开局 ' + wv.n0 + ' 张脸，打完一拨剩 ' + wv.n1 + ' 张、先画爆炸星；和关牌第二行的组数（' + wv.groups + '）一样');
      // T516 挪计数器
      await L5.setState(page, enter(2), 800);
      const fl = await page.evaluate(async () => {
        const G = window.__game, LY = G.LY, keep = LY.getData(), r0 = LY.used['play.goal'];
        LY.setData(Object.assign({}, keep, { 'play.goal': LY.toDesign('play.goal', { x: r0.x - 30, y: r0.y, w: r0.w, h: r0.h }) })); G.redraw();
        const p = G.D.counter.pos.monster; G.demoFly('monster', 40, 0); G.redraw();
        const f = G.flyers[G.flyers.length - 1], t = G.flyTarget(f); LY.setData(keep); G.redraw();
        return { dx: p.x - r0.x, t, p };
      });
      ok(Math.abs(fl.dx + 30) < 1 && Math.abs(fl.t.x - fl.p.cx) <= 2 && Math.abs(fl.t.y - fl.p.cy) <= 2, tag + ' T516 任务计数器挪 30 像素：墨怪飞去的落点跟着到新位置');
      // T517 挪宠物格
      await L5.setState(page, enter(11, { pets: { dilong: { lv: 10, exp: 0 } }, petOrder: ['dilong'], activePet: 'dilong' }), 800);
      const pr = await page.evaluate(() => {
        const G = window.__game, LY = G.LY; G.g.crumb = { id: 'crumb', cat: 0, cells: [[0, 0]], h: 1, w: 1, crumb: true }; G.redraw();
        const a = JSON.parse(JSON.stringify(LY.used)); LY.nudge.petslot = { x: -12, y: -8 }; G.redraw(); const b = JSON.parse(JSON.stringify(LY.used)); const cr = G.crumbRect(); delete LY.nudge.petslot; G.redraw();
        return { a, b, cr };
      });
      const mv = (k) => pr.a[k] && pr.b[k] && Math.abs(pr.b[k].x - pr.a[k].x + 12) < 0.6 && Math.abs(pr.b[k].y - pr.a[k].y + 8) < 0.6;
      ok(mv('play.ring') && mv('play.crumb') && Math.abs(pr.cr.x - pr.b['play.crumb'].x) < 0.6, tag + ' T517 能量环、小土块都在布局表里；宠物格挪 (−12, −8)，环、小土块和小土块的可点范围跟着挪');
    }
    // T515 冲锋关
    await L5.setState(page, enter(6), 800);
    const rs = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { counters: [...new Set(d.filter((e) => e.what === 'counter').map((e) => e.id))], u: G.LY.used, cap: G.capsule }; });
    const goal = rs.u['play.goal'], bar = rs.u['play.rushbar'];
    ok(rs.counters.length === 1 && goal && bar && goal.y + goal.h <= bar.y + 0.5 && !rs.u['play.dan'] && (w !== 390 || goal.y - rs.cap.bottom >= 6), tag + ' T515 冲锋关顶栏只有一个计数器、在倒计时条上面' + (w === 390 ? '，离胶囊底 ' + (goal.y - rs.cap.bottom).toFixed(1) : ''));
    ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
    await page.close();
  }
  await browser.close();
  process.exit(done() ? 1 : 0);
})();
