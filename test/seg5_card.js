// 段 5 第 4 步：进关卡片 = 关牌（细设计三-2，第四节 T518–T521）
// T518 关牌只有三样：20 关逐关开关牌，牌里画的只有任务计数器、怪和障碍、宠物和等级珠、▶；没有关号、丹、角、香、字
// T519 关牌第二行和关卡表对得上：每拨几只、哪种，和关卡表一样；抓怪的关各拨加起来 = 任务的数；障碍数 = 盘上的数
// T520 带对的发光：第 12 关（有土堆）小穿山甲有光、小铜雀没有；第二行的土堆和它同一拍亮
// T521 换宠物不坏：连点换宠物 5 次，开场音只响 1 次；教换宠物那两下照旧走得通
const L5 = require('./seg5_lib.js');
const LVI = require('../js/levelinfo.js'), PLV = require('../js/petlevels.js');
const { ok, done } = L5.counter();
const inR = (e, r) => { const cx = e.x + (e.w || 0) / 2, cy = e.y + (e.h || 0) / 2; return cx >= r.x - 1 && cx <= r.x + r.w + 1 && cy >= r.y - 1 && cy <= r.y + r.h + 1; };
(async () => {
  const browser = await L5.launch();
  for (const [w, h] of L5.VPS) {
    const page = await L5.open(browser, w, h), tag = w + '×' + h;
    const bad18 = [], bad19 = [];
    for (let i = 0; i < 20; i++) {
      await L5.setState(page, ['', L5.SAVE(), '(G) => { G.newPetLevel(' + i + '); G.CUT.clear(); }'], 1100);
      const r = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true, { tiles: true }); G.redraw(); const d0 = G.drawLog.slice(), li = d0.findIndex((e) => e.what === 'layer' && e.name === 'card'), d = li >= 0 ? d0.slice(li) : d0; G.setDrawLog(false); return { d, u: JSON.parse(JSON.stringify(G.LY.used)), mode: G.mode, btn: G.buttons().map((b) => b.id) }; });
      if (r.mode !== 'start') { bad18.push('第 ' + (i + 1) + ' 关没出关牌（' + r.mode + '）'); continue; }
      const P = r.u['card.panel'], inside = r.d.filter((e) => inR(e, P));
      const kinds = [...new Set(inside.map((e) => e.what))].filter((k) => !['counter', 'mon', 'pet', 'pips', 'brief', 'glow', 'tile', 'star', 'layer', 'cardFly', 'tape', 'slab', 'btn', 'litBar', 'petVeil', 'rushFrame'].includes(k)); // rushFrame：收尾块冲锋关关牌外面跟着鼓点变粗变细的实心光框（画法记录，不是内容）；petVeil：新皮肤第 4 块没选中的宠物身上那层面板色细纹（画法记录，不是内容）；tape：新皮肤关牌上沿的章节色胶带（规矩表第八节第 2 条，装饰，不是内容）；slab / btn / litBar：新皮肤第 3 块牌子本身和 ▶ 的底子（画法记录，不是内容）
      const texts = inside.filter((e) => e.what === 'text').map((e) => e.s), counters = [...new Set(inside.filter((e) => e.what === 'counter').map((e) => e.id))];
      if (kinds.length || texts.length || counters.join() !== 'card_task' || inside.some((e) => e.what === 'dan')) bad18.push('第 ' + (i + 1) + ' 关：' + kinds.concat(texts).concat(counters).join('、'));
      if (!r.btn.includes('startGo')) bad18.push('第 ' + (i + 1) + ' 关没有 ▶');
      // T519
      const info = LVI.levelInfo(PLV[i]), M = r.u['card.mons'], mons = r.d.filter((e) => e.what === 'mon' && inR(e, M)), tiles = r.d.filter((e) => e.what === 'brief' && (e.kind === 'metal' || e.kind === 'dirt') && inR(e, M));
      const want = info.boss ? 1 : info.waves.reduce((a, wv) => a + wv.reduce((b, x) => b + x.n, 0), 0);
      const obs = info.obstacles.metal + info.obstacles.dirt;
      const task = r.d.find((e) => e.what === 'counter' && e.id === 'card_task');
      if (mons.length !== want || tiles.length !== obs || !task || task.n !== info.task.n) bad19.push('第 ' + (i + 1) + ' 关：脸 ' + mons.length + '/' + want + '、障碍 ' + tiles.length + '/' + obs + '、任务 ' + (task && task.n) + '/' + info.task.n);
      if (info.task.key === 'monster' && want !== PLV[i].goal.monster) bad19.push('第 ' + (i + 1) + ' 关各拨加起来 ' + want + ' ≠ 任务 ' + PLV[i].goal.monster);
    }
    ok(!bad18.length, tag + ' T518 20 关的关牌里只有任务计数器、怪和障碍、宠物和等级珠、▶：没有关号、丹、角、香、字' + (bad18.length ? '：' + bad18.slice(0, 4).join('；') : ''));
    ok(!bad19.length, tag + ' T519 20 关关牌第二行：每拨几只、障碍几块、任务的数都和关卡表一样' + (bad19.length ? '：' + bad19.slice(0, 4).join('；') : ''));
    if (w === 390) {
      // T520 第 12 关：小穿山甲（baozhu）发光，土堆同一拍亮
      await L5.setState(page, ['', L5.SAVE({ petStage: 11, pets: { tongque: { lv: 4, exp: 0 }, baozhu: { lv: 3, exp: 0 } }, petOrder: ['tongque', 'baozhu'], slots: L5.slots(11) }), '(G) => { G.newPetLevel(11); G.CUT.clear(); }'], 1100);
      const gl = await page.evaluate(async () => { const G = window.__game, out = []; for (let n = 0; n < 4; n++) { G.setDrawLog(true, { tiles: true }); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); out.push({ glow: d.filter((e) => e.what === 'glow').map((e) => e.id + ':' + e.phase), dirt: d.filter((e) => e.what === 'brief' && e.kind === 'dirt').map((e) => e.glow) }); await new Promise((r) => setTimeout(r, 300)); } return out; });
      const okGlow = gl.every((o) => o.glow.length === 1 && o.glow[0].startsWith('baozhu') && o.dirt.length === 2 && o.dirt.every((x) => x === 1));
      ok(okGlow, tag + ' T520 第 12 关：小穿山甲发光、小铜雀不发光，两块土堆同一拍一起亮' + (okGlow ? '' : '：' + JSON.stringify(gl[0])));
      // T521 连点换宠物 5 次：开场音只响 1 次；关牌照旧在
      await L5.setState(page, ['', L5.SAVE({ petStage: 11, slots: L5.slots(11) }), '(G) => { window.__stings = 0; const s0 = G.bgm.sting; G.bgm.sting = (...a) => { window.__stings++; return s0.apply(G.bgm, a); }; G.newPetLevel(11); G.CUT.clear(); }'], 1100);
      for (let n = 0; n < 5; n++) { const id = n % 2 ? 'cardPet_tongque' : 'cardPet_baozhu'; await L5.click(page, id); await page.waitForTimeout(200); }
      const st = await page.evaluate(() => ({ stings: window.__stings, mode: window.__game.mode, act: window.__game.save.activePet }));
      ok(st.stings === 1 && st.mode === 'start' && st.act === 'baozhu', tag + ' T521 连点换宠物 5 次：开场音只响 ' + st.stings + ' 次，关牌还在，最后带的是点的那只（' + st.act + '）');
      // 教换宠物：先指新来的，点了再指回原来那只，点回去教完
      await L5.setState(page, ['', L5.SAVE({ petStage: 11, slots: L5.slots(11), pets: { tongque: { lv: 4, exp: 0 }, baozhu: { lv: 1, exp: 0 } }, petOrder: ['tongque', 'baozhu'], activePet: 'tongque', switchTeach: { id: 'baozhu', step: 0 } }), '(G) => { G.newPetLevel(11); G.CUT.clear(); }'], 1100);
      await L5.click(page, 'cardPet_baozhu'); await page.waitForTimeout(250);
      const s1 = await page.evaluate(() => JSON.stringify(window.__game.save.switchTeach));
      await L5.click(page, 'cardPet_tongque'); await page.waitForTimeout(250);
      const s2 = await page.evaluate(() => window.__game.save.switchTeach);
      const many = await page.evaluate(() => window.__game.save.petOrder.length > 2); // 段 6（O04）：第三只起每来一只新的只指「点新的」一下，不再指回去
      ok(many ? s1 === undefined && !s2 : /"step":1/.test(s1) && !s2, tag + ' T521 教换宠物：' + (many ? '已经有三只以上：点了新来的就教完（O04）' : '点了新来的再指回原来那只（' + s1 + '），点回去教完'));
    }
    ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
    await page.close();
  }
  await browser.close();
  process.exit(done() ? 1 : 0);
})();
