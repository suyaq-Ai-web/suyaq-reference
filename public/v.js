// عدّ الزيارات: بدون كوكيز وبدون معرّف. المتصفح يتذكر فقط تاريخ آخر زيارة ليعدّك زائراً مرة في اليوم.
(function () {
  try {
    var ls = window.localStorage;
    if (/[?&]me=1/.test(location.search)) { ls.setItem('nocount', '1'); }
    if (ls.getItem('nocount') || navigator.webdriver || location.hostname !== 'suyaq.com') return;
    var day = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
    var first = ls.getItem('seen') !== day;
    ls.setItem('seen', day);
    var ref = document.referrer, host = '';
    try { host = new URL(ref).hostname; } catch (e) {}
    var src = !ref ? 'direct' : host === location.hostname ? 'inside' : /(^|\.)google\./.test(host) ? 'google' : 'other';
    fetch('/x/visit', { method: 'POST', body: JSON.stringify({ p: location.pathname, r: src, n: first }), keepalive: true }).catch(function () {});
  } catch (e) {}
})();
