// 段 6 第 2 步：放映室（细设计第四节第 2 步、附录 B、第六节 T609–T614；R-100）
// T609 入口 / T610 目录齐（146 项；0.9.27 起 149 项）/ T611 每段都能放 / T612 放映框里没有字 / T613 不碰进度、试玩记录只多 reelRoom / T614 三种尺寸上不叠
const S6 = require('./seg6_lib.js');
const { ok, done } = S6.counter();
const WANT = { lesson: 20, out: 11, mural: 15, skill: 15, gain: 45, scene: 15, live: 22, story: 6 };
const EXPECT = (() => { const o = [], p2 = (i) => String(i).padStart(2, '0'), P = ['tongque', 'huli', 'baozhu', 'modou', 'lvgui'];
  for (let i = 1; i <= 20; i++) o.push('L' + p2(i)); for (let i = 1; i <= 11; i++) o.push('O' + p2(i)); /* 0.9.27 局外多 O09–O11（留人小东西三样） */ for (let i = 1; i <= 15; i++) o.push('M' + p2(i)); for (let i = 1; i <= 15; i++) o.push('K' + p2(i));
  P.forEach((p) => { for (let lv = 2; lv <= 10; lv++) o.push('G_' + p + '_' + lv); }); P.forEach((p) => o.push('E_' + p)); P.forEach((p) => o.push('V_' + p + '_5', 'V_' + p + '_10'));
  o.push('A04', 'A08', 'A10', 'A12', 'A13', 'A17', 'A20', 'X01', 'X02_1', 'X02_2', 'X02_3'); P.forEach((p) => o.push('X03_' + p)); P.forEach((p) => o.push('P_' + p)); o.push('X04', 'S01', 'S02', 'S03', 'S04', 'W1', 'W2'); return o; })();
