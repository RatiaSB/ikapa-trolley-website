/* Ikapa Trolley Services – site behaviour (vanilla JS).
   Sections: 1 config, 2 shared header/footer, 3 UI helpers, 4 quote form. */
(function () {
  'use strict';
  /* 1 – CONFIG: edit contact details here only */
  const C = { name: 'Ikapa Trolley Services (Pty) Ltd', tel1: '066 166 1469', tel2: '',
    wa: '27661661469', email: 'ikapaservices@gmail.com' };
  const SERVICES = ['Trolley maintenance and servicing', 'Trolley bay management', 'Trolley recovery and reclaiming',
    'Spray painting', 'Monthly trolley maintenance contract', 'Custom service package'];
  const NAV = [['index.html', 'Home'], ['about.html', 'About'], ['services.html', 'Services'], ['pricing.html', 'Pricing'], ['contact.html', 'Contact']];
  const tel = n => 'tel:+27' + n.replace(/\s/g, '').slice(1);
  const wa = (t) => 'https://wa.me/' + C.wa + (t ? '?text=' + encodeURIComponent(t) : '');
  const page = location.pathname.split('/').pop() || 'index.html';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* 2 – SHARED HEADER / FOOTER (one place to maintain) */
  const brand = '<a class="brand" href="index.html"><img data-logo src="images/IKAPA Trolley Logo.png" alt="Ikapa Trolley Services logo"><span><b>Ikapa Trolley Services</b><small>We Care</small></span></a>';
  const hdr = $('#site-header');
  if (hdr) hdr.outerHTML = '<header class="hdr"><div class="wrap">' + brand +
    '<button class="burger" aria-expanded="false" aria-controls="nav">Menu</button><nav class="nav" id="nav" aria-label="Main">' +
    NAV.map(n => '<a href="' + n[0] + '"' + (n[0] === page ? ' aria-current="page"' : '') + '>' + n[1] + '</a>').join('') +
    '<a class="btn btn-lime" href="contact.html#quote">Request a Quote</a></nav></div></header>';
  const contactPhones = [C.tel1, C.tel2].filter(Boolean)
    .map(n => '<a href="' + tel(n) + '">' + n + '</a>').join(' / ');
  const ftr = $('#site-footer');
  if (ftr) ftr.outerHTML = '<footer class="ftr"><div class="wrap grid g4">' +
    '<div>' + brand + '<p style="margin-top:1rem">Professional retail trolley maintenance, recovery and servicing in Cape Town.</p><a class="btn btn-wa" href="' + wa() + '">WhatsApp us</a></div>' +
    '<div><h3>Quick links</h3><ul>' + NAV.map(n => '<li><a href="' + n[0] + '">' + n[1] + '</a></li>').join('') + '</ul></div>' +
    '<div><h3>Services</h3><ul>' + SERVICES.slice(0, 4).map(s => '<li><a href="services.html">' + s + '</a></li>').join('') + '</ul></div>' +
    '<div><h3>Contact</h3><address style="font-style:normal">36 Jerome Avenue, Mandalay,<br>Mitchells Plain, Cape Town<br>' + contactPhones +
    '<br><a href="mailto:' + C.email + '">' + C.email + '</a></address></div></div>' +
    '<div class="wrap copy">&copy; ' + new Date().getFullYear() + ' ' + C.name + '. All rights reserved. We Care.</div></footer>';

  /* 3 – UI HELPERS */
  document.documentElement.classList.add('js');
  const burger = $('.burger'), nav = $('#nav');
  if (burger) {
    burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
    nav.addEventListener('click', e => { if (e.target.tagName === 'A') { nav.classList.remove('open'); burger.setAttribute('aria-expanded', false); } });
  }
  // Missing images degrade to a branded panel instead of a broken icon
  const broken = i => { const f = i.closest('.ph'); if (f) f.classList.add('img-missing'); else if (i.hasAttribute('data-logo')) i.style.display = 'none'; };
  $$('img').forEach(i => { i.addEventListener('error', () => broken(i)); if (i.complete && !i.naturalWidth) broken(i); });
  // Scroll reveal
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
    $$('.rv').forEach(el => io.observe(el));
  } else $$('.rv').forEach(el => el.classList.add('in'));
  // Back to top
  const top = document.createElement('button'); top.className = 'top'; top.setAttribute('aria-label', 'Back to top'); top.textContent = '\u2191';
  top.onclick = () => scrollTo({ top: 0, behavior: 'smooth' }); document.body.appendChild(top);
  addEventListener('scroll', () => top.classList.toggle('show', scrollY > 500), { passive: true });
  // FAQ: one open at a time
  $$('details[data-faq]').forEach(d => d.addEventListener('toggle', () => { if (d.open) $$('details[data-faq]').forEach(o => o !== d && (o.open = false)); }));

  /* 4 – QUOTE / ESTIMATE FORM (shared by home, pricing, contact) */
  const opt = (a, ph) => '<option value="">' + ph + '</option>' + a.map(x => '<option>' + x + '</option>').join('');
  const F = (id, label, input) => '<div><label for="' + id + '">' + label + '</label>' + input + '<span class="err" id="e-' + id + '" aria-live="polite"></span></div>';
  const formHTML = '<form class="form" novalidate><div class="fields">' +
    F('company', 'Company / business name *', '<input id="company" name="company" autocomplete="organization">') +
    F('person', 'Contact person *', '<input id="person" name="person" autocomplete="name">') +
    F('email', 'Email address *', '<input id="email" name="email" type="email" autocomplete="email">') +
    F('phone', 'Phone number *', '<input id="phone" name="phone" type="tel" autocomplete="tel">') +
    F('location', 'Business location *', '<input id="location" name="location" placeholder="Suburb / town, e.g. Mitchells Plain">') +
    F('service', 'Service required *', '<select id="service" name="service">' + opt(SERVICES, 'Select a service') + '</select>') +
    F('trolleys', 'Estimated number of trolleys *', '<input id="trolleys" name="trolleys" type="number" min="1" inputmode="numeric">') +
    F('type', 'Once-off or recurring? *', '<select id="type" name="type">' + opt(['Once-off service', 'Recurring service'], 'Select') + '</select>') +
    F('freq', 'Preferred service frequency', '<select id="freq" name="freq">' + opt(['Not applicable (once-off)', 'Daily', 'Weekly', 'Fortnightly', 'Monthly', 'To be discussed'], 'Select') + '</select>') +
    '<div class="full"><label for="info">Additional information</label><textarea id="info" name="info" rows="4"></textarea></div></div>' +
    '<p class="note" style="margin-top:1rem">All prices are subject to assessment and a formal quotation. No prices are shown or calculated here.</p>' +
    '<div class="row"><button class="btn btn-green" type="submit">Prepare my enquiry</button></div><div class="out" hidden tabindex="-1"></div></form>';
  $$('[data-quote-form]').forEach(h => h.innerHTML = formHTML);

  const rules = {
    company: v => v.trim() ? '' : 'Enter your business name.', person: v => v.trim() ? '' : 'Enter a contact name.',
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter a valid email address.',
    phone: v => v.replace(/\D/g, '').length >= 9 ? '' : 'Enter a phone number with at least 9 digits.',
    location: v => v.trim() ? '' : 'Enter your business location.', service: v => v ? '' : 'Choose a service.',
    trolleys: v => +v >= 1 ? '' : 'Enter an estimated number (1 or more).', type: v => v ? '' : 'Choose once-off or recurring.'
  };
  $$('form.form').forEach(form => {
    const check = k => { const el = form.elements[k], m = rules[k](el.value); el.setAttribute('aria-invalid', !!m); $('#e-' + k, form.parentNode).textContent = m; return !m; };
    Object.keys(rules).forEach(k => form.elements[k].addEventListener('blur', () => check(k)));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const ok = Object.keys(rules).map(check).every(Boolean);
      if (!ok) { const bad = $('[aria-invalid=true]', form); bad && bad.focus(); return; }
      const v = k => form.elements[k].value.trim();
      const msg = 'Hello Ikapa Trolley Services, I would like to request a quotation.\n\nBusiness: ' + v('company') + '\nContact person: ' + v('person') +
        '\nEmail: ' + v('email') + '\nPhone: ' + v('phone') + '\nLocation: ' + v('location') + '\nService: ' + v('service') + '\nEstimated trolleys: ' + v('trolleys') +
        '\nService type: ' + v('type') + '\nFrequency: ' + (v('freq') || 'Not specified') + '\nAdditional information: ' + (v('info') || 'None');
      const out = $('.out', form); out.hidden = false;
      out.innerHTML = '<h3>Your enquiry is ready, but not sent yet</h3><p>Choose how to send it. Nothing reaches Ikapa until you press send in WhatsApp or your email app.</p>' +
        '<label for="pv">Enquiry preview</label><textarea id="pv" readonly></textarea><div class="row" style="margin-top:1rem">' +
        '<a class="btn btn-wa" target="_blank" rel="noopener" href="' + wa(msg) + '">Send via WhatsApp</a>' +
        '<a class="btn btn-green" href="mailto:' + C.email + '?subject=' + encodeURIComponent('Quotation request – ' + v('company')) + '&body=' + encodeURIComponent(msg) + '">Send via email</a></div>';
      $('textarea', out).value = msg; out.focus(); out.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });
  // Pre-select service from ?service= or a [data-pick] button
  const pick = s => { const f = $('form.form select[name=service]'); if (f && SERVICES.includes(s)) f.value = s; };
  pick(new URLSearchParams(location.search).get('service'));
  $$('[data-pick]').forEach(a => a.addEventListener('click', () => pick(a.dataset.pick)));
})();
