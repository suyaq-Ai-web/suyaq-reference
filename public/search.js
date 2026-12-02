// بحث المكتبة: يفهم العامية. يحذف كلمات الحشو، يزيل «ال»، يعرف المرادفات،
// ويرتّب بعدد الكلمات المطابقة بدل اشتراط مطابقتها كلها. تختبره scripts/test-search.mjs.
(function (root) {
  var norm = function (s) {
    return String(s == null ? '' : s)
      .replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 0x660); })
      .replace(/[۰-۹]/g, function (c) { return String(c.charCodeAt(0) - 0x6F0); })
      .replace(/[ً-ْـٰ]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .toLowerCase();
  };
  var split = function (s) { return norm(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean); };
  var set = function (s) { var o = Object.create(null); s.split(' ').forEach(function (w) { o[norm(w)] = 1; }); return o; };

  // كلمات لا تدل على المطلوب
  var STOP = set('ابي ابغي ابغا ابى اريد ودي بغيت عطني اعطني عطيني ساعدني ممكن لو سمحت تكفي كيف وش ايش شنو شو اللي الي على علي عن في من الى إلى لي لك له لها مع او أو ثم انا انت هذا هذه هذي ذا ذي شي شيء حق حقي حقه مال بس يا ما لا هل كل بعض عندي عنده سوي سو اسوي تسوي يسوي اعمل اكتب كتابه برومبت امر اوامر قالب جاهز و ب ل');

  // كل مجموعة: كلمة الزائر ← ما نبحث عنه في المكتبة
  var SYN = [
    ['ارد رد ردي نرد يرد الرد ردود', 'رد'],
    ['زعلان معصب غاضب زعلانه محتج متضايق منزعج', 'غاضب شكوي اعتذار تهدي'],
    ['شكوي شكاوي مشتكي يشتكي', 'شكوي'],
    ['عميل عملاء زبون زباين زبائن مشتري', 'عميل عملاء'],
    ['الخص اختصر تلخيص ملخص خلاصه لخص', 'تلخيص لخص ملخص'],
    ['اترجم ترجم ترجمه مترجم', 'ترجم'],
    ['فرانكو فرانكوا عربيزي عربيزى', 'عربيزي'],
    ['ايميل اميل ايميلات بريد رساله ميل email', 'بريد رساله ايميل'],
    ['خطاب خطابات معروض', 'خطاب رسمي'],
    ['اعلان اعلانات دعايه اعلن تسويق', 'اعلان تسويق'],
    ['محل متجر دكان بقاله محلي لمحلي لمحل محلنا متجري لمتجري', 'متجر محل'],
    ['اذاكر مذاكره ادرس دراسه اختبار امتحان طالب طلاب', 'دراس مذاكر اختبار طلاب تعليم'],
    ['درس حصه معلم مدرس', 'درس تعليم'],
    ['وظيفه توظيف دوام شغل', 'وظيف'],
    ['سيره cv resume', 'سيره cv'],
    ['محتوي منشورات بوستات بوست تغريده تغريدات سوشل سوشال انستا انستقرام تيك', 'محتوي منشور تغريد انستقرام'],
    ['جدول تقويم خطه', 'جدول تقويم خطه'],
    ['اعدل تعديل صحح تصحيح تدقيق ادقق املاء', 'تدقيق تصحيح صياغ'],
    ['عقار عقاري شقه بيت ارض ايجار', 'عقار ايجار ارض'],
    ['لهجه عاميه سعودي نجدي حجازي', 'لهج سعودي'],
    ['بايثون python', 'python'],
    ['جافاسكربت جافاسكريبت سكربت javascript js', 'javascript'],
    ['تايبسكربت typescript ts', 'typescript'],
    ['فلاتر flutter دارت dart', 'flutter dart'],
    ['لارافيل laravel php', 'laravel php'],
    ['موبايل جوال هاتف تلفون', 'جوال هاتف'],
    ['دفع مدفوعات مدي ميسر فيزا', 'دفع مدي moyasar'],
    ['فاتوره ضريبه زكاه', 'فاتور ضريب zatca'],
    ['تفقيط كتابه_المبلغ', 'تفقيط'],
    ['تاريخ هجري ميلادي', 'هجري تاريخ'],
    ['باغ خطا اخطاء مشكله bug error', 'خطا bug'],
    ['واتس واتساب وتساب whatsapp', 'واتساب whatsapp'],
  ];
  var MAP = Object.create(null);
  SYN.forEach(function (g) {
    var to = g[1].split(' ').map(norm);
    g[0].split(' ').forEach(function (w) { MAP[norm(w)] = to; });
  });

  var PREFIX = /^(?:وال|بال|فال|كال|لل|ال)(?=.{2,})/;
  var bare = function (w) { return w.replace(PREFIX, ''); };

  // كلمات البحث: كل عنصر [الأصل، البدائل]
  function terms(q) {
    var all = split(q), keep = all.filter(function (w) { return !STOP[w] && !STOP[bare(w)]; });
    if (!keep.length) keep = all.filter(function (w) { return w.length > 1; });
    return keep.map(function (w) {
      // «ألخّص» تبدأ بـ «ال» وهي فعل لا أداة تعريف: الكلمة المعروفة تبقى كاملة
      var b = MAP[w] ? w : bare(w), alts = MAP[w] || MAP[b];
      // «والعميل» و«بعميل»: حرف زائد في أول الكلمة
      if (!alts && /^[وبل]/.test(b) && MAP[b.slice(1)]) alts = MAP[b.slice(1)];
      var list = [b].concat(alts || []);
      return { w: b, alts: list.filter(function (x, i) { return list.indexOf(x) === i; }), known: !!alts };
    }).filter(function (t) { return t.w.length > 1; });
  }

  function prepare(d) {
    var f = function (s) { var w = split(s).map(bare); return { s: ' ' + w.join(' ') + ' ' }; };
    return d._s || (d._s = [[f(d.title), 12], [f(d.id + ' ' + (d.en || '') + ' ' + (d.lang || '')), 8], [f(d.cat), 5], [f(d.desc), 4], [f(d.body), 1]]);
  }
  // الكلمة القصيرة لازم تكون أول الكلمة (حتى لا تطابق «رد» كلمة «مفردات»)
  var has = function (field, a) { return field.s.indexOf(a.length <= 3 ? ' ' + a : a) > -1; };

  function oneOff(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++e > 1) return false;
      if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
    }
    return e + (a.length - i) + (b.length - j) <= 1;
  }

  // يعيد العناصر مرتبة. boost(d) اختياري لتقديم نوع على آخر
  function search(list, q, boost) {
    var ts = terms(q);
    if (!ts.length) return [];
    list.forEach(prepare);
    // تصحيح الأخطاء الإملائية فقط لكلمة طويلة مجهولة لا توجد في أي عنصر
    ts.forEach(function (t) {
      if (t.known || t.w.length < 5) return;
      var found = list.some(function (d) { return prepare(d).some(function (p) { return has(p[0], t.w); }); });
      if (found) return;
      var near = [];
      list.forEach(function (d) { prepare(d)[0][0].s.split(' ').forEach(function (x) { if (x.length > 3 && oneOff(t.w, x) && near.indexOf(x) < 0) near.push(x); }); });
      t.alts = t.alts.concat(near);
    });
    var need = Math.ceil(ts.length / 2);
    var out = [];
    list.forEach(function (d) {
      var fields = prepare(d), matched = 0, strong = 0, score = 0;
      ts.forEach(function (t) {
        var best = 0;
        fields.forEach(function (p) {
          t.alts.forEach(function (a, i) {
            // كلمة الزائر نفسها أقوى قليلاً من مرادفها
            if (has(p[0], a)) best = Math.max(best, p[1] * (i ? 0.85 : 1));
          });
        });
        if (best) { matched++; score += best; if (best > 1) strong++; }
      });
      if (matched < need || !score) return;
      out.push({ d: d, m: matched, s: strong, v: score + matched * 10 + strong * 4 + (boost ? boost(d) : 0) });
    });
    // إذا وُجدت نتائج قوية (في العنوان أو الوصف) نخفي ما طابق نص العنصر فقط
    if (out.some(function (x) { return x.s; })) out = out.filter(function (x) { return x.s; });
    return out.sort(function (a, b) { return b.v - a.v; }).map(function (x) { return x.d; });
  }

  // الكلمات التي نظللها في النتائج
  function marks(q) { return terms(q).map(function (t) { return t.w; }); }

  root.SSearch = { norm: norm, terms: terms, search: search, marks: marks };
})(typeof window !== 'undefined' ? window : globalThis);
