// 학교 밖 장학금·공모전 수집. 오래 걸리므로 학교 공지 갱신(update.mjs)과 따로 돈다. 실행: node crawl.mjs
import {readFileSync, writeFileSync} from 'node:fs';
import {external, census, useCensus, boards} from './external.mjs';

const FILE = new URL('./site/external.json', import.meta.url), ALLFILE = new URL('./site/scholarships.json', import.meta.url), H = 36e5, now = Date.now();
const read = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return {}; } };
const old = read(FILE), out = {boardsAt: old.boardsAt || 0, allAt: old.allAt || 0};
let all = read(ALLFILE), found = old.boards || [];
const at = new Date(now + 9 * H).toISOString().slice(0, 16).replace('T', ' ');

if (now - out.allAt > 23 * H) {
  try {
    const items = await census();
    if (items.length < 500) throw new Error(items.length + '건뿐');
    all = {updatedAt: at, items};
    writeFileSync(ALLFILE, '{"updatedAt":' + JSON.stringify(at) + ',"items":[\n' + items.map(x => JSON.stringify(x)).join(',\n') + '\n]}\n');
    out.allAt = now;
    console.log('전국 장학금', items.length + '건');
  } catch (e) { console.error('전국 장학금 실패:', e.message, e.cause?.code || ''); }
}
useCensus(all.items);
if (now - out.boardsAt > (process.env.GITHUB_EVENT_NAME === "push" ? 0 : 23) * H) { found = await boards(); out.boardsAt = now; }
const ext = await external(old.ext, found);
const lines = l => '[\n' + l.map(x => JSON.stringify(x)).join(',\n') + '\n]';
writeFileSync(FILE, `{"updatedAt":${JSON.stringify(at)},"boardsAt":${out.boardsAt},"allAt":${out.allAt},\n"boards":${lines(found)},\n"ext":${lines(ext)}}\n`);
process.exit(0); // 시간 초과로 남은 요청이 있어도 끝낸다
