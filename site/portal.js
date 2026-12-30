const $ = id => document.getElementById(id);
const PER = 15;
const TITLE = {all: '전체공지', xs: '외부장학금', kos: '전국 장학금 전체목록', xc: '과학공모전', xo: '일반공모전', sch: '학교공지 장학금', con: '학교공지 공모전', cal: '학사일정', 102: '학부공지', pnu: '부산대공지', 301: '취업정보', 302: '대학원공지', 103: '학과소식'};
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
  const ban = $('ban');
  const btn = (t, label, f) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-label', label); b.onclick = f; return b; };
  ban.replaceChildren(link(p, '', el('span', 'tags', el('i', '', CAT[p.c]), p.tag ? el('i', '', p.tag) : null), el('strong', '', p.s), el('span', 'd', p.md + ' 등록' + (p.due ? ' · ' + p.due.text : ''))),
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
  const soon = posts.filter(p => !p.ext && p.due?.left >= 0).sort((x, y) => x.due.left - y.due.left).slice(0, 6);
  $('pick').replaceChildren(...['xs', 'xc', 'sch', 'xo'].map(c => {
    const more = el('a', '', '더보기 +'); more.href = '#' + c;
    return el('div', c, el('h2', '', TITLE[c], more), el('ul', '', ...openOf(posts, c).slice(0, 5).map(p =>
      el('li', '', link(p, '', el('span', 'x', el('span', 't', p.s), el('span', 'm', meta(p))), badge(p), dueMark(p))))));
  }));
  $('boxes').replaceChildren(...(soon.length ? [el('div', 'soon', el('h2', '', '마감 임박', el('small', '', '제목에 마감일이 적힌 공지')), el('ul', '', ...soon.map(p => row(p, 'due'))))] : []), ...ORDER.slice(4).filter(b => b !== '103').map(b => {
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

function pager(pages, draw) {
  const from = Math.floor((page - 1) / 10) * 10 + 1, to = Math.min(pages, from + 9);
  const num = (n, label) => {
    const b = el('button', '', label || String(n)); b.type = 'button';
    if (n === page) b.setAttribute('aria-current', 'page');
    b.onclick = () => { page = n; draw(); scrollTo(0, 0); };
    return b;
  };
  $('pg').replaceChildren(...(pages < 2 ? [] : [from > 1 ? num(from - 1, '이전') : '', ...Array.from({length: to - from + 1}, (_, i) => num(from + i)), to < pages ? num(to + 1, '다음') : '']));
}

function kosBoard() {
  $('btitle').textContent = query ? `'${query}' 전국 장학금 검색결과` : TITLE.kos;
  $('bcount').textContent = '불러오는 중';
  loadAll().then(all => {
    if (location.hash !== '#kos') return;
    const list = all.filter(x => !query || (x.o + x.n + x.a + x.m + x.t).toLowerCase().includes(query.toLowerCase()));
    const pages = Math.max(1, Math.ceil(list.length / 20)); page = Math.min(page, pages);
    $('bcount').replaceChildren('총 ', el('em', '', list.length.toLocaleString()), '건');
    $('kos').replaceChildren(el('p', 'tip', '한국장학재단이 조사해 공개한 전국 장학금 목록입니다. 모집이 끝난 장학금은 대체로 매년 비슷한 때 다시 열리므로, 지난 마감일을 기준으로 곧 열릴 것부터 보여 줍니다. 위 검색창에서 지역이나 재단 이름으로 찾을 수 있습니다.'),
      el('ul', '', ...list.slice((page - 1) * 20, page * 20).map(x => {
        const name = el(x.u ? 'a' : 'span', 't', `${x.o} ${x.n}`);
        if (x.u) { name.href = x.u; name.target = '_blank'; name.rel = 'noopener'; }
        return el('li', '', el('div', '', name, el('small', '', [x.p, x.a && '지역: ' + x.a, x.m, x.g].filter(Boolean).join(' · '))),
          el('b', x.open ? 'on' : '', x.open ? '모집 중' : x.soon ? '모집 예정' : '지난 마감'), el('time', '', x.e.replaceAll('-', '.')));
      })));
    pager(pages, kosBoard);
  }).catch(() => { $('bcount').textContent = ''; $('kos').textContent = '목록을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.'; });
}

function board(key) {
  $('kos').hidden = key !== 'kos';
  if (key === 'kos') {
    $('tbl').hidden = $('cal').hidden = $('tip').hidden = $('go').hidden = true; $('pg').hidden = false;
    return kosBoard();
  }
  const isCal = key === 'cal';
  $('tbl').hidden = $('pg').hidden = isCal; $('cal').hidden = !isCal;
  if (isCal) {
    $('tip').hidden = $('go').hidden = true;
    $('btitle').textContent = TITLE.cal;
    $('bcount').textContent = '부산대학교 학사일정 기준';
    $('cal').replaceChildren(...calendar(cal));
    return;
  }
  const away = /^x/.test(key);
  $('tip').hidden = key !== 'xs'; $('go').hidden = key !== '301' || !!query;
  $('dcol').textContent = away ? '마감일' : '등록일';
  const list = (key === 'all' ? posts.filter(p => query || !p.ext) : listOf(posts, key)).filter(p => (!query || p.t.toLowerCase().includes(query.toLowerCase())));
  const pages = Math.max(1, Math.ceil(list.length / PER));
  page = Math.min(page, pages);
  $('btitle').textContent = query ? `'${query}' 검색결과` : TITLE[key];
  $('bcount').replaceChildren('총 ', el('em', '', String(list.length)), '건');
  $('rows').replaceChildren(...list.slice((page - 1) * PER, page * PER).map((p, i) => {
    const subject = el('td', 's', link(p, '', el('span', 't', p.t), ' ', dueMark(p), ' ', badge(p), p.ext && p.note ? el('small', 'nt', p.note) : null));
    return el('tr', '', el('td', 'c1', String(list.length - (page - 1) * PER - i)), el('td', 'c2', CAT[p.c]), subject, el('td', 'c3', p.from), el('td', 'c4', away && !p.ext ? (p.due ? p.due.text : '원문 확인') : p.due?.left > 800 ? '원문 확인' : p.day + (p.ext && !away ? ' 마감' : '')));
  }));
  if (!list.length) { const td = el('td', 'no', '검색된 공지가 없습니다.'); td.colSpan = 5; $('rows').append(el('tr', '', td)); }
  pager(pages, () => board(key));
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
  if (location.hash === '#kos') return kosBoard();
  history.pushState(null, '', '#all'); route(true);
};
addEventListener('hashchange', () => route());
addEventListener('scroll', () => { $('top').hidden = scrollY < 500; }, {passive: true});
$('top').onclick = e => { e.preventDefault(); scrollTo(0, 0); };

let updated = '', first = true;
const stamp = () => { if (updated) $('when').textContent = ago(updated); };
setInterval(stamp, 20000);
watchPosts(d => {
  posts = d.posts; cal = d.cal; soonCal = d.soon; updated = d.updated;
  stamp(); go(slide); sched(); boxes(); route(!first); first = false;
}).catch(() => { $('ban').textContent = ''; $('boxes').append(el('p', '', '공지를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.')); });
