// 背景乐文件（段 4 第 11 步，细设计第三节第 20 项、附录 A-7）：前两章 8 首下城风格的曲子（声音试听/AI小样_20261127/游戏用_第1-2章_20261127/）。
// 走和音效同一个 WebAudio context（不用 InnerAudioContext：它的循环会停一下）。文件放在微信分包 audio/ 里，用到才读。
// 读不到、解不开：has() 照样说「有」，但 play() 记一笔「退回合成」，由 platform.js 的 bgm 对象改放 music.js 的代码曲子，不哑、不报错。
// 第三到六章没有文件 → has() 是 false，照旧放代码合成的曲子。
const MANIFEST = { // 照 audio/bgm/bgm_manifest.json 抄（循环起止秒数）；bpm、beat0 是 Kira 用 ffmpeg 解码按起音自相关量的冲锋曲拍子（冲锋关整屏闪跟着它）
  '1_0': { file: 'bgm_c1_t0.mp3', loopStart: 1.0, loopEnd: 49.0019 },
  '1_1': { file: 'bgm_c1_t1.mp3', loopStart: 1.0, loopEnd: 17.3625 },
  '1_2': { file: 'bgm_c1_t2.mp3', loopStart: 1.0, loopEnd: 21.0 },
  '1_3': { file: 'bgm_c1_t3.mp3', loopStart: 1.0, loopEnd: 18.1428, bpm: 112, beat0: 1.18 }, // 一圈 32 拍
  '2_0': { file: 'bgm_c2_t0.mp3', loopStart: 1.0, loopEnd: 60.259 },
  '2_1': { file: 'bgm_c2_t1.mp3', loopStart: 1.0, loopEnd: 22.8189 },
  '2_2': { file: 'bgm_c2_t2.mp3', loopStart: 1.0, loopEnd: 21.0066 },
  '2_3': { file: 'bgm_c2_t3.mp3', loopStart: 1.0, loopEnd: 24.562, bpm: 112, beat0: 1.17 }, // 一圈 44 拍
};
const DIR = 'audio/bgm/';
const VOL = 0.30, FADE = 1.0; // 下城风格鼓多、很满：起始音量比代码曲子（0.45）低；换曲 1 秒淡出、1 秒淡入
let ctx = null, out = null, read = null, muted = false;
const buf = {}, loading = {}, failed = {};
// 解码后的缓存封顶（检验法 A11，台账 R-219）：8 首全解开约 45 MB，低端机会被关掉。只留最近用过的 2 首，
// 再多就丢掉最久没用的那首（只删这里的引用，正在淡出的那一路自己还拿着，放完断开后由垃圾回收收走）；正在放的、想放的那首不丢。
// 丢掉的那首再要放：照第一次那样重新读、解（老曲子照旧 1 秒淡出，新曲子解好就 1 秒淡入，和第一次放一样）
const MAX_BUF = 2;
const lru = []; // 解好的键，最近用过的在最后
let evicted = 0; // 一共丢过几次（测试用）
function used(key) { const i = lru.indexOf(key); if (i >= 0) lru.splice(i, 1); if (buf[key]) lru.push(key); }
function trim() {
  for (let i = 0; lru.length > MAX_BUF && i < lru.length;) {
    const k = lru[i];
    if ((cur && cur.key === k) || want === k) { i++; continue; }
    lru.splice(i, 1); delete buf[k]; evicted++;
  }
}
let cur = null; // { key, src, gain, t0 }
let want = null; // 想放哪一首（测试用 wanted()）
const log = []; // 最近 40 条 { key, src: 'file' | 'synth' | 'wait' }
const note = (key, src) => { log.push({ key, src }); if (log.length > 40) log.shift(); };
function init(audioCtx, bus, readFile) {
  if (ctx) return true;
  if (!audioCtx || !audioCtx.createBufferSource || !audioCtx.decodeAudioData) return false;
  ctx = audioCtx; read = readFile;
  out = ctx.createGain(); out.gain.value = muted ? 0 : VOL; out.connect(bus || ctx.destination);
  return true;
}
const has = (ch, tier) => !!MANIFEST[ch + '_' + tier];
// 先读好（进第一章前先读第一首）；cb(true / false)
function load(key, cb) {
  if (buf[key]) { used(key); if (cb) cb(true); return; }
  if (failed[key] || !ctx || !read) { if (cb) cb(false); return; }
  if (loading[key]) { if (cb) loading[key].push(cb); return; }
  loading[key] = cb ? [cb] : [];
  const done = (ok) => { const l = loading[key] || []; delete loading[key]; if (!ok) failed[key] = true; l.forEach((f) => { try { f(ok); } catch (e) { /* */ } }); };
  try {
    read(DIR + MANIFEST[key].file, (ab) => {
      if (!ab) { done(false); return; }
      try {
        const p = ctx.decodeAudioData(ab, (b) => { buf[key] = b; used(key); trim(); done(true); }, () => done(false));
        if (p && p.catch) p.catch(() => done(false));
      } catch (e) { done(false); }
    });
  } catch (e) { done(false); }
}
const preload = (ch, tier) => { if (has(ch, tier)) load(ch + '_' + tier); };
// 放第 ch 章第 tier 档。返回 true = 文件这一路接手了（读好了就放，没读好就等读好再淡入）；false = 这首读不到，调用的人退回合成
function play(ch, tier, onFail) {
  const key = ch + '_' + tier;
  if (!has(ch, tier) || failed[key] || !ctx) { want = key; note(key, 'synth'); return false; }
  if (cur && cur.key === key) { want = key; return true; } // 同一首在放就不动
  stop(FADE * 1000); want = key; // stop 会把 want 清掉，所以放在它后面
  if (buf[key]) { start(key); note(key, 'file'); return true; }
  note(key, 'wait');
  load(key, (ok) => {
    if (want !== key) return;
    if (ok) { start(key); note(key, 'file'); } else { note(key, 'synth'); if (onFail) onFail(); }
  });
  return true;
}
function start(key) {
  const m = MANIFEST[key], src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
  src.buffer = buf[key]; src.loop = true; src.loopStart = m.loopStart; src.loopEnd = m.loopEnd;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + FADE);
  src.connect(g); g.connect(out); src.start(0, m.loopStart);
  cur = { key, src, gain: g, t0: t, paused: false }; used(key); trim();
}
function stop(fadeMs, keepWant) { // keepWant：换成代码曲子时只停文件这一路，「想放哪一首」还记着
  if (!keepWant) want = null;
  if (!cur) return;
  const c = cur; cur = null;
  try { const t = ctx.currentTime, f = (fadeMs === undefined ? FADE * 1000 : fadeMs) / 1000; c.gain.gain.cancelScheduledValues(t); c.gain.gain.setValueAtTime(c.gain.gain.value, t); c.gain.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.01, f)); c.src.stop(t + Math.max(0.02, f + 0.05)); } catch (e) { /* */ }
  try { c.src.onended = () => { try { c.src.disconnect(); c.gain.disconnect(); } catch (e) { /* */ } }; } catch (e) { /* */ } // 淡出放完断开（A11：节点播完要断开，解码缓存才收得走）
}
// 切后台停、回来接着放（整个 context 也会停，这里只管音量）
function pause() { if (cur && out) try { out.gain.setValueAtTime(0, ctx.currentTime); } catch (e) { /* */ } }
function resume() { if (out && !muted) try { out.gain.setValueAtTime(VOL, ctx.currentTime); } catch (e) { /* */ } }
function setMuted(v) { muted = !!v; if (out) try { out.gain.setValueAtTime(muted ? 0 : VOL, ctx.currentTime); } catch (e) { /* */ } }
// 拍子 0–1（冲锋关整屏闪）：用 manifest 的 bpm、beat0 和 currentTime 算；没填就 null（照备用速度闪）
function beat() {
  if (!cur || !ctx) return null;
  const m = MANIFEST[cur.key]; if (!m.bpm) return null;
  const len = m.loopEnd - m.loopStart, t = ((ctx.currentTime - cur.t0) % len) + m.loopStart - (m.beat0 || 0), per = 60 / m.bpm;
  return ((t / per) % 1 + 1) % 1;
}
const playing = () => (cur ? cur.key : null);
const wanted = () => want;
const held = () => Object.keys(buf); // 现在缓存里解好的是哪几首（测试用）
const cacheInfo = () => ({ max: MAX_BUF, held: held(), lru: lru.slice(), evicted });
module.exports = { MANIFEST, DIR, VOL, init, has, load, preload, play, stop, pause, resume, setMuted, beat, playing, wanted, log, held, cacheInfo, MAX_BUF };
