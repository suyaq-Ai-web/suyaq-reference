// مُصلح نصوص PDF: من سِياق، صنعها خليل الشمردل.
// النص العربي المنسوخ من PDF يطلع غالباً بحروف مقطّعة (أشكال العرض مثل ﺍﻟﺴﻼﻡ)
// أو مقلوب الاتجاه (ﻡﻼﺴﻟﺍ). هنا نرجعه نصاً عادياً بترتيبه الصحيح.

// مجموعات أشكال العرض (ب): [البداية، عدد الأشكال]. الترتيب داخل كل مجموعة: منفصل، نهائي، أول، وسط.
const GROUPS = [
  [0xFE80, 1], [0xFE81, 2], [0xFE83, 2], [0xFE85, 2], [0xFE87, 2], [0xFE89, 4], [0xFE8D, 2],
  [0xFE8F, 4], [0xFE93, 2], [0xFE95, 4], [0xFE99, 4], [0xFE9D, 4], [0xFEA1, 4], [0xFEA5, 4],
  [0xFEA9, 2], [0xFEAB, 2], [0xFEAD, 2], [0xFEAF, 2], [0xFEB1, 4], [0xFEB5, 4], [0xFEB9, 4],
  [0xFEBD, 4], [0xFEC1, 4], [0xFEC5, 4], [0xFEC9, 4], [0xFECD, 4], [0xFED1, 4], [0xFED5, 4],
  [0xFED9, 4], [0xFEDD, 4], [0xFEE1, 4], [0xFEE5, 4], [0xFEE9, 4], [0xFEED, 2], [0xFEEF, 2],
  [0xFEF1, 4], [0xFEF5, 2], [0xFEF7, 2], [0xFEF9, 2], [0xFEFB, 2]
];
const FORMS = ['iso', 'fin', 'ini', 'med'];

function formOf(ch) {
  const cp = ch.codePointAt(0);
  for (const [start, n] of GROUPS) if (cp >= start && cp < start + n) return FORMS[cp - start];
  return null;
}

const PRESENTATION = /[ﭐ-﷿ﹰ-ﻼ]/;
const PRESENTATION_G = /[ﭐ-﷿ﹰ-ﻼ]/g;
const CONTROLS = /[​-‏‪-‮⁦-⁩﻿]/g;

// كلمات شائعة: لو كثرت مقلوبة («يف» بدل «في») فالنص مقلوب.
const COMMON = ['في', 'من', 'على', 'إلى', 'الى', 'عن', 'التي', 'الذي', 'هذا', 'هذه', 'مع', 'كان', 'أن', 'ان'];
const flip = (s) => Array.from(s).reverse().join('');
const COMMON_REV = new Set(COMMON.map(flip));
const COMMON_SET = new Set(COMMON);

/**
 * يحكم إذا النص مقلوب الاتجاه: يعتمد على أشكال الحروف لو موجودة،
 * وإلا على الكلمات الشائعة و«ال» التعريف.
 * @returns {boolean}
 */
export function isReversed(text) {
  const s = String(text);
  let normal = 0, reversed = 0;
  for (const w of s.match(/[ﹰ-ﻼ]{2,}/g) || []) {
    const chars = Array.from(w);
    const a = formOf(chars[0]), b = formOf(chars[chars.length - 1]);
    if (a === 'ini') normal++; else if (a === 'fin' || a === 'med') reversed++;
    if (b === 'fin') normal++; else if (b === 'ini' || b === 'med') reversed++;
  }
  if (normal + reversed >= 2) return reversed > normal;
  // بدون أشكال عرض: نحسب الكلمات الشائعة و«ال» في أول الكلمة مقابل «لا» في آخرها.
  for (const w of s.normalize('NFKC').match(/[ء-ي]+/g) || []) {
    if (COMMON_SET.has(w)) normal += 2; else if (COMMON_REV.has(w)) reversed += 2;
    if (w.length >= 4 && w.startsWith('ال')) normal++;
    if (w.length >= 4 && w.endsWith('لا')) reversed++;
  }
  return reversed > normal;
}

// ی ک ہ ے ھ ۀ ← ي ك ه ي ه ة
const UNIFY = { 'ی': 'ي', 'ک': 'ك', 'ہ': 'ه', 'ے': 'ي', 'ھ': 'ه', 'ۀ': 'ة' };

const MIRROR = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '«': '»', '»': '«' };

// يقلب السطر كاملاً، ثم يرجع الأرقام والكلمات اللاتينية لترتيبها لأنها تُكتب من اليسار.
function reverseLine(line) {
  const chars = Array.from(line).reverse().map((c) => MIRROR[c] ?? c);
  return chars.join('').replace(/[A-Za-z0-9٠-٩]+(?:[.,:/\-][A-Za-z0-9٠-٩]+)*/g, flip);
}

/**
 * يصلح نصاً عربياً منسوخاً من PDF.
 * @param {string} text
 * @param {{reverse?: boolean|'auto', unify?: boolean}} [options] reverse: 'auto' (الافتراضي) يكتشف القلب بنفسه. unify: يوحّد الحروف الفارسية (ی ک) إلى العربية (الافتراضي نعم).
 * @returns {string}
 */
export function fixPdfText(text, options = {}) {
  let s = String(text ?? '').replace(CONTROLS, '');
  const rev = options.reverse === undefined || options.reverse === 'auto' ? isReversed(s) : !!options.reverse;
  // القلب قبل فك الأشكال، حتى تبقى «ﻻ» حرفاً واحداً وما تنقلب إلى «ال».
  if (rev) s = s.split('\n').map(reverseLine).join('\n');
  if (PRESENTATION.test(s)) s = s.replace(PRESENTATION_G, (c) => c.normalize('NFKC'));
  // حروف فارسية وأوردية تطلع من الأنظمة القديمة والتعرف الضوئي وتشبه العربي لكنها تخرب البحث.
  if (options.unify !== false) s = s.replace(/[یکہےھۀ]/g, (c) => UNIFY[c]);
  // بعض البرامج تحط مسافة بين كل حرف: نشيلها لو أغلب الكلمات حرف واحد.
  return s.split('\n').map(joinSpaced).join('\n');
}

function joinSpaced(line) {
  const tokens = line.trim().split(/ +/);
  const single = tokens.filter((t) => /^[ء-ي]$/.test(t)).length;
  if (tokens.length < 6 || single / tokens.length < 0.7) return line;
  // المسافات المزدوجة كانت هي الفواصل الحقيقية بين الكلمات.
  return line.split(/ {2,}/).map((w) => w.replace(/ /g, '')).join(' ');
}
