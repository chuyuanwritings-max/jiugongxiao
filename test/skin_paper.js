// 新皮肤第 1 块（全量设计第 279 条，台账 R-198）：颜色表 + 线 + 阴影 + 背景的检查。对着《风格规矩表 1.0》第一、二、三、八、十一节
// S101 色板 A：31 个色一个不多一个不少；段 4 旧名字照第一节对照表换好；转暗那一套和平时同一套键、只换底和线
// S102 每章：同一张纸 #F7E3BC，前两章的点缀线、小标签、胶带、冲锋关的光照第八节第 2 条
// S103 线宽、硬影的通用数值照第二、三节；只有那几档
// S104 纸底只画一次存成图，之后只贴（连画 30 帧不重画）；每帧最先画（盘面、托盘、面板盖在上面，里面不铺暗纹）
// S105 验收清单第 2、3 项：第 1 关局内三种尺寸纸色占六成以上；平时喷漆青是 0（喷漆粉和墨怪角同一个色，只许角那一点）
// S106 盘面外框的章节小标签、关牌胶带用这一章的正面色；章页翻章，底上的点缀跟着换
//      验收清单第 1 项：第 1 关局内色板以外的颜色 ≤ 2%
const path = require('path');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
const PAL = require('../js/palette.js'), D = require('../js/draw.js');
const url = 'file://' + path.join(__dirname, '..', 'preview.html');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };

// ---------- 不开画面的 ----------
const SPEC = ['#F7E3BC', '#F2DDB6', '#FBEACB', '#FFF3DA', '#FFF5DF', '#E2C99D', '#3D2A44', '#D9BE93', '#C9B4A6', '#7C6870', '#B8823A', '#E0AE5A',
  '#F4B53A', '#C9702E', '#FFE08A', '#3D8FE0', '#3B4FA6', '#9AD8FF', '#5DB65A', '#2D7E66', '#B9E57E', '#F0535E', '#AF2C5C', '#FFA889', '#E07B3F', '#A04A3E', '#FFBE78',
  '#2E1D34', '#F6097E', '#7A1E5A', '#18CCE0'];
const sw = PAL.SWATCH.map((c) => c.toUpperCase());
ok(sw.length === 31 && SPEC.every((c) => sw.includes(c)), 'S101 色板 A 31 个色，和规矩表第一节逐个对上' + (sw.length !== 31 ? '（现在 ' + sw.length + ' 个）' : ''));
const T = PAL.TONES, ELEMS = { jin: ['#F4B53A', '#C9702E', '#FFE08A'], tu: ['#E07B3F', '#A04A3E', '#FFBE78'], mu: ['#5DB65A', '#2D7E66', '#B9E57E'], huo: ['#F0535E', '#AF2C5C', '#FFA889'], shui: ['#3D8FE0', '#3B4FA6', '#9AD8FF'] };
ok(Object.keys(ELEMS).every((k) => T[k].face === ELEMS[k][0] && T[k].shade === ELEMS[k][1] && T[k].hi === ELEMS[k][2] && T[k].base === T[k].face && T[k].lit === T[k].hi && T[k].edge === '#3D2A44'), 'S101 五行每组三个（正面、影、高光），旧名字 base = 正面、lit = 高光，边一律墨线');
ok(PAL.BASE.dark === '#F7E3BC' && PAL.BASE.line === '#3D2A44' && PAL.BASE.cream === '#FFF5DF' && PAL.brass.base === '#B8823A' && PAL.brass.lit === '#E0AE5A' && PAL.panel === '#FFF5DF' && PAL.panelOn === '#F7E3BC' && PAL.pit === '#D9BE93' && PAL.grey === '#D6C2A6' && PAL.greyDim === '#A39086' && PAL.inkBody === '#2E1D34' && PAL.inkShade === '#7A1E5A',
  'S101 段 4 旧名字照对照表换：暗底→纸底、线→墨线、奶白→面板、黄铜亮用自己的、面板亮→纸底、坑→纸影、灰→不行灰、灰暗→灰线、墨块体 / 影');
