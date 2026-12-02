// 新皮肤 收尾块（全量设计第 289 条，台账 R-198；《风格规矩表 1.0》七、十一）：放映画面 + 消除特效动到一半 + 冲锋关鼓点 + 广告页，每一帧数「色板以外」占多少
// 数法 = 总复查 /tmp/skinchk/measure.js（= skin_ui S306「成片才算」）：屏幕倍数 2，每 3 个像素取一个，离色板每个色都超过 10 的算色板以外，
// 上下左右隔 2 个像素也都是色板以外才算（线的抗锯齿边不算，半透明叠出来的成片新颜色照样算）。整张图都数（有暗层的页把暗层后面那片也算进去）。
// 用法：node test/skin_clean.js            跑检查（390×844，四组：reel 放映 / fx 消除特效 / rush 冲锋关 / ad 广告页）
//       node test/skin_clean.js --report   只打每一帧的数，不判过没过（量「改之前」用）
//       node test/skin_clean.js --shots    另外截三种尺寸：出场几拍、主线几拍、冲锋关第 7 关鼓点那一下、广告页（存 test/baseline/shots/skin_clean/）
const path = require('path'), fs = require('fs');
const L5 = require('./seg5_lib.js'), PAL = require('../js/palette.js');
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const KNOWN = [...new Set(PAL.SWATCH.concat(PAL.DERIVED))].map(hex);
const { ok, done } = L5.counter();
const REPORT = process.argv.includes('--report'), SHOTS = process.argv.includes('--shots');
const LIMIT = 0.02; // 规矩表十一第 1 项：每张不超过 2%
const st = (n) => L5.STATES.find((s) => s[0] === n);
const step = (page, sec) => page.evaluate((sec) => { const G = window.__game; for (let t = 0; t < sec - 1e-6; t += 1 / 60) G.teachTick(1 / 60); }, sec);
// rect（逻辑像素）：只数这一块。有暗层的页（关牌、结算、壁画卡、广告页）照 skin_ui S306 只数前面那块卡（暗层是规矩表第五节定的纸底六成，后面那片叠色不算）
const offShare = (page, rect) => page.evaluate(([KNOWN, rect]) => {
  const cv = document.querySelector('canvas'), k = cv.width / window.innerWidth, R = rect ? [Math.max(0, Math.round(rect.x * k)), Math.max(0, Math.round(rect.y * k)), Math.round(rect.w * k), Math.round(rect.h * k)] : [0, 0, cv.width, cv.height];
  R[2] = Math.min(R[2], cv.width - R[0]); R[3] = Math.min(R[3], cv.height - R[1]);
  const d = cv.getContext('2d').getImageData(R[0], R[1], R[2], R[3]).data, W4 = R[2] * 4;
  const near = (i, q) => Math.abs(d[i] - q[0]) <= 10 && Math.abs(d[i + 1] - q[1]) <= 10 && Math.abs(d[i + 2] - q[2]) <= 10;
  const offAt = (j) => j < 0 || j >= d.length || !KNOWN.some((q) => near(j, q));
  let n = 0, off = 0;
  for (let i = 0; i < d.length; i += 12) { n++; if (offAt(i) && offAt(i - 8) && offAt(i + 8) && offAt(i - W4 * 2) && offAt(i + W4 * 2)) off++; }
  return off / n;
}, [KNOWN, rect || null]);
// 前面那块卡：画图记录里最大的浮起来的板（slab kind float）；广告页没有卡 = 小电视的机身那一块
const frontRect = (page) => page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const l = G.drawLog.slice(); G.setDrawLog(false);
  const tv = l.find((x) => x.what === 'adTv'); if (tv) { const r = tv.w / 2, cx = tv.x + r, cy = tv.y + r; return { x: cx - 0.4 * r, y: cy - 0.27 * r, w: 0.8 * r, h: 0.54 * r }; }
  const f = l.filter((x) => x.what === 'slab' && x.kind === 'float').sort((a, b) => b.w * b.h - a.w * a.h)[0]; return f ? { x: f.x, y: f.y, w: f.w, h: f.h } : null; });
