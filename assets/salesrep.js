/* ZIVO — AI Odoo consultant (website sales assistant) (chat + voice).
   Talks to the Cloudflare Worker named in data-endpoint on this script tag.
   Until that is set (or if it is unreachable), it answers from a built-in
   guide and hands leads off by email / WhatsApp. */
(function () {
  'use strict';
  var me = document.currentScript;
  var ENDPOINT = (me && me.getAttribute('data-endpoint')) || '';
  var CAL = (me && me.getAttribute('data-calendly')) || '';
  var WA = '919866571616', MAIL = 'info@zivoit.com';
  var CY = /\/cybersecurity/.test(location.pathname);
  var KEY = 'zvai.v1' + (CY ? '.cy' : '');
  var ROLE = CY ? 'Your AI security advisor' : 'Your AI Odoo & IT consultant';
  var HINT = CY ? 'Ask ZIVO about VAPT, ISO 27001, managed security…' : 'Ask ZIVO about Odoo, IT services, security…';
  var CALLNAME = CY ? 'free 30-minute security consultation' : 'free 30-minute discovery call';

  var START = CY ? 'Get a security plan (2 min)' : 'Get a tailored plan (2 min)';
  var CHIPS = CY ? [START, 'What does a VAPT cover?', 'ISO 27001 / SOC 2 readiness', 'Book a free security consultation']
                 : [START, 'What does an Odoo implementation cost?', 'Migrate from Tally / SAP to Odoo', 'Book a free discovery call'];

  /* Discovery interview: one question at a time, answered by tapping */
  var QS = [
    { k: 'industry', q: 'What is your business or industry?', o: ['Manufacturing', 'Pharma / Medical devices', 'Distribution / Trading', 'Retail / E-commerce', 'EPC / Construction', 'Services / IT', 'Logistics', 'Other'] },
    { k: 'size', q: 'How many people will use the ERP?', o: ['1 to 10', '11 to 50', '51 to 200', 'More than 200'] },
    { k: 'current', q: 'Which system do you use today?', o: ['Tally', 'Excel / spreadsheets', 'Zoho', 'SAP', 'NetSuite / Dynamics', 'An older Odoo version', 'Custom software', 'Nothing yet'] },
    { k: 'areas', q: 'Which areas should Odoo cover? (pick all that apply)', multi: true, o: ['Accounting & GST', 'Sales & CRM', 'Purchase', 'Inventory & Warehouse', 'Manufacturing', 'HR & Payroll', 'Projects', 'E-commerce / Website', 'POS', 'Field service'] },
    { k: 'apps', q: 'Any third-party apps Odoo must connect with? (pick all that apply)', multi: true, o: ['Shopify / WooCommerce / Amazon', 'Payment gateway', 'Courier / 3PL', 'Tally / QuickBooks / Xero', 'HRMS (Keka, Deel…)', 'WhatsApp / SMS / email', 'Banks', 'None'] },
    { k: 'entities', q: 'How many companies, branches or countries?', o: ['One company, one location', 'Multiple branches / warehouses', 'Multiple companies', 'Multiple countries'] },
    { k: 'hosting', q: 'Where would you like Odoo hosted?', o: ['Odoo Online (cloud)', 'Odoo.sh', 'Our own server / private cloud', 'Not sure, advise me'] },
    { k: 'timeline', q: 'When would you like to go live?', o: ['Within 3 months', '3 to 6 months', '6+ months', 'Just exploring'] },
    { k: 'challenge', q: 'Last one: what is your biggest challenge today?', o: ['No real-time visibility', 'Manual work & errors', 'Inventory mismatches', 'Slow month-end closing', 'Disconnected systems', 'Scaling to new branches'] }
  ];
  var TRACK = { k: 'track', q: 'What would you like help with?', o: ['Odoo ERP', 'Another ERP (SAP, Dynamics, NetSuite, Zoho)', 'IT services (cloud, apps, data, Jira)', 'Cybersecurity'] };
  var ITQ = [
    { k: 'service', q: 'Which IT services do you need? (pick all that apply)', multi: true, o: ['Cloud & DevOps (AWS, Azure, Odoo.sh)', 'Web or mobile app', 'Customer / vendor portal', 'Data & BI dashboards', 'Process automation & AI agents', 'Jira / Atlassian', 'Dedicated developers / team'] },
    { k: 'industry', q: 'What is your business or industry?', o: ['Manufacturing', 'Pharma / Healthcare', 'Distribution / Trading', 'Retail / E-commerce', 'EPC / Construction', 'Services / IT', 'Logistics', 'Other'] },
    { k: 'size', q: 'How large is your company?', o: ['1 to 50 people', '51 to 200', '201 to 1,000', 'More than 1,000'] },
    { k: 'stack', q: 'Where do your systems run today?', o: ['AWS', 'Microsoft Azure', 'Google Cloud', 'Own servers / on-premise', 'Mixed / not sure'] },
    { k: 'stage', q: 'What stage is this at?', o: ['New build from scratch', 'Improve an existing system', 'Migrate to a new platform', 'Ongoing support / maintenance'] },
    { k: 'tools', q: 'Which tools should it connect with? (pick all that apply)', multi: true, o: ['Our ERP (Odoo, SAP, Tally…)', 'CRM', 'Payment gateway', 'WhatsApp / SMS / email', 'Microsoft 365 / Google Workspace', 'None'] },
    { k: 'timeline', q: 'When do you want to start?', o: ['Immediately', 'Within 1 month', '1 to 3 months', 'Just exploring'] },
    { k: 'challenge', q: 'Last one: what is your biggest challenge today?', o: ['Too much manual work', 'No single view of data', 'Systems are slow or unreliable', 'Hard to scale', 'No in-house tech team', 'High IT costs'] }
  ];
  var CYQ = [
    { k: 'need', q: 'What security help do you need? (pick all that apply)', multi: true, o: ['Security assessment / VAPT', 'Compliance (ISO 27001, SOC 2, GDPR, DPDP)', 'Managed security & 24x7 monitoring', 'Cloud security review', 'Incident response', 'Staff security awareness'] },
    { k: 'industry', q: 'What is your industry?', o: ['Manufacturing', 'Pharma / Healthcare', 'Financial services / Fintech', 'Retail / E-commerce', 'IT / SaaS', 'Logistics', 'Government / PSU', 'Other'] },
    { k: 'size', q: 'How many employees use company systems?', o: ['1 to 50', '51 to 200', '201 to 1,000', 'More than 1,000'] },
    { k: 'env', q: 'What should we protect? (pick all that apply)', multi: true, o: ['Cloud (AWS, Azure, GCP)', 'On-premise servers & network', 'Websites & web apps', 'Mobile apps', 'ERP (Odoo, SAP…)', 'Laptops & remote workforce', 'Email & Microsoft 365 / Google'] },
    { k: 'compliance', q: 'Where are you with compliance?', o: ['Not started', 'In progress', 'Certified, audit coming up', 'Customer is asking for it', 'Not sure what applies'] },
    { k: 'team', q: 'Do you have an in-house security team?', o: ['Yes, a dedicated team', 'IT team handles security', 'No security resource', 'Outsourced today'] },
    { k: 'urgency', q: 'How urgent is this?', o: ['Urgent: active security issue', 'Within 1 month', '1 to 3 months', 'Just exploring'] },
    { k: 'challenge', q: 'Last one: what worries you most?', o: ['Ransomware / phishing', 'Data breach or leak', 'Failing an audit', 'Unknown vulnerabilities', 'Customer security questionnaires', 'Insider risk'] }
  ];
  var SETS = { odoo: QS, it: ITQ, cy: CYQ };


  /* Built-in guide used when the AI endpoint is not available */
  var CYGUIDE = [
    [/vapt|penetration|pen ?test|vulnerab|scan/i, 'Our **VAPT** covers web and mobile apps, APIs, cloud and internal/external networks: automated scanning plus manual testing, a risk-rated report with fixes, and a re-test after remediation. What would you like tested?'],
    [/iso|27001|soc ?2|gdpr|dpdp|hipaa|pci|complian|audit|certif/i, 'We run **compliance readiness** end to end: gap assessment, policies and controls, remediation support, internal audit and support through the certification audit (ISO 27001, SOC 2, GDPR, DPDP and more). Which standard are you targeting?'],
    [/managed|monitor|\bsoc\b|siem|24 ?x ?7|mdr/i, 'Our **managed security** service gives you continuous monitoring, alert triage, vulnerability management and monthly posture reports, so you get a security team without hiring one.'],
    [/incident|hack|breach|ransom|attack|compromis|phish/i, 'If you have an active incident, please **WhatsApp +91 98665 71616 now** so our team can respond immediately. We help contain, investigate, recover and harden against repeat attacks.', 'call'],
    [/cloud|aws|azure|gcp|google cloud/i, 'Our **cloud security review** checks identity and access, network exposure, storage, logging and misconfigurations across AWS, Azure and GCP, with a prioritised fix list.'],
    [/cost|price|pricing|quote|budget|how much/i, 'Security pricing depends on scope: number of apps, IPs, cloud accounts, users and the standard you are targeting. A short **free security consultation** lets us give you a fixed quote.', 'call'],
    [/train|awareness|employee|staff/i, 'We run **security awareness** programmes with phishing simulations and short role-based trainings, which cut human-error risk quickly.'],
    [/odoo|erp|sap/i, 'We also secure ERP systems: access-control reviews, hardening and audit trails for Odoo and SAP. Our ERP & Odoo practice is on the main site.']
  ];
  var ITGUIDE = [
    [/cloud|devops|aws|azure|hosting|server|ci\/cd|kubernetes|docker/i, 'Our **Cloud & DevOps** team handles managed hosting, CI/CD pipelines, monitoring and cost optimisation on AWS, Azure and Odoo.sh. Where are your systems hosted today?'],
    [/web|mobile|\bapp\b|portal|website/i, 'We build **web and mobile apps**, customer and vendor portals and field apps that integrate directly with your ERP. What would you like to build?'],
    [/\bbi\b|dashboard|analytics|power ?bi/i, 'Our **Data & BI** service delivers executive dashboards, custom reports and analytics on live ERP data. Which numbers do you want to see daily?'],
    [/jira|atlassian|confluence/i, 'We provide **Jira & Atlassian** services: setup, workflows, migration, automation and admin support. Are you on Jira Cloud or Data Center?'],
    [/dedicated|augment|hire/i, 'You can hire **dedicated Odoo developers and consultants** who work as part of your team on a monthly model.'],
    [/cyber|security|vapt|iso 27001|soc 2/i, 'Our separate **cybersecurity practice** covers VAPT, ISO 27001 / SOC 2 readiness, managed security and incident response. See **www.zivoit.com/cybersecurity/** or ask me here.']
  ];
  var GUIDE = [
    [/take ?over|rescue|stuck|stalled|incomplete|failed|half.?done|previous (partner|vendor)|freelancer|not working|recover/i, 'Yes, we take over Odoo projects left incomplete or unstable by other partners or freelancers. We start with an independent **project health check** (code, configuration and data), stabilise critical issues, then complete the remaining scope with a clear plan and estimate. Would you like to book a health check?', 'call'],
    [/white.?label|partner(ship)? (program|with)|resell|outsourc|delivery partner|strategic partner|become a partner|agency/i, 'ZIVO IT works with Odoo partners, consultancies and agencies worldwide as a **white-label or strategic delivery partner**: functional consultants, developers and QA under your brand, process and NDA, with hours that overlap Europe, the Middle East, APAC and the Americas. Shall I connect you with our partnerships team?', 'call'],
    [/cost|price|pricing|quote|budget|how much|rate/i, 'Odoo costs depend on scope: the modules you need, number of users, integrations, data migration and entities. Our **Discover** phase (GAP analysis) turns that into a fixed quote before any build starts. Shall I set up a free 30-minute discovery call?'],
    [/tally|sap|netsuite|dynamics|zoho|migrat|upgrade|legacy/i, 'Yes. We migrate to Odoo from **SAP, NetSuite, Dynamics, Tally, Zoho** and legacy systems, including master data, open transactions and history, with a rehearsed, reconciled cut-over. We also upgrade Odoo 12 to 19. What system are you on today?'],
    [/model|engagement|fixed|dedicated|time ?& ?material|t&m/i, 'We offer four models:\n• **Fixed-scope implementation** (most chosen): new rollouts\n• **Dedicated Odoo team**: monthly, for product roadmaps\n• **Time & material**: enhancements and evolving needs\n• **AMC & support**: annual SLA-based support\nTell me a little about your project and I can suggest one.'],
    [/call|meet|demo|talk|speak|consult|appointment|book|slot|schedule/i, 'Happy to arrange a ' + CALLNAME + ' with ' + (CY ? 'our security team.' : 'a certified consultant.'), 'call'],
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
  if (!state.quiz) state.quiz = null;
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
      '<header class="zai-hd"><span class="zai-av">' + ICON.spark + '<i></i></span><span class="zai-tt"><b>ZIVO</b><small>' + ROLE + ' · online</small></span>' +
      '<button type="button" class="zai-ib zai-spk" aria-pressed="false" aria-label="Read replies aloud" title="Read replies aloud">' + ICON.spk + '</button>' +
      '<button type="button" class="zai-ib zai-x" aria-label="Close assistant">' + ICON.close + '</button></header>' +
      '<div class="zai-list" aria-live="polite"></div>' +
      '<div class="zai-chips"></div>' +
      '<form class="zai-in" autocomplete="off"><label class="zai-sr" for="zai-q">Message ZIVO</label><input id="zai-q" type="text" maxlength="600" placeholder="' + HINT + '">' +
      '<button type="button" class="zai-ib zai-mic" aria-label="Speak your question" title="Speak">' + ICON.mic + '</button>' +
      '<button type="submit" class="zai-go" aria-label="Send">' + ICON.send + '</button></form>' +
      '<p class="zai-ft">AI assistant · may make mistakes · <a href="/privacy/" target="_blank">Privacy</a> · <a href="https://wa.me/' + WA + '" target="_blank" rel="noopener noreferrer">WhatsApp a human</a></p>' +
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
    state.msgs.push({ role: 'assistant', content: CY
      ? 'Hi! I\'m **ZIVO**, the AI security advisor of ZIVO IT\'s cybersecurity practice. I can explain VAPT, ISO 27001 / SOC 2 readiness, managed security and incident response, suggest where to start, or book you a free security consultation.\nTap **' + START + '** and answer a few quick questions, or just ask me anything.'
      : 'Hi! I\'m **ZIVO**, the AI consultant of ZIVO IT, an Official Odoo Partner. I can help with Odoo ERP, other ERPs, IT services (cloud, apps, data, Jira) and cybersecurity, suggest the right engagement model, or book you a free discovery call.\nTap **' + START + '** and answer a few quick questions, or just ask me anything.' });
    save(); render();
  }


  function render() {
    list.innerHTML = '';
    state.msgs.forEach(function (m) {
      if (m.role === 'form') { list.appendChild(leadForm(m)); return; }
      if (m.role === 'book') { list.appendChild(bookCard()); return; }
      var b = el('div', 'zai-m ' + (m.role === 'user' ? 'zai-u' : 'zai-a'), m.role === 'user' ? esc(m.content) : md(m.content));
      list.appendChild(b);
    });
    if (busy) list.appendChild(el('div', 'zai-m zai-a zai-typing', '<i></i><i></i><i></i>'));
    var chips = root.querySelector('.zai-chips'); chips.innerHTML = '';
    var userCount = state.msgs.filter(function (m) { return m.role === 'user'; }).length;
    if (state.quiz && !busy) quizChips(chips);
    else if (userCount < 2 && !busy) CHIPS.forEach(function (c, i) { var b = el('button', 'zai-chip' + (i === 0 ? ' zai-hot' : ''), esc(c)); b.type = 'button'; b.addEventListener('click', function () { ask(c); }); chips.appendChild(b); });
    else if (!busy && !state.quizDone) { var b = el('button', 'zai-chip zai-hot', esc(START)); b.type = 'button'; b.addEventListener('click', function () { ask(START); }); chips.appendChild(b); }
    list.scrollTop = list.scrollHeight;
  }

  function startQuiz() {
    state.quiz = CY ? { set: 'cy', i: 0, a: {}, sel: [] } : { set: 'pick', i: 0, a: {}, sel: [] };
    state.msgs.push({ role: 'assistant', content: 'Great, a few quick questions so I can suggest the right ' + (CY ? 'security plan' : 'setup') + ' for you. Tap an answer, or type your own.' });
    askQ();
  }
  function curQ() { return state.quiz.set === 'pick' ? TRACK : SETS[state.quiz.set][state.quiz.i]; }
  function askQ() {
    var Q = curQ(), L = state.quiz.set === 'pick' ? null : SETS[state.quiz.set].length;
    state.msgs.push({ role: 'assistant', content: (L ? '**' + (state.quiz.i + 1) + '/' + L + '** · ' : '') + Q.q });
    save(); render();
  }
  function quizChips(box) {
    var Q = curQ();
    Q.o.forEach(function (o) {
      var on = state.quiz.sel.indexOf(o) > -1;
      var b = el('button', 'zai-chip zai-opt' + (on ? ' on' : ''), esc(o)); b.type = 'button'; b.setAttribute('aria-pressed', on);
      b.addEventListener('click', function () {
        if (!Q.multi || o === 'None') { answer([o]); return; }
        var i = state.quiz.sel.indexOf(o); if (i > -1) state.quiz.sel.splice(i, 1); else state.quiz.sel.push(o); save(); render();
      });
      box.appendChild(b);
    });
    if (Q.multi) { var d = el('button', 'zai-chip zai-done', state.quiz.sel.length ? 'Continue (' + state.quiz.sel.length + ') →' : 'Continue →'); d.type = 'button'; d.addEventListener('click', function () { answer(state.quiz.sel.length ? state.quiz.sel.slice() : ['Not sure']); }); box.appendChild(d); }
    var sk = el('button', 'zai-chip zai-skip', 'Skip'); sk.type = 'button'; sk.addEventListener('click', function () { answer(['Skipped']); }); box.appendChild(sk);
    var st = el('button', 'zai-chip zai-skip', 'Stop questions'); st.type = 'button'; st.addEventListener('click', function () { state.quiz = null; state.msgs.push({ role: 'assistant', content: 'No problem. Ask me anything about Odoo, or share your details for a call.' }); save(); render(); }); box.appendChild(st);
  }
  function answer(vals) {
    var Q = curQ(), v = vals.join(', ');
    state.quiz.a[Q.k] = v; state.quiz.sel = [];
    state.msgs.push({ role: 'user', content: v });
    if (state.quiz.set === 'pick') {
      state.quiz.set = /cyber|secur/i.test(v) ? 'cy' : /IT services|cloud|app|data|jira/i.test(v) ? 'it' : 'odoo'; state.quiz.i = 0;
      save(); render(); setTimeout(askQ, 350); return;
    }
    state.quiz.i++;
    if (state.quiz.i < SETS[state.quiz.set].length) { save(); render(); setTimeout(askQ, 350); return; }
    finishQuiz();
  }
  function summaryText(a, set) {
    var Qs = SETS[set] || QS, parts = [];
    if (a.track) parts.push('interest ' + a.track);
    Qs.forEach(function (q) { if (a[q.k]) parts.push(q.k + ' ' + a[q.k]); });
    return (set === 'cy' ? 'My security requirements: ' : set === 'it' ? 'My IT requirements: ' : 'My requirements: ') + parts.join('; ') + '.';
  }
  function has(v, re) { return !!v && !/Skipped|None|Not sure/.test(v) && re.test(v); }
  function recommend(a, set) {
    var L = [], ind = a.industry && a.industry !== 'Skipped' ? '**' + a.industry + '** ' : '';
    if (set === 'cy') {
      L.push('Here is my suggested security plan for your ' + ind + 'organisation:');
      if (/active/i.test(a.urgency || '')) L.push('• **Active issue first:** WhatsApp +91 98665 71616 now so our incident team can help contain it today.');
      L.push('• **Start with a security risk assessment**' + (has(a.need, /VAPT/) || has(a.env, /web|app|cloud|server/i) ? ' and **VAPT** of ' + (has(a.env, /./) ? a.env : 'your critical systems') : '') + ', giving you a prioritised list of risks and fixes.');
      if (has(a.need, /Compliance/) || /progress|audit|asking|Not sure/.test(a.compliance || '')) L.push('• **Compliance readiness** (ISO 27001, SOC 2, GDPR, DPDP as applicable): gap assessment, policies, controls and audit support.');
      if (has(a.need, /Managed/) || /No security|IT team/.test(a.team || '')) L.push('• **Managed security & monitoring**, so you get continuous protection without building an in-house team.');
      if (has(a.need, /awareness/i) || /phishing/i.test(a.challenge || '')) L.push('• **Staff awareness training** with phishing simulations.');
      L.push('Our security team can turn this into a scoped plan and fixed quote on a ' + CALLNAME + '.');
    } else if (set === 'it') {
      L.push('Here is my suggestion for your ' + ind + 'business:');
      if (has(a.service, /./)) L.push('• **' + a.service + '**, delivered by our IT services team under one accountable partner.');
      if (/Dedicated/i.test(a.service || '') || /Ongoing/i.test(a.stage || '')) L.push('• **Dedicated team (monthly)** or **time & material**, best for ongoing or evolving work.');
      else L.push('• **Fixed-scope project** with clear milestones' + (/exploring/i.test(a.timeline || '') ? ', starting with a short discovery to define scope and cost' : '') + '.');
      if (has(a.tools, /./)) L.push('• **Integrations:** ' + a.tools + '.');
      if (has(a.stack, /AWS|Azure|Google|premise/)) L.push('• Built and run on **' + a.stack + '**, with monitoring and backups.');
      L.push('A consultant can turn this into a roadmap and quote on a ' + CALLNAME + '.');
    } else {
      var big = /51|200/.test(a.size || '') || /countries|companies/i.test(a.entities || ''), explore = /exploring/i.test(a.timeline || '');
      L.push('Here is my suggestion for your ' + ind + 'business:');
      if (/Another ERP/i.test(a.track || '')) L.push('• Our **multi-ERP bench** covers SAP, Dynamics, NetSuite and Zoho: consulting, integration with Odoo, or migration into Odoo.');
      if (explore) L.push('• **Start with our Discover phase:** workshops and a GAP analysis that give you a clear scope, roadmap and fixed quote, with no commitment to build.');
      else if (big) L.push('• **Fixed-scope implementation in phases**, with a dedicated project manager. Core finance and operations go live first.');
      else L.push('• **Fixed-scope implementation** (our most chosen model): agreed scope, milestones and price from GAP analysis to go-live.');
      if (has(a.current, /./) && !/Nothing/.test(a.current)) L.push('• **Data migration from ' + a.current + '**: masters, open transactions and balances, reconciled before cut-over.' + (/older Odoo/i.test(a.current) ? ' We upgrade you to Odoo 19.' : ''));
      if (has(a.apps, /./)) L.push('• **Integrations:** ' + a.apps + '. Several of these connectors are ready-made ZIVO IT apps.');
      if (/countries|companies/i.test(a.entities || '')) L.push('• **Multi-company setup** with inter-company transactions and consolidated reporting.');
      L.push('• After go-live: **hypercare, then an AMC** so your system keeps improving.');
      L.push('A certified consultant can turn this into a roadmap and quote on a ' + CALLNAME + '.');
    }
    L.push(CAL ? 'Book a slot below, or share your details and I will send them your answers.' : 'Share your details below and I will send them your answers.');
    return L.join('\n');
  }
  function finishQuiz() {
    var a = state.quiz.a, set = state.quiz.set; state.quiz = null; state.quizDone = true; state.summary = summaryText(a, set);
    save(); render();
    if (ENDPOINT) { sendAI(state.summary + ' Please recommend the best approach and next step.', true); return; }
    busy = true; render();
    setTimeout(function () { busy = false; var t = recommend(a, set); state.msgs.push({ role: 'assistant', content: t }); if (CAL) state.msgs.push({ role: 'book' }); if (!state.lead) state.msgs.push({ role: 'form' }); save(); render(); say(t); }, 700);
  }

  function calUrl() {
    var u = CAL; try { var x = new URL(CAL); var f = state.form || {};
      if (f.n) x.searchParams.set('name', f.n); if (f.c && /@/.test(f.c)) x.searchParams.set('email', f.c);
      var note = [state.slot ? 'Preferred time: ' + state.slot : '', state.summary || ''].filter(Boolean).join(' | ');
      if (note) x.searchParams.set('a1', note.slice(0, 900)); u = x.toString(); } catch (e) {}
    return u;
  }
  function bookCard() {
    var c = el('div', 'zai-book');
    c.innerHTML = '<span class="zai-bi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M9 15l2 2 4-4"/></svg></span><span class="zai-bt"><b>Book a ' + CALLNAME.replace('free 30-minute', 'free 30-min') + '</b><small>Pick a slot that suits you · instant confirmation</small></span>';
    var a = el('a', 'zai-bk', 'Choose a slot ↗'); a.target = '_blank'; a.rel = 'noopener noreferrer'; a.href = calUrl();
    a.addEventListener('mouseenter', function () { a.href = calUrl(); }); a.addEventListener('focus', function () { a.href = calUrl(); });
    c.appendChild(a); return c;
  }

  function leadForm(m) {
    var f = el('form', 'zai-form');
    if (m.done) { f.innerHTML = '<p class="zai-ok">✓ Thanks, ' + esc(m.done) + '. We have your details and a consultant will reach out within one business day.</p>'; return f; }
    f.innerHTML = '<b>Share your details</b><input name="n" required maxlength="80" placeholder="Your name" aria-label="Your name"><input name="c" maxlength="120" placeholder="Email or WhatsApp number" required aria-label="Email or WhatsApp number"><input name="r" maxlength="300" placeholder="What do you need? (optional)" aria-label="Requirement"><div class="zai-fb"><button type="submit">Send by email</button><a class="zai-wa" target="_blank" rel="noopener noreferrer">WhatsApp</a></div>';
    var wa = f.querySelector('.zai-wa'), sv = state.form || {};
    if (sv.n) f.elements.n.value = sv.n; if (sv.c) f.elements.c.value = sv.c; if (sv.r) f.elements.r.value = sv.r;
    function text() { var d = new FormData(f); return 'Hi ZIVO IT, I would like a ' + (CY ? 'security consultation' : 'discovery call') + '.\nName: ' + (d.get('n') || '') + '\nContact: ' + (d.get('c') || '') + '\nNeed: ' + (d.get('r') || '') + (state.slot ? '\nPreferred time: ' + state.slot : '') + (state.summary ? '\n\n' + state.summary : ''); }
    function upd() { wa.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text()); }
    f.addEventListener('input', function () { var d = new FormData(f); state.form = { n: d.get('n') || '', c: d.get('c') || '', r: d.get('r') || '' }; save(); upd(); }); upd();
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var d = new FormData(f);
      location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('[ZIVO Website] ' + (CY ? 'Security consultation request' : 'Discovery call request')) + '&body=' + encodeURIComponent(text());
      m.done = String(d.get('n') || '').split(' ')[0]; state.lead = true; save(); render();
    });
    wa.addEventListener('click', function () { var d = new FormData(f); if (d.get('n')) { m.done = String(d.get('n')).split(' ')[0]; state.lead = true; save(); setTimeout(render, 300); } });
    return f;
  }

  var TIME = /\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b|\b(today|tomorrow|tonight|morning|afternoon|evening|next week|this week|weekend)\b|\b\d{1,2}(:\d{2})?\s*(am|pm|hrs|o'?clock)\b|\b\d{1,2}(st|nd|rd|th)?\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;
  var FALLBACK = [
    'Good question. ' + (CY ? 'Our security specialists' : 'A certified consultant') + ' can answer that precisely. Share your details and we will get back to you within one business day.',
    'That one is best answered by our specialists for your exact setup. You can book a free call, or tap **' + START + '** so I can understand your needs.',
    'I may not have the full answer here. Our team can help directly on WhatsApp at +91 98665 71616 or on a quick call.'
  ];
  function offline(q) {
    if (TIME.test(q)) {
      state.slot = q.slice(0, 80);
      return { text: 'Noted: **' + esc(state.slot) + '**. ' + (CAL ? 'Please pick that exact slot in the calendar below so it is confirmed instantly, or share your details and we will confirm it with you.' : 'Share your details below and we will confirm that time with you.'), form: 'call' };
    }
    var G = CY ? CYGUIDE.concat(GUIDE.filter(function (g) { return /call\|meet/.test(String(g[0])); })) : ITGUIDE.concat(GUIDE);
    for (var i = 0; i < G.length; i++) if (G[i][0].test(q)) return { text: G[i][1] + (G[i][2] === 'call' ? (CAL ? ' Pick a convenient slot in the calendar below, or tell me a preferred day and time.' : ' Tell me a preferred day and time, and share your details below.') : ''), form: G[i][2] };
    state.fb = ((state.fb || 0) + 1);
    return { text: FALLBACK[(state.fb - 1) % FALLBACK.length], form: state.fb > 1 ? 'call' : 'lead' };
  }

  function ask(q) {
    q = String(q || '').trim(); if (!q || busy) return;
    input.value = '';
    if (state.quiz) { answer([q.slice(0, 200)]); return; }
    if (q === START || /tailor|recommend|suggest.*(plan|setup)|which modules|where (do|should) (i|we) start|security plan/i.test(q)) { state.msgs.push({ role: 'user', content: q }); startQuiz(); return; }
    sendAI(q, false);
  }

  function sendAI(q, hidden) {
    if (!hidden) state.msgs.push({ role: 'user', content: q.slice(0, 600) }); busy = true; save(); render();
    var convo = state.msgs.filter(function (m) { return m.role === 'user' || m.role === 'assistant'; }).map(function (m) { return { role: m.role, content: m.content }; });
    if (hidden) convo.push({ role: 'user', content: q });
    var merged = []; convo.forEach(function (m) { var l = merged[merged.length - 1]; if (l && l.role === m.role) l.content += '\n' + m.content; else merged.push({ role: m.role, content: m.content }); }); convo = merged;
    var done = function (text, form) {
      busy = false; state.msgs.push({ role: 'assistant', content: text });
      if (form === 'call' && CAL && !state.msgs.some(function (m) { return m.role === 'book'; })) state.msgs.push({ role: 'book' });
      else if (form === 'call' && CAL) { state.msgs = state.msgs.filter(function (m) { return m.role !== 'book'; }); state.msgs.push({ role: 'book' }); }
      if (form && !state.lead) { state.msgs = state.msgs.filter(function (m) { return !(m.role === 'form' && !m.done); }); state.msgs.push({ role: 'form' }); }
      save(); render(); say(text);
    };
    if (!ENDPOINT) { var o = offline(q); setTimeout(function () { done(o.text, o.form); }, 650); return; }
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 25000);
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: convo, page: location.pathname }), signal: ctl.signal })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (d) { clearTimeout(t); if (d && d.lead_saved) state.lead = true; if (d && d.reply) done(d.reply, /book|slot|calendar|call/i.test(d.reply) ? 'call' : (hidden && !state.lead)); else { var o = offline(q); done(o.text, o.form); } })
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
    rec.onend = function () { listening = false; micBtn.classList.remove('on'); input.placeholder = HINT; if (final.trim()) ask(final); };
    try { rec.start(); } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
