/* AlfaFond /ai-pricing — живой бенчмарк цен LLM API и калькулятор месячного бюджета.
 * Источник данных: Cloudflare Worker https://alfafond-ai-pricing.9690000.workers.dev/models
 * (только реальные официальные цены из OpenRouter Public Models API, кэш 30 мин).
 */
(function () {
  'use strict';

  var API = 'https://alfafond-ai-pricing.9690000.workers.dev/models';
  var THEME_KEY = 'af_check_theme';
  var RAW_LANG = (document.documentElement.lang || 'en').toLowerCase();
  var LANG = RAW_LANG.indexOf('zh') === 0 ? 'zh'
    : RAW_LANG.indexOf('es') === 0 ? 'es'
    : RAW_LANG.indexOf('ru') === 0 ? 'ru' : 'en';

  var I18N = {
    en: {
      loading: 'Loading live AI model prices…',
      empty: 'No models match these filters. Try clearing search or choosing "All".',
      errTitle: 'Failed to load live model pricing',
      retry: 'Retry',
      updated: 'Synced',
      allProviders: 'All providers',
      shown: function (n, total) { return 'Showing ' + n + ' of ' + total; },
      free: 'FREE',
      vision: 'Vision',
      reasoning: 'Reasoning',
      apiBtn: 'API →',
      themeLight: 'Switch to light theme',
      themeDark: 'Switch to dark theme',
      offerTag: 'Self-host open LLMs & save 50–80%',
      offerTitle: 'Paying too much for token APIs? Run DeepSeek, Qwen or Llama on dedicated cloud GPUs',
      offerDesc: 'Deploy serverless or dedicated GPUs on RunPod with pay-per-second billing, or spin up an AI backend server with $200 free cloud credit.',
      offerBtn: 'Launch GPU on RunPod →',
      offerSecondary: 'Get $200 cloud credit →',
      offerUrl: '/dev/?utm_source=ai_pricing#hire',
      offerSecondaryUrl: '/check/en/'
    },
    zh: {
      loading: '正在加载实时 AI 模型价格…',
      empty: '当前筛选条件下暂无模型，请清空搜索或选择“全部”。',
      errTitle: '无法加载实时模型价格',
      retry: '重试',
      updated: '同步于',
      allProviders: '全部厂商',
      shown: function (n, total) { return '显示 ' + n + ' / ' + total + ' 个模型'; },
      free: '免费',
      vision: '视觉',
      reasoning: '推理',
      apiBtn: 'API →',
      themeLight: '切换为浅色主题',
      themeDark: '切换为深色主题',
      offerTag: '自托管开源大模型 · 节省 50–80% 成本',
      offerTitle: 'Token API 账单过高？在云端 GPU 上直接部署 DeepSeek / Qwen / Llama',
      offerDesc: '使用 RunPod 按秒计费的无服务器 GPU 运行开源模型，或领取 $200 云服务器免费额度部署你的 AI 后端。',
      offerBtn: '使用 RunPod GPU →',
      offerSecondary: '领取 $200 云额度 →',
      offerUrl: '/dev/?utm_source=ai_pricing_zh#hire',
      offerSecondaryUrl: '/check/zh/'
    },
    es: {
      loading: 'Cargando precios en vivo de modelos de IA…',
      empty: 'No hay modelos con estos filtros. Prueba a borrar la búsqueda o elegir "Todos".',
      errTitle: 'No se pudieron cargar los precios en vivo',
      retry: 'Reintentar',
      updated: 'Actualizado',
      allProviders: 'Todos los proveedores',
      shown: function (n, total) { return 'Mostrando ' + n + ' de ' + total; },
      free: 'GRATIS',
      vision: 'Visión',
      reasoning: 'Razonamiento',
      apiBtn: 'API →',
      themeLight: 'Cambiar a tema claro',
      themeDark: 'Cambiar a tema oscuro',
      offerTag: 'Auto-hospeda LLMs y ahorra 50–80%',
      offerTitle: '¿Factura alta en APIs? Ejecuta DeepSeek, Qwen o Llama en GPUs en la nube',
      offerDesc: 'Despliega GPUs serverless por segundo en RunPod o lanza tu servidor de IA con $200 de crédito gratis en DigitalOcean.',
      offerBtn: 'Probar GPU en RunPod →',
      offerSecondary: 'Obtener $200 crédito →',
      offerUrl: '/dev/?utm_source=ai_pricing_es#hire',
      offerSecondaryUrl: '/check/es/'
    },
    ru: {
      loading: 'Загружаем актуальные цены моделей ИИ…',
      empty: 'По выбранным фильтрам моделей нет. Очистите поиск или выберите «Все».',
      errTitle: 'Не удалось загрузить актуальные цены моделей',
      retry: 'Повторить',
      updated: 'Обновлено',
      allProviders: 'Все провайдеры',
      shown: function (n, total) { return 'Показано ' + n + ' из ' + total; },
      free: 'FREE',
      vision: 'Vision',
      reasoning: 'Reasoning',
      apiBtn: 'API →',
      themeLight: 'Включить светлую тему',
      themeDark: 'Включить тёмную тему',
      offerTag: 'Свои GPU для LLM · экономия 50–80%',
      offerTitle: 'Высокий чек на токен-API? Запустите DeepSeek, Qwen или Llama на облачных GPU',
      offerDesc: 'Аренда GPU с посекундной тарификацией на RunPod для open-source моделей или $200 бесплатного кредита на облачный сервер DigitalOcean.',
      offerBtn: 'Запустить GPU на RunPod →',
      offerSecondary: 'Получить $200 на сервер →',
      offerUrl: '/dev/ru/?utm_source=ai_pricing_ru#hire',
      offerSecondaryUrl: '/check/'
    }
  };

  var T = I18N[LANG] || I18N.en;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtPrice1M(v) {
    if (v === 0) return '$0';
    if (v == null || !Number.isFinite(v)) return '—';
    if (v < 0.01) return '$' + v.toFixed(4);
    if (v < 1) return '$' + v.toFixed(3);
    return '$' + v.toFixed(2);
  }

  function fmtMonthly(v) {
    if (v === 0) return '$0';
    if (!Number.isFinite(v)) return '—';
    if (v < 1) return '$' + v.toFixed(2);
    if (v < 100) return '$' + v.toFixed(1);
    return '$' + Math.round(v).toLocaleString('en-US');
  }

  function fmtCtx(n) {
    var v = Number(n);
    if (!Number.isFinite(v) || v <= 0) return '—';
    if (v >= 1000000) return (v / 1000000).toFixed(v % 1000000 === 0 ? 0 : 1) + 'M';
    return Math.round(v / 1000) + 'K';
  }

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

  var PAGE_DS = (document.body && document.body.dataset) || {};
  var ALLOWED_PROVIDERS = PAGE_DS.allowedProviders
    ? PAGE_DS.allowedProviders.split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean)
    : null;
  var DEFAULT_CAT = PAGE_DS.defaultCat || (ALLOWED_PROVIDERS ? 'all' : 'tier1');

  var state = {
    data: null,
    filter: DEFAULT_CAT, // 'tier1' | 'all' | 'free' | 'cheap' | 'vision' | 'ctx1m'
    provider: 'all',
    query: '',
    inM: 15,             // Input M tokens / month
    outM: 5,             // Output M tokens / month
    useCache: false,     // 50% prompt cache hits
    sortCol: 'monthly',  // 'inPer1M' | 'outPer1M' | 'blended' | 'monthly' | 'ctx'
    sortDir: 'asc'
  };

  function getBaseModels() {
    var all = (state.data && state.data.models) || [];
    if (!ALLOWED_PROVIDERS || !ALLOWED_PROVIDERS.length) return all;
    return all.filter(function (m) {
      return ALLOWED_PROVIDERS.indexOf(String(m.provider || '').toLowerCase()) !== -1;
    });
  }

  function calcMonthly(m) {
    var inM = Math.max(0, Number(state.inM) || 0);
    var outM = Math.max(0, Number(state.outM) || 0);
    var inPrice = m.inPer1M;
    if (state.useCache && m.cachePer1M != null && m.cachePer1M < m.inPer1M) {
      inPrice = 0.5 * m.inPer1M + 0.5 * m.cachePer1M;
    }
    return inM * inPrice + outM * m.outPer1M;
  }

  function renderKpis() {
    if (!state.data || !state.data.summary) return;
    var s = state.data.summary;
    var e1 = $('kpiModels');
    var e2 = $('kpiMedian');
    var e3 = $('kpiFree');
    var e4 = $('kpiCheapest');
    var sub4 = $('kpiCheapestSub');

    if (ALLOWED_PROVIDERS && ALLOWED_PROVIDERS.length) {
      var scoped = getBaseModels();
      var paid = scoped.filter(function (m) { return !m.free && m.blended > 0; }).sort(function (a, b) { return a.blended - b.blended; });
      var freeCount = scoped.filter(function (m) { return m.free; }).length;
      var med = paid.length ? paid[Math.floor(paid.length / 2)].blended : 0;
      var cheap = paid[0] || null;
      if (e1) e1.textContent = String(scoped.length) + ' · ' + ALLOWED_PROVIDERS.length + ' labs';
      if (e2) e2.textContent = med ? fmtPrice1M(med) : '—';
      if (e3) e3.textContent = String(freeCount);
      if (e4) e4.textContent = cheap ? fmtPrice1M(cheap.blended) : '—';
      if (sub4 && cheap) sub4.textContent = cheap.providerName + ' · ' + cheap.name;
    } else {
      if (e1) e1.textContent = String(s.totalModels) + ' · ' + s.providersCount + ' prov';
      if (e2) e2.textContent = fmtPrice1M(s.medianBlended);
      if (e3) e3.textContent = String(s.freeModels);
      if (e4 && s.cheapestPaid) e4.textContent = fmtPrice1M(s.cheapestPaid.blended);
      if (sub4 && s.cheapestPaid) sub4.textContent = s.cheapestPaid.providerName + ' · ' + s.cheapestPaid.name;
    }

    var upd = $('pricingUpdated');
    if (upd && state.data.ts) {
      var dt = new Date(state.data.ts);
      upd.textContent = T.updated + ' ' + String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');
    }

    var sel = $('provSelect');
    if (sel && state.data.providers) {
      var cur = state.provider;
      var provList = state.data.providers.filter(function (p) {
        return !ALLOWED_PROVIDERS || ALLOWED_PROVIDERS.indexOf(String(p.id || '').toLowerCase()) !== -1;
      });
      var html = '<option value="all">' + esc(T.allProviders) + '</option>';
      provList.forEach(function (p) {
        html += '<option value="' + esc(p.id) + '">' + esc(p.name) + ' (' + esc(p.count) + ')</option>';
      });
      sel.innerHTML = html;
      sel.value = cur;
    }
  }

  function renderTable() {
    var tbody = $('pricingBody');
    var badge = $('pricingCountBadge');
    if (!tbody || !state.data) return;

    var all = getBaseModels();
    var q = state.query.trim().toLowerCase();
    var filtered = all.filter(function (m) {
      if (state.filter === 'tier1' && !m.tier1) return false;
      if (state.filter === 'free' && !m.free) return false;
      if (state.filter === 'cheap' && (m.free || m.blended > 1)) return false;
      if (state.filter === 'vision' && !m.vision) return false;
      if (state.filter === 'reasoning' && !m.reasoning) return false;
      if (state.filter === 'ctx1m' && m.ctx < 1000000) return false;
      if (state.provider !== 'all' && m.provider !== state.provider) return false;
      if (q && (m.name + ' ' + m.id + ' ' + m.providerName).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    var mul = state.sortDir === 'asc' ? 1 : -1;
    filtered.sort(function (a, b) {
      var av = state.sortCol === 'monthly' ? calcMonthly(a) : Number(a[state.sortCol] || 0);
      var bv = state.sortCol === 'monthly' ? calcMonthly(b) : Number(b[state.sortCol] || 0);
      return (av - bv) * mul;
    });

    document.querySelectorAll('#pricingHead .th-sort').forEach(function (th) {
      var k = th.getAttribute('data-sort');
      th.classList.toggle('sorted', k === state.sortCol);
      th.classList.toggle('asc', k === state.sortCol && state.sortDir === 'asc');
      th.classList.toggle('desc', k === state.sortCol && state.sortDir === 'desc');
    });

    if (badge) badge.textContent = T.shown(filtered.length, all.length);
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="dim">' + esc(T.empty) + '</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.slice(0, 180).map(function (m) {
      var monthly = calcMonthly(m);
      var costCls = monthly === 0 || m.blended <= 0.6 ? 'cheap' : m.blended >= 5 ? 'high' : 'mid';
      var tags = '';
      if (m.free) tags += '<span class="mini-tag free">' + esc(T.free) + '</span>';
      if (m.vision) tags += '<span class="mini-tag vis">' + esc(T.vision) + '</span>';
      if (m.reasoning) tags += '<span class="mini-tag">' + esc(T.reasoning) + '</span>';

      var linkInfo = (window.AF_OFFERS && window.AF_OFFERS.aiModelUrl)
        ? window.AF_OFFERS.aiModelUrl(m.id)
        : { href: 'https://openrouter.ai/' + encodeURI(m.id), sponsored: false };
      var rel = linkInfo.sponsored ? 'sponsored noopener noreferrer' : 'noopener noreferrer';

      return '<tr>' +
        '<td><div class="model-cell"><span class="model-title" title="' + esc(m.id) + '">' + esc(m.name) + '</span><div class="model-meta">' + tags + '</div></div></td>' +
        '<td><span class="ex-badge">' + esc(m.providerName) + '</span></td>' +
        '<td class="num mono-xs">' + esc(fmtPrice1M(m.inPer1M)) + '</td>' +
        '<td class="num mono-xs">' + esc(fmtPrice1M(m.outPer1M)) + '</td>' +
        '<td class="num mono-xs dim">' + esc(fmtPrice1M(m.blended)) + '</td>' +
        '<td class="num"><span class="cost-pill ' + costCls + '">' + esc(fmtMonthly(monthly)) + '</span></td>' +
        '<td class="num mono-xs dim">' + esc(fmtCtx(m.ctx)) + '</td>' +
        '<td class="num"><a class="trade-btn" href="' + esc(linkInfo.href) + '" target="_blank" rel="' + rel + '" data-track-model="' + esc(m.provider) + '">' + esc(T.apiBtn) + '</a></td>' +
      '</tr>';
    }).join('');
  }

  function renderOfferSlot() {
    var slot = $('pricingOfferSlot');
    if (!slot) return;
    var urls = (window.AF_OFFERS && window.AF_OFFERS.PARTNER_URLS) || {};
    var gpuUrl = urls.cloud_gpu_ref || T.offerUrl;
    var doUrl = urls.digitalocean_ref || T.offerSecondaryUrl;
    var gpuExt = !!urls.cloud_gpu_ref;
    var doExt = !!urls.digitalocean_ref;
    var gpuRel = gpuExt ? ' rel="sponsored noopener noreferrer" target="_blank"' : '';
    var doRel = doExt ? ' rel="sponsored noopener noreferrer" target="_blank"' : '';
    var pOfferId = gpuExt ? ('runpod_gpu_' + LANG) : ('ai_opt_' + LANG);
    var sOfferId = doExt ? ('digitalocean_ai_' + LANG) : ('ai_to_check_' + LANG);

    slot.hidden = false;
    slot.innerHTML =
      '<div class="offer-card" data-slot="ai_pricing_bottom">' +
        '<div class="offer-body">' +
          '<span class="offer-tag">' + esc(T.offerTag) + '</span>' +
          '<h3 class="offer-title">' + esc(T.offerTitle) + '</h3>' +
          '<p class="offer-desc">' + esc(T.offerDesc) + '</p>' +
        '</div>' +
        '<div class="offer-actions">' +
          '<a class="btn btn-ok offer-primary" href="' + esc(gpuUrl) + '"' + gpuRel + '>' + esc(T.offerBtn) + '</a>' +
          '<a class="btn btn-ghost offer-secondary" href="' + esc(doUrl) + '"' + doRel + '>' + esc(T.offerSecondary) + '</a>' +
        '</div>' +
      '</div>';

    if (window.AF_OFFERS && window.AF_OFFERS.track) {
      window.AF_OFFERS.track('view', 'ai_pricing_bottom', pOfferId, { lang: LANG });
      var p = slot.querySelector('.offer-primary');
      if (p) p.addEventListener('click', function () {
        window.AF_OFFERS.track('click', 'ai_pricing_bottom', pOfferId, { lang: LANG });
      });
      var s = slot.querySelector('.offer-secondary');
      if (s) s.addEventListener('click', function () {
        window.AF_OFFERS.track('click', 'ai_pricing_bottom', sOfferId, { lang: LANG });
      });
    }
    if (window.AF_OFFERS && window.AF_OFFERS.appendStarsProCard) {
      window.AF_OFFERS.appendStarsProCard(slot, 'ai', LANG);
    }
  }

  function load() {
    var tbody = $('pricingBody');
    if (tbody) tbody.innerHTML = '<tr><td colspan="8" class="dim">' + esc(T.loading) + '</td></tr>';
    fetch(API, { mode: 'cors' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        if (!data || !data.ok) throw new Error('bad_payload');
        state.data = data;
        renderKpis();
        renderTable();
      })
      .catch(function () {
        if (tbody) {
          tbody.innerHTML = '<tr><td colspan="8"><span class="bad-t">' + esc(T.errTitle) + '</span> <button type="button" class="btn btn-ghost" id="btnPricingRetry">' + esc(T.retry) + '</button></td></tr>';
          var rb = $('btnPricingRetry');
          if (rb) rb.addEventListener('click', load);
        }
      });
  }

  function wireControls() {
    document.querySelectorAll('[data-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.inM = Number(btn.getAttribute('data-in') || 15);
        state.outM = Number(btn.getAttribute('data-out') || 5);
        var inEl = $('inTokensInput');
        var outEl = $('outTokensInput');
        if (inEl) inEl.value = state.inM;
        if (outEl) outEl.value = state.outM;
        document.querySelectorAll('[data-preset]').forEach(function (b) {
          b.classList.toggle('on', b === btn);
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderTable();
      });
    });

    var inEl = $('inTokensInput');
    if (inEl) inEl.addEventListener('input', function () {
      var v = Number(inEl.value);
      if (Number.isFinite(v) && v >= 0) { state.inM = v; renderTable(); }
    });

    var outEl = $('outTokensInput');
    if (outEl) outEl.addEventListener('input', function () {
      var v = Number(outEl.value);
      if (Number.isFinite(v) && v >= 0) { state.outM = v; renderTable(); }
    });

    var cacheEl = $('cacheToggle');
    if (cacheEl) cacheEl.addEventListener('change', function () {
      state.useCache = !!cacheEl.checked;
      renderTable();
    });

    document.querySelectorAll('[data-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.filter = btn.getAttribute('data-cat') || 'tier1';
        document.querySelectorAll('[data-cat]').forEach(function (b) {
          b.classList.toggle('on', b === btn);
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderTable();
      });
    });

    var provSel = $('provSelect');
    if (provSel) provSel.addEventListener('change', function () {
      state.provider = provSel.value || 'all';
      renderTable();
    });

    var search = $('pricingSearch');
    if (search) search.addEventListener('input', function () {
      state.query = search.value || '';
      renderTable();
    });

    document.querySelectorAll('#pricingHead .th-sort').forEach(function (th) {
      th.addEventListener('click', function () {
        var col = th.getAttribute('data-sort');
        if (state.sortCol === col) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
        else { state.sortCol = col; state.sortDir = col === 'ctx' ? 'desc' : 'asc'; }
        renderTable();
      });
    });

    var seoRow = document.querySelector('.seo-links-row');
    if (seoRow && !seoRow.querySelector('.seo-chip-pro') && window.AF_OFFERS && window.AF_OFFERS.proAlertsUrl) {
      var sc = window.AF_OFFERS.starsCopy ? window.AF_OFFERS.starsCopy(LANG) : { topBtn: 'Alerts' };
      var chip = document.createElement('a');
      chip.className = 'seo-chip seo-chip-pro';
      chip.href = window.AF_OFFERS.proAlertsUrl('ai', LANG);
      chip.target = '_blank';
      chip.rel = 'noopener noreferrer';
      chip.textContent = '★ ' + sc.topBtn;
      chip.addEventListener('click', function () {
        if (window.AF_OFFERS && window.AF_OFFERS.track) {
          window.AF_OFFERS.track('click', 'ai_top_alert', 'tg_pro_bot_ai', { lang: LANG });
        }
      });
      seoRow.appendChild(chip);
    }

    var tbody = $('pricingBody');
    if (tbody) {
      tbody.addEventListener('click', function (ev) {
        var a = ev.target && ev.target.closest ? ev.target.closest('a[data-track-model]') : null;
        if (!a || !window.AF_OFFERS || !window.AF_OFFERS.track) return;
        window.AF_OFFERS.track('click', 'ai_pricing_api', a.getAttribute('data-track-model'), { lang: LANG });
      });
    }
  }

  wireTheme();
  wireControls();
  renderOfferSlot();
  load();
})();
