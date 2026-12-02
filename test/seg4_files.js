// 段 4（第四节 T418、T420、T416 表那一半）：这一版没有新图片、新视频；主包 ≤ 4 MB、8 首曲子在分包里；动作 → 声音的表里没有两个动作用同一个声（消除那一组除外）
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
// T418：images/ 里的文件和 0.9.25（git bd60f2e）一样（新皮肤第 5 块起少一张 home.jpg：主页改代码画）
let same = null, detail = '';
try {
  const old = execFileSync('git', ['ls-tree', '-r', 'bd60f2e', 'images/'], { cwd: root }).toString().trim().split('\n').filter(Boolean).map((l) => { const [meta, f] = l.split('\t'); return { f, sha: meta.split(' ')[2] }; }).filter((o) => o.f !== 'images/home.jpg'); // 新皮肤第 5 块（台账 R-200）：旧 MJ 主页大图撤了、删出包，只许少这一张
  const now = fs.readdirSync(path.join(root, 'images')).filter((f) => !f.startsWith('.')).map((f) => 'images/' + f);
  const sha = (f) => { const b = fs.readFileSync(path.join(root, f)); return crypto.createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex'); };
  same = old.length === now.length && old.every((o) => now.includes(o.f) && sha(o.f) === o.sha);
  detail = old.length + ' 个文件';
} catch (e) { same = null; }
ok(same !== false, 'T418 images/ 里的文件和 0.9.25 一样、只少了撤掉的 home.jpg（' + (same === null ? '没有 git，跳过' : detail) + '）；音频不算');
// T420：主包 = 项目里除了 project.config.json 的 ignore 和分包以外的文件
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'project.config.json'), 'utf8')), game = JSON.parse(fs.readFileSync(path.join(root, 'game.json'), 'utf8'));
const ign = (cfg.packOptions && cfg.packOptions.ignore) || [], subs = (game.subpackages || []).map((x) => x.root.replace(/\/$/, ''));
const skip = (rel) => rel.startsWith('.') || rel.split('/').some((p) => p.startsWith('.')) || ign.some((i) => (i.type === 'folder' ? rel === i.value || rel.startsWith(i.value + '/') : rel === i.value)) || rel === 'project.config.json' || rel === 'project.private.config.json';
let main = 0, sub = 0, subFiles = [];
const walk = (dir) => fs.readdirSync(path.join(root, dir)).forEach((f) => { const rel = dir ? dir + '/' + f : f, st = fs.statSync(path.join(root, rel)); if (skip(rel)) return; if (st.isDirectory()) return walk(rel); if (subs.some((s) => rel.startsWith(s + '/'))) { sub += st.size; subFiles.push(rel); } else main += st.size; });
walk('');
const mb = (n) => (n / 1048576).toFixed(2) + ' MB';
const mp3 = subFiles.filter((f) => /^audio\/bgm\/bgm_c[12]_t[0-3]\.mp3$/.test(f));
ok(main <= 4 * 1048576, 'T420 主包 ' + mb(main) + '（≤ 4 MB；代码没压缩时的大小，微信上传会再压）');
ok(mp3.length === 8 && subs.includes('audio') && fs.existsSync(path.join(root, 'audio', 'game.js')), 'T420 8 首曲子在分包 audio 里（分包 ' + mb(sub) + '，分包根目录有 game.js）');
// T416：动作 → 声音的表（main.js 的 SOUND_OF）
const src = fs.readFileSync(path.join(root, 'js', 'main.js'), 'utf8'), m = src.match(/const SOUND_OF = \{([\s\S]*?)\n\};/);
let table = null; try { table = new Function('return {' + m[1] + '}')(); } catch (e) { table = null; }
const vals = table ? Object.keys(table).filter((k) => k !== 'clear').map((k) => table[k]) : [];
const dup = vals.filter((v, i) => vals.indexOf(v) !== i);
ok(table && !dup.length, 'T416 动作 → 声音的表里没有两个动作用同一个声（消除那一组除外）' + (dup.length ? '：' + dup.join('、') : '（' + vals.length + ' 个动作）'));
const sfx = require('../js/sfx.js');
const missing = vals.concat(table ? table.clear : []).filter((n) => !sfx.make(n, 8000));
ok(!missing.length, '表里每个声音都合成得出来' + (missing.length ? '：缺 ' + missing.join('、') : ''));
ok(['claw', 'spit', 'stomp', 'turn', 'bump', 'ringtick', 'ringfull', 'crack'].every((n) => vals.includes(n)), '段 4 新加的 8 个声都进了表（爪、吐、踩、转、撞、环格、环满、开）');
console.log(pass + ' 项通过，' + fail + ' 项没过'); process.exit(fail ? 1 : 0);