ok(PAL.foe.base === '#2E1D34' && PAL.foe.lit === '#F6097E' && PAL.foe.eye === '#FFF5DF' && PAL.foe.pupil === '#2E1D34', 'S101 墨怪一家：墨黑身体 + 玫红角 + 奶白大眼黑眼珠（段 4 表第 8 行，第 277 条）');
const LK = Object.keys(PAL.LIGHT).sort().join(), DK = Object.keys(PAL.DARK).sort().join(), Dk = PAL.DARK;
ok(LK === DK && Dk.paper === '#2E1D34' && Dk.cellDark === '#3A2742' && Dk.cellLight === '#43304C' && Dk.board === '#3A2742' && Dk.panel === '#3A2742' && Dk.gridLine === '#523B5B' && Dk.frameLine === '#B8823A' && Dk.line === '#0E0810' && Dk.text === '#FFF5DF' && Dk.paperShadow === '#0E0810' && Dk.inkShadow === '#0E0810' && Dk.stone === '#6E5866' && Dk.stoneLine === '#0E0810' && Dk.monBody === '#F6097E' && Dk.monEye === '#FFF5DF' && Dk.drip === '#7A1E5A' && Dk.no === '#523B5B' && Dk.noLine === '#3A2742',
  'S101 转暗那一套（第一节第 3 张表）：和平时同一套键，只换底、格、面板、线、影、石、墨怪身体、灰');
const c1 = PAL.chapter(0), c2 = PAL.chapter(1);
ok(c1.bgTop === '#F7E3BC' && c2.bgTop === '#F7E3BC' && c1.accentLine === '#F7DDAA' && c2.accentLine === '#F4D4AA' && c1.tag === '#F4B53A' && c2.tag === '#E07B3F' && c1.tape === c1.tag && c2.tape === c2.tag && c1.glow === '#FFE08A' && c2.glow === '#FFBE78' && c1.cellA === '#FBEACB' && c1.cellB === '#F2DDB6' && c1.grid === '#E2C99D',
  'S102 每章同一张纸；第一章金：点缀线 #F7DDAA、标签和胶带 #F4B53A、冲锋关的光 #FFE08A；第二章土：#F4D4AA、#E07B3F、#FFBE78（段 4 表第 14 行）');
ok(D.LW.board === 3.5 && D.LW.boardBox === 2.5 && D.LW.boardCell === 1 && D.LW.block === 2 && D.LW.blockMini === 1.5 && D.LW.panel === 2.5 && D.LW.float === 3.5 && D.LW.mainBtn === 3 && D.LW.icon === 2 && D.LW.unit === 1.5 && D.LW.art === 3 && Object.values(D.LW).every((v) => D.LW_SET.includes(v)),
  'S103 线宽照第二节：盘框 3.5、大格线 2.5、小格线 1、方块 2 / 托盘 1.5、面板 2.5、浮起来的卡 3.5、主按钮 3、图标 2；只有 1–3.5 这几档（+ 游戏名 5）');
const sh = (k) => D.shadow(k);
ok(sh('blockMini').off === 2 && sh('block').off === 3 && sh('drag').off === 7 && sh('mainBtn').off === 6 && sh('smallBtn').off === 4 && sh('iconBtn').off === 3 && sh('panel').off === 4 && sh('board').off === 5 && sh('float').off === 8 && sh('homeMon').off === 10
  && ['blockMini', 'block', 'drag', 'smallBtn', 'mainBtn', 'float'].every((k) => sh(k).col === '#3D2A44') && ['iconBtn', 'panel', 'board', 'homeMon'].every((k) => sh(k).col === '#D9BE93') && D.shadow('panel', true).col === '#0E0810' && D.shadow('block', true).col === '#0E0810',
  'S103 硬影照第三节第 2 条：错开 2 / 3 / 7 / 6 / 4 / 3 / 4 / 5 / 8 / 10；能按能拖浮起来的墨色、摆着不动的纸色；转暗两种都是深墨');

