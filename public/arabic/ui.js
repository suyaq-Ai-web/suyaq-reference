// واجهة أدوات النص في سِياق. الكود نفسه من حزمة suyaq-arabic (صنعها خليل الشمردل).
// كل المعالجة في المتصفح، وما يطلع النص من جهازك.
import { fixKeyboard, francoToArabic, fixPdfText, fixPunctuation, smsCount } from './index.js';

const box = document.querySelector('[data-ar]');
if (box) {
  const tool = box.getAttribute('data-ar');
  const $ = (s) => box.querySelector(s);
  const inp = $('#in'), out = $('#out'), msg = $('#msg');
  let timer;
  const say = (t) => { msg.textContent = t; clearTimeout(timer); timer = setTimeout(() => { msg.textContent = ''; }, 2000); };
  const pick = (name) => { const r = box.querySelector(`input[name="${name}"]:checked`); return r ? r.value : ''; };

  const RUN = {
    keyboard: (s) => fixKeyboard(s, { to: pick('to') || 'auto' }),
    franco: (s) => francoToArabic(s),
    pdf: (s) => fixPdfText(s, { reverse: pick('rev') === 'on' ? true : pick('rev') === 'off' ? false : 'auto', unify: $('#unify') ? $('#unify').checked : true }),
    punctuation: (s) => fixPunctuation(s, { quotes: $('#quotes') ? $('#quotes').checked : true }),
  };

  const n = (v) => v.toLocaleString('ar-SA');
  function sms() {
    const r = smsCount(inp.value);
    $('#e').textContent = r.encoding === 'UCS-2' ? 'عربي (UCS-2)' : 'لاتيني (GSM-7)';
    $('#u').textContent = n(r.units);
    $('#p').textContent = n(r.parts);
    $('#r').textContent = n(r.remaining);
    $('#pp').textContent = `${n(r.perPart)} حرف لكل رسالة`;
    const price = parseFloat(String($('#price').value).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace('٫', '.'));
    const people = Math.max(1, parseInt(String($('#people').value).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)), 10) || 1);
    $('#cost').textContent = price > 0 && r.parts ? `التكلفة: ${n(Math.round(r.parts * people * price * 100) / 100)} ريال (${n(r.parts * people)} رسالة)` : '';
    const latin = r.nonGsm.filter((c) => !/[؀-ۿ]/.test(c) && c.trim());
    $('#why').textContent = r.encoding === 'UCS-2' && latin.length && !/[؀-ۿ]/.test(inp.value)
      ? `هذي الرموز حوّلت رسالتك إلى 70 حرف: ${latin.slice(0, 8).join(' ')}` : '';
  }

  function run() {
    if (tool === 'sms') return sms();
    out.value = inp.value ? RUN[tool](inp.value) : '';
  }
  box.addEventListener('input', run);
  box.addEventListener('change', run);

  const copy = $('#copy');
  if (copy) copy.addEventListener('click', () => {
    if (!out.value) { say('لا يوجد ناتج بعد'); return; }
    const fallback = () => { out.focus(); out.select(); say('حدّد النص وانسخه'); };
    if (navigator.clipboard) navigator.clipboard.writeText(out.value).then(() => say('تم النسخ'), fallback); else fallback();
  });
  const clear = $('#clear');
  if (clear) clear.addEventListener('click', () => { inp.value = ''; run(); inp.focus(); });
  box.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => { inp.value = b.getAttribute('data-ex'); run(); }));
  run();
}
