// T401（段 4 细设计第四节）：色表以外没有写死的颜色。扫 game.js、js/ 里所有 #RRGGBB、#RGB、rgb(、rgba(（注释不算）。色表 js/palette.js 除外。
// 过场和旧拼画那四个文件（cuts.js、cutscene.js、art.js、logimg.js）段 6 才换；platform.js 里那几处是给试玩朋友用的网页小工具（发记录、截屏页），
// 归「上传线」那边的会话管，这一段不许动。这五个先记下现在各有几处，只许少不许多。
// T402 ①：色表里没有「红」「危险」这类名字（红只当火用，不当提示）。
// 用法：node tools/colorscan.js   （check-all 里叫 colorscan）
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const FROZEN = { 'js/cuts.js': 64, 'js/cutscene.js': 36, 'js/art.js': 119, 'js/logimg.js': 4, 'js/platform.js': 15 };
const SKIP = new Set(['js/palette.js', 'js/layout_data.js']);
const files = ['game.js'].concat(fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f));
const RE = /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|\brgba?\(/g;
// 去掉注释（// 到行尾、/* … */），字符串里的不动
function stripComments(src) {
  let out = '', i = 0, q = null;
  while (i < src.length) {
    const ch = src[i], nx = src[i + 1];
    if (q) { out += ch; if (ch === '\\') { out += nx || ''; i += 2; continue; } if (ch === q) q = null; i++; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { q = ch; out += ch; i++; continue; }
    if (ch === '/' && nx === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (ch === '/' && nx === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue; }
    out += ch; i++;
  }
  return out;
}
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
const over = [];
for (const f of files) {
  if (SKIP.has(f)) continue;
  const src = stripComments(fs.readFileSync(path.join(root, f), 'utf8')), hits = src.match(RE) || [];
  const cap = FROZEN[f] || 0;
  if (hits.length > cap) {
    const lines = src.split('\n'), where = [];
    lines.forEach((l, n) => { if (RE.test(l)) where.push(n + 1); RE.lastIndex = 0; });
    over.push(f + ' ' + hits.length + ' 处（只许 ' + cap + '），在第 ' + where.slice(0, 8).join('、') + ' 行');
  } else if (cap && hits.length < cap) console.log('  ' + f + '：' + hits.length + ' 处（比记下的 ' + cap + ' 少，可以把 FROZEN 改小）');
}
ok(!over.length, 'T401 色表以外没有写死的颜色' + (over.length ? '：' + over.join('；') : '（过场、旧拼画、platform 的网页小工具照记下的数，只许少不许多）'));
const PAL = require('../js/palette.js');
const names = JSON.stringify(Object.keys(PAL).concat(Object.keys(PAL.BASE), Object.keys(PAL.TONES), Object.keys(PAL.ELEM)));
ok(!/red|danger|warn|alert|红|危险/i.test(names), 'T402① 色表里没有「红」「危险」这类名字');
ok(PAL.ORDER.length === 5 && PAL.ORDER.every((k) => PAL.ELEM[k]), 'T412① 方块只有 5 色（金、土、木、火、水）');
const C = require('../js/config.js');
ok(!C.color && !C.theme && !C.blockColors && !C.prefillColor && !C.gemColors, 'config.js 里的旧颜色（color、theme、blockColors、prefillColor、gemColors）拿掉了');
console.log(pass + ' 项通过，' + fail + ' 项没过');
process.exit(fail ? 1 : 0);
