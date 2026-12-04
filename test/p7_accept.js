// 段 7 块 D 总验收（台账 R-101、R-102；全量设计第 291–295 条之后、出 0.9.27 之前）。假微信（test/wx-env.js），新存档，机器人真触摸。
//   一、R-102：三种屏 375×667、390×844、412×915 各从新存档打到第 20 关打完：不抛错、不卡死、没有出错记账、控制台没报错、
//       画面上的字没有 undefined / NaN / null / [object、字和按钮没出屏（演示画面不算，演示有滑进滑出）、按钮互相不压。
//   二、R-101：打的同时把每一声（P.sound）、每一下震动（wx.vibrateShort）、每一条试玩记录、每一次落块 / 用技能的结果记下来，
//       对上「这件事该有声音、该有震动」：放块、消一排 / 一宫、一下消几排、抓到墨怪、打到头目、墨怪打宠物、宠物技能、升级、进化、
//       赢、输、看广告复活、演示里点一下、点按钮。
//   三、试玩记录一整局：开游戏、切后台、回前台（离开几秒）、停手、换页面、点按钮、开关 / 打完 / 中途退出、拿起放下；
//       上传备用位（test/uplink_spare.md）：level_end n1 / n2 / s1、session_end s1 = 屏幕和胶囊；设置里「复制文字」导出解得开、条数对得上。
//   四、右上角转发：开机就登记（转发给朋友 + 朋友圈），回调给标题和图，点了不给任何东西。
//   五、提审版：把游戏拷到临时目录、PLAYTEST 改成 false（不动仓库里的），打几关、点设置：一笔隐私接口都没有，没有「复制文字」「把记录发给 Cc」、没有笔。
// 用法：node test/p7_accept.js [--quick]（--quick 只打一种屏，给 check-all 以外的人随手跑）；--json 写 /tmp/p7/accept.json（验收报告用）
const fs = require('fs'), path = require('path'), os = require('os');
const { boot, playStep, ROOT } = require('./wx-env.js');
const D = require('./decode_log.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
const QUICK = process.argv.includes('--quick'), JSON_OUT = process.argv.includes('--json');
const VIEWS = [
  { name: '375×667（小屏，一般手）', w: 375, h: 667, seed: 21, skill: 0.6 },
  { name: '390×844（常见屏，手生，会输会复活）', w: 390, h: 844, seed: 22, skill: 0 },
  { name: '412×915（安卓大屏，高手）', w: 412, h: 915, seed: 23, skill: 1 },
].slice(0, QUICK ? 1 : 3).filter((v, i, a) => !process.env.P7VIEW || a.indexOf(v) === +process.env.P7VIEW);
const PLV = require('../js/petlevels.js'), N = PLV.length;
const BAD_TEXT = /undefined|NaN|null|\[object|Infinity/;

function fakeWx() {
  const got = { events: [], lines: [], share: { menu: null, app: null, tl: null } };
  const mgr = { info: (...a) => got.lines.push(a), error: (...a) => got.lines.push(a), setFilterMsg: () => {} };
  return { got, wx: {
    getRealtimeLogManager: () => mgr, reportEvent: (n, d) => got.events.push({ n, d }),
    getNetworkType: (x) => x.success({ networkType: 'wifi' }), onNetworkStatusChange: () => null,
    getAccountInfoSync: () => ({ miniProgram: { envVersion: 'trial' } }), getDeviceInfo: () => ({ platform: 'ios' }),
    onUnhandledRejection: () => null, onMemoryWarning: () => null,
    showShareMenu: (x) => { got.share.menu = x; }, onShareAppMessage: (f) => { got.share.app = f; }, onShareTimeline: (f) => { got.share.tl = f; },
  } };
}
// 字的大概大小（假画布量不了字宽：中文一个字 = 字号，英文数字 0.55 字号）
function textBox(d) {
  const m = /(\d+(?:\.\d+)?)px/.exec(d.f || ''), px = (m ? +m[1] : 16) * (d.k || 1);
  let w = 0; for (const ch of d.s) w += /[\u0000-ÿ]/.test(ch) ? px * 0.55 : px;
  const x = d.al === 'center' ? d.x - w / 2 : d.al === 'right' || d.al === 'end' ? d.x - w : d.x;
  return { x, y: d.y - px / 2, w, h: px };
}
const inter = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

const report = { views: [], feedback: null, log: null, share: null, release: null };
const allRec = []; // 三种屏的 { kind, t, ... } 合在一起分析声音震动

VIEWS.forEach((R, vi) => {
  const f = fakeWx();
  const consoleBad = []; const ce = console.error, cw = console.warn;
  console.error = (...a) => consoleBad.push('error: ' + a.map(String).join(' ').slice(0, 160)); console.warn = (...a) => consoleBad.push('warn: ' + a.map(String).join(' ').slice(0, 160));
  const E = boot({ seed: R.seed, w: R.w, h: R.h, wx: f.wx, timers: true });
  const { G, run, touch, tap, btn, env } = E;
  const P = require(path.join(ROOT, 'js', 'platform.js'));
  const rec = []; const now = () => Date.now();
  const sound0 = P.sound; P.sound = (n, v) => { rec.push({ kind: 's', t: now(), n: String(n), mode: G.mode, lv: G.petIdx + 1 }); return sound0(n, v); };
  const vib0 = global.wx.vibrateShort; global.wx.vibrateShort = (x) => { rec.push({ kind: 'v', t: now(), n: x && x.type, mode: G.mode }); return vib0(x); };
  G.T.onRec((code, data) => rec.push({ kind: 'e', t: now(), code, data: data || [], mode: G.mode, lv: G.petIdx + 1 }));
  const UP = require(path.join(ROOT, 'js', 'uplink.js'));
  const wrapG = (g) => { if (!g || g.__p7) return; g.__p7 = true;
    const pl = g.place, us = g.useSkill;
    g.place = function (...a) { const t = now(), ev = pl.apply(this, a); if (ev) rec.push({ kind: 'place', t, ev: slim(ev), lv: G.petIdx + 1, boss: !!(this.stage && this.stage.goal && this.stage.goal.boss) }); return ev; };
    g.useSkill = function (...a) { const t = now(), ev = us.apply(this, a); if (ev) rec.push({ kind: 'skill', t, ev: slim(ev), lv: G.petIdx + 1, pet: ev.skill && ev.skill.pet }); return ev; }; };
  const slim = (ev) => ({ units: (ev.units || []).length, mon: (ev.collected || []).filter((c) => c.what === 'monster').length, coll: (ev.collected || []).length, big: (ev.bigHits || []).filter((h) => !h.fire || (ev.skill && ev.skill.kind === 'fire')).length, drain: (ev.drain || []).length, win: !!ev.win, counter: (ev.counter || []).length, beat: ev.beat });
  let steps = 0, last = '', same = 0, stuckAt = null, softlock = null, thrown = null, lastMode = '';
  const seen = { revive: 0, evolve: 0, lose: 0, quit: 0, pause: 0, idle: 0, settings: 0, lvBefore: {} };
  const bad = { text: new Map(), offText: new Map(), offBtn: new Map(), overBtn: new Map(), overText: new Map() };
  const offOnce = new Set();
  const note = (m, k, v) => { if (!m.has(k)) m.set(k, v); };
  const scan = () => { // 这一帧画了什么：字、按钮
    const mode = G.mode, ds = E.frameDrawn(), W = R.w, H = R.h;
    ds.forEach((d) => { if (BAD_TEXT.test(d.s)) note(bad.text, mode + '|' + d.s, mode + '「' + d.s + '」'); });
    if (mode === 'show' || mode === 'cut' || G.evoAnim || G.lvScene) return; // 演示 / 进化 / 升级小场面：有滑进滑出，不查出屏和重叠
    const vis = ds.filter((d) => d.s.trim()).map((d) => Object.assign(textBox(d), { s: d.s }));
    // 出屏：1.5 秒后同一个字还在屏外才算（进关时顶栏的数从右边滑进来，一闪而过的不算）
    const outside = (b) => b.x < -2 || b.y < -2 || b.x + b.w > W + 2 || b.y + b.h > H + 2;
    const cand = vis.filter(outside);
    if (cand.length) { // 1.5 秒后再看一眼：还在屏外（同一个字）才算
      E.run(90); const later = E.frameDrawn().filter((d) => d.s.trim()).map((d) => Object.assign(textBox(d), { s: d.s }));
      cand.forEach((b) => { const still = G.mode === mode && later.some((l) => l.s === b.s && outside(l)); if (still) note(bad.offText, mode + '|' + b.s, mode + '「' + b.s.slice(0, 12) + '」(' + Math.round(b.x) + ',' + Math.round(b.y) + ' 宽' + Math.round(b.w) + ')'); else offOnce.add(mode + '「' + b.s.slice(0, 12) + '」'); });
    }
    for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) { const a = vis[i], b = vis[j]; if (a.s === b.s) continue; const o = inter(a, b); if (o > 0.35 * Math.min(a.w * a.h, b.w * b.h)) note(bad.overText, mode + '|' + [a.s, b.s].sort().join('|'), mode + '「' + a.s.slice(0, 10) + '」压「' + b.s.slice(0, 10) + '」'); }
    const bs = G.buttons().filter((b) => b.w * b.h < 0.5 * W * H && b.w > 0 && b.h > 0);
    bs.forEach((b) => { if (b.x < -1 || b.y < -1 || b.x + b.w > W + 1 || b.y + b.h > H + 1) note(bad.offBtn, mode + '|' + b.id, mode + ' ' + b.id + '(' + [b.x, b.y, b.w, b.h].map(Math.round).join(',') + ')'); });
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i], b = bs[j]; if (a.id === b.id) continue; const o = inter(a, b); if (o > 0.25 * Math.min(a.w * a.h, b.w * b.h)) note(bad.overBtn, mode + '|' + [a.id, b.id].sort().join('|'), mode + ' ' + a.id + ' × ' + b.id); }
  };
  const t0 = process.hrtime.bigint();
  try {
    while (G.save.petStage < N && steps++ < 300000) {
      const g = G.g, mode = G.mode; wrapG(g);
      if (mode !== lastMode || steps % 40 === 0) scan(); lastMode = mode;
      if (steps % 200 === 0) UP._tick();
      // 升级、进化：宠物等级变了
      G.save.petOrder.forEach((id) => { const p = G.save.pets[id], k = p.lv + '|' + (p.evo || p.stage || ''); if (seen.lvBefore[id] && seen.lvBefore[id] !== k) rec.push({ kind: 'lvchg', t: now(), id, from: seen.lvBefore[id], to: k }); seen.lvBefore[id] = k; });
      const key = mode + '|' + G.petIdx + '|' + (g && g.moves) + '|' + (g && g.hand.map((p) => (p ? p.id + (p.uses || '') : '-')).join('')) + '|' + G.buttons().map((b) => b.id).join(',');
      same = key === last ? same + 1 : 0; last = key;
      if (same > 300) { stuckAt = key; break; }
      if (mode === 'cut') { touch('down', R.w / 2, R.h / 2); run(2); touch('up', R.w / 2, R.h / 2); continue; }
      if (mode === 'show') { run(10); const b = btn('introOk') || btn('showTap'); if (b) { rec.push({ kind: 'reelTap', t: now() }); tap(b); } continue; }
      if (mode === 'start') { run(10); const b = btn('startGo'); if (b) tap(b); continue; }
      if (mode === 'home') { const b = btn('homePlay'); if (b) tap(b); continue; }
      if (mode === 'map') { if (G.save.petStage === 6 && !seen.settings && btn('settings')) { seen.settings++; tap(btn('settings')); run(10); scan(); if (btn('setBack')) tap(btn('setBack')); run(10); continue; } const b = (btn('play') || btn('cell' + Math.min(G.save.petStage, N - 1))); if (b) tap(b); continue; }
      if (mode === 'ad') { run(10); continue; }
      if (mode === 'camp') {
        if (btn('evoTap')) { tap(btn('evoTap')); run(5); continue; }
        if (btn('guideOk')) { tap(btn('guideOk')); run(5); continue; }
        const act = G.save.activePet || G.save.petOrder[0], fd = btn('feedG'), ev = btn('evolveG');
        if (ev) { seen.evolve++; rec.push({ kind: 'evoTap', t: now() }); tap(ev); } else if (fd && G.save.dan >= G.danToLevel(act)) tap(fd);
        else if (!fd && G.save.dan >= G.danToLevel(act)) { const b = btn('gpet_' + act); if (b) tap(b); else tap(btn('campPlay') || btn('campBack')); } else tap(btn('campPlay') || btn('campBack'));
        run(5); continue;
      }
      if (mode === 'over') {
        run(80); if (G.mode === 'show') continue;
        const r = G.result; if (!r) { stuckAt = '结算页没有结果'; break; }
        let b;
        if (r.won) b = btn('tocamp');
        else { seen.lose++; const rv = btn('revive'), ld = btn('lend'); if (ld) b = ld; else if (rv && Math.random() < 0.5) { b = rv; seen.revive++; } else b = btn('again'); }
        if (!b) { stuckAt = '结算页没有能点的按钮：' + G.buttons().map((x) => x.id).join(','); break; }
        tap(b); run(20); continue;
      }
      if (mode === 'play') {
        if (g.over) { run(20); continue; }
        if (g.stuck()) { softlock = '第 ' + (G.petIdx + 1) + ' 关第 ' + g.moves + ' 手全放不下却没判输'; break; }
        // 试玩记录要的几样（只在第一种屏做，免得三种屏的局数不一样难比）：第 3 关切后台 65 秒、第 4 关停手 15 秒、第 5 关打两手就退回章页
        if (vi === 0 && G.petIdx === 2 && g.moves === 2 && !seen.pause) { seen.pause++; env.hide(); E.advance(65000); env.show(); run(5); }
        if (vi === 0 && G.petIdx === 3 && g.moves === 2 && !seen.idle) { seen.idle++; E.advance(15000); run(5); }
        if (vi === 0 && G.petIdx === 4 && g.moves === 2 && !seen.quit && btn('map')) { seen.quit++; tap(btn('map')); run(20); continue; }
        const r = playStep(E, (G.save.loss || {})[G.petIdx] >= 20 ? 1 : R.skill);
        if (!r) run(30);
        continue;
      }
      if (mode === 'settings') { if (btn('setBack')) tap(btn('setBack')); else run(5); continue; }
      run(5);
    }
    run(200); // 最后一关结算后的声音、震动、上传都跑完
  } catch (e) { thrown = e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : String(e); }
  console.error = ce; console.warn = cw;
  const secs = (Number(process.hrtime.bigint() - t0) / 1e9).toFixed(0), errs = E.errs();
  const tag = R.name;
  ok(!thrown, tag + '：没有抛出异常' + (thrown ? '：' + thrown : ''));
  ok(!stuckAt && !softlock, tag + '：一路没卡住' + (stuckAt ? '——卡在 ' + stuckAt : '') + (softlock ? '——' + softlock : ''));
  ok(G.save.petStage >= N, tag + '：新存档打完第 ' + G.save.petStage + ' 关（目标 ' + N + '），' + steps + ' 步，' + secs + ' 秒');
  ok(!errs.length, tag + '：没有出错记账 X' + (errs.length ? '：' + errs.slice(0, 3).map((e) => e.slice(2, 5).join(' / ')).join(' || ') : ''));
  ok(!consoleBad.length, tag + '：控制台没有 error / warn' + (consoleBad.length ? '：' + consoleBad.slice(0, 3).join(' || ') : ''));
  ok(!bad.text.size, tag + '：画面上的字没有 undefined / NaN / null' + (bad.text.size ? '：' + [...bad.text.values()].slice(0, 5).join('、') : ''));
  ok(!bad.offBtn.size, tag + '：按钮没出屏' + (bad.offBtn.size ? '：' + [...bad.offBtn.values()].slice(0, 6).join('、') : ''));
  ok(!bad.offText.size, tag + '：字没出屏（字宽是估的）' + (bad.offText.size ? '：' + [...bad.offText.values()].slice(0, 6).join('、') : ''));
  console.log('  一闪而过在屏外的字（滑进滑出，只报）：' + [...offOnce].slice(0, 8).join('、'));
  console.log('  按钮互相压着（>25%，只报不判）：' + bad.overBtn.size + ' 对' + (bad.overBtn.size ? '：' + [...bad.overBtn.values()].slice(0, 12).join('、') : ''));
  console.log('  字互相压着（字宽是估的，只报不判）：' + bad.overText.size + ' 对' + (bad.overText.size ? '：' + [...bad.overText.values()].slice(0, 12).join('、') : ''));
  console.log('  输 ' + seen.lose + ' 次、复活 ' + seen.revive + ' 次、进化 ' + seen.evolve + ' 次；声音 ' + rec.filter((x) => x.kind === 's').length + ' 声、震动 ' + rec.filter((x) => x.kind === 'v').length + ' 下');
  report.views.push({ name: R.name, w: R.w, h: R.h, secs: +secs, steps, stage: G.save.petStage, thrown, stuckAt, softlock, errs: errs.length, console: consoleBad.slice(0, 5), badText: [...bad.text.values()], offBtn: [...bad.offBtn.values()], offText: [...bad.offText.values()], overBtn: [...bad.overBtn.values()], overText: [...bad.overText.values()], lose: seen.lose, revive: seen.revive, evolve: seen.evolve });
  rec.forEach((x) => { x.view = vi; allRec.push(x); });

  // ---------- 三、试玩记录一整局（只看第一种屏）----------
  if (vi === 0) {
    const evs = G.T._all(), codes = new Set(evs.map((e) => e[1]));
    const NEED = { o: '开游戏', h: '切后台', s: '回前台', i: '停手', m: '换页面', b: '点按钮', L: '开一关', E: '一关打完', q: '中途退出', p: '拿起', d: '放下成了', k: '用技能块' };
    const miss = Object.keys(NEED).filter((c) => !codes.has(c));
    ok(!miss.length, '试玩记录一整局：' + Object.keys(NEED).map((c) => NEED[c] + (codes.has(c) ? '✓' : '✗')).join(' '));
    const sEv = evs.find((e) => e[1] === 's' && e[2] >= 60), iEv = evs.find((e) => e[1] === 'i' && e[2] >= 10);
    ok(!!sEv && !!iEv, '切后台 65 秒记成「回前台 离开 ' + (sEv && sEv[2]) + ' 秒」，停手 15 秒记成「停手 ' + (iEv && iEv[2]) + ' 秒」');
    const dt = evs.every((e) => Number.isInteger(e[0]) && e[0] >= 0); const oEv = evs.find((e) => e[1] === 'o');
    ok(dt && oEv && oEv[3] === R.w && oEv[4] === R.h, '每条都有时间（离上一条几个 0.1 秒，全是非负整数）；开游戏那条记了屏幕 ' + (oEv && oEv[3] + '×' + oEv[4]));
    const le = f.got.events.filter((e) => e.n === 'level_end'), se = f.got.events.filter((e) => e.n === 'session_end');
    const leOk = le.length >= N && le.every((e) => Number.isInteger(e.d.n1) && e.d.n1 >= 0 && e.d.n1 <= 28 && Number.isInteger(e.d.n2) && e.d.n2 >= -1 && e.d.n2 <= 3600 && ['wr', 'wo', ''].includes(e.d.s1));
    const n1max = Math.max(...le.map((e) => e.d.n1)), wo = le.filter((e) => e.d.s1 === 'wo').length, wr = le.filter((e) => e.d.s1 === 'wr').length, n2s = le.map((e) => e.d.n2);
    ok(leOk && n1max > 0 && wo >= 1 && wr >= N - 2, '上传 level_end ' + le.length + ' 条，备用位都在范围里：n1 教学做对最多 ' + n1max + ' 项；n2 关间等待 ' + Math.min(...n2s) + '–' + Math.max(...n2s) + ' 秒；s1 冷启动 wo ' + wo + ' 条、从上一关 wr ' + wr + ' 条');
    const scr = se.map((e) => e.d.s1), wantS = new RegExp('^s' + R.w + 'x' + R.h + 't\\d+b\\d+c\\d+,\\d+,87,32p\\d');
    ok(se.length >= 1 && scr.every((s) => wantS.test(s) && s.length <= 40), '上传 session_end ' + se.length + ' 条，s1 = 屏幕和胶囊（' + scr[0] + '）');
    // 导出：设置里点「复制文字」，剪贴板里解得开、条数对得上
    G.mode = 'settings'; run(3); const cp = btn('setCopyLog'); if (cp) tap(cp); run(3);
    let d = null; try { d = D.decode(env.clip); } catch (e) { d = null; }
    const dcodes = d ? new Set(d.events.map((e) => e.code)) : new Set();
    ok(!!cp && d && d.events.length >= G.T.count() - 1 && ['h', 's', 'i', 'q', 'E', 'd'].every((c) => dcodes.has(c)) && d.log.length >= N, '设置里「复制文字」导出解得开：' + (d ? d.events.length + ' 条操作（手机里 ' + G.T.count() + ' 条）、' + d.log.length + ' 局一行' : '解不开') + '，剪贴板 ' + String(env.clip || '').length + ' 字');
    report.log = { codes: [...codes].join(''), miss, pause: sEv && sEv[2], idle: iEv && iEv[2], levelEnd: le.length, n1max, n2: [Math.min(...n2s), Math.max(...n2s)], wo, wr, session: scr, export: d ? { events: d.events.length, games: d.log.length, chars: String(env.clip).length } : null, count: G.T.count() };
    // ---------- 四、右上角转发 ----------
    const sh = f.got.share, danB = G.save.dan, saveB = JSON.stringify(G.save);
    const a = sh.app && sh.app(), b = sh.tl && sh.tl(); run(5);
    ok(sh.menu && sh.menu.menus.join() === 'shareAppMessage,shareTimeline' && a && a.title && a.imageUrl && b && b.title, '右上角转发开机就登记：' + (sh.menu && sh.menu.menus.join('、')) + '；转发给朋友「' + (a && a.title) + '」图 ' + (a && a.imageUrl) + '；朋友圈「' + (b && b.title) + '」');
    ok(G.save.dan === danB && JSON.stringify(G.save) === saveB, '点了转发不给任何东西（丹 ' + danB + ' → ' + G.save.dan + '，存档一字没变）');
    report.share = { menus: sh.menu && sh.menu.menus, app: a, tl: b };
  }
  E.restore();
});