(async () => {
  const browser = await S6.launch();
  const page = await S6.open(browser, 390, 844), tag = '390×844';
  // T609 入口
  await S6.setState(page, ['', S6.SAVE(), '(G) => { G.setPlaytest(true); G.mode = "settings"; }'], 500);
  const has = (await S6.snap(page)).buttons.some((b) => b.id === 'setReels');
  await S6.setState(page, ['', S6.SAVE(), '(G) => { G.setPlaytest(false); G.mode = "settings"; }'], 500);
  const rel = (await S6.snap(page)).buttons.some((b) => b.id === 'setReels');
  await S6.setState(page, ['', S6.SAVE(), '(G) => { G.setPlaytest(true); G.mode = "settings"; }'], 500);
  await S6.click(page, 'setReels'); await page.waitForTimeout(300);
  const m1 = await page.evaluate(() => window.__game.mode);
  await S6.click(page, 'reelBack'); await page.waitForTimeout(300);
  const m2 = await page.evaluate(() => window.__game.mode);
  ok(has && !rel && m1 === 'reels' && m2 === 'settings', 'T609 试玩版设置页有「放映室」（setReels），正式版没有；点了进放映室，左上角回去回到设置页（' + m1 + ' → ' + m2 + '）');
  // T610 目录
  const cat = await page.evaluate(() => window.__game.reelCat().map((e) => ({ id: e.id, group: e.group, kind: e.kind, ready: window.__game.reelReady(e), name: window.__game.reelName(e) })));
  const cnt = {}; cat.forEach((e) => { cnt[e.group] = (cnt[e.group] || 0) + 1; });
  const ids = cat.map((e) => e.id), missing = EXPECT.filter((x) => !ids.includes(x)), extra = ids.filter((x) => !EXPECT.includes(x));
  ok(cat.length === 149 && !missing.length && !extra.length && Object.keys(WANT).every((g) => cnt[g] === WANT[g]) && cat.every((e) => e.name && e.name !== e.id), 'T610 目录和附录 B 逐个编号对上：一共 ' + cat.length + ' 项（局内 ' + cnt.lesson + '、局外 ' + cnt.out + '、壁画 ' + cnt.mural + '、技能 ' + cnt.skill + '、升级 ' + cnt.gain + '、出场进化 ' + cnt.scene + '、关里演出 ' + cnt.live + '、主线 ' + cnt.story + '），每项有短名' + (missing.length ? '；缺 ' + missing.slice(0, 5).join('、') : '') + (extra.length ? '；多 ' + extra.slice(0, 5).join('、') : ''));
  await S6.click(page, 'setReels'); await page.waitForTimeout(300);
  const tabsOk = []; for (let n = 0; n < 8; n++) { await S6.click(page, 'reelTab' + n); await page.waitForTimeout(150); const b = (await S6.snap(page)).buttons.filter((x) => /^reelItem_/.test(x.id)); tabsOk.push(b.length > 0); }
  ok(tabsOk.every(Boolean), 'T610 8 个分组小签各点一下，下面都列出这一组的清单');
  // T611 每段都能放（还没做的先列出来）
  const ready = cat.filter((e) => e.ready), notYet = cat.filter((e) => !e.ready).map((e) => e.id);
  const res = [];
  for (const e of ready) {
    if (e.kind === 'live') {
      // 实景段（段 6 第 12 步起 49 段）：钟由测试一帧帧往前推（每帧 50 毫秒，最多推 45 秒），不用真等；演完自己回到放映室、没有出错记录
      const r = await page.evaluate((id) => { const G = window.__game; G.mode = 'reels'; G.T.flush(); const n0 = G.T.total(); G.reelPick(id); const m = G.mode; let n = 0; while (G.mode !== 'reels' && n++ < 900) G.teachTick(0.05); G.T.flush(); const errs = G.T._all().slice(n0).filter((x) => x[1] === 'X').map((x) => String(x.slice(2, 4))); return { m, back: G.mode === 'reels', sec: n * 0.05, errs }; }, e.id);
      res.push({ id: e.id, ok: r.m !== 'reels' && r.back && !r.errs.length, why: r.m === 'reels' ? '没开演' : !r.back ? '45 秒没回来' : r.errs[0] });
    } else {
      const r = await page.evaluate((id) => { const G = window.__game; G.mode = 'reels'; G.reelPick(id); const room = G.room; if (room.evo) { room.evo.t = G.clock - 6.3; G.redraw(); } if (room.r) room.r.seek(room.r.len); G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); const a = d.findIndex((x) => x.what === 'layer' && x.name === 'reelStage'), z = d.findIndex((x) => x.what === 'layer' && x.name === 'reelStageEnd'); return { n: a >= 0 && z > a ? z - a - 1 : 0, done: room.r ? room.r.done : !!room.evo }; }, e.id);
      res.push({ id: e.id, ok: r.n > 0 && r.done });
    }
  }
  const badPlay = res.filter((x) => !x.ok).map((x) => x.id + (x.why ? '（' + x.why + '）' : ''));
  ok(res.length && !badPlay.length, 'T611 能放的 ' + res.length + ' 项逐个点开、快进着放到完：不报错、每段都画出东西、放完停在最后一帧；实景段演完自己回到放映室' + (badPlay.length ? '：' + badPlay.join('、') + ' 不对' : '') + (notYet.length ? '（还没做的 ' + notYet.length + ' 项，后面几步补：' + notYet.slice(0, 6).join('、') + '……）' : ''));
  // T612 放映框里没有字：每隔 200 毫秒采一帧，画图记录里「字」0 条；再把写字的调用全接住，只许出现数字（计数器）
  const t12 = await page.evaluate(() => { const G = window.__game, out = { frames: 0, text: 0, words: [] }; const ctx = G.ctx2d(), f0 = ctx.fillText, s0 = ctx.strokeText; let grab = false; ctx.fillText = function (s, ...a) { if (grab && !/^\d+$/.test(String(s))) out.words.push(String(s)); return f0.call(this, s, ...a); }; ctx.strokeText = function (s, ...a) { if (grab && !/^\d+$/.test(String(s))) out.words.push(String(s)); return s0.call(this, s, ...a); };
    try { G.reelCat().filter((e) => (e.kind === 'clip' || e.kind === 'full') && G.reelReady(e)).forEach((e) => { const clip = G.REELS.byId(e.clip); const r = G.REEL.open(clip, { params: e.params, frame: { x: 16, y: 91, w: 358, h: 480 }, mute: true }); for (let t = 0; t <= clip.len; t += 200) { r.seek(t); const log = []; G.D.setLog(log); grab = true; r.draw(ctx); grab = false; G.D.setLog(null); out.frames++; out.text += log.filter((x) => x.what === 'text').length; } }); } finally { ctx.fillText = f0; ctx.strokeText = s0; }
    return out; });
  ok(t12.frames > 20 && t12.text === 0 && !t12.words.length, 'T612 放映框里没有字：' + t12.frames + ' 帧，画图记录里「字」' + t12.text + ' 条；写字的调用只出现过计数器上的数字' + (t12.words.length ? '：' + t12.words.slice(0, 5).join('、') : ''));
  // T613 不碰进度
  await S6.setState(page, ['', S6.SAVE({ dan: 7 }), '(G) => { G.setPlaytest(true); G.mode = "settings"; }'], 500);
  const before = await page.evaluate(() => { const G = window.__game; G.T.flush(); return { save: JSON.stringify(G.save), store: localStorage.getItem('luoshu_save_v1'), n: G.T.total() }; });
  await S6.click(page, 'setReels'); await page.waitForTimeout(200);
  const pick10 = ready.filter((e) => e.kind !== 'live').slice(0, 7).map((e) => e.id).concat(['A04', 'X01', 'X04', 'L05', 'L19', 'O01', 'O02', 'O08'].filter((id) => ready.find((e) => e.id === id))); // 段 6 第 12 步：加几段会喂丹、结算、进化、输了的实景
  for (const id of pick10) { await page.evaluate((id) => { const G = window.__game; G.mode = 'reels'; G.reelPick(id); }, id); await page.waitForTimeout(400); await page.evaluate(() => { const G = window.__game; let n = 0; while (G.mode !== 'reels' && n++ < 900) G.teachTick(0.05); }); }
  await page.evaluate(() => { window.__game.mode = 'reels'; }); await page.waitForTimeout(150);
  await S6.click(page, 'reelBack'); await page.waitForTimeout(300);
  const after = await page.evaluate((n0) => { const G = window.__game; G.T.flush(); const ev = G.T._all(), k = G.T.total() - n0; return { save: JSON.stringify(G.save), store: localStorage.getItem('luoshu_save_v1'), added: ev.slice(ev.length - k).map((e) => e[1] + ':' + (e[2] || '')), mode: G.mode }; }, before.n);
  const okLog = after.added.filter((x) => !/^b:setReels|^b:reelBack|^i:/.test(x)).every((x) => /^b:reelRoom/.test(x));
  if (after.save !== before.save) { const A = JSON.parse(after.save), B = JSON.parse(before.save); console.log('  存档变了：' + Object.keys(Object.assign({}, A, B)).filter((k) => JSON.stringify(A[k]) !== JSON.stringify(B[k])).join('、')); }
  console.log('  多出来的：' + after.added.join(' '));
  ok(after.save === before.save && after.store === before.store && after.mode === 'settings' && okLog && after.added.some((x) => /reelRoom/.test(x)), 'T613 进放映室放 ' + pick10.length + ' 段（含 ' + pick10.filter((id) => ready.find((e) => e.id === id && e.kind === 'live')).length + ' 段实景）再出来：存档和手机里存的逐字相等；试玩记录只多出以 reelRoom 开头的几条（' + after.added.length + ' 条：' + after.added.slice(0, 4).join('、') + '）');
  await page.close();
  // T614 三种尺寸上不叠
  const lay = [];
  for (const [w, h] of S6.VPS) {
    const pg = await S6.open(browser, w, h);
    for (const [nm, js] of [['放映室目录', '(G) => { G.setPlaytest(true); G.mode = "settings"; G.openReels(); G.room.tab = "skill"; G.reelPick("K01"); }'], ['放映中', '(G) => { G.setPlaytest(true); G.mode = "settings"; G.openReels(); G.room.tab = "mural"; G.reelPick("M03"); }']]) {
      await S6.setState(pg, ['', S6.SAVE(), js], 700);
      const sn = await S6.snap(pg), U = sn.used, cap = sn.cap, bad = [];
      const ids = Object.keys(U).filter((k) => U[k].screen === 'reels' || k === 'sys.pen');
      ids.forEach((a) => { const A = U[a]; if (A.x < -0.5 || A.x + A.w > w + 0.5 || A.y + A.h > h - (sn.safe.bottom || 0) + 0.5) bad.push(a + ' 出界'); if (a !== 'reels.back' && S6.hit(A, { x: cap.left, y: cap.top, w: cap.right - cap.left, h: cap.bottom - cap.top })) bad.push(a + ' 压胶囊');
        ids.forEach((b) => { if (a >= b) return; const pair = [a, b].sort().join(); if (pair === 'reels.list,reels.pick') return; if (S6.hit(A, U[b], 1)) bad.push(a + ' 和 ' + b + ' 叠'); }); });
      lay.push(w + '×' + h + ' ' + nm + (bad.length ? '：' + bad.join('、') : ' 好'));
      ok(!bad.length && !pg.errs.length, 'T614 ' + w + '×' + h + ' ' + nm + '：零件不叠、不出框、不压胶囊、不进底部横杠' + (bad.length ? '：' + bad.join('、') : '') + (pg.errs[0] ? ' 报错 ' + pg.errs[0] : ''));
    }
    await pg.close();
  }
  await browser.close();
  process.exit(done() ? 1 : 0);
})();
