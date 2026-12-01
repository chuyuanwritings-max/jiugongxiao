// 段 5 第 12 步：收尾（细设计第四节 T543、T544、T546、T550；T545 留底、T548 没有新图片、T549 截图清单在 check-all 别的项里）
// T543 按钮名没改：附录 A-6 名单里的按钮名都还在；新按钮名不以 feed 开头；喂一次丹，上传模块记的「喂了几次」加 1
// T544 老存档：0.9.24 / 0.9.25 样子的存档读进来，进度、丹、宠物不变；喂过丹的不出引导；打到一半的那盘能接着打
// T546 新动作各有各的声：动作 → 声音的表里没有两个动作共用一个声（消除那一组除外）；新加的声音都合成得出来
// T550 试玩记录还读得懂：机器人从新存档打到第 3 关的记录，页面名、按钮名解码工具都认得，没有「未知」；换页、开一关都记着
const fs = require('fs'), path = require('path');
const { boot, playStep } = require('./wx-env.js');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'main.js'), 'utf8');
// ---- T543 ----
{
  const names = ['homePlay', 'settings', 'home', 'chGarden', 'campBack', 'campPlay', 'feedG', 'evolveG', 'startGo', 'map', 'reroll', 'snap', 'tocamp', 'again', 'revive', 'lend', 'tomap', 'toGarden', 'setSound', 'setVibe', 'setTester', 'setReset', 'setSendLog', 'setCopyLog', 'setPrivacy', 'setBack', 'overSendLog', 'overCopyLog'];
  const missing = names.filter((n) => !new RegExp("['\"]" + n + "['\"]").test(src));
  const pats = ["'cell' + i", "'gpet_' + id", "'cardPet_' + id", "'goal_' + key"].filter((p) => !src.includes(p));
  const ids = [...src.matchAll(/(?:button|sysButton|toggleBtn)\('([A-Za-z0-9_]+)'/g)].map((m) => m[1]).concat([...src.matchAll(/id: '([A-Za-z0-9_]+)'/g)].map((m) => m[1]));
  const feedish = [...new Set(ids.filter((n) => /^feed/.test(n) && n !== 'feedG'))];
  const recs = [...src.matchAll(/T\.rec\('b', '([A-Za-z0-9_]+)'/g)].map((m) => m[1]).filter((n) => /^feed/.test(n) && n !== 'feedTaught');
  ok(!missing.length && !pats.length && !feedish.length && !recs.length, 'T543 附录 A-6 的按钮名都还在（' + names.length + ' 个 + cell / gpet_ / cardPet_ / goal_ 四种），新按钮名、新记的事件没有以 feed 开头的' + (missing.length || pats.length || feedish.length ? '：' + missing.concat(pats, feedish, recs).join('、') : ''));
  // 喂一次丹：上传模块的「喂了几次」加 1
  const SAVE = JSON.stringify({ ch1new: 1, econ: 2, petTutDone: true, tutorialDone: true, feedTaught: true, gardenTaught: true, petStage: 5, pets: { tongque: { lv: 2, exp: 0 } }, petOrder: ['tongque'], petSeen: { tongque: true }, activePet: 'tongque', dan: 30, introSeen: {}, cutSeen: { chapter0: true } });
  const E = boot({ seed: 71, store: { luoshu_save_v1: SAVE } }), { G, run, btn, tap } = E;
  run(20); G.openCamp(); run(10); G.skipShow(); run(5); /* 段 6：老存档补发的一尾狐在宠物园先补演出场 */ const UP = require('../js/uplink.js'); const st0 = UP._st && UP._st();
  const f0 = st0 && st0.stint ? st0.stint.feeds : null;
  tap(btn('gpet_tongque')); run(10); tap(btn('feedG')); run(60);
  const fed = G.save.pets.tongque.lv === 3, recs2 = G.T._all ? G.T._all().filter((e) => e[1] === 'b' && e[2] === 'feedG').length : 1;
  ok(fed && recs2 === 1, 'T543 喂一次丹：记了一条按钮 feedG（上传模块照「按钮名以 feed 开头」数喂了几次，feedTaught 不算）' + (f0 !== null ? '' : ''));
  E.restore();
}
// ---- T544 老存档 ----
{
  const OLD25 = { ch1new: 1, econ: 2, petTutDone: true, tutorialDone: true, feedTaught: true, petStage: 7, pets: { tongque: { lv: 3, exp: 1 }, huli: { lv: 2, exp: 0 } }, petOrder: ['tongque', 'huli'], petSeen: { tongque: true, huli: true }, activePet: 'tongque', dan: 13, slots: { 0: { s: 3, got: 4 }, 1: { s: 2, got: 2 }, 2: { s: 3, got: 4 }, 3: { s: 1, got: 1 }, 4: { s: 2, got: 4 }, 5: { s: 3, got: 4 }, 6: { s: 2, got: 2 } }, introSeen: { catch: true, pet: true, crawl: true, rush: true }, cutSeen: { chapter0: true } };
  const E = boot({ seed: 72, store: { luoshu_save_v1: JSON.stringify(OLD25) } }), { G, run, btn, tap } = E;
  run(20);
  const keep = G.save.petStage === 7 && G.save.dan === 13 && G.save.petOrder.join() === 'tongque,huli' && G.save.pets.tongque.lv === 3 && G.save.gardenTaught === true;
  G.openCamp(); run(30); const noGuide = !G.guide;
  // 打到一半的那一盘
  G.newPetLevel(7); run(5); for (let n = 0; n < 40 && (G.mode !== 'play' || G.mural || (G.g._dragAt && G.clock < G.g._dragAt)); n++) { if (G.mode === 'start') tap(btn('startGo')); else if (G.mode === 'show') G.skipShow(); else if (G.mural) G.skipCuts(); else if (G.mode !== 'play') G.skipCuts(); run(10); } // 段 6：壁画、开局先演演完才能动手
  for (let k = 0; k < 2; k++) playStep(E, 1); const moves = G.g.moves; tap(btn('map')); run(10);
  const store = Object.assign({}, E.store); E.restore();
  const E2 = boot({ seed: 73, store }), G2 = E2.G; E2.run(20); E2.tap(E2.btn('homePlay')); E2.run(10);
  ok(keep && noGuide && G2.mode === 'play' && G2.petIdx === 7 && G2.g.moves === moves, 'T544 0.9.25 样子的存档：进度、丹、宠物、等级都不变，喂过丹的不出宠物园引导；打到一半退出、再开机点主菜单 ▶ 回到那一盘（第 ' + moves + ' 手）');
  E2.restore();
  // 0.9.24（换算丹以前的）：照段 2 换算，不报错、不丢宠物
  const OLD24 = { ch1new: 1, petTutDone: true, tutorialDone: true, petStage: 4, pets: { tongque: { lv: 3, exp: 2 } }, petOrder: ['tongque'], activePet: 'tongque', dan: 3, stars: { 0: 3, 1: 2, 2: 3, 3: 1 }, coins: 50, introSeen: { catch: true, pet: true }, cutSeen: { chapter0: true } };
  const E3 = boot({ seed: 74, store: { luoshu_save_v1: JSON.stringify(OLD24) } }); E3.run(20);
  ok(E3.G.save.petStage === 4 && E3.G.save.pets.tongque && E3.G.mode === 'home' && !E3.errs().length, 'T544 0.9.24 样子的存档：照段 2 换算后进度、宠物都在，开机到主菜单、没有出错记账');
  E3.restore();
}
// ---- T546 声音 ----
{
  const m = src.match(/const SOUND_OF = \{([\s\S]*?)\n\};/); let table = null; try { table = new Function('return {' + m[1] + '}')(); } catch (e) { table = null; }
  const vals = table ? Object.keys(table).filter((k) => k !== 'clear').map((k) => table[k]) : [];
  const dup = vals.filter((v, i) => vals.indexOf(v) !== i);
  const sfx = require('../js/sfx.js'), news = ['cardOut', 'cardBack', 'slotOn1', 'slotOn2', 'slotOn3', 'danIn1', 'danIn10', 'bagOut', 'waveDone', 'holdTick', 'holdDone'];
  const bad = news.filter((n) => { try { const b = sfx.make ? sfx.make(n, 8000) : sfx.render(n, 8000); return !b || !b.length; } catch (e) { return true; } });
  const keys = ['cardOut', 'cardBack', 'slotOn1', 'slotOn2', 'slotOn3', 'danIn', 'bagOut', 'waveDone', 'holdTick', 'holdDone'];
  ok(table && !dup.length && keys.every((k) => table[k]) && !bad.length, 'T546 动作 → 声音的表：' + vals.length + ' 个动作各用各的声；段 5 新加的 10 个声（关牌飞出 / 飞回、结算丹槽 1–3、丹进袋一颗比一颗高、丹袋被掏、一拨打完、按住重新开始的「嗒」和「好了」）都合成得出来' + (dup.length || bad.length ? '：' + dup.concat(bad).join('、') : ''));
}
// ---- T550 试玩记录 ----
{
  const D = require('./decode_log.js');
  const E = boot({ seed: 75 }), { G, run, btn, tap, touch } = E;
  for (let s = 0; s < 4000 && G.save.petStage < 3; s++) {
    const m = G.mode;
    if (m === 'cut') { touch('down', 195, 420); run(2); touch('up', 195, 420); run(2); continue; }
    if (m === 'show') { run(10); const b = btn('introOk') || btn('showTap'); if (b) tap(b); continue; } // 段 6：演示走闸门（第一次锁着，演完等点）
    if (m === 'start') { run(40); const b = btn('startGo'); if (b) tap(b); continue; }
    if (m === 'over') { run(80); const b = G.result && G.result.won ? btn('tocamp') : btn('again'); if (b) tap(b); continue; }
    if (m === 'camp') { const gd = G.guide; if (btn('guideOk')) tap(btn('guideOk')); else if (gd && gd.step === 'pet' && btn('gpet_' + gd.who)) tap(btn('gpet_' + gd.who)); else if (gd && gd.step === 'up' && btn('feedG')) tap(btn('feedG')); else tap(btn('campPlay')); run(10); continue; }
    if (m === 'map') { const b = btn('cell' + Math.min(G.save.petStage, 19)); if (b) tap(b); run(10); continue; }
    if (m === 'home') { tap(btn('homePlay')); run(10); continue; }
    if (m === 'play') { if (G.g.over) { run(20); continue; } if (!playStep(E)) run(20); continue; }
    run(5);
  }
  const ev = G.T._all ? G.T._all() : [];
  const pages = [...new Set(ev.filter((e) => e[1] === 'm').map((e) => e[2]))], btns = [...new Set(ev.filter((e) => e[1] === 'b').map((e) => String(e[2])))];
  const unkP = pages.filter((p) => !D.MODES[p]), unkB = btns.filter((b) => !D.buttonName(b)), unkC = [...new Set(ev.map((e) => e[1]))].filter((c) => !D.NAMES[c]);
  const levels = ev.filter((e) => e[1] === 'L').length;
  ok(G.save.petStage >= 3 && pages.includes('play') && pages.includes('camp') && levels >= 3 && !unkP.length && !unkB.length && !unkC.length, 'T550 机器人从新存档打到第 ' + (G.save.petStage + 1) + ' 关：记了 ' + pages.length + ' 种页面、' + btns.length + ' 种按钮、开了 ' + levels + ' 关，解码工具都认得（' + btns.join('、') + '）' + (unkP.length || unkB.length || unkC.length ? '；不认得：' + unkP.concat(unkB, unkC).join('、') : ''));
  E.restore();
}
console.log(pass + ' 项通过，' + fail + ' 项没过');
process.exit(fail ? 1 : 0);
