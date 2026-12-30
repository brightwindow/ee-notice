// 학과 홈페이지 RSS를 읽어 site/notices.json을 갱신한다. 실행: node update.mjs
import {external, sources, census, useCensus, boards} from './external.mjs';
import {readFileSync, writeFileSync, appendFileSync} from 'node:fs';

const BASE = process.env.BASE || 'https://eec.pusan.ac.kr';
const BOARDS = {102: '학부', 301: '취업', 302: '대학원', 103: '학과소식'};
const PNU = process.env.PNU || 'https://www.pusan.ac.kr';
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

const get = async url => {
  const r = await fetch(url, {
    headers: {'User-Agent': 'ee-notice/1.0 (+https://github.com/brightwindow/ee-notice)'},
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.text();
};
const text = s => unescape(s.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ')).replace(/\s+/g, ' ').trim();

// 부산대 본부 공지사항. RSS가 없어 목록 화면을 읽는다.
async function pnu(before) {
  const list = `${PNU}/kor/CMS/Board/Board.do?mCode=MN095`, known = new Map(before.map(p => [p.id, p]));
  for (let page = 1; page <= (before.length ? 2 : 4); page++) {
    const html = await get(`${list}&page=${page}`);
    for (const [, tr] of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
      const id = tr.match(/board_seq=(\d+)/)?.[1], date = tr.match(/class="date"[^>]*>\s*(\d{4}-\d\d-\d\d)/)?.[1];
      const a = tr.match(/<a [^>]*board_seq=[^>]*>([\s\S]*?)<\/a>/)?.[1];
      if (!id || !date || !a) continue;
      let title = text(a);
      if (title.endsWith('...')) { // 목록에서 긴 제목이 잘린 경우
        const head = title.slice(0, -3).replace(/&#?\w*$/, '').trim(), old = known.get(id)?.title;
        const alt = text(tr.match(/alt="'([\s\S]*?)'의 첨부파일"/)?.[1] || '');
        if (alt.startsWith(head)) title = alt;
        else if (old?.startsWith(head) && !old.endsWith('...')) title = old;
        else {
          try {
            const view = await get(`${list}&mode=view&mgr_seq=3&board_seq=${id}`);
            title = [...view.matchAll(/>([^<>]+)</g)].map(m => text(m[1])).find(t => t.startsWith(head) && !t.endsWith('...') && t.length < 200) || title;
          } catch {}
          await new Promise(r => setTimeout(r, 300));
        }
      }
      known.set(id, {id, date, title, by: text(tr.match(/class="writer"[^>]*>([\s\S]*?)<\/td>/)?.[1] || '')});
    }
  }
  if (!known.size) throw new Error('글을 하나도 읽지 못함');
  return [...known.values()].sort((x, y) => y.date.localeCompare(x.date) || y.id - x.id).slice(0, 200);
}

const old = JSON.parse(readFileSync(FILE, 'utf8'));
const out = {updatedAt: new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 16).replace('T', ' ')};
let failed = 0, changed = false;

for (const b of [102, 301, 302, 103]) {
  try {
    const posts = parse(await get(`${BASE}/bbs/eehome/${b}/rssList.do?row=50`), b);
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
try {
  out.pnu = await pnu(old.pnu || []);
  if (JSON.stringify(out.pnu) !== JSON.stringify(old.pnu)) changed = true;
  console.log('부산대', out.pnu.length + '개, 최신:', out.pnu[0].date, out.pnu[0].title, '/ 잘린 제목', out.pnu.filter(p => p.title.endsWith('...')).length);
} catch (e) {
  failed++; out.pnu = old.pnu || [];
  console.error('부산대 실패:', e.message, e.cause?.code || '');
}
// 학사일정은 학교 페이지의 표를 그대로 읽는다. 실패하면 이전 일정을 유지한다.
try {
  const html = await get(`${PNU}/kor/CMS/Haksailjung/view.do?mCode=MN076`);
  out.cal = [...html.matchAll(/<th class="term"[^>]*>\s*(\d{4}\.\d\d\.\d\d)\s*-\s*(\d{4}\.\d\d\.\d\d)\s*<\/th>\s*<td class="text"[^>]*>([\s\S]*?)<\/td>/g)]
    .map(([, from, to, t]) => ({from: from.replaceAll('.', '-'), to: to.replaceAll('.', '-'), title: text(t)}));
  if (!out.cal.length) throw new Error('일정을 하나도 읽지 못함');
  if (JSON.stringify(out.cal) !== JSON.stringify(old.cal)) changed = true;
  console.log('학사일정', out.cal.length + '개, 처음:', out.cal[0].from, out.cal[0].title);
} catch (e) {
  out.cal = old.cal || [];
  console.error('학사일정 실패:', e.message);
}
// 학교 밖: 공모전 사이트와 장학재단 실시간 목록은 3시간마다, 게시판 80곳과 전국 목록은 하루 한 번
const ALLFILE = new URL('./site/scholarships.json', import.meta.url), H = 36e5, now = Date.now();
for (const k of ['ext', 'boards']) out[k] = old[k] || [];
for (const k of ['extAt', 'boardsAt', 'allAt']) out[k] = old[k] || 0;
out.extSrc = old.extSrc;
let all = {}; try { all = JSON.parse(readFileSync(ALLFILE, 'utf8')); } catch {}
if (now - out.allAt > 23 * H) {
  try {
    const items = await census();
    if (items.length < 500) throw new Error(items.length + '건뿐');
    all = {updatedAt: out.updatedAt, items};
    writeFileSync(ALLFILE, '{"updatedAt":' + JSON.stringify(all.updatedAt) + ',"items":[\n' + items.map(x => JSON.stringify(x)).join(',\n') + '\n]}\n');
    console.log('전국 장학금', items.length + '건');
  } catch (e) { console.error('전국 장학금 실패:', e.message, e.cause?.code || ''); }
  out.allAt = now; changed = true;
}
useCensus(all.items);
let fresh = false;
if (now - out.boardsAt > 23 * H) { out.boards = await boards(); out.boardsAt = now; fresh = true; }
if (fresh || now - out.extAt > 3 * H || old.extSrc !== sources) {
  out.ext = await external(old.ext, out.boards);
  out.extAt = now; out.extSrc = sources; changed = true;
}
if (failed === 5) { console.error('모든 게시판 실패'); process.exit(1); }
writeFileSync(FILE, '{\n' + Object.entries(out).map(([k, v]) => `"${k}": ` + (Array.isArray(v)
  ? '[\n' + v.map(p => JSON.stringify(p)).join(',\n') + '\n]' : JSON.stringify(v))).join(',\n') + '\n}\n');
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
console.log(changed ? '바뀐 글 있음' : '변화 없음');
