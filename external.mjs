// 학교 밖 장학금(xs)과 과학·공학·IT 공모전(xc)을 모은다. 제목·주최·마감일만 저장하고 원문으로 연결한다.
const DAY = 864e5;
export const today = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const plus = n => new Date(Date.parse(today()) + n * DAY).toISOString().slice(0, 10);
const dday = s => { const m = s.match(/D\s*([-+])\s*(\d+)/); return m ? plus(m[1] === '-' ? +m[2] : -m[2]) : null; };
const strip = s => (s || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const wait = ms => new Promise(r => setTimeout(r, ms));
const UA = {'User-Agent': 'ee-notice/1.0 (+https://github.com/brightwindow/ee-notice)'};
async function get(url, opt = {}) {
  const r = await fetch(url, {...opt, headers: {...UA, ...opt.headers}, signal: AbortSignal.timeout(30000)});
  if (!r.ok) throw new Error('HTTP ' + r.status);
  await wait(400);
  return r.text();
}

// 대학생이 낼 만한 과학·공학·IT 대회인지 제목으로 거른다
export const SCI = /과학|공학|기술|AI\b|AI[^a-z]|인공지능|NPU|반도체|로봇|로보틱스|Robot|소프트웨어|\bSW\b|데이터|해커톤|Hackathon|알고리즘|코딩|프로그래밍|보안|해킹|IoT|드론|자율주행|모빌리티|전기|전자|전력|에너지|스마트그리드|배터리|통신|발명|특허|수학|물리|화학|바이오|신약|탄소|환경|WATER|Biosimulation|Figure|캡스톤|메이커|챌린지|Challenge|IT\b|ICT|앱|게임\s*개발|SF\b/i;
const NOT = /영어|말하기|스피치|English|영상|영화|광고|숏폼|UCC|웹툰|캐릭터|로블록스|보드게임|외국어|오디션|AUDITION|회계|세법|재판|국어|문항|간호|부동산|경매|초등|유치|어린이|청소년|중학생|고등학생|올림피아드|WONDERCHILD|루브\s*골드버그|박람회|WORKSHOP|기자단|서포터즈|맛 어때|굿즈|농심천심|노후|시의회|유스챌린지|슈만|Marketing Challenge|인문|탄소공/i;

const SRC = {
  // 서강대 장학공지: 제목이 "[교외] 재단 장학생 선발 안내(1/18 마감, 3학년, 생활비 400만원)" 형식
  async '서강대 공지'() {
    const q = 'pageNum=1&pageSize=200&bbsConfigFk=141&category=&introPkId=&title=&content=&username=';
    const j = JSON.parse(await get('https://www.sogang.ac.kr/api/api/v1/mainKo/BbsData/boardList?' + q));
    return j.data.list.filter(p => /^\[(교외|주거지원)\]/.test(p.title)).flatMap(p => {
      const posted = p.regDate.replace(/^(\d{4})(\d\d)(\d\d).*/, '$1-$2-$3'), t = p.title.replace(/^\[[^\]]*\]\s*/, '').replace(/\*[^*]*\*\s*/g, '').trim();
      const m = t.match(/(\d{1,2})\/(\d{1,2})\s*마감/);
      if (!m) return [];
      const y = +posted.slice(0, 4) + (+m[1] < +posted.slice(5, 7) - 6 ? 1 : 0);
      const tail = t.match(/\(([^()]*마감[^()]*(?:\([^()]*\)[^()]*)*)\)\s*$/);
      return [{k: 'xs', id: 's' + p.pkId, title: (tail ? t.slice(0, tail.index) : t).replace(/\s*안내\s*$/, '').trim(), org: '',
        note: tail ? tail[1].split(/,\s*/).filter(x => !/마감/.test(x)).join(', ') : '', to: `${y}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`,
        posted, url: 'https://www.sogang.ac.kr/ko/detail/' + p.pkId}];
    });
  },
  async '드림스폰'() {
    const out = [];
    for (let p = 1; p <= 8; p++) {
      const h = await get('https://www.dreamspon.com/scholarship/list.html?page=' + p);
      for (const [, tr] of h.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
        const id = tr.match(/view\.html\?idx=(\d+)/)?.[1], tags = [...tr.matchAll(/<span>#([^<]*)<\/span>/g)].map(m => m[1].trim());
        const to = dday(strip(tr.match(/class="td_day"[^>]*>([\s\S]*?)<\/td>/)?.[1]));
        if (!id || !to || !tags.includes('대학생') || tags.some(t => /대출지원|기타지원|연수지원|꿀팁/.test(t))) continue;
        const org = strip(tr.match(/<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/)?.[1]);
        out.push({k: 'xs', id: 'd' + id, title: strip(tr.match(/class="title"[^>]*>([\s\S]*?)<\/p>/)?.[1]).replace(/\/?드림스폰.*$/, '').trim(), org,
          note: tags.filter(t => /기준|전문대|4년제|특수|여자/.test(t)).join(', '), to, url: 'https://www.dreamspon.com/scholarship/view.html?idx=' + id});
      }
    }
    return out;
  },
  async '콘테스트코리아'() {
    const out = [], skip = [];
    for (const [c, pages] of [['030310001', 5], ['031410001', 4]]) for (let p = 1; p <= pages; p++) {
      const h = await get(`https://www.contestkorea.com/sub/list.php?int_gbn=1&Txt_bcode=${c}&displayrow=12&page=${p}`);
      for (const li of h.split(/<div class="title">/).slice(1)) {
        const id = li.match(/str_no=(\d+)/)?.[1], title = strip(li.match(/class="txt">([\s\S]*?)<\/span>/)?.[1]);
        const who = strip(li.match(/<strong>대상<\/strong>([\s\S]*?)<\/li>/)?.[1]).replace(/^\.\s*/, '');
        const day = strip(li.match(/class="d-day[^"]*">([\s\S]*?)<\/div>/)?.[1]), to = dday(day);
        if (!id || !title) continue;
        const univ = /대학생|누구나|해당자/.test(who) || !who;
        if (!univ) { skip.push(title); continue; }
        if (!to || !/접수중|접수예정|마감임박/.test(day)) continue;
        const sch = /장학생|장학금/.test(title);
        if (!sch && (NOT.test(title) || (c !== '030310001' && !SCI.test(title)))) continue;
        out.push({k: sch ? 'xs' : 'xc', id: 'c' + id, title, org: strip(li.match(/<strong>주최<\/strong>([\s\S]*?)<\/li>/)?.[1]).replace(/^\.\s*/, ''),
          note: /유료/.test(li) ? '참가비 있음' : '', to, url: `https://www.contestkorea.com/sub/view.php?int_gbn=1&Txt_bcode=${c}&str_no=${id}`});
      }
    }
    out.skip = skip;
    return out;
  },
  // 링커리어: 페이지에 들어 있는 목록 데이터를 읽는다. 35는 과학/공학 분야, 나머지는 전체 목록에서 제목으로 고른다.
  async '링커리어'() {
    const out = new Map();
    for (const [cat, max] of [['filterBy_categoryIDs=35&', 3], ['', 15]]) for (let p = 1, last = 1; p <= Math.min(last, max); p++) {
      const h = await get(`https://linkareer.com/list/contest?${cat}filterType=CATEGORY&orderBy_direction=DESC&orderBy_field=CREATED_AT&page=${p}`);
      const state = JSON.parse(h.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)[1]).props.pageProps.__APOLLO_STATE__;
      const list = Object.entries(state.ROOT_QUERY).find(([k]) => k.startsWith('activities('))?.[1];
      last = Math.ceil((list?.totalCount || 0) / 20);
      for (const {__ref} of list?.nodes || []) {
        const a = state[__ref];
        if (!a?.recruitCloseAt || out.has(a.id)) continue;
        const title = strip(a.title), sch = /장학생|장학금/.test(title);
        if (!sch && (NOT.test(title) || (!cat && !SCI.test(title)))) continue;
        out.set(a.id, {k: sch ? 'xs' : 'xc', id: 'l' + a.id, title, org: strip(a.organizationName), note: '',
          to: new Date(a.recruitCloseAt + 9 * 36e5).toISOString().slice(0, 10), url: 'https://linkareer.com/activity/' + a.id});
      }
    }
    return [...out.values()];
  },
  async '올콘'() {
    const out = [], skip = [];
    for (let p = 1, last = 1; p <= Math.min(last, 12); p++) {
      const j = JSON.parse(await get('https://www.all-con.co.kr/page/ajax.contest_list.php', {method: 'POST', headers: {'X-Requested-With': 'XMLHttpRequest'},
        body: new URLSearchParams({sortname: 'cl_order', sortorder: 'asc', stx: '', sfl: '', t: '1', ct: '', sc: '', tg: '', page: String(p), rows: '15'})}));
      last = j.totalPage;
      for (const v of Object.values(j.rows || {})) {
        if (!v?.cl_srl) continue;
        const title = strip(v.cl_title), cate = strip(v.cl_cate), to = String(v.cl_date).match(/~\s*(\d\d)\.(\d\d)\.(\d\d)/);
        if (!/대학생|제한없음/.test(cate)) { skip.push(title); continue; }
        if (!to || !/과학/.test(cate) || NOT.test(title) || !SCI.test(title)) continue;
        out.push({k: 'xc', id: 'a' + v.cl_srl, title, org: strip(v.cl_host), note: '', to: `20${to[1]}-${to[2]}-${to[3]}`, url: 'https://www.all-con.co.kr/view/contest/' + v.cl_srl});
      }
    }
    out.skip = skip;
    return out;
  },
  async '위비티'() {
    const out = [];
    for (const c of [22, 20, 21]) for (let p = 1; p <= 2; p++) {
      const h = await get(`https://www.wevity.com/?c=find&s=1&gub=1&cidx=${c}&gp=${p}`);
      for (const li of h.split(/<div class="tit">/).slice(1)) {
        const id = li.match(/ix=(\d+)/)?.[1], title = strip(li.match(/<a [^>]*ix=\d+[^>]*>([\s\S]*?)<\/a>/)?.[1].replace(/<span[\s\S]*?<\/span>/g, ''));
        const day = strip(li.match(/class="day">([\s\S]*?)<\/div>/)?.[1]), to = dday(day);
        if (!id || !title || !to || !/접수|임박/.test(day) || NOT.test(title) || !SCI.test(title)) continue;
        out.push({k: 'xc', id: 'w' + id, title, org: strip(li.match(/class="organ">([\s\S]*?)<\/div>/)?.[1]), note: '', to, url: `https://www.wevity.com/?c=find&s=1&gub=1&cidx=${c}&gbn=view&gp=1&ix=${id}`});
      }
    }
    return out;
  },
};

// 같은 공고가 여러 곳에 올라온 것을 하나로 합친다
const plain = t => t.replace(/20\d\d(학년도|년도|년)?|제\s*\d+\s*[회기]|\([^)]*\)|\[[^\]]*\]/g, '').replace(/[^0-9A-Za-z가-힣]/g, '').toLowerCase();
export function similar(a, b) {
  a = plain(a); b = plain(b);
  if (a.length < 2 || b.length < 2) return 0;
  if (a.length > 5 && b.length > 5 && (a.includes(b) || b.includes(a))) return 1;
  const g = s => new Set(Array.from({length: s.length - 1}, (_, i) => s.slice(i, i + 2))), x = g(a), y = g(b);
  return 2 * [...x].filter(v => y.has(v)).length / (x.size + y.size);
}
const core = p => (p.org || p.title).replace(/\(재\)|재단법인|㈜|\(주\)|주식회사/g, '').trim().replace(/(장학|문화|교육|학술|복지|재단|기념|육영|미래).*$/, '').replace(/\s/g, '').slice(0, 6);
function same(a, b) {
  if (a.k !== b.k) return false;
  const gap = Math.abs(Date.parse(a.to) - Date.parse(b.to)) / DAY, s = similar(a.title, b.title);
  if (a.k === 'xs') return gap <= 1 && a.src !== b.src && core(a).length > 1 && core(b).length > 1 && (b.title + b.org).replace(/\s/g, '').includes(core(a));
  return s > .75 || (gap <= 1 && s > .4);
}

