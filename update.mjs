// 학과 홈페이지 RSS를 읽어 site/notices.json을 갱신한다. 실행: node update.mjs
import {readFileSync, writeFileSync, appendFileSync} from 'node:fs';

const BASE = process.env.BASE || 'https://eec.pusan.ac.kr';
const BOARDS = {102: '학부', 301: '취업', 302: '대학원', 103: '학과소식'};
const FILE = new URL('./site/notices.json', import.meta.url);
const KEEP = 40;

const unescape = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const field = (item, tag) => {
  const m = item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
  return m ? unescape(m[1].trim().replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1')).trim() : '';
};

function parse(xml, board) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => ({
    id: field(it, 'link').match(new RegExp(`/bbs/eehome/${board}/(\\d+)/`))?.[1],
    date: field(it, 'pubDate').slice(0, 16),
    title: field(it, 'title').replace(/\}$/, '').trim(), // 학교 RSS는 제목 끝에 '}'가 하나 더 붙는다
  })).filter(p => p.id && p.title && /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(p.date));
}

const old = JSON.parse(readFileSync(FILE, 'utf8'));
const out = {updatedAt: new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 16).replace('T', ' ')};
let failed = 0, changed = false;

for (const b of [102, 301, 302, 103]) {
  try {
    const r = await fetch(`${BASE}/bbs/eehome/${b}/rssList.do?row=50`, {
      headers: {'User-Agent': 'ee-notice/1.0 (+https://github.com/brightwindow/ee-notice)'},
      signal: AbortSignal.timeout(30000),
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const posts = parse(await r.text(), b);
    if (!posts.length) throw new Error('글을 하나도 읽지 못함');
    out[b] = posts.sort((x, y) => y.date.localeCompare(x.date)).slice(0, KEEP);
    if (JSON.stringify(out[b]) !== JSON.stringify(old[b])) changed = true;
    console.log(BOARDS[b], out[b].length + '개, 최신:', out[b][0].date, out[b][0].title);
  } catch (e) {
    failed++;
    out[b] = old[b] || []; // 실패한 게시판은 이전 목록을 유지
    console.error(BOARDS[b], '실패:', e.message, e.cause?.code || '');
  }
}
if (failed === 4) { console.error('네 게시판 모두 실패'); process.exit(1); }
writeFileSync(FILE, '{\n' + Object.entries(out).map(([k, v]) => `"${k}": ` + (Array.isArray(v)
  ? '[\n' + v.map(p => JSON.stringify(p)).join(',\n') + '\n]' : JSON.stringify(v))).join(',\n') + '\n}\n');
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
console.log(changed ? '바뀐 글 있음' : '변화 없음');
