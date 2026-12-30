const $ = id => document.getElementById(id);
let posts = [], tab = 'all', q = '', shown = 10;

function list() {
  $('chips').replaceChildren(...['all', ...ORDER].map(k => {
    const b = el('button', '', k === 'all' ? '전체' : BOARD[k]);
    b.type = 'button'; b.setAttribute('aria-pressed', k === tab);
    b.onclick = () => { tab = k; shown = 10; list(); };
    return b;
  }));
  const hit = posts.filter(p => (tab === 'all' || p.b === tab) && (!q || p.t.toLowerCase().includes(q.toLowerCase())));
  $('rows').replaceChildren(...hit.slice(0, shown).map(p => {
    const t = el('strong', '', p.t);
    if (p.due) t.append(el('i', p.due.left < 0 ? 'end' : '', p.due.text));
    if (p.isNew) t.append(el('i', '', '새 글'));
    return el('li', '', link(p, '', el('span', 'k', BOARD[p.b]), t, el('time', '', p.day)));
  }));
  if (!hit.length) $('rows').append(el('li', 'no', '찾는 공지가 없습니다.'));
  $('more').hidden = hit.length <= shown;
}
$('more').onclick = () => { shown += 15; list(); };
$('q').oninput = e => { q = e.target.value.trim(); shown = 10; list(); };
document.querySelectorAll('header nav a').forEach(a => a.onclick = e => {
  e.preventDefault(); tab = a.dataset.b; shown = 10; list(); $('list').scrollIntoView();
});

loadPosts().then(d => {
  posts = d.posts;
  const main = posts.filter(p => p.b !== '103'), last = main[0];
  if (last) $('strip').append(link(last, '', el('b', '', last.t), el('span', '', '바로가기')));
  // 가운데 카드가 위에 오도록 학부를 마지막에 넣는다
  $('cards').append(...['301', '302', '102'].map(b => posts.find(p => p.b === b)).filter(Boolean)
    .map(p => link(p, '', el('span', '', BOARD[p.b] + ' 최신 공지'), el('strong', '', p.t), el('time', '', p.day))));
  const from = kst(30);
  $('stat').append(...ORDER.map(b => {
    const n = posts.filter(p => p.b === b && p.d >= from).length;
    return el('div', '', el('dt', '', BOARD[b]), el('dd', '', String(n) + (n === 40 ? '+' : ''), el('small', '', '건')));
  }));
  const u = posts.find(p => p.b === '102');
  if (u) {
    const a = link(u, 'btn', '원문 보기'), logo = el('span', 'logo', '전기과 ', el('b', '', '공지'));
    $('dock').append(logo, el('p', '', u.t), a);
    new IntersectionObserver(([x]) => { $('dock').hidden = x.isIntersecting || x.boundingClientRect.top > 0; }).observe(document.querySelector('.hero .btn'));
  }
  $('when').textContent = `마지막 업데이트 ${d.updated}`;
  list();
}).catch(() => { $('rows').append(el('li', 'no', '공지를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.')); $('more').hidden = true; });
