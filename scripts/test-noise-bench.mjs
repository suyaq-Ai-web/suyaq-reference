// تجربة متانة الكتابة: سلامة البيانات المنشورة.
import fs from 'node:fs';
const d = JSON.parse(fs.readFileSync(new URL('../public/data/arabic-noise-robustness/results.json', import.meta.url), 'utf8'));
const bad = [];
const models = [...new Set(d.rows.map((r) => r.model))], conds = [...new Set(d.rows.map((r) => r.cond))];
for (const m of models) for (const c of conds) { const n = d.rows.filter((r) => r.model === m && r.cond === c).length; if (n !== d.qa.length) bad.push(`${m}/${c}: ${n} صفاً بدل ${d.qa.length}`); }
d.rows.forEach((r, i) => { if (!r.answer || typeof r.ok !== 'boolean') bad.push(`صف ${i} ناقص`); });
console.log(`متانة الكتابة: ${d.rows.length} رداً (${models.length} نماذج × ${conds.length} حالات × ${d.qa.length} سؤالاً) · فشل ${bad.length}`);
if (bad.length) { bad.slice(0, 8).forEach((b) => console.error('  ' + b)); process.exit(1); }