// ---------- 二之前：进化（前两章机器人喂不到 5 级，单独造一局：打完第 1 关进宠物园，丹袋塞满，一路喂到自动进化）----------
{
  const f = fakeWx();
  const E = boot({ seed: 41, w: 390, h: 844, wx: f.wx, timers: true });
  const { G, run, touch, tap, btn } = E, P = require(path.join(ROOT, 'js', 'platform.js')), now = () => Date.now(), rec = [];
  const s0 = P.sound; P.sound = (n, v) => { rec.push({ kind: 's', t: now(), n: String(n) }); return s0(n, v); };
  const v0 = global.wx.vibrateShort; global.wx.vibrateShort = (x) => { rec.push({ kind: 'v', t: now(), n: x && x.type }); return v0(x); };
  G.T.onRec((code, data) => rec.push({ kind: 'e', t: now(), code, data: data || [], mode: G.mode }));
  let evoSeen = 0, thrown = null;
  try {
    for (let st = 0; st < 30000 && !(evoSeen && !G.evoAnim && G.mode === 'camp' && st > evoSeen + 50); st++) {
      const m = G.mode;
      if (G.evoAnim && !evoSeen) evoSeen = st;
      if (m === 'cut') { touch('down', 195, 420); run(2); touch('up', 195, 420); continue; }
      if (m === 'show') { run(10); const b = btn('introOk') || btn('showTap'); if (b) tap(b); continue; }
      if (m === 'start') { run(10); const b = btn('startGo'); if (b) tap(b); continue; }
      if (m === 'over') { run(80); const b = G.result && G.result.won ? btn('tocamp') : btn('again'); if (b) tap(b); continue; }
      if (m === 'home') { tap(btn('homePlay')); continue; }
      if (m === 'map') { const b = (btn('play') || btn('cell' + Math.min(G.save.petStage, N - 1))); if (b) tap(b); continue; }
      if (m === 'play') { if (G.g.over) { run(20); continue; } if (!playStep(E)) run(20); continue; }
      if (m === 'camp') {
        if (G.evoAnim) { if (btn('evoTap')) tap(btn('evoTap')); else run(10); continue; }
        if (btn('guideOk')) { tap(btn('guideOk')); run(5); continue; }
        if (G.lvScene) { run(10); continue; }
        if (G.guide && G.guide.step === 'strip') { tap(btn('campPlay')); run(10); continue; } // 第一次进宠物园的引导只让点「去打」：先去打第 2 关，下次回来再喂
        G.save.dan = Math.max(G.save.dan, 9999);
        const fd = btn('feedG'); if (fd && !evoSeen) { tap(fd); run(10); continue; }
        const act = G.save.activePet || G.save.petOrder[0]; if (!fd && btn('gpet_' + act) && !evoSeen) { tap(btn('gpet_' + act)); run(5); continue; }
        run(10); continue;
      }
      run(5);
    }
    run(120);
  } catch (e) { thrown = e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : String(e); }
  ok(!thrown && evoSeen > 0 && !E.errs().length, '进化单独造一局：喂到 5 级自动进化、演完点得掉、不出错' + (thrown ? '：' + thrown : '') + (evoSeen ? '' : '（没进化：停在 ' + G.mode + ' ' + JSON.stringify(G.save.pets) + '）'));
  rec.forEach((x) => { x.view = 9; allRec.push(x); });
  E.restore();
}

