// عدّة الإطلاق: ملف ZIP سليم، وPNG بالمقاس وقناة الشفافية الصحيحة، ومقاسات المتاجر، وصفحة الخصوصية تقول ما اختاره المطور فقط.
import fs from 'node:fs';
import vm from 'node:vm';
import zlib from 'node:zlib';

const ctx = { TextEncoder, CompressionStream, Blob, Response, Uint8Array, Uint32Array, DataView, Date, Promise, JSON };
for (const f of ['kit', 'icon', 'shots', 'privacy']) vm.runInNewContext(fs.readFileSync(new URL(`../public/launch/${f}.js`, import.meta.url), 'utf8'), ctx);
const { SKit: K, SIcon: I, SShots: S, SPrivacy: P } = ctx;
const bad = [];
let n = 0;
const ok = (name, cond) => { n++; if (!cond) bad.push(name); };
const eq = (name, a, b) => ok(`${name}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`, JSON.stringify(a) === JSON.stringify(b));

// CRC32 يطابق Node
const sample = new TextEncoder().encode('سِياق Suyaq 123');
eq('crc32', K.crc32(sample), zlib.crc32(sample));

// ZIP: نقرأه من الدليل المركزي ونطابق المحتوى
const files = [{ name: 'a.txt', data: 'مرحبا' }, { name: 'مجلد/b.bin', data: new Uint8Array([0, 1, 2, 255]) }];
const z = Buffer.from(K.zip(files));
const end = z.length - 22;
eq('نهاية ZIP', z.readUInt32LE(end), 0x06054b50);
eq('عدد الملفات', z.readUInt16LE(end + 10), 2);
let at = z.readUInt32LE(end + 16);
for (const f of files) {
  eq('سجل مركزي', z.readUInt32LE(at), 0x02014b50);
  const len = z.readUInt32LE(at + 24), nl = z.readUInt16LE(at + 28), off = z.readUInt32LE(at + 42);
  eq('الاسم', z.subarray(at + 46, at + 46 + nl).toString('utf8'), f.name);
  const start = off + 30 + z.readUInt16LE(off + 26);
  eq('المحتوى', [...z.subarray(start, start + len)], [...(typeof f.data === 'string' ? Buffer.from(f.data) : f.data)]);
  eq('البصمة', z.readUInt32LE(at + 16), zlib.crc32(z.subarray(start, start + len)));
  at += 46 + nl;
}

