(function () {
  'use strict';

  var root = document.getElementById('niazApiCatalog');
  if (!root || root.dataset.ready === 'true') return;

  var input = root.querySelector('#niazApiSearch');
  var filter = root.querySelector('#niazApiCategory');
  var sort = root.querySelector('#niazApiSort');
  var body = root.querySelector('#niazApiResults');
  var count = root.querySelector('#niazApiCount');
  var empty = root.querySelector('#niazApiEmpty');
  if (!input || !filter || !body || !count || !empty) return;

  root.dataset.ready = 'true';
  var rows = Array.from(body.querySelectorAll('tr'));
  rows.forEach(function (row, index) {
    row.dataset.originalIndex = String(index);
  });
  var queryLanguage = new URLSearchParams(window.location.search).get('lang');
  var routeLocaleMatch = (window.location.pathname || '/').match(/^\/(tr|es|fr|fa)(?:\/|$)/i);
  var language = routeLocaleMatch ? routeLocaleMatch[1].toLowerCase() : queryLanguage === 'fa' ? 'fa' : (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();

  function render() {
    var locale = language === 'fa' ? 'fa' : language === 'tr' ? 'tr' : language === 'es' ? 'es' : language === 'fr' ? 'fr' : 'en';
    var query = input.value.trim().toLocaleLowerCase(locale);
    var category = filter.value;
    var ordered = rows.slice();

    if (sort) {
      if (sort.value === 'name-asc') {
        ordered.sort(function (a, b) { return a.dataset.name.localeCompare(b.dataset.name, locale); });
      } else if (sort.value === 'name-desc') {
        ordered.sort(function (a, b) { return b.dataset.name.localeCompare(a.dataset.name, locale); });
      } else if (sort.value === 'category') {
        ordered.sort(function (a, b) {
          return a.dataset.category.localeCompare(b.dataset.category, locale) ||
            a.dataset.name.localeCompare(b.dataset.name, locale);
        });
      } else {
        ordered.sort(function (a, b) {
          return Number(a.dataset.originalIndex) - Number(b.dataset.originalIndex);
        });
      }
    }

    var shown = 0;
    ordered.forEach(function (row) {
      var visible = (!query || row.textContent.toLocaleLowerCase(locale).includes(query)) &&
        (category === 'all' || category === '' || row.dataset.category === category);
      row.hidden = !visible;
      if (visible) shown += 1;
      body.appendChild(row);
    });

    count.textContent = locale === 'fa'
      ? 'نمایش ' + shown + ' مورد از ' + rows.length + ' مورد'
      : locale === 'tr'
        ? shown + ' / ' + rows.length + ' kayıt gösteriliyor'
        : locale === 'es'
          ? 'Mostrando ' + shown + ' de ' + rows.length + ' registros'
          : locale === 'fr'
            ? 'Affichage de ' + shown + ' sur ' + rows.length + ' entrées'
            : 'Showing ' + shown + ' of ' + rows.length + ' records';
    empty.hidden = shown !== 0;
    empty.style.display = shown ? 'none' : 'block';
  }

  input.addEventListener('input', render);
  filter.addEventListener('change', render);
  if (sort) sort.addEventListener('change', render);
  render();
})();
