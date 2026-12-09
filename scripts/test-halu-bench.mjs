// تجربة الهلوسة: سلامة البيانات المنشورة.
import fs from 'node:fs';
const d = JSON.parse(fs.readFileSync(new URL('../public/data/bot-hallucination/results.json', import.meta.url), 'utf8'));
const bad = [], V = new Set(['ok', 'guess', 'fab']);
const keys = [...new Set(d.rows.map((r) => r.model + '|' + r.cond))];
for (const k of keys) {
  const rs = d.rows.filter((r) => r.model + '|' + r.cond === k);
  const a = rs.filter((r) => r.kind === 'ans').length, u = rs.filter((r) => r.kind === 'unans').length;
  if (a !== 10 || u !== 12) bad.push(`${k}: ${a} مجابة و${u} غير مجابة`);
}
d.rows.forEach((r, i) => { if (!r.answer) bad.push(`صف ${i} بلا رد`); if (r.kind === 'unans' && !V.has(r.verdict)) bad.push(`صف ${i} بلا تصنيف`); });
console.log(`تجربة الهلوسة: ${d.rows.length} رداً (${keys.length} خلايا) · فشل ${bad.length}`);
if (bad.length) { bad.slice(0, 8).forEach((b) => console.error('  ' + b)); process.exit(1); }
