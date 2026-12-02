// 段 7（台账 R-202，全量设计第 262 条）：代码里不许有微信隐私接口。备案选了单机、隐私指引勾的是「未处理用户的任何信息」，加了就得改联网、重备案。
// 右上角转发（showShareMenu、onShareAppMessage、onShareTimeline）不是隐私接口，照做（但分享不给奖励）。
// 两半：
//   一、搜代码：js/、game.js、打好的包（preview.html、index.html）里，名单上的名字一个都不许出现。
//       唯一例外：剪贴板 wx.setClipboardData，只许在 js/platform.js 的 copyText 里出现一次（体验版「复制文字」的后路）。
//       它为什么在提审版走不到：platform.copyText 全代码只有 main.js 的 copyPlayLog 一处在调；copyPlayLog 第一句是「PLAYTEST 是 false 就回去」，
//       调它的两个按钮也只在 if (PLAYTEST) 里画（test/release_buttons.js）。这几条下面都查。
//       （相册那个 shareImage —— 微信发图菜单 —— 0.9.19 起就没人调了，段 7 删掉了，所以相册接口零个。）
//   二、真跑：假微信上把名单里每个接口都换成「被调了就记一笔」，提审版打两关、把结算（赢 / 输）和设置里每个按钮都点一遍：一笔都不许有。
//       体验版再点一下「复制文字」：要记到剪贴板那一笔（证明这个探子是灵的）。
// 用法：node test/privacy_api.js
const fs = require('fs'), path = require('path');
const { boot, playStep, ROOT } = require('./wx-env.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };

// 微信隐私接口名单（官方《小程序用户隐私保护指引》涉及的接口，小游戏用得到的都列上；多列不怕）
const GROUPS = {
  '昵称头像': ['getUserInfo', 'getUserProfile', 'createUserInfoButton', 'nickName', 'avatarUrl', 'chooseAvatar'],
  '好友关系': ['getFriendCloudStorage', 'getGroupCloudStorage', 'getPotentialFriendList', 'getUserInteractiveStorage', 'getGroupInfo', 'getGroupEnterInfo', 'getOpenDataContext', 'setUserCloudStorage', 'shareMessageToFriend'],
  '相册': ['saveImageToPhotosAlbum', 'saveVideoToPhotosAlbum', 'chooseImage', 'chooseMedia', 'chooseVideo', 'showShareImageMenu'],
  '剪贴板': ['setClipboardData', 'getClipboardData'],
  '位置': ['getLocation', 'getFuzzyLocation', 'chooseLocation', 'choosePoi', 'startLocationUpdate', 'startLocationUpdateBackground', 'onLocationChange', 'openLocation'],
  '陀螺仪 / 加速度计 / 设备方向 / 罗盘': ['startGyroscope', 'onGyroscopeChange', 'startAccelerometer', 'onAccelerometerChange', 'startDeviceMotionListening', 'onDeviceMotionChange', 'startCompass', 'onCompassChange'],
  '别的（麦克风、相机、通讯录、运动、地址、发票、蓝牙、手机号、文件、日历）': ['startRecord', 'getRecorderManager', 'joinVoIPChat', 'createCamera', 'chooseContact', 'addPhoneContact', 'getWeRunData', 'chooseAddress', 'chooseInvoice', 'chooseInvoiceTitle', 'openBluetoothAdapter', 'startWifi', 'getPhoneNumber', 'chooseMessageFile', 'addPhoneCalendar', 'addPhoneRepeatCalendar'],
};
const SCOPE = /scope\.(userInfo|userLocation|userFuzzyLocation|writePhotosAlbum|record|camera|werun|address|invoice|invoiceTitle|bluetooth|addPhoneContact|addPhoneCalendar)/g;
const ALL = [].concat(...Object.values(GROUPS));
const ALLOW = { setClipboardData: { 'js/platform.js': 1, 'preview.html': 1, 'index.html': 1 } }; // 只此一处

// ---------- 一、搜代码 ----------
const files = fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f).concat(['game.js', 'preview.html', 'index.html']).filter((f) => fs.existsSync(path.join(ROOT, f)));
const hits = []; // [文件, 名字, 几次]
const texts = {};
files.forEach((f) => {
  const txt = texts[f] = fs.readFileSync(path.join(ROOT, f), 'utf8');
  ALL.forEach((name) => { const n = (txt.match(new RegExp('\\b' + name + '\\b', 'g')) || []).length; if (n) hits.push([f, name, n]); });
  const sc = txt.match(SCOPE); if (sc) hits.push([f, sc[0], sc.length]);
});
const bad = hits.filter(([f, name, n]) => !(ALLOW[name] && ALLOW[name][f] === n));
ok(files.length >= 25 && !bad.length, '一-1 搜了 ' + files.length + ' 个文件（js/ 全部 + game.js + 包），名单 ' + ALL.length + ' 个隐私接口名一个都没有（只剩剪贴板在 platform.js 一处）' + (bad.length ? '：' + bad.map((h) => h.join(' ')).join('；') : ''));
const clip = hits.filter((h) => h[1] === 'setClipboardData');
ok(clip.length && clip.every(([f, , n]) => ALLOW.setClipboardData[f] === n) && clip.some((h) => h[0] === 'js/platform.js'), '一-2 剪贴板只在 js/platform.js 出现 1 次（包里各 1 次）：' + clip.map((h) => h[0] + '×' + h[2]).join('、'));
// 剪贴板在 platform.js 里只在 copyText 这个函数里
const plat = texts['js/platform.js'], ct = plat.indexOf('function copyText('), ctEnd = plat.indexOf('\n}\n', ct), at = plat.indexOf('setClipboardData');
ok(ct > 0 && at > ct && at < ctEnd, '一-3 剪贴板那一句在 platform.copyText 里面');
// 全代码只有 main.js 的 copyPlayLog 调 copyText；copyPlayLog 第一句 PLAYTEST 关着就回去；调 copyPlayLog 的只有 if (PLAYTEST) 里那两个按钮
const callers = files.filter((f) => f.startsWith('js/')).map((f) => [f, (texts[f].match(/\bcopyText\(/g) || []).length]).filter(([, n]) => n);
const main = texts['js/main.js'];
const cp = main.indexOf('function copyPlayLog() {'), body = main.slice(cp, main.indexOf('\n}\n', cp));
const guarded = /^function copyPlayLog\(\) \{\n\s*if \(!PLAYTEST\) return;/.test(body);
const uses = []; let i = -1; while ((i = main.indexOf('copyPlayLog', i + 1)) >= 0) uses.push(i);
const inPT = uses.filter((u) => u !== cp + 9).every((u) => { const blk = main.lastIndexOf('if (PLAYTEST) {', u); if (blk < 0) return false; let depth = 0; for (let k = blk + 'if (PLAYTEST) '.length; k < u; k++) { if (main[k] === '{') depth++; else if (main[k] === '}') depth--; if (depth <= 0) return false; } return true; });
const outside = callers.filter((c) => c[0] !== 'js/platform.js'); // platform.js 里是它自己的定义和「先问隐私」那一下的回调
ok(outside.length === 1 && outside[0][0] === 'js/main.js' && outside[0][1] === 1 && body.includes('P.copyText(') && guarded && inPT, '一-4 走得到剪贴板的只有 main.js 的 copyPlayLog（第一句「PLAYTEST 关着就回去」），按它的 ' + (uses.length - 1) + ' 个按钮都在 if (PLAYTEST) 里' + (guarded ? '' : '：copyPlayLog 第一句不是 PLAYTEST 判断'));
// 右上角转发照做、不给奖励：enableShare 里只有那三个接口，没碰存档
const es = plat.slice(plat.indexOf('function enableShare('), plat.indexOf('\n}\n', plat.indexOf('function enableShare(')));
ok(/showShareMenu/.test(es) && /onShareAppMessage/.test(es) && /onShareTimeline/.test(es) && !/save|dan|reward/i.test(es.replace(/imageSq/g, '')), '一-5 右上角转发（showShareMenu、onShareAppMessage、onShareTimeline）照做，不是隐私接口；里面不碰存档、不给奖励');

// ---------- 二、真跑 ----------
function probe() {
  const got = [];
  const wx = {};
  ALL.filter((n) => /^[a-z]/.test(n) && !['nickName', 'avatarUrl', 'chooseAvatar'].includes(n)).forEach((n) => { wx[n] = (x) => { got.push(n); if (x && x.success) x.success({}); return { onStop() {}, start() {}, stop() {} }; }; });
  return { wx, got };
}
function scene(E, key) {
  globalThis.__app.editorScenes.find((s) => s.key === key).go();
  for (let k = 0; k < 8; k++) { E.G.skipShow(); if (E.G.CUT.clear) E.G.CUT.clear(); E.run(60); }
  E.run(60);
  return E.G.buttons().map((b) => b.id);
}
function playSome(E, n) {
  const { G, run, btn, tap } = E;
  for (let s = 0; s < 3000 && G.save.petStage < n; s++) {
    const m = G.mode;
    if (m === 'cut') { E.touch('down', 195, 420); run(2); E.touch('up', 195, 420); run(2); continue; }
    if (m === 'show') { run(10); const b = btn('introOk') || btn('showTap'); if (b) tap(b); continue; }
    if (m === 'start') { run(10); const b = btn('startGo'); if (b) tap(b); continue; }
    if (m === 'over') { run(80); const b = G.result && G.result.won ? btn('tocamp') : btn('again'); if (b) tap(b); continue; }
    if (m === 'camp') { tap(btn('campPlay')); continue; }
    if (m === 'map') { const b = (btn('play') || btn('cell' + Math.min(G.save.petStage, G.PLV.length - 1))); if (b) tap(b); continue; }
    if (m === 'play') { if (G.g.over) { run(20); continue; } if (!playStep(E)) run(20); continue; }
    run(5);
  }
}
for (const [name, pt] of [['提审版', false], ['体验版', true]]) {
  const pr = probe();
  const E = boot({ seed: 6, wx: pr.wx });
  E.G.setPlaytest(pt);
  playSome(E, 2);
  const tapped = [];
  for (const key of ['overWin', 'overLose', 'settings']) {
    const ids = scene(E, key).filter((id) => id !== 'snap' && id !== 'setReset'); // 「记一下」弹输入框、「重新开始」要按住两秒清存档：不点
    for (const id of ids) { scene(E, key); const b = E.btn(id); if (!b) continue; E.tap(b); E.run(30); tapped.push(key + '.' + id); }
  }
  if (!pt) ok(E.G.save.petStage >= 2 && tapped.length >= 8 && pr.got.length === 0, name + '：打了 ' + E.G.save.petStage + ' 关、点了 ' + tapped.length + ' 个按钮（' + tapped.join(' ') + '），隐私接口一次都没调' + (pr.got.length ? '：调了 ' + pr.got.join(',') : ''));
  else ok(tapped.includes('settings.setCopyLog') && pr.got.includes('setClipboardData') && pr.got.every((n) => n === 'setClipboardData'), name + '：点「复制文字」记到了剪贴板那一笔（探子是灵的），别的隐私接口一次都没有（' + [...new Set(pr.got)].join(',') + ' ×' + pr.got.length + '）');
  E.restore();
}

console.log('\n' + pass + ' 项通过，' + fail + ' 项没过');
process.exit(fail ? 1 : 0);
