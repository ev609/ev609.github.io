/* AlfaFond /gpu-pricing — живой бенчмарк цен облачных GPU (RunPod + Vast.ai)
 * и калькулятор окупаемости Self-Host GPU vs AI Token API.
 * Поддерживает языки EN / ZH / ES / RU (определяется по <html lang="...">).
 * Источники: ТОЛЬКО реальные публичные API (никаких выдуманных цен):
 * - https://alfafond-gpu-pricing.9690000.workers.dev/gpus (RunPod GraphQL + Vast.ai Verified)
 * - https://alfafond-ai-pricing.9690000.workers.dev/models (OpenRouter Public Catalog)
 */
(function () {
  'use strict';

  var GPU_API = 'https://alfafond-gpu-pricing.9690000.workers.dev/gpus';
  var AI_API = 'https://alfafond-ai-pricing.9690000.workers.dev/models';
  var THEME_KEY = 'af_check_theme';

  var RAW_LANG = (document.documentElement.lang || 'en').toLowerCase();
  var LANG = RAW_LANG.indexOf('zh') === 0 ? 'zh'
    : RAW_LANG.indexOf('es') === 0 ? 'es'
    : RAW_LANG.indexOf('ru') === 0 ? 'ru' : 'en';

  var I18N = {
    en: {
      themeLight: 'Switch to light theme',
      themeDark: 'Switch to dark theme',
      gpusUnit: 'GPUs',
      synced: 'Synced',
      hr: '/hr',
      mo: '/mo',
      vramUnit: 'GB VRAM',
      rtxSub: function (mo) { return '24 GB · ' + mo + '/mo 24/7'; },
      runpodLive: ' (RunPod live)',
      noRunpod: 'No active RunPod tier',
      noVast: 'No active Vast.ai host',
      verifiedHosts: function (n) { return n + ' verified hosts'; },
      verifiedShort: function (n) { return n + ' verified'; },
      scopeSub: function (cnt, hrs, name) { return cnt + '× · ' + hrs + 'h/mo · ' + name; },
      shown: function (n, total) { return 'Showing ' + n + ' of ' + total; },
      empty: 'No GPUs match these filters. Try lowering minimum VRAM or clearing search.',
      loading: 'Loading live GPU prices from RunPod and Vast.ai…',
      errTitle: 'Failed to load live GPU pricing',
      retry: 'Retry',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      save: function (amt) { return 'Save ' + amt + '/mo'; },
      more: function (amt) { return '+' + amt + ' vs API'; },
      benchPick: 'Pick live LLM API (100M tok/mo)…',
      benchMoSuffix: '/mo)',
      copyLink: 'Copy link',
      copied: 'Copied!',
      tgBtn: 'Telegram · Daily',
      offerTag: 'Pay-per-second cloud GPUs',
      offerTitle: 'Deploy DeepSeek, Qwen, or Llama on RunPod with zero idle burn',
      offerDesc: 'Spin up dedicated H100, A100, L40S, or RTX 4090 pods or autoscaling serverless GPU endpoints in seconds — or pair with a $200 DigitalOcean backend credit.',
      offerPrimary: 'Launch GPU on RunPod →',
      offerSecondary: 'Get $200 cloud credit →',
      aiFallback: '/ai-pricing/'
    },
    zh: {
      themeLight: '切换为浅色主题',
      themeDark: '切换为深色主题',
      gpusUnit: '款 GPU',
      synced: '同步于',
      hr: '/小时',
      mo: '/月',
      vramUnit: 'GB 显存',
      rtxSub: function (mo) { return '24 GB · 7×24 全天约 ' + mo + '/月'; },
      runpodLive: '（RunPod 实时）',
      noRunpod: '暂无 RunPod 报价',
      noVast: '暂无 Vast.ai 节点',
      verifiedHosts: function (n) { return n + ' 个认证主机'; },
      verifiedShort: function (n) { return n + ' 个认证节点'; },
      scopeSub: function (cnt, hrs, name) { return cnt + '× · ' + hrs + 'h/月 · ' + name; },
      shown: function (n, total) { return '显示 ' + n + ' / ' + total + ' 款 GPU'; },
      empty: '当前筛选条件下暂无 GPU，请降低最低显存要求或清空搜索。',
      loading: '正在加载 RunPod 与 Vast.ai 实时 GPU 价格…',
      errTitle: '无法加载实时云端 GPU 价格',
      retry: '重试',
      refresh: '刷新',
      refreshing: '刷新中…',
      save: function (amt) { return '省 ' + amt + '/月'; },
      more: function (amt) { return '多 ' + amt + ' 对比 API'; },
      benchPick: '选择实时 LLM API（1亿 token/月）…',
      benchMoSuffix: '/月)',
      copyLink: '复制链接',
      copied: '已复制!',
      tgBtn: 'Telegram · 每日速报',
      offerTag: '按秒计费云端 GPU',
      offerTitle: '在 RunPod 一键部署 DeepSeek / Qwen / Llama，零闲置浪费',
      offerDesc: '几秒内启动 H100、A100、L40S 或 RTX 4090 独享容器与自动扩缩 Serverless GPU，也可搭配 $200 DigitalOcean 后端免费额度。',
      offerPrimary: '使用 RunPod 启动 GPU →',
      offerSecondary: '领取 $200 云额度 →',
      aiFallback: '/ai-pricing/zh/'
    },
    es: {
      themeLight: 'Cambiar a tema claro',
      themeDark: 'Cambiar a tema oscuro',
      gpusUnit: 'GPUs',
      synced: 'Actualizado',
      hr: '/h',
      mo: '/mes',
      vramUnit: 'GB VRAM',
      rtxSub: function (mo) { return '24 GB · ' + mo + '/mes 24/7'; },
      runpodLive: ' (RunPod en vivo)',
      noRunpod: 'Sin nivel RunPod activo',
      noVast: 'Sin nodo Vast.ai activo',
      verifiedHosts: function (n) { return n + ' nodos verificados'; },
      verifiedShort: function (n) { return n + ' verificados'; },
      scopeSub: function (cnt, hrs, name) { return cnt + '× · ' + hrs + 'h/mes · ' + name; },
      shown: function (n, total) { return 'Mostrando ' + n + ' de ' + total; },
      empty: 'No hay GPUs con estos filtros. Prueba a bajar la VRAM mínima o borrar la búsqueda.',
      loading: 'Cargando precios en vivo de RunPod y Vast.ai…',
      errTitle: 'No se pudieron cargar los precios en vivo de GPU',
      retry: 'Reintentar',
      refresh: 'Actualizar',
      refreshing: 'Actualizando…',
      save: function (amt) { return 'Ahorra ' + amt + '/mes'; },
      more: function (amt) { return '+' + amt + ' vs API'; },
      benchPick: 'Elegir API LLM en vivo (100M tok/mes)…',
      benchMoSuffix: '/mes)',
      copyLink: 'Copiar enlace',
      copied: '¡Copiado!',
      tgBtn: 'Telegram · Diario',
      offerTag: 'GPUs en la nube por segundo',
      offerTitle: 'Despliega DeepSeek, Qwen o Llama en RunPod sin pagar por inactividad',
      offerDesc: 'Lanza pods dedicados H100, A100, L40S o RTX 4090 y endpoints serverless en segundos, o combina con $200 de crédito gratis en DigitalOcean.',
      offerPrimary: 'Lanzar GPU en RunPod →',
      offerSecondary: 'Obtener $200 de crédito →',
      aiFallback: '/ai-pricing/es/'
    },
    ru: {
      themeLight: 'Включить светлую тему',
      themeDark: 'Включить тёмную тему',
      gpusUnit: 'GPU',
      synced: 'Обновлено',
      hr: '/ч',
      mo: '/мес',
      vramUnit: 'ГБ VRAM',
      rtxSub: function (mo) { return '24 ГБ · ' + mo + '/мес 24/7'; },
      runpodLive: ' (RunPod онлайн)',
      noRunpod: 'Нет активного тарифа RunPod',
      noVast: 'Нет активных хостов Vast.ai',
      verifiedHosts: function (n) { return n + ' проверенных хостов'; },
      verifiedShort: function (n) { return n + ' провер.'; },
      scopeSub: function (cnt, hrs, name) { return cnt + '× · ' + hrs + 'ч/мес · ' + name; },
      shown: function (n, total) { return 'Показано ' + n + ' из ' + total; },
      empty: 'По выбранным фильтрам GPU нет. Снизьте минимум VRAM или очистите поиск.',
      loading: 'Загружаем живые цены GPU с RunPod и Vast.ai…',
      errTitle: 'Не удалось загрузить живые цены GPU',
      retry: 'Повторить',
      refresh: 'Обновить',
      refreshing: 'Обновляем…',
      save: function (amt) { return 'Экономия ' + amt + '/мес'; },
      more: function (amt) { return '+' + amt + ' к API'; },
      benchPick: 'Выбрать живой LLM API (100M ток./мес)…',
      benchMoSuffix: '/мес)',
      copyLink: 'Копировать ссылку',
      copied: 'Скопировано!',
      tgBtn: 'Telegram · Обзоры',
      offerTag: 'Посекундная аренда облачных GPU',
      offerTitle: 'Запустите DeepSeek, Qwen или Llama на RunPod без переплаты за простой',
      offerDesc: 'Выделенные H100, A100, L40S и RTX 4090 или serverless GPU с автомасштабированием за секунды — плюс $200 бесплатного кредита на сервер DigitalOcean.',
      offerPrimary: 'Запустить GPU на RunPod →',
      offerSecondary: 'Получить $200 на сервер →',
      aiFallback: '/ai-pricing/ru/'
    }
  };

  var T = I18N[LANG] || I18N.en;

  var ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  var ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtHr(v) {
    if (v == null || !Number.isFinite(v) || v <= 0) return '—';
    return v < 1 ? '$' + v.toFixed(3) : '$' + v.toFixed(2);
  }

  function fmtUsd(v) {
    if (v == null || !Number.isFinite(v)) return '—';
    if (Math.abs(v) >= 1000) return '$' + Math.round(v).toLocaleString('en-US');
    if (Math.abs(v) >= 100) return '$' + Math.round(v);
    return '$' + v.toFixed(0);
  }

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

  var body = document.body;
  var rawScopeTokens = (body && body.getAttribute('data-gpu-filter')) || '';
  var scopeTokens = rawScopeTokens
    .split(',')
    .map(function (s) { return s.trim().toLowerCase(); })
    .filter(Boolean);
  var pageSlug = (body && body.getAttribute('data-page-slug')) || 'all';
  var scopedKpi = !!(body && body.hasAttribute('data-scoped-kpi'));

  var urlParams = (function () {
    try { return new URLSearchParams(window.location.search || ''); } catch (e) { return null; }
  })();

  function initNum(paramKey, attrName, fallback, min, max) {
    var raw = urlParams && urlParams.get(paramKey);
    if (raw == null || raw === '') raw = body && body.getAttribute(attrName);
    if (raw == null || raw === '') return fallback;
    var n = Number(raw);
    if (!Number.isFinite(n)) return fallback;
    if (min != null && n < min) n = min;
    if (max != null && n > max) n = max;
    return n;
  }

  var state = {
    data: null,
    aiModels: [],
    scopeTokens: scopeTokens,
    scopeActive: scopeTokens.length > 0,
    gpuClass: (urlParams && urlParams.get('class')) || (body && body.getAttribute('data-gpu-class')) || 'all',
    minVram: initNum('vram', 'data-min-vram', 0, 0, 512),
    query: (urlParams && urlParams.get('q')) || '',
    hoursMo: initNum('hours', 'data-hours', 176, 1, 744),
    gpuCount: initNum('gpus', 'data-gpu-count', 1, 1, 8),
    apiBillMo: initNum('bill', 'data-api-bill', 1500, 0, 1000000),
    sortCol: 'bestHourly',
    sortDir: 'asc'
  };

  function matchesScope(g) {
    if (!state.scopeActive || !state.scopeTokens.length) return true;
    var hay = (g.name + ' ' + g.llmFit + ' ' + g.vramGb + 'gb').toLowerCase();
    for (var i = 0; i < state.scopeTokens.length; i++) {
      if (hay.indexOf(state.scopeTokens[i]) !== -1) return true;
    }
    return false;
  }

  function calcMonthly(g) {
    var hrs = Math.max(1, Number(state.hoursMo) || 176);
    var cnt = Math.max(1, Number(state.gpuCount) || 1);
    return g.bestHourly * hrs * cnt;
  }

  function runpodUrl() {
    var urls = (window.AF_OFFERS && window.AF_OFFERS.PARTNER_URLS) || {};
    if (urls.cloud_gpu_ref) return { href: urls.cloud_gpu_ref, sponsored: true };
    return { href: 'https://www.runpod.io/pricing', sponsored: false };
  }

  function vastUrl() {
    var urls = (window.AF_OFFERS && window.AF_OFFERS.PARTNER_URLS) || {};
    if (urls.vast_ref) return { href: urls.vast_ref, sponsored: true };
    return { href: 'https://cloud.vast.ai/', sponsored: false };
  }

  function renderSourcesBar() {
    var box = $('gpuSources');
    if (!box || !state.data || !state.data.sources) return;
    box.innerHTML = state.data.sources.map(function (s) {
      var cls = 'ex-chip' + (s.ok ? '' : ' off');
      return '<span class="' + cls + '"><span class="dot"></span><b>' + esc(s.name) + '</b> ' + esc(s.count) + ' ' + esc(T.gpusUnit) + '</span>';
    }).join('');
    var upd = $('gpuUpdated');
    if (upd && state.data.ts) {
      var d = new Date(state.data.ts);
      upd.textContent = T.synced + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    }
  }

  function renderKpis() {
    if (!state.data || !state.data.summary) return;
    if (scopedKpi) {
      var all = state.data.gpus || [];
      var subset = all.filter(function (g) {
        if (!matchesScope(g)) return false;
        if (state.minVram > 0 && g.vramGb < state.minVram) return false;
        return true;
      });
      if (!subset.length) subset = all;

      var best = subset.slice().sort(function (a, b) { return a.bestHourly - b.bestHourly; })[0];
      var rpCandidates = subset
        .map(function (g) {
          var vals = [g.runpodSecure, g.runpodCommunity].filter(function (x) { return typeof x === 'number' && x > 0; });
          return vals.length ? { gpu: g, px: Math.min.apply(null, vals) } : null;
        })
        .filter(Boolean)
        .sort(function (a, b) { return a.px - b.px; });
      var bestRp = rpCandidates[0] || null;
      var vastCandidates = subset
        .filter(function (g) { return typeof g.vastMin === 'number' && g.vastMin > 0; })
        .sort(function (a, b) { return a.vastMin - b.vastMin; });
      var bestVast = vastCandidates[0] || null;

      var k1 = $('kpiScopeBest'), k1s = $('kpiScopeBestSub');
      var k2 = $('kpiScopeRunpod'), k2s = $('kpiScopeRunpodSub');
      var k3 = $('kpiScopeVast'), k3s = $('kpiScopeVastSub');
      var k4 = $('kpiScopeMonthly'), k4s = $('kpiScopeMonthlySub');

      if (k1 && best) {
        k1.textContent = fmtHr(best.bestHourly) + T.hr;
        if (k1s) k1s.textContent = best.name + ' · ' + best.vramGb + ' ' + T.vramUnit;
      }
      if (k2) {
        k2.textContent = bestRp ? fmtHr(bestRp.px) + T.hr : '—';
        if (k2s) k2s.textContent = bestRp ? bestRp.gpu.name + T.runpodLive : T.noRunpod;
      }
      if (k3) {
        k3.textContent = bestVast ? fmtHr(bestVast.vastMin) + T.hr : '—';
        if (k3s) k3s.textContent = bestVast ? bestVast.name + ' · ' + T.verifiedHosts(bestVast.vastOffers || 1) : T.noVast;
      }
      if (k4 && best) {
        var estMo = calcMonthly(best);
        k4.textContent = fmtUsd(estMo) + T.mo;
        if (k4s) k4s.textContent = T.scopeSub(state.gpuCount, state.hoursMo, best.name);
      }
      return;
    }

    var s = state.data.summary;
    var e1 = $('kpiH100');
    var e1s = $('kpiH100Sub');
    var e2 = $('kpiA100');
    var e2s = $('kpiA100Sub');
    var e3 = $('kpi4090');
    var e3s = $('kpi4090Sub');
    var e4 = $('kpiBestVram');
    var e4s = $('kpiBestVramSub');

    if (e1 && s.h100) {
      e1.textContent = fmtHr(s.h100.bestHourly) + T.hr;
      if (e1s) e1s.textContent = s.h100.name + ' · ' + s.h100.vramGb + ' ' + T.vramUnit;
    }
    if (e2 && s.a100) {
      e2.textContent = fmtHr(s.a100.bestHourly) + T.hr;
      if (e2s) e2s.textContent = s.a100.name + ' · ' + s.a100.vramGb + ' ' + T.vramUnit;
    }
    if (e3 && s.rtx4090) {
      e3.textContent = fmtHr(s.rtx4090.bestHourly) + T.hr;
      if (e3s) e3s.textContent = T.rtxSub(fmtUsd(s.rtx4090.bestHourly * 730));
    }
    if (e4 && s.bestValueVram) {
      e4.textContent = '$' + s.bestValueVram.usdPerGbHr.toFixed(4);
      if (e4s) e4s.textContent = s.bestValueVram.name + ' (' + fmtHr(s.bestValueVram.bestHourly) + T.hr + ')';
    }
  }

  function sortVal(g, col) {
    if (col === 'monthly') return calcMonthly(g);
    var v = g[col];
    if (v == null || !Number.isFinite(v)) return state.sortDir === 'asc' ? 1e9 : -1;
    return Number(v);
  }

  function renderTable() {
    var tbody = $('gpuBody');
    var badge = $('gpuCountBadge');
    if (!tbody || !state.data) return;

    var all = state.data.gpus || [];
    var q = state.query.trim().toLowerCase();
    var filtered = all.filter(function (g) {
      if (!matchesScope(g)) return false;
      if (state.gpuClass !== 'all' && g.gpuClass !== state.gpuClass) return false;
      if (state.minVram > 0 && g.vramGb < state.minVram) return false;
      if (q && (g.name + ' ' + g.llmFit + ' ' + g.gpuClass).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    var mul = state.sortDir === 'asc' ? 1 : -1;
    filtered.sort(function (a, b) {
      return (sortVal(a, state.sortCol) - sortVal(b, state.sortCol)) * mul;
    });

    document.querySelectorAll('#gpuHead .th-sort').forEach(function (th) {
      var k = th.getAttribute('data-sort');
      th.classList.toggle('sorted', k === state.sortCol);
      th.classList.toggle('asc', k === state.sortCol && state.sortDir === 'asc');
      th.classList.toggle('desc', k === state.sortCol && state.sortDir === 'desc');
    });

    if (badge) badge.textContent = T.shown(filtered.length, all.length);
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="dim">' + esc(T.empty) + '</td></tr>';
      return;
    }

    var rpLink = runpodUrl();
    var rpRel = rpLink.sponsored ? 'sponsored noopener noreferrer' : 'noopener noreferrer';
    var vaLink = vastUrl();
    var vaRel = vaLink.sponsored ? 'sponsored noopener noreferrer' : 'noopener noreferrer';
    var apiBill = Math.max(0, Number(state.apiBillMo) || 0);

    tbody.innerHTML = filtered.map(function (g) {
      var mo = calcMonthly(g);
      var diff = apiBill - mo;
      var deltaHtml = apiBill > 0
        ? (diff >= 0
            ? '<span class="delta-pill save">' + esc(T.save(fmtUsd(diff))) + '</span>'
            : '<span class="delta-pill more">' + esc(T.more(fmtUsd(Math.abs(diff)))) + '</span>')
        : '<span class="dim">—</span>';

      var vramCls = 'vram-pill' + (g.gpuClass === 'datacenter' ? ' dc' : '');
      var rpSecCls = g.runpodSecure != null && g.runpodSecure === g.bestHourly ? 'px-best' : '';
      var rpCommCls = g.runpodCommunity != null && g.runpodCommunity === g.bestHourly ? 'px-best' : '';
      var vastCls = g.vastMin != null && g.vastMin === g.bestHourly ? 'px-best' : '';
      var vastCell = g.vastMin != null
        ? '<span class="' + vastCls + '">' + esc(fmtHr(g.vastMin)) + '</span>' +
          (g.vastOffers ? '<span class="vast-sub">' + esc(T.verifiedShort(g.vastOffers)) + '</span>' : '')
        : '<span class="dim">—</span>';

      var hasRunpod = g.runpodSecure != null || g.runpodCommunity != null;
      var vastWins = g.vastMin != null && g.vastMin === g.bestHourly;
      var actionBtn = (hasRunpod && !vastWins)
        ? '<a class="trade-btn" href="' + esc(rpLink.href) + '" target="_blank" rel="' + rpRel + '" data-track-gpu="' + esc(g.name) + '">RunPod →</a>'
        : '<a class="trade-btn" href="' + esc(vaLink.href) + '" target="_blank" rel="' + vaRel + '" data-track-gpu="' + esc(g.name) + '_vast">Vast.ai →</a>';

      return '<tr>' +
        '<td><div class="gpu-cell">' +
          '<div class="gpu-name-row"><span class="gpu-title">' + esc(g.name) + '</span><span class="' + vramCls + '">' + esc(g.vramGb) + ' GB</span></div>' +
          '<span class="gpu-fit">' + esc(g.llmFit) + '</span>' +
        '</div></td>' +
        '<td class="num mono-xs ' + rpSecCls + '">' + esc(fmtHr(g.runpodSecure)) + '</td>' +
        '<td class="num mono-xs ' + rpCommCls + '">' + esc(fmtHr(g.runpodCommunity)) + '</td>' +
        '<td class="num mono-xs">' + vastCell + '</td>' +
        '<td class="num mono-xs ok-t">' + esc(fmtHr(g.bestHourly)) + '</td>' +
        '<td class="num mono-xs dim">' + (g.usdPerGbHr ? '$' + esc(g.usdPerGbHr.toFixed(4)) : '—') + '</td>' +
        '<td class="num mono-xs"><b>' + esc(fmtUsd(mo)) + '</b></td>' +
        '<td class="num">' + deltaHtml + '</td>' +
        '<td class="num">' + actionBtn + '</td>' +
      '</tr>';
    }).join('');
  }

  function renderOfferSlot() {
    var slot = $('gpuOfferSlot');
    if (!slot) return;
    var urls = (window.AF_OFFERS && window.AF_OFFERS.PARTNER_URLS) || {};
    var rp = runpodUrl();
    var va = vastUrl();
    var secHref = urls.vast_ref || urls.digitalocean_ref || T.aiFallback;
    var secSponsored = !!(urls.vast_ref || urls.digitalocean_ref);
    var secLabel = urls.vast_ref ? 'Vast.ai GPU Cloud →' : T.offerSecondary;
    var secTrack = urls.vast_ref ? 'vast_gpu_bench' : 'digitalocean_gpu_bench';
    var rpRel = rp.sponsored ? ' rel="sponsored noopener noreferrer" target="_blank"' : ' target="_blank" rel="noopener noreferrer"';
    var secRel = secSponsored ? ' rel="sponsored noopener noreferrer" target="_blank"' : '';

    slot.hidden = false;
    slot.innerHTML =
      '<div class="offer-card" data-slot="gpu_pricing_bottom">' +
        '<div class="offer-body">' +
          '<span class="offer-tag">' + esc(T.offerTag) + '</span>' +
          '<h3 class="offer-title">' + esc(T.offerTitle) + '</h3>' +
          '<p class="offer-desc">' + esc(T.offerDesc) + '</p>' +
        '</div>' +
        '<div class="offer-actions">' +
          '<a class="btn btn-ok offer-primary" href="' + esc(rp.href) + '"' + rpRel + '>' + esc(T.offerPrimary) + '</a>' +
          '<a class="btn btn-ghost offer-secondary" href="' + esc(secHref) + '"' + secRel + '>' + esc(secLabel) + '</a>' +
        '</div>' +
      '</div>';

    if (window.AF_OFFERS && window.AF_OFFERS.track) {
      window.AF_OFFERS.track('view', 'gpu_pricing_bottom', 'runpod_gpu_bench', { lang: LANG });
      var p = slot.querySelector('.offer-primary');
      if (p) p.addEventListener('click', function () {
        window.AF_OFFERS.track('click', 'gpu_pricing_bottom', 'runpod_gpu_bench', { lang: LANG });
      });
      var s = slot.querySelector('.offer-secondary');
      if (s) s.addEventListener('click', function () {
        window.AF_OFFERS.track('click', 'gpu_pricing_bottom', secTrack, { lang: LANG });
      });
    }
    if (window.AF_OFFERS && window.AF_OFFERS.appendStarsProCard) {
      window.AF_OFFERS.appendStarsProCard(slot, 'gpu', LANG);
    }
  }

  function populateApiBenchmark() {
    var sel = $('apiBenchSelect');
    if (!sel) return;
    fetch(AI_API, { mode: 'cors' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.ok || !Array.isArray(d.models)) return;
        // Берём реальные популярные платные модели с ненулевой ценой для честного сравнения за 100M токенов (75M in + 25M out)
        var picked = d.models
          .filter(function (m) { return m.tier1 && !m.free && m.blended >= 0.15 && m.blended <= 25; })
          .slice(0, 20);
        if (!picked.length) return;
        state.aiModels = picked;
        var html = '<option value="">' + esc(T.benchPick) + '</option>';
        picked.forEach(function (m) {
          var mo100 = Math.round(75 * m.inPer1M + 25 * m.outPer1M);
          html += '<option value="' + esc(mo100) + '">' + esc(m.providerName + ' · ' + m.name + ' (~$' + mo100 + T.benchMoSuffix) + '</option>';
        });
        sel.innerHTML = html;
      })
      .catch(function () {});
  }

  function load(forceFresh) {
    var tbody = $('gpuBody');
    var btn = $('btnRefresh');
    if (btn) { btn.disabled = true; btn.textContent = T.refreshing; }
    if (!state.data && tbody) {
      tbody.innerHTML = '<tr><td colspan="9" class="dim">' + esc(T.loading) + '</td></tr>';
    }
    fetch(GPU_API + (forceFresh ? '?fresh=1' : ''), { mode: 'cors' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        if (!data || !data.ok) throw new Error('bad_payload');
        state.data = data;
        renderSourcesBar();
        renderKpis();
        renderTable();
      })
      .catch(function () {
        if (tbody) {
          tbody.innerHTML = '<tr><td colspan="9"><span class="bad-t">' + esc(T.errTitle) + '</span> <button type="button" class="btn btn-ghost" id="btnGpuRetry">' + esc(T.retry) + '</button></td></tr>';
          var rb = $('btnGpuRetry');
          if (rb) rb.addEventListener('click', function () { load(true); });
        }
      })
      .finally(function () {
        if (btn) { btn.disabled = false; btn.textContent = T.refresh; }
      });
  }

  function buildShareUrl() {
    var base = window.location.origin + window.location.pathname;
    var p = new URLSearchParams();
    if (state.hoursMo !== 176) p.set('hours', String(state.hoursMo));
    if (state.gpuCount !== 1) p.set('gpus', String(state.gpuCount));
    if (state.apiBillMo !== 1500) p.set('bill', String(state.apiBillMo));
    if (state.minVram > 0) p.set('vram', String(state.minVram));
    if (state.gpuClass !== 'all') p.set('class', state.gpuClass);
    if (state.query.trim()) p.set('q', state.query.trim());
    var qs = p.toString();
    return qs ? base + '?' + qs : base;
  }

  function syncInitialInputs() {
    var hrsEl = $('hoursInput');
    if (hrsEl) hrsEl.value = String(state.hoursMo);
    document.querySelectorAll('[data-hours-preset]').forEach(function (b) {
      var on = Number(b.getAttribute('data-hours-preset')) === state.hoursMo;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var cntEl = $('gpuCountSelect');
    if (cntEl) cntEl.value = String(state.gpuCount);
    var apiEl = $('apiBillInput');
    if (apiEl) apiEl.value = String(state.apiBillMo);
    var vramSel = $('vramSelect');
    if (vramSel) vramSel.value = String(state.minVram);
    var searchEl = $('gpuSearch');
    if (searchEl && state.query) searchEl.value = state.query;
    document.querySelectorAll('[data-gpu-class]').forEach(function (b) {
      var on = (b.getAttribute('data-gpu-class') || 'all') === state.gpuClass;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function wireControls() {
    syncInitialInputs();

    var scopeBtn = $('btnScopeToggle');
    if (scopeBtn && state.scopeTokens.length) {
      scopeBtn.addEventListener('click', function () {
        state.scopeActive = !state.scopeActive;
        scopeBtn.classList.toggle('off', !state.scopeActive);
        scopeBtn.textContent = state.scopeActive
          ? (scopeBtn.getAttribute('data-label-on') || 'Filtered view · Show all GPUs')
          : (scopeBtn.getAttribute('data-label-off') || 'Showing all GPUs · Filter back');
        renderKpis();
        renderTable();
      });
    }

    document.querySelectorAll('[data-hours-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.hoursMo = Number(btn.getAttribute('data-hours-preset') || 176);
        var inp = $('hoursInput');
        if (inp) inp.value = state.hoursMo;
        document.querySelectorAll('[data-hours-preset]').forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('on', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        if (scopedKpi) renderKpis();
        renderTable();
      });
    });

    var hrsEl = $('hoursInput');
    if (hrsEl) hrsEl.addEventListener('input', function () {
      var v = Number(hrsEl.value);
      if (Number.isFinite(v) && v >= 1) {
        state.hoursMo = Math.min(744, v);
        if (scopedKpi) renderKpis();
        renderTable();
      }
    });

    var cntEl = $('gpuCountSelect');
    if (cntEl) cntEl.addEventListener('change', function () {
      state.gpuCount = Number(cntEl.value) || 1;
      if (scopedKpi) renderKpis();
      renderTable();
    });

    var apiEl = $('apiBillInput');
    if (apiEl) apiEl.addEventListener('input', function () {
      var v = Number(apiEl.value);
      if (Number.isFinite(v) && v >= 0) { state.apiBillMo = v; renderTable(); }
    });

    var benchSel = $('apiBenchSelect');
    if (benchSel) benchSel.addEventListener('change', function () {
      var v = Number(benchSel.value);
      if (Number.isFinite(v) && v > 0) {
        state.apiBillMo = v;
        if (apiEl) apiEl.value = v;
        renderTable();
      }
    });

    document.querySelectorAll('[data-gpu-class]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.gpuClass = btn.getAttribute('data-gpu-class') || 'all';
        document.querySelectorAll('[data-gpu-class]').forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('on', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        renderTable();
      });
    });

    var vramSel = $('vramSelect');
    if (vramSel) vramSel.addEventListener('change', function () {
      state.minVram = Number(vramSel.value) || 0;
      if (scopedKpi) renderKpis();
      renderTable();
    });

    var searchEl = $('gpuSearch');
    if (searchEl) searchEl.addEventListener('input', function () {
      state.query = searchEl.value || '';
      renderTable();
    });

    document.querySelectorAll('#gpuHead .th-sort').forEach(function (th) {
      th.addEventListener('click', function () {
        var col = th.getAttribute('data-sort');
        if (!col) return;
        if (state.sortCol === col) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
        else { state.sortCol = col; state.sortDir = col === 'vramGb' ? 'desc' : 'asc'; }
        renderTable();
      });
    });

    var btnRef = $('btnRefresh');
    if (btnRef) {
      btnRef.addEventListener('click', function () { load(true); });
      var meta = btnRef.parentElement;
      if (meta && !meta.querySelector('.gpu-copy-link')) {
        var copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'btn btn-ghost gpu-copy-link';
        copyBtn.style.cssText = 'height:32px;padding:0 12px;font-size:.78rem';
        copyBtn.textContent = T.copyLink;
        copyBtn.addEventListener('click', function () {
          var shareUrl = buildShareUrl();
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(shareUrl).then(function () {
              copyBtn.textContent = T.copied;
              setTimeout(function () { copyBtn.textContent = T.copyLink; }, 1600);
            }).catch(function () {});
          }
          if (window.AF_OFFERS && window.AF_OFFERS.track) {
            window.AF_OFFERS.track('click', 'gpu_share_link', pageSlug, { lang: LANG });
          }
        });
        meta.appendChild(copyBtn);
      }
      if (meta && !meta.querySelector('.fund-alert-btn') && window.AF_OFFERS && window.AF_OFFERS.proAlertsUrl) {
        var al = document.createElement('a');
        var sc = window.AF_OFFERS.starsCopy ? window.AF_OFFERS.starsCopy(LANG) : { topBtn: 'Alerts' };
        al.className = 'btn btn-ghost fund-alert-btn';
        al.href = window.AF_OFFERS.proAlertsUrl('gpu', LANG);
        al.target = '_blank';
        al.rel = 'noopener noreferrer';
        al.textContent = '★ ' + sc.topBtn;
        al.addEventListener('click', function () {
          if (window.AF_OFFERS && window.AF_OFFERS.track) {
            window.AF_OFFERS.track('click', 'gpu_top_alert', 'tg_pro_bot_gpu', { lang: LANG });
          }
        });
        meta.appendChild(al);
      }
      if (meta && !meta.querySelector('.fund-tg-btn') && window.AF_OFFERS && window.AF_OFFERS.telegramChannel) {
        var ch = window.AF_OFFERS.telegramChannel(LANG);
        var tg = document.createElement('a');
        tg.className = 'btn btn-ghost fund-tg-btn';
        tg.href = ch.href;
        tg.target = '_blank';
        tg.rel = 'noopener noreferrer';
        tg.textContent = T.tgBtn;
        tg.addEventListener('click', function () {
          if (window.AF_OFFERS && window.AF_OFFERS.track) {
            window.AF_OFFERS.track('click', 'gpu_tg', ch.id, { lang: LANG });
          }
        });
        meta.appendChild(tg);
      }
    }

    var tbody = $('gpuBody');
    if (tbody) {
      tbody.addEventListener('click', function (ev) {
        var a = ev.target && ev.target.closest ? ev.target.closest('a[data-track-gpu]') : null;
        if (!a || !window.AF_OFFERS || !window.AF_OFFERS.track) return;
        window.AF_OFFERS.track('click', 'gpu_row_click', a.getAttribute('data-track-gpu'), { lang: LANG });
      });
    }
  }

  wireTheme();
  wireControls();
  renderOfferSlot();
  populateApiBenchmark();
  load(false);
})();
