// 把 We分析「实时日志」里拉下来的 JGUP 行拼回每个玩家的完整试玩记录（上传线，2026-11-29；照跳跳羊 tools/join_runlog.js）。
// 用法：node tools/pull_uplog.js 拉下来的日志.txt [更多文件…]
// 每行里只要有「JGUP 玩家编号 轮.段号 JGX1:一串」就认（前后有时间、等级、引号、逗号都不怕）。
// 做的事：
//   1. 原样存进 test/uplogs/store/<玩家编号>.jsonl（长期底稿：后台只留 7 天，拉过一次就不怕删）；按「玩家编号 + 轮 + 第几条」去重，同一段来几次只留一份
//   2. 每个玩家按「第几条」排好拼成一整串；中间缺的插一条 G（缺了几条, 下一条的时间），test/decode_log.js 认得
//   3. 拼好的存 test/uplogs/joined/<玩家编号>_<轮>.json，再交给 decode_log.js 出中文报告（test/real_logs/）
//   4. 打一张总表：每人收到几段、缺几条（丢失率）、打了几关、最后一次是什么时候
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const RE = /JGUP[\s",\\]+([a-z0-9]{4,12})[\s",\\]+(\d+)\.(\d+)[\s",\\]+JGX1:([A-Za-z0-9+/=]+)/g;
function parse(text) {
  const out = [];
  const src = String(text).replace(/\\\//g, '/');
  let m;
  RE.lastIndex = 0;
  while ((m = RE.exec(src))) {
    try {
      const seg = JSON.parse(zlib.inflateRawSync(Buffer.from(m[4], 'base64')).toString('utf8'));
      if (seg && Array.isArray(seg.ev) && typeof seg.k === 'number') out.push(seg);
    } catch (e) { /* 截断了、坏了的一行跳过 */ }
  }
  return out;
}
// segs：同一个玩家同一轮的所有段（可以乱序、可以重复）→ { ev, got, missing, ver }
function join(segs) {
  const uniq = new Map();
  segs.forEach((s) => { if (!uniq.has(s.k)) uniq.set(s.k, s); });
  const list = [...uniq.values()].sort((a, b) => a.k - b.k);
  const ev = [];
  let cur = null, missing = 0, ver = '';
  list.forEach((s) => {
    ver = s.ver || ver;
    let part = s.ev;
    if (cur !== null && s.k < cur) part = part.slice(cur - s.k); // 和前一段重叠的部分不要
    if (!part.length) return;
    const gap = cur === null ? 0 : Math.max(0, s.k - cur);
    missing += gap;
    // 第一段、或者中间缺了：插一条 G 把时间对上（第一条的绝对时间 − 它自己的间隔）
    if ((cur === null || gap) && s.t0 && part === s.ev) ev.push([0, 'G', gap, s.t0 - (part[0][0] || 0) * 100]);
    else if (gap) ev.push([0, 'G', gap, 0]);
    part.forEach((e) => ev.push(e));
    cur = Math.max(cur === null ? 0 : cur, s.k + s.n);
  });
  return { ev, got: list.length, missing, ver, first: list.length ? list[0].k : 0, end: cur || 0 };
}

function main(files) {
  const root = path.join(__dirname, '..'), dir = path.join(root, 'test', 'uplogs');
  ['store', 'joined'].forEach((d) => fs.mkdirSync(path.join(dir, d), { recursive: true }));
  const fresh = [];
  files.forEach((f) => fresh.push(...parse(fs.readFileSync(f, 'utf8'))));
  if (!fresh.length) { console.log('没找到 JGUP 行'); process.exit(1); }
  const byPid = {};
  fresh.forEach((s) => { (byPid[s.pid] = byPid[s.pid] || []).push(s); });
  const rows = [];
  for (const pid of Object.keys(byPid)) {
    const storeF = path.join(dir, 'store', pid + '.jsonl');
    const old = fs.existsSync(storeF) ? fs.readFileSync(storeF, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean) : [];
    const seen = new Set(old.map((s) => s.e + ':' + s.k));
    const add = byPid[pid].filter((s) => { const key = s.e + ':' + s.k; if (seen.has(key)) return false; seen.add(key); return true; });
    if (add.length) fs.appendFileSync(storeF, add.map((s) => JSON.stringify(s)).join('\n') + '\n');
    const all = old.concat(add), byE = {};
    all.forEach((s) => { (byE[s.e || 1] = byE[s.e || 1] || []).push(s); });
    for (const e of Object.keys(byE)) {
      const j = join(byE[e]);
      const out = path.join(dir, 'joined', pid + '_' + e + '.json');
      fs.writeFileSync(out, JSON.stringify({ game: '爆爆小妖', fmt: 1, ver: j.ver, pid, ev: j.ev }));
      let report = '';
      try { report = require('child_process').execFileSync('node', [path.join(root, 'test', 'decode_log.js'), out, pid + '_' + e], { encoding: 'utf8' }).trim().split('\n').pop(); } catch (err) { report = '解码失败：' + String(err.message).slice(0, 80); }
      const levels = j.ev.filter((x) => x[1] === 'E' || x[1] === 'q').length, span = j.end - j.first;
      const lastT = (() => { let t = null; j.ev.forEach((x) => { if (x[1] === 'o') t = x[5] * 1000; else if (x[1] === 'G' && x[3]) t = x[3]; else if (t !== null) t += (x[0] || 0) * 100; }); return t; })();
      rows.push([pid, e, j.got, j.missing, span ? Math.round((j.missing / span) * 1000) / 10 + '%' : '-', levels, lastT ? new Date(lastT).toISOString().slice(0, 16).replace('T', ' ') : '?', '新收 ' + add.length + ' 段', report]);
    }
  }
  console.log('玩家编号 | 轮 | 收到几段 | 缺几条 | 丢失率 | 打了几关 | 最后一条（UTC） | 这次 | 报告');
  rows.forEach((r) => console.log(r.join(' | ')));
}

// 段 7：We分析摘要事件里的备用位 n1 / n2 / s1 解成人话（格式 test/uplink_spare.md）。用法：node tools/pull_uplog.js --spare level_end 4 7 wo
//   或 node tools/pull_uplog.js --spare session_end 0 0 s390x844t47b34c296,51,87,32p3
function spare(ev, n1, n2, s1) {
  s1 = String(s1 || '');
  if (ev === 'level_end') return { taught: Number(n1) || 0, wait: Number(n2), from: s1 === 'wo' ? '打开游戏' : s1 === 'wr' ? '上一关结算' : '没量到', text: '教学做对 ' + (Number(n1) || 0) + ' 项；' + (Number(n2) < 0 ? '关间等待没量到' : (s1 === 'wo' ? '打开游戏' : '上一关结算') + '到能拖 ' + n2 + ' 秒（只算前台）') };
  if (ev === 'session_end') {
    const m = s1.match(/^s(\d+)x(\d+)(?:t(\d+))?(?:b(\d+))?(?:c(\d+),(\d+),(\d+),(\d+))?(?:p([\d.]+))?/);
    if (!m) return { unsure: Number(n1) || 0, text: '上传拿不准 ' + (Number(n1) || 0) + ' 段；没有屏幕数' };
    const o = { unsure: Number(n1) || 0, W: +m[1], H: +m[2], top: +(m[3] || 0), bottom: +(m[4] || 0), capL: m[5] ? +m[5] : null, capT: m[6] ? +m[6] : null, capW: m[7] ? +m[7] : null, capH: m[8] ? +m[8] : null, dpr: m[9] ? +m[9] : null };
    o.text = '屏 ' + o.W + '×' + o.H + ' · 栏 ' + o.top + ' · 底 ' + o.bottom + (o.capW !== null ? ' · 胶囊 左' + o.capL + ' 上' + o.capT + ' 宽' + o.capW + ' 高' + o.capH : '') + (o.dpr ? ' · 像素比 ' + o.dpr : '') + '；上传拿不准 ' + o.unsure + ' 段';
    return o;
  }
  return { text: 'n1=' + n1 + ' n2=' + n2 + ' s1=' + s1 + '（这个事件的备用位还没用）' };
}

if (require.main === module) {
  if (process.argv[2] === '--spare') { console.log(spare(process.argv[3], process.argv[4], process.argv[5], process.argv[6]).text); process.exit(0); }
  const files = process.argv.slice(2);
  if (!files.length) { console.log('用法：node tools/pull_uplog.js 拉下来的日志.txt [更多文件…]　｜　node tools/pull_uplog.js --spare 事件名 n1 n2 s1'); process.exit(1); }
  main(files);
}
module.exports = { parse, join, spare };
