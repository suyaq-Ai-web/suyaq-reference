// فرانكو إلى عربي: من سِياق، صنعها خليل الشمردل.
// يحوّل الكتابة بالحروف اللاتينية والأرقام (عربيزي) إلى حروف عربية.
// يعتمد على قاموس للكلمات الشائعة ثم قواعد حرف بحرف، فالناتج تقريبي للكلمات غير المعروفة.

const WORDS = {
  ana: 'انا', '2na': 'أنا', enta: 'انت', enti: 'انتي', inta: 'انت', inti: 'انتي', ent: 'انت', int: 'انت',
  howa: 'هو', hwa: 'هو', heya: 'هي', hya: 'هي', e7na: 'احنا', i7na: 'احنا', '7na': 'حنا', antum: 'انتم', entom: 'انتم',
  hum: 'هم', homa: 'هما',
  salam: 'سلام', assalamu: 'السلام', alaikum: 'عليكم', alaykum: 'عليكم', '3alaikum': 'عليكم', '3alaykum': 'عليكم',
  marhaba: 'مرحبا', mar7aba: 'مرحبا', hala: 'هلا', ahlan: 'اهلا', ahla: 'اهلا', sahlan: 'سهلا', hla: 'هلا',
  shukran: 'شكرا', shokran: 'شكرا', mashkoor: 'مشكور', meshkoor: 'مشكور', '3afwan': 'عفوا', afwan: 'عفوا',
  wallah: 'والله', walla: 'والله', wallahi: 'والله', allah: 'الله', alla: 'الله',
  inshallah: 'ان شاء الله', 'in sha allah': 'ان شاء الله', insha2allah: 'ان شاء الله', enshallah: 'ان شاء الله',
  mashallah: 'ما شاء الله', masha2allah: 'ما شاء الله', alhamdulillah: 'الحمدلله', al7amdulillah: 'الحمدلله',
  el7amdulillah: 'الحمدلله', alhamdellah: 'الحمدلله', el7mdllah: 'الحمدلله', subhanallah: 'سبحان الله',
  yalla: 'يلا', yallah: 'يالله', khalas: 'خلاص', '5alas': 'خلاص', tayeb: 'طيب', tayyib: 'طيب', '6ayeb': 'طيب',
  zain: 'زين', zein: 'زين', zen: 'زين', mo: 'مو', mu: 'مو', mob: 'موب', la: 'لا', laa: 'لا', na3am: 'نعم',
  aywa: 'ايوه', aiwa: 'ايوه', eh: 'ايه', ee: 'ايه', eeh: 'ايه', ok: 'اوكي', okay: 'اوكي',
  wesh: 'وش', wish: 'وش', waish: 'وش', esh: 'ايش', eish: 'ايش', sh: 'ش', shu: 'شو', shou: 'شو',
  lesh: 'ليش', leish: 'ليش', laish: 'ليش', leh: 'ليه', mata: 'متى', wain: 'وين', wein: 'وين', fen: 'فين',
  kaif: 'كيف', kef: 'كيف', keef: 'كيف', kifak: 'كيفك', kefak: 'كيفك', keefak: 'كيفك', kifik: 'كيفك',
  shlonak: 'شلونك', shlonk: 'شلونك', shlonich: 'شلونج', shlon: 'شلون',
  abi: 'ابي', abee: 'ابي', abgha: 'ابغى', abga: 'ابغى', ab8a: 'ابغى', tbi: 'تبي', tbee: 'تبي', tabi: 'تبي',
  tabgha: 'تبغى', tbgha: 'تبغى', '3ayz': 'عايز', '3awz': 'عاوز', '3ayez': 'عايز',
  alhin: 'الحين', al7een: 'الحين', al7in: 'الحين', el7een: 'الحين', alheen: 'الحين', hal7een: 'الحين',
  bukra: 'بكرة', bokra: 'بكرة', bacher: 'باكر', alyom: 'اليوم', alyoum: 'اليوم', elyom: 'اليوم', elyoum: 'اليوم',
  ams: 'امس', amis: 'امس', ba3den: 'بعدين', ba3dain: 'بعدين', ba3d: 'بعد', '2abl': 'قبل', gabl: 'قبل', qabl: 'قبل',
  ya: 'يا', ya3ni: 'يعني', y3ni: 'يعني', ya3nee: 'يعني', bas: 'بس', bs: 'بس', kaman: 'كمان', '3shan': 'عشان',
  '3ashan': 'عشان', '3la': 'على', '3ala': 'على', ala: 'على', '3an': 'عن', fe: 'في', fi: 'في', fee: 'في', min: 'من',
  men: 'من', ma3: 'مع', ma3ak: 'معك', ma3i: 'معي', ila: 'الى', ela: 'الى', '7ata': 'حتى', hatta: 'حتى',
  kida: 'كذا', kitha: 'كذا', keda: 'كده', hatha: 'هذا', haza: 'هذا', hadha: 'هذا', hathi: 'هذي', hazi: 'هذي',
  hadi: 'هذي', dah: 'ده', di: 'دي', ely: 'اللي', elli: 'اللي', illi: 'اللي', alli: 'اللي',
  '7abibi': 'حبيبي', habibi: 'حبيبي', '7bibi': 'حبيبي', '7abibti': 'حبيبتي', habibti: 'حبيبتي', '7ob': 'حب', hob: 'حب',
  rasi: 'راسي', rasy: 'راسي', '3aini': 'عيني', '3eni': 'عيني', galbi: 'قلبي', '2albi': 'قلبي', qalbi: 'قلبي',
  akhoy: 'اخوي', a5oy: 'اخوي', akhi: 'اخي', a5i: 'اخي', okhti: 'اختي', o5ti: 'اختي', ommi: 'امي', ummi: 'امي',
  abooy: 'ابوي', aboy: 'ابوي', yuba: 'يبه', yuma: 'يمه', sadeeqi: 'صديقي', sadiqi: 'صديقي', '9adeeqi': 'صديقي',
  zaki: 'زكي', '7elw': 'حلو', helw: 'حلو', '7elwa': 'حلوة', '7ilo': 'حلو', zay: 'زي', mithl: 'مثل', methl: 'مثل',
  kol: 'كل', kul: 'كل', shay: 'شي', shai: 'شي', shi: 'شي', ay: 'اي', ai: 'اي', wala: 'ولا', walla2: 'ولا',
  aw: 'او', law: 'لو', lw: 'لو', iza: 'اذا', itha: 'اذا', etha: 'اذا', lama: 'لما', lamma: 'لما',
  kaifak: 'كيفك', mabrook: 'مبروك', mabrouk: 'مبروك', ramadan: 'رمضان', eid: 'عيد', '3eed': 'عيد', '3id': 'عيد',
  kareem: 'كريم', karim: 'كريم', mubarak: 'مبارك', mbarak: 'مبارك', sa3eed: 'سعيد', sa3id: 'سعيد',
  bait: 'بيت', beit: 'بيت', bet: 'بيت', shoghol: 'شغل', shughul: 'شغل', shoghl: 'شغل', dawam: 'دوام',
  flos: 'فلوس', floos: 'فلوس', sayara: 'سيارة', sayyara: 'سيارة', mo3allim: 'معلم', madrasa: 'مدرسة',
  jam3a: 'جامعة', gam3a: 'جامعة', ta3al: 'تعال', ta3aal: 'تعال', ro7: 'روح', roo7: 'روح', jeet: 'جيت',
  ji: 'جي', gi: 'جي', ga3id: 'قاعد', ga3ed: 'قاعد', '2a3ed': 'قاعد', na3san: 'نعسان', ta3ban: 'تعبان',
  ta3baan: 'تعبان', ju3an: 'جوعان', jo3an: 'جوعان', mashi: 'ماشي', mashy: 'ماشي', akeed: 'اكيد', akid: 'اكيد',
  tamam: 'تمام', '6amam': 'تمام', mumtaz: 'ممتاز', momtaz: 'ممتاز', '7aram': 'حرام', '7alal': 'حلال', salamat: 'سلامات',
  ma3lesh: 'معليش', ma3lish: 'معليش', ma3leish: 'معليش', '3adi': 'عادي', '3ady': 'عادي', sa7: 'صح', sa77: 'صح',
  ghalat: 'غلط', '4alat': 'غلط', '8alat': 'غلط', ma: 'ما', mafi: 'مافي', mafee: 'مافي', fi4: 'فيش', ma3ndi: 'ماعندي',
  '3indi': 'عندي', '3ndi': 'عندي', '3endi': 'عندي', '3indak': 'عندك', '3ndk': 'عندك', '3endak': 'عندك', w: 'و'
};

