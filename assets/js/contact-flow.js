(function () {
  'use strict';
  if (window.NiazContactFlow && window.NiazContactFlow.initialized) return;

  var COPY = {
    en: {
      title:'Contact our team',
      fields:['Full name *','Company','Job title / Position','Phone / WhatsApp','Business email *','Request type','Your request and relevant details *'],
      options:['General business enquiry','Partnership / distribution','Product sourcing / API','FCM / CMO / contract manufacturing','Regulatory / registration','Other'],
      submit:'SEND ENQUIRY BY EMAIL →',
      note:'Your email application will open with the details addressed to info@niaznet.net. Review and press Send.'
    },
    tr: {
      title:'Ekibimizle iletişime geçin',
      fields:['Ad Soyad *','Şirket','Görev / Pozisyon','Telefon / WhatsApp','İş e-postası *','Talep türü','Talebiniz ve ilgili ayrıntılar *'],
      options:['Genel ticari talep','İş ortaklığı / distribütörlük','Ürün tedariki / API','FCM / CMO / fason üretim','Mevzuat / ruhsatlandırma','Diğer'],
      submit:'E-POSTA İLE TALEP GÖNDER →',
      note:'E-posta uygulamanız info@niaznet.net adresine hazırlanmış bir taslak açacaktır. Kontrol edip Gönder’e basın.'
    },
    fa: {
      title:'ارتباط با تیم ما',
      fields:['نام و نام خانوادگی *','شرکت','عنوان شغلی / سمت','تلفن / واتساپ','ایمیل کاری *','نوع درخواست','شرح درخواست و جزئیات *'],
      options:['درخواست عمومی تجاری','همکاری / نمایندگی / توزیع','تأمین محصول / API','تولید قراردادی FCM / CMO','رگولاتوری / ثبت محصول','سایر'],
      submit:'ارسال درخواست از طریق ایمیل ←',
      note:'ایمیل پیش‌نویس‌شده به info@niaznet.net باز می‌شود؛ اطلاعات را بررسی و ارسال کنید.'
    },
    es: {
      title:'Contacte con nuestro equipo',
      fields:['Nombre completo *','Empresa','Cargo / Puesto','Teléfono / WhatsApp','Correo empresarial *','Tipo de solicitud','Su solicitud y detalles relevantes *'],
      options:['Consulta comercial general','Alianza / distribución','Abastecimiento de productos / API','FCM / CMO / fabricación por contrato','Regulación / registro','Otro'],
      submit:'ENVIAR CONSULTA POR CORREO →',
      note:'Se abrirá un borrador dirigido a info@niaznet.net. Revíselo y pulse Enviar.'
    },
    fr: {
      title:'Contactez notre équipe',
      fields:['Nom complet *','Entreprise','Fonction / Poste','Téléphone / WhatsApp','E-mail professionnel *','Type de demande','Votre demande et les détails utiles *'],
      options:['Demande commerciale générale','Partenariat / distribution','Approvisionnement / API','FCM / CMO / fabrication sous contrat','Réglementation / enregistrement','Autre'],
      submit:'ENVOYER PAR E-MAIL →',
      note:'Un brouillon adressé à info@niaznet.net sera ouvert. Vérifiez-le puis envoyez-le.'
    }
  };

  function routePath() {
    var params = new URLSearchParams(window.location.search);
    var requested = params.get('page');
    if (requested) return requested;
    return /^\/rebuild\/?$/i.test(window.location.pathname) ? '/' : (window.location.pathname || '/');
  }

  function normalizedPath(path) {
    return (path || '/').replace(/\/index\.html$/i, '/').replace(/\/+$/, '/') || '/';
  }

  function isHomeRoute(path) {
    var normalized = normalizedPath(path);
    return normalized === '/' || /^\/(?:fa|tr|es|fr)\/$/i.test(normalized);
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

  function makeField(doc, labelText, name, type, required, wide, options) {
    var label = doc.createElement('label');
    label.className = 'niaz-form-field' + (wide ? ' wide' : '');
    var control;
    if (type === 'select') {
      control = doc.createElement('select');
      (options || []).forEach(function (optionText) {
        var option = doc.createElement('option');
        option.value = optionText;
        option.textContent = optionText;
        control.appendChild(option);
      });
    } else if (type === 'textarea') {
      control = doc.createElement('textarea');
      control.rows = 5;
    } else {
      control = doc.createElement('input');
      control.type = type;
    }
    control.id = 'niaz-contact-' + name;
    control.name = name;
    if (required) control.required = true;
    if (name === 'full_name') control.autocomplete = 'name';
    if (name === 'company') control.autocomplete = 'organization';
    if (name === 'job_title') control.autocomplete = 'organization-title';
    if (name === 'phone') control.autocomplete = 'tel';
    if (name === 'email') control.autocomplete = 'email';
    label.htmlFor = control.id;
    label.appendChild(doc.createTextNode(labelText));
    label.appendChild(control);
    return label;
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
        ? control.labels[0].childNodes[0].textContent.replace(/\s+/g, ' ').trim()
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

  function updateVisibility() {
    if (!isHomeRoute(routePath())) return;
    var show = ['#contact', '#niaz-contact-hub'].includes((window.location.hash || '').toLowerCase());
    var contactSection = document.getElementById('contact');
    var hub = document.getElementById('niaz-contact-hub');
    if (contactSection) contactSection.hidden = !show;
    if (hub) hub.hidden = !show;
    if (show && hub && window.location.hash.toLowerCase() === '#niaz-contact-hub') {
      window.requestAnimationFrame(function () { hub.scrollIntoView({ block: 'start' }); });
    }
  }

  function ensureContactHub(root) {
    if (!isHomeRoute(routePath()) || document.getElementById('niazContactHubForm')) return;
    var scope = root || document;
    var contactSection = scope.matches && scope.matches('#contact')
      ? scope
      : (scope.querySelector && scope.querySelector('#contact')) || document.getElementById('contact');
    if (!contactSection) return;

    var lang = language();
    var t = COPY[lang] || COPY.en;
    var doc = document;
    var section = doc.createElement('section');
    section.className = 'container section niaz-contact-hub';
    section.id = 'niaz-contact-hub';
    section.hidden = true;

    var panel = doc.createElement('div');
    panel.className = 'page-panel content-panel';
    var heading = doc.createElement('h2');
    heading.textContent = t.title;
    panel.appendChild(heading);

    var form = doc.createElement('form');
    form.id = 'niazContactHubForm';
    form.className = 'niaz-inquiry-form';
    form.setAttribute('data-mailto-form', 'true');
    form.setAttribute('data-mail-subject', 'NIAZ NET Business Enquiry');
    form.setAttribute('aria-label', t.title);

    var grid = doc.createElement('div');
    grid.className = 'niaz-form-grid';
    grid.appendChild(makeField(doc, t.fields[0], 'full_name', 'text', true, false));
    grid.appendChild(makeField(doc, t.fields[1], 'company', 'text', false, false));
    grid.appendChild(makeField(doc, t.fields[2], 'job_title', 'text', false, false));
    grid.appendChild(makeField(doc, t.fields[3], 'phone', 'tel', false, false));
    grid.appendChild(makeField(doc, t.fields[4], 'email', 'email', true, false));
    grid.appendChild(makeField(doc, t.fields[5], 'request_type', 'select', true, false, t.options));
    grid.appendChild(makeField(doc, t.fields[6], 'details', 'textarea', true, true));
    form.appendChild(grid);

    var actions = doc.createElement('div');
    actions.className = 'niaz-form-actions';
    var submit = doc.createElement('button');
    submit.className = 'btn';
    submit.type = 'submit';
    submit.textContent = t.submit;
    actions.appendChild(submit);
    form.appendChild(actions);

    var note = doc.createElement('p');
    note.className = 'niaz-form-note';
    note.textContent = t.note;
    form.appendChild(note);

    panel.appendChild(form);
    section.appendChild(panel);
    contactSection.insertAdjacentElement('afterend', section);
    bindForm(form);
    updateVisibility();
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
    ensureContactHub(scope);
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
  window.addEventListener('hashchange', updateVisibility);
  window.addEventListener('popstate', updateVisibility);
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