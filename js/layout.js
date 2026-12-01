// 界面布局表 2.0（段 5 第 2 步，细设计第二节第 3 条、附录 A-2）。给游戏自己排版用，也给「游戏修改器」= 共用界面编辑器（../../00_界面编辑器）用。
// Cc 11-24：「以后我告诉你开游戏修改器，你就打开那个界面，咱们俩一起协同工作」。
// 一个零件一行：它量在哪个「框」里（frame）、横竖怎么贴（ax / ay）、在 390×844 上相对那个框的数（x, y, w, h）。
//   框：screen 整屏；body 内容（胶囊底 + 8 到 屏高 − max(底部横杠, 8)，整屏宽）；sys 胶囊那一行（左边几个「回去」）；
//       above 盘面上沿往上那一条（和盘面的框一样宽）；aboveW 同一条、整屏宽；page 代码自己报的框（board、tray、petslot）；或者另一个登记过的零件。
//   横向 ax：l 贴左（x = 离左边）/ r 贴右（x = 离右边）/ c 居中（x = 往右偏多少）/ cl 中线左边（x = 离中线多远）/ cr 中线右边 / s 左右拉满（x、r = 两头留边）
//   纵向 ay：t 贴顶 / b 贴底（y = 离底多少）/ m 居中（y = 往下偏多少）/ v 上下拉满（y、b = 两头留边）/ a 在框的下面（y = 离框底多少）
//   大小、上下的偏移乘「只跟屏幕宽走的倍数」u = clamp(W / 390, 0.92, 1.1)（三种尺寸上 0.962、1、1.056）；左右的偏移不乘（贴边留多少就是多少）。fixed：全不乘
// 页面代码只许向这里要框（rect / frame），不许直接碰屏幕宽、屏幕高、顶边（T508 搜代码看着）。
// Cc 在修改器里摆好的结果存在 原型/layout.json（version 2），打包时生成 js/layout_data.js，盖在默认值上。修改器本身不进微信包。
const VERSION = 2;
const DEFS = {
  // ---- 每页都有 ----
  'sys.pen': { name: '记一下的笔', screen: '*', frame: 'body', ax: 'l', ay: 'b', x: 8, y: 8, w: 44, h: 44, fixed: true, tap: 1, when: 'playtest' },
  // ---- 主菜单 ----
  'home.settings': { name: '设置', screen: 'home', frame: 'sys', n: 1, tap: 1 },
  'home.title': { name: '游戏名', screen: 'home', frame: 'body', ax: 'c', ay: 't', x: 0, y: 8, w: 240, h: 64 },
  'home.play': { name: '▶（接着打 / 去章页）', screen: 'home', frame: 'body', ax: 'c', ay: 'b', x: 0, y: 96, w: 220, h: 60, tap: 1 },
  'home.version': { name: '版本号', screen: 'home', frame: 'body', ax: 'c', ay: 'b', x: 0, y: 8, w: 160, h: 16 },
  // ---- 章页 ----
  'map.home': { name: '回主菜单', screen: 'map', frame: 'sys', n: 1, tap: 1 },
  'map.settings': { name: '设置', screen: 'map', frame: 'sys', n: 2, tap: 1 },
  'map.wheel': { name: '五行轮（圆的五瓣铜轮 + 远山线；段 6 第 11 步 200 × 40 → 200 × 76）', screen: 'map', frame: 'body', ax: 'c', ay: 't', x: 0, y: 0, w: 200, h: 76 },
  'map.grid': { name: '九个关卡格', screen: 'map', frame: 'body', ax: 's', ay: 'v', x: 16, r: 16, y: 88, b: 184, maxCellH: 1.15 }, // 段 6 第 11 步：轮子高了 36，九格顶边跟着下移 36
  'map.boss': { name: '头目格', screen: 'map', frame: 'body', ax: 's', ay: 'b', x: 16, r: 16, y: 76, h: 96, tap: 1 },
  'map.garden': { name: '宠物园入口', screen: 'map', frame: 'body', ax: 's', ay: 'b', x: 62, xRelease: 16, r: 16, y: 8, h: 56, tap: 1 },
  'map.sil': { name: '下一只宠物的黑剪影（0.9.27，第 5、13、17 关那一格的右下角；量在那一格里 silCell）', screen: 'map', frame: 'silCell', inside: ['map.grid'], ax: 'r', ay: 'b', x: 4, y: 4, w: 40, h: 44 },
  'map.silBoss': { name: '头目格上下一只宠物的黑剪影（0.9.27，第 10 关头目格右下角；量在头目格里 silBoss）', screen: 'map', frame: 'silBoss', inside: ['map.boss'], ax: 'r', ay: 'b', x: 4, y: 4, w: 40, h: 44 },
  // ---- 宠物园 ----
  'camp.back': { name: '回去', screen: 'camp', frame: 'sys', n: 1, tap: 1 },
  'camp.bag': { name: '丹袋', screen: 'camp', frame: 'body', ax: 'r', ay: 't', x: 12, y: 0, w: 72, h: 32 },
  'camp.field': { name: '园子', screen: 'camp', frame: 'body', ax: 's', ay: 'v', x: 16, r: 16, y: 40, b: 92 },
  'camp.strip': { name: '预告条（点它飞成关牌）', screen: 'camp', frame: 'body', ax: 's', ay: 'b', x: 62, xRelease: 16, r: 16, y: 8, h: 72, tap: 1 },
  'camp.demo': { name: '演示板（段 6 填内容）', screen: 'camp', frame: 'camp.field', ax: 'c', ay: 'm', x: 0, y: 0, w: 300, h: 150, layer: 1, when: 'demo' },
  'camp.bubble': { name: '气泡（跟着宠物）', screen: 'camp', frame: 'camp.field', dyn: true, w: 168, h: 64, layer: 1, when: 'bubble' },
  'camp.up': { name: '升级按钮', screen: 'camp', frame: 'camp.bubble', ax: 'l', ay: 'm', x: 12, y: 0, w: 100, h: 44, layer: 1, tap: 1, when: 'bubble' },
  'camp.gain': { name: '这一级多了什么', screen: 'camp', frame: 'camp.bubble', ax: 'r', ay: 'm', x: 12, y: 0, w: 40, h: 40, layer: 1, when: 'bubble' },
  // ---- 关里 ----
  'play.back': { name: '回章页', screen: 'play', frame: 'sys', n: 1, tap: 1 },
  'play.hud': { name: '顶栏那一排（看不见的排版框）', screen: 'play', frame: 'above', ax: 's', ay: 'b', x: 0, r: 0, y: 6, h: 36, rush: { y: 53 }, box: true },
  'play.dan': { name: '3 个丹槽', screen: 'play', frame: 'play.hud', ax: 'l', ay: 'm', x: 4, y: 0, w: 72, h: 36, when: '!rush' },
  'play.waves': { name: '后面还有几拨', screen: 'play', frame: 'play.hud', ax: 'r', ay: 'm', x: 93, y: 0, w: 42, h: 20, when: 'waves' },
  'play.goal': { name: '任务计数器', screen: 'play', frame: 'play.hud', ax: 'r', ay: 'm', x: 4, y: 0, w: 81, h: 36, rush: { ax: 'c', x: 0 }, tap: 1 },
  'play.rushbar': { name: '倒计时条（连刻痕上的丹）', screen: 'play', frame: 'aboveW', ax: 's', ay: 'b', x: 18, r: 18, y: 3, h: 44, when: 'rush' },
  'play.board': { name: '盘面（锁住：手指够不够得着是算出来的）', screen: 'play', frame: 'page', page: 'board', lock: true },
  'play.tray': { name: '托盘（锁住）', screen: 'play', frame: 'page', page: 'tray', lock: true, box: true },
  'play.petslot': { name: '宠物格（锁住）', screen: 'play', frame: 'page', page: 'petslot', lock: true, when: 'pets', box: true },
  'play.ring': { name: '能量环', screen: 'play', frame: 'play.petslot', ax: 'c', ay: 'm', x: 0, y: 4, ring: 0.4, padW: 8, padH: 12, fixed: true, when: 'pets' }, // 半径 = (宠物格 + 边) 短边 × 0.40、圆心往下 4（段 4 的值）
  'play.crumb': { name: '小土块', screen: 'play', frame: 'play.petslot', ax: 'l', ay: 't', x: 2, y: 2, w: 44, h: 44, fixed: true, tap: 1, when: 'crumb' },
  'play.reroll': { name: '换一组', screen: 'play', frame: 'body', ax: 'r', ay: 'b', x: 16, y: 8, w: 120, h: 46, tap: 1, when: 'reroll' },
  // ---- 进关卡片（关牌）----
  'card.panel': { name: '关牌', screen: 'start', frame: 'body', ax: 'c', ay: 'm', x: 0, y: -45, w: 330, h: 284, layer: 1, tall: { h: 312 }, nopet: { h: 176 } }, // tall：第二行放不下、障碍换到第二排；nopet：还没有宠物（第 1、2 关）
  'card.task': { name: '关牌一：任务', screen: 'start', frame: 'card.panel', ax: 's', ay: 't', x: 12, r: 12, y: 20, h: 56, layer: 1 },
  'card.mons': { name: '关牌二：会出现的怪和障碍', screen: 'start', frame: 'card.panel', ax: 's', ay: 't', x: 12, r: 12, y: 90, h: 64, layer: 1, tall: { h: 92 } },
  'card.pets': { name: '关牌三：宠物几选一', screen: 'start', frame: 'card.panel', ax: 's', ay: 'b', x: 12, r: 12, y: 20, h: 96, layer: 1, tap: 1 },
  'card.go': { name: '▶ 开打', screen: 'start', frame: 'card.panel', ax: 'c', ay: 'a', x: 0, y: 14, w: 200, h: 56, layer: 1, tap: 1 },
  // ---- 结算 ----
  'over.panel': { name: '结算板', screen: 'over', frame: 'body', ax: 'c', ay: 'm', x: 0, y: -20, w: 330, h: 250, layer: 1, lose: { h: 290 } },
  'over.slots': { name: '赢：3 个丹槽', screen: 'over', frame: 'over.panel', ax: 's', ay: 't', x: 12, r: 12, y: 28, h: 70, layer: 1, when: 'won' },
  'over.bag': { name: '赢：丹袋', screen: 'over', frame: 'over.panel', ax: 'c', ay: 't', x: 0, y: 118, w: 90, h: 40, layer: 1, when: 'won' },
  'over.go': { name: '赢：回宠物园', screen: 'over', frame: 'over.panel', ax: 'c', ay: 't', x: 0, y: 178, w: 282, h: 56, layer: 1, tap: 1, when: 'won' },
  'over.pet': { name: '输：出战的宠物', screen: 'over', frame: 'over.panel', ax: 'c', ay: 't', x: 0, y: 20, w: 72, h: 72, layer: 1, when: 'lost' },
  'over.left': { name: '输：还差几个', screen: 'over', frame: 'over.panel', ax: 'c', ay: 't', x: 0, y: 104, w: 81, h: 36, layer: 1, when: 'lost' },
  'over.again': { name: '输：再试一次', screen: 'over', frame: 'over.panel', ax: 'c', ay: 't', x: 0, y: 160, w: 282, h: 56, layer: 1, tap: 1, when: 'lost' },
  'over.side1': { name: '输：救命 / 请帮手', screen: 'over', frame: 'over.panel', ax: 'l', ay: 't', x: 24, y: 226, w: 163, h: 44, layer: 1, tap: 1, when: 'side1' },
  'over.dots': { name: '救命还剩几次的小点（段 6）', screen: 'over', frame: 'over.side1', ax: 'c', ay: 'a', x: 0, y: 3, w: 36, h: 12, layer: 1, when: 'side1' },
  'over.side2': { name: '输：回章页 / 宠物园', screen: 'over', frame: 'over.panel', ax: 'r', ay: 't', x: 24, y: 226, w: 107, h: 44, layer: 1, tap: 1, when: 'lost', solo: { ax: 's', x: 24, r: 24 } },
  'over.test': { name: '试玩记录两个按钮', screen: 'over', frame: 'body', ax: 's', ay: 'b', x: 62, r: 16, y: 8, h: 44, tap: 1, when: 'playtest' },
  // ---- 设置 ----
  'set.back': { name: '回去', screen: 'settings', frame: 'sys', n: 1, tap: 1 },
  'set.sound': { name: '声音', screen: 'settings', frame: 'body', ax: 'cl', ay: 't', x: 8, y: 24, w: 72, h: 72, tap: 1 },
  'set.vibe': { name: '震动', screen: 'settings', frame: 'body', ax: 'cr', ay: 't', x: 8, y: 24, w: 72, h: 72, tap: 1 },
  'set.privacy': { name: '隐私指引', screen: 'settings', frame: 'body', ax: 'c', ay: 't', x: 0, y: 110, w: 200, h: 44, tap: 1 },
  'set.wipe': { name: '按住重新开始时要清掉的东西', screen: 'settings', frame: 'body', ax: 's', ay: 't', x: 30, r: 30, y: 158, h: 30, when: 'holding' },
  'set.reset': { name: '重新开始（按住 2 秒）', screen: 'settings', frame: 'body', ax: 'c', ay: 't', x: 0, y: 196, w: 72, h: 72, tap: 1 },
  'set.tester': { name: '测试员模式', screen: 'settings', frame: 'body', ax: 'c', ay: 'b', x: -55, y: 192, w: 210, h: 48, fixed: true, sideMin: 30, tap: 1, when: 'playtest' },
  'set.reels': { name: '放映室（段 6）', screen: 'settings', frame: 'body', ax: 'c', ay: 'b', x: 110, y: 192, w: 100, h: 48, fixed: true, tap: 1, when: 'playtest' },
  'set.send': { name: '把试玩记录发给 Cc', screen: 'settings', frame: 'body', ax: 'c', ay: 'b', x: 0, y: 136, w: 320, h: 48, fixed: true, sideMin: 30, tap: 1, when: 'playtest' },
  'set.copy': { name: '复制文字', screen: 'settings', frame: 'body', ax: 'c', ay: 'b', x: 0, y: 84, w: 320, h: 44, fixed: true, sideMin: 30, tap: 1, when: 'playtest' },
  'set.pid': { name: '编号和屏幕的数（两行小字）', screen: 'settings', frame: 'body', ax: 'c', ay: 'b', x: 0, y: 56, w: 320, h: 26, fixed: true, sideMin: 30, when: 'playtest' },
  // ---- 段 6：放映室（测试员才看得到；细设计附录 A-5）----
  'reels.back': { name: '回去', screen: 'reels', frame: 'sys', n: 1, tap: 1 },
  'reels.stage': { name: '放映框', screen: 'reels', frame: 'body', ax: 'c', ay: 'v', x: 0, w: 358, y: 0, b: 236 },
  'reels.ctrl': { name: '五个方按钮', screen: 'reels', frame: 'body', ax: 'c', ay: 'b', x: 0, y: 188, w: 358, h: 44, tap: 1 },
  'reels.first': { name: '当成第一次', screen: 'reels', frame: 'body', ax: 'l', ay: 'b', x: 16, y: 148, w: 170, h: 32, tap: 1 },
  'reels.forget': { name: '全部当没看过（按住 2 秒）', screen: 'reels', frame: 'body', ax: 'r', ay: 'b', x: 16, y: 148, w: 170, h: 32, tap: 1 },
  'reels.tabs': { name: '8 个分组小签', screen: 'reels', frame: 'body', ax: 's', ay: 'b', x: 16, r: 16, y: 108, h: 32, tap: 1 },
  'reels.list': { name: '清单（上下划）', screen: 'reels', frame: 'body', ax: 's', ay: 'b', x: 60, r: 16, y: 8, h: 92, tap: 1 },
  'reels.pick': { name: '选宠物、选等级', screen: 'reels', frame: 'reels.list', ax: 's', ay: 't', x: 0, r: 0, y: 0, h: 32, layer: 1, tap: 1, when: 'pick' },
  // ---- 段 6：演给你看的东西（细设计附录 A-5）----
  'show.card': { name: '壁画板', screen: 'show', frame: 'body', ax: 'c', ay: 'm', x: 0, y: 0, w: 320, h: 408, layer: 2 },
  'show.ok': { name: '▶（演完才亮）', screen: 'show', frame: 'show.card', ax: 'c', ay: 'b', x: 0, y: 8, w: 72, h: 40, layer: 2, tap: 1 },
  'show.full': { name: '整屏段（出场、主线）', screen: 'show', frame: 'screen', ax: 's', ay: 'v', x: 0, r: 0, y: 0, b: 0, layer: 2 },
};

