const $ = id => document.getElementById(id);
let posts = [], tab = 'all', q = '', shown = 10;

function list() {
  $('chips').replaceChildren(...['all', ...ORDER].map(k => {
    const b = el('button', '', k === 'all' ? '전체' : CAT[k]);
    b.type = 'button'; b.setAttribute('aria-pressed', k === tab);
    b.onclick = () => { tab = k; shown = 10; list(); };
    return b;
  }));
  const hit = posts.filter(p => (tab === 'all' || p.c === tab) && (!q || p.t.toLowerCase().includes(q.toLowerCase())));
  $('rows').replaceChildren(...hit.slice(0, shown).map(p => {
    const t = el('strong', '', p.t);
    if (p.due) t.append(el('i', p.due.left < 0 ? 'end' : '', p.due.text));
    if (p.isNew) t.append(el('i', '', '새 글'));
    return el('li', '', link(p, '', el('span', 'k', CAT[p.c]), t, el('time', '', p.day)));
  }));
  if (!hit.length) $('rows').append(el('li', 'no', '찾는 공지가 없습니다.'));
  $('more').hidden = hit.length <= shown;
}
$('more').onclick = () => { shown += 15; list(); };
$('q').oninput = e => { q = e.target.value.trim(); shown = 10; list(); };
document.querySelectorAll('header nav a[data-b]').forEach(a => a.onclick = e => {
  e.preventDefault(); tab = a.dataset.b; shown = 10; list(); $('list').scrollIntoView();
});

loadPosts().then(d => {
  posts = d.posts;
  const main = posts.filter(p => p.b !== '103'), last = main[0];
  if (last) $('strip').append(link(last, '', el('b', '', last.t), el('span', '', '바로가기')));
  $('sched').append(...d.soon.slice(0, 4).map(e => el('li', '', el('b', e.on ? 'on' : '', e.badge), el('strong', '', e.short),
    el('time', '', e.on ? `${+e.to.slice(5, 7)}월 ${+e.to.slice(8)}일까지` : e.when))));
  $('sched').hidden = !d.soon.length;
  $('months').append(...calendar(d.cal));
  $('duo').append(...['sch', 'con'].map(c => {
    const more = el('button', '', '전체보기');
    more.type = 'button'; more.onclick = () => { tab = c; shown = 10; list(); $('list').scrollIntoView(); };
    return el('div', c, el('h2', '', CAT[c], more), el('ul', '', ...posts.filter(p => p.c === c && !(p.due?.left < 0)).slice(0, 5)
      .map(p => el('li', '', link(p, '', el('strong', '', p.t), el('span', p.due ? 'end' : '', p.due ? p.due.text : p.day.slice(5)))))));
  }));
  const from = kst(30);
  $('stat').append(...ORDER.slice(0, 6).map(b => {
    const n = posts.filter(p => p.c === b && p.d >= from).length;
    return el('div', '', el('dt', '', CAT[b]), el('dd', '', String(n), el('small', '', '건')));
  }));
  const u = posts.find(p => p.c === '102');
  if (u) {
    const a = link(u, 'btn', '원문 보기'), logo = el('span', 'logo', '전기과 ', el('b', '', '공지'));
    $('dock').append(logo, el('p', '', u.t), a);
    new IntersectionObserver(([x]) => { $('dock').hidden = x.isIntersecting || x.boundingClientRect.top > 0; }).observe($('duo'));
  }
  $('when').textContent = `마지막 업데이트 ${d.updated}`;
  list();
}).catch(() => { $('rows').append(el('li', 'no', '공지를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.')); $('more').hidden = true; });