// قواعد من أطول نمط إلى أقصره.
const RULES = [
  ["3'", 'غ'], ["9'", 'ض'], ["6'", 'ظ'], ["7'", 'خ'], ["d'", 'ض'], ["s'", 'ص'], ["t'", 'ط'],
  ['sh', 'ش'], ['ch', 'ش'], ['kh', 'خ'], ['gh', 'غ'], ['th', 'ث'], ['dh', 'ذ'], ['ou', 'و'], ['oo', 'و'],
  ['2', 'ء'], ['3', 'ع'], ['5', 'خ'], ['6', 'ط'], ['7', 'ح'], ['8', 'ق'], ['9', 'ص'],
  ['b', 'ب'], ['p', 'ب'], ['t', 'ت'], ['j', 'ج'], ['g', 'ج'], ['d', 'د'], ['r', 'ر'], ['z', 'ز'],
  ['s', 'س'], ['f', 'ف'], ['v', 'ف'], ['q', 'ق'], ['k', 'ك'], ['c', 'ك'], ['l', 'ل'], ['m', 'م'],
  ['n', 'ن'], ['h', 'ه'], ['w', 'و'], ['y', 'ي'], ['x', 'كس'], ['i', 'ي'], ['o', 'و'], ['u', 'و']
];

function word(w) {
  const lower = w.toLowerCase();
  if (WORDS[lower]) return WORDS[lower];
  // «al» أو «el» في أول الكلمة: أداة التعريف، ثم نحوّل الباقي.
  const al = lower.match(/^(?:al|el|il)-?(.{2,})$/);
  if (al) return 'ال' + (WORDS[al[1]] || letters(al[1], false));
  return letters(lower, true);
}

