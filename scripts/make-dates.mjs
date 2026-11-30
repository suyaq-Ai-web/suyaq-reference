// scripts/make-dates.mjs — يستخرج تاريخ نشر وتعديل كل عنصر من سجل git إلى scripts/dates.json
// يشغَّل محلياً بعد إضافة أو تعديل عناصر (يحتاج السجل كاملاً، لذلك لا يشغَّل في CI).
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 });
const load = (src) => { const ctx = { window: {} }; vm.runInNewContext(src, ctx); return ctx.window.DATA; };

const history = git('log', '--reverse', '--format=%H %ad', '--date=short', '--', 'data.js')
  .trim().split('\n').map((l) => l.split(' '))
  .flatMap(([hash, date]) => { try { return [{ date, data: load(git('show', `${hash}:data.js`)) }]; } catch { return []; } });

const out = {};
for (const d of load(fs.readFileSync('data.js', 'utf8'))) {
  let published, modified, last;
  for (const h of history) {
    // المعرّفات القديمة للأكواد تغيّرت، لذلك نطابق بالعنوان أو النص أيضاً
    const old = h.data.find((x) => x.title === d.title) || h.data.find((x) => x.body === d.body) || h.data.find((x) => x.id === d.id && x.type === d.type);
    if (!old) continue;
    published ||= h.date;
    if (old.body !== last) { modified = h.date; last = old.body; }
  }
  if (published) out[d.id] = [published, modified];
}
fs.writeFileSync('scripts/dates.json', JSON.stringify(out) + '\n');
console.log('عناصر:', Object.keys(out).length);
