// 段 7 块 E（台账 R-219、R-220；检验法 A11）。不开浏览器。
//   一、R-219 背景乐解码缓存封顶：假 WebAudio 一首一首放完前两章 8 首，缓存里解好的最多 2 首；丢掉的那首再放照样放得出来；
//       换曲的淡入淡出（老曲子 1 秒淡出、停在 +1.05 秒，新曲子 1 秒淡入）和改之前一样；还在缓存里的那首换回来不重新读、不等。
//   二、R-220 头目关转暗补墨流声：假微信（test/wx-env.js）进第 10、20 关头目关，一帧一帧走，墨从头目脚下漫开的那一帧（第一帧有那一团墨）
//       前后 1 帧以内放 inkFlow，一次进关只放一次；普通关不放。进化转暗有没有声音只报（进化有自己的一串声音，不加）。
// 用法：node test/p7_audio.js
const path = require('path');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };

// ---------- 一、背景乐缓存 ----------
{
  delete require.cache[path.join(ROOT, 'js', 'bgmfile.js')];
  const BF = require(path.join(ROOT, 'js', 'bgmfile.js'));
  const SR = 48000; // 微信 iOS 的 WebAudio 一般 48 kHz；单声道每秒 4 字节 × 采样率
  const dur = (key) => BF.MANIFEST[key].loopEnd + 1; // 文件长度 = 循环终点 + 1 秒尾巴（ffprobe 量过）
  const MB = (keys) => keys.reduce((s, k) => s + dur(k) * SR * 4, 0) / 1048576;
  const ramps = []; // { node, kind, v, t }
  const gainNode = (name) => { const n = { name, connected: true, gain: { value: 1 } };
    n.gain.setValueAtTime = (v, t) => { n.gain.value = v; ramps.push({ node: name, kind: 'set', v, t }); };
    n.gain.linearRampToValueAtTime = (v, t) => ramps.push({ node: name, kind: 'ramp', v, t });
    n.gain.cancelScheduledValues = () => {};
    n.connect = () => {}; n.disconnect = () => { n.connected = false; }; return n; };
  const sources = []; let gid = 0;
  const pendingDecode = []; let reads = 0;
  const ctx = {
    currentTime: 10, destination: {},
    createGain: () => gainNode('g' + (++gid)),
    createBufferSource: () => { const s = { buffer: null, connected: true, started: null, stopAt: null, connect() {}, disconnect() { s.connected = false; }, start(when, off) { s.started = off; }, stop(t) { s.stopAt = t; } }; sources.push(s); return s; },
    decodeAudioData: (ab, okf) => { pendingDecode.push(() => okf({ key: ab.key, duration: dur(ab.key), sampleRate: SR, numberOfChannels: 1, length: Math.round(dur(ab.key) * SR) })); },
  };
  const keyOf = (file) => Object.keys(BF.MANIFEST).find((k) => file.endsWith(BF.MANIFEST[k].file));
  const read = (p, cb) => { reads++; cb({ key: keyOf(p) }); };
  ok(BF.init(ctx, null, read), '假 WebAudio 接上');
  const flush = () => { while (pendingDecode.length) pendingDecode.shift()(); };
  const ORDER = ['1_0', '1_1', '1_2', '1_3', '2_0', '2_1', '2_2', '2_3'];
  let maxHeld = 0, maxMB = 0; const heldLog = [];
  ORDER.forEach((key) => {
    const [ch, tier] = key.split('_').map(Number);
    ctx.currentTime += 30; BF.play(ch, tier); flush(); ctx.currentTime += 0.5;
    const h = BF.held(); maxHeld = Math.max(maxHeld, h.length); maxMB = Math.max(maxMB, MB(h)); heldLog.push(key + '→[' + h.join(',') + ']');
  });
  const allMB = MB(ORDER);
  ok(BF.MAX_BUF === 2 && maxHeld <= 2 && BF.playing() === '2_3', 'R-219 一首一首放完 8 首：缓存里解好的最多 ' + maxHeld + ' 首（' + heldLog.slice(-3).join(' ') + '），正在放 ' + BF.playing());
  console.log('  （解码后占的内存，按 48 kHz 单声道算：8 首全留着 ' + allMB.toFixed(1) + ' MB → 最多 ' + maxMB.toFixed(1) + ' MB；丢过 ' + BF.cacheInfo().evicted + ' 次）');
  ok(BF.cacheInfo().evicted === ORDER.length - 2, 'R-219 丢掉的都是最久没用的那首（丢了 ' + BF.cacheInfo().evicted + ' 次 = 8 − 2）');
  // 换曲时间、音量和改之前一样：换一首还在缓存里的（2_3 → 2_2）
  ramps.length = 0; const r0 = reads, s0 = sources.length, t = (ctx.currentTime += 20);
  const old = sources[sources.length - 1];
  BF.play(2, 2);
  const sNew = sources[sources.length - 1];
  const fadeOut = ramps.find((r) => r.kind === 'ramp' && r.v === 0.0001), fadeIn = ramps.find((r) => r.kind === 'ramp' && r.v === 1);
  ok(reads === r0 && sources.length === s0 + 1 && BF.playing() === '2_2' && sNew.buffer && sNew.buffer.key === '2_2' && sNew.started === BF.MANIFEST['2_2'].loopStart,
    'R-219 换回还在缓存里的那首（2_3 → 2_2）：不重新读文件、当场就放（从循环起点 ' + sNew.started + ' 秒起）');
  ok(fadeOut && Math.abs(fadeOut.t - (t + 1)) < 1e-9 && Math.abs(old.stopAt - (t + 1.05)) < 1e-9 && fadeIn && Math.abs(fadeIn.t - (t + 1)) < 1e-9,
    'R-219 换曲照旧：老曲子 1 秒淡到 0.0001、+1.05 秒停；新曲子 0.0001 起 1 秒淡到 1（淡出到 +' + (fadeOut ? (fadeOut.t - t).toFixed(2) : '?') + '、停在 +' + (old.stopAt - t).toFixed(2) + '、淡入到 +' + (fadeIn ? (fadeIn.t - t).toFixed(2) : '?') + '）');
  ok(typeof old.onended === 'function' && (old.onended(), !old.connected), 'A11 淡出那一路放完就断开（onended → disconnect），它拿着的解码缓存收得走');
  // 丢掉的那首再放（1_0 早被丢了）：重新读、解好就放，缓存还是最多 2 首
  ok(!BF.held().includes('1_0'), '1_0 已经不在缓存里（' + BF.held().join(',') + '）');
  ctx.currentTime += 20; const r1 = reads;
  BF.play(1, 0); const waiting = BF.log[BF.log.length - 1];
  flush(); ctx.currentTime += 0.2;
  const sBack = sources[sources.length - 1];
  ok(waiting && waiting.key === '1_0' && waiting.src === 'wait' && reads === r1 + 1 && BF.playing() === '1_0' && sBack.buffer && sBack.buffer.key === '1_0' && BF.log[BF.log.length - 1].src === 'file' && BF.held().length <= 2,
    'R-219 换回丢掉的那首（1_0）：重新读一次、解好就放出来（' + BF.log.slice(-2).map((x) => x.key + ' ' + x.src).join(' → ') + '），缓存 [' + BF.held().join(',') + ']');
  // 正在放的那首不会被丢：放着 1_0 时预先读两首别的
  BF.preload(2, 0); flush(); BF.preload(2, 1); flush();
  ok(BF.held().includes('1_0') && BF.held().length <= 2, 'R-219 正在放的那首不丢：放着 1_0 预先读两首别的，缓存 [' + BF.held().join(',') + ']');
}

