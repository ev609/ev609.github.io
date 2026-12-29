/* AlfaFond /check/rating — живой авто-рейтинг провайдеров, типов IP и стран
 * на основе обезличенных проверок из Cloudflare D1 (без хранения IP и PII).
 */
(function () {
  'use strict';

  var API = 'https://alfafond-check-feed.9690000.workers.dev/rating';
  var THEME_KEY = 'af_check_theme';
  var RAW_LANG = (document.documentElement.lang || 'ru').toLowerCase();
  var LANG = RAW_LANG.indexOf('zh') === 0 ? 'zh'
    : RAW_LANG.indexOf('es') === 0 ? 'es'
    : RAW_LANG.indexOf('en') === 0 ? 'en' : 'ru';

  var I18N = {
    ru: {
      types: {
        all: 'Все',
        residential: 'Домашний ISP',
        mobile: 'Мобильный',
        datacenter: 'Дата-центр',
        vpn: 'VPN',
        proxy: 'Прокси',
        tor: 'Tor',
        unknown: 'Не определён'
      },
      loading: 'Загружаем реальные замеры…',
      empty: 'По выбранному фильтру пока нет замеров. Запустите первую проверку своей сети.',
      errTitle: 'Не удалось загрузить рейтинг',
      retry: 'Повторить',
      checksUnit: 'пров.',
      cleanSuffix: 'чистых',
      shown: function (n, total) { return 'Показано ' + n + ' из ' + total; },
      themeLight: 'Включить светлую тему',
      themeDark: 'Включить тёмную тему',
      offerTag: 'Ваша сеть в рейтинге',
      offerTitle: 'Проверьте, сколько баллов набирает ваш текущий IP в ChatGPT и Claude',
      offerDesc: 'Проверка занимает 5–12 секунд прямо в браузере. Мы не сохраняем ваш IP — в этот рейтинг попадает только обезличенный итог.',
      offerBtn: 'Проверить свою сеть →',
      offerCheckUrl: '/check/'
    },
    en: {
      types: {
        all: 'All',
        residential: 'Residential ISP',
        mobile: 'Mobile',
        datacenter: 'Datacenter',
        vpn: 'VPN',
        proxy: 'Proxy',
        tor: 'Tor',
        unknown: 'Unknown'
      },
      loading: 'Loading live measurements…',
      empty: 'No measurements for this filter yet. Run a network check to add an anonymized sample.',
      errTitle: 'Failed to load live rating',
      retry: 'Retry',
      checksUnit: 'checks',
      cleanSuffix: 'clean',
      shown: function (n, total) { return 'Showing ' + n + ' of ' + total; },
      themeLight: 'Switch to light theme',
      themeDark: 'Switch to dark theme',
      offerTag: 'Benchmark your route',
      offerTitle: 'See how your current IP scores across 18 AI services',
      offerDesc: 'Takes 5–12 seconds right in your browser. Zero IP logging — only anonymized network stats feed this live rating.',
      offerBtn: 'Run network check →',
      offerCheckUrl: '/check/en/',
      partnerTag: 'Featured clean route',
      partnerTitle: 'Need a 95–100/100 residential IP for ChatGPT & Claude?',
      partnerDesc: 'Skip datacenter and VPN blocks with verified residential routes tested on AlfaFond /check.',
      partnerBtn: 'View recommended route →'
    },
    zh: {
      types: {
        all: '全部',
        residential: '住宅宽带',
        mobile: '移动网络',
        datacenter: '机房 / 云',
        vpn: 'VPN',
        proxy: '代理',
        tor: 'Tor',
        unknown: '未知'
      },
      loading: '正在加载实时统计…',
      empty: '该筛选条件下暂无数据，点击检测即可贡献一条匿名记录。',
      errTitle: '实时榜单加载失败',
      retry: '重试',
      checksUnit: '次检测',
      cleanSuffix: '高分率',
      shown: function (n, total) { return '显示 ' + n + ' / ' + total + ' 条'; },
      themeLight: '切换为浅色主题',
      themeDark: '切换为深色主题',
      offerTag: '对比你的网络',
      offerTitle: '测一测你当前的 IP 在 ChatGPT 与 Claude 中能拿多少分',
      offerDesc: '全程在浏览器内完成，耗时 5–12 秒。不保存 IP，仅将匿名评分汇入本实时榜单。',
      offerBtn: '立即检测网络 →',
      offerCheckUrl: '/check/zh/',
      partnerTag: '精选纯净线路',
      partnerTitle: '需要稳定 95–100/100 的住宅 IP 访问 ChatGPT 与 Claude？',
      partnerDesc: '避开机房与公共 VPN 风控，使用经 AlfaFond /check 验证的纯净住宅线路。',
      partnerBtn: '查看推荐线路 →'
    },
    es: {
      types: {
        all: 'Todos',
        residential: 'Residencial ISP',
        mobile: 'Móvil',
        datacenter: 'Centro de datos',
        vpn: 'VPN',
        proxy: 'Proxy',
        tor: 'Tor',
        unknown: 'Desconocido'
      },
      loading: 'Cargando mediciones en vivo…',
      empty: 'Aún no hay mediciones con este filtro. Ejecuta una comprobación para aportar un dato anónimo.',
      errTitle: 'No se pudo cargar el ranking',
      retry: 'Reintentar',
      checksUnit: 'pruebas',
      cleanSuffix: 'limpias',
      shown: function (n, total) { return 'Mostrando ' + n + ' de ' + total; },
      themeLight: 'Cambiar a tema claro',
      themeDark: 'Cambiar a tema oscuro',
      offerTag: 'Evalúa tu conexión',
      offerTitle: 'Comprueba qué puntuación obtiene tu IP actual en ChatGPT y Claude',
      offerDesc: 'Tarda 5–12 segundos directamente en el navegador. Sin guardar tu IP: solo datos agregados y anónimos.',
      offerBtn: 'Comprobar mi red →',
      offerCheckUrl: '/check/es/',
      partnerTag: 'Ruta recomendada',
      partnerTitle: '¿Necesitas una IP residencial de 95–100/100 para ChatGPT y Claude?',
      partnerDesc: 'Evita bloqueos de centros de datos y VPN con rutas residenciales verificadas.',
      partnerBtn: 'Ver ruta recomendada →'
    }
  };

  var T = I18N[LANG] || I18N.en;
  var regionNames = null;
  try {
    if (typeof Intl !== 'undefined' && Intl.DisplayNames) {
      regionNames = new Intl.DisplayNames([LANG === 'zh' ? 'zh-Hans' : LANG], { type: 'region' });
    }
  } catch (e) { regionNames = null; }

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function countryLabel(code) {
    if (!code || code === '--') return '—';
    try {
      var name = regionNames && regionNames.of(code);
      return name ? name + ' (' + code + ')' : code;
    } catch (e) {
      return code;
    }
  }

  function toneOf(score) {
    return score >= 85 ? 'ok' : score >= 60 ? 'warn' : 'bad';
  }

  function typeBadge(ipType) {
    var cls = (ipType === 'residential' || ipType === 'mobile') ? 'ok'
      : (ipType === 'tor' || ipType === 'proxy') ? 'bad'
      : (ipType === 'datacenter' || ipType === 'vpn') ? 'warn' : '';
    var label = (T.types && T.types[ipType]) || ipType;
    return '<span class="badge ' + cls + '">' + esc(label) + '</span>';
  }

  // Переключатель светлой / тёмной темы (синхронно с /check/)
  var ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  var ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  function applyTheme(mode) {
    var isLight = mode === 'light';
    if (isLight) document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
    var btn = $('btnTheme');
    if (btn) {
      btn.innerHTML = isLight ? ICON_MOON : ICON_SUN;
      var lbl = isLight ? T.themeDark : T.themeLight;
      btn.setAttribute('aria-label', lbl);
      btn.setAttribute('title', lbl);
    }
  }

  function wireTheme() {
    var saved = 'dark';
    try { if (localStorage.getItem(THEME_KEY) === 'light') saved = 'light'; } catch (e) {}
    applyTheme(saved);
    var btn = $('btnTheme');
    if (btn) {
      btn.addEventListener('click', function () {
        var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
        applyTheme(next);
      });
    }
  }

  var state = {
    data: null,
    filter: 'all',
    query: ''
  };

  function readInitialFilter() {
    try {
      var f = (new URLSearchParams(location.search).get('filter') || 'all').toLowerCase();
      if (T.types && T.types[f]) state.filter = f;
    } catch (e) {}
  }

  function syncFilterButtons() {
    document.querySelectorAll('[data-type-filter]').forEach(function (btn) {
      var active = btn.getAttribute('data-type-filter') === state.filter;
      btn.classList.toggle('on', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function renderProviders() {
    var tbody = $('ratingBody');
    var countBadge = $('ratingCountBadge');
    if (!tbody || !state.data) return;

    var all = state.data.providers || [];
    var q = state.query.trim().toLowerCase();
    var filtered = all.filter(function (row) {
      if (state.filter !== 'all' && row.ipType !== state.filter) return false;
      if (q) {
        var hay = (row.provider + ' ' + row.loc + ' ' + countryLabel(row.loc)).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    if (countBadge) countBadge.textContent = T.shown(filtered.length, all.length);

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="dim">' + esc(T.empty) + '</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(function (r) {
      var tone = toneOf(r.avgScore);
      var range = r.minScore === r.maxScore ? String(r.avgScore) : (r.minScore + '–' + r.maxScore);
      return '<tr>' +
        '<td><b>' + esc(r.provider) + '</b></td>' +
        '<td>' + esc(countryLabel(r.loc)) + '</td>' +
        '<td>' + typeBadge(r.ipType) + '</td>' +
        '<td class="num"><span class="score-pill ' + tone + '">' + esc(r.avgScore) + '</span></td>' +
        '<td class="num">' +
          '<div class="rate-bar">' +
            '<div class="rate-track"><div class="rate-fill ' + (r.cleanRate >= 80 ? '' : r.cleanRate >= 50 ? 'warn' : 'bad') + '" style="width:' + Math.max(0, Math.min(100, r.cleanRate)) + '%"></div></div>' +
            '<span class="mono-xs">' + esc(r.cleanRate) + '%</span>' +
          '</div>' +
        '</td>' +
        '<td class="mono-xs num">' + esc(r.checks) + ' <span class="dim">(' + esc(range) + ')</span></td>' +
      '</tr>';
    }).join('');
  }

  function renderBreakdowns() {
    var byTypeEl = $('byTypeList');
    var byCountryEl = $('byCountryList');
    if (!state.data) return;

    var types = state.data.byType || [];
    if (byTypeEl) {
      byTypeEl.innerHTML = types.length ? types.map(function (r) {
        return '<div class="kv">' +
          '<span>' + typeBadge(r.ipType) + '</span>' +
          '<b><span class="score-pill ' + toneOf(r.avgScore) + '">' + esc(r.avgScore) + '</span> ' +
          '<span class="mono-xs dim" style="margin-left:6px">' + esc(r.cleanRate) + '% ' + esc(T.cleanSuffix) + ' · ' + esc(r.checks) + ' ' + esc(T.checksUnit) + '</span></b>' +
        '</div>';
      }).join('') : '<div class="dim">—</div>';
    }

    var countries = state.data.byCountry || [];
    if (byCountryEl) {
      byCountryEl.innerHTML = countries.length ? countries.map(function (r) {
        return '<div class="kv">' +
          '<span>' + esc(countryLabel(r.loc)) + '</span>' +
          '<b><span class="score-pill ' + toneOf(r.avgScore) + '">' + esc(r.avgScore) + '</span> ' +
          '<span class="mono-xs dim" style="margin-left:6px">' + esc(r.cleanRate) + '% ' + esc(T.cleanSuffix) + ' · ' + esc(r.checks) + ' ' + esc(T.checksUnit) + '</span></b>' +
        '</div>';
      }).join('') : '<div class="dim">—</div>';
    }
  }

  function renderOffer() {
    var box = $('ratingOfferSlot');
    if (!box) return;
    var partnerUrl = (window.AF_OFFERS && window.AF_OFFERS.PARTNER_URLS && window.AF_OFFERS.PARTNER_URLS.rating_featured) || '';
    var usePartner = LANG !== 'ru' && !!partnerUrl;
    var offerId = usePartner ? (LANG + '_rating_partner') : (LANG + '_rating_to_check');
    var href = usePartner ? partnerUrl : T.offerCheckUrl;
    var relAttr = usePartner ? ' rel="sponsored noopener noreferrer" target="_blank"' : '';

    box.hidden = false;
    box.innerHTML =
      '<div class="offer-card">' +
        '<div class="offer-body">' +
          '<span class="offer-tag">' + esc(usePartner ? T.partnerTag : T.offerTag) + '</span>' +
          '<h3 class="offer-title">' + esc(usePartner ? T.partnerTitle : T.offerTitle) + '</h3>' +
          '<p class="offer-desc">' + esc(usePartner ? T.partnerDesc : T.offerDesc) + '</p>' +
        '</div>' +
        '<div class="offer-actions">' +
          '<a class="btn btn-ok rating-cta-btn" href="' + esc(href) + '"' + relAttr + '>' + esc(usePartner ? T.partnerBtn : T.offerBtn) + '</a>' +
        '</div>' +
      '</div>';

    if (window.AF_OFFERS && typeof window.AF_OFFERS.track === 'function') {
      window.AF_OFFERS.track('view', 'rating_cta', offerId, { lang: LANG, scoreBand: 'na' });
      var btn = box.querySelector('.rating-cta-btn');
      if (btn) {
        btn.addEventListener('click', function () {
          window.AF_OFFERS.track('click', 'rating_cta', offerId, { lang: LANG, scoreBand: 'na' });
        });
      }
    }
  }

  function loadRating() {
    var tbody = $('ratingBody');
    if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="dim">' + esc(T.loading) + '</td></tr>';

    fetch(API + '?days=30&limit=100', { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (json) {
        if (!json || !json.ok) throw new Error('bad_response');
        state.data = json;
        var s = json.summary || {};
        if ($('kpiChecks')) $('kpiChecks').textContent = String(s.totalChecks || 0);
        if ($('kpiAvg')) $('kpiAvg').textContent = (s.avgScore || 0) + '/100';
        if ($('kpiClean')) $('kpiClean').textContent = (s.cleanRate || 0) + '%';
        if ($('kpiProviders')) $('kpiProviders').textContent = (s.uniqueProviders || 0) + ' / ' + (s.uniqueCountries || 0);
        renderProviders();
        renderBreakdowns();
      })
      .catch(function () {
        if (tbody) {
          tbody.innerHTML = '<tr><td colspan="6"><span class="dim">' + esc(T.errTitle) + '</span> ' +
            '<button type="button" id="btnRetryRating" class="link-btn" style="margin-left:8px;color:var(--ok)">' + esc(T.retry) + '</button></td></tr>';
          var retryBtn = $('btnRetryRating');
          if (retryBtn) retryBtn.addEventListener('click', loadRating);
        }
      });
  }

  function init() {
    wireTheme();
    readInitialFilter();
    syncFilterButtons();

    document.querySelectorAll('[data-type-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.filter = btn.getAttribute('data-type-filter') || 'all';
        syncFilterButtons();
        renderProviders();
      });
    });

    var search = $('ratingSearch');
    if (search) {
      search.addEventListener('input', function () {
        state.query = search.value || '';
        renderProviders();
      });
    }

    renderOffer();
    loadRating();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
