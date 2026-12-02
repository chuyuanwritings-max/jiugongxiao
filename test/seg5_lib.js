// 段 5 测试的公用底子（细设计第四节）：开浏览器、三种尺寸 × 胶囊位置、34 个画面状态（附录 A-5）、点按钮、读布局表和画图记录。
// 所有 Playwright 都静音启动（Cc 被测试放的音乐吵到过）。
const path = require('path');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
const URL = 'file://' + path.join(__dirname, '..', 'preview.html');
const VPS = [[375, 667], [390, 844], [412, 915]];
// 第二节第 2 条那张表（预览照它摆胶囊）
const CAPS = { '375x667': { top: 20, bottom: 0, capsule: { left: 281, top: 24, right: 368, bottom: 56 } }, '390x844': { top: 47, bottom: 34, capsule: { left: 296, top: 51, right: 383, bottom: 83 } }, '412x915': { top: 32, bottom: 0, capsule: { left: 318, top: 48, right: 405, bottom: 80 } } };
// 胶囊挪位（T502）：表里的位置、上移 12、下移 12、加宽到 96
const CAP_VARIANTS = [['表里', (c) => c], ['上移12', (c) => ({ left: c.left, right: c.right, top: c.top - 12, bottom: c.bottom - 12 })], ['下移12', (c) => ({ left: c.left, right: c.right, top: c.top + 12, bottom: c.bottom + 12 })], ['加宽96', (c) => ({ left: c.right - 96, right: c.right, top: c.top, bottom: c.bottom })]];
const INTRO = { catch: true, pet: true, crawl: true, metal: true, rush: true, moss: true, boss: true, baozhu: true, dirt: true, sticky: true, boss2: true };
const P5 = { tongque: { lv: 4, exp: 0 }, baozhu: { lv: 3, exp: 0 }, modou: { lv: 3, exp: 0 }, huli: { lv: 2, exp: 0 }, lvgui: { lv: 2, exp: 0 } };
const slots = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i, { s: 1 + (i % 3), got: 1 + (i % 3) }]));
const SAVE = (o) => Object.assign({ ch1new: 1, econ: 2, seen: { M14: 1, M15: 1 }, taught: { L19: { ok: 1 }, L20: { ok: 1 }, O02: { ok: 1 }, O05: { ok: 1 }, O06: { ok: 1 } }, petTutDone: true, tutorialDone: true, gardenTaught: true, feedTaught: true, // 段 6：老的画面状态里救命、请帮手、带对的发光那几样教学当做过（不然先弹壁画、手指）
  petStage: 20, introSeen: INTRO, cutSeen: { chapter0: true, chapter1: true }, petSeen: { tongque: true, baozhu: true, modou: true, huli: true, lvgui: true }, pets: { tongque: { lv: 4, exp: 0 }, baozhu: { lv: 3, exp: 0 } }, petOrder: ['tongque', 'baozhu'], activePet: 'tongque', dan: 5, slots: slots(20), tester: false, loss: {} }, o || {});
