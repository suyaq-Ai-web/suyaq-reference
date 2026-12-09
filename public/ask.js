// زر «اسأل سِياق»
(function () {
  var css = document.createElement('style');
  css.textContent = 'body.lock .askb,body.lock .askp{display:none}@media(max-width:700px){.askl{display:none}.askb{padding:0!important;width:46px}}.askb{position:fixed;left:14px;bottom:14px;z-index:60;font:inherit;font-weight:700;font-size:14.5px;cursor:pointer;border:0;border-radius:999px;min-width:46px;height:46px;padding:0 14px;display:flex;align-items:center;justify-content:center;gap:8px;background:#1d7655;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.35)}' +
    '.askp{position:fixed;left:16px;bottom:72px;z-index:60;width:min(360px,calc(100vw - 32px));max-height:min(520px,70vh);display:flex;flex-direction:column;background:#121a17;color:#e9f0ee;border:1px solid #2a3a35;border-radius:16px;box-shadow:0 16px 48px rgba(0,0,0,.5);direction:rtl;text-align:right;font-size:14.5px;line-height:1.7}' +
    '.askp[hidden]{display:none}.askp header{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border:0;border-bottom:1px solid #2a3a35;margin:0;font-weight:700}.askp header button{font:inherit;background:none;border:0;color:#93a6a0;cursor:pointer;font-size:20px;line-height:1}' +
    '.askp .log{overflow-y:auto;padding:12px 14px;display:flex;flex-direction:column;gap:10px}.askp .me{align-self:flex-start;background:#24342e;border-radius:12px;padding:7px 12px;white-space:pre-wrap}.askp .bot a{display:block;margin-top:6px;border:1px solid #2f9e74;border-radius:10px;padding:7px 12px;color:#e9f0ee;text-decoration:none}.askp .bot a small{color:#93a6a0;margin-inline-start:6px}' +
    '.askp form{display:flex;gap:8px;padding:10px;border-top:1px solid #2a3a35;margin:0}.askp input{flex:1;min-width:0;font:inherit;background:#0f1614;color:#e9f0ee;border:1px solid #2a3a35;border-radius:10px;padding:8px 10px}.askp form button{font:inherit;font-weight:700;border:0;border-radius:10px;background:#f5a524;color:#1a1204;padding:0 14px;cursor:pointer}.askp .note{font-size:12px;color:#93a6a0;padding:0 14px 8px}';
  document.head.appendChild(css);

  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  var btn = el('button', 'askb', ''); btn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg><span class="askl">اسأل سِياق</span>'; btn.setAttribute('aria-label', 'اسأل سِياق'); btn.type = 'button'; btn.setAttribute('aria-expanded', 'false');
  var panel = el('div', 'askp'); panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'اسأل سِياق');
  var head = el('header'); head.appendChild(el('span', '', 'اسأل سِياق'));
  var close = el('button', '', '×'); close.type = 'button'; close.setAttribute('aria-label', 'إغلاق'); head.appendChild(close);
  var log = el('div', 'log'); log.setAttribute('aria-live', 'polite');
  log.appendChild(el('div', 'bot', 'قل لي وش تبي، وأوصلك له. مثلاً: «أبي أرد على عميل زعلان».'));
  var form = el('form'), input = el('input'), go = el('button', '', 'أرسل');
  input.maxLength = 300; input.placeholder = 'اكتب هنا…'; input.setAttribute('aria-label', 'سؤالك');
  form.append(input, go);
  panel.append(head, log, form, el('div', 'note', 'مساعد آلي يخطئ أحياناً. لا تكتب بيانات شخصية.'));
  document.body.append(btn, panel);

  function toggle(open) { panel.hidden = !open; btn.setAttribute('aria-expanded', String(open)); if (open) input.focus(); }
  btn.onclick = function () { toggle(panel.hidden); };
  close.onclick = function () { toggle(false); };
  panel.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') toggle(false); });

  var busy = false;
  form.onsubmit = function (e) {
    e.preventDefault();
    var q = input.value.trim();
    if (!q || busy) return;
    busy = true; go.disabled = true; input.value = '';
    log.appendChild(el('div', 'me', q));
    var wait = el('div', 'bot', 'أدور لك…'); log.appendChild(wait); log.scrollTop = log.scrollHeight;
    fetch('/api/ask', { method: 'POST', body: JSON.stringify({ q: q }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        wait.textContent = d.reply || 'ما قدرت أجاوب.';
        (d.links || []).forEach(function (l) {
          var a = el('a', '', l.title); a.href = l.url; a.appendChild(el('small', '', l.kind)); wait.appendChild(a);
        });
      }, function () { wait.textContent = 'تعذّر الاتصال. جرّب مرة ثانية.'; })
      .then(function () { busy = false; go.disabled = false; log.scrollTop = log.scrollHeight; });
  };
})();
