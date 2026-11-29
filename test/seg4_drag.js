// 段 4 第 4 步（细设计第三节第 6 项、第四节 T403–T405）：拖起来最下沿离手指 1.6 格（下限 1.5），所有能拖的都一样；每一格都够得着；右下角啄得到（R-137）
// 三种尺寸：375×667、390×844、412×915。测的是 preview.html，改了 js/ 先跑 node tools/build-preview.js
const path = require('path');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
const url = 'file://' + path.join(__dirname, '..', 'preview.html');
const VPS = [[375, 667], [390, 844], [412, 915]];
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
const SAVE = { petTutDone: true, tutorialDone: true, petStage: 20, introSeen: { catch: true, pet: true, crawl: true, metal: true, rush: true, moss: true, boss: true, baozhu: true, dirt: true, sticky: true, boss2: true }, pets: { tongque: { lv: 3, exp: 0 }, baozhu: { lv: 10, exp: 0 }, lvgui: { lv: 3, exp: 0 } }, petOrder: ['tongque', 'baozhu', 'lvgui'], activePet: 'tongque' };
(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  for (const [w, h] of VPS) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(url); await page.waitForTimeout(300);
    const off = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top }; });
    const start = (pet, lv, li) => page.evaluate(([s, pet, lv, li]) => { const G = window.__game; G.setSave(JSON.parse(s)); G.save.activePet = pet; G.save.pets[pet] = { lv, exp: 0 }; G.newPetLevel(li); G.skipCuts(); G.CUT.clear(); G.mode = 'play'; G.setDrawLog(true); }, [JSON.stringify(SAVE), pet, lv, li]);
    await start('tongque', 3, 13); await page.waitForTimeout(900);
    // ---- T403：每一种方块、技能块拿起来，最下沿离手指几格 ----
    const kinds = await page.evaluate(() => Object.keys(window.__game.core.PIECES));
    const gaps = [];
    for (const id of kinds.concat(['skill', 'crumb'])) {
      const pos = await page.evaluate((id) => { const G = window.__game, g = G.g; g.over = false; if (id === 'crumb') { g.crumb = { id: 'crumb', cat: 0, cells: [[0, 0]], h: 1, w: 1, crumb: true }; const c3 = G.slotCenter(3), w3 = (window.innerWidth - 16) * 0.24 - 8, h3 = G.L.trayH - 12; return { slot: 4, from: { x: c3.x - w3 / 2 + 24, y: c3.y - h3 / 2 + 24 }, cell: G.L.cell }; } if (id === 'skill') { g.hand[3] = Object.assign({}, G.PG.SKILL_PIECE, { pet: 'tongque', kind: 'peck', n: 1, uses: 1, lv: 3, special: 'skill' }); return { slot: 3, from: G.slotCenter(3), cell: G.L.cell }; } g.hand[0] = G.core.PIECES[id]; return { slot: 0, from: G.slotCenter(0), cell: G.L.cell }; }, id);
      await page.mouse.move(off.x + pos.from.x, off.y + pos.from.y); await page.mouse.down();
      for (let k = 1; k <= 4; k++) await page.mouse.move(off.x + pos.from.x - k * 6, off.y + pos.from.y - k * 25);
      await page.waitForTimeout(160);
      const rec = await page.evaluate(() => { const l = window.__game.drawLog.filter((r) => r.what === 'drag'); return l[l.length - 1]; });
      await page.mouse.move(off.x + pos.from.x, off.y + pos.from.y); await page.mouse.up(); await page.waitForTimeout(220); // 拖回托盘松手：放不下，飞回去
      gaps.push({ id, gap: rec ? (rec.fingerY - (rec.y + rec.h)) / pos.cell : -9, settled: rec && rec.settled });
    }
    const worst = gaps.reduce((a, b) => (b.gap < a.gap ? b : a));
    ok(gaps.every((x) => x.gap >= 1.5 && x.settled), w + '×' + h + ' T403：' + gaps.length + ' 种块（含技能块、10 级小土块）拿起来最下沿都在手指上方 ≥ 1.5 格（最少的 ' + worst.id + ' ' + worst.gap.toFixed(2) + ' 格）');
    ok(gaps.every((x) => Math.abs(x.gap - 1.6) < 0.08), w + '×' + h + ' 所有能拖的一条公式：都是 1.6 格（' + [...new Set(gaps.map((x) => x.gap.toFixed(2)))].join('、') + '）');
    // ---- T404：每种块 × 盘上每一格：手指离屏幕底 ≥ 24 像素；穿山甲、小龟：手上每种块的每一格 ----
    const reach = await page.evaluate(() => {
      const G = window.__game, g = G.g, H = window.innerHeight, W = window.innerWidth, bad = [];
      let worstY = 0;
      Object.keys(G.core.PIECES).forEach((id) => { const p = G.core.PIECES[id]; for (let r = 0; r + p.h <= 9; r++) for (let c = 0; c + p.w <= 9; c++) { const f = G.fingerFor(p, r, c); worstY = Math.max(worstY, f.y); if (f.y > H - 24 || f.x < 0 || f.x > W) bad.push(id + '@' + r + ',' + c); } });
      const sk = Object.assign({}, G.PG.SKILL_PIECE, { pet: 'tongque', kind: 'peck', n: 1, uses: 1, special: 'skill' });
      for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) { const f = G.fingerFor(sk, r, c); if (f.y > H - 24) bad.push('skill@' + r + ',' + c); }
      let handWorst = 0;
      for (const kind of ['gnaw', 'turn']) {
        g.hand[3] = Object.assign({}, G.PG.SKILL_PIECE, { pet: kind === 'gnaw' ? 'baozhu' : 'lvgui', kind, n: 1, uses: 1, lv: 1, special: 'skill' });
        Object.keys(G.core.PIECES).forEach((id) => { for (let j = 0; j < 3; j++) { g.hand[j] = G.core.PIECES[id]; const ns = kind === 'gnaw' ? g.hand[j].cells.map((_, n) => n) : [1, 2, 3]; ns.forEach((n) => { const f = G.fingerForHand(j, n); handWorst = Math.max(handWorst, f.y, f.enter.y); if (f.y > H - 24 || f.enter.y > H - 24 || f.x < 0 || f.x > W) bad.push(kind + ':' + id + '@托盘' + (j + 1) + '第' + n); }); } });
      }
      return { bad, worstY: Math.round(worstY), handWorst: Math.round(handWorst), H };
    });
    ok(!reach.bad.length, w + '×' + h + ' T404：每种块放到盘上每一格、啃 / 转手上每种块，手指离屏幕底都 ≥ 24 像素（盘上最低 ' + reach.worstY + '，手上最低 ' + reach.handWorst + '，屏幕高 ' + reach.H + '）' + (reach.bad.length ? '：' + reach.bad.slice(0, 6).join('、') : ''));
    // ---- T405：右下角啄得到（最下一排最右两格），技能真的用掉 ----
    for (const c of [8, 7]) {
      await start('tongque', 3, 13); await page.waitForTimeout(700);
      const pos = await page.evaluate((c) => { const G = window.__game, g = G.g; const k = 72 + c; g.board[k] = 1; g.color[k] = 2; g.mon[k] = null; g.hand[3] = Object.assign({}, G.PG.SKILL_PIECE, { pet: 'tongque', kind: 'peck', n: 1, uses: 1, lv: 3, special: 'skill' }); return { from: G.slotCenter(3), to: G.fingerFor(g.hand[3], 8, c) }; }, c);
      await page.mouse.move(off.x + pos.from.x, off.y + pos.from.y); await page.mouse.down();
      for (let k = 1; k <= 6; k++) await page.mouse.move(off.x + pos.from.x + (pos.to.x - pos.from.x) * k / 6, off.y + pos.from.y + (pos.to.y - pos.from.y) * k / 6);
      await page.waitForTimeout(80); await page.mouse.up(); await page.waitForTimeout(250);
      const used = await page.evaluate((c) => { const g = window.__game.g; return !g.hand[3] && !g.board[72 + c]; }, c);
      ok(used, w + '×' + h + ' T405：羽毛拖到最下一排第 ' + (c + 1) + ' 格松手，啄掉了（手指在 y=' + Math.round(pos.to.y) + '）');
    }
    ok(!errs.length, w + '×' + h + ' 没有报错' + (errs.length ? '：' + errs.slice(0, 2).join(' | ') : ''));
    await page.close();
  }
  console.log(pass + ' 项通过，' + fail + ' 项没过');
  await browser.close(); process.exit(fail ? 1 : 0);
})();