// ---------- 开画面的 ----------
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const PAPER = [PAL.A.paper, PAL.A.cellDark, PAL.A.cellLight, PAL.A.board, PAL.A.panel, PAL.A.gridLine, PAL.A.paperShade, PAL.A.dot, ...PAL.ACCENT].map(hex);
const KNOWN = [...new Set(PAL.SWATCH.concat(PAL.DERIVED))].map(hex);
(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  const errs = [];
  for (const [w, h] of [[375, 667], [390, 844], [412, 915]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(url); await page.waitForTimeout(300);
    await page.evaluate(() => { const G = window.__game; G.guides(false); G.setSave({ petTutDone: true, tutorialDone: true, petStage: 0 }); G.newPetLevel(0); G.skipCuts(); G.mode = 'play'; });
    await page.waitForTimeout(1500);
    const r = await page.evaluate(({ PAPER, KNOWN, pink, cyan }) => {
      const G = window.__game; G.freeze(true); G.redraw();
      const cv = document.querySelector('canvas'), c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.drawImage(cv, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data, near = (i, q, t) => Math.abs(d[i] - q[0]) <= t && Math.abs(d[i + 1] - q[1]) <= t && Math.abs(d[i + 2] - q[2]) <= t;
      let n = 0, paper = 0, pk = 0, cy = 0, off = 0;
      for (let i = 0; i < d.length; i += 4 * 3) { n++; if (PAPER.some((q) => near(i, q, 4))) paper++; if (near(i, pink, 10)) pk++; if (near(i, cyan, 10)) cy++; if (!KNOWN.some((q) => near(i, q, 10))) off++; }
      G.setDrawLog(true); G.redraw(); const log = G.drawLog.slice(); G.setDrawLog(false);
      const b0 = G.D.paperBuilt(); for (let k = 0; k < 30; k++) G.redraw(); const b1 = G.D.paperBuilt();
      const iP = log.findIndex((e) => e.what === 'paper'), firstDraw = log.findIndex((e) => ['tile', 'counter', 'mon', 'slab', 'chapTag', 'text'].includes(e.what));
      G.freeze(false);
      return { paper: paper / n, pink: pk / n, cyan: cy / n, off: off / n, built: b1 - b0, papers: log.filter((e) => e.what === 'paper').length, paperFirst: iP >= 0 && (firstDraw < 0 || iP < firstDraw), tag: log.find((e) => e.what === 'chapTag') };
    }, { PAPER, KNOWN, pink: hex(PAL.A.sprayPink), cyan: hex(PAL.A.sprayCyan) });
    const pc = (v) => (v * 100).toFixed(1) + '%';
    ok(r.paper >= 0.6, 'S105 ' + w + '×' + h + ' 第 1 关局内纸色（纸底、格、盘面、面板、格线、纸影、暗纹）占 ' + pc(r.paper) + '（≥ 60%，验收清单第 2 项）');
    ok(r.cyan === 0 && r.pink <= 0.005, 'S105 ' + w + '×' + h + ' 平时喷漆青 ' + pc(r.cyan) + '（= 0）、玫红 ' + pc(r.pink) + '（只有墨怪角，≤ 0.5%，验收清单第 3 项）');
    ok(r.built === 0 && r.papers === 1 && r.paperFirst, 'S104 ' + w + '×' + h + ' 纸底每帧贴一次、最先贴（下面没有别的东西）；连画 30 帧重画了 ' + r.built + ' 次（= 0）');
    ok(r.tag && r.tag.col === PAL.chapter(0).tag && r.tag.w > 20 && r.tag.h > 10, 'S106 ' + w + '×' + h + ' 盘面外框上沿左端一枚小标签，第一章金色');
    ok(r.off <= 0.02, 'S105 ' + w + '×' + h + ' 第 1 关局内色板以外的颜色占 ' + pc(r.off) + '（≤ 2%，验收清单第 1 项；色板 31 个 + 规矩表写明算出来的几个，差 10 以内算同一个色）');
    if (w === 390) {
      // 关牌：上沿中间一条章节色胶带（第二章那一关是土色）
      const cards = [];
      for (const i of [2, 11]) {
        await page.evaluate((i) => { const G = window.__game; G.setSave({ petTutDone: true, tutorialDone: true, petStage: 12 }); G.newPetLevel(i); G.CUT.clear(); }, i);
        await page.waitForTimeout(1100);
        cards.push(await page.evaluate(() => { const G = window.__game; G.setDrawLog(true); G.redraw(); const t = G.drawLog.find((e) => e.what === 'tape'), P = G.LY.used['card.panel']; G.setDrawLog(false); return { mode: G.mode, t, P }; }));
      }
      ok(cards.every((c) => c.mode === 'start' && c.t && Math.abs(c.t.x + c.t.w / 2 - (c.P.x + c.P.w / 2)) < 2 && c.t.y < c.P.y && c.t.y + c.t.h > c.P.y) && cards[0].t.col === PAL.chapter(0).tape && cards[1].t.col === PAL.chapter(1).tape,
        'S106 关牌上沿中间一条胶带：第 3 关金色、第 12 关土色（规矩表第八节第 2 条）');
      // 章页：翻到第二章，底上的点缀线换成第二章的
      const tint = await page.evaluate(async () => { const G = window.__game; G.setSave({ petTutDone: true, tutorialDone: true, petStage: 15 }); G.resetMap(); G.mode = 'map'; await new Promise((r) => setTimeout(r, 600)); G.redraw(); const a = G.chTint; return a; });
      ok(tint === PAL.chapter(1).accentLine, 'S106 章页在第二章：暗纹三格线是第二章的点缀色 ' + tint);
    }
    await page.close();
  }
  ok(!errs.length, '没有报错' + (errs.length ? '：' + errs.slice(0, 2).join(' | ') : ''));
  await browser.close();
  console.log(pass + ' 项通过，' + fail + ' 项没过');
  process.exit(fail ? 1 : 0);
})();
