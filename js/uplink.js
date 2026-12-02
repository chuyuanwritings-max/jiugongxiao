// 试玩数据自动上传（上传线，2026-11-29）。Cc 11-29：「上线了之后，我们就能拿到后台测试的数据了」「把调研数据自动上传系统也都弄好」；
// 起因是第 139 条：「我手动粘了24页的报告，我真要吐了」。测试员以后不用再截图、复制，记录自己回来。
// 设计：数独/九宫捉妖_上线清单与数据上传设计_Fable_20261129.md 第二部分（照跳跳羊的免费路：摘要事件 + 实时日志，外加本机待传队列）
//
// 三层：
//   1. 摘要事件 wx.reportEvent → We分析：level_end（每关）、session_end（每次切后台）、pet_event（得宠物 / 升级 / 进化）、game_err（出错，一次打开最多 5 条）
//      字段表 = 本文件的 FIELDS，和后台定义的必须一字不差（后台建了不能改）；说明见 数独/九宫捉妖_We分析事件说明.md
//   2. 完整操作记录（js/telemetry.js 那一串）切成段，走实时日志，一行 = 「JGUP 玩家编号 段号 JGX1:压缩串」
//   3. 诊断（出错、隐私授权每一步）走实时日志「JGDG」，一次打开最多 20 条
// 「不重复、断网补传」：本机只存一个小队列（jgx_up1：每段只记从第几条起、几条），记录本身还在 jgx_ev1 里。
//   有网、在前台、手停着才发；两段至少隔 6 秒（微信 5 秒内的并成一条，一条最多 5KB）；发出去 12 秒内一直在前台有网 = 算到了，划掉；
//   12 秒内被切走 / 杀掉：留着下次再发，最多 3 次。拉回来的工具（tools/pull_uplog.js）按「玩家编号 + 第几条」去重，同一段来几次都只算一份。
// 规矩：上传坏了游戏照玩——每个口子都包在出错保护里；压缩和发送只在定时器里做，不在画面每一帧、不在手指按下抬起那一下；
//       网页版（preview.html）、开发者工具里不启动。总开关 ON。
const P = require('./platform.js');
const T = require('./telemetry.js');
const Z = require('./deflate.js');

const ON = true; // 总开关：出问题时改成 false，整套不启动
const KEY = 'jgx_up1', PID_KEY = 'jgx_pid';
const GAP = 6000, CONFIRM = 12000, TRIES = 3, MAX_Q = 200, MAX_SENDS = 150, MAX_SUM = 300, MAX_SUM_Q = 50, MAX_ERR = 5, MAX_DIAG = 20;
const MAX_CHARS = 3600, MAX_AGE = 7 * 86400000, BUSY = 1500, TICK = 2000, FIRST = 3000;

// We分析的事件和字段（类型：数 = 整数，字 = 字符）。改这里 = 后台要重建事件，先问
const FIELDS = {
  level_end: 'pid字 ver字 env字 lv数 ch数 kind字 res字 moves数 secs数 prog数 slots数 dan数 pet字 petlv数 tries数 first数 skills数 rescues数 ads数 wave数 lent数 resumed数 rush数 fclr数 fgoal数 dry数 pgoal数 mgoal数 idle数 hides数 nlv数 day数 tester数 seq数 late数 grp字 n1数 n2数 s1字',
  session_end: 'pid字 ver字 env字 secs数 levels数 wins数 stage数 dan数 pets数 toplv数 feeds数 nth数 day数 last字 lastlv数 errs数 upq数 uplost数 plat字 sdk字 tester数 n1数 n2数 s1字',
  pet_event: 'pid字 ver字 env字 kind字 pet字 lv数 stage数 dan数 pets数 day数 n1数 s1字',
  game_err: 'pid字 ver字 env字 where字 msg字 mode字 lv数 n1数',
};
const SPEC = {};
Object.keys(FIELDS).forEach((k) => { SPEC[k] = FIELDS[k].split(' ').map((f) => [f.slice(0, -1), f.slice(-1) === '数']); });
// 照字段表整理：多的扔掉，少的补 0 / 空，数一律取整
function shape(name, d) {
  const out = {};
  SPEC[name].forEach(([k, isNum]) => { const v = d[k]; out[k] = isNum ? (Number.isFinite(Number(v)) ? Math.round(Number(v)) : 0) : String(v === undefined || v === null ? '' : v).slice(0, k === 's1' ? S1_MAX : 120); });
  return out;
}