// 34 个画面状态：[名字, 存档, 怎么摆（在网页里跑的函数字符串）]
const card = (i) => '(G) => { G.newPetLevel(' + i + '); G.CUT.clear(); G.cardSettle && G.cardSettle(); }';
const play = (i) => '(G) => { G.newPetLevel(' + i + '); G.skipCuts(); G.mode = "play"; }';
const showAt = (pre, ms) => '(G) => { G.TEACH.clear(); G.closeEvo(); ' + pre + ' const a = G.TEACH.active; if (a) { a.r.seek(' + ms + '); a.r.held = true; } }'; // 段 6：开一段演示，停在第 ms 毫秒（先清掉上一个画面停住的那段）
const STATES = [
  ['主菜单', SAVE(), '(G) => { G.mode = "home"; }'],
  ['章页_新存档', SAVE({ petStage: 0, pets: {}, petOrder: [], activePet: null, slots: {}, dan: 0 }), '(G) => { G.mode = "map"; }'],
  ['章页_第12关', SAVE({ petStage: 11, slots: slots(11) }), '(G) => { G.mode = "map"; }'],
  ['章页_全通', SAVE(), '(G) => { G.mode = "map"; }'],
  ['章页_测试员', SAVE({ petStage: 3, slots: slots(3), tester: true }), '(G) => { G.mode = "map"; }'],
  ['宠物园_1只', SAVE({ petStage: 2, pets: { tongque: { lv: 1, exp: 0 } }, petOrder: ['tongque'], dan: 0, slots: slots(2) }), '(G) => { G.openCamp(); }'],
  ['宠物园_5只', SAVE({ pets: P5, petOrder: Object.keys(P5), dan: 3 }), '(G) => { G.openCamp(); }'],
  ['宠物园_气泡丹够', SAVE({ dan: 40 }), '(G) => { G.openCamp(); G.campSelect("tongque"); }'],
  ['宠物园_气泡丹不够', SAVE({ dan: 0 }), '(G) => { G.openCamp(); G.campSelect("tongque"); }'],
  ['宠物园_能进化', SAVE({ pets: { tongque: { lv: 4, exp: 0 }, baozhu: { lv: 3, exp: 0 } }, dan: 40 }), '(G) => { G.openCamp(); G.campSelect("tongque"); }'],
  ['宠物园_引导第1步', SAVE({ petStage: 2, gardenTaught: false, feedTaught: false, pets: { tongque: { lv: 1, exp: 0 } }, petOrder: ['tongque'], dan: 6, slots: slots(2) }), '(G) => { G.openCamp(); }'],
  ['宠物园_演示板开着', SAVE({ petStage: 2, gardenTaught: false, feedTaught: false, pets: { tongque: { lv: 1, exp: 0 } }, petOrder: ['tongque'], dan: 6, slots: slots(2) }), '(G) => { G.openCamp(); G.campGuideDemo && G.campGuideDemo(); }'],
  ['关牌_第3关', SAVE(), card(2)], ['关牌_第7关冲锋', SAVE(), card(6)], ['关牌_第10关头目', SAVE(), card(9)], ['关牌_第12关', SAVE(), card(11)], ['关牌_第14关', SAVE(), card(13)], ['关牌_第19关', SAVE(), card(18)],
  ['关牌_第19关5只', SAVE({ pets: P5, petOrder: Object.keys(P5) }), card(18)],
  ['关里_第1关', SAVE(), play(0)], ['关里_第7关冲锋', SAVE(), play(6)], ['关里_第10关头目', SAVE(), play(9)], ['关里_第12关', SAVE(), play(11)], ['关里_第14关', SAVE(), play(13)], ['关里_第20关头目', SAVE(), play(19)],
  ['结算_赢普通', SAVE({ petStage: 3, slots: slots(3) }), '(G) => { G.demoWin(3); }'],
  ['结算_赢难关', SAVE({ petStage: 8, slots: slots(8) }), '(G) => { G.demoWin(8); }'],
  ['结算_赢头目第一次拿满', SAVE({ petStage: 9, slots: slots(9) }), '(G) => { G.demoWin(9, true); }'],
  ['结算_输可救命', SAVE(), '(G) => { G.demoLose(3); }'],
  ['结算_输可请帮手', SAVE({ loss: { 11: 2 }, activePet: 'tongque' }), '(G) => { G.demoLose(11); }'],
  ['结算_输冲锋', SAVE(), '(G) => { G.demoLose(6); }'],
  ['设置_试玩版', SAVE(), '(G) => { G.setPlaytest(true); G.mode = "settings"; }'],
  ['设置_正式版', SAVE(), '(G) => { G.setPlaytest(false); G.mode = "settings"; }'],
  ['设置_按着重新开始', SAVE(), '(G) => { G.setPlaytest(true); G.mode = "settings"; G.holdReset(1.2); }'],
  // 段 6 第 12 步：多出来的 12 个画面状态（段 6 细设计附录 A-7）。演示停在写好的那一毫秒（held = 不再往下走），截图、T676 用
  ['壁画_M03第一次锁着', SAVE({ petStage: 3, slots: slots(3) }), showAt('G.newPetLevel(3); G.skipCuts(); G.mode = "play"; delete G.save.seen.M03; G.showClip("M03", { pet: "tongque", lv: 3 });', 2400)],
  ['壁画_M10重看', SAVE({ petStage: 8, slots: slots(8) }), showAt('G.newPetLevel(6); G.skipCuts(); G.mode = "play"; G.save.seen.M10 = 1; G.showClip("M10", { pet: "tongque", lv: 3 });', 4200)],
  ['技能壁画_K03', SAVE(), showAt('G.newPetLevel(11); G.skipCuts(); G.mode = "play"; G.save.seen.K03 = 1; G.showClip("K03", { pet: "baozhu", lv: 3 });', 3600)],
  ['宠物园_演示板G环', SAVE({ pets: { tongque: { lv: 2, exp: 0 } }, petOrder: ['tongque'] }), showAt('G.openCamp(); G.openGainDemo("tongque", 2);', 2900)],
  ['宠物园_演示板G啄', SAVE({ pets: { tongque: { lv: 3, exp: 0 } }, petOrder: ['tongque'] }), showAt('G.openCamp(); G.openGainDemo("tongque", 3);', 2000)],
  ['出场_黑影定住', SAVE(), showAt('G.openCamp(); G.save.seen = {}; G.playEntrance("huli");', 1200)], // 段 7 C：出场压到 2800，剪影定住在 1000–1500
  ['出场_现身', SAVE(), showAt('G.openCamp(); G.save.seen = {}; G.playEntrance("huli");', 2100)], // 段 7 C：现身在 1700–2300
  ['主线_S02', SAVE(), showAt('G.mode = "map"; G.showClip("S02", { chapter: 1 });', 2000)],
  ['主线_章末壁画第三格', SAVE(), showAt('G.mode = "map"; G.showClip("S03", { chapter: 0, owned: ["tongque", "huli"] });', 4000)],
  ['章页_轮上亮1瓣', SAVE({ petStage: 10, slots: slots(10), pets: { tongque: { lv: 4, exp: 0 }, huli: { lv: 3, exp: 0 } }, petOrder: ['tongque', 'huli'] }), '(G) => { G.mode = "map"; }'],
  ['放映室_目录', SAVE(), '(G) => { G.setPlaytest(true); G.mode = "settings"; G.openReels(); G.room.tab = "skill"; G.reelPick("K01"); }'],
  ['放映室_放映中', SAVE(), '(G) => { G.setPlaytest(true); G.mode = "settings"; G.openReels(); G.room.tab = "mural"; G.reelPick("M03"); G.room.r.seek(2400); G.room.step = true; }'],
];
const SEG6_STATES = STATES.slice(34).map((s) => s[0]); // 段 6 多出来的 12 个（截图、T676 用；段 5 的总检查只查前 34 个）
async function launch() { return chromium.launch({ args: ['--mute-audio'] }); }
// 开一页：w×h；capKey 胶囊变体名（默认表里的）
async function open(browser, w, h, capFn) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  const c = CAPS[w + 'x' + h];
  if (capFn && c) { const cap = capFn(c.capsule); await page.addInitScript((o) => { window.__CAPSULE = o.cap; window.__SAFE = { top: o.top, bottom: o.bottom }; }, { cap, top: c.top, bottom: c.bottom }); }
  await page.goto(URL); await page.waitForTimeout(300);
  page.errs = errs;
  return page;
}
async function setState(page, st, wait) {
  await page.evaluate(([s, fn]) => { const G = window.__game; G.CUT.clear(); G.setPlaytest && G.setPlaytest(true); G.setSave(JSON.parse(s)); G.fixSave(); Object.keys(G.save.pets).forEach((id) => { G.save.petSeen[id] = true; }); if (G.resetMap) G.resetMap(); (0, eval)('(' + fn + ')')(G); }, [JSON.stringify(st[1]), st[2]]); // 老存档补发的宠物也当看过出场（不然章页先补演出场）
  await page.waitForTimeout(wait === undefined ? 900 : wait);
}
const snap = (page) => page.evaluate(() => { const G = window.__game; return { mode: G.mode === 'show' ? G.showPrev : G.mode, show: G.mode === 'show', used: JSON.parse(JSON.stringify(G.LY.used)), body: G.LY.body(), cap: G.LY.capsule(), safe: G.safe, buttons: G.buttons(), W: G.W, H: G.H }; });
const hit = (a, b, e) => a.x < b.x + b.w - (e || 0.5) && b.x < a.x + a.w - (e || 0.5) && a.y < b.y + b.h - (e || 0.5) && b.y < a.y + a.h - (e || 0.5);
const inside = (a, F, e) => a.x >= F.x - (e || 0.5) && a.y >= F.y - (e || 0.5) && a.x + a.w <= F.x + F.w + (e || 0.5) && a.y + a.h <= F.y + F.h + (e || 0.5);
function counter() { let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } }; return { ok, done: () => { console.log(pass + ' 项通过，' + fail + ' 项没过'); return fail; } }; }
async function click(page, id) { const b = await page.evaluate((id) => window.__game.buttons().find((x) => x.id === id), id); if (!b) return false; const off = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top }; }); await page.mouse.click(off.x + b.x + b.w / 2, off.y + b.y + b.h / 2); await page.waitForTimeout(120); return true; }
module.exports = { SEG6_STATES, URL, VPS, CAPS, CAP_VARIANTS, STATES, SAVE, P5, slots, launch, open, setState, snap, hit, inside, counter, click };
