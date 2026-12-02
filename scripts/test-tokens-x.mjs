// حاسبة التوكنز: المُحسّن (public/tokens-x.js) وتقسيم التوكنز للتلوين، مع مُرمِّز وهمي يقسم بالبايت.
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = { TextEncoder, TextDecoder };
vm.runInNewContext(fs.readFileSync(new URL('../public/tokens-x.js', import.meta.url), 'utf8'), ctx);
const X = ctx.SuyaqTokX;
const bad = [];
let n = 0;
const eq = (name, a, b) => { n++; if (a !== b) bad.push(`${name}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); };

eq('التشكيل', X.optimize('أُرِيدُ أَنْ أَعْرِفَ'), 'أريد أن أعرف');
eq('التطويل', X.optimize('جمـــيل'), 'جميل');
eq('المسافات', X.optimize('  مرحبا    يا\n\n\n\nصديقي ‏ '), 'مرحبا يا\n\nصديقي');
eq('التكرار', X.optimize('وش هذا؟؟؟؟ ههههههه'), 'وش هذا؟ هه');
eq('الأرقام مطفأة افتراضياً بالخيارات', X.optimize('١٢٣', { digits: false }), '١٢٣');
eq('الأرقام', X.optimize('١٬٢٥٠٫٥٠', { digits: true }), '1,250.50');
eq('خيار واحد', X.optimize('أَهْلاً   يا', { tashkeel: true }), 'أهلا   يا');
eq('نص فاضي', X.optimize(''), '');

// مُرمِّز وهمي: كل 3 بايت توكن، فيقسم الحروف العربية (بايتين) في النص.
const enc = new TextEncoder(), dec = new TextDecoder();
const fake = {
  encode: (s) => { const b = enc.encode(s), ids = []; for (let i = 0; i < b.length; i += 3) ids.push(b.slice(i, i + 3)); return ids; },
  decode: (ids) => dec.decode(new Uint8Array(ids.flatMap((x) => [...x]))),
};
const text = 'سلام AI';
const r = X.pieces(fake, text);
eq('القطع ترجع النص كامل', r.parts.map((p) => p.t).join(''), text);
eq('ولا قطعة فيها حرف مكسور', r.parts.some((p) => p.t.includes('�')), false);
eq('الحد الأعلى', X.pieces(fake, 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي', 3).cut, true);

if (bad.length) { console.error('فشل:\n' + bad.join('\n')); process.exit(1); }
console.log(`حاسبة التوكنز: ${n} فحص ناجح`);
