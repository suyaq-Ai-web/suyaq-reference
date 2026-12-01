// مولد صفحة الخصوصية: يكتب فقط ما يختاره المطور، بالعربي والإنجليزي، في صفحة HTML واحدة بلا سكربتات.
// قالب مساعد وليس استشارة قانونية. تختبره scripts/test-launch.mjs
(function (root) {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };

  // [المفتاح، الاسم بالعربي، بالإنجليزي]
  var DATA = [
    ['account', 'الاسم والبريد الإلكتروني', 'Name and email address'],
    ['phone', 'رقم الجوال', 'Phone number'],
    ['location', 'الموقع الجغرافي', 'Location'],
    ['camera', 'الكاميرا', 'Camera'],
    ['photos', 'الصور والملفات التي تختارها', 'Photos and files you choose'],
    ['mic', 'الميكروفون', 'Microphone'],
    ['contacts', 'جهات الاتصال', 'Contacts'],
    ['content', 'ما تكتبه أو ترفعه داخل التطبيق', 'Content you create or upload'],
    ['purchases', 'سجل المشتريات داخل التطبيق', 'In-app purchase history'],
    ['usage', 'بيانات استخدام التطبيق', 'App usage data'],
    ['crash', 'تقارير الأعطال ومعلومات الجهاز', 'Crash reports and device information'],
  ];

  var GOOGLE_ADS = 'https://policies.google.com/technologies/partner-sites';
  var FIREBASE = 'https://firebase.google.com/support/privacy';
  var link = function (u, t) { return '<a href="' + u + '" rel="noopener">' + t + '</a>'; };

  // تنبيهات للمطور (لا تُكتب في الصفحة)
  function warnings(f) {
    var w = [];
    if (!f.app) w.push('اكتب اسم التطبيق.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email || '')) w.push('اكتب بريداً صحيحاً للتواصل.');
    if (!f.owner) w.push('اكتب اسمك أو اسم الجهة.');
    if (f.kids && (f.admob || f.analytics || Object.keys(f.data || {}).length)) w.push('⚠️ تطبيق للأطفال يجمع بيانات أو يعرض إعلانات: لآبل وقوقل شروط مشددة. راجعها قبل الإرسال.');
    if (f.storage === 'server' && !Object.keys(f.data || {}).length) w.push('اخترت تخزيناً على خادم بدون أي بيانات: حدد البيانات التي ترسلها.');
    if (f.admob) w.push('إجابات App Privacy في آبل وData safety في قوقل لازم تذكر بيانات الإعلانات.');
    return w;
  }

  function collects(f) { return !!(Object.keys(f.data || {}).length || f.admob || f.analytics || f.crashlytics || f.signin || f.pay); }

  function sections(f, ar) {
    var t = function (a, e) { return ar ? a : e; };
    var app = esc(ar ? f.app || 'التطبيق' : f.appEn || f.app || 'the app'), owner = esc(f.owner), email = esc(f.email);
    var mail = '<a href="mailto:' + email + '">' + email + '</a>';
    var s = [];
    s.push([t('مقدمة', 'Introduction'), '<p>' + t('توضح هذه السياسة كيف يتعامل تطبيق «' + app + '» الذي يقدمه ' + owner + ' مع بياناتك.', 'This policy explains how “' + app + '”, provided by ' + owner + ', handles your data.') + '</p>']);

    var keys = DATA.filter(function (d) { return (f.data || {})[d[0]] !== undefined; });
    if (!collects(f)) {
      s.push([t('البيانات التي نجمعها', 'Data we collect'), '<p>' + t('لا يجمع التطبيق أي بيانات شخصية، ولا يرسل بياناتك إلى خوادمنا.', 'The app does not collect any personal data and does not send your data to our servers.') + '</p>']);
    } else if (keys.length) {
      s.push([t('البيانات التي نجمعها ولماذا', 'Data we collect and why'), '<ul>' + keys.map(function (d) {
        var why = ar ? esc(f.data[d[0]]) || 'لتشغيل ميزات التطبيق' : 'to provide app features';
        return '<li><b>' + t(d[1], d[2]) + '</b>: ' + why + '</li>';
      }).join('') + '</ul><p>' + t('لا نبيع بياناتك.', 'We do not sell your data.') + '</p>']);
    }

    var third = [];
    if (f.admob) third.push(t('<b>الإعلانات (Google AdMob)</b>: يعرض التطبيق إعلانات، وقد تستخدم Google معرّفات الجهاز وبيانات الاستخدام والموقع التقريبي لعرض الإعلانات وقياسها ومنع الاحتيال. ', '<b>Ads (Google AdMob)</b>: the app shows ads. Google may use device identifiers, usage data and approximate location to serve and measure ads and prevent fraud. ') +
      (f.admob === 'personalized' ? t('قد تكون الإعلانات مخصصة لك، ويطلب التطبيق إذنك حيث يلزم ذلك. ', 'Ads may be personalized; the app asks for your permission where required. ') : t('نطلب إعلانات غير مخصصة. ', 'We request non-personalized ads. ')) + link(GOOGLE_ADS, t('كيف تستخدم Google البيانات', 'How Google uses data')));
    if (f.analytics) third.push(t('<b>Firebase Analytics</b>: لفهم كيف يُستخدم التطبيق وتحسينه. ', '<b>Firebase Analytics</b>: to understand and improve app usage. ') + link(FIREBASE, t('خصوصية Firebase', 'Firebase privacy')));
    if (f.crashlytics) third.push(t('<b>Firebase Crashlytics</b>: لتقارير الأعطال. ', '<b>Firebase Crashlytics</b>: for crash reports. ') + link(FIREBASE, t('خصوصية Firebase', 'Firebase privacy')));
    if (f.signin) third.push(t('<b>تسجيل الدخول</b>: عبر ' + esc(f.signin) + '، ونستلم منه ما يلزم لإنشاء حسابك.', '<b>Sign-in</b>: through ' + esc(f.signin) + '; we receive what is needed to create your account.'));
    if (f.pay) third.push(t('<b>الدفع</b>: تتم المدفوعات عبر ' + esc(f.pay) + '، وتخضع لسياسته.', '<b>Payments</b>: processed by ' + esc(f.pay) + ' under its own policy.'));
    if (third.length) s.push([t('خدمات الطرف الثالث', 'Third-party services'), '<ul><li>' + third.join('</li><li>') + '</li></ul>']);

    s.push([t('أين تُحفظ البيانات', 'Where data is stored'), '<p>' + (f.storage === 'server'
      ? t('تُحفظ بيانات التطبيق على خوادم' + (f.host ? ' لدى ' + esc(f.host) : '') + '، ونحتفظ بها ما دام حسابك قائماً أو حسب ما يلزم لتقديم الخدمة.', 'App data is stored on servers' + (f.host ? ' provided by ' + esc(f.host) : '') + ' and kept while your account is active or as needed to provide the service.')
      : t('ما يحفظه التطبيق من إعداداتك وتقدمك يبقى على جهازك، ويُمحى بحذف التطبيق.', 'Settings and progress saved by the app stay on your device and are removed when you delete the app.')) + '</p>']);

    s.push([t('حقوقك وحذف البيانات', 'Your rights and data deletion'), '<p>' + (collects(f)
      ? t('يمكنك طلب الاطلاع على بياناتك أو تصحيحها أو حذفها بمراسلتنا على ' + mail + '.' + (f.inapp ? ' ويمكنك حذف حسابك من داخل التطبيق.' : ''), 'You can ask to access, correct or delete your data by emailing ' + mail + '.' + (f.inapp ? ' You can also delete your account inside the app.' : ''))
      : t('ليس لدينا بيانات شخصية عنك لنحذفها. للاستفسار راسلنا على ' + mail + '.', 'We hold no personal data about you. For questions email ' + mail + '.')) + '</p>']);

    s.push([t('الأطفال', 'Children'), '<p>' + (f.kids
      ? t('التطبيق مناسب للأطفال. يمكن لولي الأمر طلب الاطلاع على أي بيانات تخص طفله أو حذفها عبر البريد أدناه.', 'The app is suitable for children. A parent or guardian may ask to review or delete any data about their child using the email below.')
      : t('لا نجمع عن قصد بيانات شخصية من الأطفال دون 13 سنة. إذا علمت بذلك فراسلنا لنحذفها.', 'We do not knowingly collect personal data from children under 13. If you believe we have, contact us and we will delete it.')) + '</p>']);

    s.push([t('التغييرات', 'Changes'), '<p>' + t('قد نحدّث هذه السياسة، وننشر النسخة الجديدة في هذه الصفحة بتاريخها.', 'We may update this policy and will publish the new version on this page with its date.') + '</p>']);
    s.push([t('التواصل', 'Contact'), '<p>' + owner + ' — ' + mail + '</p>']);
    return s;
  }

  var STYLE = 'body{font-family:-apple-system,"Segoe UI",Tahoma,sans-serif;line-height:1.9;max-width:760px;margin:0 auto;padding:24px 18px 60px;color:#17211d;background:#fff}h1{font-size:26px;line-height:1.5;margin:0 0 4px}h2{font-size:18px;margin:26px 0 6px}ul{padding-inline-start:22px}a{color:#17694a}.d{color:#5b6b64;font-size:14px}nav{margin:14px 0}section+section{border-top:2px solid #e3e9e6;margin-top:36px;padding-top:12px}@media (prefers-color-scheme:dark){body{background:#0f1714;color:#e9eeea}a{color:#46b98e}.d{color:#a3b3ac}section+section{border-color:#283731}}';

  function page(f) {
    var date = esc(f.date);
    var part = function (ar) {
      var title = ar ? 'سياسة الخصوصية — ' + esc(f.app || 'التطبيق') : 'Privacy Policy — ' + esc(f.appEn || f.app || 'App');
      return '<section id="' + (ar ? 'ar' : 'en') + '" lang="' + (ar ? 'ar' : 'en') + '" dir="' + (ar ? 'rtl' : 'ltr') + '"><h1>' + title + '</h1><p class="d">' + (ar ? 'آخر تحديث: ' : 'Last updated: ') + date + '</p>' +
        sections(f, ar).map(function (s) { return '<h2>' + s[0] + '</h2>' + s[1]; }).join('') + '</section>';
    };
    return '<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>سياسة الخصوصية — ' + esc(f.app || 'التطبيق') + '</title>\n<style>' + STYLE + '</style>\n</head>\n<body>\n<nav><a href="#ar">العربية</a> · <a href="#en">English</a></nav>\n' + part(true) + '\n' + part(false) + '\n</body>\n</html>\n';
  }

  root.SPrivacy = { DATA: DATA, page: page, warnings: warnings, collects: collects };

  var doc = root.document, form = doc && doc.getElementById('pvf');
  if (!form) return;
  var $ = function (i) { return doc.getElementById(i); }, K = root.SKit;
  var val = function (i) { return $(i).value.trim(); };

  function read() {
    var data = {};
    DATA.forEach(function (d) { var on = $('d-' + d[0]).checked; $('w-' + d[0]).hidden = !on; if (on) data[d[0]] = val('w-' + d[0]); });
    return {
      app: val('app'), appEn: val('appen'), owner: val('owner'), email: val('email'), date: val('date'), data: data,
      admob: val('admob'), analytics: $('analytics').checked, crashlytics: $('crashlytics').checked, signin: val('signin'), pay: val('pay'),
      storage: val('storage'), host: val('host'), kids: $('kids').checked, inapp: $('inapp').checked,
    };
  }
  var html = '';
  function update() {
    var f = read(), w = warnings(f);
    html = page(f);
    $('preview').srcdoc = html;
    var box = $('warn'); box.textContent = '';
    w.forEach(function (x) { var li = doc.createElement('li'); li.textContent = x; box.appendChild(li); });
    var ready = !!(f.app && f.owner && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email));
    $('make').disabled = !ready; $('copy').disabled = !ready;
  }
  if (!$('date').value) $('date').value = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  var t;
  form.addEventListener('input', function () { root.clearTimeout(t); t = root.setTimeout(update, 200); });
  form.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); });
  form.addEventListener('change', update);
  form.addEventListener('submit', function (e) { e.preventDefault(); update(); if (!$('make').disabled) { K.download('index.html', html, 'text/html'); $('msg').textContent = 'نزلت الصفحة باسم index.html. ارفعها على استضافتك وخذ رابطها.'; } });
  $('copy').addEventListener('click', function () {
    var done = function (m) { $('msg').textContent = m; };
    if (root.navigator.clipboard) root.navigator.clipboard.writeText(html).then(function () { done('نسخنا كود الصفحة.'); }, function () { done('تعذّر النسخ، استخدم التنزيل.'); });
    else done('تعذّر النسخ، استخدم التنزيل.');
  });
  update();
})(typeof window !== 'undefined' ? window : globalThis);
