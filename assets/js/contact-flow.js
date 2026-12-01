(function () {
  'use strict';
  if (window.NiazContactFlow) return;

  var COPY = {
    en: { website: 'Send via website', outlook: 'Open Outlook draft', success: 'Your enquiry was sent successfully.', hint: 'Send through this website or open a prefilled Outlook draft.', failure: 'Website sending is not available right now. Please use the Outlook draft option.', required: 'Please complete the required fields.', subject: 'NIAZ NET Business Enquiry' },
    fa: { website: 'ارسال درخواست از طریق وب‌سایت', outlook: 'بازکردن پیش‌نویس Outlook', success: 'درخواست شما با موفقیت ارسال شد.', hint: 'درخواست را از طریق وب‌سایت ارسال کنید یا پیش‌نویس Outlook را باز کنید.', failure: 'ارسال مستقیم وب‌سایت در حال حاضر در دسترس نیست. لطفاً از گزینه پیش‌نویس Outlook استفاده کنید.', required: 'لطفاً فیلدهای الزامی را تکمیل کنید.', subject: 'درخواست تجاری - نیازنت' },
    tr: { website: 'Web sitesi üzerinden gönder', outlook: 'Outlook taslağını aç', success: 'Talebiniz başarıyla gönderildi.', hint: 'Talebinizi web sitesi üzerinden gönderin veya önceden doldurulmuş Outlook taslağını açın.', failure: 'Web sitesi üzerinden gönderim şu anda kullanılamıyor. Lütfen Outlook taslağını kullanın.', required: 'Lütfen zorunlu alanları doldurun.', subject: 'NIAZ NET Ticari Talep' },
    es: { website: 'Enviar desde el sitio web', outlook: 'Abrir borrador de Outlook', success: 'Su consulta se ha enviado correctamente.', hint: 'Envíe su consulta desde el sitio web o abra un borrador de Outlook con los datos.', failure: 'El envío desde el sitio web no está disponible. Utilice la opción de borrador de Outlook.', required: 'Complete los campos obligatorios.', subject: 'Consulta comercial - NIAZ NET' },
    fr: { website: 'Envoyer depuis le site web', outlook: 'Ouvrir le brouillon Outlook', success: 'Votre demande a été envoyée.', hint: 'Envoyez votre demande depuis le site ou ouvrez un brouillon Outlook prérempli.', failure: 'L’envoi depuis le site web est indisponible. Utilisez le brouillon Outlook.', required: 'Veuillez remplir les champs obligatoires.', subject: 'Demande commerciale - NIAZ NET' }
  };

  var HUB_COPY = {
    en: { title:'Contact our team', fields:['Full name *','Company','Job title / Position','Phone / WhatsApp','Business email *','Request type','Your request and relevant details *'], options:['General business enquiry','Partnership / distribution','Product sourcing / API','FCM / CMO / contract manufacturing','Regulatory / registration','Other'] },
    tr: { title:'Ekibimizle iletişime geçin', fields:['Ad Soyad *','Şirket','Görev / Pozisyon','Telefon / WhatsApp','İş e-postası *','Talep türü','Talebiniz ve ilgili ayrıntılar *'], options:['Genel ticari talep','İş ortaklığı / distribütörlük','Ürün tedariki / API','FCM / CMO / fason üretim','Mevzuat / ruhsatlandırma','Diğer'] },
    fa: { title:'ارتباط با تیم ما', fields:['نام و نام خانوادگی *','شرکت','عنوان شغلی / سمت','تلفن / واتساپ','ایمیل کاری *','نوع درخواست','شرح درخواست و جزئیات *'], options:['درخواست عمومی تجاری','همکاری / نمایندگی / توزیع','تأمین محصول / API','تولید قراردادی FCM / CMO','رگولاتوری / ثبت محصول','سایر'] },
    es: { title:'Contacte con nuestro equipo', fields:['Nombre completo *','Empresa','Cargo / Puesto','Teléfono / WhatsApp','Correo empresarial *','Tipo de solicitud','Su solicitud y detalles relevantes *'], options:['Consulta comercial general','Alianza / distribución','Abastecimiento de productos / API','FCM / CMO / fabricación por contrato','Regulación / registro','Otro'] },
    fr: { title:'Contactez notre équipe', fields:['Nom complet *','Entreprise','Fonction / Poste','Téléphone / WhatsApp','E-mail professionnel *','Type de demande','Votre demande et les détails utiles *'], options:['Demande commerciale générale','Partenariat / distribution','Approvisionnement / API','FCM / CMO / fabrication sous contrat','Réglementation / enregistrement','Autre'] }
  };

  function routePath() {
    var params = new URLSearchParams(window.location.search);
    return params.get('page') || window.location.pathname || '/';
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
    var lang = match ? match[1].toLowerCase() : (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
    return COPY[lang] ? lang : 'en';
  }

  function homePath(locale) {
    switch (locale) {
      case 'fa': return '/fa/';
      case 'tr': return '/tr/';
      case 'es': return '/es/';
      case 'fr': return '/fr/';
      default: return '/';
    }
  }

  function contactHubHref(locale) {
    var home = homePath(locale);
    return /^\/rebuild(?:\/|$)/i.test(window.location.pathname)
      ? '?page=' + encodeURIComponent(home) + '#niaz-contact-hub'
      : home + '#niaz-contact-hub';
  }

  function getFormSubject(form) {
    return form.getAttribute('data-mail-subject') || form.getAttribute('data-contact-subject') || COPY[language()].subject;
  }

  function formData(form) {
    var raw = new FormData(form);
    if (form.id === 'fcmForm') {
      var grouped = {};
      raw.forEach(function (value, key) {
        if (['company', 'contact', 'email', 'consent', 'website', 'website_url'].indexOf(key) !== -1) return;
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(String(value));
      });
      var details = Object.keys(grouped).map(function (key) {
        var control = Array.prototype.find.call(form.elements, function (element) { return element.name === key; });
        var field = control && control.closest('.fcm-field');
        var choice = control && control.closest('.fcm-choice');
        var label = field
          ? Array.prototype.filter.call(field.childNodes, function (node) { return node.nodeType === 3; }).map(function (node) { return node.textContent; }).join(' ').trim()
          : choice ? ((choice.querySelector('strong') || {}).textContent || key).trim() : key;
        return label + ': ' + grouped[key].join(', ');
      }).join('\n');
      return {
        'Contact name': String(raw.get('contact') || ''),
        'Business email': String(raw.get('email') || ''),
        'Company': String(raw.get('company') || ''),
        'Enquiry details': details,
        website_url: String(raw.get('website') || raw.get('website_url') || '')
      };
    }
    var result = {};
    raw.forEach(function (value, key) {
      result[key] = String(value);
    });
    return result;
  }

  function outlookComposeUrl(form) {
    var fields = formData(form);
    var body = Object.keys(fields).filter(function (key) { return key !== 'website_url'; })
      .map(function (key) { return key + ': ' + fields[key]; }).join('\n');
    var query = 'to=' + encodeURIComponent('info@niaznet.net') +
      '&subject=' + encodeURIComponent(getFormSubject(form)) +
      '&body=' + encodeURIComponent(body);
    return 'https://outlook.office.com/mail/deeplink/compose?' + query;
  }
  function outlookCtaUrl(link) {
    var lang = language();
    var label = linkLabel(link).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ı/g, 'i');
    var partner = /partner|partnership|partenariat|is orta|ortaklik|همکار|همکاری|partenaire|asociaci|colaboraci[oó]n|socio/i.test(label);
    var subjects = {
      en: { business: 'NIAZ NET Business Enquiry', partner: 'NIAZ NET Partnership Enquiry' },
      tr: { business: 'NIAZ NET İş Talebi', partner: 'NIAZ NET İş Ortaklığı Talebi' },
      fa: { business: 'درخواست تماس با NIAZ NET', partner: 'درخواست همکاری با NIAZ NET' },
      es: { business: 'Consulta comercial - NIAZ NET', partner: 'Consulta de colaboración - NIAZ NET' },
      fr: { business: 'Demande commerciale - NIAZ NET', partner: 'Demande de partenariat - NIAZ NET' }
    };
    var subject = (subjects[lang] || subjects.en)[partner ? 'partner' : 'business'];
    var query = 'to=' + encodeURIComponent('info@niaznet.net') + '&subject=' + encodeURIComponent(subject);
    return 'https://outlook.office.com/mail/deeplink/compose?' + query;
  }

  function statusNode(form) {
    var status = form.querySelector('[data-contact-status], #fcmStatus');
    if (!status) {
      status = document.createElement('p');
      status.className = 'form-note';
      status.setAttribute('data-contact-status', 'true');
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      form.appendChild(status);
    }
    return status;
  }

  function ensureOutlookButton(form, actions, labels) {
    if (form.querySelector('[data-open-outlook]')) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-outline';
    button.setAttribute('data-open-outlook', 'true');
    button.textContent = labels.outlook;
    button.addEventListener('click', function () {
      if (!form.reportValidity()) {
        statusNode(form).textContent = COPY[language()].required;
        return;
      }
      window.open(outlookComposeUrl(form), '_blank', 'noopener');
    });
    actions.appendChild(button);
  }

  function bindForm(form) {
    if (form.dataset.contactFlowBound === 'true') return;
    form.dataset.contactFlowBound = 'true';
    form.setAttribute('data-contact-flow', 'true');
    var labels = COPY[language()];
    var submit = form.querySelector('button[type="submit"], input[type="submit"]');
    var actions = form.querySelector('.niaz-form-actions, .fcm-actions, .form-field.full');
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'niaz-form-actions';
      if (submit && submit.parentNode) submit.parentNode.insertBefore(actions, submit);
      else form.appendChild(actions);
    }
    if (submit && submit.parentNode !== actions) actions.appendChild(submit);
    if (submit && submit.tagName === 'BUTTON') submit.textContent = labels.website;
    ensureOutlookButton(form, actions, labels);
    var hint = form.parentElement && form.parentElement.querySelector('.form-note, .niaz-form-note, .fcm-hint');
    if (hint) hint.textContent = labels.hint;

    if (!form.querySelector('[name="website_url"], [name="website"]')) {
      var honeypot = document.createElement('input');
      honeypot.type = 'text';
      honeypot.name = 'website_url';
      honeypot.tabIndex = -1;
      honeypot.autocomplete = 'off';
      honeypot.setAttribute('aria-hidden', 'true');
      honeypot.style.position = 'absolute';
      honeypot.style.width = '1px';
      honeypot.style.height = '1px';
      honeypot.style.padding = '0';
      honeypot.style.margin = '-1px';
      honeypot.style.overflow = 'hidden';
      honeypot.style.clip = 'rect(0, 0, 0, 0)';
      honeypot.style.whiteSpace = 'nowrap';
      honeypot.style.border = '0';
      form.appendChild(honeypot);
    }

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      var status = statusNode(form);
      if (!form.reportValidity()) {
        status.textContent = labels.required;
        return;
      }
      var originalText = submit && submit.textContent;
      if (submit) {
        submit.disabled = true;
        submit.textContent = labels.website + '…';
      }
      status.textContent = '';
      try {
        var values = formData(form);
        var response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({
            subject: getFormSubject(form),
            locale: language(),
            page: window.location.pathname,
            fields: values,
            website_url: values.website_url || values.website || ''
          })
        });
        var result = {};
        try { result = await response.json(); } catch (_) {}
        if (!response.ok || !result.success) throw new Error(result.code || 'contact_delivery_failed');
        status.textContent = labels.success;
        form.reset();
      } catch (_) {
        status.textContent = labels.failure;
      } finally {
        if (submit) {
          submit.disabled = false;
          submit.textContent = originalText || labels.website;
        }
      }
    });
  }

  function updateVisibility() {
    if (!isHomeRoute(routePath())) return;
    var show = ['#contact', '#niaz-contact-hub'].indexOf((window.location.hash || '').toLowerCase()) !== -1;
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
    var t = HUB_COPY[lang] || HUB_COPY.en;

    var section = document.createElement('section');
    section.className = 'container section niaz-contact-hub';
    section.id = 'niaz-contact-hub';
    section.hidden = true;
    var panel = document.createElement('div');
    panel.className = 'page-panel content-panel';
    var heading = document.createElement('h2');
    heading.textContent = t.title;
    panel.appendChild(heading);

    var form = document.createElement('form');
    form.id = 'niazContactHubForm';
    form.className = 'niaz-inquiry-form';
    form.setAttribute('data-mail-subject', COPY[lang].subject);
    form.setAttribute('aria-label', t.title);
    var grid = document.createElement('div');
    grid.className = 'niaz-form-grid';

    function field(labelText, type, required, wide, options, autocomplete) {
      var label = document.createElement('label');
      label.className = 'niaz-form-field' + (wide ? ' wide' : '');
      var control;
      if (type === 'select') {
        control = document.createElement('select');
        (options || []).forEach(function (value) {
          var option = document.createElement('option');
          option.value = value;
          option.textContent = value;
          control.appendChild(option);
        });
      } else if (type === 'textarea') {
        control = document.createElement('textarea');
        control.rows = 5;
      } else {
        control = document.createElement('input');
        control.type = type;
      }
      control.name = labelText;
      control.id = 'niaz-contact-field-' + grid.children.length;
      if (required) control.required = true;
      if (autocomplete) control.autocomplete = autocomplete;
      label.htmlFor = control.id;
      label.appendChild(document.createTextNode(labelText));
      label.appendChild(control);
      grid.appendChild(label);
    }

    field(t.fields[0], 'text', true, false, null, 'name');
    field(t.fields[1], 'text', false, false, null, 'organization');
    field(t.fields[2], 'text', false, false, null, 'organization-title');
    field(t.fields[3], 'tel', false, false, null, 'tel');
    field(t.fields[4], 'email', true, false, null, 'email');
    field(t.fields[5], 'select', true, false, t.options);
    field(t.fields[6], 'textarea', true, true);
    form.appendChild(grid);

    var actions = document.createElement('div');
    actions.className = 'niaz-form-actions';
    var submit = document.createElement('button');
    submit.className = 'btn';
    submit.type = 'submit';
    submit.textContent = lang === 'fa' ? 'ارسال درخواست از طریق وب‌سایت' :
      lang === 'tr' ? 'Web sitesi üzerinden gönder' :
      lang === 'es' ? 'Enviar desde el sitio web' :
      lang === 'fr' ? 'Envoyer depuis le site web' : 'Send via website';
    actions.appendChild(submit);
    form.appendChild(actions);
    var note = document.createElement('p');
    note.className = 'niaz-form-note';
    note.textContent = COPY[lang].hint;
    form.appendChild(note);

    panel.appendChild(form);
    section.appendChild(panel);
    contactSection.insertAdjacentElement('afterend', section);
    bindForm(form);
    updateVisibility();
  }

  function linkLabel(link) {
    var labelled = link.getAttribute('aria-label') || link.getAttribute('title');
    if (labelled) return labelled.replace(/\s+/g, ' ').trim();
    var heading = link.querySelector('h1,h2,h3,h4,.service-card-title');
    if (heading) return heading.textContent.replace(/\s+/g, ' ').trim();
    var directText = Array.prototype.filter.call(link.childNodes, function (node) {
      return node.nodeType === 3;
    }).map(function (node) { return node.textContent; }).join(' ').replace(/\s+/g, ' ').trim();
    if (directText) return directText;
    var span = link.querySelector('span');
    return span ? span.textContent.replace(/\s+/g, ' ').trim() : '';
  }

  function isContactAction(link) {
    var label = linkLabel(link).toLowerCase();
    var href = (link.getAttribute('href') || '').toLowerCase();
    if (!href || /#(?:partners|services|projects|about|news|home)(?:$|[?&])/i.test(href)) return false;
    var contactLabel = /contact|get in touch|enquir|inquir|discuss|request|email.{0,12}(our team|us)|send.{0,12}email|talep|iletişim|تماس|ایمیل|درخواست|consulta|demande|contactar|contacter|envoyer|e-posta|e-mail|correo/i.test(label);
    var partnerLabel = /become.{0,24}partner|partner.{0,24}(enquir|inquir|with|discussion)|partnership.{0,24}(enquir|inquir|discussion)|start.{0,24}partnership|iş ortağ|ortak.{0,24}(olun|iş)|ortaklık.{0,24}(teklif|başvur|talep)|گفت‌وگوی همکاری|همکاری با ما|درخواست همکاری|partenariat|colaboraci[oó]n|solicitud.{0,24}(colaboraci[oó]n|socio)|conviértase.{0,20}socio|devenir partenaire/i.test(label);
    var whatsappLabel = /whatsapp|واتساپ/i.test(label) || /wa\.me|whatsapp\.com/i.test(href);
    return contactLabel || partnerLabel || whatsappLabel ||
      /(?:contact\.html|become-our-partner\.html|#contact|#enquiry-form|#niaz-contact-hub|mailto:.*(?:business|contact|partner|inquiry|enquiry|talep|iletişim))/i.test(href);
  }

  function routeAction(link) {
    if (!isContactAction(link)) return;
    var target = contactHubHref(language());
    if (link.getAttribute('href') !== target) link.setAttribute('href', target);
    link.removeAttribute('target');
    link.removeAttribute('rel');
  }

  function bindLinks(root) {
    var scope = root || document;
    var links = [];
    if (scope.matches && scope.matches('a')) links.push(scope);
    if (scope.querySelectorAll) links = links.concat(Array.prototype.slice.call(scope.querySelectorAll('a')));
    links.forEach(function (link) {
      if (!isContactAction(link)) return;
      link.setAttribute('data-contact-cta', 'true');
      routeAction(link);
      if (link.dataset.contactFlowClickBound === 'true') return;
      link.dataset.contactFlowClickBound = 'true';
      link.addEventListener('click', function (event) {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        window.open(outlookCtaUrl(link), '_blank', 'noopener,noreferrer');
      }, true);
    });
  }

  function init(root) {
    var scope = root || document;
    ensureContactHub(scope);
    bindLinks(scope);
    if (scope.matches && scope.matches('form#niazContactHubForm, form#fcmForm')) bindForm(scope);
    if (scope.querySelectorAll) scope.querySelectorAll('form#niazContactHubForm, form#fcmForm').forEach(bindForm);
  }

  init(document);
  window.addEventListener('hashchange', updateVisibility);
  window.addEventListener('popstate', updateVisibility);
  if (window.MutationObserver) {
    var observer = new MutationObserver(function (records) {
      records.forEach(function (record) {
        record.addedNodes.forEach(function (node) {
          if (node.nodeType === 1) init(node);
        });
        if (record.type === 'attributes' && record.target && record.target.matches && record.target.matches('a')) bindLinks(record.target);
      });
    });
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
  }

  window.NiazContactFlow = { init: init, contactHubHref: contactHubHref };
})();