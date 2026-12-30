const $ = id => document.getElementById(id);
let posts = [], tab = 'all', q = '', shown = 10;

function list() {
  $('chips').replaceChildren(...['all', ...ORDER].map(k => {
    const b = el('button', '', k === 'all' ? '전체' : CAT[k]);
    b.type = 'button'; b.setAttribute('aria-pressed', k === tab);
    b.onclick = () => { tab = k; shown = 10; list(); };
    return b;
  }));
  const hit = (tab === 'all' ? posts.filter(p => q || !p.ext) : listOf(posts, tab)).filter(p => (!q || p.t.toLowerCase().includes(q.toLowerCase())));
  $('rows').replaceChildren(...hit.slice(0, shown).map(p => {
    const t = el('strong', '', p.t);
    if (p.due) t.append(el('i', p.due.left < 0 ? 'end' : '', p.due.text));
    if (p.isNew) t.append(el('i', '', '새 글'));
    return el('li', '', link(p, '', el('span', 'k', CAT[p.c]), t, el('time', '', p.ext ? p.note : p.day)));
  }));
  if (!hit.length) $('rows').append(el('li', 'no', '찾는 공지가 없습니다.'));
  $('more').hidden = hit.length <= shown;
}
$('more').onclick = () => { shown += 15; list(); };
$('q').oninput = e => { q = e.target.value.trim(); shown = 10; list(); };
document.querySelectorAll('header nav a[data-b]').forEach(a => a.onclick = e => {
  e.preventDefault(); tab = a.dataset.b; shown = 10; list(); $('list').scrollIntoView();
});

let updated = '';
setInterval(() => { if (updated) $('when').textContent = ago(updated); }, 20000);
watchPosts(d => {
  updated = d.updated;
  ['sched', 'months', 'duo', 'stat', 'dock'].forEach(i => $(i).replaceChildren());
  posts = d.posts;
  $('sched').append(...d.soon.slice(0, 4).map(e => el('li', '', el('b', e.on ? 'on' : '', e.badge), el('strong', '', e.short),
    el('time', '', e.on ? `${+e.to.slice(5, 7)}월 ${+e.to.slice(8)}일까지` : e.when))));
  $('sched').hidden = !d.soon.length;
  $('months').append(...calendar(d.cal));
  $('duo').append(...['xs', 'xc', 'sch', 'xo'].map(c => {
    const more = el('button', '', '전체보기');
    more.type = 'button'; more.onclick = () => { tab = c; shown = 10; list(); $('list').scrollIntoView(); };
    return el('div', c, el('h2', '', CAT[c], more), el('ul', '', ...openOf(posts, c).slice(0, 5)
      .map(p => el('li', '', link(p, '', el('div', '', el('strong', '', p.s), el('small', '', meta(p))), p.due ? el('span', 'end', p.due.text) : null)))));
  }));
  const from = kst(30);
  $('stat').append(...ORDER.slice(3, 9).map(b => {
    const n = posts.filter(p => p.c === b && !p.ext && p.d >= from).length;
    return el('div', '', el('dt', '', CAT[b]), el('dd', '', String(n), el('small', '', '건')));
  }));
  const u = posts.find(p => p.c === '102');
  if (u) {
    const a = link(u, 'btn', '원문 보기'), logo = el('span', 'logo', '전기과 ', el('b', '', '공지'));
    $('dock').append(logo, el('p', '', u.t), a);
    new IntersectionObserver(([x]) => { $('dock').hidden = x.isIntersecting || x.boundingClientRect.top > 0; }).observe($('duo'));
  }
  $('when').textContent = ago(d.updated);
  list();
}).catch(() => { $('rows').append(el('li', 'no', '공지를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.')); $('more').hidden = true; });
