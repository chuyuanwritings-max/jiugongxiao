// 试玩数据自动上传：上传模块单独测（上传线，2026-11-29；设计稿第二部分 2.11 的 U1–U13）。
// 不装游戏，只装 platform + telemetry + uplink，假的微信、假的时钟、假的定时器；「重启」= 存储留着、模块重新装一遍。
// 用法：node test/uplink.js
const path = require('path');
const zlib = require('zlib');
const ROOT = path.join(__dirname, '..');
const PULL = require(path.join(ROOT, 'tools', 'pull_uplog.js'));
const D = require('./decode_log.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
const realNow = Date.now, realST = global.setTimeout, realCT = global.clearTimeout;

// 一台假手机：存储跨「重启」留着
function phone(o) {
  o = o || {};
  const store = {};
  const ph = { store, lines: [], events: [], net: o.net === undefined ? 'wifi' : o.net, netCb: [], hides: [], shows: [], now: 1.7e12, timers: [], throwRt: false, throwEv: false, throwSave: false, noApi: false };
  ph.advance = (ms) => { const end = ph.now + ms; for (;;) { ph.timers.sort((a, b) => a.at - b.at); const t = ph.timers[0]; if (!t || t.at > end) break; ph.timers.shift(); ph.now = Math.max(ph.now, t.at); t.fn(); } ph.now = end; };
  ph.setNet = (v) => { ph.net = v; ph.netCb.forEach((f) => f({ isConnected: v !== 'none', networkType: v })); };
  ph.boot = () => {
    for (const k of Object.keys(require.cache)) if (k.startsWith(path.join(ROOT, 'js') + path.sep)) delete require.cache[k];
    ph.netCb = []; ph.hides = []; ph.shows = []; ph.timers = [];
    Date.now = () => ph.now;
    let id = 0;
    global.setTimeout = (fn, ms) => { const t = { id: ++id, at: ph.now + (ms || 0), fn }; ph.timers.push(t); return t.id; };
    global.clearTimeout = (x) => { ph.timers = ph.timers.filter((t) => t.id !== x); };
    const mgr = { info(...a) { if (ph.throwRt) throw new Error('rt 坏了'); ph.lines.push({ at: ph.now, a }); }, error(...a) { this.info(...a); }, setFilterMsg() {} };
    global.wx = {
      createCanvas: () => ({ getContext: () => ({}) }),
      getStorageSync: (k) => (k in store ? store[k] : ''),
      setStorageSync: (k, v) => { if (ph.throwSave) throw new Error('存不进'); store[k] = v; },
      onHide: (f) => ph.hides.push(f), onShow: (f) => ph.shows.push(f),
    };
    if (!ph.noApi) Object.assign(global.wx, {
      getRealtimeLogManager: () => mgr,
      reportEvent: (n, d) => { if (ph.throwEv) throw new Error('上报坏了'); ph.events.push({ at: ph.now, n, d: JSON.parse(JSON.stringify(d)) }); },
      getNetworkType: (x) => x.success({ networkType: ph.net }),
      onNetworkStatusChange: (f) => ph.netCb.push(f),
      getAccountInfoSync: () => ({ miniProgram: { envVersion: 'trial' } }),
      getDeviceInfo: () => ({ platform: o.plat || 'ios' }),
      getAppBaseInfo: () => ({ SDKVersion: '3.6.0' }),
    });
    const P = require(path.join(ROOT, 'js', 'platform.js'));
    const T = require(path.join(ROOT, 'js', 'telemetry.js'));
    const UP = require(path.join(ROOT, 'js', 'uplink.js'));
    const S = { stage: 3, dan: 5, pets: { tongque: { lv: 2 } }, tester: 0, mode: 'map', lv: 3 };
    T.rec('o', '0.9.26', 390, 844, Math.round(ph.now / 1000));
    UP.start({ ver: '0.9.26', state: () => S });
    ph.P = P; ph.T = T; ph.UP = UP; ph.S = S;
    return ph;
  };
  // 打一关：拿起放下 n 手，结束，像 main.js 的 logPlay 那样报摘要
  ph.level = (lv, n, won) => {
    const { T, UP, S } = ph;
    S.mode = 'play'; S.lv = lv;
    T.rec('m', 'play'); T.rec('L', lv, 'tongque', 2, 1);
    for (let i = 0; i < (n || 20); i++) { ph.now += 900; T.rec('p', i % 3, 'b' + (i % 7)); ph.now += 600; T.rec('d', i % 3, i % 9, (i * 5) % 9, 'b' + (i % 7), i % 2, 1, i % 5 === 0 ? 1 : 0); }
    T.rec('E', won === false ? 0 : 1, n || 20, 30, 100);
    UP.levelEnd({ lv, won: won === false ? 0 : 1, quit: 0, moves: n || 20, sec: 30, prog: 100, slots: 2, dan: 2, pet: 'tongque', petLv: 2, skills: 1, rescues: 0, ads: 0, wave: 3, lent: 0, firstClear: 2, firstGoal: 3, maxDry: 4, petGoals: 1, myGoals: 5 }, { stage: { hard: lv % 5 === 0 ? 1 : 0 }, _settleInfo: { petReplay: false } });
    S.mode = 'over'; T.rec('m', 'over');
    ph.now += 2000; // 手停下来
  };
  ph.hide = () => ph.hides.forEach((f) => f());
  ph.show = () => ph.shows.forEach((f) => f());
  ph.segLines = () => ph.lines.filter((l) => l.a[0] === 'JGUP');
  return ph;
}
const segOf = (line) => JSON.parse(zlib.inflateRawSync(Buffer.from(line.a[3].slice(5), 'base64')).toString('utf8'));
const queue = (ph) => ph.UP._st().q;

// U1 切段：3 关 → 3 段，序号 1、2、3，首尾相接
{
  const ph = phone({ net: 'none' }).boot();
  ph.level(1); ph.level(2); ph.level(3);
  const q = queue(ph);
  ok(q.length === 3 && q.map((x) => x.s).join() === '1,2,3', 'U1 打 3 关切出 3 段，序号 1、2、3（' + q.map((x) => x.s).join() + '）');
  ok(q[1].k === q[0].k + q[0].n && q[2].k === q[1].k + q[1].n && q[0].k === 0, 'U1 首尾相接、从这次开游戏那条起、不漏不重');
}
// U4 断网补传 + U12 摘要补报：没网时一段不发；来网后 6 秒一段发出去；摘要补报 2 条、late > 0
{
  const ph = phone({ net: 'none' }).boot();
  ph.level(1); ph.level(2);
  ph.advance(60000);
  ok(ph.segLines().length === 0 && ph.events.length === 0, 'U4 没网时一段都没发、摘要一条没报（队列里 ' + queue(ph).length + ' 段，摘要 ' + ph.UP._st().sm.length + ' 条）');
  ph.advance(5 * 60000);
  ph.setNet('wifi');
  ph.advance(60000);
  const segs = ph.segLines(), le = ph.events.filter((e) => e.n === 'level_end');
  ok(segs.length === 2 && segs.map((l) => l.a[2]).join() === '1.1,1.2', 'U4 来网后补发 2 段，段号 1.1、1.2（' + segs.map((l) => l.a[2]).join() + '）');
  ok(segs.length === 2 && segs[1].at - segs[0].at >= 6000, 'U8 两段至少隔 6 秒（隔了 ' + (segs.length === 2 ? (segs[1].at - segs[0].at) / 1000 : '?') + ' 秒）');
  ok(le.length === 2 && le.every((e) => e.d.late >= 5), 'U12 摘要补报 2 条、late 写了晚几分钟（' + le.map((e) => e.d.late).join('、') + '）');
  ok(queue(ph).length === 0, 'U3 发完 12 秒、一直在前台有网：队列划空');
  // 再开一次：不会再发
  const before = ph.segLines().length;
  ph.boot(); ph.advance(60000);
  ok(ph.segLines().length === before, 'U3 重启以后不再发已经划掉的段');
  const ev2 = ph.events.filter((e) => e.n === 'level_end').length;
  ok(ev2 === 2, 'U12 不会多报第 3 条 level_end');
}
// U5 刚发完就被杀：留着下次再发、段号不变；发满 3 次划掉、记「拿不准」
{
  const ph = phone().boot();
  ph.level(1);
  ph.advance(4000); // 开机 3 秒后第一轮就发了
  const first = ph.segLines().map((l) => l.a[2]);
  ph.boot(); ph.advance(4000); // 5 秒内被杀、再开
  const second = ph.segLines().map((l) => l.a[2]);
  ok(first.length === 1 && second.length === 2 && second[0] === second[1], 'U5 发出后 12 秒内被杀：重开再发一次、段号不变（' + second.join(' / ') + '）');
  ph.boot(); ph.advance(4000); ph.boot(); ph.advance(4000);
  ok(ph.segLines().length === 3 && queue(ph).length === 0 && ph.UP._st().unsure === 1, 'U5 一共发 3 次后划掉，记 1 段「拿不准」（发了 ' + ph.segLines().length + ' 次，unsure ' + ph.UP._st().unsure + '）');
}
// U6 队列封顶：没网时 300 关 → 队列 200 段，丢 100，存储键不超过 20KB
{
  const ph = phone({ net: 'none' }).boot();
  for (let i = 0; i < 300; i++) ph.level(1 + (i % 20), 2);
  const st = ph.UP._st(), size = String(ph.store.jgx_up1 || '').length;
  ok(st.q.length === 200 && st.lost === 100, 'U6 队列停在 200 段、丢了 100（' + st.q.length + ' / ' + st.lost + '）');
  ok(size < 20000 + 50 * 1200, 'U6 队列那个键 ' + Math.round(size / 1024) + 'KB（段 200 + 没报出去的摘要 ' + st.sm.length + ' 条）');
  ok(String(ph.store.jgx_up1).length - JSON.stringify(st.sm).length < 20000, 'U6 只算段的清单不到 20KB');
}
// U7 原始记录被丢了：指向被丢部分的段划掉，不会取错位置
{
  const ph = phone({ net: 'none' }).boot();
  ph.level(1, 5);
  for (let i = 0; i < 41000; i++) ph.T.rec('i', 11);
  ph.level(2, 5); ph.level(3, 5); // 第 3 关在丢掉的部分之后，应该照常发
  ph.setNet('wifi'); ph.advance(120000);
  const segs = ph.segLines().map(segOf);
  ok(segs.length === 1 && segs.every((s) => { const real = ph.T.slice(s.k, s.k + s.n); return real && JSON.stringify(real) === JSON.stringify(s.ev); }), 'U7 发出去的每段都和那个位置的原始记录一字不差（' + segs.length + ' 段）');
  ok(ph.UP._st().lost >= 1 && ph.T.first() > 0, 'U7 记录满了丢掉最早的 ' + ph.T.first() + ' 条，指向那里的段划掉（lost ' + ph.UP._st().lost + '）');
}
// U2 一段太大：对半分，每段 ≤ 3600 字，各自能单独解开
{
  const ph = phone({ net: 'none' }).boot();
  ph.level(1, 1200);
  ph.setNet('wifi'); ph.advance(10 * 60000);
  const segs = ph.segLines();
  ok(segs.length >= 2 && segs.every((l) => l.a[3].length <= 3600), 'U2 一关 2400 条：分成 ' + segs.length + ' 段，每段 ≤ 3600 字（最大 ' + Math.max(...segs.map((l) => l.a[3].length)) + '）');
  const parts = segs.map(segOf);
  ok(parts.every((s) => s.ev.length === s.n) && parts.reduce((a, s) => a + s.n, 0) === queueTotal(parts), 'U2 每段都能单独解开，合起来不漏');
  function queueTotal(ps) { const ks = ps.map((s) => [s.k, s.k + s.n]).sort((a, b) => a[0] - b[0]); let n = 0; ks.forEach(([a, b]) => { n += b - a; }); return n; }
}
// U8 一次打开最多发 150 段
{
  const ph = phone({ net: 'none' }).boot();
  for (let i = 0; i < 160; i++) ph.level(1, 1);
  ph.setNet('wifi'); ph.advance(60 * 60000);
  ok(ph.segLines().length === 150 && queue(ph).length === 10, 'U8 一次打开最多 150 段，剩 ' + queue(ph).length + ' 段下次再传');
}
// U9 发送器、上报一调就抛错：没有错往外冒，记录照记
{
  const ph = phone().boot();
  ph.throwRt = true; ph.throwEv = true;
  let threw = null;
  try { ph.level(1); ph.level(2); ph.advance(60000); ph.hide(); ph.show(); ph.advance(60000); } catch (e) { threw = e; }
  ok(!threw && ph.T.count() > 80, 'U9 实时日志、上报一调就抛错：一个错都没冒出来，记录照记（' + ph.T.count() + ' 条）');
}
// U10 存储写不进：不报错，这次打开照样能发
{
  const ph = phone().boot();
  ph.throwSave = true;
  let threw = null;
  try { ph.level(1); ph.advance(20000); } catch (e) { threw = e; }
  ok(!threw && ph.segLines().length === 1, 'U10 存储一写就抛错：不报错，照样发了 ' + ph.segLines().length + ' 段');
}
// U11 拼回去：乱序、重复两段、丢一段 → 去重拼回，除了缺的那段和原始记录一条不差，缺口有标记，decode_log 解得开
{
  const ph = phone().boot();
  for (let i = 1; i <= 5; i++) { ph.level(i, 6); ph.advance(20000); }
  const lines = ph.segLines();
  const text = lines.map((l) => '2026-11-30 12:00:00 [info] ' + l.a.map((x) => JSON.stringify(x)).join(',')).join('\n');
  const all = PULL.parse(text);
  ok(all.length === 5, 'U11 从后台样子的文字里认出 5 段（' + all.length + '）');
  const messy = [all[3], all[0], all[0], all[4], all[3]]; // 打乱、重复，丢了第 2、3 段
  const j = PULL.join(messy);
  const orig = ph.T.slice(0, ph.T.total());
  const keep = orig.slice(0, all[1].k).concat(orig.slice(all[3].k, all[4].k + all[4].n));
  const got = j.ev.filter((e) => e[1] !== 'G');
  ok(JSON.stringify(got) === JSON.stringify(keep), 'U11 去重拼回：除了缺的两段，和原始记录一条不差（' + got.length + ' 条）');
  ok(j.missing === all[1].n + all[2].n && j.ev.some((e) => e[1] === 'G' && e[2] === j.missing), 'U11 缺口插了 G 标记（缺 ' + j.missing + ' 条）');
  let d = null; try { d = D.decode(JSON.stringify({ game: '爆爆小妖', fmt: 1, ev: j.ev })); } catch (e) { d = null; }
  const tE = d && d.events.filter((e) => e.code === 'E').map((e) => e.t);
  ok(d && tE.length === 3 && tE.every((t) => t && Math.abs(t - 1.7e12) < 3600000), 'decode_log 解得开，缺口后面的时间也对得上');
}
// 不传的地方：开发者工具、没有这些接口的老微信
{
  const ph = phone({ plat: 'devtools' }).boot();
  ph.level(1); ph.advance(60000);
  ok(!ph.UP._live() && ph.lines.length === 0 && ph.events.length === 0, '开发者工具里一条都不传');
  const ph2 = phone(); ph2.noApi = true; ph2.boot();
  let threw = null; try { ph2.level(1); ph2.advance(60000); ph2.hide(); } catch (e) { threw = e; }
  ok(!threw, '老微信没有实时日志、上报、查网络这些接口：照常，不报错');
}
// 摘要的字段：和事件说明一字不差
{
  const ph = phone().boot();
  ph.level(5); ph.S.pets.tongque.lv = 3; ph.advance(5000); ph.hide();
  const names = {}; ph.events.forEach((e) => { names[e.n] = e.d; });
  const want = (n) => ph.UP.SPEC[n].map((x) => x[0]).join();
  ok(names.level_end && Object.keys(names.level_end).join() === want('level_end'), 'level_end 字段和表一样（' + Object.keys(names.level_end || {}).length + ' 个）');
  ok(names.session_end && Object.keys(names.session_end).join() === want('session_end') && names.session_end.levels === 1 && names.session_end.last === 'over', 'session_end 切后台报一次：打了 1 关、停在结算页');
  ok(names.pet_event && names.pet_event.kind === 'up' && names.pet_event.lv === 3, 'pet_event：小铜雀升到 3 级报了');
  ok(names.level_end && names.level_end.kind === 'hard' && names.level_end.env === 'trial' && typeof names.level_end.pid === 'string', 'level_end：第 5 关算难关、体验版、带玩家编号');
  ok(ph.segLines().length === 1 && queue(ph).length === 2 && queue(ph)[0].a === 0 && queue(ph)[1].w === 'h', '切后台时离上一段不到 6 秒：尾巴切好留在队列下次再发（免得和上一段并成一条超 5KB）；刚发的那段还没满 12 秒，也算没确认、下次再发');
  const ph2 = phone().boot();
  ph2.level(1); ph2.advance(30000); ph2.T.rec('m', 'map'); ph2.T.rec('b', 'home'); ph2.hide();
  const last = ph2.segLines().pop(), seg = last && segOf(last);
  ok(ph2.segLines().length === 2 && seg.w === 'h' && seg.ev.some((e) => e[1] === 'h') && queue(ph2).length === 0, '切后台：尾巴（含「切到后台」那条）当场发了、不留在队列里（只发这一次）');
}
// 救命：输了先不报；看广告救回来 = 这次输不算；离开结算页才报输
{
  const ph = phone().boot();
  const le = () => ph.events.filter((e) => e.n === 'level_end');
  ph.level(1, 10, false);
  ok(le().length === 0 && ph.UP._st().pend, '输了先不报（等着看玩家救不救）');
  ph.T.rec('m', 'ad'); ph.T.rec('a', 'revive'); ph.T.rec('m', 'play');
  ph.level(1, 6, true);
  ok(le().length === 1 && le()[0].d.res === 'win' && le()[0].d.tries === 1, '看广告救回来再赢：只报 1 条「赢」，那次输不算（tries ' + (le()[0] && le()[0].d.tries) + '）');
  ph.level(2, 10, false); ph.T.rec('m', 'map');
  ok(le().length === 2 && le()[1].d.res === 'lose' && le()[1].d.lv === 2, '输了不救、回地图：报「输」');
  ph.level(3, 10, false);
  ph.boot(); // 停在结算页被杀掉
  ph.T.rec('a', 'revive'); ph.level(3, 4, true);
  ok(le().length === 3 && le()[2].d.res === 'win' && le()[2].d.lv === 3, '停在输了的结算页被杀掉、回来救了再赢：还是只报「赢」');
  ph.level(4, 10, false); ph.boot(); ph.T.rec('L', 5); ph.advance(5000);
  const last = le()[le().length - 1];
  ok(last && last.d.res === 'lose' && last.d.lv === 4, '停在结算页被杀掉、回来开了别的关：补报那次输');
}
// U13 压缩够快：最大的一关压一次要多久
{
  const ph = phone({ net: 'none' }).boot();
  ph.level(1, 120);
  ph.setNet('wifi');
  const t0 = process.hrtime.bigint(); ph.UP._tick(); const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  console.log((ms <= 8 ? '✓' : '△') + ' U13 一关 240 条，压缩加发送一次 ' + ms.toFixed(1) + ' 毫秒（超 8 毫秒算黄，不算没过）');
}

// U14–U17 段 7 备用位（R-183、R-203；格式 test/uplink_spare.md）
{
  const ph = phone().boot();
  const le = () => ph.events.filter((e) => e.n === 'level_end');
  ph.S.taught = 4;
  ph.advance(7400); ph.S.lv = 1; ph.UP.ready(); // 冷启动：打开 7.4 秒后第一关能拖
  ph.level(1, 6, true);
  let d = le()[0] && le()[0].d;
  ok(d && d.n1 === 4 && d.n2 === 7 && d.s1 === 'wo', 'U14 冷启动那一关：n1 = 做对过几项教学 4，n2 = 打开到能拖 7 秒，s1 = wo（' + JSON.stringify(d && [d.n1, d.n2, d.s1]) + '）');
  // 结算后 5 秒切后台，后台 10 分钟，回来 6 秒后下一关能拖：只算前台 5 + 6 = 11 秒（ph.level 结束后已过了 2 秒）
  ph.advance(3000); ph.hide(); ph.advance(600000); ph.show(); ph.advance(6000);
  ph.S.taught = 6; ph.S.lv = 2; ph.UP.ready(); ph.level(2, 6, true);
  d = le()[1] && le()[1].d;
  ok(d && d.n1 === 6 && d.n2 === 11 && d.s1 === 'wr', 'U15 关间等待只算前台：结算 → 切走 10 分钟 → 回来能拖 = 11 秒，s1 = wr（' + JSON.stringify(d && [d.n2, d.s1]) + '）');
  ph.advance(2 * 3600 * 1000); ph.S.lv = 3; ph.UP.ready(); ph.level(3, 6, false); ph.T.rec('a', 'revive'); ph.level(3, 4, true);
  d = le()[2] && le()[2].d;
  ok(d && d.lv === 3 && d.n2 === 3600, 'U16 等太久封顶 3600 秒；看广告救回来再赢，报的还是开头那次等待（' + (d && d.n2) + '）');
  ph.S.lv = 4; ph.level(4, 6, true); // 这一关没量到能拖
  d = le()[3] && le()[3].d;
  ok(d && d.n2 === -1 && d.s1 === '', 'U16b 没量到能拖的那一关 n2 = -1、s1 空，不借上一关的数');
  ph.S.scr = { W: 390, H: 844, top: 47, bottom: 34, cap: { left: 296, top: 51, right: 383, bottom: 83 }, dpr: 3 };
  ph.hide();
  const se = ph.events.filter((e) => e.n === 'session_end').pop();
  ok(se && se.d.s1 === 's390x844t47b34c296,51,87,32p3' && se.d.n1 === 0, 'U17 session_end s1 = 屏幕和胶囊（' + (se && se.d.s1) + '），n1 照旧记上传体检');
  const UP = ph.UP, ext = UP.packScreen({ W: 99999, H: 99999, top: 99999, bottom: 99999, cap: { left: 99999, top: 99999, right: 199999, bottom: 199999 }, dpr: 2.7512 });
  const vps = [[375, 667, 20, 0, 2], [390, 844, 47, 34, 3], [412, 915, 24, 0, 2.625], [430, 932, 59, 34, 3]].map(([W, H, top, bottom, dpr]) => UP.packScreen({ W, H, top, bottom, cap: { left: W - 94, top: top + 4, right: W - 7, bottom: top + 36 }, dpr }));
  ok(vps.every((x) => x.length <= UP.S1_MAX && /^s\d+x\d+t\d+b\d+c\d+,\d+,\d+,\d+p[\d.]+$/.test(x)) && ext.length <= 40 && /^s9999x9999t9999b9999c/.test(ext), 'U17b 屏幕小包 ≤ 40 字：四种屏 ' + vps.map((x) => x.length).join('/') + ' 字，极端值 ' + ext.length + ' 字（' + ext + '）');
  ok(UP.packScreen(null) === '' && UP.packScreen({ W: 390, H: 844 }) === 's390x844t0b0' && UP.packWait('o') === 'wo' && UP.packWait('x') === '', 'U17c 缺数据不报错：没屏幕 = 空，没胶囊就不写 c 段');
  // 解码工具认得
  const dec = PULL.spare('session_end', 0, 0, se.d.s1);
  ok(dec && dec.W === 390 && dec.capW === 87 && dec.dpr === 3 && PULL.spare('level_end', 4, 7, 'wo').from === '打开游戏', 'U17d tools/pull_uplog.js 的 spare() 解得回来：' + JSON.stringify(dec));
  // 字段超长也截在 40
}

Date.now = realNow; global.setTimeout = realST; global.clearTimeout = realCT;
console.log('\n' + pass + ' 项通过，' + fail + ' 项没过');
process.exit(fail ? 1 : 0);
