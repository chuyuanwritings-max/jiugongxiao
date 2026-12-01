// 段 5 布局表 2.0 的总检查（细设计第二节第 3、4 条；第四节 T502、T506–T511；段 4 的 T414 并进来）
// T509 编辑器存回去不走样：每个零件「屏幕位置 → 设计稿 → 屏幕位置」往返差 ≤ 0.5；旧 layout.json 换算后主菜单 ▶ 位置差 ≤ 1、另 5 个进了备份
// T510 总检查：不出框、不叠、不压胶囊、点得到、不进横杠、数字不出牌（三种尺寸 × 34 个画面状态）；T502 每种尺寸胶囊再挪 3 种位置
// T506 画的都在登记过的框里；T507 挪框跟着走；T508 画页面的函数里不直接碰屏幕宽高、顶边；T511 画面上的字只剩名单里的
// 用法：node test/seg5_layout.js [--quick]（quick：胶囊挪位只跑 390×844）
const fs = require('fs'), path = require('path');
const L5 = require('./seg5_lib.js');
const { ok, done } = L5.counter();
const quick = process.argv.includes('--quick');
// 已经照段 5 重排过的画面（sceneName）。每排完一页加进来；全部排完就是七页
const DONE = ['play', 'start', 'over', 'camp', 'map', 'home', 'settings'];
// T508：画页面的 11 个函数
const PAGE_FNS = ['drawStageHud', 'drawDanSlots', 'drawRushHud', 'drawStartCard', 'drawPetOver', 'drawCamp', 'drawChapter', 'chapterCell', 'drawHome', 'drawHomeButtons', 'drawSettings'];
const FN_DONE = { drawStageHud: 'play', drawDanSlots: 'play', drawRushHud: 'play', drawStartCard: 'start', drawPetOver: 'over', drawCamp: 'camp', drawChapter: 'map', chapterCell: 'map', drawHome: 'home', drawHomeButtons: 'home', drawSettings: 'settings' };
const TEXT_OK = /^(九宫捉妖|爆爆小妖|放映室|试玩版 [\d.]+|\d{1,2}|隐私指引|测试员模式.*|把试玩记录发给 Cc.*|复制文字|编号 .*|屏 .*|已复制.*|在弹出.*|弹窗里.*|复制失败.*|记录打不了包.*)$/;
// 在网页里跑：这一帧所有登记过的零件 + 它们的框
const COLLECT = () => {
  const G = window.__game, LY = G.LY, used = G.LY.used, out = [], mode = G.mode === 'intro' ? 'play' : G.mode;
  Object.keys(used).forEach((id) => {
    const u = used[id], d = LY.DEFS[id] || {};
    if (!(u.screen === mode || u.screen === '*')) return;
    let F = null;
    if (d.frame === 'sys') { const c = LY.capsule(); F = { x: 0, y: c.top - 6, w: c.left, h: c.bottom - c.top + 12 }; }
    else if (d.frame && d.frame !== 'page' && !d.v1) F = used[d.frame] || LY.frame(d.frame);
    out.push({ id, x: u.x, y: u.y, w: u.w, h: u.h, layer: u.layer, tap: u.tap, box: u.box, lock: u.lock, frame: d.frame, F: d.ay === 'a' ? null : F, dyn: !!d.dyn }); // 贴在框下面的（关牌的 ▶）不查在不在框里
  });
  const all = Object.keys(used).map((id) => ({ id, x: used[id].x, y: used[id].y, w: used[id].w, h: used[id].h }));
  return { mode, els: out, all, cap: LY.capsule(), body: LY.body(), safe: G.safe, W: G.W, H: G.H, buttons: G.buttons() };
};
function check(s, tag) {
  const bad = [], cap = s.cap, C = { x: cap.left - 6, y: cap.top - 6, w: cap.right - cap.left + 12, h: cap.bottom - cap.top + 12 };
  const els = s.els;
  els.forEach((a, i) => {
    if (a.F && !a.box && !L5.inside(a, a.F, 0.6)) bad.push(a.id + ' 出了它的框 ' + a.frame);
    if (a.x < -0.5 || a.y < -0.5 || a.x + a.w > s.W + 0.5 || a.y + a.h > s.H + 0.5) bad.push(a.id + ' 出了屏幕');
    if (!a.box && L5.hit(a, C)) bad.push(a.id + ' 压着胶囊');
    if (!a.box && s.safe.bottom > 0 && a.y + a.h > s.H - s.safe.bottom + 0.5) bad.push(a.id + ' 伸进底部横杠');
    if (a.tap && !a.box) { const b = s.buttons.find((b) => b.x <= a.x + a.w / 2 && b.x + b.w >= a.x + a.w / 2 && b.y - 4 <= a.y + a.h / 2 && b.y + b.h + 6 >= a.y + a.h / 2); const hw = b ? b.w : a.w, hh = b ? b.h + 10 : a.h; if (Math.min(hw, a.w >= 44 ? 99 : hw) < 44 - 0.5 || hh < 44 - 0.5) bad.push(a.id + ' 可点范围不到 44（' + Math.round(hw) + '×' + Math.round(hh) + '）'); }
    for (let j = i + 1; j < els.length; j++) {
      const b = els[j]; if (a.box || b.box || a.layer !== b.layer) continue;
      if (a.frame === b.id || b.frame === a.id) continue; // 一个量在另一个里面
      if (a.frame !== b.frame && !(a.frame === 'body' && b.frame === 'body')) { if (!(a.tap && b.tap)) continue; } // 不同框的零件只查两个能点的不重叠
      if (L5.hit(a, b)) bad.push(a.id + ' 和 ' + b.id + ' 叠了');
    }
  });
  // 能点的被上一层盖住
  const top = Math.max(0, ...els.map((e) => e.layer));
  if (top > 0) els.filter((e) => e.tap && e.layer < top).forEach((a) => { if (els.some((b) => b.layer === top && !b.tap && L5.hit(a, b))) bad.push(a.id + ' 被上一层盖住了还能点'); });
  return bad.map((b) => tag + ' ' + b);
}
(async () => {
  const browser = await L5.launch();
  // ---- T508：搜代码 ----
  {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'main.js'), 'utf8'), bad = [];
    PAGE_FNS.filter((f) => DONE.includes(FN_DONE[f])).forEach((f) => {
      const i = src.indexOf('\nfunction ' + f + '('); if (i < 0) { bad.push(f + ' 找不到'); return; }
      let k = src.indexOf('{', i), dep = 0, j = k; for (; j < src.length; j++) { if (src[j] === '{') dep++; else if (src[j] === '}') { dep--; if (!dep) break; } }
      const body = src.slice(k, j).replace(/\/\/[^\n]*/g, '').replace(/'[^'\n]*'/g, "''");
      const m = body.match(/\b(W|H)\b(?!\s*:)|L\.top|uiTop\(|PAGE_TOP|contentTop\(|contentBottom\(/g);
      if (m) bad.push(f + '：' + [...new Set(m)].join(' '));
    });
    ok(!bad.length, 'T508 画页面的函数（' + PAGE_FNS.filter((f) => DONE.includes(FN_DONE[f])).length + ' 个）里不直接碰屏幕宽、屏幕高、顶边' + (bad.length ? '：' + bad.join('；') : ''));
  }
  // ---- T509：往返；旧 layout.json 换算 ----
  {
    const page = await L5.open(browser, 390, 844);
    const r = await page.evaluate(() => {
      const G = window.__game, LY = G.LY, bad = [], keep = LY.getData();
      const sizes = [[375, 667, { top: 20, bottom: 0, capsule: { left: 281, top: 24, right: 368, bottom: 56 } }], [390, 844, G.safe], [412, 915, { top: 32, bottom: 0, capsule: { left: 318, top: 48, right: 405, bottom: 80 } }]];
      let n = 0;
      sizes.forEach(([w, h, sf]) => {
        LY.setSafe(w, h, sf); LY.setFrame('board', { x: 2, y: 181, w: w - 4, h: w - 4 }); LY.setFrame('tray', { x: 8, y: 575, w: w - 16, h: 170 }); LY.setFrame('petslot', { x: w - 90, y: 600, w: 80, h: 140 });
        Object.keys(LY.DEFS).forEach((id) => {
          const d = LY.DEFS[id]; if (d.frame === 'sys' || d.frame === 'page' || d.dyn || d.ring) return;
          if (d.frame === 'camp.bubble') LY.setDyn('camp.bubble', { x: 40, y: 300, w: 168, h: 64 });
          const a = LY.rect(id), dz = LY.toDesign(id, a); const was = LY.getData(); LY.setData(Object.assign({}, was, { [id]: dz })); const b = LY.rect(id); LY.setData(was);
          const e = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.w - b.w), Math.abs(a.h - b.h)); n++;
          if (e > 0.5) bad.push(w + '×' + h + ' ' + id + ' 差 ' + e.toFixed(2));
          // 挪 (+20, +12) 存回去再读：屏幕上正好挪了那么多
          const moved = { x: a.x + 20, y: a.y + 12, w: a.w, h: a.h }, dm = LY.toDesign(id, moved); LY.setData(Object.assign({}, was, { [id]: dm })); const c = LY.rect(id); LY.setData(was);
          if (Math.abs(c.x - moved.x) > 0.5 || Math.abs(c.y - moved.y) > 0.5) bad.push(w + '×' + h + ' ' + id + ' 挪了存回去差 ' + (c.x - moved.x).toFixed(1) + ',' + (c.y - moved.y).toFixed(1));
        });
      });
      LY.setData(keep);
      return { bad, n };
    });
    ok(r.n > 100 && !r.bad.length, 'T509 ' + r.n + ' 个零件 × 尺寸：屏幕 → 设计稿 → 屏幕往返差 ≤ 0.5，挪了存回去也对' + (r.bad.length ? '：' + r.bad.slice(0, 5).join('；') : ''));
    const { convert } = require('../tools/layout_v1to2.js');
    const old = { version: 1, elements: { 'home.main': { x: 99, y: 668, w: 192, h: 40 }, 'home.bar': { x: 15, y: 740, w: 360, h: 56 }, 'map.boss': { x: 16, y: 468, w: 360, h: 120 }, 'map.train': { x: 16, y: 592, w: 360, h: 40 }, 'map.play': { x: 16, y: 644, w: 360, h: 60 }, 'map.bar': { x: 15, y: 732, w: 360, h: 56 } } };
    const cv = convert(old);
    const hp = await page.evaluate((el) => { const G = window.__game, LY = G.LY, was = LY.getData(); LY.setSafe(390, 844, G.safe); LY.setData(el); const r = LY.rect('home.play'); LY.setData(was); return r; }, cv.layout.elements);
    ok(Math.abs(hp.x - 99) <= 1 && Math.abs(hp.y - 668) <= 1 && Math.abs(hp.w - 192) <= 1 && Math.abs(hp.h - 40) <= 1 && Object.keys(cv.bak.elements).length === 5, 'T509 旧 layout.json 读进来：主菜单 ▶ 在 390×844 上还是 99, 668 192×40（' + [hp.x, hp.y, hp.w, hp.h].map(Math.round).join(', ') + '），另 5 个进了备份');
    const cur = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'layout.json'), 'utf8'));
    ok(cur.version === 2 && fs.existsSync(path.join(__dirname, '..', 'tools', 'layout.v1.bak.json')), 'T509 原型/layout.json 已经是 version 2，备份在 tools/layout.v1.bak.json（微信包不带 tools）');
    await page.close();
  }
  // ---- T510 / T502 / T506 / T507 / T511：34 个画面状态 ----
  const states = L5.STATES.filter((st) => DONE.includes(modeOf(st[0])) && !(L5.SEG6_STATES || []).includes(st[0]) && st[0] !== '宠物园_演示板开着'); // 段 6 的 12 个演示画面由 seg6 的测试和三尺寸截图查；「宠物园_演示板开着」段 6 起演示板换成闸门放的 G-环（mode show），由 seg6_gain T636 和截图查
  const allBad = [], drawBad = [], moveBad = [], textBad = [];
  for (const [w, h] of L5.VPS) {
    for (const [cname, cf] of L5.CAP_VARIANTS) {
      if (cname !== '表里' && quick && w !== 390) continue;
      const page = await L5.open(browser, w, h, cname === '表里' ? null : cf);
      for (const st of states) {
        await L5.setState(page, st, 900);
        await page.evaluate(() => { const G = window.__game; G.freeze(true); G.setDrawLog(true); G.redraw(); });
        const s = await page.evaluate(COLLECT);
        if (s.mode !== modeOf(st[0])) { allBad.push(w + '×' + h + ' ' + st[0] + ' 摆不出来（停在 ' + s.mode + '）'); await page.evaluate(() => window.__game.freeze(false)); continue; }
        allBad.push(...check(s, w + '×' + h + ' 胶囊' + cname + ' ' + st[0]));
        if (cname === '表里') {
          // T506：画图记录里每样东西（中心）都落在本页某个登记过的零件里
          const log = await page.evaluate(() => window.__game.drawLog.slice());
          const boxes = s.all.concat([{ x: 0, y: 0, w: 0, h: 0 }]); // 盖在关里上面的页（关牌、结算）：底下关里的零件也算
          log.filter((e) => ['text', 'counter', 'mon', 'pet', 'dan', 'wave', 'ring', 'brief'].includes(e.what) && !e.fly).forEach((e) => { const cx = e.x + (e.w || 0) / 2, cy = e.y + (e.h || 0) / 2; if (!boxes.some((b) => cx >= b.x - 2 && cx <= b.x + b.w + 2 && cy >= b.y - 2 && cy <= b.y + b.h + 2)) drawBad.push(w + '×' + h + ' ' + st[0] + ' ' + e.what + (e.s ? '「' + e.s + '」' : e.id ? ' ' + e.id : '') + ' @' + Math.round(cx) + ',' + Math.round(cy)); });
          // T511：字只剩名单里的
          log.filter((e) => e.what === 'text').forEach((e) => { if (!TEXT_OK.test(e.s)) textBad.push(st[0] + '「' + e.s + '」'); });
          // T507：每个能拖的零件挪 (+20, +12)，框里画的东西跟着挪一样多，别的零件不动（只在 390×844 跑）
          if (w === 390) {
            const mv = await page.evaluate(() => {
              const seg = (d, lay) => { const i = d.findIndex((e) => e.what === 'layer'); return i < 0 ? d : lay ? d.slice(i) : d.slice(0, i); }; // 浮在上面的一层（关牌、结算板、气泡）只看那一层自己画的；底下的零件只看底下画的
              const G = window.__game, LY = G.LY, bad = []; G.drawLog.length = 0; G.redraw(); const base = JSON.parse(JSON.stringify(LY.used)), log0a = G.drawLog.slice(), keep = LY.getData();
              const mode = G.mode === 'intro' ? 'play' : G.mode;
              const ids = Object.keys(base).filter((id) => { const d = LY.DEFS[id]; return d && (d.screen === mode) && d.frame !== 'sys' && d.frame !== 'page' && !d.dyn && !d.lock && !d.box && !d.ring; });
              const inR = (e, r) => { const cx = e.x + (e.w || 0) / 2, cy = e.y + (e.h || 0) / 2; return cx >= r.x - 1 && cx <= r.x + r.w + 1 && cy >= r.y - 1 && cy <= r.y + r.h + 1; };
              const kids = (id) => Object.keys(base).filter((k) => { if (LY.DEFS[k] && (LY.DEFS[k].inside || []).includes(id)) return true; /* 0.9.27：量在页面报的小框里（剪影量在某一格里），那一格在 inside 写的零件里，跟着它挪 */ let f = LY.DEFS[k] && LY.DEFS[k].frame, n = 0; while (f && n++ < 6) { if (f === id) return true; f = LY.DEFS[f] && LY.DEFS[f].frame; } return false; });
              ids.forEach((id) => {
                LY.setData(keep); G.redraw(); const r0 = base[id], dz = LY.toDesign(id, { x: r0.x + 20, y: r0.y + 12, w: r0.w, h: r0.h }, r0.variant || undefined);
                LY.setData(Object.assign({}, keep, { [id]: dz })); G.drawLog.length = 0; G.redraw();
                const now = JSON.parse(JSON.stringify(LY.used)), lay = base[id].layer, log0 = seg(log0a, lay), log1 = seg(G.drawLog.slice(), lay), sub = kids(id).concat([id]);
                Object.keys(base).forEach((k) => { if (!now[k]) return; const want = sub.includes(k) ? 1 : 0; const dx = now[k].x - base[k].x, dy = now[k].y - base[k].y; if (Math.abs(dx - 20 * want) > 0.6 || Math.abs(dy - 12 * want) > 0.6) bad.push(id + ' 挪了，' + k + ' 跟着挪了 ' + dx.toFixed(1) + ',' + dy.toFixed(1)); });
                const before = log0.filter((e) => ['text', 'counter', 'mon', 'pet', 'dan', 'wave', 'brief'].includes(e.what) && inR(e, r0) && !sub.slice(0, -1).some((k) => base[k] && inR(e, base[k])));
                before.forEach((e) => { if (!log1.some((f) => f.what === e.what && Math.abs(f.x - e.x - 20) <= 0.6 && Math.abs(f.y - e.y - 12) <= 0.6)) bad.push(id + ' 里的 ' + e.what + (e.s ? '「' + e.s + '」' : '') + ' 没跟着挪'); });
              });
              LY.setData(keep); G.redraw();
              return bad;
            });
            moveBad.push(...mv.map((m) => st[0] + '：' + m));
          }
        }
        await page.evaluate(() => { const G = window.__game; G.setDrawLog(false); G.freeze(false); });
      }
      if (page.errs.length) allBad.push(w + '×' + h + ' 胶囊' + cname + ' 报错：' + page.errs[0]);
      await page.close();
    }
  }
  ok(!allBad.length, 'T510 / T502 ' + states.length + ' 个画面状态 × 三种尺寸 × 胶囊 4 种位置：不出框、不叠、不压胶囊、点得到、不进横杠' + (allBad.length ? '：' + [...new Set(allBad)].slice(0, 8).join('；') + (allBad.length > 8 ? ' 等 ' + allBad.length + ' 处' : '') : ''));
  ok(!drawBad.length, 'T506 画的都在登记过的框里' + (drawBad.length ? '：' + [...new Set(drawBad)].slice(0, 8).join('；') + (drawBad.length > 8 ? ' 等 ' + drawBad.length + ' 处' : '') : ''));
  ok(!moveBad.length, 'T507 挪框跟着走（390×844，每个能拖的零件挪 +20, +12）' + (moveBad.length ? '：' + [...new Set(moveBad)].slice(0, 8).join('；') + (moveBad.length > 8 ? ' 等 ' + moveBad.length + ' 处' : '') : ''));
  ok(!textBad.length, 'T511 画面上的字只剩名单里的（游戏名、版本号、章页关号、隐私指引、试玩版那一块）' + (textBad.length ? '：' + [...new Set(textBad)].slice(0, 8).join('；') : ''));
  // 数字不出牌：计数器上的数字查到 99
  {
    const page = await L5.open(browser, 375, 667);
    const r = await page.evaluate(() => { const c = document.createElement('canvas').getContext('2d'), bad = []; [20, 28, 30, 32, 36, 40, 44].forEach((h) => { c.font = 'bold ' + Math.round(h * 0.6) + 'px "PingFang SC", sans-serif'; const w = c.measureText('99').width + 6; if (w > h * 2.25 - h * 1.18) bad.push(h); }); return bad; });
    ok(!r.length, 'T510 数字不出牌：计数器（20–44 高）写 99 都在牌里' + (r.length ? '：' + r.join('、') : ''));
    await page.close();
  }
  await browser.close();
  process.exit(done() ? 1 : 0);
})();
function modeOf(name) { return name.startsWith('主菜单') ? 'home' : name.startsWith('章页') ? 'map' : name.startsWith('宠物园') ? 'camp' : name.startsWith('关牌') ? 'start' : name.startsWith('关里') ? 'play' : name.startsWith('结算') ? 'over' : 'settings'; }
