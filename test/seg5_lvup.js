// 段 5 第 8 步：升级小场面 + 第一次进宠物园的引导 + 演示板占位（细设计三-4 动画二、三，第四节 T528、T532；R-082）
// T528 升级小场面：从最后一颗丹落肚到结束 ≥ 1500 毫秒；等级珠多一颗之前有一次「撞上」；0.9 秒后点一下能跳到最后，等级不丢
// T532 第一次进宠物园的引导：新存档打完第 2 关，手指依次指宠物、升级按钮、预告条，中间放了升级小场面和演示板；喂过丹的老存档不出
const L5 = require('./seg5_lib.js');
const { ok, done } = L5.counter();
(async () => {
  const browser = await L5.launch();
  const page = await L5.open(browser, 390, 844), tag = '390×844';
  // T528
  await L5.setState(page, ['', L5.SAVE({ dan: 40, pets: { tongque: { lv: 2, exp: 0 }, baozhu: { lv: 4, exp: 0 } } }), '(G) => { G.openCamp(); G.campSelect("tongque"); }'], 600);
  await page.evaluate(() => window.__game.setDrawLog(true));
  await L5.click(page, 'feedG');
  await page.waitForTimeout(3600);
  const r = await page.evaluate(() => { const G = window.__game, d = G.drawLog.slice(); G.setDrawLog(false); return { d, lv: G.save.pets.tongque.lv }; });
  const st = r.d.find((e) => e.what === 'lvScene'), en = r.d.find((e) => e.what === 'lvEnd'), bead = r.d.find((e) => e.what === 'hit' && e.id === 'bead');
  const pipsTong = r.d.filter((e) => e.what === 'pips' && e.n === 3);
  const firstThree = pipsTong.length ? pipsTong[0].t : 1e9;
  ok(st && en && en.t - st.t >= 1500 && bead && bead.t >= st.t && bead.t <= firstThree + 20 && r.lv === 3, tag + ' T528 升级小场面：最后一颗丹落肚到结束 ' + (st && en ? en.t - st.t : '?') + ' 毫秒（≥ 1500），等级珠多一颗之前先撞了一下，等级 2 → ' + r.lv);
  // 0.9 秒后点一下跳到最后
  await L5.setState(page, ['', L5.SAVE({ dan: 40, pets: { tongque: { lv: 2, exp: 0 }, baozhu: { lv: 4, exp: 0 } } }), '(G) => { G.openCamp(); G.campSelect("tongque"); }'], 600);
  await page.evaluate(() => window.__game.setDrawLog(true));
  await L5.click(page, 'feedG'); await page.waitForTimeout(1100 + 1200);
  const off = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  await page.mouse.click(off.x + 200, off.y + 400); await page.waitForTimeout(150);
  const s = await page.evaluate(() => { const G = window.__game, d = G.drawLog.slice(); G.setDrawLog(false); return { st: d.find((e) => e.what === 'lvScene'), en: d.find((e) => e.what === 'lvEnd'), lv: G.save.pets.tongque.lv }; });
  ok(s.st && s.en && s.en.t - s.st.t < 1500 && s.lv === 3, tag + ' T528 0.9 秒后点一下跳到最后（' + (s.st && s.en ? s.en.t - s.st.t : '?') + ' 毫秒收），等级还是 3');
  // T532 新存档打完第 2 关进宠物园
  await page.evaluate(() => { const G = window.__game; G.reset(); G.skipCuts(); G.setSave({ petTutDone: true, tutorialDone: true, petStage: 1, slots: { 0: { s: 3, got: 4 } }, dan: 4, introSeen: { catch: true, pet: true } }); G.demoWin(1); });
  await page.waitForTimeout(3600);
  await L5.click(page, 'tocamp'); await page.waitForTimeout(300);
  await page.evaluate(() => window.__game.skipCuts()); await page.waitForTimeout(600);
  const steps = [];
  const look = async () => page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); const gd = d.filter((e) => e.what === 'guide').pop(); return { mode: G.mode, step: gd && gd.step, at: gd && { x: gd.x, y: gd.y }, demo: d.some((e) => e.what === 'demo'), btn: G.buttons().map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h })), pet: G.save.petOrder[0], garden: G.garden }; });
  let a = await look(); steps.push(a.step);
  const pp = a.garden[a.pet], nearPet = a.at && pp && Math.hypot(a.at.x - pp.x, a.at.y - pp.y) < 50;
  // 引导期间点别的地方没反应
  const bk = a.btn.find((b) => b.id === 'campBack'); if (bk) { await page.mouse.click(off.x + bk.x + bk.w / 2, off.y + bk.y + bk.h / 2); await page.waitForTimeout(150); }
  const still = (await look()).mode === 'camp';
  await L5.click(page, 'gpet_' + a.pet); await page.waitForTimeout(300);
  a = await look(); steps.push(a.step); const fb = a.btn.find((b) => b.id === 'feedG'), nearUp = a.at && fb && a.at.x >= fb.x && a.at.x <= fb.x + fb.w && a.at.y >= fb.y && a.at.y <= fb.y + fb.h;
  await page.evaluate(() => window.__game.setDrawLog(true));
  await L5.click(page, 'feedG'); await page.waitForTimeout(3400);
  const scene = await page.evaluate(() => { const d = window.__game.drawLog.slice(); return d.some((e) => e.what === 'lvScene'); });
  a = await look(); const demoOn = a.demo;
  for (let w = 0; w < 40; w++) { await page.waitForTimeout(150); a = await look(); if (a.btn.find((b) => b.id === 'guideOk')) break; } const hasOk = !!a.btn.find((b) => b.id === 'guideOk'); // 段 6：演示板换成播放器的升级演示（第一次锁着，演完才出 ▶）
  await L5.click(page, 'guideOk'); await page.waitForTimeout(450);
  a = await look(); steps.push(a.step); const sb = a.btn.find((b) => b.id === 'campPlay'), nearStrip = a.at && sb && a.at.x >= sb.x && a.at.x <= sb.x + sb.w && a.at.y >= sb.y && a.at.y <= sb.y + sb.h;
  await L5.click(page, 'campPlay'); await page.waitForTimeout(700);
  const end = await page.evaluate(() => ({ taught: window.__game.save.gardenTaught, mode: window.__game.mode }));
  ok(still && steps.join() === 'pet,up,strip' && nearPet && nearUp && nearStrip && scene && demoOn && hasOk && end.taught === true && end.mode === 'start', tag + ' T532 新存档打完第 2 关：手指依次指宠物（点别处没反应）→ 升级按钮 → 放升级小场面 → 演示板演完出 ▶ → 手指指预告条，点了引导结束、出下一关的关牌（' + steps.join(' → ') + '）');
  // 老存档（喂过丹）不出
  await L5.setState(page, ['', L5.SAVE({ petStage: 5, gardenTaught: undefined, feedTaught: true, dan: 30, pets: { tongque: { lv: 1, exp: 0 } }, petOrder: ['tongque'] }), '(G) => { delete G.save.gardenTaught; G.fixSave(); G.openCamp(); }'], 600);
  a = await look();
  ok(!a.step && (await page.evaluate(() => window.__game.save.gardenTaught)) === true, tag + ' T532 喂过丹的老存档：读进来就当引导走完了，不出手指');
  ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
  await page.close(); await browser.close();
  process.exit(done() ? 1 : 0);
})();
