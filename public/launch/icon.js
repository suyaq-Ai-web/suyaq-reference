// مولد أيقونات التطبيق: صورة واحدة ← كل المقاسات في ملف ZIP. تختبره scripts/test-launch.mjs
(function (root) {
  'use strict';
  // [المسار، المقاس، بقناة شفافية؟]
  var LIST = [
    ['آبل-AppStore/AppStore-1024.png', 1024, false],
    ['Xcode/AppIcon.appiconset/AppIcon-1024.png', 1024, false],
    ['قوقل-GooglePlay/play-icon-512.png', 512, true],
    ['Android/mipmap-mdpi/ic_launcher.png', 48, true],
    ['Android/mipmap-hdpi/ic_launcher.png', 72, true],
    ['Android/mipmap-xhdpi/ic_launcher.png', 96, true],
    ['Android/mipmap-xxhdpi/ic_launcher.png', 144, true],
    ['Android/mipmap-xxxhdpi/ic_launcher.png', 192, true],
    ['موقع-Web/favicon-32.png', 32, true],
    ['موقع-Web/apple-touch-icon.png', 180, false],
    ['موقع-Web/icon-192.png', 192, true],
    ['موقع-Web/icon-512.png', 512, true],
  ];
  var CONTENTS = JSON.stringify({ images: [{ filename: 'AppIcon-1024.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }], info: { author: 'xcode', version: 1 } }, null, 2) + '\n';
  var README = [
    'حزمة أيقونات من سِياق (suyaq.com)',
    '',
    'آبل-AppStore/AppStore-1024.png : أيقونة 1024 بدون شفافية.',
    'Xcode/AppIcon.appiconset : استبدل بها المجلد نفسه داخل Assets.xcassets.',
    'قوقل-GooglePlay/play-icon-512.png : أيقونة صفحة التطبيق في Google Play (مربعة، وقوقل تدوّر الزوايا).',
    'Android/mipmap-* : انسخ المجلدات داخل res. للأيقونة التكيفية استخدم Image Asset في Android Studio.',
    'موقع-Web : favicon وأيقونات المانيفست.',
    '',
    'لا تدوّر الزوايا بنفسك: المتاجر تدوّرها.',
  ].join('\n');

  root.SIcon = { LIST: LIST, CONTENTS: CONTENTS, README: README };

  var doc = root.document, form = doc && doc.getElementById('icf');
  if (!form) return;
  var $ = function (i) { return doc.getElementById(i); }, K = root.SKit;
  var img = null;

  function paint(size) {
    var c = doc.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = $('bg').value; g.fillRect(0, 0, size, size);
    if (!img) return c;
    var pad = Number($('pad').value) / 100, box = size * (1 - pad * 2);
    var cover = $('fit').value === 'cover';
    var s = (cover ? Math.max : Math.min)(box / img.width, box / img.height);
    var w = img.width * s, h = img.height * s;
    var src = K.shrink(img, img.width, img.height, Math.ceil(w), Math.ceil(h));
    g.save(); g.beginPath(); g.rect((size - box) / 2, (size - box) / 2, box, box); g.clip();
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, (size - w) / 2, (size - h) / 2, w, h);
    g.restore();
    return c;
  }
  function preview() {
    ['pv1', 'pv2', 'pv3'].forEach(function (id) { var v = $(id), g = v.getContext('2d'); g.clearRect(0, 0, v.width, v.height); g.drawImage(paint(512), 0, 0, v.width, v.height); });
    $('make').disabled = !img;
  }
  K.drop($('zone'), $('file'), function (files, bad) {
    if (!files.length) { $('msg').textContent = bad ? 'اختر صورة PNG أو JPG أو WebP.' : ''; return; }
    root.createImageBitmap(files[0]).then(function (b) {
      img = b;
      var m = [];
      if (Math.max(b.width, b.height) < 1024) m.push('⚠️ صورتك ' + b.width + '×' + b.height + '. الأفضل 1024×1024 أو أكبر حتى ما تطلع مغبشة.');
      if (Math.abs(b.width - b.height) > 2) m.push('الصورة مو مربعة: اختر «املأ المربع» أو «احتواء».');
      $('msg').textContent = m.join(' ') || 'تمام، المقاس مناسب (' + b.width + '×' + b.height + ').';
      preview();
    }, function () { $('msg').textContent = 'تعذّر فتح الصورة.'; });
  });
  form.addEventListener('input', preview);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!img) return;
    var btn = $('make'), label = btn.textContent;
    btn.disabled = true; btn.textContent = 'أجهّز المقاسات…';
    var files = [{ name: 'Xcode/AppIcon.appiconset/Contents.json', data: CONTENTS }, { name: 'اقرأني.txt', data: README }];
    LIST.reduce(function (p, x) {
      return p.then(function () {
        var c = paint(x[1]), d = c.getContext('2d').getImageData(0, 0, x[1], x[1]).data;
        return K.png(d, x[1], x[1], x[2]).then(function (bytes) { files.push({ name: x[0], data: bytes }); });
      });
    }, Promise.resolve()).then(function () {
      K.download('app-icons.zip', K.zip(files));
      var play = files.filter(function (f) { return /play-icon/.test(f.name); })[0];
      $('msg').textContent = 'نزلت الحزمة: ' + LIST.length + ' صورة.' + (play.data.length > 1024 * 1024 ? ' ⚠️ أيقونة قوقل أكبر من 1 ميجا، بسّط التصميم.' : '');
    }).catch(function () { $('msg').textContent = 'تعذّر إنشاء الحزمة في هذا المتصفح. جرّب متصفحاً أحدث.'; })
      .then(function () { btn.disabled = false; btn.textContent = label; });
  });
  preview();
})(typeof window !== 'undefined' ? window : globalThis);
