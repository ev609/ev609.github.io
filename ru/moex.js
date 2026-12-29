/* AlfaFond MOEX — тема, фильтрация каталога акций и трекинг CPA-брокеров в D1 */
(function () {
  'use strict';
  var THEME_KEY = 'af_check_theme';
  var ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  var ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  function applyTheme(mode) {
    var isLight = mode === 'light';
    if (isLight) document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
    var btn = document.getElementById('btnTheme');
    if (btn) btn.innerHTML = isLight ? ICON_MOON : ICON_SUN;
  }

  var saved = 'dark';
  try { if (localStorage.getItem(THEME_KEY) === 'light') saved = 'light'; } catch (e) {}
  applyTheme(saved);
  var btnTheme = document.getElementById('btnTheme');
  if (btnTheme) {
    btnTheme.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      applyTheme(next);
    });
  }

  // Подстановка реальных CPA-ссылок брокеров из AF_OFFERS и трекинг кликов в D1
  document.querySelectorAll('a[data-broker]').forEach(function (a) {
    var broker = a.getAttribute('data-broker');
    var ticker = a.getAttribute('data-ticker') || '';
    if (window.AF_OFFERS && window.AF_OFFERS.ruBrokerUrl) {
      var info = window.AF_OFFERS.ruBrokerUrl(broker, ticker);
      a.href = info.href;
      if (info.sponsored) a.setAttribute('rel', 'sponsored noopener noreferrer');
    }
    a.addEventListener('click', function () {
      if (window.AF_OFFERS && window.AF_OFFERS.track) {
        window.AF_OFFERS.track('click', 'moex_broker', broker + (ticker ? '_' + ticker.toLowerCase() : ''), { lang: 'ru' });
      }
    });
  });

  // Подписка на модельный портфель (из AF_OFFERS.PARTNER_URLS.portfolio_sub_url)
  var subBtn = document.getElementById('btnPortfolioSub');
  if (subBtn) {
    if (window.AF_OFFERS && window.AF_OFFERS.PARTNER_URLS && window.AF_OFFERS.PARTNER_URLS.portfolio_sub_url) {
      subBtn.href = window.AF_OFFERS.PARTNER_URLS.portfolio_sub_url;
      subBtn.setAttribute('target', '_blank');
      subBtn.setAttribute('rel', 'noopener noreferrer');
    }
    if (window.AF_OFFERS && window.AF_OFFERS.track) {
      window.AF_OFFERS.track('view', 'portfolio_sub', 'ru_portfolio_cta', { lang: 'ru' });
    }
    subBtn.addEventListener('click', function () {
      if (window.AF_OFFERS && window.AF_OFFERS.track) {
        window.AF_OFFERS.track('click', 'portfolio_sub', 'ru_portfolio_cta', { lang: 'ru' });
      }
    });
  }

  // Фильтрация каталога /ru/stocks/
  var search = document.getElementById('stocksSearch');
  var sectorPills = document.querySelectorAll('[data-sector-filter]');
  var activeSector = 'all';

  function filterStocks() {
    var tbody = document.getElementById('stocksBody');
    if (!tbody) return;
    var q = (search ? search.value : '').trim().toLowerCase();
    var shown = 0;
    var rows = tbody.querySelectorAll('tr[data-ticker]');
    rows.forEach(function (tr) {
      var sec = tr.getAttribute('data-sector') || '';
      var hay = (tr.getAttribute('data-search') || '').toLowerCase();
      var ok = (activeSector === 'all' || sec === activeSector) && (!q || hay.indexOf(q) !== -1);
      tr.style.display = ok ? '' : 'none';
      if (ok) shown++;
    });
    var badge = document.getElementById('stocksCountBadge');
    if (badge) badge.textContent = 'Показано ' + shown + ' из ' + rows.length;
  }

  if (search) search.addEventListener('input', filterStocks);
  sectorPills.forEach(function (btn) {
    btn.addEventListener('click', function () {
      activeSector = btn.getAttribute('data-sector-filter') || 'all';
      sectorPills.forEach(function (b) {
        b.classList.toggle('on', b === btn);
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      filterStocks();
    });
  });
})();
