// منظّف بيانات العملاء: يقرأ CSV (أو نصاً ملصوقاً من Excel)، يوحّد الجوالات والإيميلات والأسماء، ويشيل التكرار.
// كل شي في المتصفح، وما يطلع الملف من جهازك. تختبره scripts/test-clean-spell.mjs
(function (root) {
  'use strict';

  var EAST = '٠١٢٣٤٥٦٧٨٩', PERSIAN = '۰۱۲۳۴۵۶۷۸۹';
  function latin(s) {
    return String(s == null ? '' : s).replace(/[٠-٩۰-۹]/g, function (d) { var i = EAST.indexOf(d); return String(i > -1 ? i : PERSIAN.indexOf(d)); });
  }

  // CSV: يعرف الفاصل (فاصلة، فاصلة منقوطة، تاب) ويحترم علامات التنصيص.
  function sniff(text) {
    var line = text.split(/\r?\n/)[0] || '';
    var best = ',', n = -1;
    [',', ';', '\t', '،'].forEach(function (c) { var k = line.split(c).length; if (k > n) { n = k; best = c; } });
    return best;
  }
  function parse(text, sep) {
    text = String(text || '').replace(/^﻿/, '');
    sep = sep || sniff(text);
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"' && cell === '') q = true;
      else if (ch === sep) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); cell = '';
        if (row.some(function (c) { return c.trim() !== ''; })) rows.push(row);
        row = [];
      } else cell += ch;
    }
    row.push(cell);
    if (row.some(function (c) { return c.trim() !== ''; })) rows.push(row);
    return rows;
  }
  function toCsv(rows) {
    // BOM حتى يفتحه Excel بالعربي صح
    return '﻿' + rows.map(function (r) {
      return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n\r]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(',');
    }).join('\r\n');
  }

  // الجوالات: السعودية والخليج، بأي صيغة (05، 5، 966، +966، 00966، أرقام عربية، مسافات وشرطات)
  var PHONES = {
    SA: ['966', /^5[0-9]{8}$/], AE: ['971', /^5[0-9]{8}$/], KW: ['965', /^[569][0-9]{7}$/],
    QA: ['974', /^[3567][0-9]{7}$/], BH: ['973', /^(?:3[0-9]|6[3-7])[0-9]{6}$/], OM: ['968', /^(?:7[126789]|9[0-9])[0-9]{6}$/]
  };
  function phone(input, home) {
    var raw = latin(input).replace(/[^0-9+]/g, '');
    if (!raw) return null;
    var intl = /^(?:\+|00)/.test(raw);
    var d = raw.replace(/\+/g, '').replace(/^00/, '');
    var keys = Object.keys(PHONES);
    var hit = keys.filter(function (k) { return d.indexOf(PHONES[k][0]) === 0 && PHONES[k][1].test(d.slice(PHONES[k][0].length).replace(/^0+/, '')); })[0];
    if (hit) return '+' + PHONES[hit][0] + d.slice(PHONES[hit][0].length).replace(/^0+/, '');
    if (intl) return null;
    var c = PHONES[home || 'SA'];
    d = d.replace(/^0+/, '');
    return c && c[1].test(d) ? '+' + c[0] + d : null;
  }

  function email(input) {
    var s = latin(input).trim().toLowerCase().replace(/\s+/g, '').replace(/[،,;]+$/, '');
    return /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(s) ? s : null;
  }

  // الاسم: يشيل التشكيل والتطويل والمسافات الزائدة والرموز، ويلصق «عبد ال…» لتصير «عبدال…» مثل السجلات الرسمية. ما يغيّر الحروف.
  function name(input) {
    var s = String(input == null ? '' : input)
      .replace(/[ً-ٰٟ]/g, '').replace(/ـ/g, '')
      .replace(/[​-‏‪-‮⁦-⁩﻿]/g, '')
      .replace(/[^\p{L}\p{M}\s.'-]/gu, ' ')
      .replace(/\s+/g, ' ').trim();
    s = s.replace(/(^|\s)عبد\s+ال/g, '$1عبدال');
    return s.replace(/(^|\s)([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
  }

  // يخمّن نوع كل عمود من عنوانه أو من محتواه
  var HINTS = {
    phone: /جوال|هاتف|موبايل|تلفون|رقم|واتس|mobile|phone|tel|whats/i,
    email: /ايميل|إيميل|بريد|email|e-mail|mail/i,
    name: /اسم|الاسم|name|العميل/i
  };
  function guess(rows, hasHeader) {
    var head = hasHeader ? rows[0] : [];
    var body = hasHeader ? rows.slice(1) : rows;
    var cols = Math.max.apply(null, rows.map(function (r) { return r.length; }).concat([0]));
    var out = [];
    for (var c = 0; c < cols; c++) {
      var h = String(head[c] || ''), kind = '';
      var vals = body.map(function (r) { return r[c] || ''; }).filter(function (v) { return v.trim(); }).slice(0, 50);
      var share = function (f) { return vals.length ? vals.filter(f).length / vals.length : 0; };
      if (share(function (v) { return email(v); }) > 0.6) kind = 'email';
      else if (share(function (v) { return phone(v); }) > 0.6) kind = 'phone';
      else if (HINTS.email.test(h)) kind = 'email';
      else if (HINTS.phone.test(h) && !/هوية|سجل|آيبان|ايبان|iban|id/i.test(h)) kind = 'phone';
      else if (HINTS.name.test(h)) kind = 'name';
      out.push(kind);
    }
    return out;
  }

  // ينظّف كل الصفوف، ويشيل المكرر بالجوال أو الإيميل، ويرجع إحصاء بالتعديلات
  function clean(rows, opts) {
    opts = opts || {};
    var hasHeader = opts.header !== false;
    var kinds = opts.kinds || guess(rows, hasHeader);
    var head = hasHeader ? rows[0].slice() : null;
    var body = hasHeader ? rows.slice(1) : rows;
    var st = { rows: body.length, phones: 0, badPhones: 0, emails: 0, badEmails: 0, names: 0, dupes: 0, kept: 0 };
    var seen = {}, out = [], bad = [];
    body.forEach(function (r, i) {
      var row = r.map(function (v) { return String(v == null ? '' : v).trim(); });
      var keys = [], problem = [];
      kinds.forEach(function (k, c) {
        var v = row[c] || '';
        if (!v) return;
        if (k === 'phone') {
          var p = phone(v, opts.country);
          if (p) { if (p !== v) st.phones++; row[c] = p; keys.push('p' + p); } else { st.badPhones++; problem.push('جوال غير صحيح'); }
        } else if (k === 'email') {
          var e = email(v);
          if (e) { if (e !== v) st.emails++; row[c] = e; keys.push('e' + e); } else { st.badEmails++; problem.push('إيميل غير صحيح'); }
        } else if (k === 'name') {
          var n = name(v);
          if (n !== v) st.names++;
          row[c] = n;
        }
      });
      if (opts.dedupe !== false && keys.some(function (k) { return seen[k]; })) { st.dupes++; return; }
      keys.forEach(function (k) { seen[k] = true; });
      if (problem.length) bad.push({ line: i + (hasHeader ? 2 : 1), why: problem.join('، ') });
      out.push(row);
    });
    st.kept = out.length;
    return { rows: head ? [head].concat(out) : out, kinds: kinds, stats: st, bad: bad };
  }

  root.SuyaqClean = { parse: parse, toCsv: toCsv, phone: phone, email: email, name: name, guess: guess, clean: clean, latin: latin };

  if (typeof document === 'undefined') return;
  var box = document.querySelector('[data-clean]');
  if (!box) return;
  var $ = function (s) { return box.querySelector(s); };
  var last = null, fname = 'عملاء';
  var fmt = function (n) { return n.toLocaleString('ar-SA-u-nu-latn'); };
  var LABEL = { phone: 'جوال', email: 'إيميل', name: 'اسم', '': 'بدون تعديل' };

  function render(text) {
    var rows = parse(text);
    if (!rows.length) { $('#res').hidden = true; return; }
    var hasHeader = $('#hdr').checked;
    var kinds = guess(rows, hasHeader);
    // اختيار نوع كل عمود يدوياً
    var cols = $('#cols');
    var prev = Array.prototype.map.call(cols.querySelectorAll('select'), function (s) { return s.value; });
    if (cols.getAttribute('data-n') === String(kinds.length) && prev.length) kinds = prev;
    cols.setAttribute('data-n', String(kinds.length));
    cols.textContent = '';
    kinds.forEach(function (k, c) {
      var w = document.createElement('label');
      var t = hasHeader ? (rows[0][c] || 'عمود ' + (c + 1)) : 'عمود ' + (c + 1);
      w.textContent = t + ': ';
      var s = document.createElement('select');
      ['', 'phone', 'email', 'name'].forEach(function (v) { var o = document.createElement('option'); o.value = v; o.textContent = LABEL[v]; if (v === k) o.selected = true; s.appendChild(o); });
      w.appendChild(s); cols.appendChild(w);
    });
    last = clean(rows, { header: hasHeader, kinds: kinds, dedupe: $('#dup').checked, country: $('#cc').value });
    var s = last.stats;
    $('#s1').textContent = fmt(s.rows); $('#s2').textContent = fmt(s.kept); $('#s3').textContent = fmt(s.dupes);
    $('#s4').textContent = fmt(s.phones + s.emails + s.names);
    $('#bad').textContent = last.bad.length ? 'تحتاج مراجعة: ' + last.bad.slice(0, 30).map(function (b) { return 'سطر ' + fmt(b.line) + ' (' + b.why + ')'; }).join(' · ') + (last.bad.length > 30 ? ' …' : '') : '';
    var tb = $('#prev'); tb.textContent = '';
    last.rows.slice(0, 8).forEach(function (r, i) {
      var tr = document.createElement('tr');
      r.forEach(function (v) { var td = document.createElement(i === 0 && hasHeader ? 'th' : 'td'); td.textContent = v; tr.appendChild(td); });
      tb.appendChild(tr);
    });
    $('#res').hidden = false;
  }

  var src = '';
  function go() { if (src) render(src); }
  $('#file').addEventListener('change', function (e) {
    var f = e.target.files[0];
    if (!f) return;
    if (/\.xlsx?$/i.test(f.name)) { $('#bad').textContent = 'احفظ الملف من Excel بصيغة CSV UTF-8 ثم ارفعه، أو انسخ الجدول والصقه تحت.'; $('#res').hidden = false; return; }
    fname = f.name.replace(/\.[^.]+$/, '');
    var r = new FileReader();
    r.onload = function () { src = String(r.result); $('#paste').value = ''; $('#cols').setAttribute('data-n', ''); go(); };
    r.readAsText(f, 'utf-8');
  });
  $('#paste').addEventListener('input', function () { src = this.value; $('#cols').setAttribute('data-n', ''); go(); });
  box.addEventListener('change', function (e) { if (e.target.id !== 'file') go(); });
  $('#dl').addEventListener('click', function () {
    if (!last) return;
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([toCsv(last.rows)], { type: 'text/csv;charset=utf-8' }));
    a.download = fname + '-نظيف.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  });
  $('#ex').addEventListener('click', function () {
    $('#paste').value = 'الاسم,الجوال,الإيميل\nمحمَّد  العتيبي,0551234567,Mohammed@Gmail.com \nعبد الله الشمري,٠٥٠٩٨٧٦٥٤٣,abdullah@mail.com\nمحمد العتيبي,+966 55 123 4567,\nسارة,9665012,sara@mail\nعبـــدالرحمن,00966561112233,ABDULRAHMAN@MAIL.COM';
    $('#paste').dispatchEvent(new Event('input'));
  });
})(typeof window !== 'undefined' ? window : globalThis);
