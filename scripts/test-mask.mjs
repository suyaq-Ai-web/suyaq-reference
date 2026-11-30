// أداة الإخفاء: تغطي الصيغ الشائعة، ولا تلمس الأرقام العادية، وترجع الأصل. ومعها حاسبة الضريبة ورابط واتساب.
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = {};
vm.runInNewContext(fs.readFileSync(new URL('./mask.js', import.meta.url), 'utf8'), ctx);
const { mask, restore } = ctx.SMask;
const live = { TextEncoder, btoa, Intl, Date, encodeURIComponent, BigInt };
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

const v2 = (...a) => { const r = L.vat(...a); return r && [r.net, r.vat, r.total]; };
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

// العملات الأخرى
eq('درهم', L.tafqit('2', 'AED'), 'فقط درهمان لا غير');
eq('دينار وفلوس', L.tafqit('3.005', 'KWD'), 'فقط ثلاثة دنانير وخمسة فلوس لا غير');
eq('ثلاث خانات', L.tafqit('1.500', 'BHD'), 'فقط دينار واحد وخمسمئة فلس لا غير');
eq('بيسة مؤنث', L.tafqit('0.003', 'OMR'), 'فقط ثلاث بيسات لا غير');
eq('جنيه وقرش', L.tafqit('11.25', 'EGP'), 'فقط أحد عشر جنيهاً وخمسة وعشرون قرشاً لا غير');
eq('خارج المدى', L.tafqit('1000000000000', 'KWD'), 'range');
// الآيبان العربي (أمثلة سجل IBAN المنشورة)
for (const x of ['AE070331234567890123456', 'KW81CBKU0000000000001234560101', 'QA58DOHB00001234567890ABCDEFG', 'BH67BMAG00001299123456', 'JO94CBJO0010000000000131000302', 'EG380019000500000000263180002', 'LB62099900000001001901229114', 'TN5910006035183598478831', 'SA0380000000608010167519']) {
  eq('آيبان ' + x.slice(0, 2), L.ibanAny(x).valid, true);
  eq('آيبان خاطئ ' + x.slice(0, 2), L.ibanAny(x.slice(0, -1) + (x.slice(-1) === '1' ? '2' : '1')).valid, false);
}
eq('دولة غير مدعومة', L.ibanAny('GB82WEST12345698765432').valid, false);
// الجوال الخليجي
const ph = (n, c) => { const r = L.phoneAny(n, c); return r && r.value; };
eq('سعودي', ph('0551234567', 'SA'), '+966551234567');
eq('إماراتي', ph('050 123 4567', 'AE'), '+971501234567');
eq('كويتي', ph('51234567', 'KW'), '+96551234567');
eq('قطري', ph('33123456', 'QA'), '+97433123456');
eq('بحريني', ph('36123456', 'BH'), '+97336123456');
eq('عماني', ph('92123456', 'OM'), '+96892123456');
eq('المفتاح يغلب الاختيار', ph('+971 50 123 4567', 'SA'), '+971501234567');
eq('خاطئ', ph('12345678', 'KW'), null);
// ضريبة بنسب أخرى
eq('خمسة بالمئة', v2('100', 'add', 5, 2), ['100.00', '5.00', '105.00']);
eq('بحريني شامل', v2('110', 'incl', 10, 3), ['100.000', '10.000', '110.000']);
eq('نسبة خاطئة', v2('100', 'add', NaN, 2), null);

// رابط واتساب
eq('محلي', L.waLink('0551234567', ''), 'https://wa.me/966551234567');
eq('عربي مع رسالة', L.waLink('٠٥٥ ١٢٣ ٤٥٦٧', 'هلا'), 'https://wa.me/966551234567?text=' + encodeURIComponent('هلا'));
eq('دولي', L.waLink('+971 50 123 4567', ''), 'https://wa.me/971501234567');
eq('ناقص', L.waLink('12345', ''), null);

console.log(`إخفاء البيانات والضريبة وواتساب: فشل ${bad.length}`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