// ---------- 段 7：备用位（R-183、R-203；持续想玩计划第二节「备用位还缺什么」）。格式说明：test/uplink_spare.md ----------
// FIELDS 冻结（test/fields_freeze.js）：要多记只用 n1 / n2 / s1。一个备用位定了意思就不再改，s1 是「小包」，以后只往里加记号。
//   level_end   n1 = 到这一关结束，局内局外教学一共做对过几项（0–28）
//               n2 = 上一关结算（这次打开的第一关：从打开游戏）到这一关第一次能拖，隔了几秒；只算在前台的时间；没量到 = -1
//               s1 = 'w' + 'r'（从上一关结算起算）/ 'o'（这次打开的第一关，从打开游戏起算，冷启动）
//   session_end s1 = 屏幕和胶囊（真机核布局用，R-183）：s宽x高 t状态栏 b底部横杠 c胶囊左,上,宽,高 p像素比，都是逻辑像素取整，例 s390x844t47b34c296,51,87,32p3
const S1_MAX = 40; // 「字」最长写多少文档里没写：先控制在 40 个字符以内（持续想玩计划第二节），真机试过再定
const WAIT_MAX = 3600; // 关间等待最多记 1 小时
const int = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(9999, n)) : 0; };
function packScreen(sc) {
  if (!sc || typeof sc !== 'object') return '';
  const c = sc.cap || null, r = Number(sc.dpr);
  const parts = ['s' + int(sc.W) + 'x' + int(sc.H), 't' + int(sc.top), 'b' + int(sc.bottom)];
  if (c && Number.isFinite(Number(c.left)) && Number.isFinite(Number(c.right))) parts.push('c' + int(c.left) + ',' + int(c.top) + ',' + int(c.right - c.left) + ',' + int(c.bottom - c.top));
  if (Number.isFinite(r) && r > 0) parts.push('p' + Math.round(Math.min(r, 9) * 100) / 100);
  let out = '';
  for (const p of parts) { if ((out + p).length > S1_MAX) break; out += p; } // 超了就从后往前丢整段（像素比先丢），不切半个数
  return out;
}
function packWait(src) { return src === 'o' || src === 'r' ? 'w' + src : ''; }

let st = null, opts = null, info = { env: '', plat: '', sdk: '' };
let live = false, sending = true, visible = true, online = true, timer = null;
let sends = 0, sums = 0, errs = 0, diags = 0, lastSendAt = -1e15, lastCut = 0, booted = false, primed = false;
let stint = null, lvl = { idle: 0, hides: 0 };
let fgAcc = 0, fgSince = 0, mark = { fg: 0, src: 'o' }, wait = null; // 段 7：只算前台的钟；上一关结算（或打开游戏）那一刻；这一关量到的等待 { lv, n2, s1 }
const fgNow = () => fgAcc + (visible ? now() - fgSince : 0);
const sent = []; // 这次打开发出去的东西（测试看）：[种类, ...]

