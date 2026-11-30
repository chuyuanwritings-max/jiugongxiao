// 段 6 第 1 步：小棋盘动画播放器（细设计第三节、第六节 T601–T608；R-100）
// T601 时间只跟毫秒走 / T602 任何一毫秒画得出、画两遍一样 / T603 分镜体检：格式 / T604 分镜不撒谎 / T605 数从规则表来 / T606 不写字 / T607 颜色只从色表取 / T608 快
const fs = require('fs'), path = require('path');
const S6 = require('./seg6_lib.js');
const { ok, done } = S6.counter();
const root = path.join(__dirname, '..');
(async () => {
  // ---------- 不开画面的 ----------
  const { REEL, REELS, PG } = S6.nodeReels();
  const clips = REELS.CLIPS.filter((c) => !c.script);
  const errs = REEL.lint(REELS.CLIPS, { PG });
  const fmt = errs.filter((e) => !/拍（/.test(e.msg)), lie = errs.filter((e) => /拍（/.test(e.msg));
  ok(!fmt.length, 'T603 分镜体检·格式：' + REELS.CLIPS.length + ' 段编号不重、分组在名单里、每拍不超出总长、动作都在 ' + REEL.VOCAB.length + ' 个词里、壁画正好 3 格' + (fmt.length ? '：' + fmt.slice(0, 3).map((e) => e.id + ' ' + e.msg).join('；') : ''));
  ok(REEL.VOCAB.length === 53 && !REEL.VOCAB.some((v) => /text|word|label/i.test(v)), 'T603 词表 53 个，没有「写字」这个动作');
  const bad = REEL.lint([{ id: 'x1', group: 'nope', len: 100, beats: [{ at: 0, do: 'text.write' }, { at: 900, do: 'wait' }] }, { id: 'x2', group: 'mural', lock: true, len: 7000, panes: [[0, 100]], beats: [] }], { PG });
  ok(bad.some((e) => /分组/.test(e.msg)) && bad.some((e) => /词表/.test(e.msg)) && bad.some((e) => /超出总长/.test(e.msg)) && bad.some((e) => /6 秒/.test(e.msg)) && bad.some((e) => /3 格/.test(e.msg)), 'T603 体检自己会报错：坏分组、不在词表的动作、超出总长、锁着超过 6 秒、壁画不是 3 格都抓得到');
  ok(!lie.length, 'T604 分镜不撒谎：每段逐拍照规则核过（羽毛只啄方块墨块金属、火只落墨怪头目、丝只补同一排的空格、爪子只夹手上的块且夹完还连着、碎的那排确实满了）' + (lie.length ? '：' + lie.slice(0, 3).map((e) => e.id + ' ' + e.msg).join('；') : ''));
  const B = REEL.lint([
    { id: 'y1', group: 'skill', len: 1000, panes: [[0, 300], [300, 600], [600, 1000]], params: { pet: 'tongque' }, stage: { cols: 3, rows: 1, rowsAt: ['m#.'] }, beats: [{ at: 100, do: 'skill.use', kind: 'peck', who: [0, 0] }] },
    { id: 'y2', group: 'skill', len: 1000, panes: [[0, 300], [300, 600], [600, 1000]], params: { pet: 'modou' }, stage: { cols: 3, rows: 1, rowsAt: ['m..'] }, beats: [{ at: 100, do: 'skill.use', kind: 'silk', cells: [[0, 0]] }] },
    { id: 'y3', group: 'mural', len: 1000, panes: [[0, 300], [300, 600], [600, 1000]], stage: { cols: 3, rows: 1, rowsAt: ['#.#'] }, beats: [{ at: 100, do: 'unit.clear', cells: [[0, 0], [0, 1], [0, 2]] }] },
    { id: 'y4', group: 'mural', len: 1000, panes: [[0, 300], [300, 600], [600, 1000]], stage: { cols: 3, rows: 1, rowsAt: ['##Z'] }, beats: [{ at: 100, do: 'cell.set', who: [0, 2], t: '#' }] },
    { id: 'y5', group: 'skill', len: 1000, panes: [[0, 300], [300, 600], [600, 1000]], params: { pet: 'huli' }, stage: { cols: 3, rows: 1, rowsAt: ['#..'] }, beats: [{ at: 100, do: 'skill.use', kind: 'fire', who: [0, 0] }] },
  ], { PG });
  ok(['y1', 'y2', 'y3', 'y4', 'y5'].every((id) => B.some((e) => e.id === id)), 'T604 体检自己会抓谎：啄墨怪、丝缠墨怪、没满的排碎了、金属被直接换掉、火落在方块上，五种都报出来');
  // T605：数从规则表来
  const FORMS = { tongque: ['K01', 'K06', 'K11'], baozhu: ['K03', 'K08', 'K12'], modou: ['K04', 'K09', 'K13'], huli: ['K02', 'K07', 'K14'], lvgui: ['K05', 'K10', 'K15'] };
  let skillOk = 0, skillAll = 0, gainOk = 0, gainAll = 0; const miss = [];
  Object.keys(FORMS).forEach((pet) => { for (let lv = 1; lv <= 10; lv++) {
    const id = FORMS[pet][lv >= 10 ? 2 : lv >= 5 ? 1 : 0], clip = REELS.byId(id); if (!clip) { miss.push(id); continue; }
    skillAll++; const R = REEL.prep(clip, { pet, lv }), st = REEL.stateAt(R, 0); if ((!st.ring || st.ring.max === PG.ringOf(pet, lv)) && R.P.base.n === PG.skillN(pet, lv)) skillOk++;
    if (lv < 10) { const kind = PG.petGain(pet, lv), g = REELS.byId(kind === 'ring' ? 'G_ring' : kind === 'n' ? REELS.GAIN_N[pet] : null); if (!g) continue; gainAll++; const RG = REEL.prep(g, { pet, lv0: lv, lv1: lv + 1 }), a = REEL.stateAt(RG, 0, 0), z = REEL.stateAt(RG, g.len, 1);
      if (kind === 'ring' ? a.ring.max === PG.ringOf(pet, lv) && z.ring.max === PG.ringOf(pet, lv + 1) && REEL.stateAt(RG, g.len, 0).ring.max === PG.ringOf(pet, lv) : RG.P[0].n === PG.skillN(pet, lv) && RG.P[1].n === PG.skillN(pet, lv + 1)) gainOk++; }
  } });
  ok(skillAll > 0 && skillOk === skillAll, 'T605 技能壁画的环格数、打几格 = 规则表（' + skillOk + ' / ' + skillAll + ' 个宠物 × 等级' + (miss.length ? '；还没做的 ' + [...new Set(miss)].join('、') : '') + '）');
  ok(gainAll > 0 && gainOk === gainAll, 'T605 升级演示：左边是升级前、右边是升级后的数（' + gainOk + ' / ' + gainAll + '）');
  const src = S6.stripComments(fs.readFileSync(path.join(root, 'js', 'reels.js'), 'utf8'));
  const hard = (src.match(/ring: \{[^}]*\}/g) || []).filter((s) => /(max|lit): \d/.test(s)).concat((src.match(/runs: \[[^\]]*\]/g) || []).filter((s) => /n: \d/.test(s)));
  ok(!hard.length, 'T605 分镜文件里环的格数、亮几格、连着几格都只写占位（' + (hard[0] || '没有写死的数') + '）');
  // T606 / T607
  const reelSrc = S6.stripComments(fs.readFileSync(path.join(root, 'js', 'reel.js'), 'utf8'));
  ok(!/fillText|strokeText|measureText|\btext\(/.test(reelSrc) && !S6.CJK.test(src), 'T606 播放器里没有写字的调用；分镜文件去掉注释以后没有汉字');
  const RE = /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|\brgba?\(/;
  ok(!RE.test(reelSrc) && !RE.test(src), 'T607 两个新文件里没有写死的颜色（全从色表取）');
  // ---------- 开画面的 ----------
  const browser = await S6.launch();
  const page = await S6.open(browser, 390, 844), tag = '390×844';
  await S6.setState(page, ['', S6.SAVE(), '(G) => { G.mode = "home"; }'], 400);
  // T601
  const r1 = await S6.inPage(page, (G, REEL, REELS, ctx) => {
    const run = (dt, n, tail) => { const r = REEL.open(REELS.byId('M03'), { frame: { x: 51, y: 200, w: 288, h: 340 }, mute: true }); for (let i = 0; i < n; i++) r.update(dt); if (tail) r.update(tail); const log = []; G.D.setLog(log, { tiles: true }); r.draw(ctx); G.D.setLog(null); return { t: r.t, log: JSON.stringify(log.map((e) => { const o = Object.assign({}, e); delete o.t; return o; })) }; };
    const a = run(16, 125), b = run(33, 60, 20); return { ta: a.t, tb: b.t, same: a.log === b.log, n: a.log.length };
  });
  ok(r1.ta === 2000 && r1.tb === 2000 && r1.same && r1.n > 100, 'T601 每步 16 毫秒和每步 33 毫秒各走到第 2000 毫秒，两次的画图记录逐项相等（' + r1.n + ' 字节）');
  // T602
  const r2 = await S6.inPage(page, (G, REEL, REELS, ctx) => {
    const out = []; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    REELS.CLIPS.filter((c) => !c.script).forEach((clip) => {
      const r = REEL.open(clip, { frame: { x: 51, y: 200, w: 288, h: 340 }, mute: true });
      const one = (ms) => { r.seek(ms); const log = []; G.D.setLog(log, { tiles: true }); r.draw(ctx); G.D.setLog(null); return JSON.stringify(log.map((e) => { const o = Object.assign({}, e); delete o.t; return o; })); };
      let same = true; for (let i = 0; i < 5; i++) { const ms = Math.floor(rnd() * clip.len); if (one(ms) !== one(ms)) same = false; }
      const end = one(clip.len), over = one(clip.len + 5000);
      out.push({ id: clip.id, same, last: end === over, drew: end.length > 50 });
    }); return out;
  });
  ok(r2.length && r2.every((x) => x.same && x.last && x.drew), 'T602 ' + r2.length + ' 段各随机挑 5 个时刻画两遍逐项相等；跳到总长以后 = 最后一帧' + (r2.filter((x) => !(x.same && x.last && x.drew)).map((x) => '；' + x.id + ' 不对').join('')));
  // 三种摆法都画得出：三格竖排（每格一样东西）、两格并排、帧里有播放器的记录
  const m = await S6.drawAt(page, 'M03', 2400), panes = m.filter((e) => e.what === 'reel' && e.actor === 'pane');
  ok(panes.length === 3 && panes[1].cur && panes[0].a <= 0.35 && panes[2].a === 0, 'M03 第 2400 毫秒：三格竖排，第二格在演，第一格暗到 35%（' + panes.map((p) => p.a).join(' / ') + '）');
  const gp = await S6.drawAt(page, 'G_ring', 3000, { params: { pet: 'tongque', lv0: 1, lv1: 2 }, frame: { x: 45, y: 300, w: 300, h: 150 } }), rings = gp.filter((e) => e.what === 'ring');
  ok(rings.length === 2 && rings[0].max === 8 && rings[1].max === 7 && rings[1].lit === 7 && rings[0].lit === 7, 'G-环（小铜雀 1 → 2 级）第 3000 毫秒：左环 8 格亮 7、右环 7 格亮满（' + rings.map((r) => r.max + '/' + r.lit).join('、') + '）');
  // T608
  const r8 = await S6.inPage(page, (G, REEL, REELS, ctx) => {
    const clip = REELS.byId('M03'), F = { x: 51, y: 200, w: 288, h: 340 }; const warm = REEL.open(clip, { frame: F, mute: true }); for (let t = 0; t <= clip.len; t += 16) { warm.seek(t); warm.draw(ctx); }
    const c0 = G.D.cacheCount(), ms = []; let r = REEL.open(clip, { frame: F, mute: true });
    // 真的一帧一帧放（每帧交给浏览器画出来再放下一帧），量播放器画这一帧用了多久
    return new Promise((res) => { let last = performance.now(); const t9 = last + 10000; const step = () => { const now = performance.now(); r.update(Math.min(50, now - last)); last = now; if (r.done) r = REEL.open(clip, { frame: F, mute: true }); const t0 = performance.now(); r.draw(ctx); ms.push(performance.now() - t0); if (now < t9) requestAnimationFrame(step); else { ms.sort((a, b) => a - b); res({ p95: ms[Math.floor(ms.length * 0.95)], max: ms[ms.length - 1], c0, c1: G.D.cacheCount(), n: ms.length }); } }; requestAnimationFrame(step); });
  });
  ok(r8.p95 <= 4 && r8.max <= 12, 'T608 三格壁画连放 10 秒（' + r8.n + ' 帧）：每帧第 95 百分位 ' + r8.p95.toFixed(2) + ' 毫秒（≤ 4），最慢 ' + r8.max.toFixed(2) + '（≤ 12）');
  ok(r8.c0 === r8.c1, 'T608 零件缓存放前 ' + r8.c0 + ' 个、放后 ' + r8.c1 + ' 个（一样）');
  // 挂钩：showReel 画在屏幕上、不报错
  await page.evaluate(() => window.__game.showReel('K01', { pet: 'tongque', lv: 4 })); await page.waitForTimeout(600);
  const hk = await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const d = G.drawLog.slice(); G.setDrawLog(false); return { n: d.filter((e) => e.what === 'reel' && e.clip === 'K01').length, t: G.reelShow && G.reelShow.t }; });
  ok(hk.n > 10 && hk.t > 300, 'main.js 的挂钩 showReel：K01 画在屏幕上，时间照常往前（' + Math.round(hk.t) + ' 毫秒）');
  await page.evaluate(() => window.__game.showReel(null));
  ok(!page.errs.length, tag + ' 没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
  await page.close(); await browser.close();
  process.exit(done() ? 1 : 0);
})();
