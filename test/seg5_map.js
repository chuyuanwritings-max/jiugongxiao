// 段 5 第 9 步：章页（细设计三-5，第四节 T534–T537；R-017 Cc 11-30 定 A、R-005 换验法）
// T534 格子上不标难关：新存档的章页，第 5、9、10 格没有角、没有丹槽；打过以后第 5 格每槽叠 2 颗、第 10 格每槽叠 3 颗
// T535 点哪格开哪关（R-005 的新验法）：打过的第 16 格点了，关牌是第 16 关，点 ▶ 进的是第 16 关；没到的格子点了页面不变；测试员模式下每格都能开
// T536 章页没有那几样了：按钮表里没有「继续」大按钮、预览卡、「先练谁」、翻章箭头
// T537 换章：点五行轮上亮着的块，九格换成那一章的，底色换成那一章的染色
const L5 = require('./seg5_lib.js');
const { ok, done } = L5.counter();
const inR = (e, r) => { const cx = e.x + e.w / 2, cy = e.y + e.h / 2; return cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h; };
(async () => {
  const browser = await L5.launch();
  const page = await L5.open(browser, 390, 844), tag = '390×844';
  const look = () => page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { d, btn: G.buttons().map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h })), mode: G.mode, ch: G.chapView, bg: G.chTint }; });
  // T534 新存档
  await L5.setState(page, L5.STATES.find((s) => s[0] === '章页_新存档'), 600);
  let s = await look();
  const cellR = (i) => s.btn.find((b) => b.id === 'cell' + i) || s.d.filter((e) => e.what === 'cell' && e.i === i).map((e) => ({ x: e.x, y: e.y, w: e.w, h: e.h }))[0];
  const marks = [4, 8, 9].map((i) => { const r = cellR(i); return r ? s.d.filter((e) => (e.what === 'dan' || e.what === 'horn') && inR(e, r)).length : -1; });
  ok(marks.every((n) => n === 0), tag + ' T534 新存档：第 5、9、10 格（难关、头目）没有角、没有丹槽（' + marks.join('、') + '）');
  await L5.setState(page, ['', L5.SAVE({ petStage: 10, slots: Object.assign(L5.slots(10), { 4: { s: 3, got: 7 }, 9: { s: 3, got: 10 } }) }), '(G) => { G.mode = "map"; G.redraw(); const b = G.buttons().find((x) => x.id === "wheel0"); if (b) b.fn(); }'], 900);
  s = await look();
  const per = (i) => (s.d.find((e) => e.what === 'cellDan' && e.i === i) || {}).per;
  ok(per(4) === 2 && per(9) === 3 && per(3) === 1, tag + ' T534 打过以后：第 5 格每槽叠 2 颗、第 10 格叠 3 颗、普通格 1 颗（' + [per(4), per(9), per(3)].join('、') + '）');
  // T536
  const ids = s.btn.map((b) => b.id);
  ok(!['play', 'preview', 'train', 'chPrev', 'chNext'].some((x) => ids.includes(x)) && ids.includes('home') && ids.includes('settings') && ids.includes('chGarden'), tag + ' T536 章页按钮表里没有「继续」大按钮、预览卡、「先练谁」、翻章箭头；左上角有回主菜单、设置，底下有宠物园入口');
  // T535 打过的第 16 格
  await L5.setState(page, ['', L5.SAVE({ petStage: 17, slots: L5.slots(17) }), '(G) => { G.mode = "map"; }'], 600);
  await L5.click(page, 'cell15'); await page.waitForTimeout(800);
  const c1 = await page.evaluate(() => ({ mode: window.__game.mode, i: window.__game.startCard && window.__game.startCard.i }));
  await L5.click(page, 'startGo'); await page.waitForTimeout(300);
  const c2 = await page.evaluate(() => ({ mode: window.__game.mode, idx: window.__game.petIdx }));
  await L5.setState(page, ['', L5.SAVE({ petStage: 12, slots: L5.slots(12) }), '(G) => { G.mode = "map"; }'], 600);
  s = await look();
  const locked = !s.btn.find((b) => b.id === 'cell15');
  const off = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const cr = s.d.find((e) => e.what === 'cell' && e.i === 15);
  if (cr) { await page.mouse.click(off.x + cr.x + cr.w / 2, off.y + cr.y + cr.h / 2); await page.waitForTimeout(400); }
  const c3 = await page.evaluate(() => window.__game.mode);
  ok(c1.mode === 'start' && c1.i === 15 && (c2.mode === 'play' || c2.mode === 'intro') && c2.idx === 15 && locked && c3 === 'map', tag + ' T535 点打过的第 16 格开的是第 16 关的关牌、点 ▶ 进第 16 关；没到的第 16 格点了页面不变');
  await L5.setState(page, L5.STATES.find((s) => s[0] === '章页_测试员'), 600);
  s = await look();
  const all = Array.from({ length: 10 }, (_, i) => !!s.btn.find((b) => b.id === 'cell' + i)).every(Boolean);
  await L5.click(page, 'cell8'); await page.waitForTimeout(800);
  const c4 = await page.evaluate(() => ({ mode: window.__game.mode, i: window.__game.startCard && window.__game.startCard.i }));
  ok(all && c4.mode === 'start' && c4.i === 8, tag + ' T535 测试员模式下每格都能开（第 9 格开出第 9 关的关牌）');
  // T537 换章
  await L5.setState(page, ['', L5.SAVE({ petStage: 17, slots: L5.slots(17) }), '(G) => { G.mode = "map"; }'], 600);
  const before = await look();
  await L5.click(page, 'wheel0'); await page.waitForTimeout(500);
  const after = await look();
  const cellsB = before.btn.filter((b) => /^cell\d+$/.test(b.id)).map((b) => +b.id.slice(4)), cellsA = after.btn.filter((b) => /^cell\d+$/.test(b.id)).map((b) => +b.id.slice(4));
  ok(before.ch === 1 && after.ch === 0 && Math.min(...cellsB) === 10 && Math.max(...cellsA) === 9 && before.bg !== after.bg, tag + ' T537 点五行轮上亮着的第一块：九格换成第一章的（' + Math.min(...cellsA) + '–' + Math.max(...cellsA) + '），底上的点缀色换成第一章的（新皮肤：同一张纸，暗纹三格线跟章变，第 278 条）');
  ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
  await page.close(); await browser.close();
  process.exit(done() ? 1 : 0);
})();
