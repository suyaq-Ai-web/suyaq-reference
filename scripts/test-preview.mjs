// «ورّني الشكل»: كل مجال يطلع صفحة سليمة بلا سكربتات، ومحتوى النموذج لا يحقن وسوماً.
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = {};
vm.runInNewContext(fs.readFileSync(new URL('./preview.js', import.meta.url), 'utf8'), ctx);
const P = ctx.SPreview;
const arch = {};
vm.runInNewContext(fs.readFileSync(new URL('./architect.js', import.meta.url), 'utf8'), arch);
const src = fs.readFileSync(new URL('../functions/api/design.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const readJson = new Function(src.slice(src.indexOf('export function readJson'), src.indexOf('async function allow')).replace('export ', '') + '\nreturn readJson;')();

const bad = [];
const evil = { name: '<script>alert(1)</script>', headline: '"><img src=x onerror=alert(1)>', sub: 'x', cta: 'y', items: [{ t: '<b>', d: '</style>', price: '12<script>' }, { t: 'ب', d: '', price: 5 }, { nope: 1 }] };
let n = 0;
for (const kind of Object.keys(arch.SArch.KINDS)) {
  if (!P.KINDS.includes(kind)) bad.push('مجال بلا قالب: ' + kind);
  for (const type of ['web', 'app']) {
    for (const content of [P.defaults(kind), P.merge(kind, evil), P.merge(kind, null), P.merge(kind, { items: 'x', name: 5 })]) {
      const out = P.html(kind, type, content, 'blue');
      n++;
      if (/<script|<img|onerror=[^&]*>|<\/style>[\s\S]*<\/style>|undefined|\[object/.test(out)) bad.push('ناتج غير سليم: ' + kind + type);
      if (!out.includes('dir="rtl"') || !out.includes('</html>')) bad.push('صفحة ناقصة: ' + kind);
    }
  }
}
if (readJson('إليك:\n{"name":"أ"}\nتمام').name !== 'أ') bad.push('readJson');
if (readJson({ name: 'ب' }).name !== 'ب') bad.push('readJson كائن');
for (const x of ['', 'لا يوجد', '{bad', '[1]']) if (readJson(x) !== null) bad.push('readJson قبل: ' + x);
console.log(`معاينة الشكل: ${n} صفحة · فشل ${bad.length}`);
if (bad.length) { console.error([...new Set(bad)].slice(0, 8).join('\n')); process.exit(1); }
