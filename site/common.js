// 두 디자인이 함께 쓰는 데이터 처리
const CAT = {sch: '장학금', con: '공모전', 102: '학부', pnu: '부산대', 301: '취업', 302: '대학원', 103: '학과소식'};
const ORDER = ['sch', 'con', '102', 'pnu', '301', '302', '103'];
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

// 제목의 낱말로 장학금·공모전을 가른다. 학과소식(수상 소식 등)은 나누지 않는다.
function category(board, title) {
  if (board === '103') return board;
  const t = title.replace(/장학재단|장학회/g, '');
  if (/장학|학자금/.test(t)) return 'sch';
  if (/공모|대회|해커톤|챌린지|challenge|콘테스트|아이디어/i.test(t) && !/학술대회|경기대회|결과|대비|설명회|수상|공모\s*과제|과제\s*공모/.test(t)) return 'con';
  return board;
}

// 제목에 "~1/8", "마감:12/31", "~27/1/6"처럼 적힌 마감일만 읽는다. "1.6~1.12" 같은 기간은 마감이 아닐 수 있어 뺀다.
function due(title, posted) {
  const m = title.match(/(?:(?<![\d.)]\s*)~|마감\s*:?)\s*(?:(?:20)?(2\d)\s*[\/.]\s*)?(\d{1,2})\s*[\/.]\s*(\d{1,2})(?![\d\/])/);
  if (!m || m[2] < 1 || m[2] > 12 || m[3] < 1 || m[3] > 31) return null;
  let y = m[1] ? 2000 + +m[1] : +posted.slice(0, 4);
  if (!m[1] && +m[2] < +posted.slice(5, 7) - 6) y++;
  const left = Math.round((Date.UTC(y, m[2] - 1, m[3]) - Date.parse(kst().slice(0, 10) + 'T00:00Z')) / 864e5);
  return {left, text: left < 0 ? '마감' : left === 0 ? '오늘 마감' : `${+m[2]}/${+m[3]} 마감`};
}

async function loadPosts() {
  const r = await fetch(new URL('notices.json', SELF), {cache: 'no-cache'});
  if (!r.ok) throw new Error(r.status);
  const j = await r.json(), since = kst(3).slice(0, 10), dup = new Set();
  const plain = t => t.replace(/^\[[^\]]*\]/, '').replace(/[^0-9A-Za-z가-힣]/g, '');
  const posts = ['102', '301', '302', '103', 'pnu'].flatMap(b => (j[b] || []).filter(p => /^\d+$/.test(p.id)).map(p => {
    const m = p.title.match(/^\[([^\]]{1,20})\]\s*(.+)$/);
    return {
      b, c: category(b, p.title), from: b === 'pnu' ? '부산대' : '학과', id: p.id, d: p.date, t: p.title,
      tag: m ? m[1].trim() : '', s: m ? m[2] : p.title,
      day: p.date.slice(0, 10).replaceAll('-', '.'), md: `${+p.date.slice(5, 7)}월 ${+p.date.slice(8, 10)}일`,
      isNew: p.date.slice(0, 10) >= since, due: due(p.title, p.date),
      url: b === 'pnu' ? `https://www.pusan.ac.kr/kor/CMS/Board/Board.do?mCode=MN095&mode=view&mgr_seq=3&board_seq=${p.id}`
        : `${HOME}/bbs/eehome/${b}/${p.id}/artclView.do?layout=unknown`,
    };
  })).filter(p => { // 학과와 본부에 똑같은 제목으로 올라온 글은 학과 쪽만 남긴다
    const k = plain(p.t);
    if (p.b === 'pnu' && dup.has(k)) return false;
    dup.add(k); return true;
  }).sort((x, y) => y.day.localeCompare(x.day) || y.d.localeCompare(x.d) || y.id - x.id);
  return {posts, updated: j.updatedAt};
}
