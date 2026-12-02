// 段 6 第 11 步：无字主线 + 清旧过场（细设计第四节第 11 步、第五节庚、第六节 T664–T670；R-099、R-173，加 R-207 第二章末露树林）
// T664 第二章开场换了 / T665 章末壁画（含 R-207 树林那一拍）/ T666 五行轮每章亮一瓣 / T667 旧文件删干净 / T668 过场不写字 / T669 第一次不能点、第二次能 / T670 换章的点法照旧
const fs = require('fs'), path = require('path');
const S6 = require('./seg6_lib.js');
const { ok, done } = S6.counter();
const root = path.join(__dirname, '..');
(async () => {
  // ---- T667 旧文件删干净（不开画面）----
  {
    const gone = ['cuts.js', 'cutscene.js', 'art.js'].filter((f) => fs.existsSync(path.join(root, 'js', f)));
    const files = ['game.js'].concat(fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f));
    const refs = files.filter((f) => /require\(['"]\.\/(cuts|cutscene|art)\.js['"]\)/.test(fs.readFileSync(path.join(root, f), 'utf8')));
    const cs = fs.readFileSync(path.join(root, 'tools', 'colorscan.js'), 'utf8'), m = cs.match(/const FROZEN = (\{[^}]*\})/), frozen = m ? new Function('return ' + m[1])() : null;
    const PAL = require('../js/palette.js'), li = fs.readFileSync(path.join(root, 'js', 'logimg.js'), 'utf8');
    ok(!gone.length && !refs.length && frozen && Object.keys(frozen).join() === 'js/platform.js' && PAL.DATA_ON && PAL.DATA_OFF && !/#[0-9a-fA-F]{3,6}\b/.test(S6.stripComments(li)), 'T667 cuts.js、cutscene.js、art.js 不在了，代码里没人再引用；colorscan 的记数表只剩 platform.js 一行；logimg 的黑白挪进色表（DATA_ON / DATA_OFF）' + (gone.length ? '：还在 ' + gone.join('、') : '') + (refs.length ? '：还有人引用 ' + refs.join('、') : ''));
    const old = files.filter((f) => /水车坊|大馋嘴/.test(fs.readFileSync(path.join(root, f), 'utf8')));
    ok(!old.length, 'T664 搜游戏代码搜不到「水车坊」「大馋嘴」' + (old.length ? '：' + old.join('、') : ''));
  }
  const { REELS } = S6.nodeReels();
  const S04 = REELS.byId('S04');
  ok(['S01', 'S02', 'S03', 'S04'].every((id) => { const c = REELS.byId(id); return c && c.group === 'story' && !!c.lock === (id === 'S04') && c.len <= 6000; }) && REELS.byId('S01').len === 4400 && REELS.byId('S02').len === 5400 && REELS.byId('S03').len === 5600 && S04.len === 5800, 'T669 主线四段都不超过 6 秒；段 7 C（全量设计第 292 条）起只有 S04 锁着，S01–S03 第一次也点一下就关（S01 4400、S02 5400、S03 5600、S04 5800 = 前两格压到 1150 + 第三格 1350 + 树林 1200）');
  const browser = await S6.launch();
  const page = await S6.open(browser, 390, 844);
  const off = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const act = () => page.evaluate(() => { const G = window.__game, a = G.TEACH.active; return { mode: G.mode, id: a && a.id, lock: a && a.lock, t: a ? a.r.t : -1, ok: G.buttons().some((b) => b.id === 'introOk') }; });
  // 正在演的那段跳到第几毫秒、画一遍，返回播放器画的东西
  const at = (ms) => page.evaluate((ms) => { const G = window.__game, a = G.TEACH.active; if (!a) return []; a.r.seek(ms); const ctx = G.ctx2d(), log = []; G.D.setLog(log); try { a.r.draw(ctx); } finally { G.D.setLog(null); } return log.filter((e) => e.what === 'reel'); }, ms);
  const BASE = { petStage: 10, slots: S6.slots(10), cutSeen: { chapter0: true, clear0: true }, pets: { tongque: { lv: 3, exp: 0 }, huli: { lv: 2, exp: 0 } }, petOrder: ['tongque', 'huli'] };
  // ---- T664 第 11 关第一次进：放的是 S02，画图记录里有梯田那一层和泥沼怪 ----
  await S6.setState(page, ['', S6.SAVE(Object.assign({}, BASE, { cutSeen: { chapter0: true } })), '(G) => { G.newPetLevel(10); }'], 400);
  const a64 = await act(), d64a = await at(2000), d64b = await at(4100);
  ok(a64.mode === 'show' && a64.id === 'S02' && !a64.lock && d64a.some((e) => e.actor === 'layer' && e.kind === 'terrace') && d64b.some((e) => e.actor === 'prop' && e.mon === 'boss_mud' && e.open >= 1), 'T664 第 11 关第一次进：放的是 S02（段 7 C 起不锁），第 2000 毫秒画着梯田那一层、第 4100 毫秒泥沼怪睁开了眼（' + a64.mode + ' ' + a64.id + '）');
  await page.evaluate(() => window.__game.skipShow());
  // ---- T669 第一次播放中点 20 下不动；重开一次同一段，点一下就关（S01、S02 直接重开；S03、S04 从轮心点开，见下面）----
  const tapStill = async (id) => { let still = true; for (let i = 0; i < 20; i++) { await page.mouse.click(off.x + 40 + (i % 5) * 75, off.y + 160 + Math.floor(i / 5) * 140); await page.waitForTimeout(Math.min(180, 4000 / 20)); const a = await act(); if (a.id !== id) still = false; } return still; };
  const r69 = {};
  for (const id of ['S01', 'S02']) {
    await S6.setState(page, ['', S6.SAVE(BASE), '(G) => { G.mode = "map"; delete G.save.seen.' + id + '; G.showClip("' + id + '", {}, {}); }'], 100);
    await page.waitForTimeout(600); const first = await act(); await page.mouse.click(off.x + 200, off.y + 400); await page.waitForTimeout(400); const firstShut = await act(); // 段 7 C：第一次也自己演、点一下就关
    await page.evaluate((id) => window.__game.showClip(id, {}, {}), id); await page.waitForTimeout(300);
    const again = await act(); await page.mouse.click(off.x + 200, off.y + 400); await page.waitForTimeout(400); const shut = await act();
    r69[id] = first.id === id && !first.lock && firstShut.id !== id && again.id === id && !again.lock && shut.id !== id;
  }
  // ---- T665 第 10、20 关第一次过：结算之后放 S03、S04；三格依次亮；最后那一瓣亮起；第二格里画的宠物 = 存档里有的那几只（S04 末尾多树林那一拍，R-207）----
  const r65 = [];
  for (const [i, id, own, cut] of [[9, 'S03', ['tongque', 'huli'], { chapter0: true }], [19, 'S04', ['tongque', 'huli', 'baozhu', 'modou', 'lvgui'], { chapter0: true, chapter1: true, clear0: true }]]) {
    const pets = {}; own.forEach((p) => { pets[p] = { lv: 3, exp: 0 }; });
    await S6.setState(page, ['', S6.SAVE({ petStage: i, slots: S6.slots(i), pets, petOrder: own.slice(), activePet: 'tongque', cutSeen: cut }), '(G) => { G.demoWin(' + i + '); }'], 2600);
    await S6.click(page, 'tocamp'); let a = await act();
    for (let w = 0; w < 30 && a.id !== id; w++) { await page.waitForTimeout(100); a = await act(); }
    const P = id === 'S03' ? [0, 1400, 2800] : [0, 1150, 2300], lit = [];
    for (let k = 0; k < 3; k++) { const d = await at(P[k] + 400); lit.push([0, 1, 2].map((n) => { const e = d.find((x) => x.actor === 'prop' && x.id === 'p' + n); return e ? e.lit : -1; })); }
    const order = lit.every((row, k) => row.every((v, n) => (n <= k ? v >= 1 : v <= 0)));
    const dOwn = await at(P[1] + 600), drawn = [...new Set(dOwn.filter((e) => e.actor === 'owned').map((e) => e.pet))];
    const petal = id === 'S03' ? 0 : 1, dEnd = await at(id === 'S03' ? 5599 : 4500), wh = dEnd.find((e) => e.actor === 'prop' && e.id === 'wh');
    const petalOn = !!wh && wh.petals[petal] >= 1, sparkOut = dEnd.some((e) => e.actor === 'prop' && e.kind === 'spark');
    let forest = null;
    if (id === 'S04') { const f1 = await at(5250), f2 = await at(5800); forest = { tree: f1.some((e) => e.kind === 'forest'), eyes: f1.some((e) => e.kind === 'eyes' && e.open > 0.5), dark: !f2.some((e) => e.kind === 'eyes' && e.open > 0.5) }; }
    await page.evaluate(() => window.__game.skipShow()); await page.waitForTimeout(200);
    const after = await page.evaluate(() => ({ q: window.__game.save.wheelQ, cut: Object.keys(window.__game.save.cutSeen).join(), mode: window.__game.mode }));
    r65.push({ id, a, order, drawn, own, petalOn, sparkOut, forest, after });
  }
  ok(r65.every((x) => x.a.id === x.id && !!x.a.lock === (x.id === 'S04') && x.order && x.drawn.join() === x.own.join() && x.petalOn && x.after.q === (x.id === 'S03' ? 0 : 1) && (x.after.mode === 'camp' || x.after.mode === 'show')), 'T665 第 10、20 关第一次过：结算之后放 S03（段 7 C 起不锁）、S04（照旧锁着），三格依次亮，最后金 / 土那一瓣亮起，第二格里画的宠物 = 存档里有的、刚送的还没演出场的不画（' + r65.map((x) => x.id + ' 亮格' + (x.order ? '对' : '不对') + ' 宠物 ' + x.drawn.join('、') + (x.petalOn ? ' 瓣亮' : ' 瓣没亮') + ' → ' + x.after.mode).join('；') + '）');
  const f = r65[1].forest || {};
  ok(f.tree && f.eyes && f.dark, 'R-207 S04 末尾多 1.2 秒：光飞出画面以后落到树林的黑剪影上，林子里亮起一双眼睛（段 7 C 起整体提前 200：第 5250 毫秒），然后暗掉（第 5800 毫秒眼睛没了）；这 1.2 秒一点没压');
  // ---- T666 章页轮上亮着的瓣数 = 打完的章数；刚打完那次回章页有「光飞来点亮」，再进一次没有；点轮心重放这一章的壁画 ----
  const wheelNow = () => page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const w = G.drawLog.find((e) => e.what === 'wheel'), sp = G.drawLog.some((e) => e.what === 'wheelSpark'), fc = G.drawLog.find((e) => e.what === 'forestCell'); G.setDrawLog(false); return { lit: w ? w.lit : -1, fx: w ? w.fx : -9, spark: sp, forest: !!fc, view: w ? w.view : -1 }; });
  const lits = [];
  for (const st of [0, 10, 20]) { await S6.setState(page, ['', S6.SAVE({ petStage: st, slots: S6.slots(st), pets: st ? BASE.pets : {}, petOrder: st ? BASE.petOrder : [], activePet: st ? 'tongque' : null }), '(G) => { G.mode = "map"; }'], 400); lits.push((await wheelNow()).lit); }
  await S6.setState(page, ['', S6.SAVE(Object.assign({}, BASE, { wheelQ: 0 })), '(G) => { G.mode = "map"; }'], 60);
  const fx1 = await wheelNow(); await page.waitForTimeout(1300); const fx1b = await wheelNow();
  await page.evaluate(() => { const G = window.__game; G.openCamp(); }); await page.waitForTimeout(200); await page.evaluate(() => { window.__game.mode = 'map'; }); await page.waitForTimeout(200);
  const fx2 = await wheelNow();
  await S6.click(page, 'wheel0'); await page.waitForTimeout(500);
  const coreBtn = (await S6.snap(page)).buttons.some((b) => b.id === 'wheelCore');
  await S6.click(page, 'wheelCore'); await page.waitForTimeout(300); const core = await act();
  await page.mouse.click(off.x + 200, off.y + 400); await page.waitForTimeout(400); const coreShut = await act();
  ok(lits.join() === '0,1,2', 'T666 章页轮上亮着的瓣数 = 打完的章数（新存档 / 打完第一章 / 两章全通：' + lits.join('、') + '）');
  ok(fx1.fx >= 0 && fx1.lit === 0 && fx1b.lit === 1 && fx1b.fx === -1 && fx2.fx === -1 && !fx2.spark, 'T666 刚打完那次回章页：光飞来点亮金那一瓣（开头那一瓣还灰着、演完亮了），再进一次没有');
  r69.S03 = coreBtn && core.id === 'S03' && !core.lock && coreShut.id !== 'S03';
  // S04 也从轮心点开：先当第一次看（锁着，点 20 下不动）
  await S6.setState(page, ['', S6.SAVE({ petStage: 20, slots: S6.slots(20) }), '(G) => { G.mode = "map"; delete G.save.seen.S04; }'], 400);
  const forestOn = await wheelNow();
  await S6.click(page, 'wheelCore'); await page.waitForTimeout(150);
  const st4 = await tapStill('S04'); for (let w = 0; w < 40 && !(await act()).ok; w++) await page.waitForTimeout(100); await S6.click(page, 'introOk'); await page.waitForTimeout(400);
  await S6.click(page, 'wheelCore'); await page.waitForTimeout(300); const c4 = await act(); await page.mouse.click(off.x + 200, off.y + 400); await page.waitForTimeout(400); const c4b = await act();
  r69.S04 = st4 && c4.id === 'S04' && !c4.lock && c4b.id !== 'S04';
  ok(Object.keys(r69).length === 4 && Object.values(r69).every(Boolean), 'T669 S01、S02 第一次自己演、点一下就关（段 7 C）；S04 第一次播放中点 20 下不动、演完点 ▶ 才关；再开一次（S03、S04 从轮心点开）点一下就关（' + Object.keys(r69).map((k) => k + (r69[k] ? ' 对' : ' 不对')).join('、') + '）');
  ok(forestOn.forest && forestOn.view === 1, 'R-207 两章全通以后，章页第二章那一页头目格后面多一个锁着的树林剪影格子');
  const noForest = await (async () => { await S6.setState(page, ['', S6.SAVE({ petStage: 15, slots: S6.slots(15) }), '(G) => { G.mode = "map"; }'], 400); return (await wheelNow()).forest; })();
  ok(!noForest, 'R-207 第二章还没打完时没有那个树林格子');
  // ---- T668 过场不写字：S01–S04、出场、进化，每 200 毫秒采一帧 ----
  const t68 = await page.evaluate(() => {
    const G = window.__game, out = { frames: 0, text: 0, words: [] }, ctx = G.ctx2d(), f0 = ctx.fillText, s0 = ctx.strokeText; let grab = false;
    ctx.fillText = function (s, ...a) { if (grab) out.words.push(String(s)); return f0.call(this, s, ...a); }; ctx.strokeText = function (s, ...a) { if (grab) out.words.push(String(s)); return s0.call(this, s, ...a); };
    try {
      [['S01', {}], ['S02', {}], ['S03', { owned: ['tongque', 'huli'] }], ['S04', { owned: ['tongque', 'huli', 'baozhu', 'modou', 'lvgui'] }], ['E', { pet: 'baozhu' }]].forEach(([id, params]) => { const clip = G.REELS.byId(id), r = G.REEL.open(clip, { params, frame: { x: 0, y: 0, w: G.W, h: G.H }, mute: true }); for (let t = 0; t <= clip.len; t += 200) { r.seek(t); const log = []; G.D.setLog(log); grab = true; r.draw(ctx); grab = false; G.D.setLog(null); out.frames++; out.text += log.filter((e) => e.what === 'text').length; } });
      G.setPlaytest(true); G.mode = 'settings'; G.openReels(); G.reelPick('V_tongque_5');
      for (let a = 0; a <= 5.4; a += 0.2) { G.room.evo.t = G.clock - a; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); const i0 = d.findIndex((x) => x.what === 'layer' && x.name === 'reelStage'), i1 = d.findIndex((x) => x.what === 'layer' && x.name === 'reelStageEnd'); out.frames++; out.text += d.slice(i0, i1).filter((e) => e.what === 'text').length; }
    } finally { ctx.fillText = f0; ctx.strokeText = s0; }
    return out;
  });
  ok(t68.frames > 120 && t68.text === 0 && !t68.words.length, 'T668 过场不写字：S01–S04、出场、进化共 ' + t68.frames + ' 帧，画图记录里字 ' + t68.text + ' 条、写字的调用 ' + t68.words.length + ' 次' + (t68.words.length ? '：' + t68.words.slice(0, 5).join('、') : ''));
  await page.close();
  // ---- T670 换章的点法照旧（T536、T537 由 seg5_map 重跑）：点第二瓣换到第二章，按钮名还是 wheel1；三种尺寸上轮子和九格不叠 ----
  const r70 = [];
  for (const [w, h] of S6.VPS) {
    const pg = await S6.open(browser, w, h);
    await S6.setState(pg, ['', S6.SAVE({ petStage: 17, slots: S6.slots(17) }), '(G) => { G.mode = "map"; G.resetMap(); }'], 500);
    await S6.click(pg, 'wheel0'); await pg.waitForTimeout(500);
    const ch0 = await pg.evaluate(() => window.__game.chapView);
    const sw = await S6.click(pg, 'wheel1'); await pg.waitForTimeout(500);
    const ch1 = await pg.evaluate(() => window.__game.chapView);
    const g = await pg.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { wheel: d.find((e) => e.what === 'wheel'), cells: d.filter((e) => e.what === 'cell'), rect: G.LY.used['map.wheel'], cap: G.LY.capsule(), btn: G.buttons().filter((b) => /^wheel/.test(b.id)) }; });
    const over = g.cells.filter((c) => S6.hit(c, g.rect) || S6.hit(c, g.wheel));
    const capHit = S6.hit(g.wheel, { x: g.cap.left, y: g.cap.top, w: g.cap.right - g.cap.left, h: g.cap.bottom - g.cap.top });
    r70.push(w + '×' + h + (ch0 === 0 && sw && ch1 === 1 && !over.length && !capHit ? ' 好' : ' 不对（' + ch0 + '→' + ch1 + '，叠 ' + over.length + (capHit ? '，压胶囊' : '') + '）'));
    ok(ch0 === 0 && sw && ch1 === 1 && !over.length && !capHit && g.wheel.w >= 60 && !pg.errs.length, 'T670 ' + w + '×' + h + '：点第一瓣换到第一章、点第二瓣（wheel1）换回第二章；轮子（直径 ' + Math.round(g.wheel.w) + '）和九格不叠、不压胶囊' + (pg.errs[0] ? ' 报错 ' + pg.errs[0] : ''));
    await pg.close();
  }
  await browser.close();
  process.exit(done() ? 1 : 0);
})();
