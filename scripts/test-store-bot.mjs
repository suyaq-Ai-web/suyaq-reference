// يتأكد من إخفاء البيانات، وقراءة رقم الطلب، وبناء الرسائل. بدون اتصال.
import { hide, findOrder, buildMessages } from './store-bot.mjs';

const bad = [];
const eq = (n, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) bad.push(`${n}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); };
eq('جوال', hide('جوالي ٠٥٥١٢٣٤٥٦٧'), 'جوالي [جوال]');
eq('دولي', hide('+966 55 123 4567'), '[جوال]');
eq('آيبان وإيميل', hide('SA03 8000 0000 6080 1016 7519 و a@b.com'), '[آيبان] و [إيميل]');
eq('طلب موجود', findOrder('وين طلبي رقم 1001؟')?.status, 'مع المندوب');
eq('طلب بالعربي', findOrder('طلب ١٠٠٢ متى يوصل')?.number, '1002');
eq('طلب غير موجود', findOrder('رقم الطلب 9999')?.status, 'غير موجود');
eq('بدون رقم', findOrder('كم سعر التوصيل؟'), null);
const m = buildMessages('طلبي 1001 وجوالي 0551234567');
eq('لا يتسرب الجوال', JSON.stringify(m).includes('0551234567'), false);
eq('حالة الطلب في التعليمات', m[0].content.includes('مع المندوب'), true);
console.log(`بوت المتجر: فشل ${bad.length}`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
