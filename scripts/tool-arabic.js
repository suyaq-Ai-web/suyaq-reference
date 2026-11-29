(function () {
  var inp = document.getElementById('in'), out = document.getElementById('out'), msg = document.getElementById('msg');
  var AR = '٠١٢٣٤٥٦٧٨٩', FA = '۰۱۲۳۴۵۶۷۸۹';
  var ops = {
    tashkeel: function (s) { return s.replace(/[ً-ٰٟـ]/g, ''); },
    western: function (s) { return s.replace(/[٠-٩۰-۹]/g, function (d) { var i = AR.indexOf(d); return String(i > -1 ? i : FA.indexOf(d)); }); },
    arabic: function (s) { return s.replace(/[0-9]/g, function (d) { return AR[+d]; }); },
    clean: function (s) {
      return s.replace(/https?:\/\/\S+|www\.\S+/g, '')
        .replace(/(^|\s)@[A-Za-z0-9_]+/g, '$1')
        .replace(/#/g, '')
        .replace(/(?![©®™])\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}️‍]/gu, '')
        .replace(/[ \t]+/g, ' ')
        .replace(/ *\n */g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }
  };
  function count() {
    var s = inp.value;
    var words = (s.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}_ـ]*/gu) || []).length;
    var letters = (s.match(/\p{L}/gu) || []).length;
    document.getElementById('nw').textContent = words;
    document.getElementById('nl').textContent = letters;
    document.getElementById('nc').textContent = Array.from(s).length;
    document.getElementById('nm').textContent = words ? Math.max(1, Math.round(words / 180)) : 0;
  }
  var timer;
  function say(t) { msg.textContent = t; clearTimeout(timer); timer = setTimeout(function () { msg.textContent = ''; }, 2000); }
  document.querySelectorAll('[data-op]').forEach(function (b) {
    b.onclick = function () {
      if (!inp.value.trim()) { say('الصق نصاً أولاً'); inp.focus(); return; }
      out.value = ops[b.getAttribute('data-op')](inp.value);
      say('تم');
    };
  });
  document.getElementById('copy').onclick = function () {
    if (!out.value) { say('لا يوجد ناتج بعد'); return; }
    var fallback = function () { out.focus(); out.select(); say('حدّد النص وانسخه'); };
    if (navigator.clipboard) navigator.clipboard.writeText(out.value).then(function () { say('تم النسخ'); }, fallback); else fallback();
  };
  document.getElementById('use').onclick = function () { if (out.value) { inp.value = out.value; out.value = ''; count(); inp.focus(); } };
  document.getElementById('clear').onclick = function () { inp.value = ''; out.value = ''; count(); inp.focus(); };
  inp.oninput = count;
  count();
})();
