// 段 6 第 3 步：「第一次不能点掉」闸门 + 存档换算（细设计第一节第 2 条、附录 A-3、A-6，第六节 T615–T620；R-018、R-092）
// T615 第一次不能点掉 / T616 最长 6 秒 / T617 演完等你点 / T618 第二次起随时能点 / T619 出错不卡死 / T620 老存档不重教
const S6 = require('./seg6_lib.js');
const { boot } = require('./wx-env.js');
const { ok, done } = S6.counter();
const quick = process.argv.includes('--quick');
(async () => {
  const { REEL, REELS, PG } = S6.nodeReels();
  const locks = REELS.CLIPS.filter((c) => c.lock && !c.script);
  ok(locks.length > 0 && locks.every((c) => c.len <= 6000), 'T616 体检：会锁的 ' + locks.length + ' 段总长都 ≤ 6000 毫秒（最长 ' + Math.max(...locks.map((c) => c.len)) + '）');
  const browser = await S6.launch();
  const page = await S6.open(browser, 390, 844), tag = '390×844';
  const off = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const st = () => page.evaluate(() => { const G = window.__game, a = G.TEACH.active; return { mode: G.mode, id: a && a.id, t: a ? a.r.t : -1, done: a ? a.done : null, lock: a ? a.lock : null, ok: G.buttons().some((b) => b.id === 'introOk'), okR: G.TEACH.frames() && G.TEACH.frames().ok, seen: Object.assign({}, G.save.seen) }; });
  // T615、T616：每个会锁的段，播放中在屏幕上 20 个地方各点一下（包括 ▶ 的位置）
  const PTS = []; for (let i = 0; i < 19; i++) PTS.push([20 + (i % 5) * 85, 120 + Math.floor(i / 5) * 160]);
  const sample = quick ? locks.slice(0, 3) : locks;
  const res = [];
  for (const c of sample) {
    await S6.setState(page, ['', S6.SAVE(), '(G) => { G.mode = "home"; G.save.seen = {}; }'], 300);
    const t0 = Date.now();
    await page.evaluate((id) => { const G = window.__game, P = G.REELS.byId(id).params || { pet: 'tongque', lv: 3 }; G.showClip(id, P); }, c.id);
    await page.waitForTimeout(120);
    let s = await st(); const okR = s.okR, pts = PTS.concat([[okR.x + okR.w / 2, okR.y + okR.h / 2]]);
    let stayed = true, mono = true, noOk = true, last = s.t;
    const gap = Math.max(60, (c.len - 600) / pts.length);
    for (const [x, y] of pts) { await page.mouse.click(off.x + x, off.y + y); await page.waitForTimeout(gap); s = await st(); if (s.mode !== 'show' || s.id !== c.id) stayed = false; if (s.t < last || s.t > last + gap + 400) mono = false; last = s.t; if (!s.done && s.ok) noOk = false; }
    let okAt = 0; for (let w = 0; w < 80 && !okAt; w++) { s = await st(); if (s.ok) okAt = Date.now() - t0; else await page.waitForTimeout(50); }
    res.push({ id: c.id, stayed, mono, noOk, okAt, len: c.len });
  }
  const bad15 = res.filter((r) => !(r.stayed && r.mono && r.noOk && r.okAt));
  ok(!bad15.length, 'T615 第一次不能点掉（R-092）：' + res.length + ' 段会锁的，播放中在 20 个地方各点一下（含 ▶）：页面不变、播放时刻照常往前不跳、按钮表里没有 introOk；放完才有' + (bad15.length ? '：' + bad15.map((r) => r.id + (r.stayed ? '' : ' 被点掉了') + (r.mono ? '' : ' 时间跳了') + (r.noOk ? '' : ' 提前有 introOk') + (r.okAt ? '' : ' 一直没有 introOk')).join('；') : ''));
  const slow = res.filter((r) => r.okAt > r.len + 150 + 500);
  ok(!slow.length, 'T616 实测：从弹出到 introOk 出现 ≈ 总长 + 150（' + res.map((r) => r.id + ' ' + r.okAt + '/' + r.len).slice(0, 4).join('、') + '；浏览器点按另算 500 毫秒余量）');
  // T617 演完等你点
  await S6.setState(page, ['', S6.SAVE(), '(G) => { G.mode = "home"; G.save.seen = {}; G.showClip("M03"); }'], 5600);
  const a1 = await st(); await page.waitForTimeout(10000); const a2 = await st();
  const card = await page.evaluate(() => window.__game.buttons().find((b) => b.id === 'showTap'));
  await page.mouse.click(off.x + card.x + 20, off.y + card.y + 30); await page.waitForTimeout(230);
  const a3 = await st();
  ok(a1.done && a2.done && a2.mode === 'show' && a2.t === a1.t && a2.ok && a3.mode === 'home' && a3.seen.M03 === 1, 'T617 放完以后干等 10 秒：还停在最后一帧（第 ' + Math.round(a2.t) + ' 毫秒）、页面没变；点板上 → 收起、回到原来那页，存档里记成看过一遍（' + a3.mode + '，M03 = ' + a3.seen.M03 + '）');
  // T618 第二次起随时能点
  await page.evaluate(() => window.__game.showClip('M03')); await page.waitForTimeout(300);
  const b0 = await st(); await page.mouse.click(off.x + 200, off.y + 400); await page.waitForTimeout(200); const b1 = await st();
  await page.evaluate(() => window.__game.showClip('M03')); await page.waitForTimeout(5200 + 1400); const b2 = await st();
  ok(b0.mode === 'show' && b0.lock === false && b1.mode === 'home' && b2.mode === 'show' && b2.t < 1500, 'T618 看过以后再开同一段：第 300 毫秒点一下，200 毫秒内关掉；不点的话放完自己从头再放（第 6.6 秒时又在第 ' + Math.round(b2.t) + ' 毫秒）');
  await page.evaluate(() => window.__game.skipShow());
  // T619 出错不卡死
  const e = await page.evaluate(() => { const G = window.__game; G.mode = 'home'; G.injectClip({ id: 'BAD1', group: 'mural', lock: true, len: 1000, panes: [[0, 300], [300, 600], [600, 1000]], beats: [], get stage() { throw new Error('坏分镜（测试故意的）'); } }); G.T.flush(); const n0 = G.T.total(); G.showClip('BAD1'); const m1 = G.mode; const keep = G.ART.drawMon; G.ART.drawMon = (...a) => { if (a[5] && a[5].drips) return keep(...a); throw new Error('画到一半出错（测试故意的）'); }; /* 新皮肤第 5 块：主页自己也画一只大墨怪（带 drips），放它过去，只让分镜里的墨怪出错 */ delete G.save.seen.M03; G.showClip('M03'); window.__restoreMon = () => { G.ART.drawMon = keep; }; return { m1, n0 }; });
  await page.waitForTimeout(500); await page.evaluate(() => window.__restoreMon());
  const e2 = await page.evaluate((n0) => { const G = window.__game; G.T.flush(); const ev = G.T._all().slice(-(G.T.total() - n0)).map((x) => x[1] + ':' + x[2]); return { mode: G.mode, ev, seen1: G.save.seen.BAD1, seen2: G.save.seen.M03 }; }, e.n0);
  await S6.click(page, 'homePlay'); await page.waitForTimeout(400); const e3 = await page.evaluate(() => window.__game.mode);
  ok(e.m1 === 'home' && e2.mode === 'home' && e2.seen1 === 1 && e2.seen2 === 1 && e2.ev.some((x) => x === 'b:showErr_BAD1') && e2.ev.some((x) => x === 'b:showErr_M03') && e2.ev.some((x) => /^X:/.test(x)) && e3 !== 'home', 'T619 塞一段坏的分镜进去播（开不起来的、画到一半出错的）：页面回到原来那页、记了错误、这一段记成看过；游戏还能接着点（点 ▶ 进了 ' + e3 + '）');
  ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
  await page.close(); await browser.close();
  // T620 老存档不重教（不开画面：在模拟微信里开机读老存档）
  const SAVES = {
    '0.9.24': { ch1new: 1, petTutDone: true, tutorialDone: true, petStage: 4, pets: { tongque: { lv: 3, exp: 2 } }, petOrder: ['tongque'], activePet: 'tongque', dan: 3, stars: { 0: 3, 1: 2, 2: 2, 3: 1 }, introSeen: { catch: true, pet: true, crawl: true }, cutSeen: { chapter0: true, pet_tongque: true }, petSeen: { tongque: true }, feedTaught: true },
    '0.9.25': { ch1new: 1, econ: 2, petTutDone: true, tutorialDone: true, feedTaught: true, petStage: 12, pets: { tongque: { lv: 5, exp: 0 }, huli: { lv: 2, exp: 0 } }, petOrder: ['jinchique', 'huli'], activePet: 'huli', dan: 3, slots: {}, introSeen: { catch: true, pet: true, crawl: true, metal: true, rush: true, boss: true, dirt: true }, cutSeen: { chapter0: true, chapter1: true, clear0: true }, petSeen: { tongque: true, huli: true } },
    '段5': { ch1new: 1, econ: 2, petTutDone: true, tutorialDone: true, gardenTaught: true, petStage: 17, pets: { canjian: { lv: 6, exp: 0 }, baozhu: { lv: 2, exp: 0 } }, petOrder: ['canjian', 'baozhu'], activePet: 'canjian', dan: 9, slots: {}, introSeen: {}, cutSeen: {}, petSeen: { modou: true, baozhu: true } },
  };
  const WANT = {
    '0.9.24': ['M02', 'M11', 'K01', 'M03', 'S01', 'E_tongque'], '0.9.25': ['M02', 'M11', 'K01', 'M03', 'M08', 'M10', 'M06', 'M09', 'M12', 'S01', 'S02', 'S03', 'E_tongque', 'E_huli', 'K06', 'K02', 'V_tongque_5', 'G_tongque_ring', 'G_tongque_n'],
    '段5': ['M04', 'M05', 'M06', 'M09', 'E_modou', 'E_baozhu', 'K09', 'K03', 'V_modou_5', 'G_modou_ring', 'G_modou_n'],
  };
  const NOT = { '0.9.24': ['M08', 'M06', 'S02'], '0.9.25': ['M04', 'M05', 'M07', 'S04'], '段5': ['M07', 'S04', 'K13'] };
  const r20 = [];
  for (const k of Object.keys(SAVES)) {
    const E = boot({ seed: 3, store: { luoshu_save_v1: JSON.stringify(SAVES[k]) } }); const s = E.G.save;
    const miss = WANT[k].filter((id) => !s.seen[id]), wrong = NOT[k].filter((id) => s.seen[id]);
    const lessons = k === '段5' ? ['L01', 'L02', 'L03', 'L06', 'L11', 'L13', 'L14', 'L16'].every((id) => s.taught[id] && s.taught[id].ok) && !(s.taught.L18 && s.taught.L18.ok) : true;
    r20.push(k + (miss.length || wrong.length || !lessons ? ' 不对（缺 ' + miss.join('、') + '；多 ' + wrong.join('、') + (lessons ? '' : '；教学项不对') + '）' : ' 对'));
    ok(!miss.length && !wrong.length && lessons && s.seenVer === 1 && s.introSeen && Object.keys(s.introSeen).length === Object.keys(SAVES[k].introSeen).length, 'T620 ' + k + ' 样子的老存档：换算以后「看过」的表和附录 A-6 对得上（' + Object.keys(s.seen).length + ' 段），introSeen、cutSeen 原样留着' + (miss.length || wrong.length ? '：缺 ' + miss.join('、') + '；多 ' + wrong.join('、') : ''));
    E.restore();
  }
  const E2 = boot({ seed: 4, store: { luoshu_save_v1: JSON.stringify(SAVES['0.9.25']) } }); const s2 = JSON.stringify(E2.G.save.seen); E2.G.fixSave(); E2.G.fixSave(); E2.restore();
  ok(s2 === JSON.stringify(E2.G.save.seen), 'T620 换算只做一次（再开机、再整理，看过的表不变）');
  process.exit(done() ? 1 : 0);
})();
