// 段 4 第 8 步（细设计第三节第 5、10 项，第四节 T402、T407、T408）
// T407 消除从落点往两边碎：每格开始碎的时刻随离落点的距离递增；总长 ≤ 1000 毫秒；冲锋关 ≤ 600 毫秒
// T408 动画不卡手：消除动画放到一半时拖第二块放下，放得下；放块到落地声 ≤ 1 帧，到开始闪 ≤ 100 毫秒
// T402 没有红框：第 10 关让头目亮出要跳的地方，那 2×2 画了大脚印；它四条边取样，不是红色
const path = require('path');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
const url = 'file://' + path.join(__dirname, '..', 'preview.html');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
const SAVE = { petTutDone: true, tutorialDone: true, petStage: 20, introSeen: { catch: true, pet: true, crawl: true, metal: true, rush: true, moss: true, boss: true, baozhu: true, dirt: true, sticky: true, boss2: true }, pets: { tongque: { lv: 3, exp: 0 } }, petOrder: ['tongque'], activePet: 'tongque' };
(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(url); await page.waitForTimeout(300);
  const start = (li) => page.evaluate(([s, li]) => { const G = window.__game; G.setSave(JSON.parse(s)); G.newPetLevel(li); G.skipCuts(); G.CUT.clear(); G.mode = 'play'; G.setDrawLog(true); }, [JSON.stringify(SAVE), li]);
  const drag = async (m) => { await page.mouse.move(m.from.x, m.from.y); await page.mouse.down(); for (let k = 1; k <= 4; k++) await page.mouse.move(m.from.x + (m.to.x - m.from.x) * k / 4, m.from.y + (m.to.y - m.from.y) * k / 4); await page.mouse.up(); };
  // ---- T407 + T408：一排差一格，放一格消掉 ----
  for (const col of [4, 0]) {
    await start(13); await page.waitForTimeout(700);
    const m = await page.evaluate((col) => { const G = window.__game, g = G.g; for (let k = 0; k < 81; k++) { g.board[k] = 0; g.mon[k] = null; } for (let c = 0; c < 9; c++) if (c !== col) { g.board[36 + c] = 1; g.color[36 + c] = c % 5; } g.board[0] = 1; g.hand = [G.core.PIECES['1'], G.core.PIECES['1'], G.core.PIECES.sq2, null]; G.clearSoundLog(); G.drawLog.length = 0; return { from: G.slotCenter(0), to: G.fingerFor(g.hand[0], 4, col), to2: G.fingerFor(g.hand[1], 0, 1), from2: G.slotCenter(1) }; }, col);
    await drag(m);
    const snd = await page.evaluate(() => window.__game.soundLog());
    const sched = await page.evaluate((col) => { const G = window.__game, now = G.clock; return G.clearing.map((c) => ({ k: c.k, d: Math.abs((c.k % 9) - col), dt: c.t - now })); }, col);
    await page.waitForTimeout(150); // 动画放到一半：拖第二块放下
    const before = await page.evaluate(() => window.__game.g.moves);
    await drag({ from: m.from2, to: m.to2 }); await page.waitForTimeout(120);
    const after = await page.evaluate(() => window.__game.g.moves);
    await page.waitForTimeout(900);
    const fl = await page.evaluate(() => { const l = window.__game.drawLog, d = l.find((x) => x.what === 'drop'), f = l.find((x) => x.what === 'clearFlash'); return { drop: d && d.t, flash: f && f.t }; });
    const sorted = sched.slice().sort((a, b) => a.d - b.d), mono = sorted.every((x, i) => !i || x.dt >= sorted[i - 1].dt - 1e-6), total = Math.max(...sched.map((x) => x.dt)) + 0.26;
    ok(sched.length === 9 && mono && sched.filter((x) => x.d === 0)[0].dt < sched.filter((x) => x.d === Math.max(...sched.map((y) => y.d)))[0].dt, 'T407 落点在第 ' + (col + 1) + ' 格：每格开始碎的时刻随离落点的距离递增（最近 ' + Math.round(sorted[0].dt * 1000) + ' 毫秒、最远 ' + Math.round(sorted[8].dt * 1000) + ' 毫秒）');
    ok(total <= 1.0 + 1e-6 && total >= 0.7, 'T407 一排总长 ' + Math.round(total * 1000) + ' 毫秒（≤ 1000；中间放 770、边上放 950 左右）');
    ok(snd.includes('place'), 'T408 放块到落地声 ≤ 1 帧（松手那一下就响了）');
    ok(fl.drop !== undefined && fl.flash !== undefined && fl.flash - fl.drop <= 117, 'T408 放块到开始闪 ' + (fl.flash - fl.drop) + ' 毫秒（≤ 100 + 一帧）');
    ok(after === before + 1, 'T408 消除动画放到一半时拖第二块放下：放得下（手数 ' + before + ' → ' + after + '）');
  }
  // ---- T411 画面：正好填满 → 描一圈 +「叮」 ----
  await start(13); await page.waitForTimeout(700);
  const sn = await page.evaluate(() => { const G = window.__game, g = G.g; for (let k = 0; k < 81; k++) { g.board[k] = 0; g.mon[k] = null; } for (let c = 3; c <= 5; c++) { g.board[27 + c] = 1; g.board[45 + c] = 1; } g.board[38] = 1; g.board[42] = 1; g.hand[0] = G.core.PIECES['3h']; G.clearSoundLog(); G.drawLog.length = 0; return { from: G.slotCenter(0), to: G.fingerFor(g.hand[0], 4, 3) }; });
  await drag(sn); await page.waitForTimeout(500);
  const pr = await page.evaluate(() => ({ ding: window.__game.soundLog().includes('ding'), praise: window.__game.drawLog.some((x) => x.what === 'praise') }));
  ok(pr.ding && pr.praise, 'T411 正好填满：描了一圈、放了「叮」');
  // ---- 冲锋关 ≤ 600 毫秒 ----
  await start(6); await page.waitForTimeout(1500);
  const mv = await page.evaluate(() => { const G = window.__game, g = G.g; for (let i = 0; i < 3; i++) { const at = g.hand[i] && g.rushGap[i]; if (at && g.rushOK(i, at.r, at.c)) return { from: G.slotCenter(i), to: G.fingerFor(g.hand[i], at.r, at.c) }; } return null; });
  await drag(mv);
  const rs = await page.evaluate(() => { const G = window.__game, now = G.clock; return G.clearing.filter((c) => c.sp && c.sp < 1).map((c) => c.t - now + 0.26 * c.sp); });
  await page.waitForTimeout(400); const rushPraise = await page.evaluate(() => window.__game.drawLog.some((x) => x.what === 'praise'));
  ok(!rushPraise, 'T411 冲锋关不夸');
  ok(rs.length && Math.max(...rs) <= 0.6 + 1e-6, 'T407 冲锋关一块消掉的时间表乘 0.6：最长 ' + Math.round(Math.max(...rs) * 1000) + ' 毫秒（≤ 600）');
  // ---- T402：头目亮出要跳的地方 ----
  await start(9); await page.waitForTimeout(1600);
  const tl = await page.evaluate(() => { const G = window.__game, g = G.g; const b0 = g.bigCells[0]; const tl = b0 % 9 < 6 ? b0 + 3 : b0 - 3; g.boss.jumpTo = tl; g.boss.planMove = g.moves; G.drawLog.length = 0; return tl; });
  await page.waitForTimeout(300);
  const geo = await page.evaluate((tl) => { const G = window.__game, L = G.L, l = G.drawLog, foot = l.filter((x) => x.what === 'foot' && x.w > L.cell * 1.5), x0 = L.bx + (tl % 9) * L.cell, y0 = L.by + Math.floor(tl / 9) * L.cell; return { foot: foot.length, cx: foot[0] && foot[0].x + foot[0].w / 2, want: x0 + L.cell, x0, y0, s: L.cell * 2 }; }, tl);
  const shot = (await page.screenshot({ clip: { x: geo.x0 - 2, y: geo.y0 - 2, width: geo.s + 4, height: geo.s + 4 } })).toString('base64'); // 画布读不了像素（读过图片），拿截图来取样
  const r402 = Object.assign(geo, await page.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const c2 = c.getContext('2d'); c2.drawImage(img, 0, 0); let red = 0, n = 0; const W = img.width, H = img.height; for (let t = 0; t <= 1; t += 0.05) for (const [px, py] of [[W * t, 6], [W * t, H - 6], [6, H * t], [W - 6, H * t]]) { const d = c2.getImageData(Math.min(W - 1, Math.round(px)), Math.min(H - 1, Math.round(py)), 1, 1).data; n++; if (d[0] > 150 && d[1] < 90 && d[2] < 100) red++; } return { red, n }; }, shot));
  ok(r402.foot > 0 && Math.abs(r402.cx - r402.want) < 2, 'T402② 第 10 关头目要跳的那 2×2 上画了大脚印（不是红框）');
  ok(r402.red === 0, 'T402③ 那 2×2 四条边取样 ' + r402.n + ' 点，没有红色（红的 ' + r402.red + ' 点）');
  ok(!errs.length, '没有报错' + (errs.length ? '：' + errs.slice(0, 2).join(' | ') : ''));
  console.log(pass + ' 项通过，' + fail + ' 项没过');
  await browser.close(); process.exit(fail ? 1 : 0);
})();
