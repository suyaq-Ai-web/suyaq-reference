// مولد صور المتجر: لقطات التطبيق + عنوان عربي ← صور بمقاسات آبل وقوقل (JPEG بدون شفافية).
// المقاسات من App Store Connect Help ومساعدة Play Console (فُحصت 1-12-2026). تختبره scripts/test-launch.mjs
(function (root) {
  'use strict';
  var TARGETS = {
    iphone: { w: 1206, h: 2622, dir: 'iPhone-6.3', name: 'آيفون 6.3 بوصة', note: 'مطلوب في آبل' },
    iphonebig: { w: 1320, h: 2868, dir: 'iPhone-6.9', name: 'آيفون 6.9 بوصة', note: 'اختياري للشاشة الكبيرة' },
    ipad: { w: 2064, h: 2752, dir: 'iPad-13', name: 'آيباد 13 بوصة', note: 'مطلوب إذا تطبيقك يدعم الآيباد' },
    play: { w: 1080, h: 1920, dir: 'GooglePlay-phone', name: 'جوال Google Play', note: 'من صورتين إلى 8' },
  };
  var FEATURE = { w: 1024, h: 500 };

  // حجم الصورة الناتجة: يتبع اتجاه اللقطة (طولية أو عرضية)
  function sizeFor(key, land) { var t = TARGETS[key]; return land ? [t.h, t.w] : [t.w, t.h]; }

  // لف النص على أسطر لا تتجاوز العرض
  function wrap(measure, text, max, lines) {
    var words = String(text).trim().split(/\s+/).filter(Boolean), out = [], cur = '';
    words.forEach(function (w) {
      var next = cur ? cur + ' ' + w : w;
      if (cur && measure(next) > max) { out.push(cur); cur = w; } else cur = next;
    });
    if (cur) out.push(cur);
    if (out.length > lines) { out = out.slice(0, lines); out[lines - 1] += '…'; }
    return out;
  }

  function light(hex) {
    var n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) > 150;
  }

  // لقطة جوال لمقاس آيباد (أو العكس): المتاجر تطلب صوراً من التطبيق على الجهاز نفسه
  function mismatch(w, h, key) {
    var r = Math.max(w, h) / Math.min(w, h);
    return key === 'ipad' ? r > 1.6 : key.indexOf('iphone') === 0 ? r < 1.6 : false;
  }

  root.SShots = { TARGETS: TARGETS, FEATURE: FEATURE, sizeFor: sizeFor, wrap: wrap, light: light, mismatch: mismatch };

  var doc = root.document, form = doc && doc.getElementById('shf');
  if (!form) return;
  var $ = function (i) { return doc.getElementById(i); }, K = root.SKit;
  var items = [];
  var el = function (t, c, x) { var e = doc.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

  function opts() {
    return { bg: $('bg').value, font: $('font').value, frame: $('frame').checked, bottom: $('pos').value === 'bottom' };
  }
  function round(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function lines(g, text, size, weight, family, max, count) {
    g.font = weight + ' ' + size + 'px ' + family;
    return wrap(function (s) { return g.measureText(s).width; }, text, max, count);
  }
  // اللقطة داخل المساحة، بإطار جهاز عام (بدون شعارات)
  function device(g, bmp, x, y, w, h, o, unit) {
    var border = o.frame ? unit * 0.018 : 0;
    var s = Math.min((w - border * 2) / bmp.width, (h - border * 2) / bmp.height);
    var sw = bmp.width * s, sh = bmp.height * s, fx = x + (w - sw) / 2 - border, fy = y + (h - sh) / 2 - border;
    var radius = unit * 0.055;
    g.save();
    g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = unit * 0.05; g.shadowOffsetY = unit * 0.018;
    round(g, fx, fy, sw + border * 2, sh + border * 2, radius + border); g.fillStyle = o.frame ? '#101213' : o.bg; g.fill();
    g.restore();
    g.save(); round(g, fx + border, fy + border, sw, sh, radius); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, fx + border, fy + border, sw, sh); g.restore();
  }
  function text(g, o, title, sub, cx, top, max, titleSize, subSize) {
    var color = light(o.bg) ? '#10201a' : '#ffffff';
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'top';
    g.direction = /[؀-ۿ]/.test(title + sub) ? 'rtl' : 'ltr';
    var y = top;
    lines(g, title, titleSize, 700, o.font, max, 2).forEach(function (l) { g.fillText(l, cx, y); y += titleSize * 1.4; });
    if (sub) {
      g.globalAlpha = 0.86;
      lines(g, sub, subSize, 500, '"IBM Plex Sans Arabic", sans-serif', max, 2).forEach(function (l) { g.fillText(l, cx, y + subSize * 0.3); y += subSize * 1.55; });
      g.globalAlpha = 1;
    }
  }
  function render(item, key) {
    var o = opts(), land = item.bmp.width > item.bmp.height, size = sizeFor(key, land), W = size[0], H = size[1];
    var c = doc.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d'), unit = Math.min(W, H);
    g.fillStyle = o.bg; g.fillRect(0, 0, W, H);
    var has = item.title.trim() || item.sub.trim(), m = unit * 0.07;
    // عنوان كبير يُقرأ من صفحة المتجر، ومساحته تُحسب من عدد أسطره
    var ts = land ? unit * 0.08 : Math.min(unit * 0.1, H * 0.048), ss = ts * 0.52;
    var th = 0;
    if (has) {
      th = lines(g, item.title, ts, 700, o.font, W - m * 2, 2).length * ts * 1.4;
      if (item.sub.trim()) th += ss * 0.3 + lines(g, item.sub, ss, 500, '"IBM Plex Sans Arabic", sans-serif', W - m * 2, 2).length * ss * 1.55;
    }
    var band = has ? Math.max(H * (land ? 0.24 : 0.16), th + unit * 0.08) : H * 0.04;
    var ay = o.bottom ? m * 0.8 : band, ah = H - band - m * 0.8;
    device(g, item.bmp, m, ay, W - m * 2, ah, o, unit);
    if (has) text(g, o, item.title, item.sub, W / 2, (o.bottom ? H - band : 0) + (band - th) / 2, W - m * 2, ts, ss);
    return c;
  }
  function feature() {
    var o = opts(), item = items[0], c = doc.createElement('canvas'); c.width = FEATURE.w; c.height = FEATURE.h;
    var g = c.getContext('2d'); g.fillStyle = o.bg; g.fillRect(0, 0, c.width, c.height);
    device(g, item.bmp, 60, 40, 330, 420, o, 500);
    var title = $('appname').value.trim() || item.title, sub = $('appname').value.trim() ? item.title : item.sub;
    text(g, o, title, sub, 720, 150, 540, 62, 30);
    return c;
  }
  var jpeg = function (c) { return new Promise(function (ok, no) { c.toBlob(function (b) { if (!b) return no(new Error('blob')); b.arrayBuffer().then(function (a) { ok(new Uint8Array(a)); }, no); }, 'image/jpeg', 0.92); }); };

  var timer;
  function redraw() {
    root.clearTimeout(timer);
    timer = root.setTimeout(function () {
      var key = $('pvsize').value;
      items.forEach(function (it) {
        var src = render(it, key), v = it.view;
        v.width = Math.round(src.width / 4); v.height = Math.round(src.height / 4);
        v.getContext('2d').drawImage(K.shrink(src, src.width, src.height, v.width, v.height), 0, 0, v.width, v.height);
      });
    }, 150);
  }
  function list() {
    var box = $('items'); box.textContent = '';
    items.forEach(function (it, i) {
      var li = el('li', 'shot'), fields = el('div', 'fields');
      it.view = el('canvas'); it.view.setAttribute('role', 'img'); it.view.setAttribute('aria-label', 'معاينة الصورة ' + (i + 1));
      var field = function (key, label, ph, max) {
        var l = el('label', null, label), inp = el('input'); inp.type = 'text'; inp.maxLength = max; inp.placeholder = ph; inp.value = it[key];
        inp.addEventListener('input', function () { it[key] = inp.value; redraw(); }); l.appendChild(inp); fields.appendChild(l);
      };
      field('title', 'العنوان ' + (i + 1), 'مثال: كل مهامك في مكان واحد', 60);
      field('sub', 'سطر توضيحي (اختياري)', 'مثال: رتّب يومك بضغطة', 80);
      var row = el('div', 'rowbtns');
      var act = function (label, fn, off) { var b = el('button', 'btn', label); b.type = 'button'; b.disabled = !!off; b.addEventListener('click', fn); row.appendChild(b); };
      act('قدّمها', function () { items.splice(i - 1, 0, items.splice(i, 1)[0]); list(); }, i === 0);
      act('أخّرها', function () { items.splice(i + 1, 0, items.splice(i, 1)[0]); list(); }, i === items.length - 1);
      act('احذف', function () { items.splice(i, 1); list(); });
      fields.appendChild(row); li.append(it.view, fields); box.appendChild(li);
    });
    $('make').disabled = !items.length;
    $('count').textContent = items.length ? items.length + ' من 10' : '';
    redraw();
  }
  K.drop($('zone'), $('file'), function (files, bad) {
    var room = 10 - items.length, take = files.slice(0, room);
    $('msg').textContent = bad ? 'بعض الملفات ليست صوراً وتخطيناها.' : files.length > room ? 'الحد 10 صور، أخذنا الأولى.' : '';
    Promise.all(take.map(function (f) { return root.createImageBitmap(f); })).then(function (b) {
      b.forEach(function (x) { items.push({ bmp: x, title: '', sub: '' }); });
      list();
    }, function () { $('msg').textContent = 'تعذّر فتح إحدى الصور.'; });
  });
  form.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); });
  form.addEventListener('input', redraw);
  form.addEventListener('change', redraw);
  Array.prototype.forEach.call(doc.querySelectorAll('[data-bg]'), function (b) { b.addEventListener('click', function () { $('bg').value = b.getAttribute('data-bg'); redraw(); }); });
  if (doc.fonts) Promise.all([doc.fonts.load('700 40px "Reem Kufi"'), doc.fonts.load('700 40px "IBM Plex Sans Arabic"'), doc.fonts.load('500 20px "IBM Plex Sans Arabic"')]).then(redraw, function () {});
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var keys = Object.keys(TARGETS).filter(function (k) { return $('t-' + k).checked; }), wantF = $('t-feature').checked;
    if (!items.length || (!keys.length && !wantF)) { $('msg').textContent = 'أضف صورة واختر مقاساً واحداً على الأقل.'; return; }
    var btn = $('make'), label = btn.textContent; btn.disabled = true;
    var files = [], jobs = [];
    keys.forEach(function (k) { items.forEach(function (it, i) { jobs.push(function () { return jpeg(render(it, k)).then(function (d) { files.push({ name: TARGETS[k].dir + '/' + String(i + 1).padStart(2, '0') + '.jpg', data: d }); }); }); }); });
    if (wantF) jobs.push(function () { return jpeg(feature()).then(function (d) { files.push({ name: 'GooglePlay-feature/feature-1024x500.jpg', data: d }); }); });
    var done = 0;
    jobs.reduce(function (p, job) { return p.then(job).then(function () { btn.textContent = 'أجهّز ' + (++done) + ' من ' + jobs.length + '…'; return new Promise(function (r) { root.setTimeout(r, 0); }); }); }, Promise.resolve())
      .then(function () {
        K.download('store-screenshots.zip', K.zip(files));
        var warn = keys.indexOf('play') > -1 && items.length < 2 ? ' ⚠️ قوقل تطلب صورتين على الأقل.' : '';
        if (keys.some(function (k) { return items.some(function (it) { return mismatch(it.bmp.width, it.bmp.height, k); }); })) warn += ' ⚠️ بعض اللقطات من جهاز مختلف عن المقاس المختار. المتاجر تطلب لقطات من تطبيقك على الجهاز نفسه: لقطات آيباد لصور الآيباد، ولقطات آيفون لصور الآيفون.';
        $('msg').textContent = 'نزلت ' + files.length + ' صورة.' + warn;
      }).catch(function () { $('msg').textContent = 'تعذّر إنشاء الصور. قلل عدد المقاسات وجرّب.'; })
      .then(function () { btn.disabled = false; btn.textContent = label; });
  });
  list();
})(typeof window !== 'undefined' ? window : globalThis);
