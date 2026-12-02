// 「演给你看」的闸门（段 6 第 3 步，细设计第一节第 2 条、附录 A-3；R-018、R-092）。
// 全游戏所有演示（说明壁画、技能壁画、升级演示、新宠物出场、进化接新本事、主线）都从这一个口子进，它管四件事：这段看过没有；看的时候点了算不算；演完等点；演完记账。
// 规矩（R-018 照全量设计第 120 条收口）：这个存档第一次看 = 播放中点了没反应（▶ 是灰的，点它只抖一下），最长 6 秒，演完停在最后一帧等你点 ▶ 或板上任何地方；
// 第二次起点哪里都立刻关，不点就自己从头再放。屏幕上不加快进、跳过、进度条。播放出错：马上关掉、记成看过、记一条错误，回到原来的画面（不许卡住）。
// 不依赖 main.js：init 时把要用的东西传进来，Node 里也能读。
const PAL = require('./palette.js'), D = require('./draw.js');
let A = null; // init 传进来的：{ REEL, LY, clip(id), save(), persist(), rec(), sound(), haptic(), icon(), button(), W, H, T }
let AUTO = null; // 放映室实景段里：所有演示不锁、演完多久自己收（毫秒）；平时 null
const Q = []; // 排队的下一段
let cur = null; // 正在演的：{ id, r, lock, layout, frame, then, t, done, doneAt, closeAt, shakeAt, opts }
function init(o) { A = o; }
const clipGain = (id) => { const c = A.clip(id); return c && c.gain === 'ring' ? 'ring' : c && c.gain ? 'n' : ''; };
const TM = () => (A && A.T) || { okReady: 150, showIn: 180, showOut: 180, greyShake: 240, showAutoClose: 800, lockMax: 6000 };
function seenN(id) { const s = A.save(); return (s.seen && s.seen[id]) || 0; }
// 开一段。opts：{ then 关掉以后, lock 不写 = 这段的 lock 且没看过, layout, frame, params, autoClose 不锁时演完多久自己收（毫秒）, key 记「看过」用的名字（默认 = 编号）,
//   chain 锁着的这段演完直接接下一段（不出 ▶、不淡出）, from 从第几毫秒起演 }（chain、from 段 7 C 加；放映室的实景段里两样都不管）
function show(id, params, opts) {
  opts = opts || {};
  const clip = A.clip(id);
  if (!clip) { if (opts.then) opts.then(); return false; }
  const key = opts.key || id, lockW = opts.lock !== undefined ? !!opts.lock : !!clip.lock && !seenN(key);
  let lock = lockW; if (AUTO !== null) { lock = false; opts = Object.assign({}, opts, { autoClose: AUTO }); } // 放映室的实景段：不锁，演完 AUTO 毫秒自己收
  const layout = opts.layout || (clip.sides ? 'pair' : clip.panes ? 'mural' : 'full');
  let r = null; try { r = A.REEL.open(clip, { params, frame: { x: 0, y: 0, w: 10, h: 10 }, layout }); } catch (err) { const s = A.save(); if (!s.seen) s.seen = {}; s.seen[key] = Math.max(1, s.seen[key] || 0); A.persist(); A.rec('b', 'showErr_' + id); if (A.onError) A.onError('show ' + id, err); if (opts.then) opts.then(); return false; }
  if (opts.from > 0 && AUTO === null) r.seek(opts.from - 0.5); // 段 7 C：从这一段的第几毫秒起演（新宠物出场接技能壁画：只演第三格，前两格停在演完的样子）
  cur = { id, key, r, lock, layout, okId: opts.okId || null, then: opts.then || null, t: 0, done: false, doneAt: -1, closeAt: -1, shakeAt: -9, opts, params };
  A.rec('b', 'showStart_' + id); A.sound('showOpen', 0.4);
  return true;
}
function queue(list, then) { list.forEach((x, n) => Q.push({ id: x.id, params: x.params, opts: Object.assign({}, x.opts || {}, n === list.length - 1 ? { then } : {}) })); if (!cur) next(); }
function next() { const n = Q.shift(); if (!n) return false; const th = n.opts.then; n.opts.then = () => { if (th) th(); if (!cur) next(); }; show(n.id, n.params, n.opts); return true; }
// 板子摆在哪：壁画三格竖排在壁画板里（下面一个 ▶）；演示板两格并排；整屏铺满
function frames() {
  const LY = A.LY, c = cur;
  if (c.layout === 'full') { const F = LY.rect('show.full'); return { card: F, inner: F, ok: { x: F.x + F.w / 2 - 36, y: F.y + F.h - 40 - Math.max(24, A.bottom ? A.bottom() : 24), w: 72, h: 40 } }; }
  if (c.layout === 'pair') { const F = c.opts.frame || LY.rect('camp.demo'), okW = 72 * LY.u(), okH = 36 * LY.u(); return { card: F, inner: { x: F.x + 6, y: F.y + 6, w: F.w - 12, h: F.h - okH - 14 }, ok: { x: F.x + F.w / 2 - okW / 2, y: F.y + F.h - okH - 4, w: okW, h: okH } }; }
  const F = LY.rect('show.card'), ok = LY.rect('show.ok');
  return { card: F, inner: { x: F.x + 16, y: F.y + 14, w: F.w - 32, h: ok.y - F.y - 22 }, ok };
}
function update(dt) {
  if (!cur) return;
  try {
    const c = cur; c.t += dt;
    if (c.closeAt >= 0) { if (c.t - c.closeAt >= TM().showOut) finish(); return; }
    c.r.update(dt);
    if (c.r.done && !c.done && c.lock && c.opts.chain && AUTO === null) { close('chain'); finish(); return; } // 段 7 C（全量设计第 292 条）：连着的一段（新宠物出场）演完不等 ▶、不淡出，直接接排着的下一段——两段合成一段
    if (c.r.done && !c.done) { c.done = true; c.doneAt = c.t; if (c.lock) A.sound('okReady', 0.5); }
    if (c.done && !c.lock) { if (c.opts.autoClose !== undefined) { if (c.t - c.doneAt >= c.opts.autoClose) close('auto'); } else if (c.t - c.doneAt >= 1200) { c.r.restart(); c.done = false; } }
  } catch (err) { fail(err); }
}
// ▶ 亮了没有（锁着的那段：演完 150 毫秒后才亮）
const okLit = () => !!cur && (!cur.lock || (cur.done && cur.t - cur.doneAt >= TM().okReady));
function draw(ctx) {
  if (!cur) return;
  try {
    const c = cur, Fr = frames(), sIn = Math.min(1, c.t / TM().showIn), sOut = c.closeAt >= 0 ? 1 - Math.min(1, (c.t - c.closeAt) / TM().showOut) : 1, k = Math.min(sIn, sOut);
    c.r.frame = Fr.inner;
    const full = c.layout === 'full', strp = (A.REEL && A.REEL.stripes) || ((cx2, kk, fn) => { if (kk >= 0.5) fn(); });
    { const RV = PAL.roles(false); if (full) strp(ctx, k, () => { ctx.fillStyle = PAL.DARK.paper; ctx.fillRect(0, 0, A.W, A.H); }); else { ctx.fillStyle = PAL.a(RV.veil, RV.veilAlpha * k); ctx.fillRect(0, 0, A.W, A.H); } /* 新皮肤收尾块：整屏的出场、主线 = 头目底实色，进出 = 细横纹显隐（原来整屏淡入）；新皮肤第 4 块：头目底 #2E1D34 不透明（和进化同一套暗色），原来墨线 92% */ } // 新皮肤第 3 块：说明卡、演示板后面盖纸底色六成（规矩表第五节第 2 条）；整屏的段（出场、主线）照旧墨色，转暗归第 4 块 // 12-01 画面验收第 5 条：宠物园的演示板后面也压暗（园里走动的宠物、喂丹气泡不再从板子上下冒出来抢眼）
    D.rec('layer', Fr.card.x, Fr.card.y, Fr.card.w, Fr.card.h, { name: 'show', id: c.id }); // 画图记录：从这里起是演示（底下那页不算）
    ctx.save(); const cx = Fr.card.x + Fr.card.w / 2, cy = Fr.card.y + Fr.card.h / 2, sc = full ? 1 : Math.max(0.001, A.REEL && A.REEL.backOut ? A.REEL.backOut(k) : k); ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy); // 新皮肤收尾块：说明卡、演示板进出 = 从中心弹出 / 缩没（原来 85% → 100% 边放大边淡入）；整屏的段不缩放，跟着底色细横纹显隐
    if (c.layout !== 'full') D.slab(ctx, Fr.card.x, Fr.card.y, Fr.card.w, Fr.card.h, 18, { kind: 'float', lw: D.LW.float }); // 新皮肤第 3 块：说明卡 / 演示板 = 浮起来的卡（面板色、圆角 18、描边 3.5、墨线硬影 8，不倾斜）
    if (full && k < 0.999) strp(ctx, k, () => c.r.draw(ctx)); else c.r.draw(ctx);
    if (c.layout === 'pair') D.rec('demo', Fr.card.x, Fr.card.y, Fr.card.w, Fr.card.h, { kind: clipGain(c.id), id: c.id });
    // ▶：演的时候灰的（不进按钮表），演完变黄铜、亮边一明一暗；不锁的段不画 ▶（点哪儿都关）
    const ok = Fr.ok, lit = okLit(), sh = c.t - c.shakeAt < TM().greyShake ? Math.sin(((c.t - c.shakeAt) / TM().greyShake) * Math.PI * 6) * 5 : 0;
    if (c.lock || c.layout === 'pair') {
      ctx.save(); ctx.translate(sh, 0);
      const br = 0.5 + 0.5 * Math.sin((c.t / 1200) * Math.PI * 2); // 新皮肤第 3 块：▶ = 主按钮画法；演的时候用不了（灰），演完金色、高光条一明一暗（1.2 秒一轮）
      D.btn(ctx, ok.x, ok.y, ok.w, ok.h, 'main', { off: !lit, lit: lit ? br : undefined, id: 'showOk' });
      A.icon('play', ok.x + ok.w / 2, ok.y + ok.h / 2, Math.min(34, ok.h * 0.6), D.inkOf(!lit));
      ctx.restore();
      D.rec('showOk', ok.x, ok.y, ok.w, ok.h, { lit, id: c.id });
    }
    ctx.restore();
    if (c.closeAt < 0) {
      if (lit && c.lock) { A.button({ id: c.okId || 'introOk', x: ok.x, y: ok.y, w: ok.w, h: ok.h, fn: () => close('ok') }); A.button({ id: 'showTap', x: Fr.card.x, y: Fr.card.y, w: Fr.card.w, h: Fr.card.h, fn: () => close('tap') }); }
      else if (!c.lock) A.button({ id: 'showTap', x: 0, y: 0, w: A.W, h: A.H, fn: () => close('tap') });
    }
  } catch (err) { fail(err); }
}
// 点屏幕：main.js 的 onTouchBody 在笔以外的地方先交给这里。返回 true = 吃掉了
function touch(type, x, y) {
  if (!cur) return false;
  if (type !== 'down') return true;
  const c = cur; if (c.closeAt >= 0) return true;
  const Fr = frames(), inR = (R) => x >= R.x && x <= R.x + R.w && y >= R.y - 4 && y <= R.y + R.h + 6;
  if (c.lock && !okLit()) { if (inR(Fr.ok)) { c.shakeAt = c.t; A.sound('greyTap', 0.4); } return true; } // 锁着：没反应（灰 ▶ 只抖一下）。时间不跳
  if (c.lock) { if (inR(Fr.ok)) close('ok'); else if (inR(Fr.card)) close('tap'); return true; }
  close('tap'); return true;
}
function close(how) {
  const c = cur; if (!c || c.closeAt >= 0) return;
  const s = A.save(); if (!s.seen) s.seen = {}; s.seen[c.key] = (s.seen[c.key] || 0) + 1; if (c.key !== c.id) s.seen[c.id] = (s.seen[c.id] || 0) + 1; A.persist();
  if (how !== 'chain') { A.rec('b', how === 'ok' ? c.okId || 'introOk' : how === 'auto' ? 'showAuto' : 'showTap'); A.sound('tap', 0.4); A.haptic('light'); } A.rec('b', 'showEnd_' + c.id);
  c.closeAt = c.t;
}
function finish() { const c = cur; cur = null; if (c && c.then) { try { c.then(); } catch (err) { if (A.onError) A.onError('showThen', err); } } if (!cur) next(); } // 排着队的下一段接着演（演完这一段的 then 没接着开新的）
function fail(err) {
  const c = cur; if (!c) return; cur = null;
  const s = A.save(); if (!s.seen) s.seen = {}; s.seen[c.key] = Math.max(1, s.seen[c.key] || 0); A.persist();
  A.rec('b', 'showErr_' + c.id); if (A.onError) A.onError('show ' + c.id, err);
  if (c.then) { try { c.then(); } catch (e2) { /* 回不去也不能卡住 */ } }
}
// 切到后台再回来：这一段从头放，还是锁着
function restartIfPlaying() { if (cur && !cur.done && cur.closeAt < 0) { cur.r.restart(); cur.t = Math.min(cur.t, TM().showIn); } }
// 测试专用：不管锁不锁，马上演完并关掉（G.skipShow / G.skipCuts 调它）。返回关掉了几段
function skipForTest() { let n = 0; while (cur && n < 20) { const c = cur; if (c.closeAt < 0) close('ok'); finish(); n++; } return n; }
function clear() { cur = null; Q.length = 0; }
function setAuto(ms) { AUTO = ms === undefined ? null : ms; }
module.exports = { setAuto, init, show, queue, update, draw, touch, close, skipForTest, clear, restartIfPlaying, seen: seenN, get active() { return cur; }, get queued() { return Q.length; }, okLit, frames: () => (cur ? frames() : null) };
