// 段 5 第 10、11 步：主菜单、设置（细设计三-6、三-7，第四节 T538–T542；R-008、R-164、R-178）
// T538 主菜单有名字和版本号：画了「爆爆小妖」（R-193 改名）和「试玩版 + 版本号」；版本号在内容底以上
// T539 主菜单的 ▶：有存盘直接回那一盘；没有到章页
// T540 设置页的回去和开关：回去按钮在胶囊行；声音、震动关着时图标是灰的，没有画斜线
// T541 重新开始要按住：按 1 秒松手存档不变；按满 2 秒回到新存档；按着的时候画了宠物、丹袋、关卡格
// T542 试玩版和正式版都排得下（两种各跑 T510，在 seg5_layout 里）；试玩版画的编号 = 上传模块的编号
const L5 = require('./seg5_lib.js');
const { ok, done } = L5.counter();
(async () => {
  const browser = await L5.launch();
  for (const [w, h] of L5.VPS) {
    const page = await L5.open(browser, w, h), tag = w + '×' + h;
    await L5.setState(page, L5.STATES.find((s) => s[0] === '主菜单'), 500);
    const r = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { texts: d.filter((e) => e.what === 'text').map((e) => ({ s: e.s, y: e.y })), bottom: G.contentBottom(), ver: G.version, set: G.buttons().find((b) => b.id === 'homeSettings'), cap: G.capsule }; });
    const name = r.texts.find((t) => t.s === '爆爆小妖'), ver = r.texts.find((t) => t.s === '试玩版 ' + r.ver);
    ok(name && ver && ver.y < r.bottom && r.set && r.set.y + r.set.h / 2 >= r.cap.top && r.set.y + r.set.h / 2 <= r.cap.bottom, tag + ' T538 主菜单画了「爆爆小妖」和「试玩版 ' + r.ver + '」，版本号在内容底以上（' + (ver && Math.round(ver.y)) + ' < ' + r.bottom + '），设置在左上角胶囊那一行');
    if (w === 390) {
      // T539
      await L5.setState(page, L5.STATES.find((s) => s[0] === '主菜单'), 400);
      await page.evaluate(() => { const G = window.__game; G.save.dan = G.save.dan; try { localStorage.removeItem('luoshu_run_v1'); } catch (e) {} });
      await page.evaluate(() => { const G = window.__game; G.T && 0; }); await L5.click(page, 'homePlay'); await page.waitForTimeout(300);
      const m1 = await page.evaluate(() => window.__game.mode);
      await L5.setState(page, ['', L5.SAVE({ petStage: 12, slots: L5.slots(12) }), '(G) => { G.newPetLevel(11); G.skipCuts(); G.mode = "play"; const g = G.g, b = G.PG.bestMove(g, 1); g.place(b.i, b.r, b.c); G.writeRun(); G.mode = "home"; }'], 400);
      await L5.click(page, 'homePlay'); await page.waitForTimeout(300);
      const m2 = await page.evaluate(() => ({ mode: window.__game.mode, idx: window.__game.petIdx, moves: window.__game.g.moves }));
      ok(m1 === 'map' && m2.mode === 'play' && m2.idx === 11 && m2.moves === 1, tag + ' T539 主菜单 ▶：没有存盘到章页（' + m1 + '）；有打到一半的第 12 关直接回那一盘（' + m2.mode + ' 第 ' + (m2.idx + 1) + ' 关第 ' + m2.moves + ' 手）');
      // T540
      await L5.setState(page, ['', L5.SAVE({ muted: true, noVibrate: true }), '(G) => { G.setPlaytest(true); G.mode = "settings"; }'], 500);
      const s = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { tog: d.filter((e) => e.what === 'toggle'), icons: d.filter((e) => e.what === 'icon').map((e) => e.name), back: G.buttons().find((b) => b.id === 'setBack'), cap: G.capsule, used: G.LY.used }; });
      const mid = s.back && s.back.y + s.back.h / 2;
      ok(s.back && mid >= s.cap.top && mid <= s.cap.bottom && s.tog.length === 2 && s.tog.every((t) => t.on === 0) && !s.icons.some((n) => /Off$/.test(n)) && s.icons.includes('sound') && s.icons.includes('vibe'), tag + ' T540 设置页回去在胶囊那一行；声音、震动关着时图标是灰的、没有斜线（用的是 ' + s.icons.filter((n) => /sound|vibe/.test(n)).join('、') + '）');
      // T541 按 1 秒松手
      await L5.setState(page, ['', L5.SAVE({ dan: 9 }), '(G) => { G.setPlaytest(true); G.mode = "settings"; }'], 500);
      const rb = await page.evaluate(() => window.__game.buttons().find((b) => b.id === 'setReset'));
      const off = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top }; });
      await page.mouse.move(off.x + rb.x + rb.w / 2, off.y + rb.y + rb.h / 2); await page.mouse.down(); await page.waitForTimeout(1000);
      const mid1 = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { wipe: d.find((e) => e.what === 'wipe'), pets: d.filter((e) => e.what === 'pet').length, bag: d.some((e) => e.what === 'counter' && e.id === 'wipe_bag'), cell: d.some((e) => e.what === 'text' && /^\d+$/.test(e.s)) }; });
      await page.mouse.up(); await page.waitForTimeout(300);
      const after1 = await page.evaluate(() => ({ dan: window.__game.save.dan, stage: window.__game.save.petStage, mode: window.__game.mode }));
      ok(mid1.wipe && mid1.wipe.p > 0.3 && mid1.wipe.p < 0.8 && mid1.pets >= 2 && mid1.bag && mid1.cell && after1.dan === 9 && after1.stage === 20 && after1.mode === 'settings', tag + ' T541 按住「重新开始」1 秒：环转到 ' + (mid1.wipe && mid1.wipe.p) + '，上面摆出宠物、丹袋、关卡格；松手存档不变');
      // 按满 2 秒
      await page.mouse.move(off.x + rb.x + rb.w / 2, off.y + rb.y + rb.h / 2); await page.mouse.down(); await page.waitForTimeout(2300); await page.mouse.up(); await page.waitForTimeout(300);
      const after2 = await page.evaluate(() => ({ dan: window.__game.save.dan, stage: window.__game.save.petStage, pets: window.__game.save.petOrder.length, mode: window.__game.mode, log: window.__game.T.events ? 1 : 1 }));
      ok(after2.dan === 0 && after2.stage === 0 && after2.pets === 0 && (after2.mode === 'play' || after2.mode === 'cut'), tag + ' T541 按满 2 秒：回到新存档（第 1 关、没有宠物、丹 0），进第 1 关');
      // T542 编号
      await L5.setState(page, L5.STATES.find((s) => s[0] === '设置_试玩版'), 500);
      const p = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { pid: G.pid(), texts: d.filter((e) => e.what === 'text').map((e) => e.s) }; });
      await L5.setState(page, L5.STATES.find((s) => s[0] === '设置_正式版'), 500);
      const q = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { texts: d.filter((e) => e.what === 'text').map((e) => e.s), btn: G.buttons().map((b) => b.id) }; });
      ok(p.texts.includes('编号 ' + (p.pid || '——')) && p.texts.some((t) => /^屏 390×844 · 栏 47 · 胶囊 296,51–383,83 · 底 34$/.test(t)) && !q.texts.some((t) => /^编号/.test(t)) && !q.btn.includes('setTester') && !q.btn.includes('snap'), tag + ' T542 试玩版写着「编号 ' + (p.pid || '——') + '」（= 上传模块的编号；网页里上传关着时是「——」）和这台手机的屏幕、胶囊的数；正式版那一块和笔都没有');
    }
    ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
    await page.close();
  }
  await browser.close();
  process.exit(done() ? 1 : 0);
})();
