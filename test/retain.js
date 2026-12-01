// 0.9.27 三样留人小东西 + 右上角转发（全量设计第 275、280 条；台账 R-212、R-161）
// R1 第二天亮丹：日期往后一天只演一次、一颗颗亮（每颗 80 毫秒、一声比一声高）、亮完出战宠物跳两下；同一天第二次进章页不演；日期往回调不演；局外教学 O06 的手指等演完才出
// R2 老存档（照 seg6_gate T620 的老存档样子）进来：上次演亮丹那天当成今天，不补演
// R3 剪影：第 5、10、13、17 关格子右下角站着那一关送的宠物的黑影；三种尺寸不压关号、不出格子；打过第 5 关剪影蹦着走掉（有过程，不是一帧没了）
// R4 第一次输：宠物低头再抬头看一眼（0.6 秒），不拦操作，看完才放救命壁画 M14；第二次输不看
// R5 转发：模拟微信里 showShareMenu（转发 + 朋友圈）、onShareAppMessage、onShareTimeline 都调了；返回的只有标题和图、不发奖励、不动存档；没有这些接口、网页里没有 wx 都不报错
// R6 代码里没有新增隐私接口（昵称头像、好友、相册、剪贴板、定位、陀螺仪……），和 0.9.26 的提交 0753696 比
// R7 放映室目录多了 O09–O11，三段都能放
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const S6 = require('./seg6_lib.js');
const { boot } = require('./wx-env.js');
const { ok, done } = S6.counter();
const root = path.join(__dirname, '..');
const BASE_COMMIT = '0753696';
// 网页里把「手机日期」往前 / 往后挪几天（只挪 new Date()，Date.now 不动：画面的钟照走）
const SHIFT = (n) => `(() => { if (!window.__RD) window.__RD = Date; const RD = window.__RD; window.__dayShift = ${n}; class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + window.__dayShift * 86400000); } } window.Date = FD; })()`;
// 网页里一帧帧往前推（每帧 dt 秒），每帧把画图记录交给 tick
const STEP = `(G, sec, dt, tick) => { G.setDrawLog(true); const n = Math.round(sec / dt), out = []; for (let k = 0; k < n; k++) { G.drawLog.length = 0; G.teachTick(dt); out.push(tick(G, G.drawLog.slice(), k * dt)); } G.setDrawLog(false); return out; }`;
(async () => {
  const browser = await S6.launch();
  // ================= R1 第二天亮丹 =================
  {
    const page = await S6.open(browser, 390, 844);
    const today = await page.evaluate(() => { const d = new Date(); return window.__game.EC.dayKey(d.getFullYear(), d.getMonth() + 1, d.getDate()); });
    const sv = S6.SAVE({ petStage: 15, slots: S6.slots(15), danDay: {}, danShow: today });
    await S6.setState(page, ['', sv, '(G) => { G.mode = "map"; }'], 600);
    const same0 = await page.evaluate(() => ({ fx: window.__game.danFx, mode: window.__game.mode, view: window.__game.chapView }));
    ok(same0.mode === 'map' && !same0.fx, 'R1 存档里「上次演亮丹」= 今天：进章页不演（' + (same0.fx ? '演了' : '没演') + '）');
    // 手机日期往后调一天，再进一次章页
    await page.evaluate(SHIFT(1));
    const r = await page.evaluate(([step]) => {
      const G = window.__game; G.TEACH.clear(); delete G.save.taught.O06; G.resetMap(); G.mode = 'map'; // O06（手指点亮着丹的关）当成没做过：看它等不等亮丹演完
      const rows = (0, eval)('(' + step + ')')(G, 2.4, 0.02, (G2, d, t) => ({ t, orbs: d.filter((e) => e.what === 'replayOrb').map((e) => [e.i, e.on]), hop: (d.find((e) => e.what === 'pet' && e.hop !== undefined) || {}).hop, hand: d.some((e) => e.what === 'hand' || e.what === 'lesHand'), o06: (G2.save.taught.O06 && G2.save.taught.O06.shows) || 0, busy: G2.danBusy, fx: G2.danFx ? { list: G2.danFx.list.slice(), end: G2.danFx.end, t0: G2.danFx.t } : null, clock: G2.clock }));
      return { rows, save: G.save.danShow, snd: G.soundLog().filter((x) => /^danIn/.test(x)) };
    }, [STEP]);
    const fx = (r.rows.find((x) => x.fx) || {}).fx;
    const firstOn = {}; r.rows.forEach((row) => row.orbs.forEach(([i, on]) => { if (on > 0 && firstOn[i] === undefined) firstOn[i] = row.t; }));
    const order = fx ? fx.list.map((i) => firstOn[i]) : [];
    const gaps = order.slice(1).map((t, k) => Math.round((t - order[k]) * 1000));
    const lit0 = r.rows.find((row) => row.orbs.length && row.orbs.every(([, on]) => on === 0));
    ok(!!fx && fx.list.join() === '10,11,12,13,14' && r.save > today, 'R1 手机日期往后一天：第二章今天又能拿丹的 5 关（第 11–15 关）排着亮（' + (fx ? fx.list.map((i) => i + 1).join('、') : '没演') + '），存档里「上次演亮丹」改成新的一天');
    ok(!!lit0 && order.every((t) => t !== undefined) && gaps.length === 4 && gaps.every((g) => g >= 60 && g <= 100), 'R1 小丹先全暗、再一颗颗弹出来：相邻两颗隔 ' + gaps.join('、') + ' 毫秒（每颗 80）');
    ok(r.snd.slice(0, 5).join() === 'danIn1,danIn2,danIn3,danIn4,danIn5', 'R1 每亮一颗响一声，一声比一声高（' + r.snd.slice(0, 5).join(' → ') + '）');
    const hopRows = r.rows.filter((row) => row.hop !== undefined), lastOn = Math.max(...order);
    ok(hopRows.length > 5 && hopRows[0].t >= lastOn && Math.max(...hopRows.map((x) => x.hop)) > 0.8, 'R1 小丹亮完，出战的宠物在宠物园入口上跳两下（第一次跳 ' + (hopRows[0] ? Math.round((hopRows[0].t - lastOn) * 1000) + ' 毫秒在最后一颗亮之后' : '没跳') + '）');
    const firstHand = r.rows.find((row) => row.o06 > 0), endRow = r.rows.find((row) => row.fx && !row.busy && row.clock >= row.fx.end);
    ok(!!firstHand && !!endRow && firstHand.t >= endRow.t - 0.021 && !r.rows.some((row) => row.busy && row.o06 > 0), 'R1 局外教学「手指点亮着丹的关」（O06）接在亮丹演出后面：演出 ' + (endRow ? endRow.t.toFixed(2) : '?') + ' 秒完，手指 ' + (firstHand ? firstHand.t.toFixed(2) : '没出') + ' 秒才出，中间不叠');
    // 同一天第二次进章页
    const again = await page.evaluate(([step]) => { const G = window.__game; G.mode = 'home'; G.teachTick(0.4); G.resetMap(); G.mode = 'map'; const rows = (0, eval)('(' + step + ')')(G, 1.2, 0.05, (G2) => !!G2.danFx); G.mode = 'home'; G.teachTick(0.5); G.mode = 'map'; const rows2 = (0, eval)('(' + step + ')')(G, 1.2, 0.05, (G2) => !!G2.danFx); return { a: rows.some(Boolean), b: rows2.some(Boolean), snd: G.soundLog().filter((x) => /^danIn/.test(x)).length }; }, [STEP]);
    ok(!again.a && !again.b, 'R1 同一天第二次进章页（resetMap 进、回主菜单再进各一次）：都不演');
    // 手机日期往回调（比「上次演亮丹」早一天）
    await page.evaluate(SHIFT(0));
    const back = await page.evaluate(([step]) => { const G = window.__game; const keep = G.save.danShow; G.resetMap(); G.mode = 'map'; const rows = (0, eval)('(' + step + ')')(G, 1.2, 0.05, (G2) => !!G2.danFx); return { shown: rows.some(Boolean), keep, now: G.save.danShow }; }, [STEP]);
    ok(!back.shown && back.now === back.keep, 'R1 手机日期往回调一天：不演，「上次演亮丹」那一项也不跟着往回改（' + back.keep + ' → ' + back.now + '，调回来那天不会再演一遍）');
    // 往后两天：又演一次（只演一次）
    await page.evaluate(SHIFT(2));
    const d2 = await page.evaluate(([step]) => { const G = window.__game; G.resetMap(); G.mode = 'map'; const n1 = (0, eval)('(' + step + ')')(G, 1.6, 0.05, (G2) => !!G2.danFx).some(Boolean); G.resetMap(); G.mode = 'map'; const n2 = (0, eval)('(' + step + ')')(G, 1.6, 0.05, (G2) => !!G2.danFx).some(Boolean); return { n1, n2 }; }, [STEP]);
    ok(d2.n1 && !d2.n2, 'R1 再往后一天：第一次进章页演、紧接着第二次进不演（一天只演一次）');
    await page.evaluate(SHIFT(0));
    ok(!page.errs.length, 'R1 网页里没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
    await page.close();
  }
  // ================= R3 剪影 =================
  const r3 = [];
  for (const [w, h] of S6.VPS) {
    const page = await S6.open(browser, w, h);
    const look = (fn) => page.evaluate((fn) => { const G = window.__game; (0, eval)('(' + fn + ')')(G); G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { sil: d.filter((e) => e.what === 'sil'), cells: d.filter((e) => e.what === 'cell'), nums: d.filter((e) => e.what === 'text' && /^\d{1,2}$/.test(e.s)), view: G.chapView, used: G.LY.used['map.sil'] }; }, fn);
    const SV1 = S6.SAVE({ petStage: 3, slots: S6.slots(3), pets: { tongque: { lv: 2, exp: 0 } }, petOrder: ['tongque'], activePet: 'tongque' });
    await S6.setState(page, ['', SV1, '(G) => { G.mode = "map"; }'], 700);
    const a = await look('(G) => {}');
    const SV2 = S6.SAVE({ petStage: 11, slots: S6.slots(11), pets: { tongque: { lv: 3, exp: 0 }, huli: { lv: 2, exp: 0 }, baozhu: { lv: 2, exp: 0 } }, petOrder: ['tongque', 'huli', 'baozhu'], activePet: 'tongque' });
    await S6.setState(page, ['', SV2, '(G) => { G.mode = "map"; }'], 700);
    const b = await look('(G) => {}');
    const all = a.sil.concat(b.sil), cells = a.cells.concat(b.cells), nums = a.nums.concat(b.nums), bad = [];
    all.forEach((s) => { const c = cells.find((x) => x.i === s.i); if (!c || !S6.inside(s, c, 0.6)) bad.push((s.i + 1) + ' 关出格子'); const n = nums.find((x) => x.s === String(s.i + 1)); if (!n) bad.push((s.i + 1) + ' 关号没画'); else { const box = { x: n.x - 1, y: n.y - n.h / 2 - 1, w: n.s.length * 10 + 2, h: n.h + 2 }; if (S6.hit(s, box)) bad.push((s.i + 1) + ' 关压着关号'); } });
    const ids = all.map((s) => s.i + 1 + ':' + s.pet).join(' ');
    const okIds = a.sil.map((s) => s.i).join() === '4,9' && b.sil.map((s) => s.i).join() === '12,16' && a.sil[0].pet === 'huli' && a.sil[1].pet === 'baozhu' && b.sil[0].pet === 'modou' && b.sil[1].pet === 'lvgui';
    // 打过第 5 关：剪影走掉
    await S6.setState(page, ['', SV1, '(G) => { G.save.petStage = 4; G.mode = "map"; }'], 700);
    const away = await page.evaluate(([step]) => { const G = window.__game; G.save.petStage = 5; G.save.slots[4] = { s: 2, got: 2 }; return (0, eval)('(' + step + ')')(G, 1.4, 0.05, (G2, d) => { const s = d.find((e) => e.what === 'sil' && e.i === 4); return s ? s.away : null; }); }, [STEP]);
    const mid = away.filter((x) => x !== null && x > 0.05 && x < 0.95).length, gone = away.slice(-4).every((x) => x === null);
    const c = await look('(G) => {}');
    r3.push(w + '×' + h + ' ' + (okIds && !bad.length && mid >= 8 && gone && !c.sil.some((s) => s.i === 4) && c.sil.some((s) => s.i === 9) ? '好' : '不对'));
    ok(okIds && !bad.length && !page.errs.length, 'R3 ' + w + '×' + h + '：剪影站在第 5、10、13、17 关（' + ids + '），在格子里、不压关号' + (bad.length ? '：' + bad.join('、') : '') + (page.errs[0] ? ' 报错 ' + page.errs[0] : ''));
    ok(mid >= 8 && gone && !c.sil.some((s) => s.i === 4) && c.sil.some((s) => s.i === 9), 'R3 ' + w + '×' + h + '：打过第 5 关，第 5 关的剪影走掉（走了 ' + mid + ' 帧才没，不是一帧消失），第 10 关的还在');
    await page.close();
  }
  // ================= R4 第一次输看一眼 =================
  {
    const page = await S6.open(browser, 390, 844);
    const sv = S6.SAVE({ petStage: 3, slots: S6.slots(3), seen: {}, taught: { O02: { ok: 1 }, O05: { ok: 1 }, O06: { ok: 1 }, L06: { ok: 1 } } }); // 救命（L19 / M14）还没教过：第一次输也是第一次能救
    await S6.setState(page, ['', sv, '(G) => { delete G.save.lossLook; G.mode = "map"; }'], 400);
    const r = await page.evaluate(([step]) => {
      const G = window.__game; G.demoLose(3); G.save.seen.M03 = 1;
      const rows = (0, eval)('(' + step + ')')(G, 2.4, 0.02, (G2, d) => { const L = d.find((e) => e.what === 'lossLook'); return { L: L ? { k: L.k, on: L.on, rot: L.rot } : null, show: G2.mode === 'show' && G2.TEACH.active ? G2.TEACH.active.id : null, again: G2.buttons().some((b) => b.id === 'again') || G2.mode === 'show', hand: d.some((e) => e.what === 'hand') }; });
      const flag = G.save.lossLook; G.skipShow(); G.teachTick(0.1);
      return { rows, flag };
    }, [STEP]);
    const lookRows = r.rows.map((x, k) => [k * 0.02, x]).filter(([, x]) => x.L && x.L.on), lastLook = lookRows.length ? lookRows[lookRows.length - 1][0] : -1;
    const firstShow = r.rows.findIndex((x) => x.show === 'M14'), tShow = firstShow * 0.02;
    const dipped = lookRows.some(([, x]) => x.L.rot > 0.25), lifted = lookRows.some(([, x]) => x.L.rot < 0);
    ok(lookRows.length >= 25 && lookRows.length <= 32 && dipped && lifted && r.flag === 1, 'R4 第一次输：宠物先再低一下头、再抬头看你（' + Math.round(lookRows.length * 20) + ' 毫秒，规格 600），存档记下「看过了」');
    ok(firstShow > 0 && tShow > lastLook, 'R4 先看一眼、再放救命壁画 M14：看一眼最后一帧 ' + lastLook.toFixed(2) + ' 秒，壁画第一帧 ' + (firstShow > 0 ? tShow.toFixed(2) : '没出') + ' 秒，不叠');
    ok(lookRows.every(([, x]) => x.again && !x.hand), 'R4 看的时候「再试一次」一直点得到（不拦操作），也没有手指指按钮（只看不指）');
    // 第二次输：不看；再一关第一次碰上「请帮手」那块（M15）也不看
    const r2 = await page.evaluate(([step]) => { const G = window.__game; G.demoLose(3); const a = (0, eval)('(' + step + ')')(G, 1.4, 0.05, (G2, d) => d.some((e) => e.what === 'lossLook')); return a.some(Boolean); }, [STEP]);
    ok(!r2, 'R4 第二次输：宠物不再看');
    await S6.setState(page, ['', S6.SAVE({ loss: { 11: 2 }, activePet: 'tongque', seen: { M14: 1 }, taught: { L19: { ok: 1 } } }), '(G) => { delete G.save.lossLook; G.mode = "map"; }'], 400);
    const r3b = await page.evaluate(([step]) => { const G = window.__game; G.demoLose(11); const rows = (0, eval)('(' + step + ')')(G, 2.4, 0.02, (G2, d) => ({ L: d.some((e) => e.what === 'lossLook' && e.on), show: G2.mode === 'show' && G2.TEACH.active ? G2.TEACH.active.id : null })); G.skipShow(); return rows; }, [STEP]);
    const l3 = r3b.map((x, k) => (x.L ? k : -1)).filter((k) => k >= 0), s3 = r3b.findIndex((x) => x.show === 'M15');
    ok(l3.length > 0 && s3 > Math.max(...l3), 'R4 第一次输就碰上「请帮手」（M15）：也是先看完一眼（到第 ' + (Math.max(...l3) * 20) + ' 毫秒）再放 M15（第 ' + (s3 * 20) + ' 毫秒），不叠');
    ok(!page.errs.length, 'R4 网页里没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
    await page.close();
  }
  // ================= R7 放映室 O09–O11 =================
  {
    const page = await S6.open(browser, 390, 844);
    await S6.setState(page, ['', S6.SAVE(), '(G) => { G.setPlaytest(true); G.mode = "settings"; G.openReels(); }'], 400);
    const res = await page.evaluate(() => { const G = window.__game, out = []; for (const id of ['O09', 'O10', 'O11']) { const e = G.reelCat().find((x) => x.id === id); if (!e) { out.push(id + ' 不在目录'); continue; } G.mode = 'reels'; G.T.flush(); const n0 = G.T.total(); G.reelPick(id); const m = G.mode; let n = 0, saw = { danFx: false, away: false, look: false }; G.setDrawLog(true); while (G.mode !== 'reels' && n++ < 900) { G.drawLog.length = 0; G.teachTick(0.05); if (G.danFx) saw.danFx = true; if (G.drawLog.some((x) => x.what === 'sil' && x.away > 0)) saw.away = true; if (G.drawLog.some((x) => x.what === 'lossLook' && x.on)) saw.look = true; } G.setDrawLog(false); G.T.flush(); const errs = G.T._all().slice(n0).filter((x) => x[1] === 'X'); const want = id === 'O09' ? saw.danFx : id === 'O10' ? saw.away : saw.look; out.push(id + ' ' + G.reelName(e) + (m !== 'reels' && G.mode === 'reels' && !errs.length && want ? ' 好' : ' 不对（' + m + '，' + errs.length + ' 个错，演到了 ' + want + '）')); } return out; });
    ok(res.every((x) => / 好$/.test(x)), 'R7 放映室局外多三段，点了都能放、演到要演的那一下、自己回到放映室：' + res.join('；'));
    ok(!page.errs.length, 'R7 网页里没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
    await page.close();
  }
  await browser.close();
  // 下面在模拟微信里开机（wx-env 会拿掉 performance 这些浏览器才有的东西，所以放在关浏览器以后）
  // ================= R2 老存档不补演 =================
  {
    const OLD = { ch1new: 1, econ: 2, petTutDone: true, tutorialDone: true, feedTaught: true, petStage: 12, pets: { tongque: { lv: 5, exp: 0 }, huli: { lv: 2, exp: 0 } }, petOrder: ['jinchique', 'huli'], activePet: 'huli', dan: 3, slots: {}, introSeen: { catch: true, pet: true, crawl: true, metal: true, rush: true, boss: true, dirt: true }, cutSeen: { chapter0: true, chapter1: true, clear0: true }, petSeen: { tongque: true, huli: true } }; // seg6_gate T620 的「0.9.25」样子
    const E = boot({ seed: 5, store: { luoshu_save_v1: JSON.stringify(OLD) } }); const { G, run } = E;
    const d = new Date(), td = G.EC.dayKey(d.getFullYear(), d.getMonth() + 1, d.getDate());
    const got = G.save.danShow;
    G.CUT.clear(); G.TEACH.clear(); G.resetMap(); G.mode = 'map'; let shown = false; for (let n = 0; n < 120; n++) { run(1); if (G.danFx) shown = true; }
    ok(got === td && !shown && !E.errs().length, 'R2 0.9.25 样子的老存档（没有「上次演亮丹」）开机：这一项记成今天（' + got + '），进章页不补演，不报错');
    E.restore();
  }
  // ================= R5 转发 =================
  {
    const calls = { menu: null, app: null, tl: null };
    const E = boot({ seed: 7, wx: { showShareMenu: (o) => { calls.menu = o; }, onShareAppMessage: (f) => { calls.app = f; }, onShareTimeline: (f) => { calls.tl = f; } } });
    const before = JSON.stringify(E.G.save), dan0 = E.G.save.dan;
    const a = calls.app ? calls.app() : null, t = calls.tl ? calls.tl() : null;
    E.run(5);
    const after = JSON.stringify(E.G.save), keysOk = (o) => !!o && Object.keys(o).every((k) => k === 'title' || k === 'imageUrl');
    const fileOk = (o) => !!o && fs.existsSync(path.join(root, o.imageUrl));
    ok(!!calls.menu && calls.menu.menus.includes('shareAppMessage') && calls.menu.menus.includes('shareTimeline'), 'R5 开机调了 wx.showShareMenu（转发给朋友 + 分享到朋友圈：' + (calls.menu ? calls.menu.menus.join('、') : '没调') + '）');
    ok(!!a && !!t && a.title === '爆爆小妖' && t.title === '爆爆小妖' && fileOk(a) && fileOk(t), 'R5 注册了 wx.onShareAppMessage、wx.onShareTimeline，返回标题「爆爆小妖」和包里的图（' + (a ? a.imageUrl : '-') + '、' + (t ? t.imageUrl : '-') + '）');
    ok(keysOk(a) && keysOk(t) && before === after && E.G.save.dan === dan0 && !E.errs().length, 'R5 返回的对象只有标题和图（' + (a ? Object.keys(a).join('、') : '-') + '）；分享前后存档一个字没变、丹没多（不发任何奖励）');
    E.restore();
    const E2 = boot({ seed: 8 }); E2.run(10);
    ok(!E2.errs().length && !!E2.G, 'R5 老版本微信（没有这三个接口）开机：不报错');
    E2.restore();
    const src = fs.readFileSync(path.join(root, 'js', 'platform.js'), 'utf8'), body = (src.match(/function enableShare[\s\S]*?\n}\n/) || [''])[0];
    ok(/if \(!isWx\) return false/.test(body) && !/save|dan|reward|award|gift/i.test(body.replace(/\/\/.*$/gm, '')), 'R5 平台层 enableShare：网页里没有 wx 直接返回；函数里不碰存档、丹、奖励（浏览器预览不报错由 R1–R4、R7 的「网页里没有报错」守着）');
    const sz = ['share/card.jpg', 'share/card_sq.jpg'].map((f) => fs.statSync(path.join(root, f)).size), tot = sz.reduce((x, y) => x + y, 0);
    ok(tot < 100 * 1024, 'R5 转发图两张一共 ' + (tot / 1024).toFixed(1) + ' KB（5:4 的卡片 500×400 + 朋友圈方图 300×300，压成 jpg，主包上限由 seg4_files T420 守着）');
  }
  // ================= R6 没有新增隐私接口 =================
  {
    const API = ['getUserInfo', 'getUserProfile', 'createUserInfoButton', 'getFriendCloudStorage', 'getGroupCloudStorage', 'getUserCloudStorage', 'setUserCloudStorage', 'getPotentialFriendList', 'createOpenDataContext', 'chooseImage', 'chooseMedia', 'previewImage', 'saveImageToPhotosAlbum', 'setClipboardData', 'getClipboardData', 'getLocation', 'chooseLocation', 'startLocationUpdate', 'onLocationChange', 'startGyroscope', 'onGyroscopeChange', 'startDeviceMotionListening', 'onDeviceMotionChange', 'startCompass', 'onCompassChange', 'startAccelerometer', 'onAccelerometerChange', 'authorize', 'getWeRunData', 'chooseAddress', 'getPhoneNumber', 'startRecord', 'getRecorderManager', 'createCamera'];
    const files = ['game.js'].concat(fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f));
    const count = (txt) => { const o = {}; API.forEach((n) => { const m = txt.match(new RegExp('\\b' + n + '\\b', 'g')); if (m) o[n] = m.length; }); return o; };
    const now = {}, old = {};
    files.forEach((f) => { const c = count(fs.readFileSync(path.join(root, f), 'utf8')); Object.keys(c).forEach((k) => { now[k] = (now[k] || 0) + c[k]; }); let o = ''; try { o = execFileSync('git', ['show', BASE_COMMIT + ':' + f], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch (e) { o = ''; } const c0 = count(o); Object.keys(c0).forEach((k) => { old[k] = (old[k] || 0) + c0[k]; }); });
    const more = Object.keys(now).filter((k) => now[k] > (old[k] || 0));
    ok(!more.length, 'R6 代码里的隐私接口（昵称头像、好友、相册、剪贴板、定位、陀螺仪等 ' + API.length + ' 个）和 0.9.26（' + BASE_COMMIT + '）比没有多' + (more.length ? '：多了 ' + more.map((k) => k + ' ' + (old[k] || 0) + '→' + now[k]).join('、') : '（原来就有的：' + (Object.keys(old).map((k) => k + ' ×' + old[k]).join('、') || '无') + '）'));
  }
  process.exit(done() ? 1 : 0);
})();
