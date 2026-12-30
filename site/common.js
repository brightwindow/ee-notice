// 두 디자인이 함께 쓰는 데이터 처리
const CAT = {xs: '외부장학금', xc: '과학공모전', xo: '일반공모전', sch: '학교공지 장학금', con: '학교공지 공모전', 102: '전기과', pnu: '부산대', 301: '취업', 302: '대학원', 103: '학과소식'};
const ORDER = ['xs', 'xc', 'xo', 'sch', 'con', '102', 'pnu', '301', '302', '103'];
const SELF = document.currentScript.src; // notices.json은 이 파일과 같은 폴더에 있다
// 첫 화면 카드 순서와 이름. 학교공지를 맨 위에 둔다.
const MAIN = [['102', '전기과 공지'], ['pnu', '부산대 공지'], ['xs', '외부장학금'], ['xc', '과학공모전'], ['sch', '학교공지 장학금'], ['con', '학교공지 공모전'], ['xo', '일반공모전'], ['301', '취업정보']];
// 과학·공학 공모전 낱말 (external.mjs와 같게 둔다)
const SCI = /과학|공학|기술|AI\b|AI[^a-z]|인공지능|NPU|반도체|로봇|로보틱스|Robot|소프트웨어|\bSW\b|데이터|해커톤|Hackathon|메이커톤|알고리즘|코딩|프로그래밍|보안|해킹|IoT|드론|자율주행|모빌리티|전기|전자|전력|에너지|스마트그리드|배터리|통신|발명|특허|수학|물리|화학|바이오|신약|탄소|WATER|Biosimulation|Scientific|캡스톤|메이커|\bIT\b|\bICT\b|앱\s*개발|게임\s*개발|SF\b/i;
const ART = /영상|영화|광고|숏폼|UCC|웹툰|캐릭터|음악|작곡|CM송|노래|필름|브랜드|웹소설|포스터|홍보|마케팅|Marketing|디자인|Design|콘텐츠|건축|인문|크리스마스|포트폴리오|ETF|리서치|회계|문학|수기|에세이|사진|슬로건|네이밍|자소서|이벤트|굿즈|보드게임|로블록스|관광|벙커링|맛 어때|동화|신학|설교|어워즈|Awards|교정|베타테스터|서포터즈|가요|WAKEONE|기독|미술|전시/i;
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
  if (/장학|학자금/.test(t)) return 'sch'; // 외부 재단 장학금이라도 학교가 공지했으면 학교공지로 둔다
  if (/공모|대회|해커톤|메이커톤|아이디어톤|챌린지|challenge|콘테스트|아이디어/i.test(t) && !/학술대회|경기대회|결과|대비|설명회|수상|공모\s*과제|과제\s*공모/.test(t)) return 'con';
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
  if (!/^x/.test(c)) return list;
  if (c === 'xc') { // 부산대·학과가 공지한 과학 공모전도 함께 보여 준다. 외부 목록에 같은 대회가 있으면 뺀다.
    const key = t => t.replace(/\([^)]*\)|안내|개최|참가자|참가|모집/g, '').replace(/[^0-9A-Za-z가-힣]/g, '').toLowerCase(), had = list.map(p => key(p.t));
    for (const p of posts) if (p.c === 'con' && SCI.test(p.s) && !ART.test(p.s) && (p.due ? p.due.left >= 0 : p.day >= kst(45).slice(0, 10).replaceAll('-', '.')) && !had.some(k => k.includes(key(p.s))))
      list.push({...p, tag: '', from: p.b === 'pnu' ? '부산대 공지' : '전기과 공지'});
  }
  const rank = p => p.due ? (p.due.left >= 0 ? 0 : 2) : p.day >= kst(45).slice(0, 10).replaceAll('-', '.') ? 1 : 2;
  return list.sort((x, y) => rank(x) - rank(y) || (rank(x) === 0 ? x.due.left - y.due.left : y.day.localeCompare(x.day)));
}
// 첫 화면에 올릴 글: 지금 낼 수 있는 것만
const openOf = (posts, c) => listOf(posts, c).filter(p => !p.narrow && !(p.due?.left < 0) && (p.due || !/^x/.test(c) || p.day >= kst(45).slice(0, 10).replaceAll('-', '.')));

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

// 전국 장학금 전체 목록(한국장학재단 공공데이터). 지금 모집 중인 것부터, 그다음은 지난 마감일을 기준으로 올해 다시 열릴 순서대로 둔다.
let census;
const loadAll = () => census ||= fetch(new URL('scholarships.json', SELF), {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => {
  const today = kst().slice(0, 10), y = +today.slice(0, 4);
  const next = e => { const t = `${y}${e.slice(4)}`; return Date.parse(t >= today ? t : `${y + 1}${e.slice(4)}`) || 9e15; };
  return j.items.map(x => ({...x, open: x.e >= today && x.f <= today, soon: x.f > today, key: next(x.e)}))
    .sort((a, b) => (b.open - a.open) || (b.soon - a.soon) || (a.open ? a.e.localeCompare(b.e) : a.key - b.key));
});

// 화면을 열어 둔 동안 1분마다 새 데이터를 확인하고, 바뀌었으면 다시 그린다
function watchPosts(apply) {
  let last = '';
  const tick = async () => {
    try { const d = await loadPosts(); const k = d.updated + d.posts.length; if (k !== last) { last = k; apply(d); } return true; } catch (e) { if (!last) throw e; }
  };
  setInterval(() => { if (!document.hidden) tick(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  return tick();
}
// "3분 전 확인"
function ago(updated) {
  const m = Math.max(0, Math.round((Date.parse(kst().replace(' ', 'T') + 'Z') - Date.parse(updated.replace(' ', 'T') + 'Z')) / 6e4));
  return m < 1 ? '방금 확인' : m < 60 ? m + '분 전 확인' : m < 1440 ? Math.floor(m / 60) + '시간 전 확인' : updated.slice(5) + ' 확인';
}

async function loadPosts() {
  const [r, away0] = await Promise.all(['notices.json', 'external.json'].map(f => fetch(new URL(f, SELF), {cache: 'no-cache'})));
  if (!r.ok) throw new Error(r.status);
  const j = await r.json(); if (away0.ok) j.ext = (await away0.json()).ext;
  const since = kst(3).slice(0, 10), dup = new Set();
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
      note: [p.note || (p.title.includes(p.org) ? '' : p.org), p.area && '지역: ' + p.area, p.major, p.src].filter(Boolean).join(' · '), isNew: left >= 0 && p.seen >= since,
      due: {left: p.q ? 900 + left : left, text: p.q ? '마감일 확인' : left < 0 ? '마감' : left === 0 ? '오늘 마감' : md + ' 마감'}, url: /^https:\/\//.test(p.url) ? p.url : '#',
      // 특정 대상만 낼 수 있는 장학금은 첫 화면에 올리지 않는다
      narrow: (p.area && !/부산|경남|경상남도|울산|전국/.test(p.area + p.title)) || !!p.major || /외국인|다문화|탈북|북한이탈|글로벌\s*희망|대학원생|입학예정|경영|경제|농업|농장|간호|건설근로자|교역자|신학|의약|약학|의대|탈북|다문화|유학생|신입생|특기|예체능|음악|체육|자녀|국제대회|교통비|교통사고/.test(p.title + p.note),
    };
  });
  const posts = notices;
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
