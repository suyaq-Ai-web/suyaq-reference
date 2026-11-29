// أداة الإخفاء: تغطي الصيغ الشائعة، ولا تلمس الأرقام العادية، وترجع الأصل. ومعها حاسبة الضريبة ورابط واتساب.
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = {};
vm.runInNewContext(fs.readFileSync(new URL('./mask.js', import.meta.url), 'utf8'), ctx);
const { mask, restore } = ctx.SMask;
const live = { TextEncoder, btoa, Intl, Date, encodeURIComponent };
vm.runInNewContext(fs.readFileSync(new URL('./live-tools.js', import.meta.url), 'utf8'), live);
const L = live.SLive;

const hide = [
  ['جوالي 0551234567 كلمني', '0551234567', 'جوال'],
  ['جوالي ٠٥٥١٢٣٤٥٦٧.', '٠٥٥١٢٣٤٥٦٧', 'جوال'],
  ['اتصل +966 55 123 4567 اليوم', '+966 55 123 4567', 'جوال'],
  ['00966551234567', '00966551234567', 'جوال'],
  ['055-123-4567', '055-123-4567', 'جوال'],
  ['هويتي 1000000008 وإقامة أخوي 2000000006', '1000000008', 'هوية'],
  ['الآيبان SA03 8000 0000 6080 1016 7519 حقي', 'SA03 8000 0000 6080 1016 7519', 'آيبان'],
  ['SA0380000000608010167519', 'SA0380000000608010167519', 'آيبان'],
  ['راسلني على ahmad.k+x@example.com.sa', 'ahmad.k+x@example.com.sa', 'إيميل'],
  ['البطاقة 4111 1111 1111 1111 تنتهي', '4111 1111 1111 1111', 'بطاقة'],
];
const keep = ['السعر 1250 ريال', 'طلب رقم 123456', 'تاريخ 2026-11-29', 'المبلغ 15000000', 'رقم الشحنة AB1234567890XY', 'عدد 4111111111111112', ''];

const bad = [];
const eq = (name, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) bad.push(`${name}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); };
for (const [text, secret, type] of hide) {
  const r = mask(text);
  if (r.text.includes(secret) || !r.map.some((m) => m.type === type)) bad.push(`لم يُخفَ: ${text} -> ${r.text}`);
  eq('لم يرجع الأصل', restore(r.text, r.map), text);
}
for (const text of keep) eq('أُخفي خطأً', mask(text).text, text);
eq('الترقيم', mask('0551234567 ثم 0551234567 ثم 0559999999').text, '[جوال1] ثم [جوال1] ثم [جوال2]');

// الضريبة 15٪
const v = (a, m) => { const r = L.vat(a, m); return r && [r.net, r.vat, r.total]; };
eq('إضافة', v('100', 'add'), ['100.00', '15.00', '115.00']);
eq('استخراج', v('115', 'incl'), ['100.00', '15.00', '115.00']);
eq('عربي', v('١٬٠٠٠', 'add'), ['1000.00', '150.00', '1150.00']);
eq('تقريب', v('0.10', 'add'), ['0.10', '0.02', '0.12']);
eq('استخراج بكسور', v('100', 'incl'), ['86.96', '13.04', '100.00']);
eq('غير رقم', v('abc', 'add'), null);
for (let h = 1; h < 20000; h++) {
  const r = L.vat((h / 100).toFixed(2), 'incl');
  if (Math.round(r.net * 100) + Math.round(r.vat * 100) !== h) { bad.push('مجموع لا يطابق ' + h); break; }
}

// رابط واتساب
eq('محلي', L.waLink('0551234567', ''), 'https://wa.me/966551234567');
eq('عربي مع رسالة', L.waLink('٠٥٥ ١٢٣ ٤٥٦٧', 'هلا'), 'https://wa.me/966551234567?text=' + encodeURIComponent('هلا'));
eq('دولي', L.waLink('+971 50 123 4567', ''), 'https://wa.me/971501234567');
eq('ناقص', L.waLink('12345', ''), null);

console.log(`إخفاء البيانات والضريبة وواتساب: فشل ${bad.length}`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
