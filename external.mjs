// 학교 밖 장학금(xs)과 과학·공학·IT 공모전(xc)을 모은다. 제목·주최·마감일만 저장하고 원문으로 연결한다.
const DAY = 864e5;
export const today = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const plus = n => new Date(Date.parse(today()) + n * DAY).toISOString().slice(0, 10);
const dday = s => { const m = s.match(/D\s*([-+])\s*(\d+)/); return m ? plus(m[1] === '-' ? +m[2] : -m[2]) : null; };
export const strip = s => (s || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const wait = ms => new Promise(r => setTimeout(r, ms));
const UA = {'User-Agent': 'ee-notice/1.0 (+https://github.com/brightwindow/ee-notice)'};
export async function get(url, opt = {}) {
  const r = await fetch(url, {...opt, headers: {...UA, ...opt.headers}, signal: AbortSignal.timeout(30000)});
  if (!r.ok) throw new Error('HTTP ' + r.status);
  await wait(400);
  return r.text();
}

// 과학·공학·IT 대회인지 제목으로 가른다. 나머지는 일반공모전(xo)으로 보낸다.
export const SCI = /과학|공학|기술|AI\b|AI[^a-z]|인공지능|NPU|반도체|로봇|로보틱스|Robot|소프트웨어|\bSW\b|데이터|해커톤|Hackathon|메이커톤|알고리즘|코딩|프로그래밍|보안|해킹|IoT|드론|자율주행|모빌리티|전기|전자|전력|에너지|스마트그리드|배터리|통신|발명|특허|수학|물리|화학|바이오|신약|탄소|WATER|Biosimulation|Scientific|캡스톤|메이커|\bIT\b|\bICT\b|앱\s*개발|게임\s*개발|SF\b/i;
const ART = /영상|영화|광고|숏폼|UCC|웹툰|캐릭터|음악|작곡|CM송|노래|필름|브랜드|웹소설|포스터|홍보|마케팅|Marketing|디자인|Design|콘텐츠|건축|인문|크리스마스|포트폴리오|ETF|리서치|회계|문학|수기|에세이|사진|슬로건|네이밍|자소서|이벤트|굿즈|보드게임|로블록스|관광|벙커링|맛 어때|동화|신학|설교|어워즈|Awards|교정|베타테스터|서포터즈|가요|WAKEONE|기독|미술|전시/i;
const KID = /초등|유치|어린이|청소년|중학생|고등학생|중고생|올림피아드|WONDERCHILD|루브\s*골드버그|음악영재/i;
const kind = (t, field) => (SCI.test(t) || field) && !ART.test(t) ? 'xc' : 'xo'; // field: 출처에서 과학·공학·IT 분야로 분류한 것
export const CON = /공모전|경진대회|해커톤|메이커톤|아이디어톤|챌린지|콘테스트|경연대회|Challenge|Contest|Hackathon|설계대회|로봇대회|논문\s*공모|아이디어\s*공모|대국민\s*공모|작품\s*공모|작가\s*공모/i;
const DONE = /결과|수상|입상|당선|선정작|선정자|합격|발표|시상식|성료|성황|명단|개최했|수여|대상\s*(수상|선정)|쾌거|우승|준우승|1위|장관상|연구팀|교수|종료|취소|전시회|후기|입찰|용역|낙찰|심사위원|서포터즈|설명회|파견|워크숍|캠프|특강|교육생|부트캠프|견학|채용/;
const OPEN = /전국|국내(외)?\s*(소재\s*)?(4년제\s*)?대학|대국민|전\s?국민|온\s?국민|국민\s*누구나|누구나|일반인|국내외|대학\(원\)생|대학생\s*및\s*대학원생|대학생\s*또는/;
const INNER = /본교|교내|재학생\s*대상|우리\s*대학|재학생\s*(및|또는)?\s*휴학생|학년도|학부생\s*대상|비교과/;
// 본문에서 접수 마감일을 찾는다. "접수기간 2026.12.1 ~ 2027.1.10" 꼴만 믿는다.
export function period(t, now = today()) {
  t = t.replace(/[’‘'`](\d\d)\s*[.년]/g, '20$1.');
  const D = '(?:(20\\d\\d)\\s*[.년\\/-]\\s*)?(\\d{1,2})\\s*[.월\\/-]\\s*(\\d{1,2})(?!\\d)';
  const L = '(?:접수|모집|신청|응모|공모|참가\\s*신청|제출|참가\\s*접수|작품\\s*접수)\\s*(?:기간|기한|마감|일정|일시|마감일)?';
  let best = null;
  for (const m of t.matchAll(new RegExp(L + '[^0-9]{0,24}' + D + '[^~∼～–—]{0,24}[~∼～–—-]\\s*[^0-9]{0,10}' + D, 'g'))) {
    let y = +(m[4] || m[1] || now.slice(0, 4)); if (!m[4] && m[1] && +m[5] < +m[2]) y++; if (!m[4] && !m[1] && +m[5] < +now.slice(5, 7) - 6) y++;
    if (+m[5] < 1 || +m[5] > 12 || +m[6] < 1 || +m[6] > 31) continue;
    best = `${y}-${m[5].padStart(2, '0')}-${m[6].padStart(2, '0')}`; if (best >= now) break;
  }
  if (best) return best;
  const n = t.match(new RegExp('(?:접수|모집|신청|응모|제출)\\s*(?:마감일?|기한|기간)[^0-9]{0,16}' + D + '\\s*[^0-9~]{0,12}[^0-9~]{0,20}(?:까지|마감|$)'));
  if (!n) return null;
  const y = +(n[1] || now.slice(0, 4)) + (!n[1] && +n[2] < +now.slice(5, 7) - 6 ? 1 : 0);
  return +n[2] < 1 || +n[2] > 12 || +n[3] < 1 || +n[3] > 31 ? null : `${y}-${n[2].padStart(2, '0')}-${n[3].padStart(2, '0')}`;
}

// 공공데이터포털의 전국 장학금 전체 목록(월 1회 갱신, 이용허락범위 제한 없음)
function csv(t) {
  const rows = [[]]; let v = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"' && t[i + 1] === '"') { v += '"'; i++; } else if (c === '"') q = false; else v += c; }
    else if (c === '"') q = true;
    else if (c === ',') { rows.at(-1).push(v.trim()); v = ''; }
    else if (c === '\n') { rows.at(-1).push(v.trim()); v = ''; rows.push([]); }
    else if (c !== '\r') v += c;
  }
  if (v) rows.at(-1).push(v.trim());
  return rows.filter(r => r.length > 5);
}
const brief = (s, n = 34) => { s = (s || '').split(/[○※]/).map(x => x.trim()).filter(Boolean)[0] || ''; return /기관확인|해당없음/.test(s) ? '' : s.length > n ? s.slice(0, n) + '…' : s; };
const web = u => /^https?:\/\/[^\s"'<>]+$/.test(u || '') ? u : '';
export async function census() {
  const page = await get('https://www.data.go.kr/data/15028252/fileData.do');
  const uddi = page.match(/fn_fileDataDown\('15028252',\s*'([^']+)'/)[1];
  const j = JSON.parse(await get('https://www.data.go.kr/tcs/dss/selectFileDataDownload.do?recommendDataYn=Y', {method: 'POST', body: new URLSearchParams({publicDataPk: '15028252', publicDataDetailPk: uddi})}));
  const res = await fetch(`https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId=${j.atchFileId}&fileDetailSn=${j.fileDetailSn}&insertDataPrcus=N`, {headers: UA, signal: AbortSignal.timeout(60000)});
  const buf = Buffer.from(await res.arrayBuffer());
  let t = new TextDecoder('utf-8').decode(buf);
  if ((t.match(/\ufffd/g) || []).length > 20) t = new TextDecoder('euc-kr').decode(buf);
  const [head, ...rows] = csv(t.replace(/^\ufeff/, '')), at = n => head.findIndex(h => h.startsWith(n));
  const c = {org: at('운영기관명'), name: at('상품명'), who: at('운영기관구분'), pdt: at('상품구분'), kind: at('학자금유형'), univ: at('대학구분'), major: at('학과구분'), pay: at('지원내역'), area: at('지역거주'), home: at('홈페이지'), from: at('모집시작'), to: at('모집종료')};
  if (Object.values(c).some(i => i < 0)) throw new Error('파일 항목이 바뀜: ' + head.join());
  return rows.filter(r => r[c.pdt] === '장학금' && /^\d{4}-\d\d-\d\d$/.test(r[c.to])).map(r => ({
    o: r[c.org], n: r[c.name], g: r[c.who].replace(/\(.*/, ''), t: r[c.kind], p: brief(r[c.pay]), a: brief(r[c.area], 40), m: /제한없음|공학|해당없음/.test(r[c.major]) || !r[c.major] ? '' : brief(r[c.major], 20) || '전공 제한',
    u: web(r[c.home]), f: r[c.from], e: r[c.to]}));
}
let ALL = [];
export const useCensus = l => { ALL = l || []; };

// 게시판에서 "마감일이 제목에 적힌" 장학 공고만 줍는다. robots.txt가 막은 곳은 읽지 않는다.
export async function allowed(url) {
  const u = new URL(url);
  let t; try { t = await get(u.origin + '/robots.txt'); } catch { return true; }
  if (/<html|<!doctype/i.test(t)) return true;
  let on = false, last = false, ok = true, best = -1;
  for (const line of t.split(/\r?\n/)) {
    const m = line.replace(/#.*/, '').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/); if (!m) continue;
    const k = m[1].toLowerCase();
    if (k === 'user-agent') { on = (last && on) || m[2] === '*'; last = true; continue; }
    last = false;
    if (on && (k === 'allow' || k === 'disallow') && m[2]) {
      const p = new RegExp('^' + m[2].replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
      if (p.test(u.pathname + u.search) && m[2].length > best) { best = m[2].length; ok = k === 'allow'; }
    }
  }
  return ok;
}
export function deadline(t, now = today()) {
  const m = t.match(/(?:(?:20)?(2\d)\s*[.\/년-]\s*)?(\d{1,2})\s*[.\/월]\s*(\d{1,2})\s*일?\s*\.?\s*(?:\([월화수목금토일]\))?[^)~]{0,8}(?:마감|까지)/) || t.match(/~\s*(?:(?:20)?(2\d)\s*[.\/년-]\s*)?(\d{1,2})\s*[.\/월]\s*(\d{1,2})(?!\d)/) || t.match(/마감\s*:?\s*(?:(?:20)?(2\d)\s*[.\/년-]\s*)?(\d{1,2})\s*[.\/월]\s*(\d{1,2})(?!\d)/);
  if (!m || +m[2] < 1 || +m[2] > 12 || +m[3] < 1 || +m[3] > 31) return null;
  let y = m[1] ? 2000 + +m[1] : +now.slice(0, 4);
  if (!m[1] && +m[2] < +now.slice(5, 7) - 6) y++;
  if (!m[1] && +m[2] > +now.slice(5, 7) + 6) y--;
  return `${y}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}
import {readFileSync} from 'node:fs';
export async function boards() {
  const file = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
  const list = [...file('./boards.json'), ...file('./contest-boards.json')], out = [], stat = {읽음: 0, 막힘: 0, 실패: 0}, bad = [], ok = new Set(), tally = {대회글: 0, 마감모름: 0, 지남: 0, 교내용: 0};
  const contest = async (b, title, href) => {
    title = title.replace(/\s+(작성일|등록일|조회수?|작성자|HITS?)\b.*$/i, '').replace(/\s+20\d\d[.-]\s?\d\d?[.-]\s?\d\d?\.?(\s.*)?$/, '').replace(/^(공지사항|공지|일반|행사|모집|안내|대외|새글|HOT|N|\d+)\s+/, '').replace(/\s+(바로가기|UPDATED|관리자|학생지원팀|다운로드).*$/, '').replace(/^과학기술정보통신부\s*주최\s*/, '').trim();
    if (title.length < 9 || title.length > 85 || /\.(pdf|hwpx?|docx?)\b|비밀글|공유하기|페이지로 이동/.test(title) || !CON.test(title) || DONE.test(title) || KID.test(title) || /20(1\d|2[0-5])/.test(title)) return;
    if (out.some(q => q.k !== 'xs' && similar(q.title, title) > .85)) return;
    tally.대회글++;
    let to = deadline(title), body = '';
    if (href && !/\.(pdf|hwpx?|zip|jpe?g|png)$/i.test(href)) try { if (await allowed(href)) body = strip((await get(href)).replace(/<(script|style|nav|header|footer)[\s\S]*?<\/\1>/gi, ' ')); } catch {}
    to ||= period(body);
    const wrote = body.slice(Math.max(0, body.indexOf(title.slice(0, 12)))).match(/(20\d\d)\s*[.\/-]\s*(\d{1,2})\s*[.\/-]\s*(\d{1,2})/), day = wrote && `${wrote[1]}-${wrote[2].padStart(2, '0')}-${wrote[3].padStart(2, '0')}`;
    if (day && day < plus(-150)) { tally.지남++; return; }
    let q = 0;
    if (!to && day && day >= plus(-35) && day <= today() && !/^20\d\d학년도|20\d\d\.\s?\d/.test(title)) { q = 1; to = new Date(Date.parse(day) + 45 * DAY).toISOString().slice(0, 10); tally.마감확인 = (tally.마감확인 || 0) + 1; }
    if (!to) { tally.마감모름++; console.log('  모름', day || '날짜없음', body.length, b.name, '|', title.slice(0, 70), '|', href.slice(0, 110)); return; }
    if (to < today() || to > plus(day ? 300 : 100)) { tally.지남++; return; }
    if (b.type === '대학') { const i = body.indexOf(title.slice(0, 12)), near = title + ' ' + body.slice(Math.max(0, i), Math.max(0, i) + 3500); if (!OPEN.test(near) || (INNER.test(title) && !/전국|대국민/.test(title))) { tally.교내용++; return; } }
    const clean = title.replace(/^(\s*\[[^\]]*\])+\s*/, '').replace(/\s*\(?[~∼]\s*[\d.\/월일\s()월화수목금토일:까지]+\)?\s*$/, '').replace(/\s*(참가(자|팀)?\s*)?(모집\s*)?(개최\s*)?(공고|안내|알림|홍보)(\s*및\s*홍보)?(\s*(요청|협조))?\s*$/, '').trim(), host = title.match(/^\[([^\]]{2,20})\]/)?.[1];
    out.push({k: kind(title), id: 'g' + Buffer.from(clean).toString('base64url').slice(-16), title: (clean.length > 6 && CON.test(clean) ? clean : (CON.test(title.replace(/^\s*\[[^\]]*\]\s*/, '')) ? title.replace(/^\s*\[[^\]]*\]\s*/, '') : title.replace(/[\[\]]/g, ' ').trim())).replace(/\s+(바로가기|작성일|UPDATED|관리자|학생지원팀).*$/, '').replace(/\s*개최\s*및\s*$/, '').replace(/\s*\(?\.{2,}$/, '').replace(/\s*[(\[「『]\s*$/, ''), ...(q && {q}), org: b.type === '대학' ? (/공모|행사|모집|안내|공지|교외|홍보/.test(host || '') ? '' : host || '') : b.name, note: '', to, url: href || b.url, src: b.name + ' 공지', via: '게시판'});
  };
  const one = async b => {
    try {
      if (!await allowed(b.url)) { stat.막힘++; return; }
      const h = await get(b.url);
      stat.읽음++; ok.add(b.name);
      const todo = [];
      for (const m of h.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
        const t = strip(m[2]).replace(/새글|첨부파일|\bNEW\b|\bnew\b/g, '').trim(), full = strip(m[1].match(/title="([^"]*)"/)?.[1] || '');
        const title = (full.length > t.length && full.includes(t.slice(0, 8)) ? full : t).replace(/\s*(자세히 보기|새창.*)$/, '');
        if (title.length < 8 || title.length > 190) continue;
        if (CON.test(title) && !/장학생|장학금/.test(title)) { const x = m[1].match(/href=["']([^"']*)["']/)?.[1].replace(/&amp;/g, '&') || ''; let u = ''; try { if (x && !/^(javascript|#)/i.test(x)) u = new URL(x, b.url).href; } catch {} if (todo.length < 15 && !todo.some(q => q[1] === u && u)) todo.push([title, u]); continue; }
        if (title.length > 140 || !/장학/.test(title)) continue;
        if (b.type === '대학' && (!/재단|장학회|㈜|\(주\)|교외|시민|군민|도민/.test(title) || /국가장학|한국장학재단|국가근로|교내|발전기금|동문/.test(title))) continue;
        const to = deadline(title); if (!to || to < today()) continue;
        const href = m[1].match(/href="([^"]*)"/)?.[1].replace(/&amp;/g, '&') || '';
        let url = b.url; try { if (href && !/^(javascript|#)/i.test(href)) url = new URL(href, b.url).href; } catch {}
        const id = 'b' + Buffer.from(title).toString('base64url').slice(-14);
        if (out.some(q => q.id === id)) continue;
        out.push({k: 'xs', id, title: title.replace(/^\[[^\]]*\]\s*/, '').replace(/\s*\([^()]*\d[^()]*(\([^()]*\)[^()]*)*\)?\s*$/, '').replace(/\s*안내\s*$/, '').trim(), org: b.type === '재단' ? b.name : '', note: '', to, url, src: b.name + (b.type === '대학' ? ' 공지' : ''), via: '게시판'});
      }
      for (const [t, u] of todo) await contest(b, t, u);
    } catch (e) { stat.실패++; bad.push(b.name + ' ' + (e.cause?.code || e.message)); }
  };
  for (let i = 0; i < list.length; i += 24) await Promise.all(list.slice(i, i + 24).map(b => Promise.race([one(b), wait(12e4)])));
  console.log('대회 글', JSON.stringify(tally), '→ 과학', out.filter(p => p.k === 'xc').length, '일반', out.filter(p => p.k === 'xo').length);
  boards.count = ok.size;
  console.log('게시판', list.length + '개, 읽은 기관', ok.size + '곳:', JSON.stringify(stat), '→', out.length + '건', '/ 실패:', bad.slice(0, 40).join(', '));
  return out;
}

const SRC = {
  // 공식: 전국 재단·지자체 장학금 가운데 지금 모집 중인 것
  async '한국장학재단'() {
    const out = [], base = 'https://portal.kosaf.go.kr/CO/jspAction.do?forwardOnlyFlag=N&forwardPage=pt/sm/cstmdsgngoods/PTSMCstmDsgnGoods_10M&beanName=PTSMCstmDsgnGoodsSVC&methodName=getItgnSrchCstmDsgnGoodsList&inputVOName=kr.go.kosaf.portal.pt.sm.cstmdsgngoods.svc.PTSMCstmDsgnGoodsSVO&ignoreSession=Y&naviParam=MK,05,02,01';
    const info = new Map(ALL.map(x => [x.o + '|' + x.n, x]));
    let cookie = '';
    for (let p = 1, more = true; more && p <= 30; p++) {
      const res = await fetch(`${base}&innerFlag=Y&sorting=01&no=${p}`, {headers: {...UA, ...(cookie && {Cookie: cookie})}, signal: AbortSignal.timeout(40000)});
      cookie ||= res.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
      const h = await res.text(), t = h.slice(h.indexOf('id="tableList02"'));
      const rows = [...t.slice(0, t.indexOf('</table>')).matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(m => [m[1], [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(x => strip(x[1]))]).filter(x => x[1].length > 6);
      if (p < 4) console.log('  장학재단', p + '쪽', res.status, h.length, rows.length + '줄', rows[0]?.[1].slice(1, 3).join(' '), rows[0]?.[1][6]);
      if (!rows.length) break;
      more = rows.some(x => x[1][6] >= today());
      await wait(500);
      for (const [raw, c] of rows) {
        const to = c[6].match(/\d{4}-\d\d-\d\d/)?.[0];
        if (!to || to < today()) continue;
        const code = raw.match(/fn_goDtl\('(\w+)'/)?.[1];
        if (!code || c[4] !== '장학금') continue;
        const x = info.get(c[1] + '|' + c[2]) || {}, home = web(raw.match(/fn_goHome\('([^']*)'/)?.[1]);
        out.push({k: 'xs', id: 'k' + code, title: `${c[1]} ${c[2]}`, org: c[1], note: x.p || '', area: /지자체/.test(c[3]) || x.t === '지역연고' ? (x.a || c[1]) : '', major: x.m || '', to, url: home || base + '&searchStr=' + encodeURIComponent(c[1])});
      }
    }
    return out;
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
  async '씽굿'() {
    const out = [];
    for (let p = 1; p <= 12; p++) {
      const j = JSON.parse(await get('https://www.thinkcontest.com/thinkgood/user/contest/subList.do', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({searchStatus: 'Y', currentPageNo: p, recordsPerPage: 50})}));
      const l = j.listJsonData || []; if (!l.length) break;
      for (const v of l) {
        const title = strip(v.program_nm).replace(/^\ufeff/, ''), to = String(v.finish_dt || '').slice(0, 10), who = v.enter_qualified_nm || '';
        if (!/^\d{4}-/.test(to) || to < today() || KID.test(title) || (who && !/대학|제한 ?없음|일반인/.test(who))) continue;
        const sch = /장학생|장학금/.test(title);
        out.push({k: sch ? 'xs' : kind(title, /과학|소프트웨어/.test(v.contest_field_nm || '')), id: 't' + v.contest_pk, title, org: strip(v.host_company), note: '', to, url: 'https://www.thinkcontest.com/thinkgood/user/contest/view.do?contest_pk=' + v.contest_pk});
      }
    }
    return out;
  },
  async '씽유'() {
    const out = [], skip = [];
    for (let p = 1, live = 1; live && p <= 12; p++) {
      const buf = await get(`https://thinkyou.co.kr/contest/?page=${p}&pagesize=45`); live = 0;
      for (const b of buf.split(/<div class="title">/).slice(1)) {
        const id = b.match(/\/contest\/(\d+)\//)?.[1], title = strip(b.match(/<h3>([\s\S]*?)<\/h3>/)?.[1]), d = b.match(/~\s*(\d\d)-(\d\d)-(\d\d)/);
        if (!id || !title || !d) continue;
        const to = `20${d[1]}-${d[2]}-${d[3]}`; if (to < today()) continue; live = 1;
        if (KID.test(title) || out.some(q => q.id === 'y' + id)) continue;
        out.push({k: /장학생|장학금/.test(title) ? 'xs' : kind(title), id: 'y' + id, title, org: strip(b.match(/<dd>\s*주최\s*:([\s\S]*?)<\/dd>/)?.[1]), note: '', to, url: `https://thinkyou.co.kr/contest/${id}/`});
      }
    }
    return out;
  },
  async '캠퍼스픽'() {
    const out = [];
    for (let o = 0; o < 600; o += 20) {
      const l = JSON.parse(await get('https://api2.campuspick.com/find/activity/list', {method: 'POST', body: new URLSearchParams({target: '1', limit: '20', offset: String(o), categoryId: '0'})})).result?.activities || [];
      let live = 0;
      for (const v of l) {
        if (!(v.endDate >= today())) continue; live = 1;
        const title = strip(v.title); if (KID.test(title)) continue;
        out.push({k: /장학생|장학금/.test(title) ? 'xs' : kind(title, (v.categories || []).join() === '108'), id: 'p' + v.id, title, org: strip(v.company), note: '', to: v.endDate, url: 'https://www.campuspick.com/contest/view?id=' + v.id});
      }
      if (!live) break;
    }
    return out;
  },
  async '데이콘'() {
    const h = await get('https://dacon.io/competitions'), out = [];
    for (const m of h.matchAll(/cpt_id:(\d+),[\s\S]*?name:"((?:[^"\\]|\\.)*)"[\s\S]*?period_end:"(\d{4}-\d\d-\d\d)/g)) if (m[3] >= today()) out.push({k: 'xc', id: 'n' + m[1], title: JSON.parse('"' + m[2] + '"'), org: '데이콘', note: '', to: m[3], url: `https://dacon.io/competitions/official/${m[1]}/overview/`});
    if (!/cpt_id:\d+/.test(h)) throw new Error('목록 형식이 바뀜');
    out.none = true; return out;
  },
  async 'AI팩토리'() {
    const out = [], h = await get('https://aifactory.space/ko/competition');
    for (const b of h.split(/<a [^>]*href="\/ko\/competitions\//).slice(1)) {
      const id = b.match(/^\d+/)?.[0], t = b.slice(0, b.indexOf('</a>')).replace(/<!--[\s\S]*?-->/g, ''), d = [...t.matchAll(/(20\d\d)\.(\d\d)\.(\d\d)/g)].at(-1), ps = [...t.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(m => strip(m[1])).filter(x => x && !/^(경진대회|진행중|진행예정|참가 접수중|접수중|종료|마감|상시)$/.test(x));
      if (!id || !d || !ps[0]) continue; const to = d.slice(1).join('-');
      if (to < today() || /교육|강의|설문/.test(ps[0]) || KID.test(ps[0]) || out.some(q => q.id === 'f' + id)) continue;
      out.push({k: 'xc', id: 'f' + id, title: ps[0], org: ps[1] === ps[0] ? '' : ps[1] || '', note: '', to, url: 'https://aifactory.space/ko/competitions/' + id});
    }
    return out;
  },
  async '내 손안에 서울'() {
    const out = [];
    for (let p = 1; p <= 3; p++) for (const b of (await get('https://mediahub.seoul.go.kr/competition/competitionList.do?pageIndex=' + p)).split(/href="\/gongmo\//).slice(1)) {
      const id = b.match(/^\d+/)?.[0], ps = [...b.slice(0, b.indexOf('</a>')).matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(m => strip(m[1])), d = ps[1]?.match(/~\s*(\d{4})\.(\d\d)\.(\d\d)/);
      if (!id || !d) continue; const to = d.slice(1, 4).join('-'), title = ps[0];
      if (to < today() || to > plus(365) || KID.test(title) || /미술작품|작품\s*제작/.test(title) || out.some(q => q.id === 'm' + id)) continue;
      out.push({k: kind(title), id: 'm' + id, title, org: '서울특별시', note: '', to, url: 'https://mediahub.seoul.go.kr/gongmo/' + id});
    }
    return out;
  },
  async '콘테스트코리아'() {
    const out = [], skip = [];
    for (const c of ['030310001', '031410001', '030110001', '030210001', '030610001', '030910001', '031210001', '031610001', '031810001', '030810001']) for (let p = 1, live = 1; live && p <= 8; p++) {
      const h = await get(`https://www.contestkorea.com/sub/list.php?int_gbn=1&Txt_bcode=${c}&displayrow=12&page=${p}`);
      live = /접수중|접수예정|마감임박/.test(h.replace(/<label[\s\S]*?<\/label>/g, '').replace(/[\s\S]*?<div class="title">/, '')) ? 1 : 0;
      for (const li of h.split(/<div class="title">/).slice(1)) {
        const id = li.match(/str_no=(\d+)/)?.[1], title = strip(li.match(/class="txt">([\s\S]*?)<\/span>/)?.[1]);
        const who = strip(li.match(/<strong>대상<\/strong>([\s\S]*?)<\/li>/)?.[1]).replace(/^\.\s*/, '');
        const day = strip(li.match(/class="d-day[^"]*">([\s\S]*?)<\/div>/)?.[1]), to = dday(day);
        if (!id || !title) continue;
        const univ = /대학생|누구나|해당자/.test(who) || !who;
        if (!univ) { skip.push(title); continue; }
        if (!to || !/접수중|접수예정|마감임박/.test(day)) continue;
        const sch = /장학생|장학금/.test(title);
        if (!sch && KID.test(title)) continue;
        out.push({k: sch ? 'xs' : kind(title), id: 'c' + id, title, org: strip(li.match(/<strong>주최<\/strong>([\s\S]*?)<\/li>/)?.[1]).replace(/^\.\s*/, ''),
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
        if (KID.test(title) || (sch && /오디션/.test(title))) continue;
        out.set(a.id, {k: sch ? 'xs' : kind(title, cat), id: 'l' + a.id, title, org: strip(a.organizationName), note: '',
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
        if (!to || KID.test(title)) continue;
        out.push({k: kind(title), id: 'a' + v.cl_srl, title, org: strip(v.cl_host), note: '', to: `20${to[1]}-${to[2]}-${to[3]}`, url: 'https://www.all-con.co.kr/view/contest/' + v.cl_srl});
      }
    }
    out.skip = skip;
    return out;
  },
  async '위비티'() {
    const out = [];
    for (const c of [22, 20, 21, 1, 2, 3, 10, 19, 23, 24, 25, 26, 88, 28, 29]) for (let p = 1, live = 1; live && p <= 4; p++) {
      live = 0;
      const h = await get(`https://www.wevity.com/?c=find&s=1&gub=1&cidx=${c}&gp=${p}`);
      for (const li of h.split(/<div class="tit">/).slice(1)) {
        const id = li.match(/ix=(\d+)/)?.[1], title = strip(li.match(/<a [^>]*ix=\d+[^>]*>([\s\S]*?)<\/a>/)?.[1].replace(/<span[\s\S]*?<\/span>/g, ''));
        const day = strip(li.match(/class="day">([\s\S]*?)<\/div>/)?.[1]), to = dday(day);
        if (!id || !title || !to || !/접수|임박/.test(day)) continue;
        live = 1;
        if (KID.test(title) || /자격증|수강/.test(title) || out.some(q => q.id === 'w' + id)) continue;
        out.push({k: kind(title, c === 22), id: 'w' + id, title, org: strip(li.match(/class="organ">([\s\S]*?)<\/div>/)?.[1]), note: '', to, url: `https://www.wevity.com/?c=find&s=1&gub=1&cidx=${c}&gbn=view&gp=1&ix=${id}`});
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
const core = p => (p.org || p.title.replace(/\[[^\]]*\]/g, '')).replace(/^\s*20\d\d학년도(\s*\d학기)?/, '').replace(/\(재\)|\(사\)|재단법인|사단법인|㈜|\(주\)|주식회사|20\d\d(학년도|년도|년)?|제\s*\d+\s*기/g, '').trim().replace(/\s*(장학|문화|교육|학술|복지|재단|기념|육영|미래|나눔).*$/, '').replace(/[^0-9A-Za-z가-힣]/g, '').toLowerCase().slice(0, 6);
const names = (p, c) => { const t = (p.title + ' ' + p.org).replace(/\s/g, '').toLowerCase(); return c.length > 2 ? t.includes(c) : c.length === 2 && new RegExp(c + '(장학|문화|교육|학술|복지|재단|육영|미래)').test(t); };
function same(a, b) {
  if ((a.k === 'xs') !== (b.k === 'xs')) return false;
  const gap = Math.abs(Date.parse(a.to) - Date.parse(b.to)) / DAY, s = similar(a.title, b.title);
  if (a.k !== 'xs') {
    const x = core({org: a.org || '-', title: ''}), y = core({org: b.org || '-', title: ''}), host = x.length > 1 && y.length > 1 && (x.startsWith(y) || y.startsWith(x));
    return s > .75 || ((a.q || b.q) && s > .5) || (gap <= 1 && (s > .6 || (host && s > .35)));
  }
  if (a.src === b.src) return a.title === b.title && a.to === b.to;
  const inside = /공지$/.test(a.src) || /공지$/.test(b.src); // 대학 게시판은 학교 안 마감이 더 이르다
  return gap <= (inside ? 21 : 1) && (names(b, core(a)) || names(a, core(b)));
}

export const sources = Object.keys(SRC).join();
export async function external(old = [], extra = []) {
  const found = [], skip = [], log = [];
  for (const [src, run] of Object.entries(SRC)) {
    const t0 = Date.now();
    try {
      const l = await Promise.race([run(), new Promise((_, no) => setTimeout(() => no(new Error('5분 초과')), 3e5).unref())]);
      console.log(src, l.length + '건', Math.round((Date.now() - t0) / 1000) + '초');
      if (!l.length && !l.none) throw new Error('하나도 읽지 못함');
      if (l.skip) skip.push(...l.skip);
      found.push(...l.map(p => ({...p, src})));
      log.push(`${src} ${l.length}`);
    } catch (e) {
      const keep = old.filter(p => p.src === src);
      found.push(...keep);
      console.error(src, '실패:', e.message, e.cause?.code || '', Math.round((Date.now() - t0) / 1000) + '초');
      log.push(`${src} 실패(${e.message} ${e.cause?.code || ''}) 이전 ${keep.length}개 유지`);
    }
  }
  found.push(...extra);
  const from = plus(-300), first = new Map(old.map(p => [p.id, p.seen]));
  const out = [];
  for (const p of found) {
    if (/서강/.test(p.src) || /오디션/.test(p.title) || (p.k !== 'xs' && /양성\s*과정|제작\s*과정|교육\s*과정|교육생|수강생|국비|kdt|부트캠프|이용\s*신청|훈련\s*과정|아카데미|Academy|서평|창업천재|체험단|기자단|서포터즈|봉사단/i.test(p.title)) || p.to < from || (p.k !== 'xs' && (p.to < today() || skip.some(t => similar(t, p.title) > .75))) || out.some(q => same(q, p))) continue;
    out.push({...p, seen: p.posted || (first.get(p.id) ?? (old.some(q => q.src === p.src) ? today() : ''))});
  }
  console.log('학교 밖:', log.join(' / '), '→ 장학금', out.filter(p => p.k === 'xs' && p.to >= today()).length, '모집 중, 과학공모전', out.filter(p => p.k === 'xc').length, '일반공모전', out.filter(p => p.k === 'xo').length);
  return out.sort((a, b) => a.k.localeCompare(b.k) || a.to.localeCompare(b.to));
}
