(function () {
  'use strict';
  if (document.documentElement.dataset.niazSiteShellInitialized === 'true') return;
  document.documentElement.dataset.niazSiteShellInitialized = 'true';


  // Load slideshow styles only on pages that contain the slideshow component.
  if (document.querySelector('.hero-showcase') && !document.querySelector('link[data-niaz-hero-showcase]')) {
    var slideshowStylesheet = document.createElement('link');
    slideshowStylesheet.rel = 'stylesheet';
    slideshowStylesheet.href = '/assets/css/hero-showcase.css';
    slideshowStylesheet.dataset.niazHeroShowcase = 'true';
    document.head.appendChild(slideshowStylesheet);
  }

  if (!document.querySelector('.whatsapp-float')) {
    var whatsappLink = document.createElement('a');
    whatsappLink.className = 'whatsapp-float';
    whatsappLink.href = 'https://wa.me/905340143473';
    whatsappLink.target = '_blank';
    whatsappLink.rel = 'noopener noreferrer';
    var whatsappPath = window.location.pathname || '/';
    var whatsappQueryLanguage = new URLSearchParams(window.location.search).get('lang');
    var whatsappRouteMatch = whatsappPath.match(/^\/(tr|es|fr|fa)(?:\/|$)/i);
    var whatsappLanguage = whatsappRouteMatch ? whatsappRouteMatch[1].toLowerCase() : whatsappQueryLanguage === 'fa' ? 'fa' : (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
    var whatsappLabels = { en: 'Message NIAZ NET on WhatsApp', fa: 'ارسال پیام به نیازنت در واتساپ', tr: 'WhatsApp üzerinden NIAZ NET\'e mesaj gönder', es: 'Enviar un mensaje a NIAZ NET por WhatsApp', fr: 'Envoyer un message à NIAZ NET sur WhatsApp' };
    whatsappLink.setAttribute('aria-label', whatsappLabels[whatsappLanguage] || whatsappLabels.en);
    whatsappLink.title = 'WhatsApp';
    whatsappLink.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.52 3.48A11.8 11.8 0 0 0 12.12 0C5.58 0 .25 5.32.25 11.87c0 2.09.55 4.13 1.6 5.93L.15 24l6.36-1.67a11.9 11.9 0 0 0 5.61 1.43h.01c6.54 0 11.87-5.32 11.87-11.87 0-3.17-1.24-6.15-3.48-8.41ZM12.13 21.7a9.85 9.85 0 0 1-5.02-1.37l-.36-.21-3.77.99 1.01-3.67-.23-.38a9.82 9.82 0 1 1 8.37 4.64Zm5.39-7.36c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.5 1.69.64.71.23 1.36.2 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z"/></svg><span>Chat on WhatsApp</span>';
    document.body.appendChild(whatsappLink);
  }

  // One shared contact destination and one single enquiry form across the site.
  var params = new URLSearchParams(window.location.search);
  var previewPage = params.get('page');
  var requestedPath = previewPage || (/^\/rebuild\/?$/i.test(window.location.pathname) ? '/' : (window.location.pathname || '/'));
  var localeMatch = requestedPath.match(/^\/(tr|es|fr|fa)(?:\/|$)/i);
  var localeValue = localeMatch ? localeMatch[1] : (params.get('lang') || document.documentElement.lang || 'en');
  var locale = String(localeValue).slice(0, 2).toLowerCase();
  var homePath = locale === 'fa' ? '/fa/' : locale === 'tr' ? '/tr/' : locale === 'es' ? '/es/' : locale === 'fr' ? '/fr/' : '/';
  var isPreviewRenderer = /^\/rebuild(?:\/|$)/i.test(window.location.pathname);
  var contactTarget = isPreviewRenderer ? '?page=' + encodeURIComponent(homePath) + '#niaz-contact-hub' : homePath + '#niaz-contact-hub';
  // Contact visibility rules are defined by the homepage stylesheets.

  // Remove only the obsolete newsletter form. The shared contact module owns the homepage form;
  // the specialized FCM/CMO questionnaire remains intact.
  document.querySelectorAll('form#newsletterForm').forEach(function (form) { form.remove(); });
  document.querySelectorAll('.footer-col.newsletter').forEach(function (column) {
    var footerCopy = {
      en: ['Contact NIAZ NET','For business enquiries and cooperation opportunities, contact our team.','CONTACT OUR TEAM →'],
      tr: ['NIAZ NET ile iletişim','Ticari talepler ve iş birliği fırsatları için ekibimizle iletişime geçin.','EKİBİMİZLE İLETİŞİME GEÇİN →'],
      fa: ['ارتباط با نیاز نت','برای درخواست‌های تجاری و فرصت‌های همکاری با تیم ما در ارتباط باشید.','ارتباط با تیم ما ←'],
      es: ['Contacte con NIAZ NET','Para consultas comerciales y oportunidades de colaboración, contacte con nuestro equipo.','CONTACTE CON NUESTRO EQUIPO →'],
      fr: ['Contacter NIAZ NET','Pour toute demande commerciale ou opportunité de partenariat, contactez notre équipe.','CONTACTER NOTRE ÉQUIPE →']
    };
    var ft = footerCopy[locale] || footerCopy.en;
    column.innerHTML = '<h3>' + ft[0] + '</h3><p>' + ft[1] + '</p><a class="footer-contact-link" href="' + contactTarget + '">' + ft[2] + '</a>';
  });

  // Shared contact-hub styling and behavior are loaded once for legacy pages.
  if (!document.querySelector('link[data-contact-hub-styles]')) {
    var contactHubStyles = document.createElement('link');
    contactHubStyles.rel = 'stylesheet';
    contactHubStyles.href = '/assets/css/contact-hub.css';
    contactHubStyles.setAttribute('data-contact-hub-styles', 'true');
    document.head.appendChild(contactHubStyles);
  }

  var contactFlowScript = document.createElement('script');
  contactFlowScript.src = '/assets/js/contact-flow.js';
  contactFlowScript.async = false;
  document.head.appendChild(contactFlowScript);

  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  if (!document.querySelector('script[src="/language-switcher.js"]')) {
    var languageScript = document.createElement('script');
    languageScript.src = '/language-switcher.js';
    languageScript.async = true;
    document.head.appendChild(languageScript);
  }

  var pathname = window.location.pathname || '/';
  var isHomePage = pathname === '/' || /(?:^|\/)index\.html$/.test(pathname);
  if (!isHomePage) {
    var localeMatch = pathname.match(/^\/(tr|es|fr|fa)(?:\/|$)/i);
    var queryLanguage = new URLSearchParams(window.location.search).get('lang');
    var homeHref = localeMatch
      ? (localeMatch[1].toLowerCase() === 'fa'
          ? '/index.html?lang=fa#home'
          : '/' + localeMatch[1].toLowerCase() + '/index.html#home')
      : (queryLanguage === 'fa' ? '/index.html?lang=fa#home' : '/index.html#home');

    document.querySelectorAll('a[href="#home"]').forEach(function (link) {
      link.setAttribute('href', homeHref);
    });
  }

  var toggle = document.getElementById('mobileToggle');
  var nav = document.getElementById('navLinks');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? '×' : '☰';
    });

    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.textContent = '☰';
      });
    });
  }
})();
