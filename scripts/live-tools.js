// منطق الأدوات المباشرة (تفقيط، آيبان، جوال، هوية، رمز الفاتورة). يعمل في المتصفح، وتختبره scripts/test-live-tools.mjs.
// يطابق أكواد المكتبة: tafqit-sar و validate-saudi-iban و saudi-phone-normalize و validate-saudi-id.
(function (root) {
  var latin = function (s) {
    return String(s).replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x660); })
      .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x6F0); });
  };

  var ONES_M = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة'];
  var ONES_F = ['', 'واحدة', 'اثنتان', 'ثلاث', 'أربع', 'خمس', 'ست', 'سبع', 'ثماني', 'تسع', 'عشر'];
  var TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  var HUNDREDS = ['', 'مئة', 'مئتان', 'ثلاثمئة', 'أربعمئة', 'خمسمئة', 'ستمئة', 'سبعمئة', 'ثمانمئة', 'تسعمئة'];
  var SCALES = [[1e9, 'مليار', 'ملياران', 'مليارات', 'ملياراً'], [1e6, 'مليون', 'مليونان', 'ملايين', 'مليوناً'], [1e3, 'ألف', 'ألفان', 'آلاف', 'ألفاً']];

  function under1000(n, fem) {
    var ones = fem ? ONES_F : ONES_M, parts = [];
    if (n >= 100) { parts.push(HUNDREDS[Math.floor(n / 100)]); n %= 100; }
    if (n) {
      if (n <= 10) parts.push(ones[n]);
      else if (n === 11) parts.push(fem ? 'إحدى عشرة' : 'أحد عشر');
      else if (n === 12) parts.push(fem ? 'اثنتا عشرة' : 'اثنا عشر');
      else if (n < 20) parts.push(ones[n - 10] + (fem ? ' عشرة' : ' عشر'));
      else {
        var unit = n % 10, ten = TENS[Math.floor(n / 10)];
        var word = unit === 1 ? (fem ? 'إحدى' : 'واحد') : ones[unit];
        parts.push(unit ? word + ' و' + ten : ten);
      }
    }
    return parts.join(' و');
  }

  function numberWords(n) {
    if (n === 0) return 'صفر';
    var parts = [];
    SCALES.forEach(function (s) {
      var count = Math.floor(n / s[0]);
      n %= s[0];
      if (!count) return;
      if (count === 1) parts.push(s[1]);
      else if (count === 2) parts.push(s[2]);
      else {
        var tail = count % 100;
        parts.push(numberWords(count) + ' ' + (tail >= 3 && tail <= 10 ? s[3] : tail >= 11 ? s[4] : s[1]));
      }
    });
    if (n) parts.push(under1000(n));
    return parts.join(' و');
  }

  function withNoun(n, one, two, few, many, fem) {
    if (n === 1) return one + ' ' + (fem ? 'واحدة' : 'واحد');
    if (n === 2) return two;
    var tail = n % 100, noun = tail >= 3 && tail <= 10 ? few : tail >= 11 ? many : one;
    var words = n < 1000 ? under1000(n, fem) : numberWords(n);
    ['مئتان', 'ألفان', 'مليونان', 'ملياران'].forEach(function (d) { if (words.slice(-d.length) === d) words = words.slice(0, -1); });
    return words + ' ' + noun;
  }

  // يعيد null إذا لم يكن المدخل مبلغاً، و'range' إذا كان خارج المدى. التقريب على النص نفسه تفادياً لأخطاء الكسور العشرية.
  function tafqit(input) {
    var s = latin(input).replace(/[\s,٬]/g, '').replace(/٫/g, '.');
    var m = s.match(/^(\d*)(?:\.(\d*))?$/);
    if (!m || (!m[1] && !m[2])) return null;
    var frac = (m[2] || '') + '000';
    var total = Number(m[1] || 0) * 100 + Number(frac.slice(0, 2)) + (frac.charAt(2) >= '5' ? 1 : 0);
    if (total >= 1e14) return 'range';
    var riyals = Math.floor(total / 100), halalas = total % 100, parts = [];
    if (riyals || !halalas) parts.push(riyals ? withNoun(riyals, 'ريال', 'ريالان', 'ريالات', 'ريالاً', false) : 'صفر ريال');
    if (halalas) parts.push(withNoun(halalas, 'هللة', 'هللتان', 'هللات', 'هللة', true));
    return 'فقط ' + parts.join(' و') + ' لا غير';
  }

  function iban(input) {
    var s = latin(input).replace(/[\s-]/g, '').toUpperCase();
    if (!/^SA[0-9]{4}[0-9A-Z]{18}$/.test(s)) return false;
    var r = s.slice(4) + s.slice(0, 4), mod = 0;
    for (var i = 0; i < r.length; i++) {
      var v = String(parseInt(r.charAt(i), 36));
      for (var j = 0; j < v.length; j++) mod = (mod * 10 + Number(v.charAt(j))) % 97;
    }
    return mod === 1;
  }

  function phone(input) {
    var d = latin(input).replace(/[^0-9]/g, '').replace(/^0+/, '');
    if (d.indexOf('966') === 0) d = d.slice(3).replace(/^0+/, '');
    return /^5[0-9]{8}$/.test(d) ? '+966' + d : null;
  }

  function saudiId(input) {
    var s = latin(input).trim();
    if (!/^[12][0-9]{9}$/.test(s)) return { valid: false };
    var sum = 0;
    for (var i = 0; i < 10; i++) {
      var n = Number(s[i]);
      if (i % 2 === 0) { n *= 2; if (n > 9) n -= 9; }
      sum += n;
    }
    return sum % 10 === 0 ? { valid: true, type: s[0] === '1' ? 'مواطن' : 'مقيم' } : { valid: false };
  }

  // رمز الفاتورة المبسطة (المرحلة الأولى): خمسة حقول بصيغة TLV ثم Base64
  function zatca(values) {
    var enc = new root.TextEncoder(), bytes = [];
    values.forEach(function (value, i) {
      var v = enc.encode(String(value));
      if (v.length > 255) throw new Error('الحقل أطول من 255 بايت');
      bytes.push(i + 1, v.length);
      for (var j = 0; j < v.length; j++) bytes.push(v[j]);
    });
    return root.btoa(String.fromCharCode.apply(null, bytes));
  }

  function wireZatca(form) {
    var f = function (n) { return form.querySelector('[name="' + n + '"]'); };
    var out = form.querySelector('output'), qr = form.querySelector('.qr'), txt = form.querySelector('textarea'), res = form.querySelector('.res');
    var vatTouched = false;
    var money = function (v) { var s = latin(v).replace(/[\s,٬]/g, '').replace(/٫/g, '.'); return /^\d+(\.\d+)?$/.test(s) ? Number(s).toFixed(2) : null; };
    function run() {
      var seller = f('seller').value.trim(), vatNo = latin(f('vatNumber').value).replace(/\s/g, ''), time = f('time').value, total = money(f('total').value);
      if (!vatTouched) f('vat').value = total ? (Number(total) * 15 / 115).toFixed(2) : '';
      var vat = money(f('vat').value);
      if (!seller || !vatNo || !time || total === null || vat === null) { res.hidden = true; out.textContent = 'عبّئ الحقول كلها ليظهر الرمز.'; out.className = ''; return; }
      if (!/^3\d{13}3$/.test(vatNo)) { res.hidden = true; out.textContent = 'الرقم الضريبي 15 رقماً يبدأ بـ 3 وينتهي بـ 3.'; out.className = 'no'; return; }
      var stamp = new Date(time.slice(0, 16) + ':00+03:00').toISOString().replace('.000', '');
      var code;
      try { code = zatca([seller, vatNo, stamp, total, vat]); } catch (e) { res.hidden = true; out.textContent = e.message; out.className = 'no'; return; }
      txt.value = code;
      res.hidden = false;
      out.className = 'ok';
      out.textContent = 'الإجمالي ' + total + ' ريال، منها ضريبة ' + vat;
      if (!root.qrcode) { qr.textContent = 'تعذّر تحميل راسم الرمز، لكن نص Base64 جاهز أدناه.'; return; }
      var q = root.qrcode(0, 'M');
      q.addData(code);
      q.make();
      var url = q.createDataURL(8, 32);
      qr.textContent = '';
      var img = root.document.createElement('img');
      img.src = url;
      img.alt = 'رمز QR للفاتورة';
      var a = root.document.createElement('a');
      a.href = url;
      a.download = 'zatca-qr.gif';
      a.className = 'btn pri';
      a.textContent = 'تنزيل صورة الرمز';
      qr.append(img, a);
    }
    form.addEventListener('input', function (e) { if (e.target.name === 'vat') vatTouched = e.target.value !== ''; run(); });
    var copy = form.querySelector('[data-copy]');
    copy.addEventListener('click', function () {
      if (root.navigator.clipboard) root.navigator.clipboard.writeText(txt.value).then(function () { copy.textContent = 'تم النسخ ✓'; setTimeout(function () { copy.textContent = 'نسخ نص Base64'; }, 1500); });
      else txt.select();
    });
    var now = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 16);
    if (!f('time').value) f('time').value = now;
    run();
  }

  // يطابق arabic-normalize-javascript
  function normalize(s) {
    return String(s).normalize('NFKC')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[إأآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // تقويم أم القرى من تاريخ ميلادي بصيغة YYYY-MM-DD (بتوقيت UTC ظهراً حتى لا ينزاح اليوم)
  function hijri(value) {
    var m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    var date = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { dateStyle: 'full', timeZone: 'UTC' }).format(date);
  }

  // ضريبة القيمة المضافة 15٪ بالهللات. mode: 'add' تضاف على المبلغ، 'incl' المبلغ شاملها
  function vat(input, mode) {
    var m = latin(input).replace(/[\s,٬]/g, '').replace(/٫/g, '.').match(/^(\d*)(?:\.(\d*))?$/);
    if (!m || (!m[1] && !m[2])) return null;
    var frac = (m[2] || '') + '000';
    var h = Number(m[1] || 0) * 100 + Number(frac.slice(0, 2)) + (frac.charAt(2) >= '5' ? 1 : 0);
    if (h >= 1e14) return null;
    var net = mode === 'incl' ? Math.floor((h * 200 + 115) / 230) : h;
    var tax = mode === 'incl' ? h - net : Math.floor((h * 15 + 50) / 100);
    var f = function (x) { return (x / 100).toFixed(2); };
    return { net: f(net), vat: f(tax), total: f(net + tax) };
  }

  // رابط محادثة واتساب. الأرقام السعودية بأي صيغة، وغيرها يبدأ بـ + أو 00
  function waLink(number, message) {
    var d = phone(number);
    if (d) d = d.slice(1);
    else {
      var s = latin(number).replace(/[\s\-()]/g, '');
      var m = s.match(/^(?:\+|00)(\d{8,15})$/);
      if (!m) return null;
      d = m[1];
    }
    return 'https://wa.me/' + d + (message ? '?text=' + encodeURIComponent(message) : '');
  }

  function copyBtn(btn, get) {
    var label = btn.textContent;
    btn.addEventListener('click', function () {
      if (root.navigator.clipboard) root.navigator.clipboard.writeText(get()).then(function () { btn.textContent = 'تم النسخ ✓'; setTimeout(function () { btn.textContent = label; }, 1500); }, function () {});
    });
  }

  function wireVat(box) {
    var inp = box.querySelector('[name="amount"]'), out = box.querySelector('output'), res = box.querySelector('.res');
    var cur = null;
    function run() {
      var mode = box.querySelector('[name="mode"]:checked').value;
      cur = inp.value.trim() ? vat(inp.value, mode) : null;
      res.hidden = !cur;
      out.className = inp.value.trim() && !cur ? 'no' : '';
      out.textContent = inp.value.trim() && !cur ? 'اكتب مبلغاً بالأرقام، مثل 100' : '';
      out.hidden = !out.textContent;
      if (!cur) return;
      res.querySelector('[data-k="net"]').textContent = cur.net;
      res.querySelector('[data-k="vat"]').textContent = cur.vat;
      res.querySelector('[data-k="total"]').textContent = cur.total;
      res.querySelector('[data-k="words"]').textContent = tafqit(cur.total) || '';
    }
    box.addEventListener('input', run);
    box.addEventListener('change', run);
    copyBtn(box.querySelector('[data-copy]'), function () { return 'المبلغ قبل الضريبة: ' + cur.net + '\nالضريبة 15٪: ' + cur.vat + '\nالإجمالي: ' + cur.total; });
    run();
  }

  function wireWa(box) {
    var num = box.querySelector('[name="number"]'), msg = box.querySelector('[name="message"]'), out = box.querySelector('output'), res = box.querySelector('.res');
    var link = res.querySelector('input'), open = res.querySelector('a'), qr = res.querySelector('.qr');
    function run() {
      var url = num.value.trim() ? waLink(num.value, msg.value.trim()) : null;
      res.hidden = !url;
      out.textContent = url ? '' : num.value.trim() ? 'رقم غير مكتمل. السعودي مثل 0551234567، وغيره يبدأ بمفتاح الدولة مع +' : '';
      out.className = out.textContent ? 'no' : '';
      out.hidden = !out.textContent;
      if (!url) return;
      link.value = url;
      open.href = url;
      qr.textContent = '';
      if (!root.qrcode) return;
      try {
        var q = root.qrcode(0, 'M');
        q.addData(url);
        q.make();
        var img = root.document.createElement('img');
        img.src = q.createDataURL(6, 24);
        img.alt = 'رمز QR لرابط واتساب';
        qr.appendChild(img);
      } catch (e) { qr.textContent = 'الرسالة طويلة على رمز QR، لكن الرابط يعمل.'; }
    }
    box.addEventListener('input', run);
    copyBtn(res.querySelector('[data-copy]'), function () { return link.value; });
    run();
  }

  var api = { vat: vat, waLink: waLink, normalize: normalize, hijri: hijri, latin: latin, tafqit: tafqit, iban: iban, phone: phone, saudiId: saudiId, zatca: zatca };
  root.SLive = api;

  // ربط الصفحة: <div class="lt" data-tool="...">
  var box = root.document && root.document.querySelector('.lt[data-tool]');
  if (!box) return;
  if (box.getAttribute('data-tool') === 'zatca') { wireZatca(box); return; }
  if (box.getAttribute('data-tool') === 'vat') { wireVat(box); return; }
  if (box.getAttribute('data-tool') === 'wa') { wireWa(box); return; }
  var inp = box.querySelector('input,textarea'), out = box.querySelector('output'), copy = box.querySelector('[data-copy]');
  var kind = box.getAttribute('data-tool');
  var show = {
    tafqit: function (v) { var r = tafqit(v); return r === null ? [false, 'اكتب مبلغاً بالأرقام، مثل 1250.50'] : r === 'range' ? [false, 'المبلغ أكبر من المدى المدعوم (أقل من ألف مليار)'] : [true, r, r]; },
    iban: function (v) { var ok = iban(v); var s = latin(v).replace(/[\s-]/g, '').toUpperCase(); return ok ? [true, '✓ صيغة الآيبان السعودي صحيحة', s] : [false, '✗ غير صحيح' + (s.slice(0, 2) !== 'SA' ? ': لا يبدأ بـ SA' : s.length !== 24 ? ': الطول ' + s.length + ' والمطلوب 24' : ': خانة التحقق لا تطابق')]; },
    phone: function (v) { var r = phone(v); return r ? [true, r, r] : [false, '✗ ليس رقم جوال سعودياً (يبدأ بـ 5 وبعده 8 أرقام)']; },
    normalize: function (v) { var r = normalize(v); return [true, r, r]; },
    hijri: function (v) { var r = hijri(v); return r ? [true, r, r] : [false, 'اختر تاريخاً']; },
    saudiId: function (v) { var r = saudiId(v); return r.valid ? [true, '✓ الصيغة صحيحة (' + r.type + ')'] : [false, '✗ الصيغة غير صحيحة']; }
  }[kind];
  var value = '';
  function run() {
    var v = inp.value.trim();
    var r = v ? show(v) : [null, ''];
    out.textContent = r[1];
    out.className = r[0] === true ? 'ok' : r[0] === false ? 'no' : '';
    value = r[2] || '';
    if (copy) copy.hidden = !value;
  }
  if (kind === 'hijri' && !inp.value) inp.value = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  inp.addEventListener('input', run);
  if (copy) copy.addEventListener('click', function () {
    var done = function () { copy.textContent = 'تم النسخ ✓'; setTimeout(function () { copy.textContent = 'نسخ الناتج'; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(value).then(done, function () { copy.textContent = 'حدّد النص وانسخه'; });
  });
  run();
})(typeof window !== 'undefined' ? window : globalThis);