export const sources = Object.keys(SRC).join();
export async function external(old = []) {
  const found = [], skip = [], log = [];
  for (const [src, run] of Object.entries(SRC)) {
    try {
      const l = await run();
      if (!l.length) throw new Error('하나도 읽지 못함');
      if (l.skip) skip.push(...l.skip);
      found.push(...l.map(p => ({...p, src})));
      log.push(`${src} ${l.length}`);
    } catch (e) {
      const keep = old.filter(p => p.src === src);
      found.push(...keep);
      log.push(`${src} 실패(${e.message} ${e.cause?.code || ''}) 이전 ${keep.length}개 유지`);
    }
  }
  const from = plus(-300), first = new Map(old.map(p => [p.id, p.seen]));
  const out = [];
  for (const p of found) {
    if (p.to < from || (p.k === 'xc' && p.to < today()) || (p.k === 'xc' && skip.some(t => similar(t, p.title) > .75)) || out.some(q => same(q, p))) continue;
    out.push({...p, seen: p.posted || (first.get(p.id) ?? (old.some(q => q.src === p.src) ? today() : ''))});
  }
  console.log('학교 밖:', log.join(' / '), '→ 장학금', out.filter(p => p.k === 'xs' && p.to >= today()).length, '모집 중, 공모전', out.filter(p => p.k === 'xc').length);
  return out.sort((a, b) => a.k.localeCompare(b.k) || a.to.localeCompare(b.to));
}