let data = {};
try { const d0 = require('./layout_data.js') || {}; data = d0.version === VERSION ? d0.elements || {} : {}; } catch (e) { data = {}; }

// ---------- 安全区：每帧一次 ----------
let M = { W: 390, H: 844, safe: { top: 47, bottom: 34, capsule: { left: 296, top: 51, right: 383, bottom: 83 } }, release: false };
const frames = {}; // 页面自己报的框
const nudge = {}; // 测试用：把某个页面框挪一下（T517）
const used = {}; // 这一帧量过哪些零件（修改器画框、检查用）
const u = () => (M.fixedU || Math.max(0.92, Math.min(1.1, M.W / 390)));
function setSafe(W, H, safe, o) { M = Object.assign({ W, H, safe }, o || {}); }
function setRelease(v) { M.release = !!v; }
const capsule = () => M.safe.capsule;
function body() { const top = Math.round(capsule().bottom) + 8, bot = M.H - Math.max(M.safe.bottom || 0, 8); return { x: 0, y: top, w: M.W, h: bot - top }; }
function sysRow() { const c = capsule(); return { x: 0, y: c.top, w: c.left, h: c.bottom - c.top }; }
function sys(n) { const c = capsule(), mid = (c.top + c.bottom) / 2; return { x: 10 + (n - 1) * 48, y: mid - 22, w: 44, h: 44, vis: { x: 10 + (n - 1) * 48 + 6, y: c.top, w: 32, h: c.bottom - c.top } }; }
function setFrame(name, r) { const n = nudge[name]; frames[name] = n ? { x: r.x + n.x, y: r.y + n.y, w: r.w, h: r.h } : { x: r.x, y: r.y, w: r.w, h: r.h }; }
function frame(name) {
  if (name === 'screen') return { x: 0, y: 0, w: M.W, h: M.H };
  if (name === 'body') return body();
  if (name === 'sys') return sysRow();
  if (name === 'above' || name === 'aboveW') { const b = frames.board || { x: 0, y: body().y + 100, w: M.W, h: 0 }, top = body().y; return name === 'above' ? { x: b.x, y: top, w: b.w, h: b.y - top } : { x: 0, y: top, w: M.W, h: b.y - top }; }
  if (DEFS[name]) return used[name] ? Object.assign({}, used[name]) : peek(name);
  return frames[name] || { x: 0, y: 0, w: M.W, h: M.H };
}
function def(id, variant) {
  const d = DEFS[id];
  if (!d) throw new Error('布局表里没有 ' + id);
  let o = Object.assign({}, d);
  if (variant && d[variant]) Object.assign(o, d[variant]);
  if (M.release && d.xRelease !== undefined) o.x = d.xRelease;
  if (data[id]) Object.assign(o, data[id]);
  return o;
}
// 设计稿的数 → 这台手机上的框（逻辑像素）。variant：'rush'、'lose'、'tall'、'solo' 这类同一个零件的另一种排法
function rect(id, variant) {
  const d = def(id, variant), r = peek(id, variant);
  used[id] = Object.assign({}, r, { screen: d.screen, layer: d.layer || 0, tap: !!d.tap, frame: d.frame, lock: !!d.lock, box: !!d.box, variant: variant || null });
  return r;
}
// 这个零件量在哪个框里：外面那个框若是登记过的零件，照它这一帧用的排法（冲锋关、输了的板……）现算
function frameOf(d) { return DEFS[d.frame] ? peek(d.frame, used[d.frame] ? used[d.frame].variant : null) : frame(d.frame); }
// 只算不登记（飞过去撞的落点、点按判断这类不在画的时候要位置的）
function peek(id, variant) {
  const d = def(id, variant);
  let r;
  if (d.frame === 'sys') r = sys(d.n);
  else if (d.frame === 'page') r = Object.assign({}, frames[d.page] || { x: 0, y: 0, w: 0, h: 0 });
  else if (d.dyn) r = Object.assign({}, frames[id] || { x: 0, y: 0, w: d.w * u(), h: d.h * u() });
  else r = place(d, frameOf(d));
  return r;
}
function place(d, F) {
  const k = d.fixed ? 1 : u();
  let x, y, w, h;
  if (d.ring) { const s = Math.min(F.w + (d.padW || 0), F.h + (d.padH || 0)) * d.ring; w = h = s * 2; } else { w = d.w * k; h = d.h * k; }
  if (d.sideMin) w = Math.min(w, F.w - d.sideMin * 2);
  if (d.ax === 's') { x = F.x + d.x; w = F.w - d.x - (d.r || 0); }
  else if (d.ax === 'l') x = F.x + d.x;
  else if (d.ax === 'r') x = F.x + F.w - d.x - w;
  else if (d.ax === 'cl') x = F.x + F.w / 2 - d.x - w;
  else if (d.ax === 'cr') x = F.x + F.w / 2 + d.x;
  else x = F.x + F.w / 2 - w / 2 + (d.x || 0);
  if (d.ay === 'v') { y = F.y + d.y * k; h = F.h - (d.y + (d.b || 0)) * k; }
  else if (d.ay === 't') y = F.y + d.y * k;
  else if (d.ay === 'b') y = F.y + F.h - d.y * k - h;
  else if (d.ay === 'a') y = F.y + F.h + d.y * k;
  else y = F.y + F.h / 2 - h / 2 + (d.y || 0) * k;
  if (d.ring) return { x, y, w, h, cx: x + w / 2, cy: y + h / 2, r: w / 2 };
  return { x, y, w, h };
}
// 这台手机上的框 → 设计稿的数（编辑器存回去用；和 place 一一对应，往返不走样，T509）
function toDesign(id, r, variant) {
  const d = def(id, variant), F = d.frame === 'sys' || d.frame === 'page' || d.dyn ? null : frameOf(d), k = d.fixed ? 1 : u();
  if (!F) return { x: d.x || 0, y: d.y || 0, w: d.w || r.w, h: d.h || r.h };
  const o = {};
  if (d.ax === 's') { o.x = r.x - F.x; o.r = F.x + F.w - r.x - r.w; }
  else { o.w = r.w / k; if (d.ax === 'l') o.x = r.x - F.x; else if (d.ax === 'r') o.x = F.x + F.w - r.x - r.w; else if (d.ax === 'cl') o.x = F.x + F.w / 2 - r.x - r.w; else if (d.ax === 'cr') o.x = r.x - F.x - F.w / 2; else o.x = r.x + r.w / 2 - F.x - F.w / 2; }
  if (d.ay === 'v') { o.y = (r.y - F.y) / k; o.b = (F.y + F.h - r.y - r.h) / k; }
  else { o.h = r.h / k; if (d.ay === 't') o.y = (r.y - F.y) / k; else if (d.ay === 'b') o.y = (F.y + F.h - r.y - r.h) / k; else if (d.ay === 'a') o.y = (r.y - F.y - F.h) / k; else o.y = (r.y + r.h / 2 - F.y - F.h / 2) / k; }
  return o;
}
// 气泡这类跟着东西走的零件：页面算好位置报上来（还是会被检查）
function setDyn(id, r) { frames[id] = { x: r.x, y: r.y, w: r.w, h: r.h }; return rect(id); }
// 元素里的字跟着框缩放：框现在的高 ÷ 默认的高
function k(id, r) { const d = DEFS[id]; return d && d.h ? Math.max(0.6, Math.min(1.6, r.h / (d.h * u()))) : 1; }
function beginFrame() { for (const key in used) delete used[key]; }
function setData(elements) { data = elements || {}; }
function getData() { return data; }
// 旧编辑器还在叫 transform()：给一个不出错的样子（新的换算走 toDesign）
function transform() { return { sx: 1, sy: 1, s: 1, W: M.W, top: body().y, bottom: body().y + body().h, mid: body().y + body().h / 2, ref: { W: 390, top: 91, bottom: 810 } }; }

module.exports = { VERSION, DEFS, rect, peek, def, k, u, place, toDesign, setSafe, setRelease, setFrame, setDyn, frame, frames, body, sys, capsule, nudge, beginFrame, used, setData, getData, transform, get M() { return M; } };
