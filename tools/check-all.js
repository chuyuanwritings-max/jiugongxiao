// 一条命令跑全部检查（0.9.25 收拾第 2 步，Fable 代码体检「做完的 5 个条件」之 1、4）。用法：node tools/check-all.js [--no-baseline]
// ① 先核对 preview.html 里盖的指纹和现在的代码对不对得上：对不上 = 测的是旧包，直接停；
// ② 跑留底（玩法没被收拾改坏）；③ 跑全部测试。全过才算绿。不许有「一直不过」的测试：过时的要么改要么删。
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const want = require('./srchash.js')(root);
const html = fs.readFileSync(path.join(root, 'preview.html'), 'utf8'), m = html.match(/window\.__BUILD = '([0-9a-f]+)'/);
if (!m || m[1] !== want) { console.log('✗ preview.html 是旧包（包里 ' + (m ? m[1] : '没有指纹') + '，代码是 ' + want + '）。先跑 node tools/build-preview.js'); process.exit(2); }
console.log('✓ 包是新的（指纹 ' + want + '）');
const TESTS = [
  // 不开画面的
  ['rush_flow', 'node'], ['rules_boss_stomp', 'node'], ['ch1_measure', 'node', ['20']],
  // 段 1 规则测试（规则细设计第三节）
  ['rules_obstacle', 'node'], ['rules_mud', 'node'], ['rules_energy', 'node'], ['rules_tongque', 'node'], ['rules_baozhu', 'node'], ['rules_pets', 'node'], ['rules_levels', 'node'], ['a3_measure', 'node', ['40']],
  // 段 3 关卡（段 3 细设计第五节）
  ['rules_stage3', 'node'], ['rules_resume', 'node'], ['rush_fix', 'node'], ['rush_timer', 'node'],
  // 段 3 量数（长的那份 node test/seg3_measure.js 200 --write、node test/fake_challenge.js 200 单独跑；这里跑快的）
  ['fake_challenge', 'node', ['--quick']], ['seg3_measure', 'node', ['--quick']],
  // 段 2 丹（丹细设计第四节）
  ['rules_dan', 'node'], ['rules_dan_save', 'node'], ['econ_ledger', 'node', ['40']], ['a3_measure', 'node', ['40', '--wide']],
  // 开画面的（Playwright，测的是 preview.html）
  // 段 4 画面地基（段 4 细设计第四节 T401–T421）
  ['colorscan', 'tool'], ['seg4_save', 'node'], ['seg4_drag', 'pw'], ['seg4_skills', 'pw'], ['seg4_counter', 'pw'], ['seg4_ring', 'pw'], ['seg4_clear', 'pw'], ['seg4_rules', 'node'], ['seg4_art', 'pw'], ['seg4_files', 'node'], ['seg4_sound', 'pw'], ['seg4_perf', 'pw'], ['seg4_layout', 'pw'],
  // 段 5 各页重排（段 5 细设计第四节 T501–T550）
  ['seg5_safe', 'pw'], ['seg5_layout', 'pw', ['--quick']], ['seg5_hud', 'pw'], ['seg5_card', 'pw'], ['seg5_over', 'pw'], ['seg5_camp', 'pw'], ['seg5_fly', 'pw'], ['seg5_lvup', 'pw'], ['seg5_map', 'pw'], ['seg5_home', 'pw'], ['seg5_misc', 'node'], ['seg5_perf', 'pw'], ['seg5_editor', 'pw'],
  // 段 6 教学和动画（段 6 细设计第六节 T601–T680）
  ['seg6_reel', 'pw'], ['seg6_room', 'pw'], ['seg6_gate', 'pw'], ['seg6_mural', 'pw'], ['seg6_skill', 'pw'], ['seg6_gain', 'pw'], ['seg6_teach', 'pw'], ['seg6_gesture', 'pw'], ['seg6_stage', 'pw'], ['seg6_out', 'pw'], ['seg6_story', 'pw'], ['seg6_wrap', 'pw'], ['reel_list', 'tool', ['--quiet']], // 第 12 步：收尾 T671–T679 + 清单逐项打钩（T677）
  // 0.9.27 三样留人小东西 + 右上角转发（全量设计第 275、280 条；R-212、R-161）
  ['retain', 'pw'],
  // 新皮肤（全量设计第 279 条，R-198；《风格规矩表 1.0》）第 1 块：颜色表 + 线 + 阴影 + 背景
  ['skin_paper', 'pw'], ['skin_blocks', 'pw'], // 第 2 块：方块四层 + 字形高光、墨怪奶白大眼、障碍、盘面
  ['skin_ui', 'pw'], // 第 3 块：按钮三种 + 面板卡片 + 计数器、能量环 + 字色
  ['skin_fx', 'pw'], // 第 4 块：消除特效 + 结算页 + 头目关 / 进化转暗 + 第 3 块交下来的零碎
  ['skin_home', 'pw'], // 第 5 块：临时主页（撤旧主页大图）+ 第 4 块收尾
  ['skin_clean', 'pw'], // 收尾块：放映画面、消除特效动到一半、冲锋关鼓点、广告页 每一帧色板以外 ≤ 2%（第 289 条）
  ['wx-play', 'pw'], ['newplayer', 'pw'], ['revive', 'pw'], ['chapter_pick', 'pw'], ['gnaw_cancel', 'pw'], ['rush_sound', 'pw'], ['rush_speed', 'pw'], ['logpages_real', 'pw'], ['logimg', 'node'], ['wx-smoke', 'pw'], ['wx-copy', 'node'], ['wx-full', 'node'], ['softlock', 'node'],
  // 试玩数据自动上传（上传线 11-29，设计稿 2.11）
  ['uplink', 'node'], ['uplink_wx', 'node'],
  // 段 7 提审前（台账 R-201、R-202、R-203）：提审版收起剪贴板 / 发记录按钮；代码里不许有隐私接口；上传字段表冻结
  ['release_buttons', 'node'], ['privacy_api', 'node'], ['fields_freeze', 'node'],
  // 段 7 块 C（台账 R-215、R-216）：出场不被升级演示顶掉；开局先演那 0.1 秒放块不卡
  ['p7_lock', 'node'],
  // 段 7 块 D 总验收（台账 R-101、R-102）：三种屏新存档打 1–20 关 + 每件事有没有声音震动 + 试玩记录一整局 + 转发 + 提审版临时拷贝
  ['p7_accept', 'node'],
  // 段 7 块 E（台账 R-219、R-220；检验法 A11）：背景乐解码缓存只留最近 2 首；头目关转暗那一帧放墨流声
  ['p7_audio', 'node'],
];
const only = process.argv.filter((a) => !a.startsWith('--')).slice(2);
const res = [];
if (!process.argv.includes('--no-baseline')) {
  try { execFileSync('node', [path.join(__dirname, 'baseline.js'), 'check'], { stdio: 'pipe', timeout: 600000 }); res.push(['留底', true, '']); }
  catch (e) { res.push(['留底', false, String(e.stdout || '').trim().split('\n').pop()]); }
}
// 段 5：34 个画面状态 + 5 个正拖着的画面 × 三种尺寸截图（T549），任何一页报错就算没过（0.9.25 拆守城时差点把共用的小工具一起删了）
if (!only.length) { try { execFileSync('node', [path.join(__dirname, 'shots.js'), 'check'], { cwd: root, stdio: 'pipe', timeout: 600000 }); res.push(['三尺寸截图不报错', true, 'test/baseline/shots/check/']); } catch (e) { res.push(['三尺寸截图不报错', false, String(e.stdout || '').trim().split('\n').filter((l) => l.includes('✗')).join(' / ').slice(0, 200)]); } }
for (const [name, , args] of TESTS) {
  if (only.length && !only.includes(name)) continue;
  const f = path.join(root, TESTS.find((t) => t[0] === name)[1] === 'tool' ? 'tools' : 'test', name + '.js'); if (!fs.existsSync(f)) { res.push([name, false, '测试文件不见了']); continue; }
  const t0 = Date.now();
  try { const out = execFileSync('node', [f].concat(args || []), { cwd: root, stdio: 'pipe', timeout: 600000 }).toString(); res.push([name, true, (out.trim().split('\n').reverse().find((l) => /项通过|✓|通过/.test(l)) || '').slice(0, 60) + '（' + Math.round((Date.now() - t0) / 1000) + ' 秒）']); }
  catch (e) { const out = String(e.stdout || '') + String(e.stderr || ''); res.push([name, false, (out.split('\n').filter((l) => l.includes('✗')).slice(0, 2).join(' / ') || out.trim().split('\n').pop() || '').slice(0, 160)]); }
}
res.forEach(([n, ok, msg]) => console.log((ok ? '✓ ' : '✗ ') + n + '  ' + msg));
const bad = res.filter((r) => !r[1]).length;
console.log(bad ? '\n✗ ' + bad + ' 项没过' : '\n✓ 全绿：' + res.length + ' 项');
process.exit(bad ? 1 : 0);
