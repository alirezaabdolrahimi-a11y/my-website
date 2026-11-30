(function () {
  'use strict';
  if (window.NiazContactFlow && window.NiazContactFlow.initialized) return;

  function routePath() {
    var params = new URLSearchParams(window.location.search);
    var requested = params.get('page');
    if (requested) return requested;
    return /^\/rebuild\/?$/i.test(window.location.pathname) ? '/' : (window.location.pathname || '/');
  }

  function language() {
    var path = routePath();
    var match = path.match(/^\/(fa|tr|es|fr)(?:\/|$)/i);
    if (match) return match[1].toLowerCase();
    var params = new URLSearchParams(window.location.search);
    var value = (params.get('lang') || document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
    return ['fa', 'tr', 'es', 'fr'].includes(value) ? value : 'en';
  }

  function homePath(lang) {
    if (lang === 'fa') return '/fa/';
    if (lang === 'tr') return '/tr/';
    if (lang === 'es') return '/es/';
    if (lang === 'fr') return '/fr/';
    return '/';
  }

  function contactHubHref(lang) {
    var home = homePath(lang);
    return /^\/rebuild(?:\/|$)/i.test(window.location.pathname)
      ? '?page=' + encodeURIComponent(home) + '#niaz-contact-hub'
      : home + '#niaz-contact-hub';
  }

  function buildMailtoUrl(form) {
    var controls = Array.prototype.slice.call(form.elements).filter(function (control) {
      return control.name &&
        !/^(?:submit|button|reset|image)$/i.test(control.type || '') &&
        !/^(?:website|website_url)$/i.test(control.name) &&
        !control.disabled;
    });
    var body = controls.map(function (control) {
      var label = control.labels && control.labels.length
        ? control.labels[0].textContent.replace(/\s+/g, ' ').trim()
        : control.name;
      var value = typeof control.value === 'string' ? control.value.trim() : String(control.value || '');
      return value ? label + ': ' + value : '';
    }).filter(Boolean).join('\n');
    var subject = form.getAttribute('data-mail-subject') || 'NIAZ NET Business Enquiry';
    return 'mailto:info@niaznet.net?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  function bindForm(form) {
    if (form.dataset.contactFlowBound === 'true') return;
    form.dataset.contactFlowBound = 'true';
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;
      window.location.href = buildMailtoUrl(form);
    });
  }

  function linkLabel(link) {
    var explicit = link.getAttribute('aria-label') || link.getAttribute('title');
    if (explicit) return explicit.replace(/\s+/g, ' ').trim();
    var heading = link.querySelector('h1,h2,h3,h4,.service-card-title');
    return (heading ? heading.textContent : link.textContent).replace(/\s+/g, ' ').trim();
  }

  function isContactAction(link) {
    var label = linkLabel(link).toLowerCase();
    var href = (link.getAttribute('href') || '').toLowerCase();
    if (!href || /#(?:services|projects|about|news|home|partners)(?:$|[?&])/i.test(href)) return false;
    var contactLabel = /contact|get in touch|enquir|inquir|discuss|request|email.{0,12}(?:our team|us)|send.{0,12}email|تماس|ایمیل|درخواست|iletisim|talep|consulta|demande|contactar|contacter/i.test(label);
    var partnerLabel = /become.{0,24}partner|partnership.{0,24}(?:enquir|discuss|request)|partner.{0,24}(?:enquir|discuss|request|with us)|start.{0,24}partnership|همکاری با ما|شراکت|partenaire/i.test(label);
    var whatsappLabel = /whatsapp|واتساپ/i.test(label) || /wa\.me|whatsapp\.com/i.test(href);
    var contactHref = /(?:contact|become-our-partner)\.html(?:$|[?#])|#(?:contact|enquiry-form|niaz-contact-hub)/i.test(href);
    return contactLabel || partnerLabel || whatsappLabel || contactHref;
  }

  function routeLink(link) {
    if (!isContactAction(link)) return;
    var target = contactHubHref(language());
    if (link.getAttribute('href') !== target) link.setAttribute('href', target);
    link.removeAttribute('target');
    link.removeAttribute('rel');
    link.setAttribute('data-contact-hub-cta', 'true');
  }

  function scan(root) {
    var scope = root || document;
    var links = [];
    if (scope.matches && scope.matches('a')) links.push(scope);
    if (scope.querySelectorAll) {
      Array.prototype.forEach.call(scope.querySelectorAll('a'), function (link) { links.push(link); });
    }
    links.forEach(routeLink);
    if (scope.matches && scope.matches('form#niazContactHubForm')) bindForm(scope);
    if (scope.querySelectorAll) {
      Array.prototype.forEach.call(scope.querySelectorAll('form#niazContactHubForm'), bindForm);
    }
  }

  scan(document);
  if (window.MutationObserver && document.documentElement) {
    var observer = new MutationObserver(function (records) {
      records.forEach(function (record) {
        if (record.type === 'attributes' && record.target.matches && record.target.matches('a')) routeLink(record.target);
        Array.prototype.forEach.call(record.addedNodes || [], function (node) {
          if (node.nodeType === 1) scan(node);
        });
      });
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['href']
    });
  }

  window.NiazContactFlow = {
    initialized: true,
    init: scan,
    buildMailtoUrl: buildMailtoUrl,
    contactHubHref: contactHubHref
  };
})();