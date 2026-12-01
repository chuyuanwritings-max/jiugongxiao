// 段 5 第 5 步：结算（细设计三-3，第四节 T522–T525；R-184 Cc 11-30 定 A）
// T522 丹一颗颗进袋：丹袋的数每变一次都是一颗丹撞上；最后的数 = 存档里的丹数；画图记录里没有「×」
// T523 结算板只讲这一关：第 2、5、10 关（都送宠物）板上没有新宠物、没有抓到几只、没有经验条
// T524 输了的四种板：再试 + 救命、再试 + 请帮手、救命用完、冲锋关：按钮都在板里、互不叠、没有字
// T525 赢的那一下不是空屏：赢了以后、板出来之前，画了「宠物跳」和「喷漆圈」，放了过关的声音
// R-184 第 1 关打完（还没宠物）不进空宠物园：结算完直接出第 2 关的关牌；第 2 关打完回宠物园
const L5 = require('./seg5_lib.js');
const { ok, done } = L5.counter();
const inR = (a, r) => a.x >= r.x - 0.5 && a.y >= r.y - 0.5 && a.x + a.w <= r.x + r.w + 0.5 && a.y + a.h <= r.y + r.h + 0.5;
(async () => {
  const browser = await L5.launch();
  const page = await L5.open(browser, 390, 844), tag = '390×844';
  // T525 + T522：第 4 关第一次赢、亮满 3 槽
  await page.evaluate((sv) => { const G = window.__game; G.setSave(JSON.parse(sv)); G.fixSave(); G.clearSoundLog(); G.setDrawLog(true); G.demoWin(3); }, JSON.stringify(L5.SAVE({ petStage: 3, slots: L5.slots(3), dan: 2 })));
  await page.waitForTimeout(450);
  const early = await page.evaluate(() => { const G = window.__game; return { log: G.drawLog.slice(), snd: G.soundLog(), panel: G.drawLog.some((e) => e.what === 'layer' && e.name === 'over') }; });
  ok(early.log.some((e) => e.what === 'winPet') && early.log.some((e) => e.what === 'spray') && early.snd.includes('win') && !early.panel, tag + ' T525 赢了以后、板出来之前：宠物跳到盘面中间、喷漆描一圈、放了过关的声音（板还没出来）');
  await page.waitForTimeout(3600);
  const r = await page.evaluate(() => { const G = window.__game, d = G.drawLog.slice(); G.setDrawLog(false); return { d, dan: G.save.dan, pay: G.result.pay }; });
  const hits = r.d.filter((e) => e.what === 'hit' && e.id === 'over_bag'), cnt = r.d.filter((e) => e.what === 'counter' && e.id === 'over_bag');
  let changes = 0, unexplained = 0; for (let i = 1; i < cnt.length; i++) if (cnt[i].n !== cnt[i - 1].n) { changes++; if (!hits.some((h) => h.n === cnt[i].n && cnt[i].t - h.t <= 700 && cnt[i].t >= h.t)) unexplained++; }
  const last = cnt[cnt.length - 1], times = r.d.filter((e) => e.what === 'text').map((e) => e.s).filter((s) => /×/.test(s));
  ok(hits.length === r.pay.total && changes === r.pay.total && !unexplained && last && last.n === r.dan && !times.length, tag + ' T522 第 4 关拿 ' + r.pay.total + ' 颗：丹袋的数变了 ' + changes + ' 次、每次都是一颗丹撞上；最后 ' + (last && last.n) + ' = 存档 ' + r.dan + '；没有「×」');
  // 头目关第一次拿满：9 颗 + 第一次拿满那 1 颗全飞
  await page.evaluate((sv) => { const G = window.__game; G.setSave(JSON.parse(sv)); G.fixSave(); G.setDrawLog(true); G.demoWin(9, true); }, JSON.stringify(L5.SAVE({ petStage: 9, slots: L5.slots(9), dan: 0 })));
  await page.waitForTimeout(4500);
  const rb = await page.evaluate(() => { const G = window.__game, d = G.drawLog.slice(); G.setDrawLog(false); return { hits: d.filter((e) => e.what === 'hit' && e.id === 'over_bag').length, pay: G.result.pay, dan: G.save.dan }; });
  ok(rb.hits === rb.pay.total && rb.pay.total >= 10, tag + ' T522 头目关第一次拿满：' + rb.hits + ' 颗一颗颗飞进丹袋（槽 3 × 3 + 拿满 1）');
  // T523 送宠物的关
  const bad23 = [];
  for (const i of [1, 4, 9]) {
    await page.evaluate(([sv, i]) => { const G = window.__game; G.setSave(JSON.parse(sv)); G.fixSave(); G.demoWin(i); }, [JSON.stringify(L5.SAVE(i === 1 ? { petStage: 1, slots: L5.slots(1), pets: {}, petOrder: [], activePet: null } : { petStage: i, slots: L5.slots(i), pets: { tongque: { lv: 3, exp: 0 } }, petOrder: ['tongque'], activePet: 'tongque' })), i]);
    await page.waitForTimeout(3000);
    const s = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const P = G.LY.used['over.panel'], d0 = G.drawLog.slice(), li = d0.findIndex((e) => e.what === 'layer' && e.name === 'over'), d = (li >= 0 ? d0.slice(li) : []).filter((e) => e.x >= P.x - 1 && e.y >= P.y - 1 && e.x <= P.x + P.w + 1 && e.y <= P.y + P.h + 1); G.setDrawLog(false); return { gift: G.result.gift, pets: d.filter((e) => e.what === 'pet').map((e) => e.id), texts: d.filter((e) => e.what === 'text').map((e) => e.s), counters: [...new Set(d.filter((e) => e.what === 'counter').map((e) => e.id))], mons: d.filter((e) => e.what === 'mon').length }; });
    if (!s.gift || s.pets.includes(s.gift) || s.texts.length || s.counters.join() !== 'over_bag' || s.mons) bad23.push('第 ' + (i + 1) + ' 关：' + JSON.stringify(s));
  }
  ok(!bad23.length, tag + ' T523 第 2、5、10 关（都送宠物）：板上没有新宠物、没有抓到几只、没有经验条和字，只有丹槽、丹袋、回宠物园' + (bad23.length ? '：' + bad23.join('；') : ''));
  // T524 输了的四种板
  const bad24 = [];
  const cases = [['再试 + 救命', 3, { dan: 0 }, ''], ['再试 + 请帮手', 11, { dan: 0, loss: { 11: 2 }, activePet: 'tongque' }, ''], ['救命用完', 3, { dan: 0 }, 'G.g.adsUsed = 99;'], ['冲锋关', 6, { dan: 0 }, '']];
  for (const [nm, i, o, pre] of cases) {
    await page.evaluate(([sv, i, pre]) => { const G = window.__game; G.setSave(JSON.parse(sv)); G.fixSave(); G.demoLose(i, pre); }, [JSON.stringify(L5.SAVE(o)), i, pre]);
    await page.waitForTimeout(1200);
    const s = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const P = G.LY.used['over.panel'], d0 = G.drawLog.slice(), li = d0.findIndex((e) => e.what === 'layer' && e.name === 'over'), d = (li >= 0 ? d0.slice(li) : []).filter((e) => e.x >= P.x - 1 && e.y >= P.y - 1 && e.x <= P.x + P.w + 1 && e.y <= P.y + P.h + 1); G.setDrawLog(false); return { panel: G.LY.used['over.panel'], btn: G.buttons().filter((b) => !['snap', 'overSendLog', 'overCopyLog', 'map'].includes(b.id)), texts: d.filter((e) => e.what === 'text').map((e) => e.s) }; });
    const ids = s.btn.map((b) => b.id).sort().join(',');
    const want = { '再试 + 救命': 'again,revive,reviveDots,tomap', '再试 + 请帮手': 'again,lend,tomap', '救命用完': 'again,tomap', '冲锋关': 'again,tomap' }[nm];
    if (ids !== want) bad24.push(nm + ' 按钮是 ' + ids);
    s.btn.forEach((b, j) => { if (!inR(b, s.panel)) bad24.push(nm + ' ' + b.id + ' 出了板'); s.btn.slice(j + 1).forEach((c) => { if (L5.hit(b, c)) bad24.push(nm + ' ' + b.id + ' 和 ' + c.id + ' 叠了'); }); });
    if (s.texts.length) bad24.push(nm + ' 有字：' + s.texts.join('、'));
  }
  ok(!bad24.length, tag + ' T524 输了的四种板（再试 + 救命、再试 + 请帮手、救命用完、冲锋关）：按钮都在板里、互不叠、没有字' + (bad24.length ? '：' + bad24.join('；') : ''));
  // R-184：新存档打完第 1 关 → 直接出第 2 关的关牌；打完第 2 关 → 宠物园
  await page.evaluate(() => { const G = window.__game; G.reset(); G.skipCuts(); G.setSave({ petTutDone: true, tutorialDone: true }); G.demoWin(0); });
  await page.waitForTimeout(1800);
  await L5.click(page, 'tocamp'); await page.waitForTimeout(600);
  const a = await page.evaluate(() => { const G = window.__game; if (G.mode === 'cut') G.CUT.clear(); return { mode: G.mode, i: G.startCard && G.startCard.i, pets: G.save.petOrder.length }; });
  await page.evaluate(() => { const G = window.__game; G.demoWin(1); });
  await page.waitForTimeout(1800);
  await L5.click(page, 'tocamp'); await page.waitForTimeout(400);
  const b = await page.evaluate(() => { const G = window.__game; G.skipCuts(); return { mode: G.mode, pets: G.save.petOrder.length }; });
  ok(a.mode === 'start' && a.i === 1 && a.pets === 0 && b.mode === 'camp' && b.pets === 1, tag + ' R-184 新存档打完第 1 关（还没宠物）：结算完直接出第 2 关的关牌（' + a.mode + ' ' + a.i + '）；打完第 2 关回宠物园（' + b.mode + '）');
  ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
  await page.close(); await browser.close();
  process.exit(done() ? 1 : 0);
})();