const now = () => Date.now();
function dateStr(t) { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function dayNo() { try { const a = new Date(st.first.replace(/-/g, '/')), b = new Date(dateStr(now()).replace(/-/g, '/')); return Math.max(1, Math.round((b - a) / 86400000) + 1); } catch (e) { return 1; } }
// 玩家编号：第一次打开的毫秒数换成 36 进制（不用 Math.random：游戏和测试的发牌靠它，多拿一个数就变了）。不碰 openid、昵称、设备号
function newPid() { return (now() * 7 + 13).toString(36).slice(-8); }
function state() { try { return (opts && opts.state && opts.state()) || {}; } catch (e) { return {}; } }
function persist() { try { P.save(KEY, st); } catch (e) { /* 存不进就这次打开在内存里接着传 */ } }
function lastOpen() { const evs = T.slice(T.first(), T.total()) || []; for (let i = evs.length - 1; i >= 0; i--) if (evs[i][1] === 'o') return T.first() + i; return T.total(); }

function loadState() {
  let s = P.load(KEY);
  if (!s || typeof s !== 'object' || s.v !== 1 || !Array.isArray(s.q)) s = null;
  let pid = P.load(PID_KEY);
  if (typeof pid !== 'string' || !/^[a-z0-9]{4,12}$/.test(pid)) { pid = newPid(); P.save(PID_KEY, pid); }
  // 第一次：从这次「开游戏」那条起传（以前攒在手机里的旧记录不传，太长；要的话还能用设置里的「发给 Cc」）
  if (!s) s = { v: 1, e: 1, s: 1, c: lastOpen(), q: [], sm: [], lost: 0, unsure: 0, first: dateStr(now()), opens: 0, nlv: 0, att: {}, pets: null };
  s.pid = pid;
  // 手机上的记录被清过（比现在记到的还少）：从头另起一轮，段号接着往上数，工具靠 e 分开两轮
  if (s.c > T.total()) { s.e = (s.e || 1) + 1; s.c = lastOpen(); s.q = []; }
  // 上次打开发出去还没确认的：这次再发一遍；已经发过 3 次的划掉（拿不准到没到）
  s.q = s.q.filter((it) => { if (it.a) { it.a = 0; if (it.r >= TRIES) { s.unsure++; return false; } } return true; });
  s.opens = (s.opens || 0) + 1;
  return s;
}

// 把还没切的记录切成一段放进队列（只记位置，不压缩，很快）
function cut(why) {
  const tot = T.total();
  if (tot <= st.c) return 0;
  st.q.push({ s: st.s, k: st.c, n: tot - st.c, w: why, t: now(), r: 0, a: 0 });
  lastCut = st.s; st.s++; st.c = tot;
  if (st.q.length > MAX_Q) { st.lost += st.q.length - MAX_Q; st.q.splice(0, st.q.length - MAX_Q); }
  persist();
  return lastCut;
}
function drop(it, n) { const i = st.q.indexOf(it); if (i >= 0) st.q.splice(i, 1); st.lost += n === undefined ? 1 : n; }
// 一段压成一行。返回 null = 这一段的原始记录已经没了
function packSeg(it) {
  const evs = T.slice(it.k, it.k + it.n);
  if (!evs) return null;
  const body = JSON.stringify({ game: '爆爆小妖', fmt: 1, ver: opts.ver, pid: st.pid, e: st.e, s: it.s, k: it.k, n: it.n, t0: T.timeAt(it.k), w: it.w, ev: evs });
  const z = Z.pack(body);
  return z ? 'JGX1:' + z : '';
}
function sendSeg(it, final) {
  const t = now();
  if (t - it.t > MAX_AGE) { drop(it); persist(); return false; }
  const txt = packSeg(it);
  if (txt === null) { drop(it); persist(); return false; }
  if (!txt || txt.length > MAX_CHARS) { // 太大：对半分成两段，各自能单独解开
    if (it.n < 2) { drop(it); persist(); return false; }
    const h = Math.floor(it.n / 2), i = st.q.indexOf(it);
    st.q.splice(i, 1, Object.assign({}, it, { n: h, r: 0, a: 0 }), Object.assign({}, it, { k: it.k + h, n: it.n - h, r: 0, a: 0 }));
    persist();
    return false;
  }
  if (!P.rtLog('info', 'JGUP', st.pid, st.e + '.' + it.s, txt)) { sending = false; return false; } // 没有实时日志（老微信）：这次打开不再发，队列留着
  sends++; lastSendAt = t; it.r++;
  sent.push(['seg', it.s, it.k, it.n, txt.length]);
  if (final) { const i = st.q.indexOf(it); if (i >= 0) st.q.splice(i, 1); } else it.a = t;
  persist();
  return true;
}

// 摘要事件：有网当场报，没网先存着（最多 50 条），有网补报；level_end 的 late 写晚了几分钟
function sum(name, d, keep) {
  const data = shape(name, Object.assign({ pid: st.pid, ver: opts.ver, env: info.env }, d));
  if (online && sums < MAX_SUM) { if (P.report(name, data)) { sums++; sent.push(['ev', name, data]); } return; }
  if (keep === false) return;
  st.sm.push({ n: name, d: data, at: now() });
  if (st.sm.length > MAX_SUM_Q) st.sm.splice(0, st.sm.length - MAX_SUM_Q);
  persist();
}
function flushSums() {
  if (!online || !st.sm.length) return;
  const t = now();
  while (st.sm.length && sums < MAX_SUM) {
    const x = st.sm.shift();
    if (x.n === 'level_end') x.d.late = Math.max(1, Math.round((t - x.at) / 60000));
    if (P.report(x.n, x.d)) { sums++; sent.push(['ev', x.n, x.d]); }
  }
  persist();
}
function diag(tag, ...a) {
  if (!live || diags >= MAX_DIAG) return;
  diags++;
  const txt = a.map((x) => String(x === undefined ? '' : x).slice(0, 300)).join(' | ');
  if (P.rtLog(tag === 'ERR' ? 'error' : 'info', 'JGDG', st.pid, tag, txt)) sent.push(['diag', tag, txt]);
}

// 宠物变化：和上次记下的比（得到 / 升级 / 进化）。进化时编号会换（小铜雀 → 铜隼），新的出现、旧的同时没了就算进化
function petDiff() {
  const s = state(), pets = s.pets || {}, ids = Object.keys(pets);
  const snap = {}; ids.forEach((id) => { snap[id] = (pets[id] && pets[id].lv) || 0; });
  const old = st.pets;
  st.pets = snap;
  if (!old) return;
  const gone = Object.keys(old).filter((id) => !(id in snap));
  ids.forEach((id) => {
    let kind = '';
    if (!(id in old)) kind = gone.length ? 'evo' : 'get';
    else if (snap[id] > old[id]) kind = 'up';
    if (kind) sum('pet_event', { kind, pet: id, lv: snap[id], stage: s.stage, dan: s.dan, pets: ids.length, day: dayNo() });
  });
}
function topLv() { const p = (state().pets) || {}; let m = 0; Object.keys(p).forEach((id) => { m = Math.max(m, (p[id] && p[id].lv) || 0); }); return m; }

function onHide() {
  if (!visible) return;
  fgAcc += now() - fgSince;
  visible = false;
  const s = state();
  petDiff();
  sum('session_end', {
    secs: (now() - stint.t) / 1000, levels: stint.levels, wins: stint.wins, stage: s.stage, dan: s.dan, pets: Object.keys(s.pets || {}).length, toplv: topLv(), feeds: stint.feeds,
    nth: st.opens, day: dayNo(), last: s.mode, lastlv: s.mode === 'play' || s.mode === 'over' ? s.lv : 0, errs: stint.errs, upq: st.q.length, uplost: st.lost,
    plat: info.plat, sdk: info.sdk, tester: s.tester, n1: st.unsure, s1: packScreen(s.scr),
  });
  // 发出去还没确认的：人走了，算没确认，下次再发
  st.q.forEach((it) => { it.a = 0; });
  // 还没切的尾巴切一段，当场发一次（人可能不回来了，「最后停在哪」最值钱）。只发这一次、不补；离上一段太近就留到下次
  cut('h');
  const tail = st.q[st.q.length - 1];
  if (tail && tail.w === 'h' && sending && online && now() - lastSendAt >= GAP && sends < MAX_SENDS) { try { sendSeg(tail, true); } catch (e) { /* */ } }
  persist();
  if (timer) { clearTimeout(timer); timer = null; }
}
function onShow() {
  if (visible) return;
  visible = true;
  fgSince = now();
  stint = { t: now(), levels: 0, wins: 0, errs: 0, feeds: 0 };
  P.netState((v) => { online = v; });
  schedule(FIRST);
}
// 听记录模块：一关打完 / 退出就切段；切后台、回前台、出错、停手、喂丹
function onEv(code, data) {
  if (!live) return;
  if (code === 'E' || code === 'q') { cut(code); return; }
  if (code === 'a' && data[0] === 'revive') { if (st.pend) { st.pend = null; persist(); } return; } // 救命把这次「输」收回了（main.js reviveFx 也会删掉 playLog 那一行）
  if (code === 'L') { flushPend(); lvl = { idle: 0, hides: 0 }; return; }
  if (code === 'm') { if (!/^(play|over|ad)$/.test(String(data[0]))) flushPend(); return; }
  if (code === 'i') { lvl.idle += Number(data[0]) || 0; return; }
  if (code === 'h') { lvl.hides++; onHide(); return; }
  if (code === 's') { onShow(); return; }
  if (code === 'b' && /^feed/.test(String(data[0])) && data[0] !== 'feedTaught') { stint.feeds++; return; }
  if (code === 'X') {
    stint.errs++;
    if (errs < MAX_ERR) { errs++; sum('game_err', { where: data[0], msg: String(data[1] || '').slice(0, 100), mode: data[3] || state().mode, lv: data[4] || 0 }, false); }
    diag('ERR', data[0], data[1], data[2]);
  }
}

function tick() {
  timer = null;
  if (!live || !visible) return;
  try {
    const t = now();
    if (!primed) { primed = true; petDiff(); } // 开机时 main.js 里 mode、petIdx 这些还没声明，第一轮再看宠物
    // 发出去 12 秒，一直在前台有网：算到了，划掉
    let changed = false;
    st.q = st.q.filter((it) => { if (it.a && t - it.a >= CONFIRM) { changed = true; return false; } return true; });
    if (changed) persist();
    flushSums();
    const busy = t - T.lastInputAt() < BUSY && state().mode === 'play'; // 正在拖块：等手停了再压缩
    if (sending && online && !busy && t - lastSendAt >= GAP && sends < MAX_SENDS) {
      const it = st.q.find((x) => !x.a);
      if (it) sendSeg(it, false);
    }
  } catch (e) { /* 上传出错就算了，下一轮再说 */ }
  schedule(TICK);
}
function schedule(ms) {
  if (timer || !live) return;
  timer = setTimeout(tick, ms);
  if (timer && typeof timer.unref === 'function') timer.unref(); // node 里测试时不拖住进程
}

// main.js 开机时调一次：o = { ver, state() }，state() 返回 { stage, dan, pets, tester, mode, lv }（只读，上传模块不碰存档）
function start(o) {
  if (booted) return;
  booted = true;
  try {
    if (!ON || !P.isWx) return; // 网页版不启动
    opts = o || {};
    info = P.wxInfo();
    if (info.plat === 'devtools') return; // 开发者工具里不传，免得 Kira 自己测的混进去
    st = loadState();
    stint = { t: now(), levels: 0, wins: 0, errs: 0, feeds: 0 };
    fgAcc = 0; fgSince = now(); mark = { fg: 0, src: 'o' }; wait = null;
    live = true;
    P.rtTag(st.pid);
    persist();
    T.onRec(onEv);
    P.setDiag((tag, ...a) => diag(tag, ...a));
    P.onRejection((msg) => T.rec('X', 'promise', String(msg).slice(0, 160), '', state().mode || '', state().lv || 0));
    P.onMemory((level) => T.rec('X', 'mem', '内存告急 ' + level, '', state().mode || '', state().lv || 0));
    P.netState((v) => { online = v; });
    P.onNet((v) => { online = v; if (!v) st.q.forEach((it) => { it.a = 0; }); else schedule(FIRST); });
    schedule(FIRST);
  } catch (e) { live = false; }
}
// 一关结束（main.js 的 logPlay 里，playLog 那一行写完之后调）：row = 刚写的那一行，gg = 这一局
// 输了的先不报：玩家还可能「看广告救命」，救了这次输就不算（main.js reviveFx 会把 playLog 那一行删掉）。
// 等他开下一关、或者离开结算页再报；救了就扔掉。存在 jgx_up1 里，停在结算页被杀掉、回来接着救也对得上
function levelEnd(row, gg) {
  if (!live || !row) return;
  try {
    flushPend();
    const s = state(), stg = (gg && gg.stage) || {}, lv = row.lv || 0;
    const kind = stg.rush ? 'rush' : stg.goal && stg.goal.boss ? 'boss' : stg.hard ? 'hard' : stg.teach ? 'teach' : 'normal';
    const d = {
      lv, ch: Math.floor((lv - 1) / 10) + 1, kind, res: row.quit ? 'quit' : row.won ? 'win' : 'lose', moves: row.moves, secs: row.sec, prog: row.prog, slots: row.slots, dan: row.dan,
      pet: row.pet, petlv: row.petLv, first: row.won && gg && gg._settleInfo && !gg._settleInfo.petReplay ? 1 : 0, skills: row.skills, rescues: row.rescues, ads: row.ads,
      wave: row.wave, lent: row.lent, resumed: row.resumed, rush: row.rushSec, fclr: row.firstClear, fgoal: row.firstGoal, dry: row.maxDry, pgoal: row.petGoals, mgoal: row.myGoals,
      idle: lvl.idle, hides: lvl.hides, tester: s.tester, seq: lastCut, late: 0,
      n1: s.taught, n2: wait && wait.lv === lv ? wait.n2 : -1, s1: wait && wait.lv === lv ? wait.s1 : '',
    };
    mark = { fg: fgNow(), src: 'r' }; // 下一关的等待从这一刻（结算）起算；wait 留着：看广告救回来再打完，报的还是这一关开头那次等待
    if (d.res === 'lose') { st.pend = { d, at: now() }; persist(); } else reportLevel(d, 0);
    petDiff();
    persist();
  } catch (e) { /* */ }
}
// 段 7：main.js 在这一关第一次能拖的那一帧调一次
function ready() {
  if (!live) return;
  try { wait = { lv: state().lv, n2: Math.min(WAIT_MAX, Math.max(0, Math.round((fgNow() - mark.fg) / 1000))), s1: packWait(mark.src) }; } catch (e) { /* */ }
}
function flushPend() { if (st && st.pend) { const p = st.pend; st.pend = null; reportLevel(p.d, p.at); persist(); } }
function reportLevel(d, at) {
  const lv = d.lv;
  st.att[lv] = (st.att[lv] || 0) + 1; st.nlv = (st.nlv || 0) + 1;
  stint.levels++; if (d.res === 'win') stint.wins++;
  d.tries = st.att[lv]; d.nlv = st.nlv; d.day = dayNo();
  if (at && now() - at > 60000) d.late = Math.round((now() - at) / 60000); // 停在结算页很久（或被杀掉、下次打开）才报的
  sum('level_end', d);
}

module.exports = { start, levelEnd, ready, packScreen, packWait, S1_MAX, pid: () => (st ? st.pid : ''), FIELDS, SPEC, ON, _st: () => st, _sent: sent, _tick: () => { if (timer) { clearTimeout(timer); timer = null; } tick(); }, _live: () => live };
