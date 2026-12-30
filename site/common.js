// 두 디자인이 함께 쓰는 데이터 처리
const CAT = {xs: '외부장학금', xc: '과학공모전', sch: '교내장학금', con: '교내공모전', 102: '학부', pnu: '부산대', 301: '취업', 302: '대학원', 103: '학과소식'};
const ORDER = ['xs', 'xc', 'sch', 'con', '102', 'pnu', '301', '302', '103'];
const SELF = document.currentScript.src; // notices.json은 이 파일과 같은 폴더에 있다
const HOME = 'https://eec.pusan.ac.kr';
const SCI = /과학|공학|기술|인공지능|AI|반도체|로봇|소프트웨어|데이터|해커톤|프로그래밍|코딩|보안|드론|자율주행|전기|전자|전력|에너지|발명|특허|신약|Challenge/;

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
  if (/장학|학자금/.test(t)) return /재단|장학회|\(주\)|㈜/.test(title) && !/발전기금|국가장학|한국장학재단/.test(title) ? 'xs' : 'sch';
  if (/공모|대회|해커톤|챌린지|challenge|콘테스트|아이디어/i.test(t) && !/학술대회|경기대회|결과|대비|설명회|수상|공모\s*과제|과제\s*공모/.test(t)) return SCI.test(t) ? 'xc' : 'con';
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

// 첫 화면 목록의 아랫줄: 부서 · 등록일
const meta = p => p.ext ? p.note : [p.tag && p.tag !== '장학' ? p.tag : p.from, p.md].join(' · ');

// 분류별 목록. 학교 밖 장학금·공모전은 마감이 가까운 순, 마감일을 모르는 글, 이미 마감된 글 순으로 둔다.
function listOf(posts, c) {
  const list = posts.filter(p => p.c === c);
  if (c !== 'xs' && c !== 'xc') return list;
  const rank = p => p.due ? (p.due.left >= 0 ? 0 : 2) : p.day >= kst(45).slice(0, 10).replaceAll('-', '.') ? 1 : 2;
  return list.sort((x, y) => rank(x) - rank(y) || (rank(x) === 0 ? x.due.left - y.due.left : y.day.localeCompare(x.day)));
}
// 첫 화면에 올릴 글: 지금 낼 수 있는 것만
const openOf = (posts, c) => listOf(posts, c).filter(p => !p.narrow && !(p.due?.left < 0) && (p.due || c === 'sch' || c === 'con' || p.day >= kst(45).slice(0, 10).replaceAll('-', '.')));

// 월별 전체 일정
function calendar(cal) {
  const months = new Map();
  for (const e of cal) {
    const k = `${e.from.slice(0, 4)}년 ${+e.from.slice(5, 7)}월`;
    if (!months.has(k)) months.set(k, []);
    months.get(k).push(e);
  }
  return [...months].map(([m, list]) => el('div', 'month', el('h3', '', m), el('ul', '', ...list.map(e =>
    el('li', e.on ? 'on' : '', el('time', '', e.when), el('span', '', e.title), e.on || e.n <= 14 ? el('b', '', e.badge) : null)))));
}

async function loadPosts() {
  const r = await fetch(new URL('notices.json', SELF), {cache: 'no-cache'});
  if (!r.ok) throw new Error(r.status);
  const j = await r.json(), since = kst(3).slice(0, 10), dup = new Set();
  const plain = t => t.replace(/^\[[^\]]*\]/, '').replace(/[^0-9A-Za-z가-힣]/g, '');
  const notices = ['102', '301', '302', '103', 'pnu'].flatMap(b => (j[b] || []).filter(p => /^\d+$/.test(p.id)).map(p => {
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
  });
  // 학교 밖 장학금·공모전
  const away = (j.ext || []).map(p => {
    const left = Math.round((Date.parse(p.to) - Date.parse(kst().slice(0, 10))) / 864e5), md = `${+p.to.slice(5, 7)}/${+p.to.slice(8)}`;
    return {
      ext: true, b: 'ext', c: p.k, from: p.src, id: p.id, d: p.to, t: p.title, s: p.title, tag: '', day: p.to.replaceAll('-', '.'), md: '',
      note: [p.note || p.org, p.src].filter(Boolean).join(' · '), isNew: left >= 0 && p.seen >= since,
      due: {left, text: left < 0 ? '마감' : left === 0 ? '오늘 마감' : md + ' 마감'}, url: /^https:\/\//.test(p.url) ? p.url : '#',
      // 특정 대상만 낼 수 있는 장학금은 첫 화면에 올리지 않는다
      narrow: /외국인|다문화|탈북|북한이탈|글로벌\s*희망|대학원생|입학예정|경영|경제|농업|농장|간호|건설근로자/.test(p.title + p.note),
    };
  });
  // 바깥 사이트에도 있는 글은 마감일이 있는 쪽만 남긴다
  const bare = t => t.replace(/20\d\d(학년도|년도|년)?|제\s*\d+\s*[회기]|\([^)]*\)|\[[^\]]*\]/g, '').replace(/[^0-9A-Za-z가-힣]/g, '').toLowerCase();
  const pairs = t => new Set(Array.from({length: Math.max(0, t.length - 1)}, (_, i) => t.slice(i, i + 2)));
  const close = (a, b) => { const x = pairs(bare(a)), y = pairs(bare(b)); return 2 * [...x].filter(v => y.has(v)).length / (x.size + y.size || 1) > .6; };
  const posts = notices.filter(p => !(p.c === 'xs' || p.c === 'xc') || !away.some(q => q.c === p.c && close(p.t, q.t)));
  posts.push(...away);
  posts.sort((x, y) => y.day.localeCompare(x.day) || y.d.localeCompare(x.d) || y.id - x.id);
  const today = kst().slice(0, 10), days = d => Math.round((Date.parse(d) - Date.parse(today)) / 864e5);
  const fmt = d => `${+d.slice(5, 7)}.${+d.slice(8)}(${'일월화수목금토'[new Date(d).getUTCDay()]})`;
  const cal = (j.cal || []).filter(e => e.to >= today).map(e => {
    const on = e.from <= today, n = days(on ? e.to : e.from);
    return {
      ...e, on, n, short: e.title.replace(/^20\d\d년도\s*(\d학기\s*)?/, ''),
      when: e.from === e.to ? fmt(e.from) : `${fmt(e.from)} ~ ${fmt(e.to)}`,
      badge: on ? (n === 0 ? '오늘까지' : '진행 중') : n === 0 ? '오늘' : 'D-' + n,
    };
  });
  // 첫 화면에는 재학생 학부 일정만, 끝나거나 시작하는 날이 가까운 순으로
  const soon = cal.filter(e => !/신입생|\(대학원\)|\(타대생\)/.test(e.title)).sort((x, y) => x.n - y.n);
  return {posts, cal, soon, updated: j.updatedAt};
}
