const $ = id => document.getElementById(id);
const PER = 15;
const TITLE = {all: '전체공지', 102: '학부공지', 301: '취업정보', 302: '대학원공지', 103: '학과소식'};
const COLOR = [ // 배경, 글자, 옆면, 큰 글씨
  ['#ffcf3f', '#151515', '#ff8a3c', '#ffffff59'], ['#0d5c4a', '#ffffff', '#0a4638', '#ffffff1f'], ['#8fd3f7', '#101820', '#2f7fe0', '#ffffff47'],
  ['#ff8f7a', '#1a1010', '#e8503f', '#ffffff45'], ['#26336e', '#ffffff', '#1a2453', '#ffffff1f'],
];
let posts = [], page = 1, query = '', slide = 0, timer = 0, paused = matchMedia('(prefers-reduced-motion:reduce)').matches;

const badge = p => p.isNew ? el('span', 'n', 'N') : null;
const dueMark = p => p.due ? el('span', 'due' + (p.due.left < 0 ? ' end' : ''), p.due.text) : null;

function hero() {
  const top = posts.filter(p => p.b !== '103').slice(0, 5), p = top[slide % top.length];
  if (!p) return;
  $('tabs').replaceChildren(...top.map((x, i) => {
    const b = el('button', '', el('span', '', x.s.replace(/^20\d\d학년도\s*(\d학기\s*)?/, '')));
    b.type = 'button'; b.setAttribute('aria-pressed', i === slide); b.onclick = () => go(i);
    return b;
  }));
  const [c, k, s, w] = COLOR[slide], ban = $('ban');
  ban.style.cssText = `--c:${c};--k:${k};--s:${s};--w:${w}`;
  const btn = (t, label, f) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-label', label); b.onclick = f; return b; };
  ban.replaceChildren(el('div', 'side'), el('div', 'word', BOARD[p.b]),
    link(p, '', el('span', 'tags', el('i', '', BOARD[p.b]), p.tag ? el('i', '', p.tag) : null), el('strong', '', p.s), el('span', 'd', p.md + ' 등록' + (p.due ? ' · ' + p.due.text : ''))),
    el('div', 'ctl', btn('‹', '이전', () => go(slide - 1)), el('span', '', `${slide + 1} / ${top.length}`), btn('›', '다음', () => go(slide + 1)),
      btn(paused ? '재생' : '정지', paused ? '자동 넘김 시작' : '자동 넘김 정지', () => { paused = !paused; go(slide); })));
}
function go(i) {
  const n = Math.min(5, posts.filter(p => p.b !== '103').length);
  slide = (i + n) % n; hero();
  clearInterval(timer);
  if (!paused) timer = setInterval(() => { if (!$('home').hidden && !$('hero').matches(':hover,:focus-within')) { slide = (slide + 1) % n; hero(); } }, 5000);
}

function boxes() {
  $('boxes').replaceChildren(...ORDER.map(b => {
    const more = el('a', '', '더보기 +'); more.href = '#' + b;
    return el('div', '', el('h2', '', TITLE[b], more), el('ul', '', ...posts.filter(p => p.b === b).slice(0, 6).map(p =>
      el('li', '', link(p, '', el('span', 't', p.t), badge(p), el('time', '', p.day.slice(5)))))));
  }));
}

function board(key) {
  const list = posts.filter(p => (key === 'all' || p.b === key) && (!query || p.t.toLowerCase().includes(query.toLowerCase())));
  const pages = Math.max(1, Math.ceil(list.length / PER));
  page = Math.min(page, pages);
  $('btitle').textContent = query ? `'${query}' 검색결과` : TITLE[key];
  $('bcount').replaceChildren('총 ', el('em', '', String(list.length)), '건');
  $('rows').replaceChildren(...list.slice((page - 1) * PER, page * PER).map((p, i) => {
    const subject = el('td', 's', link(p, '', el('span', 't', p.t), ' ', dueMark(p), ' ', badge(p)));
    return el('tr', '', el('td', 'c1', String(list.length - (page - 1) * PER - i)), el('td', 'c2', BOARD[p.b]), subject, el('td', 'c4', p.day));
  }));
  if (!list.length) { const td = el('td', 'no', '검색된 공지가 없습니다.'); td.colSpan = 4; $('rows').append(el('tr', '', td)); }
  $('pg').replaceChildren(...(pages > 1 ? Array.from({length: pages}, (_, i) => {
    const b = el('button', '', String(i + 1)); b.type = 'button';
    if (i + 1 === page) b.setAttribute('aria-current', 'page');
    b.onclick = () => { page = i + 1; board(key); scrollTo(0, 0); };
    return b;
  }) : []));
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
  posts = d.posts;
  $('when').textContent = `${d.updated.slice(5).replace('-', '.')} 업데이트`;
  go(0); boxes(); route();
}).catch(() => { $('ban').textContent = ''; $('boxes').append(el('p', '', '공지를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.')); });
