// 段 6 第 4 步：说明壁画 15 块；点东西弹壁画；拆旧说明卡（细设计第五节乙、第四节第 4 步，第六节 T621–T626；R-089、R-094 画面、R-159）
// T621 15 块都在、三格一格格亮 / T622 点东西弹对的那块 / T623 第一次进关自动弹 / T624 冲锋关壁画演对了 / T625 旧说明代码拆干净 / T626 关牌上点脸也弹、不剧透
const fs = require('fs'), path = require('path');
const S6 = require('./seg6_lib.js');
const { ok, done } = S6.counter();
const root = path.join(__dirname, '..');
(async () => {
  const { REELS } = S6.nodeReels();
  const ids = Array.from({ length: 15 }, (_, i) => 'M' + String(i + 1).padStart(2, '0'));
  ok(ids.every((id) => REELS.byId(id) && REELS.byId(id).panes.length === 3 && REELS.byId(id).lock), 'T621 M01–M15 十五块都在分镜表里，三格、第一次锁着');
  // T624
  const m10 = REELS.byId('M10'), seq = m10.beats.map((b) => b.do), at = (d, k) => { const i = m10.beats.findIndex((b) => b.do === d && (!k || k(b))); return i < 0 ? 1e9 : m10.beats[i].at; };
  const tFix = at('skill.use'), tFill = at('piece.drop'), tDim = at('dim'), tSad = at('pet.pose', (b) => b.pose === 'sad');
  ok(m10.stage.bar && tFix < tFill && tFill < tDim && tDim <= tSad && seq.includes('pet.fly'), 'T624 冲锋关壁画 M10 按顺序有四样：宠物飞过去修（' + tFix + '）→ 手指填（' + tFill + '）→ 条烧到头、盘面暗下去（' + tDim + '）→ 宠物低头（' + tSad + '）');
  const main = fs.readFileSync(path.join(root, 'js', 'main.js'), 'utf8');
  ok(!/慢了也不会输/.test(main), 'T624 代码里搜不到「慢了也不会输」（R-159）');
  // T625
  const gone = ['INTRO', 'drawIntro', 'introPic', 'drawInfo', 'MON_INFO', 'SKILL_DEMO', 'drawSkillDemo', 'drawPetCaption', 'showInfo', 'showStealIntro'].filter((n) => new RegExp('\\b' + n + '\\b').test(S6.stripComments(main)));
  ok(!gone.length, 'T625 main.js 里旧说明卡、点怪气泡、带字提示条的代码都拆了（INTRO、drawIntro、introPic、drawInfo、MON_INFO、SKILL_DEMO、drawSkillDemo、drawPetCaption 都搜不到）' + (gone.length ? '：还有 ' + gone.join('、') : ''));
  const browser = await S6.launch();
  const page = await S6.open(browser, 390, 844), tag = '390×844';
  const off = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  // T621 一格格亮
  const r21 = await S6.inPage(page, (G, REEL, REELS, ctx, ids) => ids.map((id) => { const c = REELS.byId(id), r = REEL.open(c, { frame: { x: 51, y: 200, w: 288, h: 340 }, mute: true }); let good = true, still = true;
    c.panes.forEach(([a, b], k) => { const mid = a + (b - a) * 0.6; r.seek(mid); const log = []; G.D.setLog(log); r.draw(ctx); G.D.setLog(null); const ps = log.filter((e) => e.what === 'reel' && e.actor === 'pane'); ps.forEach((p) => { if (p.i !== k && p.a > 0.35) good = false; if (p.i === k && p.a < 0.99) good = false; });
      if (k > 0) { const snapPane = (ms) => { r.seek(ms); const L2 = []; G.D.setLog(L2); r.draw(ctx); G.D.setLog(null); const box = L2.find((e) => e.actor === 'pane' && e.i === k - 1); return JSON.stringify(L2.filter((e) => e.y >= box.y && e.y < box.y + box.h && e.actor !== 'pane' && e.what !== 'hand').map((e) => [e.what, e.actor, e.x, e.y, e.kind])); }; if (snapPane(a + 200) !== snapPane(b - 10)) still = false; } });
    return { id, good, still }; }), ids);
  const bad21 = r21.filter((x) => !x.good || !x.still);
  ok(!bad21.length, 'T621 每块第 k 格在演的时候另外两格透明度 ≤ 0.35；演过的那一格停在它最后的样子不再动' + (bad21.length ? '：' + bad21.map((x) => x.id + (x.good ? '' : ' 亮暗不对') + (x.still ? '' : ' 演过的格还在动')).join('；') : ''));
  // T622 点东西弹对的那块
  const enter = async (li, o) => { await S6.setState(page, ['', S6.SAVE(o), '(G) => { G.newPetLevel(' + li + '); G.skipCuts(); G.mode = "play"; }'], 1500); };
  const before = () => page.evaluate(() => { const G = window.__game, g = G.g; return JSON.stringify([g.moves, g.board, g.hand.map((p) => p && p.id), Object.keys(g.mon || {}).map((k) => g.mon[k] && [k, g.mon[k].walk, g.mon[k].step])]); });
  const tapAt = async (x, y) => { await page.mouse.click(off.x + x, off.y + y); await page.waitForTimeout(250); return page.evaluate(() => { const G = window.__game, a = G.TEACH.active; return { mode: G.mode, id: a && a.id, lock: a && a.lock }; }); };
  const closeOut = async () => { await page.mouse.click(off.x + 20, off.y + 120); await page.waitForTimeout(300); return page.evaluate(() => window.__game.mode); };
  const cellXY = (k) => page.evaluate((k) => { const L = window.__game.L; return { x: L.bx + (k % 9 + 0.5) * L.cell, y: L.by + (Math.floor(k / 9) + 0.5) * L.cell }; }, k);
  const findK = (test) => page.evaluate((src) => { const G = window.__game, g = G.g, f = (0, eval)('(' + src + ')'); for (let k = 0; k < 81; k++) if (f(G, g, k)) return k; return -1; }, String(test));
  const rows = [
    ['第 4 关会爬的小墨怪', 3, (G, g, k) => g.board[k] === G.core.CELL.MON && g.mon[k] && g.mon[k].t === 'ink', 'M03'],
    ['第 2 关不爬的小墨怪', 1, (G, g, k) => g.board[k] === G.core.CELL.MON, 'M02'],
    ['第 13 关墨苔怪', 12, (G, g, k) => g.board[k] === G.core.CELL.MON && g.mon[k] && g.mon[k].t === 'moss', 'M04'],
    ['第 17 关粘墨怪', 16, (G, g, k) => g.board[k] === G.core.CELL.MON && g.mon[k] && g.mon[k].t === 'sticky', 'M05'],
    ['第 10 关大墨怪', 9, (G, g, k) => g.board[k] === G.core.CELL.BOSS, 'M06'],
    ['第 20 关泥沼怪', 19, (G, g, k) => g.board[k] === G.core.CELL.BOSS, 'M07'],
    ['第 8 关金属', 7, (G, g, k) => g.board[k] === G.core.CELL.METAL, 'M08'],
    ['第 12 关土堆', 11, (G, g, k) => g.board[k] === G.core.CELL.DIRT, 'M09'],
  ];
  const res22 = [];
  for (const [nm, li, test, want] of rows) {
    await enter(li); const k = await findK(test); if (k < 0) { res22.push(nm + ' 盘上没找到'); continue; }
    const b0 = await before(), p = await cellXY(k), s = await tapAt(p.x, p.y), m = await closeOut(), b1 = await before();
    if (s.id !== want || s.lock !== false || m !== 'play' || b0 !== b1) res22.push(nm + ' 弹了 ' + s.id + (s.lock ? '（锁着）' : '') + (m !== 'play' ? '、关不掉' : '') + (b0 !== b1 ? '、局面变了' : ''));
  }
  const btnRows = [['消几排的计数器', 0, 'goal_lines', 'M01'], ['抓墨怪的计数器', 2, 'goal_monster', 'M02'], ['头目的计数器', 9, 'goal_boss', 'M06'], ['3 个丹槽', 2, 'slotsTap', 'M12'], ['后面还有几拨', 5, 'wavesTap', 'M13'], ['能量环', 2, 'petSlot', 'M11'], ['冲锋关开打前的倒计时条', 6, 'rushBarTap', 'M10']];
  for (const [nm, li, id, want] of btnRows) {
    await enter(li, li === 0 ? { petTutDone: true } : {}); const b = (await S6.snap(page)).buttons.find((x) => x.id === id); if (!b) { res22.push(nm + ' 没有按钮 ' + id); continue; }
    const rg = id === 'petSlot' ? await page.evaluate(() => window.__game.rects().ring) : null; // 能量环：点环圈（环里的宠物是它的技能壁画，第 5 步）
    const b0 = await before(), s = rg ? await tapAt(rg.x + rg.r * 0.85, rg.y) : await tapAt(b.x + b.w / 2, b.y + b.h / 2), m = await closeOut(), b1 = await before();
    if (s.id !== want || m !== 'play' || b0 !== b1) res22.push(nm + ' 弹了 ' + s.id + (m !== 'play' ? '、关不掉' : '') + (b0 !== b1 ? '、局面变了' : ''));
  }
  const rushT = await page.evaluate(() => { const G = window.__game; G.newPetLevel(6); G.skipCuts(); G.mode = 'play'; G.g.rushT0 = G.T && Date.now() - 3000; return true; }); await page.waitForTimeout(300);
  const rb = (await S6.snap(page)).buttons.find((x) => x.id === 'rushBarTap');
  ok(!res22.length, 'T622 第四节第 4 步那张表逐行：摆出那样东西、点它，弹出的编号对得上、不锁；点外面关掉；关掉以后手数、盘面、怪的倒数和点之前一样（' + (rows.length + btnRows.length) + ' 行；输了的板上两行在第 9 步 T655 那里查）' + (res22.length ? '：' + res22.join('；') : ''));
  ok(rushT && !rb, 'T622 冲锋关开打以后倒计时条不再能点（不弹、不停表）');
  // T623 第一次进关自动弹
  const seq23 = [[1, 'M02'], [2, 'M11'], [3, 'M03'], [4, 'M12'], [6, 'M10'], [7, 'M08'], [9, 'M06'], [11, 'M09'], [12, 'M04'], [16, 'M05'], [19, 'M07']];
  const got = [], again = [];
  await page.evaluate(() => { const G = window.__game; G.reset(); G.skipCuts(); });
  for (const [li, want] of seq23) {
    const r = await page.evaluate(async (li) => { const G = window.__game; G.setSave({ seenVer: 1, petTutDone: true, tutorialDone: true, gardenTaught: true, petStage: li, pets: { tongque: { lv: 3, exp: 0 } }, petOrder: ['tongque'], activePet: 'tongque', petSeen: { tongque: true }, cutSeen: { chapter0: true, chapter1: true } }); G.newPetLevel(li); G.cardSettle(); await new Promise((r) => setTimeout(r, 150)); const b = G.buttons().find((x) => x.id === 'startGo'); if (b) b.fn(); else { G.skipCuts(); G.mode = 'play'; } for (let w = 0; w < 30 && !G.TEACH.active; w++) await new Promise((r) => setTimeout(r, 100)); const a = G.TEACH.active; const id = a && a.id; G.skipShow(); return id; }, li);
    got.push(r || '—');
    const r2 = await page.evaluate(async (li) => { const G = window.__game; G.newPetLevel(li); G.skipCuts(); G.mode = 'play'; await new Promise((r) => setTimeout(r, 1800)); return G.TEACH.active ? G.TEACH.active.id : null; }, li);
    again.push(r2);
  }
  ok(got.join() === seq23.map((x) => x[1]).join() && again.every((x) => !x), 'T623 新存档依次进第 2、3、4、5、7、8、10、12、13、17、20 关，弹出的是 ' + got.join('、') + '；第二次进都不弹');
  // 重打过的关不弹（打到第 12 关的存档重进第 4 关）
  const rep = await page.evaluate(async () => { const G = window.__game; G.reset(); G.skipCuts(); G.setSave({ seenVer: 1, seen: {}, petTutDone: true, petStage: 11, pets: { tongque: { lv: 3, exp: 0 } }, petOrder: ['tongque'], activePet: 'tongque', petSeen: { tongque: true } }); G.newPetLevel(3); G.skipCuts(); G.mode = 'play'; await new Promise((r) => setTimeout(r, 1800)); return G.TEACH.active ? G.TEACH.active.id : null; });
  ok(!rep, 'T623 重打过的关（打到第 12 关、重进第 4 关）就算没看过 M03 也不弹');
  // T626 关牌
  await S6.setState(page, ['', S6.SAVE(), '(G) => { G.newPetLevel(13); G.CUT.clear(); G.cardSettle(); }'], 1200);
  let items = (await S6.snap(page)).buttons.filter((b) => /^cardItem_/.test(b.id));
  const moss = await page.evaluate(() => { const G = window.__game; return G.buttons().filter((b) => /^cardItem_/.test(b.id)).map((b) => ({ id: b.id, x: b.x + b.w / 2, y: b.y + b.h / 2 })); });
  const sMoss = [];
  for (const it of moss) { const s = await tapAt(it.x, it.y); sMoss.push(s.id); await closeOut(); await page.evaluate(() => { const G = window.__game; G.skipShow(); }); }
  ok(sMoss.includes('M04') && items.length > 0, 'T626 第 14 关关牌上点墨苔怪的脸弹 M04（第二行 ' + items.length + ' 样能点：' + sMoss.join('、') + '）');
  await S6.setState(page, ['', S6.SAVE({ introSeen: { catch: true, pet: true, crawl: true, metal: true, rush: true, moss: true, boss: true, dirt: true }, petStage: 16 }), '(G) => { delete G.save.seen.M05; G.newPetLevel(16); G.CUT.clear(); G.cardSettle(); }'], 1200);
  const sil = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); const a = d.findIndex((e) => e.what === 'layer' && e.name === 'card'); return { mons: d.slice(a).filter((e) => e.what === 'mon').map((e) => e.kind), btn: G.buttons().filter((b) => /^cardItem_/.test(b.id)).length, mode: G.mode }; });
  ok(!sil.mons.includes('sticky') && sil.mode === 'start', 'T626 没见过粘墨怪的存档，第 17 关关牌上它是黑影、没有可点的框（画了 ' + [...new Set(sil.mons)].join('、') + '）');
  ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
  await page.close(); await browser.close();
  process.exit(done() ? 1 : 0);
})();