// 放映：开一段、停在第 ms 毫秒
const reel = (pre, ms) => '(G) => { G.TEACH.clear(); G.closeEvo(); ' + pre + ' const a = G.TEACH.active; if (a) { a.r.seek(' + ms + '); a.r.held = true; } }';
const ENT = 'G.openCamp(); G.save.seen = {}; G.playEntrance("huli");';
const REELS = [].concat(
  [300, 1000, 1700, 2000, 2550, 3300, 4000, 4400].map((ms) => ['E 出场 ' + ms, L5.SAVE(), reel(ENT, ms)]),
  [500, 1000, 2000, 3000, 4200].map((ms) => ['S01 主线 ' + ms, L5.SAVE(), reel('G.mode = "map"; G.showClip("S01", { chapter: 0 });', ms)]),
  [600, 1250, 2000, 2800, 3800, 4400, 5000].map((ms) => ['S02 主线 ' + ms, L5.SAVE(), reel('G.mode = "map"; G.showClip("S02", { chapter: 1 });', ms)]),
  [150, 1500, 4000, 5000].map((ms) => ['S03 壁画 ' + ms, L5.SAVE(), reel('G.mode = "map"; G.showClip("S03", { chapter: 0, owned: ["tongque", "huli"] });', ms)]),
  [1000, 4000, 4900, 5300, 5700].map((ms) => ['S04 壁画 ' + ms, L5.SAVE(), reel('G.mode = "map"; G.showClip("S04", { chapter: 1, owned: ["tongque", "baozhu"] });', ms)]),
  [['M10 重看 4200', st('壁画_M10重看')[1], st('壁画_M10重看')[2]], ['M03 放映室 2400', st('放映室_放映中')[1], st('放映室_放映中')[2]]],
);
(async () => {
  const browser = await L5.launch(), errs = [], rows = [];
  const open = async (w, h) => { const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); p.on('pageerror', (e) => errs.push(String(e))); await p.goto(L5.URL); await p.waitForTimeout(300); return p; };
  const page = await open(390, 844);
  const whole = [];
  const put = async (grp, name, front) => { const r = front ? await frontRect(page) : null, v = await offShare(page, r); if (front) whole.push([grp, name, await offShare(page)]); rows.push([grp, name + (front ? (r ? '（只数卡）' : '（没找到卡）') : ''), v]); };
  const go = async (s, wait) => { await page.evaluate(() => window.__game.freeze(false)); await L5.setState(page, s, wait); };

  // ---------- 放映 ----------
  for (const s of REELS) { await go(s, 700); await page.evaluate(() => window.__game.redraw()); await put('reel', s[0], /^M10/.test(s[0])); }

  // ---------- 消除特效动到一半（和 skin_fx 截 80 / 82 同一种摆法）：一排 6 帧、连消三排 6 帧 ----------
  const clearAt = async (rows2, streak, secs, tag) => {
    await go(st('关里_第12关'), 900); await page.evaluate(() => window.__game.freeze(true));
    await page.evaluate(([rows2, streak]) => { const G = window.__game, g = G.g; for (let k = 0; k < 81; k++) { g.board[k] = 0; g.mon[k] = null; } rows2.forEach((r) => { for (let c = 0; c < 9; c++) if (c !== 4) { g.board[r * 9 + c] = 1; g.color[r * 9 + c] = c % 5; } }); g.hand = [G.core.PIECES[rows2.length === 3 ? '3v' : '1'] || G.core.PIECES['1'], G.core.PIECES['1'], G.core.PIECES['1'], null]; g.streak = streak || 0; G.placeLater(1, 0, 0, 0); G.placeLater(0, rows2[0], 4, 0.02); }, [rows2, streak]);
    let t = 0;
    for (const s of secs) { await step(page, s - t); t = s; if (streak) await page.evaluate((s2) => { window.__game.g.streak = s2; }, streak); await page.evaluate(() => window.__game.redraw()); await put('fx', tag + ' ' + s.toFixed(2) + ' 秒'); }
  };
  await clearAt([4], 0, [0.16, 0.3, 0.4, 0.5, 0.65, 0.85], '消一排');
  await clearAt([3, 4, 5], 3, [0.16, 0.3, 0.45, 0.62, 0.8, 1.0], '连消三排');

  // ---------- 冲锋关第 7 关：关牌、关里，各在一拍里取 7 帧（鼓点一拍 ≈ 0.42 秒）----------
  for (const [nm, s] of [['关牌', st('关牌_第7关冲锋')], ['关里', st('关里_第7关冲锋')]]) {
    await go(s, 900); await page.evaluate(() => window.__game.freeze(true));
    for (let n = 0; n < 7; n++) { await step(page, 0.06); await page.evaluate(() => window.__game.redraw()); await put('rush', nm + ' 第 ' + (n + 1) + ' 帧', nm === '关牌'); }
  }
  // 冲锋关的结算页（输）：只记数、不判——结算时鼓点光本来就不画（g.over），卡里那 2% 上下是主按钮高光条一明一暗（第 3 块 D.hiPulse 的兑色），整张高是纸底六成暗层盖在满盘方块上
  await go(st('结算_输冲锋'), 1300); await page.evaluate(() => window.__game.redraw()); await put('info', '结算_输冲锋', true);

  // ---------- 广告页（输了点救命）----------
  await go(st('结算_输可救命'), 1300); await page.evaluate(() => window.__game.redraw());
  const under = await offShare(page); rows.push(['info', '结算_输可救命（广告页底下那一页，整张）', under]);
  const adOk = await page.evaluate(async () => { const G = window.__game, b = G.buttons().find((x) => x.id === 'revive'); if (!b) return false; b.fn(); return G.mode === 'ad'; });
  for (const w of [500, 1500]) { await page.waitForTimeout(w === 500 ? 500 : 1000); await page.evaluate(() => window.__game.redraw()); await put('ad', '广告页 ' + w + ' 毫秒', true); }
  const adVeil = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const l = G.drawLog.filter((x) => x.what === 'adVeil'); G.setDrawLog(false); return l[0] || null; });

  // ---------- 报数 ----------
  const pc = (v) => (v * 100).toFixed(1) + '%';
  const groups = ['reel', 'fx', 'rush', 'ad', 'info'];
  const sum = {};
  groups.forEach((gp) => { const r = rows.filter((x) => x[0] === gp); sum[gp] = { max: Math.max(...r.map((x) => x[2])), mean: r.reduce((a, x) => a + x[2], 0) / r.length, n: r.length }; });
  rows.forEach(([gp, nm, v]) => console.log((v > LIMIT ? '  · ' : '    ') + gp + '\t' + nm + '\t' + pc(v)));
  whole.forEach(([gp, nm, v]) => console.log('    （整张）' + gp + '\t' + nm + '\t' + pc(v)));
  groups.forEach((gp) => console.log('  ' + gp + '：' + sum[gp].n + ' 帧，最高 ' + pc(sum[gp].max) + '，平均 ' + pc(sum[gp].mean)));
  fs.mkdirSync('/tmp/skinchk', { recursive: true }); fs.writeFileSync('/tmp/skinchk/clean_' + (REPORT ? 'report' : 'check') + '.json', JSON.stringify({ rows, sum, whole }));
  if (!REPORT) {
    const bad = (gp) => rows.filter((x) => x[0] === gp && x[2] > LIMIT).map((x) => x[1] + ' ' + pc(x[2]));
    ok(!bad('reel').length, 'C701 放映画面（出场、主线、章末壁画、壁画重看、放映室）每一帧色板以外 ≤ 2%（最高 ' + pc(sum.reel.max) + '）' + (bad('reel').length ? '：' + bad('reel').join('、') : ''));
    ok(!bad('fx').length, 'C702 消除特效动到一半（一排、连消三排各 6 帧）色板以外 ≤ 2%（最高 ' + pc(sum.fx.max) + '）' + (bad('fx').length ? '：' + bad('fx').join('、') : ''));
    ok(!bad('rush').length, 'C703 冲锋关第 7 关（关牌、关里各 7 帧）色板以外 ≤ 2%（最高 ' + pc(sum.rush.max) + '）' + (bad('rush').length ? '：' + bad('rush').join('、') : ''));
    // 广告页没有卡：暗层（段 7 起纸底 94%，底下不画结算板；原来纸底六成盖在结算页上）盖在关里上面，后面那片叠色和别的有暗层的页一样不算（整张的数照样打出来）；判广告页自己画的小电视 ≤ 2%
    const adWhole = whole.filter((x) => x[0] === 'ad').map((x) => x[2]);
    ok(adOk && adVeil && adVeil.col === PAL.roles(false).veil && adVeil.a === PAL.roles(false).adVeilAlpha && PAL.roles(false).adVeilAlpha >= 0.9 && !bad('ad').length, 'C704 广告页暗层 = 纸底 ' + Math.round(PAL.roles(false).adVeilAlpha * 100) + '%（段 7：几乎不透，底下不画结算板）；小电视那块色板以外 ' + pc(sum.ad.max) + '（整张 ' + adWhole.map(pc).join(' / ') + '，底下那页整张 ' + pc(under) + '）' + (adVeil ? '' : '：没有 adVeil 记录'));
    // 冲锋关：整屏不再盖色、盘外一圈实心光框跟着鼓点变粗变细；关牌照旧整个跟着鼓点抖
    const rush = await (async () => {
      await go(st('关里_第7关冲锋'), 900); await page.evaluate(() => window.__game.freeze(true));
      const ws = [];
      for (let n = 0; n < 8; n++) { await step(page, 0.05); ws.push(await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const l = G.drawLog.slice(); G.setDrawLog(false); const f = l.find((x) => x.what === 'rushFrame'); return f ? f.w2 : -1; })); }
      await go(st('关牌_第7关冲锋'), 900); await page.evaluate(() => window.__game.freeze(true));
      const cardW = [], shake = [];
      for (let n = 0; n < 8; n++) { await step(page, 0.05); const r = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const l = G.drawLog.slice(); G.setDrawLog(false); const f = l.find((x) => x.what === 'rushFrame'); return [f ? f.w2 : -1, f && f.sh !== undefined ? f.sh : -1]; }); cardW.push(r[0]); shake.push(r[1]); }
      return { ws, cardW, shake };
    })();
    const varied = (a) => a.every((v) => v >= 0) && Math.max(...a) - Math.min(...a) > 1;
    ok(varied(rush.ws) && varied(rush.cardW), 'C705 冲锋关关里、关牌：盘外实心光框每一帧都在，粗细跟着鼓点变（关里 ' + rush.ws.map((v) => v.toFixed(1)).join(' / ') + '；关牌 ' + rush.cardW.map((v) => v.toFixed(1)).join(' / ') + '）');
    ok(rush.shake.some((v) => v > 0.5), 'C706 冲锋关关牌照旧整个跟着鼓点抖（第 174 条；抖的幅度 ' + rush.shake.map((v) => v.toFixed(1)).join(' / ') + '）');
  }

  // ---------- 截图（--shots）：三种尺寸 ----------
  if (SHOTS) for (const [w, h] of L5.VPS) {
    const pp = await open(w, h), dir = path.join(__dirname, 'baseline', 'shots', 'skin_clean', w + 'x' + h); fs.mkdirSync(dir, { recursive: true });
    const shoot = (nm) => pp.screenshot({ path: path.join(dir, nm + '.png') });
    await pp.evaluate(() => window.__game.guides(true));
    const g2 = async (s, wait) => { await pp.evaluate(() => window.__game.freeze(false)); await L5.setState(pp, s, wait); };
    for (const [nm, ms] of [['90_出场_黑影出来', 1000], ['91_出场_一闪', 2550], ['92_出场_现身到一半', 3300]]) { await g2(['', L5.SAVE(), reel(ENT, ms)], 700); await shoot(nm); }
    for (const [nm, clip, par, ms] of [['93_主线_S01_墨流下来', 'S01', '{ chapter: 0 }', 2000], ['94_主线_S01_格子收拢', 'S01', '{ chapter: 0 }', 4200], ['95_主线_S02_泥包', 'S02', '{ chapter: 1 }', 3800], ['96_主线_S02_擦开', 'S02', '{ chapter: 1 }', 5000], ['97_主线_S04_树林眼睛', 'S04', '{ chapter: 1, owned: ["tongque", "baozhu"] }', 5400]]) { await g2(['', L5.SAVE(), reel('G.mode = "map"; G.showClip("' + clip + '", ' + par + ');', ms)], 700); await shoot(nm); }
    await g2(st('关里_第7关冲锋'), 900); await pp.evaluate(() => window.__game.freeze(true));
    const toBeat = async () => { for (let n = 0; n < 40; n++) { await step(pp, 1 / 60); const v = await pp.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const f = G.drawLog.find((x) => x.what === 'rushFrame'); G.setDrawLog(false); return f ? f.p : 0; }); if (v > 0.6) return; } };
    await toBeat();
    await pp.evaluate(() => window.__game.redraw()); await shoot('98_关里_第7关冲锋_鼓点中');
    await g2(st('关牌_第7关冲锋'), 900); await pp.evaluate(() => window.__game.freeze(true)); await toBeat(); await pp.evaluate(() => window.__game.redraw()); await shoot('99_关牌_第7关冲锋_鼓点中');
    await g2(st('结算_输可救命'), 1300); await pp.evaluate(() => { const G = window.__game, b = G.buttons().find((x) => x.id === 'revive'); if (b) b.fn(); }); await pp.waitForTimeout(1200); await shoot('89_广告页');
    await pp.close();
  }
  await browser.close();
  ok(!errs.length, '页面没有报错' + (errs.length ? '：' + errs.slice(0, 2).join(' | ') : ''));
  process.exit(done() ? 1 : 0);
})();
