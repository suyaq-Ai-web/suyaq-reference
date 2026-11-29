// «هل نفعك؟» وعداد النسخ. بدون كوكيز وبدون أي معرّف للزائر.
(function () {
  var API = '/x/stats', counted = {};
  var mem = function (id, v) { try { if (v) localStorage.setItem('vote:' + id, v); else return localStorage.getItem('vote:' + id); } catch (e) {} };
  var send = function (id, k) { return fetch(API, { method: 'POST', body: JSON.stringify({ id: id, k: k }), keepalive: true }).then(function (r) { return r.ok ? r.json() : Promise.reject(); }); };
  var css = document.createElement('style');
  css.textContent = '.stats{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:18px 0;font-size:14px}.stats button{font:inherit;cursor:pointer;background:transparent;color:inherit;border:1px solid rgba(128,128,128,.45);border-radius:999px;padding:6px 16px;min-height:40px}.stats button[aria-pressed="true"]{border-color:#2f9e74;background:rgba(47,158,116,.18)}.stats button:disabled{cursor:default}.stats small{opacity:.7;font-size:13px}';
  document.head.appendChild(css);
  function box(id) {
    var el = document.createElement('div'); el.className = 'stats';
    var q = document.createElement('span'); q.textContent = 'هل نفعك؟';
    var up = document.createElement('button'), down = document.createElement('button'), info = document.createElement('small');
    up.type = down.type = 'button'; up.textContent = 'نعم'; down.textContent = 'لا'; info.setAttribute('role', 'status');
    el.append(q, up, down, info);
    var thanks = '';
    function show(s) {
      var p = [];
      if (thanks) p.push(thanks);
      if (s && s.up >= 3) p.push('نفع ' + s.up);
      if (s && s.copies >= 5) p.push('عدد مرات النسخ ' + s.copies);
      info.textContent = p.join(' · ');
    }
    function mark(v) { up.setAttribute('aria-pressed', String(v === 'up')); down.setAttribute('aria-pressed', String(v === 'down')); up.disabled = down.disabled = !!v; }
    mark(mem(id));
    function vote(v) {
      mark(v);
      send(id, v).then(function (s) {
        mem(id, v);
        thanks = 'شكراً';
        show(s);
        if (v === 'down') { var a = document.createElement('a'); a.href = 'mailto:info@skakh.com?subject=' + encodeURIComponent('سِياق: ' + id); a.textContent = ' قل لنا وش الناقص'; info.appendChild(a); }
      }, function () { mark(null); info.textContent = 'تعذّر الإرسال'; });
    }
    up.onclick = function () { vote('up'); };
    down.onclick = function () { vote('down'); };
    fetch(API + '?id=' + encodeURIComponent(id)).then(function (r) { return r.ok ? r.json() : null; }).then(show, function () {});
    return el;
  }
  window.SStats = {
    box: box,
    copy: function (id) { if (!id || counted[id]) return; counted[id] = 1; send(id, 'copy').catch(function () {}); }
  };
  // «الأكثر نسخاً» في الرئيسية: يظهر فقط عند وجود ثلاثة عناصر على الأقل بأرقام حقيقية
  var top = document.getElementById('topc');
  if (top && window.DATA) fetch('/x/top').then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
    var list2 = list.map(function (x) { return window.DATA.find(function (d) { return d.id === x.id; }); }).filter(Boolean);
    if (list2.length < 3) return;
    var p = top.querySelector('p');
    list2.forEach(function (d) { var a = document.createElement('a'); a.href = '/p/' + d.id + '/'; a.textContent = d.title; p.appendChild(a); });
    top.hidden = false;
  }, function () {});
  var slot = document.getElementById('stats');
  if (slot) {
    var id = slot.getAttribute('data-id');
    slot.appendChild(box(id));
    var b = document.getElementById('cp');
    if (b) b.addEventListener('click', function () { window.SStats.copy(id); });
  }
})();
