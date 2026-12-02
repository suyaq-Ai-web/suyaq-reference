// أدوات النص في public/arabic (منسوخة من حزمة suyaq-arabic): الكيبورد، الفرانكو، PDF، الترقيم، SMS.
import { fixKeyboard, francoToArabic, fixPdfText, fixPunctuation, smsCount } from '../public/arabic/index.js';

const bad = [];
let n = 0;
const eq = (name, a, b) => { n++; if (a !== b) bad.push(`${name}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); };

eq('كيبورد عربي', fixKeyboard('hgsghl ugd;l'), 'السلام عليكم');
eq('كيبورد إنجليزي', fixKeyboard('اثممخ صخقمي'), 'hello world');
eq('كيبورد كبير', fixKeyboard('HGSGHL'), 'السلام');
eq('فرانكو', francoToArabic('7abibi 3ala rasi'), 'حبيبي على راسي');
eq('فرانكو ال', francoToArabic('el bait'), 'البيت');
eq('PDF مقطّع', fixPdfText('ﺍﻟﺴﻼﻡ ﻋﻠﻴﻜﻢ'), 'السلام عليكم');
eq('PDF مقلوب', fixPdfText('ﺽﺎﻳﺮﻟﺍ ﻲﻓ 2024 ﻡﺎﻋ'), 'عام 2024 في الرياض');
eq('PDF مسافات', fixPdfText('ا ل س ل ا م  ع ل ي ك م  ي ا  ص د ي ق ي'), 'السلام عليكم يا صديقي');
eq('ترقيم', fixPunctuation('مرحبا , كيف حالك ?'), 'مرحبا، كيف حالك؟');
eq('ترقيم أرقام', fixPunctuation('السعر 1,500 ريال'), 'السعر 1,500 ريال');
eq('SMS عربي 70', smsCount('س'.repeat(70)).parts, 1);
eq('SMS عربي 71', smsCount('س'.repeat(71)).parts, 2);
eq('PDF توحيد', fixPdfText('کتاب کبیر'), 'كتاب كبير');
eq('SMS لاتيني', smsCount('a'.repeat(160)).parts, 1);

if (bad.length) { console.error('فشل:\n' + bad.join('\n')); process.exit(1); }
console.log(`أدوات النص: ${n} فحص ناجح`);
