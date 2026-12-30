// 두 디자인이 함께 쓰는 데이터 처리
const BOARD = {102: '학부', 301: '취업', 302: '대학원', 103: '학과소식'};
const ORDER = ['102', '301', '302', '103'];
const SELF = document.currentScript.src; // notices.json은 이 파일과 같은 폴더에 있다
const HOME = 'https://eec.pusan.ac.kr';

// 날짜는 모두 한국시간 문자열(YYYY-MM-DD HH:mm)로 비교한다
const kst = (days = 0) => new Date(Date.now() + 9 * 36e5 - days * 864e5).toISOString().slice(0, 16).replace('T', ' ');

function el(tag, cls, ...kids) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter(k => k != null && k !== ''));
  return e;
}

function link(post, cls, ...kids) {
  const a = el('a', cls, ...kids);
  a.href = post.url; a.target = '_blank'; a.rel = 'noopener';
  return a;
}

// 제목에 "~1/8" 처럼 적힌 마감일만 읽는다
function due(title, posted) {
  const m = title.match(/~\s*(\d{1,2})\s*[\/.]\s*(\d{1,2})(?!\d)/);
  if (!m || m[1] < 1 || m[1] > 12 || m[2] < 1 || m[2] > 31) return null;
  let y = +posted.slice(0, 4);
  if (+m[1] < +posted.slice(5, 7) - 6) y++;
  const left = Math.round((Date.UTC(y, m[1] - 1, m[2]) - Date.parse(kst().slice(0, 10) + 'T00:00Z')) / 864e5);
  return {left, text: left < 0 ? '마감' : left === 0 ? '오늘 마감' : `${+m[1]}/${+m[2]} 마감`};
}

async function loadPosts() {
  const r = await fetch(new URL('notices.json', SELF), {cache: 'no-cache'});
  if (!r.ok) throw new Error(r.status);
  const j = await r.json(), since = kst(3);
  const posts = ORDER.flatMap(b => (j[b] || []).filter(p => /^\d+$/.test(p.id)).map(p => {
    const m = p.title.match(/^\[([^\]]{1,20})\]\s*(.+)$/);
    return {
      b, id: p.id, d: p.date, t: p.title, tag: m ? m[1].trim() : '', s: m ? m[2] : p.title,
      day: p.date.slice(0, 10).replaceAll('-', '.'), md: `${+p.date.slice(5, 7)}월 ${+p.date.slice(8, 10)}일`,
      isNew: p.date >= since, due: due(p.title, p.date),
      url: `${HOME}/bbs/eehome/${b}/${p.id}/artclView.do?layout=unknown`,
    };
  })).sort((x, y) => y.d.localeCompare(x.d));
  return {posts, updated: j.updatedAt};
}
