// 把微信小游戏的代码（game.js + js/*.js，CommonJS）打包成一个能直接双击打开的 preview.html。
// 用法：node tools/build-preview.js
// 游戏代码本身一行不改，微信里跑的和浏览器里看的是同一份。
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
// 游戏修改器的布局：原型/layout.json（修改器存的）→ 生成 js/layout_data.js（微信包里游戏读它）
const layoutSrc = process.env.LAYOUT_JSON || path.join(root, 'layout.json');
const layoutData = fs.existsSync(layoutSrc) ? JSON.parse(fs.readFileSync(layoutSrc, 'utf8')) : { version: 1, elements: {} };
const layoutJs = '// 自动生成，别手改：改 原型/layout.json（或用游戏修改器），再跑 node tools/build-preview.js\nmodule.exports = ' + JSON.stringify(layoutData, null, 2) + ';\n';
if (!process.env.LAYOUT_JSON) fs.writeFileSync(path.join(root, 'js', 'layout_data.js'), layoutJs);
const files = ['game.js'].concat(
  fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f)
);

const defs = files
  .map((f) => {
    const code = f === 'js/layout_data.js' ? layoutJs : fs.readFileSync(path.join(root, f), 'utf8');
    return '__def(' + JSON.stringify(f) + ', function (module, exports, require) {\n' + code + '\n});';
  })
  .join('\n');

const BUILD = require('./srchash.js')(root); // 源代码指纹，测试开跑前核对
const html = `<!doctype html>
<html lang="zh">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>爆爆小妖</title>
<style>
  html, body { margin: 0; height: 100%; background: #0a0605; overflow: hidden; }
  body { display: flex; align-items: center; justify-content: center; }
  canvas { display: block; touch-action: none; border-radius: 18px; box-shadow: 0 0 0 1px #3a2618; }
  @media (max-width: 520px) { canvas { border-radius: 0; box-shadow: none; } }
</style>
</head>
<body>
<canvas id="game"></canvas>
<script>window.__BUILD = '${BUILD}';</script>
<script>
// 段 5：界面编辑器的机型表由游戏给（和 js/platform.js 那张安全区表同三种尺寸；编辑器没读到就用它自己的）
window.__EDITOR_DEVICES = { small: { name: '小屏', w: 375, h: 667, top: 20, bottom: 0 }, normal: { name: '常见', w: 390, h: 844, top: 47, bottom: 34 }, large: { name: '安卓大屏', w: 412, h: 915, top: 32, bottom: 0 } };
// 游戏修改器：只有本机修改器服务打开、链接带 ?edit 时才加载（这段只在网页里，微信包里没有）
if (/[?&]edit\\b/.test(location.search) && /^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname)) document.write('<script src="/__editor/editor.js"><\\/script>');
</script>
<script>
// 极简 CommonJS：模拟微信小游戏的 require
var __m = {}, __c = {};
function __def(name, fn) { __m[name] = fn; }
function __resolve(from, p) {
  var parts = (from.indexOf('/') >= 0 ? from.slice(0, from.lastIndexOf('/')) : '').split('/').filter(Boolean);
  p.split('/').forEach(function (s) { if (s === '..') parts.pop(); else if (s && s !== '.') parts.push(s); });
  var k = parts.join('/');
  return __m[k] ? k : k + '.js';
}
function __require(from) {
  return function (p) {
    var k = __resolve(from, p);
    if (__c[k]) return __c[k].exports;
    if (!__m[k]) throw new Error('找不到模块 ' + k);
    var module = { exports: {} };
    __c[k] = module;
    __m[k](module, module.exports, __require(k));
    return module.exports;
  };
}
${defs}
__require('')('./game.js');
</script>
</body>
</html>
`;

// preview.html 给本地双击；index.html 给 GitHub Pages 当首页（内容一样）
fs.writeFileSync(path.join(root, 'preview.html'), html);
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('写好了 preview.html 和 index.html（' + files.length + ' 个文件，指纹 ' + BUILD + '）');
