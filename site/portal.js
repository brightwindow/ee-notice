const $ = id => document.getElementById(id);
const PER = 15;
const TITLE = {all: '전체공지', sch: '장학금', con: '공모전', cal: '학사일정', 102: '학부공지', pnu: '부산대공지', 301: '취업정보', 302: '대학원공지', 103: '학과소식'};
const COLOR = [ // 배경, 글자, 옆면, 큰 글씨
  ['#ffcf3f', '#151515', '#ff8a3c', '#ffffff59'], ['#0d5c4a', '#ffffff', '#0a4638', '#ffffff1f'], ['#8fd3f7', '#101820', '#2f7fe0', '#ffffff47'],
  ['#ff8f7a', '#1a1010', '#e8503f', '#ffffff45'], ['#26336e', '#ffffff', '#1a2453', '#ffffff1f'],
];
let posts = [], cal = [], soonCal = [], page = 1, query = '', slide = 0, timer = 0, paused = matchMedia('(prefers-reduced-motion:reduce)').matches;

// 배너에는 분류마다 가장 최근 글을 하나씩 건다
const banner = () => ['102', 'pnu', '301', '302', '103'].map(c => posts.find(p => p.c === c && !(p.due?.left < 0))).filter(Boolean);
const badge = p => p.isNew ? el('span', 'n', 'N') : null;
const dueMark = p => p.due ? el('span', 'due' + (p.due.left < 0 ? ' end' : ''), p.due.text) : null;

function hero() {
  const top = banner(), p = top[slide % top.length];
  if (!p) return;
  $('tabs').replaceChildren(...top.map((x, i) => {
    const b = el('button', '', el('em', '', CAT[x.c]), el('span', '', x.s.replace(/^20\d\d학년도\s*(\d학기\s*)?/, '')));
    b.type = 'button'; b.setAttribute('aria-pressed', i === slide); b.onclick = () => go(i);
    return b;
  }));
  const [c, k, s, w] = COLOR[slide], ban = $('ban');
  ban.style.cssText = `--c:${c};--k:${k};--s:${s};--w:${w}`;
  const btn = (t, label, f) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-label', label); b.onclick = f; return b; };
  ban.replaceChildren(el('div', 'side'), el('div', 'word', CAT[p.c]),
    link(p, '', el('span', 'tags', el('i', '', CAT[p.c]), p.tag ? el('i', '', p.tag) : null), el('strong', '', p.s), el('span', 'd', p.md + ' 등록' + (p.due ? ' · ' + p.due.text : ''))),
    el('div', 'ctl', btn('‹', '이전', () => go(slide - 1)), el('span', '', `${slide + 1} / ${top.length}`), btn('›', '다음', () => go(slide + 1)),
      btn(paused ? '재생' : '정지', paused ? '자동 넘김 시작' : '자동 넘김 정지', () => { paused = !paused; go(slide); })));
}
function go(i) {
  const n = banner().length;
  slide = (i + n) % n; hero();
  clearInterval(timer);
  if (!paused) timer = setInterval(() => { if (!$('home').hidden && !$('hero').matches(':hover,:focus-within')) { slide = (slide + 1) % n; hero(); } }, 5000);
}

function boxes() {
  const row = (p, last) => el('li', '', link(p, '', el('span', 't', p.t), last === 'due' ? null : badge(p), last === 'due' ? dueMark(p) : el('time', '', p.day.slice(5))));
  const soon = posts.filter(p => p.due?.left >= 0).sort((x, y) => x.due.left - y.due.left).slice(0, 6);
  $('pick').replaceChildren(...['sch', 'con'].map(c => {
    const more = el('a', '', '더보기 +'); more.href = '#' + c;
    return el('div', c, el('h2', '', TITLE[c], more), el('ul', '', ...posts.filter(p => p.c === c && !(p.due?.left < 0)).slice(0, 6).map(p =>
      el('li', '', link(p, '', el('span', 't', p.t), badge(p), p.due ? dueMark(p) : el('time', '', p.day.slice(5)))))));
  }));
  $('boxes').replaceChildren(...(soon.length ? [el('div', 'soon', el('h2', '', '마감 임박', el('small', '', '제목에 마감일이 적힌 공지')), el('ul', '', ...soon.map(p => row(p, 'due'))))] : []), ...ORDER.slice(2).map(b => {
    const more = el('a', '', '더보기 +'); more.href = '#' + b;
    return el('div', '', el('h2', '', TITLE[b], more), el('ul', '', ...posts.filter(p => p.c === b).slice(0, 6).map(p => row(p))));
  }));
}

