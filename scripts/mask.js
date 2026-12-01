// إخفاء البيانات الحساسة قبل إرسال النص لأي نموذج، ثم إرجاعها في الرد. كل شيء في المتصفح.
// تختبره scripts/test-mask.mjs
(function (root) {
  var D = '[0-9٠-٩۰-۹]';
  var latin = function (s) {
    return s.replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x660); })
      .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x6F0); });
  };
  var luhn = function (n) {
    var sum = 0;
    for (var i = 0; i < n.length; i++) {
      var v = Number(n[n.length - 1 - i]);
      if (i % 2) { v *= 2; if (v > 9) v -= 9; }
      sum += v;
    }
    return sum % 10 === 0;
  };
  var SEP = '[ .\\-]{0,2}'; // مسافة أو نقطة أو شرطة، حتى اثنتين
  var many = function (n) { return '(?:' + SEP + D + '){' + n + '}'; };
  // الترتيب مهم: الأوضح أولاً
  var RULES = [
    { key: 'إيميل', re: /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g },
    { key: 'آيبان', re: new RegExp('SA' + many(2) + '(?:' + SEP + '[0-9A-Za-z٠-٩]){20}(?![0-9A-Za-z])', 'gi') },
    { key: 'جوال', re: new RegExp('\\(?(?:\\+|00)?(?:966|٩٦٦)\\)?' + SEP + '(?:\\(?[0٠]\\)?' + SEP + ')?[5٥]' + many(8) + '(?!' + D + ')', 'g') },
    { key: 'جوال', re: new RegExp('[0٠]' + SEP + '[5٥]' + many(8) + '(?!' + D + ')', 'g') },
    { key: 'بطاقة', re: new RegExp(D + many('12,18') + '(?!' + D + ')', 'g'), check: function (m) { var n = latin(m).replace(/\D/g, ''); return n.length >= 13 && n.length <= 19 && luhn(n); } },
    { key: 'هوية', re: new RegExp('[12١٢]' + D + '{9}(?!' + D + ')', 'g') },
    // جوال بدون صفر (551234567) وهاتف ثابت (0112345678)
    { key: 'جوال', re: new RegExp('[5٥]' + D + '{8}(?!' + D + ')', 'g') },
    { key: 'هاتف', re: new RegExp('[0٠][1١]' + SEP + '[1-7١-٧]' + many(7) + '(?!' + D + ')', 'g') },
  ];

  function mask(text) {
    var map = [], seen = {}, count = {};
    var out = String(text);
    RULES.forEach(function (r) {
      out = out.replace(r.re, function (m) {
        var offset = arguments[arguments.length - 2], whole = arguments[arguments.length - 1];
        // لا نقتطع جزءاً من رقم أو كلمة لاتينية أطول
        if (r.key !== 'إيميل' && offset > 0 && /[0-9A-Za-z٠-٩۰-۹]/.test(whole.charAt(offset - 1))) return m;
        if (r.check && !r.check(m)) return m;
        var id = r.key + '|' + latin(m).replace(/[ .\-()]/g, '').toLowerCase();
        if (!seen[id]) {
          count[r.key] = (count[r.key] || 0) + 1;
          seen[id] = '[' + r.key + count[r.key] + ']';
          map.push({ token: seen[id], value: m, type: r.key });
        }
        return seen[id];
      });
    });
    return { text: out, map: map };
  }

  function restore(text, map) {
    var out = String(text);
    map.forEach(function (x) { out = out.split(x.token).join(x.value); });
    return out;
  }

  root.SMask = { mask: mask, restore: restore };

  var box = root.document && root.document.querySelector('.mk');
  if (!box) return;
  var $ = function (i) { return root.document.getElementById(i); };
  var current = [];
  function back() { $('real').value = restore($('reply').value, current); }
  function run() {
    var r = mask($('in').value);
    current = r.map;
    $('out').value = r.text;
    var by = {};
    r.map.forEach(function (x) { by[x.type] = (by[x.type] || 0) + 1; });
    $('found').textContent = !$('in').value ? '' : r.map.length ? 'أخفينا: ' + Object.keys(by).map(function (k) { return k + ' ' + by[k]; }).join('، ') : 'لم نجد أرقاماً أو إيميلات نعرفها. راجع النص بنفسك.';
    back();
  }
  function copier(btn, field) {
    var label = btn.textContent;
    btn.addEventListener('click', function () {
      var done = function () { btn.textContent = 'تم النسخ ✓'; setTimeout(function () { btn.textContent = label; }, 1500); };
      if (root.navigator.clipboard) root.navigator.clipboard.writeText($(field).value).then(done, function () { $(field).select(); });
      else $(field).select();
    });
  }
  $('in').addEventListener('input', run);
  $('reply').addEventListener('input', back);
  copier($('copyOut'), 'out');
  copier($('copyReal'), 'real');
  $('clear').addEventListener('click', function () { $('in').value = ''; $('reply').value = ''; run(); });
  run();
})(typeof window !== 'undefined' ? window : globalThis);
