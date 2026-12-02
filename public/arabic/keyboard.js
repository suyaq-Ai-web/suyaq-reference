// مصحّح الكيبورد: من سِياق، صنعها خليل الشمردل.
// يصلح النص المكتوب بلغة لوحة المفاتيح الغلط (لوحة ويندوز العربية القياسية).

const LOWER = {
  '`': 'ذ', q: 'ض', w: 'ص', e: 'ث', r: 'ق', t: 'ف', y: 'غ', u: 'ع', i: 'ه', o: 'خ', p: 'ح',
  '[': 'ج', ']': 'د', a: 'ش', s: 'س', d: 'ي', f: 'ب', g: 'ل', h: 'ا', j: 'ت', k: 'ن', l: 'م',
  ';': 'ك', "'": 'ط', z: 'ئ', x: 'ء', c: 'ؤ', v: 'ر', b: 'لا', n: 'ى', m: 'ة', ',': 'و',
  '.': 'ز', '/': 'ظ'
};
const UPPER = {
  '~': 'ّ', Q: 'َ', W: 'ً', E: 'ُ', R: 'ٌ', T: 'لإ', Y: 'إ', U: '‘', I: '÷', O: '×', P: '؛',
  '{': '<', '}': '>', A: 'ِ', S: 'ٍ', D: ']', F: '[', G: 'لأ', H: 'أ', J: 'ـ', K: '،', L: '/',
  Z: '~', X: 'ْ', C: '}', V: '{', B: 'لآ', N: 'آ', M: '’', '<': ',', '>': '.', '?': '؟'
};

const EN_TO_AR = { ...LOWER, ...UPPER };
// العكس: الحرف العربي إلى المفتاح. «لا» ونحوها تقرأ كمفتاح واحد قبل الحروف المفردة.
const AR_TO_EN = {};
// الرموز اللاتينية مثل . , [ تبقى كما هي، لأن من يكتب بالعربي يكتبها مباشرة.
for (const [k, v] of Object.entries(EN_TO_AR)) {
  if (/^[؀-ۿ‘’÷×]+$/.test(v) && !(v in AR_TO_EN)) AR_TO_EN[v] = k;
}
// أشكال لام ألف المركّبة (حرف واحد) ترجع لمفاتيحها أيضاً.
Object.assign(AR_TO_EN, { 'ﻻ': 'b', 'ﻷ': 'G', 'ﻹ': 'T', 'ﻵ': 'B' });
const MULTI = ['لإ', 'لأ', 'لآ', 'لا'];

const LATIN = /[A-Za-z]/g;
const ARABIC = /[؀-ۿﭐ-﷿ﹰ-ﻼ]/g;

function count(s, re) { return (s.match(re) || []).length; }

/** يحدد اتجاه التصحيح من غالب الحروف: 'ar' تعني حوّل إلى عربي. */
export function detectKeyboard(text) {
  const s = String(text);
  const latin = count(s, LATIN), arabic = count(s, ARABIC);
  if (!latin && !arabic) return null;
  return latin >= arabic ? 'ar' : 'en';
}

function toArabic(s) {
  // لو كل الحروف كبيرة فالغالب أن زر الأحرف الكبيرة شغال بالغلط.
  const letters = s.match(LATIN) || [];
  if (letters.length > 1 && letters.every((c) => c === c.toUpperCase())) s = s.toLowerCase();
  let out = '';
  for (const ch of s) out += EN_TO_AR[ch] ?? ch;
  return out;
}

function toEnglish(s) {
  let out = '';
  for (let i = 0; i < s.length; ) {
    const two = s.slice(i, i + 2);
    if (MULTI.includes(two)) { out += AR_TO_EN[two]; i += 2; continue; }
    const ch = s[i];
    out += AR_TO_EN[ch] ?? ch;
    i += 1;
  }
  return out;
}

/**
 * يصلح نصاً كُتب وأنت ناسي تغيّر لغة الكيبورد.
 * @param {string} text
 * @param {{to?: 'ar'|'en'|'auto'}} [options] الافتراضي auto: يحدد من غالب الحروف.
 */
export function fixKeyboard(text, options = {}) {
  const s = String(text ?? '');
  const to = !options.to || options.to === 'auto' ? detectKeyboard(s) : options.to;
  if (to === 'ar') return toArabic(s);
  if (to === 'en') return toEnglish(s);
  return s;
}
