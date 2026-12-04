// 《爆爆小妖》主程序（九宫消 + 宠物）：章页、关牌、关里、结算、宠物园、设置、放映室的画面和流程。规则在 petgame.js / core.js，关卡在 chapter1.js、chapter2.js（petlevels.js 汇总），
// 演示走 reel.js（播放器）+ reels.js（分镜表）+ teach.js（第一次不能点掉的闸门）。旧的旅程地图、经典拼画、三件道具（ITEMS）早拆了（段 6 第 12 步删掉最后的 ITEMS 表）。
const P = require('./platform.js');
const C = require('./config.js');
const core = require('./core.js');
const CELL = core.CELL;
const PG = require('./petgame.js');
const PLV = require('./petlevels.js');
const EC = require('./economy.js'); // 段 2：丹的算术全在这里（槽、结算、升级价、老存档换算）
const FLOW = require('./flow.js'); // 段 3 规则 2：过关以后走哪几步（结算 → 过章 → 新宠物出场 → 教换宠物 → 下一关）
const LY = require('./layout.js');
const LVI = require('./levelinfo.js'); // 段 5：一关的简报（关牌第一、二行，预告条，关里「后面还有几拨」都从它拿）
const T = require('./telemetry.js'); // 全流程试玩记录（0.9.12）
{ const rec0 = T.rec; T.rec = (...a) => { let quiet = false; try { quiet = mode === 'reels' || !!live; } catch (e) { quiet = false; } if (quiet && !(a[0] === 'b' && /^reelRoom/.test(a[1])) && a[0] !== 'X' && a[0] !== 'S') return; return rec0.apply(T, a); }; } // 段 6：放映室里只记「进过放映室」（T613），出错和「记一下」照记
const UP = require('./uplink.js'); // 试玩数据自动上传（上传线 11-29）
const VERSION = '0.9.27'; // 0.9.27 提审前试玩版：段 7 新皮肤 + 教学动画 + 背景乐缓存封顶

const PAL = require('./palette.js'); // 段 4：全游戏的颜色只从色表取（《双城之战》色板 B）
const D = require('./draw.js'); // 段 4：画零件（方块、障碍、符号、计数器、能量环、涂鸦特效）
const ART = require('./pets_art.js'); // 段 4：宠物 / 墨怪的画法表
const REEL = require('./reel.js'); // 段 6：小棋盘动画播放器（壁画、演示板、出场、主线、放映室都用它放）
const REELS = require('./reels.js'); // 段 6：全部分镜的表
const TEACH = require('./teach.js'); // 段 6：「演给你看」的闸门（第一次不能点掉，最长 6 秒，演完等你点）
// 方块颜色编号 → [本, 亮, 影]（段 4 第 1 步先照旧编号换算，第 2 步换成新 5 色编号）
const blk = (ci) => { if (ci === -1) return [PAL.A.stone, PAL.A.stone, PAL.pit]; if (ci < 0) return [PAL.inkBody, PAL.inkBody, PAL.inkShade]; const t = PAL.elem(PAL.fromOld(ci)); return [t.base, t.lit, t.shade]; };
let CH = PAL.chapter(0); // 这一章的染色（Cc 11-29 定跟五行走：第一章金、第二章土……），进关、翻章时换
// 旧色名对新色表（附录 A-1 的对照）：页面上的底、面板、字都从这里取；red、jade 删了（红只当火用，「完成」不另造颜色）
// ---------- 段 4 时间表（细设计附录 B，毫秒，全是起始值；手把手过前两章时只改这张表）----------
const TIMING = {
  pickUp: 90, skillBack: 160, enlarge: 140, pinch: 100, biteSnap: 60, biteBreak: 240, biteHold: 80, biteShrink: 160, turnStep: 140, peckFlip: 100,
  land: 90, flashOn: 70, flashOff: 50, flashN: 2, breakStep: 45, breakWhite: 80, breakStar: 80, breakScatter: 100, clearCap: 1000, rushSpeed: 0.6,
  flyPop: 80, flyTravel: 420, hitSquash: 220, digitOut: 300, digitIn: 180, flyGap: 90,
  ringFly: 380, ringLight: 160, ringFullOn: 120, ringFullOff: 80, ringOffStep: 40,
  crawlCrouch: 120, crawlHop: 280, crawlLand: 100, crawlGap: 80, crawlCap: 900,
  spitLean: 120, spitFly: 320, spitSplat: 100, spitGrow: 160,
  bossCrouch: 160, bossLeap: 420, bossLand: 120, stompRing: 90,
  praiseStroke: 220, praiseTotal: 600, crumbFly: 320, bgmFade: 1000,
  // 段 5（细设计附录 B）
  press: 60, cardFly: 360, cardSettle: 140, cardBack: 260, cardRise: 250, monPop: 40, petSlide: 160, hudIn: 220, danLit: 70, danBite: 160, waveShift: 180,
  winMoment: 600, overRise: 250, slotGap: 280, danGap: 90, lvCrouch: 500, lvJump: 400, lvBead: 600, lvShow: 700, lvSkipAfter: 900, bubblePop: 120, breathe: 1200,
  cellUnlock: 300, chapSlide: 220, toggle: 150, resetHold: 2000,
  shake: [[1, 6], [1.5, 10], [2, 16]], // 越抖越快三档：还剩 3 / 2 / 1 手 → [像素, 一秒抖几下]
  // 段 6（细设计附录 C，全是起始值；段 8 和 Cc 在放映室里一起调，只改这一节）
  reel: { handIn: 200, handPress: 160, handDrag: 700, handLift: 120, handHold: 420, handOut: 200, handRest: 400, handTapRest: 720, handHush: 250, handRetry: 1500, handAgain: 8000,
    paneSwitch: 180, paneHold: 300, paneDim: 0.35, showIn: 180, showOut: 180, okReady: 150, greyShake: 240, showAutoClose: 800, lockMax: 6000, liveAutoClose: 500,
    nod: 560, shakeHead: 560, bristle: 600, look: 300, hop2: 560, carryLand: 300, carryFly: 700, carryHover: 400, carryBack: 260,
    bumpLean: 120, bumpGo: 140, bumpBack: 120, bumpFoot: 200, revFly: 260, revLand: 120, revHop: 280, revBack: 260, revBreakStep: 40,
    openWait: 400, openAfter: 300, fixDingAt: 120, ent: [600, 900, 900, 500, 1100, 600], evoLock: 5400, wheelFly: 420, wheelHit: 220, wheelOn: 300, adSpin: 3000 },
  // 0.9.27 三样留人小东西（全量设计第 275 条，台账 R-212）：第二天亮丹每颗隔 80、一颗弹出来 220、进章页等 350 再开始；出战宠物跳两下共 560；剪影走掉 900；第一次输看一眼 600
  retain: { danStep: 80, danPop: 220, danWait: 350, hop: 560, silAway: 900, lossLook: 600 },
};
const COL = {
  get bg() { return CH.bgTop; }, get bgLow() { return CH.bgLow; }, get bg2() { return CH.tray; },
  wood: PAL.panel, woodDark: PAL.pit, woodLine: PAL.greyDim,
  get cellA() { return CH.cellA; }, get cellB() { return CH.cellA; }, get cellC() { return CH.cellB; }, get cellD() { return CH.cellB; },
  copper: PAL.brass.base, brass: PAL.brass.base, brassLight: PAL.brass.lit, brassDark: PAL.pit,
  // 新皮肤第 3 块（规矩表第六节字色）：纸底、面板、金按钮上的字和图标一律墨线；墨色小牌上的数字用面板色（计数器自己画）。dim = 灰线：只给版本号、编号这类小字和「还没到」的关号、锁
  ink: PAL.A.ink, steam: PAL.A.panel, get text() { return DK ? PAL.A.panel : PAL.A.ink; }, dim: PAL.A.noLine, hot: PAL.brass.lit, // 新皮肤第 4 块：头目关转暗时字、图标换面板色（规矩表第一节第 3 张表）
};
const KEY = 'luoshu_save_v1';

function freshSave() {
  return {
    wins: 0, won: [false, false, false], litEver: [0, 1, 2].map(() => new Array(9).fill(false)),
    items: {}, tutorialDone: false, plays: 0, // 段 2：金币、分数、最高分、局外单格删了
    stage: 0, introSeen: {}, // 旅程：已经过了几关、哪些说明卡看过
    siegeDone: false, siegeBest: 0, // 守城：第一局（教学）打过没有、最多守住几波
    daily: null, // 每日一城：{ date, tries, extra, best, bestHit }
    // 0.5 九宫消 + 宠物：宠物章节过到第几关、有哪些宠物（等级、这一级喂了几颗丹）、出战顺序、丹袋里几颗丹
    // 段 2：slots = 每关最好亮过几个丹槽、从槽里拿走了几颗 { [关]: { s, got } }；econ = 照段 2 换算过（新存档不用换算）
    petStage: 0, pets: {}, petOrder: [], dan: 0, slots: {}, econ: EC.ECON_VER, petSeen: {}, petTutDone: false,
    cutSeen: {}, // 0.6.1 过场：哪些看过（看过的第二次起播短版；「重新开始」也不清）
    seen: {}, taught: {}, seenVer: 1, // 段 6（附录 A-6）：每段演示看完整过几遍；局内局外教学每项 { shows 演了几遍, ok 做对了没有, t0 第一次出现 }。老存档没有 seenVer：照老记号换算一次
    siegeRuns: 0, relicSeen: {}, relicGot: {}, // 守城玩过几局；哪些机关见过发动、拿到过（第一次发动打一句说明、卡上标「新」）
  };
}
const loadedSave = P.load(KEY); // 段 2：换算老存档之前原样留一份（见 fixSave）
let save = Object.assign(freshSave(), P.load(KEY) || {});
if (loadedSave && !(loadedSave.econ >= EC.ECON_VER)) delete save.econ; // 老存档：不能让 freshSave 的「换算过了」盖上去
if (loadedSave && !loadedSave.seenVer) delete save.seenVer; // 段 6：同上，「看过」的表要照老记号换算
if (!save.introSeen) save.introSeen = {};
if (!save.relicSeen) save.relicSeen = {};
if (!save.relicGot) save.relicGot = {};
if (!save.pets) save.pets = {};
if (!save.petOrder) save.petOrder = [];
if (!save.petSeen) save.petSeen = {};
let live = null; // 段 6 第 2 步：放映室的实景段（临时存档摆一个小局面）：{ e, keep 原来的存档, end }。演的时候存档不写进手机
const persist = () => { if (!live) P.save(KEY, save); };
// ---------- 段 3 规则 11（R-062）：中途退出接着打。每放一块、用一次技能块、用一次救命之后存一份（只留一份，键 luoshu_run_v1）----------
// 存的是 { ver, table, idx, stage（进关时实际用的那份，连同「只差 1 格」和连输保护改过的 d）, team, seed, lent, fresh, resumes, snap（规则层 g.snapshot()）}
// 版本号或关卡表指纹对不上、存盘坏了：丢掉，从关牌重新开始，不报错。冲锋关不存（比的是秒数）
const RUN_KEY = 'luoshu_run_v1';
const TABLE_SIG = (() => { const str = JSON.stringify(PLV, (k, v) => (k === 'intro' ? undefined : v)); // 段 6：第 5 关加了 intro（只管弹哪块壁画、不进规则），不算进指纹，0.9.25 打到一半的那一盘照样接得上
  let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); })(); // 关卡表指纹（FNV-1a，微信里没有 crypto）
function writeRun() {
  if (live) return; // 放映室的实景段不存打到一半的那一盘
  if (!g || !g.pets || !g.snapshot || g.won || petIdx < 0 || !PLV[petIdx]) return;
  const snap = g.snapshot(); if (!snap) return;
  P.save(RUN_KEY, { ver: VERSION, table: TABLE_SIG, idx: petIdx, stage: g.stage, team: g.team.map((p) => ({ id: p.id, lv: p.lv })), seed: g._seed, lent: !!g.lent, fresh: g._fresh || null, resumes: g._resumes || 0, snap });
}
function clearRun() { if (!live && P.load(RUN_KEY)) P.save(RUN_KEY, null); }
function readRun(i) {
  if (live) return null;
  const r = P.load(RUN_KEY);
  if (!r || typeof r !== 'object') return null;
  if (r.ver !== VERSION || r.table !== TABLE_SIG || !r.stage || !Array.isArray(r.team) || !r.snap) { clearRun(); return null; }
  if (r.idx !== i) return null; // 段 5（R-181）：存的是别的关：留着（开别的关的关牌不删它，点 ▶ 才删）
  return r;
}
// 有 idx === i 的存盘就接着打：不弹关牌、不弹说明卡、不演「开局先演」。成功返回 true
function resumeRun(i) {
  const r = readRun(i); if (!r) return false;
  let gg = null; try { gg = PG.restorePetGame({ stage: r.stage, team: r.team, seed: r.seed }, r.snap); /* 段 4：10 级小土块的画面接上了，打开 */ } catch (e) { gg = null; }
  if (!gg) { clearRun(); return false; }
  petIdx = i; stageIdx = -1; g = gg;
  g.lent = !!r.lent; g._fresh = r.fresh; g._seed = r.seed; g._resumes = (r.resumes || 0) + 1; g._opened = true;
  g.startMs = P.now() - (g.elapsed || 0) * 1000; // 用时只算在关里的时间
  chapView = null; chapSel = null; startCard = null;
  startPet(g.stage); mode = 'play';
  T.rec('R', i + 1, g.moves);
  writeRun(); // 恢复次数记上
  if (g.over && !g.won) { // 堵死了、停在「看广告救命还是放弃」那一页时退出的：回来还是那一页（那次输已经记过了，不再算一次）
    result = { won: false, reason: g.reason, near: g.nearMiss(), caught: g.caught, gift: null, pay: EC.settle(save, i, g.stage, runOf(g), today()) };
    g._settled = true; g._ended = true; g._settleInfo = { petReplay: i < save.petStage }; mode = 'over'; overAt = clock;
  }
  startLevelMusic(g.stage, i, false);
  return true;
}

// ---------- 画布和布局 ----------
const scr = P.setup(onTouch);
T.rec('o', VERSION, Math.round(scr.width), Math.round(scr.height), Math.round(Date.now() / 1000)); // 试玩记录：开游戏
UP.start({ ver: VERSION, state: () => ({ stage: save.petStage, dan: save.dan, pets: save.pets, tester: save.tester ? 1 : 0, mode, lv: petIdx + 1, taught: taughtOk(), scr: { W: LY.M.W, H: LY.M.H, top: LY.M.safe.top, bottom: LY.M.safe.bottom, cap: LY.M.safe.capsule, dpr } }) }); // 段 7：taught、scr 给备用位（test/uplink_spare.md）
function taughtOk() { let n = 0; const t = save.taught || {}; for (const k in t) if (t[k] && t[k].ok) n++; return n; } // 局内局外教学一共做对过几项（持续想玩计划第二节「备用位」） // 上传模块只读这几样，不碰存档
let ctx = scr.ctx; // let：过场要借现成的画法（petIcon、inkMonster）画到离屏画布上，见 withCtx
const { width: W, height: H, dpr } = scr;
D.init({ makeCanvas: P.makeCanvas, dpr }); ART.init({ makeCanvas: P.makeCanvas, dpr, loadImage: P.loadImage }); // 段 4：零件、宠物画到离屏小画布上缓存
// 段 6 第 1 步：播放器接上声音、震动、规则表；开机把整张分镜表体检一遍，有错的那一段换成一格空板（记一条错误，游戏照样起得来）
REEL.init({ sound: (n, v) => P.sound(n, v), haptic: (lv) => haptic(lv), rules: { PG }, u: () => LY.u() });
const CLIP = {}; REELS.CLIPS.forEach((c) => { CLIP[c.id] = c; });
{ let bad = []; try { bad = REEL.lint(REELS.CLIPS, { PG }); } catch (e) { bad = [{ id: '?', msg: String(e && e.message) }]; } bad.forEach((e) => { if (CLIP[e.id] && !CLIP[e.id].script) CLIP[e.id] = Object.assign({}, REEL.EMPTY, { id: e.id, group: CLIP[e.id].group }); }); if (bad.length) setTimeout(() => logErr('reelLint', bad.slice(0, 5).map((e) => e.id + ' ' + e.msg).join('；')), 0); }
const clipOf = (id) => CLIP[id] || null;
TEACH.init({ REEL, LY, clip: clipOf, save: () => save, persist: () => persist(), rec: (...a) => T.rec(...a), sound: (n, v) => P.sound(n, v), haptic: (lv) => haptic(lv), icon: (n, x, y, s2, c) => drawIcon(n, x, y, s2, c), button: (b) => buttons.push(b), W: scr.width, H: scr.height, T: TIMING.reel, bottom: () => SAFE.bottom || 0, onError: (w, e) => logErr(w, e) });
// 段 6 第 3 步：开一段演示（盖在原来那页上面，原来那页停住）。全游戏只从这里进闸门
let showPrev = 'play';
function showClip(id, params, opts) {
  opts = opts || {}; if (!clipOf(id)) { if (opts.then) opts.then(); return false; }
  if (mode !== 'show') showPrev = mode;
  const then = opts.then; mode = 'show';
  return TEACH.show(id, params, Object.assign({}, opts, { then: () => { if (mode === 'show' && !TEACH.active && !TEACH.queued) mode = showPrev; if (then) then(); } }));
}
function skipShow() { let n = 0; while ((TEACH.active || TEACH.queued) && n++ < 30) TEACH.skipForTest(); if (mode === 'show' && !TEACH.active) mode = showPrev; }
let reelShow = null; // 段 6 第 1 步：最薄的挂钩（测试、截图用）：盖在当前页面上放一段，不进闸门
function showReel(id, params, frame, layout) { const c = id && clipOf(id); reelShow = c ? REEL.open(c, { params, frame: frame || LY.peek('show.card'), layout }) : null; return reelShow; }
function withCtx(c2, fn) { const keep = ctx; ctx = c2; try { fn(); } finally { ctx = keep; } }
const L = {};
// 微信右上角的胶囊按钮（「···」和关闭）永远盖在最上面。地图页的设置齿轮和「›」、宠物园的丹数原来正好在它底下（看不见、点了是关游戏）：
// 这两页的顶栏整体让到胶囊下面（0.9.14 debug）。关里顶上右边本来就空着，不用动；网页里没有胶囊，也不动
// 段 5 第 1 步（细设计第二节第 2 条）：安全区三样从平台层来（真机读手机给的，网页里照同一张表；预览里也永远有胶囊）。
// 每页都量在四条线上：胶囊行（回去的按钮）、内容顶 = 胶囊底 + 8、内容底 = 屏高 − max(底部横杠, 8)、左下角的笔
const SAFE = scr.safe, CAP = SAFE.capsule;
const contentTop = () => Math.round(CAP.bottom) + 8;
const contentBottom = () => H - Math.max(SAFE.bottom || 0, 8);
const uiTop = () => contentTop(); // 段 5：每页都从内容顶起（不再读关里挪过的 L.top，顶边不串味）；页面代码向布局表要框
let guidesOn = P.urlFlag('guides'); // 预览的调试层：游戏自己画胶囊虚线框和底部横杠虚线
// 守城要在棋盘上面留一大块「战场」（车从上往下压向城墙），所以棋盘小一点、往下挪
function setLayout(kind) {
  const siege = kind === 'siege';
  const petsL = kind === 'pets';
  L.kind = kind;
  L.top = H > 760 ? 34 : 14;
  const head = siege ? 240 : petsL ? 156 : 86; // 棋盘上面留多高（宠物栏要一行）
  let B = Math.min(W - 20, Math.floor(H * (siege ? 0.43 : petsL ? 0.45 : 0.48)), 432);
  // 守城：上面战场 + 棋盘 + 托盘（至少 110）+ 底下 70，装不下就把棋盘再缩
  if (siege || petsL) B = Math.min(B, H - L.top - head - 22 - 110 - 70);
  L.cell = Math.floor(B / 9);
  L.board = L.cell * 9;
  L.bx = Math.round((W - L.board) / 2);
  L.by = L.top + head;
  // 底下原来留 96 给墨非小人，现在只留 64（「换一组」按钮）+ 底部横杠（段 5：390×844 上盘面、托盘整块上移 16，大小不变）
  const FOOT = 64 + (SAFE.bottom || 0);
  L.trayH = Math.max(110, Math.min(L.cell * 4, H - (L.by + L.board + 22) - FOOT));
  // 屏幕高出来的部分：整体往下挪一点，手指够得着
  const slack = H - (L.by + L.board + 22 + L.trayH + FOOT);
  if (slack > 0) { const sh = Math.round(slack * (siege ? 0.3 : 0.45)); L.top += sh; L.by += sh; }
  // 段 5：关里顶栏那一排（贴着盘面上沿，冲锋关再往上让出倒计时条）的上沿不许高过内容顶：胶囊特别低的手机上，盘面整块往下让到刚好不高过
  { const u = Math.max(0.92, Math.min(1.1, W / 390)), hudTop = L.by - 9 - ((L.rush ? 53 : 6) + 36) * u, need = Math.ceil(contentTop() - hudTop); if (need > 0) { L.top += need; L.by += need; } }
  L.trayY = L.by + L.board + 22;
  L.mini = Math.max(16, Math.round(L.cell * 0.56)); // 底下三块的格子大小（0.9.17 学 Woodoku：托盘里画小，拿起来变成盘上格子那么大）
  L.footY = L.trayY + L.trayH + 8;
}
setLayout('normal');

// 新皮肤第 5 块（台账 R-200，全量设计第 261 条）：11-24 的 MJ 主页大图撤了（images/home.jpg 删出包，原图在 生图/Midjourney/九宫消_第1批/），主页全用代码画（drawHome）
// 段 4：旧的五张 MJ 宠物头像（config.petArt）不再引用，宠物全照 js/pets_art.js 的画法表画（文件留着不删，T418）
// 块的颜色：棋盘上每格记住放下时的颜色
const colorAt = new Array(81).fill(0);
function handColor(i) {
  if (g && g.pets) return g.handColor[i];
  const n = PAL.ORDER.length;
  return ((g.deals || 0) * 3 + i * 2 + (g.seedColor || 0)) % n;
}

// ---------- 状态 ----------
let g = null; // 这一局
let paintIdx = 0;
let mode = 'play'; // play / over / album / ad
let overAt = 0; // 结束的时刻（结算页晚一点出来）
// ---------- 过场排队（段 6 第 11 步，细设计第四节第 11 步、第五节庚；R-099）：主线 S01–S04 走闸门（整屏，第一次锁着、演完等点）----------
// 对外的名字不变（pending、playing、chapter、petIntro、chapterClear、clear、skip、start），老测试的 G.CUT.clear() 照样能用。
// 旧的带字过场（js/cuts.js、js/cutscene.js，第二章还是旧场景、旧头目那版）删了。章末壁画演完记下 save.wheelQ = 第几章，下次进章页演一次「光飞来点亮一瓣」
const STORY_OPEN = ['S01', 'S02'], STORY_CLEAR = ['S03', 'S04'];
const isStory = (id) => /^S0\d$/.test(id || '');
const CUT = {
  q: [],
  get pending() { return this.q.length > 0; },
  get playing() { return !!TEACH.active && isStory(TEACH.active.id); },
  chapter(ch) { const id = STORY_OPEN[ch]; if (id && clipOf(id)) this.q.push({ id, key: 'chapter' + ch }); },
  chapterClear(ch) { const id = STORY_CLEAR[ch]; if (id && clipOf(id)) this.q.push({ id, key: 'clear' + ch, ch }); },
  petIntro(id) { if (entranceQ.indexOf(id) < 0) entranceQ.push(id); }, // 老名字：新宠物出场第 10 步起走 entranceQ
  start() { playCuts(); },
  skip() { if (this.playing) TEACH.skipForTest(); },
  clear() { this.q.length = 0; if (this.playing) { TEACH.clear(); if (mode === 'show') mode = showPrev; } },
};
let startCard = null; // 进关前的关卡卡片：{ t, i, next }
// 演完一段主线：记旧的「看过」（回退老版本还认得）；章末壁画记下回章页要点亮哪一瓣
function storyDone(it) { save.cutSeen[it.key] = true; if (it.ch !== undefined) { save.wheelQ = it.ch; storyCoda(it.ch); } persist(); }
// 附录 A-8：章末壁画后的那一句尾声（全量设计第 130 条）这一段不做，只留空口子（旋律不由 Claude 写，等音乐 AI）
function storyCoda(ch) { return ch; }
// 章末壁画第二格画的是存档里真有的那几只——刚送的、还没演出场的不算（第 145 条：新宠物先在出场里露面）
const storyOwned = () => save.petOrder.filter((id) => save.petSeen[id] !== false && entranceQ.indexOf(id) < 0).slice(0, 5);
// 排着的主线一段段放（盖在原来那页上面，原来那页停住）
function playCuts() {
  if (!CUT.q.length) return;
  const list = CUT.q.splice(0), last = list[list.length - 1];
  if (mode !== 'show') showPrev = mode; mode = 'show';
  TEACH.queue(list.map((it) => ({ id: it.id, params: { owned: storyOwned() }, opts: it === last ? {} : { then: () => storyDone(it) } })), () => { storyDone(last); if (mode === 'show' && !TEACH.active && !TEACH.queued) mode = showPrev; });
}
// 段 3 规则 2：开机、进章页时，有到手了还没看过出场的（中途关掉游戏、老存档补发的），一次补演一只
function catchUpEntrance() {
  if ((mode !== 'map' && mode !== 'camp') || CUT.playing || CUT.pending || TEACH.active || evoAnim || (mode === 'camp' && (guide || lvScene))) return; // 宠物园里引导、升级小场面正在走的时候不插进来（任何时刻只演一段）
  const id = entranceQ.shift() || (save.petOrder || []).find((x) => save.petSeen[x] === false); // 结算页点左上角直接回园子、中途关掉游戏的：章页、宠物园都补演
  if (!id) return;
  playEntrance(id);
}
// 段 6 第 10 步（R-097，第五节戊）：新宠物出场（第一次点不掉）→ 它的技能壁画（第一次锁着）→ ▶ → 回到宠物园（段 7 C 起两段合成一段，中间不点 ▶）。两段都看完才擦「还没看过出场」（中途关掉游戏，下次进章页补演）
let entranceQ = [];
function playEntrance(id) {
  const b = baseOf(id), lv = save.pets[id] ? save.pets[id].lv : 1, K = KFORM[id] || KFORM[b];
  if (mode !== 'show') showPrev = mode; mode = 'show'; teachShow('O03');
  // 段 7 C（全量设计第 292 条，Cc 定 B）：出场和技能壁画合成一段约 5 秒——出场（2.8 秒）演完不等 ▶ 直接接技能壁画的第三格（它当场放一次本事，前两格停在演完的样子），演完才出 ▶。完整的技能壁画留在放映室、点宠物随时重看
  const KC = clipOf(K), kFrom = KC && KC.panes ? KC.panes[2][0] : 0;
  TEACH.queue([{ id: 'E', params: { pet: b }, opts: { key: 'E_' + b, chain: true } }, { id: K, params: { pet: b, lv }, opts: { from: kFrom } }], () => { save.petSeen[id] = true; persist(); lessonOk('O03'); if (mode === 'show' && !TEACH.active && !TEACH.queued) mode = showPrev; }); // 段 7 C（R-215）：后面还排着升级演示的，不回原页
}
let result = null; // 结算信息
let drag = null; // { slot, x, y, id }
let downBtn = null, downTouch = null; // 按着的按钮、是哪根手指按的
let lastDown = { x: 0, y: 0 }; // 段 6：上一次按下的位置（点能量环：点环里的宠物 = 它的技能壁画，点环圈 = M11）
let buttons = [];
let t0 = P.now();
let last = t0;
let clock = 0; // 秒，画面用
let stopUntil = 0; // 顿帧
let shake = 0;
let fx = []; // 特效粒子（段 4：只用三样涂鸦零件拼——爆炸星 star、喷漆点 spray、涂鸦线跟着飞的东西画；碎片 shard 是爆炸星炸出来的小块）
const FX_MAX = 120; // 同屏碎片最多 120 个，多了就不再生（T419）
function addFx(o) { if (fx.length < FX_MAX) fx.push(o); }
let texts = []; // 跳字
let clearing = []; // 正在碎掉的块 { k, t }
let handSeen = [null, null, null, null], handAt = [0, 0, 0, 0]; // 托盘每格上次画的是哪块、什么时候换上的（滑上来的动画）
let enterAt = -9; // 进关：盘面上的东西从左上到右下一格格弹出来
let monIn = {}; // 墨怪冒出来的时刻（下一波、分身）：从上面掉下来、压扁一下站住
let transAt = -9; // 换页面的时刻：0.3 秒淡入
let popping = []; // 刚放下的块 { k, t }
let litAnim = []; // 城区点亮 { b, t }
let bolts = []; // 连弩 { row, t }
let rings = []; // 洛书光阵 { t, big }
let flash = 0;
let displayScore = 0;
let lastTouchMs = 0; // 0.9.17 冲锋关：犹豫 2 秒，能塞的那个空闪一下
const monSlide = {}; // 0.9.17 墨怪爬：{ 到哪格: { from, t } }，画的时候从原来那格滑过去
const cellIn = {}; // 0.9.17 冲锋关补进来的格子：{ 格: 开始弹出的时间 }
let lastTick = -1;
let ad = null; // { until, done }
let mofei = { jump: 0, say: '', sayT: 0 };
let stageIdx = -1; // 旅程第几关（0 起）；-1 = 经典拼画
// 段 4 第 6 步（R-069）：数不会自己变，一定是有东西飞过去撞了它一下。飞的东西统一成一种：
// { icon: 'mon' | 'star' | 'flame' | 'block' | 'light', kind, from, to: 计数器的名字 | 'ring', t0, dur, n, onHit }。onHit 里才改画面上的数
let flyers = [];
function fly(o) { const f = Object.assign({ t0: clock, dur: (TIMING.flyPop + TIMING.flyTravel) / 1000, n: 1 }, o); flyers.push(f); return f; }
let chipPos = {}; // 顶上每个计数的位置（每帧画的时候记下）
let chipPop = {}; // 计数收到东西时弹一下

function startCommon() {
  L.rush = !!(g && g.rush); // 段 5：冲锋关的顶栏再往上让出倒计时条（setLayout 看它）
  setLayout(g && g.siege ? 'siege' : g && g.pets && g.team.length ? 'pets' : 'normal'); // 没带宠物的关不留宠物栏
  g.seedColor = save.plays % 7;
  colorAt.fill(0);
  save.plays++;
  persist();
  mode = 'play';
  flyers = []; chipPop = {};
  result = null; drag = null; fx = []; texts = []; clearing = []; flowers = []; bigStars = []; hitBursts = []; darkFx = null; DK = false; popping = []; litAnim = []; bolts = []; rings = [];
  displayScore = 0; flash = 0; lastTick = -1;
  mofei = { jump: 0, say: '', sayT: 0 };
  stats.starts.push(P.now());
}
const stats = { starts: [], overs: [] };

// ---------- 小工具 ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
// 字（0.8）：默认不描边、字号收到 5 档（Fable UI 对照第一处：「每个字都描黑边」是看着脏的头号原因）。
// 只有画在棋盘 / 图上面的字才描：stroke = true，或者 30 号以上的大字（「过关！」这类）
const TH = { // 0.8 的「主题」：卡片、按钮、细线；段 4 换成色表里的色（字号、圆角照旧）
  card: PAL.panel, cardOn: PAL.panelOn, line: PAL.A.ink, faint: PAL.A.noLine, // 新皮肤第 3 块：线 = 墨线；faint = 灰线（还没到的关号、锁，色表「不行灰 / 灰线」）
  brass: PAL.brass.base, brassEdge: PAL.brass.edge, onBrass: PAL.BASE.line, hot: PAL.brass.lit,
  sizes: [11, 13, 16, 20, 28], rCard: 20, rBtn: 16, rCell: 14,
};
const snapSize = (n) => TH.sizes.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
// ---------- 0.9.20 全游戏一个字都不用（Cc 11-27：「你看 Journey 上面有任何一个字吗？游戏引导不用任何一个字啊」）----------
// 总闸：画面上所有带汉字的字一律不画（数字、×、✓ 这类符号照画）。只有给试玩朋友用的工具（发记录、复制、隐私指引、截屏页）留着字，
// 上线时这些工具会收起来。字原来带的意思，每一处都换成了图标、表情或小动画（按钮见 BTN_ICON，别的在各自的画面里）
const HAS_WORDS = /[\u3400-\u9fff\uf900-\ufaff\u3000-\u303f\uff01-\uff5e]/;
let allowWords = false;
const TOOL_IDS = new Set(['setReels', 'reelForget', 'reelFirst', 'setTester', 'setSendLog', 'setCopyLog', 'setPrivacy', 'overSendLog', 'overCopyLog', 'lpPrev', 'lpNext', 'lpClose']);
const wordsOff = () => !allowWords && mode !== 'logpages';
// 章页关号（新皮肤第 4 块，规矩表第六节「关号 18、最粗」）：不走 text() 的五档字号（加一档会让别处 17、19 号的字一起跳档），单独画；记进画图记录和 text() 同一个样子
function levelNum(s, x, y, size, col) { D.rec('text', x, y, 0, size, { s, mode, levelNum: 1 }); ctx.font = '900 ' + size + 'px "PingFang SC", "Hiragino Sans GB", sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(s, x, y); }
function textW(...a) { const was = allowWords; allowWords = true; text(...a); allowWords = was; } // 不管「不用字」开关都要写出来的字：游戏名、版本号
function text(s, x, y, size, col, align, weight, stroke) {
  if (s === '' || (wordsOff() && HAS_WORDS.test(String(s)))) return;
  D.rec('text', x, y, 0, size, { s: String(s), mode }); // 段 4 T413：关里画过的每一段字
  const big = size >= 30, edge = stroke === undefined ? big : stroke;
  const sz = edge || big ? size : snapSize(size);
  ctx.font = (weight || 'bold') + ' ' + sz + 'px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  if (edge) { ctx.lineWidth = Math.max(3, sz / 5); ctx.strokeStyle = COL.ink; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col;
  ctx.fillText(s, x, y);
}
// 面板（新皮肤第 3 块，规矩表第五节第 2 条）：浮起来的卡（关牌、结算板、预告条飞出去的那张）= 面板色、圆角 18、描边 3.5、墨线硬影 8，不画高光
function panel(x, y, w, h, on) { D.slab(ctx, x, y, w, h, 18, { kind: 'float', lw: D.LW.float, face: on ? PAL.A.paper : PAL.A.panel }); }
// 不浮起来的面板（托盘、宠物园、放映室的清单）：面板色、描边 2.5、纸影 4
function flatPanel(x, y, w, h, r) { D.slab(ctx, x, y, w, h, r === undefined ? 14 : r, { kind: 'panel' }); }
// 按钮（新皮肤第 3 块，规矩表第五节第 1 条；画法在 draw.js D.btn）三种，每屏最多一个金色的：
//   main 主按钮（没写 bg 的默认是它）：金正面 + 影带 + 横高光条、描边 3、墨线硬影 6；hot = 高光条一明一暗（可以点）
//   sub 小按钮（写了 bg 的、或 kind:'sub'）：面板色、描边 2.5、墨线硬影 4；hot = 左上一道金高光条一明一暗；sel = 选中（纸底色）
//   link / icon 图标按钮：面板色、圆角 9、纸影硬影 3（标签以「‹」开头的、胶囊那一行的回去类）
// 按下：整个往右下沉、影子剩一点（原来的「缩到 97%」拿掉）；off / danger = 用不了：不行灰、灰线、不画硬影
// 按钮上的图标（0.9.20 全游戏不用字）：哪个按钮画什么
function btnIcon(id) {
  if (id === 'setSound') return save.muted ? 'soundOff' : 'sound';
  if (id === 'setVibe') return save.noVibrate ? 'vibeOff' : 'vibe';
  return BTN_ICON[id] || 'play';
}
const BTN_ICON = { tomap: 'map', again: 'retry', revive: 'tvClear', play: 'play', map: 'map', settings: 'gear', lend: 'petPlus', introOk: 'play', home: 'home', double: 'x2', album: 'picture', album2: 'picture', album3: 'picture', tocamp: 'pet', toGarden: 'pet', startGo: 'play', single: 'play', shareClose: 'x', share: 'share', setVibe: 'vibe', setSound: 'sound', setReset: 'reset', setBack: 'back', reroll: 'tvSwap', next: 'play', homePlay: 'play', feedG: 'feed', evolveG: 'evolve', endless: 'play', dailyAd: 'tv', cont: 'play', classic: 'play', chPrev: 'prev', chNext: 'next', chGarden: 'pet', campPlay: 'play', campBack: 'back', camp: 'pet', back: 'back' };
// 代码画的图标（cx, cy 中心，s 大小，col 颜色）
function drawIcon(name, cx, cy, s, col, bgc) {
  D.rec('icon', cx - s / 2, cy - s / 2, s, s, { name, fly: true }); // 段 5 T540：画的是哪个图标（关着的开关不许再用带斜杠的那个）
  ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = s <= 28 ? D.LW.icon : s <= 40 ? D.LW.panel : D.LW.mainBtn; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; // 新皮肤第 3 块：图标笔画 2、圆头（第二节），大图标 2.5 / 3
  const tri = (dir) => { ctx.beginPath(); ctx.moveTo(-s * 0.28 * dir, -s * 0.36); ctx.lineTo(s * 0.38 * dir, 0); ctx.lineTo(-s * 0.28 * dir, s * 0.36); ctx.closePath(); ctx.fill(); };
  const chev = (dir) => { ctx.beginPath(); ctx.moveTo(s * 0.12 * dir, -s * 0.34); ctx.lineTo(-s * 0.2 * dir, 0); ctx.lineTo(s * 0.12 * dir, s * 0.34); ctx.stroke(); };
  const tv = () => { ctx.fillStyle = PAL.brass.base; rr(-s * 0.42, -s * 0.3, s * 0.84, s * 0.6, s * 0.1); ctx.fill(); ctx.save(); ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.tape; ctx.stroke(); ctx.restore(); ctx.fillStyle = PAL.A.panel; ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.16); ctx.lineTo(s * 0.18, 0); ctx.lineTo(-s * 0.1, s * 0.16); ctx.fill(); };
  if (name === 'play' || name === 'next') tri(1);
  else if (name === 'back' || name === 'prev') chev(1);
  else if (name === 'retry') { ctx.beginPath(); ctx.arc(0, 0, s * 0.3, -Math.PI * 0.3, Math.PI * 1.45); ctx.stroke(); ctx.beginPath(); ctx.moveTo(s * 0.32, -s * 0.38); ctx.lineTo(s * 0.3, -s * 0.06); ctx.lineTo(s * 0.02, -s * 0.16); ctx.fill(); }
  else if (name === 'map') { ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.28); ctx.lineTo(-s * 0.13, -s * 0.36); ctx.lineTo(s * 0.13, -s * 0.28); ctx.lineTo(s * 0.4, -s * 0.36); ctx.lineTo(s * 0.4, s * 0.28); ctx.lineTo(s * 0.13, s * 0.36); ctx.lineTo(-s * 0.13, s * 0.28); ctx.lineTo(-s * 0.4, s * 0.36); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-s * 0.13, -s * 0.36); ctx.lineTo(-s * 0.13, s * 0.28); ctx.moveTo(s * 0.13, -s * 0.28); ctx.lineTo(s * 0.13, s * 0.36); ctx.stroke(); }
  else if (name === 'home') { ctx.beginPath(); ctx.moveTo(-s * 0.38, 0); ctx.lineTo(0, -s * 0.36); ctx.lineTo(s * 0.38, 0); ctx.stroke(); ctx.strokeRect(-s * 0.24, -s * 0.04, s * 0.48, s * 0.38); }
  else if (name === 'gear') { ctx.restore(); gearIcon(cx, cy, s * 0.26, clock * 0.4, col, bgc); D.rec('icon', cx - s / 2, cy - s / 2, s, s, { name }); return; }
  else if (name === 'tv') tv();
  else if (name === 'tvClear') { ctx.translate(-s * 0.32, 0); tv(); ctx.translate(s * 0.72, 0); ctx.strokeStyle = col; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) ctx.strokeRect(-s * 0.2 + (i % 2) * s * 0.12, -s * 0.24 + i * s * 0.12, s * 0.22, s * 0.22); }
  else if (name === 'tvSwap') { ctx.translate(-s * 0.3, 0); tv(); ctx.translate(s * 0.68, 0); ctx.beginPath(); ctx.arc(0, 0, s * 0.2, -Math.PI * 0.3, Math.PI * 1.4); ctx.stroke(); }
  else if (name === 'pet' || name === 'petPlus') { ctx.restore(); const id = (name === 'pet' ? save.activePet : null) || save.activePet || 'tongque'; if (PG.PETS[id]) petIcon(id, cx - (name === 'petPlus' ? s * 0.18 : 0), cy, s * 0.9, 0, 0); if (name === 'petPlus') { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + s * 0.3, cy - s * 0.16); ctx.lineTo(cx + s * 0.3, cy + s * 0.16); ctx.moveTo(cx + s * 0.14, cy); ctx.lineTo(cx + s * 0.46, cy); ctx.stroke(); ctx.restore(); } return; }
  else if (name === 'feed') { ctx.restore(); danOrb(cx - s * 0.12, cy + s * 0.04, s * 0.2); ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + s * 0.24, cy + s * 0.22); ctx.lineTo(cx + s * 0.24, cy - s * 0.22); ctx.moveTo(cx + s * 0.12, cy - s * 0.08); ctx.lineTo(cx + s * 0.24, cy - s * 0.22); ctx.lineTo(cx + s * 0.36, cy - s * 0.08); ctx.stroke(); ctx.restore(); return; }
  else if (name === 'evolve') { for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-s * 0.04, -s * 0.38, s * 0.08, s * 0.76); } }
  else if (name === 'sound' || name === 'soundOff') { ctx.beginPath(); ctx.moveTo(-s * 0.36, -s * 0.12); ctx.lineTo(-s * 0.2, -s * 0.12); ctx.lineTo(0, -s * 0.32); ctx.lineTo(0, s * 0.32); ctx.lineTo(-s * 0.2, s * 0.12); ctx.lineTo(-s * 0.36, s * 0.12); ctx.closePath(); ctx.fill(); if (name === 'sound') { ctx.beginPath(); ctx.arc(s * 0.04, 0, s * 0.18, -0.9, 0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(s * 0.04, 0, s * 0.32, -0.9, 0.9); ctx.stroke(); } else { ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.14); ctx.lineTo(s * 0.38, s * 0.14); ctx.moveTo(s * 0.38, -s * 0.14); ctx.lineTo(s * 0.12, s * 0.14); ctx.stroke(); } }
  else if (name === 'vibe' || name === 'vibeOff') { ctx.strokeRect(-s * 0.13, -s * 0.3, s * 0.26, s * 0.6); if (name === 'vibe') { [-1, 1].forEach((d) => { ctx.beginPath(); ctx.moveTo(d * s * 0.24, -s * 0.2); ctx.lineTo(d * s * 0.32, -s * 0.07); ctx.lineTo(d * s * 0.24, s * 0.07); ctx.lineTo(d * s * 0.32, s * 0.2); ctx.stroke(); }); } else { ctx.beginPath(); ctx.moveTo(-s * 0.36, -s * 0.36); ctx.lineTo(s * 0.36, s * 0.36); ctx.stroke(); } }
  else if (name === 'reset') { ctx.beginPath(); ctx.arc(0, 0, s * 0.3, Math.PI * 0.2, Math.PI * 1.9); ctx.stroke(); ctx.beginPath(); ctx.moveTo(s * 0.3, -s * 0.38); ctx.lineTo(s * 0.32, -s * 0.06); ctx.lineTo(s * 0.02, -s * 0.12); ctx.fill(); ctx.fillRect(-s * 0.05, -s * 0.14, s * 0.1, s * 0.28); }
  else if (name === 'x') { ctx.beginPath(); ctx.moveTo(-s * 0.26, -s * 0.26); ctx.lineTo(s * 0.26, s * 0.26); ctx.moveTo(s * 0.26, -s * 0.26); ctx.lineTo(-s * 0.26, s * 0.26); ctx.stroke(); }
  else if (name === 'share') { ctx.beginPath(); ctx.moveTo(0, s * 0.1); ctx.lineTo(0, -s * 0.34); ctx.moveTo(-s * 0.16, -s * 0.18); ctx.lineTo(0, -s * 0.34); ctx.lineTo(s * 0.16, -s * 0.18); ctx.stroke(); ctx.strokeRect(-s * 0.3, -s * 0.06, s * 0.6, s * 0.4); }
  else if (name === 'x2') { ctx.restore(); text('×2', cx, cy, Math.round(s * 0.5), col); return; }
  else if (name === 'picture') { ctx.strokeRect(-s * 0.36, -s * 0.28, s * 0.72, s * 0.56); ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.2); ctx.lineTo(-s * 0.08, -s * 0.05); ctx.lineTo(s * 0.08, s * 0.1); ctx.lineTo(s * 0.18, 0); ctx.lineTo(s * 0.3, s * 0.2); ctx.stroke(); }
  else tri(1);
  ctx.restore();
}
function button(id, x, y, w, h, label, opt) {
  const o = opt || {};
  const iconOnly = wordsOff() && HAS_WORDS.test(String(label)) && !TOOL_IDS.has(id);
  if (TOOL_IDS.has(id)) allowWords = true;
  const k0 = o.kind || (String(label).startsWith('‹') ? 'link' : o.bg ? 'sub' : 'main'), kind = k0 === 'main' ? 'main' : k0 === 'link' || k0 === 'icon' ? 'icon' : 'small';
  const dis = !!(o.off || o.danger), pressed = downBtn === id && !dis;
  const sh = D.btn(ctx, x, y, w, h, kind, { pressed, off: dis, lit: o.hot && !dis ? breathe() : undefined, sel: !!o.sel, id });
  const fg = D.inkOf(dis), X = x + sh.dx, Y = y + sh.dy;
  if (iconOnly || label === '') { if (label !== '') drawIcon(btnIcon(id), X + w / 2, Y + h / 2 + 1, Math.min(h * 0.62, 34), fg, dis ? PAL.A.no : kind === 'main' ? PAL.TONES.jin.face : o.sel ? PAL.A.paper : PAL.A.panel); }
  else text(label, X + (String(label).startsWith('‹') ? 4 : w / 2), Y + h / 2 + 1, Math.min(o.size || (kind === 'main' ? 20 : 16), 20), fg, String(label).startsWith('‹') ? 'left' : 'center', '600');
  allowWords = false;
  if (o.dot) { ctx.fillStyle = TH.hot; ctx.beginPath(); ctx.arc(X + w - 6, Y + 6, 6, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = 1.5; ctx.stroke(); }
  if (o.ad) { // 小电视图标 = 广告
    const ix = X + w - 22, iy = Y + 6;
    ctx.fillStyle = PAL.brass.base; rr(ix, iy, 16, 12, 3); ctx.fill(); ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = PAL.A.panel; ctx.beginPath(); ctx.moveTo(ix + 6, iy + 3); ctx.lineTo(ix + 12, iy + 6); ctx.lineTo(ix + 6, iy + 9); ctx.fill();
  }
  buttons.push({ id, x, y, w, h, fn: o.fn, label: String(label) });
  return sh;
}
function gearIcon(x, y, r, a, col, hole) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = col;
  for (let k = 0; k < 8; k++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-r * 0.22, -r * 1.25, r * 0.44, r * 0.5);
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hole || PAL.A.panel; // 齿轮中间的孔 = 按钮底色（墨线齿轮上不能再用墨线挖孔）
  ctx.beginPath(); ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// ---------- 段 4：方块、障碍、砖、坑、墨怪都走画零件（js/draw.js、js/pets_art.js），这里只调用 ----------
// 方块颜色编号：规则层还记旧 7 色的编号（它只管发牌的权重和机器人的偏好；改成新编号机器人会走出不一样的棋，留底就对不上），
// 画面上一律照色表换成 5 色（附录 A-1 的 OLD7：黄铜→金、朱砂→土、青绿→木、青金→水、紫晶→火、赤铜→火、水银青→水）
const tileKind = (ci) => (ci === -2 || ci === -3 ? 'ink' : ci === -1 ? 'old' : 'b' + PAL.fromOld(ci || 0));
const toneOf = (ci) => PAL.elem(PAL.fromOld(ci || 0)); // 这个颜色编号的五行色调 { base, lit, shade, edge }
const petTone = (id) => toneOf(PG.PETS[id] ? PG.PETS[id].color : 0);
// 一块方块：state 'lit'（这一排马上会消）/ 'dim'（不行：变灰）；alpha 照旧盖掉调用前的 globalAlpha
function block(x, y, s, alpha, ci, lit, dim) {
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  D.tile(ctx, tileKind(ci), x, y, s, dim ? 'dim' : lit ? 'lit' : '');
  ctx.globalAlpha = 1;
}
// 目标图标 = 被数的东西本身：一块方块（还剩几块）、小墨怪的脸、头目的脸
function goalIcon(key, cx, cy, s) {
  if (key === 'lines') { block(cx - s * 0.36, cy - s * 0.36, s * 0.72, 1, 0); return; }
  if (key === 'boss') { bossFace((g && g.boss && g.boss.kind) || 'spit', cx, cy + s * 0.06, s * 0.36); return; }
  monFace('ink', cx, cy + s * 0.08, s * 0.38);
}
// 墨怪一家（第三节第 15 项）：小墨怪、墨苔怪、粘墨怪同一个身子，靠头顶分；头目 2×2 大号
const MON_KIND = { ink: 'ink', moss: 'moss', sticky: 'sticky' };
function monFace(kind, cx, cy, r, o) { ART.drawMon(ctx, kind, cx, cy, r, Object.assign({ blink: Math.sin(clock * 1.3 + cx * 0.1) > 0.97, dark: DK }, o || {})); /* 新皮肤第 4 块：转暗时玫红身体、眼睛不变 */ if (!(o && o.norec)) D.rec('mon', cx - r, cy - r, r * 2, r * 2, { kind }); } // norec：画在计数器牌子里的（坐标是牌子自己的，不记）
function bossFace(kind, cx, cy, r, o) { monFace(kind === 'mud' ? 'boss_mud' : 'boss_spit', cx, cy, r, o); }
// m：墨怪状态（没有就当小墨怪）；k：它在哪格（-1 = 说明卡上的示意）
function drawMon(m, k, cx, cy, r, o) { monFace(m && MON_KIND[m.t] ? m.t : 'ink', cx, cy, r, Object.assign({ wob: Math.sin(clock * 5 + cx) * r * 0.05 }, o || {})); }
// 冲锋关垫满盘面的铜砖：黄铜色、两行错开的砖缝、四颗铆钉、没有高光（和金色方块靠样子分）
function rushBrick(x, y, s) { D.tile(ctx, 'brick', x, y, s); }
// 归它管的技能块在手上：障碍自己的颜色一明一暗（同色 = 归它管，表里第 7 行）。原来一闪一闪的金边 / 红边拿掉
function obstaclePulse(kind, x, y, s, k) { ctx.globalAlpha = 0.5 + Math.sin(clock * 5 + (k || 0) * 0.4) * 0.5; D.tile(ctx, kind, x, y, s, 'lit', true); ctx.globalAlpha = 1; }
// 金属：坑里坐一块金色的锭子（小铜雀的羽毛啄得开）
function metalPlate(x, y, s, k) { D.tile(ctx, 'metal', x, y, s); const sk = g && g.hand && g.hand[3]; if (sk && sk.special === 'skill' && PG.baseId(sk.pet) === 'tongque') obstaclePulse('metal', x, y, s, k); }
// 土堆：坑里一座土色的小土包（带爪痕的块放到旁边就塌）
function dirtMound(x, y, s, k) { D.tile(ctx, 'dirt', x, y, s); if (g && g.hand && g.hand.some((q) => q && q.gnawed)) obstaclePulse('dirt', x, y, s, k); }
// 啃过的块上留三道土亮色的爪痕（Cc 11-29 定：穿山甲的技能块是一对黄铜爪子；原来是点着的小爆竹）
function clawMarks(x, y, s) {
  const t = PAL.TONES.tu; ctx.lineCap = 'round';
  for (let n = 0; n < 3; n++) {
    const x0 = x + s * (0.36 + n * 0.2), y0 = y + s * 0.18, x1 = x0 - s * 0.16, y1 = y0 + s * 0.56;
    ctx.strokeStyle = t.edge; ctx.lineWidth = Math.max(2.5, s * 0.14); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = t.lit; ctx.lineWidth = Math.max(1.2, s * 0.07); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.lineCap = 'butt'; D.rec('claw', x, y, s, s);
}
// 一对小脚印（墨怪下一手要爬去的那格）：敌亮色 + 线色描边，从它那边朝那格走过来。原来脚印底下那格淡淡发红，拿掉
function footprints(from, to) {
  const x = cellX(to % 9) + L.cell / 2, y = cellY(Math.floor(to / 9)) + L.cell / 2, dx = (to % 9) - (from % 9), dy = Math.floor(to / 9) - Math.floor(from / 9);
  D.foot(ctx, x, y, L.cell * 0.9, Math.atan2(dy, dx) + Math.PI / 2, PAL.foe, 0.65 + Math.sin(clock * 6) * 0.35);
}
// 墨怪爬一格的画法：返回 true = 这一帧画好了
const monBump = {}, bumpPop = {}; // 段 6 第 9 步（R-093）：{ 墨怪那格: { to 它本来要去的格, t } }
function bumpDraw(bp, k, x, y, s) {
  const R = TIMING.reel, a = (clock - bp.t) * 1000, m = g.mon && g.mon[k], tot = R.bumpLean + R.bumpGo + R.bumpBack + R.bumpFoot;
  if (a >= tot || !m) { delete monBump[k]; return false; }
  const cx = x + s / 2, cy = y + s / 2, tx = cellX(bp.to % 9) + s / 2, ty = cellY(Math.floor(bp.to / 9)) + s / 2;
  let d = 0, sq = 0; if (a < 0) d = 0; else if (a < R.bumpLean) d = -0.08 * (a / R.bumpLean); else if (a < R.bumpLean + R.bumpGo) d = 0.5 * ((a - R.bumpLean) / R.bumpGo); else if (a < R.bumpLean + R.bumpGo + R.bumpBack) { d = 0.5 * (1 - (a - R.bumpLean - R.bumpGo) / R.bumpBack); sq = Math.sin(((a - R.bumpLean - R.bumpGo) / R.bumpBack) * Math.PI); }
  const px = cx + (tx - cx) * d, py = cy + (ty - cy) * d;
  ctx.save(); ctx.translate(px, py + s * 0.4); ctx.scale(1 + sq * 0.15, 1 - sq * 0.22); drawMon(m, k, 0, -s * 0.4, s * 0.4); ctx.restore();
  const fa = a - R.bumpLean - R.bumpGo - R.bumpBack; if (fa < 0) footprints(k, bp.to); else for (let n = 0; n < 5; n++) { const ang = n * 1.26, dd = (fa / R.bumpFoot) * s * 0.6; ctx.fillStyle = PAL.a(PAL.foe.lit, 1 - fa / R.bumpFoot); ctx.beginPath(); ctx.arc(tx + Math.cos(ang) * dd, ty + Math.sin(ang) * dd, s * 0.07, 0, Math.PI * 2); ctx.fill(); }
  D.rec('bump', px - s / 2, py - s / 2, s, s, { k, d: Math.round(d * 100) / 100, a: Math.round(a) });
  return true;
}
// 挡住它的那一格鼓一下（放大到 108% 再回来），黄铜亮边闪一下
function bumpCellScale(k) { const t0 = bumpPop[k]; if (t0 !== undefined) { const a = (clock - t0) * 1000; if (a >= 0 && a < 160) return 1 + 0.08 * Math.sin((a / 160) * Math.PI); if (a >= 160) delete bumpPop[k]; } return 1; }
function bumpCellScaleOld(k) { for (const f in monBump) { const bp = monBump[f]; if (bp.to !== k) continue; const R = TIMING.reel, a = (clock - bp.t) * 1000 - R.bumpLean - R.bumpGo; if (a >= 0 && a < 160) return 1 + 0.08 * Math.sin((a / 160) * Math.PI); } return 1; }
function crawlDraw(sl, k, x, y, s) {
  const T1 = TIMING.crawlCrouch / 1000, T2 = T1 + TIMING.crawlHop / 1000, T3 = T2 + TIMING.crawlLand / 1000, a = clock - sl.t, m = g.mon && g.mon[k];
  const fx0 = cellX(sl.from % 9) + s / 2, fy0 = cellY(Math.floor(sl.from / 9)) + s / 2, tx = x + s / 2, ty = y + s / 2;
  const squash = (px, py, q) => { ctx.save(); ctx.translate(px, py + s * 0.4); ctx.scale(1 + q * 0.12, 1 - q * 0.2); drawMon(m, k, 0, -s * 0.4, s * 0.4); ctx.restore(); };
  if (a >= T3) { delete monSlide[k]; return false; }
  if (a < 0) { drawMon(m, k, fx0, fy0, s * 0.4); return true; } // 还没轮到它：还在原来那格
  if (a < T1) { squash(fx0, fy0, Math.sin((a / T1) * Math.PI / 2)); return true; } // 蹲一下
  if (a < T2) { const e = (a - T1) / (T2 - T1), hop = Math.sin(e * Math.PI) * L.cell * 0.4; drawMon(m, k, fx0 + (tx - fx0) * e, fy0 + (ty - fy0) * e - hop, s * 0.4); return true; } // 跳过去
  const e = (a - T2) / (T3 - T2); D.foot(ctx, tx, ty, L.cell * 0.9 * (1 + e * 0.5), Math.atan2(ty - fy0, tx - fx0) + Math.PI / 2, PAL.foe, 0.6 * (1 - e)); squash(tx, ty, Math.sin(e * Math.PI) * 0.8); // 落地压扁、脚印「噗」地散掉
  return true;
}
// 越抖越快（全游戏一张表）：还剩 3 手 1 像素 6 赫兹、2 手 1.5 像素 10 赫兹、下一手就动 2 像素 16 赫兹；更多不抖
function shakeOf(rem, seed) { const row = rem >= 1 && rem <= 3 ? TIMING.shake[3 - rem] : null; return row ? Math.sin(clock * Math.PI * 2 * row[1] + (seed || 0)) * row[0] : 0; }
function drawMonHints() {
  g.mon.forEach((m, k) => {
    if (!m || g.board[k] !== CELL.MON) return;
    if (m.step !== undefined && m.step !== null && !monSlide[k] && !monBump[k]) footprints(k, m.step); // 会爬的墨怪：下一手要去的那格冒脚印
  });
}
// 红心（大墨怪还要打几下）：段 4 第 6 步换成计数器，这里先留给说明卡的小动画
function heart(x, y, r, full) {
  ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.arc(x - r * 0.5, y, r * 0.62, 0, Math.PI * 2); ctx.arc(x + r * 0.5, y, r * 0.62, 0, Math.PI * 2); ctx.moveTo(x - r * 1.1, y + r * 0.1); ctx.lineTo(x, y + r * 1.25); ctx.lineTo(x + r * 1.1, y + r * 0.1); ctx.fill();
  ctx.fillStyle = full ? PAL.foe.lit : COL.woodLine; ctx.beginPath(); ctx.arc(x - r * 0.5, y, r * 0.5, 0, Math.PI * 2); ctx.arc(x + r * 0.5, y, r * 0.5, 0, Math.PI * 2); ctx.moveTo(x - r * 0.98, y + r * 0.12); ctx.lineTo(x, y + r * 1.08); ctx.lineTo(x + r * 0.98, y + r * 0.12); ctx.fill();
}
const cellX = (c) => L.bx + c * L.cell;
const cellY = (r) => L.by + r * L.cell;

// ---------- 拖块 ----------
// 0.9.8：有宠物的关，托盘右边多一格「宠物格」（技能块放这儿）；前三格挤一挤
const hasPetSlot = () => !!(g && g.pets && g.team && g.team.length);
const SLOT3W = () => (hasPetSlot() ? (W - 16) * 0.24 : 0); // 宠物格多宽
const slotW = () => (W - SLOT3W() - (hasPetSlot() ? 8 : 0)) / 3;
function slotCenter(i) {
  if (i === 3) return { x: W - 8 - SLOT3W() / 2, y: L.trayY + L.trayH / 2 - 4 };
  return { x: slotW() * (i + 0.5), y: L.trayY + L.trayH / 2 };
}
// 10 级地龙啃下来的小土块：停在宠物格左上角；可点范围 44×44
function crumbRect() { petslotFrame(); return LY.peek('play.crumb'); } // 段 5：小土块登记进布局表（宠物格左上角 44×44，跟着宠物格走）
function petslotFrame() { const c3 = slotCenter(3), w3 = SLOT3W() - 8, h3 = L.trayH - 12; LY.setFrame('petslot', { x: c3.x - w3 / 2, y: c3.y - h3 / 2, w: w3, h: h3 }); }
function crumbAt(x, y) { if (!g || !g.crumb || !hasPetSlot()) return false; const r = crumbRect(); return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
function slotAt(x) { if (hasPetSlot() && x > W - 8 - SLOT3W() - 4) return 3; return Math.max(0, Math.min(2, Math.floor(x / slotW()))); }
// ---------- 段 4 第 4 步：拖起来，最下沿离手指 1.6 格，所有能拖的都一样（方块、技能块、小土块；R-071、R-137）----------
// 原来两格高以上的方块只有 1.1 格、技能块只有 0.7 格，手指正好挡住。一条公式：手指到块中心 = (1.6 + 块高 / 2) 格
const LIFT_GAP = 1.6;
const liftOf = (p) => (LIFT_GAP + (((p && p.h) || 1) / 2)) * L.cell;
// 手指在 (x, y) 时，块落在哪一格（左上角）
function snap(p, x, y) {
  const left = x - (p.w * L.cell) / 2;
  const top = y - liftOf(p) - (p.h * L.cell) / 2;
  return { r: Math.round((top - L.by) / L.cell), c: Math.round((left - L.bx) / L.cell) };
}
// 反过来：想放到 (r, c)，手指该在哪（测试和教学手势用）。技能块也是同一条公式
function fingerFor(p, r, c) {
  return { x: L.bx + c * L.cell + (p.w * L.cell) / 2, y: L.by + r * L.cell + (p.h * L.cell) / 2 + liftOf(p) };
}
// 技能块拖到手上的块上（穿山甲啃、小龟转）：技能块中心进到托盘里哪一块的范围，那一块原地放大到盘面格子那么大
// 穿山甲：底边对齐托盘里那块的底边、往上长；小龟：中心固定（方便绕着它转）。两种都夹在屏幕里，并保证最下一格的手指位置 ≤ H − 24
function trayPieceSize(j) { const q = g.hand[j]; return q ? Math.min(L.mini, (slotW() - 20) / q.w, (L.trayH - 16) / q.h) : L.mini; }
function bigHandOrigin(j) {
  const q = g.hand[j], w = q.w * L.cell, h = q.h * L.cell, c = slotCenter(j), sk = g.hand[3], turn = sk && sk.kind === 'turn';
  const x = Math.max(8, Math.min(W - 8 - w, c.x - w / 2));
  let y = turn ? L.trayY + L.trayH * 0.35 - h / 2 : c.y + (q.h * trayPieceSize(j)) / 2 - h;
  y = Math.min(y, H - 24 - liftOf(SKILL1) - (q.h - 0.5) * L.cell); // 最下一格也够得着
  return { x, y: Math.max(L.by, y) };
}
const SKILL1 = { w: 1, h: 1 }; // 技能块只有 1 格
// 技能块对上了手上第几块（只看技能块的中心，不看手指）：还没对上时，中心落在第 j 个托盘格（整列 × 托盘高）里就对上 j；
// 对上以后，中心还在「放大那块的外框 + 半格」里就不换。没对上返回 null
function handHover(d) {
  const p = g.hand[3];
  if (!p || (p.kind !== 'gnaw' && p.kind !== 'turn')) return null;
  const cx = d.x, cy = d.y - liftOf(SKILL1);
  if (d.hl !== undefined && !g.hand[d.hl]) d.hl = undefined;
  if (d.hl !== undefined) {
    const o = bigHandOrigin(d.hl), q = g.hand[d.hl], m = L.cell * 0.5;
    if (!(cx > o.x - m && cx < o.x + q.w * L.cell + m && cy > o.y - m && cy < o.y + q.h * L.cell + m)) d.hl = undefined;
  }
  if (d.hl === undefined && cy >= L.trayY && cy <= L.trayY + L.trayH) { const j = slotAt(cx); if (j <= 2 && g.hand[j]) { d.hl = j; d.hlT = clock; d.rot = 0; } }
  const j = d.hl;
  if (j === undefined) return null;
  const q = g.hand[j], o = bigHandOrigin(j);
  if (p.kind === 'turn') return turnTarget(d, j, q, o, cx, cy, p);
  let best = 0, bd = 1e9;
  q.cells.forEach(([r, c], n) => { const dd = (o.x + (c + 0.5) * L.cell - cx) ** 2 + (o.y + (r + 0.5) * L.cell - cy) ** 2; if (dd < bd) { bd = dd; best = n; } });
  return { hand: j, cell: best };
}
// 小龟：水珠在哪边，块的头就朝哪边（像指南针）：上 = 没转、右 = 转 1 下、下 = 2 下、左 = 3 下；换扇区要多转过 15° 才算
// 5 级起旁边多一个「镜子里的它」，水珠放在它上面 = 翻面；10 级上方再排最多 3 个别的形状，水珠放上去 = 变成它
function turnGeo(j) {
  const q = g.hand[j], o = bigHandOrigin(j), w = q.w * L.cell, h = q.h * L.cell, sk = g.hand[3], lv = (sk && sk.lv) || 1;
  const geo = { o, cx: o.x + w / 2, cy: o.y + h / 2, mirror: null, shapes: [] };
  if (lv >= PG.EVO_LV) { const mq = PG.turnPieceOf ? PG.turnPieceOf(q, 0, true) : null; if (mq && shapeSig(mq) !== shapeSig(q)) { const mw = mq.w * L.cell * 0.7, right = o.x + w + 10 + mw < W - 8; geo.mirror = { q: mq, x: right ? o.x + w + 10 : o.x - 10 - mw, y: o.y + h - mq.h * L.cell * 0.7, s: L.cell * 0.7 }; } }
  if (lv >= PG.ULT_LV && g.turnShapes) { const ids = g.turnShapes(j) || []; const sw = L.cell * 0.45; let x = Math.max(8, o.x); ids.slice(0, 3).forEach((id, n) => { const pc = core.PIECES[id]; if (!pc) return; geo.shapes.push({ id, q: pc, x, y: o.y - pc.h * sw - 10, s: sw, n }); x += pc.w * sw + 12; }); }
  return geo;
}
const shapeSig = (q) => q.cells.map((c) => c.join(',')).sort().join(';');
function turnTarget(d, j, q, o, cx, cy, p) {
  const geo = turnGeo(j), inBox = (b) => cx > b.x - 4 && cx < b.x + b.q.w * b.s + 4 && cy > b.y - 4 && cy < b.y + b.q.h * b.s + 4;
  const sh = geo.shapes.find(inBox); if (sh) return { hand: j, shape: sh.n };
  if (geo.mirror && inBox(geo.mirror)) return { hand: j, rot: 0, flip: true };
  const ang = (Math.atan2(cy - geo.cy, cx - geo.cx) * 180) / Math.PI; // 右 0、下 90、左 ±180、上 −90
  const sectorOf = (a) => ((Math.round(((a + 90) % 360 + 360) % 360 / 90) % 4) + 4) % 4; // 上 0 右 1 下 2 左 3
  const cur = d.rot === undefined ? 0 : d.rot, center = cur * 90 - 90, diff = ((ang - center + 540) % 360) - 180;
  if (Math.abs(diff) > 45 + 15) d.rot = sectorOf(ang);
  if (d.rot !== cur) d.rotT = clock;
  return { hand: j, rot: d.rot || 0, flip: false };
}
function skillTarget(d) {
  const p = g.hand[3];
  if (!p) return null;
  const h = handHover(d);
  if (h) return h;
  const vx = d.x, vy = d.y - liftOf(SKILL1); // 技能块中心所在的那一格（原来「手指回到宠物格 = 取消」那条线拿掉：灰的时候松手 = 不用）
  const r = Math.floor((vy - L.by) / L.cell), c = Math.floor((vx - L.bx) / L.cell);
  if (!(r >= 0 && r < 9 && c >= 0 && c < 9)) return null;
  // 段 1 规则 3：拖着羽毛时每帧照 peckDir 算横竖（偏左右 = 横、偏上下 = 竖），松手传进 useSkill
  if (p.kind === 'peck') { const was = d.dir; d.dir = PG.peckDir(d.dir || 'h', (vx - L.bx) / L.cell - c - 0.5, (vy - L.by) / L.cell - r - 0.5); if (was && was !== d.dir) d.dirT = clock; }
  return { r, c, dir: d.dir };
}
// 技能块现在亮不亮：对准了能用的地方 = 亮；没对准 = 灰（灰的时候松手 = 不用）
function skillLive(d) { const tg = skillTarget(d); return !!(tg && g.skillPlan(tg)); }
// 反过来：想啃手上第 j 块的第 n 格，手指该在哪（测试用）。enter = 先让技能块中心进到第 j 个托盘格里；小龟的 n 当朝向（0 当 1 = 转一下）
function fingerForHand(j, n) {
  const q = g.hand[j], o = bigHandOrigin(j), lift = liftOf(SKILL1), enter = { x: slotCenter(j).x, y: L.trayY + L.trayH * 0.25 + lift };
  const sk = g.hand[3];
  if (sk && sk.kind === 'turn') { const geo = turnGeo(j), rot = n > 0 ? n : 1, dx = [0, 1, 0, -1][rot], dy = [-1, 0, 1, 0][rot], rx = Math.max(L.cell * 0.3, Math.min(L.cell * 0.8, (q.w * L.cell) / 2 - L.cell * 0.3)), ry = Math.max(L.cell * 0.3, Math.min(L.cell * 0.8, (q.h * L.cell) / 2 - L.cell * 0.3)); return { x: geo.cx + dx * rx, y: geo.cy + dy * ry + lift, enter }; }
  const [r, c] = q.cells[n]; return { x: o.x + (c + 0.5) * L.cell, y: o.y + (r + 0.5) * L.cell + lift, enter };
}
// 如果放下去会消掉哪些格
function previewClear(p, r, c) {
  if (p.special === 'skill') return new Set(g.skillLit(p, r, c));
  const b = g.board.slice();
  for (const [dr, dc] of p.cells) b[(r + dr) * 9 + c + dc] = 1;
  const set = new Set();
  for (let u = 0; u < 27; u++) if (core.unitFull(b, u)) core.UNITS[u].forEach((k) => set.add(k)); // 段 1 规则 1：被障碍堵着的排拖块时不发亮
  return set;
}

// ---------- 输入 ----------
// ---------- 震动（0.9.9，照 ../../../00_震动手感规矩_1.0.md）----------
// 哪里都只叫 haptic('light' | 'medium' | 'heavy')，不直接叫 P.vibrate：
// 同一下（同一次点按、同一帧）叫了好几次，只震最重的那一档；离上一次震不到 40 毫秒就留到下一帧再震。
const HAPTIC_RANK = { light: 1, medium: 2, heavy: 3 }, HAPTIC_NAME = ['', 'light', 'medium', 'heavy'];
let hapticWant = 0, hapticLast = -1e9, hapticQueued = false;
function haptic(level) {
  hapticWant = Math.max(hapticWant, HAPTIC_RANK[level] || 1);
  if (!hapticQueued) { hapticQueued = true; Promise.resolve().then(hapticFlush); } // 这一下的代码全跑完再震，好挑出最重的
}
function hapticFlush() {
  hapticQueued = false;
  if (!hapticWant) return;
  const now = P.now();
  if (now - hapticLast < 40) return; // 没隔够：frame() 每帧还会再来叫一次
  const level = HAPTIC_NAME[hapticWant];
  hapticWant = 0; hapticLast = now;
  if (save.noVibrate) return;
  P.vibrate(level);
  if (typeof window !== 'undefined' && window.__hapticLog) window.__hapticLog.push({ t: now, level, mode }); // 机器人测试打桩
}
// 消除的「嘣嘣嘣」（0.9.11，Cc 11-25：「当我消掉色块的时候，我需要更大的震动反馈，比如说三声波浪"嘣嘣嘣"之类的。当然不要太腻」）：
// 三下，隔 80 毫秒，一下比一下轻，像浪退下去。消得越多越重。点、拿、放还是一下 light。
const CLEAR_WAVE = { line: ['medium', 'medium', 'light'], combo: ['heavy', 'medium', 'medium'], big: ['heavy', 'heavy', 'medium'], gap: 80 };
function hapticWave(levels) {
  haptic(levels[0]);
  levels.slice(1).forEach((lv, i) => setTimeout(() => haptic(lv), CLEAR_WAVE.gap * (i + 1)));
}
function hitButton(x, y) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y - 4 && y <= b.y + b.h + 6) return b;
  }
  return null;
}
function onTouch(type, id, x, y, live) { try { onTouchBody(type, id, x, y, live); } catch (err) { logErr('touch', err); drag = null; } }
// 拖到一半作废：块回托盘（切后台、系统手势把手指「吃」了，微信没给抬起）
function cancelDrag() { if (drag) { T.rec('x', drag.slot, -2, -2); drag = null; } }
P.onVisibility((visible) => { if (visible) { TEACH.restartIfPlaying(); danPend = true; } // 0.9.27：从后台切回来也算「打开」，第二天切回来照样亮丹
  if (!visible) { cancelDrag(); downBtn = null; downTouch = null; } if (P.bgm.pause) { if (visible) P.bgm.resume(); else P.bgm.pause(); } }); // 段 4：背景乐文件那一路也是切后台停、回来接着放
function onTouchBody(type, id, x, y, live) {
  // 0.9.14 debug 修两种「点什么都没反应」：live = 微信说现在还按在屏幕上的手指。
  // 拖着的那根早就不在了（没收到抬起）→ 这块作废，不然下面那句「只认一根手指」会把以后所有的点按都挡掉
  if (type === 'down') lastDown = { x, y };
  if (type === 'down' && live) { if (drag && live.indexOf(drag.id) < 0) cancelDrag(); if (downBtn && live.indexOf(downTouch) < 0) { downBtn = null; downTouch = null; } }
  if (type === 'cancel') { if (drag && drag.id === id) cancelDrag(); else if (downTouch === id) { downBtn = null; downTouch = null; } return; } // 被系统打断：不算松手
  if (mode === 'show') { const b0 = type === 'down' ? hitButton(x, y) : null; if (b0 && b0.id === 'snap') { downBtn = 'snap'; downTouch = id; return; } if (type === 'up' && downBtn === 'snap' && downTouch === id) { const b1 = hitButton(x, y); downBtn = null; downTouch = null; if (b1 && b1.id === 'snap') { T.rec('b', 'snap'); b1.fn(); } return; } if (type === 'down') T.input(); TEACH.touch(type, x, y); return; } // 段 6 第 3 步：演示中全部交给闸门，只让「记一下」的笔通过
  if (evoAnim) { if (type === 'down') { const a = clock - evoAnim.t; if (evoAnim.lock) { if (a >= EVO_LEN + TIMING.reel.okReady / 1000) closeEvo(); } else if (a > 3.2) { if (a >= EVO_LEN) closeEvo(); else evoAnim.t = clock - EVO_LEN; } } return; } // 进化动画：第一次全程点不掉（演完 ▶ 亮了才点得了）；以后前 3.2 秒不能点掉，之后点一下跳到结尾、再点关
  if (type === 'down') {
    T.input(); lastTouchMs = P.now(); if (mode === 'play') teachHush();
    if (!soundsWarm && P.warmSounds) { soundsWarm = true; setTimeout(() => P.warmSounds(NEW_SOUNDS), 400); }
    if (drag) return; // 只认一根手指
    if (mode === 'camp' && lvScene) { lvSkip(); if (!(hitButton(x, y) && hitButton(x, y).id === 'snap')) return; } // 升级小场面：0.9 秒以后点一下跳到最后，别的不动（笔照样能点）
    if (downTouch === id) { downBtn = null; downTouch = null; } // 同一根手指又按下：上一次的按钮早松了
    const b = crumbAt(x, y) && mode === 'play' && !g.over ? null : hitButton(x, y); // 段 4：小土块的 44×44 和宠物格重叠的地方归小土块
    if (mode === 'reels') { const rl = LY.peek('reels.list'); if (x >= rl.x && x <= rl.x + rl.w && y >= rl.y && y <= rl.y + rl.h) room.drag = { id, y0: y, s0: room.scroll, moved: false }; }
    if (b) { downBtn = b.id; downTouch = id; if (b.id === 'setReset') { resetHoldT = clock; resetTick = clock; } if (b.id === 'reelForget') forgetHoldT = clock; return; }
    if (mode === 'start' && startCard && startCard.closing === undefined && clock - startCard.t > (TIMING.press + TIMING.cardFly) / 1000) { const Pn = LY.used['card.panel'] || LY.peek('card.panel'); if (!(x >= Pn.x && x <= Pn.x + Pn.w && y >= Pn.y && y <= Pn.y + Pn.h)) closeCard(); return; } // 段 5：点牌外面暗的地方 = 关掉，牌飞回它来的地方
    if (mode === 'play' && g.pets && !g.over && x >= L.bx && x < L.bx + L.board && y >= L.by && y < L.by + L.board) { // 点棋盘上的墨怪 / 铁石 / 机关匣 / 头目：冒气泡说明
      const k = Math.floor((y - L.by) / L.cell) * 9 + Math.floor((x - L.bx) / L.cell);
      const mid = boardMural(k); if (mid) { tapShow(mid); return; } // 段 6：点盘上的墨怪、头目、金属、土堆 → 弹它的壁画
    }
    if (mode === 'play' && g.pets && !g.over && !g._mural && !g._openTried && !g.moves && g.stage.firstAct && y > L.trayY - 20) openNow(); // 段 7 C（R-216）：开局先演还在等那 400 毫秒，手指先按到手上的块：先演，再拿块（原来这一下会把开局先演挤掉、块 9 秒拖不了）
    if (mode === 'play' && !g.over && !g._mural && !(g._dragAt && clock < g._dragAt) && y > L.trayY - 20) { // 段 6：壁画还没弹出来之前不让拖（顺序：盘面进场 → 壁画 → 开局先演 → 你动手）
      const i = crumbAt(x, y) ? 4 : slotAt(x);
      if (i === 4 ? g.crumb : g.hand[i]) {
        drag = { slot: i, x, y, id, x0: x, y0: y, t0: clock, moved: false }; // 段 4：t0 拿起来的时刻（90 毫秒升到手指上方）、moved 拖出半格没有（防手滑）
        T.rec('p', i, i === 4 ? 'crumb' : g.hand[i].special || g.hand[i].id);
        P.sound('pick', 0.5);
        haptic('light');
      }
    }
  } else if (type === 'move') {
    if (mode === 'reels' && room.drag && room.drag.id === id) { room.scroll = room.drag.s0 - (y - room.drag.y0); if (Math.abs(y - room.drag.y0) > 6) { room.drag.moved = true; downBtn = null; } }
    if (drag && drag.id === id) { drag.x = x; drag.y = y; if (!drag.moved && Math.hypot(x - drag.x0, y - drag.y0) >= L.cell * 0.5) drag.moved = true; }
  } else if (type === 'up') {
    if (room.drag && room.drag.id === id) room.drag = null;
    // 松的是按按钮的那根手指才算点按钮。原来不分手指：一根手指搭在按钮上（左下角那支笔、宠物格、「‹ 地图」），另一根拖块、先松手，
    // 这一下被当成「松开按钮」吞掉，块悬在半空，以后点什么都没反应
    if (downBtn && downTouch === id) {
      const b = hitButton(x, y);
      const was = downBtn;
      downBtn = null; downTouch = null;
      if (b && b.id === was && b.fn) { T.rec('b', b.id); P.sound('tap', 0.5); haptic('light'); b.fn(); }
      return;
    }
    if (drag && drag.id === id) {
      drag.x = x; drag.y = y;
      drop();
    }
  }
}
// 段 4：松手没用上的块（灰的技能块、放不下的方块、按下马上松开）160 毫秒飞回原位，什么也不发生
let backAnim = null; // { slot, x, y, s, t }
function flyBack(d, p) { backAnim = { slot: d.slot, x: d.x, y: d.y - liftOf(p), s: L.cell, t: clock }; }
function drop() {
  const i = drag.slot;
  const p = i === 4 ? g.crumb : g.hand[i];
  if (p && !drag.moved) { flyBack(drag, p); drag = null; if (p.special === 'skill' && i === 3) tapShow('M11'); return; } // 防手滑：按下又马上松开（没拖出半格）一律算没用；点一下技能块 → M11
  if (p && p.special === 'skill') { // 0.9.12：技能块不走「放进空格」那套，照落点用
    const tg = skillTarget(drag), dd = drag;
    drag = null;
    if (!tg || !g.skillPlan(tg)) { T.rec('x', 3, tg ? (tg.hand !== undefined ? 'h' + tg.hand : tg.r) : -1, tg ? (tg.hand !== undefined ? tg.cell : tg.c) : -1); P.sound('deny', 0.3); flyBack(dd, p); return; } // 灰的时候松手 = 不用
    const colorsBefore = colorAt.slice();
    const biteFrom = tg.hand !== undefined && p.kind === 'gnaw' ? { slot: tg.hand, cell: tg.cell, o: bigHandOrigin(tg.hand), q: g.hand[tg.hand], ci: handColor(tg.hand) } : null;
    const pev = g.useSkill(tg);
    if (!pev) return;
    if (biteFrom) { petFx.bite = Object.assign(biteFrom, { t: clock }); const [r0, c0] = biteFrom.q.cells[biteFrom.cell], bxp = biteFrom.o.x + (c0 + 0.5) * L.cell, byp = biteFrom.o.y + (r0 + 0.5) * L.cell; P.sound(SOUND_OF.claw, 0.7); setTimeout(() => P.sound(SOUND_OF.bite, 0.8), 60); if (pev.crumb) { petFx.crumbT = clock + 0.38; petFx.crumbFrom = { x: bxp, y: byp }; } else for (let n = 0; n < 8; n++) { const a2 = Math.random() * Math.PI * 2, v = 50 + Math.random() * 80; addFx({ kind: 'shard', x: bxp, y: byp, vx: Math.cos(a2) * v, vy: Math.sin(a2) * v - 70, t: clock + 0.06, life: 0.24 + Math.random() * 0.1, s: 3 + Math.random() * 4, col: n % 2 ? PAL.TONES.tu.base : PAL.TONES.tu.lit }); } }
    if (pev.turn) P.sound(SOUND_OF.turn, 0.6);
    for (let k = 0; k < 81; k++) if (g.board[k] === CELL.BLOCK) colorAt[k] = g.color[k];
    T.rec('k', pev.skill.pet, tg.hand !== undefined ? 'h' + tg.hand : tg.r, tg.hand !== undefined ? tg.cell : tg.c, pev.skill.cells.length + (pev.skill.fill || []).length, tg.dir || '', (pev.metal || []).length + (pev.blast || []).length); // 段 1 附录 G：克制、打不动两个数删了，换成方向、打开了几个障碍
    if (pev.rescue) T.rec('r', pev.rescue);
    if (pev.wave) T.rec('w', pev.wave.no, pev.wave.of);
    if (pev.win && !g._settled) settlePet();
    writeRun(); // 段 3 规则 11：用了技能块，存一份
    juicePets(pev, colorsBefore);
    return;
  }
  const s = snap(p, drag.x, drag.y), dd = drag;
  drag = null;
  if (!p || !core.canPlace(g.board, p, s.r, s.c)) {
    if (p) { T.rec('x', i, s.r, s.c); flyBack(dd, p); }
    P.sound('deny', 0.5);
    return;
  }
  const ci = handColor(i);
  // 0.9.17 第 1 关第一手只认那一横的缺口（Cc 11-27 第 13 件之④定 A）：放别处块滑回托盘，宠物摇头
  if (g.pets && petIdx === 0 && !save.petTutDone && g.moves === 0) { const tt = tutorialTarget(); if (tt && (i !== 0 || s.r !== tt.r || s.c !== tt.c)) { T.rec('x', i, s.r, s.c); P.sound('deny', 0.5); haptic('light'); petFx.tutNo = clock; return; } }
  if (g.pets) {
    if (g.rush && !g.rushT0) g.rushT0 = P.now(); // 冲锋关的香从第一手开始烧
    const colorsBefore = colorAt.slice();
    const pev = g.place(i, s.r, s.c);
    if (!pev) { if (g.rush) { T.rec('x', i, s.r, s.c); P.sound('deny', 0.45); haptic('light'); } return; } // 冲锋关放在不会消的地方：弹回去
    T.rec('d', i, s.r, s.c, p.id, (pev.units || []).length, pev.beat || 1, (pev.collected || []).length);
    if (pev.rescue) T.rec('r', pev.rescue);
    if (pev.drain && pev.drain.length) T.rec('n', pev.drain.length);
    if (pev.wave) T.rec('w', pev.wave.no, pev.wave.of);
    for (let k = 0; k < 81; k++) if (g.board[k] === CELL.BLOCK) colorAt[k] = g.color[k];
    if (!save.petTutDone) { save.petTutDone = true; save.tutorialDone = true; persist(); }
    if (pev.win && !g._settled) settlePet(); // 赢了马上记账，结算页等动画演完再出
    writeRun(); // 段 3 规则 11：放了一块，存一份（赢了在 settlePet 里删）
    juicePets(pev, colorsBefore, p);
    return;
  }
  const ev = g.place(i, s.r, s.c);
  if (!ev) return;
  p.cells.forEach(([dr, dc]) => (colorAt[(s.r + dr) * 9 + s.c + dc] = ci));
  if (!save.tutorialDone) { save.tutorialDone = true; persist(); }
  juice(ev);
  if (g.over) endGame();
}

// ---------- 段 4：一个动作一个声（细设计第三节第 21 项、附录 A-8；R-076）：动作 → 声音的表只放这一处（T416 查：除了消除那一组，没有两个动作用同一个声）----------
const SOUND_OF = {
  pick: 'pick', place: 'place', deny: 'deny', deal: 'deal', clear: ['clear0', 'clear1', 'clear2', 'clear3', 'clear4', 'sweep'], bigClear: 'dong',
  crawl: 'skitter', claw: 'claw', bite: 'crunch', spit: 'spit', stomp: 'stomp', turn: 'turn', bump: 'bump', ringTick: 'ringtick', ringFull: 'ringfull',
  open: 'crack', praise: 'ding', peck: 'peck', petCall: 'chirp', bossHit: 'thump', wave: 'plop', tick: 'tick', button: 'tap', win: 'win', lose: 'lose',
  // 段 5（附录 A-9）：丹进袋是 danIn1、danIn2……一颗比一颗高
  cardOut: 'cardOut', cardBack: 'cardBack', slotOn1: 'slotOn1', slotOn2: 'slotOn2', slotOn3: 'slotOn3', danIn: 'danIn', bagOut: 'bagOut', waveDone: 'waveDone', holdTick: 'holdTick', holdDone: 'holdDone',
  // 段 6（附录 A-8）
  bump2: 'bump2', revHop1: 'hop1', revHop2: 'hop2', revHop3: 'hop3', fixDing: 'fixDing', ent1: 'ent1', ent2: 'ent2', ent3: 'ent3', ent4: 'ent4', wheelCrack: 'wheelCrack', inkFlow: 'inkFlow', wheelLit: 'wheelLit',
  // 段 6 第 12 步：壁画板、▶、手指、环、广告页的小电视（teach.js / reel.js 直接叫同名的）
  showOpen: 'showOpen', pane1: 'pane1', pane2: 'pane2', pane3: 'pane3', okReady: 'okReady', greyTap: 'greyTap', handTap: 'handTap', ringMerge: 'ringMerge', adSpin: 'tvSpin',
};
const NEW_SOUNDS = ['claw', 'spit', 'stomp', 'turn', 'bump', 'ringtick', 'ringfull', 'crack', 'ding', 'tick', 'cardOut', 'cardBack', 'slotOn1', 'slotOn2', 'slotOn3', 'danIn1', 'danIn2', 'danIn3', 'bagOut', 'waveDone', 'holdTick', 'holdDone', 'bump2', 'hop1', 'hop2', 'hop3', 'fixDing', 'ent1', 'ent2', 'ent3', 'ent4', 'wheelCrack', 'inkFlow', 'wheelLit', 'showOpen', 'pane1', 'pane2', 'pane3', 'okReady', 'greyTap', 'handTap', 'ringMerge', 'tvSpin']; // 段 4、段 5、段 6 新加的，第一次碰屏幕后预先算好
let soundsWarm = false;
// ---------- 爽感：照点子卡的节拍表 ----------
const BEATS = {
  1: { stop: 0, shake: 0 },
  2: { stop: 30, shake: 0 },
  3: { stop: 60, shake: 3 },
  4: { stop: 90, shake: 6 },
  5: { stop: 120, shake: 11 },
  6: { stop: 200, shake: 14 },
};
function say(s) { mofei.say = s; mofei.sayT = clock; mofei.jump = clock; }
function juice(ev) {
  const beat = BEATS[ev.beat] || BEATS[1];
  stopUntil = P.now() + beat.stop; // 画面抖、短暂停顿的强弱照原来的表（连消越多越强）
  shake = Math.max(shake, beat.shake);
  const placed = ev.placed && ev.placed.length ? ev.placed : ev.skill ? (ev.skill.fill || []).concat(ev.skill.cells || []) : [];
  placed.forEach((k) => popping.push({ k, t: clock })); // 0–90 预备：落下的块压扁再弹回
  P.sound('place', 0.7); haptic('light'); // 0 毫秒：落地声 + 轻震，一点不延后
  D.rec('drop', 0, 0, 0, 0);
  if (ev.win) darkBack(placed.length ? placed[placed.length - 1] : null); // 新皮肤第 4 块：头目关过关那一下，纸色从最后一块的落点擦回来
  if (ev.beat === 1 || !(ev.cells && ev.cells.length)) return;
  const sp = g.rush ? TIMING.rushSpeed : 1, units = ev.units || [], triple = units.length >= 3;
  const monAt = {}; (ev.collected || []).forEach((c) => { if (c.what === 'monster') monAt[c.k] = { t: c.t || 'ink' }; });
  scheduleClear(ev.cells, placed.length ? placed : ev.cells, ev._colors || colorAt, monAt, sp, triple);
  clearDeco(units, ev.streak || 1, sp, triple); // 新皮肤第 4 块：两头的喷漆花、两排以上正中的大爆炸星（规矩表第七节）
  // 90 闪：消除和弦（第几声照连消数：第 1–5 声五声往上，第 6 声起扫上去；冲锋关一块升一级）；一下消 5 处以上 / 过关那一手加低音大钟
  const lv = g.rush && ev.rushStep !== undefined ? ev.rushStep : Math.max(0, (ev.streak || 1) - 1);
  timeline.push({ t: clock + 0.09 * sp, fn: () => { P.sound(lv >= 5 ? 'sweep' : 'clear' + lv, 0.75); if (units.length >= 5 || ev.win) setTimeout(() => P.sound('dong', 0.8), 60); } });
  // 330 结果：从落点往两边碎，同时三下波浪震（「嘣嘣嘣」）；三排以上整屏再淡淡闪两下奶白光
  timeline.push({ t: clock + 0.33 * sp, fn: () => hapticWave(ev.win || ev.beat >= 5 ? CLEAR_WAVE.big : ev.beat >= 4 ? CLEAR_WAVE.combo : CLEAR_WAVE.line) });
  if (triple) petFx.bigFlash = clock + 0.33 * sp;
  if (ev.win) timeline.push({ t: clock + 0.5 * sp, fn: () => { P.sound('win', 0.8); winSndAt = clock; flash = Math.max(flash, 0.3); } });
  // 「+18」「×2」这些飘字拿掉（分数段 2 已砍，游戏里不放字）
}
// ---------- 新皮肤第 4 块：消除的喷漆花和大爆炸星（《风格规矩表 1.0》第七节「消一排」③、「一下消两排以上」「连着几手都消」）----------
// 时间照现值（闪完开始碎的那一刻炸开，不加长）。喷漆花：直径 1.8 格、墨线 2、下沿淌 10 道漆滴（宽 6、长 12–28）、上面溅 12 个小圆点（半径 2–4），一朵粉一朵青交替；
// 一次消除 2 朵（这一排的两头），连着几手都消每连一手多 1 朵、最多 4 朵；两排以上有大星时只放 2 朵（粉青一帧不超过 5%）。出现到完全收掉 900 毫秒（≤ 1 秒）
// 大爆炸星：屏幕正中（盘面中心）弹出 80、停 240、缩没 100，一共 420；粉色平涂、青色硬影往右下 6、墨线 3、左上一道白高光；直径两排 110、三排 135、四排以上 160（再加 6 道速度线）
const FX4 = { flowerLife: 900, flowerMax: 4, starPop: 80, starHold: 240, starOut: 100, starD: [110, 135, 160] };
let flowers = [], bigStars = [];
function unitEnds(u) { const cs = core.UNITS[u]; if (!cs) return []; const pc = (k) => ({ x: cellX(k % 9) + L.cell / 2, y: cellY(Math.floor(k / 9)) + L.cell / 2 }); if (u < 9) return [{ x: pc(cs[0]).x, y: pc(cs[0]).y }, { x: pc(cs[8]).x, y: pc(cs[8]).y }]; if (u < 18) return [{ x: pc(cs[0]).x, y: pc(cs[0]).y }, { x: pc(cs[8]).x, y: pc(cs[8]).y }]; /* 两头那一格的正中（不出盘面，规矩表第七节「只在发生的那几格周围」） */ const a = pc(cs[0]), b = pc(cs[8]); return [{ x: a.x, y: a.y }, { x: b.x, y: b.y }]; }
function clearDeco(units, streak, sp, triple) {
  if (!units || !units.length || !L.board) return;
  const at = clock + (0.09 + ((TIMING.flashOn + TIMING.flashOff) * (triple ? 3 : TIMING.flashN)) / 1000) * sp, multi = units.length >= 2;
  const n = multi ? 2 : Math.min(FX4.flowerMax, 2 + Math.max(0, streak - 1)), ends0 = units.flatMap(unitEnds), ends = units.length > 1 ? [ends0[0], unitEnds(units[units.length - 1])[1]].concat(ends0) : ends0; // 两排以上：第一处的这头、最后一处的那头（两朵分在两边）
  for (let i = 0; i < n && ends.length; i++) { const e = ends[i % ends.length], again = i >= ends.length; flowers.push({ x: e.x + (again ? (i % 2 ? 1 : -1) * L.cell * 0.7 : 0), y: e.y + (again ? -L.cell * 0.5 : 0), t: at + i * 0.03, col: i % 2 ? PAL.A.sprayCyan : PAL.A.sprayPink, seed: (streak * 7 + i * 13) % 97 + 1, life: FX4.flowerLife / 1000 * sp }); }
  if (multi) bigStars.push({ t: at, n: units.length, x: L.bx + L.board / 2, y: L.by + L.board / 2, sp });
}
// 一朵喷漆花：k = 0–1 这朵的一生（前 15% 鼓出来，后 30% 缩没，用缩不用变淡：变淡会叠出色板以外的色）
function sprayFlower(x, y, d, col, k, seed) {
  const rnd = (n) => { const v = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
  const grow = k < 0.15 ? 1 - Math.pow(1 - k / 0.15, 2) : k > 0.7 ? Math.max(0, 1 - (k - 0.7) / 0.3) : 1, r = d / 2 * grow; if (r < 0.5) return;
  const petals = () => { ctx.beginPath(); ctx.arc(x, y, r * 0.5, 0, Math.PI * 2); for (let n = 0; n < 7; n++) { const a = n * (Math.PI * 2 / 7) + rnd(n), rr = r * (0.26 + rnd(n + 7) * 0.12), dd = r * (0.55 + rnd(n + 3) * 0.12); ctx.moveTo(x + Math.cos(a) * dd + rr, y + Math.sin(a) * dd); ctx.arc(x + Math.cos(a) * dd, y + Math.sin(a) * dd, rr, 0, Math.PI * 2); } };
  ctx.save(); ctx.lineJoin = 'round';
  petals(); ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.fx * 2; ctx.stroke(); petals(); ctx.fillStyle = col; ctx.fill(); // 外沿一圈墨线 2（先描两倍宽再平涂，只留外沿）
  const dl = Math.min(1, k / 0.45); ctx.fillStyle = col;
  for (let n = 0; n < 10; n++) { const dx = x + (n - 4.5) / 4.5 * r * 0.8, len = (12 + rnd(n + 20) * 16) * dl * grow, w = 6 * Math.min(1, grow * 1.5); if (len < 1) continue; ctx.fillRect(dx - w / 2, y + r * 0.35, w, len); ctx.beginPath(); ctx.arc(dx, y + r * 0.35 + len, w / 2, 0, Math.PI * 2); ctx.fill(); } // 下沿淌 10 道漆滴
  for (let n = 0; n < 12; n++) { const a = -Math.PI * (0.1 + rnd(n + 40) * 0.8), dd = r * (1.05 + rnd(n + 50) * 0.5) * Math.min(1, k / 0.2 + 0.3); ctx.beginPath(); ctx.arc(x + Math.cos(a) * dd, y + Math.sin(a) * dd, (2 + rnd(n + 60) * 2) * grow, 0, Math.PI * 2); ctx.fill(); } // 上面溅 12 个小圆点
  ctx.restore();
}
function drawClearDeco() {
  flowers = flowers.filter((f) => clock - f.t < f.life); bigStars = bigStars.filter((b) => clock - b.t < (FX4.starPop + FX4.starHold + FX4.starOut) / 1000 * b.sp);
  const u = LY.u();
  flowers.forEach((f) => { const k = (clock - f.t) / f.life; if (k < 0) return; sprayFlower(f.x, f.y, L.cell * 1.8, f.col, k, f.seed); D.rec('flower', f.x - L.cell * 0.9, f.y - L.cell * 0.9, L.cell * 1.8, L.cell * 1.8, { col: f.col, k: Math.round(k * 100) / 100, fly: true }); });
  bigStars.forEach((b) => {
    const a = (clock - b.t) * 1000 / b.sp; if (a < 0) return;
    const sc = a < FX4.starPop ? 1.15 * (a / FX4.starPop) : a < FX4.starPop + 60 ? 1.15 - 0.15 * ((a - FX4.starPop) / 60) : a < FX4.starPop + FX4.starHold ? 1 : Math.max(0, 1 - (a - FX4.starPop - FX4.starHold) / FX4.starOut);
    const R = FX4.starD[Math.min(2, b.n - 2)] / 2 * u * sc; if (R < 1) return;
    if (b.n >= 4) { ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.fx; ctx.lineCap = 'round'; for (let n = 0; n < 6; n++) { const ang = -Math.PI / 2 + n * Math.PI / 3 + 0.26; ctx.beginPath(); ctx.moveTo(b.x + Math.cos(ang) * R * 1.12, b.y + Math.sin(ang) * R * 1.12); ctx.lineTo(b.x + Math.cos(ang) * R * 1.5, b.y + Math.sin(ang) * R * 1.5); ctx.stroke(); } ctx.lineCap = 'butt'; } // 四排以上：6 道速度线
    const path = (ox) => { ctx.beginPath(); for (let n = 0; n < 16; n++) { const ang = -Math.PI / 2 + n * Math.PI / 8, rr = n % 2 ? R * 0.5 : (n / 2) % 2 ? R * 0.78 : R; ctx.lineTo(b.x + ox + Math.cos(ang) * rr, b.y + ox + Math.sin(ang) * rr); } ctx.closePath(); };
    ctx.save(); ctx.lineJoin = 'round';
    path(6); ctx.fillStyle = PAL.A.sprayCyan; ctx.fill(); ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.mainBtn; ctx.stroke(); // 青色硬影往右下 6
    path(0); ctx.fillStyle = PAL.A.sprayPink; ctx.fill(); ctx.stroke(); // 粉色平涂、墨线 3
    ctx.strokeStyle = PAL.A.white; ctx.lineWidth = Math.max(2, R * 0.1); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(b.x - R * 0.34, b.y - R * 0.02); ctx.lineTo(b.x - R * 0.1, b.y - R * 0.34); ctx.stroke(); // 左上一道白高光
    ctx.restore();
    D.rec('bigStar', b.x - R, b.y - R, R * 2, R * 2, { n: b.n, a: Math.round(a), fly: true });
  });
}
// 排好每一格什么时候碎：离落点（切比雪夫距离）每远一格晚 45 毫秒；一次消除最长 1 秒（超了就把「每格晚多少」压短）；冲锋关整张表乘 0.6
// 一格同时在两排里，按早的那个时间碎。墨怪不碎：轮到它那格时弹起来吓一跳（100 毫秒），然后飞去撞计数器
function scheduleClear(cells, origins, colors, monAt, sp, triple) {
  const dist = (k) => Math.min(...origins.map((o) => Math.max(Math.abs(Math.floor(o / 9) - Math.floor(k / 9)), Math.abs((o % 9) - (k % 9)))));
  const ds = cells.map(dist), dmax = Math.max(0, ...ds);
  const flashEnd = 0.09 + ((TIMING.flashOn + TIMING.flashOff) * (triple ? 3 : TIMING.flashN)) / 1000, per = (TIMING.breakWhite + TIMING.breakStar + TIMING.breakScatter) / 1000, cap = TIMING.clearCap / 1000;
  let step = TIMING.breakStep / 1000; if (dmax && flashEnd + dmax * step + per > cap) step = Math.max(0, (cap - flashEnd - per) / dmax);
  cells.forEach((k, i) => {
    const t = clock + (flashEnd + ds[i] * step) * sp, old = clearing.findIndex((c) => c.k === k);
    if (old >= 0) { if (clearing[old].t <= t) return; clearing.splice(old, 1); }
    clearing.push({ k, ci: colors[k], t, f0: clock + 0.09 * sp, sp, flashes: triple ? 3 : TIMING.flashN, mon: monAt[k] || null, d: ds[i] });
  });
}
// 画一格正在消的：还没轮到它 = 照旧画着（闪的时候亮）；轮到了 = 先变奶白鼓到 1.15 倍（80）→ 一颗爆炸星炸开（80）→ 星淡掉，4 片碎片 + 2 点喷漆飞出去（100）→ 留一圈淡淡的喷漆印（120）
const CLEAR_LEN = (TIMING.breakWhite + TIMING.breakStar + TIMING.breakScatter + 120) / 1000;
function drawClearing() {
  const cell = L.cell;
  clearing.forEach((cl) => {
    const k = cl.k, sp = cl.sp || 1, x = cellX(k % 9), y = cellY(Math.floor(k / 9)), cx = x + cell / 2, cy = y + cell / 2, ci = cl.ci === undefined ? colorAt[k] : cl.ci;
    if (g.board[k]) { cl.dead = true; return; } // 新块落到还在碎的格子上：这格的动画直接跳到结束
    if (clock < cl.t) {
      if (cl.mon) { drawMon(cl.mon === true ? null : cl.mon, -1, cx, cy, cell * 0.4); return; }
      const ft = (clock - (cl.f0 === undefined ? cl.t : cl.f0)) / sp, per = (TIMING.flashOn + TIMING.flashOff) / 1000, lit = ft >= 0 && ft < per * (cl.flashes || 2) && ft % per < TIMING.flashOn / 1000;
      block(x, y, cell, 1, ci, lit); if (lit) D.rec('clearFlash', x, y, cell, cell);
      return;
    }
    const a = (clock - cl.t) / sp, wE = TIMING.breakWhite / 1000, sE = wE + TIMING.breakStar / 1000, eE = sE + TIMING.breakScatter / 1000, tn = cl.mon ? PAL.foe : ci < 0 ? PAL.foe : toneOf(ci);
    if (cl.mon) { if (a < 0.1) drawMon(cl.mon === true ? null : cl.mon, -1, cx, cy - Math.sin((a / 0.1) * Math.PI) * cell * 0.35, cell * 0.4, { scared: true }); return; }
    if (a < wE) { const k2 = a / wE, sz = cell * (1 + 0.15 * k2); block(cx - sz / 2, cy - sz / 2, sz, 1, ci, true); const iz = (sz - 6) * k2; if (iz > 1) { ctx.fillStyle = PAL.A.panel; rr(cx - iz / 2, cy - iz / 2, iz, iz, iz * 0.14); ctx.fill(); } } // 新皮肤收尾块：变面板色 = 一块实心面板色从正中长满（留一圈墨线；原来奶白一层层变浓）
    else if (a < eE) {
      const grow = Math.min(1, (a - wE) / (sE - wE)), shrink = a < sE ? 1 : Math.max(0, 1 - (a - sE) / (eE - sE));
      D.star(ctx, cx, cy, cell * (0.35 + 0.4 * grow) * shrink, tn); // 新皮肤收尾块：星炸开后缩没，不变淡
      if (!cl.burst && a >= sE) { cl.burst = true; for (let n = 0; n < 4; n++) { const a2 = n * 1.57 + Math.random() * 0.8, v = 90 + Math.random() * 70; addFx({ kind: 'shard', x: cx, y: cy, vx: Math.cos(a2) * v, vy: Math.sin(a2) * v - 60, t: clock, life: 0.35, s: 5, col: tn.face || tn.base, edge: true }); } } // 新皮肤第 4 块：4 片碎片 = 这块的正面色 5×5 + 墨线（规矩表第七节；原来每格还溅 2 点喷漆，喷漆只留给两头的喷漆花）
    } else { const k3 = 1 - (a - eE) / 0.12; if (k3 > 0) D.spray(ctx, cx, cy, cell * 0.3 * k3, tn.lit, k); } // 收：空出来的格子留一圈喷漆印（高光色实心），再缩没（新皮肤收尾块：原来 30% 透明再淡掉）
  });
}
// ---------- 一局结束 ----------
function endGame() {
  // 一局只结算一次（宠物动画还在排队时这一关就赢了，排队里的「结算」会再叫一次）
  if (g._ended) return;
  g._ended = true;
  overAt = clock;
  haptic('heavy'); // 过关、输了都是大事
  stats.overs.push(P.now());
  drag = null;
  return endPet(); // 0.9.25 旅程、经典拼画的结算拆掉了，只剩宠物关
}
function continueAfterAd(fn) {
  ad = { until: clock + C.adSec, done: fn };
  mode = 'ad'; P.sound(SOUND_OF.adSpin, 0.4); // 段 6 第 12 步：小电视转起来那一声（tvSpin）
}

// ---------- 更新 ----------
// 出错记账（0.9.13）：不让一个错误把整个游戏卡死，记进试玩记录（代号 X）好查
let errCount = 0;
function logErr(where, err) {
  errCount++;
  if (errCount > 30) return; // 同一个错误每帧都出时，记前 30 次就够
  try { T.rec('X', where, String((err && err.message) || err).slice(0, 160), String((err && err.stack) || '').split('\n').slice(0, 4).join(' | ').slice(0, 400), mode, petIdx + 1); T.flush(); } catch (e2) { /* 记不了就算了 */ }
}
P.onError((msg) => logErr('wx', msg));
P.enableShare('爆爆小妖', 'share/card.jpg', 'share/card_sq.jpg'); // 0.9.27（第 280 条、R-161）：右上角转发给朋友 + 分享到朋友圈。标题先用游戏名、图先用头像墨怪（进逐字过稿清单）；分享不给任何奖励
function update(dt) {
  clock += dt;
  runTimeline();
  // 看门狗：已经赢了 / 输了，3.5 秒还没出结算页，直接出（别让玩家对着一盘不能动的棋发呆）
  if (mode === 'play' && g && g.pets && g.over) { if (g._overSeen === undefined) g._overSeen = clock; else if (clock - g._overSeen > 3.5) { logErr('watchdog', 'over 但 3.5 秒没出结算页'); timeline = []; g._ended = false; if (!result) g._settled = false; try { endGame(); } catch (e) { logErr('watchdog-end', e); } g._overSeen = clock; } } else if (g) g._overSeen = undefined;
  // 判了输赢、排队的动画也空了，人还在关里：马上出结算页，不等看门狗（0.9.14 debug；比如说明卡盖着的时候过了关）
  if (mode === 'play' && g && g.pets && g.over && !g._ended && !timeline.length) { try { endGame(); } catch (e) { logErr('end-now', e); } }
  // 0.9.24 冲锋关不够快就输（Cc 11-27：「爽关唯一难度就是在速度上……必须得速度要求高一点，不够快就输了」）：香烧完还没塞够，就输；最后 5 秒每秒响一下
  if (mode === 'play' && g && g.rush && !g.over && g.rushT0 && g.stage.rush.lose) {
    const left = g.stage.rush.lose - rushSec();
    if (left < 0) { g.over = true; g.won = false; g.reason = 'time'; g.rushSec = g.stage.rush.lose; T.rec('b', 'rushTimeUp'); } // 段 3 T371：60 秒整还算没烧完，超过才输
    else if (left <= 5 && Math.ceil(left) !== g._tickSec) { g._tickSec = Math.ceil(left); P.sound(SOUND_OF.tick, 0.5); haptic('light'); }
  }
  // 段 3 规则 4：说明卡关掉、盘面进场以后（第一次到关里），新东西先把本事放一次；画面先借现成的爬、留墨、吐泥、头目跳（正式的演法段 4、6）
  if (mode === 'play' && g && g.pets && g._mural && !g.over && !g.moves && clock > Math.max(enterAt + 0.9, (g._playAt || 0) + 0.4)) { const id = g._mural; g._mural = null; g._taughtMural = id; if (OLD_INTRO[id]) save.introSeen[OLD_INTRO[id]] = true; showClip(id, muralParams(id), { then: () => { if (id === 'M11') gainLaterGo(); } }); } // 段 6：壁画（只第一次，锁着），演完你点 ▶ 才开局先演；段 7 C：M11 后面接挪过来的「铜环涨了」
  if (mode === 'play' && g && g.pets && !g._openTried && !g._mural && !g.over && !g.moves && g.stage.firstAct && !g._opened && !g._openAt && !g._fastOpen) { g._openAt = Math.max(clock, enterAt + 0.9, (g._playAt || 0) + 0.4) + TIMING.reel.openWait / 1000; } // 段 6 第 9 步：开局先演的几关，盘面进场完停 400 再演；段 7 C（全量设计第 292 条）：手上的块不再藏到演完，一直在、一直能拖（原来 _handHide / _dragAt 锁到演完）
  if (mode === 'play' && g && g.pets && !g._openTried && !g._mural && !g.over && !g.moves && (!g._openAt || clock >= g._openAt)) openNow();
  if (mode === 'play' && g && g.pets && !g._upReady && !g.over && !g._mural && !(g._dragAt && clock < g._dragAt) && !evoAnim && !live) { g._upReady = true; UP.ready(); } // 段 7（R-203 备用位）：这一关第一次能拖（条件和下面拖块那句一样），上传模块记「上一关结算到这一刻隔了几秒」
  if (mode === 'play' && g && g.rush && g.rushFixStart && !g._fixStarted) { g._fixStarted = true; playRushFix(g.rushFixStart, Math.max(clock, enterAt + 0.6) + 0.3); }
  if (mode === 'play' && g && g.rush && !g.over && !drag && g.rushStuck && g.rushStuck()) { g.rushRepair(); for (let k = 0; k < 81; k++) if (g.board[k] && !cellIn[k]) cellIn[k] = clock + ((k % 9) + Math.floor(k / 9)) * 0.01; T.rec('b', 'rushRepair'); } // 0.9.21 冲锋关万一卡住：整盘重铺（保险）
  if (mode === 'play' && g && !g.over && P.now() >= stopUntil) {
    if (g.tick(dt)) endGame();
    // 最后 10 秒：嘀
    if (!g.endless && g.timeLeft <= 10 && !g.over) {
      const s = Math.ceil(g.timeLeft);
      if (s !== lastTick) { lastTick = s; P.sound('tick', 0.5); if (s === 10) say('快！'); }
    }
  }
  if (mode === 'ad' && clock >= ad.until) { const f = ad.done; ad = null; f(); }
  if (P.now() < stopUntil) return; // 顿帧：特效也停一下
  const fdt = dt;
  fx.forEach((f) => { f.x += f.vx * fdt; f.y += f.vy * fdt; f.vy += (f.kind === 'steam' ? -10 : 600) * fdt; if (f.kind === 'gear') f.a += fdt * 8; });
  fx = fx.filter((f) => clock - f.t < f.life);
  texts = texts.filter((t) => clock - t.t < (t.big ? 1.1 : 0.8));
  clearing = clearing.filter((c) => !c.dead && clock - c.t < CLEAR_LEN * (c.sp || 1));
  popping = popping.filter((c) => clock - c.t < TIMING.land / 1000);
  litAnim = litAnim.filter((c) => clock - c.t < 1.2);
  bolts = bolts.filter((b) => clock - b.t < 0.5);
  rings = rings.filter((r) => clock - r.t < 0.9);
  flyers = flyers.filter((f) => { if (clock < f.t0 + f.dur) return true; try { if (f.icon === 'mon' && f.to !== 'ring') { const p = flyTarget(f); hitBursts.push({ x: p.x, y: p.y, t: clock }); } if (f.onHit) f.onHit(); } catch (e) { logErr('flyHit', e); } return false; });
  if (mode === 'play' && g && g.pets && !flyers.length && Math.floor(clock * 2) !== Math.floor((clock - dt) * 2)) syncCounters({ delay: 0 });
  shake *= Math.pow(0.002, dt);
  if (shake < 0.3) shake = 0;
  flash = Math.max(0, flash - dt * 1.6);
  if (g) displayScore += (g.score - displayScore) * Math.min(1, dt * 10);
}

// ---------- 画 ----------
// 背景（新皮肤第 1 块，规矩表第八节）：同一张纸 #F7E3BC + 九宫暗纹，三格线用这一章的点缀线色（12-01 Cc 定 A，第 278 条）。
// 画一次存成一张图（draw.js 的 paper），之后只贴；原来的上下渐变和淡齿轮拿掉（规矩表：背景只有纸和暗纹，不许渐变）
// ---------- 新皮肤第 4 块：头目关、进化转暗（《风格规矩表 1.0》第一节第 3 张表、第八节第 3 条；全量设计第 279 条）----------
// 头目关：头目落地（进关镜头抖完那一下）→ ① 120 脚下炸开 12 个墨点 → ② 360 一团波浪边的墨从头目脚下漫满整屏，漫到哪纸底、格子、盘面就换暗色
// → ③ 120 墨怪换玫红身体、线换黄铜 / 深墨、字换面板色（DK 在这一拍起变 true）。过关那一下：纸色从最后一块的落点往外擦回来 480，擦到一半线和字换回来；
// 输了也擦回来（从盘面正中），结算页一律浅底。方块、宠物、手上的块正面色全程不变，不挡操作（只是画法，规则一点没动）
const DARK_MS = { dots: 120, spread: 360, swap: 120, back: 480 };
let darkFx = null, DK = false, lastDK = false; // darkFx：{ dir: 1 转暗 / -1 变回来, t0, x, y }；DK：这一帧线、字、墨怪、板子是不是暗的
const bossLevel = () => !!(g && g.pets && g.stage && g.stage.goal && g.stage.goal.boss);
function bossXY() { let sx = 0, sy = 0, n = 0; if (g && g.board) for (let k = 0; k < 81; k++) if (g.board[k] === CELL.BOSS) { sx += cellX(k % 9) + L.cell / 2; sy += cellY(Math.floor(k / 9)) + L.cell / 2; n++; } return n ? { x: sx / n, y: sy / n } : { x: L.bx + L.board / 2, y: L.by + L.board / 2 }; }
function darkBack(k) { if (darkFx && darkFx.dir === 1) { const p = k === undefined || k === null ? { x: L.bx + L.board / 2, y: L.by + L.board / 2 } : { x: cellX(k % 9) + L.cell / 2, y: cellY(Math.floor(k / 9)) + L.cell / 2 }; darkFx = { dir: -1, t0: clock, x: p.x, y: p.y }; D.rec('darkBack', p.x - 2, p.y - 2, 4, 4, { fly: true }); } }
function darkTick() {
  const inLv = ['play', 'over', 'ad'].includes(mode) && bossLevel();
  if (!inLv) { darkFx = null; DK = false; return; }
  if (!darkFx && !g.over && !g._darkDone) { g._darkDone = true; const p = bossXY(); darkFx = { dir: 1, t0: Math.max(enterAt + 0.35, clock - 2), x: p.x, y: p.y }; }
  if (g.over && darkFx && darkFx.dir === 1) darkBack(null);
  const a = darkFx ? (clock - darkFx.t0) * 1000 : -1;
  if (darkFx && darkFx.dir === 1 && !darkFx.snd && a >= DARK_MS.dots) { darkFx.snd = true; if (a < DARK_MS.dots + DARK_MS.spread) { P.sound(SOUND_OF.inkFlow, 0.5); darkFx.sndAt = clock; } } // 台账 R-220：墨从头目脚下漫开的那一帧放墨流声（和放映里漫墨同一声、同音量 0.5，不配震动）
  DK = !!darkFx && (darkFx.dir === 1 ? a >= DARK_MS.dots + DARK_MS.spread : a < DARK_MS.back / 2);
  if (darkFx && darkFx.dir === -1 && a >= DARK_MS.back) darkFx = null;
}
// 这一帧底下那层（纸底、盘面、格子）：base 整屏是不是暗的；blob 漫开 / 擦回来的那一团（里面是 blob.dark）
function darkState() {
  const f = darkFx; if (!f) return { base: false, blob: null, k: 0 };
  const a = (clock - f.t0) * 1000, R = Math.hypot(Math.max(f.x, W - f.x), Math.max(f.y, H - f.y)) * 1.15;
  if (f.dir === 1) { if (a < DARK_MS.dots) return { base: false, blob: null, k: 0 }; const k = (a - DARK_MS.dots) / DARK_MS.spread; if (k < 1) return { base: false, blob: { x: f.x, y: f.y, r: R * (1 - Math.pow(1 - k, 2)), dark: true }, k }; return { base: true, blob: null, k: 1 }; }
  const k = a / DARK_MS.back; if (k < 1) return { base: true, blob: { x: f.x, y: f.y, r: R * k * k * (3 - 2 * k), dark: false }, k }; return { base: false, blob: null, k: 1 };
}
// 波浪边的一团（墨漫开、纸擦回来同一个形）
function blobPath(c, x, y, r, ph) { c.beginPath(); for (let n = 0; n <= 56; n++) { const a = (n / 56) * Math.PI * 2, rr = Math.max(0, r * (1 + 0.07 * Math.sin(a * 7 + ph * 9) + 0.04 * Math.sin(a * 13 - ph * 5))); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); }
// 两层都画：先画 base 那一种，再在那一团里画另一种（fn(dark) 自己画一遍）
function darkLayered(fn) { const ds = darkState(); fn(ds.base); if (ds.blob && ds.blob.r > 0.5) { ctx.save(); blobPath(ctx, ds.blob.x, ds.blob.y, ds.blob.r, clock); ctx.clip(); fn(ds.blob.dark); ctx.restore(); D.rec('darkBlob', ds.blob.x - ds.blob.r, ds.blob.y - ds.blob.r, ds.blob.r * 2, ds.blob.r * 2, { dark: ds.blob.dark ? 1 : 0, k: Math.round(ds.k * 100) / 100, fly: true }); } }
// 第 1 拍：头目脚下炸开 12 个墨点（墨滴色，半径 3–6），飞出去 300 毫秒收掉
function drawDarkDots() {
  const f = darkFx; if (!f || f.dir !== 1) return; const a = (clock - f.t0) * 1000; if (a < 0 || a > 300) return;
  const k = a / 300, e = 1 - Math.pow(1 - k, 2); ctx.fillStyle = PAL.A.inkDrip;
  for (let n = 0; n < 12; n++) { const ang = n * (Math.PI * 2 / 12) + 0.3, d = L.cell * (0.6 + 1.4 * e) * (0.8 + (n % 3) * 0.15), r = (3 + (n % 4)) * (1 - k * 0.7); ctx.beginPath(); ctx.arc(f.x + Math.cos(ang) * d, f.y + L.cell * 0.6 + Math.sin(ang) * d * 0.6, r, 0, Math.PI * 2); ctx.fill(); }
  D.rec('darkDots', f.x - 4, f.y - 4, 8, 8, { fly: true });
}
function drawBg() {
  darkLayered((dark) => D.paper(ctx, W, H, CH.accentLine, dark));
}
// 铁石该不该发光：这关要碎铁石、还没碎够，并且（技能块在宠物格里 或者 别的目标都完成了）
function rockCallNow() {
  if (!g || !g.stage || !g.stage.goal || !('rock' in g.stage.goal) || g.over) return false;
  const left = g.goalLeft();
  if (!left.rock) return false;
  const skillReady = !!(g.hand && g.hand[3] && g.hand[3].special === 'skill');
  return skillReady || Object.keys(left).every((key) => key === 'rock' || !left[key]);
}
// 目标格上的两三个字：图标旁边写清这是要干什么（Cc 11-26：「任务目标里要写清楚啊，抓多少个怪、碎多少个石头」）
const GOAL_VERB = { lines: '消排', monster: '抓墨怪', all: '抓墨怪', rock: '碎铁石', boss: '打头目', box: '收匣子', evolve: '点亮' };
function goalVerb(key) { return GOAL_VERB[key] || '收宝石'; }
// ---------- 段 5 第 3 步：关里顶栏（细设计三-1，R-078、R-055 / R-022、R-085）----------
// 左上角胶囊那一行：回章页（地图图标）。顶栏并成一排、贴着盘面上沿（离盘面的框 6）：左 3 个丹槽，右任务计数器，中间「后面还有几拨」（一拨一张小墨怪脸）。
// 冲锋关这一排只剩正中的任务计数器（方块 + 还剩几块），下面是倒计时条。位置全向布局表要（play.hud 量在盘面上沿那一条里），不碰屏幕宽高
// 胶囊那一行的「回去」类按钮：看得见的 32 高（和胶囊一样）、可点 44×44
function sysButton(id, r, icon, fn) {
  const v = r.vis || r, pressed = downBtn === id; // 新皮肤第 3 块：图标按钮（规矩表第五节第 1 条）：看得见 32×32、面板色、圆角 9、描边 2.5、纸影 3；按下沉 2
  const sh = D.btn(ctx, v.x, v.y, v.w, v.h, 'icon', { pressed, id });
  drawIcon(icon, v.x + v.w / 2 + sh.dx, v.y + v.h / 2 + sh.dy, Math.min(24, v.h * 0.72), COL.text, PAL.A.panel);
  buttons.push({ id, x: r.x, y: r.y, w: r.w, h: r.h, fn });
}
function drawStageHud() {
  LY.rect('play.board'); LY.rect('play.tray');
  sysButton('map', LY.rect('play.back'), 'map', () => { if (g.over && !g._ended) endGame(); else if (!g.over && g.moves > 0) logPlay(true); timeline = []; if (g.won && g.pets) { CUT.clear(); openCamp(); } else mode = 'map'; }); // 赢的那一下马上点回去：先把这关记上账；过了关一律回营地
  chipPos = {};
  const hud = LY.rect('play.hud', g.rush ? 'rush' : null), bf = LY.frame('board');
  // 进关：顶栏从盘面上沿后面往上滑出来（220 毫秒），丹槽一颗颗亮（各隔 70 毫秒）
  const a = Math.max(0, Math.min(1, (clock - enterAt) / (TIMING.hudIn / 1000))), dy = (1 - (1 - Math.pow(1 - a, 3))) * (hud.h + 8);
  ctx.save(); if (dy > 0.5) { ctx.beginPath(); ctx.rect(hud.x - 40, hud.y - 80, hud.w + 80, bf.y - hud.y + 80); ctx.clip(); ctx.translate(0, dy); }
  if (g.pets && g.rush) drawRushHud(hud);
  else {
    const left = g.goalLeft(), keys = goalKeysOf();
    const rg = LY.rect('play.goal');
    keys.forEach((key, n) => { // 前两章每关只有一种任务；多的往左排
      const x = rg.x - n * (rg.w + 8);
      if (!D.counter.state[key]) D.counter.reset(key, left[key] || 0);
      D.counter.draw(ctx, key, x, rg.y, rg.h, counterIcon(key));
      buttons.push({ id: 'goal_' + key, x, y: rg.y - 4, w: rg.w, h: rg.h + 8, fn: () => tapShow(goalMural(key)) }); // 段 6：点计数器 → 消几排 M01 / 抓墨怪 M02 / 这关头目那块
    });
    if (g.pets) drawDanSlots(LY.rect('play.dan'));
    if (g.pets && g.waveTotal > 1) drawWaves(LY.rect('play.waves'));
  }
  ctx.restore();
}
// 后面还有几拨（R-180）：一拨一张小墨怪脸，正在打的那拨是亮的（贴着计数器），没来的是黑影；打完一拨，它那张脸炸成爆炸星、没了，后面的往右补位（180 毫秒）
let wavesShown = null; // { g, no, t }
function monSil(cx, cy, r, a) { // 没来的那拨：墨怪的黑影（角 + 圆身子，一个颜色）
  ctx.save(); ctx.globalAlpha *= a === undefined ? 1 : a; ctx.fillStyle = PAL.BASE.line; ctx.strokeStyle = PAL.a(PAL.foe.base, 0.55); ctx.lineWidth = Math.max(1, r * 0.12);
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + sx * r * 0.32, cy - r * 0.72); ctx.lineTo(cx + sx * r * 0.74, cy - r * 1.35); ctx.lineTo(cx + sx * r * 0.7, cy - r * 0.5); ctx.closePath(); ctx.fill(); }
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
  D.rec('mon', cx - r, cy - r, r * 2, r * 2, { kind: 'sil' });
}
function drawWaves(r) {
  buttons.push({ id: 'wavesTap', x: r.x - 4, y: r.y - 8, w: r.w + 8, h: r.h + 16, fn: () => tapShow('M13') }); // 段 6：点「后面还有几拨」→ M13
  const tot = g.waveTotal, no = Math.min(tot, g.waveNo || 1);
  if (!wavesShown || wavesShown.g !== g) wavesShown = { g, no, t: -9 };
  if (no > wavesShown.no) { wavesShown = { g, no, t: clock }; P.sound(SOUND_OF.waveDone || 'pop', 0.4); }
  const u = LY.u(), rad = 5.5 * u, gap = 14 * u, left = tot - no + 1, cy = r.y + r.h / 2 + rad * 0.15, x1 = r.x + r.w - rad - 1;
  const sa = (clock - wavesShown.t) / (TIMING.waveShift / 1000), shift = sa >= 0 && sa < 1 ? (1 - (1 - Math.pow(1 - sa, 2))) * gap : 0;
  if (sa >= 0 && sa < 1.6) { const k = Math.min(1, sa / 0.6); ctx.globalAlpha = 1 - Math.max(0, (sa - 0.8) / 0.8); D.star(ctx, x1, cy, rad * (1.2 + k * 0.9), PAL.foe); ctx.globalAlpha = 1; } // 打完的那一拨：爆炸星
  for (let k = 0; k < left; k++) {
    const cx = x1 - k * gap - shift;
    if (k === 0) { const pop = sa >= 0 && sa < 1 ? 1 + Math.sin(sa * Math.PI) * 0.35 : 1; monFace('ink', cx, cy, rad * pop); } else monSil(cx, cy, rad);
  }
  D.rec('wave', r.x, r.y, r.w, r.h, { n: left });
}
// ---------- 段 4 第 6 步：计数器（符号 4）：一块黄铜牌，画着被数的东西本身 + 一个数字（头目的一排心、算筹、×N 都换成它）----------
const goalKeysOf = () => (g && g.stage && g.stage.goal ? Object.keys(g.stage.goal).filter((k) => k !== 'score') : []);
function counterReset() { D.counter.state = {}; D.counter.pos = {}; if (!g || !g.goalLeft) return; const left = g.goalLeft(); goalKeysOf().forEach((k) => D.counter.reset(k, left[k] || 0)); }
const pendingTo = (id) => flyers.filter((f) => f.to === id).reduce((a, f) => a + (f.n || 0), 0);
function counterIcon(key, bossKind) { return (c2, x, y, sz) => (key === 'lines' ? D.tile(ctx, 'b' + (CH.elem || 0), x - sz * 0.34, y - sz * 0.34, sz * 0.68, '', true) : key === 'boss' ? bossFace(bossKind || (g && g.boss && g.boss.kind) || 'spit', x, y + sz * 0.05, sz * 0.36, { norec: true }) : key === 'dan' ? danOrb(x, y, sz * 0.3) : monFace('ink', x, y + sz * 0.06, sz * 0.38, { norec: true })); }
// 规则层的数（goalLeft）已经变了：画面上的数差多少，就从 src 给的地方飞多少个东西过去撞（一只接一只隔 90 毫秒；超过 6 个只飞 6 个，最后一个撞上时数字一次滚到位）
// src：{ monster: [{ x, y, kind, t }], boss: [...], lines: [...], delay }；没给出发点的从盘面正中间飞
function syncCounters(src) {
  if (!g || !g.goalLeft) return;
  const left = g.goalLeft();
  goalKeysOf().forEach((key) => {
    const st = D.counter.state[key]; if (!st) { D.counter.reset(key, left[key] || 0); return; }
    const want = left[key] || 0, after = st.n - pendingTo(key), need = after - want;
    if (need < 0) { D.counter.hit(key, want); return; } // 数变多了（不该有）：当场撞一下对齐
    if (!need) return;
    const pts = (src && (src[key] || (key === 'all' ? src.monster : null))) || [], nFly = Math.min(6, need);
    let v = after;
    for (let n = 0; n < nFly; n++) {
      const dec = n === nFly - 1 ? need - (nFly - 1) : 1, p0 = pts[n] || pts[pts.length - 1] || { x: L.bx + L.board / 2, y: L.by + L.board / 2 };
      v -= dec; const val = v;
      fly({ icon: p0.icon || (key === 'boss' ? 'star' : key === 'lines' ? 'block' : 'mon'), kind: p0.kind, from: { x: p0.x, y: p0.y }, to: key, n: dec, t0: (p0.t !== undefined ? p0.t : clock + ((src && src.delay) || 0)) + n * (TIMING.flyGap / 1000), onHit: () => { D.counter.hit(key, val); P.sound(SOUND_OF.bump, 0.45); haptic('light'); } });
    }
  });
}
// 不在关里的计数器（章页格子、关卡预览、头目卡、宠物园「下一关」）：静的，不飞不撞
function miniCounter(id, x, y, h, key, n) { D.counter.reset(id, n); D.counter.draw(ctx, id, x, y, h, counterIcon(key)); }
// 这一手里被抓的墨怪、头目挨的那几下、冲锋关这一块：从哪儿飞（头目：消掉的那排里离头目最近的格子；火苗烧的那一下是一团小火，不是爆炸星）
function counterSources(ev) {
  const at = (k) => ({ x: cellX(k % 9) + L.cell / 2, y: cellY(Math.floor(k / 9)) + L.cell / 2 });
  const src = { monster: [], boss: [], lines: [], delay: 0.33 };
  const mons = (ev.collected || []).filter((c) => c.what === 'monster').concat(...(ev.crawlClear || []).map((cc) => (cc.collected || []).filter((c) => c.what === 'monster')));
  mons.forEach((c) => src.monster.push(Object.assign(at(c.k), { kind: c.t || 'ink', t: clearingAt(c.k) + 0.1 }))); // 轮到它那格：先弹起来吓一跳（100 毫秒），再飞
  (ev.burn || []).forEach((b) => { if (b.what === 'caught') src.monster.push(Object.assign(at(b.k), { kind: 'ink', t: clock + 0.2 })); });
  (ev.bigHits || []).forEach((h) => {
    if (h.fire && !(ev.skill && ev.skill.kind === 'fire')) { const b0 = g.bigCells && g.bigCells[0] !== undefined ? g.bigCells[0] : h.k; src.boss.push({ x: cellX(b0 % 9) + L.cell, y: cellY(Math.floor(b0 / 9)) + L.cell, icon: 'flame', t: clock + 0.1 }); return; }
    const bc = g.bigCells && g.bigCells.length ? g.bigCells : [h.k], cs = (ev.cells || []).length ? ev.cells : bc;
    let best = cs[0], bd = 1e9; cs.forEach((k) => { const d = Math.min(...bc.map((b) => Math.abs(Math.floor(b / 9) - Math.floor(k / 9)) + Math.abs((b % 9) - (k % 9)))); if (d < bd) { bd = d; best = k; } });
    src.boss.push(Object.assign(at(best), { t: clearingAt(best) }));
  });
  if (ev.piece && ev.r !== undefined) src.lines.push({ x: cellX(ev.c) + (ev.piece.w * L.cell) / 2, y: cellY(ev.r) + (ev.piece.h * L.cell) / 2, t: clock + 0.05 });
  (ev.units || []).forEach((u) => { const cs = core.UNITS[u]; src.lines.push(Object.assign(at(cs[4]), { t: clock + 0.33 })); });
  return src;
}
// 这一格什么时候碎（第 8 步的「从落点往两边碎」排好的时刻）；还没排就 0.33 秒后
function clearingAt(k) { const c = clearing.find((x) => x.k === k); return c ? c.t : clock + 0.33; }
// 段 2 丹槽（丹细设计规则 2；取代 0.9.17 的分数和三颗星）：左上 3 个丹槽，难关每槽叠 2 颗、头目叠 3 颗。
// 普通关：放到第「标准手数」块还没赢暗一个，到 1.5 倍再暗一个，最后一个永远不暗；用过救命、带借来的宠物：第 3 个当场暗。教学关一直全亮
// 冲锋关：倒计时条上两道刻痕，烧过一道暗一个。亮几个全由 economy.live 算，这里只画（正式画法段 5）
function rushSec() { if (!g.rushT0) return 0; return g.rushSec !== undefined ? g.rushSec : (P.now() - g.rushT0) / 1000; }
const runOf = (gg) => ({ won: !!gg.won, moves: gg.moves || 0, sec: gg.rush ? rushSec() : 0, revives: gg.revivesUsed || 0, lent: !!gg.lent });
const today = () => { const d = new Date(); return EC.dayKey(d.getFullYear(), d.getMonth() + 1, d.getDate()); }; // 重打那一份按手机上的日期
// 一个丹槽：per 颗丹叠成一摞（难关 2、头目 3）。state：'new' 金 / 'had' 暗金（这关以前就拿过）/ 'off' 灰
// bite（段 5，R-022 定 B）：这颗丹缺了多少（0–1），从 12 点钟方向起顺时针缺一块，缺掉的地方露出底下灰的空槽
function danSlot(x, y, r, per, state, bite) {
  // 新皮肤第 3 块（色表「金：丹」）：新亮的 = 金影 / 金正面 / 金高光；以前拿过的暗金 = 金影 / 黄铜 / 黄铜亮；没亮的空槽 = 纸影 / 不行灰 / 面板色（外面一圈墨线照旧）
  const J = PAL.TONES.jin, cols = state === 'new' || state === true ? [J.shade, J.face, J.hi] : state === 'had' ? [J.shade, PAL.A.brass, PAL.A.brassLit] : [PAL.A.paperShade, PAL.A.no, PAL.A.panel];
  const off = [PAL.A.paperShade, PAL.A.no, PAL.A.panel];
  const coin = (c, yy) => { ctx.fillStyle = c[0]; ctx.beginPath(); ctx.arc(x, yy + r * 0.12, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = c[1]; ctx.beginPath(); ctx.arc(x, yy, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = c[2]; ctx.beginPath(); ctx.arc(x - r * 0.35, yy - r * 0.35, r * 0.3, 0, Math.PI * 2); ctx.fill(); };
  for (let k = per - 1; k >= 0; k--) {
    const yy = y - k * r * 0.62;
    ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.arc(x, yy + r * 0.12, r + 1.5, 0, Math.PI * 2); ctx.fill();
    coin(cols, yy);
    if (bite > 0.004) { ctx.save(); ctx.beginPath(); ctx.moveTo(x, yy + r * 0.06); ctx.arc(x, yy + r * 0.06, r + 2, -Math.PI / 2, -Math.PI / 2 + Math.min(1, bite) * Math.PI * 2); ctx.closePath(); ctx.clip(); coin(off, yy); ctx.restore(); }
  }
}
const slotPer = (st) => EC.SLOT_DAN[EC.kindOf(st)];
// 0.9.24 冲锋关的顶栏（Cc 11-27：「时间的倒计时条必须得显示出来」「必须得更明显更明显才行」「上面一堆东西叠在一起……你这还能更丑一点吗」）：
// 只有两样：顶栏正中「方块 + 还剩几块」，盘面正上方一根整宽的粗倒计时条（丹槽刻在条上）。段 5：两样都登记进布局表（play.goal 的冲锋关排法、play.rushbar）
function drawRushHud(hud) {
  const st = g.stage, left = g.goalLeft().lines || 0, t = rushSec(), lose = st.rush.lose || st.rush.t2 * 1.35;
  const rp = rushPlayPulse(), u = LY.u();
  // 还剩几块
  const rg = LY.rect('play.goal', 'rush');
  if (!D.counter.state.lines) D.counter.reset('lines', left);
  D.counter.draw(ctx, 'lines', rg.x, rg.y, rg.h, counterIcon('lines'));
  buttons.push({ id: 'goal_lines', x: rg.x, y: rg.y - 4, w: rg.w, h: rg.h + 8, fn: () => tapShow('M10') });
  if (!g.rushT0) { const rb = LY.peek('play.rushbar'); buttons.push({ id: 'rushBarTap', x: rb.x, y: rb.y, w: rb.w, h: rb.h, fn: () => tapShow('M10') }); } // 冲锋关开打前点倒计时条 → M10（开打后点了不弹、不停表）
  // 倒计时条：满的时候整根亮，越烧越短；剩四成变橙、剩一成多变红并一闪一闪
  const rb = LY.rect('play.rushbar'), bx = rb.x, bw = rb.w, bh = 18 * u + rp * 3, by = rb.y + rb.h - 12 * u - bh / 2;
  const frac = Math.max(0, Math.min(1, 1 - t / lose)), low = frac < 0.17, mid = frac < 0.4;
  // 新皮肤第 4 块：条 = 纸影色凹槽 + 墨线 2.5；烧着的那截 = 金正面（剩四成换土正面、剩一成多换火正面并在正面和高光之间一闪一闪）+ 一道高光色横条；烧着的那头一颗面板色火星、墨线 2。
  // 原来带虚化的发光（shadowBlur）和奶白半透明高光，规矩表第七节不许。长短、变色的时刻、一闪的快慢都没动
  const tn = low ? PAL.TONES.huo : mid ? PAL.TONES.tu : PAL.TONES.jin, col = low && Math.sin(clock * 18) > 0 ? tn.hi : tn.face, RL = PAL.roles(DK);
  ctx.fillStyle = RL.paperShadow; rr(bx, by, bw, bh, bh / 2); ctx.fill();
  if (frac > 0) { const fw = Math.max(bh, bw * frac); ctx.fillStyle = col; rr(bx, by, fw, bh, bh / 2); ctx.fill();
    ctx.fillStyle = low && col === tn.hi ? tn.face : tn.hi; rr(bx + bh * 0.4, by + bh * 0.2, Math.max(2, fw - bh * 0.8), Math.max(2, bh * 0.22), bh * 0.11); ctx.fill(); }
  ctx.strokeStyle = RL.frameLine; ctx.lineWidth = D.LW.panel; rr(bx, by, bw, bh, bh / 2); ctx.stroke();
  if (frac > 0) { const ex = bx + bw * frac; ctx.fillStyle = PAL.A.panel; ctx.beginPath(); ctx.arc(ex, by + bh / 2, bh * 0.45 + Math.sin(clock * 20) * 2, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.fx; ctx.stroke(); } // 烧着的那头一颗火星
  D.rec('rushBar', bx, by, bw, bh, { frac: Math.round(frac * 100) / 100, col, blur: 0 });
  // 丹槽刻在条上：过了这个时间那个槽就暗（段 2：原来刻的是星）
  [[st.rush.t3, 3], [st.rush.t2, 2]].forEach(([tt, n]) => { const nx = bx + bw * Math.max(0, 1 - tt / lose); ctx.fillStyle = PAL.A.ink; ctx.fillRect(nx - 1, by - 5, 2, bh + 10); for (let k = 0; k < n; k++) danSlot(nx - (n - 1) * 7 + k * 14, by - 14, 5, 1, t <= tt); });
}
// 段 2 / 段 5 丹槽（R-055，Cc 11-30 定 B：「还剩几手」不出数字，丹自己当表）：左上 3 个丹槽，难关每槽叠 2 颗、头目叠 3 颗（往上叠）。
// 下一颗要暗的丹，每放一块缺一小口（缺口 = 这一段走了几手 ÷ 这一段一共几手），缺完就暗；不响、不抖、不变色。教学关、冲锋关不缺。
// 用过救命、带借来的宠物：第 3 颗当场暗（这一下照段 4 自己抖一下），第 2 颗到标准手数才开始缺。亮几个仍全由 economy.live 算，这里只画
let danShown = null; // { g, n, drop 刚暗掉的那个, t, quiet 是缺完暗的, bite 画面上缺了多少, bt }
function danBiteOf(st, run, n) {
  const kind = EC.kindOf(st); if (kind === 'teach' || kind === 'rush' || !(st.par > 0) || n <= 1 || run.won) return 0;
  const m = run.moves || 0, p = st.par, p2 = Math.floor(p * 1.5); // 1.5 倍半手往下取（和 economy 的 cut2 一样）
  if (n >= 3) return Math.min(1, m / p);
  return m < p ? 0 : Math.min(1, (m - p) / Math.max(1, p2 - p));
}
function drawDanSlots(r) {
  buttons.push({ id: 'slotsTap', x: r.x, y: r.y, w: r.w, h: r.h, fn: () => tapShow('M12') }); // 段 6：点 3 个丹槽 → M12
  const st = g.stage, run = runOf(g), n = EC.live(st, run).slots, per = slotPer(st), u = LY.u(), rad = 9 * u, gap = 24 * u;
  const want = danBiteOf(st, run, n);
  if (!danShown || danShown.g !== g) danShown = { g, n, drop: -1, t: -9, quiet: false, bite: want, bt: clock };
  if (n < danShown.n) { danShown.drop = n; danShown.t = clock; danShown.quiet = danShown.bite > 0.7; danShown.bite = 0; } danShown.n = n;
  if (want < danShown.bite) danShown.bite = want; else danShown.bite += (want - danShown.bite) * Math.min(1, (clock - danShown.bt) / (TIMING.danBite / 1000) * 3);
  danShown.bt = clock;
  const x0 = r.x + rad + 3, cy = r.y + r.h / 2 + (per - 1) * rad * 0.31;
  for (let k = 0; k < 3; k++) {
    const lit0 = clock - enterAt > TIMING.hudIn / 1000 + k * (TIMING.danLit / 1000); // 进关：一颗颗亮
    const a = clock - danShown.t, drop = k === danShown.drop && a < 0.35 && !danShown.quiet, sx = drop ? Math.sin(a * 60) * 3 * (1 - a / 0.35) : 0;
    const on = lit0 && (k < n || drop), bite = on && k === n - 1 ? danShown.bite : 0;
    danSlot(x0 + k * gap + sx, cy, rad, per, on, bite);
    if (drop) { ctx.globalAlpha = a / 0.35; danSlot(x0 + k * gap + sx, cy, rad, per, false); ctx.globalAlpha = 1; }
    D.rec('dan', x0 + k * gap - rad, cy - rad - (per - 1) * rad * 0.62, rad * 2, rad * 2 + (per - 1) * rad * 0.62, { k, on: k < n, bite: Math.round(bite * 1000) / 1000, want: k === n - 1 ? Math.round(want * 1000) / 1000 : 0 });
  }
}
function drawHud() {
  return drawStageHud(); // 0.9.25 只剩宠物关（经典拼画的顶栏拆掉了）
}
// 盘面外框上沿左端一枚章节小标签（新皮肤第 1 块，规矩表第八节第 2 条，Cc 12-01 定 A）：28×14 的小牌，这一章的正面色，墨线 2，立在外框上沿（离外框左边 10）
function chapterTag(fx, fy) {
  const u = LY.u(), w = 28 * u, h = 14 * u, x = fx + 10 * u, y = fy - h * 0.6; // 样张是下沿压进框 2；游戏里顶栏离框只有 6（丹槽在左上），再往上会碰丹槽，所以压进框里四成
  ctx.fillStyle = CH.tag; rr(x, y, w, h, 4); ctx.fill(); ctx.strokeStyle = PAL.BASE.line; ctx.lineWidth = D.LW.fx; rr(x, y, w, h, 4); ctx.stroke();
  D.rec('chapTag', x, y, w, h, { col: CH.tag, elem: CH.elem });
}
function drawBoard(showGhost) {
  const { bx, by, cell, board: B } = L;
  D.setSizes(L.cell, L.mini);
  // 盘面（新皮肤第 2 块，规矩表第二节、第三节第 2 条）：盘面板底 #FFF3DA、外框墨线 3.5、纸影色硬影往右下 5；格子铺在板上，四周露出一圈板底。外框位置、大小和原来的黄铜框一样
  // 新皮肤第 4 块：盘面这一层（板底、格子、格线、大格线）跟着漫墨换（规矩表第一节第 3 张表：盘面 / 格 → #3A2742 / #43304C，格线 #523B5B，大格线、外框 → 黄铜，硬影 → 深墨）
  darkLayered((dark) => {
    const R = PAL.roles(dark);
    D.slab(ctx, bx - 7, by - 7, B + 14, B + 14, 9, { face: R.board, line: R.frameLine, lw: D.LW.board, off: D.OFF.board, shadow: R.paperShadow, kind: '', dark });
    for (let k = 0; k < 81; k++) { const r = Math.floor(k / 9), c = k % 9; ctx.fillStyle = core.boxOf(r, c) % 2 ? R.cellDark : R.cellLight; ctx.fillRect(cellX(c), cellY(r), cell, cell); }
    ctx.strokeStyle = R.gridLine; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 1; i < 9; i++) { if (i % 3 === 0) continue; ctx.moveTo(bx + i * cell + 0.5, by); ctx.lineTo(bx + i * cell + 0.5, by + B); ctx.moveTo(bx, by + i * cell + 0.5); ctx.lineTo(bx + B, by + i * cell + 0.5); }
    ctx.stroke();
    ctx.strokeStyle = R.frameLine; ctx.lineWidth = D.LW.boardBox; ctx.beginPath(); // 3×3 大格线：墨线 2.5（转暗 = 黄铜）
    for (let i = 1; i < 3; i++) { ctx.moveTo(bx + i * 3 * cell, by); ctx.lineTo(bx + i * 3 * cell, by + B); ctx.moveTo(bx, by + i * 3 * cell); ctx.lineTo(bx + B, by + i * 3 * cell); }
    ctx.stroke();
  });
  D.rec('boardFrame', bx - 7, by - 7, B + 14, B + 14, { lw: D.LW.board, off: D.OFF.board, dark: DK ? 1 : 0 });
  chapterTag(bx - 9, by - 9);
  // 连消中：盘框外面两圈（新皮肤第 4 块，规矩表第七节「不许虚化的发光、半透明的大片颜色」）：里圈墨线 2（转暗 = 黄铜）、外圈这一章的正面色 3.5（高光色在纸底上看不见），都是实线；
  // 连得越久，两圈往外跳得越远越快（原来是奶白 + 高光色的半透明粗线）
  if (g.streak >= 2) {
    const heat = Math.min(1, (g.streak - 1) / 5), jump = Math.max(0, Math.sin(clock * (10 + heat * 8))) * (1 + heat * 2.5);
    [[PAL.roles(DK).frameLine, D.LW.fx, 11], [CH.tag, D.LW.float, 15]].forEach(([col, lw, gap], n) => { const o = gap + jump * (1 + n); ctx.strokeStyle = col; ctx.lineWidth = lw; rr(bx - o, by - o, B + o * 2, B + o * 2, 10 + n * 3); ctx.stroke(); });
    D.rec('streakRing', bx - 15, by - 15, B + 30, B + 30, { streak: g.streak, lw: [D.LW.fx, D.LW.float] });
  }

  // 拖的时候：落点和会消掉的格子
  let ghost = null, willClear = null, blocking = null;
  if (showGhost && drag && g.hand[drag.slot]) {
    const p = g.hand[drag.slot];
    const s = snap(p, drag.x, drag.y);
    if (p.special === 'skill') {
      const tg = skillTarget(drag), plan = tg && tg.hand === undefined ? g.skillPlan(tg) : null;
      if (plan) { ghost = { p, s: { r: tg.r, c: tg.c }, ci: handColor(drag.slot), plan }; willClear = new Set(plan.cells); }
    } else if (core.canPlace(g.board, p, s.r, s.c)) {
      ghost = { p, s, ci: handColor(drag.slot) };
      willClear = previewClear(p, s.r, s.c);
      blocking = blockersFor(p, s.r, s.c);
    }
  }
  // 这一排马上会消：拖着块时整排亮成手上那块的颜色（表里第 10 行）；技能块对准的格子另描空心爆炸星（第 6 项）
  if (willClear && willClear.size && ghost && ghost.p.special !== 'skill') {
    ctx.fillStyle = toneOf(ghost.ci).lit; ctx.globalAlpha = 0.5 + Math.sin(clock * 10) * 0.12;
    willClear.forEach((k) => { if (!g.board[k]) ctx.fillRect(cellX(k % 9), cellY(Math.floor(k / 9)), cell, cell); });
    ctx.globalAlpha = 1;
  }
  // 块
  for (let k = 0; k < 81; k++) {
    if (!g.board[k]) continue;
    const pop = popping.find((p) => p.k === k);
    const ent = Math.min(1, Math.max(0, (clock - enterAt - (Math.floor(k / 9) + (k % 9)) * 0.022) / 0.22)); // 进关：一格格弹出来
    if (ent <= 0) continue;
    const entS = ent < 1 ? 1 + 2.2 * Math.pow(ent - 1, 3) + 1.2 * Math.pow(ent - 1, 2) : 1; // 先冲过头一点再落定
    const sc = (pop ? 1 + 0.12 * (1 - (clock - pop.t) / (TIMING.land / 1000)) : 1) * entS; // 落下的块压扁再弹回（1.12 → 1）
    const s = cell * sc, x = cellX(k % 9) + (cell - s) / 2, y = cellY(Math.floor(k / 9)) + (cell - s) / 2;
    if (g.board[k] === CELL.METAL || g.board[k] === CELL.DIRT) { // 障碍：坑里坐着一样东西；拖着块时它挡着整排，就往上顶一下、闪一下自己的亮色
      const bump = obstacleBump(k, blocking), yy = y - bump * 2;
      if (g.board[k] === CELL.METAL) metalPlate(x, yy, s, k); else dirtMound(x, yy, s, k);
      if (bump) { ctx.globalAlpha = bump * 0.8; D.tile(ctx, g.board[k] === CELL.METAL ? 'metal' : 'dirt', x, yy, s, 'lit', true); ctx.globalAlpha = 1; }
      continue;
    }
    if (g.board[k] === CELL.BRICK) { const ca = cellIn[k] !== undefined ? (clock - cellIn[k]) / 0.28 : 9; if (ca < 0) continue; if (ca < 1) { const e = 1 - Math.pow(1 - ca, 3), ss = cell * e; rushBrick(cellX(k % 9) + (cell - ss) / 2, cellY(Math.floor(k / 9)) + (cell - ss) / 2 - (1 - e) * cell * 0.6, ss); continue; } delete cellIn[k]; rushBrick(x, y, s); continue; } // 0.9.21 铜砖
    if (cellIn[k] !== undefined) { const ca = (clock - cellIn[k]) / 0.28; if (ca < 0) continue; if (ca < 1) { const e = 1 - Math.pow(1 - ca, 3), ss = cell * e; block(cellX(k % 9) + (cell - ss) / 2, cellY(Math.floor(k / 9)) + (cell - ss) / 2 - (1 - e) * cell * 0.6, ss, 1, colorAt[k], false); continue; } delete cellIn[k]; } // 冲锋关补进来的格子：一格格弹进来
    if (g.board[k] === CELL.MON) {
      const sl = monSlide[k]; if (sl && crawlDraw(sl, k, x, y, s)) continue; // 爬：蹲一下 → 跳过去 → 落地压扁
      const bp = monBump[k]; if (bp && bumpDraw(bp, k, x, y, s)) continue; // 段 6：被堵住，一头撞上去弹回来
      const ma = monIn[k] !== undefined ? (clock - monIn[k]) / 0.45 : 9;
      if (ma < 0) continue;
      if (ma < 1) { const fall = Math.min(1, ma / 0.6), dy = -(1 - fall * fall) * cell * 1.6, sq = ma > 0.6 ? 1 - Math.sin(((ma - 0.6) / 0.4) * Math.PI) * 0.25 : 1; ctx.save(); ctx.translate(x + s / 2, y + s * 0.9 + dy); ctx.scale(1 / sq, sq); drawMon(g.mon && g.mon[k], k, 0, -s * 0.4, s * 0.4); ctx.restore(); continue; } // 冒出来：从上面掉下来、落地压扁一下
      // 0.9.20（Cc：「让那个怪越抖越快，直到最后才移动到下一格，不然我不知道它还有多久移动」）：还剩 3 手轻轻抖、2 手抖得快、下一手就走抖得最快
      const mm = g.mon && g.mon[k], rem = g.stage.crawl && mm && (mm.t === 'ink' || mm.t === 'moss') ? (mm.step !== undefined && mm.step !== null ? 1 : (mm.walk === undefined ? g.stage.crawl : mm.walk) + 1) : 9;
      const rem2 = mm && mm.t === 'sticky' ? mm.cd : rem; // 粘墨怪：吐泥前越抖越快（R-036）
      const lean = petFx.spitAt && petFx.spitAt[k] !== undefined ? clock - petFx.spitAt[k] : 9, tilt = lean >= 0 && lean < TIMING.spitLean / 1000 ? -0.3 * Math.sin((lean / (TIMING.spitLean / 1000)) * Math.PI) : 0; // 吐泥：往后一仰
      const jx = shakeOf(rem2, k);
      if (tilt) { ctx.save(); ctx.translate(x + s / 2, y + s * 0.9); ctx.rotate(tilt); drawMon(mm, k, 0, -s * 0.4, s * 0.4); ctx.restore(); } else drawMon(mm, k, x + s / 2 + jx, y + s / 2, s * 0.4); continue;
    }
    if (g.board[k] === CELL.BOSS) {
      // 大墨怪：2×2 画成一只，只在左上那格画
      if (g.bigCells && g.bigCells[0] === k) {
        const hit = petFx.bossHit && clock - petFx.bossHit < 0.3 ? Math.sin(clock * 70) * 5 : 0;
        const scared = petFx.bossScared ? Math.sin(clock * 40) * 2 : 0;
        const bj = petFx.bossJump, ja = bj ? clock - bj.t : 9, T1 = TIMING.bossCrouch / 1000, T2 = T1 + TIMING.bossLeap / 1000, T3 = T2 + TIMING.bossLand / 1000;
        const bsx = g.boss || {}, every = g.stage.bossEvery || 0, left = bsx.jumpTo !== null && bsx.jumpTo !== undefined ? 1 : every ? every - (bsx.hits || 0) : 9, jx = shakeOf(left, 1);
        let bxp = x + s, byp = y + s, sq = 0, shadow = 1;
        if (ja >= 0 && ja < T3) {
          const fx0 = cellX(bj.from % 9) + L.cell, fy0 = cellY(Math.floor(bj.from / 9)) + L.cell;
          if (ja < T1) { bxp = fx0; byp = fy0; sq = Math.sin((ja / T1) * Math.PI / 2); } // 蹲下蓄力
          else if (ja < T2) { const e = (ja - T1) / (T2 - T1); bxp = fx0 + (bxp - fx0) * e; byp = fy0 + (byp - fy0) * e - Math.sin(e * Math.PI) * L.cell * 1.5; shadow = 1 - Math.sin(e * Math.PI) * 0.6; } // 划一道弧
          else sq = Math.sin(((ja - T2) / (T3 - T2)) * Math.PI) * 0.8; // 落地压扁再弹回
          ctx.fillStyle = PAL.a(PAL.BASE.line, 0.35); ctx.beginPath(); ctx.ellipse(ja >= T1 && ja < T2 ? bxp : bxp, (ja >= T1 && ja < T2 ? cellY(Math.floor(bj.to / 9)) + L.cell : byp) + s * 0.7, s * 0.7 * shadow, s * 0.18 * shadow, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.save(); ctx.translate(bxp + hit + scared + jx, byp + s * 0.85); ctx.scale(1 + sq * 0.12, 1 - sq * 0.2);
        bossFace(g.boss && g.boss.kind, 0, -s * 0.85, s * 0.85 * (petFx.bossScared ? 0.94 : 1), { scared: !!petFx.bossScared, norec: true });
        ctx.restore(); D.rec('mon', bxp - s * 0.85, byp - s * 0.85, s * 1.7, s * 1.7, { kind: 'boss' }); // 画在平移过的坐标里：另记一笔屏幕上的位置
        // 段 4：头上的一排心拿掉，头目还剩几下看顶上的计数器（头目的脸 + 数字）
        if (g.boss && g.boss.stun) for (let n = 0; n < 3; n++) { const a = clock * 4 + (n * Math.PI * 2) / 3; starShape(x + s + Math.cos(a) * s * 0.7, y + s * 0.25 + Math.sin(a) * 6, 6, COL.brassLight); }
      }
      continue;
    }
    block(x, y, s, 1, colorAt[k], willClear && willClear.has(k));
  }
  if (ghost && ghost.plan) {
    // 技能块对准的格子：松手这格会被打掉 = 描一个空心爆炸星（吐丝要补的空格淡淡的宠物色）
    ghost.plan.fill.forEach((k) => D.ghost(ctx, cellX(k % 9), cellY(Math.floor(k / 9)), cell, petTone(ghost.p.pet), 0.45));
    const tn = petTone(ghost.p.pet), tx = cellX(ghost.s.c) + cell / 2, ty = cellY(ghost.s.r) + cell / 2, pk = ghost.p.kind === 'peck';
    if (pk && (ghost.p.lv || 1) >= PG.EVO_LV && (ghost.p.lv || 1) < PG.ULT_LV) { // 5 级（铜隼）起：横着扫还是竖着扫
      const v = ghost.plan.dir === 'v', fl = drag.dirT ? Math.min(1, (clock - drag.dirT) / 0.1) : 1, a0 = v ? Math.PI / 2 * fl : Math.PI / 2 * (1 - fl), ang = drag.dirT ? a0 : v ? Math.PI / 2 : 0;
      if (drag.dirT && !drag.dirSnd) { drag.dirSnd = drag.dirT; } if (drag.dirSnd !== drag.dirT && drag.dirT) { drag.dirSnd = drag.dirT; P.sound('tap', 0.4); }
      const len = cell * 4.2; ctx.save(); ctx.beginPath(); ctx.rect(L.bx, L.by, L.board, L.board); ctx.clip(); ctx.strokeStyle = PAL.TONES.jin.lit; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx - Math.cos(ang) * len, ty - Math.sin(ang) * len); ctx.lineTo(tx + Math.cos(ang) * len, ty + Math.sin(ang) * len); ctx.stroke();
      const ex = (k) => Math.max(L.bx + cell * 0.35, Math.min(L.bx + L.board - cell * 0.35, k)), ey = (k) => Math.max(L.by + cell * 0.35, Math.min(L.by + L.board - cell * 0.35, k)); // 箭头夹在盘面里
      D.arrow(ctx, ex(tx + Math.cos(ang) * len), ey(ty + Math.sin(ang) * len), cell * 0.6, ang, PAL.TONES.jin); D.arrow(ctx, ex(tx - Math.cos(ang) * len), ey(ty - Math.sin(ang) * len), cell * 0.6, ang + Math.PI, PAL.TONES.jin); ctx.restore();
    }
    (pk ? ghost.plan.cells : [ghost.s.r * 9 + ghost.s.c]).forEach((k) => D.star(ctx, cellX(k % 9) + cell / 2, cellY(Math.floor(k / 9)) + cell / 2, cell * 0.4, tn, true));
    ghost = null;
  }
  if (ghost) {
    ghost.p.cells.forEach(([dr, dc], n) => {
      D.ghost(ctx, cellX(ghost.s.c + dc), cellY(ghost.s.r + dr), cell, toneOf(ghost.ci), 0.4); // 新皮肤第 2 块：落点预览 = 正面色、四成、不描边（规矩表第四节）
    });
  }
  if (g.pets) drawPetBoard();
  // 0.9.21 冲锋关宠物修之前：那个空里先多画一块铜砖，铜雀一啄就碎
  if (rushPatch && g.rush && clock < rushPatch.until && g.board[rushPatch.k] === CELL.EMPTY) rushBrick(cellX(rushPatch.k % 9), cellY(Math.floor(rushPatch.k / 9)), cell);
  drawClearing(); // 段 4：正在消的格子（先闪两下，再从落点往两边碎）
  drawClearDeco(); // 新皮肤第 4 块：两头的喷漆花、正中的大爆炸星
  drawPraise(); // 段 4：正好填满的夸奖
  if (petFx.bigFlash && clock > petFx.bigFlash && clock - petFx.bigFlash < 0.32) { const a = clock - petFx.bigFlash; if (a % 0.16 < 0.08) edgeFlash(Math.round(24 * LY.u()), 'bigFlash'); } // 三排以上：整屏淡淡闪两下奶白光
  // 光阵（救命清格、狐火）：从那里一圈圈亮开
  rings.forEach((rg) => {
    const a = (clock - rg.t) / 0.9;
    const cx = rg.at ? rg.at.x : cellX(4) + cell / 2, cy = rg.at ? rg.at.y : cellY(4) + cell / 2;
    for (let n = 0; n < 3; n++) {
      const rad = (a * 1.2 - n * 0.15) * B * (rg.at ? 0.45 : 0.8);
      if (rad <= 0) continue;
      ctx.strokeStyle = PAL.a(PAL.brass.lit, Math.max(0, 0.9 - a)); ctx.lineWidth = 5 - n;
      ctx.strokeRect(cx - rad / 2, cy - rad / 2, rad, rad);
    }
  });
}
// 拖着块时：放下以后哪几排除了障碍那格以外都满了（这一排不会消、不亮）→ 挡着的障碍格（第三节第 16 项）
function blockersFor(p, r, c) {
  const b = g.board.slice(), out = new Set();
  for (const [dr, dc] of p.cells) b[(r + dr) * 9 + c + dc] = 1;
  for (let u = 0; u < 27; u++) { const cs = core.UNITS[u]; if (!cs.some((k) => !b[k]) && !core.unitFull(b, u)) /* 每格都有东西、却不算满 = 被障碍堵着（判满照旧只用 core.unitFull） */ cs.forEach((k) => { if (b[k] === CELL.METAL || b[k] === CELL.DIRT) out.add(k); }); }
  return out;
}
// 障碍往上顶一下：0–1（拖着块挡着整排时一直轻轻跳；开局先演「摆满被堵」时跳 0.5 秒）
function obstacleBump(k, blocking) {
  if (blocking && blocking.has(k)) return Math.abs(Math.sin(clock * 9));
  const ba = petFx.blockedAt; if (ba && ba.cells.includes(k) && clock - ba.t < 0.6) return Math.abs(Math.sin((clock - ba.t) * 10));
  return 0;
}
let growSlot = -1; // 正在画托盘第几格（吐上来的泥格从小长到大用）
function drawPiece(p, cx, cy, s, alpha, ci, dim, skState) {
  const x0 = cx - (p.w * s) / 2, y0 = cy - (p.h * s) / 2;
  if (p.special === 'skill') { drawSkillPiece(p, cx, cy, s, alpha, skState || (dim ? 'dim' : '')); return; }
  const mg = petFx.mudGrow && petFx.mudGrow.slot === growSlot ? Math.max(0, Math.min(1, (clock - petFx.mudGrow.t) / (TIMING.spitGrow / 1000))) : 1;
  p.cells.forEach(([r, c], n) => { if (p.mud === n && mg < 1) { const sz = s * mg; block(x0 + c * s + (s - sz) / 2, y0 + r * s + (s - sz) / 2, sz, alpha, -3, false, dim); return; } block(x0 + c * s, y0 + r * s, s, alpha, p.mud === n ? -3 : ci, false, dim); }); // 粘墨怪吐上来的那一格 = 紫黑泥格
  if (p.gnawed && !p.special) { const [r0, c0] = p.cells[0]; clawMarks(x0 + c0 * s, y0 + r0 * s, s); } // 啃过的块：三道爪痕
}
// 技能块：这只宠物的五行色块 + 它的家伙（羽毛 / 一对黄铜爪子 / 线轴 / 火团 / 水珠）。state：'lit' 对准了能用 / 'dim' 没对准（灰 = 松手不用）/ '' 在宠物格里
function drawSkillPiece(p, cx, cy, s, alpha, state, closed) {
  const tn = state === 'dim' ? { base: PAL.grey, lit: PAL.grey, shade: PAL.greyDim, edge: PAL.BASE.line } : petTone(p.pet);
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  D.tile(ctx, state === 'dim' ? 'b0' : tileKind(PG.PETS[p.pet].color), cx - s / 2, cy - s / 2, s, state === 'dim' ? 'dim' : state === 'lit' ? 'lit' : '');
  ART.skillIcon(ctx, p.kind || PG.skillKind(p.pet), cx, cy, s * 0.86, p.kind === 'gnaw' && state !== 'dim' ? PAL.brass : tn, closed);
  ctx.globalAlpha = 1;
  D.rec('skill', cx - s / 2, cy - s / 2, s, s, { state: state || '' });
}
function drawTray() {
  // 托盘
  flatPanel(8, L.trayY - 6, W - 16, L.trayH + 6, 14); // 新皮肤第 3 块：托盘 = 不浮起来的面板（面板色、圆角 14、描边 2.5、纸影 4；规矩表第五节第 2 条）
  if (hasPetSlot()) {
    // 宠物格：宠物住在里面，外面套一圈黄铜刻度环（段 4 第 7 步，R-070）。能量豆、脚下的分格条、点它冒的那行字、红色的「危险」尖刺都拿掉
    const c3 = slotCenter(3), w3 = SLOT3W() - 8, h3 = L.trayH - 12, pt = g.team[0], tn = petTone(pt.id);
    petslotFrame(); LY.rect('play.petslot'); LY.rect('play.ring'); if (g.crumb) LY.rect('play.crumb'); // 段 5：宠物格（锁住）、能量环、小土块登记进布局表
    // 新皮肤第 3 块：宠物格 = 托盘里凹下去的一格（纸底色、格线色的框，色表「格线：宠物格的框」）；技能块攒好了框换成这只宠物的正面色、加粗一档
    ctx.fillStyle = PAL.roles(DK).paper; rr(c3.x - w3 / 2, c3.y - h3 / 2, w3, h3, 10); ctx.fill(); // 新皮肤第 4 块：转暗跟着换（头目底、暗格线）
    ctx.strokeStyle = g.hand[3] ? tn.face : PAL.roles(DK).gridLine; ctx.lineWidth = g.hand[3] ? D.LW.panel : D.LW.icon; rr(c3.x - w3 / 2, c3.y - h3 / 2, w3, h3, 10); ctx.stroke();
    drawRing(pt);
    const rc = ringCenter(), rr0 = ringR(), hop = petHop();
    // 进关那 0.9 秒宠物正从左边跑进来（画在最上层），环里先空着，不然同屏两只
    const entering = (mode === 'play' || mode === 'start') && clock - enterAt < 0.8 && clock - enterAt > -0.2;
    const ps = petPoseNow(); if (!g.hand[3] && !petOut(pt.id) && !entering && !(stuckHint && stuckHint.out) && !(les && les.carrying) && !revHop) ART.drawPet(ctx, pt.id, rc.x, rc.y - hop * rr0 * 0.5, rr0 * 1.45, hop > 0 ? 'hop' : ps ? ps.pose : 'idle', hop > 0 ? hop : ps ? ps.k : 0, ps ? { dir: ps.dir } : undefined); if (!g.hand[3] && !(stuckHint && stuckHint.out)) D.rec('ringPet', rc.x - rr0, rc.y - rr0, rr0 * 2, rr0 * 2, { pose: ps ? ps.pose : 'idle' }); // 段 6：宠物在窝里比划（点头、炸毛朝那只怪、看一眼障碍、连跳两下）
    if (!g.hand[3]) buttons.push({ id: 'petSlot', x: c3.x - w3 / 2, y: c3.y - h3 / 2, w: w3, h: h3, fn: () => { petFx.hopT = clock; if (g.rush && g.rushT0) return; const rc = ringCenter(); if (Math.hypot(lastDown.x - rc.x, lastDown.y - rc.y) > ringR() * 0.66) { tapShow('M11'); return; } petTapPlay(); } }); // 段 6：点环里的宠物 → 刚教过还没做对的那件事 / 它现在这个样子的技能壁画；点环圈 → M11；冲锋关开打以后点了不弹（表在走）
  }
  for (let i = 0; i < 4; i++) {
    const p = g.hand[i];
    if (i < 3 && g._handHide && clock < g._handHide) { handSeen[i] = null; continue; } // 段 6：开局先演、救命跳演完之前手上的块不出来
    if (p !== handSeen[i]) { handSeen[i] = p; if (p) { handAt[i] = i === 3 && ringSt && ringSt.skillAt > clock ? ringSt.skillAt : clock + (i < 3 ? i * 0.07 : 0); if (i === 0 && mode === 'play' && g && g.moves > 0) P.sound('deal', 0.45); } } // 0.9.18 发新块：轻「唰」 // 发新块：从托盘下面一块块滑上来（0.9.13，Cc：「所有只要动了我们玩家的东西，就全都需要用动画来做」）
    if (!p || (drag && drag.slot === i)) continue;
    if (backAnim && backAnim.slot === i && clock - backAnim.t < 0.16) continue; // 正在飞回来
    if (petFx.bite && petFx.bite.slot === i && clock - petFx.bite.t < 0.54) continue; // 刚啃了一口：放大那块缩回来的动画在下面画
    const hov = drag && drag.slot === 3 && i < 3 && drag.hl !== undefined && g.hand[drag.hl] ? (drag.hl === i ? 'big' : 'other') : null; // 技能块悬在某一块上：那块放大到上面去画，另外两块缩到八成、变淡
    if (hov === 'big') continue;
    const ha = Math.min(1, Math.max(0, (clock - (handAt[i] || -9)) / 0.28)), he = 1 - Math.pow(1 - ha, 3);
    if (ha <= 0) continue;
    ctx.save(); ctx.globalAlpha = he * (hov ? 0.45 : 1); ctx.translate(0, (1 - he) * 70);
    const c = slotCenter(i);
    if (hov) { ctx.translate(c.x, c.y); ctx.scale(0.8, 0.8); ctx.translate(-c.x, -c.y); }
    const fits = i === 3 ? true : core.anyPlacement(g.board, p);
    // 0.9.12 的「快堵死预告」（描红边、发抖）删了：Cc 11-26「有一个红框框住我一格子，这是干嘛用的？……我明明放得下呀」——看不懂的提示等于没有
    const tight = false;
    const pv = rushShow(i, p);
    const s = i === 3 ? Math.min(L.mini * 1.5, SLOT3W() - 26, L.trayH - 26) : Math.min(L.mini, (slotW() - 20) / pv.w, (L.trayH - 16) / pv.h);
    const sx = tight ? Math.sin(clock * 28) * 1.6 : 0;
    if (tight) { ctx.strokeStyle = PAL.a(PAL.TONES.tu.base, (0.55 + Math.sin(clock * 8) * 0.3)); ctx.lineWidth = 2; rr(c.x - (p.w * s) / 2 - 5 + sx, c.y - (p.h * s) / 2 - 5, p.w * s + 10, p.h * s + 10, 6); ctx.stroke(); }
    // 只剩技能块能用（三块都放不下）：技能块跳一跳、外面一圈光，告诉玩家「拖它」（0.9.14，Fable debug 报告：不然三块全灰像卡死了）
    const onlySkill = i === 3 && !g.over && ![0, 1, 2].some((j) => g.hand[j] && core.anyPlacement(g.board, g.hand[j]));
    // 0.9.20 卡住提示第一级（Cc 11-27 第 13 件之⑤定 A）：12 秒没碰屏幕，托盘里第一块放得下的块跳一跳
    const idle = mode === 'play' && g.pets && !g.over && !drag && !g.rush && P.now() - Math.max(lastTouchMs, g.startMs || 0) > 12000;
    const hopMe = idle && i < 3 && fits && [0, 1, 2].find((j) => g.hand[j] && core.anyPlacement(g.board, g.hand[j])) === i;
    const bounce = onlySkill || hopMe ? -Math.abs(Math.sin(clock * 6)) * 10 : 0;
    if (onlySkill) { ctx.strokeStyle = PAL.a(PAL.brass.lit, (0.5 + Math.sin(clock * 6) * 0.4)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c.x, c.y + bounce, s * 0.9, 0, Math.PI * 2); ctx.stroke(); }
    growSlot = i; drawPiece(pv, c.x + sx, c.y + Math.sin(clock * 3 + i) * 1.5 + bounce, s, 1, handColor(i), !fits); growSlot = -1; // 段 4：放不下的块变灰（「不行」只用灰）
    if (i === 3 && p.uses > 1) for (let n = 1; n < Math.min(3, p.uses); n++) ART.skillIcon(ctx, p.kind, c.x - s * 0.6 + (n - 1) * s * 0.42, c.y + s * 0.78, s * 0.42, p.kind === 'gnaw' ? PAL.brass : petTone(p.pet)); // 还剩几口：画还剩的那几副爪子（几根羽毛），不写数字
    ctx.restore();
  }
  if (g.crumb && hasPetSlot() && !(drag && drag.slot === 4)) { const cr = crumbRect(), fa = petFx.crumbT !== undefined ? Math.min(1, (clock - petFx.crumbT) / 0.32) : 1, from = petFx.crumbFrom || { x: cr.x + 22, y: cr.y + 22 }, e = 1 - Math.pow(1 - fa, 2), x = from.x + (cr.x + 22 - from.x) * e, y = from.y + (cr.y + 22 - from.y) * e - Math.sin(fa * Math.PI) * 40; block(x - L.mini / 2, y - L.mini / 2, L.mini, 1, 1); D.rec('crumb', cr.x, cr.y, cr.w, cr.h); } // 10 级小土块：320 毫秒飞到宠物格左上角停住
  if (petFx.bite && clock - petFx.bite.t < 0.54) { // 啃一口：爪子合上（60）→ 那格碎掉（240）→ 停 80 → 缩回托盘（160）
    const b = petFx.bite, a = clock - b.t, q = b.q, o = b.o, c = slotCenter(b.slot), k = a < 0.38 ? 0 : Math.min(1, (a - 0.38) / 0.16), e = k * k * (3 - 2 * k), now = g.hand[b.slot];
    const ms = now ? trayPieceSize(b.slot) : L.mini, sz = L.cell + (ms - L.cell) * e, cx0 = o.x + (q.w * L.cell) / 2, cy0 = o.y + (q.h * L.cell) / 2, cx = cx0 + (c.x - cx0) * e, cy = cy0 + (c.y - cy0) * e;
    q.cells.forEach(([r, cc], n) => { if (n === b.cell && a > 0.06) return; block(cx + (cc - q.w / 2) * sz, cy + (r - q.h / 2) * sz, sz, 1, b.ci); });
    if (a < 0.3) { const [r0, c0] = q.cells[b.cell]; ART.skillIcon(ctx, 'gnaw', cx0 + (c0 + 0.5 - q.w / 2) * L.cell, cy0 + (r0 + 0.5 - q.h / 2) * L.cell, L.cell * 0.86, PAL.brass, true); }
    if (a > 0.38) { const r0 = q.cells.find((x, n) => n !== b.cell); if (r0) clawMarks(cx + (r0[1] - q.w / 2) * sz, cy + (r0[0] - q.h / 2) * sz, sz); }
  }
  // 飞回原位（160 毫秒）
  if (backAnim && g.hand[backAnim.slot] && clock - backAnim.t < 0.16) {
    const ba = backAnim, q = g.hand[ba.slot], k = (clock - ba.t) / 0.16, e = 1 - Math.pow(1 - k, 2), c = slotCenter(ba.slot), ms = ba.slot === 3 ? Math.min(L.mini * 1.5, SLOT3W() - 26) : trayPieceSize(ba.slot);
    drawPiece(q, ba.x + (c.x - ba.x) * e, ba.y + (c.y - ba.y) * e, ba.s + (ms - ba.s) * e, 1, handColor(ba.slot), false, q.special === 'skill' ? 'dim' : '');
  }
  // 技能块拖到手上的块上：那块原地放大（段 4 第 5 步细画夹子、水珠）
  if (drag && drag.slot === 3) drawHandHover(drag);
  if (drag && dragPiece()) {
    const p = dragPiece(), k = Math.min(1, (clock - (drag.t0 || -9)) / 0.09), e = 1 - Math.pow(1 - k, 3);
    const cr = crumbRect(), from = drag.slot === 4 ? { x: cr.x + 22, y: cr.y + 22 } : slotCenter(drag.slot), ms = drag.slot === 3 ? Math.min(L.mini * 1.5, SLOT3W() - 26) : drag.slot === 4 ? L.mini : trayPieceSize(drag.slot);
    const tx = drag.x, ty = drag.y - liftOf(p), x = from.x + (tx - from.x) * e, y = from.y + (ty - from.y) * e, sz = ms + (L.cell - ms) * e;
    const live = p.special === 'skill' ? skillLive(drag) : true;
    D.setLift(D.OFF.blockMini + (D.OFF.drag - D.OFF.blockMini) * e); // 新皮肤第 2 块：拿起来硬影从 2 拉到 7（规矩表第四节「拖着的时候」）
    if (p.special === 'skill' && drawSkillDrag(p, x, y, sz, live)) { /* 夹子、水珠、羽毛各画各的 */ } else drawPiece(p, x, y, sz, 0.95, drag.slot === 4 ? 1 : handColor(drag.slot), false, p.special === 'skill' ? (live ? 'lit' : 'dim') : '');
    D.setLift(0);
    D.rec('drag', x - (p.w * sz) / 2, y - (p.h * sz) / 2, p.w * sz, p.h * sz, { fingerX: drag.x, fingerY: drag.y, skill: p.special === 'skill', live, settled: k >= 1 });
  }
}
const dragPiece = () => (drag ? (drag.slot === 4 ? g.crumb : g.hand[drag.slot]) : null);
// 拖着的技能块：穿山甲的夹子对准一格就合拢夹住（100 毫秒），能啃 = 土亮色 / 不能 = 灰；小龟的水珠亮 / 灰；羽毛照常
function drawSkillDrag(p, x, y, sz, live) {
  if (p.kind !== 'gnaw') return false;
  const h = drag.hl !== undefined ? handHover(drag) : null, key = h ? h.hand + ':' + h.cell : '';
  if (key !== drag.pinchKey) { drag.pinchKey = key; drag.pinchT = clock; }
  const closed = !!h && clock - drag.pinchT > 0.1;
  drawSkillPiece(p, x, y, sz, 0.95, live ? 'lit' : 'dim', closed);
  return true;
}
// 小龟：块的头跟着水珠转（每转四分之一圈 140 毫秒，旁边闪一道弧形箭头）；5 级旁边一个半透明的镜像；10 级上方排出最多 3 个别的形状
function drawTurnHover(d, h, q, o, ok) {
  const geo = turnGeo(h.hand), rot = h.shape !== undefined ? 0 : h.rot || 0, flip = !!h.flip;
  if (d.shownRot === undefined) { d.shownRot = 0; }
  if (d.shownRot !== rot) { d.fromRot = d.shownRot; d.shownRot = rot; d.turnT = clock; P.sound(SOUND_OF.turn, 0.5); haptic('light'); }
  const tk = d.turnT ? Math.min(1, (clock - d.turnT) / 0.14) : 1;
  let dr = rot - (d.fromRot === undefined ? rot : d.fromRot); if (dr > 2) dr -= 4; if (dr < -2) dr += 4;
  const ang = (rot - dr * (1 - tk)) * (Math.PI / 2);
  { const sz = Math.max(q.w, q.h) * L.cell + 16; D.slab(ctx, geo.cx - sz / 2, geo.cy - sz / 2, sz, sz, 10, { kind: 'panel' }); D.rec('hoverBase', geo.cx - sz / 2, geo.cy - sz / 2, sz, sz, { fly: true }); } // 新皮肤第 4 块：技能块悬着的那块底 = 不浮起来的面板（面板色、描边 2.5、纸影 4），原来墨线六成
  ctx.save(); ctx.translate(geo.cx, geo.cy); ctx.rotate(ang); if (flip) ctx.scale(-1, 1);
  drawPiece(q, 0, 0, L.cell, h.shape !== undefined ? 0.35 : 1, handColor(h.hand)); ctx.restore();
  if (tk < 1 || (d.turnT && clock - d.turnT < 0.3)) D.arcArrow(ctx, geo.cx, geo.cy, Math.max(q.w, q.h) * L.cell * 0.6, ang - Math.PI * 0.6, ang - Math.PI * 0.1, PAL.TONES.shui);
  if (geo.mirror) { const m = geo.mirror; ctx.globalAlpha = flip ? 1 : 0.4; drawPiece(m.q, m.x + (m.q.w * m.s) / 2, m.y + (m.q.h * m.s) / 2, m.s, 1, handColor(h.hand)); ctx.globalAlpha = 1; }
  geo.shapes.forEach((sh) => { ctx.globalAlpha = h.shape === sh.n ? 1 : 0.4; drawPiece(sh.q, sh.x + (sh.q.w * sh.s) / 2, sh.y + (sh.q.h * sh.s) / 2, sh.s, 1, handColor(h.hand)); ctx.globalAlpha = 1; });
  D.rec('turnHover', geo.cx - 5, geo.cy - 5, 10, 10, { rot, flip, shape: h.shape, ok });
}
// 技能块悬在托盘某一块上：那块原地放大（底边不动往上长，140 毫秒带一点回弹），被盖住的那截盘面暗一层；另外两块缩到八成、变淡（托盘那边画）
function drawHandHover(d) {
  const h = handHover(d);
  if (!h) return;
  const q = g.hand[h.hand], o = bigHandOrigin(h.hand), ok = !!g.skillPlan(h), k = Math.min(1, (clock - (d.hlT || -9)) / 0.14), e = k < 1 ? 1 + 1.6 * Math.pow(k - 1, 3) + 0.6 * Math.pow(k - 1, 2) : 1;
  const w = q.w * L.cell, hh = q.h * L.cell, bx = o.x + w / 2, by0 = o.y + hh; // 底边中点
  if (o.y < L.by + L.board) { const VR = PAL.roles(DK); ctx.fillStyle = PAL.a(VR.veil, VR.veilAlpha * 0.6); ctx.fillRect(L.bx, Math.max(L.by, o.y - 8), L.board, L.by + L.board - Math.max(L.by, o.y - 8)); } // 新皮肤第 4 块：盘面被盖住的那截压一层纸底色（原来墨线 35%）
  ctx.save(); ctx.translate(bx, by0); ctx.scale(e, e); ctx.translate(-bx, -by0);
  D.slab(ctx, o.x - 8, o.y - 8, w + 16, hh + 16, 10, { kind: 'panel' }); D.rec('hoverBase', o.x - 8, o.y - 8, w + 16, hh + 16, { fly: true }); // 新皮肤第 4 块：悬着的手上块那块底 = 不浮起来的面板（原来墨线 75%）
  const sk = g.hand[3];
  if (sk && sk.kind === 'turn') { ctx.restore(); drawTurnHover(d, h, q, o, ok); return; }
  drawPiece(q, bx, o.y + hh / 2, L.cell, 1, handColor(h.hand));
  if (h.cell !== undefined) { const [r0, c0] = q.cells[h.cell], tx = o.x + c0 * L.cell, ty = o.y + r0 * L.cell; if (ok) D.star(ctx, tx + L.cell / 2, ty + L.cell / 2, L.cell * 0.42, PAL.TONES.tu, true); else { ctx.fillStyle = PAL.a(PAL.BASE.line, 0.5); ctx.fillRect(tx + 1, ty + 1, L.cell - 2, L.cell - 2); } }
  ctx.restore();
}
function drawMofei() {
  // 左下角的墨非（8 比特小人），有事时跳一下、说一两个字
  const x = 34, base = Math.min(H - 14, L.footY + 70);
  const j = Math.max(0, 0.35 - (clock - mofei.jump)) * 40;
  const y = base - j;
  const u = 3;
  const P2 = (dx, dy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x + dx * u, y + dy * u, w * u, h * u); };
  P2(-4, -12, 8, 12, PAL.panelOn); // 袍
  P2(-4, -9, 8, 1, COL.brass);
  P2(-0.5, -12, 1, 12, COL.brass);
  P2(-3, -18, 6, 6, PAL.brass.lit); // 脸
  P2(-3, -19, 6, 2, PAL.BASE.line);
  P2(-1, -21, 2, 2, PAL.BASE.line); // 发髻
  P2(-2, -16, 1, 1, PAL.BASE.line); P2(1, -16, 1, 1, PAL.BASE.line); // 眼
  P2(5, -20, 1, 20, COL.brass); // 杖
  if (mofei.say && clock - mofei.sayT < 1.4 && !(wordsOff() && HAS_WORDS.test(mofei.say))) {
    const bw = 18 + mofei.say.length * 18;
    ctx.fillStyle = COL.steam; rr(x + 20, y - 78, bw, 30, 10); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 24, y - 50); ctx.lineTo(x + 34, y - 50); ctx.lineTo(x + 16, y - 40); ctx.fill();
    ctx.font = 'bold 17px "PingFang SC", sans-serif'; ctx.fillStyle = COL.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(mofei.say, x + 20 + bw / 2, y - 63);
  }
}
function drawFoot() {
  // 0.9.2：左下角的墨非小人去掉了（Cc 11-24：「这小人是干嘛的？占这么大个地方，这么宝贝的地方给他占了」）。
  // 他冒的字（连上了 / 过关！/ 堵住了）和闪光、震屏、飘分重复，也不要了；以后主角汐娘出场再说

  // 假广告：手上有块放不下时，「换一组」
  if (mode === 'play' && !g.over && g.someBlocked() && g.adsUsed < C.adMax) {
    const { x, y, w, h } = LY.rect('play.reroll'); // 段 5：贴内容底（原来伸进底部横杠）；布局表 2.0 登记
    const wob = Math.sin(clock * 6) * 2;
    button('reroll', x, y + wob, w, h, '换一组', { size: 19, bg: COL.copper, ad: true, fn: () => continueAfterAd(() => { g.reroll(); mode = 'play'; P.sound('coin'); }) });
  }
}
// 飞过去撞（一次约 0.5 秒，不挡操作）：0–80 原地鼓一下（1.25 倍）→ 80–500 沿弧线飞过去、先慢后快，身后拖一道喷漆线 → 撞上（onHit）
function flyPos(f, a) { const to = flyTarget(f), k = Math.max(0, Math.min(1, a)), e = k * k, mx = (f.from.x + to.x) / 2, my = Math.min(f.from.y, to.y) - Math.abs(to.x - f.from.x) * 0.25 - 50; return { x: (1 - e) * (1 - e) * f.from.x + 2 * (1 - e) * e * mx + e * e * to.x, y: (1 - e) * (1 - e) * f.from.y + 2 * (1 - e) * e * my + e * e * to.y }; }
function flyTarget(f) { if (f.to === 'ring') return ringCenter(); const p = D.counter.pos[f.to]; return p ? { x: p.cx, y: p.cy } : { x: W / 2, y: L.top + 40 }; }
// 新皮肤第 4 块（规矩表第七节「抓到墨怪」）：原地留一摊墨渍（墨滴色、直径 0.8 格，300 毫秒缩没）+ 一朵粉喷漆花（直径 1.2 格）；飞的时候身后一道墨线涂鸦线、甩下 3 滴墨；
// 撞上计数器：计数器歪 6 度再回正（计数器自己画）+ 一颗粉爆炸星（直径 40）+ 6 个墨点，220 毫秒收掉
let hitBursts = [];
const PINK_TONE = { lit: PAL.A.sprayPink, edge: PAL.A.ink, base: PAL.A.sprayPink, face: PAL.A.sprayPink };
function drawMonOrigin(f, t) {
  if (t > 0.5) return; const c = L.cell || 40, k = Math.min(1, t / 0.3);
  if (k < 1) { ctx.fillStyle = PAL.A.inkDrip; ctx.beginPath(); ctx.ellipse(f.from.x, f.from.y + c * 0.2, c * 0.4 * (1 - k), c * 0.28 * (1 - k), 0, 0, Math.PI * 2); ctx.fill(); }
  sprayFlower(f.from.x + c * 0.35, f.from.y - c * 0.2, c * 1.2, PAL.A.sprayPink, t / 0.5, 31);
  D.rec('monStain', f.from.x - c * 0.4, f.from.y - c * 0.4, c * 0.8, c * 0.8, { fly: true });
}
function drawHitBursts() {
  hitBursts = hitBursts.filter((b) => clock - b.t < TIMING.hitSquash / 1000);
  hitBursts.forEach((b) => { const k = (clock - b.t) / (TIMING.hitSquash / 1000), u = LY.u(); D.star(ctx, b.x + 14 * u, b.y - 10 * u, 20 * u * (k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7 * 0.6), PINK_TONE);
    ctx.fillStyle = PAL.A.ink; for (let n = 0; n < 6; n++) { const a = n * Math.PI / 3 + 0.4, d = (14 + 26 * k) * u; ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, 3 - k * 1.5, 0, Math.PI * 2); ctx.fill(); }
    D.rec('hitBurst', b.x - 20, b.y - 20, 40, 40, { fly: true }); });
}
function drawFlyer(f) {
  const t = clock - f.t0; if (t < 0) return;
  if (f.icon === 'mon' && f.from) drawMonOrigin(f, t);
  const pop = TIMING.flyPop / 1000, travel = f.dur - pop, a = (t - pop) / travel, sc = t < pop ? 1 + 0.25 * Math.sin((t / pop) * Math.PI / 2) : 1.25 - 0.25 * Math.min(1, Math.max(0, a)); // 段 6 第 12 步：飞过头还没收掉的那一帧（放映室快进时撞到过）半径不许变负
  const p = t < pop ? f.from : flyPos(f, a);
  const tn = f.tone || (f.icon === 'flame' ? PAL.TONES.huo : f.icon === 'mon' ? PAL.foe : f.icon === 'light' ? PAL.TONES.jin : CH.elem !== undefined ? PAL.elem(CH.elem) : PAL.brass);
  if (t >= pop && a > 0.05) { const pts = []; for (let i = 6; i >= 0; i--) pts.push(flyPos(f, Math.max(0, a - i * 0.06))); if (f.icon === 'mon') { ctx.strokeStyle = PAL.roles(DK).line === PAL.A.deep ? PAL.A.brass : PAL.A.ink; ctx.lineCap = 'round'; for (let i = 0; i < pts.length - 1; i++) { ctx.lineWidth = 2 + (6 - 2) * (i / (pts.length - 1)); ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[i + 1].x, pts[i + 1].y); ctx.stroke(); } ctx.lineCap = 'butt'; [0.3, 0.5, 0.7].forEach((q, n) => { if (a > q) { const dp = flyPos(f, q), fall = (a - q) * L.cell * 2.2; ctx.fillStyle = PAL.A.inkDrip; ctx.beginPath(); ctx.arc(dp.x + (n - 1) * 4, dp.y + fall, 3, 0, Math.PI * 2); ctx.fill(); } }); } else D.stroke(ctx, pts, f.icon === 'light' ? 3 : 5, tn.lit, 1); } // 身后一道喷漆线（墨怪：墨线涂鸦线从细到粗 + 甩下 3 滴墨，新皮肤第 4 块）
  const sz = L.cell * 0.4 * sc;
  if (f.icon === 'mon') monFace(f.kind && MON_KIND[f.kind] ? f.kind : 'ink', p.x, p.y, sz, { scared: true });
  else if (f.icon === 'block') D.tile(ctx, 'b' + (CH.elem || 0), p.x - sz * 0.7, p.y - sz * 0.7, sz * 1.4, '', true);
  else if (f.icon === 'light') { ctx.fillStyle = tn.lit; ctx.beginPath(); ctx.arc(p.x, p.y, 6 * sc, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = PAL.BASE.cream; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5 * sc, 0, Math.PI * 2); ctx.fill(); }
  else if (f.icon === 'flame') ART.skillIcon(ctx, 'fire', p.x, p.y, sz * 1.6, PAL.TONES.huo);
  else D.star(ctx, p.x, p.y, sz, f.tone || PAL.foe);
  D.rec('fly', p.x - sz, p.y - sz, sz * 2, sz * 2, { to: f.to, icon: f.icon });
}
function drawFx() {
  if (g && g.pets) drawPetRuns();
  flyers.forEach((f) => drawFlyer(f));
  drawHitBursts(); // 新皮肤第 4 块：撞上计数器那一下
  [].forEach((f) => {
    const a = (clock - f.t) / 0.55;
    if (f.what === 'spark') {
      // 宠物：同色的方块化成光点飞到宠物身上
      if (a < 0) return;
      const e = a * a;
      const x = f.x + (f.to.x - f.x) * e, y = f.y + (f.to.y - f.y) * e - Math.sin(a * Math.PI) * 30;
      ctx.fillStyle = f.col; ctx.globalAlpha = 1 - a * 0.3;
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    if (f.what === 'dmg') {
      // 守城：总伤害飞上去砸在车上
      if (a < 0) return;
      const e = 1 - (1 - a) * (1 - a);
      const x = f.x + (f.to.x - f.x) * e, y = f.y + (f.to.y - f.y) * e;
      text(f.s, x, y, Math.round(34 - a * 10), PAL.foe.lit);
      return;
    }
    if (a < 0) { goalIcon(f.what, f.x, f.y, L.cell * 0.8); return; }
    const to = chipPos[f.what] || { x: W / 2, y: L.top + 40 };
    const e = 1 - (1 - a) * (1 - a);
    const x = f.x + (to.x - f.x) * e, y = f.y + (to.y - f.y) * e - Math.sin(a * Math.PI) * 60;
    goalIcon(f.what, x, y, L.cell * (0.8 + Math.sin(a * Math.PI) * 0.4));
  });
  fx.forEach((f) => {
    const a = 1 - (clock - f.t) / f.life;
    ctx.globalAlpha = Math.max(0, a);
    if (f.kind === 'shard') { ctx.globalAlpha = 1; const ss = f.s * Math.min(1, a * 2.2); ctx.fillStyle = f.col || (a > 0.6 ? COL.brassLight : COL.brass); ctx.fillRect(f.x, f.y, ss, ss); if (f.edge && ss > 1) { ctx.strokeStyle = PAL.roles(DK).line; ctx.lineWidth = 1; ctx.strokeRect(f.x, f.y, ss, ss); } } // 新皮肤第 4 块：碎片缩没、不变淡
    else if (f.kind === 'steam' || f.kind === 'spray') D.spray(ctx, f.x, f.y, f.s * (1.3 - a * 0.3), f.col || PAL.BASE.cream, f.seed || 1);
    else if (f.kind === 'gear' || f.kind === 'star') D.star(ctx, f.x, f.y, f.s * (0.6 + (1 - a) * 0.6), f.tone || PAL.brass);
    ctx.globalAlpha = 1;
  });
  texts.forEach((t) => {
    const age = clock - t.t;
    if (age < 0) return;
    const life = t.big ? 1.1 : 0.8;
    const pop = t.big ? (age < 0.12 ? 0.6 + age * 5 : 1.2 - Math.min(0.2, (age - 0.12))) : 1;
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, age - life * 0.6) / (life * 0.4));
    const sz = Math.round(t.size * pop);
    ctx.font = 'bold ' + sz + 'px sans-serif';
    const half = ctx.measureText(t.s).width / 2 + 6;
    text(t.s, Math.max(half, Math.min(W - half, t.x)), t.y - age * (t.big ? 20 : 50), sz, t.col, 'center', 'bold', true); // 飘在棋盘上：描边
    ctx.globalAlpha = 1;
  });
}
// 新手引导要演示的那一手：第一块放下去消得最多的位置（同样多取最上、最左）；放不下就不演
let tutCache = null;
function tutorialTarget() {
  const p = g && g.hand[0];
  if (!p) return null;
  const key = g.board.join('') + p.id;
  if (tutCache && tutCache.key === key) return tutCache.tg;
  let best = null;
  for (const [r, c] of core.placements(g.board, p)) { const n = core.placeAndClear(g.board, p, r, c).units.length; if (!best || n > best.n) best = { r, c, n }; }
  tutCache = { key, tg: best };
  return best;
}
// 看完广告救命（0.9.17 起清最挤的 3 个大格，见 petgame.js g.revive）：清掉的格子一格格碎掉飞走，闪一下、震一下（0.9.13，Cc：「看了广告清空正中间，需要给我一个动画反馈」）
function reviveFx() {
  const before = g.board.slice();
  // 0.9.14 修（Cc 11-26：看广告清空中间后又堵死，结算页不弹、卡死）：复活等于把这次「输」收回——
  // 结过的账、记过的那一行、连输次数都退回去，下次再输重新结账；不然结算页拿不到结果，画到一半出错卡住
  if (g.pets) {
    if (g._settled && !g.won) { save.loss = save.loss || {}; if (save.loss[petIdx] > 0) save.loss[petIdx]--; }
    if (g._logged && g._logRow !== undefined && g._logRow === (save.playLog || []).length - 1) save.playLog.pop();
    g._settled = false; g._logged = false; g._logRow = undefined; g._settleInfo = null; g._overSeen = undefined;
    T.rec('a', 'revive'); persist();
  }
  g.revive();
  writeRun(); // 段 3 规则 11：用了一次救命，存一份
  // 段 6 第 9 步（R-095）：宠物从铜环里飞出来，在被清的每个大格正中各跳一下，跳到哪碎到哪（每格隔 40 一圈圈往外碎），声音一声比一声高、每跳一下中震；回窝的同时手上换成小块滑上来；回窝之前拖不了块
  const gone = []; for (let k = 0; k < 81; k++) if (before[k] && !g.board[k]) gone.push(k);
  const byBox = {}; gone.forEach((k) => { const bx = Math.floor(Math.floor(k / 9) / 3) * 3 + Math.floor((k % 9) / 3); (byBox[bx] = byBox[bx] || []).push(k); });
  const boxes = Object.keys(byBox).map(Number).sort((a2, b2) => byBox[b2].length - byBox[a2].length || a2 - b2), R = TIMING.reel;
  const stops = boxes.map((bx, n) => ({ bx, at: clock + (R.revFly + n * (R.revLand + R.revHop)) / 1000 })), end = clock + (R.revFly + boxes.length * (R.revLand + R.revHop) + R.revBack) / 1000;
  stops.forEach((st, n) => { const c0 = boxCenter(st.bx); byBox[st.bx].forEach((k) => { const d = Math.max(Math.abs(cellX(k % 9) + L.cell / 2 - c0.x), Math.abs(cellY(Math.floor(k / 9)) + L.cell / 2 - c0.y)) / L.cell; clearing.push({ k, t: st.at + d * R.revBreakStep / 1000 }); });
    timeline.push({ t: st.at, fn: () => { P.sound(SOUND_OF['revHop' + Math.min(3, n + 1)], 0.7); haptic('medium'); D.rec('revHop', c0.x - 2, c0.y - 2, 4, 4, { bx: st.bx, n, fly: true }); } }); });
  revHop = boxes.length ? { stops, t0: clock, end } : null;
  if (boxes.length) { g._dragAt = end; g._handHide = end; timeline.push({ t: end, fn: () => { handSeen = [null, null, null, null]; } }); }
  handSeen = [null, null, null, null]; // 换过的块也滑上来
}
let revHop = null; // { stops: [{ bx, at }], t0, end }
function drawRevHop() {
  const h = revHop; if (!h || !g || !g.team.length) return; if (clock >= h.end) { revHop = null; return; }
  const R = TIMING.reel, home = ringCenter(); let px = home.x, py = home.y;
  const pts = [home].concat(h.stops.map((s2) => boxCenter(s2.bx))), times = [h.t0].concat(h.stops.map((s2) => s2.at));
  for (let n = 0; n < pts.length; n++) { const t1 = times[n], t2 = n + 1 < pts.length ? times[n + 1] : null; if (t2 !== null && clock < t2) { const st = t1 + (n === 0 ? 0 : R.revLand / 1000), k = Math.max(0, Math.min(1, (clock - st) / (t2 - st))), e = k * k * (3 - 2 * k); px = pts[n].x + (pts[n + 1].x - pts[n].x) * e; py = pts[n].y + (pts[n + 1].y - pts[n].y) * e - Math.sin(e * Math.PI) * L.cell * 1.2; break; } if (t2 === null) { const last = pts[n], bs = h.end - R.revBack / 1000, k = Math.max(0, Math.min(1, (clock - bs) / (R.revBack / 1000))), e = k * k * (3 - 2 * k); px = last.x + (home.x - last.x) * e; py = last.y + (home.y - last.y) * e - Math.sin(e * Math.PI) * L.cell; } }
  const land = h.stops.some((s2) => clock >= s2.at && clock < s2.at + R.revLand / 1000);
  ART.drawPet(ctx, g.team[0].id, px, py, L.cell * 1.3, land ? 'squash' : 'hop', land ? 0.8 : 0.3); D.rec('revPet', px - 10, py - 10, 20, 20, { fly: true });
}
// 试玩「记一下」（0.9.13，Cc 11-26：「在界面最左下角放一个截图或快速记录的按键……复制报告时，它能将这些内容全部以文字形态描述并一起发送给你」）
// 点一下：可以写一句话（不写也行），把这一刻的样子用文字记进试玩记录（代号 S），复制记录时一起带走
let snapFlash = -9, snapCount = 0;
const MCH = { ink: 'm', shell: 'S', jump: 'J', eat: 'E', color: 'C', moss: 'O', bomb: 'K', split: 'P' };
function snapState() {
  const out = { mode, ver: VERSION };
  if (g && g.pets) {
    const rows = [];
    for (let r = 0; r < 9; r++) { let ln = ''; for (let c = 0; c < 9; c++) { const k = r * 9 + c, v = g.board[k]; ln += v === CELL.EMPTY ? '.' : v === CELL.BLOCK ? (g.color[k] === -2 ? '~' : String(g.color[k] >= 0 ? g.color[k] : '#')) : v === CELL.CHEST ? 'X' : v === CELL.MON ? ((g.mon[k] && MCH[g.mon[k].t]) || 'm') : v === CELL.BOSS ? 'B' : v === CELL.ROCK ? 'R' : '?'; } rows.push(ln); }
    Object.assign(out, { lv: g.stage && g.stage.evolve ? 'evo' : petIdx + 1, moves: g.moves, wave: (g.waveNo || 0) + '/' + (g.waveTotal || 0), over: !!g.over, board: rows,
      hand: g.hand.slice(0, 3).map((p) => (p ? p.id : '-')), skill: g.hand[3] ? g.hand[3].kind + (g.hand[3].uses > 1 ? '×' + g.hand[3].uses : '') : '-',
      pets: g.team.map((t) => t.id + ' ' + t.lv + '级 能量' + t.energy + '/' + PG.energyMax(g, t)), left: g.goalLeft() });
  }
  if (mode === 'reels' || live) out.reel = live ? live.e.id : room.sel; // 段 6：放映室里记的那一条带上正在放的段
  out.save = { stage: save.petStage, dan: save.dan, pets: save.petOrder.map((id) => id + ' ' + (save.pets[id] ? save.pets[id].lv : '?') + '级').join('、'), loss: save.loss && save.loss[petIdx] };
  return out;
}
function snapNow() {
  const st = snapState(); // 先拍下来（写字的时候游戏不动，但保险起见先拍）
  snapFlash = clock; P.sound('select', 0.6); haptic('light');
  P.askText('记一下', '哪里不对或想说什么？（可以不写）', (note) => { if (note === null) return; st.note = note; T.rec('S', st); snapCount++; T.flush(); });
}
function drawSnapButton() {
  if (mode === 'cut' || mode === 'ad' || mode === 'logpages') return;
  const { x, y, w, h } = LY.rect('sys.pen'); // 段 5：贴内容底再上 8（原来离屏幕底 6，伸进底部横杠）；布局表 2.0 登记
  const a = clock - snapFlash;
  // 新皮肤第 3 块：笔 = 图标按钮（面板色、圆角 9、描边 2.5、纸影 3；按下沉 2）；刚拍完那 0.4 秒按钮底换纸底色（「记下了」）。笔身金正面、笔尖墨线、笔帽黄铜，外面一圈墨线
  // 新皮肤总复查：头目关转暗时笔也跟着暗（暗面板底、深墨硬影、笔的描边换面板色，规矩表第一节第 3 张表「墨线（图标）→ 面板色」）；盖着演示板、进化时照旧浅色（那时 DK 已经关了，上面那层是浅的）
  const dk = lastDK && mode !== 'show', Rk = PAL.roles(dk);
  const sh = D.btn(ctx, x, y, w, h, 'icon', { pressed: downBtn === 'snap', sel: a < 0.4, id: 'snap', dark: dk });
  ctx.save(); ctx.translate(x + w / 2 + sh.dx, y + h / 2 + sh.dy); ctx.rotate(-0.7); ctx.lineJoin = 'round';
  const body = () => { ctx.beginPath(); ctx.moveTo(-3.5, -14); ctx.lineTo(3.5, -14); ctx.lineTo(3.5, 6); ctx.lineTo(0, 12); ctx.lineTo(-3.5, 6); ctx.closePath(); };
  body(); ctx.fillStyle = PAL.TONES.jin.face; ctx.fill();
  ctx.fillStyle = PAL.brass.base; ctx.fillRect(-3.5, -14, 7, 5);
  ctx.fillStyle = PAL.A.ink; ctx.beginPath(); ctx.moveTo(-1.6, 9.2); ctx.lineTo(1.6, 9.2); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill();
  body(); ctx.strokeStyle = Rk.text; ctx.lineWidth = D.LW.unit; ctx.stroke(); ctx.restore();
  if (snapCount) { ctx.fillStyle = dk ? PAL.A.brass : PAL.A.ink; ctx.beginPath(); ctx.arc(x + w - 4, y + 4, 8, 0, Math.PI * 2); ctx.fill(); text(String(snapCount), x + w - 4, y + 5, 11, PAL.A.panel); } // 新皮肤第 3 块：墨色小圆牌 + 面板色数字（试玩工具）
  if (a < 0.5) { ctx.fillStyle = PAL.a(PAL.A.white, (0.5 - a)); ctx.fillRect(0, 0, W, H); } // 拍照一闪
  buttons.push({ id: 'snap', x, y, w, h, fn: snapNow, label: '记一下' });
}
// 一只点屏幕的手（图形引导用）：指尖在 (x, y)，tap 0–1 = 按下去的程度
function drawHand(x, y, tap, alpha) { REEL.drawHand(ctx, x, y, tap || 0, alpha === undefined ? 1 : alpha, 1); } // 段 6 第 7 步：全游戏一只手指（壁画里、真盘面上、宠物园、关牌同一个画法）

function drawOver() {
  return drawPetOver(); // 0.9.25 只剩宠物关
}
function drawAd() { // 段 6（第 113 条「无字无倒计时」）：小电视 + 外面一圈黄铜环转满（占位 3 秒），不出数字
  buttons = buttons.filter((b) => b.id === 'snap'); // 段 7：看广告那 3 秒底下的按钮都点不到（暗层几乎不透，看不见的按钮不许点）
  { const RV = PAL.roles(false); ctx.fillStyle = PAL.a(RV.veil, RV.adVeilAlpha); ctx.fillRect(0, 0, W, H); D.rec('adVeil', 0, 0, W, H, { col: RV.veil, a: RV.adVeilAlpha }); } // 段 7：暗层 = 纸底 94%（新皮肤收尾块是六成，结算板透出来太多），底下只隐约看得到盘
  const k = Math.max(0, Math.min(1, 1 - (ad.until - clock) / C.adSec)), cx = W / 2, cy = H / 2, r = Math.min(W, H) * 0.16;
  ctx.lineWidth = 8; ctx.strokeStyle = PAL.greyDim; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = PAL.brass.lit; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
  drawIcon('tv', cx, cy, r * 1.1, COL.text); D.rec('adTv', cx - r, cy - r, r * 2, r * 2, { k: Math.round(k * 100) / 100 });
}

// ---------- 旅程地图（照 Woodoku：一条弯路，关卡是圆圈，两关之间夹一张小图） ----------
// ---------- 章页（0.8，照 ../九宫消_关卡页专属关与UI对照_20261124.md 第二节；学《小丑牌》「全部亮出来、只有当前那个能点」） ----------
// 一章一页：9 个普通关摆成 3×3（左到右、上到下），下面一张头目大卡，再下面「先练谁」和「开打」。
// Cc 11-24：「一次显示几关……提前看到这一页里一共有几关、最后一关的 Boss 是什么、有什么技能，以及需要哪个宠物特殊出战」
const MON_KEY = { m: 'ink', A: 'shell', B: 'shell', C: 'shell', J: 'jump', E: 'eat', G: 'moss', T: 'bomb', S: 'split', N: 'sticky' };
const MON_INTRO = { ink: 'monster', shell: 'shell', jump: 'jumper', eat: 'eat', color: 'color', moss: 'moss', bomb: 'bomb', split: 'split', sticky: 'sticky' };
// 这一关出场的墨怪（每种一个，给关卡格画小脸）
function levelMons(st) {
  const out = [], seen = new Set();
  st.board.join('').split('').forEach((ch) => {
    let m = null;
    if (MON_KEY[ch]) m = { t: MON_KEY[ch], hp: ch === 'A' ? 1 : ch === 'B' ? 2 : ch === 'C' ? 3 : 0, cd: 9, tgt: null, col: -1 };
    else if (ch >= '0' && ch <= '6') m = { t: 'color', col: +ch, hp: 0, cd: 0, tgt: null };
    if (!m || seen.has(m.t)) return;
    seen.add(m.t); out.push(m);
  });
  return out;
}
const lvWant = (i) => (i < 4 ? 1 : i < 8 ? 2 : i < 12 ? 3 : i < 16 ? 4 : i < 22 ? 5 : i < 26 ? 6 : 7); // 打到第 i 关，宠物几级最顺（和测量脚本一个估法）
// ---------- 段 5 第 9 步：章页（细设计三-5，R-080、R-081、R-084、R-085；R-005 换验法）----------
// 左上角胶囊那一行：回主菜单、设置并排。内容顶居中：五行轮（占位，金土木火水五个小块；打到的那一章大一号亮着，打过的亮，没到的灰；点亮着的块换到那一章，正式的段 6 做）。
// 九个关卡格上下拉满（一格最高是宽的 1.15 倍，多出来的上下平分）；头目格一整行；贴底一条宠物园入口（画自己有的宠物，丹够升级时亮边一明一暗、宠物头上浮一颗丹）。
// 点能打的格子：它自己飞到中间变成关牌（和预告条同一套），点牌外面飞回这一格。大 ▶、预览卡、先练谁、头目格上的爪子和星、顶上 10 个进度点、翻章的小箭头都拿掉。
// 格子上：打过的 = 关号 + 最好那次亮过的丹槽（难关叠 2、头目叠 3）+ 今天重打还给丹的小丹；正在打的 = 关号 + 这一关任务的那样东西、抬高 4、亮边一明一暗；还没到的 = 关号、整格变灰、点了没反应（测试员模式下不灰、能点）。
// 没打过的关不画丹槽，所以难关在打之前和普通关长得一样（R-017，Cc 11-30 定 A）
let chapView = null, chapSel = null; // 正在看哪一章（离开章页就清掉）；chapSel 段 5 起不用了（留着给老代码清）
let chapSlide = null; // 换章：九格整片横着滑走、新的滑进来 { from, to, t }
let mapDrawnAt = -9; // 0.9.27：上一次画章页的时刻（隔了一会儿才又画 = 刚进章页）
let mapSeen = null, mapAnim = null; // 进章页时刚过了新的一关：那一格的丹槽一个个亮、下一格从灰变亮抬起来（只演一次）{ cell, next, t }
// 段 6 第 11 步（R-099，细设计第四节第 11 步第 3 条）：章页顶上的五行轮——一个圆的五瓣铜轮（和播放器、最后一关头目那里是同一个轮），顺时针金、土、木、火、水，第 n 瓣 = 第 n 章。
// 打完的章那一瓣亮（它的五行亮色）；正在打的那一章那一瓣黄铜亮边一明一暗；没到的灰；正在看的那一章那一瓣外面一道奶白细弧。轮子下面一道远山的剪影线（它在远处的山顶上）。
// 点某一瓣 = 换到那一章（按钮名 wheel0–wheel4 不变，可点范围是那一瓣往外延到 48）；点轮心 = 重看正在看的这一章的章末壁画（打完了才有，按钮名 wheelCore）。
// 章末壁画演完、回到章页的那一次：光从屏幕上边飞进来 420 → 撞上轮子，轮子缩一下再弹回 220 → 那一瓣从灰变成它的五行亮色 300，一声 wheelLit。只演一次（save.wheelQ 记着，演了就擦）
let wheelFx = null; // { ch, t }
const chCleared = (n) => save.petStage >= (n + 1) * 10 && (n + 1) * 10 <= PLV.length;
function drawWheel(ch, curCh, lastCh, done) {
  const rW = LY.rect('map.wheel'), u = LY.u(), R = Math.min(36 * u, rW.h / 2 - 2, rW.w / 2), cx = rW.x + rW.w / 2, cy = rW.y + R + 2;
  if (save.wheelQ !== undefined && save.wheelQ !== null && mode === 'map' && !TEACH.active) { wheelFx = { ch: save.wheelQ | 0, t: clock }; save.seen['W' + ((save.wheelQ | 0) + 1)] = (save.seen['W' + ((save.wheelQ | 0) + 1)] || 0) + 1; delete save.wheelQ; persist(); }
  const TW = TIMING.reel, fa = wheelFx ? (clock - wheelFx.t) * 1000 : -1, tHit = TW.wheelFly, tEnd = TW.wheelFly + Math.max(TW.wheelHit, TW.wheelOn);
  if (wheelFx && fa > tEnd + 200) wheelFx = null;
  // 远山的剪影线
  ctx.fillStyle = PAL.A.paperShade; ctx.beginPath(); ctx.moveTo(rW.x - 20 * u, rW.y + rW.h); // 新皮肤第 3 块：远山 = 纸影色实心（原来墨线半透明，叠出色板以外的色） [[-0.62, 0.62], [-0.38, 0.4], [-0.18, 0.52], [0, 0.28], [0.2, 0.5], [0.4, 0.36], [0.62, 0.6]].forEach(([dx, dy]) => ctx.lineTo(cx + dx * rW.w, cy + R * 0.2 + dy * R)); ctx.lineTo(rW.x + rW.w + 20 * u, rW.y + rW.h); ctx.closePath(); ctx.fill();
  const petals = [0, 1, 2, 3, 4].map((n) => (chCleared(n) ? 1 : 0));
  let sq = 1;
  if (wheelFx) { const n = wheelFx.ch; petals[n] = fa < tHit ? 0 : Math.min(1, (fa - tHit) / TW.wheelOn); if (fa >= tHit && fa < tHit + TW.wheelHit) sq = 1 - 0.12 * Math.sin(((fa - tHit) / TW.wheelHit) * Math.PI); if (fa >= tHit && !wheelFx.lit) { wheelFx.lit = true; P.sound(SOUND_OF.wheelLit, 0.6); haptic('light'); } }
  const ang = (n) => -Math.PI / 2 + (n + 0.5) * (Math.PI * 2 / 5);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(sq, sq); ctx.translate(-cx, -cy);
  REEL.wheel(ctx, cx, cy, R, 0, petals, 0, 0, ch);
  { const a = ang(ch); ctx.strokeStyle = COL.ink; ctx.lineWidth = D.LW.tape; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, R + 4 * u, a - Math.PI / 5 + 0.08, a + Math.PI / 5 - 0.08); ctx.stroke(); ctx.lineCap = 'butt'; } // 正在看的那一章：那一瓣外面一道墨线细弧（新皮肤第 3 块定稿）
  if (!done) { const a = ang(curCh), J = PAL.TONES.jin; ctx.strokeStyle = PAL.mix(J.face, J.hi, breathe()); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.74, a - Math.PI / 5 + 0.22, a + Math.PI / 5 - 0.22); ctx.stroke(); ctx.lineCap = 'butt'; D.rec('litBar', cx - R, cy - R, R * 2, R * 2, { wheel: curCh }); } // 正在打的那一章：那一瓣里一道金高光一明一暗（新皮肤第 3 块：原来的黄铜亮边）
  ctx.restore();
  D.rec('wheel', cx - R, cy - R, R * 2, R * 2, { petals: petals.map((v) => Math.round(v * 100) / 100), lit: petals.filter((v) => v >= 1).length, view: ch, cur: done ? -1 : curCh, fx: wheelFx ? Math.round(fa) : -1 });
  [0, 1, 2, 3, 4].forEach((n) => { const reach = n <= lastCh && (n <= curCh || save.tester); D.rec('brief', cx + Math.cos(ang(n)) * R * 0.62 - 6, cy + Math.sin(ang(n)) * R * 0.62 - 6, 12, 12, { kind: 'wheel', n, on: n === ch ? 1 : 0, reach: reach ? 1 : 0, lit: petals[n] >= 1 ? 1 : 0 });
    if (reach && n !== ch) { const hx = cx + Math.cos(ang(n)) * R * 0.95, hy = cy + Math.sin(ang(n)) * R * 0.95, hs = Math.max(44, R); buttons.push({ id: 'wheel' + n, x: hx - hs / 2, y: hy - hs / 2, w: hs, h: hs, fn: () => { chapSlide = { from: ch, to: n, t: clock }; chapView = n; P.sound('tap', 0.4); } }); } });
  // 光从屏幕上边飞进来，撞上那一瓣
  if (wheelFx && fa < tHit) { const k = fa / tHit, a = ang(wheelFx.ch), tx = cx + Math.cos(a) * R * 0.6, ty = cy + Math.sin(a) * R * 0.6, x = lerp(cx, tx, k), y = lerp(-10, ty, k * k), tn = PAL.TONES[['jin', 'tu', 'mu', 'huo', 'shui'][wheelFx.ch]]; ctx.fillStyle = PAL.a(tn.lit, 0.3); ctx.beginPath(); ctx.arc(x, y, 12 * u, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = tn.lit; ctx.beginPath(); ctx.arc(x, y, 5 * u, 0, Math.PI * 2); ctx.fill(); D.rec('wheelSpark', x - 6, y - 6, 12, 12, { k: Math.round(k * 100) / 100 }); }
  // 轮心：重看这一章的章末壁画（打完了才有）
  if (chCleared(ch) && STORY_CLEAR[ch]) { const hs = Math.max(36, R * 0.8); buttons.push({ id: 'wheelCore', x: cx - hs / 2, y: cy - hs / 2, w: hs, h: hs, fn: () => { P.sound('tap', 0.4); showClip(STORY_CLEAR[ch], { owned: storyOwned() }, {}); } }); }
}
// 新皮肤第 3 块：还没到 / 锁着的关卡格 = 平贴在纸上的一块空位：纸底色、格线色描边 2.5、不画硬影（和能点的格「面板色 + 墨线 + 墨色硬影」一眼分开；
// 不用不行灰整块铺：章页没到的格占大半屏，灰块铺满纸色就不到六成——规矩表第十一节第 2 项）。返回 { dx, dy } 和 D.btn 一样
function lockedCard(x, y, w, h) { D.slab(ctx, x, y, w, h, 12, { face: PAL.A.paper, line: PAL.A.gridLine, lw: D.LW.panel, off: 0 }); D.rec('btn', x, y, w, h, { kind: 'locked', lw: D.LW.panel, off: 0, pressed: 0, dis: 1, lit: 0, sel: 0, id: 'locked' }); return { dx: 0, dy: 0 }; }
// R-207（全量设计第 270 条）：第二章打完以后，章页第二章那一页的头目格后面多一个锁着的、画着树林剪影的格子（第三章是木）。灰着、点了没反应
function forestCell(x, y, w, h) {
  const u = LY.u();
  lockedCard(x, y, w, h); // 新皮肤第 3 块：锁着的格 = 平贴在纸上的空位
  ctx.save(); ctx.globalAlpha *= 0.55; ctx.beginPath(); rr(x + 1.5, y + 1.5, w - 3, h - 3, 11); ctx.clip(); REEL.forest(ctx, x + w / 2, y + h * 0.62, Math.max(w, h) * 1.05, 0.45); ctx.restore();
  // 12-01 画面验收第 14 条：一眼看得出「下一章、锁着」——灰虚线框 + 正中一把小锁（只用图形，不加字）
  ctx.save(); ctx.strokeStyle = TH.faint; ctx.lineWidth = 1.5; ctx.setLineDash([5 * u, 4 * u]); rr(x + 4, y + 4, w - 8, h - 8, 8); ctx.stroke(); ctx.setLineDash([]);
  const lr = Math.min(w, h) * 0.16, lx = x + w / 2, ly = y + h * 0.42; ctx.lineWidth = Math.max(2, lr * 0.28); ctx.beginPath(); ctx.arc(lx, ly - lr * 0.25, lr * 0.55, Math.PI, 0); ctx.lineTo(lx + lr * 0.55, ly + lr * 0.1); ctx.moveTo(lx - lr * 0.55, ly - lr * 0.25); ctx.lineTo(lx - lr * 0.55, ly + lr * 0.1); ctx.stroke();
  ctx.fillStyle = TH.faint; rr(lx - lr * 0.85, ly + lr * 0.05, lr * 1.7, lr * 1.25, lr * 0.25); ctx.fill(); ctx.fillStyle = PAL.A.paper; ctx.beginPath(); ctx.arc(lx, ly + lr * 0.6, lr * 0.18, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  D.rec('forestCell', x, y, w, h, { locked: 1 });
}
let o06 = null; // 章页「重打拿丹」那只手指：{ 哪一格, 什么时候 }
// ---------- 0.9.27 留人小东西（全量设计第 275 条，台账 R-212）----------
// ① 第二天打开那一下：隔天第一次进章页（或第二天从后台切回来），这一章「今天又能拿丹」的关卡格上，右上角的小丹一颗颗亮回来（每颗隔 80 毫秒，一声比一声高），亮完出战的宠物在宠物园入口上跳两下。
//    存档 save.danShow = 上次演亮丹是哪天（年月日拼成的数，和丹账的 danDay 同一种）。老存档、新存档没有这一项：当成今天、不补演；手机日期往回调：不演、也不改这一项（调回来那天不会再演一遍）。
//    局外教学 O06（手指点亮着丹的关）等这段演完才出，不叠。
let danFx = null, danPend = true; // danFx = { t, ch, list 这一章要亮的关, rang 哪颗响过, hopAt, hopRang, end }；danPend = 刚进章页、还没查今天演没演
const danBusy = () => !!(danFx && clock < danFx.end);
function danCheck(ch) {
  if (!danPend || mode !== 'map' || TEACH.active || mapAnim || wheelFx || chapSlide) return;
  danPend = false;
  const td = today();
  if (!(save.danShow > 0)) { save.danShow = td; persist(); return; } // 老存档：当成今天
  if (!(td > save.danShow)) return; // 同一天第二次、日期往回调：不演
  save.danShow = td; persist();
  const R = TIMING.retain, list = [];
  for (let n = 0; n < 10; n++) { const i = ch * 10 + n; if (i < PLV.length && i < save.petStage && EC.replayOpen(save, i, td, PLV[i])) list.push(i); }
  if (!list.length) return;
  const t0 = clock + R.danWait / 1000, hopAt = t0 + ((list.length - 1) * R.danStep + R.danPop) / 1000;
  danFx = { t: t0, ch, list, rang: {}, hopAt, hopRang: false, end: hopAt + (save.petOrder.length ? R.hop / 1000 : 0) + 0.1 };
}
// ② 章页上下一只宠物的黑剪影：第 5、10、13、17 关的格子右下角站着那一关送的宠物的黑影（登记在布局表 map.sil，量在那一格里）；打过那关，它蹦两下往右走出格子、淡掉（900 毫秒）
const SIL_AT = [4, 9, 12, 16];
let silAway = {}; // { 关: 开始走的时刻 }
function cellSil(i, x, y, w, h) {
  const pet = SIL_AT.indexOf(i) >= 0 && PLV[i] && PLV[i].gift; if (!pet) return;
  const a0 = silAway[i], aw = a0 === undefined ? -1 : (clock - a0) / (TIMING.retain.silAway / 1000);
  if (aw >= 1) return;
  if (aw < 0 && (i < save.petStage || ownedOf(pet))) return; // 打过了 / 已经有这只：不站
  const boss = i % 10 === 9; LY.setFrame(boss ? 'silBoss' : 'silCell', { x, y, w, h }); // 头目格那只单独一行（布局表里跟着头目格走）
  const r = LY.rect(boss ? 'map.silBoss' : 'map.sil'), s = Math.min(r.w, r.h), u = LY.u();
  let dx = 0, dy = Math.sin(clock * 2.2 + i) * 1.2 * u, al = 1;
  if (aw >= 0) { const e = Math.max(0, aw); dx = Math.pow(e, 1.4) * (x + w - r.x + 2); dy = -Math.abs(Math.sin(e * Math.PI * 3)) * s * 0.16; al = 1 - Math.max(0, (e - 0.55) / 0.45); if (!silAway['_s' + i]) { silAway['_s' + i] = true; P.sound(SOUND_OF.petCall, 0.3); } }
  const cx = r.x + r.w / 2 + dx, cy = r.y + r.h / 2 + dy;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y - 8 * u, w, h + 8 * u); ctx.clip(); ctx.globalAlpha *= al;
  const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, s * 0.62); gr.addColorStop(0, PAL.a(PAL.BASE.cream, 0.22)); gr.addColorStop(1, PAL.a(PAL.BASE.cream, 0)); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, s * 0.62, 0, Math.PI * 2); ctx.fill(); // 一圈淡淡的光：黑影才看得见
  ART.drawPet(ctx, pet, cx, cy, s, 'sil');
  ctx.restore();
  D.rec('sil', r.x, r.y, r.w, r.h, { i, pet, away: aw >= 0 ? Math.round(aw * 100) / 100 : -1 });
}
// 出战的宠物跳两下（亮丹演完那一刻），给宠物园入口那一排用：→ 跳到哪 0–1，不在跳 = -1
function danHopK(id) { if (!danFx || id !== save.activePet || clock < danFx.hopAt) return -1; const k = (clock - danFx.hopAt) / (TIMING.retain.hop / 1000); if (k >= 1) return -1; if (!danFx.hopRang) { danFx.hopRang = true; P.sound(SOUND_OF.petCall, 0.45); haptic('light'); } return k; }
function chapterCell(i, x, y, w, h, ctxInfo) {
  const st = PLV[i], { cur, done } = ctxInfo, u = LY.u();
  const passed = i < save.petStage, isCur = i === cur && !done, open = passed || isCur || save.tester, boss = i % 10 === 9;
  const ma = mapAnim && mapAnim.next === i ? Math.min(1, (clock - mapAnim.t - 0.27) / (TIMING.cellUnlock / 1000)) : 1; // 刚解锁的下一格：从灰变亮、抬起来
  if (isCur) y -= 4 * Math.max(0, ma); // 正在打的这一关抬高一截
  const press = downBtn === 'cell' + i && open;
  // 新皮肤第 3 块：关卡格 = 一块能按的小卡（面板色、圆角 12、描边 2.5、墨线硬影 4；按下沉 3）。没到 = 平贴在纸上的空位（纸底色、格线色描边、不画硬影，见 lockedCard）；
  // 正在打的 = 抬高一截 + 左上一道金高光条一明一暗（原来的黄铜亮边）；头目格描边加粗到 3（主按钮那一档），一眼和普通格分开
  const ink = isCur && ma < 1 ? 0.42 + 0.58 * Math.max(0, ma) : 1;
  ctx.save(); ctx.globalAlpha *= ink;
  const sh = open ? D.btn(ctx, x, y, w, h, 'small', { pressed: press, id: 'cell' + i }) : lockedCard(x, y, w, h);
  if (isCur) D.litBar(ctx, x + sh.dx, y + sh.dy, w, h, breathe(), { x0: 34 * u, h: Math.min(10, h * 0.09), top: 9 * u }); // 让开左上角的关号
  if (boss && open) { ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.mainBtn; rr(x + sh.dx, y + sh.dy, w, h, 12); ctx.stroke(); }
  ctx.translate(sh.dx, sh.dy);
  // 没到的格里那张头目脸 / 黑影不再压半透明（叠出来的是色板以外的颜色）：格子本身平贴、关号灰线，已经看得出「还没到」
  levelNum(String(i + 1), x + 10 * u, y + 14 * u, Math.round(18 * u), open ? COL.text : TH.faint); // 新皮肤第 4 块：关号 18 号最粗（规矩表第六节字号阶梯，375 / 412 屏乘段 5 的倍数）
  const inner = { x: x + w * 0.5, y: y + h * (boss ? 0.5 : 0.46) };
  if (boss) { // 头目格：头目的大脸（没打到这一章时是黑影）
    const reached = Math.floor(cur / 10) >= Math.floor(i / 10) || done || save.tester, r = Math.min(h * 0.34, 30 * u);
    if (reached) bossFace(st.bossKind || 'spit', x + w * 0.5, y + h * 0.5 + r * 0.1, r); else monSil(x + w * 0.5, y + h * 0.5 + r * 0.1, r);
  } else if (isCur) { // 正在打的：这一关任务的那样东西（一张墨怪脸 / 一块方块）
    const info = LVI.levelInfo(st), r = Math.min(w, h) * 0.2;
    if (info.task.key === 'lines') D.tile(ctx, 'b' + (PAL.chapter(Math.floor(i / 10)).elem || 0), inner.x - r, inner.y - r, r * 2, 'lit'); else monFace('ink', inner.x, inner.y, r);
  }
  if (passed) { // 最好那次亮过的丹槽（下面一排 3 个，难关叠 2、头目叠 3）
    const bst = (save.slots && save.slots[i] && save.slots[i].s) || 0, per = slotPer(st), sr = Math.min(7 * u, w * 0.06), sg = sr * 2.6, sy = y + h - sr - 8 * u;
    D.rec('cellDan', x, sy - sr, w, sr * 2, { i, per, best: bst, fly: true });
    for (let n = 0; n < 3; n++) { const lit = n < bst && (!mapAnim || mapAnim.cell !== i || clock - mapAnim.t > n * TIMING.danGap / 1000); danSlot(x + w / 2 + (n - 1) * sg, sy, sr, per, lit); }
    if (EC.replayOpen(save, i, today(), st)) { const dk = danFx ? danFx.list.indexOf(i) : -1, da = dk < 0 ? 1 : (clock - danFx.t - dk * TIMING.retain.danStep / 1000) / (TIMING.retain.danPop / 1000), ox = x + w - 12 * u, oy = y + 13 * u; // 0.9.27：第二天亮丹这一格还没轮到 = 先不画，轮到了弹出来、响一声（一颗比一颗高）
      if (dk >= 0 && da > 0 && !danFx.rang[dk]) { danFx.rang[dk] = true; P.sound(SOUND_OF.danIn + Math.min(10, dk + 1), 0.5); haptic('light'); }
      if (da > 0 && da < 1) { ctx.save(); ctx.globalAlpha *= 1 - da; ctx.strokeStyle = PAL.brass.lit; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ox, oy, 6 * u * (1 + da * 1.6), 0, Math.PI * 2); ctx.stroke(); ctx.restore(); } // 亮的那一下外面一圈光散开
      if (da > 0) danOrb(ox, oy, 6 * u * (0.9 + breathe() * 0.15) * (da >= 1 ? 1 : Math.max(0.05, easeOutBack(da))));
      D.rec('replayOrb', ox - 6 * u, oy - 6 * u, 12 * u, 12 * u, { i, on: da >= 1 ? 1 : da > 0 ? 0.5 : 0 });
      if (!lesOk('O06') && open && mode === 'map' && !TEACH.active && !danBusy()) { if (!o06) o06 = { i, t: clock }; if (o06.i === i && clock - o06.t < 1.2) { const ph = (clock - o06.t) / 1.2, tap = ph < 0.17 ? 0 : ph < 0.4 ? Math.sin(((ph - 0.17) / 0.23) * Math.PI) : 0; drawHand(x + w * 0.55, y + h * 0.6, tap); if (!o06.shown) { o06.shown = true; teachShow('O06'); } } } } // 段 6（O06）：重打拿丹，手指点那一格一下 // 今天重打还给丹：右上角一颗小丹慢慢亮
  }
  ctx.restore();
  cellSil(i, x, y, w, h); // 0.9.27：下一只宠物的黑剪影（不跟着「还没到」变灰，站在格子外面那一层）
  D.rec('cell', x, y, w, h, { i, open: open ? 1 : 0, fly: true });
  if (open) buttons.push({ id: 'cell' + i, x, y, w, h, fn: () => { if (i < save.petStage && o06) lessonOk('O06'); openCard(i, { x, y, w, h }, 'map'); } }); // 点哪格开哪关的关牌（R-005）
}
function drawChapter() {
  const cur = Math.min(save.petStage, PLV.length - 1), done = save.petStage >= PLV.length;
  const lastCh = Math.floor((PLV.length - 1) / 10), curCh = done ? lastCh : Math.floor(cur / 10);
  if (chapView === null) chapView = curCh;
  const ch = chapView, lo = ch * 10, u = LY.u();
  CH = PAL.chapter(ch); // 段 4：章页跟着翻到的那一章换染色（第 244 条④）
  drawBg();
  if (mapSeen === null) mapSeen = save.petStage;
  if (clock - mapDrawnAt > 0.25) danPend = true; // 0.9.27：刚进章页（上一帧不在章页）：查一下今天演没演亮丹
  mapDrawnAt = clock;
  if (save.petStage > mapSeen) { SIL_AT.forEach((i) => { if (i >= mapSeen && i < save.petStage && silAway[i] === undefined) silAway[i] = clock; }); mapAnim = { cell: save.petStage - 1, next: save.petStage, t: clock }; mapSeen = save.petStage; } // 0.9.27：刚打过有剪影的那关，剪影走掉
  if (mapAnim && clock - mapAnim.t > 1.2) mapAnim = null;
  sysButton('home', LY.rect('map.home'), 'home', () => { mode = 'home'; });
  sysButton('settings', LY.rect('map.settings'), 'gear', () => { settingsFrom = 'map'; mode = 'settings'; });
  drawWheel(ch, curCh, lastCh, done);
  danCheck(ch); // 0.9.27：第二天第一次进章页 → 亮丹（等换章、刚过关、轮上亮瓣、壁画都完了才查）
  if (danFx && clock > danFx.end + 0.5) danFx = null;
  // 九个关卡格（换章时整片横着滑）
  const rG = LY.rect('map.grid'), gap = 8 * u, cw = (rG.w - gap * 2) / 3, chh = Math.min((rG.h - gap * 2) / 3, cw * 1.15), gh = chh * 3 + gap * 2, gy0 = rG.y + (rG.h - gh) / 2;
  const sa = chapSlide ? Math.min(1, (clock - chapSlide.t) / (TIMING.chapSlide / 1000)) : 1, dir = chapSlide && chapSlide.to > chapSlide.from ? 1 : -1, sx = (1 - (1 - Math.pow(1 - sa, 2))) * dir * rG.w * 0.6;
  if (sa >= 1) chapSlide = null;
  const info = { cur, done, ch };
  ctx.save(); if (sx) { ctx.beginPath(); ctx.rect(rG.x - 4, rG.y - 8, rG.w + 8, rG.h + 16); ctx.clip(); ctx.translate(sx, 0); ctx.globalAlpha *= sa; }
  for (let n = 0; n < 9; n++) { const i = lo + n; if (i < PLV.length) chapterCell(i, rG.x + (n % 3) * (cw + gap), gy0 + Math.floor(n / 3) * (chh + gap), cw, chh, info); }
  // 头目格：一整行
  const rB = LY.rect('map.boss'), fw = (ch === lastCh && done) ? cw : 0; if (PLV[lo + 9]) chapterCell(lo + 9, rB.x, rB.y, rB.w - (fw ? fw + gap : 0), rB.h, info); if (fw) forestCell(rB.x + rB.w - fw, rB.y, fw, rB.h);
  ctx.restore();
  // 宠物园入口：画自己有的宠物排一排；丹够升级时亮边一明一暗、宠物头上浮一颗丹（还没有宠物时不出）
  if (save.petOrder.length) {
    const rP = LY.rect('map.garden'), can = canLevelAny();
    const shG = button('chGarden', rP.x, rP.y, rP.w, rP.h, '', { kind: 'sub', hot: can, fn: () => openCamp() }); // 新皮肤第 3 块：丹够升级 = 左上金高光条一明一暗（原来的黄铜亮边）
    ctx.save(); ctx.translate(shG.dx, shG.dy);
    const ids = save.petOrder, ps = Math.min(rP.h * 0.72, (rP.w - 20) / Math.max(1, ids.length)), x0 = rP.x + rP.w / 2 - (ps * (ids.length - 1)) / 2;
    ids.forEach((id, n) => { const px = x0 + n * ps, py = rP.y + rP.h / 2 + 2, hk = danHopK(id); if (hk >= 0) { ART.drawPet(ctx, id, px, py, ps * 0.92 * 1.12, 'hop2', hk); D.rec('pet', px - ps * 0.46, py - ps * 0.46, ps * 0.92, ps * 0.92, { id, hop: Math.round(hk * 100) / 100 }); } else petIcon(id, px, py, ps * 0.92, 0, 0); /* 0.9.27：亮丹演完，出战的那只跳两下 */ if (can && (save.dan >= danToLevel(id) || canEvolveNow(id))) danOrb(px + ps * 0.3, py - ps * 0.32 + Math.sin(clock * 3 + n) * 2, 5 * u); });
    ctx.restore();
  }
}

const rushGlow = (i) => PAL.chapter(Math.floor((i === undefined ? petIdx : i) / 10)).glow;
function rushPhase() { const b = P.bgm.beat ? P.bgm.beat() : null; return b === null ? (clock * 2.4) % 1 : b; } // 跟着音乐的拍子；没音乐就照冲锋关的速度自己打拍
function rushCardBeat() {
  if (mode !== 'start' || !startCard || !PLV[startCard.i] || !PLV[startCard.i].rush) return null;
  const ph = rushPhase(), pulse = Math.pow(1 - ph, 3), amp = 4.5 * pulse;
  return { x: Math.sin(clock * 61) * amp, y: Math.cos(clock * 53) * amp * 0.7, pulse };
}
// 0.9.22 冲锋关打的时候：整个画面跟着同一个鼓点缓缓地一闪一闪（Cc 11-27：「整个屏幕也在缓缓地跟着节奏一起闪……跟外面的那个闪动节奏是一样的，跟着音乐走」）
function rushPlayPulse() { if (mode !== 'play' || !g || !g.rush || g.over) return 0; return Math.pow(1 - rushPhase(), 2.2); }
// 新皮肤收尾块（全量设计第 289 条，Claude 定）：鼓点光 = 实心光框，不再整屏盖半透明的光色（规矩表第七节「不许用半透明的大片颜色」）。颜色 = 这一章的高光色（规矩表第一节）。
// 关里：盘框里面那圈留白（墨线框内沿到格子之间 5.25）里，一圈高光色从框往里长，1.5（拍子之间）→ 5.25（正打在拍子上）；不盖顶栏、托盘。整个界面跟着鼓点抖照旧（第 174 条）
function rushBoardFrame(p) {
  const w2 = 1.5 + 3.75 * Math.max(0, Math.min(1, p)), o = 5.25 - w2 / 2, gc = rushGlow();
  ctx.save(); ctx.strokeStyle = gc; ctx.lineWidth = w2; D.rrp(ctx, L.bx - o, L.by - o, L.board + o * 2, L.board + o * 2, Math.max(0, 7.25 - w2 / 2)); ctx.stroke(); ctx.restore();
  D.rec('rushFrame', L.bx - 5.25, L.by - 5.25, L.board + 10.5, L.board + 10.5, { w2: Math.round(w2 * 100) / 100, p: Math.round(p * 100) / 100, col: gc });
}
// 关牌：牌外面一圈高光色实心框 + 外沿墨线 2，2（拍子之间）→ 8（正打在拍子上）；画在牌底下、跟着牌一起抖
function rushCardFrame(R, rb, i) {
  const w2 = 2 + 6 * Math.max(0, Math.min(1, rb.pulse)), gc = rushGlow(i), o = 1.75 + w2 / 2;
  ctx.save(); ctx.lineJoin = 'round'; D.rrp(ctx, R.x - o - w2 / 2 - 1, R.y - o - w2 / 2 - 1, R.w + (o + w2 / 2 + 1) * 2, R.h + (o + w2 / 2 + 1) * 2, 18 + o + w2 / 2 + 1); ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.fx; ctx.stroke();
  D.rrp(ctx, R.x - o, R.y - o, R.w + o * 2, R.h + o * 2, 18 + o); ctx.strokeStyle = gc; ctx.lineWidth = w2; ctx.stroke(); ctx.restore();
  D.rec('rushFrame', R.x - o - w2, R.y - o - w2, R.w + (o + w2) * 2, R.h + (o + w2) * 2, { w2: Math.round(w2 * 100) / 100, p: Math.round(rb.pulse * 100) / 100, col: gc, sh: Math.round(Math.hypot(rb.x, rb.y) * 100) / 100 });
}
// 新皮肤收尾块：整屏闪一下 = 屏幕四边一圈面板色实心宽边 + 内沿墨线 2，宽 bw（原来整屏盖半透明奶白）。用在：过关、头目落地、宠物出手、重新开始按满（flash，宽 = 亮度 × 40，跟着原来的亮度一起退）；三排以上闪两下（bigFlash，宽 24）
function edgeFlash(bw, what) {
  if (!(bw >= 1)) return;
  ctx.save(); ctx.fillStyle = PAL.A.panel; ctx.fillRect(0, 0, W, bw); ctx.fillRect(0, H - bw, W, bw); ctx.fillRect(0, 0, bw, H); ctx.fillRect(W - bw, 0, bw, H);
  ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.fx; ctx.strokeRect(bw + 1, bw + 1, W - bw * 2 - 2, H - bw * 2 - 2); ctx.restore();
  D.rec(what, 0, 0, W, H, { bw });
}
// ---------- 段 5 第 4 步：进关卡片 = 关牌（细设计三-2，R-079、R-080、R-084）----------
// 一块牌三行 + 牌下面一个 ▶：一、任务（一个大计数器，和关里顶栏右边那个长得一样）；二、会出现的怪和障碍（一拨一组、组和组之间空一截，
// 后面跟这关盘上的金属、土堆；没见过的怪画黑影；头目关一张大头目脸；冲锋关一根短倒计时条）；三、宠物几选一（带对的那只慢慢发亮，它打得开的那种障碍同一拍一起亮）。
// 不放关号、以前拿过几颗丹、奖励、难关的角、头目小头像、香、字（第 172、179、244 条）。宠物园的预告条 = 这块牌的前两行（同一套排法，小一号）
const OPENS = { tongque: 'metal', baozhu: 'dirt' }; // 谁打得开哪种障碍（带对的发光用；规则在 petgame.bestPetFor）
const monSeen = (t) => t === 'ink' || !!(save.seen && save.seen[t === 'moss' ? 'M04' : t === 'sticky' ? 'M05' : '']) || !!save.introSeen[MON_INTRO[t]]; // 段 6：看过它的壁画才画脸
// 第二行怎么排：给框和脸的半径，排出每张脸、每块障碍的位置（不画）。wrap：一行放不下时障碍换到第二排
function briefLayout(info, box, rad) {
  const items = [], gapIn = rad * 2.2, gapG = rad * 1.4, tile = rad * 2, gapT = rad * 2.4;
  let row = [], x = 0;
  const push = (it, w) => { it.x = x + w / 2; it.w = w; row.push(it); x += w; };
  if (info.rush) push({ kind: 'rushbar' }, rad * 9);
  else if (info.boss) push({ kind: 'boss', t: info.boss, r: rad * 2.2 }, rad * 4.6);
  else info.waves.forEach((wv, gi) => {
    if (gi) x += gapG;
    const n = wv.reduce((a, e) => a + e.n, 0);
    if (n > 8) { wv.forEach((e) => push({ kind: 'count', t: e.t, n: e.n, g: gi }, rad * 4.8)); return; } // 同一拨超过 8 只：改成小计数器
    wv.forEach((e) => { for (let k = 0; k < e.n; k++) push({ kind: monSeen(e.t) ? 'mon' : 'sil', t: e.t, g: gi, r: rad }, gapIn); });
  });
  const obs = [];
  ['metal', 'dirt'].forEach((kd) => { const n = info.obstacles[kd]; if (!n) return; if (n > 8) obs.push({ kind: 'obsCount', t: kd, n, w: rad * 4.8 }); else for (let k = 0; k < n; k++) obs.push({ kind: kd, w: gapT, s: tile }); });
  const obsW = obs.reduce((a, o) => a + o.w, 0) + (obs.length && row.length ? gapG : 0);
  const rows = [row];
  if (x + obsW > box.w && row.length && obs.length) { rows.push([]); x = 0; } else if (obs.length && row.length) x += gapG;
  obs.forEach((o) => { o.x = x + o.w / 2; rows[rows.length - 1].push(o); x += o.w; });
  const lineH = box.h / rows.length;
  rows.forEach((r, ri) => { const w0 = r.length ? r[r.length - 1].x + r[r.length - 1].w / 2 : 0, ox = box.x + (box.w - w0) / 2; r.forEach((it) => { it.x += ox; it.y = box.y + lineH * (ri + 0.5); items.push(it); }); });
  return { items, rows: rows.length };
}
const briefTall = (info, w, rad) => briefLayout(info, { x: 0, y: 0, w, h: 10 }, rad).rows > 1;
// 画第二行的一样东西；glow：这一拍带对的宠物发亮（它打得开的障碍一起亮）；pop 0–1 冒出来
function briefItem(it, glow, pop) {
  const p = pop === undefined ? 1 : pop; if (p <= 0) return;
  ctx.save(); if (p < 1) { ctx.translate(it.x, it.y); const k = 0.4 + 0.6 * p + Math.sin(p * Math.PI) * 0.25; ctx.scale(k, k); ctx.translate(-it.x, -it.y); ctx.globalAlpha *= Math.min(1, p * 1.5); }
  if (it.kind === 'mon') monFace(MON_KIND[it.t] ? it.t : 'ink', it.x, it.y + it.r * 0.1, it.r);
  else if (it.kind === 'sil') monSil(it.x, it.y + it.r * 0.1, it.r);
  else if (it.kind === 'boss') bossFace(it.t, it.x, it.y + it.r * 0.12, it.r);
  else if (it.kind === 'metal' || it.kind === 'dirt') { D.tile(ctx, it.kind, it.x - it.s / 2, it.y - it.s / 2, it.s, glow ? 'lit' : ''); if (glow) { ctx.globalAlpha *= glow; ctx.strokeStyle = PAL.brass.lit; ctx.lineWidth = 2.5; rr(it.x - it.s / 2 - 3, it.y - it.s / 2 - 3, it.s + 6, it.s + 6, 5); ctx.stroke(); } D.rec('brief', it.x - it.s / 2, it.y - it.s / 2, it.s, it.s, { kind: it.kind, glow: glow ? 1 : 0 }); }
  else if (it.kind === 'count' || it.kind === 'obsCount') { const id = 'bc_' + it.t, h = it.w / 2.25; miniCounter(id, it.x - it.w / 2, it.y - h / 2, h, it.kind === 'count' ? 'monster' : 'lines', it.n); }
  else if (it.kind === 'rushbar') { const bw = it.w * 0.9, bh = Math.max(6, it.w * 0.07), bx = it.x - bw / 2, by = it.y - bh / 2; ctx.fillStyle = PAL.pit; rr(bx - 2, by - 2, bw + 4, bh + 4, bh); ctx.fill(); ctx.fillStyle = PAL.brass.lit; rr(bx, by, bw * 0.78, bh, bh / 2); ctx.fill(); ctx.fillStyle = PAL.BASE.cream; ctx.beginPath(); ctx.arc(bx + bw * 0.78, by + bh / 2, bh * 0.9 + Math.sin(clock * 20) * 1.2, 0, Math.PI * 2); ctx.fill(); D.rec('brief', bx, by, bw, bh, { kind: 'rushbar' }); }
  ctx.restore();
}
// 带对的那只发亮的那一拍（1.2 秒一轮，第 17 行「可以点」的一明一暗同一个钟）
const breathe = (ph) => 0.5 + 0.5 * Math.sin(((clock + (ph || 0)) / (TIMING.breathe / 1000)) * Math.PI * 2);
// 「可以点」一明一暗的亮边（段 4 / 段 5 表第 17 行）。新画法是「按钮上那道高光一明一暗」（规矩表第五节，draw.js 的 hiPulse），要等第 3 块按钮有了高光条才换得过去；
// 新皮肤第 1 块先临时用黄铜本色（原来的黄铜亮 #E0AE5A 在浅纸底上几乎看不见），第 3 块收
let cardSel = null; // 黄铜框滑过去：{ id, fromX, t }
// 段 5 第 7 步（细设计三-4 动画一）：点预告条 / 章页的关卡格，它自己飞到中间变成关牌——0–60 按下去缩一下，60–420 框一边挪一边变大（先快后慢、到位略过头再回来），
// 后面的页面暗下来，条上的任务计数器、那几张脸各自从条上的位置飞到牌上的位置一路变大（是同一样东西在变，不是换了一张）；250–420 第三行宠物淡出来；420–560 ▶ 从牌下面弹出来。
// 点牌外面：照原路飞回去变回预告条 / 格子（260 毫秒），回到原来那一页，什么都不扣。没有出发点的（再试一次、请帮手、第 1 关打完直接出第 2 关）从下面升上来
const easeOutBack = (k) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
const lerp = (a, b, e) => a + (b - a) * e;
function cardAnim(c) {
  const age = clock - c.t;
  if (c.closing !== undefined) { const k = Math.min(1, (clock - c.closing) / (TIMING.cardBack / 1000)), e = 1 - k * k * (3 - 2 * k); return { k: 1 - k, e, dim: e, row3: Math.max(0, e * 2 - 1), go: 0, done: k >= 1 }; }
  if (!c.from) { const k = Math.min(1, age / (TIMING.cardRise / 1000)), e = 1 - Math.pow(1 - k, 3); return { k, e: 1, rise: (1 - e) * 30, alpha: e, dim: e, row3: e, go: Math.max(0, Math.min(1, (age - TIMING.cardRise / 1000) / (TIMING.cardSettle / 1000) + 1)) }; }
  const press = TIMING.press / 1000, fly = TIMING.cardFly / 1000, k = Math.max(0, Math.min(1, (age - press) / fly));
  return { k, e: k <= 0 ? 0 : easeOutBack(k), dim: k, press: age < press ? 1 - 0.04 * Math.sin((age / press) * Math.PI) : 1, row3: Math.max(0, Math.min(1, (age - press - 0.19) / 0.17)), go: Math.max(0, Math.min(1, (age - press - fly) / (TIMING.cardSettle / 1000))) };
}
function drawStartCard() {
  const c = startCard, st = PLV[c.i], info = LVI.levelInfo(st), u = LY.u(), A = cardAnim(c);
  if (A.done) { const back = c.back || 'map'; startCard = null; mode = back; cardFlewBack = true; T.rec('b', 'cardClose'); return; }
  const tall = briefTall(info, LY.peek('card.mons').w, 10 * u), nopet = !save.petOrder.length && !(g.team[0]);
  const P0 = LY.rect('card.panel', tall ? 'tall' : nopet ? 'nopet' : null);
  const F0 = c.from || P0, e = A.e, R = { x: lerp(F0.x, P0.x, e), y: lerp(F0.y, P0.y, e) + (A.rise || 0), w: lerp(F0.w, P0.w, e), h: lerp(F0.h, P0.h, e) };
  if (A.press && A.press < 1) { const cx = R.x + R.w / 2, cy = R.y + R.h / 2; R.x = cx - (R.w * A.press) / 2; R.y = cy - (R.h * A.press) / 2; R.w *= A.press; R.h *= A.press; }
  D.rec('cardFly', R.x, R.y, R.w, R.h, { k: Math.round(A.k * 1000) / 1000, fly: true });
  const scr0 = LY.frame('screen');
  { const RV = PAL.roles(false); ctx.fillStyle = PAL.a(RV.veil, RV.veilAlpha * A.dim); ctx.fillRect(scr0.x, scr0.y, scr0.w, scr0.h); } // 新皮肤第 3 块：浮起来的卡后面盖一层纸底色六成（规矩表第五节第 2 条；原来墨线 78%）
  D.rec('layer', P0.x, P0.y, P0.w, P0.h, { name: 'card' }); // 画图记录：从这里起是关牌（底下的关里画面不算）
  { const rb = rushCardBeat(); if (rb) rushCardFrame(R, rb, c.i); } // 新皮肤收尾块：冲锋关关牌外面一圈实心光框跟着鼓点变粗变细（跟着牌一起抖；原来整屏盖半透明光色）
  ctx.save(); ctx.globalAlpha = A.alpha === undefined ? 1 : A.alpha;
  panel(R.x, R.y, R.w, R.h);
  { const k = R.w / P0.w, tch = PAL.chapter(Math.floor(c.i / 10)); D.tape(ctx, R.x + R.w / 2, R.y, 60 * u * k, 26 * u * k, 0, tch.tape); D.rec('tape', R.x + R.w / 2 - 30 * u * k, R.y - 13 * u * k, 60 * u * k, 26 * u * k, { col: tch.tape }); } // 新皮肤第 1 块：关牌上沿中间一条章节色胶带（规矩表第八节第 2 条、第五节第 3 条）
  // 一、任务：从条上 / 格子里的位置飞过来一路变大
  const rT = LY.rect('card.task'), th = Math.min(rT.h, 44 * u), tw = th * 2.25, dT = { x: rT.x + rT.w / 2 - tw / 2, y: rT.y + rT.h / 2 - th / 2, h: th };
  const sT = c.fromLay ? c.fromLay.task : { x: F0.x + F0.w / 2 - th * 0.6, y: F0.y + F0.h / 2 - th * 0.27, h: th * 0.55 };
  D.counter.reset('card_task', info.task.n); D.counter.draw(ctx, 'card_task', lerp(sT.x, dT.x, e), lerp(sT.y, dT.y, e) + (A.rise || 0), lerp(sT.h, dT.h, e), counterIcon(info.task.key, info.boss));
  // 二、会出现的怪和障碍：一拨一组；飞的时候每张脸从条上的位置飞过去，飞完以后（没有出发点的）从左到右一个个冒出来（各隔 40 毫秒）
  const rM = LY.rect('card.mons', tall ? 'tall' : null), lay = briefLayout(info, rM, 10 * u);
  const best = bestOwnedFor(st), opens = best ? OPENS[baseOf(best)] : null, gl = breathe();
  const sItems = c.fromLay ? c.fromLay.items : null, age = clock - c.t;
  lay.items.forEach((it, n) => {
    const src = sItems && sItems[n] ? sItems[n] : { x: F0.x + F0.w / 2, y: F0.y + F0.h / 2 }, sc = sItems && sItems[n] ? 0.8 : 0.3;
    const k = c.from ? lerp(sc, 1, e) : 1, it2 = Object.assign({}, it, { x: lerp(src.x, it.x, e), y: lerp(src.y, it.y, e) + (A.rise || 0), r: it.r ? it.r * k : it.r, s: it.s ? it.s * k : it.s, w: it.w * k });
    briefItem(it2, opens && it.kind === opens && save.petOrder.length > 1 ? gl : 0, c.from ? 1 : (age - 0.2 - n * TIMING.monPop / 1000) / 0.18);
    const im = it.kind === 'mon' || it.kind === 'count' ? (it.t === 'moss' ? 'M04' : it.t === 'sticky' ? 'M05' : st.crawl ? 'M03' : 'M02') : it.kind === 'boss' ? (it.t === 'mud' ? 'M07' : 'M06') : it.kind === 'metal' || (it.kind === 'obsCount' && it.t === 'metal') ? 'M08' : it.kind === 'dirt' || (it.kind === 'obsCount' && it.t === 'dirt') ? 'M09' : it.kind === 'rushbar' ? 'M10' : null; // 段 6：点第二行的脸、障碍 → 它的壁画（黑影不响应，不提前剧透）
    if (im && (A.k >= 1 || !c.from) && c.closing === undefined) { const hw = Math.max(22, it.w / 2); buttons.push({ id: 'cardItem_' + n, x: it.x - hw, y: it.y - 22, w: hw * 2, h: 44, fn: () => tapShow(im) }); }
  });
  // 段 6（O05）：第一次有「带对的发光」：一条亮线从那样障碍滑到打得开它的那只，放两遍（各 600 毫秒）
  const o05 = best && opens && save.petOrder.length > 1 && !lesOk('O05') && A.k >= 1 && c.closing === undefined; if (o05 && !c.o05) { c.o05 = clock; teachShow('O05'); } if (o05 && clock - c.o05 > 1.2 + 0.4) lessonOk('O05');
  // 三、宠物几选一（飞的后半段才淡出来）
  const rP = LY.rect('card.pets'), pid = g.team[0] && g.team[0].id, ids = save.petOrder.length ? save.petOrder : pid ? [pid] : [];
  if (ids.length && A.row3 > 0) {
    ctx.save(); ctx.globalAlpha *= A.row3; ctx.translate(0, (A.rise || 0) + (1 - A.row3) * 10);
    const cw = Math.min(70 * u, rP.w / ids.length), x0 = rP.x + rP.w / 2 - (cw * (ids.length - 1)) / 2, cy = rP.y + rP.h * 0.42, multi = ids.length > 1;
    const xs = {}; ids.forEach((id, n) => { xs[id] = x0 + n * cw; });
    const showSel = save.pets[pid] ? pid : ownedOf(pid);
    if (multi && showSel && xs[showSel] !== undefined) { // 黄铜框（滑过去 160 毫秒）
      if (!cardSel || cardSel.id !== showSel) cardSel = { id: showSel, fromX: cardSel && xs[cardSel.id] !== undefined ? xs[cardSel.id] : xs[showSel], t: clock };
      const k = Math.min(1, (clock - cardSel.t) / (TIMING.petSlide / 1000)), ee = 1 - Math.pow(1 - k, 3), fx = cardSel.fromX + (xs[showSel] - cardSel.fromX) * ee;
      ctx.fillStyle = PAL.A.paper; rr(fx - cw / 2 + 3, rP.y + 4, cw - 6, rP.h - 8, 12); ctx.fill(); ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.panel; rr(fx - cw / 2 + 3, rP.y + 4, cw - 6, rP.h - 8, 12); ctx.stroke(); // 新皮肤第 3 块：选中 = 纸底色 + 墨线框（色表「纸底：按下去、选中的面板」）
    }
    ids.forEach((id) => {
      const x = xs[id], on = id === showSel || !multi, sel = petFx.pop[id] ? Math.max(0, 0.3 - (clock - petFx.pop[id])) / 0.3 : 0;
      if (c.o05 && id === best && clock - c.o05 < 1.2) { const it0 = lay.items.find((q) => q.kind === opens), k = ((clock - c.o05) % 0.6) / 0.6; if (it0) { const sx = it0.x, sy = it0.y + (A.rise || 0); ctx.save(); ctx.strokeStyle = PAL.a(PAL.brass.lit, 0.85); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (x - sx) * k, sy + (cy - sy) * k); ctx.stroke(); ctx.restore(); D.rec('o05Line', sx, sy, x - sx, cy - sy, { k: Math.round(k * 100) / 100 }); } }
      if (multi && id === best) { ctx.save(); ctx.strokeStyle = PAL.A.brassLit; ctx.lineWidth = D.LW.mainBtn; ctx.beginPath(); ctx.arc(x, cy, 25 * u + gl * 4, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); /* 新皮肤第 4 块：实线黄铜亮圈一胀一缩（原来半透明的一团光，叠出色板以外的色） */ D.rec('glow', x - 26, cy - 26, 52, 52, { id, phase: Math.round(gl * 100) / 100 }); }
      petIcon(id, x, cy, (on ? 44 : 38) * u, 0, sel);
      if (!on) { ctx.save(); ctx.beginPath(); ctx.arc(x, cy, 23 * u, 0, Math.PI * 2); ctx.clip(); ctx.fillStyle = PAL.A.panel; for (let yy = Math.round(cy - 24 * u); yy < cy + 24 * u; yy += 3) ctx.fillRect(x - 24 * u, yy, 48 * u, 1.5); ctx.restore(); D.rec('petVeil', x - 23 * u, cy - 23 * u, 46 * u, 46 * u, { id }); } // 新皮肤第 4 块：没选中的宠物 = 盖一层面板色细横纹（一半盖住，像褪了色；原来压六成透明，叠出色板以外的色）
      lvPips(x, cy + 30 * u, (save.pets[id] || g.team[0] || { lv: 1 }).lv, 30 * u);
      // 段 3 规则 2 第 ⑤ 步（占位画法，正式的段 6）：教换宠物——一圈金光 + 一个小三角指着该点的那块圆牌：先指新来的，点了再指回原来那只
      const tch = save.switchTeach; if (tch && !tch.step && pid === tch.id) { tch.step = 1; tch.from = ids.find((x2) => x2 !== pid); } // 新来的已经在出战：直接指回原来那只
      const tgt = tch && (tch.step ? tch.from : tch.id);
      if (tgt === id) { const ph = ((clock * 1000) % (TIMING.reel.handIn + TIMING.reel.handPress + TIMING.reel.handLift + TIMING.reel.handTapRest)) / 1000, tap = ph < 0.2 ? 0 : ph < 0.48 ? Math.sin(((ph - 0.2) / 0.28) * Math.PI) : 0; drawHand(x, cy + 6 * u, tap); if (!tch.shown) { tch.shown = true; teachShow(save.petOrder.length <= 2 ? 'L07' : 'O04'); } } // 段 6：教换宠物 = 手指点那只（第 6 关 L07；以后每来一只新的 O04）
      if (multi && (A.k >= 1 || !c.from) && c.closing === undefined) buttons.push({ id: 'cardPet_' + id, x: x - cw / 2 + 1, y: rP.y, w: cw - 2, h: rP.h, fn: () => { if (c.o05) lessonOk('O05'); if (id === pid) { petK(save.pets[id] ? id : ownedOf(id) || id, (save.pets[id] || g.team[0] || {}).lv); return; } teachSwitchTap(id, pid); save.activePet = id; persist(); petFx.pop[id] = clock; P.sound('select', 0.6); haptic('light'); const keep = startCard; keepMusicOnce = true; newPetLevel(c.i); if (startCard) { startCard.t = keep.t; startCard.next = keep.next; startCard.from = keep.from; startCard.fromLay = keep.fromLay; startCard.back = keep.back; } } });
    });
    if (!multi && ids.length === 1 && (A.k >= 1 || !c.from) && c.closing === undefined) buttons.push({ id: 'cardPet_' + ids[0], x: xs[ids[0]] - cw / 2 + 1, y: rP.y, w: cw - 2, h: rP.h, fn: () => petK(save.pets[ids[0]] ? ids[0] : ownedOf(ids[0]) || ids[0], (save.pets[ids[0]] || g.team[0] || {}).lv) }); // 段 6：只有一只时点它也是看本事
    ctx.restore();
  }
  ctx.restore();
  // ▶：从牌下面弹出来
  const rG = LY.rect('card.go');
  if (A.go > 0 && c.closing === undefined) {
    const gs = A.go < 1 ? 0.6 + 0.4 * easeOutBack(A.go) : 1, gx = rG.x + rG.w / 2, gy = rG.y + rG.h / 2;
    ctx.save(); ctx.globalAlpha *= Math.min(1, A.go * 2); ctx.translate(gx, gy); ctx.scale(gs, gs); ctx.translate(-gx, -gy);
    button('startGo', rG.x, rG.y, rG.w, rG.h, '开打', { size: 20, fn: () => cardGo(c) });
    ctx.restore();
  }
}
// 点牌外面暗的地方：牌照原路飞回去（没有出发点的退到章页）。那一关没有开打，什么都不扣，打到一半的那一盘也还在
function closeCard() {
  const c = startCard; if (!c || c.closing !== undefined) return;
  c.closing = clock; P.sound(SOUND_OF.cardBack || 'tap', 0.4); haptic('light');
  if (!c.from) c.from = LY.peek('card.panel'), c.back = c.back || 'map';
}
// 点 ▶：开打。段 5（R-181）：打到一半的那一盘这时才删（开关牌、关掉关牌都不删）
function cardGo(c) {
  if (save.switchTeach) { delete save.switchTeach; lessonOk(save.petOrder.length <= 2 ? 'L07' : 'O04'); persist(); }
  clearRun();
  mode = c.next || 'play'; startCard = null; g.startMs = P.now(); g._playAt = clock; P.sound('select', 0.6);
  if (g._fresh && save.freshPet && save.freshPet[g._fresh]) { delete save.freshPet[g._fresh]; persist(); }
}
// 教换宠物（段 3 规则 2 第 ⑤ 步）：点了新来的 → 再指回原来那只；点回原来那只 → 教完。点「开打」也算教完
function teachSwitchTap(id, from) {
  const tch = save.switchTeach; if (!tch) return;
  if (!tch.step && id === tch.id && save.petOrder.length > 2) { delete save.switchTeach; lessonOk('O04'); return; }
  if (!tch.step && id === tch.id) { tch.step = 1; tch.from = from; tch.shown = false; } else if (tch.step && id === tch.from) { delete save.switchTeach; lessonOk(save.petOrder.length <= 2 ? 'L07' : 'O04'); }
}
// ---------- 画册 ----------

// ---------- 主菜单：临时主页（新皮肤第 5 块；《风格规矩表 1.0》第九节，全量设计第 261、279 条，台账 R-200）----------
// 纸底 + 九宫暗纹，左下、右上两片印刷网点；游戏名 = 代码画的字（面板色、墨线 5、墨线硬影 5，一字顺一字逆 3 度、相邻压 6，后面一道喷漆青横刷）；
// 头像那只小墨怪放大当主角（墨黑身体、玫红角、奶白大眼黑眼珠、5 道滴墨其中 2 道墨滴色、脚下一摊墨、周围墨点、纸影硬影 10），身后一道喷漆粉；
// 开始按钮、版本号、设置、笔的位置和点的范围照旧（布局表 home.*）。不贴图、不用渐变。
// 小动作：每 3.2 秒眨一次眼（120 毫秒）；每 2 秒一滴墨往下落（400 毫秒）落进墨滩，墨滩鼓一下
const HOME5 = { blinkEvery: 3.2, blinkMs: 120, dropEvery: 2, dropMs: 400, bulgeMs: 220 };
// 5 道滴墨：[x（× 身体半径）, 长, 宽, 1 = 墨怪身体色]（规矩表：宽 10–16、长 24–70，2 道墨滴色）；会往下落墨的是短的那三道
const HOME_DRIPS = [[-0.64, 0.3, 0.12, 1], [-0.32, 0.62, 0.16, 0], [0.0, 0.42, 0.1, 1], [0.32, 0.7, 0.14, 0], [0.62, 0.24, 0.11, 1]], HOME_DROP_FROM = [0, 2, 4];
// 周围飞溅的墨点：[角度（度，0 = 右、顺时针）, 离身体边多远（× 半径）, 半径（规矩表 3–8）]
const HOME_SPLAT = [[200, 0.22, 5], [222, 0.46, 3], [246, 0.18, 7], [300, 0.3, 4], [326, 0.16, 6], [352, 0.4, 3], [18, 0.2, 8], [40, 0.5, 4], [150, 0.36, 4], [168, 0.14, 6]];
// 墨怪那一团摆在哪、多大：身体中心在内容区 46% 处、直径 = 屏宽 51%（390 屏 200）；连角带墨滩上下约 3.1 个半径，挤不下就缩，不压游戏名和开始按钮
function homeHeroGeo() {
  const B = LY.frame('body'), S = LY.frame('screen'), rT = LY.rect('home.title'), rP = LY.rect('home.play');
  const top = rT.y + rT.h + 10, bot = rP.y - 10;
  const r = Math.max(30, Math.min(S.w * 0.256, (bot - top) / 3.1));
  const cy = Math.max(top + 1.36 * r, Math.min(B.y + B.h * 0.46, bot - 1.74 * r));
  return { cx: S.x + S.w / 2, cy, r, u: r / 100 };
}
function homeDots(x0, y0, sx, sy) { // 一片印刷网点：越靠角越大（纸影色，规矩表第九节「底」）
  ctx.fillStyle = PAL.A.paperShade;
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9 - i; j++) {
    const rad = 2.6 - (i + j) * 0.24; if (rad < 0.8) continue;
    ctx.beginPath(); ctx.arc(x0 + sx * (8 + i * 10 + (j % 2) * 5), y0 + sy * (8 + j * 10), rad, 0, Math.PI * 2); ctx.fill();
  }
}
function homeSpray(cx, cy, len, wid, ang, col, drips) { // 一道喷漆：平涂、不描边、圆头，两头往下挂滴流
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.fillStyle = col; rr(-len / 2, -wid / 2, len, wid, wid / 2); ctx.fill(); ctx.restore();
  const ca = Math.cos(ang), sa = Math.sin(ang);
  drips.forEach(([t, dl, dw]) => { // t：沿着这道漆从中间往两头（-0.5…0.5），挂在下沿
    const px = cx + ca * len * t - sa * wid * 0.32, py = cy + sa * len * t + ca * wid * 0.32;
    ctx.fillStyle = col; rr(px - dw / 2, py - dw / 2, dw, dl + dw / 2, dw / 2); ctx.fill(); ctx.beginPath(); ctx.arc(px, py + dl, dw * 0.62, 0, Math.PI * 2); ctx.fill();
  });
  D.rec('homeSpray', cx - len / 2, cy - wid / 2, len, wid, { col, ang });
}
function homeTitle() { // 游戏名：代码画的字（规矩表第九节；第 182、261 条「一定有游戏名」）
  const rT = LY.rect('home.title'), s = '爆爆小妖', cx = rT.x + rT.w / 2, cy = rT.y + rT.h / 2;
  const cs = Math.round(Math.min(rT.h * 0.94, (rT.w + 18) / 4)), k = cs / 68, step = cs - 6, x0 = cx - step * 1.5;
  homeSpray(cx + 8 * k, cy + cs * 0.3, 230 * k, 34 * k, (-4 * Math.PI) / 180, PAL.A.sprayCyan, []); // 字后面一道喷漆青横刷（230 × 34，逆时针 4 度）；往下挪三成字高，从字的下半截露出来（正中间会被字整个盖住）
  D.rec('text', cx, cy, 0, cs, { s, mode });
  D.rec('homeTitle', rT.x, rT.y, rT.w, rT.h, { cs, lw: D.LW.title, off: 5, face: PAL.A.panel, line: PAL.A.ink });
  ctx.font = '900 ' + cs + 'px "PingFang SC", "Hiragino Sans GB", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = D.LW.title;
  for (let n = 0; n < 4; n++) { // 一个顺时针 3 度、一个逆时针 3 度；后一个字压前一个
    ctx.save(); ctx.translate(x0 + n * step, cy); ctx.rotate(((n % 2 ? -3 : 3) * Math.PI) / 180);
    ctx.fillStyle = PAL.A.ink; ctx.strokeStyle = PAL.A.ink; ctx.strokeText(s[n], 5, 5); ctx.fillText(s[n], 5, 5); // 墨线硬影往右下 5
    ctx.strokeText(s[n], 0, 0); ctx.fillStyle = PAL.A.panel; ctx.fillText(s[n], 0, 0);
    ctx.restore();
  }
  ctx.lineJoin = 'miter';
}
function homeHero() { // 主角大墨怪 + 身后喷漆粉 + 脚下墨滩 + 飞溅墨点 + 落墨
  const { cx, cy, r, u } = homeHeroGeo(), R = PAL.roles(false);
  homeSpray(cx - 0.95 * r, cy + 0.05 * r, 230 * u, 56 * u, (70 * Math.PI) / 180, PAL.A.sprayPink, [[-0.5, 26 * u, 9 * u], [0.5, 18 * u, 8 * u]]); // 一道喷漆粉：宽 56、长 230，左上斜到右下（离竖直 20 度），被墨怪压住一半（中心放在身体左边沿）
  const dt = clock % HOME5.dropEvery, land = HOME5.dropMs / 1000, bk = dt >= land && dt < land + HOME5.bulgeMs / 1000 ? Math.sin(((dt - land) / (HOME5.bulgeMs / 1000)) * Math.PI) : 0;
  const py = cy + 1.52 * r, pw = 110 * u * (1 + 0.06 * bk), ph = 18 * u * (1 + 0.18 * bk); // 脚下一摊墨（椭圆 220 × 36），落墨进来鼓一下
  ctx.fillStyle = R.monBody; ctx.beginPath(); ctx.ellipse(cx, py, pw, ph, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = R.line; ctx.lineWidth = D.LW.art; ctx.stroke();
  ctx.strokeStyle = R.monHorn; ctx.lineWidth = Math.max(1.5, 4 * u); ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(cx, py, pw * 0.8, ph * 0.55, 0, Math.PI * 1.08, Math.PI * 1.3); ctx.stroke(); ctx.lineCap = 'butt'; // 墨滩上一道玫红湿光
  ctx.fillStyle = R.monBody; HOME_SPLAT.forEach(([a, d, rad]) => { const t = (a * Math.PI) / 180; ctx.beginPath(); ctx.arc(cx + Math.cos(t) * r * (1 + d), cy + Math.sin(t) * r * (1 + d), rad * u, 0, Math.PI * 2); ctx.fill(); });
  const blink = clock % HOME5.blinkEvery < HOME5.blinkMs / 1000;
  ART.drawMon(ctx, 'ink', cx, cy, r, { blink, drips: HOME_DRIPS, off: D.OFF.homeMon, dark: false });
  if (dt < land) { // 一滴墨从一道短滴墨的末端落进墨滩（先慢后快）
    const [x, len, dw] = HOME_DRIPS[HOME_DROP_FROM[Math.floor(clock / HOME5.dropEvery) % HOME_DROP_FROM.length]], w = r * dw, y0 = cy + r * Math.sqrt(1 - x * x) - w * 0.9 + len * r + w * 0.6, p = (dt / land) * (dt / land);
    ctx.fillStyle = R.monBody; ctx.strokeStyle = R.line; ctx.lineWidth = D.LW.unit; ctx.beginPath(); ctx.ellipse(cx + x * r, y0 + (py - y0) * p, w * 0.42, w * 0.55, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  D.rec('homeMon', cx - r, cy - r, r * 2, r * 2, { r, blink, eye: R.monEye, pupil: R.monPupil, body: R.monBody, off: D.OFF.homeMon, drips: HOME_DRIPS.length, splat: HOME_SPLAT.length });
}
function drawHome() {
  CH = PAL.chapter(Math.floor(Math.min(save.petStage, PLV.length - 1) / 10)); // 段 4：主菜单、宠物园用打到的那一章的染色
  drawBg();
  const S = LY.frame('screen'), Bd = LY.frame('body'); homeDots(S.x, Bd.y + Bd.h, 1, -1); homeDots(S.x + S.w, S.y, -1, 1); // 左下、右上两片印刷网点；新皮肤总复查：左下那片从内容底往上长（原来从屏幕底，伸进底部横杠那一条）
  homeHero();
  // 段 5 第 10 步（细设计三-6，R-008）：左上角胶囊那一行放设置（主菜单没有回去）；游戏名在内容顶下面
  sysButton('homeSettings', LY.rect('home.settings'), 'gear', () => { settingsFrom = 'home'; mode = 'settings'; });
  homeTitle(); // 11-28 改名（Cc 定，小琦起的）；11-30 再改「爆爆小妖」（台账 R-193）；0.9.24 游戏名字一定留着（Cc：「主页上面得有游戏名字啊，大哥，那个文字你不能删啊」）
  drawHomeButtons();
}
// ▶：贴底往上 96、居中，主按钮高光一明一暗（新皮肤第 3 块）；有打到一半的一盘就接着打，没有就去章页（段 3 规则 11）。版本号贴内容底往上 8（不再伸进底部横杠）
function drawHomeButtons() {
  const rM = LY.rect('home.play'), cur = Math.min(save.petStage, PLV.length - 1);
  button('homePlay', rM.x, rM.y, rM.w, rM.h, save.petStage ? '继续 · ' + petLevelName(cur) : '开始', { size: 20, hot: true, fn: () => { const rr0 = P.load(RUN_KEY); if (rr0 && typeof rr0.idx === 'number' && resumeRun(rr0.idx)) return; chapView = null; chapSel = null; mode = 'map'; } });
  const rV = LY.rect('home.version');
  // 0.9.24 主页一定看得到版本号（Cc：「主页没有版本号，这不行啊」）。新皮肤第 5 块：12 号、墨线色（规矩表第九节）；text() 只有 11/13/… 五档、12 会被并成 11，所以这里自己写
  const vs = '试玩版 ' + VERSION, vx = rV.x + rV.w / 2, vy = rV.y + rV.h / 2;
  D.rec('text', vx, vy, 0, 12, { s: vs, mode });
  ctx.font = 'normal 12px "PingFang SC", "Hiragino Sans GB", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PAL.roles(false).text; ctx.fillText(vs, vx, vy);
}

// ---------- 设置：声音、振动、重新开始（Cc 11-24：「没有设置页，没法让我重新开始……退不回主菜单」） ----------
let settingsFrom = 'home';
let copyMsg = null; // 「复制试玩记录」之后的一句提示
// 试玩版（0.9.10，Cc 11-25：「只要玩完一关，就有位置可以点到这个复制记录。这样的话，我朋友测试完了之后才能把这个记录发给我」）：
// 结算页底下也放一个。正式上线把 PLAYTEST 改成 false，结算页的就不出了（设置里的留着）
let PLAYTEST = true; // 段 5：测试里 G.setPlaytest(false) 看正式版的样子（笔、试玩记录那一块都没有）
function copyPlayLog() {
  if (!PLAYTEST) return; // 段 7（R-201、R-202）：剪贴板是隐私接口，提审版（PLAYTEST = false）走不到这里；按钮也只在 if (PLAYTEST) 里画
  const n = (save.playLog || []).length;
  P.copyText(T.exportText({ ver: VERSION, log: save.playLog || [] }), (ok, why) => {
    copyMsg = { text: ok === true ? '已复制 ' + n + ' 局，粘到微信发回来' : ok === 'box' ? '在弹出的框里复制' : ok === 'modal' ? '弹窗里长按全选拷贝，一段段发回来' : '复制失败：' + String(why || '原因不明').slice(0, 24), t: clock, dur: ok === true ? 2.5 : 8 };
    if (ok !== true) logErr('copy', String(why || ok)); // 0.9.15：复制失败的原因记进试玩记录
  }, '试玩记录（' + n + ' 局）');
}
// 0.9.17（Cc 11-27：「一定要让我朋友可以把测试结果转发给我，不然的话我们就白测了」）：试玩记录画成一张黑白方格图，
// 点一下弹出微信的「发送给朋友」，选 Cc 发过去。Cc 存图 → tools/decode_log_image.py 解开。复制那个按钮留着当后路
const LI = require('./logimg.js');
// 0.9.19：微信不放行发图、复制（后台隐私指引没声明，见全量设计第 139 条），改成「截屏页」：记录铺满一屏黑白格子，截屏 → 下一页，截图发给 Cc。
// 只带新版第一章以后的记录（一般 1–2 页）。Cc 存图后 tools/decode_log_image.py 图1 图2 … 解开
let logPages = null; // { pages, i, cell, rows, from }
function sendPlayLog() {
  if (!PLAYTEST) return; // 段 7（R-201）：提审版没有这个按钮
  const topH = 64, botH = 96;
  const cell = Math.max(4, Math.floor((W * dpr - 24 * dpr) / (LI.PCOLS + 4)));
  const rows = Math.max(20, Math.floor(((H - topH - botH) * dpr) / cell) - 4);
  const pack = T.exportBytes({ ver: VERSION, log: (save.playLog || []).filter((r) => r && r.ver && r.ver >= '0.9.17') }, LI.pageCapacity(rows) * 40);
  if (!pack) { copyMsg = { text: '记录打不了包，改用复制文字', t: clock, dur: 6 }; logErr('logpages', 'pack'); return; }
  logPages = { pages: LI.splitPages(pack.bytes, rows), i: 0, cell, rows, from: mode, topH, kept: pack.kept };
  T.rec('b', 'logPages_' + logPages.pages.length);
  mode = 'logpages';
}
function drawLogPages() {
  const lp = logPages;
  if (!lp) { mode = 'settings'; return; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = PAL.BASE.cream; ctx.fillRect(0, 0, W * dpr, H * dpr);
  const pw = (LI.PCOLS + 4) * lp.cell, x0 = Math.round((W * dpr - pw) / 2), y0 = Math.round(lp.topH * dpr);
  LI.drawPage(ctx, lp.pages[lp.i], x0, y0, lp.cell, lp.rows);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = lp.pages.length;
  text('试玩记录 第 ' + (lp.i + 1) + ' / ' + n + ' 页', W / 2, 22, 17, PAL.BASE.line);
  text(n > 1 ? '截一张屏，再点「下一页」；几张截图一起发给 Cc' : '截一张屏，把截图发给 Cc', W / 2, 46, 13, PAL.panelOn, 'center', 'normal');
  const by = H - 80, bw = (W - 48) / 3;
  // 按钮画成浅灰（不能是深色宽条：解码工具靠「整行几乎全黑」找格子的黑框）
  const lb = (id, x, label, fn) => { ctx.fillStyle = downBtn === id ? PAL.BASE.cream : PAL.BASE.cream; rr(x, by, bw, 50, 12); ctx.fill(); text(label, x + bw / 2, by + 26, 16, PAL.pit); buttons.push({ id, x, y: by, w: bw, h: 50, fn, label }); };
  if (lp.i > 0) lb('lpPrev', 16, '上一页', () => { lp.i--; });
  if (lp.i < n - 1) lb('lpNext', 24 + bw, '下一页', () => { lp.i++; });
  lb('lpClose', 32 + bw * 2, '好了', () => { mode = lp.from || 'settings'; logPages = null; });
}
let resetHoldT = -9, resetDemo = null, resetTick = 0, toggleAt = {}; // 按住「重新开始」从什么时候起；截图用的「按到一半」；上一次响的「嗒」；开关上一次变的时刻
P.setMuted(!!save.muted); if (P.bgm.setMuted) P.bgm.setMuted(!!save.muted); // 段 4：设置里的静音也管背景乐文件
// ---------- 段 5 第 11 步：设置（细设计三-7，R-164、R-178；R-163 的准备）----------
// 回去在左上角胶囊那一行（和别的页一样）；声音、震动两个方按钮并排：开 = 黄铜亮，关 = 整个图标变灰（不画斜杠）；隐私指引一个带字的小按钮（微信要求能打开）；
// 重新开始按住 2 秒才生效：按钮外面一圈黄铜环转满才清空，没转满松手 = 不清；按着的时候按钮上方摆出要清掉的东西（你的宠物、丹袋、打到第几关的那一格），跟着环一点点变灰。
// 试玩版那一块贴底往上排（正式版整块没有，R-163）：测试员模式开关、把试玩记录发给 Cc、复制文字、最下面两行小字「编号 xxxxxx」（R-164，上传用的那个编号）和这台手机的屏幕、胶囊的数（真机核胶囊用）
function toggleBtn(id, r, icon, on, fn) {
  const t = toggleAt[id] !== undefined ? Math.min(1, (clock - toggleAt[id]) / (TIMING.toggle / 1000)) : 1, k = on ? t : 1 - t; // 在灰和亮之间变（150 毫秒）
  // 新皮肤第 3 块：开 = 金正面的格子 + 墨线图标；关 = 面板色 + 灰线图标（不画斜杠），两样之间 150 毫秒淡过去
  const sh = button(id, r.x, r.y, r.w, r.h, '', { kind: 'sub', fn: () => { toggleAt[id] = clock; fn(); } }), X = r.x + sh.dx, Y = r.y + sh.dy;
  ctx.save(); ctx.globalAlpha *= k; ctx.fillStyle = PAL.TONES.jin.face; rr(X + 4, Y + 4, r.w - 8, r.h - 8, 8); ctx.fill(); ctx.restore();
  drawIcon(icon, X + r.w / 2, Y + r.h / 2, Math.min(34, r.h * 0.6), on ? COL.text : COL.dim);
  D.rec('toggle', r.x, r.y, r.w, r.h, { id, on: on ? 1 : 0, icon });
}
function drawSettings() {
  drawBg();
  sysButton('setBack', LY.rect('set.back'), 'back', () => { mode = settingsFrom; });
  toggleBtn('setSound', LY.rect('set.sound'), 'sound', !save.muted, () => { save.muted = !save.muted; P.setMuted(save.muted); if (P.bgm.setMuted) P.bgm.setMuted(save.muted); persist(); });
  toggleBtn('setVibe', LY.rect('set.vibe'), 'vibe', !save.noVibrate, () => { save.noVibrate = !save.noVibrate; persist(); }); // 打开的那一下，按钮自己的 light 就会震
  const rPv = LY.rect('set.privacy');
  button('setPrivacy', rPv.x, rPv.y, rPv.w, rPv.h, '隐私指引', { kind: 'sub', size: 13, fn: () => P.openPrivacy() }); // 微信要求：用了隐私接口就要能打开隐私指引
  drawResetHold(LY.rect('set.reset'));
  if (PLAYTEST) {
    // 0.9.21 测试员模式（Cc 11-27：「在设置里开一个“测试员模式”，打开之后就可以手动选择想玩的关卡」）：章页所有关、所有章都能点、都能玩
    const rT = LY.rect('set.tester'), rS = LY.rect('set.send'), rC = LY.rect('set.copy'), rI = LY.rect('set.pid'), nLog = (save.playLog || []).length;
    const rR = LY.rect('set.reels'); button('setReels', rR.x, rR.y, rR.w, rR.h, '放映室', { size: 14, kind: 'sub', fn: () => openReels() }); // 段 6 第 2 步：放映室（全部动画排成目录，一段段点着看）
    button('setTester', rT.x, rT.y, rT.w, rT.h, '测试员模式：' + (save.tester ? '开（任选关卡）' : '关'), { size: 14, bg: save.tester ? COL.copper : COL.woodDark, fn: () => { save.tester = !save.tester; chapView = null; chapSel = null; persist(); } });
    button('setSendLog', rS.x, rS.y, rS.w, rS.h, copyMsg && clock - copyMsg.t < (copyMsg.dur || 2.5) ? copyMsg.text : '把试玩记录发给 Cc（' + nLog + ' 局）', { size: 16, kind: 'sub', hot: true, fn: sendPlayLog });
    button('setCopyLog', rC.x, rC.y, rC.w, rC.h, '复制文字', { kind: 'sub', size: 13, fn: copyPlayLog });
    textW('编号 ' + (UP.pid() || '——'), rI.x + rI.w / 2, rI.y + rI.h * 0.27, 11, COL.text, 'center', 'normal'); // 新皮肤第 3 块：要读的小字用墨线（第六节字色）
    textW(screenLine(), rI.x + rI.w / 2, rI.y + rI.h * 0.77, 11, COL.text, 'center', 'normal');
  }
}
// ---------- 段 6 第 2 步：放映室（细设计第四节第 2 步、附录 B）：全部动画排成目录，一段段点着放；能慢放、能一拍一拍走；「当成第一次」照锁 6 秒的规矩放 ----------
// 目录带字（编号 + 中文短名，测试员才看得到）；放映框里一个字都没有（T612 只查放映框）
const REEL_TABS = ['lesson', 'out', 'mural', 'skill', 'gain', 'scene', 'live', 'story'];
const REEL_TAB_NAME = { lesson: '局内', out: '局外', mural: '壁画', skill: '技能', gain: '升级', scene: '出场进化', live: '关里演出', story: '主线' };
const REELN = require('./reelnames.js');
const reelName = (e) => REELN.nameOf(e, PG); // 短名表在 reelnames.js（tools/reel_list.js 也要用；分镜表 reels.js 里不许有汉字，T606）
let REEL_CAT = null;
const reelCat = () => REEL_CAT || (REEL_CAT = REELS.catalog(PG));
const reelReady = (e) => (e.kind === 'live' ? !!e.live : e.kind === 'evo' ? true : !!(e.clip && CLIP[e.clip]));
let room = { tab: 'mural', sel: null, r: null, first: false, slow: false, scroll: 0, pet: 'tongque', lv: 2, step: false, ended: 0 };
let reelsFrom = 'settings';
function openReels() { reelsFrom = mode; mode = 'reels'; T.rec('b', 'reelRoom'); if (!room.sel) reelPick(reelCat().find((e) => e.group === room.tab)); }
function reelFrame() { return LY.rect('reels.stage'); }
const reelStacked = (e) => !!(e && e.kind === 'clip' && CLIP[e.clip] && CLIP[e.clip].sides);
function reelInner(e) { const F = reelFrame(); if (reelStacked(e)) { const w = Math.min(F.w - 24, 300 * LY.u()), h = Math.min(F.h - 16, w * 1.1); return { x: F.x + F.w / 2 - w / 2, y: F.y + F.h / 2 - h / 2, w, h }; } if (e && e.kind === 'clip') { const w = Math.min(F.w - 24, 288 * LY.u()), h = Math.min(F.h - 16, 340 * LY.u()); return { x: F.x + F.w / 2 - w / 2, y: F.y + F.h / 2 - h / 2, w, h }; } return reelScreen(); }
// 12-01 画面验收第 3、12、13 条：整屏的段（主线、出场、轮子、进化）在放映框里照手机屏的长宽比缩小放，不拉成放映框的样子（拉扁了三格壁画会互相压住、镜头推近会切掉东西）
function reelScreen() { const F = reelFrame(), h = Math.min(F.h - 16, (F.w - 16) * H / W), w = h * W / H; return { x: F.x + F.w / 2 - w / 2, y: F.y + F.h / 2 - h / 2, w, h }; }
function reelPick(e, quiet) {
  if (!e) return; room.sel = e.id; room.lastClock = clock; room.r = null; room.ended = 0; room.evo = null; room.then = null; room.step = false;
  if (e.group === 'skill' && e.params && e.params.pet) room.pet = e.params.pet; if (e.group === 'gain') { room.pet = e.pet; room.lv = e.lv; } // 12-01 画面验收第 7 条：上面那排宠物、等级小格跟着选中的段走
  T.rec('b', 'reelRoom_' + e.id);
  if (!reelReady(e)) return;
  if (e.kind === 'live') { if (!quiet) liveStart(e.live); return; }
  if (e.kind === 'evo') { reelEvo(e); return; }
  room.r = REEL.open(CLIP[e.clip], { params: e.params, frame: reelInner(e), rate: room.slow ? 0.5 : 1, layout: reelStacked(e) ? 'stack' : undefined });
}
function reelEvo(e) { const P0 = e.params.pet, from = e.lv >= 10 ? PG.PETS[P0].evo : P0, to = PG.PETS[from].evo; room.evo = { from, to, t: clock, then: e.then }; }
function reelEntry() { return reelCat().find((x) => x.id === room.sel) || null; }
function reelMove(d) { const list = reelCat().filter((x) => x.group === room.tab), i = list.findIndex((x) => x.id === room.sel); reelPick(list[(i + d + list.length) % list.length]); }
function drawReels() {
  drawBg();
  sysButton('reelBack', LY.rect('reels.back'), 'back', () => { room.r = null; room.evo = null; mode = reelsFrom === 'reels' ? 'settings' : reelsFrom; });
  const F = reelFrame(), e = reelEntry();
  flatPanel(F.x, F.y, F.w, F.h, 12); // 新皮肤第 3 块：放映框 = 不浮起来的面板（原来墨线七成五的暗框）
  D.rec('layer', F.x, F.y, F.w, F.h, { name: 'reelStage' }); // 画图记录：从这里起到「放映框完」是放映框里面（T612 只查这一段）
  ctx.save(); ctx.beginPath(); ctx.rect(F.x, F.y, F.w, F.h); ctx.clip();
  const dtms = room.lastClock === undefined ? 0 : Math.min(50, (clock - room.lastClock) * 1000); room.lastClock = clock;
  if (room.r) { if (!room.step) room.r.update(dtms); room.r.draw(ctx); if (room.r.done) { room.ended += dtms; if (!room.first && room.ended > 1200 && !room.step) { if (e && e.then && CLIP[e.then] && room.r.clip.id !== e.then) { room.r = REEL.open(CLIP[e.then], { params: { pet: e.pet || e.params.pet, lv: e.lv >= 10 ? 10 : 5 }, frame: reelInner({ kind: 'clip' }) }); room.ended = 0; } else { room.r.restart(); room.ended = 0; } } } }
  else if (room.evo) { const a = clock - room.evo.t, E = reelScreen(); ctx.save(); ctx.beginPath(); ctx.rect(E.x, E.y, E.w, E.h); ctx.clip(); ctx.translate(E.x, E.y); ctx.scale(E.w / W, E.h / H); drawEvoFrame(room.evo, a); ctx.restore(); if (a > EVO_LEN + 0.8 && room.evo.then && CLIP[room.evo.then]) { const th = room.evo.then, pet = PG.baseId(room.evo.to); room.evo = null; room.r = REEL.open(CLIP[th], { params: { pet, lv: th === 'K11' || ['K12', 'K13', 'K14', 'K15'].includes(th) ? 10 : 5 }, frame: reelInner({ kind: 'clip' }) }); } }
  else if (e && !reelReady(e)) { ctx.fillStyle = PAL.A.no; ctx.beginPath(); ctx.arc(F.x + F.w / 2, F.y + F.h / 2, 18, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  D.rec('layer', F.x, F.y, F.w, F.h, { name: 'reelStageEnd' });
  // 当成第一次：演完之前 ▶ 是灰的
  if (room.first && room.r) { const okR = { x: F.x + F.w / 2 - 36, y: F.y + F.h - 46, w: 72, h: 40 }, lit = room.r.done; D.btn(ctx, okR.x, okR.y, okR.w, okR.h, 'main', { off: !lit, lit: lit ? breathe() : undefined, id: 'reelOk' }); drawIcon('play', okR.x + okR.w / 2, okR.y + okR.h / 2, 24, D.inkOf(!lit)); }
  // 五个方按钮：上一段、重放、下一段、慢放、一拍一拍走
  const rc = LY.rect('reels.ctrl'), bw = rc.w / 5;
  [['reelPrev', 'prev', () => reelMove(-1)], ['reelAgain', 'retry', () => { if (room.r) { room.r.restart(); room.ended = 0; room.step = false; } else reelPick(reelEntry()); }], ['reelNext', 'next', () => reelMove(1)], ['reelSlow', 'slow', () => { room.slow = !room.slow; if (room.r) room.r.rate = room.slow ? 0.5 : 1; }], ['reelStep', 'step', () => { if (room.r) { room.step = true; room.r.held = false; room.r.stepBeat(); } }]].forEach(([id, ic, fn], n) => {
    const x = rc.x + n * bw + 4, on = (id === 'reelSlow' && room.slow) || (id === 'reelStep' && room.step);
    const shB = button(id, x, rc.y, bw - 8, rc.h, '', { kind: 'sub', sel: on, fn }); // 新皮肤第 3 块：开着的（慢放、一拍一拍）= 选中（纸底色）
    const cx = x + (bw - 8) / 2 + shB.dx, cy = rc.y + rc.h / 2 + shB.dy;
    if (ic === 'next') { ctx.save(); ctx.translate(cx, cy); ctx.scale(-1, 1); drawIcon('prev', 0, 0, 22, COL.text); ctx.restore(); } else if (ic === 'slow') { drawIcon('play', cx - 6, cy, 18, COL.text); drawIcon('play', cx + 8, cy, 12, COL.dim); } else if (ic === 'step') { drawIcon('play', cx - 3, cy, 18, COL.text); ctx.fillStyle = COL.text; ctx.fillRect(cx + 8, cy - 7, 3, 14); } else drawIcon(ic, cx, cy, 22, COL.text);
  });
  const rf = LY.rect('reels.first'), rg = LY.rect('reels.forget');
  button('reelFirst', rf.x, rf.y, rf.w, rf.h, '当成第一次：' + (room.first ? '开' : '关'), { kind: 'sub', sel: room.first, size: 13, fn: () => { room.first = !room.first; } });
  drawForgetHold(rg);
  // 8 个分组小签
  const rt = LY.rect('reels.tabs'), tw = rt.w / 8;
  REEL_TABS.forEach((tb, n) => { const on = room.tab === tb, x0 = rt.x + n * tw, shT = D.btn(ctx, x0 + 1, rt.y, tw - 5, rt.h - 3, 'small', { pressed: on, sel: on, id: 'reelTab' + n }), x = x0 + shT.dx - 1.5; { // 新皮肤第 3 块：分组小签 = 小按钮，选中的那个按下去、纸底色；x 只给字用（跟着按下去挪），点的范围照旧用 x0
 const nm = REEL_TAB_NAME[tb], tc = COL.text; if (nm.length > 2 && tw < 56) { textW(nm.slice(0, 2), x + tw / 2, rt.y + rt.h / 2 - 6.5, 11, tc); textW(nm.slice(2), x + tw / 2, rt.y + rt.h / 2 + 6.5, 11, tc); } else textW(nm, x + tw / 2, rt.y + rt.h / 2, 11, tc); } buttons.push({ id: 'reelTab' + n, x: x0, y: rt.y, w: tw, h: rt.h, fn: () => { room.tab = tb; room.scroll = 0; reelPick(reelCat().find((x2) => x2.group === tb), true); } }); }); // 12-01 画面验收第 2 条：四个字的签窄的时候折成两行，不挤出签
  // 技能、升级两组：选哪只、升到哪一级
  const rl = LY.rect('reels.list');
  if (room.tab === 'skill' || room.tab === 'gain') {
    const rp = LY.rect('reels.pick'), pw = rp.h + 2;
    REELS.PETS5.forEach((id, n) => { const x = rp.x + n * pw; if (room.pet === id) { ctx.fillStyle = PAL.A.paper; rr(x + 1, rp.y + 1, pw - 4, rp.h - 2, 6); ctx.fill(); ctx.strokeStyle = COL.ink; ctx.lineWidth = D.LW.icon; ctx.stroke(); } petIcon(id, x + pw / 2 - 1, rp.y + rp.h / 2, rp.h * 0.8, 0, 0); buttons.push({ id: 'reelPet_' + id, x, y: rp.y, w: pw, h: rp.h, fn: () => { room.pet = id; const want = room.tab === 'gain' ? 'G_' + id + '_' + room.lv : reelCat().find((x2) => x2.group === 'skill' && x2.params.pet === id).id; reelPick(reelCat().find((x2) => x2.id === want)); } }); });
    if (room.tab === 'gain') { const lx = rp.x + pw * 5 + 6, lw = (rp.x + rp.w - lx) / 9; for (let lv = 2; lv <= 10; lv++) { const x = lx + (lv - 2) * lw, on = room.lv === lv; ctx.fillStyle = on ? PAL.A.paper : PAL.A.panel; rr(x + 1, rp.y + 3, lw - 2, rp.h - 6, 5); ctx.fill(); ctx.strokeStyle = COL.ink; ctx.lineWidth = on ? D.LW.icon : 1; ctx.stroke(); textW(String(lv), x + lw / 2, rp.y + rp.h / 2, 11, COL.text); buttons.push({ id: 'reelLv_' + lv, x, y: rp.y, w: lw, h: rp.h, fn: () => { room.lv = lv; reelPick(reelCat().find((x2) => x2.id === 'G_' + room.pet + '_' + lv)); } }); } }
  }
  // 清单：一行一段（编号 + 短名 + 多长），上下划
  const list = reelCat().filter((x) => x.group === room.tab);
  if (room.tab === 'skill' || room.tab === 'gain') { const ph = LY.peek('reels.pick').h + 2; rl.y += ph; rl.h -= ph; }
  const cols = rl.w > 280 ? 2 : 1, cw = rl.w / cols, rowH = rl.h < 80 ? 22 : 26; // 12-01 画面验收第 6 条：375 宽也排两列（原来只排一列、看得见两三行），清单矮的时候一行再紧一点
  flatPanel(rl.x, rl.y, rl.w, rl.h, 8); // 新皮肤第 3 块：清单 = 不浮起来的面板（原来墨线四成五）
  room.scroll = Math.max(0, Math.min(Math.max(0, Math.ceil(list.length / cols) * rowH - rl.h), room.scroll));
  ctx.save(); ctx.beginPath(); ctx.rect(rl.x, rl.y, rl.w, rl.h); ctx.clip();
  list.forEach((it, n) => { const cx0 = rl.x + (n % cols) * cw, y = rl.y + Math.floor(n / cols) * rowH - room.scroll; if (y + rowH < rl.y || y > rl.y + rl.h) return; const on = it.id === room.sel, ready = reelReady(it); if (on) { ctx.fillStyle = PAL.A.paper; ctx.fillRect(cx0 + 3, y + 1, cw - 6, rowH - 2); ctx.fillStyle = COL.ink; ctx.fillRect(cx0 + 3, y + 4, 3, rowH - 8); } /* 选中的那一行：纸底色 + 左边一道墨线 */ const len = it.kind === 'clip' || it.kind === 'full' ? (CLIP[it.clip] ? CLIP[it.clip].len : 0) : it.kind === 'evo' ? EVO_LEN * 1000 : it.live ? it.live.len : 0; textW(it.id.replace(/_(tongque|huli|baozhu|modou|lvgui)/, '') + ' ' + reelName(it) + (len ? ' ' + (len / 1000).toFixed(1) + 's' : ''), cx0 + 8, y + rowH / 2, 11, ready ? COL.text : COL.dim, 'left', on ? 'bold' : 'normal'); if (y >= rl.y - 2 && y + rowH <= rl.y + rl.h + 2) buttons.push({ id: 'reelItem_' + it.id, x: cx0, y, w: cw, h: rowH, fn: () => reelPick(it) }); });
  ctx.restore();
  buttons.push({ id: 'reelList', x: rl.x, y: rl.y, w: 0, h: 0, fn: null }); // 清单的位置（划的时候用）
}
// 「全部当没看过」：按住 2 秒（和「重新开始」同一种按法）。只清「看过」的记录，进度、宠物、丹不动
let forgetHoldT = -9;
function drawForgetHold(r) {
  const held = downBtn === 'reelForget' ? Math.min(1, (clock - forgetHoldT) / (TIMING.resetHold / 1000)) : 0;
  if (held >= 1 && downBtn === 'reelForget') { downBtn = null; downTouch = null; save.seen = {}; save.taught = {}; persist(); T.rec('b', 'reelRoom_forget'); P.sound(SOUND_OF.holdDone, 0.6); haptic('heavy'); snapFlash = clock; }
  button('reelForget', r.x, r.y, r.w, r.h, '全部当没看过（按住）', { kind: 'sub', size: 11, fn: () => {} });
  if (held > 0) { ctx.strokeStyle = PAL.brass.base; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r.x + r.w - 14, r.y + r.h / 2, 9, -Math.PI / 2, -Math.PI / 2 + held * Math.PI * 2); ctx.stroke(); }
}
// ---------- 实景段：存档整份拷到一边，用一份临时存档摆一个写好的小局面，照脚本自己走几手；演完回放映室、存档原样放回（不写进手机）----------
function liveStart(L) {
  const keep = JSON.stringify(save), S = L.setup || {}, i = (S.level || 1) - 1;
  // free 的段：先给 12 秒的余量（壁画、开局先演），盘面空下来那一刻再照 len 定收场时间、排脚本（见 frame 里的 liveFree）
  live = { e: L, keep, end: clock + ((L.len || 4000) + (L.free ? 12000 : 0)) / 1000, back: mode, t0: L.free ? null : clock };
  const pet = S.pet || 'tongque', lv = S.lv || 3, owned = S.owned || (i >= 1 ? [pet] : []);
  const slots = typeof S.slots === 'number' ? Object.fromEntries(Array.from({ length: S.slots }, (_, k) => [k, { s: 1 + (k % 3), got: 1 + (k % 3) }])) : {};
  save = Object.assign(freshSave(), { ch1new: 1, econ: EC.ECON_VER, petTutDone: i > 0 || S.tutDone === true, tutorialDone: i > 0, gardenTaught: true, feedTaught: true, petStage: S.stage !== undefined ? S.stage : i, introSeen: Object.assign({}, S.introSeen || {}), seen: Object.assign({}, S.seen || {}), taught: Object.assign({}, S.taught || {}), cutSeen: { chapter0: true, chapter1: true, clear0: true, clear1: true }, petSeen: {}, dan: S.dan || 0, slots, loss: S.loss || {}, muted: JSON.parse(keep).muted, noVibrate: JSON.parse(keep).noVibrate }, S.save ? JSON.parse(JSON.stringify(S.save)) : {});
  owned.forEach((id) => { const plv = (S.lvs && S.lvs[id]) || (id === pet ? lv : 3), f = plv >= 10 && PG.PETS[PG.PETS[id].evo] ? PG.PETS[PG.PETS[id].evo].evo : plv >= 5 && PG.PETS[id].evo ? PG.PETS[id].evo : id; save.pets[f] = { lv: plv, exp: 0 }; save.petOrder.push(f); save.petSeen[f] = true; if (id === pet) save.activePet = f; });
  if (!save.activePet && save.petOrder.length) save.activePet = save.petOrder[0];
  TEACH.clear(); TEACH.setAuto(TIMING.reel.liveAutoClose); // 实景段里的壁画、出场不锁，演完自己收（脚本接着走）
  try { CUT.clear(); if (typeof L.go === 'function') L.go(GAME_API); else { newPetLevel(i, true); mode = 'play'; if (S.intro === false) startCard = null; } } catch (err) { logErr('liveStart', err); liveEnd(); return; }
  if (typeof S.prep === 'function') { try { S.prep(g, GAME_API); } catch (err) { logErr('livePrep', err); } }
  if (!L.free) liveScript(live);
}
// 盘面空下来（壁画收了、开局先演开始了）：脚本从这一刻起算
function liveFree() {
  if (!live || live.t0 !== null || mode !== 'play' || !g || TEACH.active || g._mural || !g._openTried) return;
  live.t0 = clock; live.end = clock + (live.e.len || 4000) / 1000; liveScript(live);
}
function liveScript(lv) { (lv.e.script || []).forEach((st) => timeline.push({ t: clock + st.at / 1000, fn: () => { try { liveDo(st); } catch (err) { logErr('liveDo', err); } } })); }
function liveDo(st) {
  if (!live) return;
  if (st.do === 'tap') { const b = buttons.find((x) => x.id === st.id); if (b && b.fn) b.fn(); return; }
  if (st.do === 'fn' && typeof st.fn === 'function') { st.fn(g, GAME_API); return; }
  if (!g || g.over) return;
  if (st.do === 'place') { const m = PG.bestMove(g, 1); if (!m) return; const colorsBefore = colorAt.slice(), piece = g.hand[m.i]; const pev = g.place(m.i, m.r, m.c); if (!pev) return; for (let k = 0; k < 81; k++) if (g.board[k] === CELL.BLOCK) colorAt[k] = g.color[k]; juicePets(pev, colorsBefore); teachAfter(pev, colorsBefore, piece); if (pev.win && !g._settled) settlePet(); }
  else if (st.do === 'skill') { const tg = g.hand[3] && ((les && les.tg && g.skillPlan(les.tg) && les.tg) || PG.smartSkill(g)); if (!tg) return; const colorsBefore = colorAt.slice(); const pev = g.useSkill(tg); if (!pev) return; for (let k = 0; k < 81; k++) if (g.board[k] === CELL.BLOCK) colorAt[k] = g.color[k]; juicePets(pev, colorsBefore); teachAfter(pev, colorsBefore); }
  else if (st.do === 'gift') { const pt = g.team[0]; if (!pt || g.hand[3] || g.rush) return; g.hand[3] = PG.skillPieceOf(pt); g.handColor[3] = PG.PETS[pt.id].color; if (!ringSt) ringReset(); ringFull(pt, PG.energyMax(g, pt)); } // 宠物格直接给一块技能块，环满那一下照演
  else if (st.do === 'lose') { g.over = true; g.won = false; g.reason = 'stuck'; g._ended = false; endGame(); }
}
function liveEnd() {
  if (!live) return;
  const keep = live.keep; live = null; timeline = []; evoAnim = null; startCard = null; les = null; stuckHint = null; guide = null; lvScene = null; flyers = []; fx = [];
  TEACH.clear(); TEACH.setAuto(null);
  try { save = JSON.parse(keep); } catch (e) { /* 不会发生 */ }
  P.bgm.stop(); CUT.clear(); mode = 'reels'; room.r = null; room.ended = 0;
}
// 这台手机的屏幕、状态栏、胶囊、底部横杠（R-174：测试员截一张设置页的图，真机的胶囊位置就核得到）
function screenLine() { const M = LY.M, c = M.safe.capsule, r = Math.round; return '屏 ' + r(M.W) + '×' + r(M.H) + ' · 栏 ' + r(M.safe.top) + ' · 胶囊 ' + r(c.left) + ',' + r(c.top) + '–' + r(c.right) + ',' + r(c.bottom) + ' · 底 ' + r(M.safe.bottom || 0); }
function drawResetHold(r) {
  const holding = downBtn === 'setReset' || resetDemo !== null, p = resetDemo !== null ? resetDemo : Math.max(0, Math.min(1, (clock - resetHoldT) / (TIMING.resetHold / 1000)));
  const shR = button('setReset', r.x, r.y, r.w, r.h, '', { kind: 'sub', fn: () => {} }); // 点一下不算数：要按住
  drawIcon('reset', r.x + r.w / 2 + shR.dx, r.y + r.h / 2 + shR.dy, Math.min(34, r.h * 0.56), COL.text); // 新皮肤第 3 块：图标一律墨线（原来土高光色）
  if (!holding) return;
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2, rad = r.w * 0.56;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = PAL.A.gridLine; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = PAL.brass.base; ctx.beginPath(); ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke(); ctx.restore(); // 一圈黄铜环转满
  // 按钮上方：要清掉的东西（宠物、丹袋、打到第几关的那一格），跟着环一点点变灰
  const rW = LY.rect('set.wipe'), ids = save.petOrder.slice(0, 5), u = LY.u(), ps = rW.h * 0.9, gap = 8 * u, cell = rW.h * 0.95, bagW = rW.h * 0.8 * 2.25;
  let x = rW.x + rW.w / 2 - (ids.length * ps + bagW + cell + gap * 2) / 2;
  ctx.save(); ctx.globalAlpha *= 1 - p * 0.75;
  ids.forEach((id) => { petIcon(id, x + ps / 2, rW.y + rW.h / 2, ps, 0, 0); x += ps; }); x += gap;
  D.counter.reset('wipe_bag', save.dan || 0); D.counter.draw(ctx, 'wipe_bag', x, rW.y + rW.h * 0.1, rW.h * 0.8, counterIcon('dan')); x += bagW + gap;
  D.slab(ctx, x, rW.y + (rW.h - cell) / 2, cell, cell, 6, { lw: D.LW.icon, off: 0 }); text(String(Math.min(save.petStage, PLV.length - 1) + 1), x + cell / 2, rW.y + rW.h / 2, 13, COL.text);
  ctx.restore();
  if (p > 0.02) { ctx.fillStyle = PAL.a(PAL.A.no, p * 0.6); rr(rW.x, rW.y, rW.w, rW.h, 8); ctx.fill(); }
  D.rec('wipe', rW.x, rW.y, rW.w, rW.h, { p: Math.round(p * 100) / 100 });
  if (resetDemo !== null) return;
  if (clock - resetTick > 0.5) { resetTick = clock; P.sound(SOUND_OF.holdTick || 'tick', 0.35); }
  if (p >= 1) { // 转满：白光一闪 → 清空所有进度（宠物、关卡、丹……），回第 1 关
    downBtn = null; downTouch = null; flash = 0.9; P.sound(SOUND_OF.holdDone || 'select', 0.7); haptic('heavy'); T.rec('b', 'resetHold');
    const keepCuts = save.cutSeen, keepLog = save.playLog; save = freshSave(); save.cutSeen = keepCuts || {}; save.playLog = keepLog || []; save.ch1new = 1; persist(); // 试玩记录、看过的过场留着
    P.setMuted(false); if (P.bgm.setMuted) P.bgm.setMuted(false);
    clearRun(); newPetLevel(0);
  }
}

// ---------- 九宫消 + 宠物（0.5）：画面和局外 ----------
// 规则在 petgame.js，关卡在 petlevels.js，设计见 ../九宫消加宠物_设计与调研_20261124.md
let petIdx = 0; // 宠物章节第几关（0 起）
let petFx = { pop: {}, caption: null, banner: null, bossHit: -9, evolveFlash: -9 };
let petMsg = null; // 地图 / 营地上的一句提示 { text, t }
// 第 n 级升到 n+1 级要多少经验。经验从哪来：出战打一关（宠物每出手一次 +1，过关再 +3，没过 +1）、喂一颗丹 +2
// Cc 11-24：「刚拿到宠物直接就升到 5 级……游戏时长会变得太短」→ 门槛提高，铜雀大约要打十几关才够进化
// 0.9.8（Fable 宠物重做第五节）：只有丹能升级，出战不涨经验。升一级要几颗丹：到 5 级共 14 颗，到 10 级再 50 颗，到 15 级再 100 颗。rec.exp = 这一级已经喂了几颗
// 段 2：每升一级要几颗丹（Cc 11-28 定 A：5/7/9/11/12/13/14/14/15，满级 100、5 级进化累计 32）、重打一天一次，都在 js/economy.js
const baseOf = (id) => PG.baseId(id); // 段 1：五只宠物长大版都映回小时候版
// 段 1：PG.petGain 改成返回「这一级变的是哪一样」，屏幕上先借一个词（正式画法段 5、6）
const GAIN_WORD = { n: '打得多', ring: '攒得快', evo: '长大', ult: '学绝招' };
function petNodeLabel(i) { return String(i + 1); }
function petLevelName(i) {
  if (i === undefined) i = petIdx;
  const st = PLV[i];
  if (g && g.stage && g.stage.evolve && i === petIdx) return '进化关 · ' + PG.PETS[g.stage.evolve.pet].name;
  return '第 ' + (i + 1) + ' 关';
}
// 只带一只出战（Cc 11-24：「宠物应该只能带一个才对……在营地里选好了之后就不变了」）
function ownedTeam() {
  if (!save.activePet || !save.pets[save.activePet]) save.activePet = save.petOrder[0] || null;
  return save.activePet ? [{ id: save.activePet, lv: save.pets[save.activePet].lv }] : [];
}
// 宠物头像：彩色圆章 + 一个字；进化后的多一圈金翅
// 宠物等级不写数字（0.9.20）：脚下一排小金点，几级几颗；5 级以后换成小星（进化过）
function lvPips(x, y, lv, s) {
  const n = Math.min(10, lv), gap = Math.max(5, Math.min(8, s * 0.12)), x0 = x - ((n - 1) * gap) / 2;
  D.rec('pips', x0 - gap / 2, y - gap / 2, n * gap, gap, { n });
  for (let i = 0; i < n; i++) { if (i >= 4) starShape(x0 + i * gap, y, gap * 0.45, COL.brassLight); else { ctx.fillStyle = COL.brassLight; ctx.beginPath(); ctx.arc(x0 + i * gap, y, gap * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = COL.ink; ctx.lineWidth = 1; ctx.stroke(); } } // 新皮肤第 3 块：等级珠描一圈墨线（浅面板上黄铜亮看不清）
}
// 还差几个用算筹表示（0.9.20，总表第八单元已定）：一根根小铜棍，五根一组；抓到一个弹飞一根
function rods(x, y, n, h, align) {
  n = Math.max(0, n | 0); h = h || 16;
  const gw = h * 0.28, gg = h * 0.55, groups = Math.ceil(n / 5), rowsN = n > 15 ? 2 : 1, perRow = Math.ceil(groups / rowsN);
  const wRow = (k) => { const gN = Math.min(perRow, groups - k * perRow); let w = 0; for (let gi = 0; gi < gN; gi++) { const inG = Math.min(5, n - (k * perRow + gi) * 5); w += inG * gw + (gi ? gg : 0); } return w; };
  for (let k = 0; k < rowsN; k++) {
    let cx = align === 'left' ? x : x - wRow(k) / 2; const cy = y + (rowsN > 1 ? (k ? h * 0.55 : -h * 0.55) : 0);
    for (let gi = 0; gi < perRow; gi++) {
      const gIdx = k * perRow + gi; if (gIdx >= groups) break;
      const inG = Math.min(5, n - gIdx * 5); if (gi) cx += gg;
      for (let j = 0; j < inG; j++) { ctx.fillStyle = COL.ink; ctx.fillRect(cx - 1, cy - h / 2 - 1, gw * 0.62 + 2, (rowsN > 1 ? h * 0.85 : h) + 2); ctx.fillStyle = PAL.TONES.jin.base; ctx.fillRect(cx, cy - h / 2, gw * 0.62, rowsN > 1 ? h * 0.85 : h); cx += gw; }
    }
  }
}
function petIcon(id, x, y, s, lv, pop) {
  const k = 1 + (pop || 0) * 0.3;
  ART.drawPet(ctx, id, x, y, s * 1.12 * k, pop > 0 ? 'hop' : 'idle', pop || 0); // 段 4：照宠物画法表画（一行一个样子，以后放进 MJ 的图自动换上）
  D.rec('pet', x - s / 2, y - s / 2, s, s, { id });
  if (lv) lvPips(x, y + s * 0.58, lv, s);
}
// 专属关（0.8）：点名的宠物有没有（进化后的也算）；这一关实际带谁、几级
function ownedOf(id) { for (let k = 0; id && k < 3; k++) { if (save.pets[id]) return id; id = PG.PETS[id] && PG.PETS[id].evo; } return null; } // 11-28：每只三个样子，顺着长大的链往下找
// 段 3（R-057，Cc 11-27「要练哪个是你自己的选择」）：不点名，带的永远是自己选的出战宠物。唯一的例外：连输两次「请对口的来帮忙」，
// 请来的那只最少按 3 级算（自己的更高就用自己的）
function levelTeam(st, i, helpLv, helpId) {
  if (helpId) { const o = ownedOf(helpId); return [{ id: o || helpId, lv: Math.max(o ? save.pets[o].lv : 1, helpLv || 3) }]; }
  return ownedTeam();
}
// 这一关自己有的宠物里谁最对口（盘上有金属 → 小铜雀，有土堆 → 小穿山甲）；没有障碍 / 自己没有 → null
function bestOwnedFor(st) { const top = PG.bestPetFor(st).find((x) => x.n > 0 && ownedOf(x.id)); return top ? ownedOf(top.id) : null; }
function newPetLevel(i, quiet, helpLv, helpId) { // quiet：只把盘面摆好、不放过场（开机时给老玩家垫底用）；helpLv：借一只几级的
  const st0 = PLV[i];
  if (!st0) return;
  // 段 3 规则 11：这一关有存盘就接着打；开的是另一关、请帮手重开：存盘作废（quiet 是开机垫底，不碰存盘）
  if (!quiet) { if (!helpId && resumeRun(i)) return; if (helpId || !save.petTutDone) clearRun(); } // 段 5（R-181）：开关牌不删别的关打到一半的那盘，点 ▶ 才删（cardGo）；请帮手重开、没有关牌的第一关照旧马上删
  petIdx = i; stageIdx = -1;
  // 0.9.24 测试员跳到后面的关：前面关送的宠物先给上（Cc：「爽关里还是没有宠物啊」——跳关玩，第 2 关送的铜雀没拿到，冲锋关里就一只宠物都没有）
  if (save.tester) { for (let k = 0; k < i; k++) { const gf = PLV[k].gift; if (gf && !ownedOf(gf)) { save.pets[gf] = { lv: 3, exp: 0 }; save.petOrder.push(gf); if (!save.activePet) save.activePet = gf; } } persist(); }
  const team = levelTeam(st0, i, helpLv, helpId);
  // 段 3 规则 3：关卡表上的「只差 1 格」（第 3、8、12 关，只给对口的那只）只有第一次打这关有
  const st1 = Object.assign({}, st0, { fastCharge: save.petStage <= i ? st0.fastCharge || false : false });
  // 安全网（0.9.12，Cc 11-25 定「三层都上」）：同一关连输 3 次，后两段发的大块少四成；5 次少七成；7 次只发基础大小。过了这关就恢复（loss 清零），重打已过的关不放松。屏幕上什么都不显示
  const L0 = (save.loss && save.loss[i]) || 0;
  if (L0 >= 3 && i >= save.petStage) { const k = L0 >= 7 ? 0 : L0 >= 5 ? 0.3 : 0.6; st1.d = (st0.d || 0) * k; if (st0.dSeg) st1.dSeg = st0.dSeg.map((x, n) => (n ? x * k : x)); if (st0.dBoss2) st1.dBoss2 = st0.dBoss2 * k; if (st0.dBoss3) st1.dBoss3 = st0.dBoss3 * k; }
  // 升级后的第一关（只算第一次打）：开局能量只差一格就满，马上用到新本事（Fable 技能重做第六节第 6 件，Kira 先定 A，待 Cc 看）
  // 段 3 规则 3：新宠物第一次出战（和升级后第一关）不管是哪一关都只差 1 格，挂在宠物身上（save.freshPet），不挂在关上
  const fresh = team[0] && save.freshPet && save.freshPet[baseOf(team[0].id)] ? baseOf(team[0].id) : null;
  if (fresh) st1.fastCharge = true; // 0.9.14 debug：点「开打」才算用掉（原来一摆出关卡卡片就用掉，在卡片上换一只再换回来、或者退回地图，这份好处就没了）
  const seed = (P.now() ^ (save.plays * 2654435761)) >>> 0;
  g = PG.createPetGame({ stage: st1, team, seed, tutorial: i === 0 && !save.petTutDone }); // 段 4 第 5 步：10 级地龙的小土块有地方画、拖得动了，打开（原来 crumb: false 先不给）
  // 段 2（Cc 11-28 定 A）：带进关的那只比自己养的高、或者根本没有这只 = 借来的，这关最多 2 个丹槽
  { const own = team[0] ? ownedOf(team[0].id) : null; g.lent = !!team[0] && (!own || team[0].lv > save.pets[own].lv); }
  g._fresh = fresh; g._seed = seed;
  chapView = null; chapSel = null;
  startPet(st1);
  // 进关前一张关卡卡片（0.9.5，Cc 11-25：「进入游戏关卡的时候进太快了，没有这个仪式感」「我刚刚没派蚕出战，他怎么就出来了？……你得告诉我啊」）
  g.startMs = P.now();
  if (!quiet && save.petTutDone) { startCard = { t: clock, i, next: mode }; mode = 'start'; }
  // 这一章第一次开打：先放这章的开场（无字主线 S01 / S02）
  if (!quiet && i % 10 === 0 && !save.cutSeen['chapter' + i / 10] && !save.seen[STORY_OPEN[i / 10]]) { CUT.chapter(i / 10); playCuts(); } // 段 6 第 11 步：S01 / S02 走闸门（第一次锁着）
  startLevelMusic(st1, i, quiet);
}
// 0.9.18 背景音乐（js/music.js，曲子是声音会话写的六段）：按章挑曲子；普通 / 难关（稍快加一层鼓）/ 头目（最紧张）。
// 关与关之间先来一段过场声（试听_7 的 STING.B），换章的那一关用 STING.C；过场完了曲子才进来
let musicTimer = null;
// 0.9.21 进关卡片上换宠物只是重摆这一关：音乐接着放，不重新起头（Cc 11-27：「每切一次宠物，音乐就重新响一次……巨难听」）
let keepMusicOnce = false;
function startLevelMusic(st, i, quiet) {
  if (keepMusicOnce) { keepMusicOnce = false; return; }
  if (musicTimer) clearTimeout(musicTimer);
  const ch = Math.floor(i / 10) + 1, tens = st.rush ? 3 : st.goal && st.goal.boss ? 2 : st.hard ? 1 : 0; // 0.9.20 冲锋关单独一档：快、激昂
  if (quiet) { P.bgm.play(ch, tens); return; }
  P.bgm.stop();
  const len = P.bgm.sting(i % 10 === 0 ? 'C' : 'B');
  musicTimer = setTimeout(() => { musicTimer = null; if (mode === 'play' || mode === 'start' || mode === 'intro') P.bgm.play(ch, tens); }, Math.max(300, len * 850));
}
// ---------- 0.9.20 进化动画（Cc 11-27：「1. 先出现原来的宠物；2. 把它抠掉，只变成一个纯黑的影子；3. 一道光闪过，变成新贴图的影子；4. 慢慢浮现出来，显示出新的贴图」学宝可梦）----------
// 约 5.4 秒，前 3 秒不能点掉：① 0–0.9 屏幕暗下来，原来那只升到正中间、变大；② 0.9–1.7 变成纯黑影子，光点往它身上吸；
// ③ 1.7–3.3 两个影子来回换，越换越快，光越来越亮；3.3–3.6 白光闪满屏；④ 3.6–4.8 新样子从黑影里慢慢浮出来；4.8 起星星炸开、摆个姿势
let evoAnim = null;
const EVO_LEN = 5.4;
const evoCache = {};
function evoSprite(id, sil) {
  const key = id + (sil ? '_s' : '');
  if (evoCache[key]) return evoCache[key];
  const S = 360, c = P.makeCanvas(S, S), c2 = c.getContext('2d');
  withCtx(c2, () => petIcon(id, S / 2, S / 2, S * 0.5, 0, 0));
  if (sil) { c2.globalCompositeOperation = 'source-atop'; c2.fillStyle = PAL.A.deep; c2.fillRect(0, 0, S, S); /* 新皮肤第 4 块：黑剪影 = 深墨 #0E0810，落在面板色圆上（规矩表第一节第 3 张表下那条） */ c2.globalCompositeOperation = 'source-over'; }
  evoCache[key] = c;
  return c;
}
// 进化演完关掉：记成看过；接新样子的技能壁画（没看过的那一次锁着）
function closeEvo() {
  const e = evoAnim; evoAnim = null; if (!e) return;
  save.seen.V_first = (save.seen.V_first || 0) + 1; if (e.key) save.seen[e.key] = (save.seen[e.key] || 0) + 1; persist(); T.rec('b', 'showEnd_' + (e.key || 'evo'));
  const K = KFORM[e.to]; if (K && !save.seen[K]) showClip(K, { pet: baseOf(e.to), lv: save.pets[e.to] ? save.pets[e.to].lv : PG.EVO_LV }, { then: () => lessonOk('O08') }); else lessonOk('O08'); // 段 6（O08）：进化 + 新样子的技能壁画两段都看完
}
function drawEvoAnim() { const e = evoAnim, a = clock - e.t; if (a < 0) return; drawEvoFrame(e, a); }
function drawEvoFrame(e, a) {
  D.rec('reel', 0, 0, W, H, { clip: 'evo', actor: 'evo', from: e.from, to: e.to, a: Math.round(a * 100) / 100 });
  const cx = W / 2, cy = H * 0.42, size = Math.min(W * 0.75, 300);
  const ease = (k) => k * k * (3 - 2 * k), seg = (t0, t1) => Math.min(1, Math.max(0, (a - t0) / (t1 - t0)));
  // 新皮肤第 4 块（规矩表第一节第 3 张表、第八节第 3 条「进化转暗用同一个漫墨的画法，从宠物脚下漫开」）：120 毫秒脚下炸开墨点 → 360 毫秒波浪边的墨漫满整屏（头目底 #2E1D34，不透明）；
  // 原来是墨线 92% 慢慢压暗 + 奶白半透明光柱 + 径向渐变（规矩表第七节不许渐变、半透明的大片颜色）。光柱换成暗格线色 #523B5B 的实心光柱，长短跟着原来的亮度走；四步的时间一点没动
  const DR = PAL.DARK, fx0 = cx, fy0 = cy + size * 0.3 + (1 - ease(seg(0, 0.9))) * H * 0.25, inkA = a * 1000;
  if (inkA >= DARK_MS.dots + DARK_MS.spread) { ctx.fillStyle = DR.paper; ctx.fillRect(0, 0, W, H); }
  else if (inkA >= DARK_MS.dots) { const k = (inkA - DARK_MS.dots) / DARK_MS.spread; blobPath(ctx, fx0, fy0, Math.hypot(W, H) * (1 - Math.pow(1 - k, 2)), a); ctx.fillStyle = DR.paper; ctx.fill(); }
  if (inkA < 300) { const k = inkA / 300; ctx.fillStyle = PAL.A.inkDrip; for (let n = 0; n < 12; n++) { const ang = n * Math.PI / 6 + 0.3, d = size * (0.1 + 0.3 * k); ctx.beginPath(); ctx.arc(fx0 + Math.cos(ang) * d, fy0 + Math.sin(ang) * d * 0.5, (3 + (n % 4)) * (1 - k * 0.6), 0, Math.PI * 2); ctx.fill(); } }
  D.rec('evoDark', 0, 0, W, H, { k: Math.round(Math.min(1, Math.max(0, (inkA - DARK_MS.dots) / DARK_MS.spread)) * 100) / 100, bg: DR.paper });
  const glow = a < 1.7 ? seg(0.5, 1.7) * 0.4 : a < 3.3 ? 0.4 + seg(1.7, 3.3) * 0.6 : Math.max(0, 1 - seg(3.6, 5.0) * 0.7);
  if (glow > 0.02) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(a * 0.6); ctx.fillStyle = DR.gridLine;
    for (let n = 0; n < 12; n++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-size * 0.1, -size * (0.5 + 0.9 * glow)); ctx.lineTo(size * 0.1, -size * (0.5 + 0.9 * glow)); ctx.fill(); }
    ctx.restore(); }
  const plateK = ease(seg(0.5, 0.9)) * (a < 4.8 ? 1 : 1 - ease(seg(4.8, 5.3))); // 宠物背后垫一块面板色的圆（直径 = 宠物高 × 1.6），黑剪影落在圆上
  let plated = false; // 一帧只垫一次（同一帧画两张图时第二张不再垫，不然把第一张盖掉）
  const draw = (img, alpha, sc) => { if (alpha <= 0) return; if (plateK > 0.01 && !plated) { plated = true; ctx.fillStyle = PAL.A.panel; ctx.beginPath(); ctx.arc(cx, cy, size * sc * 0.5 * 0.8 * plateK, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = PAL.A.brass; ctx.lineWidth = D.LW.mainBtn; ctx.stroke(); D.rec('evoPlate', cx - size * sc * 0.4, cy - size * sc * 0.4, size * sc * 0.8, size * sc * 0.8, { fly: true }); } ctx.globalAlpha = alpha; const s2 = size * sc; ctx.drawImage(img, cx - s2 / 2, cy - s2 / 2, s2, s2); ctx.globalAlpha = 1; };
  const rise = ease(seg(0, 0.9)), bob = Math.sin(a * 3) * 4;
  if (a < 1.7) { // ① 升上来 ② 变黑影
    const sc = 0.55 + 0.45 * rise, k = ease(seg(0.9, 1.7));
    ctx.save(); ctx.translate(0, (1 - rise) * H * 0.25 + bob);
    draw(evoSprite(e.from), 1 - k, sc); draw(evoSprite(e.from, true), k, sc);
    ctx.restore();
    if (a > 0.6) for (let n = 0; n < 18; n++) { const t2 = (a * 0.9 + n / 18) % 1, ang = n * 2.4, d = (1 - t2) * size * 0.9; ctx.globalAlpha = t2; ctx.fillStyle = PAL.BASE.cream; ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d + bob, 2 + t2 * 3, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
  } else if (a < 3.6) { // ③ 两个影子来回换，越换越快
    const k = seg(1.7, 3.3), period = 0.42 - 0.36 * k, showNew = Math.floor((a - 1.7) / period) % 2 === 1 || a > 3.3;
    const pulse = 1 + Math.sin(a * 20) * 0.02 * k;
    ctx.save(); ctx.translate(0, bob); draw(evoSprite(showNew ? e.to : e.from, true), 1, (showNew ? 1.08 : 1) * pulse); ctx.restore();
    if (k > 0.05) { ctx.strokeStyle = PAL.A.brassLit; ctx.lineWidth = D.LW.mainBtn; ctx.beginPath(); ctx.arc(cx, cy, size * (0.45 + 0.1 * Math.sin(a * 12)), 0, Math.PI * 2); ctx.stroke(); } // 新皮肤第 4 块：实线黄铜亮（原来奶白半透明）
  } else { // ④ 新样子慢慢浮出来
    const k = ease(seg(3.6, 4.8)), pop = a < 4.9 ? 1.08 - 0.08 * k : 1 + Math.max(0, 0.08 - (a - 4.9) * 0.3) * Math.sin((a - 4.9) * 14);
    ctx.save(); ctx.translate(0, bob); draw(evoSprite(e.to, true), 1 - k, 1.08 * pop); draw(evoSprite(e.to), k, 1.08 * pop); ctx.restore();
    if (a > 4.8) for (let n = 0; n < 14; n++) { const t2 = Math.min(1, (a - 4.8) * 1.3), ang = n * (Math.PI * 2 / 14); starShape(cx + Math.cos(ang) * size * (0.35 + t2 * 0.45), cy + Math.sin(ang) * size * (0.35 + t2 * 0.45), 9 * (1 - t2 * 0.6), COL.brassLight); }
  }
  // 白光闪满屏
  if (a > 3.25 && a < 3.9) { ctx.fillStyle = PAL.a(PAL.BASE.cream, Math.max(0, 1 - Math.abs(a - 3.4) * 2.2)); ctx.fillRect(0, 0, W, H); }
  // 声音：每一步一声（只响一次）
  const hit = (k2, t0, fn) => { if (a >= t0 && !e[k2]) { e[k2] = true; fn(); } };
  hit('_s0', 0.05, () => P.sound('lit', 0.6));
  hit('_s1', 0.9, () => { P.sound('clear0', 0.5); haptic('light'); });
  hit('_s2', 1.7, () => P.sound('clear2', 0.5));
  hit('_s3', 2.6, () => P.sound('clear4', 0.55));
  hit('_s4', 3.3, () => { P.sound('sweep', 0.8); haptic('heavy'); });
  hit('_s5', 4.8, () => { P.sound('dong', 0.7); P.sound('chirp', 0.6); haptic('medium'); });
  if (e !== evoAnim) return; // 放映室里放的那一份：到这里为止
  const okR = LY.rect('show.ok'), ready = a >= EVO_LEN + (e.lock ? TIMING.reel.okReady / 1000 : 0.6); // 段 6：▶ 画成和壁画板同一种（不写字）：锁着的时候灰、演完变黄铜
  if (e.lock || ready) { const oy = H - Math.max(SAFE.bottom || 0, 8) - okR.h - 24; D.btn(ctx, okR.x, oy, okR.w, okR.h, 'main', { off: !ready, lit: ready ? breathe() : undefined, id: 'entOk' }); drawIcon('play', okR.x + okR.w / 2, oy + okR.h / 2, Math.min(34, okR.h * 0.6), D.inkOf(!ready)); } // 新皮肤第 3 块：主按钮画法（演完前用不了 = 灰，演完 = 金、高光条一明一暗）
  if (e.lock ? ready : a > 3.2) buttons.push({ id: 'evoTap', x: 0, y: 0, w: W, h: H, fn: null, label: '' }); // 整屏都能点（点的效果在 onTouchBody 里）；测试找得到
  if (!e.lock && a > EVO_LEN + 4) closeEvo(); // 没人点也自己收（第一次那段等你点）
}
// ---------- 段 6 第 4 步：说明壁画（M01–M15）。关卡表的 intro 字段照旧用，名字对到壁画上（附录 A-6）----------
const INTRO_MURAL = { catch: 'M02', pet: 'M11', crawl: 'M03', rush: 'M10', metal: 'M08', boss: 'M06', dirt: 'M09', moss: 'M04', sticky: 'M05', boss2: 'M07', slots: 'M12' };
const OLD_INTRO = { M02: 'catch', M11: 'pet', M03: 'crawl', M10: 'rush', M08: 'metal', M06: 'boss', M09: 'dirt', M04: 'moss', M05: 'sticky', M07: 'boss2' };
function muralParams(id) { const pt = g && g.team && g.team[0], c = clipOf(id), o = { pet: pt ? pt.id : save.activePet || 'tongque', lv: pt ? pt.lv : 1, boss: g && g.boss && g.boss.kind === 'mud' ? 'mud' : 'spit' }; if (c && c.params) ['pet', 'lv'].forEach((k) => { if (c.params[k] !== undefined && id !== 'M15') o[k] = c.params[k]; }); if (id === 'M07') o.boss = 'mud'; return o; }
// 点东西弹壁画：都是「第二次起」的规矩（点哪里都关，关掉以后局面一点不变）
function tapShow(id) { if (!id || !clipOf(id) || TEACH.active) return false; P.sound('tap', 0.4); haptic('light'); return showClip(id, muralParams(id), { lock: false }); }
// 盘上点了哪样东西 → 哪块壁画
function boardMural(k) { const v = g.board[k]; if (v === CELL.MON && g.mon[k]) { const t = g.mon[k].t; return t === 'moss' ? 'M04' : t === 'sticky' ? 'M05' : g.stage.crawl ? 'M03' : 'M02'; } if (v === CELL.BOSS) return g.boss && g.boss.kind === 'mud' ? 'M07' : 'M06'; if (v === CELL.METAL) return 'M08'; if (v === CELL.DIRT) return 'M09'; return null; }
// 段 6 第 5 步（R-086）：点已经选中的宠物 = 看它的本事（关里、关牌、宠物园同一条）
function petK(id, lv) { const k = KFORM[id]; if (!k) return false; T.rec('b', 'petTapShow'); P.sound('chirp', 0.4); return showClip(k, { pet: PG.baseId(id), lv: lv || (save.pets[id] ? save.pets[id].lv : 1) }, { lock: false }); }
// 关里：这一关刚自动弹过一块壁画、那件事还没做对 → 重演那一块（第 120 条「点宠物随时重演」）；否则 → 技能壁画
const MURAL_LESSON = { M02: 'L03', M11: 'L04', M03: 'L06', M10: 'L09', M08: 'L10', M06: 'L11', M09: 'L13', M04: 'L14', M05: 'L16', M07: 'L18' };
function petTapPlay() { const pt = g.team[0]; if (!pt || TEACH.active) return; const m = g._taughtMural, L = m && MURAL_LESSON[m]; if (m && !(L && save.taught[L] && save.taught[L].ok)) { T.rec('b', 'petTapShow'); showClip(m, muralParams(m), { lock: false }); if (L) { const tg = save.taught[L] || (save.taught[L] = { shows: 0, ok: 0 }); tg.replays = (tg.replays || 0) + 1; persist(); } return; } petK(pt.id, pt.lv); }
// ---------- 段 6 第 7 步：局内教学 20 项（细设计第五节甲 L01–L20、附录 A-4）----------
// 手指只带第一手：做对一次它就不再来（save.taught[编号].ok）；重打过的关整张表不启用；一按屏幕 250 毫秒内淡掉，这一手没放成歇 1.5 秒再出来；8 秒没动从头再指一遍。
// 技能第一次用（L05、L08、L12、L15、L17、L10）：环第一次满、技能块冒出来以后，宠物先叼着技能块的影子飞到一个用得上的地方放下（1600），回窝，手指再接着指。
// 每项记「演了几遍才做对、隔了几秒、中间点宠物重看了几次」：teachShow_编号 / teachOk_编号（不以 feed 开头）
const SKILL_LES = { tongque: 'L05', huli: 'L08', baozhu: 'L12', modou: 'L15', lvgui: 'L17' };
let les = null; // 正在带的一项 { id, g, kind: tray|skill|edge|none, tg, t0, max 一共指几轮, hush, resume, demo: { t0, to } }
const lesOk = (id) => !!(save.taught[id] && save.taught[id].ok);
function teachShow(id) { const t = save.taught[id] || (save.taught[id] = { shows: 0, ok: 0 }); t.shows = (t.shows || 0) + 1; if (!t.t0) t.t0 = Date.now(); persist(); T.rec('b', 'teachShow_' + id); }
function teachStart(id, kind, tg, o) { const again = (g._lesShown = g._lesShown || {})[id]; g._lesShown[id] = true; les = Object.assign({ id, g, kind, tg, t0: clock, max: 0, hush: -9, resume: 0 }, o || {}); if (again) les.demo = null; else teachShow(id); } // 同一关里放完一手重挑落点：不再记一遍、不再示范
// 托盘里哪块放哪：消得最多的落点（同样多取最上、最左）；filter 只要满足条件的落点
function bestPlace(filter) { let best = null; for (let i = 0; i < 3; i++) { const p = g.hand[i]; if (!p) continue; for (const [r, c] of core.placements(g.board, p)) { if (filter && !filter(p, r, c)) continue; const n = core.placeAndClear(g.board, p, r, c).units.length; if (!best || n > best.n) best = { i, r, c, n }; } } return best; }
function anySkillTarget() { const sm = PG.smartSkill(g); if (sm && g.skillPlan(sm)) return sm; for (let j = 0; j < 3; j++) if (g.hand[j]) for (let n = 0; n < g.hand[j].cells.length; n++) if (g.skillPlan({ hand: j, cell: n })) return { hand: j, cell: n }; for (let k = 0; k < 81; k++) { const t = { r: Math.floor(k / 9), c: k % 9 }; if (g.skillPlan(t)) return t; } return null; }
function lessonPick() {
  const base = g.team[0] ? baseOf(g.team[0].id) : null, replay = petIdx < save.petStage;
  if (petIdx === 0 && !save.petTutDone && g.moves === 0 && !lesOk('L01')) { const t = tutorialTarget(); if (t) return teachStart('L01', 'tray', { i: 0, r: t.r, c: t.c }); }
  if (replay) return null;
  if (petIdx === 0 && !lesOk('L02') && (g.moves === 1 || g.moves === 2)) { const t = bestPlace(); if (!t) return null; return teachStart('L02', g.moves === 1 ? 'tray' : 'edge', t, { max: 1, move: g.moves }); }
  if (petIdx === 7 && g.hand[3] && base === 'tongque' && !lesOk('L10')) { let tg = null; for (let k = 0; k < 81 && !tg; k++) if (g.board[k] === CELL.METAL && g.skillPlan({ r: Math.floor(k / 9), c: k % 9 })) tg = { r: Math.floor(k / 9), c: k % 9 }; if (tg) return teachStart('L10', 'skill', tg, { demo: { t0: clock } }); }
  if (g.hand[3] && base && SKILL_LES[base] && !lesOk(SKILL_LES[base]) && !(petIdx === 7 && base !== 'tongque')) { const tg = anySkillTarget(); if (tg) return teachStart(SKILL_LES[base], 'skill', tg, { demo: { t0: clock } }); }
  if (petIdx === 1 && !lesOk('L03')) { const t = bestPlace(); if (t) return teachStart('L03', 'tray', t); }
  if (petIdx === 2 && !lesOk('L04')) return teachStart('L04', 'none', null);
  if (petIdx === 3 && !lesOk('L06')) return teachStart('L06', 'none', null);
  if (petIdx === 6 && g.rush && !lesOk('L09')) { const t = bestPlace(); if (t) return teachStart('L09', 'tray', t, { max: 1 }); }
  if (petIdx === 9 && !lesOk('L11')) return teachStart('L11', 'none', null);
  if (petIdx === 11 && !lesOk('L13') && g.hand.slice(0, 3).some((q) => q && q.gnawed)) { const t = bestPlace((p, r, c) => p.gnawed && p.cells.some(([dr, dc]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const rr = r + dr + a, cc = c + dc + b; return rr >= 0 && rr < 9 && cc >= 0 && cc < 9 && g.board[rr * 9 + cc] === CELL.DIRT; }))); if (t) return teachStart('L13', 'tray', t); }
  if (petIdx === 12 && !lesOk('L14')) return teachStart('L14', 'none', null);
  if (petIdx === 16 && !lesOk('L16')) return teachStart('L16', 'none', null);
  if (petIdx === 19 && !lesOk('L18')) return teachStart('L18', 'none', null);
  return null;
}
// 放完一手 / 用完技能块之后：哪项算做对了
function teachAfter(ev, colorsBefore, piece) {
  if (!g || !g.pets) return;
  const ok = (id) => { if (lessonOk(id)) { if (les && les.id === id) les = null; cheer(id); } };
  if (petIdx === 0 && (ev.units || []).length) ok('L01');
  if (petIdx === 0 && g.moves >= 3) ok('L02');
  if ((ev.collected || []).some((c) => c.what === 'monster')) ok('L03');
  if (g.team[0] && g.team[0].energy > 0 || ev.skill) ok('L04');
  if (ev.skill) { const b = baseOf(ev.skill.pet); if (SKILL_LES[b]) ok(SKILL_LES[b]); if ((ev.metal || []).length) ok('L10'); }
  if (g.monStats && g.monStats.crawls >= 3) ok('L06');
  if (g.rush && g.moves >= 1) ok('L09');
  if ((ev.bigHits || []).length) { ok(petIdx >= 19 ? 'L18' : 'L11'); }
  if ((ev.blast || []).length) ok('L13');
  if (colorsBefore && (ev.cells || []).some((k) => colorsBefore[k] === -2)) ok('L14');
  if ((piece && piece.mud !== undefined) || (ev.collected || []).some((c) => c.what === 'monster' && c.t === 'sticky')) ok('L16');
  if (les && les.id === 'L02' && g.moves !== les.move) les = null;
  if (les && les.kind !== 'none' && les.kind !== 'edge') les.resume = clock + 0.2; // 刚放下一手：手指照这一手之后的盘面重算落点
  if (les && (les.kind === 'tray' || les.kind === 'skill')) les = null; // 放了一手就换成新盘面上的落点（下一帧重挑）
}
// ---------- 段 6 第 8 步：宠物比划（R-090、R-091）。窝里的反应不离开铜环、不拦操作，最长 0.6 秒 ----------
// 做对了刚教的事 → 点头（每件事头 3 次）；消 3 处以上、打掉头目的心、抓完一拨 → 连跳两下；脚印冒出来、头目的大脚印出来、泥怪抖到最快 → 炸毛，刺朝那只怪（屏幕上没有预告时绝不炸）；
// 带着的宠物打不开盘上的障碍、你第一次把那一排摆满却没炸 → 看一眼那个障碍（一关一次）。摇头不对着玩家用（只在它自己的示范和壁画里）
const POSE_MS = () => ({ nod: TIMING.reel.nod, shake: TIMING.reel.shakeHead, bristle: TIMING.reel.bristle, look: TIMING.reel.look, hop2: TIMING.reel.hop2 });
const CHEER_HOP = { L05: 1, L08: 1, L10: 1, L11: 1, L13: 1, L15: 1, L18: 1 };
let bristleLog = []; // 测试用：每次炸毛记下当时盘上有没有预告（T648）
function petPose(pose, dir, why) { petFx.pose = { pose, t: clock, dur: (POSE_MS()[pose] || 560) / 1000, dir: dir === undefined ? Math.PI : dir }; if (pose === 'bristle') bristleLog.push({ why, warn: hazardNow(), lv: petIdx + 1 }); }
function petPoseNow() { const p = petFx.pose; if (!p) return null; const k = (clock - p.t) / p.dur; if (k < 0) return null; if (k >= 1) { petFx.pose = null; return null; } return { pose: p.pose, k, dir: p.dir }; }
const dirTo = (k) => { const rc = ringCenter(); return Math.atan2(cellY(Math.floor(k / 9)) + L.cell / 2 - rc.y, cellX(k % 9) + L.cell / 2 - rc.x); };
function hazardNow() { if (!g) return false; for (let k = 0; k < 81; k++) { const m = g.mon && g.mon[k]; if (m && m.step !== undefined && m.step !== null) return true; if (m && m.t === 'sticky' && m.cd === 1) return true; } return !!(g.boss && g.boss.jumpTo !== undefined && g.boss.jumpTo !== null); }
function cheer(id) { const t = save.taught[id] || {}; t.nods = (t.nods || 0) + 1; if (CHEER_HOP[id]) petPose('hop2'); else if (t.nods <= 3) petPose('nod'); }
function petReact(ev) {
  if (!g || !g.team.length || g.rush) return;
  const fp = ev.footprint || [], boss = ev.bossJumpPlan, sticky = []; for (let k = 0; k < 81; k++) { const m = g.mon && g.mon[k]; if (m && m.t === 'sticky' && m.cd === 1 && g.board[k] === CELL.MON) sticky.push(k); }
  const warn = fp.map((f) => f.to).concat(boss !== undefined && boss !== null ? [boss] : [], sticky);
  if (warn.length) { const rc = ringCenter(), near = warn.slice().sort((a, b) => Math.hypot(cellX(a % 9) - rc.x, cellY(Math.floor(a / 9)) - rc.y) - Math.hypot(cellX(b % 9) - rc.x, cellY(Math.floor(b / 9)) - rc.y))[0]; petPose('bristle', dirTo(near), fp.length ? 'foot' : boss !== undefined ? 'boss' : 'sticky'); return; }
  if ((ev.units || []).length >= 3 || (ev.bigHits || []).length || ev.wave) { petPose('hop2'); return; }
  if ((ev.crawlBlocked || []).length) { save.nodBlock = (save.nodBlock || 0) + 1; persist(); if (save.nodBlock <= 3) timeline.push({ t: clock + 0.58, fn: () => petPose('nod') }); return; }
  if ((ev.blockedFull || []).length && !g._looked) { const pt = g.team[0], can = OPENS[baseOf(pt.id)], b0 = ev.blockedFull.find((x) => { const v = g.board[x.at]; return !((v === CELL.METAL && can === 'metal') || (v === CELL.DIRT && can === 'dirt')); }); if (b0) { g._looked = true; petPose('look', dirTo(b0.at)); } }
}
function teachHush() { if (les) { les.hush = clock; les.resume = clock + TIMING.reel.handRetry / 1000; } }
// 手指的一轮（毫秒）：出现 200 → 按住 160 → 拖 700 → 松开 120 → 影子停 420 → 淡出 200 → 歇 400（合计 2200）；点一下的那种 1200
function handCycle(ms) { const T2 = TIMING.reel, a = T2.handIn, b = a + T2.handPress, c = b + T2.handDrag, d = c + T2.handLift, e = d + T2.handHold, f = e + T2.handOut, len = f + T2.handRest, t = ms % len;
  return { n: Math.floor(ms / len), alpha: t < a ? t / a : t < e ? 1 : t < f ? 1 - (t - e) / (f - e) : 0, press: t < a ? 0 : t < b ? (t - a) / (b - a) : t < c ? 1 : t < d ? 1 - (t - c) / (d - c) : 0, k: t < b ? 0 : t < c ? (t - b) / (c - b) : 1, ghost: t >= b && t < f, len }; }
function drawTeach() {
  if (mode !== 'play' || !g || !g.pets || g.over) { if (les && les.g !== g) les = null; return; }
  if (les && les.g !== g) les = null;
  if (!les && !drag && !TEACH.active && !g._mural && g._openTried && clock - enterAt > 0.9) lessonPick();
  if (!les) return;
  const L2 = les, now = clock;
  if (drag) { L2.hush = now; L2.resume = now + TIMING.reel.handRetry / 1000; }
  if (P.now() - lastTouchMs > TIMING.reel.handAgain && now - L2.t0 > TIMING.reel.handAgain / 1000 && !L2.max) L2.t0 = now; // 8 秒没动：从头再指一遍
  const hushA = now - L2.hush < TIMING.reel.handHush / 1000 ? 1 - (now - L2.hush) / (TIMING.reel.handHush / 1000) : now < L2.resume ? 0 : 1;
  if (now >= L2.resume && L2.resume > 0) { L2.resume = 0; L2.t0 = now; L2.demo = null; }
  // 宠物示范：叼着技能块的影子飞到用得上的地方放下，回窝
  const T2 = TIMING.reel;
  if (L2.demo && hushA > 0) { const dt = (now - L2.demo.t0) * 1000, land = T2.carryLand, fly = land + T2.carryFly, hov = fly + T2.carryHover, back = hov + 200 + T2.carryBack;
    if (dt < back) { const from = ringCenter(), tgp = L2.tg.hand !== undefined ? fingerForHand(L2.tg.hand, L2.tg.cell || 0) : { x: cellX(L2.tg.c) + L.cell / 2, y: cellY(L2.tg.r) + L.cell / 2 }, to = { x: tgp.x, y: tgp.y - L.cell * 0.9 };
      const k = dt < land ? 0 : dt < fly ? (dt - land) / T2.carryFly : dt < hov + 200 ? 1 : 1 - (dt - hov - 200) / T2.carryBack, e = k * k * (3 - 2 * k), px = from.x + (to.x - from.x) * e, py = from.y + (to.y - from.y) * e - Math.sin(e * Math.PI) * 50 - (dt < land ? Math.sin((dt / land) * Math.PI) * 10 : 0);
      ctx.save(); ctx.globalAlpha *= hushA; if (dt < hov + 200) { ctx.globalAlpha *= 0.5; D.ghost(ctx, px - 13, py + 10, 26, petTone(g.team[0].id), 1); ART.skillIcon(ctx, PG.skillKind(g.team[0].id), px, py + 23, 20, petTone(g.team[0].id)); ctx.globalAlpha /= 0.5; }
      if (dt >= hov && dt < hov + 600) { ctx.globalAlpha *= 0.3 + 0.3 * Math.sin(dt / 80); D.tile(ctx, 'b' + PAL.fromOld(0), tgp.x - L.cell / 2, tgp.y - L.cell / 2, L.cell, 'lit', true); }
      ctx.restore(); petIcon(g.team[0].id, px, py, 40, 0, 0); D.rec('carry', px - 20, py - 20, 40, 40, { id: L2.id, fly: true }); L2.carrying = true; return; }
    L2.demo = null; L2.carrying = false; L2.t0 = now; }
  L2.carrying = false;
  const tgCells = () => { if (!L2.tg || L2.tg.i === undefined) return []; const p = g.hand[L2.tg.i]; return p ? p.cells.map(([dr, dc]) => (L2.tg.r + dr) * 9 + L2.tg.c + dc) : []; };
  if (L2.kind === 'edge' || (L2.kind === 'tray' && L2.max && (now - L2.t0) * 1000 > handCycle(0).len)) { const a = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(now * 6)); ctx.strokeStyle = PAL.a(PAL.brass.lit, a); ctx.lineWidth = 3; tgCells().forEach((k) => ctx.strokeRect(cellX(k % 9) + 1.5, cellY(Math.floor(k / 9)) + 1.5, L.cell - 3, L.cell - 3)); D.rec('lesEdge', 0, 0, 0, 0, { id: L2.id, n: tgCells().length }); return; }
  if (L2.kind === 'none') { // 不出手指：第 3 关第一次消除那点光拖一条亮线；第 4 关第一次冒脚印，那格亮边一明一暗一轮
    if (L2.id === 'L04') flyers.filter((f) => f.to === 'ring').forEach((f) => { const a = Math.min(1, (clock - f.t0) / f.dur), p2 = flyPos(f, a); ctx.strokeStyle = PAL.a(PAL.brass.lit, 0.7); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(f.from.x, f.from.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); ctx.lineCap = 'butt'; D.rec('lesTrail', p2.x, p2.y, 2, 2, { id: 'L04' }); });
    if (L2.id === 'L06' && L2.foot && now - L2.foot.t < 1.2) { const a = 0.5 + 0.5 * Math.sin((now - L2.foot.t) * 10); ctx.strokeStyle = PAL.a(PAL.brass.lit, a); ctx.lineWidth = 3; ctx.strokeRect(cellX(L2.foot.k % 9) + 1.5, cellY(Math.floor(L2.foot.k / 9)) + 1.5, L.cell - 3, L.cell - 3); }
    return; }
  if (hushA <= 0) return;
  const cy = handCycle((now - L2.t0) * 1000); if (L2.max && cy.n >= L2.max) return;
  let from, to, ghost = null;
  if (L2.kind === 'tray') { const p = g.hand[L2.tg.i]; if (!p) { les = null; return; } from = slotCenter(L2.tg.i); to = fingerFor(p, L2.tg.r, L2.tg.c); ghost = () => drawPiece(p, x, y - liftOf(p) * e, L.mini + (L.cell - L.mini) * e, 0.45, handColor(L2.tg.i)); }
  else { const sk = g.hand[3]; if (!sk) { les = null; return; } from = slotCenter(3); to = L2.tg.hand !== undefined ? fingerForHand(L2.tg.hand, L2.tg.cell || 0) : fingerFor(sk, L2.tg.r, L2.tg.c); ghost = () => { ctx.save(); ctx.globalAlpha *= 0.55; drawSkillPiece(sk, x, y - liftOf(SKILL1) * e, L.cell, 1, 'lit'); ctx.restore(); };
    if (L2.tg.hand === undefined) { ctx.strokeStyle = PAL.a(PAL.brass.lit, 0.5 + 0.5 * Math.sin(now * 6)); ctx.lineWidth = 3; ctx.strokeRect(cellX(L2.tg.c) + 1.5, cellY(L2.tg.r) + 1.5, L.cell - 3, L.cell - 3); } }
  const e = cy.k * cy.k * (3 - 2 * cy.k), x = from.x + (to.x - from.x) * e, y = from.y + (to.y - from.y) * e;
  ctx.save(); ctx.globalAlpha *= hushA * cy.alpha; if (cy.ghost) ghost(); ctx.restore();
  if (cy.alpha > 0) drawHand(x, y, cy.press, hushA * cy.alpha);
  D.rec('lesHand', x, y, 1, 1, { id: L2.id, k: Math.round(cy.k * 100) / 100, cyc: cy.n });
}
function lessonOk(id) { const t = save.taught[id] || (save.taught[id] = { shows: 0, ok: 0 }); if (t.ok) return false; t.ok = 1; t.okAt = Date.now(); persist(); T.rec('b', 'teachOk_' + id); return true; }
const goalMural = (key) => (key === 'lines' ? (g && g.rush ? 'M10' : 'M01') : key === 'boss' ? (g && g.boss && g.boss.kind === 'mud' ? 'M07' : 'M06') : 'M02');
function startPet(st) {
  CH = PAL.chapter(Math.floor(petIdx / 10)); // 段 4：这一章的染色
  startCommon();
  counterReset(); ringSt = null;
  enterAt = clock + 0.15; monIn = {}; handSeen = [null, null, null, null];
  timeline = []; ghosts = []; petRuns = []; rushPatch = null; rushMud = null; beams = []; colBolts = []; petInk = []; drainInk = []; // 上一关没演完的动画清掉，免得新盘面上闪一下
  for (let k = 0; k < 81; k++) if (g.board[k] === CELL.BLOCK) colorAt[k] = g.color[k];
  petFx = { pop: {}, caption: null, banner: st.line ? { text: st.line, t: clock + 0.3 } : null, bossHit: -9, evolveFlash: -9 };
  { const mid = INTRO_MURAL[st.intro]; g._mural = mid && !save.seen[mid] && petIdx >= save.petStage ? mid : null; } // 段 6 第 4 步：这一关第一次碰到的新东西，盘面进场以后弹它的壁画（重打过的关不弹）
}
function ringCenter() { petslotFrame(); const r = LY.peek('play.ring'); return { x: r.cx, y: r.cy }; } // 能量环的中心（宠物住在环里）；段 5 登记进布局表，量在宠物格里
const ringR = () => { petslotFrame(); return LY.peek('play.ring').r; };
// ---------- 段 4 第 7 步：黄铜刻度环（R-070，附录 A-5）----------
// 格数 = 攒满要消几排（数值表）；没亮的格「灰暗」、亮了的格这只宠物的五行亮色。亮一格 = 消一排 → 一点光从那排飞过来（380）→ 撞上「咔」、那一格鼓一下（160）
// 攒满：整圈闪两下（亮 120、暗 80）→ 宠物往上跳一下（260）→ 技能块从它身上冒出来 → 环从最后一格起一格格熄掉（每格 40）
let ringSt = null; // { g, lit 画面上亮几格, pop: { k, t }, fullT, skillAt, offT, offFrom, offTo }
function ringReset() { const pt = g && g.team && g.team[0]; ringSt = pt ? { g, lit: g.rush ? PG.energyMax(g, pt) : Math.min(PG.energyMax(g, pt), pt.energy), pop: null, fullT: -9, skillAt: -9, offT: -9, offFrom: 0, offTo: 0 } : null; }
function petHop() { const t = clock - Math.max(petFx.hopT || -9, ringSt ? ringSt.fullT + (TIMING.ringFullOn + TIMING.ringFullOff) * 2 / 1000 : -9); return t >= 0 && t < 0.26 ? Math.sin((t / 0.26) * Math.PI) : 0; }
function drawRing(pt) {
  if (!ringSt || ringSt.g !== g) ringReset();
  const max = PG.energyMax(g, pt), tn = petTone(pt.id), rc = ringCenter(), r = ringR(), st = ringSt;
  let lit = st.lit, o = {};
  if (g.rush) { lit = max; const rp = rushPlayPulse(); o = { flash: rp > 0.3 }; D.ring.draw(ctx, rc.x, rc.y, r, max, max, tn, o); return; } // 新皮肤收尾块：不再半透明一明一暗，改成正打在拍子上时整圈亮（flash） // 冲锋关：环一直全亮，跟着鼓点一闪一闪
  const ft = clock - st.fullT, on = TIMING.ringFullOn / 1000, off = TIMING.ringFullOff / 1000;
  if (ft >= 0 && ft < (on + off) * 2) o.flash = (ft % (on + off)) < on; // 攒满：整圈闪两下
  else if (clock >= st.offT && st.offFrom > st.offTo) { const n = Math.floor((clock - st.offT) / (TIMING.ringOffStep / 1000)); lit = Math.max(st.offTo, st.offFrom - n); if (lit <= st.offTo) { st.offFrom = st.offTo; st.lit = st.offTo; } } // 一格格熄掉
  else if (clock < st.offT && st.offFrom > st.offTo) lit = st.offFrom;
  if (st.pop && clock - st.pop.t < TIMING.ringLight / 1000) o.pop = [st.pop.k, Math.sin(((clock - st.pop.t) / (TIMING.ringLight / 1000)) * Math.PI)];
  D.ring.draw(ctx, rc.x, rc.y, r, max, lit, tn, o);
  // 没在演、也没光在飞：画面上的格数和能量对不上（接着打、升级换了格数）就对齐
  if (!flyers.some((f) => f.to === 'ring') && ft > 2 && clock > st.offT + 1 && st.offFrom <= st.offTo) st.lit = Math.min(max, pt.energy);
}
// 消一排：一点光从那排正中间飞到环上；一下消两排就飞两点光，隔 90 毫秒。这一手攒满了：最后一点光撞上以后演「攒满」
function ringFlights(ev) {
  const pt = g && g.team && g.team[0]; if (!pt || g.rush || !ringSt) return;
  const n = (ev.energy && ev.energy[pt.id]) || 0, gift = (ev.petActs || []).some((a) => a.kind === 'gift'), max = PG.energyMax(g, pt);
  const units = (ev.units || []).concat(...(ev.crawlClear || []).map((cc) => cc.units || []));
  const at = (u) => { const cs = core.UNITS[u]; const k = cs[4]; return { x: cellX(k % 9) + L.cell / 2, y: cellY(Math.floor(k / 9)) + L.cell / 2 }; };
  const t0 = clock + 0.33;
  for (let i = 0; i < n; i++) {
    const last = i === n - 1;
    fly({ icon: 'light', tone: petTone(pt.id), from: units[i] !== undefined ? at(units[i]) : { x: L.bx + L.board / 2, y: L.by + L.board / 2 }, to: 'ring', n: 0, t0: t0 + i * (TIMING.flyGap / 1000), dur: TIMING.ringFly / 1000, onHit: () => { if (ringSt.lit < max) { ringSt.lit++; ringSt.pop = { k: ringSt.lit - 1, t: clock }; } P.sound(SOUND_OF.ringTick, 0.4); if (last && gift) ringFull(pt, max); } });
  }
  if (gift && !n) ringFull(pt, max); // 救命（堵死时提前给）：不飞，直接演攒满
  if (gift) ringSt.skillAt = (n ? t0 + (n - 1) * (TIMING.flyGap / 1000) + TIMING.ringFly / 1000 : clock) + ((TIMING.ringFullOn + TIMING.ringFullOff) * 2 + 260) / 1000;
}
function ringFull(pt, max) {
  ringSt.lit = max; ringSt.fullT = clock; P.sound(SOUND_OF.ringFull, 0.6); haptic('medium');
  const dl = ((TIMING.ringFullOn + TIMING.ringFullOff) * 2 + 260) / 1000;
  ringSt.skillAt = clock + dl; ringSt.offT = clock + dl; ringSt.offFrom = max; ringSt.offTo = Math.min(max, pt.energy);
}
function petPos(n) { // 0.9.14：宠物住在右下角宠物格（出手、被偷能量、光点都飞到这里）
  const c = slotCenter(3);
  return { x: c.x, y: c.y - 8 };
}
// 宠物栏：头像 + 脚下一条分格能量条
function drawPetBar() {
  if (!g.team.length) return;
  g.team.forEach((pt, n) => {
    const p = petPos(n), d = PG.PETS[pt.id];
    const pop = petFx.pop[pt.id] ? Math.max(0, 0.3 - (clock - petFx.pop[pt.id])) / 0.3 : 0;
    const max = PG.energyMax(g, pt);
    const full = !g.hand[3] && pt.energy >= max - 1 && pt.energy > 0;
    const dAge = petFx.drained && petFx.drained[pt.id] !== undefined ? clock - petFx.drained[pt.id] : 9; // 刚被偷了能量：头像抖、能量条闪红
    if (dAge < 0.5) { p.x += Math.sin(clock * 60) * 4 * (1 - dAge * 2); ctx.fillStyle = PAL.a(PAL.TONES.tu.base, (0.5 - dAge)); ctx.beginPath(); ctx.arc(p.x, p.y, 30, 0, Math.PI * 2); ctx.fill(); }
    if (full) { ctx.strokeStyle = PAL.a(PAL.brass.lit, (0.4 + Math.sin(clock * 8) * 0.3)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 28, 0, Math.PI * 2); ctx.stroke(); }
    if (petOut(pt.id)) { ctx.strokeStyle = COL.woodLine; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(p.x, p.y, 22, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
    else petIcon(pt.id, p.x, p.y, 46, pt.lv, pop);
    // 能量条
    const bw = 64, seg = (bw - (max - 1) * 3) / max, by = p.y + 29;
    for (let k = 0; k < max; k++) {
      ctx.fillStyle = COL.ink; rr(p.x - bw / 2 + k * (seg + 3) - 1, by - 1, seg + 2, 9, 3); ctx.fill();
      ctx.fillStyle = k < Math.min(max, pt.energy) ? blk(d.color)[1] : COL.woodDark; rr(p.x - bw / 2 + k * (seg + 3), by, seg, 7, 3); ctx.fill();
    }
    buttons.push({ id: 'pet' + n, x: p.x - 28, y: p.y - 28, w: 56, h: 56, fn: () => { petFx.caption = { text: d.name + ' ' + pt.lv + ' 级', t: clock }; } }); // 段 1：petDesc 拆了（游戏不用字），只说名字和等级
  });
}
// 进化关：正中间铺一层宠物颜色、一亮一暗；亮了的格子金边
let rushHintCache = null, stuckHint = null;
// 0.9.20 卡住提示第二级：25 秒没碰屏幕，出战的宠物飞出来，指一个「放得下」的地方（不是最好的那个）。一关最多 3 次，一次比一次来得晚（25 / 40 / 60 秒）
function drawStuckHint() {
  if (mode !== 'play' || !g.pets || g.over || g.rush || !g.team.length) { stuckHint = null; return; }
  const idle = P.now() - Math.max(lastTouchMs, g.startMs || 0), used = g.hintsUsed || 0, need = [25000, 40000, 60000][used];
  if (stuckHint && stuckHint.fin && need && idle >= need && !drag) stuckHint = null; // 宠物回窝以后又干等到下一档（40 / 60 秒）：再来一次
  if (!stuckHint) {
    if (drag || !need || idle < need) return;
    const i = [0, 1, 2].find((j) => g.hand[j] && core.anyPlacement(g.board, g.hand[j])); if (i === undefined) return;
    const ps = core.placements(g.board, g.hand[i]); const pick = ps[Math.floor(ps.length / 2)]; // 指「放得下」的位置里中间那个，不是消得最多的
    stuckHint = { i, r: pick[0], c: pick[1], t: clock, moves: g.moves, back: -9 }; g.hintsUsed = used + 1; T.rec('b', 'stuckHint' + g.hintsUsed); P.sound('chirp', 0.5);
  }
  if (g.moves !== stuckHint.moves) { stuckHint = null; return; }
  // 段 6 第 8 步（细设计第五节己 X04）：看我（落地弹一下 300）→ 叼着手上那块的影子飞到放得下的地方（700）→ 悬停 400 → 放下，影子留在那儿一明一暗 → 回窝 260。一按屏幕 250 毫秒内回窝，影子留到这一手放完
  const h = stuckHint, p = g.hand[h.i]; if (!p) { stuckHint = null; return; }
  if ((idle < 300 || drag) && h.back < 0) h.back = clock;
  const T2 = TIMING.reel, ms = (clock - h.t) * 1000, land = T2.carryLand, fly = land + T2.carryFly, hov = fly + T2.carryHover, home = hov + 150 + T2.carryBack;
  const from = ringCenter(), tx = cellX(h.c) + (p.w * L.cell) / 2, ty = cellY(h.r) - L.cell * 0.5;
  if (ms >= hov) { ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(clock * 5) * 0.15; p.cells.forEach(([dr, dc]) => block(cellX(h.c + dc), cellY(h.r + dr), L.cell, 1, handColor(h.i))); ctx.restore(); D.rec('hintGhost', cellX(h.c), cellY(h.r), L.cell, L.cell, { r: h.r, c: h.c }); }
  let k, carry;
  if (h.back >= 0) { const bk = Math.min(1, (clock - h.back) / (T2.handHush / 1000)), at = h.backFrom || (h.backFrom = stuckPos(Math.min(ms, home), from, tx, ty, land, fly, hov, home)); if (bk >= 1) { h.out = false; h.fin = true; return; } const e = bk * bk * (3 - 2 * bk); h.out = true; petIcon(g.team[0].id, at.x + (from.x - at.x) * e, at.y + (from.y - at.y) * e, 40, 0, 0); return; }
  if (ms >= home) { h.out = false; h.fin = true; return; }
  const at = stuckPos(ms, from, tx, ty, land, fly, hov, home); carry = ms >= land && ms < hov; h.out = true;
  if (carry) { p.cells.forEach(([dr, dc]) => { const s2 = L.cell * 0.5; D.ghost(ctx, at.x - s2 + dc * s2, at.y + 14 + dr * s2, s2, toneOf(handColor(h.i)), 0.5); }); } // 新皮肤第 2 块：叼着的块的影子 = 落点预览的画法（原来墨线虚线框）
  ART.drawPet(ctx, g.team[0].id, at.x, at.y, 44, ms < land ? 'hop' : carry ? 'carry' : 'idle', ms < land ? ms / land : 0, { dir: Math.atan2(ty - from.y, tx - from.x) });
  D.rec('hintPet', at.x - 20, at.y - 20, 40, 40, { carry: !!carry, fly: true });
}
function stuckPos(ms, from, tx, ty, land, fly, hov, home) { if (ms < land) return { x: from.x, y: from.y - Math.sin((ms / land) * Math.PI) * 12 }; if (ms < fly) { const k = (ms - land) / (fly - land), e = k * k * (3 - 2 * k); return { x: from.x + (tx - from.x) * e, y: from.y + (ty - from.y) * e - Math.sin(e * Math.PI) * 60 }; } if (ms < hov + 150) return { x: tx, y: ty + Math.sin(ms / 90) * 3 }; const k = Math.min(1, (ms - hov - 150) / (home - hov - 150)), e = k * k * (3 - 2 * k); return { x: tx + (from.x - tx) * e, y: ty + (from.y - ty) * e }; }
function drawPetBoard() {
  drawStuckHint();
  // 0.9.22 冲锋关不再提示（Cc 11-27：「提示老是闪出来很讨厌，时不时就闪一下」——原来手停 2 秒就闪一下能塞的空，冲锋关本来就一眼看得出）
  if (g.bigHp > 0) drawBossHints();
  if (g.mon) drawMonHints();
  // 能量只差 1 格时，它下一次要下手的地方淡淡亮起它的颜色：可以顺着它来，也可以不管
  g.team.forEach((pt) => {
    if (pt.energy !== PG.energyMax(g, pt) - 1 || !g.petTarget) return;
    const t = g.petTarget(pt);
    if (!t) return;
    const cells = core.UNITS[t.axis === 'row' ? t.i : t.axis === 'col' ? 9 + t.i : 18 + t.i];
    ctx.fillStyle = blk(PG.PETS[pt.id].color)[1]; ctx.globalAlpha = 0.18 + Math.sin(clock * 5) * 0.08;
    cells.forEach((k) => ctx.fillRect(cellX(k % 9) + 1, cellY(Math.floor(k / 9)) + 1, L.cell - 2, L.cell - 2));
    ctx.globalAlpha = 1;
  });
  if (!g.stage.evolve) return;
  const col = blk(g.evColor);
  for (const k of core.UNITS[22]) {
    const x = cellX(k % 9), y = cellY(Math.floor(k / 9));
    if (g.evLit.has(k)) {
      ctx.strokeStyle = COL.brassLight; ctx.lineWidth = 3; ctx.strokeRect(x + 2, y + 2, L.cell - 4, L.cell - 4);
    } else if (!g.board[k]) {
      ctx.globalAlpha = 0.42 + Math.sin(clock * 3) * 0.15;
      ctx.fillStyle = col[1]; ctx.fillRect(x + 3, y + 3, L.cell - 6, L.cell - 6);
      ctx.globalAlpha = 1;
    }
  }
}
// 大墨怪：不靠字教打法（Cc 11-24：「这一关的 boss 是要干嘛呀？看不明白」）
// ① 穿过它的那几排一直淡淡发红：往这里凑；② 拖块时这一下能打到它，它吓得发抖；③ 开局自己演一遍：一排填满、亮一下、打中它
function bossLines() {
  const rows = new Set(g.bigCells.map((k) => Math.floor(k / 9))), cols = new Set(g.bigCells.map((k) => k % 9));
  return { rows: [...rows], cols: [...cols] };
}
function drawBossHints() {
  const { rows } = bossLines();
  // 要跳去哪：那 2×2 上画一对大脚印（敌亮色 + 线色描边），朝着它跳过去的方向，慢慢一明一暗（一秒半一个来回）。红框、那几排淡淡发红都拿掉
  const bs = g.boss, bj = petFx.bossJump && clock - petFx.bossJump.t < (TIMING.bossCrouch + TIMING.bossLeap) / 1000 ? petFx.bossJump : null;
  const tl = bj ? bj.to : bs && bs.jumpTo !== null && bs.jumpTo !== undefined ? bs.jumpTo : null;
  if (tl !== null) {
    const from = bj ? bj.from : g.bigCells[0], ang = Math.atan2(Math.floor(tl / 9) - Math.floor(from / 9), (tl % 9) - (from % 9)) + Math.PI / 2;
    D.foot(ctx, cellX(tl % 9) + L.cell, cellY(Math.floor(tl / 9)) + L.cell, L.cell * 2, ang, PAL.foe, 0.55 + 0.45 * Math.sin((clock * Math.PI * 2) / 1.5));
  }
  // 拖块时：这一下能打到它吗
  petFx.bossScared = false;
  if (drag && g.hand[drag.slot]) {
    const p = g.hand[drag.slot], sn = snap(p, drag.x, drag.y);
    if (core.canPlace(g.board, p, sn.r, sn.c)) {
      // 这一下凑满的那一排 / 那个大格，本身含不含大墨怪的格子（原来按「格子落在它那几排上」算，会误报）
      const b2 = g.board.slice();
      for (const [dr, dc] of p.cells) b2[(sn.r + dr) * 9 + sn.c + dc] = 1;
      petFx.bossScared = core.UNITS.some((u, ui) => core.unitFull(b2, ui) && u.some((k) => g.bigCells.includes(k))); // 段 1：堵着的排打不到头目
    }
  }
  // 开局演示（前 4 秒，还没放块时）：第一排从左到右一格格亮过去，扫到它，它一抖（段 3 已有；不用红）
  if (g.moves === 0 && clock - (petFx.bossDemo || 0) < 4) {
    if (!petFx.bossDemo) petFx.bossDemo = clock;
    const a = ((clock - petFx.bossDemo) % 2) / 2, r = rows[0];
    for (let c = 0; c < 9; c++) {
      if (c / 9 > a) break;
      if (g.board[r * 9 + c]) continue; // 大墨怪和已有的块上不画，免得挡住它
      ctx.globalAlpha = 0.5; block(cellX(c), cellY(r), L.cell, 1, 0); ctx.globalAlpha = 1;
    }
    if (a > 0.9) { petFx.bossHit = clock; }
  }
}
// 段 3 规则 4「开局先演」的画面（占位：借平时的爬、留墨、吐泥、头目跳；正式演法、演多久归段 4、6）。晚 0.5 秒开演，让盘面先进场
// 开局先演：放一次本事（只第 0 手、只一次）。段 7 C（R-216）：停的那 400 毫秒里手指先按到手上的块，就马上演（先演再拿块），不会被你那一手挤掉
function openNow() { g._openTried = true; const oev = g.openingAct(); if (oev) { T.rec('A', oev.opening); for (let k = 0; k < 81; k++) if (g.board[k] === CELL.BLOCK) colorAt[k] = g.color[k]; juiceOpening(oev); } }
function juiceOpening(ev) {
  const t0 = g._openAt ? clock : clock + 0.5; // 段 6：已经停够 400 了
  (ev.crawl || []).forEach((e) => { monSlide[e.to] = { from: e.from, t: t0 }; timeline.push({ t: t0, fn: () => P.sound('skitter', 0.5) }); });
  (ev.moss || []).forEach((e) => timeline.push({ t: t0 + 0.2, fn: () => { const x = cellX(e.k % 9) + L.cell / 2, y = cellY(Math.floor(e.k / 9)) + L.cell / 2; for (let n = 0; n < 6; n++) { const a2 = Math.random() * Math.PI * 2, v = 30 + Math.random() * 40; addFx({ kind: 'shard', x, y, vx: Math.cos(a2) * v, vy: Math.sin(a2) * v - 40, t: clock, life: 0.5, s: 3, col: PAL.TONES.mu.shade }); } } }));
  (ev.mudSpit || []).forEach((e, j) => spitMud(e, t0 + j * 0.1));
  if (ev.bossJump) bossJumpFx(ev.bossJump, t0, colorAt.slice());
  timeline.push({ t: t0 + 0.4, fn: () => syncCounters(counterSources(ev)) });
  { const kind = ev.opening, len = { crawl: 1400, moss: 1560, blocked: 1400, jump: 1600, spit: 1600 }[kind] || 1400, done = clock + len / 1000; g._openDone = done; } // 演多久（附录己）。段 7 C（全量设计第 292 条）：原来演完停 300 手上三块才滑上来、之前拖不动；现在块一直在、一直能拖，只记下演到几时
  if (ev.blockedFull && ev.blockedFull.length && g.team[0]) { const can = OPENS[baseOf(g.team[0].id)], at0 = ev.blockedFull[0].at, v = g.board[at0], fits = (v === CELL.METAL && can === 'metal') || (v === CELL.DIRT && can === 'dirt'); timeline.push({ t: t0 + 1.1, fn: () => petPose(fits ? 'nod' : 'look', dirTo(at0)) }); } // 满了不炸：带对的点头，带别的看一眼
  if (ev.blockedFull && ev.blockedFull.length) timeline.push({ t: t0, fn: () => { P.sound('deny', 0.5); haptic('light'); petFx.blockedAt = { cells: [].concat(...ev.blockedFull.map((b) => b.at)), t: clock }; } }); // 摆满被堵：障碍那格闪一下（闪法段 4）
}
function bossJumpFx(bj, t0, colors) {
  petFx.bossJump = { from: bj.from, to: bj.to, t: t0 };
  const land = t0 + (TIMING.bossCrouch + TIMING.bossLeap) / 1000, tl = bj.to, inner = [tl, tl + 1, tl + 9, tl + 10];
  timeline.push({ t: land, fn: () => { flash = Math.max(flash, 0.15); shake = Math.max(shake, 9); P.sound(SOUND_OF.stomp, 0.8); haptic('heavy'); } });
  (bj.crushed || []).forEach((k) => clearing.push({ k, ci: colors[k], t: land + (inner.includes(k) ? 0 : TIMING.stompRing / 1000), sp: 1 })); // 从里往外一圈圈碎（第 206 条）
}
// 正好填满的夸奖（R-075）：一道喷漆沿着这块的外沿描一圈（新皮肤：喷漆青，宽 4，220 毫秒；段 4 表第 13 行）→ 三个角上各炸一颗小爆炸星 →「叮」→ 右下角的宠物高兴地跳一下。一共不到 0.6 秒，不放字
// 这一下要是同时消了排，描圈和「闪两下」同时放，不另外加时间。冲锋关不夸（块块都正好填满）
function praise(ev) {
  const cells = ev.placed || [], set = new Set(cells), s = L.cell, edges = [];
  if (!cells.length) return;
  let sx = 0, sy = 0; cells.forEach((k) => { sx += cellX(k % 9) + s / 2; sy += cellY(Math.floor(k / 9)) + s / 2; }); const cx = sx / cells.length, cy = sy / cells.length;
  cells.forEach((k) => { const r = Math.floor(k / 9), c = k % 9, x = cellX(c), y = cellY(r);
    if (!set.has(k - 9) || r === 0) edges.push([{ x, y }, { x: x + s, y }]); if (!set.has(k + 1) || c === 8) edges.push([{ x: x + s, y }, { x: x + s, y: y + s }]);
    if (!set.has(k + 9) || r === 8) edges.push([{ x: x + s, y: y + s }, { x, y: y + s }]); if (!set.has(k - 1) || c === 0) edges.push([{ x, y: y + s }, { x, y }]); });
  const ang = (e) => { const a = Math.atan2((e[0].y + e[1].y) / 2 - cy, (e[0].x + e[1].x) / 2 - cx) + Math.PI * 0.75; return ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); };
  edges.sort((a, b) => ang(a) - ang(b));
  const rows = cells.map((k) => Math.floor(k / 9)), top = Math.min(...rows), bot = Math.max(...rows), tc = cells.filter((k) => Math.floor(k / 9) === top).map((k) => k % 9), bc = cells.filter((k) => Math.floor(k / 9) === bot).map((k) => k % 9);
  const corners = [{ x: cellX(Math.min(...tc)), y: cellY(top) }, { x: cellX(Math.max(...tc)) + s, y: cellY(top) }, { x: cellX(Math.max(...bc)) + s, y: cellY(bot) + s }];
  petFx.praise = { edges, corners, t: clock, tone: toneOf((ev._colors || colorAt)[cells[0]] !== undefined ? g.color[cells[0]] : 0) };
  timeline.push({ t: clock + TIMING.praiseStroke / 1000, fn: () => { P.sound(SOUND_OF.praise, 0.6); petFx.hopT = clock + 0.05; } });
  D.rec('praise', cx - 5, cy - 5, 10, 10);
}
function drawPraise() {
  const pr = petFx.praise; if (!pr) return;
  const a = clock - pr.t, st = TIMING.praiseStroke / 1000; if (a > TIMING.praiseTotal / 1000) { petFx.praise = null; return; }
  const n = pr.edges.length, upto = Math.min(1, a / st) * n, fade = a > 0.45 ? 1 - (a - 0.45) / 0.15 : 1;
  ctx.globalAlpha = Math.max(0, fade);
  ctx.strokeStyle = PAL.A.sprayCyan; ctx.lineWidth = 4; ctx.lineCap = 'round'; // 新皮肤（段 4 表第 13 行）：喷漆青描一圈，宽 4（规矩表第七节）
  pr.edges.forEach((e, i) => { if (i >= upto) return; const k = Math.min(1, upto - i); ctx.beginPath(); ctx.moveTo(e[0].x, e[0].y); ctx.lineTo(e[0].x + (e[1].x - e[0].x) * k, e[0].y + (e[1].y - e[0].y) * k); ctx.stroke(); });
  ctx.lineCap = 'butt'; D.rec('praiseRing', 0, 0, 0, 0, { col: PAL.A.sprayCyan, lw: 4 });
  if (a > st) pr.corners.forEach((c, i) => { const b = a - st - i * 0.04; if (b > 0 && b < 0.3) D.star(ctx, c.x, c.y, L.cell * (0.18 + 0.2 * Math.sin(Math.min(1, b / 0.15) * Math.PI / 2)), pr.tone); });
  ctx.globalAlpha = 1;
}
function spitMud(e, t0) {
  petFx.spitAt = petFx.spitAt || {}; petFx.spitAt[e.from] = t0;
  const tf = t0 + TIMING.spitLean / 1000;
  petInk.push({ from: { x: cellX(e.from % 9) + L.cell / 2, y: cellY(Math.floor(e.from / 9)) + L.cell / 2 }, toSlot: e.slot, t: tf, dur: TIMING.spitFly / 1000, mud: true });
  timeline.push({ t: tf + TIMING.spitFly / 1000, fn: () => { P.sound(SOUND_OF.spit, 0.6); haptic('light'); petFx.mudGrow = { slot: e.slot, t: clock + TIMING.spitSplat / 1000 }; const c = slotCenter(e.slot); for (let n = 0; n < 6; n++) { const a2 = Math.random() * Math.PI * 2, v = 40 + Math.random() * 60; addFx({ kind: 'shard', x: c.x, y: c.y, vx: Math.cos(a2) * v, vy: Math.sin(a2) * v - 40, t: clock, life: 0.25, s: 3 + Math.random() * 3, col: n % 2 ? PAL.foe.lit : PAL.inkBody }); } } });
}
function juicePets(ev, colorsBefore, piece) {
  (ev.crawlBlockedTo || []).forEach((b) => { monBump[b.from] = { to: b.to, t: clock }; const R = TIMING.reel; timeline.push({ t: clock + (R.bumpLean + R.bumpGo) / 1000, fn: () => { P.sound(SOUND_OF.bump2, 0.6); haptic('light'); bumpPop[b.to] = clock; } }); }); // 段 6：堵住演出来（580 毫秒，不拦操作）
  try { petReact(ev); } catch (err) { logErr('petReact', err); }
  try { teachAfter(ev, colorsBefore, piece); } catch (err) { logErr('teachAfter', err); }
  if (les && les.id === 'L06' && (ev.footprint || []).length) les.foot = { k: ev.footprint[0].to, t: clock };
  if (ev.crawlBlocked && ev.crawlBlocked.length) lessonOk('L06'); // 段 6：堵住过一次 = 「墨怪会爬，脚印可以堵」做对了
  // 先照原来的一套：放下弹一下、消掉的碎掉、收到的东西飞向顶上
  if (!ev.skill || (ev.units && ev.units.length)) juice(Object.assign({}, ev, { _colors: colorsBefore, newlyLit: [], revealed: [], center: false, crossbow: null, win: false, combo: ev.combo || 0, streak: ev.streak || 0, beat: ev.beat || (ev.skill ? (ev.units.length >= 2 ? 3 : 2) : 1) })); // 0.9.25 收拾：规则给的结果整张往下传，只改这几样（0.9.22 漏传 rushStep 就是一个字段一个字段抄出的错） // 技能块（0.9.12）只有吐丝补满了一排才走消除那一套，别的由 juicePK 演
  if (ev.fire) { const c = boxCenter(ev.fire.box); rings.push({ t: clock, big: false, at: c }); flash = 0.25; P.sound('combo3', 0.7); shake = Math.max(shake, 8); }
  // 0.9.17：墨怪爬（从原来那格蹦过去）、冒脚印、金属被啄碎、冲锋关补格子
  { const cr = ev.crawl || [], one = (TIMING.crawlCrouch + TIMING.crawlHop + TIMING.crawlLand) / 1000, gap = cr.length > 1 ? Math.min(TIMING.crawlGap / 1000, (TIMING.crawlCap / 1000 - one) / (cr.length - 1)) : 0; cr.forEach((e, j) => { const t0 = clock + 0.05 + j * gap; monSlide[e.to] = { from: e.from, t: t0 }; timeline.push({ t: t0 + TIMING.crawlCrouch / 1000, fn: () => P.sound('skitter', 0.4) }); }); }
  if (ev.footprint && ev.footprint.length) timeline.push({ t: clock + 0.2, fn: () => P.sound('skitter', 0.22) });
  (ev.metal || []).forEach((k) => { const x = cellX(k % 9) + L.cell / 2, y = cellY(Math.floor(k / 9)) + L.cell / 2; for (let n = 0; n < 12; n++) { const a2 = Math.random() * Math.PI * 2, v = 90 + Math.random() * 140; addFx({ kind: 'shard', x, y, vx: Math.cos(a2) * v, vy: Math.sin(a2) * v - 110, t: clock, life: 0.6, s: 3 + Math.random() * 4, col: PAL.brass.lit }); } shake = Math.max(shake, 5); P.sound(SOUND_OF.open, 0.6); haptic('medium'); });
  (ev.refill || []).forEach((k, j) => { cellIn[k] = clock + 0.3 + j * 0.006; });
  (ev.blast || []).forEach((k) => { const x = cellX(k % 9) + L.cell / 2, y = cellY(Math.floor(k / 9)) + L.cell / 2; for (let n = 0; n < 16; n++) { const a2 = Math.random() * Math.PI * 2, v = 100 + Math.random() * 160; addFx({ kind: 'shard', x, y, vx: Math.cos(a2) * v, vy: Math.sin(a2) * v - 140, t: clock, life: 0.7, s: 3 + Math.random() * 5, col: Math.random() < 0.5 ? PAL.TONES.jin.base : PAL.brass.lit }); } rings.push({ t: clock, big: false, at: { x, y } }); flash = Math.max(flash, 0.2); shake = Math.max(shake, 7); P.sound(SOUND_OF.open, 0.8); haptic('heavy'); }); // 小爆竹炸塌土堆
  (ev.mudSpit || []).forEach((e, j) => spitMud(e, clock + j * 0.1));
  if (ev.rushFix && !ev.rushBoard) playRushFix(ev.rushFix, clock + 0.25); // 0.9.22 每放一块，宠物都从右下角飞出去修一下剩下的
  if (ev.rushBurst) { const org = (ev.placed && ev.placed.length ? ev.placed : [40]); ev.rushBurst.forEach((k) => { const d = Math.min(...org.map((o) => Math.max(Math.abs(Math.floor(o / 9) - Math.floor(k / 9)), Math.abs((o % 9) - (k % 9))))); clearing.push({ k, ci: colorsBefore[k], t: clock + 0.06 + d * 0.03, sp: TIMING.rushSpeed }); }); timeline.push({ t: clock + 0.08, fn: () => { P.sound('dong', 0.75); flash = Math.max(flash, 0.25); shake = Math.max(shake, 8); haptic('heavy'); } }); } // 0.9.21 三块塞完：剩下的铜砖整盘炸开
  if (ev.rushBoard) { for (let k = 0; k < 81; k++) if (g.board[k] === CELL.BLOCK || g.board[k] === CELL.BRICK) { colorAt[k] = g.color[k]; cellIn[k] = clock + 0.45 + ((k % 9) + Math.floor(k / 9)) * 0.018; } timeline.push({ t: clock + 0.45, fn: () => { P.sound('deal', 0.6); haptic('light'); } }); playRushFix(ev.rushFix, clock + 0.55); } // 冲锋关整盘换新：从左上角一路铺过去，宠物马上飞上去修
  (ev.crawlClear || []).forEach((cc) => timeline.push({ t: clock + 0.45, fn: () => { const monAt = {}; cc.collected.filter((c) => c.what === 'monster').forEach((c) => { monAt[c.k] = { t: c.t || 'ink' }; }); scheduleClear(cc.cells, (ev.crawl || []).map((e) => e.to).filter((k) => cc.cells.includes(k)).concat(cc.cells.slice(0, 1)), colorsBefore, monAt, 1, false); P.sound('clear' + Math.min(4, Math.max(0, (g.streak || 1) - 1)), 0.7); if (Object.keys(monAt).length) setTimeout(() => P.sound('pop', 0.55), 250); shake = Math.max(shake, 5); flash = Math.max(flash, 0.15); haptic('medium'); } })); // 墨怪爬进去凑满：当场消
  if (ev.bossJumpPlan !== undefined) timeline.push({ t: clock + 0.15, fn: () => { P.sound('skitter', 0.5); haptic('medium'); } });
  juicePK(ev);
  if (ev.snug && !g.rush) praise(ev); // 段 4：正好填满的夸奖
  // 段 4：消一排，一点光从那排正中间飞到能量环（第 7 步 ringFlights）；原来「同色的块化成光点飞到宠物身上」拿掉
  if (ev.lit) { ev.lit.forEach((k, j) => setTimeout(() => P.sound('chain' + Math.min(12, g.evLit.size - ev.lit.length + j + 1), 0.6), j * 80)); }
  const burst = (k, col, n, sp) => { const x = cellX(k % 9) + L.cell / 2, y = cellY(Math.floor(k / 9)) + L.cell / 2; for (let i = 0; i < n; i++) { const a2 = Math.random() * Math.PI * 2, v = (sp || 100) * (0.6 + Math.random() * 0.8); addFx({ kind: 'shard', x, y, vx: Math.cos(a2) * v, vy: Math.sin(a2) * v - 90, t: clock, life: 0.55, s: 3 + Math.random() * 4, col }); } };
  const mark = (tab, k) => { petFx[tab] = petFx[tab] || {}; petFx[tab][k] = clock; };
  (ev.shellCrack || []).forEach((h) => { mark('shellHit', h.k); burst(h.k, PAL.grey, 10 * h.n + (h.left === 0 ? 12 : 0), h.left === 0 ? 220 : 160); burst(h.k, PAL.BASE.cream, 4, 120); P.sound(h.left === 0 ? 'combo2' : 'tap', 0.9); shake = Math.max(shake, h.left === 0 ? 6 : 4); haptic('medium'); }); // 甲掉一层：铁片飞出去；最后一层碎掉更响更大
  (ev.colorMiss || []).forEach((k) => { mark('colorMiss', k); P.sound('tap', 0.4); });
  (ev.eats || []).concat((ev.bossEats || []).map((k) => ({ k }))).forEach((e) => { burst(e.k, (blk(colorsBefore[e.k]) || blk(-1))[0], 9, 90); P.sound('pick', 0.7); haptic('medium'); }); // 被啃掉的块碎成渣
  (ev.moss || []).forEach((e) => burst(e.k, PAL.TONES.mu.shade, 6, 60));
  (ev.bombs || []).forEach((e) => { burst(e.k, PAL.brass.lit, 16, 200); e.cells.forEach((k) => burst(k, PAL.panel, 4, 60)); flash = Math.max(flash, 0.25); shake = Math.max(shake, 8); P.sound('combo4', 0.7); haptic('heavy'); });
  (ev.spawns || []).forEach((e, j) => { monIn[e.to] = clock + j * 0.08; burst(e.to, PAL.panelOn, 6, 80); P.sound(SOUND_OF.wave, 0.4); });
  (ev.armorBounce || []).forEach((k) => { petFx.armorBounce = petFx.armorBounce || {}; petFx.armorBounce[k] = clock; P.sound('tap', 0.7); });
  (ev.armorBreak || []).forEach((k) => { const x = cellX(k % 9) + L.cell / 2, y = cellY(Math.floor(k / 9)) + L.cell / 2; for (let n = 0; n < 8; n++) { const a2 = Math.random() * Math.PI * 2, sp = 80 + Math.random() * 120; addFx({ kind: 'shard', x, y, vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp - 100, t: clock + 0.4, life: 0.6, s: 4 + Math.random() * 4 }); } });
  if (ev.bossSpit !== undefined) {
    // 大墨怪往那一格吐一团墨（墨团划弧线飞过去）
    const from = { x: cellX(g.bigCells[0] % 9) + L.cell, y: cellY(Math.floor(g.bigCells[0] / 9)) + L.cell };
    petInk.push({ from, k: ev.bossSpit, t: clock + 0.1 });
    timeline.push({ t: clock + 0.1, fn: () => P.sound('combo2', 0.5) });
  }
  if (ev.bossJump) bossJumpFx(ev.bossJump, clock, colorsBefore);
  if (ev.bigHits.some((h) => !h.fire || (ev.skill && ev.skill.kind === 'fire'))) { // R-135：火苗烧的那一下不算挨打，头目不抖
    petFx.bossHit = clock; shake = Math.max(shake, 6); P.sound('thump', 0.75); haptic('medium'); // 头目挨打「嘭」
    // 碎掉的那颗红心飞出去
    const k0 = g.bigCells[0], x = cellX(k0 % 9) + L.cell, y = cellY(Math.floor(k0 / 9)) - 4;
    for (let n = 0; n < 8; n++) { const a2 = Math.random() * Math.PI * 2, sp = 90 + Math.random() * 120; addFx({ kind: 'shard', x, y, vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp - 120, t: clock, life: 0.6, s: 4 + Math.random() * 3 }); }
  }
  // 宠物一只只出手：头像跳一下 → 一道光连到棋盘 → 效果
  let t = clock + 0.3;
  // 宠物出手不打字（Cc 11-24：「直接让那只宠物从所在的位置跳出来，啃掉一些格子。这就是最直观的，不需要看字」）：
  // 宠物从头像的位置跳到棋盘上，一格一格把方块啃掉，啃完跳回去。几只宠物一只接一只上
  ev.petActs.forEach((act) => {
    if (act.kind === 'gift') return; // 段 4：攒满给技能块由能量环那一套演（闪两下 → 宠物跳 → 技能块冒出来），不再吐一颗火球进托盘
    const n = g.team.findIndex((p) => p.id === act.id);
    const from = petPos(n);
    const inkCells = new Set((act.lines || []).flatMap((l) => l.filled || []));
    const monAt = {}; (ev.collected || []).forEach((c) => { if (c.what === 'monster') monAt[c.k] = { t: c.t, col: c.col, hp: 0, cd: 0, tgt: null }; });
    // 啃的顺序：一排就从头到尾，一个大格就蛇形走
    let cells = act.cells.slice();
    if (act.kind === 'box') cells.sort((x, y) => { const rx = Math.floor(x / 9), ry = Math.floor(y / 9); return rx !== ry ? rx - ry : (rx % 2 ? (y % 9) - (x % 9) : (x % 9) - (y % 9)); });
    else cells.sort((x, y) => x - y);
    (ev.rocks || []).forEach((k) => { if (!cells.includes(k)) cells.push(k); });
    let pts = cells.map((k) => ({ x: cellX(k % 9) + L.cell / 2, y: cellY(Math.floor(k / 9)) + L.cell / 2 }));
    if (act.kind === 'gift') {
      pts = [slotCenter(3)];
    }
    if (!pts.length) pts = [{ x: L.bx + L.board / 2, y: L.by + L.board / 2 }];
    // 动作照它是什么东西：鸟飞过去一路啄（fly）、鼠跑过去一路啃（gnaw）、蚕爬过去一路吐丝补满再一起消（spin）、麒麟原地吐一颗火球进托盘（spit）
    const style = act.kind === 'row' ? 'fly' : act.kind === 'fill' ? 'spin' : act.kind === 'gift' ? 'spit' : 'gnaw';
    if (style === 'spin') { cells = act.cells.slice().sort((x, y) => x - y); pts = cells.map((k) => ({ x: cellX(k % 9) + L.cell / 2, y: cellY(Math.floor(k / 9)) + L.cell / 2 })); }
    if (!pts.length) pts = [{ x: L.bx + L.board / 2, y: L.by + L.board / 2 }]; // 没找到能下手的地方：跳到棋盘中间转一圈就回来
    const jump = style === 'spit' ? 0 : 0.3, per = cells.length ? Math.min(style === 'spin' ? 0.08 : 0.07, 0.65 / cells.length) : 0.45, ret = style === 'spit' ? 0 : 0.28;
    const run = { id: act.id, from, pts, t0: t, jump, per, ret, style, end: t + jump + Math.max(1, pts.length) * per + ret + (style === 'spin' ? 0.2 : 0), gift: act.kind === 'gift' };
    petRuns.push(run);
    const spinEnd = t + jump + cells.length * per + 0.15;
    cells.forEach((k, j) => {
      const reach = t + jump + j * per;
      const bite = style === 'spin' ? spinEnd : reach; // 蚕：一路补满，补完整排一起消
      ghosts.push({ k, t: bite, appear: inkCells.has(k) ? reach : 0, ci: colorsBefore[k] === undefined ? 0 : colorsBefore[k], ink: inkCells.has(k), rock: g.board[k] === CELL.EMPTY && (ev.rocks || []).includes(k), mon: monAt[k] || null });
      if (j % 2 === 0 && style !== 'spin') timeline.push({ t: bite, fn: () => { P.sound(style === 'fly' ? 'tap' : 'pick', 0.5); const x = cellX(k % 9) + L.cell / 2, y = cellY(Math.floor(k / 9)) + L.cell / 2; for (let c2 = 0; c2 < 4; c2++) { const a2 = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 90; addFx({ kind: 'shard', x, y, vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp - 60, t: clock, life: 0.45, s: 3 + Math.random() * 3 }); } } });
    });
    timeline.push({ t, fn: () => { P.sound(style === 'spit' ? 'combo2' : 'select', 0.6); if (act.rescue) flash = 0.3; } });
    if (style === 'spin') timeline.push({ t: spinEnd, fn: () => { P.sound('line', 0.7); flash = 0.12; } });
    timeline.push({ t: t + jump + cells.length * per, fn: () => { haptic('medium'); if (act.kind === 'box') { shake = Math.max(shake, 6); P.sound('combo3', 0.6); } } });
    t = run.end - 0.1;
  });
  timeline.push({ t, fn: () => { if (g.over && mode === 'play') endGame(); } });
  syncCounters(counterSources(ev)); // 段 4：计数器的数变了 → 有东西飞过去撞
  ringFlights(ev); // 段 4：消一排，一点光飞到能量环
}
// 宠物跳出来啃格子：起跳（抛物线）→ 沿着要啃的格子一格格走、嘴一张一合 → 跳回头像的位置
let petRuns = [];
// 0.9.21 冲锋关宠物自动出击（Cc 11-27：「换新棋盘宠物立马上去修，然后我就放放放，整个过程要特别流畅」）：画面上先多画一格，宠物飞过去修掉；不挡玩家，计时不停
let rushPatch = null, rushMud = null;
function playRushFix(fix, t0) {
  if (!fix || !g || !g.team || !g.team.length) return;
  const from = petPos(0), hitT = t0 + 0.26;
  const shards = (x, y, cols) => { for (let n = 0; n < 9; n++) { const a2 = Math.random() * Math.PI * 2, v = 80 + Math.random() * 120; addFx({ kind: 'shard', x, y, vx: Math.cos(a2) * v, vy: Math.sin(a2) * v - 90, t: clock, life: 0.5, s: 3 + Math.random() * 3, col: cols[n % cols.length] }); } };
  // 段 3 规则 9：五种修法。啄 / 烧 / 补都是飞到盘上那一格（补的那格画面先不画空，正式画法段 4、6）；转是跳到手上那块（先不画转歪）
  if (fix.kind === 'peck' || fix.kind === 'fire' || fix.kind === 'silk') {
    const k = fix.k, pt = { x: cellX(k % 9) + L.cell / 2, y: cellY(Math.floor(k / 9)) + L.cell / 2 };
    if (fix.kind !== 'silk') rushPatch = { k, until: hitT };
    petRuns.push({ id: fix.pet, from, pts: [pt], t0, jump: 0.26, per: 0.12, ret: 0.2, style: 'fly', end: t0 + 0.58, keep: true });
    timeline.push({ t: hitT, fn: () => { shards(pt.x, pt.y, [PAL.TONES.jin.shade, PAL.brass.base, PAL.greyDim]); P.sound(SOUND_OF.peck, 0.65); haptic('light'); } });
    timeline.push({ t: hitT + TIMING.reel.fixDingAt / 1000, fn: () => P.sound(SOUND_OF.fixDing, 0.6) }); // 段 6：修好以后 120 毫秒一声专门的叮（不和夸奖那声共用）
  } else {
    const sc = slotCenter(fix.slot);
    if (fix.kind === 'gnaw') rushMud = { slot: fix.slot, orig: fix.orig, piece: fix.piece, until: hitT };
    petRuns.push({ id: fix.pet, from, pts: [sc], t0, jump: 0.26, per: 0.12, ret: 0.2, style: 'gnaw', end: t0 + 0.58, keep: true });
    timeline.push({ t: hitT, fn: () => { shards(sc.x, sc.y, [PAL.TONES.jin.shade, PAL.TONES.jin.base]); P.sound('crunch', 0.6); haptic('light'); } });
    timeline.push({ t: hitT + TIMING.reel.fixDingAt / 1000, fn: () => P.sound(SOUND_OF.fixDing, 0.6) });
  }
}
// 托盘里这一块现在画成什么样：老鼠还没啃到之前，画多出一格泥的样子
const rushShow = (i, p) => (rushMud && g.rush && rushMud.slot === i && clock < rushMud.until && g.hand[i] === rushMud.orig ? rushMud.piece : p);
let petInk = []; // 大墨怪吐的墨团（飞行中）
let drainInk = []; // 墨怪冲宠物喷的墨团（0.9.8）
// 怪和宠物 PK 的画面（0.9.8，照 ../九宫消_宠物系统重做_20261125.md 第十三节）：技能块炸开、克住了、打不动、偷能量、下一波
function juicePK(ev) {
  const at = (k) => ({ x: cellX(k % 9) + L.cell / 2, y: cellY(Math.floor(k / 9)) + L.cell / 2 });
  const burst = (k, col, n, sp, delay) => { const c = at(k); for (let i = 0; i < n; i++) { const a2 = Math.random() * Math.PI * 2, v = (sp || 100) * (0.6 + Math.random() * 0.8); addFx({ kind: 'shard', x: c.x, y: c.y, vx: Math.cos(a2) * v, vy: Math.sin(a2) * v - 90, t: clock + (delay || 0), life: 0.55, s: 3 + Math.random() * 4, col }); } };
  if (ev.skill) {
    // 0.9.12 四种本事各演各的：啄 = 一格一格「笃」；啃手上 = 托盘那块掉渣；吐丝 = 绿丝绕成一团；火星 = 一团火
    const sk = ev.skill, col = blk(PG.PETS[sk.pet].color)[1];
    if (sk.hand !== undefined) {
      const c = slotCenter(sk.hand);
      for (let n = 0; n < 12; n++) { const a2 = Math.random() * Math.PI * 2, v = 60 + Math.random() * 90; addFx({ kind: 'shard', x: c.x, y: c.y - 10, vx: Math.cos(a2) * v, vy: Math.sin(a2) * v - 80, t: clock, life: 0.6, s: 3 + Math.random() * 3, col }); }
      P.sound('crunch', 0.8); haptic('medium'); // 啃「咔嚓」
    } else {
      const kind = sk.kind;
      if (kind === 'peck') P.sound('chirp', 0.6); // 0.9.18 每只宠物自己的叫声 + 招式声：铜雀「啾」+ 啄「笃笃笃」
      sk.cells.forEach((k, j) => { burst(k, kind === 'fire' ? PAL.TONES.tu.lit : col, kind === 'peck' ? 5 : 7, 120, j * 0.09); if (j) timeline.push({ t: clock + j * 0.09, fn: () => { haptic('light'); } }); });
      (sk.fill || []).forEach((k, j) => burst(k, col, 6, 70, j * 0.06));
      rings.push({ t: clock, big: false, at: at(ev.r * 9 + ev.c) });
      flash = Math.max(flash, 0.1); shake = Math.max(shake, 3);
      P.sound(kind === 'fire' ? 'bolt' : kind === 'silk' ? 'select' : 'peck', 0.75); haptic('medium');
    }
  }
  (ev.counter || []).forEach((c) => { burst(c.k, COL.brassLight, 18, 220); burst(c.k, PAL.BASE.cream, 6, 140); flash = Math.max(flash, 0.3); P.sound('shing', 0.7); haptic('medium'); }); // 克住了：金光「锵——」
  (ev.petMiss || []).forEach((m) => { petFx.petMiss = petFx.petMiss || {}; petFx.petMiss[m.k] = clock; burst(m.k, PAL.TONES.jin.base, 5, 70); P.sound('deny', 0.5); }); // 打不动：灰光挡住
  (ev.drain || []).forEach((d, j) => {
    const n = Math.max(0, g.team.findIndex((p) => p.id === d.id));
    const from = g.board[d.from] === CELL.BOSS ? { x: cellX(d.from % 9) + L.cell, y: cellY(Math.floor(d.from / 9)) + L.cell } : at(d.from);
    drainInk.push({ from, to: petPos(n), t: clock + 0.15 + j * 0.12, id: d.id, bomb: d.kind === 'bomb' });
  });
  if (ev.drain && ev.drain.length) timeline.push({ t: clock + 0.65, fn: () => haptic('heavy') }); // 被偷能量 = 被打：第一团墨打到宠物时重重震一下，几团只震一次
  if (ev.wave) petFx.waveJump = clock + 0.1;
  if (ev.wave) { ev.wave.cells.forEach((k, j) => { monIn[k] = clock + 0.15 + j * 0.09; burst(k, PAL.panelOn, 10, 120, 0.1 + j * 0.04); }); flash = Math.max(flash, 0.2); shake = Math.max(shake, 5); ev.wave.cells.forEach((k, j) => timeline.push({ t: clock + 0.15 + j * 0.09, fn: () => P.sound('plop', 0.5) })); timeline.push({ t: clock + 0.1, fn: () => haptic('medium') }); } // 下一波：一只只落进格子「啪嗒、啪嗒」
}
function petRunPos(run) {
  const tt = clock - run.t0;
  const arc = (a, b, k, h) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * h });
  if (tt < run.jump) return { ...arc(run.from, run.pts[0], tt / run.jump, 70), chomp: 0 };
  const eat = tt - run.jump, n = run.pts.length, eatDur = Math.max(1, n) * run.per;
  if (eat < eatDur) {
    const f = eat / run.per, i = Math.min(n - 1, Math.floor(f)), k = f - i;
    const a = run.pts[i], b = run.pts[Math.min(n - 1, i + 1)];
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - Math.abs(Math.sin(f * Math.PI)) * 8, chomp: Math.abs(Math.sin(f * Math.PI)) };
  }
  const k = Math.min(1, (eat - eatDur) / run.ret);
  return { ...arc(run.pts[n - 1], run.from, k, 50), chomp: 0 };
}
function drawPetRuns() {
  petRuns = petRuns.filter((r) => clock < r.end + 0.05);
  petRuns.forEach((r) => {
    if (clock < r.t0) return;
    if (r.style === 'spit') {
      // 麒麟原地张嘴，一颗火球划个弧线落进托盘
      const a = Math.min(1, (clock - r.t0) / Math.max(0.3, r.end - r.t0)), to = r.pts[0];
      const x = r.from.x + (to.x - r.from.x) * a, y = r.from.y + (to.y - r.from.y) * a - Math.sin(a * Math.PI) * 120;
      for (let n = 0; n < 5; n++) { ctx.globalAlpha = 0.5 - n * 0.09; ctx.fillStyle = PAL.TONES.tu.lit; ctx.beginPath(); ctx.arc(x - (to.x - r.from.x) * 0.03 * n, y + 8 * n, 12 - n * 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.fillStyle = PAL.brass.lit; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
      return;
    }
    const p = petRunPos(r);
    if (r.style === 'fly') {
      // 鸟：飞在格子上方，一下一下往下啄，翅膀扇
      const dip = p.chomp * 14, y = p.y - 20 + dip, flap = Math.sin(clock * 30) * 10;
      ctx.fillStyle = PAL.a(PAL.BASE.line, 0.18); ctx.beginPath(); ctx.ellipse(p.x, p.y + 20, 14, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = r.id === 'jinchique' ? COL.brassLight : blk(0)[1];
      petIcon(r.id, p.x, y, 44, 0, Math.abs(Math.sin(clock * 20)) * 0.15);
      // 段 4：尖嘴、翅膀不另画（整只一起动）
      return;
    }
    if (r.style === 'spin') {
      // 蚕：贴着格子爬，身后拖一根白丝
      const start = r.pts[0];
      ctx.strokeStyle = PAL.a(PAL.BASE.cream, 0.9); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.fillStyle = PAL.a(PAL.BASE.line, 0.25); ctx.beginPath(); ctx.ellipse(p.x, p.y + 20, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
      petIcon(r.id, p.x, p.y + Math.sin(clock * 20) * 2, 44, 0, 0);
      return;
    }
    // 鼠：落地跑，嘴一张一合地啃
    ctx.fillStyle = PAL.a(PAL.BASE.line, 0.25); ctx.beginPath(); ctx.ellipse(p.x, p.y + 24, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
    petIcon(r.id, p.x, p.y, 50, 0, p.chomp * 0.25);
    // 段 4：门牙拿掉（穿山甲用爪子），出手只靠整只压扁、跳
  });
}
const petOut = (id) => petRuns.some((r) => r.id === id && r.style !== 'spit' && !r.keep && clock >= r.t0 && clock < r.end); // keep：冲锋关飞出去的是分身，右下角的宠物留在原地

// 局里画面：被宠物打掉、还没轮到它碎的格子先照原样画着；竖射的箭；宠物连到棋盘的光（借用守城的那一套）
const _drawPetBoard = drawPetBoard;
drawPetBoard = function () {
  _drawPetBoard();
  ghosts = ghosts.filter((gh) => {
    if (clock >= gh.t) { clearing.push({ k: gh.k, t: clock, mon: !!gh.mon }); return false; }
    const x = cellX(gh.k % 9), y = cellY(Math.floor(gh.k / 9));
    if (gh.appear && clock < gh.appear) return true; // 蚕还没爬到：这格还空着
    if (gh.mon) drawMon(gh.mon, -1, x + L.cell / 2, y + L.cell / 2, L.cell * 0.4); // 被宠物咬之前，墨怪还是墨怪（原来画成它那格的旧颜色：金块）
    else if (gh.ink) { ctx.fillStyle = PAL.BASE.cream; ctx.fillRect(x + 4, y + 4, L.cell - 8, L.cell - 8); ctx.strokeStyle = COL.ink; ctx.lineWidth = 1.5; for (let q = 1; q < 4; q++) { ctx.beginPath(); ctx.moveTo(x + 4, y + 4 + q * (L.cell - 8) / 4); ctx.lineTo(x + L.cell - 4, y + 4 + q * (L.cell - 8) / 4); ctx.stroke(); } }
    else block(x, y, L.cell, 1, gh.ci);
    return true;
  });
  // 墨怪冲宠物喷的墨团（0.9.8）：从墨怪飞到宠物头像，落到就抖一下、能量条闪红
  drainInk = drainInk.filter((m) => { if (clock - m.t >= 0.5) { petFx.drained = petFx.drained || {}; petFx.drained[m.id] = clock; P.sound('pick', 0.6); return false; } return true; });
  drainInk.forEach((m) => {
    if (clock < m.t) return;
    const a = (clock - m.t) / 0.5, x = m.from.x + (m.to.x - m.from.x) * a, y = m.from.y + (m.to.y - m.from.y) * a - Math.sin(a * Math.PI) * 60;
    const r0 = m.bomb ? 12 : 8;
    ctx.fillStyle = PAL.panel; ctx.beginPath(); ctx.arc(x, y, r0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.TONES.jin.base; ctx.beginPath(); ctx.arc(x - 2, y - 2, r0 * 0.35, 0, Math.PI * 2); ctx.fill();
  });
  // 墨团飞过去
  petInk = petInk.filter((m) => clock - m.t < (m.dur || 0.45));
  petInk.forEach((m) => {
    if (clock < m.t) return;
    const a = Math.max(0, (clock - m.t) / (m.dur || 0.45)), sc = m.toSlot !== undefined ? slotCenter(m.toSlot) : null, tx = sc ? sc.x : cellX(m.k % 9) + L.cell / 2, ty = sc ? sc.y : cellY(Math.floor(m.k / 9)) + L.cell / 2;
    const x = m.from.x + (tx - m.from.x) * a, y = m.from.y + (ty - m.from.y) * a - Math.sin(a * Math.PI) * 50;
    ctx.fillStyle = PAL.inkBody; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = PAL.BASE.line; ctx.lineWidth = 1.5; ctx.stroke(); // 一团紫粉的泥（墨怪一家）
    ctx.fillStyle = m.mud ? PAL.brass.base : PAL.greyDim; ctx.beginPath(); ctx.arc(x - 3, y - 3, 3, 0, Math.PI * 2); ctx.fill();
  });
  colBolts = colBolts.filter((b) => clock - b.t < 0.5);
  colBolts.forEach((b) => {
    const a = (clock - b.t) / 0.5, x = L.bx + b.col * L.cell;
    const head = L.by + L.board + 40 - a * (L.board + 80);
    ctx.fillStyle = PAL.a(PAL.BASE.cream, (1 - a)); ctx.fillRect(x - 2, head, 4, 70);
    ctx.fillStyle = COL.brassLight; ctx.beginPath(); ctx.moveTo(x, head - 12); ctx.lineTo(x - 6, head); ctx.lineTo(x + 6, head); ctx.fill();
  });
  beams = beams.filter((b) => clock - b.t < 0.35);
  beams.forEach((b) => {
    const a = (clock - b.t) / 0.35;
    ctx.strokeStyle = b.col; ctx.globalAlpha = 1 - a; ctx.lineWidth = 6 * (1 - a) + 1;
    ctx.beginPath(); ctx.moveTo(b.from.x, b.from.y); ctx.lineTo(b.to.x, b.to.y); ctx.stroke();
    ctx.globalAlpha = 1;
  });
};
// 宠物关结算分两半（0.9.4，检验报告 A10：赢的那一下刷新页面，这关白打了）：
//   settlePet = 记账（经验、丹、进度、送宠物、存档），赢的那一手马上做；showPet = 换结算页、音效、过场，等宠物动画演完再做
function endPet() {
  if (!g._settled || !result) settlePet();
  showPet();
}
function settlePet() {
  g._settled = true;
  const st = g.stage;
  const r = { won: g.won, reason: g.reason, near: g.nearMiss(), caught: g.caught, gift: null, pay: null }; // caught 先留着：R-016（葫芦留不留）定之前结算页还画着葫芦
  const petReplay = petIdx < save.petStage; // 这关以前过过
  const practice = !!(save.tester && petIdx > save.petStage); // 测试员跳着玩还没打到的关：不改真进度、不给丹、不亮槽（Cc 11-28 定 A）
  if (g.won) {
    if (!practice) save.petStage = Math.max(save.petStage, petIdx + 1);
    if (st.gift && !save.pets[st.gift]) { // 送宠物时它自己叼着 1 颗丹；只送一次
      save.pets[st.gift] = EC.newPet(); save.petOrder.push(st.gift); r.gift = st.gift; if (!save.activePet) save.activePet = st.gift;
      save.petSeen[st.gift] = false; // 段 3 规则 2：还没看过出场（出场演完才擦；中途关掉，下次进章页补演）
      save.freshPet = save.freshPet || {}; save.freshPet[st.gift] = true; // 段 3 规则 3：新宠物第一次出战，表盘开局只差 1 格（哪一关都算）
    }
  }
  // 段 2 丹（丹细设计规则 2–6）：亮几个槽、给几颗、重打那一份，全由 economy.settle 算，丹进丹袋（玩家在宠物园挑喂谁）
  if (g.won) clearRun(); // 段 3 规则 11：这一局赢了，存盘删掉
  if (st.rush && g.won) g.rushSec = rushSec();
  if (!g._payRun || !g._payRun.won) g._payRun = runOf(g); // 同一局赢了只结算一次；输了以后看广告救命接着打赢的，重新结算（输的那次没动存档）
  r.pay = EC.settle(save, petIdx, st, g._payRun, today(), { practice });
  // 同一关连输几次（专属关连输两次，结算页给「借一只再来」）
  save.loss = save.loss || {}; if (g.won) delete save.loss[petIdx]; else save.loss[petIdx] = (save.loss[petIdx] || 0) + 1;
  persist();
  // 段 3 规则 2：赢了以后走哪几步（结算页的「继续」照它排过场）
  if (g.won) r.flow = FLOW.flowAfterWin({ boss: !!(st.goal && st.goal.boss), chapterEnd: petIdx % 10 === 9, gift: r.gift, first: !petReplay, owned: save.petOrder.length });
  result = r;
  g._settleInfo = { petReplay };
  // 试玩记录器（0.9.6，打磨流程第 0 步）：每打完一局记一行，给难度表的「真人」那一列用。设置里「复制试玩记录」拿走
  logPlay(false);
}
// 试玩记录器：每打完一局记一行（0.9.11 起中途退出也记一行 quit: 1，多记技能块用了几次、宠物救命几次）
function logPlay(quit) {
  if (!g || !g.pets || !g.stage || g.stage.evolve || g._logged) return;
  g._logged = true;
  T.rec(quit ? 'q' : 'E', ...(quit ? [] : [g.won ? 1 : 0]), g.moves, Math.round((P.now() - (g.startMs || P.now())) / 1000), Math.round(g.progressFrac() * 100));
  const ps = g.playStats, pt = g.team[0];
  save.playLog = save.playLog || [];
  save.playLog.push({
    lv: petIdx + 1, won: g.won ? 1 : 0, quit: quit ? 1 : 0, moves: g.moves, sec: Math.round((P.now() - (g.startMs || P.now())) / 1000),
    firstClear: ps.firstClear, firstGoal: ps.firstGoal, maxDry: ps.maxDry, prog: Math.round(g.progressFrac() * 100),
    petActs: Object.values(g.petActsTotal).reduce((a, b) => a + b, 0), petGoals: ps.goalsByPet, myGoals: ps.goalsByPlayer,
    skills: g.skillUses || 0, rescues: g.rescues || 0, wave: g.waveNo || 0, slots: (result && result.pay && result.pay.slots) || 0, dan: (result && result.pay && result.pay.total) || 0, lent: g.lent ? 1 : 0, rushSec: g.rushSec !== undefined ? Math.round(g.rushSec) : undefined, ads: g.adsUsed || 0,
    pet: pt ? pt.id : '', petLv: pt ? pt.lv : 0, resumed: g._resumes || undefined, ver: VERSION, t: new Date().toISOString().slice(0, 16),
  });
  if (save.playLog.length > 400) save.playLog.splice(0, save.playLog.length - 400);
  g._logRow = save.playLog.length - 1;
  if (!live) UP.levelEnd(save.playLog[g._logRow], g); // 这一关的摘要报 We分析（放映室实景段用的是临时存档，演的输赢不报：合上传线时补，原来 L19 / L20 / O11 会报出假的 level_end）
  persist();
}
function showPet() {
  if (!result) settlePet(); // 保险：没有结果就先结账（0.9.14）
  const st = g.stage, r = result, petReplay = g._settleInfo ? g._settleInfo.petReplay : false;
  mode = 'over';
  if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; }
  if (r.won && st.goal && st.goal.boss) P.bgm.outro(Math.floor(petIdx / 10) + 1); else P.bgm.stop(); // 打完头目收一句安静尾声
  if (!g.won) { P.sound('lose', 0.6); say('堵住了'); }
  // 段 3 规则 2（Cc 11-27，全量设计 145）：结算页先只讲这一关。过章、新宠物出场挪到结算页「继续」之后（afterWinFlow）。东西上面已经入账了，跳过也不丢
  // 段 5：「进化了」的旧板子走不到了（进化在宠物园），删掉
  playCuts();
}
// 段 3 规则 2：结算页「继续」以后照 flowAfterWin 剩下的步子走：过章过场 → 新宠物出场 → 记下「教换宠物」（下一关的进关卡片上演）→ 回宠物园（Cc 11-24「每一关过完必定回营地」，再从宠物园去下一关的关牌）
// 出场动画、教换宠物的手指是占位的画法，正式的在段 6（R-097）
function afterWinFlow() {
  const r = result, steps = (r && r.flow) || [];
  // 段 5（R-184，Cc 11-30 定 A）：第 1 关打完还没有宠物——只这一次，结算完直接出第 2 关的关牌，不进空园子；第 2 关拿到小铜雀起每关回宠物园
  if (!save.petOrder.length && PLV[petIdx + 1]) { T.rec('b', 'skipEmptyCamp'); newPetLevel(petIdx + 1); playCuts(); return; }
  if (steps.includes('chapterClear')) CUT.chapterClear(Math.floor(petIdx / 10));
  if (steps.includes('petEntrance') && r.gift) entranceQ.push(r.gift); // 段 6：出场走闸门（宠物园页面上，章末壁画放完以后）
  if (steps.includes('switchTeach') && r.gift) { save.switchTeach = { id: r.gift, step: 0 }; persist(); }
  openCamp();
  playCuts();
}
// 输了以后右边那个小按钮：丹够升级就是「宠物园」（亮边一明一暗 + 一颗丹），不然是「章页」（0.9.16，Cc：「卡在第十关，退不回园子里去喂宠物了」）
// 段 6（第 113 条的画法）：救命按钮上画小电视 + 圆箭头；按钮右上角 3 个小点 = 这一关还能救几次（用掉的灰）。点小点 → 救命的壁画 M14
function reviveBtn(r1) { const n = Math.max(0, C.adMax - (g.adsUsed || 0)); drawIcon('tv', r1.x + r1.w * 0.38, r1.y + r1.h / 2, r1.h * 0.7, COL.text); ctx.strokeStyle = COL.text; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r1.x + r1.w * 0.64, r1.y + r1.h / 2, r1.h * 0.2, -Math.PI * 0.3, Math.PI * 1.4); ctx.stroke(); const rd = LY.rect('over.dots'); for (let i = 0; i < C.adMax; i++) { ctx.fillStyle = i < n ? PAL.brass.lit : PAL.greyDim; ctx.beginPath(); ctx.arc(rd.x + rd.w * (i + 0.5) / C.adMax, rd.y + rd.h / 2, rd.h * 0.38, 0, Math.PI * 2); ctx.fill(); } D.rec('reviveDots', rd.x, rd.y, rd.w, rd.h, { lit: n, of: C.adMax }); buttons.push({ id: 'reviveDots', x: rd.x - 4, y: rd.y, w: rd.w + 8, h: rd.h + 4, fn: () => tapShow('M14') }); }
function lossSideBtn(r) {
  if (canLevelAny()) {
    button('toGarden', r.x, r.y, r.w, r.h, '宠物园', { size: 16, bg: COL.wood, hot: true, fn: () => { clearRun(); openCamp(); } });
    danOrb(r.x + 14, r.y + r.h / 2, 8);
  } else button('tomap', r.x, r.y, r.w, r.h, '地图', { size: 17, bg: COL.woodDark, fn: () => { clearRun(); mode = 'map'; } }); // 段 3：输了回地图 = 放弃这一盘
}
// ---------- 段 5 第 5 步：结算（细设计三-3，R-083、R-084）----------
// 赢：一块板三样——3 个大丹槽（新亮的金、这关以前就拿过的暗金、没亮的灰；难关叠 2、头目叠 3）→ 丹从槽里一颗颗飞进「丹袋」计数器，每颗撞一下数加 1 → 一个按钮回宠物园（画出战的那只；丹够给谁升级时亮边一明一暗）。
// 赢的那一下（板出来之前 0.6 秒）：盘面暗下来，出战的宠物跳到盘面正中、喷漆沿着它描一圈（顶替被盖住的「过关！」）。随时可以点按钮，东西早就入账了。
// 输：出战的宠物低着头掉一滴眼泪；「还差」计数器；「再试一次」大按钮；下面一排两个小按钮（左：救命或请帮手，右：回章页或宠物园）。冲锋关输了只有「再试一次」和右边那个。
// 不放：新宠物（第 145 条）、抓到几只、「×N」、经验条、进度条、字
let overFx = null; // { r, before, coins: [{ from, t0, n, done }], hits }
let winSndAt = -9; // 过关的声音什么时候放过（赢的那一手已经放了就不再放）
function overCoinsFor(r, slotPos, center) {
  const pay = r.pay || {}, per = pay.perSlot || 1, nNew = (pay.lit || []).filter((x) => x === 'new').length;
  const fromSlots = Math.min(nNew * per, pay.slotPay || 0), coins = [];
  let k = 0;
  (pay.lit || []).forEach((st, s) => { if (st !== 'new') return; for (let j = 0; j < per && k < fromSlots; j++) coins.push({ from: slotPos[s], n: k++ }); });
  for (let j = 0; j < (pay.total || 0) - fromSlots; j++) coins.push({ from: center, n: k++, extra: true }); // 第一次拿满多的那 1 颗、今天重打给的丹：从板子正中冒出来
  return coins;
}
function drawPetOver() {
  const age = clock - overAt, r = result, won = r.won, u = LY.u();
  const scr0 = LY.frame('screen'), bf = LY.frame('board');
  const VR = PAL.roles(DK); ctx.fillStyle = PAL.a(VR.veil, Math.min(VR.veilAlpha, age * 2)); ctx.fillRect(scr0.x, scr0.y, scr0.w, scr0.h); // 新皮肤第 4 块：后面盖纸底色六成（头目关还暗着时深墨五成五；规矩表第五节第 2 条），原来墨线 62% / 85%
  D.rec('overVeil', scr0.x, scr0.y, scr0.w, scr0.h, { col: VR.veil, a: Math.round(Math.min(VR.veilAlpha, age * 2) * 100) / 100 });
  if (won) drawWinSpray(age, scr0);
  const pid = g.team[0] && g.team[0].id;
  if (won) { // 赢的那一下：宠物从宠物格跳到盘面正中、喷漆描一圈（600 毫秒）
    if (!r._win) { r._win = true; if (clock - winSndAt > 2) { P.sound('win', 0.8); winSndAt = clock; } }
    const k = Math.min(1, age / (TIMING.winMoment / 1000)), cx = bf.x + bf.w / 2, cy = bf.y + bf.h * 0.45, from = pid ? ringCenter() : { x: cx, y: cy };
    const e = 1 - Math.pow(1 - Math.min(1, k / 0.6), 2), px = from.x + (cx - from.x) * e, py = from.y + (cy - from.y) * e - Math.sin(e * Math.PI) * bf.h * 0.18, sz = 64 * u * (0.7 + 0.3 * e);
    const fade = age < 0.85 ? 1 : Math.max(0, 1 - (age - 0.85) / 0.3);
    if (fade > 0) {
      ctx.save(); ctx.globalAlpha = fade;
      if (pid) petIcon(pid, px, py, sz, 0, k >= 0.6 ? Math.max(0, Math.sin((k - 0.6) / 0.4 * Math.PI)) * 0.5 : 0); else D.star(ctx, px, py, sz * 0.5 * e, PAL.TONES.jin);
      const pr = Math.max(0, Math.min(1, (age - 0.3) / (TIMING.praiseStroke / 1000))), pts = []; for (let n = 0; n <= 18; n++) { const a = -Math.PI / 2 + (n / 18) * Math.PI * 2.1; pts.push({ x: cx + Math.cos(a) * sz * 0.72, y: cy + Math.sin(a) * sz * 0.72 }); }
      if (pr > 0) { D.stroke(ctx, pts, 6 * u, pid ? petTone(pid).lit : PAL.brass.lit, pr); D.rec('spray', cx - sz * 0.72, cy - sz * 0.72, sz * 1.44, sz * 1.44, { fly: true }); }
      ctx.restore();
      D.rec('winPet', px - sz / 2, py - sz / 2, sz, sz, { fly: true });
    }
  }
  const wait = won ? 0.6 : 0.35, ra = Math.max(0, Math.min(1, (age - wait) / (TIMING.overRise / 1000)));
  if (age < wait) return;
  const re = 1 - Math.pow(1 - ra, 3);
  const P0 = LY.rect('over.panel', won ? null : 'lose');
  D.rec('layer', P0.x, P0.y, P0.w, P0.h, { name: 'over' });
  ctx.save(); ctx.globalAlpha = re; ctx.translate(0, (1 - re) * (P0.h * 0.5));
  panel(P0.x, P0.y, P0.w, P0.h);
  if (won) drawWinPanel(r, age - wait - TIMING.overRise / 1000, u);
  else drawLosePanel(r, u);
  if (won) drawWinTapes(P0, age - wait - TIMING.overRise / 1000, u); else drawLoseDrips(P0, age - wait, u); // 新皮肤第 4 块：赢的板贴粉青两条胶带、输的板上沿淌 3 道墨（第五节第 3 条：每张卡最多一种装饰）
  ctx.restore();
  if (PLAYTEST) { // 试玩版：一关打完就点得到的两个按钮（贴内容底，左边让开笔）
    const rT = LY.rect('over.test'), nLog = (save.playLog || []).length;
    button('overSendLog', rT.x, rT.y, rT.w * 0.66 - 4, rT.h, copyMsg && clock - copyMsg.t < (copyMsg.dur || 2.5) ? copyMsg.text : '把试玩记录发给 Cc（' + nLog + ' 局）', { size: 14, kind: 'sub', hot: true, fn: sendPlayLog });
    button('overCopyLog', rT.x + rT.w * 0.66 + 4, rT.y, rT.w * 0.34 - 4, rT.h, '复制文字', { kind: 'sub', size: 13, fn: copyPlayLog });
  }
}
// ---------- 新皮肤第 4 块：结算的装饰（《风格规矩表 1.0》第五节第 3 条、第七节「过关」「没过关」）。板子不倾斜（Claude 定：倾斜会让板里按钮的点击范围跟着歪）----------
// 过关：停 120 → 屏幕左下、右下各斜着喷一道喷漆（一粉一青，宽 60、长 200，240 毫秒喷出去），600–900 毫秒收回去（缩，不变淡）
function drawWinSpray(age, F) {
  const t = age * 1000 - 120; if (t < 0 || age > 0.9) return; const u = LY.u(), k = Math.min(1, t / 240), out = age > 0.6 ? Math.min(1, (age - 0.6) / 0.3) : 0;
  [[F.x + 6 * u, F.y + F.h - 30 * u, -Math.PI / 4, PAL.A.sprayPink], [F.x + F.w - 6 * u, F.y + F.h - 30 * u, -Math.PI * 3 / 4, PAL.A.sprayCyan]].forEach(([x0, y0, ang, col], n) => {
    const L2 = 200 * u * k, W0 = 60 * u * (1 - out), x1 = x0 + Math.cos(ang) * L2, y1 = y0 + Math.sin(ang) * L2, nx = -Math.sin(ang), ny = Math.cos(ang); if (W0 < 1 || L2 < 1) return;
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x0 + nx * W0 * 0.12, y0 + ny * W0 * 0.12); ctx.lineTo(x1 + nx * W0 * 0.5, y1 + ny * W0 * 0.5); ctx.arc(x1, y1, W0 * 0.5, ang + Math.PI / 2, ang - Math.PI / 2, true); ctx.lineTo(x0 - nx * W0 * 0.12, y0 - ny * W0 * 0.12); ctx.closePath(); ctx.fill(); // 一道喷漆：起笔细、喷到头最宽（圆头）
    for (let i = 0; i < 6; i++) { const q = 0.35 + i * 0.12, d = (i % 2 ? 1 : -1) * W0 * (0.55 + (i % 3) * 0.12); ctx.beginPath(); ctx.arc(x0 + Math.cos(ang) * L2 * q + nx * d, y0 + Math.sin(ang) * L2 * q + ny * d, (2 + (i % 3)) * u * (1 - out), 0, Math.PI * 2); ctx.fill(); } // 边上溅几个小圆点
    D.rec('winSpray', Math.min(x0, x1) - W0, Math.min(y0, y1) - W0, Math.abs(x1 - x0) + W0 * 2, Math.abs(y1 - y0) + W0 * 2, { col, k: Math.round(k * 100) / 100, fly: true });
  });
}
// 赢的板：板升上来以后「啪、啪」贴上两条胶带（每条 80 毫秒：从 1.4 倍拍下来）。粉的逆时针 8 度贴左上角、青的顺时针 7 度贴右上角，各一半露在板外
function drawWinTapes(P0, t, u) {
  [[P0.x + 22 * u, P0.y + 2 * u, -8, PAL.A.sprayPink], [P0.x + P0.w - 22 * u, P0.y + 2 * u, 7, PAL.A.sprayCyan]].forEach(([x, y, deg, col], n) => {
    const k = (t * 1000 - n * 80) / 80; if (k < 0) return; const sc = k < 1 ? 1.4 - 0.4 * k : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); D.tape(ctx, 0, 0, 60 * u, 26 * u, deg * Math.PI / 180, col); ctx.restore();
    D.rec('overTape', x - 30 * u, y - 13 * u, 60 * u, 26 * u, { col, deg });
  });
}
// 输的板：上沿淌 3 道墨（墨滴色，宽 6–10、长 14–30），板升上来时一起往下淌 400 毫秒。不用粉青
function drawLoseDrips(P0, t, u) {
  const k = Math.max(0, Math.min(1, t / 0.4)), e = 1 - Math.pow(1 - k, 2); ctx.fillStyle = PAL.A.inkDrip;
  [[0.24, 8, 26], [0.31, 6, 14], [0.72, 10, 30]].forEach(([fx, w, len]) => { const x = P0.x + P0.w * fx, L2 = len * u * e, ww = w * u; ctx.beginPath(); ctx.moveTo(x - ww / 2 - 3 * u, P0.y + 1); ctx.lineTo(x + ww / 2 + 3 * u, P0.y + 1); ctx.lineTo(x + ww / 2, P0.y + 4 * u); ctx.lineTo(x + ww / 2, P0.y + 4 * u + L2); ctx.arc(x, P0.y + 4 * u + L2, ww / 2, 0, Math.PI); ctx.lineTo(x - ww / 2, P0.y + 4 * u); ctx.closePath(); ctx.fill(); });
  D.rec('overDrip', P0.x, P0.y, P0.w, 34 * u, { k: Math.round(k * 100) / 100 });
}
// 丹槽亮的那一下：周围 8 道放射短线（宽 5、长 16，粉青交替），往外飞 300 毫秒收掉
function slotRays(x, y, rad, ta, u) {
  if (ta <= 0 || ta >= 1) return; const out = rad + (6 + 14 * ta) * u, len = 16 * u * (1 - ta * 0.8);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 5 * u * (1 - ta * 0.5);
  for (let n = 0; n < 8; n++) { const a = n * Math.PI / 4 + Math.PI / 8; ctx.strokeStyle = n % 2 ? PAL.A.sprayCyan : PAL.A.sprayPink; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * out, y + Math.sin(a) * out); ctx.lineTo(x + Math.cos(a) * (out + len), y + Math.sin(a) * (out + len)); ctx.stroke(); }
  ctx.restore(); D.rec('slotRays', x - out, y - out, out * 2, out * 2, { fly: true });
}
function drawWinPanel(r, t, u) {
  const pay = r.pay || { lit: ['off', 'off', 'off'], perSlot: 1, total: 0 }, per = pay.perSlot || 1;
  const rS = LY.rect('over.slots'), rad = 15 * u, gap = 52 * u, cy = rS.y + rS.h / 2 + (per - 1) * rad * 0.31, cx = rS.x + rS.w / 2;
  const slotPos = [0, 1, 2].map((n) => ({ x: cx + (n - 1) * gap, y: cy - (per - 1) * rad * 0.62 }));
  for (let n = 0; n < 3; n++) { // 丹槽一个个亮（各隔 280 毫秒），一声比一声高
    const ta = (t - n * TIMING.slotGap / 1000) / 0.3, on = pay.lit[n] !== 'off' && ta > 0;
    const sc = on ? Math.min(1, ta) * (1 + 0.35 * Math.max(0, 1 - Math.abs(ta - 1) * 3)) : 1;
    if (on && !r['_st' + n]) { r['_st' + n] = true; P.sound(SOUND_OF['slotOn' + (n + 1)] || 'chain' + (4 + n * 2), 0.7); haptic('light'); }
    danSlot(cx + (n - 1) * gap, cy, rad * Math.max(0.3, sc), per, on ? pay.lit[n] : 'off');
    if (on) slotRays(cx + (n - 1) * gap, cy, rad, ta, u); // 新皮肤第 4 块
    D.rec('dan', cx + (n - 1) * gap - rad, cy - rad, rad * 2, rad * 2, { k: n, on: on ? 1 : 0 });
  }
  // 丹袋：丹 + 你现在一共几颗；数不会自己变，丹飞过来撞上才加
  const rB = LY.rect('over.bag'), before = (save.dan || 0) - (pay.total || 0);
  if (!overFx || overFx.r !== r) { overFx = { r, before, coins: null, hits: 0 }; D.counter.reset('over_bag', before); }
  D.counter.draw(ctx, 'over_bag', rB.x + rB.w / 2 - rB.h * 1.125, rB.y, rB.h, counterIcon('dan'));
  const lastLit = Math.max(0, pay.lit.reduce((a, x, n) => (x !== 'off' ? n : a), 0));
  const t0 = lastLit * TIMING.slotGap / 1000 + 0.3 + 0.2; // 亮完以后 200 毫秒开始飞
  if (!overFx.coins) overFx.coins = overCoinsFor(r, slotPos, { x: cx, y: rB.y - 10 }).map((c) => Object.assign(c, { t0: t0 + c.n * TIMING.danGap / 1000 + (c.extra ? 0.25 : 0) }));
  const bp = D.counter.pos.over_bag, to = bp ? { x: bp.cx, y: bp.cy } : { x: cx, y: rB.y };
  overFx.coins.forEach((c) => {
    const a = (t - c.t0) / ((TIMING.flyPop + TIMING.flyTravel) / 1000);
    if (a >= 1) { if (!c.done) { c.done = true; overFx.hits++; D.counter.hit('over_bag', overFx.before + overFx.hits); P.sound(SOUND_OF.danIn + Math.min(10, overFx.hits), 0.45); haptic('light'); } return; }
    if (a < 0) return;
    const e = a * a, mx = (c.from.x + to.x) / 2, my = Math.min(c.from.y, to.y) - 40 * u, x = (1 - e) * (1 - e) * c.from.x + 2 * (1 - e) * e * mx + e * e * to.x, y = (1 - e) * (1 - e) * c.from.y + 2 * (1 - e) * e * my + e * e * to.y;
    danOrb(x, y, 8 * u * (a < 0.15 ? 1 + a * 2 : 1));
  });
  // 回宠物园：按钮上画出战的那只（第 1 关打完还没宠物：直接去第 2 关的关牌，画 ▶，R-184）
  const rG = LY.rect('over.go'), can = canLevelAny(), allIn = overFx.coins.every((c) => c.done);
  const gid = g.team[0] && ownedOf(g.team[0].id), toCard = !save.petOrder.length; // 画这一关出战的那只（送的新宠物不在板上露面，第 145 条）
  const shC = button('tocamp', rG.x, rG.y, rG.w, rG.h, toCard ? '开打' : '', { size: 28, hot: can && allIn, fn: () => { if (!toCard && canLevelAny()) lessonOk('O02'); afterWinFlow(); } });
  if (!toCard && canLevelAny() && !lesOk('O02') && t > 0.6) { if (!g._o02) { g._o02 = true; teachShow('O02'); } const ph = ((clock * 1000) % 1200) / 1000, tap = ph < 0.2 ? 0 : ph < 0.48 ? Math.sin(((ph - 0.2) / 0.28) * Math.PI) : 0; drawHand(rG.x + rG.w * 0.62, rG.y + rG.h * 0.6, tap); } // 段 6（O02）：丹够升级，头一回手指点「回宠物园」
  const hop = can && allIn ? Math.abs(Math.sin(clock * 4)) * 4 : 0, bx = rG.x + rG.w / 2 + shC.dx, by = rG.y + rG.h / 2 - hop + shC.dy;
  if (gid) petIcon(gid, bx, by, rG.h * 0.8, 0, 0);
  else if (!toCard) { ctx.strokeStyle = PAL.TONES.mu.shade; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let n = -1; n <= 1; n++) { ctx.beginPath(); ctx.moveTo(bx - 14 + n * 9, by + 12); ctx.lineTo(bx - 14 + n * 9 + n * 3, by - 2 - Math.abs(n) * -4); ctx.stroke(); } ctx.lineCap = 'butt'; danOrb(bx + 14, by + 4, 9); } // 这一关没带宠物（第 2 关）：画园子（几根草）+ 一颗丹，不画刚送的那只
  // 丹够升级：按钮上的高光条一明一暗（新皮肤第 3 块：原来的黄铜亮边，hot 在上面 button 里）
}
function drawLosePanel(r, u) {
  const pid = g.team[0] && g.team[0].id, rP = LY.rect('over.pet');
  if (pid) { // 出战的宠物低着头，掉一滴眼泪
    // 0.9.27（全量设计第 275 条③）：这辈子第一次输，板出来的那 0.6 秒里它再低一下头、抬头看你一眼，然后回到低着头的样子。只看不指、不拦操作；救命 / 请帮手的壁画和手指等它看完才出（见下面）
    if (!save.lossLook && g._look === undefined) { g._look = clock; save.lossLook = 1; persist(); }
    const lk = g._look === undefined ? 1 : (clock - g._look) / (TIMING.retain.lossLook / 1000), sm = (e) => e * e * (3 - 2 * e);
    let rot = 0.12, dy = 0, sc = 1, al = 0.8;
    if (lk < 1) {
      if (lk < 0.35) { const e = sm(lk / 0.35); rot = 0.12 + 0.2 * e; dy = 3 * e; } // 再低一下头
      else if (lk < 0.5) { rot = 0.32; dy = 3; }
      else if (lk < 0.75) { const e = sm((lk - 0.5) / 0.25); rot = 0.32 - 0.42 * e; dy = 3 - 7 * e; sc = 1 + 0.06 * e; al = 0.8 + 0.2 * e; } // 抬起头看你
      else if (lk < 0.9) { rot = -0.1; dy = -4; sc = 1.06; al = 1; }
      else { const e = sm((lk - 0.9) / 0.1); rot = -0.1 + 0.22 * e; dy = -4 + 4 * e; sc = 1.06 - 0.06 * e; al = 1 - 0.2 * e; } // 回到低着头
    }
    ctx.save(); ctx.globalAlpha *= al; ctx.translate(rP.x + rP.w / 2, rP.y + rP.h / 2 + 4 + dy); ctx.rotate(rot); ctx.scale(sc, sc); petIcon(pid, 0, 0, rP.h * 0.8, 0, 0); ctx.restore();
    if (g._look !== undefined) D.rec('lossLook', rP.x, rP.y, rP.w, rP.h, { k: Math.round(Math.min(1, lk) * 100) / 100, on: lk < 1 ? 1 : 0, rot: Math.round(rot * 100) / 100 });
    const tx = rP.x + rP.w * 0.78, ty = rP.y + rP.h * 0.35 + ((clock * 30) % (rP.h * 0.4)); ctx.fillStyle = PAL.TONES.mu.lit; ctx.beginPath(); ctx.moveTo(tx, ty - 6); ctx.quadraticCurveTo(tx + 6, ty + 2, tx, ty + 4); ctx.quadraticCurveTo(tx - 6, ty + 2, tx, ty - 6); ctx.fill();
  }
  // 还差：任务的那样东西 + 还差几个
  const rL = LY.rect('over.left'), left = g.goalLeft(), key = goalKeysOf()[0];
  if (key) { const id = 'over_left'; D.counter.reset(id, left[key] || 0); D.counter.draw(ctx, id, rL.x + rL.w / 2 - rL.h * 1.125, rL.y, rL.h, counterIcon(key)); }
  const rA = LY.rect('over.again');
  button('again', rA.x, rA.y, rA.w, rA.h, '再试一次', { size: 24, fn: () => { clearRun(); newPetLevel(petIdx); } }); // 段 3：输了点「再试一次」= 放弃这一盘
  // 0.9.12 / 段 3 规则 10：连输两次、盘上有带着的这只打不开的障碍、自己又有打得开的那只 → 请它来帮忙（最少按 3 级）
  const lost2 = save.loss && save.loss[petIdx] >= 2;
  const helper = lost2 && g.team[0] && !g.rush ? PG.helperFor(g.stage, g.team[0].id, save.petOrder) : null;
  const bestId = helper ? ownedOf(helper) : null, canRevive = !g.rush && g.adsUsed < C.adMax;
  const side1 = !g.rush && (bestId || canRevive);
  if (side1) {
    const r1 = LY.rect('over.side1');
    if (bestId) { // 请帮手：按钮上画「那只宠物 + 它打得开的障碍」，不写字
      button('lend', r1.x, r1.y, r1.w, r1.h, '', { kind: 'sub', hot: true, fn: () => { lessonOk('L20'); newPetLevel(petIdx, false, 3, bestId); } });
      petIcon(bestId, r1.x + r1.w * 0.36, r1.y + r1.h / 2, r1.h * 0.8, 0, 0);
      const ob = OPENS[baseOf(bestId)]; if (ob) D.tile(ctx, ob, r1.x + r1.w * 0.62, r1.y + r1.h / 2 - r1.h * 0.28, r1.h * 0.56, 'lit');
    } else { button('revive', r1.x, r1.y, r1.w, r1.h, '', { kind: 'sub', hot: true, fn: () => continueAfterAd(() => { lessonOk('L19'); reviveFx(); g._ended = false; mode = 'play'; result = null; stats.starts.push(P.now()); }) }); reviveBtn(r1); }
  }
  lossSideBtn(LY.rect('over.side2', side1 ? null : 'solo'));
  if (side1 && petIdx >= save.petStage || side1 && bestId) { const lid = bestId ? 'L20' : 'L19', mid = bestId ? 'M15' : 'M14', r1 = LY.rect('over.side1'); // 段 6：第一次碰上先弹壁画，再一只手指指那个按钮（不逼你点，点「再试一次」也行）
    if (!lesOk(lid) && clock - overAt > 0.9 && !(g._look !== undefined && clock - g._look < TIMING.retain.lossLook / 1000)) { /* 0.9.27：第一次输宠物看你一眼，看完才放壁画 */ if (!save.seen[mid] && !g._loseMural) { g._loseMural = true; showClip(mid, Object.assign(muralParams(mid), bestId ? { helper: baseOf(bestId), obstacle: OPENS[baseOf(bestId)] || 'metal' } : {})); } else if (mode === 'over' && !TEACH.active) { if (!g._loseLes) { g._loseLes = true; teachShow(lid); } const ph = ((clock * 1000) % 1200) / 1000, tap = ph < 0.2 ? 0 : ph < 0.48 ? Math.sin(((ph - 0.2) / 0.28) * Math.PI) : 0; drawHand(r1.x + r1.w * 0.5, r1.y + r1.h * 0.55, tap); } } }
}
// ---------- 营地：葫芦炼丹、喂宠物、进化 ----------
let brewing = null; // { until, n }
let campFrom = 'map';
function openCamp() { campFrom = mode === 'home' ? 'home' : 'map'; mode = 'camp'; gardenSel = null; } // 段 5：每次进园子气泡先收着
// 宠物园（0.9.13 起；段 5 第 6 步重排，细设计三-4，R-081、R-082、R-174、R-084）：
// 左上角胶囊那一行「回去」（从哪来回哪去）；右上角胶囊下面是丹袋（丹 + 一共几颗，计数器，不压胶囊 R-174）；中间园子上下拉满，宠物走来走去、脚下一串小珠是等级，
// 丹够给它升级的宠物头顶浮一颗丹；点宠物冒气泡：只有「升级」按钮（上面是计数器「丹 + 要几颗」，丹够是亮的黄铜、不够是灰的、点了只抖一下）和旁边一个小动画演这一级多了什么；
// 底下一条预告条 = 下一关关牌的前两行（任务计数器 + 一拨一拨的怪和障碍）+ 右边一个黄铜 ▶ 小角，整条是一个按钮、亮边一明一暗。大 ▶、经验条、小字、小红点、飘出来的那句话都拿掉
let garden = {}; // 每只宠物在园子里的位置 { x, y, tx, ty, next, face }
let gardenEat = {}, gardenUp = {}; // 刚吃到丹的时刻；刚升级 { t, from, to }
let gardenSel = null, danOrbs = [], bubbleNo = -9, gardenAt = null; // 选中的那只；喂丹时飞过去的丹；丹不够点了升级：气泡抖一下
function danOrb(x, y, r) { // 一颗丹（新皮肤第 3 块，色表「金：丹」）：金正面圆珠 + 底下金影 + 左上圆高光（第三节第 3 条）+ 墨线
  ctx.fillStyle = PAL.TONES.jin.shade; ctx.beginPath(); ctx.arc(x, y + r * 0.14, r, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip(); ctx.fillStyle = PAL.TONES.jin.face; ctx.beginPath(); ctx.arc(x, y - r * 0.18, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  D.roundHi(ctx, x, y, r, PAL.TONES.jin.hi, r >= 6);
  ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = r >= 7 ? D.LW.unit : 1; ctx.beginPath(); ctx.arc(x, y + r * 0.07, r * 1.07, 0, Math.PI * 2); ctx.stroke();
}
// 「这一级多了什么」的小动画（气泡里一个、升级小场面里大一号）：打得多 = 几颗爆炸星里多冒出一颗；攒得快 = 小刻度环掉一格；长大 = 长大后的黑影慢慢亮；学绝招 = 一颗大爆炸星
function gainDemo(id, lv, cx, cy, s) { // 段 6：气泡里 40 × 40 的小动画用真数——环画现在几格 → 下一级几格；星的颗数是现在打几格 → 下一级打几格
  const kind = PG.petGain(id, lv), ph = (clock % 1.6) / 1.6, tn = petTone(id), b = baseOf(id), late = ph >= 0.5;
  let a0 = 0, a1 = 0;
  if (kind === 'ring') { a0 = PG.ringOf(b, lv); a1 = PG.ringOf(b, lv + 1); const max = late ? a1 : a0; D.ring.draw(ctx, cx, cy, s * 0.36, max, max, tn, late && ph < 0.62 ? { pop: [max - 1, 1] } : {}); }
  else if (kind === 'evo' || kind === 'ult') { const to = PG.PETS[id] && PG.PETS[id].evo; if (to) { ctx.save(); ctx.globalAlpha *= 0.4 + 0.6 * breathe(); ART.drawPet(ctx, to, cx, cy, s * 0.9, 'sil'); ctx.restore(); } else D.star(ctx, cx, cy, s * (0.3 + 0.12 * Math.sin(ph * Math.PI * 2)), tn); }
  else { a0 = PG.skillN(b, lv); a1 = PG.skillN(b, lv + 1); const n = late ? a1 : a0; for (let k = 0; k < n; k++) { const ang = -Math.PI / 2 + (k - (n - 1) / 2) * 0.9; const pop = late && k >= a0 ? Math.min(1, (ph - 0.5) / 0.15) : 1; if (pop > 0) D.star(ctx, cx + Math.cos(ang) * s * 0.26, cy + 4 + Math.sin(ang) * s * 0.22, s * 0.16 * pop, tn, k >= a0); } }
  D.rec('gain', cx - s / 2, cy - s / 2, s, s, { kind, a: a0, b: a1, shown: late ? a1 : a0 });
}
function drawCamp() {
  CH = PAL.chapter(Math.floor(Math.min(save.petStage, PLV.length - 1) / 10)); // 段 4：主菜单、宠物园用打到的那一章的染色
  drawBg();
  const u = LY.u();
  sysButton('campBack', LY.rect('camp.back'), 'back', () => { if (guideBlocks('campBack') || lvScene) return; gardenSel = null; mode = campFrom; });
  // 丹袋：数不会自己变（喂丹时每飞走一颗少 1）；没在喂的时候和存档对齐
  const rB = LY.rect('camp.bag');
  if (!D.counter.state.bag || (!danOrbs.length && D.counter.state.bag.n !== save.dan)) D.counter.reset('bag', save.dan);
  D.counter.draw(ctx, 'bag', rB.x + rB.w - rB.h * 2.25, rB.y, rB.h, counterIcon('dan'));
  // 园子：一块草地，宠物在上面走（上下拉满：丹袋下面到预告条上面）
  const F = LY.rect('camp.field'), gx = F.x, gy = F.y, gw = F.w, gh = F.h;
  // 新皮肤第 3 块：园子 = 一块不浮起来的面板（面板色、圆角 18、描边 2.5、纸影 4；规矩表第五节第 2 条），底边一道格线色的地平线；
  // 草丛 = 木正面色的三笔草（线 2、圆头），小灯 = 黄铜亮小圆点 + 墨线（大小一呼一吸，不用半透明）。纸色仍占园子九成以上
  D.slab(ctx, gx, gy, gw, gh, 18, { kind: 'panel' });
  ctx.strokeStyle = PAL.A.gridLine; ctx.lineWidth = D.LW.icon; ctx.beginPath(); ctx.moveTo(gx + 18, gy + gh - 16); ctx.lineTo(gx + gw - 18, gy + gh - 16); ctx.stroke();
  ctx.lineCap = 'round';
  for (let n = 0; n < 14; n++) { // 草丛和小灯，固定位置
    const tx = gx + 20 + ((n * 97) % (gw - 40)), ty = gy + 30 + ((n * 173) % (gh - 60));
    ctx.strokeStyle = PAL.TONES.mu.face; ctx.lineWidth = D.LW.icon; ctx.beginPath(); ctx.moveTo(tx - 5, ty); ctx.lineTo(tx - 2, ty - 9); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty - 12); ctx.moveTo(tx + 5, ty); ctx.lineTo(tx + 2, ty - 9); ctx.stroke();
    if (n % 5 === 0) { ctx.fillStyle = PAL.brass.lit; ctx.beginPath(); ctx.arc(tx + 14, ty - 18, 3 + Math.sin(clock * 2 + n) * 0.6, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = 1; ctx.stroke(); }
  }
  ctx.lineCap = 'butt';
  if (gardenAt && (gardenAt.x !== gx || gardenAt.y !== gy)) Object.keys(garden).forEach((id) => { const p = garden[id], dx = gx - gardenAt.x, dy = gy - gardenAt.y; p.x += dx; p.y += dy; if (p.tx) { p.tx += dx; p.ty += dy; } }); // 园子挪了（换手机、编辑器里拖）：宠物跟着园子走
  const fdt = Math.min(0.05, Math.max(0, clock - (gardenAt && gardenAt.t !== undefined ? gardenAt.t : clock))) * 60;
  gardenAt = { x: gx, y: gy, t: clock };
  const ids = save.petOrder, sz = Math.min(92 * u, gw / 3.4); // 走路按游戏的钟算（钟停了就不走）
  const pad = sz * 0.62, ax0 = gx + pad, ax1 = gx + gw - pad, ay0 = gy + pad + 10, ay1 = gy + gh - pad - 8;
  // 新皮肤总复查：5 只时出生点原来排成一横排（间隔不到一只宽）、走去的点随便挑，停下来会叠在一起（截图里小龟压着狐狸）。
  // 改成：出生点在园子里 5×5 个候选点里挑离已有宠物最远的（第一只在正中，后面的往四角散开，不用随机）；挑走去的点时试 16 次，离别的宠物停下来的地方（它要去的点；没有就是站的地方）都至少 1.1 只宽、走过去的直线离它们至少 0.95 只宽，挑不到就挑最宽松的那个。走路的规矩（多快、多久换一次点）没动
  const gap = sz * 1.1, mx = (ax0 + ax1) / 2, my = (ay0 + ay1) / 2;
  const clearOf = (id, x, y, now) => ids.reduce((m, o) => { if (o === id || !garden[o]) return m; const q = garden[o], dp = Math.hypot(q.x - x, q.y - y); return Math.min(m, q.tx ? Math.hypot(q.tx - x, q.ty - y) : dp, now ? dp : Infinity); }, Infinity); // 别的宠物停下来会在哪：有要去的点就是那个点，没有就是现在站的地方；now = 出生点，现在站的地方也要让开
  const pathClear = (id, x0, y0, x1, y1) => ids.reduce((m, o) => { if (o === id || !garden[o]) return m; const q = garden[o], qx = q.tx || q.x, qy = q.tx ? q.ty : q.y, vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((qx - x0) * vx + (qy - y0) * vy) / L2)); return Math.min(m, Math.hypot(x0 + vx * t - qx, y0 + vy * t - qy)); }, Infinity); // 走过去的那条直线别从别的宠物停的地方穿过去（穿过去会被「互相让开」顶住、卡在半路叠着）
  ids.forEach((id, k) => {
    let p = garden[id];
    if (!p) { let best = null; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const x = ax0 + (i / 4) * (ax1 - ax0), y = ay0 + (j / 4) * (ay1 - ay0), d = Math.min(1e6, clearOf(id, x, y, true)), dc = Math.hypot(x - mx, y - my); if (!best || d > best.d + 0.5 || (Math.abs(d - best.d) <= 0.5 && dc < best.dc)) best = { x, y, d, dc }; } p = garden[id] = { x: best.x, y: best.y, tx: 0, ty: 0, next: 0, face: 1 }; }
    if (clock > p.next && gardenSel !== id && !lvScene) { let best = null; for (let t = 0; t < 16; t++) { const x = ax0 + Math.random() * (ax1 - ax0), y = ay0 + Math.random() * (ay1 - ay0), d = Math.min(clearOf(id, x, y) / gap, pathClear(id, p.x, p.y, x, y) / (sz * 0.95)); if (!best || d > best.d) best = { x, y, d }; if (d >= 1) break; } p.tx = best.x; p.ty = best.y; p.next = clock + 2 + Math.random() * 3; }
    if (gardenSel !== id && p.tx && !lvScene) { const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy); if (d > 2) { const v = Math.min(d, (40 / 60) * fdt); p.x += (dx / d) * v; p.y += (dy / d) * v; p.face = dx < 0 ? -1 : 1; } }
  });
  // 别挤成一团：挨得太近就互相让开一点，目标点也换开
  for (let a = 0; a < ids.length; a++) for (let b2 = a + 1; b2 < ids.length; b2++) {
    const p = garden[ids[a]], q = garden[ids[b2]], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, min = sz * 0.95;
    if (d < min) { const push = (min - d) * 0.06 * Math.min(1, fdt), ux = dx / d, uy = dy / d; p.x -= ux * push; p.y -= uy * push; q.x += ux * push; q.y += uy * push; if (d < min * 0.7) { q.next = 0; } }
  }
  ids.forEach((id) => { const p = garden[id]; p.x = Math.max(ax0, Math.min(ax1, p.x)); p.y = Math.max(ay0, Math.min(ay1, p.y)); });
  // 远的先画（y 小的在后面）
  ids.slice().sort((a, b) => garden[a].y - garden[b].y).forEach((id) => {
    const p = garden[id], rec = save.pets[id], d = PG.PETS[id];
    const walking = gardenSel !== id && p.tx && Math.hypot(p.tx - p.x, p.ty - p.y) > 2;
    const hop = walking ? Math.abs(Math.sin(clock * 9)) * 6 : Math.sin(clock * 2.4 + id.length) * 2;
    const pop = petFx.pop[id] ? Math.max(0, 0.35 - (clock - petFx.pop[id])) / 0.35 : 0;
    const dim = lvScene && lvScene.id !== id && clock - lvScene.t0 < lvScene.len ? 0.7 : 1; // 升级小场面：别的宠物暗下去三成
    ctx.save(); ctx.globalAlpha *= dim;
    ctx.save(); ctx.translate(p.x, p.y + sz * 0.42); ctx.scale(1, 0.28); ctx.fillStyle = PAL.A.paperShade; ctx.beginPath(); ctx.arc(0, 0, sz * 0.32, 0, Math.PI * 2); ctx.fill(); ctx.restore(); // 影子（不用 ellipse：老的微信画布没有）；新皮肤第 3 块：纸影色实心
    const sq = lvScene && lvScene.id === id ? lvSquash(lvScene) : null;
    ctx.save(); ctx.translate(p.x, p.y - hop - (sq ? sq.up * sz : 0)); ctx.scale(p.face * (1 + pop * 0.25) * (sq ? sq.sx : 1), (1 + pop * 0.25) * (sq ? sq.sy : 1)); ART.drawPet(ctx, id, 0, 0, sz * 1.12, pop > 0 ? 'hop' : 'idle', pop); ctx.restore();
    D.rec('pet', p.x - sz / 2, p.y - hop - sz / 2, sz, sz, { id });
    // 脚下一串小珠是等级（不写数字）；升级小场面里新的那颗从头顶落下来
    const shownLv = lvPend[id] !== undefined ? lvPend[id] : rec.lv; // 升级了还没演到「新的那颗珠子落下来」：先照旧画
    ctx.fillStyle = PAL.A.ink; rr(p.x - 22, p.y + sz * 0.46, 44, 18, 9); ctx.fill(); // 墨色小牌托着等级珠
    lvPips(p.x, p.y + sz * 0.46 + 9, shownLv, sz);
    // 丹够给它升级（或能长大）：头顶一颗丹轻轻上下浮（取代小红点）
    const canEvolve = d.evo && rec.lv >= d.evoLv, canFeed = save.dan >= danToLevel(id);
    if ((canEvolve || canFeed) && gardenSel !== id && !lvScene) { const fy = p.y - hop - sz * 0.62 + Math.sin(clock * 3 + id.length) * 3; danOrb(p.x, fy, 7 * u); D.rec('dan', p.x - 7, fy - 7, 14, 14, { feed: id }); }
    ctx.restore();
    if (!lvScene) buttons.push({ id: 'gpet_' + id, x: p.x - sz / 2, y: p.y - sz / 2, w: sz, h: sz, fn: () => { if (guideBlocks('gpet_' + id)) return; if (gardenSel === id && !guide) { petK(id); return; } gardenSel = gardenSel === id ? null : id; petFx.pop[id] = clock; bubbleAt = clock; P.sound('select', 0.5); } });
  });
  if (gardenSel && save.pets[gardenSel] && !lvScene) drawBubble(gardenSel, sz, F, u);
  drawFeedOrbs(sz);
  drawLvScene(sz, u);
  drawCampStrip(u);
  drawCampGuide(sz, F, u);
}
let bubbleAt = -9;
// 气泡（点宠物冒出来）：先放宠物上面，出园子就放下面，左右夹在园子里
function drawBubble(id, sz, F, u) {
  const p = garden[id], rec = save.pets[id], d = PG.PETS[id]; if (!p) return;
  const bw = 168 * u, bh = 64 * u, a = Math.min(1, (clock - bubbleAt) / (TIMING.bubblePop / 1000));
  let bx = Math.max(F.x + 6, Math.min(F.x + F.w - bw - 6, p.x - bw / 2)), by = p.y - sz / 2 - bh - 12, below = false;
  if (by < F.y + 4) { by = Math.min(F.y + F.h - bh - 4, p.y + sz * 0.72); below = true; }
  const shake = clock - bubbleNo < 0.3 ? Math.sin((clock - bubbleNo) * 60) * 4 * (1 - (clock - bubbleNo) / 0.3) : 0;
  const rB = LY.setDyn('camp.bubble', { x: bx + shake, y: by, w: bw, h: bh });
  D.rec('layer', rB.x, rB.y, rB.w, rB.h, { name: 'bubble' }); // 画图记录：从这里起是浮在园子上面的气泡
  ctx.save(); const k = 0.6 + 0.4 * a; ctx.translate(p.x, below ? by : by + bh); ctx.scale(k, k); ctx.translate(-p.x, -(below ? by : by + bh)); ctx.globalAlpha *= a;
  // 新皮肤第 3 块：气泡 = 浮起来的卡（面板色、圆角 18、描边 3.5、墨线硬影 8；不倾斜），小尖角同色同描边
  const tipX = Math.max(rB.x + 22, Math.min(rB.x + rB.w - 22, p.x)), tip = () => { ctx.beginPath(); if (below) { ctx.moveTo(tipX - 9, rB.y + 2); ctx.lineTo(tipX, rB.y - 10); ctx.lineTo(tipX + 9, rB.y + 2); } else { ctx.moveTo(tipX - 9, rB.y + rB.h - 2); ctx.lineTo(tipX, rB.y + rB.h + 10); ctx.lineTo(tipX + 9, rB.y + rB.h - 2); } };
  ctx.save(); ctx.translate(D.OFF.float, D.OFF.float); tip(); ctx.fillStyle = PAL.A.ink; ctx.fill(); ctx.restore();
  D.slab(ctx, rB.x, rB.y, rB.w, rB.h, 18, { kind: 'float', lw: D.LW.float });
  tip(); ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.float; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fillStyle = PAL.A.panel; ctx.fill(); ctx.lineJoin = 'miter'; // 先描后填：尖角盖掉它根上那一小段板子的描边，两样接成一块
  const rU = LY.rect('camp.up'), canEvolve = d.evo && rec.lv >= d.evoLv;
  if (canEvolve) { // 能长大：按钮上换成长大后的黑影，慢慢发亮
    const shE = button('evolveG', rU.x, rU.y, rU.w, rU.h, '', { kind: 'sub', hot: true, fn: () => { if (guideBlocks('evolveG')) return; gardenSel = null; evolvePet(id, true); } });
    ctx.save(); ctx.globalAlpha *= 0.45 + 0.55 * breathe(); ART.drawPet(ctx, d.evo, rU.x + rU.w / 2 + shE.dx, rU.y + rU.h / 2 + shE.dy, rU.h * 0.9, 'sil'); ctx.restore();
  } else { // 升级：计数器「丹 + 要几颗」，丹够是亮的黄铜，不够是灰的（点了只抖一下）
    const cost = danToLevel(id), okDan = save.dan >= cost;
    const shF = button('feedG', rU.x, rU.y, rU.w, rU.h, '', { kind: okDan ? 'main' : 'sub', danger: !okDan, fn: () => { if (guideBlocks('feedG')) return; if (!okDan) { bubbleNo = clock; P.sound('deny', 0.5); haptic('light'); return; } feedFx(id); } });
    const ch = Math.min(rU.h - 10, 30 * u); D.counter.reset('cost', cost === Infinity ? 0 : cost);
    ctx.save(); if (!okDan) ctx.globalAlpha *= 0.55; D.counter.draw(ctx, 'cost', rU.x + rU.w / 2 - ch * 1.125 + shF.dx, rU.y + (rU.h - ch) / 2 + shF.dy, ch, counterIcon('dan')); ctx.restore();
  }
  const rG = LY.rect('camp.gain'); gainDemo(id, rec.lv, rG.x + rG.w / 2, rG.y + rG.h / 2, rG.w);
  ctx.restore();
}
// 预告条（R-081）：一块小号的关牌，只有关牌的前两行：任务计数器 + 一拨一拨的怪和障碍；最右边一个黄铜 ▶ 小角。整条是一个按钮，亮边一明一暗。全部打完：五行五个小块全亮，点了去章页
function stripLayout(i, r, u) {
  const info = LVI.levelInfo(PLV[i]), ch = Math.min(30 * u, r.h - 14), corner = 46 * u, pad = 10;
  const task = { x: r.x + pad, y: r.y + (r.h - ch) / 2, h: ch, w: ch * 2.25 };
  const box = { x: task.x + task.w + 8, y: r.y + 6, w: r.w - task.w - corner - pad - 16, h: r.h - 12 };
  return { info, task, box, lay: briefLayout(info, box, 8 * u), corner: { x: r.x + r.w - corner, y: r.y, w: corner, h: r.h } };
}
function drawCampStrip(u) {
  const r = LY.rect('camp.strip'), done = save.petStage >= PLV.length, cur = Math.min(save.petStage, PLV.length - 1);
  if (mode === 'start' && startCard && startCard.back === 'camp') { ctx.fillStyle = PAL.A.paperShade; rr(r.x, r.y, r.w, r.h, 12); ctx.fill(); return; } // 预告条飞出去变成关牌了：原地只留一个空位（纸影色的凹坑）
  const pressed = downBtn === 'campPlay', cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  // 新皮肤第 3 块：预告条 = 一整条能按的小按钮（面板色、圆角 12、描边 2.5、墨线硬影 4；按下沉 3）；可以点 = 上沿一道细金高光条一明一暗（让开左边的计数器），原来的黄铜亮边
  const shS = D.btn(ctx, r.x, r.y, r.w, r.h, 'small', { pressed, id: 'campPlay' });
  D.litBar(ctx, r.x + shS.dx, r.y + shS.dy, r.w, r.h, breathe(), { x0: 14, h: 4, top: 4 });
  ctx.save(); ctx.translate(shS.dx, shS.dy);
  if (done) { for (let e = 0; e < 5; e++) D.tile(ctx, 'b' + e, r.x + 20 + e * (r.h * 0.62), cy - r.h * 0.25, r.h * 0.5, 'lit'); } // 全部打完：五行五个小块全亮
  else {
    const S = stripLayout(cur, r, u);
    D.counter.reset('strip_task', S.info.task.n); D.counter.draw(ctx, 'strip_task', S.task.x, S.task.y, S.task.h, counterIcon(S.info.task.key, S.info.boss));
    S.lay.items.forEach((it) => briefItem(it, 0, 1));
    D.rec('brief', r.x, r.y, r.w, r.h, { kind: 'strip', i: cur, waves: S.info.waves.map((w) => w.reduce((a, e) => a + e.n, 0)) });
  }
  const c = { x: r.x + r.w - 46 * u, y: r.y, w: 46 * u, h: r.h }; // 黄铜 ▶ 小角
  ctx.fillStyle = PAL.brass.base; rr(c.x + 4, c.y + 6, c.w - 10, c.h - 12, 10); ctx.fill(); ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.icon; ctx.stroke(); drawIcon('play', c.x + c.w / 2 - 1, c.y + c.h / 2, c.h * 0.42, TH.onBrass);
  ctx.restore();
  buttons.push({ id: 'campPlay', x: r.x, y: r.y, w: r.w, h: r.h, fn: () => { if (guideBlocks('campPlay') || lvScene || danOrbs.length) return; /* 段 7 C（R-215）：丹还在往宠物嘴里飞的时候也先不走（和升级小场面一样）——原来这时候进关，升级小场面和升级演示拖到下一关打完才演，把那时的新宠物出场 / 章末壁画顶掉 */ if (guide && guide.step === 'strip') { save.gardenTaught = true; persist(); T.rec('b', 'gardenTaught'); guide = null; lessonOk('O01'); } gardenSel = null; if (save.petStage >= PLV.length) { chapView = null; chapSel = null; mode = 'map'; return; } openCard(cur, LY.peek('camp.strip'), 'camp'); } });
}
// 喂丹：丹袋被掏一下，丹一颗颗从丹袋飞向宠物（各隔 90 毫秒，一声比一声高），丹袋的数每飞走一颗少 1
function drawFeedOrbs(sz) {
  const bp = D.counter.pos.bag;
  danOrbs = danOrbs.filter((o) => {
    const a = (clock - o.t) / 0.5; if (a < 0) return true;
    const p = garden[o.id]; if (!p) return false;
    if (!o.out) { o.out = true; const st = D.counter.state.bag; if (st) D.counter.hit('bag', Math.max(0, st.n - 1)); if (o.k === 0) P.sound(SOUND_OF.bagOut || 'pick', 0.5); }
    if (a >= 1) { if (!o.done) { o.done = true; petFx.pop[o.id] = clock; gardenEat[o.id] = clock; P.sound(o.k !== undefined ? 'feed' + Math.min(10, o.k + 1) : 'coin', 0.5); haptic('light'); if (o.last) feedLanded(o); } return false; } // 0.9.18 喂丹：每颗「叮」一颗比一颗高
    const x0 = bp ? bp.cx : o.x, y0 = bp ? bp.cy : o.y, x = x0 + (p.x - x0) * a, y = y0 + (p.y - sz * 0.15 - y0) * a - Math.sin(a * Math.PI) * 70; danOrb(x, y, 8); D.rec('dan', x - 8, y - 8, 16, 16, { fly: true }); return true;
  });
  // 吃丹：嘴边一下嚼的光
  save.petOrder.forEach((id) => { const p = garden[id], e = gardenEat[id] !== undefined ? clock - gardenEat[id] : 9; if (p && e < 0.25) { ctx.fillStyle = PAL.a(PAL.BASE.cream, (0.6 - e * 2.4)); ctx.beginPath(); ctx.arc(p.x, p.y - sz * 0.15, 10 + e * 40, 0, Math.PI * 2); ctx.fill(); } });
}
// ---------- 段 5 第 8 步：升级小场面（细设计三-4 动画二，约 2.2 秒；0.9 秒以后点一下跳到最后，等级早就存好了）----------
// 最后一颗丹落肚 → 宠物鼓一下；0–500 蹲下蓄力（压扁到 85%）、金光往它身上收、别的宠物暗下去三成；500–900 跳起来（约一个身子高）、喷漆描一圈、升级的声音 + 中震；
// 900–1500 一颗新的等级小珠从头顶落到脚下那一串的末尾、撞一下；1500–2200 身旁演一遍「这一级多了什么」（和气泡里那个小动画一样，大一号）。喂到 5、10 级长大：照旧接进化动画（那套 5 秒多的，不另演小场面）
let lvScene = null; // { id, t0, len, lv0, lv1, beadIn, jumped, holdAt }
let underShow = false; // 段 7 C：这一帧画的宠物园是不是垫在一段演示下面
const lvPend = {}; // 刚升级、画面上还没演到的那一级：{ 宠物: 画面上还是几级 }
const LV_LEN = () => (TIMING.lvCrouch + TIMING.lvJump + TIMING.lvBead) / 1000; // 段 6：第四拍（原来身旁演一遍这一级多了什么）换成演示板弹出来
function lvSquash(sc) {
  const t = clock - sc.t0, c = TIMING.lvCrouch / 1000, j = TIMING.lvJump / 1000;
  if (t < 0) return null;
  if (t < c) { const e = Math.sin((t / c) * Math.PI / 2); return { sx: 1 + 0.08 * e, sy: 1 - 0.15 * e, up: 0 }; }
  if (t < c + j) { const e = (t - c) / j; return { sx: 1, sy: 1 + 0.08 * Math.sin(e * Math.PI), up: Math.sin(e * Math.PI) * 0.9 }; }
  return null;
}
function feedLanded(o) {
  if (!o.up) return;
  if (evoAnim || !save.pets[o.id]) { delete lvPend[o.id]; gardenUp[o.id] = { t: clock, from: o.lv0, to: o.lv1 }; return; } // 长大的那一级：进化动画接手
  lvScene = { id: o.id, t0: clock, len: LV_LEN(), lv0: o.lv0, lv1: o.lv1, beadIn: false, jumped: false };
  D.rec('lvScene', 0, 0, 0, 0, { id: o.id, lv: o.lv1, fly: true });
}
function lvSkip() { if (lvScene && clock - lvScene.t0 > TIMING.lvSkipAfter / 1000) { lvScene.beadIn = true; delete lvPend[lvScene.id]; lvScene.t0 = clock - lvScene.len; } }
// 段 6 第 6 步（R-087）：每次升级都演一段并排的「升级前 / 升级后」，只演这一级变的那一样，格数是真的数。
// 这只宠物这种变化第一次看：锁着，演完等你点 ▶；以后点哪里都关，不点演完再停 0.8 秒自己收（连喂两级不会被拦两次）
function openGainDemo(id, lv0) {
  const base = baseOf(id), kind = PG.petGain(base, lv0), clip = kind === 'ring' ? 'G_ring' : kind === 'n' ? REELS.GAIN_N[base] : null;
  const inGuide = guide && (guide.step === 'scene' || guide.step === 'demo');
  if (!clip || !clipOf(clip)) { if (inGuide) guideNext('strip'); return false; }
  // 段 7 C（全量设计第 292 条，Cc 定 B）：第 2 关园子里第一次「铜环涨了」挪到第 3 关，接在能量环壁画 M11 后面（讲的是同一个环）。等级照旧马上存好，只是演示晚一关
  if (kind === 'ring' && !save.seen.M11 && !save.gainLater && petIdx === 1 && save.petStage === 2 && !live) { save.gainLater = { id, lv0 }; persist(); if (inGuide) guideNext('strip'); return false; }
  if (inGuide) guideNext('demo');
  // 段 7 C：只有每种变化的第一次锁着（第一次铜环涨了、第一次打得多），别的宠物再来一遍照样弹出来演，但点哪里都关（第 156 条：每次升级照样弹演示）
  const key = 'G_' + base + '_' + kind, kindSeen = Object.keys(save.seen || {}).some((k) => save.seen[k] && new RegExp('^G_[a-z]+_' + kind + '$').test(k)), lock = !save.seen[key] && !kindSeen;
  const o = { layout: 'pair', key, lock, autoClose: lock ? undefined : TIMING.reel.showAutoClose, okId: inGuide ? 'guideOk' : 'introOk', then: () => { if (guide && guide.step === 'demo') guideNext('strip'); } };
  if (mode === 'play') o.frame = LY.peek('camp.demo'); // 挪到第 3 关关里演的那一次：板子照园子里的大小摆在正中（只算不登记）
  return showAfter(clip, { pet: base, lv0, lv1: lv0 + 1 }, o);
}
// 段 7 C（R-215）：正在演别的（新宠物出场、章末壁画）就排到它后面，不把它顶掉
function showAfter(id, params, opts) {
  if (!TEACH.active && !TEACH.queued) return showClip(id, params, opts);
  const th = opts.then; TEACH.queue([{ id, params, opts: Object.assign({}, opts, { then: undefined }) }], () => { if (mode === 'show' && !TEACH.active && !TEACH.queued) mode = showPrev; if (th) th(); });
  return true;
}
// 段 7 C：挪到第 3 关的那段「铜环涨了」，M11 演完接着演
function gainLaterGo() { const q = save.gainLater; if (!q) return; save.gainLater = null; persist(); if (save.pets[q.id]) openGainDemo(q.id, q.lv0); }
function drawLvScene(sz, u) {
  const sc = lvScene; if (!sc) return;
  if (underShow && (TEACH.active || TEACH.queued)) { if (sc.holdAt === undefined) sc.holdAt = clock; return; } // 段 7 C（R-215）：上面在演出场 / 章末壁画的时候，升级小场面先停住，演完再接着演（它后面的升级演示也就排在出场后面）
  if (sc.holdAt !== undefined) { sc.t0 += clock - sc.holdAt; sc.holdAt = undefined; }
  const p = garden[sc.id], t = clock - sc.t0, c = TIMING.lvCrouch / 1000, j = TIMING.lvJump / 1000, b = TIMING.lvBead / 1000;
  if (!p || !save.pets[sc.id]) { lvScene = null; return; }
  if (t < c) for (let n = 0; n < 8; n++) { const a = (n / 8) * Math.PI * 2 + t * 3, rr0 = sz * (1.1 - t / c * 0.8); ctx.fillStyle = PAL.a(PAL.brass.lit, 0.3 + 0.6 * (t / c)); ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * rr0, p.y + Math.sin(a) * rr0, 3 * u, 0, Math.PI * 2); ctx.fill(); } // 金光往它身上收
  if (t >= c && !sc.jumped) { sc.jumped = true; P.sound('lvup', 0.8); setTimeout(() => P.sound('chirp', 0.5), 120); haptic('medium'); }
  if (t >= c && t < c + j + 0.3) { const pr = Math.min(1, (t - c) / (TIMING.praiseStroke / 1000)), pts = []; for (let n = 0; n <= 18; n++) { const a = -Math.PI / 2 + (n / 18) * Math.PI * 2.1; pts.push({ x: p.x + Math.cos(a) * sz * 0.66, y: p.y - sz * 0.3 + Math.sin(a) * sz * 0.66 }); } ctx.save(); ctx.globalAlpha *= 1 - Math.max(0, (t - c - j) / 0.3); D.stroke(ctx, pts, 6 * u, petTone(sc.id).lit, pr); ctx.restore(); } // 喷漆描一圈
  if (t >= c + j && t < c + j + b) { // 新的那颗等级小珠从头顶落到那一串的末尾
    const e = (t - c - j) / b, n = Math.min(10, sc.lv1), gap = Math.max(5, Math.min(8, sz * 0.12)), ex = p.x - ((n - 1) * gap) / 2 + (n - 1) * gap, ey = p.y + sz * 0.46 + 9, sy = p.y - sz * 0.7;
    const y = sy + (ey - sy) * e * e; ctx.fillStyle = COL.brassLight; ctx.beginPath(); ctx.arc(lerp(p.x, ex, e), y, gap * 0.5, 0, Math.PI * 2); ctx.fill();
  }
  if (t >= c + j + b && !sc.beadIn) { sc.beadIn = true; delete lvPend[sc.id]; P.sound(SOUND_OF.bump, 0.45); haptic('light'); D.rec('hit', 0, 0, 0, 0, { id: 'bead', n: sc.lv1 }); }
  if (t >= sc.len) { lvScene = null; D.rec('lvEnd', 0, 0, 0, 0, { id: sc.id, fly: true }); openGainDemo(sc.id, sc.lv0); } // 段 6：等级珠落进去以后收场，演示板接手
}
// ---------- 段 5 第 8 步：第一次进宠物园的引导（细设计三-4 动画三，R-082）----------
// 有宠物、丹又够升级的第一次（照现在的数，就是第 2 关拿到小铜雀回园子那一次）：① 园子暗一点、只有那只亮着，手指点它，直到你点；② 气泡冒出来，手指挪到升级按钮上；
// ③ 放升级小场面；④ 演示板：左边升级前、右边升级后，只演这一级变的那一样，演完一遍才出 ▶，点 ▶ 才继续；⑤ 手指挪到预告条上，你点了，引导结束（存 gardenTaught）。
// 引导期间别的地方点了没反应（不暗示出错，只是不动），笔照样能点。以前喂过丹的老存档不出这段。手指画法、演示板的内容段 6 换正式的
let guide = null; // { step: 'pet' | 'up' | 'scene' | 'demo' | 'strip', who, t, lv0 }
function guideNext(step) { if (guide) { guide.step = step; guide.t = clock; } }
function guideBlocks(id) {
  if (!guide || id === 'snap' || (live && id === 'campBack')) return false; // 段 6：放映室的实景段里，引导中也能点回去（回放映室）
  const allow = { pet: 'gpet_' + guide.who, up: 'feedG', demo: 'guideOk', strip: 'campPlay' }[guide.step];
  return id !== allow;
}
function drawCampGuide(sz, F, u) {
  if (save.gardenTaught) { guide = null; return; }
  if (!guide && (TEACH.active || entranceQ.length || mode === 'show')) return; // 段 6：出场、技能壁画演完才开始引导（任何时刻屏幕上只有一段在演）
  if (!guide) {
    const ids = save.petOrder, ready = ids.filter((id) => save.dan >= danToLevel(id) && !(PG.PETS[id].evo && save.pets[id].lv >= PG.PETS[id].evoLv));
    const who = ready.includes(save.activePet) ? save.activePet : ready[0];
    if (!who || !garden[who]) return;
    guide = { step: 'pet', who, t: clock }; teachShow('O01');
  }
  if (!save.pets[guide.who] && guide.step !== 'demo' && guide.step !== 'strip') { const nid = PG.PETS[guide.who] && PG.PETS[guide.who].evo; if (nid && save.pets[nid]) guide.who = nid; }
  const p = garden[guide.who], ph = (clock % 1.2) / 1.2, tap = ph < 0.5 ? 0 : Math.sin(((ph - 0.5) / 0.5) * Math.PI);
  let tx = null, ty = null;
  if (guide.step === 'pet' && p) { // 园子暗下去一点，只有那只亮着
    ctx.save(); { const VR = PAL.roles(false); ctx.fillStyle = PAL.a(VR.veil, VR.veilAlpha); } ctx.beginPath(); ctx.rect(F.x, F.y, F.w, F.h); ctx.arc(p.x, p.y, sz * 0.62, 0, Math.PI * 2, true); ctx.fill('evenodd'); ctx.strokeStyle = PAL.A.ink; ctx.lineWidth = D.LW.fx; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(p.x, p.y, sz * 0.62, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); D.rec('spot', p.x - sz * 0.62, p.y - sz * 0.62, sz * 1.24, sz * 1.24, { veil: 'paper' }); // 新皮肤第 4 块：聚光 = 园子盖纸底色六成、那只露出来，洞口一圈墨线虚线 2（原来墨线 35% 压暗）
    if (gardenSel === guide.who) guideNext('up'); else { tx = p.x; ty = p.y; }
  }
  if (guide.step === 'up') { const fb = buttons.find((b) => b.id === 'feedG'); if (gardenSel !== guide.who) guideNext('pet'); else if (fb) { tx = fb.x + fb.w * 0.4; ty = fb.y + fb.h * 0.55; } }
  if (guide.step === 'scene' && !lvScene && !danOrbs.length && !TEACH.active && clock - guide.t > 0.5) openGainDemo(guide.who, guide.lv0 || 1);
  if (guide.step === 'demo' && !TEACH.active && mode !== 'show') guideNext('strip');
  if (guide.step === 'strip') { const s = LY.peek('camp.strip'); tx = s.x + s.w * 0.5; ty = s.y + s.h * 0.55; }
  if (tx !== null) { drawHand(tx, ty, tap); D.rec('guide', tx - 2, ty - 2, 4, 4, { step: guide.step, fly: true }); }
}
// 点预告条 / 章页的关卡格：开这一关的关牌（第 7 步：它自己飞到中间变成关牌）。有打到一半的存盘就直接接着打（段 3 规则 11）
let zoomFill = null; // 这一关有打到一半的存盘：点预告条 / 格子，它直接放大铺满整屏，接着打 { from, t }
function openCard(i, from, back) {
  P.sound(SOUND_OF.cardOut || 'select', 0.5); haptic('light');
  if (readRun(i)) { zoomFill = { from, t: clock }; newPetLevel(i); return; }
  newPetLevel(i);
  if (startCard) { startCard.from = from; startCard.back = back; startCard.t = clock; if (back === 'camp' && from) { const S = stripLayout(i, from, LY.u()); startCard.fromLay = { task: S.task, items: S.lay.items }; } }
}
function drawZoomFill() {
  if (!zoomFill) return; const k = (clock - zoomFill.t) / 0.32; if (k >= 1) { zoomFill = null; return; }
  const F0 = zoomFill.from || LY.frame('body'), S = LY.frame('screen'), e = 1 - Math.pow(1 - k, 3);
  ctx.save(); ctx.globalAlpha = 1 - k; ctx.fillStyle = TH.card; rr(lerp(F0.x, S.x, e), lerp(F0.y, S.y, e), lerp(F0.w, S.w, e), lerp(F0.h, S.h, e), TH.rCard * (1 - e)); ctx.fill(); ctx.restore();
}
function feedFx(id) {
  const before = save.dan, lv0 = save.pets[id].lv;
  if (guide && guide.step === 'up') { guide.lv0 = lv0; guideNext('scene'); } // 引导第 3 步：放升级小场面
  levelUpPet(id);
  if (save.dan < before && !save.feedTaught) { save.feedTaught = true; persist(); T.rec('b', 'feedTaught'); }
  const nid = save.pets[id] ? id : PG.PETS[id].evo; // 0.9.17：喂到 5 级会直接进化，原来那只的名字就没了
  if (nid !== id && gardenSel === id) gardenSel = nid;
  if (save.dan < before) { const n = Math.min(12, before - save.dan), lv1 = save.pets[nid] ? save.pets[nid].lv : lv0; if (nid === id && lv1 > lv0) lvPend[id] = lv0; for (let i = 0; i < n; i++) danOrbs.push({ id: nid, k: i, t: clock + i * (TIMING.danGap / 1000), last: i === n - 1, up: lv1 > lv0, lv0, lv1 }); petMsg = null; } // 段 5：丹从丹袋一颗颗飞（丹袋每飞走一颗少 1）；升级的话由最后一颗丹落进嘴里那一下演
}
// 升一级要几颗丹（0.9.3：一下升一级，学 AFK Arena 的「升级」按钮；不再一颗一颗喂）。段 2：价表和扣丹在 economy，丹袋里的丹玩家挑给谁
const danToLevel = (id) => EC.cost(save.pets[id]);
const canEvolveNow = (id) => { const d = PG.PETS[id], rec = save.pets[id]; return !!(d && rec && d.evo && rec.lv >= d.evoLv); };
const canLevelAny = () => save.petOrder.some((id) => canEvolveNow(id) || (save.pets[id] && EC.canLevel(save, id)));
function levelUpPet(id) {
  const rec = save.pets[id], up = EC.levelUp(save, id);
  if (!up.ok) { if (rec) { petMsg = { text: '还差 ' + (up.cost - save.dan) + ' 颗丹', t: clock }; P.sound('deny', 0.5); } return; }
  petFx.pop[id] = clock;
  save.freshPet = save.freshPet || {}; save.freshPet[baseOf(id)] = true;
  const d = PG.PETS[id], gain = GAIN_WORD[PG.petGain(id, up.lv0)] || '';
  petMsg = { text: d.name + ' 升到 ' + rec.lv + ' 级！' + gain, t: clock };
  // 0.9.17 进化关砍了（Cc 11-27 第 9 件定 A 全砍）：喂到 5 级、10 级直接长大，演一段（金光、换成长大后的样子）
  if (canEvolveNow(id)) evolvePet(id, true);
  P.sound('lit', 0.7);
  persist();
}
// 进化（喂到 5 级自动进化；宠物园的「进化」按钮也走这里）。0.9.25：原来按钮还连着 0.9.17 就删掉的进化关，一点就出错（卡死专项测试查出）
function evolvePet(id, anim) {
  const d = PG.PETS[id], rec = save.pets[id];
  if (!d || !d.evo || !rec) return;
  const to = d.evo;
  save.pets[to] = { lv: rec.lv, exp: rec.exp }; delete save.pets[id];
  save.petOrder = save.petOrder.map((x) => (x === id ? to : x));
  if (save.activePet === id) save.activePet = to;
  if (save.freshPet) save.freshPet[baseOf(to)] = true;
  petFx.evolveFlash = clock; petFx.pop[to] = clock;
  petMsg = null;
  if (anim) evoAnim = { from: id, to, t: clock + 0.6, key: 'V_' + baseOf(to) + '_' + (d.evoLv >= PG.ULT_LV ? 10 : 5), lock: !save.seen.V_first }; if (anim) teachShow('O08'); // 0.9.20：等最后一颗丹落进嘴里再开演。段 6：第一次进化锁着
  T.rec('b', 'evolve_' + id);
  persist();
}
// ---------- 排好时间的动画小事件（守城画面已在 0.9.25 拆掉，这些是宠物关也在用的） ----------
let timeline = []; // 排好时间的小事件 { t, fn }
let ghosts = []; // 被机关打掉、还没轮到它碎的格子 { k, t, ci }
let relicPop = {}; // 机关栏图标跳一下 { id: 时刻 }
let beams = []; // 机关栏连到棋盘的一道光 { from, to, t, col }
let colBolts = []; // 竖着射的连弩 { col, t }
// 小工具（原来放在守城画面那一段里，0.9.25 拆守城时挪出来，宠物关也在用）
function boxCenter(b) { return { x: cellX((b % 3) * 3) + L.cell * 1.5, y: cellY(Math.floor(b / 3) * 3) + L.cell * 1.5 }; }
function starShape(x, y, r, col) {
  ctx.fillStyle = COL.ink; ctx.beginPath();
  for (let n = 0; n < 10; n++) { const a = -Math.PI / 2 + (n * Math.PI) / 5, rr2 = (n % 2 ? 0.45 : 1) * (r + 2); ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath();
  for (let n = 0; n < 10; n++) { const a = -Math.PI / 2 + (n * Math.PI) / 5, rr2 = (n % 2 ? 0.45 : 1) * r; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
  ctx.closePath(); ctx.fill();
}
function runTimeline() {
  if (!timeline.length) return;
  const due = timeline.filter((e) => clock >= e.t);
  timeline = timeline.filter((e) => clock < e.t);
  due.forEach((e) => { try { e.fn(); } catch (err) { logErr('timeline', err); } }); // 0.9.13：一件小事出错，后面的照常演（Cc 11-26 第 2 关过关卡死）
}

// ---------- 老存档整理（0.9.14 debug）：开机做一次。手机里可能是 0.9.8 以前的存档，对不上的地方会让某一页每帧出错、点不了 ----------
function fixSave() {
  const obj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  // 0.9.17 新版第一章：关卡、丹价、宠物本事全换了，老进度从第 1 关重新来（宠物、丹、葫芦一起清）；试玩记录、看过的过场、声音震动设置留着
  if (obj(save) && !save.ch1new) {
    if (save.petStage || (Array.isArray(save.petOrder) && save.petOrder.length)) {
      const keep = { playLog: save.playLog, cutSeen: save.cutSeen, muted: save.muted, noVibrate: save.noVibrate, plays: save.plays };
      Object.keys(save).forEach((k) => delete save[k]);
      Object.assign(save, freshSave(), keep);
      T.rec('b', 'migrate_ch1new');
    }
    save.ch1new = 1;
  }
  const int = (v, lo, hi) => { v = Math.floor(+v); return v >= lo ? Math.min(hi, v) : lo; }; // 不是数也落到 lo
  ['introSeen', 'relicSeen', 'relicGot', 'pets', 'petSeen', 'cutSeen', 'items', 'seen', 'taught'].forEach((k) => { if (!obj(save[k])) save[k] = {}; });
  if (!(save.danShow > 0)) save.danShow = today(); // 0.9.27：上次演亮丹是哪天。老存档没有这一项 = 当成今天，不补演
  if (save.wheelQ !== undefined && !(save.wheelQ === 0 || save.wheelQ === 1)) delete save.wheelQ; // 段 6 第 11 步：回章页要点亮哪一瓣（只有前两章）
  if (!Array.isArray(save.petOrder)) save.petOrder = [];
  if (!Array.isArray(save.playLog)) save.playLog = [];
  if (save.loss !== undefined && !obj(save.loss)) delete save.loss;
  if (save.freshPet !== undefined && !obj(save.freshPet)) delete save.freshPet;
  ['dan', 'plays'].forEach((k) => { save[k] = int(save[k], 0, 1e9); });
  save.petStage = int(save.petStage, 0, PLV.length);
  // 段 2 老存档换算（丹细设计第三节）：0.9.24 的星 → 丹槽、按新规矩补丹、删金币 / 葫芦 / 分数 / 星。先把换算前的整份存档原样另存一份（只存第一次）
  if (EC.needsMigrate(save)) {
    if (loadedSave && !P.load(KEY + '_bak0924')) P.save(KEY + '_bak0924', loadedSave);
    const mg = EC.migrate(save);
    T.rec('b', 'migrate_econ', mg.gift); persist();
  }
  // 11-28 Cc 定 A 新阵容（全量设计第 207 条）：老存档里的旧编号换成新的。qilin（老的火麒麟 / 段 1 的麒麟）、shizi（段 1 的小狮子）都改成狐狸；5 级以上是三尾狐
  // 段 2 查出来：0.9.24 的墨斗蚕 5 级长大叫 hudie，新阵容里 hudie 是 10 级的第三个样子；5–9 级的换成第二个样子蚕茧 canjian（等级、已喂的丹原样）
  if (obj(save.pets) && obj(save.pets.hudie) && int(save.pets.hudie.lv, 1, EC.LV_CAP) < PG.ULT_LV && !save.pets.canjian) { save.pets.canjian = save.pets.hudie; delete save.pets.hudie; if (Array.isArray(save.petOrder)) save.petOrder = save.petOrder.map((x) => (x === 'hudie' ? 'canjian' : x)); if (save.activePet === 'hudie') save.activePet = 'canjian'; }
  if (obj(save.pets)) [['shizi', 'huli'], ['qilin', null]].forEach(([from, to0]) => { const r = save.pets[from]; if (!obj(r)) return; const to = to0 || (int(r.lv, 1, EC.LV_CAP) >= PG.EVO_LV ? 'sanweihu' : 'huli'); if (!save.pets[to]) save.pets[to] = r; delete save.pets[from]; if (Array.isArray(save.petOrder)) save.petOrder = save.petOrder.map((x) => (x === from ? to : x)); if (save.activePet === from) save.activePet = to; });
  // 宠物：只留认得的；等级、这一级喂了几颗落在范围里。段 2：喂的够了新价就往上滚一级（不再砍掉多的），等级只升不降
  Object.keys(save.pets).forEach((id) => {
    const r = save.pets[id];
    if (!PG.PETS[id] || !obj(r)) { delete save.pets[id]; return; }
    EC.normalizePet(r);
  });
  Object.keys(PG.PETS).forEach((id) => { const e = PG.PETS[id].evo; if (e && save.pets[id] && save.pets[e]) delete save.pets[id]; }); // 进化前后两只都在：留进化后的
  // 0.9.25：够级还没进化的（坏存档、手改的存档、老存档）：直接进化掉；11-28 起每只有两次长大，所以过两遍
  for (let pass = 0; pass < 2; pass++) Object.keys(save.pets).forEach((id) => { const d = PG.PETS[id]; if (d && d.evo && !save.pets[d.evo] && save.pets[id].lv >= d.evoLv) { save.pets[d.evo] = save.pets[id]; delete save.pets[id]; save.petOrder = save.petOrder.map((x) => (x === id ? d.evo : x)); if (save.activePet === id) save.activePet = d.evo; } });
  save.petOrder = save.petOrder.filter((id, n, a) => save.pets[id] && a.indexOf(id) === n);
  Object.keys(save.pets).forEach((id) => { if (save.petOrder.indexOf(id) < 0) save.petOrder.push(id); });
  // 过了送宠物的那一关、手里却没有那只（0.9.8 以前铜雀是第 3 关才送）：补上，不然后面要打铁石的关没有宠物永远过不了
  for (let i = 0; i < save.petStage && i < PLV.length; i++) { const gf = PLV[i].gift; if (gf && !ownedOf(gf)) { save.pets[gf] = EC.newPet(); save.petOrder.push(gf); save.petSeen[gf] = false; } } // 段 3：老存档补发的（打过第 5、13、17 关的）排队演出场
  if (!save.activePet || !save.pets[save.activePet]) save.activePet = save.petOrder[0] || null;
  if (!obj(save.slots)) save.slots = {};
  if (save.feedTaught && !save.gardenTaught) save.gardenTaught = true; // 段 5（附录 A-8）：以前喂过丹的老存档不再出宠物园引导
  if (!save.seenVer) { migrateSeen(save); save.seenVer = 1; }
  if (save.switchTeach !== undefined && !(obj(save.switchTeach) && save.pets[save.switchTeach.id] && save.petOrder.length > 1)) delete save.switchTeach; // 段 3：教换宠物的记号坏了 / 那只没了就不教
}

// 段 6（附录 A-6）：老存档（没有「看过」的表）换算一次，打到第 N 关的人不会被重新教前面的东西。introSeen、cutSeen 留着不删（回退老版本还认得）
const LESSON_LV = { L01: 1, L02: 1, L03: 2, L04: 3, L05: 3, L06: 4, L09: 7, L10: 8, L11: 10, L13: 12, L14: 13, L16: 17, L18: 20 };
const MURAL_LV = { M02: 2, M11: 3, M03: 4, M12: 5, M10: 7, M08: 8, M06: 10, M09: 12, M04: 13, M05: 17, M07: 20 };
const KFORM = { tongque: 'K01', jinchique: 'K06', dapeng: 'K11', huli: 'K02', sanweihu: 'K07', jiuweihu: 'K14', baozhu: 'K03', baozhuwang: 'K08', dilong: 'K12', modou: 'K04', canjian: 'K09', hudie: 'K13', lvgui: 'K05', dagui: 'K10', xuanwu: 'K15' };
function migrateSeen(sv) {
  const seen = sv.seen, taught = sv.taught, is = sv.introSeen || {}, cs = sv.cutSeen || {}, mark = (id) => { if (!seen[id]) seen[id] = 1; }, ok = (id) => { taught[id] = Object.assign({ shows: 1 }, taught[id] || {}, { ok: 1 }); };
  [['catch', 'M02'], ['pet', 'M11'], ['pet', 'K01'], ['crawl', 'M03'], ['moss', 'M04'], ['sticky', 'M05'], ['boss', 'M06'], ['boss2', 'M07'], ['metal', 'M08'], ['dirt', 'M09'], ['rush', 'M10'], ['baozhu', 'K03'], ['modou', 'K04']].forEach(([o, n]) => { if (is[o]) mark(n); });
  [['chapter0', 'S01'], ['chapter1', 'S02'], ['clear0', 'S03'], ['clear1', 'S04']].forEach(([o, n]) => { if (cs[o]) mark(n); });
  Object.keys(PG.PETS).forEach((id) => { if (cs['pet_' + id] || (sv.petSeen && sv.petSeen[id] === true)) mark('E_' + PG.baseId(id)); });
  if (sv.petTutDone) { ok('L01'); ok('L02'); }
  if (sv.gardenTaught || sv.feedTaught) ok('O01');
  const N = sv.petStage | 0;
  Object.keys(LESSON_LV).forEach((id) => { if (LESSON_LV[id] <= N) ok(id); });
  Object.keys(MURAL_LV).forEach((id) => { if (MURAL_LV[id] <= N) mark(id); });
  Object.keys(sv.pets || {}).forEach((id) => { const r = sv.pets[id], b = PG.baseId(id), lv = (r && r.lv) || 1; if (KFORM[id]) mark(KFORM[id]); if (lv >= PG.EVO_LV) mark('V_' + b + '_5'); if (lv >= PG.ULT_LV) mark('V_' + b + '_10');
    if (sv.gardenTaught || sv.feedTaught) for (let l = 1; l < lv; l++) { const gk = PG.petGain(b, l); if (gk === 'ring' || gk === 'n') mark('G_' + b + '_' + gk); } });
}
// ---------- 段 4 核对用的样张页（只给 Kira 截图核对，测试里 G.gallery('tiles' | 'pets' | 'foes') 打开；游戏里进不来）----------
let galleryName = null;
let drawLogArr = null; // 测试才开的画图记录
function drawGallery() {
  CH = PAL.chapter(0); drawBg(); D.setSizes(40, 22);
  const nm = galleryName, row = (y) => y;
  if (nm === 'tiles') {
    // 1 五色方块并排：本色 / 这一排会消（亮）/ 不行（灰）；托盘小格
    for (let e = 0; e < 5; e++) { const x = 20 + e * 52; D.tile(ctx, 'b' + e, x, row(20), 40, ''); D.tile(ctx, 'b' + e, x, 66, 40, 'lit'); D.tile(ctx, 'b' + e, x, 112, 40, 'dim'); D.tile(ctx, 'b' + e, x + 9, 160, 22, ''); }
    // 2 金色方块、金属、黄铜砖并排；土色方块、土堆、泥巴格并排；坑、预放的旧块
    [['b0', 'metal', 'brick'], ['b1', 'dirt', 'ink'], ['pit', 'old']].forEach((r, n) => r.forEach((k, m) => D.tile(ctx, k, 20 + m * 52, 200 + n * 50, 40, '')));
    // 3 四个符号 + 涂鸦零件
    D.star(ctx, 200, 222, 18, PAL.TONES.jin); D.star(ctx, 246, 222, 18, PAL.TONES.tu, true); D.star(ctx, 290, 222, 12, PAL.foe); D.star(ctx, 330, 222, 8, PAL.TONES.shui);
    D.arrow(ctx, 220, 272, 34, 0, PAL.TONES.jin); D.arrow(ctx, 280, 272, 34, Math.PI / 2, PAL.TONES.jin); D.arcArrow(ctx, 330, 272, 16, -Math.PI * 0.9, -Math.PI * 0.2, PAL.TONES.shui);
    D.foot(ctx, 220, 330, 36, 0, PAL.foe); D.foot(ctx, 300, 340, 80, Math.PI / 2, PAL.foe);
    D.counter.reset('g1', 7); D.counter.draw(ctx, 'g1', 20, 360, 34, (c2, x, y, sz) => monFace('ink', x, y, sz * 0.4));
    D.counter.reset('g2', 9); D.counter.draw(ctx, 'g2', 20, 404, 34, (c2, x, y, sz) => bossFace('spit', x, y, sz * 0.38));
    D.counter.reset('g3', 24); D.counter.draw(ctx, 'g3', 20, 448, 34, (c2, x, y, sz) => D.tile(ctx, 'b0', x - sz * 0.35, y - sz * 0.35, sz * 0.7));
    D.spray(ctx, 200, 420, 18, PAL.TONES.mu.lit, 3); D.stroke(ctx, [{ x: 240, y: 400 }, { x: 270, y: 420 }, { x: 300, y: 410 }, { x: 330, y: 440 }, { x: 360, y: 430 }], 6, PAL.TONES.huo.lit, 1);
    // 黄铜刻度环：差一格满 / 刚攒满
    D.ring.draw(ctx, 80, 560, 34, 8, 7, PAL.TONES.jin); D.ring.draw(ctx, 180, 560, 34, 11, 11, PAL.TONES.huo, { flash: true }); D.ring.draw(ctx, 280, 560, 34, 3, 1, PAL.TONES.shui);
    drawSkillPiece({ special: 'skill', pet: 'tongque', kind: 'peck' }, 40, 640, 40, 1, 'lit'); drawSkillPiece({ special: 'skill', pet: 'baozhu', kind: 'gnaw' }, 100, 640, 40, 1, 'lit'); drawSkillPiece({ special: 'skill', pet: 'baozhu', kind: 'gnaw' }, 160, 640, 40, 1, 'dim', true);
    drawSkillPiece({ special: 'skill', pet: 'modou', kind: 'silk' }, 220, 640, 40, 1, ''); drawSkillPiece({ special: 'skill', pet: 'huli', kind: 'fire' }, 280, 640, 40, 1, ''); drawSkillPiece({ special: 'skill', pet: 'lvgui', kind: 'turn' }, 340, 640, 40, 1, '');
    const q = { cells: [[0, 0], [0, 1], [0, 2]], w: 3, h: 1, gnawed: 1 }; drawPiece(q, 90, 700, 40, 1, 1);
  } else if (nm === 'pets' || nm === 'sil') {
    // 15 个宠物样子排成 5 行 3 列（sil = 全涂成黑影）；最右一列是 24 像素的小样
    const ids = [['tongque', 'jinchique', 'dapeng'], ['baozhu', 'baozhuwang', 'dilong'], ['modou', 'canjian', 'hudie'], ['huli', 'sanweihu', 'jiuweihu'], ['lvgui', 'dagui', 'xuanwu']];
    const cw = Math.min(96, (W - 60) / 3.4);
    ids.forEach((r, n) => r.forEach((id, m) => { const x = 14 + m * (cw + 6) + cw / 2, y = 30 + n * (cw + 18) + cw / 2; ctx.fillStyle = PAL.panel; ctx.fillRect(x - cw / 2, y - cw / 2, cw, cw); ART.drawPet(ctx, id, x, y, cw, nm === 'sil' ? 'sil' : 'idle'); ART.drawPet(ctx, id, W - 30 - (2 - m) * 0, y - cw * 0.3 + m * 26, 24, nm === 'sil' ? 'sil' : 'idle'); }));
  } else if (nm === 'gestures') { // 段 6 第 8 步：15 个样子 × 7 个姿势（点头、摇头、炸毛、看一眼、叼着、连跳两下、低头）
    const ids = ['tongque', 'jinchique', 'dapeng', 'baozhu', 'baozhuwang', 'dilong', 'modou', 'canjian', 'hudie', 'huli', 'sanweihu', 'jiuweihu', 'lvgui', 'dagui', 'xuanwu'], poses = ART.POSES, cw = Math.min((W - 12) / poses.length, (H - 40) / ids.length);
    ids.forEach((id, n) => poses.forEach((ps, m) => { const x = 6 + m * cw + cw / 2, y = 20 + n * cw + cw / 2; ctx.fillStyle = (n + m) % 2 ? PAL.panel : PAL.panelOn; ctx.fillRect(x - cw / 2, y - cw / 2, cw, cw); ART.drawPet(ctx, id, x, y, cw * 0.62, ps, ps === 'bristle' ? 1 : 0.5, { dir: 0 }); D.rec('gesture', x - cw / 2, y - cw / 2, cw, cw, { id, pose: ps }); }));
  } else if (nm === 'foes') {
    // 墨怪和五只宠物放一起：敌我一眼分得出吗
    ['ink', 'moss', 'sticky'].forEach((k, n) => monFace(k, 50 + n * 80, 80, 26));
    bossFace('spit', 110, 200, 52); bossFace('mud', 270, 200, 52);
    ['tongque', 'baozhu', 'modou', 'huli', 'lvgui'].forEach((id, n) => ART.drawPet(ctx, id, 40 + n * 72, 330, 64, 'idle'));
    ['ink', 'moss', 'sticky'].forEach((k, n) => monFace(k, 60 + n * 120, 420, 16, { scared: true }));
  }
}

// ---------- 主循环 ----------
let lastModeRec = null;
let frozen = false, lastUsed = null, cardFlewBack = false, manualDt = null; // manualDt：测试拿一帧走多少秒（T640 量 30、120 帧手指都按毫秒走）
function frame1() { try { frameBody(); } catch (err) { logErr('frame', err); } } // 测试：马上画一帧（不排下一帧）
let frameBad = 0; // 连着几帧画到一半出错
let frameTimes = null; // 测试才开：每帧画图用了几毫秒、同屏几个碎片（T419）
const nowMs = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
function frame() {
  const ft0 = frameTimes ? nowMs() : 0;
  try { frameBody(); frameBad = 0; if (frameTimes) { frameTimes.push({ ms: nowMs() - ft0, fx: fx.length }); if (frameTimes.length > 20000) frameTimes.shift(); } } catch (err) { logErr('frame', err); if (++frameBad >= 30) { frameBad = 0; try { frameRescue(); } catch (e2) { logErr('rescue', e2); } } }
  P.nextFrame(frame); // 出错也照样排下一帧，画面不会定住
}
// 同一页连着半秒每帧都画到一半出错 = 这页的按钮出不来，玩家点什么都没反应（0.9.14 那次「结算页不弹」就是这样）。换到一页能点的：
// 结算 / 分享 → 地图（账在出结算页之前已经记好了）；进关卡片、说明卡 → 直接进关；广告 → 当看完；过场 → 跳过；地图、设置 → 主菜单；宠物园 → 地图。
// 关里出错不动它：棋盘和托盘画在前面，照样能拖
function frameRescue() {
  const was = mode;
  drag = null; downBtn = null; downTouch = null;
  if (mode === 'show') { TEACH.clear(); mode = showPrev === 'show' ? 'play' : showPrev; }
  else if (mode === 'over') mode = 'map';
  else if (mode === 'start') { mode = (startCard && startCard.next) || 'play'; startCard = null; }
  else if (mode === 'ad') { const f = ad && ad.done; ad = null; mode = 'play'; if (f) f(); }
  else if (mode === 'camp') mode = 'map';
  else if (mode === 'map' || mode === 'settings') mode = 'home';
  if (mode !== was) T.rec('X', 'rescue', was + ' → ' + mode);
}
function frameBody() {
  const now = P.now();
  liveFree();
  if (live && (clock >= live.end || !['play', 'intro', 'start', 'over', 'ad', 'cut', 'show'].concat(live.e.modes || []).includes(mode))) liveEnd(); // 段 6：实景段演完、或者被点回去了：回放映室，存档放回
  if (P.bgm.playing() !== null && !['play', 'intro', 'start', 'over', 'ad', 'cut'].includes(mode === 'show' ? showPrev : mode)) P.bgm.stop(); // 离开关卡（地图、宠物园、主菜单）：音乐停
  if (mode !== lastModeRec) { if (mode !== 'cut' && lastModeRec !== 'cut' && mode !== 'show' && lastModeRec !== 'show' && !(mode === 'start' && startCard && startCard.from) && !(lastModeRec === 'start' && cardFlewBack)) transAt = clock; cardFlewBack = false; if (lastModeRec !== 'reels') T.rec('m', mode); lastModeRec = mode; if (mode === 'play' && g && g.pets && !g._recL) { g._recL = true; const pt = g.team[0]; T.rec('L', g.stage && g.stage.evolve ? 'evo' : petIdx + 1, pt ? pt.id : '', pt ? pt.lv : 0, ((save.loss || {})[petIdx] || 0) + 1); } // 真进了关里才算开一关（开机时垫底摆好的盘不算） // 段 5：飞成关牌 / 飞回去本身就是换页的动画，不再整屏淡入
  if (mode === 'over' || mode === 'settings') T.prepare({ ver: VERSION, log: save.playLog || [] }); } // 到结算、设置页先把记录压好，点复制时马上能用
  const dt = manualDt !== null ? manualDt : frozen ? 0 : Math.min(0.05, (now - last) / 1000); // 段 5：测试冻住钟（T507 挪框跟着走要两帧画得一模一样）
  last = now;
  update(mode === 'cut' ? 0 : dt);
  D.setClock(clock); // 段 4：零件的动画（计数器被撞、画图记录的时刻）用游戏的钟
  buttons = [];
  LY.setSafe(W, H, SAFE, { release: !PLAYTEST }); LY.beginFrame(); // 段 5：布局表 2.0 每帧量一次安全区（七页都量在这四条线上）
  if (L.board) { LY.setFrame('board', { x: L.bx - 9, y: L.by - 9, w: L.board + 18, h: L.board + 18 }); LY.setFrame('tray', { x: 8, y: L.trayY - 6, w: W - 16, h: L.trayH + 6 }); } // 关里锁住的两块：盘面（连框）、托盘
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (mode === 'show') { TEACH.update(dt * 1000); if (!TEACH.active && !TEACH.queued && mode === 'show') mode = showPrev; } // 段 6：演示走自己的钟（底下那页停住）
  const inShow = mode === 'show'; underShow = inShow; if (inShow) mode = showPrev; darkTick(); D.setDark(DK); // 新皮肤第 4 块：转暗的开关（画完底下那页、盖演示 / 进化之前关掉） // 画底下那一页时，页面代码照它自己那页的样子画（画完再换回来）
  if (mode === 'home') {
    drawHome();
  } else if (mode === 'settings') {
    drawSettings();
  } else if (mode === 'logpages') {
    drawLogPages();
  } else if (mode === 'reels') {
    drawReels();
  } else if (mode === 'gallery') {
    drawGallery();
  } else if (mode === 'camp') {
    catchUpEntrance(); // 段 6：结算以后排着的新宠物出场
    drawCamp();
  } else if (mode === 'start' && startCard && (startCard.back === 'camp' || startCard.back === 'map')) {
    // 段 5：从宠物园的预告条、章页的格子飞出来的关牌：后面照旧是原来那一页（暗下来），飞回去也回到那一页
    if (startCard.back === 'camp') drawCamp(); else { ctx.save(); drawChapter(); ctx.restore(); }
    buttons = buttons.filter((b) => b.id === 'snap');
    drawStartCard();
  } else if (mode === 'map') {
    catchUpEntrance();
    ctx.save();
    drawChapter(); // 0.8：章页取代弯路地图（旧地图 0.9.25 拆掉了）
    ctx.restore();
  } else {
    ctx.save();
    if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    const rushBeat = rushCardBeat(); if (rushBeat) ctx.translate(rushBeat.x, rushBeat.y);
    // 0.9.20 学《潜水员戴夫》的头目亮相：头目关一开场镜头推近、抖一下，再拉远看全场
    if (g && g.pets && g.stage && g.stage.goal && g.stage.goal.boss && mode === 'play') { const ba = clock - enterAt; if (ba > -0.1 && ba < 1.3) { const k = Math.min(1, Math.max(0, (ba - 0.35) / 0.9)), z = 1.35 - 0.35 * (k * k * (3 - 2 * k)), qx = L.bx + L.board / 2, qy = L.by + L.board / 2; ctx.translate(qx, qy); ctx.scale(z, z); ctx.translate(-qx, -qy); if (ba < 0.35) ctx.translate(Math.sin(clock * 70) * 6, Math.cos(clock * 60) * 4); } }
    drawBg();
    drawHud();
    drawBoard(mode === 'play');
    drawTray();
    drawFoot();
    drawFx();
    drawDarkDots(); // 新皮肤第 4 块：头目落地脚下炸开的墨点
    drawTeach(); // 段 6 第 7 步：局内教学的手指、宠物示范
    drawRevHop(); // 段 6 第 9 步：救命时宠物在被清的大格上各跳一下
    ctx.restore();
    if (flash > 0) edgeFlash(Math.round(Math.min(1, flash) * 40), 'flash');
    if (mode === 'play' && g && g.rush && !g.over) rushBoardFrame(rushPlayPulse());
    if (mode === 'over' || mode === 'start') buttons = buttons.filter((b) => b.id === 'snap' || (mode === 'over' && b.id === 'map')); // 段 5：盖在关里上面的板 / 牌：底下关里的按钮不再点得到（结算时左上角回章页照旧能点）
    if (mode === 'over') drawOver(); // 段 7：广告页底下不再画结算板（新皮肤后纸底六成透出结算板，小电视压在上面乱）
    if (mode === 'start') { const rb = rushCardBeat(); ctx.save(); if (rb) ctx.translate(rb.x * 1.4, rb.y * 1.4); drawStartCard(); ctx.restore(); }
    if (mode === 'ad') drawAd();
  }
  lastDK = DK; DK = false; D.setDark(false);
  if (inShow) { if (mode !== showPrev && mode !== 'show') showPrev = mode; mode = 'show'; buttons = buttons.filter((b) => b.id === 'snap'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); TEACH.draw(ctx); }
  if (evoAnim) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); buttons = []; drawEvoAnim(); }
  if (g && g.pets && g.team && g.team.length && (mode === 'play' || mode === 'start') && clock - enterAt < 0.9 && clock - enterAt > -0.2) { // 0.9.20 进关：宠物从屏幕左边一路跑进右下角的宠物格
    const k = Math.min(1, Math.max(0, (clock - enterAt + 0.2) / 1.0)), to = slotCenter(3), x0 = -40, e = 1 - Math.pow(1 - k, 2);
    if (k < 1) { const px = x0 + (to.x - x0) * e, py = to.y - 10 - Math.abs(Math.sin(k * Math.PI * 4)) * 18; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); petIcon(g.team[0].id, px, py, 40, 0, 0); }
  }
  if (PLAYTEST && !evoAnim) drawSnapButton();
  if (frozen && LY.used) lastUsed = JSON.parse(JSON.stringify(LY.used));
  // 换页面：0.3 秒从暗处淡进来（0.9.13，Cc：「一切转场都需要你做一个简单的动画」）
  const ta = (clock - transAt) / 0.3;
  if (ta < 1 && ta >= 0) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = PAL.a(PAL.A.paper, (0.9 * (1 - ta) * (1 - ta))); ctx.fillRect(0, 0, W, H); D.rec('pageFade', 0, 0, W, H, { col: PAL.A.paper }); } // 新皮肤第 4 块：换页从纸色里淡进来（原来从墨色暗处）
  if (zoomFill) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawZoomFill(); }
  if (reelShow) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); try { reelShow.update(dt * 1000); reelShow.draw(ctx); } catch (err) { logErr('reelShow', err); reelShow = null; } }
  if (mode !== 'settings') resetDemo = null;
  if (guidesOn) drawGuides();
  hapticFlush(); // 上一下没隔够 40 毫秒、留下来的震动
}
// 段 5（附录 A-1）：预览的调试层（?guides 或测试里 G.guides(true)）：游戏自己画胶囊的虚线框和底部横杠的虚线（截图工具不再后贴）
function drawGuides() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.save(); ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.strokeStyle = PAL.a(PAL.BASE.cream, 0.6);
  rr(CAP.left, CAP.top, CAP.right - CAP.left, CAP.bottom - CAP.top, (CAP.bottom - CAP.top) / 2); ctx.stroke();
  if (SAFE.bottom > 0) { ctx.beginPath(); ctx.moveTo(0, H - SAFE.bottom); ctx.lineTo(W, H - SAFE.bottom); ctx.stroke(); }
  ctx.restore();
}

// 第一次打开：直接进第 1 关（10 秒内爽）；以后先看旅程地图
try { fixSave(); } catch (err) { logErr('fixSave', err); }
// 开机这一步出错（老存档里有读不懂的东西、过场图画不出来）不能黑屏：记一笔，退到主菜单
try {
  if (!save.petTutDone) newPetLevel(0);
  else { newPetLevel(0, true); mode = 'home'; } // 老玩家先看主菜单 // 以后每次打开先看主菜单
} catch (err) {
  logErr('init', err);
  try { CUT.clear(); newPetLevel(0, true); } catch (e2) { logErr('init2', e2); }
  mode = 'home';
}
if (P.bgm.preload) P.bgm.preload(1, 0); // 段 4：进第一章前先读好第一首（读不到就放代码合成的）
P.nextFrame(frame);

// 给测试用（只在浏览器里挂到 window 上）
// 游戏修改器（共用界面编辑器）要的接口：画面名、切画面、画布大小（只在浏览器里挂上）
const EDITOR_SCENES = [ // 段 5（细设计附录 A-4）：七页全部能拖，不再有「先只能评论」
  { id: 'home', key: 'home', name: '主菜单', go: () => { CUT.clear(); mode = 'home'; } },
  { id: 'map', key: 'map', name: '章页（打到一半）', go: () => { CUT.clear(); chapView = null; mode = 'map'; } },
  { id: 'camp', key: 'camp', name: '宠物园', go: () => { CUT.clear(); mode = 'map'; openCamp(); } },
  { id: 'camp', key: 'campBubble', name: '宠物园 + 气泡', go: () => { CUT.clear(); mode = 'map'; openCamp(); gardenSel = save.activePet || save.petOrder[0] || null; bubbleAt = clock - 1; } },
  { id: 'play', key: 'play', name: '关里（普通关）', go: () => { CUT.clear(); newPetLevel(Math.min(save.petStage, PLV.length - 1), true); CUT.clear(); skipShow(); if (g) g._mural = null; } },
  { id: 'play', key: 'playRush', name: '关里（冲锋关）', go: () => { CUT.clear(); newPetLevel(6, true); CUT.clear(); mode = 'play'; } },
  { id: 'play', key: 'playBoss', name: '关里（头目关）', go: () => { CUT.clear(); newPetLevel(9, true); CUT.clear(); mode = 'play'; } },
  { id: 'start', key: 'start', name: '进关卡片（第 12 关）', go: () => { CUT.clear(); newPetLevel(11); CUT.clear(); if (startCard) startCard.t = clock - 2; } },
  { id: 'over', key: 'overWin', name: '结算（赢）', go: () => { newPetLevel(Math.min(save.petStage, PLV.length - 1), true); CUT.clear(); g.over = true; g.won = true; g.reason = 'win'; g._ended = false; endGame(); CUT.clear(); mode = 'over'; overAt = clock - 5; } },
  { id: 'over', key: 'overLose', name: '结算（输）', go: () => { newPetLevel(Math.min(save.petStage, PLV.length - 1), true); CUT.clear(); g.over = true; g.won = false; g.reason = 'stuck'; g._ended = false; endGame(); CUT.clear(); mode = 'over'; overAt = clock - 5; } },
  { id: 'settings', key: 'settings', name: '设置', go: () => { CUT.clear(); settingsFrom = 'home'; mode = 'settings'; } },
  { id: 'reels', key: 'reels', name: '放映室', go: () => { CUT.clear(); PLAYTEST = true; mode = 'settings'; openReels(); } },
];
P.exposeForTest('__app', {
  get sceneName() { return mode === 'intro' ? 'play' : mode === 'show' ? showPrev : mode; },
  overlays: [], W, H, redraw() {}, editorScenes: EDITOR_SCENES,
});
P.exposeForTest('__layout', LY);
const GAME_API = { // 测试口子；放映室的实景段（reels.js 的 go / fn）也用它摆局面
  get g() { return g; }, get mode() { return mode; }, set mode(v) { mode = v; }, get result() { return result; }, get save() { return save; },
  get paintIdx() { return paintIdx; }, stats, L, fingerFor, fingerForHand, skillTarget, tutorialTarget, slotCenter, buttons: () => buttons.slice(),
  get stageIdx() { return stageIdx; }, get clearing() { return clearing; }, get clock() { return clock; }, TIMING, get chipPos() { return chipPos; },
  ART, D, PAL, SOUND_OF, bgm: P.bgm, musicFor(i) { startLevelMusic(PLV[i], i, true); }, PG, PLV, EC, newPetLevel, openCamp, get petIdx() { return petIdx; },
  reset() { TEACH.clear(); save = freshSave(); persist(); newPetLevel(0); },
  setSave(o) { Object.assign(save, o); if (!('seenVer' in o)) { if (!save.seen || typeof save.seen !== 'object') save.seen = {}; if (!save.taught || typeof save.taught !== 'object') save.taught = {}; migrateSeen(save); save.seenVer = 1; } persist(); }, // 段 6：测试塞进来的老样子存档（没写 seenVer）由 fixSave 照老记号换算「看过」
  get cutPlaying() { return CUT.playing; }, levelUpPet, danToLevel, get CUT() { return CUT; }, playCuts, skipShow, showClip, TEACH, get entranceQ() { return entranceQ; }, playEntrance, reviveFx: () => reviveFx(), get revHop() { return revHop; }, get monBump() { return monBump; }, petReactTest(ev) { petReact(ev); }, petPose, get bristleLog() { return bristleLog; }, get petPoseNow() { return petPoseNow(); }, get stuckHint() { return stuckHint; }, idleFor(ms) { lastTouchMs = P.now() - ms; if (g) g.startMs = P.now() - ms; }, get les() { return les; }, teachTick(dt) { manualDt = dt; frame1(); manualDt = null; }, lesOk, petK, lessonOk, get taughtMural() { return g && g._taughtMural; }, tapShow, boardMural, get mural() { return g && g._mural; }, injectClip(c) { CLIP[c.id] = c; }, get showPrev() { return showPrev; }, skipCuts() { skipShow(); if (g && !g._openTried) g._fastOpen = true; if (g && g._mural) { save.seen[g._mural] = (save.seen[g._mural] || 0) + 1; g._mural = null; } if (mode === 'start' && startCard) { mode = startCard.next || 'play'; startCard = null; } },
  gallery(nm) { CUT.clear(); galleryName = nm; mode = 'gallery'; }, // 段 4：核对用的样张页
  demoFly(key, k, delay) { const at = { x: cellX(k % 9) + L.cell / 2, y: cellY(Math.floor(k / 9)) + L.cell / 2 }; fly({ icon: key === 'boss' ? 'star' : key === 'ring' ? 'light' : 'mon', kind: 'ink', from: at, to: key, n: 0, t0: clock + (delay || 0) }); }, // 段 4：截图用，摆一个飞到半路的东西
  ringFullDemo(delay) { const pt = g.team[0]; if (!ringSt) ringReset(); timeline.push({ t: clock + (delay || 0), fn: () => ringFull(pt, PG.energyMax(g, pt)) }); }, // 段 4：截图用
  placeLater(i, r, c, delay) { timeline.push({ t: clock + (delay || 0), fn: () => { const colorsBefore = colorAt.slice(); const pev = g.place(i, r, c); if (!pev) return; for (let k = 0; k < 81; k++) if (g.board[k] === CELL.BLOCK) colorAt[k] = g.color[k]; juicePets(pev, colorsBefore); } }); }, // 段 4：截图用，过一会儿放一块（看消除碎到一半）
  simDrag(o) { drag = o ? Object.assign({ id: -7, x0: -99, y0: -99, t0: clock - 1, moved: true }, o) : null; }, // 段 4：截图用，摆一个「正拖着」的样子
  rects() { return { L: Object.assign({}, L), buttons: buttons.map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h })), counters: JSON.parse(JSON.stringify(D.counter.pos)), layout: JSON.parse(JSON.stringify(LY.used)), ring: hasPetSlot() ? Object.assign(ringCenter(), { r: ringR() }) : null, slot3: hasPetSlot() ? Object.assign(slotCenter(3), { w: SLOT3W() - 8, h: L.trayH - 12 }) : null }; }, // 段 4 T414：登记过位置的零件
  setFrameTimes(on) { frameTimes = on ? [] : null; }, get frameTimes() { return frameTimes; },
  setDrawLog(on, o) { drawLogArr = on ? [] : null; D.setLog(drawLogArr, o); }, get drawLog() { return drawLogArr; }, liftOf, skillLive, LIFT_GAP, // 段 4：测试读画图记录（T402、T403、T409）
  soundLog: () => P.soundLog.slice(), clearSoundLog: () => { P.soundLog.length = 0; }, rushPulse: () => rushPlayPulse(), endGame, core, T, fixSave, get capsule() { return CAP; }, get uiTop() { return uiTop(); }, openCard, closeCard, cardSettle() { if (startCard) startCard.t = clock - 2; }, readRun, writeRun,
  demoWin(i, full) { CUT.clear(); newPetLevel(i); this.skipCuts(); CUT.clear(); mode = 'play'; g.moves = full ? 1 : Math.min(g.moves, 1); g.over = true; g.won = true; g.reason = 'win'; g._ended = false; endGame(); this.skipCuts(); CUT.clear(); if (g.bigHp > 0 && g.bigCells && g.bigCells.length) { g.bigCells.forEach((k) => { g.board[k] = 0; }); g.bigHp = 0; } mode = 'over'; overAt = clock; }, // 新皮肤总复查：头目关摆的「刚赢」把头目也打掉（真赢头目时头目那 4 格清空）；原来头目还活着、停在开局先演那一跳之前的左上角，结算页暗层后面露半只灰头目 // 段 5：截图、测试用，摆一个刚赢的结算
  demoLose(i, pre) { CUT.clear(); newPetLevel(i); this.skipCuts(); CUT.clear(); mode = 'play'; if (pre) (0, eval)(pre.replace(/G\.g/g, 'window.__game.g')); g.over = true; g.won = false; g.reason = g.rush ? 'time' : 'stuck'; g._ended = false; endGame(); this.skipCuts(); CUT.clear(); mode = 'over'; overAt = clock - 0.4; },
  get version() { return VERSION; }, holdReset(sec) { resetDemo = sec === null ? null : Math.min(0.99, sec / (TIMING.resetHold / 1000)); }, pid: () => UP.pid(),
  get chapView() { return chapView; }, resetMap() { chapView = null; mapSeen = null; mapAnim = null; chapSlide = null; wheelFx = null; danFx = null; danPend = true; silAway = {}; o06 = null; }, get danFx() { return danFx; }, get danBusy() { return danBusy(); }, get silAway() { return silAway; }, get lossLook() { return g && g._look !== undefined ? { at: g._look, len: TIMING.retain.lossLook / 1000 } : null; }, get wheelFx() { return wheelFx; }, get chTint() { return CH.accentLine; }, // 新皮肤：每章同一张纸，换的是暗纹三格线的点缀色（第 278 条）
  campSelect(id) { gardenSel = id; bubbleAt = clock - 1; }, campGuideDemo() { const id = save.petOrder[0]; if (id) { guide = { step: 'scene', who: id, t: clock - 2, lv0: save.pets[id].lv }; openGainDemo(id, save.pets[id].lv); } }, openGainDemo, closeEvo, get evoAnim() { return evoAnim; }, demoEvo(from, to) { evoAnim = { from, to, t: clock, key: 'V_test', lock: false }; }, get DK() { return lastDK; }, get darkFx() { return darkFx; }, darkState, DARK_MS, FX4, get flowers() { return flowers; }, get bigStars() { return bigStars; }, // 新皮肤第 4 块：测试用（skin_fx）
 get guide() { return guide; }, get lvScene() { return lvScene; }, get gardenSel() { return gardenSel; }, get garden() { return garden; },
  REEL, REELS: Object.assign({}, REELS, { byId: clipOf }), openReels, reelPick: (id) => reelPick(reelCat().find((e) => e.id === id)), get room() { return room; }, get live() { return live; }, reelCat, reelReady, reelName, liveEnd, ctx2d: () => ctx, showReel, get reelShow() { return reelShow; },
  get safe() { return SAFE; }, W, H, LY, levelInfo: LVI.levelInfo, get startCard() { return startCard; }, get flyers() { return flyers; }, flyTarget, crumbRect, setPlaytest(v) { PLAYTEST = !!v; }, get playtest() { return PLAYTEST; }, freeze(on) { frozen = !!on; }, redraw() { frame1(); }, get lastUsed() { return lastUsed; }, guides(on) { guidesOn = !!on; }, contentTop, contentBottom, get drag() { return drag; },
};
P.exposeForTest('__game', GAME_API);
