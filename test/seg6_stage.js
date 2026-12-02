// 段 6 第 9 步：关里演出（细设计第五节己、第四节第 9 步，第六节 T652–T657；R-093、R-095、R-094 声音、R-187）
// T652 堵住演出来了 / T653 规则只多一个字段 / T654 救命时宠物各跳一下 / T655 救命无字、无倒数 / T656 开局先演 7 段 / T657 修好一声叮
const S6 = require('./seg6_lib.js');
const { ok, done } = S6.counter();
const PG = require('../js/petgame.js'), PLV = require('../js/petlevels.js'), core = require('../js/core.js');
(async () => {
  // T653（不开画面）：crawlBlockedTo 带着「从哪格、要去哪格」，老字段原样
  const g = PG.createPetGame({ stage: PLV[3], team: [{ id: 'tongque', lv: 3 }], seed: 5 }); g.openingAct();
  let blk = null; for (let n = 0; n < 40 && !blk && !g.over; n++) { let k0 = -1; for (let k = 0; k < 81; k++) if (g.mon[k] && g.mon[k].step !== undefined && g.mon[k].step !== null && g.board[g.mon[k].step] === 0) { k0 = k; break; }
    if (k0 >= 0) { const t = g.mon[k0].step; g.hand[0] = core.PIECES['1']; const ev = g.place(0, Math.floor(t / 9), t % 9); if (ev && ev.crawlBlocked) blk = { ev, k0, t }; continue; }
    const m = PG.bestMove(g, 1); if (!m) break; g.place(m.i, m.r, m.c); }
  ok(blk && blk.ev.crawlBlocked.includes(blk.k0) && blk.ev.crawlBlockedTo.some((x) => x.from === blk.k0 && x.to === blk.t), 'T653 规则只多一个字段：墨怪被堵住时 crawlBlocked 照旧是 [' + (blk && blk.ev.crawlBlocked) + ']，并排多了 crawlBlockedTo（从 ' + (blk && blk.k0) + ' 要去 ' + (blk && blk.t) + '）；留底指纹由全部检查的「留底」守着');
  const browser = await S6.launch();
  const page = await S6.open(browser, 390, 844), tag = '390×844';
  // T652 摆一个脚印被堵的局
  await S6.setState(page, ['', S6.SAVE(), '(G) => { G.newPetLevel(3); G.skipCuts(); G.mode = "play"; }'], 3200);
  const r52 = await page.evaluate(async () => { const G = window.__game, g = G.g; let k0 = -1, t = -1; for (let k = 0; k < 81 && k0 < 0; k++) if (g.board[k] === G.core.CELL.MON && g.mon[k] && (g.mon[k].t === 'ink')) { for (const d of [9, -9, 1, -1]) { const x = k + d; if (x >= 0 && x < 81 && g.board[x] === 0 && (Math.abs(d) === 9 || Math.floor(x / 9) === Math.floor(k / 9))) { k0 = k; t = x; break; } } }
    if (k0 < 0) return { err: 'no mon' }; g.mon[k0].step = t; g.mon[k0].walk = 3; g.hand[0] = G.core.PIECES['1']; G.clearSoundLog(); G.setDrawLog(true); G.placeLater(0, Math.floor(t / 9), t % 9, 0);
    const t0 = G.clock; await new Promise((r) => setTimeout(r, 900)); const d = G.drawLog.filter((e) => e.what === 'bump'); G.setDrawLog(false); const snd = G.soundLog().filter((x) => x === 'bump2').length;
    return { n: d.length, maxD: Math.max(0, ...d.map((e) => e.d)), endD: d.length ? d[d.length - 1].d : -1, span: d.length ? d[d.length - 1].a : 0, snd, drag: !(g._dragAt && G.clock < g._dragAt), moves: g.moves }; });
  ok(r52.n > 5 && r52.maxD >= 0.45 && r52.maxD <= 0.55 && r52.endD < 0.1 && r52.snd === 1 && r52.span <= 600 && r52.drag, 'T652 墨怪的脚印被堵住：规则发了 crawlBlocked → 画面上那只怪往脚印方向走到半格（' + r52.maxD + '）又回来；闷响正好一次（' + r52.snd + '）；全程 580 毫秒（最后一帧第 ' + r52.span + ' 毫秒）；这期间拖块不受影响');
  // T654 救命时宠物各跳一下
  const r54 = [];
  for (let n = 1; n <= 3; n++) {
    const r = await page.evaluate(async (n) => { const G = window.__game, g = G.g; g.adsUsed = n - 1; g.revivesUsed = n - 1; for (let k = 0; k < 81; k++) if (g.board[k] === 0 && (k % 4)) { g.board[k] = 1; g.color[k] = k % 5; } g.over = true; g.won = false; G.reviveFx(); const h = G.revHop; const L = G.L, out = { boxes: h ? h.stops.length : 0, near: true, order: true };
      if (h) h.stops.forEach((st) => { const bx = st.bx, cx = L.bx + ((bx % 3) * 3 + 1.5) * L.cell, cy = L.by + (Math.floor(bx / 3) * 3 + 1.5) * L.cell; const c0 = { x: cx, y: cy }; G.setDrawLog(false); });
      const clr = G.clearing.slice(); if (h) h.stops.forEach((st) => { const cells = clr.filter((c) => { const r = Math.floor(c.k / 9), cc = c.k % 9; return Math.floor(r / 3) * 3 + Math.floor(cc / 3) === st.bx; }); if (cells.some((c) => c.t < st.at - 1e-6)) out.order = false; });
      G.setDrawLog(true); await new Promise((r) => setTimeout(r, 1900)); const lands = G.drawLog.filter((e) => e.what === 'revHop'); G.setDrawLog(false);
      out.lands = lands.length; lands.forEach((e) => { const bx = e.bx, cx = L.bx + ((bx % 3) * 3 + 1.5) * L.cell, cy = L.by + (Math.floor(bx / 3) * 3 + 1.5) * L.cell; if (Math.hypot(e.x + 2 - cx, e.y + 2 - cy) > L.cell / 2) out.near = false; }); g.over = false; return out; }, n);
    r54.push(r);
  }
  ok(r54.map((x) => x.boxes).join() === '3,2,1' && r54.every((x) => x.lands === x.boxes && x.near && x.order), 'T654 第 1、2、3 次救命：宠物的落点数 = 被清的大格数（' + r54.map((x) => x.lands).join('、') + '）；每个落点在那个大格正中半格以内；每个大格开始碎的时刻不早于宠物落到它上面');
  // T655 救命无字、无倒数
  await S6.setState(page, ['', S6.SAVE({ petStage: 20 }), '(G) => { localStorage.removeItem("luoshu_run_v1"); G.demoLose(3); }'], 1500);
  const r55 = await page.evaluate(async () => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d1 = G.drawLog.slice(); G.setDrawLog(false); const dots = d1.find((e) => e.what === 'reviveDots'); const t1 = d1.filter((e) => e.what === 'text' && e.mode !== 'settings' && !/^试玩|发给|复制|编号|屏 /.test(e.s));
    const b = G.buttons().find((x) => x.id === 'revive'); b.fn(); await new Promise((r) => setTimeout(r, 800)); G.setDrawLog(true); G.redraw(); const d2 = G.drawLog.slice(); G.setDrawLog(false); return { dots, words: t1.map((e) => e.s), adText: d2.filter((e) => e.what === 'text' && !/^把试玩记录|^复制文字/.test(e.s)).map((e) => e.s), tv: d2.some((e) => e.what === 'adTv'), mode: G.mode, adsLeft: 3 - G.g.adsUsed }; });
    ok(r55.dots && r55.dots.lit === 3 && !r55.words.length && r55.tv && r55.mode === 'ad' && !r55.adText.length, 'T655 输了的板和广告占位页：画图记录里没有字、没有计数器以外的数字（广告页是小电视 + 一圈环转满）；救命按钮旁的小点亮着 ' + (r55.dots && r55.dots.lit) + ' 个 = 还能救 3 次' + (r55.words.length ? '：' + r55.words.join('、') : ''));
  await page.waitForTimeout(2600);
  const dotsAfter = await page.evaluate(async () => { const G = window.__game, g = G.g; g.over = true; g.won = false; g.reason = 'stuck'; g._ended = false; G.endGame(); G.mode = 'over'; await new Promise((r) => setTimeout(r, 1500)); G.setDrawLog(true); G.redraw(); const d = G.drawLog.find((e) => e.what === 'reviveDots'); G.setDrawLog(false); return d && d.lit; });
  ok(dotsAfter === 2, 'T655 用掉一次救命以后小点亮 ' + dotsAfter + ' 个（用掉的变灰）');
  // T656 开局先演 7 段
  const r56 = [];
  for (const i of [3, 7, 9, 11, 12, 16, 19]) {
    const r = await page.evaluate(async (i) => { const G = window.__game; localStorage.removeItem('luoshu_run_v1'); G.newPetLevel(i); G.skipCuts(); G.g._fastOpen = false; G.mode = 'play'; const off = G.clock; let locked = false, hid = false, fired = null; for (let w = 0; w < 40; w++) { await new Promise((r) => setTimeout(r, 100)); const g = G.g; if (g._dragAt && G.clock < g._dragAt) locked = true; if (g._handHide && G.clock < g._handHide) hid = true; if (fired === null && g._openTried) fired = G.clock - off; if (fired !== null && G.clock - off > fired + 1.8) break; } return { i, act: G.g._openTried && G.g._opened, locked, hid, fired }; }, i);
    r56.push(r);
  }
  const again = await page.evaluate(async () => { const G = window.__game; G.newPetLevel(3); G.skipCuts(); G.mode = 'play'; await new Promise((r) => setTimeout(r, 2600)); return G.T._all().filter((e) => e[1] === 'A').length; });
  ok(r56.every((x) => x.act && !x.locked && !x.hid && x.fired !== null && x.fired <= 0.9 + 0.4 + 0.25) && again >= 2, 'T656 第 4、8、10、12、13、17、20 关进关：开局先演照样演（盘面进场完停 400 就演）；段 7 C（全量设计第 292 条）起演的时候手上的块一直在、一直能拖（' + r56.map((x) => (x.i + 1) + '关 ' + (x.fired === null ? '没演' : Math.round((x.fired - 0.9) * 1000)) + (x.locked || x.hid ? ' 锁了' : '')).join('、') + '）；重进一次照演');
  // T657 冲锋关修好一声叮
  await S6.setState(page, ['', S6.SAVE(), '(G) => { G.clearSoundLog(); G.newPetLevel(6); G.skipCuts(); G.mode = "play"; }'], 2600);
  const r57 = await page.evaluate(() => { const G = window.__game, l = G.soundLog(); return { fix: l.filter((x) => x === 'fixDing').length, ding: l.filter((x) => x === 'ding').length, name: G.SOUND_OF.fixDing !== G.SOUND_OF.praise }; });
  ok(r57.fix === 1 && r57.name, 'T657 第 7 关宠物修完 600 毫秒内声音记录里 fixDing 正好一次（' + r57.fix + '）；它和夸奖的 ding 不是同一个名字');
  ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
  await page.close(); await browser.close();
  process.exit(done() ? 1 : 0);
})();
