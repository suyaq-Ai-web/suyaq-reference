// بحث المكتبة: أسئلة بالعامية يجب أن تصل لعناصرها.
import fs from 'node:fs';
import vm from 'node:vm';

const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const ctx = { window: {} };
vm.runInNewContext(read('../public/search.js'), ctx);
const S = ctx.window.SSearch;
vm.runInNewContext(read('../data.js') + '\nwindow.__d = typeof DATA !== "undefined" ? DATA : window.DATA;', ctx);
const DATA = ctx.window.__d.map((d) => ({ ...d, desc: d.desc || d.body.split('\n').map((x) => x.trim()).find((x) => x && !/^أنت /.test(x)) || '' }));

// [السؤال، عنصر واحد على الأقل من هذي لازم يطلع ضمن أول خمسة]
const cases = [
  ['عميل زعلان', ['reply-complaint', 'cs-calm-chat', 'apology-msg', 'complaint']],
  ['ابي ارد على عميل', ['reply-complaint', 're-reply', 'cs-policy', 'saudi-reply']],
  ['أبي أرد على عميل زعلان', ['reply-complaint', 'cs-calm-chat', 'apology-msg']],
  ['بايثون', ['arabic-normalize-python', 'arabic-digits-to-western-python', 'truncate-words-python']],
  ['cv', ['cv']],
  ['سيرة ذاتية', ['cv']],
  ['فرانكو', ['arabizi-to-arabic', 'dl-arabizi']],
  ['ابي اكتب خطاب رسمي', ['official-letter', 'email-formal', 'formal']],
  ['الخص نص', ['summary', 'shorten', 'research-sum', 'minutes']],
  ['أبي ألخّص هذا النص', ['summary', 'shorten', 'research-sum', 'minutes']],
  ['أبي أكتب خطاب رسمي', ['official-letter', 'email-formal', 'formal']],
  ['ترجم', ['translate', 'tr-translate']],
  ['ابي اعلان لمحل', ['ad', 'fast-offer', 'fast-snap-shop', 'product-description', 'ad-campaign']],
  ['خطة محتوى', ['social-calendar', 'fast-calendar-7']],
  ['اعلان عقار', ['re-ad']],
  ['مراجعة كود', ['review', 'pr-review']],
  ['التاريخ الهجري', ['hijri-date']],
  ['تفقيط', ['tafqit-sar']],
  ['واتساب', ['whatsapp-biz', 'whatsapp-cloud-webhook-javascript']],
  ['ابي اذاكر للاختبار', ['study-plan-pro', 'quiz-maker', 'flashcards']],
  ['مراجعه الكود', ['review']],
  ['ترجمة', ['translate', 'tr-translate']],
];
const bad = [];
for (const [q, want] of cases) {
  const got = S.search(DATA, q).map((d) => d.id);
  if (!got.slice(0, 5).some((id) => want.includes(id))) bad.push(`«${q}» أعطى: ${got.slice(0, 5).join(', ') || 'لا شيء'}`);
}
for (const q of ['ذذذذذ', '<img src=x onerror=alert(1)>', '', '   ']) {
  const n = S.search(DATA, q).length;
  if (n) bad.push(`«${q}» المفروض بدون نتائج، أعطى ${n}`);
}
// «زعلان» لا تنقلب «إعلان»
if (S.search(DATA, 'عميل زعلان').slice(0, 3).some((d) => d.id === 'job-posting')) bad.push('«عميل زعلان» ما زال يطلع إعلان وظيفة');

console.log(`البحث: ${cases.length + 5} حالة · فشل ${bad.length}`);
if (bad.length) { bad.forEach((b) => console.error('  ' + b)); process.exit(1); }
