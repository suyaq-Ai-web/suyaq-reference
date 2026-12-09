// مقياس توكنز العربي: سلامة البيانات المنشورة (public/data/arabic-token-bench).
import fs from 'node:fs';
const read = (f) => JSON.parse(fs.readFileSync(new URL('../public/data/arabic-token-bench/' + f, import.meta.url), 'utf8'));
const corpus = read('corpus.json'), res = read('results.json');
const bad = [];
const texts = [...Object.values(corpus.categories).flat(), ...corpus.parallel.flatMap(([a, e]) => [a, e])];
if (texts.length !== res.items.length) bad.push(`عدد النصوص ${texts.length} لا يساوي عدد عناصر النتائج ${res.items.length}`);
for (const [k, v] of Object.entries(res.counts)) {
  if (v.length !== res.items.length) bad.push(`${k}: طول مختلف`);
  v.forEach((n, i) => { if (!(n > 0 && n < 400)) bad.push(`${k}[${i}]: قيمة غير معقولة ${n}`); });
}
const ar = res.items.map((x, i) => (x.cat === 'موازي-عربي' ? i : -1)).filter((i) => i >= 0);
const en = res.items.map((x, i) => (x.cat === 'موازي-إنجليزي' ? i : -1)).filter((i) => i >= 0);
if (ar.length !== en.length || ar.length !== corpus.parallel.length) bad.push('الأزواج المتقابلة ناقصة');
// الترميز القديم أغلى على العربي من الحديث، وهذا شرط منطقي للبيانات
const tot = (k, ids) => ids.reduce((a, i) => a + res.counts[k][i], 0);
if (!(tot('cl100k', ar) > tot('o200k', ar))) bad.push('cl100k يجب أن يعطي توكنز أكثر من o200k على العربي');
// عدد الكلمات المخزّن يطابق النص
res.items.forEach((x, i) => { if (x.words !== texts[i].trim().split(/\s+/).length) bad.push(`عدد كلمات خاطئ للنص ${i}`); });
console.log(`مقياس التوكنز: ${texts.length} نصاً × ${Object.keys(res.counts).length} مُرمِّزاً · فشل ${bad.length}`);
if (bad.length) { bad.slice(0, 10).forEach((b) => console.error('  ' + b)); process.exit(1); }
