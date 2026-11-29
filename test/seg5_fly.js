// 段 5 第 7 步：飞成关牌（细设计三-4 动画一，第四节 T530、T531；R-181）
// T530 点预告条飞成关牌：第一帧的框 = 预告条的框，最后一帧 = 关牌的框；每一帧位移 ≤ 全程的 25%（没有跳）；全程 ≤ 600 毫秒；点牌外面飞回去，回到宠物园。章页的格子同一套
// T531 关掉关牌不丢东西：第 12 关打到一半退出 → 开第 5 关的关牌 → 关掉：第 12 关那一盘还在、还能接着打；新宠物「开局只差 1 格」那份好处没被用掉
const L5 = require('./seg5_lib.js');
const { ok, done } = L5.counter();
const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.w - b.w), Math.abs(a.h - b.h));
(async () => {
  const browser = await L5.launch();
  for (const [w, h] of L5.VPS) {
    const page = await L5.open(browser, w, h), tag = w + '×' + h;
    for (const [src, setup] of [['预告条', '(G) => { G.openCamp(); }'], ['章页格子', '(G) => { G.mode = "map"; }']]) {
      await L5.setState(page, ['', L5.SAVE({ petStage: 11, slots: L5.slots(11) }), setup], 600);
      const r = await page.evaluate((src) => {
        const G = window.__game, LY = G.LY; G.freeze(true); G.redraw();
        const from = src === '预告条' ? LY.used['camp.strip'] : (() => { const b = G.buttons().find((x) => x.id === 'cell11'); return b && { x: b.x, y: b.y, w: b.w, h: b.h }; })();
        if (src === '预告条') G.openCard(11, Object.assign({}, from), 'camp'); else { const b = G.buttons().find((x) => x.id === 'cell11'); if (b) b.fn(); }
        const frames = [], c = G.startCard; if (!c) return { err: '没出关牌：' + G.mode };
        const t0 = G.clock;
        for (let f = 0; f <= 40; f++) { c.t = t0 - f / 60; G.setDrawLog(true); G.redraw(); const e = G.drawLog.filter((x) => x.what === 'cardFly').pop(); G.setDrawLog(false); if (e) frames.push({ f, x: e.x, y: e.y, w: e.w, h: e.h, k: e.k }); }
        const panel = LY.used['card.panel']; c.t = t0 - 2; G.redraw(); G.freeze(false);
        return { from, frames, panel, mode: G.mode };
      }, src);
      if (r.err) { ok(false, tag + ' T530 ' + src + '：' + r.err); continue; }
      const total = dist(r.from, r.panel), first = r.frames[0], last = r.frames[r.frames.length - 1];
      let maxStep = 0; for (let i = 1; i < r.frames.length; i++) maxStep = Math.max(maxStep, dist(r.frames[i], r.frames[i - 1]));
      const doneAt = r.frames.find((f) => f.k >= 1);
      ok(dist(first, r.from) <= 1.5 && dist(last, r.panel) <= 1 && maxStep <= total * 0.25 && doneAt && doneAt.f / 60 <= 0.6, tag + ' T530 ' + src + '飞成关牌：第一帧 = ' + src + '的框、最后一帧 = 关牌的框，每帧最多挪全程的 ' + Math.round((maxStep / total) * 100) + '%，' + Math.round((doneAt ? doneAt.f / 60 : 9) * 1000) + ' 毫秒到位');
      // 点牌外面：飞回去，回到原来那一页
      await page.waitForTimeout(200);
      const p0 = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top }; });
      await page.mouse.click(p0.x + 6, p0.y + h * 0.5 + 0); await page.waitForTimeout(500);
      const back = await page.evaluate(() => ({ mode: window.__game.mode, card: !!window.__game.startCard }));
      ok(back.mode === (src === '预告条' ? 'camp' : 'map') && !back.card, tag + ' T530 ' + src + '：点牌外面，牌飞回去、回到' + (src === '预告条' ? '宠物园' : '章页') + '（' + back.mode + '）');
    }
    if (w === 390) {
      // T531
      await L5.setState(page, ['', L5.SAVE({ petStage: 12, slots: L5.slots(12), freshPet: { tongque: true } }), '(G) => { G.newPetLevel(11); G.skipCuts(); G.mode = "play"; }'], 700);
      const a = await page.evaluate(() => { const G = window.__game, g = G.g, b = G.PG.bestMove(g, 1); g.place(b.i, b.r, b.c); G.writeRun(); return { moves: g.moves, run: !!G.readRun(11) }; });
      await page.evaluate(() => { const G = window.__game; G.openCamp(); });
      await page.waitForTimeout(200);
      await page.evaluate(() => { const G = window.__game; G.openCard(4, G.LY.peek('camp.strip'), 'camp'); });
      await page.waitForTimeout(700);
      const mid = await page.evaluate(() => ({ mode: window.__game.mode, i: window.__game.startCard && window.__game.startCard.i, run: !!window.__game.readRun(11) }));
      await page.evaluate(() => window.__game.closeCard()); await page.waitForTimeout(1000);
      const b = await page.evaluate(() => { const G = window.__game; return { mode: G.mode, run: !!G.readRun(11), fresh: !!(G.save.freshPet && G.save.freshPet.tongque) }; });
      await page.evaluate(() => { const G = window.__game; G.newPetLevel(11); }); await page.waitForTimeout(300);
      const c = await page.evaluate(() => { const G = window.__game; return { mode: G.mode, idx: G.petIdx, moves: G.g.moves }; });
      ok(a.run && mid.mode === 'start' && mid.i === 4 && mid.run && b.mode === 'camp' && b.run && b.fresh && c.mode === 'play' && c.idx === 11 && c.moves === a.moves, tag + ' T531 第 12 关打到一半退出 → 开第 5 关的关牌 → 关掉：那一盘还在（接着打回到第 ' + c.moves + ' 手），「开局只差 1 格」那份好处还在');
      // 点 ▶ 才删
      await page.evaluate(() => { const G = window.__game; G.openCamp(); G.openCard(4, G.LY.peek('camp.strip'), 'camp'); }); await page.waitForTimeout(1200);
      await L5.click(page, 'startGo'); await page.waitForTimeout(200);
      const d = await page.evaluate(() => ({ run: !!window.__game.readRun(11), mode: window.__game.mode }));
      ok(!d.run && (d.mode === 'play' || d.mode === 'intro'), tag + ' R-181 开别的关的关牌不删那一盘，点 ▶ 开打才删');
    }
    ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
    await page.close();
  }
  await browser.close();
  process.exit(done() ? 1 : 0);
})();
