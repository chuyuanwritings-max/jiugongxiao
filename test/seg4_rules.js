// 段 4 第 9 步（细设计第三节第 12、19 项，第四节 T411 规则那一半）：正好填满的纯函数 core.snugFit；规则早定了、画面这一段接上的 4 条（R-133–R-136）核一遍规则代码
const core = require('../js/core.js'), PG = require('../js/petgame.js'), PLV = require('../js/petlevels.js');
const CELL = core.CELL;
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
const empty = () => new Array(81).fill(0);
// T411：塞满 = 是；旁边留一格空 = 否；2 格的块 = 否；挨着墨怪、障碍、盘边都算挨着
{ const b = empty(); for (let c = 0; c < 9; c++) if (c < 3 || c > 5) b[4 * 9 + c] = 1; for (let c = 3; c <= 5; c++) { b[3 * 9 + c] = 1; b[5 * 9 + c] = 1; } // 第 5 排中间留一个 1×3 的坑，上下都满
  ok(core.snugFit(b, core.PIECES['3h'], 4, 3), 'T411 一条 3 格横条正好塞满一个同样形状的空：是');
  b[3 * 9 + 4] = 0; ok(!core.snugFit(b, core.PIECES['3h'], 4, 3), 'T411 旁边留一格空：否');
  b[3 * 9 + 4] = CELL.MON; ok(core.snugFit(b, core.PIECES['3h'], 4, 3), '挨着的是墨怪也算塞满');
  b[3 * 9 + 4] = CELL.METAL; ok(core.snugFit(b, core.PIECES['3h'], 4, 3), '挨着的是障碍也算塞满'); }
{ const b = empty(); b[1] = 1; b[9] = 1; b[10] = 1; ok(!core.snugFit(b, core.PIECES['1'], 0, 0), 'T411 1 格的块：否'); ok(!core.snugFit(empty().map((v, k) => (k === 2 || k === 9 || k === 10 ? 1 : 0)), core.PIECES['2h'], 0, 0), 'T411 2 格的块：否'); }
{ const b = empty().map((v, k) => (Math.floor(k / 9) === 1 && k % 9 < 3 ? 1 : k === 3 ? 1 : 0)); ok(core.snugFit(b, core.PIECES['3h'], 0, 0), '贴着盘边的那几面算挨着（左上角塞 3 格横条，右边、下面都满）'); }
// 规则层把结果放进 ev.snug，冲锋关不夸；规则别的地方一点不动（留底指纹另查）
{ const st = PLV[13], g = PG.createPetGame({ stage: st, team: [{ id: 'tongque', lv: 3 }], seed: 5 });
  for (let k = 0; k < 81; k++) { g.board[k] = 0; g.mon[k] = null; } for (let c = 3; c <= 5; c++) { g.board[27 + c] = 1; g.board[45 + c] = 1; } g.board[36 + 2] = 1; g.board[36 + 6] = 1; g.hand[0] = core.PIECES['3h'];
  const ev = g.place(0, 4, 3); ok(ev && ev.snug === true, 'g.place 的结果里 ev.snug = true'); }
{ const st = PLV[6], g = PG.createPetGame({ stage: st, team: [{ id: 'tongque', lv: 3 }], seed: 5 }); let snug = false; for (let n = 0; n < 6; n++) { const i = [0, 1, 2].find((j) => g.hand[j] && g.rushGap[j] && g.rushOK(j, g.rushGap[j].r, g.rushGap[j].c)); if (i === undefined) break; const ev = g.place(i, g.rushGap[i].r, g.rushGap[i].c); if (ev && ev.snug) snug = true; } ok(!snug, 'T411 冲锋关不触发（块块本来就正好填满）'); }
// R-133 三尾狐的一道火撞到头目就停：火线里头目后面的格子不在里面
{ const st = PLV[9], g = PG.createPetGame({ stage: st, team: [{ id: 'sanweihu', lv: 6 }], seed: 3 }); g.openingAct && g.openingAct();
  const b0 = g.bigCells[0], r = Math.floor(b0 / 9), c0 = b0 % 9; for (let c = 0; c < 9; c++) { const k = r * 9 + c; if (g.board[k] !== CELL.BOSS) { g.board[k] = 0; g.mon[k] = null; } } const sc = c0 > 2 ? 0 : 8; g.board[r * 9 + sc] = CELL.MON; g.mon[r * 9 + sc] = { t: 'ink', cd: 0 };
  const sk = Object.assign({}, PG.SKILL_PIECE, { pet: 'sanweihu', kind: 'fire', n: 2, uses: 1, lv: 6, special: 'skill' }); g.hand[3] = sk;
  const plan = g.skillPlan({ r, c: sc, dir: sc === 0 ? 'r' : 'l' }); const bi = plan ? plan.cells.findIndex((k) => g.board[k] === CELL.BOSS) : -1;
  ok(plan && bi >= 0 && bi === plan.cells.length - 1, 'R-133 三尾狐的一道火撞到头目就停（头目是最后一格，后面的格子不亮）'); }
// R-134 九尾狐 10 级引火那一手不再另烧一次；R-135 头目身上的火苗每手烧一下，不算头目「挨一下」（不往跳的次数里算）
{ const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'petgame.js'), 'utf8');
  ok(/bs\.fireLit !== g\.moves/.test(src), 'R-134 引火那一手（fireLit = 这一手）每手烧那一下跳过，不另烧一次');
  ok(/bossHit\(b, ev, 1, \{ fire: true \}\)/.test(src) && /if \(o\.hit && st\.bossEvery/.test(src), 'R-135 火苗烧的那一下只传 fire（没有 hit），头目跳的次数不加'); }
// R-136 啃掉泥的那块不会再沾泥：带着 mudded 的块，粘墨怪不往它身上吐
{ const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'petgame.js'), 'utf8');
  ok(/!g\.hand\[j\]\.mudded/.test(src) && /mudded: p\.mudded/.test(src), 'R-136 吐泥只挑没沾过泥的块；啃过以后 mudded 记号还在，不会再沾'); }
console.log(pass + ' 项通过，' + fail + ' 项没过'); process.exit(fail ? 1 : 0);