const LONG = [['aa', 'ا'], ['ee', 'ي'], ['ei', 'ي'], ['ai', 'ي'], ['ay', 'ي']];

function letters(w, start) {
  let out = '';
  for (let i = 0; i < w.length; ) {
    const first = start && i === 0;
    const ch = w[i];
    if (ch === "'") { i += 1; continue; }
    const long = LONG.find(([from]) => w.startsWith(from, i));
    if (long && !(first && long[0] === 'ay')) {
      out += first && long[1] === 'ي' ? 'اي' : long[1];
      i += 2; continue;
    }
    // الحركة القصيرة a/e: ألف في أول الكلمة، وفي آخرها ألف أو هاء، وتُحذف في الوسط.
    if (ch === 'a' || ch === 'e') {
      if (first) out += 'ا';
      else if (i === w.length - 1 || (ch === 'a' && w[i + 1] === 'h' && i === w.length - 2)) {
        // آخر الكلمة: التاء المربوطة في الكلمات الطويلة (dawla = دولة)، وألف في القصيرة (ya = يا).
        out += ch === 'e' ? 'ه' : w.length >= 4 ? 'ة' : 'ا';
        i = w.length; continue;
      }
      i += 1; continue;
    }
    if (first && ch === '2') { out += 'أ'; i += 1; continue; }
    if (first && (ch === 'i' || ch === 'o' || ch === 'u')) {
      out += 'ا';
      i += w[1] === ch ? 2 : 1; continue;
    }
    const hit = RULES.find(([from]) => w.startsWith(from, i));
    if (!hit) { out += ch; i += 1; continue; }
    // الحرف المكرر (الشدة) يُكتب مرة واحدة.
    if (hit[0].length === 1 && /[bcdfjklmnqrstvzwy]/.test(ch) && w[i + 1] === ch) i += 1;
    out += hit[1]; i += hit[0].length;
  }
  return out;
}

const WORD = /[A-Za-z0-9']*[A-Za-z][A-Za-z0-9']*/g;

/** هل في النص كتابة فرانكو؟ (حروف لاتينية مع أرقام بدل الحروف، أو كلمات شائعة) */
export function looksFranco(text) {
  const words = String(text).toLowerCase().match(WORD) || [];
  if (!words.length) return false;
  const hits = words.filter((w) => WORDS[w] || /[2356789]/.test(w)).length;
  return hits / words.length >= 0.3;
}

/** يحوّل نص فرانكو (عربيزي) إلى حروف عربية. */
export function francoToArabic(text) {
  return String(text ?? '')
    .replace(/\bin ?sha'?a? ?(?:2|')?allah\b/gi, 'inshallah')
    .replace(/\bma ?sha'?a? ?(?:2|')?allah\b/gi, 'mashallah')
    .replace(/\b(?:el|al|il)[ -]+(?=[a-z0-9])/gi, 'al')
    .replace(WORD, word)
    .replace(/\?/g, '؟')
    .replace(/,(?!\d)/g, '،');
}
