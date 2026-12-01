// أساس «عدّة إطلاق التطبيق»: ملف ZIP وصور PNG وتنزيل. كل شيء في المتصفح بلا مكتبات خارجية.
// تختبره scripts/test-launch.mjs
(function (root) {
  'use strict';
  var enc = new root.TextEncoder();

  var TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) c = TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function join(parts) {
    var len = 0, i, at = 0;
    for (i = 0; i < parts.length; i++) len += parts[i].length;
    var out = new Uint8Array(len);
    for (i = 0; i < parts.length; i++) { out.set(parts[i], at); at += parts[i].length; }
    return out;
  }

  // ZIP بدون ضغط (الصور مضغوطة أصلاً)، وأسماء الملفات UTF-8
  function zip(files) {
    var local = [], central = [], offset = 0, now = new Date();
    var time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    var date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, sum = crc32(data);
      var h = new Uint8Array(30), d = new DataView(h.buffer);
      d.setUint32(0, 0x04034b50, true); d.setUint16(4, 20, true); d.setUint16(6, 0x0800, true);
      d.setUint16(10, time, true); d.setUint16(12, date, true); d.setUint32(14, sum, true);
      d.setUint32(18, data.length, true); d.setUint32(22, data.length, true); d.setUint16(26, name.length, true);
      local.push(h, name, data);
      var c = new Uint8Array(46), e = new DataView(c.buffer);
      e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x0800, true);
      e.setUint16(12, time, true); e.setUint16(14, date, true); e.setUint32(16, sum, true);
      e.setUint32(20, data.length, true); e.setUint32(24, data.length, true); e.setUint16(28, name.length, true);
      e.setUint32(42, offset, true);
      central.push(c, name);
      offset += h.length + name.length + data.length;
    });
    var cd = join(central), end = new Uint8Array(22), z = new DataView(end.buffer);
    z.setUint32(0, 0x06054b50, true); z.setUint16(8, files.length, true); z.setUint16(10, files.length, true);
    z.setUint32(12, cd.length, true); z.setUint32(16, offset, true);
    return join(local.concat([cd, end]));
  }

  function chunk(type, data) {
    var head = new Uint8Array(8), v = new DataView(head.buffer);
    v.setUint32(0, data.length);
    head.set(enc.encode(type), 4);
    var body = join([head.subarray(4), data]), tail = new Uint8Array(4);
    new DataView(tail.buffer).setUint32(0, crc32(body));
    return join([head.subarray(0, 4), body, tail]);
  }

  // PNG من بكسلات RGBA. alpha=false يكتب RGB فقط: آبل ترفض الأيقونة التي فيها قناة شفافية
  function png(rgba, width, height, alpha) {
    var bpp = alpha ? 4 : 3, row = width * bpp, raw = new Uint8Array((row + 1) * height), at = 0;
    for (var y = 0; y < height; y++) {
      raw[at++] = 1; // مرشح Sub
      for (var x = 0; x < width; x++) {
        var i = (y * width + x) * 4;
        for (var k = 0; k < bpp; k++) raw[at++] = (rgba[i + k] - (x ? rgba[i - 4 + k] : 0)) & 255;
      }
    }
    var stream = new root.Blob([raw]).stream().pipeThrough(new root.CompressionStream('deflate'));
    return new root.Response(stream).arrayBuffer().then(function (buf) {
      var ihdr = new Uint8Array(13), v = new DataView(ihdr.buffer);
      v.setUint32(0, width); v.setUint32(4, height);
      ihdr[8] = 8; ihdr[9] = alpha ? 6 : 2;
      return join([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('sRGB', new Uint8Array([0])), chunk('IDAT', new Uint8Array(buf)), chunk('IEND', new Uint8Array(0))]);
    });
  }

  function download(name, bytes, type) {
    var a = root.document.createElement('a');
    a.href = root.URL.createObjectURL(new root.Blob([bytes], { type: type || 'application/zip' }));
    a.download = name;
    root.document.body.appendChild(a);
    a.click();
    a.remove();
    root.setTimeout(function () { root.URL.revokeObjectURL(a.href); }, 60000);
  }

  // منطقة سحب وإفلات مع اختيار ملف
  function drop(zone, input, done) {
    var pick = function (list) { var f = Array.prototype.filter.call(list || [], function (x) { return /^image\/(png|jpe?g|webp)$/.test(x.type); }); done(f, (list || []).length - f.length); };
    input.addEventListener('change', function () { pick(input.files); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (e) { zone.addEventListener(e, function (ev) { ev.preventDefault(); zone.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (e) { zone.addEventListener(e, function (ev) { ev.preventDefault(); zone.classList.remove('over'); }); });
    zone.addEventListener('drop', function (ev) { pick(ev.dataTransfer && ev.dataTransfer.files); });
  }

  // تصغير على مراحل حتى تبقى الأيقونات الصغيرة حادة
  function shrink(src, sw, sh, w, h) {
    var c = src;
    while (sw / 2 >= w && sh / 2 >= h) {
      var half = root.document.createElement('canvas');
      sw = Math.round(sw / 2); sh = Math.round(sh / 2); half.width = sw; half.height = sh;
      var g = half.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, sw, sh); c = half;
    }
    return c;
  }

  root.SKit = { crc32: crc32, zip: zip, png: png, download: download, drop: drop, shrink: shrink };
})(typeof window !== 'undefined' ? window : globalThis);