// ---------- 二、头目关转暗的墨流声 ----------
{
  const { boot } = require('./wx-env.js');
  const SAVE = { ch1new: 1, econ: 2, seen: { M14: 1, M15: 1 }, taught: { L19: { ok: 1 }, L20: { ok: 1 }, O02: { ok: 1 }, O05: { ok: 1 }, O06: { ok: 1 } }, petTutDone: true, tutorialDone: true, gardenTaught: true, feedTaught: true,
    petStage: 20, introSeen: { catch: true, pet: true, crawl: true, metal: true, rush: true, moss: true, boss: true, baozhu: true, dirt: true, sticky: true, boss2: true }, cutSeen: { chapter0: true, chapter1: true },
    petSeen: { tongque: true, baozhu: true }, pets: { tongque: { lv: 4, exp: 0 }, baozhu: { lv: 3, exp: 0 } }, petOrder: ['tongque', 'baozhu'], activePet: 'tongque', dan: 5, tester: false, loss: {} };
  const E = boot({ seed: 7, store: { luoshu_save_v1: JSON.stringify(SAVE) } });
  const { G } = E;
  const P = require(path.join(ROOT, 'js', 'platform.js'));
  let frame = 0; const snd = [];
  const s0 = P.sound; P.sound = (n, v) => { snd.push({ n: String(n), v, frame, clock: G.clock }); return s0(n, v); };
  const enter = (i) => {
    G.newPetLevel(i); G.skipCuts(); G.mode = 'play'; snd.length = 0;
    let blobAt = null, t0 = null, created = null;
    for (frame = 0; frame < 240; frame++) {
      E.step();
      const f = G.darkFx; if (f && created === null) { created = frame; t0 = f.t0; }
      const ds = G.darkState(); if (blobAt === null && ds.blob && ds.blob.dark) blobAt = { frame, clock: G.clock };
    }
    const ink = snd.filter((s) => s.n === 'inkFlow');
    return { i, ink, blobAt, t0, created };
  };
  [9, 19].forEach((i) => {
    const r = enter(i), first = r.ink[0];
    const lag = first && r.t0 !== null ? Math.round((first.clock - (r.t0 + G.DARK_MS.dots / 1000)) * 1000) : null;
    ok(r.ink.length === 1 && r.blobAt && Math.abs(first.frame - r.blobAt.frame) <= 1 && lag !== null && lag >= 0 && lag <= 17,
      'R-220 第 ' + (i + 1) + ' 关头目关：墨从脚下漫开那一刻放墨流声 inkFlow ' + r.ink.length + ' 次（第 ' + (first ? first.frame : '?') + ' 帧，第一团墨在第 ' + (r.blobAt ? r.blobAt.frame : '?') + ' 帧；比漫开时刻晚 ' + lag + ' 毫秒，一帧 16）');
    ok(first && first.v === 0.5, 'R-220 音量 0.5（和放映里漫墨那一声一样）');
  });
  const n0 = enter(0);
  ok(!n0.ink.length && n0.created === null, '普通关（第 1 关）不转暗、不放墨流声');
  // 进化转暗：只报有没有声音（进化有自己的一串，不加）
  const src = require('fs').readFileSync(path.join(ROOT, 'js', 'main.js'), 'utf8');
  const evo = /function drawEvoFrame[\s\S]*?\n}\n/.exec(src);
  const hits = evo ? [...evo[0].matchAll(/hit\('_s\d', ([\d.]+), \(\) => \{? ?P\.sound\('(\w+)'/g)].map((m) => ({ at: +m[1], n: m[2] })) : [];
  const inDark = hits.filter((h) => h.at * 1000 < G.DARK_MS.dots + G.DARK_MS.spread);
  console.log('  （只报）进化转暗（前 ' + (G.DARK_MS.dots + G.DARK_MS.spread) + ' 毫秒墨点 + 漫墨）里的声音：' + (inDark.length ? inDark.map((h) => h.n + ' @' + h.at + ' 秒').join('、') : '没有') + '；进化一共 ' + hits.map((h) => h.n + '@' + h.at).join(' ') + '（不加墨流声）');
  ok(!E.errs().length, '不报错');
  E.restore();
}
console.log(pass + ' 项通过，' + fail + ' 项没过');
process.exit(fail ? 1 : 0);