// ---------- 二、声音震动对上事件 ----------
{
  const S = allRec.filter((x) => x.kind === 's'), V = allRec.filter((x) => x.kind === 'v');
  const sIn = (x, a, b, re) => S.filter((s) => s.view === x.view && s.t >= x.t + a && s.t <= x.t + b && (!re || re.test(s.n)));
  const vIn = (x, a, b, re) => V.filter((v) => v.view === x.view && v.t >= x.t + a && v.t <= x.t + b && (!re || re.test(v.n)));
  const rows = [];
  const check = (name, list, sw, sre, vw, vre, opt) => {
    const hasS = list.filter((x) => sIn(x, sw[0], sw[1], sre).length), hasV = list.filter((x) => vIn(x, vw[0], vw[1], vre).length);
    const names = {}; list.forEach((x) => sIn(x, sw[0], sw[1], null).forEach((s) => { names[s.n] = (names[s.n] || 0) + 1; }));
    const top = Object.entries(names).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => k + '×' + v).join(' ');
    const vl = {}; list.forEach((x) => vIn(x, vw[0], vw[1], null).forEach((v) => { vl[v.n] = (vl[v.n] || 0) + 1; }));
    const lab = (x) => x.kind === 'e' ? x.code + ':' + x.data[0] + '@' + x.mode : x.kind + '@' + x.lv;
    const cnt = (arr) => { const o = {}; arr.forEach((x) => { const k = lab(x); o[k] = (o[k] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + '×' + v).join(' '); };
    const row = { name, n: list.length, s: hasS.length, v: hasV.length, top, vib: Object.entries(vl).map(([k, v]) => k + '×' + v).join(' '), sre: String(sre || '任何'), vre: String(vre || '任何'), noS: cnt(list.filter((x) => !hasS.includes(x))), noV: cnt(list.filter((x) => !hasV.includes(x))) };
    const med = (a) => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y); return { med: b[Math.floor(b.length / 2)], max: b[b.length - 1] }; };
    row.sLat = med(hasS.map((x) => Math.min(...sIn(x, sw[0], sw[1], sre).map((q) => q.t - x.t))));
    row.vLat = med(hasV.map((x) => Math.min(...vIn(x, vw[0], vw[1], vre).map((q) => q.t - x.t))));
    rows.push(row);
    if (opt && opt.info) { console.log('  （只报不判）' + name + '：' + list.length + ' 次，有声音 ' + hasS.length + '（' + top + '），有震动 ' + hasV.length + '（' + row.vib + '）'); return; }
    if (opt && opt.optional && !list.length) { console.log('  （' + name + '：前两章没有这件事，0 次，不判）'); return; }
    ok(list.length > 0 && hasS.length === list.length && hasV.length === list.length, name + '：' + list.length + ' 次，有声音 ' + hasS.length + '（' + top + '），有震动 ' + hasV.length + '（' + row.vib + '）' + (row.noS ? '；没声音的：' + row.noS : '') + (row.noV ? '；没震动的：' + row.noV : ''));
  };
  if (process.env.P7DBG) { const w = allRec.filter((x) => x.kind === 'e' && x.code === 'E').slice(0, 3); w.forEach((x) => console.log('DBG E', x.data, allRec.filter((y) => y.view === x.view && y.t >= x.t - 4000 && y.t <= x.t + 800 && (y.kind === 'v' || (y.kind === 'e' && y.code !== 'p') || y.kind === 'place' || /win|lose/.test(y.n || ''))).map((y) => (y.t - x.t) + ':' + y.kind + ':' + (y.n || y.code || '') + (y.ev && y.ev.win ? ':WIN' : '')).join(' '))); }
  const places = allRec.filter((x) => x.kind === 'place'), skills = allRec.filter((x) => x.kind === 'skill'), evs = allRec.filter((x) => x.kind === 'e');
  check('放块（落地）', places, [0, 40], /^place$/, [0, 60], null);
  check('消一排 / 一宫（只消 1 条）', places.filter((x) => x.ev.units === 1), [0, 1200], /^(clear\d|sweep)$/, [0, 1200], /medium|heavy/);
  check('一下消 2 条以上', places.concat(skills).filter((x) => x.ev.units >= 2), [0, 1200], /^(clear\d|sweep)$/, [0, 1200], /medium|heavy/);
  check('抓到墨怪（消除里有墨怪）', places.concat(skills).filter((x) => x.ev.mon > 0), [0, 2500], /^(clear\d|sweep|pop|bump|waveDone)$/, [0, 1500], /medium|heavy/);
  check('打到头目', places.concat(skills).filter((x) => x.ev.big > 0), [0, 120], /^thump$/, [0, 120], /medium|heavy/);
  check('墨怪打宠物（被偷能量）', places.concat(skills).filter((x) => x.ev.drain > 0), [0, 1500], null, [0, 1200], /heavy/, { optional: true });
  check('宠物技能块', skills, [0, 1500], /^(claw|crunch|peck|spit|turn|bolt|select|chirp|clear\d|sweep|shing)$/, [0, 1500], null);
  check('克住墨怪（金光）', places.concat(skills).filter((x) => x.ev.counter > 0), [0, 200], /^shing$/, [0, 200], /medium|heavy/, { optional: true });
  check('赢', evs.filter((x) => x.code === 'E' && x.data[0] === 1), [0, 4000], /^win$/, [0, 3000], /heavy/); // 宠物关赢了那一手当场记账（E），过关大震跟着消除浪一起在约 0.3 秒
  check('输', evs.filter((x) => x.code === 'E' && x.data[0] === 0), [-200, 4000], /^lose$/, [-200, 200], /heavy/);
  check('看广告复活', evs.filter((x) => x.code === 'a' && x.data[0] === 'revive'), [0, 5000], /^hop\d$/, [0, 5000], /medium/);
  check('升级（宠物园喂丹）', allRec.filter((x) => x.kind === 'lvchg' && x.from.split('|')[0] !== x.to.split('|')[0]), [-3000, 6000], /^lvup$/, [-3000, 6000], null);
  check('进化（喂到 5 级自动进化，从 evolve_ 那一刻起 8 秒）', allRec.filter((x) => x.kind === 'e' && x.code === 'b' && /^evolve_/.test(String(x.data[0]))), [0, 8000], null, [0, 8000], null);
  check('演示里点一下（▶ / 点一下关）', allRec.filter((x) => x.kind === 'reelTap'), [0, 80], null, [0, 80], null);
  // teachShow_ / showStart_ / showEnd_ / teachOk_ 是演示自己记的账，不是手点按钮（演示里点一下在上一行查）
  check('放下没成（块弹回托盘）', evs.filter((x) => x.code === 'x' && x.data[1] !== -2), [0, 400], null, [0, 400], null, { info: true });
  check('拿起块', evs.filter((x) => x.code === 'p'), [-20, 40], null, [-20, 60], null);
  check('点按钮', evs.filter((x) => x.code === 'b' && !/^(teach|show|stuckHint)/.test(String(x.data[0]))), [-20, 20], /^tap$/, [-20, 60], /light/);
  const hints = evs.filter((x) => x.code === 'b' && /^stuckHint/.test(String(x.data[0])));
  console.log('  卡住时宠物自己提示（stuckHint，不是手点）：' + hints.length + ' 次，有声音 ' + hints.filter((x) => sIn(x, -20, 40, /^chirp$/).length).length + '、有震动 ' + hints.filter((x) => vIn(x, -20, 60, null).length).length + '（代码里只配了 chirp，没配震动）');
  // 头目关转暗（台账 R-220）：墨从头目脚下漫开那一下放墨流声 inkFlow；每次进头目关到这关打完（下一条 E）之间要有一声。帧级时刻在 test/p7_audio.js 查
  const bossIn = evs.filter((x) => x.code === 'L' && PLV[x.data[0] - 1] && PLV[x.data[0] - 1].goal && PLV[x.data[0] - 1].goal.boss);
  const endOf = (x) => { const e = evs.find((y) => y.view === x.view && y.t >= x.t && y.code === 'E'); return e ? e.t - x.t + 50 : 600000; };
  const darkInk = bossIn.filter((x) => sIn(x, 0, endOf(x), /^inkFlow$/).length);
  const dark = bossIn.map((x) => sIn(x, 0, 2500, null).map((s) => s.n).join(',')).slice(0, 3);
  ok(bossIn.length > 0 && darkInk.length === bossIn.length, '头目关转暗有墨流声：进头目关 ' + bossIn.length + ' 次，有 inkFlow ' + darkInk.length + ' 次（进关后 2.5 秒内的声音：' + dark.join(' ／ ') + '）');
  report.feedback = { rows, bossDark: dark };
}

