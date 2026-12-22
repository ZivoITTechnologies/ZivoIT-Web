/* ZIVO — AI Odoo consultant (website sales assistant) (chat + voice).
   Talks to the Cloudflare Worker named in data-endpoint on this script tag.
   Until that is set (or if it is unreachable), it answers from a built-in
   guide and hands leads off by email / WhatsApp. */
(function () {
  'use strict';
  var me = document.currentScript;
  var ENDPOINT = (me && me.getAttribute('data-endpoint')) || '';
  var WA = '919866571616', MAIL = 'info@zivoit.com';
  var KEY = 'zvai.v1';

  var CHIPS = ['What does an Odoo implementation cost?', 'Migrate from Tally / SAP to Odoo', 'Which engagement model suits us?', 'Book a free discovery call'];

  /* Built-in guide used when the AI endpoint is not available */
  var GUIDE = [
    [/cost|price|pricing|quote|budget|how much|rate/i, 'Odoo costs depend on scope: the modules you need, number of users, integrations, data migration and entities. Our **Discover** phase (GAP analysis) turns that into a fixed quote before any build starts. Shall I set up a free 30-minute discovery call?'],
    [/tally|sap|netsuite|dynamics|zoho|migrat|upgrade|legacy/i, 'Yes. We migrate to Odoo from **SAP, NetSuite, Dynamics, Tally, Zoho** and legacy systems, including master data, open transactions and history, with a rehearsed, reconciled cut-over. We also upgrade Odoo 12 to 19. What system are you on today?'],
    [/model|engagement|fixed|dedicated|time ?& ?material|t&m/i, 'We offer four models:\n• **Fixed-scope implementation** (most chosen): new rollouts\n• **Dedicated Odoo team**: monthly, for product roadmaps\n• **Time & material**: enhancements and evolving needs\n• **AMC & support**: annual SLA-based support\nTell me a little about your project and I can suggest one.'],
    [/call|meet|demo|talk|speak|consult|appointment|book/i, 'Happy to arrange a free 30-minute discovery call with a certified Odoo consultant. Share your details below and we will confirm a time.', 'lead'],
    [/integrat|connector|shopify|quickbooks|xero|api|payment|3pl|courier|keka|deel/i, 'We build real-time, two-way integrations between Odoo and e-commerce, accounting, payment gateways, 3PL/couriers, HR and other platforms via REST, JSON-RPC and webhooks. Several of our connectors are on the Odoo App Store. Which system do you want to connect?'],
    [/custom|module|develop|python|owl/i, 'We develop upgrade-safe custom Odoo modules (Python, OWL, QWeb) for workflows standard Odoo does not cover. What process would you like to automate?'],
    [/ai|agent|automation|claude|mcp/i, 'We build AI agents that work inside Odoo (forecasting, reconciliation, tender discovery, sales assistants like me) using our Claude AI MCP connector. What would you like AI to handle for you?'],
    [/support|amc|maintenance|hypercare|sla/i, 'After go-live you get a hypercare period, then an SLA-backed AMC covering incidents, enhancements, performance tuning and version upgrades.'],
    [/cyber|security|iso|soc|gdpr|vapt|penetration/i, 'Our separate cybersecurity practice covers managed security, risk assessment, compliance readiness (ISO 27001, SOC 2, GDPR), vulnerability management and incident response. See **zivoit.com/cybersecurity**.'],
    [/partner|official|experience|who are|about|clients|countries/i, 'ZIVO IT is an **Official Odoo Partner** based in Hyderabad, India, with certified consultants (12+ years of Odoo experience) serving 52+ organisations across 12 countries.'],
    [/version|edition|community|enterprise|odoo\.sh|hosting|cloud|on.?prem/i, 'We work with Odoo Community and Enterprise, versions 12 to 19, on Odoo Online, Odoo.sh or on-premise/private cloud.'],
    [/time|long|duration|timeline|weeks|months/i, 'Timelines depend on modules, integrations, data volume and entities. After the Discover phase you get a phased roadmap with agreed milestones. Want to talk it through on a short call?']
  ];

  var state = load() || { msgs: [], lead: false };
  var root, list, input, micBtn, spkBtn, sendBtn, speaking = false, busy = false, rec = null, listening = false;
  var canSpeak = 'speechSynthesis' in window;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  function load() { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function md(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/(https?:\/\/[^\s<]+|www\.zivoit\.com[^\s<]*|zivoit\.com\/cybersecurity)/g, function (u) { var h = /^http/.test(u) ? u : 'https://' + (u.indexOf('www.') === 0 ? u : 'www.' + u); return '<a href="' + h + '" target="_blank" rel="noopener noreferrer">' + u + '</a>'; })
      .replace(/(info@zivoit\.com)/g, '<a href="mailto:$1">$1</a>')
      .replace(/\+91 ?98665 ?71616/g, '<a href="https://wa.me/' + WA + '" target="_blank" rel="noopener noreferrer">$&</a>')
      .replace(/\n/g, '<br>');
  }

  var ICON = {
    spark: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M12 2l2.2 5.8L20 10l-5.8 2.2L12 18l-2.2-5.8L4 10l5.8-2.2z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" opacity=".8"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    mic: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    spk: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="w" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>'
  };

  function build() {
    root = el('div', 'zai');
    root.innerHTML =
      '<button class="zai-fab" type="button" aria-expanded="false" aria-controls="zai-panel"><span class="zai-orb">' + ICON.spark + '</span><span class="zai-fl">Ask ZIVO</span></button>' +
      '<section class="zai-panel" id="zai-panel" role="dialog" aria-label="ZIVO, AI Odoo consultant" hidden>' +
      '<header class="zai-hd"><span class="zai-av">' + ICON.spark + '<i></i></span><span class="zai-tt"><b>ZIVO</b><small>Your AI Odoo consultant · online</small></span>' +
      '<button type="button" class="zai-ib zai-spk" aria-pressed="false" aria-label="Read replies aloud" title="Read replies aloud">' + ICON.spk + '</button>' +
      '<button type="button" class="zai-ib zai-x" aria-label="Close assistant">' + ICON.close + '</button></header>' +
      '<div class="zai-list" aria-live="polite"></div>' +
      '<div class="zai-chips"></div>' +
      '<form class="zai-in" autocomplete="off"><label class="zai-sr" for="zai-q">Message ZIVO</label><input id="zai-q" type="text" maxlength="600" placeholder="Ask ZIVO about Odoo, migration, pricing…">' +
      '<button type="button" class="zai-ib zai-mic" aria-label="Speak your question" title="Speak">' + ICON.mic + '</button>' +
      '<button type="submit" class="zai-go" aria-label="Send">' + ICON.send + '</button></form>' +
      '<p class="zai-ft">AI assistant · may make mistakes · details go only to ZIVO IT · <a href="https://wa.me/' + WA + '" target="_blank" rel="noopener noreferrer">WhatsApp a human</a></p>' +
      '</section>';
    document.body.appendChild(root);
    list = root.querySelector('.zai-list'); input = root.querySelector('#zai-q');
    micBtn = root.querySelector('.zai-mic'); spkBtn = root.querySelector('.zai-spk'); sendBtn = root.querySelector('.zai-go');
    if (!SR) micBtn.hidden = true;
    if (!canSpeak) spkBtn.hidden = true;

    root.querySelector('.zai-fab').addEventListener('click', function () { toggle(); });
    root.querySelector('.zai-x').addEventListener('click', function () { toggle(false); });
    root.querySelector('.zai-in').addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });
    spkBtn.addEventListener('click', function () { speaking = !speaking; spkBtn.setAttribute('aria-pressed', speaking); if (!speaking && canSpeak) speechSynthesis.cancel(); });
    micBtn.addEventListener('click', listen);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !root.querySelector('.zai-panel').hidden) toggle(false); });
    document.querySelectorAll('[data-zai-open]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); toggle(true); }); });

    render();
    setTimeout(function () { if (!sessionStorage.getItem(KEY + '.nudged')) { root.classList.add('zai-nudge'); try { sessionStorage.setItem(KEY + '.nudged', '1'); } catch (e) {} } }, 6000);
  }

  function toggle(open) {
    var p = root.querySelector('.zai-panel'), fab = root.querySelector('.zai-fab');
    if (open == null) open = p.hidden;
    p.hidden = !open; fab.setAttribute('aria-expanded', open); root.classList.toggle('zai-open', open); root.classList.remove('zai-nudge');
    document.documentElement.classList.toggle('zai-lock', open && matchMedia('(max-width:560px)').matches);
    if (open) { if (!state.msgs.length) greet(); setTimeout(function () { input.focus(); }, 60); list.scrollTop = list.scrollHeight; }
    else if (canSpeak) speechSynthesis.cancel();
  }

  function greet() {
    state.msgs.push({ role: 'assistant', content: 'Hi! I\'m **ZIVO**, the AI Odoo consultant of ZIVO IT, an Official Odoo Partner. I can answer questions about Odoo implementation, migration, integrations and pricing, suggest the right engagement model, or book you a free discovery call. What are you looking for?' });
    save(); render();
  }

  function render() {
    list.innerHTML = '';
    state.msgs.forEach(function (m) {
      if (m.role === 'form') { list.appendChild(leadForm(m)); return; }
      var b = el('div', 'zai-m ' + (m.role === 'user' ? 'zai-u' : 'zai-a'), m.role === 'user' ? esc(m.content) : md(m.content));
      list.appendChild(b);
    });
    if (busy) list.appendChild(el('div', 'zai-m zai-a zai-typing', '<i></i><i></i><i></i>'));
    var chips = root.querySelector('.zai-chips'); chips.innerHTML = '';
    var userCount = state.msgs.filter(function (m) { return m.role === 'user'; }).length;
    if (userCount < 2 && !busy) CHIPS.forEach(function (c) { var b = el('button', 'zai-chip', esc(c)); b.type = 'button'; b.addEventListener('click', function () { ask(c); }); chips.appendChild(b); });
    list.scrollTop = list.scrollHeight;
  }

  function leadForm(m) {
    var f = el('form', 'zai-form');
    if (m.done) { f.innerHTML = '<p class="zai-ok">✓ Thanks, ' + esc(m.done) + '. We have your details and a consultant will reach out within one business day.</p>'; return f; }
    f.innerHTML = '<b>Share your details</b><input name="n" required maxlength="80" placeholder="Your name" aria-label="Your name"><input name="c" maxlength="120" placeholder="Email or WhatsApp number" required aria-label="Email or WhatsApp number"><input name="r" maxlength="300" placeholder="What do you need? (optional)" aria-label="Requirement"><div class="zai-fb"><button type="submit">Send by email</button><a class="zai-wa" target="_blank" rel="noopener noreferrer">WhatsApp</a></div>';
    var wa = f.querySelector('.zai-wa');
    function text() { var d = new FormData(f); return 'Hi ZIVO IT, I would like a discovery call.\nName: ' + (d.get('n') || '') + '\nContact: ' + (d.get('c') || '') + '\nNeed: ' + (d.get('r') || ''); }
    function upd() { wa.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text()); }
    f.addEventListener('input', upd); upd();
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var d = new FormData(f);
      location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Discovery call request from zivoit.com') + '&body=' + encodeURIComponent(text());
      m.done = String(d.get('n') || '').split(' ')[0]; state.lead = true; save(); render();
    });
    wa.addEventListener('click', function () { var d = new FormData(f); if (d.get('n')) { m.done = String(d.get('n')).split(' ')[0]; state.lead = true; save(); setTimeout(render, 300); } });
    return f;
  }

  function offline(q) {
    for (var i = 0; i < GUIDE.length; i++) if (GUIDE[i][0].test(q)) return { text: GUIDE[i][1], form: GUIDE[i][2] === 'lead' };
    return { text: 'Good question. A certified Odoo consultant can answer that precisely. Share your details and we will get back to you within one business day, or WhatsApp us on +91 98665 71616.', form: true };
  }

  function ask(q) {
    q = String(q || '').trim(); if (!q || busy) return;
    input.value = ''; state.msgs.push({ role: 'user', content: q.slice(0, 600) }); busy = true; save(); render();
    var convo = state.msgs.filter(function (m) { return m.role === 'user' || m.role === 'assistant'; }).map(function (m) { return { role: m.role, content: m.content }; });
    var done = function (text, form) {
      busy = false; state.msgs.push({ role: 'assistant', content: text });
      if (form && !state.lead && !state.msgs.some(function (m) { return m.role === 'form' && !m.done; })) state.msgs.push({ role: 'form' });
      save(); render(); say(text);
    };
    if (!ENDPOINT) { var o = offline(q); setTimeout(function () { done(o.text, o.form); }, 650); return; }
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 25000);
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: convo, page: location.pathname }), signal: ctl.signal })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (d) { clearTimeout(t); if (d && d.lead_saved) state.lead = true; if (d && d.reply) done(d.reply, false); else { var o = offline(q); done(o.text, o.form); } })
      .catch(function () { clearTimeout(t); var o = offline(q); done(o.text, o.form); });
  }

  function say(text) {
    if (!speaking || !canSpeak) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text.replace(/\*\*/g, '').replace(/[•]/g, '').replace(/https?:\/\/\S+/g, ''));
    var vs = speechSynthesis.getVoices(), v = vs.filter(function (x) { return /en-IN/i.test(x.lang); })[0] || vs.filter(function (x) { return /^en/i.test(x.lang) && /female|samantha|google/i.test(x.name); })[0] || vs.filter(function (x) { return /^en/i.test(x.lang); })[0];
    if (v) u.voice = v; u.rate = 1.02; speechSynthesis.speak(u);
  }

  function listen() {
    if (!SR) return;
    if (listening && rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = navigator.language && /^en/i.test(navigator.language) ? navigator.language : 'en-IN'; rec.interimResults = true; rec.maxAlternatives = 1;
    var final = '';
    rec.onstart = function () { listening = true; micBtn.classList.add('on'); input.placeholder = 'Listening…'; if (!speaking && canSpeak) { speaking = true; spkBtn.setAttribute('aria-pressed', 'true'); } };
    rec.onresult = function (e) { var s = ''; for (var i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) final += e.results[i][0].transcript; else s += e.results[i][0].transcript; } input.value = (final + s).trim(); };
    rec.onerror = function () {};
    rec.onend = function () { listening = false; micBtn.classList.remove('on'); input.placeholder = 'Ask ZIVO about Odoo, migration, pricing…'; if (final.trim()) ask(final); };
    try { rec.start(); } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
