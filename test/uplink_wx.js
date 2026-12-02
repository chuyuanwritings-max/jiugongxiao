// 试玩数据自动上传：装上真游戏测（上传线，2026-11-29；设计稿 2.11 的 W1–W7）。用 test/wx-env.js 的假微信，像人一样打关。
// 用法：node test/uplink_wx.js
const path = require('path');
const zlib = require('zlib');
const { boot, playStep, ROOT } = require('./wx-env.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };

function fakeWx(o) {
  o = o || {};
  const got = { lines: [], events: [] };
  const bad = () => { throw new Error('坏了（测试故意的）'); };
  const mgr = { info: (...a) => (o.bad ? bad() : got.lines.push(a)), error: (...a) => (o.bad ? bad() : got.lines.push(a)), setFilterMsg: () => {} };
  const wx = o.none ? {} : {
    getRealtimeLogManager: () => (o.bad ? bad() : mgr),
    reportEvent: (n, d) => (o.bad ? bad() : got.events.push({ n, d })),
    getNetworkType: (x) => (o.bad ? bad() : x.success({ networkType: 'wifi' })),
    onNetworkStatusChange: () => (o.bad ? bad() : null),
    getAccountInfoSync: () => (o.bad ? bad() : { miniProgram: { envVersion: 'trial' } }),
    getDeviceInfo: () => (o.bad ? bad() : { platform: o.plat || 'ios' }),
    onUnhandledRejection: () => (o.bad ? bad() : null), onMemoryWarning: () => (o.bad ? bad() : null),
  };
  return { wx, got };
}
// 打到 petStage 到 n（从 wx-copy.js 抄的走法）；每 40 步让上传模块跑一轮（真游戏里是 2 秒一轮的定时器）
function playTo(E, UP, n) {
  const { G, run, btn, tap } = E;
  for (let s = 0; s < 4000 && G.save.petStage < n; s++) {
    if (s % 40 === 0) { E.advance(2500); UP._tick(); }
    const m = G.mode;
    if (m === 'cut') { E.touch('down', 195, 420); run(2); E.touch('up', 195, 420); run(2); continue; }
    if (m === 'show') { run(10); const b = btn('introOk') || btn('showTap'); if (b) tap(b); continue; } // 段 6：演示走闸门（第一次锁着，演完等点）
    if (m === 'start') { run(10); const b = btn('startGo'); if (b) tap(b); continue; }
    if (m === 'over') { run(80); const b = G.result && G.result.won ? btn('tocamp') : btn('again'); if (b) tap(b); continue; }
    if (m === 'camp') { tap(btn('campPlay')); continue; }
    if (m === 'map') { const b = (btn('play') || btn('cell' + Math.min(G.save.petStage, G.PLV.length - 1))); if (b) tap(b); continue; } // 段 5：章页的大按钮拿掉了，点正在打的那一格
    if (m === 'play') { if (G.g.over) { run(20); continue; } if (!playStep(E)) run(20); continue; }
    run(5);
  }
}
const UPmod = () => require(path.join(ROOT, 'js', 'uplink.js'));
const segOf = (a) => JSON.parse(zlib.inflateRawSync(Buffer.from(a[3].slice(5), 'base64')).toString('utf8'));

// W1 正常打两关：2 条 level_end，字段和表一个不多一个不少；实时日志有 JGUP，拼起来就是手机里的记录
{
  const f = fakeWx();
  const E = boot({ seed: 11, wx: f.wx });
  const UP = UPmod();
  playTo(E, UP, 2);
  for (let i = 0; i < 20; i++) { E.advance(7000); UP._tick(); }
  const le = f.got.events.filter((e) => e.n === 'level_end');
  const want = UP.SPEC.level_end.map((x) => x[0]).join();
  ok(le.length >= 2 && le.every((e) => Object.keys(e.d).join() === want), 'W1 打两关：报了 ' + le.length + ' 条 level_end，字段和表一个不多一个不少');
  ok(le.length >= 2 && le[0].d.lv === 1 && le.some((e) => e.d.res === 'win') && le.every((e) => e.d.moves > 0 && e.d.pid === UP.pid()), 'W1 第 1 关、赢了、手数、玩家编号都对（' + le.map((e) => e.d.lv + e.d.res + e.d.moves + '手').join('、') + '）');
  const segs = f.got.lines.filter((a) => a[0] === 'JGUP').map(segOf).sort((a, b) => a.k - b.k);
  const mine = E.G.T.slice(segs[0] ? segs[0].k : 0, segs.length ? segs[segs.length - 1].k + segs[segs.length - 1].n : 0);
  const joined = [].concat(...segs.map((s) => s.ev));
  ok(segs.length >= 2 && JSON.stringify(joined) === JSON.stringify(mine), 'W1 实时日志收到 ' + segs.length + ' 段 JGUP，拼起来和手机里的记录一字不差（' + joined.length + ' 条）');
  ok(segs.length && segs[0].ev[0][1] === 'o', 'W1 第一段从「开游戏」那条起');
  ok(E.errs().length === 0, 'W1 没有出错记录');
  // 段 7 备用位（test/uplink_spare.md）：真游戏里报出来的样子
  const taught = Object.keys(E.G.save.taught || {}).filter((k) => E.G.save.taught[k].ok).length;
  ok(le.length >= 2 && le[0].d.s1 === 'wo' && le.slice(1).every((e) => e.d.s1 === 'wr' || (e.d.s1 === '' && e.d.n2 === -1)) && le.every((e) => e.d.n2 >= -1 && e.d.n2 <= 3600), 'W1b 关间等待：第一关从打开游戏算（wo），后面从上一关结算算（wr）；n2 = ' + le.map((e) => e.d.n2 + e.d.s1).join('、'));
  ok(le.every((e, i) => e.d.n1 >= 0 && e.d.n1 <= 40 && (i === 0 || e.d.n1 >= le[i - 1].d.n1)) && le[le.length - 1].d.n1 <= taught, 'W1c 教学做对几项只增不减（' + le.map((e) => e.d.n1).join('、') + '，存档里现在 ' + taught + ' 项）');
  E.env.hide();
  const se = f.got.events.filter((e) => e.n === 'session_end').pop();
  ok(se && /^s390x844t\d+b\d+c\d+,\d+,87,32p\d/.test(se.d.s1) && se.d.s1.length <= 40, 'W1d 切后台 session_end s1 = 屏幕和胶囊（' + (se && se.d.s1) + '）');
  E.restore();
}
// W2 上传全坏 / W3 老微信没有这些接口：游戏照玩，不记出错，结算正常
for (const [name, o] of [['W2 上传的接口一调就抛错', { bad: true }], ['W3 老微信没有这些接口', { none: true }]]) {
  const f = fakeWx(o);
  let threw = null, E = null;
  try {
    E = boot({ seed: 12, wx: f.wx });
    const UP = UPmod();
    playTo(E, UP, 2);
    E.env.hide(); E.advance(30000); E.env.show();
    for (let i = 0; i < 10; i++) { E.advance(7000); UP._tick(); }
  } catch (e) { threw = e; }
  ok(!threw && E && E.G.save.petStage >= 2 && E.errs().length === 0, name + '：照样打过 ' + (E ? E.G.save.petStage : 0) + ' 关，没有出错记录' + (threw ? '（' + threw.message + '）' : ''));
  if (E) E.restore();
}
// W4 开发者工具里不传
{
  const f = fakeWx({ plat: 'devtools' });
  const E = boot({ seed: 13, wx: f.wx });
  const UP = UPmod();
  playTo(E, UP, 1);
  for (let i = 0; i < 5; i++) { E.advance(7000); UP._tick(); }
  ok(!UP._live() && f.got.lines.length === 0 && f.got.events.length === 0, 'W4 开发者工具里一条都不传');
  E.restore();
}
// W5 切后台：1 条 session_end，尾巴当场发 1 段
{
  const f = fakeWx();
  const E = boot({ seed: 14, wx: f.wx });
  const UP = UPmod();
  playTo(E, UP, 1);
  for (let i = 0; i < 10; i++) { E.advance(7000); UP._tick(); }
  const before = f.got.lines.filter((a) => a[0] === 'JGUP').length;
  E.run(30); E.advance(8000);
  E.env.hide();
  const se = f.got.events.filter((e) => e.n === 'session_end'), after = f.got.lines.filter((a) => a[0] === 'JGUP');
  ok(se.length === 1 && Object.keys(se[0].d).join() === UP.SPEC.session_end.map((x) => x[0]).join() && se[0].d.levels >= 1, 'W5 切后台：报 1 条 session_end（这次打了 ' + (se[0] ? se[0].d.levels : '?') + ' 关，停在 ' + (se[0] ? se[0].d.last : '?') + '）');
  ok(after.length === before + 1 && segOf(after[after.length - 1]).ev.some((e) => e[1] === 'h'), 'W5 尾巴（含「切到后台」）当场发了 1 段');
  E.restore();
}
// W6 出错限次：连着 50 个错 → game_err 最多 5 条，诊断最多 20 条
{
  const f = fakeWx();
  const E = boot({ seed: 15, wx: f.wx });
  const UP = UPmod();
  for (let i = 0; i < 50; i++) E.G.T.rec('X', 'frame', '测试故意的错 ' + i, '', 'play', 1);
  const ge = f.got.events.filter((e) => e.n === 'game_err').length, dg = f.got.lines.filter((a) => a[0] === 'JGDG').length;
  ok(ge === 5 && dg === 20, 'W6 50 个错：game_err ' + ge + ' 条、诊断 ' + dg + ' 条（上限 5 / 20）');
  ok(UP._live(), 'W6 上传照常开着');
  E.restore();
}
// W7 不卡帧：只跑画面帧、不跑上传的定时器 → 一段都不压不发（压缩和发送只在定时器里）
{
  const f = fakeWx();
  const E = boot({ seed: 16, wx: f.wx });
  const UP = UPmod();
  const { G, run, btn, tap } = E;
  for (let s = 0; s < 3000 && G.save.petStage < 1; s++) {
    const m = G.mode;
    if (m === 'cut') { E.touch('down', 195, 420); run(2); E.touch('up', 195, 420); run(2); continue; }
    if (m === 'show' || m === 'start') { run(10); const b = m === 'show' ? btn('introOk') || btn('showTap') : btn('startGo'); if (b) tap(b); continue; }
    if (m === 'over') { run(80); const b = G.result && G.result.won ? btn('tocamp') : btn('again'); if (b) tap(b); continue; }
    if (m === 'camp') { tap(btn('campPlay')); continue; }
    if (m === 'map') { const b = (btn('play') || btn('cell' + Math.min(G.save.petStage, G.PLV.length - 1))); if (b) tap(b); continue; } // 段 5：章页的大按钮拿掉了，点正在打的那一格
    if (m === 'play') { if (G.g.over) { run(20); continue; } if (!playStep(E)) run(20); continue; }
    run(5);
  }
  ok(G.save.petStage >= 1 && f.got.lines.length === 0 && UP._st().q.length >= 1, 'W7 打了一关、只跑画面：一段都没压没发（队列里排着 ' + UP._st().q.length + ' 段），压缩和发送只在定时器里');
  E.restore();
}
// W8 放映室（段 6）：实景段 L19 / L20 / O11 演「输」、别的演打关喂丹，用的是临时存档——一条 level_end、pet_event 都不报，也不留着等报的「输」
{
  const f = fakeWx();
  const E = boot({ seed: 17, wx: f.wx });
  const UP = UPmod();
  const { G } = E;
  for (let i = 0; i < 5; i++) { E.advance(3000); UP._tick(); }
  const n0 = f.got.events.length, ids = ['L19', 'L20', 'O11', 'L05', 'O02', 'O08'];
  for (const id of ids) { G.mode = 'reels'; G.reelPick(id); let n = 0; while (G.mode !== 'reels' && n++ < 900) G.teachTick(0.05); }
  G.mode = 'settings'; E.run(5);
  for (let i = 0; i < 5; i++) { E.advance(7000); UP._tick(); }
  const leak = f.got.events.slice(n0).filter((e) => e.n === 'level_end' || e.n === 'pet_event');
  ok(!leak.length && !UP._st().pend && E.errs().length === 0, 'W8 放映室放 ' + ids.join('、') + '（实景段，含 3 段演输）：level_end / pet_event 0 条、没有等报的输、没有出错记录' + (leak.length ? '（报了 ' + leak.map((e) => e.n + ':' + (e.d.res || '') + e.d.lv).join(' ') + '）' : ''));
  E.restore();
}

console.log('\n' + pass + ' 项通过，' + fail + ' 项没过');
process.exit(fail ? 1 : 0);
