// حاسبة رسائل SMS: من سِياق، صنعها خليل الشمردل.
// الرسالة اللي فيها حرف عربي (أو أي حرف خارج GSM-7) تنرسل بترميز UCS-2:
// 70 حرف للرسالة الوحدة، و67 لكل جزء إذا طالت. اللاتيني العادي 160 و153.

const GSM =
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?' +
  '¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà';
const GSM_EXT = '^{}\\[~]|€\f';
const GSM_SET = new Set(GSM), EXT_SET = new Set(GSM_EXT);

/**
 * يحسب كم رسالة ياخذ النص.
 * @param {string} text
 * @returns {{encoding: 'GSM-7'|'UCS-2', units: number, parts: number, perPart: number,
 *   remaining: number, nonGsm: string[]}}
 *   units: عدد الوحدات المحسوبة (الإيموجي = 2 في UCS-2، و^{}[]~|€ = 2 في GSM-7).
 */
export function smsCount(text) {
  const s = String(text ?? '');
  const chars = Array.from(s);
  const nonGsm = [...new Set(chars.filter((c) => !GSM_SET.has(c) && !EXT_SET.has(c)))];
  const gsm = nonGsm.length === 0;
  const sizes = chars.map((c) => (gsm ? (EXT_SET.has(c) ? 2 : 1) : c.length));
  const units = sizes.reduce((a, b) => a + b, 0);
  const single = gsm ? 160 : 70, multi = gsm ? 153 : 67;
  if (units === 0) return { encoding: gsm ? 'GSM-7' : 'UCS-2', units, parts: 0, perPart: single, remaining: single, nonGsm };
  if (units <= single) {
    return { encoding: gsm ? 'GSM-7' : 'UCS-2', units, parts: 1, perPart: single, remaining: single - units, nonGsm };
  }
  // نعبّي الأجزاء حرف حرف: الحرف اللي ياخذ وحدتين ما ينقسم بين جزأين.
  let parts = 1, used = 0;
  for (const n of sizes) {
    if (used + n > multi) { parts++; used = 0; }
    used += n;
  }
  return { encoding: gsm ? 'GSM-7' : 'UCS-2', units, parts, perPart: multi, remaining: multi - used, nonGsm };
}
