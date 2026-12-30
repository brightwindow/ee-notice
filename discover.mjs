// 공모전이 올라오는 게시판 찾기. 홈페이지 → 공지·공모전 메뉴 → 실제로 대회 글이 있는지 센다. 실행: node discover.mjs
import {readFileSync} from 'node:fs';
import {get, allowed, strip} from './external.mjs';
export const CON = /공모전|경진대회|해커톤|메이커톤|아이디어톤|챌린지|콘테스트|공모\b|경연대회|Challenge|Contest|Hackathon|설계대회|로봇대회|논문\s*공모/i;
const seeds = readFileSync(new URL('./seeds.txt', import.meta.url), 'utf8').split('\n').filter(l => l && l[0] !== '#').map(l => { const i = l.lastIndexOf(' '); return [l.slice(0, i), l.slice(i + 1)]; });
const MENU = [[/공모전|경진대회|대회·|외부\s*행사|외부공지|교외|비교과|학생활동/, 5], [/^(공지사항|일반공지|전체공지|학생공지|학사공지|학부공지|행사공지|행사안내|행사|알림|공지|새소식|소식|채용\/공모|공고|공지\/공고|Notice)$/i, 3], [/공지|소식|공모|행사/, 1]];
const links = (h, base) => { const m = new Map(); for (const a of h.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) { const href = a[1].match(/href=["']([^"']*)["']/i)?.[1]?.replace(/&amp;/g, '&'); const t = strip(a[2]) || strip(a[1].match(/title=["']([^"']*)/)?.[1]); if (!href || /^(javascript|#|mailto|tel)/i.test(href)) continue; try { const u = new URL(href, base); u.hash = ''; if (/^http/.test(u.protocol) && !m.has(u.href)) m.set(u.href, t); } catch {} } return m; };
const res = {ok: 0, none: 0, robots: 0, fail: 0};
async function site([name, host]) {
  let base, h;
  for (const p of ['https://', 'http://']) { try { base = p + host + '/'; if (!await allowed(base)) { res.robots++; return console.log('X\t' + name + '\trobots'); } h = await get(base); break; } catch (e) { h = null; var err = e.cause?.code || e.message; } }
  if (h == null) { res.fail++; return console.log('X\t' + name + '\t' + err); }
  // 첫 화면이 이동만 시키는 경우
  for (let i = 0; i < 2 && h.length < 4000; i++) { const r = h.match(/(?:url=|location(?:\.href)?\s*=\s*|location\.replace\()\s*["']?([^"'>\s;)]+)/i)?.[1]; if (!r) break; try { base = new URL(r, base).href; h = await get(base); } catch { break; } }
  const root = host.split('/')[0].replace(/^www\./, '').split('.').slice(-3).join('.');
  const cand = [];
  const pick = (h, b) => { for (const [u, t] of links(h, b)) { if (!new URL(u).hostname.endsWith(root) || /\.(pdf|hwp|zip|jpg|png)$/i.test(u) || t.length > 24) continue; const s = MENU.find(x => x[0].test(t))?.[1]; if (s && !cand.some(c => c.u === u)) cand.push({u, t, s}); } };
  pick(h, base); cand.push({u: base, t: '첫 화면', s: 2});
  cand.sort((a, b) => b.s - a.s);
  const hits = [];
  for (const c of cand.slice(0, 10)) { try { if (!await allowed(c.u)) continue; const b = c.u === base ? h : await get(c.u); const ts = [...links(b, c.u).values()].filter(t => t.length > 11 && CON.test(t)); if (ts.length) hits.push({n: ts.length, u: c.u, t: c.t, ex: ts.slice(0, 2).map(x => x.slice(0, 50)), key: ts.slice(0, 3).join()}); } catch {} }
  hits.sort((a, b) => b.n - a.n);
  const best = hits.filter((x, i) => hits.findIndex(y => y.key === x.key) === i).slice(0, 2);
  if (!best.length) { res.none++; return console.log('X\t' + name + '\t글 없음 (메뉴 ' + cand.length + ', ' + h.length + '자)'); }
  res.ok++; for (const b of best) console.log('OK\t' + JSON.stringify({name, url: b.u, n: b.n, menu: b.t, ex: b.ex}));
}
let i = 0;
await Promise.all(Array.from({length: 16}, async () => { while (i < seeds.length) { const s = seeds[i++]; await Promise.race([site(s).catch(e => console.log('X\t' + s[0] + '\t' + e.message)), new Promise(r => setTimeout(r, 15e4))]); } }));
console.log('합계', seeds.length, JSON.stringify(res));
process.exit(0);
