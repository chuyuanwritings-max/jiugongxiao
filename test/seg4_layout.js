// 段 4（第四节 T413、T414）
// T413 关里没有字：机器人打第 3、10、14、20 关各 30 手，记下画过的每一段文字——只许是计数器上的纯数字（计数器上的数字不走 text，另记），所以关里一段字都不该有
// T414 三种尺寸不叠、不撞胶囊：关里登记过位置的零件（顶栏按钮、计数器、丹槽、盘面、托盘、宠物格、能量环）互相不重叠、不伸进右上角胶囊的范围、不出屏幕；
//      章页、主菜单、宠物园登记在布局表里的零件也一样。网页里没有胶囊：照微信在这三种手机上的大小摆一个（右边留 7、宽 87、高 32）
const path = require('path');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
const url = 'file://' + path.join(__dirname, '..', 'preview.html');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
const SAVE = { petTutDone: true, tutorialDone: true, petStage: 20, introSeen: { catch: true, pet: true, crawl: true, metal: true, rush: true, moss: true, boss: true, baozhu: true, dirt: true, sticky: true, boss2: true }, pets: { tongque: { lv: 4, exp: 0 }, baozhu: { lv: 4, exp: 0 } }, petOrder: ['tongque', 'baozhu'], activePet: 'tongque', slots: { 0: { s: 2, got: 2 } } };
const hit = (a, b) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  // ---- T413 ----
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(url); await page.waitForTimeout(300);
    const texts = [];
    for (const li of [2, 9, 13, 19]) {
      await page.evaluate(([s, li]) => { const G = window.__game; G.setSave(JSON.parse(s)); G.newPetLevel(li); G.skipCuts(); G.CUT.clear(); G.mode = 'play'; G.setDrawLog(true); }, [JSON.stringify(SAVE), li]);
      await page.waitForTimeout(900);
      for (let n = 0; n < 30; n++) {
        const mv = await page.evaluate(() => { const G = window.__game, g = G.g; if (g.over) return null; const b = G.PG.bestMove(g, 1); return b && { from: G.slotCenter(b.i), to: G.fingerFor(g.hand[b.i], b.r, b.c) }; });
        if (!mv) break;
        await page.mouse.move(mv.from.x, mv.from.y); await page.mouse.down(); for (let k = 1; k <= 3; k++) await page.mouse.move(mv.from.x + (mv.to.x - mv.from.x) * k / 3, mv.from.y + (mv.to.y - mv.from.y) * k / 3); await page.mouse.up();
        await page.waitForTimeout(150);
      }
      const t = await page.evaluate(() => window.__game.drawLog.filter((x) => x.what === 'text' && x.mode === 'play').map((x) => x.s));
      texts.push(...t.map((s) => '第 ' + (li + 1) + ' 关：' + s));
    }
    const uniq = [...new Set(texts)];
    ok(!uniq.length, 'T413 第 3、10、14、20 关各打 30 手：关里一段字都没画（数字只在计数器上）' + (uniq.length ? '：' + uniq.slice(0, 6).join('、') : ''));
    await page.close();
  }
  // ---- T414 ----
  for (const [w, h] of [[375, 667], [390, 844], [412, 915]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.goto(url); await page.waitForTimeout(300);
    const cap = { x: w - 7 - 87, y: h > 800 ? 48 : 24, w: 87, h: 32, id: '胶囊' };
    const bad = [];
    for (const li of [0, 6, 9, 11, 13, 19]) {
      const R = await page.evaluate(([s, li]) => { const G = window.__game; G.setSave(JSON.parse(s)); G.newPetLevel(li); G.skipCuts(); G.CUT.clear(); G.mode = 'play'; return null; }, [JSON.stringify(SAVE), li]);
      await page.waitForTimeout(700);
      const r = await page.evaluate(() => window.__game.rects());
      const L = r.L, parts = [];
      r.buttons.filter((b) => ['map', 'snap'].includes(b.id)).forEach((b) => parts.push({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h }));
      Object.keys(r.counters).filter((k) => ['monster', 'all', 'boss', 'lines'].includes(k)).forEach((k) => { const c = r.counters[k]; parts.push({ id: '计数器 ' + k, x: c.x, y: c.y, w: c.w, h: c.h }); });
      parts.push({ id: '盘面', x: L.bx - 9, y: L.by - 9, w: L.board + 18, h: L.board + 18 });
      parts.push({ id: '托盘', x: 8, y: L.trayY - 6, w: w - 16, h: L.trayH + 6, container: true });
      if (r.slot3) { parts.push({ id: '宠物格', x: r.slot3.x - r.slot3.w / 2, y: r.slot3.y - r.slot3.h / 2, w: r.slot3.w, h: r.slot3.h, inTray: true }); parts.push({ id: '能量环', x: r.ring.x - r.ring.r - 6, y: r.ring.y - r.ring.r - 6, w: r.ring.r * 2 + 12, h: r.ring.r * 2 + 12, inTray: true, inSlot: true }); }
      if (li !== 6) parts.push({ id: '丹槽', x: 22 - 9, y: L.top + 82 - 9 - 14, w: 66, h: 34 });
      for (let i = 0; i < parts.length; i++) {
        const a = parts[i];
        if (a.x < -0.5 || a.y < -0.5 || a.x + a.w > w + 0.5 || a.y + a.h > h + 0.5) bad.push('第 ' + (li + 1) + ' 关 ' + a.id + ' 出了屏幕');
        if (hit(a, cap)) bad.push('第 ' + (li + 1) + ' 关 ' + a.id + ' 伸进胶囊');
        for (let j = i + 1; j < parts.length; j++) { const b = parts[j]; if ((a.container && b.inTray) || (b.container && a.inTray) || (a.id === '宠物格' && b.inSlot) || (b.id === '宠物格' && a.inSlot)) continue; if (hit(a, b)) bad.push('第 ' + (li + 1) + ' 关 ' + a.id + ' 和 ' + b.id + ' 叠了'); }
      }
    }
    for (const sc of []) { // 段 5：主菜单、章页、宠物园的整页检查并进 seg5_layout 的 T510（三种尺寸 × 34 个状态 × 4 种胶囊位置）
      await page.evaluate((sc) => { const G = window.__game; if (sc === 'camp') G.openCamp(); else G.mode = sc; }, sc);
      await page.waitForTimeout(400);
      const r = await page.evaluate(() => window.__game.rects());
      const parts = Object.keys(r.layout).filter((k) => !k.startsWith('sys.') && r.layout[k].screen === sc).map((k) => Object.assign({ id: k }, r.layout[k])); // 段 5：笔（sys.pen）原来不在 T414 里；整页的检查并进 seg5_layout 的 T510
      parts.forEach((a, i) => { if (a.x < -0.5 || a.x + a.w > w + 0.5 || a.y + a.h > h + 0.5) bad.push(sc + ' ' + a.id + ' 出了屏幕'); if (hit(a, cap)) bad.push(sc + ' ' + a.id + ' 伸进胶囊'); parts.slice(i + 1).forEach((b) => { if (hit(a, b)) bad.push(sc + ' ' + a.id + ' 和 ' + b.id + ' 叠了'); }); });
    }
    ok(!bad.length, w + '×' + h + ' T414 关里 6 关：登记过位置的零件不叠、不撞胶囊、不出屏幕' + (bad.length ? '：' + [...new Set(bad)].slice(0, 6).join('；') : ''));
    await page.close();
  }
  console.log(pass + ' 项通过，' + fail + ' 项没过');
  await browser.close(); process.exit(fail ? 1 : 0);
})();
