// المدقق الإملائي للأخطاء الشائعة: الهمزات، التاء المربوطة والهاء، الألف المقصورة، وكلمات تنكتب غلط كثير.
// قوائم محددة بدل التخمين: نفضّل نفوّت خطأ على إننا نخرّب كلمة صحيحة. كل شي في المتصفح.
// تختبره scripts/test-clean-spell.mjs
(function (root) {
  'use strict';

  var L = 'ء-ي';
  var B = '(?<![' + L + '])', E = '(?![' + L + '])';

  // عبارات كاملة
  var PHRASES = [
    [/(?:ان|انشاء|إنشاء|إن) ?شاء ?الله|انشالله|انشاالله|ان شاءالله/g, 'إن شاء الله', 'شائع'],
    [/ماشاء ?الله|ماشالله|ما شاءالله/g, 'ما شاء الله', 'شائع'],
    [/الحمدلله/g, 'الحمد لله', 'شائع'],
    [/بسم ?الله الرحمن ?الرحيم/g, 'بسم الله الرحمن الرحيم', 'شائع'],
    [/لا ?حول ?ولا ?قو[ةه] ?الا ?بالله/g, 'لا حول ولا قوة إلا بالله', 'شائع']
  ];

  // كلمات: الخطأ ← الصح، ونوعه. تقبل قبلها «و» أو «ف».
  var W = {};
  function add(cat, list) { list.split(' ').forEach(function (p) { var a = p.split(':'); W[a[0]] = [a[1], cat]; }); }
  add('همزة', 'انا:أنا انت:أنت انتم:أنتم انتما:أنتما اذا:إذا الى:إلى اكثر:أكثر اقل:أقل اكبر:أكبر اصغر:أصغر احسن:أحسن افضل:أفضل ' +
    'اول:أول اين:أين امام:أمام اسبوع:أسبوع اكيد:أكيد احد:أحد اربعة:أربعة اربع:أربع اربعين:أربعين اسرة:أسرة اهل:أهل الان:الآن اخي:أخي ' +
    'اختي:أختي امي:أمي اسئلة:أسئلة اسئله:أسئلة سوال:سؤال مسؤل:مسؤول امر:أمر اعرف:أعرف اريد:أريد اتمنى:أتمنى ارجو:أرجو اسف:آسف ' +
    'الاول:الأول الاولى:الأولى الاخير:الأخير الاخيرة:الأخيرة الاسبوع:الأسبوع الامر:الأمر الاكثر:الأكثر الافضل:الأفضل الاسئلة:الأسئلة ' +
    'الاسرة:الأسرة الاهل:الأهل الاربعاء:الأربعاء الاحد:الأحد امس:أمس اخر:آخر الاخر:الآخر');
  add('ألف مقصورة', 'حتي:حتى متي:متى مستشفي:مستشفى مصطفي:مصطفى موسي:موسى عيسي:عيسى المستشفي:المستشفى ادني:أدنى اعلي:أعلى ' +
    'الاعلي:الأعلى الادني:الأدنى مبني:مبنى معني:معنى المعني:المعنى ملتقي:ملتقى الملتقي:الملتقى مستوي:مستوى المستوي:المستوى');
  add('شائع', 'لاكن:لكن لاكنه:لكنه لاكني:لكني هاذا:هذا هاذه:هذه ذالك:ذلك هاؤلاء:هؤلاء هاولاء:هؤلاء اللذي:الذي اللتي:التي ' +
    'ابتداءا:ابتداءً مسئولية:مسؤولية مسؤليه:مسؤولية شيئ:شيء لاشيء:لا شيء انشاء:إنشاء');
  add('تنوين', 'جدا:جدًا شكرا:شكرًا عفوا:عفوًا طبعا:طبعًا دائما:دائمًا غالبا:غالبًا احيانا:أحيانًا مثلا:مثلًا حاليا:حاليًا ' +
    'سابقا:سابقًا قريبا:قريبًا فورا:فورًا تقريبا:تقريبًا ايضا:أيضًا ابدا:أبدًا اهلا:أهلًا اولا:أولًا اخيرا:أخيرًا مجانا:مجانًا');

  // التاء المربوطة: كلمة فيها «ال» وآخرها «ه» نادراً تكون صحيحة. نستثني ما نعرف أنه صحيح.
  var KEEP = {};
  ('الله اله الإله الاله الوجه الفقه الكره الشبه التيه الأبله التافه المنتبه المكروه المشبوه المتشابه الفواكه ' +
    'النزيه الوجيه الفقيه السفيه الكريه النبيه البديه الشبيه التشبيه التنبيه التوجيه الترفيه التنويه التمويه التشويه ' +
    'الرفيه المنزه المموه المشوه الموجه المنبه المكره الأوجه الاوجه الوجوه المتجه المشبه المتنزه المنتزه المتشبه المتوجه المتفقه المتفكه المتنبه المنتبه المتأله المؤله المنوه المتشابه المكاره المتاه').split(' ').forEach(function (w) { KEEP[w] = 1; });
  var AH = {}; // ينتهي بـ «اه» أو «وه»: نصحّح قائمة معروفة فقط
  'الحياه الصلاه الزكاه النجاه الفتاه القناه المباراه المساواه المعاناه المرآه القهوه الدعوه الثروه الخطوه القدوه الصحوه الندوه'
    .split(' ').forEach(function (w) { AH[w] = w.slice(0, -1) + 'ة'; });
  var PRE = ['', 'و', 'ف', 'ب', 'ك', 'وب', 'فب', 'وك'];

  function taa(w) {
    var pre = '', base = w;
    var m = /^(و|ف)?(ل)(ل.+)$/.exec(w); // للشركه = ل + الشركه
    if (m) { pre = (m[1] || '') + 'ل'; base = 'ا' + m[3]; }
    else for (var i = PRE.length - 1; i >= 0; i--) {
      if (PRE[i] && w.indexOf(PRE[i] + 'ال') === 0) { pre = PRE[i]; base = w.slice(PRE[i].length); break; }
    }
    if (base.indexOf('ال') !== 0 || base.length < 5 || base.slice(-1) !== 'ه') return null;
    var fix = null;
    if (AH[base]) fix = AH[base];
    else if (KEEP[base] || /[اوى]ه$/.test(base)) return null;
    else fix = base.slice(0, -1) + 'ة';
    if (m) fix = fix.slice(1); // نرجّع «لل»
    return pre + fix;
  }

  function word(w) {
    if (W[w]) return W[w];
    for (var i = 1; i <= 2; i++) {
      var p = w.slice(0, i), b = w.slice(i);
      if ((p === 'و' || p === 'ف' || p === 'وب' || p === 'فب') && W[b] && b.length > 1) return [p + W[b][0], W[b][1]];
    }
    var t = taa(w);
    return t ? [t, 'تاء مربوطة'] : null;
  }

  // يرجع قائمة التصحيحات: [{from, to, cat, count}]
  function check(text) {
    var s = String(text || ''), found = {}, list = [];
    function hit(from, to, cat) {
      if (from === to) return;
      var k = from + '\u0000' + to;
      if (!found[k]) { found[k] = { from: from, to: to, cat: cat, count: 0 }; list.push(found[k]); }
      found[k].count++;
    }
    PHRASES.forEach(function (p) {
      var re = new RegExp(B + '(?:' + p[0].source + ')' + E, 'g');
      s.replace(re, function (m) { hit(m, p[1], p[2]); return m; });
    });
    var masked = s;
    PHRASES.forEach(function (p) { masked = masked.replace(new RegExp(B + '(?:' + p[0].source + ')' + E, 'g'), function (m) { return ' '.repeat(m.length); }); });
    masked.replace(new RegExp('[' + L + ']+', 'g'), function (w) { var r = word(w); if (r) hit(w, r[0], r[1]); return w; });
    return list;
  }

  // يطبّق التصحيحات المختارة (كلها إذا ما انحدد)
  function fix(text, picked) {
    var s = String(text || ''), ok = function (f, t) { return !picked || picked[f + '\u0000' + t]; };
    PHRASES.forEach(function (p) {
      s = s.replace(new RegExp(B + '(?:' + p[0].source + ')' + E, 'g'), function (m) { return ok(m, p[1]) ? p[1] : m; });
    });
    return s.replace(new RegExp('[' + L + ']+', 'g'), function (w, at, all) {
      var r = word(w);
      if (!r || !ok(w, r[0])) return w;
      // لا نلمس كلمة جزء من عبارة صُحّحت
      return r[0];
    });
  }

  root.SuyaqSpell = { check: check, fix: fix, word: word };

  if (typeof document === 'undefined') return;
  var box = document.querySelector('[data-spell]');
  if (!box) return;
  var $ = function (s) { return box.querySelector(s); };
  var off = {};
  function run() {
    var t = $('#in').value, list = check(t), ul = $('#found');
    var cats = {}; Array.prototype.forEach.call(box.querySelectorAll('input[data-cat]'), function (c) { cats[c.getAttribute('data-cat')] = c.checked; });
    list = list.filter(function (x) { return cats[x.cat] !== false; });
    ul.textContent = '';
    var picked = {};
    list.forEach(function (x) {
      var k = x.from + '\u0000' + x.to;
      var li = document.createElement('label');
      var cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !off[k]; cb.setAttribute('data-k', k);
      if (cb.checked) picked[k] = 1;
      li.appendChild(cb);
      var a = document.createElement('s'); a.textContent = x.from;
      var b = document.createElement('b'); b.textContent = x.to;
      li.appendChild(a); li.appendChild(document.createTextNode(' ← ')); li.appendChild(b);
      var sm = document.createElement('small'); sm.textContent = ' ' + x.cat + (x.count > 1 ? ' · ' + x.count + ' مرات' : '');
      li.appendChild(sm);
      ul.appendChild(li);
    });
    $('#sum').textContent = !t.trim() ? '' : list.length ? 'لقينا ' + list.length + ' تصحيح. شيل علامة الصح عن أي واحد ما تبيه.' : 'ما لقينا أخطاء من الأخطاء الشائعة اللي نعرفها.';
    $('#out').value = t ? fix(t, picked) : '';
  }
  box.addEventListener('input', run);
  box.addEventListener('change', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-k');
    if (k) { if (e.target.checked) delete off[k]; else off[k] = 1; }
    run();
  });
  $('#copy').addEventListener('click', function () {
    var v = $('#out').value, b = $('#copy');
    if (!v || !navigator.clipboard) return;
    navigator.clipboard.writeText(v).then(function () { b.textContent = 'تم النسخ ✓'; setTimeout(function () { b.textContent = 'نسخ النص المصحّح'; }, 1500); });
  });
  Array.prototype.forEach.call(box.querySelectorAll('[data-ex]'), function (b) { b.addEventListener('click', function () { $('#in').value = b.getAttribute('data-ex'); run(); }); });
  run();
})(typeof window !== 'undefined' ? window : globalThis);
