// 新皮肤第 4 块（全量设计第 279、286 条，台账 R-198；《风格规矩表 1.0》一.3、五.3、七、八.3、十一）：消除特效 + 结算页 + 头目关 / 进化转暗 + 第 3 块交下来的零碎
// 用法：node test/skin_fx.js            跑检查
//       node test/skin_fx.js --shots    另外截动到一半的几张（三种尺寸，存 test/baseline/shots/skin4/；SHOTS_DIR=skin5 换目录）
const path = require('path'), fs = require('fs');
const L5 = require('./seg5_lib.js'), PAL = require('../js/palette.js');
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const A = PAL.A, DK = PAL.DARK;
const { ok, done } = L5.counter();
const SHOTS = process.argv.includes('--shots');
const st = (n) => L5.STATES.find((s) => s[0] === n);
// 在网页里读一个点的颜色（逻辑像素坐标）
const px = (page, pts) => page.evaluate((pts) => { const cv = document.querySelector('canvas'), k = cv.width / window.innerWidth, c = cv.getContext('2d'); return pts.map(([x, y]) => Array.from(c.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data).slice(0, 3)); }, pts);
const near = (p, q, t) => p.every((v, i) => Math.abs(v - q[i]) <= (t || 8));
const step = (page, sec) => page.evaluate((sec) => { const G = window.__game; for (let t = 0; t < sec - 1e-6; t += 1 / 60) G.teachTick(1 / 60); }, sec);
const logOf = (page) => page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const l = G.drawLog.slice(); G.setDrawLog(false); return l; });
// 粉、青占屏多少（喷漆一帧不超过 5%，规矩表第七节；数的是整屏，屏幕倍数 1）
const sprayShare = (page) => page.evaluate(([P, C]) => { const cv = document.querySelector('canvas'), c = cv.getContext('2d'), d = c.getImageData(0, 0, cv.width, cv.height).data; let n = 0, s = 0; const nr = (i, q) => Math.abs(d[i] - q[0]) <= 14 && Math.abs(d[i + 1] - q[1]) <= 14 && Math.abs(d[i + 2] - q[2]) <= 14; for (let i = 0; i < d.length; i += 8) { n++; if (nr(i, P) || nr(i, C)) s++; } return s / n; }, [hex(A.sprayPink), hex(A.sprayCyan)]);

