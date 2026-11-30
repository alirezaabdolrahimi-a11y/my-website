(function () {
  'use strict';
  if (window.NiazContactFlow) return;

  var COPY = {
    en: { website: 'Send via website', outlook: 'Open Outlook draft', success: 'Your enquiry was sent successfully.', hint: 'Send through this website or open a prefilled Outlook draft.', failure: 'Website sending is not available right now. Please use the Outlook draft option.', subject: 'NIAZ NET Business Enquiry' },
    fa: { website: 'ارسال درخواست از طریق وب‌سایت', outlook: 'بازکردن پیش‌نویس Outlook', success: 'درخواست شما با موفقیت ارسال شد.', hint: 'درخواست را از طریق وب‌سایت ارسال کنید یا پیش‌نویس Outlook را باز کنید.', failure: 'ارسال مستقیم وب‌سایت در حال حاضر در دسترس نیست. لطفاً از گزینه پیش‌نویس Outlook استفاده کنید.', subject: 'درخواست تجاری - نیازنت' },
    tr: { website: 'Web sitesi üzerinden gönder', outlook: 'Outlook taslağını aç', success: 'Talebiniz başarıyla gönderildi.', hint: 'Talebinizi web sitesi üzerinden gönderin veya önceden doldurulmuş Outlook taslağını açın.', failure: 'Web sitesi üzerinden gönderim şu anda kullanılamıyor. Lütfen Outlook taslağını kullanın.', subject: 'NIAZ NET Ticari Talep' },
    es: { website: 'Enviar desde el sitio web', outlook: 'Abrir borrador de Outlook', success: 'Su consulta se ha enviado correctamente.', hint: 'Envíe su consulta desde el sitio web o abra un borrador de Outlook con los datos.', failure: 'El envío desde el sitio web no está disponible. Utilice la opción de borrador de Outlook.', subject: 'Consulta comercial - NIAZ NET' },
    fr: { website: 'Envoyer depuis le site web', outlook: 'Ouvrir le brouillon Outlook', success: 'Votre demande a été envoyée.', hint: 'Envoyez votre demande depuis le site ou ouvrez un brouillon Outlook prérempli.', failure: 'L’envoi depuis le site web est indisponible. Utilisez le brouillon Outlook.', subject: 'Demande commerciale - NIAZ NET' }
  };

  function language() {
    var path = window.location.pathname || '/';
    var match = path.match(/^\/(fa|tr|es|fr)(?:\/|$)/i);
    var lang = match ? match[1].toLowerCase() : (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
    return COPY[lang] ? lang : 'en';
  }

  function getFormSubject(form) {
    return form.getAttribute('data-mail-subject') || form.getAttribute('data-contact-subject') || COPY[language()].subject;
  }

  function formData(form) {
    var result = {};
    new FormData(form).forEach(function (value, key) {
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

  function statusNode(form) {
    var status = form.querySelector('[data-contact-status]');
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
      if (!form.reportValidity()) return;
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
    var actions = form.querySelector('.niaz-form-actions, .form-field.full');
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'niaz-form-actions';
      if (submit && submit.parentNode) submit.parentNode.insertBefore(actions, submit);
      else form.appendChild(actions);
    }
    if (submit && submit.parentNode !== actions) actions.appendChild(submit);
    if (submit && submit.tagName === 'BUTTON') submit.textContent = labels.website;
    ensureOutlookButton(form, actions, labels);
    var hint = form.parentElement && form.parentElement.querySelector('.form-note, .niaz-form-note');
    if (hint) hint.textContent = labels.hint;

    if (!form.querySelector('[name="website_url"]')) {
      var honeypot = document.createElement('input');
      honeypot.type = 'text';
      honeypot.name = 'website_url';
      honeypot.tabIndex = -1;
      honeypot.autocomplete = 'off';
      honeypot.setAttribute('aria-hidden', 'true');
      honeypot.style.position = 'absolute';
      honeypot.style.left = '-10000px';
      honeypot.style.width = '1px';
      honeypot.style.height = '1px';
      form.appendChild(honeypot);
    }

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      var status = statusNode(form);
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
            website_url: values.website_url || ''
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
    var partnerLabel = /become.{0,24}partner|partner.{0,24}(enquir|inquir|with|discussion)|partnership.{0,24}(enquir|inquir|discussion)|start.{0,24}partnership|iş ortağ|ortak.{0,24}(olun|iş)|ortaklık.{0,24}(teklif|başvur|talep)|همکاری با ما|درخواست همکاری|conviértase.{0,20}socio|convertirse.{0,20}socio|socio.{0,20}(solicitud|consulta|contacto)|devenir partenaire/i.test(label);
    return contactLabel || partnerLabel ||
      /(?:contact\.html|become-our-partner\.html|#contact|#enquiry-form|#niaz-contact-hub|mailto:.*(?:business|contact|partner|inquiry|enquiry|talep|iletişim))/i.test(href);
  }

  function routeAction(link) {
    var href = link.getAttribute('href') || '';
    var label = linkLabel(link).toLowerCase();
    var isPartner = /become.{0,24}partner|partnership|partner|iş ortağ|ortak|همکاری|socio|partenaire/i.test(label) || /become-our-partner/i.test(href);
    if (/^mailto:/i.test(href) || /(?:contact|become-our-partner)\.html(?:[?#]|$)/i.test(href)) {
      var locale = language();
      var prefix = locale === 'en' ? '/' : '/' + locale + '/';
      var target = prefix + (isPartner ? 'become-our-partner.html' : 'contact.html') + '#enquiry-form';
      if ((window.location.pathname || '/').replace(/\/$/, '') === target.split('#')[0].replace(/\/$/, '')) target = '#enquiry-form';
      if (href.toLowerCase() !== target.toLowerCase()) link.setAttribute('href', target);
      link.removeAttribute('target');
      link.removeAttribute('rel');
    } else if (/#niaz-contact-hub$/i.test(href) || /^#enquiry-form$/i.test(href)) {
      return;
    } else if (/#contact(?:$|[?])/i.test(href)) {
      if (document.querySelector('form#enquiry-form')) link.setAttribute('href', '#enquiry-form');
      else if (document.querySelector('form#niazContactHubForm')) link.setAttribute('href', '#niaz-contact-hub');
      else {
        var lang = language();
        var base = lang === 'en' ? '/' : '/' + lang + '/';
        link.setAttribute('href', base + 'contact.html#enquiry-form');
      }
    }
  }

  function bindLinks(root) {
    var scope = root || document;
    var links = [];
    if (scope.matches && scope.matches('a')) links.push(scope);
    if (scope.querySelectorAll) links = links.concat(Array.prototype.slice.call(scope.querySelectorAll('a')));
    links.forEach(function (link) {
      if (isContactAction(link)) {
        link.setAttribute('data-contact-cta', 'true');
        routeAction(link);
      }
    });
  }

  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('a') : null;
    if (!link || !isContactAction(link) || link.hasAttribute('data-no-outlook')) return;
    var label = linkLabel(link);
    var subject = /partner|ortak|همکاری|partenaire|socio/i.test(label + ' ' + (link.getAttribute('href') || ''))
      ? 'NIAZ NET Partnership Enquiry'
      : 'NIAZ NET — ' + (label || COPY[language()].subject).slice(0, 90);
    var body = 'Enquiry: ' + (label || COPY[language()].subject) + '\nPage: ' + window.location.href;
    window.open('https://outlook.office.com/mail/deeplink/compose?to=' + encodeURIComponent('info@niaznet.net') + '&subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body), '_blank', 'noopener');
  }, true);

  function init(root) {
    var scope = root || document;
    bindLinks(scope);
    if (scope.matches && scope.matches('form')) bindForm(scope);
    if (scope.querySelectorAll) scope.querySelectorAll('form[data-mailto-form], form#enquiry-form, form#niazContactHubForm').forEach(bindForm);
  }

  init(document);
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

  window.NiazContactFlow = { init: init };
})();