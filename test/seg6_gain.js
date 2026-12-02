// 段 6 第 6 步：升级演示；演示板换播放器；每次升级都演；进化接新本事（细设计第五节丁、第四节第 6 步，第六节 T631–T636；R-087，R-082 收口）
// T631 每次升级都演 / T632 并排、只差那一样 / T633 第一次锁、以后不拦 / T634 气泡里的小动画是真数 / T635 进化接新本事 / T636 第一次进宠物园的引导照旧（R-082）
const S6 = require('./seg6_lib.js');
const { ok, done } = S6.counter();
const PETS = ['tongque', 'huli', 'baozhu', 'modou', 'lvgui'];
(async () => {
  const { REEL, REELS, PG } = S6.nodeReels();
  // T632（不开画面）：攒得快左右环正好差 1 格；打得多左右打掉的数 = 规则表前后两级
  const bad32 = [];
  PETS.forEach((pet) => { for (let lv = 1; lv < 10; lv++) { const k = PG.petGain(pet, lv); if (k !== 'ring' && k !== 'n') continue; const id = k === 'ring' ? 'G_ring' : REELS.GAIN_N[pet], c = REELS.byId(id), R = REEL.prep(c, { pet, lv0: lv, lv1: lv + 1 });
    const L0 = REEL.stateAt(R, 0, 0), L = REEL.stateAt(R, c.len, 0), Rr = REEL.stateAt(R, c.len, 1), R0 = REEL.stateAt(R, 0, 1), n0 = PG.skillN(pet, lv), n1 = PG.skillN(pet, lv + 1);
    if (k === 'ring') { if (!(L.ring.max === PG.ringOf(pet, lv) && Rr.ring.max === PG.ringOf(pet, lv + 1) && L.ring.max - Rr.ring.max === 1 && L.ring.lit === L.ring.max - 1 && Rr.ring.lit === Rr.ring.max)) bad32.push(pet + lv + ' 环'); continue; }
    const gone = (A, Z) => A.cells.filter((x, i) => x.t !== '.' && Z.cells[i].t === '.').length, filled = (A, Z) => A.cells.filter((x, i) => x.t === '.' && Z.cells[i].t !== '.').length;
    let a = 0, z = 0;
    if (id === 'G_peck') { a = gone(L0, L); z = gone(R0, REEL.stateAt(R, 2100, 1)); }
    else if (id === 'G_gnaw') { a = L0.tray.reduce((s, p) => s + p.cells.length, 0) - L.tray.reduce((s, p) => s + p.cells.length, 0); z = R0.tray.reduce((s, p) => s + p.cells.length, 0) - Rr.tray.reduce((s, p) => s + p.cells.length, 0); }
    else if (id === 'G_fill') { a = filled(L0, L); z = filled(R0, REEL.stateAt(R, 1850, 1)); }
    else if (id === 'G_burn') { a = 9 - L.counter.n; z = 9 - Rr.counter.n; }
    if (a !== n0 || z !== n1) bad32.push(pet + ' ' + lv + '→' + (lv + 1) + ' 左 ' + a + '/' + n0 + ' 右 ' + z + '/' + n1);
  } });
  ok(!bad32.length, 'T632 并排、只差那一样：攒得快左右环正好差 1 格（右边满、左边还差一格）；打得多左右啄掉、挖掉、补上、烧掉的数 = 规则表前后两级' + (bad32.length ? '：' + bad32.join('；') : ''));
  const browser = await S6.launch();
  const page = await S6.open(browser, 390, 844), tag = '390×844';
  const off = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const act = () => page.evaluate(() => { const G = window.__game, a = G.TEACH.active; return { mode: G.mode, id: a && a.id, lock: a && a.lock, t: a ? a.r.t : -1, done: a ? a.done : null, evo: !!G.evoAnim, evoLock: G.evoAnim && G.evoAnim.lock, ok: G.buttons().some((b) => b.id === 'introOk' || b.id === 'guideOk') }; });
  // T631：五只 × 升到 2–10 级，放的模板 = 规则说的这一级变的那一样（升到 5、10 级 = 进化动画接技能壁画）
  const want = (pet, lv) => { const k = PG.petGain(pet, lv - 1); return k === 'ring' ? 'G_ring' : k === 'n' ? REELS.GAIN_N[pet] : k; };
  const got = []; let bad31 = [];
  for (const pet of PETS) for (let lv = 2; lv <= 10; lv++) {
    const from = lv - 1 >= 5 ? (lv - 1 >= 10 ? null : PG.PETS[pet].evo) : pet, id0 = lv - 1 >= 5 ? PG.PETS[pet].evo : pet;
    const r = await page.evaluate(async ([pet, id0, lv]) => { const G = window.__game; G.closeEvo(); G.skipShow(); G.setSave({ seenVer: 1, seen: {}, gardenTaught: true, feedTaught: true, pets: { [id0]: { lv: lv - 1, exp: 0 } }, petOrder: [id0], activePet: id0, dan: 999 }); G.openCamp(); G.campSelect(id0); await new Promise((r) => setTimeout(r, 250)); const b = G.buttons().find((x) => x.id === 'feedG' || x.id === 'evolveG'); if (!b) return { err: 'no btn ' + G.buttons().map((x) => x.id).join(',') }; b.fn();
      for (let w = 0; w < 60; w++) { await new Promise((r) => setTimeout(r, 100)); if (G.TEACH.active || G.evoAnim) break; } const a = G.TEACH.active; return { id: a ? a.id : null, evo: !!G.evoAnim, lock: a ? a.lock : null }; }, [pet, id0, lv]);
    const w = want(pet, lv), good = w === 'evo' || w === 'ult' ? r.evo : r.id === w && r.lock === true;
    got.push(good); if (!good) bad31.push(pet + lv + ' ' + JSON.stringify(r) + ' 要 ' + w);
  }
  await page.evaluate(() => { const G = window.__game; G.closeEvo(); G.skipShow(); });
  ok(!bad31.length && got.length === 45, 'T631 每次升级都演：五只 × 升到 2–10 级共 ' + got.length + ' 次，升级小场面之后演示板都出来（第一次锁着），模板 = 规则说的这一级变的那一样；升到 5、10 级是进化动画' + (bad31.length ? '：' + bad31.slice(0, 4).join('；') : ''));
  // T633 第一次锁、以后不拦；连喂两级第二段不锁
  const feed = async (lv, seen) => page.evaluate(async ([lv, seen]) => { const G = window.__game; G.skipShow(); G.setSave({ seenVer: 1, seen: seen || {}, gardenTaught: true, feedTaught: true, pets: { tongque: { lv, exp: 0 } }, petOrder: ['tongque'], activePet: 'tongque', dan: 999 }); G.openCamp(); G.campSelect('tongque'); await new Promise((r) => setTimeout(r, 250)); G.buttons().find((x) => x.id === 'feedG').fn(); for (let w = 0; w < 60 && !G.TEACH.active; w++) await new Promise((r) => setTimeout(r, 50)); return true; }, [lv, seen]);
  await feed(1); const f1 = await act(); await page.mouse.click(off.x + 200, off.y + 300); await page.waitForTimeout(200); const f1b = await act();
  await page.evaluate(() => window.__game.skipShow());
  await feed(2, { G_tongque_ring: 1 }); await page.waitForTimeout(300); const f2 = await act(); await page.mouse.click(off.x + 200, off.y + 300); await page.waitForTimeout(250); const f2b = await act();
  await feed(2, { G_tongque_ring: 1 }); await page.waitForTimeout(3600 + 600); const f3 = await act(); await page.waitForTimeout(500); const f3b = await act();
  ok(f1.lock === true && f1b.mode === 'show' && f2.lock === false && f2b.mode !== 'show' && f3.mode === 'show' && f3.done && f3b.mode !== 'show', 'T633 同一只同一种变化：第一次点不掉；第二次第 300 毫秒点一下就关；不点的话演完 0.8 秒自己收（' + [f1.lock, f1b.mode, f2.lock, f2b.mode, f3.done, f3b.mode].join(' / ') + '）');
  const two = await page.evaluate(async () => { const G = window.__game; G.skipShow(); G.setSave({ seenVer: 1, seen: {}, gardenTaught: true, feedTaught: true, pets: { tongque: { lv: 1, exp: 0 } }, petOrder: ['tongque'], activePet: 'tongque', dan: 999 }); G.openCamp(); G.campSelect('tongque'); await new Promise((r) => setTimeout(r, 250)); G.buttons().find((x) => x.id === 'feedG').fn(); for (let w = 0; w < 60 && !G.TEACH.active; w++) await new Promise((r) => setTimeout(r, 50)); const l1 = G.TEACH.active && G.TEACH.active.lock; G.skipShow(); G.campSelect('tongque'); await new Promise((r) => setTimeout(r, 250)); G.buttons().find((x) => x.id === 'feedG').fn(); for (let w = 0; w < 60 && !G.TEACH.active; w++) await new Promise((r) => setTimeout(r, 50)); const l2 = G.TEACH.active && G.TEACH.active.lock; G.skipShow(); return [l1, l2]; });
  ok(two[0] === true && two[1] === false, 'T633 连喂两级：第一段锁、第二段不锁（' + two.join(' / ') + '）');
  // 段 7 C（全量设计第 292 条，Cc 定 B）：只有每种变化的第一次锁着；别的宠物再来一遍同一种（狐狸第一次「铜环涨了」，小铜雀已经看过）照样弹出来演，但点哪里都关
  const other = await page.evaluate(async () => { const G = window.__game; G.skipShow(); G.setSave({ seenVer: 1, seen: { G_tongque_ring: 1 }, gardenTaught: true, feedTaught: true, pets: { tongque: { lv: 2, exp: 0 }, huli: { lv: 1, exp: 0 } }, petOrder: ['tongque', 'huli'], activePet: 'huli', dan: 999 }); G.openCamp(); G.campSelect('huli'); await new Promise((r) => setTimeout(r, 250)); G.buttons().find((x) => x.id === 'feedG').fn(); for (let w = 0; w < 60 && !G.TEACH.active; w++) await new Promise((r) => setTimeout(r, 50)); const a = G.TEACH.active; const o = { id: a && a.id, lock: a && a.lock }; G.skipShow(); return o; });
  ok(other.id === 'G_ring' && other.lock === false, 'T633（段 7 C）别的宠物重复的升级演示照样弹出来演、但不锁：小铜雀看过「铜环涨了」以后，狐狸第一次升到 2 级 → ' + other.id + (other.lock ? ' 锁着' : ' 不锁'));
  // T634 气泡小动画是真数
  const bad34 = await page.evaluate(() => { const G = window.__game, PG = G.PG, out = []; ['tongque', 'huli', 'baozhu', 'modou', 'lvgui'].forEach((pet) => { for (let lv = 1; lv <= 9; lv++) { const id = lv >= 5 ? PG.PETS[pet].evo : pet; G.setSave({ seenVer: 1, pets: { [id]: { lv, exp: 0 } }, petOrder: [id], activePet: id, dan: 0 }); G.openCamp(); G.campSelect(id); G.setDrawLog(true); G.redraw(); const d = G.drawLog.filter((e) => e.what === 'gain').pop(); G.setDrawLog(false); const k = PG.petGain(pet, lv); if (!d) { out.push(pet + lv + ' 没画'); continue; } if (k === 'ring' && !(d.a === PG.ringOf(pet, lv) && d.b === PG.ringOf(pet, lv + 1))) out.push(pet + lv + ' 环 ' + d.a + '→' + d.b); if (k === 'n' && !(d.a === PG.skillN(pet, lv) && d.b === PG.skillN(pet, lv + 1))) out.push(pet + lv + ' 星 ' + d.a + '→' + d.b); } }); return out; });
  ok(!bad34.length, 'T634 五只 × 1–9 级：气泡里画的环格数、星的颗数 = 规则表（现在几格 → 下一级几格）' + (bad34.length ? '：' + bad34.slice(0, 4).join('；') : ''));
  // T635 小铜雀 4 级喂到 5 级：进化 5.4 秒内点 20 下不动；演完点 ▶ 弹 K06；第二只宠物进化 3.2 秒以后点一下就到结尾
  await page.evaluate(async () => { const G = window.__game; G.skipShow(); G.setSave({ seenVer: 1, seen: {}, gardenTaught: true, feedTaught: true, pets: { tongque: { lv: 4, exp: 0 }, huli: { lv: 4, exp: 0 } }, petOrder: ['tongque', 'huli'], activePet: 'tongque', dan: 999 }); G.openCamp(); G.campSelect('tongque'); await new Promise((r) => setTimeout(r, 250)); G.buttons().find((x) => x.id === 'feedG').fn(); });
  for (let w = 0; w < 40; w++) { await page.waitForTimeout(100); if ((await act()).evo) break; }
  const e0 = await act(); let still = true;
  for (let i = 0; i < 20; i++) { await page.mouse.click(off.x + 40 + (i % 5) * 70, off.y + 200 + Math.floor(i / 5) * 120); await page.waitForTimeout(220); if (!(await act()).evo) still = false; }
  for (let w = 0; w < 40; w++) { if ((await page.evaluate(() => window.__game.buttons().some((b) => b.id === 'evoTap')))) break; await page.waitForTimeout(100); }
  await page.mouse.click(off.x + 195, off.y + 600); await page.waitForTimeout(300); const e1 = await act();
  await page.evaluate(() => window.__game.skipShow());
  await page.evaluate(async () => { const G = window.__game; G.campSelect('huli'); await new Promise((r) => setTimeout(r, 250)); G.buttons().find((x) => x.id === 'feedG').fn(); });
  for (let w = 0; w < 40; w++) { await page.waitForTimeout(100); if ((await act()).evo) break; }
  const h0 = await act(); await page.waitForTimeout(4300); await page.mouse.click(off.x + 195, off.y + 400); await page.waitForTimeout(150);
  const h1 = await page.evaluate(() => { const G = window.__game, e = G.evoAnim; return e ? G.clock - e.t : -1; });
  ok(e0.evoLock === true && still && e1.id === 'K06' && e1.lock === true && h0.evoLock === false && h1 >= 5.3, 'T635 小铜雀 4 → 5 级：进化 5.4 秒内点 20 下不动（第一次进化锁着）；演完点 ▶ 弹 ' + e1.id + '（锁着）；第二只（一尾狐）进化 3.2 秒以后点一下就到结尾（' + (h1 > 0 ? h1.toFixed(1) : h1) + ' 秒）');
  await page.evaluate(() => { const G = window.__game; G.closeEvo(); G.skipShow(); });
  // T636 演示板里画的东西来自播放器（不是占位那几颗星）
  await S6.setState(page, ['', S6.SAVE({ petStage: 2, gardenTaught: false, feedTaught: false, pets: { tongque: { lv: 1, exp: 0 } }, petOrder: ['tongque'], dan: 6, slots: S6.slots(2) }), '(G) => { G.openCamp(); G.campGuideDemo(); }'], 1500);
  const d36 = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { demo: d.some((e) => e.what === 'demo'), reel: d.filter((e) => e.what === 'reel' && e.clip === 'G_ring').length, ring: d.filter((e) => e.what === 'ring').map((e) => e.max), stars: (() => { const dm = d.find((e) => e.what === 'demo'); return dm ? d.filter((e) => e.what === 'star' && e.x >= dm.x && e.x <= dm.x + dm.w && e.y >= dm.y && e.y <= dm.y + dm.h).length : -1; })() }; });
  ok(d36.demo && d36.reel > 5 && d36.ring.includes(8) && d36.ring.includes(7), 'T636 第一次进宠物园的演示板放的是播放器的 G-环（小铜雀 1 → 2 级：环 ' + d36.ring.join('、') + ' 格），不是占位那几颗星（T532 本身在 seg5_lvup 里原样重跑）'); if (!d36.demo) console.log(JSON.stringify(d36));
  ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
  await page.close(); await browser.close();
  process.exit(done() ? 1 : 0);
})();