// ---------- 五、提审版（临时拷贝，PLAYTEST = false）----------
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'p7rel-'));
  for (const f of ['game.js', 'game.json']) fs.copyFileSync(path.join(ROOT, f), path.join(tmp, f));
  fs.cpSync(path.join(ROOT, 'js'), path.join(tmp, 'js'), { recursive: true });
  const mp = path.join(tmp, 'js', 'main.js'), src = fs.readFileSync(mp, 'utf8');
  fs.writeFileSync(mp, src.replace('let PLAYTEST = true;', 'let PLAYTEST = false;'));
  const changed = fs.readFileSync(mp, 'utf8') !== src;
  const ps = fs.readFileSync(path.join(__dirname, 'privacy_api.js'), 'utf8'), gm = /const GROUPS = (\{[\s\S]*?\n\});/.exec(ps);
  const GROUPS = gm ? Function('return ' + gm[1])() : {}, NAMES = [].concat(...Object.values(GROUPS));
  const touched = [];
  const f = fakeWx(); NAMES.forEach((n) => { f.wx[n] = (...a) => { touched.push(n); const x = a[0]; if (x && x.success) x.success({}); }; });
  const E = boot({ seed: 31, w: 390, h: 844, wx: f.wx, root: tmp, timers: true });
  NAMES.forEach((n) => { global.wx[n] = (...a) => { touched.push(n); const x = a[0]; if (x && x.success) x.success({}); }; }); // wx-env 自己装的剪贴板也换成探子
  const { G, run, touch, tap, btn } = E; const ids = new Set();
  let steps = 0, thrown = null;
  try {
    while (G.save.petStage < 3 && steps++ < 20000) {
      G.buttons().forEach((b) => ids.add(b.id));
      const m = G.mode;
      if (m === 'cut') { touch('down', 195, 420); run(2); touch('up', 195, 420); continue; }
      if (m === 'show') { run(10); const b = btn('introOk') || btn('showTap'); if (b) tap(b); continue; }
      if (m === 'start') { run(10); const b = btn('startGo'); if (b) tap(b); continue; }
      if (m === 'over') { run(80); G.buttons().forEach((b) => ids.add(b.id)); const b = G.result && G.result.won ? btn('tocamp') : btn('again'); if (b) tap(b); continue; }
      if (m === 'camp') { if (btn('evoTap')) { tap(btn('evoTap')); run(5); continue; } if (btn('guideOk')) { tap(btn('guideOk')); run(5); continue; } const act = G.save.activePet || G.save.petOrder[0], fd = btn('feedG'); if (fd && G.save.dan >= G.danToLevel(act)) tap(fd); else if (!fd && G.save.dan >= G.danToLevel(act) && btn('gpet_' + act)) tap(btn('gpet_' + act)); else tap(btn('campPlay') || btn('campBack')); run(5); continue; }
      if (m === 'home') { tap(btn('homePlay')); continue; }
      if (m === 'map') { const b = (btn('play') || btn('cell' + Math.min(G.save.petStage, N - 1))); if (b) tap(b); continue; }
      if (m === 'play') { if (G.g.over) { run(20); continue; } if (!playStep(E)) run(20); continue; }
      run(5);
    }
    // 设置页每个按钮都看一眼（不点「重新开始」那种按住的）
    G.mode = 'settings'; run(3); G.buttons().forEach((b) => ids.add(b.id));
    G.buttons().filter((b) => !/reset|Reset|home|back|Back/.test(b.id)).forEach((b) => { if (G.mode !== 'settings') { G.mode = 'settings'; run(3); } const bb = btn(b.id); if (bb) tap(bb); run(5); });
  } catch (e) { thrown = e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : String(e); }
  const banned = ['setCopyLog', 'setSendLog', 'snap', 'overCopy', 'overSend'].filter((id) => ids.has(id) || [...ids].some((x) => x.toLowerCase().includes(id.toLowerCase())));
  ok(changed && !thrown && G.save.petStage >= 3 && !E.errs().length, '提审版（临时拷贝 ' + path.basename(tmp) + '，PLAYTEST = false）打完 ' + G.save.petStage + ' 关、点遍设置不出错' + (thrown ? '：' + thrown : '') + (G.save.petStage < 3 ? '（停在 ' + G.mode + '：' + G.buttons().map((b) => b.id).join(',') + '）' : '') + (E.errs().length ? E.errs().slice(0, 2).map((e) => e.slice(2, 5).join('/')).join(' || ') : ''));
  ok(!touched.length, '提审版一笔隐私接口都没有（探了 ' + NAMES.length + ' 个名字）' + (touched.length ? '：' + [...new Set(touched)].join('、') : ''));
  ok(!banned.length, '提审版没有「复制文字」「把记录发给 Cc」、没有笔（见过的按钮 ' + ids.size + ' 个）' + (banned.length ? '：' + banned.join('、') : ''));
  report.release = { tmp, stage: G.save.petStage, privacy: [...new Set(touched)], names: NAMES.length, buttons: ids.size, banned };
  E.restore(); fs.rmSync(tmp, { recursive: true, force: true });
}
if (JSON_OUT) { fs.mkdirSync('/tmp/p7', { recursive: true }); fs.writeFileSync('/tmp/p7/accept.json', JSON.stringify(report, null, 1)); }
console.log(`\n${pass} 项通过，${fail} 项没过`);
process.exit(fail ? 1 : 0);
