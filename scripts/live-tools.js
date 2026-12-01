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
        // 101 ألف = «مئة ألف وألف»، و102 = «مئة ألف وألفان»
        var split = count > 100 && (tail === 1 || tail === 2);
        var words = numberWords(split ? count - tail : count);
        // المئتان تفقد النون قبل المعدود: «مئتا ألف»
        if (words.slice(-5) === 'مئتان') words = words.slice(0, -1);
        parts.push(words + ' ' + (split ? s[1] + ' و' + (tail === 1 ? s[1] : s[2]) : tail >= 3 && tail <= 10 ? s[3] : tail >= 11 ? s[4] : s[1]));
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

  // العملات: [المفرد، المثنى، جمع القلة، المنصوب، مؤنث؟] ثم عدد خانات الكسر (معيار ISO 4217)
  var RIYAL = ['ريال', 'ريالان', 'ريالات', 'ريالاً', false], DIRHAM = ['درهم', 'درهمان', 'دراهم', 'درهماً', false];
  var DINAR = ['دينار', 'ديناران', 'دنانير', 'ديناراً', false], FILS = ['فلس', 'فلسان', 'فلوس', 'فلساً', false];
  var CURRENCIES = {
    SAR: { name: 'ريال سعودي', d: 2, major: RIYAL, minor: ['هللة', 'هللتان', 'هللات', 'هللة', true] },
    AED: { name: 'درهم إماراتي', d: 2, major: DIRHAM, minor: FILS },
    KWD: { name: 'دينار كويتي', d: 3, major: DINAR, minor: FILS },
    BHD: { name: 'دينار بحريني', d: 3, major: DINAR, minor: FILS },
    OMR: { name: 'ريال عماني', d: 3, major: RIYAL, minor: ['بيسة', 'بيستان', 'بيسات', 'بيسة', true] },
    QAR: { name: 'ريال قطري', d: 2, major: RIYAL, minor: DIRHAM },
    JOD: { name: 'دينار أردني', d: 3, major: DINAR, minor: FILS },
    EGP: { name: 'جنيه مصري', d: 2, major: ['جنيه', 'جنيهان', 'جنيهات', 'جنيهاً', false], minor: ['قرش', 'قرشان', 'قروش', 'قرشاً', false] }
  };

  // المبلغ بأصغر وحدة (هللة أو فلس). التقريب على النص نفسه تفادياً لأخطاء الكسور العشرية.
  function toMinor(input, d) {
    var m = latin(input).replace(/[\s,٬]/g, '').replace(/٫/g, '.').match(/^(\d*)(?:\.(\d*))?$/);
    if (!m || (!m[1] && !m[2])) return null;
    var frac = (m[2] || '') + '0000';
    return Number(m[1] || 0) * Math.pow(10, d) + Number(frac.slice(0, d)) + (frac.charAt(d) >= '5' ? 1 : 0);
  }

  // يعيد null إذا لم يكن المدخل مبلغاً، و'range' إذا كان خارج المدى
  function tafqit(input, code) {
    var c = CURRENCIES[code || 'SAR'], unit = Math.pow(10, c.d);
    var total = toMinor(input, c.d);
    if (total === null) return null;
    if (total >= 1e12 * unit) return 'range';
    var major = Math.floor(total / unit), minor = total % unit, parts = [];
    var say = function (n, f) { return withNoun(n, f[0], f[1], f[2], f[3], f[4]); };
    if (major || !minor) parts.push(major ? say(major, c.major) : 'صفر ' + c.major[0]);
    if (minor) parts.push(say(minor, c.minor));
    return 'فقط ' + parts.join(' و') + ' لا غير';
  }

  // طول الآيبان لكل دولة عربية في سجل IBAN
  var IBANS = {
    SA: ['السعودية', 24], AE: ['الإمارات', 23], KW: ['الكويت', 30], QA: ['قطر', 29], BH: ['البحرين', 22], OM: ['عُمان', 23],
    JO: ['الأردن', 30], EG: ['مصر', 29], IQ: ['العراق', 23], LB: ['لبنان', 28], PS: ['فلسطين', 29], TN: ['تونس', 24],
    LY: ['ليبيا', 25], SD: ['السودان', 18], MR: ['موريتانيا', 27], YE: ['اليمن', 30], SO: ['الصومال', 23], DJ: ['جيبوتي', 27]
  };

  function mod97(s) {
    var r = s.slice(4) + s.slice(0, 4), mod = 0;
    for (var i = 0; i < r.length; i++) {
      var v = String(parseInt(r.charAt(i), 36));
      for (var j = 0; j < v.length; j++) mod = (mod * 10 + Number(v.charAt(j))) % 97;
    }
    return mod;
  }

  function ibanAny(input) {
    var s = latin(input).replace(/[\s-]/g, '').toUpperCase(), c = IBANS[s.slice(0, 2)];
    if (!c) return { valid: false, value: s, reason: 'يبدأ الآيبان برمز دولة عربية، مثل SA أو AE أو KW' };
    if (!/^[A-Z]{2}[0-9]{2}[0-9A-Z]*$/.test(s)) return { valid: false, value: s, country: c[0], reason: 'فيه رموز غير مسموحة، أو خانتا التحقق ليستا أرقاماً' };
    if (s.length !== c[1]) return { valid: false, value: s, country: c[0], reason: 'الطول ' + s.length + ' والمطلوب ' + c[1] };
    if (s.slice(0, 2) === 'SA' && !/^SA[0-9]{4}/.test(s)) return { valid: false, value: s, country: c[0], reason: 'رمز البنك رقمان' };
    return mod97(s) === 1 ? { valid: true, value: s, country: c[0] } : { valid: false, value: s, country: c[0], reason: 'خانة التحقق لا تطابق' };
  }

  // أرقام الجوال في الخليج: [الدولة، مفتاحها، شكل الرقم المحلي، مثال، الوصف]
  var PHONES = {
    SA: ['السعودية', '966', /^5[0-9]{8}$/, '0551234567', 'يبدأ بـ 5 وطوله 9 أرقام'],
    AE: ['الإمارات', '971', /^5[0-9]{8}$/, '0501234567', 'يبدأ بـ 5 وطوله 9 أرقام'],
    KW: ['الكويت', '965', /^(?:41[0-9]{6}|[569][0-9]{7})$/, '51234567', '8 أرقام تبدأ بـ 41 أو 5 أو 6 أو 9'],
    QA: ['قطر', '974', /^[3567][0-9]{7}$/, '33123456', '8 أرقام تبدأ بـ 3 أو 5 أو 6 أو 7'],
    BH: ['البحرين', '973', /^(?:3[0-9]|6[3-7])[0-9]{6}$/, '36123456', '8 أرقام تبدأ بـ 3 أو من 63 إلى 67'],
    OM: ['عُمان', '968', /^(?:7[126789]|9[0-9])[0-9]{6}$/, '92123456', '8 أرقام تبدأ بـ 7 أو 9']
  };

  // code هو الدولة المختارة، ويغلبه مفتاح الدولة إن كُتب مع + أو 00
  function phoneAny(input, code) {
    var raw = latin(input).replace(/[^0-9+]/g, '');
    var intl = /^(?:\+|00)/.test(raw);
    var d = raw.replace(/\+/g, '').replace(/^0+/, '');
    if (intl) code = Object.keys(PHONES).filter(function (k) { return d.indexOf(PHONES[k][1]) === 0; })[0];
    var c = PHONES[code];
    if (!c) return null;
    if (d.indexOf(c[1]) === 0) d = d.slice(c[1].length).replace(/^0+/, '');
    return c[2].test(d) ? { value: '+' + c[1] + d, country: c[0] } : null;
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

  // ضريبة القيمة المضافة بأصغر وحدة. mode: 'add' تضاف على المبلغ، 'incl' المبلغ شاملها. الافتراضي 15٪ وخانتان
  function vat(input, mode, rate, d) {
    if (rate === undefined) rate = 15;
    if (d === undefined) d = 2;
    var h = toMinor(input, d);
    if (h === null || h >= 1e12 * Math.pow(10, d) || !(rate >= 0 && rate <= 100)) return null;
    var H = BigInt(h), r = BigInt(Math.round(rate * 100)), full = BigInt(10000) + r, two = BigInt(2);
    var net = mode === 'incl' ? Number((H * BigInt(20000) + full) / (two * full)) : h;
    var tax = mode === 'incl' ? h - net : Number((H * r + BigInt(5000)) / BigInt(10000));
    var f = function (x) { return (x / Math.pow(10, d)).toFixed(d); };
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
    var country = box.querySelector('[name="country"]'), rateBox = box.querySelector('[name="rate"]');
    var cur = null, rate = 15;
    function run() {
      var mode = box.querySelector('[name="mode"]:checked').value;
      var parts = country.value.split(':'), custom = parts[0] === '';
      rateBox.parentNode.hidden = !custom;
      rate = custom ? Number(latin(rateBox.value).replace(/٫/g, '.').replace(/[%٪\s]/g, '') || NaN) : Number(parts[0]);
      var code = parts[1] || '', d = code ? CURRENCIES[code].d : 2;
      cur = inp.value.trim() ? vat(inp.value, mode, rate, d) : null;
      res.hidden = !cur;
      out.className = inp.value.trim() && !cur ? 'no' : '';
      out.textContent = inp.value.trim() && !cur ? (rate >= 0 && rate <= 100 ? 'اكتب مبلغاً بالأرقام، مثل 100' : 'اكتب نسبة الضريبة من 0 إلى 100') : '';
      box.querySelector('[data-k="label"]').textContent = rate >= 0 ? 'الضريبة ' + rate + '%' : 'الضريبة';
      out.hidden = !out.textContent;
      if (!cur) return;
      res.querySelector('[data-k="net"]').textContent = cur.net;
      res.querySelector('[data-k="vat"]').textContent = cur.vat;
      res.querySelector('[data-k="total"]').textContent = cur.total;
      res.querySelector('[data-k="words"]').textContent = code ? tafqit(cur.total, code) || '' : '';
    }
    box.addEventListener('input', run);
    box.addEventListener('change', run);
    copyBtn(box.querySelector('[data-copy]'), function () { return 'المبلغ قبل الضريبة: ' + cur.net + '\nالضريبة ' + rate + '٪: ' + cur.vat + '\nالإجمالي: ' + cur.total; });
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

  var api = { vat: vat, ibanAny: ibanAny, phoneAny: phoneAny, IBANS: IBANS, PHONES: PHONES, CURRENCIES: CURRENCIES, waLink: waLink, normalize: normalize, hijri: hijri, latin: latin, tafqit: tafqit, iban: iban, phone: phone, saudiId: saudiId, zatca: zatca };
  root.SLive = api;

  // ربط الصفحة: <div class="lt" data-tool="...">
  var box = root.document && root.document.querySelector('.lt[data-tool]');
  if (!box) return;
  if (box.getAttribute('data-tool') === 'zatca') { wireZatca(box); return; }
  if (box.getAttribute('data-tool') === 'vat') { wireVat(box); return; }
  if (box.getAttribute('data-tool') === 'wa') { wireWa(box); return; }
  var pick = box.querySelector('select');
    var inp = box.querySelector('input,textarea'), out = box.querySelector('output'), copy = box.querySelector('[data-copy]');
  var kind = box.getAttribute('data-tool');
  var show = {
    tafqit: function (v) { var r = tafqit(v, pick.value); return r === null ? [false, 'اكتب مبلغاً بالأرقام، مثل 1250.50'] : r === 'range' ? [false, 'المبلغ أكبر من المدى المدعوم (أقل من ألف مليار)'] : [true, r, r]; },
    iban: function (v) { var r = ibanAny(v); return r.valid ? [true, '✓ صيغة الآيبان صحيحة (' + r.country + ')', r.value] : [false, '✗ غير صحيح' + (r.country ? ' (' + r.country + ')' : '') + ': ' + r.reason]; },
    phone: function (v) { var r = phoneAny(v, pick.value), c = PHONES[pick.value]; return r ? [true, r.value + ' — ' + r.country, r.value] : [false, '✗ ليس رقم جوال صحيحاً. في ' + c[0] + ': ' + c[4]]; },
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
  if (pick) pick.addEventListener('change', function () { if (kind === 'phone') inp.placeholder = PHONES[pick.value][3]; run(); });
  if (copy) copy.addEventListener('click', function () {
    var done = function () { copy.textContent = 'تم النسخ ✓'; setTimeout(function () { copy.textContent = 'نسخ الناتج'; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(value).then(done, function () { copy.textContent = 'حدّد النص وانسخه'; });
  });
  run();
})(typeof window !== 'undefined' ? window : globalThis);