function sched() {
  const more = el('a', '', '학사일정 ', el('small', '', '전체보기 +')); more.href = '#cal';
  $('sched').hidden = !soonCal.length;
  $('sched').replaceChildren(el('div', 'in', el('h2', '', more), el('ul', '', ...soonCal.slice(0, 4).map(e =>
    el('li', '', el('b', e.on ? 'on' : '', e.badge), el('strong', '', e.short), el('time', '', e.on ? `${+e.to.slice(5, 7)}월 ${+e.to.slice(8)}일까지` : e.when))))));
}

function board(key) {
  const isCal = key === 'cal';
  $('tbl').hidden = $('pg').hidden = isCal; $('cal').hidden = !isCal;
  if (isCal) {
    $('btitle').textContent = TITLE.cal;
    $('bcount').textContent = '부산대학교 학사일정 기준';
    $('cal').replaceChildren(...calendar(cal));
    return;
  }
  const list = posts.filter(p => (key === 'all' || p.c === key) && (!query || p.t.toLowerCase().includes(query.toLowerCase())));
  const pages = Math.max(1, Math.ceil(list.length / PER));
  page = Math.min(page, pages);
  $('btitle').textContent = query ? `'${query}' 검색결과` : TITLE[key];
  $('bcount').replaceChildren('총 ', el('em', '', String(list.length)), '건');
  $('rows').replaceChildren(...list.slice((page - 1) * PER, page * PER).map((p, i) => {
    const subject = el('td', 's', link(p, '', el('span', 't', p.t), ' ', dueMark(p), ' ', badge(p)));
    return el('tr', '', el('td', 'c1', String(list.length - (page - 1) * PER - i)), el('td', 'c2', CAT[p.c]), subject, el('td', 'c3', p.from), el('td', 'c4', p.day));
  }));
  if (!list.length) { const td = el('td', 'no', '검색된 공지가 없습니다.'); td.colSpan = 5; $('rows').append(el('tr', '', td)); }
  const from = Math.floor((page - 1) / 10) * 10 + 1, to = Math.min(pages, from + 9);
  const num = (n, label) => {
    const b = el('button', '', label || String(n)); b.type = 'button';
    if (n === page) b.setAttribute('aria-current', 'page');
    b.onclick = () => { page = n; board(key); scrollTo(0, 0); };
    return b;
  };
  $('pg').replaceChildren(...(pages < 2 ? [] : [from > 1 ? num(from - 1, '이전') : '', ...Array.from({length: to - from + 1}, (_, i) => num(from + i)), to < pages ? num(to + 1, '다음') : '']));
}

function route(keep) {
  const h = location.hash.slice(1), key = TITLE[h] ? h : '';
  if (keep !== true) { page = 1; query = ''; $('q').value = ''; }
  $('home').hidden = !!key; $('board').hidden = !key;
  document.querySelectorAll('#gnb a,#lnb a').forEach(a => a.classList.toggle('on', a.hash === '#' + key && !!key));
  if (key) board(key);
  if (keep !== true) scrollTo(0, 0);
}
$('search').onsubmit = e => {
  e.preventDefault();
  query = $('q').value.trim(); page = 1;
  if (!query) return $('q').focus();
  history.pushState(null, '', '#all'); route(true);
};
addEventListener('hashchange', () => route());
addEventListener('scroll', () => { $('top').hidden = scrollY < 500; }, {passive: true});
$('top').onclick = e => { e.preventDefault(); scrollTo(0, 0); };

loadPosts().then(d => {
  posts = d.posts; cal = d.cal; soonCal = d.soon;
  $('when').textContent = `${d.updated.slice(5).replace('-', '.')} 업데이트`;
  go(0); sched(); boxes(); route();
}).catch(() => { $('ban').textContent = ''; $('boxes').append(el('p', '', '공지를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.')); });