// PNG: نفك الضغط ونعكس المرشح
const W = 5, H = 3, rgba = new Uint8Array(W * H * 4).map((_, i) => (i * 37) % 256);
for (const alpha of [false, true]) {
  const p = Buffer.from(await K.png(rgba, W, H, alpha));
  eq('توقيع PNG', [...p.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  eq('المقاس', [p.readUInt32BE(16), p.readUInt32BE(20)], [W, H]);
  eq('نوع اللون', p[25], alpha ? 6 : 2);
  let i = 8, idat = null;
  while (i < p.length) {
    const len = p.readUInt32BE(i), type = p.subarray(i + 4, i + 8).toString();
    eq('بصمة ' + type, p.readUInt32BE(i + 8 + len), zlib.crc32(p.subarray(i + 4, i + 8 + len)));
    if (type === 'IDAT') idat = p.subarray(i + 8, i + 8 + len);
    i += 12 + len;
  }
  const raw = zlib.inflateSync(idat), bpp = alpha ? 4 : 3, out = [];
  for (let y = 0; y < H; y++) {
    const row = raw.subarray(y * (W * bpp + 1) + 1, (y + 1) * (W * bpp + 1)), line = [];
    for (let x = 0; x < W * bpp; x++) line.push((row[x] + (x >= bpp ? line[x - bpp] : 0)) & 255);
    out.push(...line);
  }
  eq('البكسلات', out, [...rgba].filter((_, k) => alpha || k % 4 !== 3));
}

// الأيقونات: مقاسات المتاجر
const by = Object.fromEntries(I.LIST.map((x) => [x[0].split('/').pop(), x]));
eq('أيقونة آبل بدون شفافية', [by['AppStore-1024.png'][1], by['AppStore-1024.png'][2]], [1024, false]);
eq('أيقونة قوقل', [by['play-icon-512.png'][1], by['play-icon-512.png'][2]], [512, true]);
eq('أندرويد', I.LIST.filter((x) => x[0].includes('mipmap')).map((x) => x[1]), [48, 72, 96, 144, 192]);
ok('Contents.json', JSON.parse(I.CONTENTS).images[0].size === '1024x1024');

// صور المتجر
eq('آيفون', S.sizeFor('iphone', false), [1206, 2622]);
eq('آيفون عرضي', S.sizeFor('iphone', true), [2622, 1206]);
eq('آيباد', S.sizeFor('ipad', false), [2064, 2752]);
for (const k of ['play']) {
  const [w, h] = S.sizeFor(k, false);
  ok('قوقل بين 320 و3840 ونسبته مقبولة', Math.min(w, h) >= 320 && Math.max(w, h) <= 3840 && Math.max(w, h) / Math.min(w, h) <= 2.3);
}
eq('الغلاف', [S.FEATURE.w, S.FEATURE.h], [1024, 500]);
eq('لف النص', S.wrap((s) => s.length, 'واحد اثنين ثلاثة أربعة خمسة', 11, 2), ['واحد اثنين', 'ثلاثة أربعة…']);

ok('لقطة جوال لمقاس آيباد تُنبّه', S.mismatch(1206, 2622, 'ipad') && !S.mismatch(2064, 2752, 'ipad'));
ok('لقطة آيباد لمقاس آيفون تُنبّه', S.mismatch(2064, 2752, 'iphone') && !S.mismatch(1179, 2556, 'iphonebig') && !S.mismatch(2064, 2752, 'play'));

// الخصوصية
const base = { app: 'تطبيقي', appEn: 'My App', owner: 'مطور', email: 'a@b.co', date: '2026-12-01', data: {}, storage: 'device' };
const none = P.page(base);
ok('بدون جمع', none.includes('لا يجمع التطبيق أي بيانات شخصية') && none.includes('does not collect any personal data'));
ok('بدون خدمات خارجية', !/AdMob|Firebase|خدمات الطرف الثالث/.test(none));
ok('لا سكربتات', !/<script/i.test(none));
const full = P.page({ ...base, data: { location: 'لعرض الأقرب <لك>' }, admob: 'nonpersonalized', analytics: true });
ok('يذكر الموقع والسبب', full.includes('الموقع الجغرافي') && full.includes('لعرض الأقرب &lt;لك&gt;'));
ok('لا يقول لا نجمع', !full.includes('لا يجمع التطبيق أي بيانات'));
ok('الإعلانات', full.includes('Google AdMob') && full.includes('نطلب إعلانات غير مخصصة') && !full.includes('قد تكون الإعلانات مخصصة'));
ok('ما لم يُختر لا يظهر', !full.includes('الميكروفون') && !full.includes('Crashlytics'));
ok('الإعلانات وحدها جمع', !P.page({ ...base, admob: 'personalized' }).includes('لا يجمع التطبيق أي بيانات'));
ok('تنقية الاسم', !P.page({ ...base, app: '<img src=x onerror=1>' }).includes('<img'));
ok('تنبيه الأطفال', P.warnings({ ...base, kids: true, admob: 'personalized' }).some((w) => w.includes('للأطفال')));
ok('تنبيه البريد', P.warnings({ ...base, email: 'x' }).some((w) => w.includes('بريد')));

console.log(`عدّة الإطلاق: ${n} فحص · فشل ${bad.length}`);
if (bad.length) { bad.forEach((b) => console.error('  ' + b)); process.exit(1); }