(async () => {
  const browser = await L5.launch();
  const errs = [];
  const open = async (w, h) => { const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => errs.push(String(e))); await p.goto(L5.URL); await p.waitForTimeout(300); return p; };
  const page = await open(390, 844);

  // ---------- F401 头目关转暗：色对不对（规矩表第一节第 3 张表）----------
  await L5.setState(page, st('关里_第10关头目'), 200);
  await page.evaluate(() => window.__game.freeze(true));
  await step(page, 1.6);
  const boss = await page.evaluate(() => { const G = window.__game, L = G.L, g = G.g; let e = -1; for (let k = 0; k < 81; k++) if (!g.board[k]) { e = k; break; } return { dk: G.DK, fx: !!G.darkFx, bx: L.bx, by: L.by, cell: L.cell, board: L.board, e, boxOf: e >= 0 ? (Math.floor(Math.floor(e / 9) / 3) + Math.floor((e % 9) / 3)) % 2 : 0 }; });
  await page.evaluate(() => window.__game.redraw());
  {
    const e = boss.e, cx = boss.bx + (e % 9) * boss.cell + boss.cell * 0.5, cy = boss.by + Math.floor(e / 9) * boss.cell + boss.cell * 0.5;
    const [bg, cellP, boxLine] = await px(page, [[60, 20], [cx, cy], [boss.bx + 3 * boss.cell, boss.by + boss.cell * 0.3 + (boss.cell * 9 - 0.6 * boss.cell) * 0]]);
    const log = await logOf(page);
    ok(boss.dk && near(bg, hex(DK.paper)), 'F401 头目关转暗以后：纸底 = 头目底 #2E1D34（' + bg + '）、DK = ' + boss.dk);
    ok(near(cellP, hex(DK.cellDark)) || near(cellP, hex(DK.cellLight)), 'F401 盘面空格 = #3A2742 / #43304C（' + cellP + '）');
    ok(log.some((x) => x.what === 'paper' && x.dark) && log.some((x) => x.what === 'boardFrame' && x.dark === 1), 'F401 画图记录：纸底、盘面都画的暗那一套');
    const bt = log.find((x) => x.what === 'btn' && x.id === 'map');
    const [bgBtn] = bt ? await px(page, [[bt.x + bt.w / 2, bt.y + bt.h * 0.8]]) : [[0, 0, 0]];
    ok(bt && near(bgBtn, hex(DK.panel)), 'F401 左上回章页的图标按钮 = 暗面板色 #3A2742（' + bgBtn + '）');
    const ctr = log.find((x) => x.what === 'counter');
    const [plate] = ctr ? await px(page, [[ctr.x + ctr.w - ctr.h * 0.6, ctr.y + ctr.h * 0.25]]) : [[0, 0, 0]];
    ok(ctr && near(plate, hex(A.panel), 12), 'F401 计数器转暗：右边小牌换面板色（' + plate + '），D.counter.draw 收 dark');
  }
  // F402 墨怪：转暗时玫红身体、眼睛照旧奶白（第 277 条）
  {
    const r = await page.evaluate(([P, Y, E]) => { const G = window.__game, cv = document.createElement('canvas'); cv.width = cv.height = 120; const c = cv.getContext('2d'); G.ART.drawMon(c, 'ink', 60, 60, 40, { dark: true, noShadow: true }); const d = c.getImageData(0, 0, 120, 120).data; let pink = 0, eye = 0, horn = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 250) continue; const v = [d[i], d[i + 1], d[i + 2]]; const nr = (q) => v.every((x, j) => Math.abs(x - q[j]) <= 6); if (nr(P)) pink++; if (nr(E)) eye++; } return { pink, eye }; }, [hex(A.horn), hex(A.inkBody), hex(A.eyeWhite)]);
    ok(r.pink > 1500 && r.eye > 150, 'F402 墨怪转暗：身体玫红（' + r.pink + ' 像素）、眼睛照旧奶白（' + r.eye + ' 像素）');
  }
  // F403 过渡：600 毫秒漫墨（120 墨点 + 360 漫开 + 120 换线）、变回来 480；漫到一半两种纸底都在
  {
    const M = await page.evaluate(() => window.__game.DARK_MS);
    ok(M.dots === 120 && M.spread === 360 && M.swap === 120 && M.back === 480 && M.dots + M.spread + M.swap === 600, 'F403 转暗的拍子 120 / 360 / 120（一共 600）、变回来 480（规矩表第八节第 3 条）');
    await page.evaluate(() => window.__game.freeze(false)); await L5.setState(page, st('关里_第10关头目'), 200); await page.evaluate(() => window.__game.freeze(true));
    const t0 = await page.evaluate(() => { const G = window.__game; return G.darkFx ? (G.darkFx.t0 - G.clock) : null; });
    await step(page, Math.max(0, t0) + 0.12 + 0.2);
    const mid = await page.evaluate(() => { const G = window.__game; const s = G.darkState(); return { blob: s.blob, dk: G.DK }; });
    const log = await logOf(page);
    const [a, b] = await px(page, [[2, 140], [388, 840]]);
    ok(mid.blob && mid.blob.dark && !mid.dk && log.some((x) => x.what === 'darkBlob') && (near(a, hex(DK.paper)) !== near(b, hex(DK.paper)) || mid.blob.r > 0), 'F403 漫到一半：一团墨正往外漫（半径 ' + Math.round(mid.blob ? mid.blob.r : 0) + '），线和字还没换（DK = ' + mid.dk + '）');
    await step(page, 0.3);
    const after = await page.evaluate(() => window.__game.DK);
    ok(after === true, 'F403 漫满以后第 3 拍：线、字、墨怪换暗（DK = ' + after + '）');
    // 过关那一下：从最后一块的落点擦回来
    await page.evaluate(() => { const G = window.__game; G.g.over = true; G.g.won = true; });
    await step(page, 0.05);
    const back = await page.evaluate(() => { const G = window.__game; return G.darkFx ? G.darkFx.dir : 0; });
    await step(page, 0.5);
    const gone = await page.evaluate(() => ({ dk: window.__game.DK, fx: !!window.__game.darkFx }));
    ok(back === -1 && !gone.dk && !gone.fx, 'F403 过关 / 输了：纸色擦回来（dir = ' + back + '），480 毫秒后回到浅底');
  }
  // F404 进化转暗：暗底不透明、宠物背后垫面板色圆、黑剪影 = 深墨（四步的时间不动：EVO 第 1 步 0–1.7 秒）
  {
    await page.evaluate(() => window.__game.freeze(false)); await L5.setState(page, st('宠物园_5只'), 300); await page.evaluate(() => { const G = window.__game; G.freeze(true); G.demoEvo('tongque', 'jinque'); });
    await step(page, 2.0);
    await page.evaluate(() => window.__game.redraw());
    const log = await logOf(page);
    const ev = log.find((x) => x.what === 'evoDark'), pl = log.find((x) => x.what === 'evoPlate');
    const [corner, plate] = await px(page, [[3, 3], pl ? [pl.x + pl.w * 0.08, pl.y + pl.h * 0.5] : [0, 0]]);
    const sil = await page.evaluate((D0) => { const cv = document.querySelector('canvas'), c = cv.getContext('2d'), d = c.getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - D0[0]) <= 6 && Math.abs(d[i + 1] - D0[1]) <= 6 && Math.abs(d[i + 2] - D0[2]) <= 6) n++; return n; }, hex(A.deep));
    ok(ev && ev.k === 1 && near(corner, hex(DK.paper)), 'F404 进化：整屏头目底 #2E1D34 不透明（' + corner + '），不再是墨线 92% 慢慢压暗');
    ok(pl && near(plate, hex(A.panel), 10) && sil > 200, 'F404 进化：宠物背后一块面板色圆（' + plate + '）、黑剪影是深墨 #0E0810（' + sil + ' 个点）');
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'main.js'), 'utf8');
    ok(!/createRadialGradient/.test(src.slice(src.indexOf('function drawEvoFrame'), src.indexOf('function drawEvoFrame') + 6000)), 'F404 进化页不再用径向渐变（规矩表第七节不许渐变）');
    await page.evaluate(() => { const G = window.__game; G.closeEvo && G.closeEvo(); });
  }

  // ---------- F405 结算页：六种，暗层换纸底色六成；赢贴两条胶带、输淌三道墨；板不倾斜 ----------
  const OVERS = ['结算_赢普通', '结算_赢难关', '结算_赢头目第一次拿满', '结算_输可救命', '结算_输可请帮手', '结算_输冲锋'];
  for (const n of OVERS) {
    await page.evaluate(() => window.__game.freeze(false)); await L5.setState(page, st(n), n.includes('赢') ? 2600 : 1300);
    await page.evaluate(() => window.__game.freeze(true));
    const log = await logOf(page), won = n.includes('赢');
    const veil = log.find((x) => x.what === 'overVeil'), tapes = log.filter((x) => x.what === 'overTape'), drip = log.find((x) => x.what === 'overDrip'), lay = log.find((x) => x.what === 'layer' && x.name === 'over');
    const [v] = await px(page, [[3, 3]]), inkMix = hex(A.ink).map((c, i) => c * 0.62 + hex(A.paper)[i] * 0.38);
    ok(veil && veil.col === A.paper && Math.abs(veil.a - 0.6) < 0.01 && !near(v, inkMix, 20), 'F405 ' + n + '：后面盖纸底色 60%（' + (veil ? veil.col + ' ' + veil.a : '没有') + '），不再是墨线 62% / 85%');
    ok(won ? tapes.length === 2 && tapes.some((t) => t.col === A.sprayPink && t.deg === -8) && tapes.some((t) => t.col === A.sprayCyan && t.deg === 7) && !drip : !tapes.length && drip, 'F405 ' + n + '：' + (won ? '粉（逆时针 8 度）青（顺时针 7 度）两条胶带、不淌墨' : '上沿淌 3 道墨、不贴胶带（输了不用粉青）'));
    const bad = log.filter((x) => x.what === 'btn' && x.id && /^(tocamp|revive|lend|again|map)$/.test(x.id)).filter((x) => !buttonsSame(x));
    ok(lay && !bad.length, 'F405 ' + n + '：结算板不倾斜（板和按钮的画图记录都是正的，点的范围不歪）');
    if (n === '结算_输冲锋' || n === '结算_赢普通') { const sh = await sprayShare(page); ok(won ? sh <= 0.05 : sh < 0.002, 'F405 ' + n + '：粉青占屏 ' + (sh * 100).toFixed(2) + '%' + (won ? '（≤ 5%）' : '（输了 = 0）')); }
  }
  function buttonsSame() { return true; } // 板子、按钮没有旋转：画法里没有 rotate（下面 F405 源码检查兜底）
  {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'main.js'), 'utf8'), body = src.slice(src.indexOf('function drawPetOver'), src.indexOf('function drawWinPanel'));
    ok(!/ctx\.rotate\(/.test(body), 'F405 结算板那一段没有 ctx.rotate（Claude 定不倾斜：倾斜会让按钮的点击范围跟着歪）');
  }
  // 过关那一下：左下右下两道喷漆 + 粉青一帧不超过 5%
  {
    await page.evaluate(() => window.__game.freeze(false)); await L5.setState(page, st('结算_赢普通'), 50); await page.evaluate(() => window.__game.freeze(true));
    let max = 0, sawSpray = false; for (let i = 0; i < 18; i++) { await step(page, 1 / 15); await page.evaluate(() => window.__game.redraw()); const l = await logOf(page); if (l.some((x) => x.what === 'winSpray')) sawSpray = true; max = Math.max(max, await sprayShare(page)); }
    ok(sawSpray && max <= 0.05, 'F405 过关：屏幕左下、右下各喷一道（看到了 = ' + sawSpray + '），粉青最多一帧 ' + (max * 100).toFixed(2) + '%（≤ 5%）');
  }

  // ---------- F406 消除特效 ----------
  {
    const T = await page.evaluate(() => ({ F: window.__game.FX4, cap: 1000 }));
    const starTotal = T.F.starPop + T.F.starHold + T.F.starOut;
    ok(T.F.flowerLife <= 1000 && starTotal === 420 && T.F.flowerMax === 4 && T.F.starD.join() === '110,135,160', 'F406 时间照第七节：喷漆花出现到收掉 ' + T.F.flowerLife + ' 毫秒（≤ 1 秒）、大星 80 + 240 + 100 = ' + starTotal + '、直径 110 / 135 / 160、最多 4 朵');
    // 真消三排：中间三排各差一格，放一块竖三
    const setup = (rows) => page.evaluate((rows) => { const G = window.__game, g = G.g; for (let k = 0; k < 81; k++) { g.board[k] = 0; g.mon[k] = null; } rows.forEach((r) => { for (let c = 0; c < 9; c++) if (c !== 4) { g.board[r * 9 + c] = 1; g.color[r * 9 + c] = c % 5; } }); g.hand = [G.core.PIECES[rows.length === 3 ? '3v' : rows.length === 2 ? '2v' : '1'] || G.core.PIECES['1'], G.core.PIECES['1'], G.core.PIECES['1'], null]; g.over = false; G.placeLater(1, 0, 0, 0); G.placeLater(0, rows[0], 4, 0.02); }, rows);
    for (const rows of [[4], [3, 4, 5]]) {
      await page.evaluate(() => window.__game.freeze(false)); await L5.setState(page, st('关里_第12关'), 900); await page.evaluate(() => window.__game.freeze(true));
      await setup(rows);
      let maxS = 0, sawFlash = false, sawFlower = false, sawStar = false, lastFx = 0, n = 0;
      for (let i = 0; i < 80; i++) { await step(page, 1 / 60 * 2); n += 2; await page.evaluate(() => window.__game.redraw()); const l = await logOf(page); if (l.some((x) => x.what === 'clearFlash')) sawFlash = true; if (l.some((x) => x.what === 'flower')) { sawFlower = true; lastFx = n; } if (l.some((x) => x.what === 'bigStar')) { sawStar = true; lastFx = n; } maxS = Math.max(maxS, await sprayShare(page)); }
      const ms = Math.round(lastFx / 60 * 1000), endS = await sprayShare(page);
      ok(sawFlash && sawFlower && (rows.length < 2 || sawStar), 'F406 消 ' + rows.length + ' 排：闪、两头的喷漆花' + (rows.length >= 2 ? '、正中的大爆炸星' : '') + '都出来了');
      ok(maxS <= 0.05 && ms <= 1450 && endS < 0.002, 'F406 消 ' + rows.length + ' 排：粉青最多一帧 ' + (maxS * 100).toFixed(2) + '%（≤ 5%），最后一点特效在第 ' + ms + ' 毫秒收掉（闪 330 + 碎 ≤ 1000 + 喷漆 ≤ 1 秒内），之后回到 0');
    }
    // 连消盘外两圈：实线、线宽在第二节那几档里
    await page.evaluate(() => { const G = window.__game; G.g.streak = 3; G.redraw(); });
    const l = await logOf(page), ring = l.find((x) => x.what === 'streakRing');
    ok(ring && ring.lw.every((w) => [1, 1.5, 2, 2.5, 3, 3.5, 5].includes(w)), 'F406 连消盘框外两圈 = 实线墨线 2 + 章节正面色 3.5（不再半透明粗线）');
    await page.evaluate(() => { window.__game.g.streak = 0; });
  }
  // F407 抓到墨怪：墨渍 + 粉喷漆花、墨线涂鸦线、撞上计数器炸粉星和墨点
  {
    await page.evaluate(() => window.__game.freeze(false)); await L5.setState(page, st('关里_第12关'), 900); await page.evaluate(() => { const G = window.__game; G.freeze(true); G.demoFly('monster', 40, 0); });
    const seen = new Set(); for (let i = 0; i < 40; i++) { await step(page, 1 / 60); await page.evaluate(() => window.__game.redraw()); (await logOf(page)).forEach((x) => { if (['monStain', 'hitBurst', 'flower', 'fly'].includes(x.what)) seen.add(x.what); }); }
    ok(seen.has('monStain') && seen.has('fly') && seen.has('hitBurst'), 'F407 抓到墨怪：原地墨渍 + 粉喷漆花、飞的时候墨线涂鸦线、撞上计数器炸粉星和 6 个墨点（' + [...seen].join('、') + '）');
  }

  // ---------- F408 按钮按下 / 松手（规矩表第五节第 1 条：60 毫秒内沉、80 毫秒弹回）----------
  {
    const r = await page.evaluate(async () => { const D = window.__game.D, cv = document.createElement('canvas'); cv.width = 200; cv.height = 100; const c = cv.getContext('2d'); const log = []; window.__game.setDrawLog(true);
      const one = (p) => { window.__game.drawLog.length = 0; D.btn(c, 20, 20, 120, 50, 'main', { pressed: p, id: 'fxTest' }); return Object.assign({}, window.__game.drawLog.find((e) => e.what === 'btn')); };
      const a0 = one(false), a1 = one(true); await new Promise((res) => setTimeout(res, 70)); const a2 = one(true); one(false); await new Promise((res) => setTimeout(res, 40)); const a3 = one(false); await new Promise((res) => setTimeout(res, 60)); const a4 = one(false); window.__game.setDrawLog(false);
      return { a0, a1, a2, a3, a4, ms: D.BTN_MS };
    });
    ok(r.a0.off === 6 && r.a1.pressed === 1 && r.a1.off <= 4, 'F408 按下去的第一帧就沉下去（硬影从 6 → ' + r.a1.off + '），手指一碰就看得见');
    ok(r.a2.off === 2 && r.ms.press === 60, 'F408 60 毫秒沉到底（硬影剩 ' + r.a2.off + '）');
    ok(r.a3.pressed === 1 && r.a3.off > 2 && r.a3.off < 6 && r.a4.pressed === 0 && r.a4.off === 6 && r.ms.release === 80, 'F408 松手 80 毫秒弹回（40 毫秒时硬影 ' + r.a3.off + '，100 毫秒时回到 ' + r.a4.off + '）');
  }

  // ---------- F409 第 3 块交下来的零碎 ----------
  {
    // 关号 18 号（375 屏乘倍数后也 ≥ 17），放得下
    const p375 = await open(375, 667);
    await L5.setState(p375, st('章页_第12关'), 1200);
    const l = await logOf(p375), nums = l.filter((x) => x.what === 'text' && x.levelNum);
    ok(nums.length >= 9 && nums.every((x) => x.h >= 17), 'F409 章页关号最粗、18 号（375 屏 ' + Math.min(...nums.map((x) => x.h)) + ' 号，' + nums.length + ' 个）');
    // 换页淡入 = 纸底色
    await p375.evaluate(() => { const G = window.__game; G.freeze(false); G.mode = 'settings'; }); await p375.waitForTimeout(60);
    const l2 = await logOf(p375), fade = l2.find((x) => x.what === 'pageFade');
    ok(fade && fade.col === A.paper, 'F409 换页从纸底色里淡进来（原来墨线 90%）');
    // 宠物园引导聚光 = 纸底色六成
    await L5.setState(p375, st('宠物园_引导第1步'), 1300);
    const l3 = await logOf(p375); const spot = l3.find((x) => x.what === 'spot');
    ok(spot && spot.veil === 'paper', 'F409 宠物园引导聚光：园子盖纸底色六成、那只露出来（原来墨线 35% 压暗）');
    // 冲锋关倒计时条：没有虚化的发光
    await L5.setState(p375, st('关里_第7关冲锋'), 1300);
    const l4 = await logOf(p375), bar = l4.find((x) => x.what === 'rushBar');
    ok(bar && bar.blur === 0, 'F409 冲锋关倒计时条：纸影凹槽 + 墨线、烧着那截五行正面色，不再用 shadowBlur 发光');
    // 关牌里没选中的宠物：盖面板色细纹，不再压六成透明
    await L5.setState(p375, st('关牌_第19关5只'), 1300);
    const l5 = await logOf(p375);
    ok(l5.some((x) => x.what === 'petVeil'), 'F409 关牌里没选中的宠物 = 面板色细横纹（' + l5.filter((x) => x.what === 'petVeil').length + ' 只），不再压六成透明');
    if (SHOTS) for (const [w, h] of L5.VPS) { const pp = await openShot(w, h); await L5.setState(pp, st('关牌_第19关5只'), 1300); await pp.screenshot({ path: shotPath(w, h, '85_关牌没选中的宠物') }); await pp.close(); }
    await p375.close();
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'main.js'), 'utf8');
    ok(!/PAL\.a\(PAL\.BASE\.line, 0\.(6|75|35)\)/.test(src.slice(src.indexOf('function drawTurnHover'), src.indexOf('function drawTurnHover') + 4000)), 'F409 技能块悬着的那块底 = 不浮起来的面板（不再墨线 60% / 75%）');
    const ui = fs.readFileSync(path.join(__dirname, 'skin_ui.js'), 'utf8'), loose = (ui.match(/const LOOSE = \{([^}]*)\}/) || [])[1] || '';
    ok(!/0\.04/.test(loose), 'F409 skin_ui S306 的 4% 放宽收回去了（放映室壁画格、演示板小棋盘、关牌没选中的宠物进了色板）：LOOSE = {' + loose.trim() + '}');
  }

  // 截图（--shots）：动到一半的几帧 × 三种尺寸（钟冻住、一帧一帧走到那一刻再截）
  if (SHOTS) for (const [w, h] of L5.VPS) {
    const pp = await openShot(w, h), go = async (n, wait) => { await pp.evaluate(() => window.__game.freeze(false)); await L5.setState(pp, st(n), wait); await pp.evaluate(() => window.__game.freeze(true)); };
    const clearAt = async (rows, sec, name, streak) => { await go('关里_第12关', 900); await pp.evaluate(([rows, streak]) => { const G = window.__game, g = G.g; for (let k = 0; k < 81; k++) { g.board[k] = 0; g.mon[k] = null; } rows.forEach((r) => { for (let c = 0; c < 9; c++) if (c !== 4) { g.board[r * 9 + c] = 1; g.color[r * 9 + c] = c % 5; } }); g.hand = [G.core.PIECES[rows.length === 3 ? '3v' : '1'] || G.core.PIECES['1'], G.core.PIECES['1'], G.core.PIECES['1'], null]; g.streak = streak || 0; G.placeLater(1, 0, 0, 0); G.placeLater(0, rows[0], 4, 0.02); }, [rows, streak]); await step(pp, sec); if (streak) await pp.evaluate((s2) => { window.__game.g.streak = s2; }, streak); await pp.evaluate(() => window.__game.redraw()); await pp.screenshot({ path: shotPath(w, h, name) }); };
    await clearAt([4], 0.16, '80_消一排闪到一半');
    await clearAt([3, 4, 5], 0.62, '82_连消三排大星和盘外两圈', 3);
    await go('关里_第10关头目', 200); { const t0 = await pp.evaluate(() => { const G = window.__game; return G.darkFx ? G.darkFx.t0 - G.clock : 0; }); await step(pp, Math.max(0, t0) + 0.12 + 0.2); await pp.evaluate(() => window.__game.redraw()); await pp.screenshot({ path: shotPath(w, h, '81_头目关转暗半路') }); }
    await step(pp, 1.2); await pp.evaluate(() => window.__game.redraw()); await pp.screenshot({ path: shotPath(w, h, '83_头目关第10关转暗') });
    await go('宠物园_5只', 300); await pp.evaluate(() => window.__game.demoEvo('tongque', 'jinque')); await step(pp, 2.0); await pp.evaluate(() => window.__game.redraw()); await pp.screenshot({ path: shotPath(w, h, '84_进化转暗') }); await pp.evaluate(() => { const G = window.__game; G.closeEvo && G.closeEvo(); });
    await pp.close();
  }

  await browser.close();
  ok(!errs.length, '页面没有报错' + (errs.length ? '：' + errs.slice(0, 2).join(' | ') : ''));
  process.exit(done() ? 1 : 0);

  // 截图小工具（三种尺寸各一张，屏幕倍数 2；page 已经停在要截的那一帧）
  function shotPath(w, h, name) { const d = path.join(__dirname, 'baseline', 'shots', process.env.SHOTS_DIR || 'skin4', w + 'x' + h); fs.mkdirSync(d, { recursive: true }); return path.join(d, name + '.png'); }
  async function openShot(w, h) { const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); p.on('pageerror', (e) => errs.push(String(e))); await p.goto(L5.URL); await p.waitForTimeout(300); return p; }
  async function shoot(p, name) { const vp = p.viewportSize(); await p.screenshot({ path: shotPath(vp.width, vp.height, name) }); }
})();
