/* AlfaFond /funding — живой кросс-биржевой скринер ставок финансирования (Perpetual Funding Rates).
 * Источник данных: Cloudflare Worker https://alfafond-funding.9690000.workers.dev/funding
 * (только реальные публичные API бирж, 60-сек кэш, без моков).
 */
(function () {
  'use strict';

  var API = 'https://alfafond-funding.9690000.workers.dev/funding';
  var THEME_KEY = 'af_check_theme';
  var RAW_LANG = (document.documentElement.lang || 'en').toLowerCase();
  var LANG = RAW_LANG.indexOf('zh') === 0 ? 'zh'
    : RAW_LANG.indexOf('es') === 0 ? 'es'
    : RAW_LANG.indexOf('ru') === 0 ? 'ru' : 'en';

  var EX_NAMES = {
    binance: 'Binance',
    bybit: 'Bybit',
    bitget: 'Bitget',
    gate: 'Gate.io',
    kucoin: 'KuCoin',
    mexc: 'MEXC',
    hyperliquid: 'Hyperliquid',
    lighter: 'Lighter (0%)',
    paradex: 'Paradex',
    dydx: 'dYdX'
  };

  var EX_SHORT = {
    binance: 'BN',
    bybit: 'Bybit',
    bitget: 'Bitget',
    gate: 'Gate',
    kucoin: 'KuCoin',
    mexc: 'MEXC',
    hyperliquid: 'HL',
    lighter: 'Lighter',
    paradex: 'Paradex',
    dydx: 'dYdX'
  };

  var I18N = {
    en: {
      loading: 'Loading live perpetual funding rates…',
      empty: 'No pairs match the selected filters. Try lowering the minimum 24h volume or clearing search.',
      errTitle: 'Failed to load live exchange data',
      retry: 'Retry',
      updated: 'Updated',
      next8h: 'Next 8h UTC',
      refreshing: 'Refreshing…',
      refresh: 'Refresh',
      tgBtn: 'Telegram · Daily',
      allExchanges: 'All exchanges',
      shown: function (n, total) { return 'Showing ' + n + ' of ' + total; },
      stratCarry: 'Short Perp',
      stratRev: 'Long Perp',
      trade: 'Trade →',
      shortLbl: 'SHORT',
      longLbl: 'LONG',
      themeLight: 'Switch to light theme',
      themeDark: 'Switch to dark theme',
      offerTag: 'Custom trading infrastructure',
      offerTitle: 'Want automated Cash & Carry or cross-exchange funding arbitrage?',
      offerDesc: 'We engineer production-grade trading bots with WebSocket execution, delta-neutral hedging, and automated risk controls.',
      offerBtn: 'Discuss trading bot →',
      offerUrl: '/dev/?utm_source=funding_screener#hire',
      offerSecondary: 'Host bot ($200 credit) →',
      offerSecondaryUrl: '/check/en/',
      thAsset: 'Asset',
      thExchange: 'Exchange',
      thRate: 'Rate / cycle',
      thRate8h: '8h equiv.',
      thApr: 'APR',
      thEstDay: 'Est. / day',
      thNet24h: 'Net 24h',
      thPrice: 'Mark price',
      thVol: '24h vol',
      thAction: 'Action',
      thShortLeg: 'Short leg',
      thLongLeg: 'Long leg',
      thSpreadApr: 'Spread APR',
      thBasis: 'Price basis',
      thMinVol: 'Min 24h vol',
      thOpen: 'Open legs',
      bePrefix: 'BE',
      beHours: 'h',
      beDays: 'd',
      netFilterBtn: 'Net positive 24h',
      fundBtn: 'Paper Fund $100K',
      fundHref: '/fund/',
      dexTab: 'On-Chain DEX (L2)',
      thL2Cost: 'L2 Cost ($1K/$5K)',
      thL2Payback: 'Real Payback',
      thL2Net7d: 'Net 7d (L2)',
      l2Unverified: 'vol / fee est.',
      l2Thin: 'thin book',
      feeTip: 'After exchange round-trip taker fees (Lighter 0%, Paradex 0.04%, HL 0.09%, CEX 0.20%) & adverse price basis'
    },
    zh: {
      loading: '正在加载实时永续合约资金费率…',
      empty: '当前筛选条件下暂无交易对，请降低最小 24h 成交额或清空搜索。',
      errTitle: '交易所实时数据加载失败',
      retry: '重试',
      updated: '更新于',
      next8h: '下次 8h 结算',
      refreshing: '刷新中…',
      refresh: '刷新',
      tgBtn: 'Telegram 每日播报',
      allExchanges: '全部交易所',
      shown: function (n, total) { return '显示 ' + n + ' / ' + total + ' 条'; },
      stratCarry: '做空合约',
      stratRev: '做多合约',
      trade: '交易 →',
      shortLbl: '做空',
      longLbl: '做多',
      themeLight: '切换为浅色主题',
      themeDark: '切换为深色主题',
      offerTag: '量化交易系统定制',
      offerTitle: '需要自动化的期现套利或跨交易所资金费率套利机器人？',
      offerDesc: '我们开发生产级 WebSocket 自动执行、Delta 中性对冲与风控系统，全程基于真实交易所 API。',
      offerBtn: '咨询量化开发 →',
      offerUrl: '/dev/?utm_source=funding_screener_zh#hire',
      offerSecondary: '部署机器人 ($200 额度) →',
      offerSecondaryUrl: '/check/zh/',
      thAsset: '币种',
      thExchange: '交易所',
      thRate: '周期费率',
      thRate8h: '折合 8h',
      thApr: '年化 APR',
      thEstDay: '预估日收益',
      thNet24h: '24h 净收益',
      thPrice: '标记价格',
      thVol: '24h 成交额',
      thAction: '操作',
      thShortLeg: '做空腿',
      thLongLeg: '做多腿',
      thSpreadApr: '年化价差 APR',
      thBasis: '价差基差',
      thMinVol: '最小 24h 量',
      thOpen: '直达交易所',
      bePrefix: '回本',
      beHours: '小时',
      beDays: '天',
      netFilterBtn: '仅看 24h 净正收益',
      fundBtn: '模拟基金 $100K',
      fundHref: '/fund/zh/',
      dexTab: '链上 DEX (L2 深度)',
      thL2Cost: 'L2 成本 ($1K/$5K)',
      thL2Payback: '真实回本',
      thL2Net7d: '7天净收益',
      l2Unverified: '按费率估算',
      l2Thin: '深度不足',
      feeTip: '已扣除对应交易所吃单手续费（Lighter 0%、Hyperliquid 0.09%、CEX 0.20%）与不利价差'
    },
    es: {
      loading: 'Cargando tasas de financiamiento perpetuo en vivo…',
      empty: 'No hay pares con estos filtros. Reduce el volumen mínimo de 24h o borra la búsqueda.',
      errTitle: 'No se pudieron cargar los datos de exchanges',
      retry: 'Reintentar',
      updated: 'Actualizado',
      next8h: 'Próximo ciclo 8h UTC',
      refreshing: 'Actualizando…',
      refresh: 'Actualizar',
      tgBtn: 'Telegram diario',
      allExchanges: 'Todos los exchanges',
      shown: function (n, total) { return 'Mostrando ' + n + ' de ' + total; },
      stratCarry: 'Short Perp',
      stratRev: 'Long Perp',
      trade: 'Operar →',
      shortLbl: 'SHORT',
      longLbl: 'LONG',
      themeLight: 'Cambiar a tema claro',
      themeDark: 'Cambiar a tema oscuro',
      offerTag: 'Infraestructura de trading',
      offerTitle: '¿Quieres automatizar Cash & Carry o arbitraje de funding entre exchanges?',
      offerDesc: 'Desarrollamos bots de trading en producción con ejecución WebSocket, cobertura delta-neutral y control de riesgo.',
      offerBtn: 'Hablar sobre un bot →',
      offerUrl: '/dev/?utm_source=funding_screener_es#hire',
      offerSecondary: 'Servidor bot ($200) →',
      offerSecondaryUrl: '/check/es/',
      thAsset: 'Activo',
      thExchange: 'Exchange',
      thRate: 'Tasa / ciclo',
      thRate8h: 'Equiv. 8h',
      thApr: 'APR',
      thEstDay: 'Est. / día',
      thNet24h: 'Neto 24h',
      thPrice: 'Precio mark',
      thVol: 'Vol. 24h',
      thAction: 'Acción',
      thShortLeg: 'Pata Short',
      thLongLeg: 'Pata Long',
      thSpreadApr: 'Spread APR',
      thBasis: 'Base precio',
      thMinVol: 'Vol. mín 24h',
      thOpen: 'Abrir pares',
      bePrefix: 'BE',
      beHours: 'h',
      beDays: 'd',
      netFilterBtn: 'Solo neto > 0 (24h)',
      fundBtn: 'Fondo $100K',
      fundHref: '/fund/es/',
      dexTab: 'DEX On-Chain (L2)',
      thL2Cost: 'Coste L2 ($1K/$5K)',
      thL2Payback: 'Retorno real',
      thL2Net7d: 'Neto 7d (L2)',
      l2Unverified: 'est. comisión',
      l2Thin: 'poca liquidez',
      feeTip: 'Tras comisiones reales (Lighter 0%, Paradex 0.04%, HL 0.09%, CEX 0.20%) y base adversa'
    },
    ru: {
      loading: 'Загружаем живые ставки финансирования с бирж…',
      empty: 'По выбранным фильтрам пар нет. Попробуйте снизить минимальный объём 24ч или очистить поиск.',
      errTitle: 'Не удалось загрузить данные бирж',
      retry: 'Повторить',
      updated: 'Обновлено',
      next8h: 'До 8h UTC',
      refreshing: 'Обновляем…',
      refresh: 'Обновить',
      tgBtn: 'Telegram · Обзоры',
      allExchanges: 'Все биржи',
      shown: function (n, total) { return 'Показано ' + n + ' из ' + total; },
      stratCarry: 'Шорт перп',
      stratRev: 'Лонг перп',
      trade: 'Открыть →',
      shortLbl: 'SHORT',
      longLbl: 'LONG',
      themeLight: 'Включить светлую тему',
      themeDark: 'Включить тёмную тему',
      offerTag: 'Автоматизация торговли',
      offerTitle: 'Нужен бот для Cash & Carry или кросс-биржевого арбитража фандинга?',
      offerDesc: 'Разрабатываем торговые системы на реальных API бирж с WebSocket-исполнением, дельта-нейтральным хеджированием и риск-контролем.',
      offerBtn: 'Обсудить разработку →',
      offerUrl: '/dev/ru/?utm_source=funding_screener_ru#hire',
      offerSecondary: 'Сервер для бота ($200) →',
      offerSecondaryUrl: '/check/',
      thAsset: 'Актив',
      thExchange: 'Биржа',
      thRate: 'Ставка / цикл',
      thRate8h: 'Экв. 8ч',
      thApr: 'APR год.',
      thEstDay: 'Оценка / день',
      thNet24h: 'Чистый 24ч',
      thPrice: 'Mark-цена',
      thVol: 'Объём 24ч',
      thAction: 'Биржа',
      thShortLeg: 'Шорт нога',
      thLongLeg: 'Лонг нога',
      thSpreadApr: 'Спред APR',
      thBasis: 'Базис цены',
      thMinVol: 'Мин. объём 24ч',
      thOpen: 'Перейти',
      bePrefix: 'Окуп.',
      beHours: 'ч',
      beDays: 'д',
      netFilterBtn: 'Окупаемые за 24ч',
      fundBtn: 'Фонд $100K',
      fundHref: '/fund/ru/',
      dexTab: 'DEX без KYC (L2)',
      thL2Cost: 'L2 стакан ($1K/$5K)',
      thL2Payback: 'Окуп. L2',
      thL2Net7d: 'Чистый 7д',
      l2Unverified: 'оценка по комис.',
      l2Thin: 'тонкий стакан',
      feeTip: 'После реальных комиссий бирж (Lighter 0%, Paradex 0.04%, HL 0.09%, CEX 0.20%) и неблагоприятного базиса'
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

  function exName(id) { return EX_NAMES[id] || id; }
  function exShort(id) { return EX_SHORT[id] || EX_NAMES[id] || id; }

  function fmtPct(rate, digits) {
    var v = Number(rate) * 100;
    if (!Number.isFinite(v)) return '—';
    var sign = v > 0 ? '+' : '';
    return sign + v.toFixed(digits != null ? digits : 4) + '%';
  }

  function fmtApr(apr) {
    var v = Number(apr);
    if (!Number.isFinite(v)) return '—';
    var sign = v > 0 ? '+' : '';
    var abs = Math.abs(v);
    var d = abs >= 100 ? 0 : abs >= 10 ? 1 : 2;
    return sign + v.toFixed(d) + '%';
  }

  function fmtUsd(n) {
    var v = Number(n);
    if (!Number.isFinite(v)) return '—';
    var abs = Math.abs(v);
    if (abs >= 1e9) return '$' + (v / 1e9).toFixed(2) + 'B';
    if (abs >= 1e6) return '$' + (v / 1e6).toFixed(2) + 'M';
    if (abs >= 1e3) return '$' + (v / 1e3).toFixed(1) + 'K';
    return '$' + v.toFixed(0);
  }

  function fmtPrice(p) {
    var v = Number(p);
    if (!Number.isFinite(v) || v <= 0) return '—';
    if (v >= 1000) return '$' + v.toLocaleString('en-US', { maximumFractionDigits: 1 });
    if (v >= 1) return '$' + v.toFixed(3);
    if (v >= 0.01) return '$' + v.toFixed(5);
    return '$' + v.toPrecision(4);
  }

  function fmtCountdown(targetMs) {
    var diff = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
    var h = Math.floor(diff / 3600);
    var m = Math.floor((diff % 3600) / 60);
    var s = diff % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  // Переключатель светлой/тёмной темы (синхронно с /check/)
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
  var FIXED_COIN = PAGE_DS.coin ? String(PAGE_DS.coin).trim().toUpperCase() : '';

  var ROUND_TRIP_FEE_PCT = 0.20;

  function fmtBreakeven(hours) {
    if (hours == null || !Number.isFinite(hours) || hours <= 0) return '—';
    if (hours < 48) return T.bePrefix + ' ' + hours.toFixed(hours < 10 ? 1 : 0) + T.beHours;
    return T.bePrefix + ' ' + (hours / 24).toFixed(1) + T.beDays;
  }

  function fmtSignedUsd(v) {
    if (!Number.isFinite(v)) return '—';
    var sign = v > 0 ? '+' : (v < 0 ? '−' : '');
    return sign + '$' + Math.abs(v).toFixed(2);
  }

  function calcRateBreakeven(r) {
    if (r.breakevenHours != null && Number.isFinite(Number(r.breakevenHours))) return Number(r.breakevenHours);
    var perH = (Math.abs(Number(r.apr || 0)) / 365) / 24;
    return perH > 1e-6 ? ROUND_TRIP_FEE_PCT / perH : null;
  }

  function calcArbMetrics(a, notional) {
    var gross24hPct = Number(a.spreadApr || 0) / 365;
    var basis = Number(a.priceDiffPct || 0);
    var adverseBasisPct = basis < 0 ? Math.abs(basis) : 0;
    var feePct = Number.isFinite(Number(a.roundTripFeePct)) ? Number(a.roundTripFeePct) : ROUND_TRIP_FEE_PCT;
    var costPct = feePct + adverseBasisPct;
    var net24hPct = gross24hPct - costPct;
    var perH = gross24hPct / 24;
    var beH = perH > 1e-6 ? costPct / perH : null;
    return {
      gross24hUsd: (gross24hPct / 100) * notional,
      net24hUsd: (net24hPct / 100) * notional,
      net24hPct: net24hPct,
      costPct: costPct,
      breakevenHours: beH
    };
  }

  var state = {
    data: null,
    mode: 'rates',        // 'rates' | 'arb'
    dir: 'all',           // 'all' | 'pos' | 'neg'
    exchange: 'all',
    minVol: FIXED_COIN ? 0 : 1000000,
    onlyNetPos: false,
    query: '',
    notional: 10000,
    sortCol: 'absApr',    // rates: 'absApr'|'apr'|'rate'|'rate8h'|'volume24h'|'markPrice'
    sortDir: 'desc',
    arbSortCol: 'net24h',
    arbSortDir: 'desc'
  };

  function tradeLink(exId, symbol, base, label, slot) {
    var info = (window.AF_OFFERS && window.AF_OFFERS.exchangeTradeUrl)
      ? window.AF_OFFERS.exchangeTradeUrl(exId, symbol, base)
      : { href: '#', sponsored: false };
    var rel = info.sponsored ? 'sponsored noopener noreferrer' : 'noopener noreferrer';
    return '<a class="trade-btn" href="' + esc(info.href) + '" target="_blank" rel="' + rel + '" data-track-slot="' + esc(slot) + '" data-track-offer="' + esc(exId) + '">' + esc(label) + '</a>';
  }

  function renderExchangesBar() {
    var box = $('exChips');
    if (!box || !state.data) return;
    var list = state.data.exchanges || [];
    box.innerHTML = list.map(function (ex) {
      var cls = 'ex-chip' + (ex.kind === 'dex' ? ' dex' : '') + (!ex.ok ? ' off' : '');
      return '<span class="' + cls + '"><span class="dot"></span><b>' + esc(ex.name) + '</b><span>' + esc(ex.count) + '</span></span>';
    }).join('');

    var sel = $('exSelect');
    if (sel) {
      var cur = state.exchange;
      var opts = '<option value="all">' + esc(T.allExchanges) + '</option>';
      list.filter(function (e) { return e.ok; }).forEach(function (ex) {
        opts += '<option value="' + esc(ex.id) + '">' + esc(ex.name) + ' (' + esc(ex.count) + ')</option>';
      });
      sel.innerHTML = opts;
      sel.value = cur;
    }
  }

  function renderKpis() {
    if (!state.data || !state.data.summary) return;
    var s = state.data.summary;
    var elPos = $('kpiTopPos');
    var elSpread = $('kpiTopSpread');
    var elPairs = $('kpiPairs');
    var elCountdown = $('kpiCountdown');

    if (FIXED_COIN) {
      var cRates = (state.data.rates || []).filter(function (r) { return String(r.base || '').toUpperCase() === FIXED_COIN; });
      var cArb = (state.data.arbitrage || []).filter(function (a) { return String(a.base || '').toUpperCase() === FIXED_COIN; });
      var bestApr = cRates.length ? cRates.reduce(function (m, r) { return Math.abs(r.apr) > Math.abs(m) ? r.apr : m; }, cRates[0].apr) : null;
      var bestSpread = cArb.length ? cArb.reduce(function (m, a) { return a.spreadApr > m ? a.spreadApr : m; }, 0) : null;
      if (elPos) elPos.textContent = bestApr != null ? fmtApr(bestApr) : '—';
      if (elSpread) elSpread.textContent = bestSpread != null ? ('+' + bestSpread.toFixed(bestSpread >= 100 ? 0 : 1) + '%') : '—';
      if (elPairs) elPairs.textContent = String(cRates.length) + ' venues';
    } else {
      if (elPos) elPos.textContent = fmtApr(s.topPositiveApr);
      if (elSpread) elSpread.textContent = fmtApr(s.topSpreadApr);
      if (elPairs) elPairs.textContent = Number(s.totalPairs || 0).toLocaleString('en-US') + ' · ' + s.onlineExchanges + ' ex';
    }
    if (elCountdown && s.next8hMs) elCountdown.textContent = fmtCountdown(s.next8hMs);

    var upd = $('fundUpdated');
    if (upd && state.data.ts) {
      var dt = new Date(state.data.ts);
      var hh = String(dt.getHours()).padStart(2, '0');
      var mm = String(dt.getMinutes()).padStart(2, '0');
      var ss = String(dt.getSeconds()).padStart(2, '0');
      upd.textContent = T.updated + ' ' + hh + ':' + mm + ':' + ss;
    }
  }

  function renderTableHead() {
    var thead = $('fundingHead');
    if (!thead) return;
    if (state.mode === 'rates') {
      var cols = [
        { k: null, l: T.thAsset, num: false },
        { k: null, l: T.thExchange, num: false },
        { k: 'rate', l: T.thRate, num: true },
        { k: 'rate8h', l: T.thRate8h, num: true },
        { k: 'apr', l: T.thApr, num: true },
        { k: 'absApr', l: T.thEstDay, num: true },
        { k: 'markPrice', l: T.thPrice, num: true },
        { k: 'volume24h', l: T.thVol, num: true },
        { k: null, l: T.thAction, num: true }
      ];
      thead.innerHTML = '<tr>' + cols.map(function (c) {
        var cls = (c.num ? 'num ' : '') + (c.k ? 'th-sort ' : '') + (state.sortCol === c.k ? ('sorted ' + state.sortDir) : '');
        return '<th class="' + cls.trim() + '"' + (c.k ? ' data-sort="' + c.k + '"' : '') + '>' + esc(c.l) + '</th>';
      }).join('') + '</tr>';
    } else if (state.mode === 'dex') {
      var dcols = [
        { k: null, l: T.thAsset, num: false },
        { k: null, l: T.thShortLeg, num: false },
        { k: null, l: T.thLongLeg, num: false },
        { k: 'spreadApr', l: T.thSpreadApr, num: true },
        { k: null, l: T.thL2Cost, num: true },
        { k: null, l: T.thL2Payback, num: true },
        { k: 'net7d', l: T.thL2Net7d, num: true },
        { k: 'minVol24h', l: T.thMinVol, num: true },
        { k: null, l: T.thOpen, num: true }
      ];
      thead.innerHTML = '<tr>' + dcols.map(function (c) {
        var cls = (c.num ? 'num ' : '') + (c.k ? 'th-sort ' : '') + (state.arbSortCol === c.k ? ('sorted ' + state.arbSortDir) : '');
        return '<th class="' + cls.trim() + '"' + (c.k ? ' data-sort="' + c.k + '"' : '') + '>' + esc(c.l) + '</th>';
      }).join('') + '</tr>';
    } else {
      var acols = [
        { k: null, l: T.thAsset, num: false },
        { k: null, l: T.thShortLeg, num: false },
        { k: null, l: T.thLongLeg, num: false },
        { k: 'spreadApr', l: T.thSpreadApr, num: true },
        { k: 'net24h', l: T.thNet24h, num: true },
        { k: 'priceDiffPct', l: T.thBasis, num: true },
        { k: 'minVol24h', l: T.thMinVol, num: true },
        { k: null, l: T.thOpen, num: true }
      ];
      thead.innerHTML = '<tr>' + acols.map(function (c) {
        var cls = (c.num ? 'num ' : '') + (c.k ? 'th-sort ' : '') + (state.arbSortCol === c.k ? ('sorted ' + state.arbSortDir) : '');
        return '<th class="' + cls.trim() + '"' + (c.k ? ' data-sort="' + c.k + '"' : '') + '>' + esc(c.l) + '</th>';
      }).join('') + '</tr>';
    }

    thead.querySelectorAll('.th-sort').forEach(function (th) {
      th.addEventListener('click', function () {
        var col = th.getAttribute('data-sort');
        if (state.mode === 'rates') {
          if (state.sortCol === col) state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
          else { state.sortCol = col; state.sortDir = 'desc'; }
        } else {
          if (state.arbSortCol === col) state.arbSortDir = state.arbSortDir === 'desc' ? 'asc' : 'desc';
          else { state.arbSortCol = col; state.arbSortDir = 'desc'; }
        }
        renderTable();
      });
    });
  }

  function renderTable() {
    renderTableHead();
    var tbody = $('fundingBody');
    var badge = $('fundingCountBadge');
    var dirGroup = $('dirPills');
    if (dirGroup) dirGroup.style.display = state.mode === 'rates' ? '' : 'none';
    if (!tbody || !state.data) return;

    var q = state.query.trim().toLowerCase();
    var notional = Math.max(100, Number(state.notional) || 10000);

    if (state.mode === 'rates') {
      var all = (state.data.rates || []).filter(function (r) {
        return !FIXED_COIN || String(r.base || '').toUpperCase() === FIXED_COIN;
      });
      var filtered = all.filter(function (r) {
        if (state.dir === 'pos' && r.apr <= 0) return false;
        if (state.dir === 'neg' && r.apr >= 0) return false;
        if (state.exchange !== 'all' && r.exchange !== state.exchange) return false;
        if (r.volume24h < state.minVol) return false;
        if (state.onlyNetPos) {
          var g24 = Math.abs(Number(r.apr || 0)) / 365;
          if (g24 <= ROUND_TRIP_FEE_PCT) return false;
        }
        if (q && (r.base + ' ' + r.symbol + ' ' + r.exchange).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });

      var mul = state.sortDir === 'asc' ? 1 : -1;
      filtered.sort(function (a, b) {
        var av = state.sortCol === 'absApr' ? Math.abs(a.apr) : Number(a[state.sortCol] || 0);
        var bv = state.sortCol === 'absApr' ? Math.abs(b.apr) : Number(b[state.sortCol] || 0);
        return (av - bv) * mul;
      });

      if (badge) badge.textContent = T.shown(filtered.length, all.length);
      if (!filtered.length) {
        tbody.innerHTML = '<tr><td colspan="9" class="dim">' + esc(T.empty) + '</td></tr>';
        return;
      }

      tbody.innerHTML = filtered.slice(0, 150).map(function (r) {
        var isPos = r.apr >= 0;
        var dailyUsd = (Math.abs(r.apr) / 100 / 365) * notional;
        var net24Usd = dailyUsd - (ROUND_TRIP_FEE_PCT / 100) * notional;
        var beH = calcRateBreakeven(r);
        var beCls = beH != null && beH <= 24 ? 'ok-t' : 'dim';
        var strat = isPos ? T.stratCarry : T.stratRev;
        return '<tr>' +
          '<td><div class="asset-cell"><div class="asset-top"><span class="asset-base">' + esc(r.base) + '</span><span class="asset-iv">' + esc(r.intervalH) + 'h</span></div><span class="asset-sub">' + esc(strat) + '</span></div></td>' +
          '<td><span class="ex-badge ' + (r.kind === 'dex' ? 'dex' : '') + '">' + esc(exName(r.exchange)) + '</span></td>' +
          '<td class="num mono-xs ' + (isPos ? 'apr-pos' : 'apr-neg') + '">' + esc(fmtPct(r.rate, 4)) + '</td>' +
          '<td class="num mono-xs dim">' + esc(fmtPct(r.rate8h, 4)) + '</td>' +
          '<td class="num"><span class="apr-big ' + (isPos ? 'pos' : 'neg') + '">' + esc(fmtApr(r.apr)) + '</span></td>' +
          '<td class="num mono-xs" title="' + esc(T.feeTip) + '"><div class="net-cell"><span>+$' + esc(dailyUsd.toFixed(2)) + '</span><small class="' + beCls + '">' + esc(fmtBreakeven(beH)) + (net24Usd > 0 ? ' · net ' + esc(fmtSignedUsd(net24Usd)) : '') + '</small></div></td>' +
          '<td class="num mono-xs">' + esc(fmtPrice(r.markPrice)) + '</td>' +
          '<td class="num mono-xs dim">' + esc(fmtUsd(r.volume24h)) + '</td>' +
          '<td class="num">' + tradeLink(r.exchange, r.symbol, r.base, T.trade, 'funding_rate_trade') + '</td>' +
        '</tr>';
      }).join('');
    } else if (state.mode === 'dex') {
      var allDex = (state.data.dexArbitrage || []).filter(function (a) {
        return !FIXED_COIN || String(a.base || '').toUpperCase() === FIXED_COIN;
      });
      var fDex = allDex.filter(function (a) {
        if (state.exchange !== 'all' && a.short.exchange !== state.exchange && a.long.exchange !== state.exchange) return false;
        if (q && (a.base + ' ' + a.short.exchange + ' ' + a.long.exchange).toLowerCase().indexOf(q) === -1) return false;
        if (state.onlyNetPos) {
          var l2n = a.l2 && a.l2.s5k && a.l2.s5k.fillable ? a.l2.s5k.net7dPct : (a.l2 && a.l2.s1k && a.l2.s1k.fillable ? a.l2.s1k.net7dPct : null);
          if (l2n != null ? l2n <= 0 : calcArbMetrics(a, notional).net24hUsd <= 0) return false;
        }
        return true;
      });

      if (badge) badge.textContent = T.shown(fDex.length, allDex.length);
      if (!fDex.length) {
        tbody.innerHTML = '<tr><td colspan="9" class="dim">' + esc(T.empty) + '</td></tr>';
        return;
      }

      tbody.innerHTML = fDex.map(function (a) {
        var l2 = a.l2;
        var s1 = l2 && l2.s1k && l2.s1k.fillable ? l2.s1k : null;
        var s5 = l2 && l2.s5k && l2.s5k.fillable ? l2.s5k : null;
        var costHtml = s1
          ? ('<span>' + esc(s1.totalTakerPct.toFixed(2)) + '% / ' + esc(s5 ? s5.totalTakerPct.toFixed(2) + '%' : T.l2Thin) + '</span><small class="dim">fee ' + esc(Number(a.roundTripFeePct).toFixed(2)) + '% · mk ' + esc(Number(a.makerFeeRtPct || 0).toFixed(2)) + '%</small>')
          : ('<span class="dim">' + esc(Number(a.roundTripFeePct).toFixed(2)) + '%</span><small class="dim">' + esc(T.l2Unverified) + '</small>');
        var pb = s5 ? s5.paybackHours : (s1 ? s1.paybackHours : null);
        var pbCls = pb != null ? (pb <= 36 ? 'ok-t' : (pb <= 72 ? '' : 'bad-t')) : 'dim';
        var pbHtml = pb != null
          ? ('<span class="' + pbCls + '">' + esc(fmtBreakeven(pb)) + '</span><small class="dim">mk ' + esc(fmtBreakeven(l2.paybackMakerHours)) + '</small>')
          : ('<span class="dim">' + esc(fmtBreakeven(calcArbMetrics(a, notional).breakevenHours)) + '</span>');
        var net7 = s5 ? s5.net7dPct : (s1 ? s1.net7dPct : null);
        var net7Cls = net7 != null ? (net7 > 0 ? 'ok-t' : 'bad-t') : 'dim';
        var net7Html = net7 != null
          ? ('<span class="' + net7Cls + '">' + (net7 > 0 ? '+' : '') + esc(net7.toFixed(2)) + '%</span><small class="dim">' + (s5 ? '$5K L2' : '$1K L2') + '</small>')
          : '<span class="dim">—</span>';
        return '<tr>' +
          '<td><div class="asset-cell"><span class="asset-base">' + esc(a.base) + '</span><span class="asset-sub">No-KYC DEX</span></div></td>' +
          '<td><span class="leg-pill"><span class="leg-dot s"></span><b>' + esc(exShort(a.short.exchange)) + '</b> <span class="dim">' + esc(fmtApr(a.short.apr)) + ' · ' + esc(a.short.intervalH) + 'h</span></span></td>' +
          '<td><span class="leg-pill"><span class="leg-dot l"></span><b>' + esc(exShort(a.long.exchange)) + '</b> <span class="dim">' + esc(fmtApr(a.long.apr)) + ' · ' + esc(a.long.intervalH) + 'h</span></span></td>' +
          '<td class="num"><span class="apr-big pos">+' + esc(a.spreadApr.toFixed(a.spreadApr >= 100 ? 0 : 1)) + '%</span></td>' +
          '<td class="num mono-xs"><div class="net-cell">' + costHtml + '</div></td>' +
          '<td class="num mono-xs"><div class="net-cell">' + pbHtml + '</div></td>' +
          '<td class="num mono-xs"><div class="net-cell">' + net7Html + '</div></td>' +
          '<td class="num mono-xs dim">' + esc(fmtUsd(a.minVol24h)) + '</td>' +
          '<td class="num"><div class="arb-legs">' +
            tradeLink(a.short.exchange, a.short.symbol, a.base, 'S: ' + exShort(a.short.exchange), 'funding_dex_short') +
            tradeLink(a.long.exchange, a.long.symbol, a.base, 'L: ' + exShort(a.long.exchange), 'funding_dex_long') +
          '</div></td>' +
        '</tr>';
      }).join('');
    } else {
      var allArb = (state.data.arbitrage || []).filter(function (a) {
        return !FIXED_COIN || String(a.base || '').toUpperCase() === FIXED_COIN;
      });
      var fArb = allArb.filter(function (a) {
        if (state.exchange !== 'all' && a.short.exchange !== state.exchange && a.long.exchange !== state.exchange) return false;
        if (a.minVol24h < state.minVol) return false;
        if (state.onlyNetPos && calcArbMetrics(a, notional).net24hUsd <= 0) return false;
        if (q && (a.base + ' ' + a.short.exchange + ' ' + a.long.exchange).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });

      var amul = state.arbSortDir === 'asc' ? 1 : -1;
      fArb.sort(function (a, b) {
        var av = state.arbSortCol === 'net24h'
          ? calcArbMetrics(a, notional).net24hPct
          : Number(a[state.arbSortCol] || 0);
        var bv = state.arbSortCol === 'net24h'
          ? calcArbMetrics(b, notional).net24hPct
          : Number(b[state.arbSortCol] || 0);
        return (av - bv) * amul;
      });

      if (badge) badge.textContent = T.shown(fArb.length, allArb.length);
      if (!fArb.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="dim">' + esc(T.empty) + '</td></tr>';
        return;
      }

      tbody.innerHTML = fArb.map(function (a) {
        var m = calcArbMetrics(a, notional);
        var basisSign = a.priceDiffPct > 0 ? '+' : '';
        var basisCls = a.priceDiffPct < -0.5 ? 'bad-t' : (a.priceDiffPct >= 0.1 ? 'ok-t' : 'dim');
        var netCls = m.net24hUsd > 0 ? 'ok-t' : 'bad-t';
        return '<tr>' +
          '<td><div class="asset-cell"><span class="asset-base">' + esc(a.base) + '</span></div></td>' +
          '<td><span class="leg-pill"><span class="leg-dot s"></span><b>' + esc(exShort(a.short.exchange)) + '</b> <span class="dim">' + esc(fmtApr(a.short.apr)) + ' · ' + esc(a.short.intervalH) + 'h</span></span></td>' +
          '<td><span class="leg-pill"><span class="leg-dot l"></span><b>' + esc(exShort(a.long.exchange)) + '</b> <span class="dim">' + esc(fmtApr(a.long.apr)) + ' · ' + esc(a.long.intervalH) + 'h</span></span></td>' +
          '<td class="num"><span class="apr-big pos">+' + esc(a.spreadApr.toFixed(a.spreadApr >= 100 ? 0 : 1)) + '%</span></td>' +
          '<td class="num mono-xs" title="' + esc(T.feeTip) + '"><div class="net-cell"><span class="' + netCls + '">' + esc(fmtSignedUsd(m.net24hUsd)) + '</span><small class="dim">' + esc(fmtBreakeven(m.breakevenHours)) + '</small></div></td>' +
          '<td class="num mono-xs ' + basisCls + '">' + esc(basisSign + a.priceDiffPct.toFixed(2) + '%') + '</td>' +
          '<td class="num mono-xs dim">' + esc(fmtUsd(a.minVol24h)) + '</td>' +
          '<td class="num"><div class="arb-legs">' +
            tradeLink(a.short.exchange, a.short.symbol, a.base, 'S: ' + exShort(a.short.exchange), 'funding_arb_short') +
            tradeLink(a.long.exchange, a.long.symbol, a.base, 'L: ' + exShort(a.long.exchange), 'funding_arb_long') +
          '</div></td>' +
        '</tr>';
      }).join('');
    }
  }

  function renderOfferSlot() {
    var slot = $('fundingOfferSlot');
    if (!slot) return;
    var urls = (window.AF_OFFERS && window.AF_OFFERS.PARTNER_URLS) || {};
    var doUrl = urls.digitalocean_ref || T.offerSecondaryUrl;
    var doExt = !!urls.digitalocean_ref;
    var doRel = doExt ? ' rel="sponsored noopener noreferrer" target="_blank"' : '';
    var sOfferId = doExt ? ('digitalocean_bot_' + LANG) : ('funding_to_check_' + LANG);

    slot.hidden = false;
    slot.innerHTML =
      '<div class="offer-card" data-slot="funding_bottom">' +
        '<div class="offer-body">' +
          '<span class="offer-tag">' + esc(T.offerTag) + '</span>' +
          '<h3 class="offer-title">' + esc(T.offerTitle) + '</h3>' +
          '<p class="offer-desc">' + esc(T.offerDesc) + '</p>' +
        '</div>' +
        '<div class="offer-actions">' +
          '<a class="btn btn-ok offer-primary" href="' + esc(T.offerUrl) + '">' + esc(T.offerBtn) + '</a>' +
          '<a class="btn btn-ghost offer-secondary" href="' + esc(doUrl) + '"' + doRel + '>' + esc(T.offerSecondary) + '</a>' +
        '</div>' +
      '</div>';

    if (window.AF_OFFERS && window.AF_OFFERS.track) {
      window.AF_OFFERS.track('view', 'funding_bottom', 'funding_bot_' + LANG, { lang: LANG });
      var p = slot.querySelector('.offer-primary');
      if (p) p.addEventListener('click', function () {
        window.AF_OFFERS.track('click', 'funding_bottom', 'funding_bot_' + LANG, { lang: LANG });
      });
      var s = slot.querySelector('.offer-secondary');
      if (s) s.addEventListener('click', function () {
        window.AF_OFFERS.track('click', 'funding_bottom', sOfferId, { lang: LANG });
      });
    }
    if (window.AF_OFFERS && window.AF_OFFERS.appendStarsProCard) {
      window.AF_OFFERS.appendStarsProCard(slot, 'funding', LANG);
    }
  }

  function load(forceFresh) {
    var btn = $('btnRefresh');
    var tbody = $('fundingBody');
    if (btn) {
      btn.disabled = true;
      btn.textContent = T.refreshing;
    }
    if (!state.data && tbody) {
      tbody.innerHTML = '<tr><td colspan="9" class="dim">' + esc(T.loading) + '</td></tr>';
    }

    var url = API + (forceFresh ? '?fresh=1' : '');
    fetch(url, { mode: 'cors', cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        if (!data || !data.ok) throw new Error('bad_payload');
        state.data = data;
        renderExchangesBar();
        renderKpis();
        renderTable();
      })
      .catch(function () {
        if (tbody) {
          tbody.innerHTML =
            '<tr><td colspan="9"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
            '<span class="bad-t">' + esc(T.errTitle) + '</span>' +
            '<button type="button" class="btn btn-ghost" id="btnFundingRetry">' + esc(T.retry) + '</button>' +
            '</div></td></tr>';
          var rb = $('btnFundingRetry');
          if (rb) rb.addEventListener('click', function () { load(true); });
        }
      })
      .finally(function () {
        if (btn) {
          btn.disabled = false;
          btn.textContent = T.refresh;
        }
      });
  }

  function wireControls() {
    var modeSeg = document.querySelector('.fund-mode-seg');
    if (modeSeg && !modeSeg.querySelector('[data-mode="dex"]')) {
      var dexBtn = document.createElement('button');
      dexBtn.type = 'button';
      dexBtn.setAttribute('data-mode', 'dex');
      dexBtn.setAttribute('aria-pressed', 'false');
      dexBtn.textContent = T.dexTab;
      modeSeg.appendChild(dexBtn);
    }

    document.querySelectorAll('[data-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.mode = btn.getAttribute('data-mode') || 'rates';
        document.querySelectorAll('[data-mode]').forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('on', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        renderTable();
      });
    });

    document.querySelectorAll('[data-dir]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.dir = btn.getAttribute('data-dir') || 'all';
        document.querySelectorAll('[data-dir]').forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('on', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        renderTable();
      });
    });

    var exSel = $('exSelect');
    if (exSel) exSel.addEventListener('change', function () {
      state.exchange = exSel.value || 'all';
      renderTable();
    });

    var volSel = $('volSelect');
    if (volSel) {
      volSel.addEventListener('change', function () {
        state.minVol = Number(volSel.value || 0);
        renderTable();
      });
      // Добавляем компактный переключатель «Окупаемые за 24ч» в ту же строку фильтров (единая высота 34px)
      var ctrlLeft = volSel.parentElement;
      if (ctrlLeft && !ctrlLeft.querySelector('.net-filter-chip')) {
        var nf = document.createElement('button');
        nf.type = 'button';
        nf.className = 'net-filter-chip';
        nf.setAttribute('aria-pressed', 'false');
        nf.textContent = T.netFilterBtn;
        nf.title = T.feeTip;
        nf.addEventListener('click', function () {
          state.onlyNetPos = !state.onlyNetPos;
          nf.classList.toggle('on', state.onlyNetPos);
          nf.setAttribute('aria-pressed', state.onlyNetPos ? 'true' : 'false');
          renderTable();
        });
        ctrlLeft.appendChild(nf);
      }
    }

    var search = $('fundingSearch');
    if (search) search.addEventListener('input', function () {
      state.query = search.value || '';
      renderTable();
    });

    var notInput = $('notionalInput');
    if (notInput) notInput.addEventListener('input', function () {
      var v = Number(notInput.value);
      if (Number.isFinite(v) && v >= 100) {
        state.notional = v;
        renderTable();
      }
    });

    var btnRef = $('btnRefresh');
    if (btnRef) {
      btnRef.addEventListener('click', function () { load(true); });
      var meta = btnRef.parentElement;
      if (meta && !meta.querySelector('.fund-vault-btn')) {
        var vb = document.createElement('a');
        vb.className = 'btn btn-ghost fund-vault-btn';
        vb.href = T.fundHref;
        vb.textContent = T.fundBtn + ' →';
        vb.addEventListener('click', function () {
          if (window.AF_OFFERS && window.AF_OFFERS.track) {
            window.AF_OFFERS.track('click', 'funding_top_fund', 'paper_fund_' + LANG, { lang: LANG });
          }
        });
        meta.appendChild(vb);
      }
      if (meta && !meta.querySelector('.fund-alert-btn') && window.AF_OFFERS && window.AF_OFFERS.proAlertsUrl) {
        var al = document.createElement('a');
        var sc = window.AF_OFFERS.starsCopy ? window.AF_OFFERS.starsCopy(LANG) : { topBtn: 'Alerts' };
        al.className = 'btn btn-ghost fund-alert-btn';
        al.href = window.AF_OFFERS.proAlertsUrl('funding', LANG);
        al.target = '_blank';
        al.rel = 'noopener noreferrer';
        al.textContent = '★ ' + sc.topBtn;
        al.addEventListener('click', function () {
          if (window.AF_OFFERS && window.AF_OFFERS.track) {
            window.AF_OFFERS.track('click', 'funding_top_alert', 'tg_pro_bot_funding', { lang: LANG });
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
            window.AF_OFFERS.track('click', 'funding_tg', ch.id, { lang: LANG });
          }
        });
        meta.appendChild(tg);
      }
    }

    // Делегированный трекинг кликов по кнопкам бирж в таблице
    var tbody = $('fundingBody');
    if (tbody) {
      tbody.addEventListener('click', function (ev) {
        var a = ev.target && ev.target.closest ? ev.target.closest('a[data-track-slot]') : null;
        if (!a || !window.AF_OFFERS || !window.AF_OFFERS.track) return;
        window.AF_OFFERS.track(
          'click',
          a.getAttribute('data-track-slot'),
          a.getAttribute('data-track-offer'),
          { lang: LANG }
        );
      });
    }
  }

  function wireScrollBar() {
    var bar = document.querySelector('.bar');
    if (!bar) return;
    var onScroll = function () { bar.classList.toggle('scrolled', window.scrollY > 10); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  wireTheme();
  wireScrollBar();
  wireControls();
  renderOfferSlot();
  load(false);

  // Живой таймер 1 сек + автообновление данных каждые 60 сек
  setInterval(function () {
    if (state.data && state.data.summary && state.data.summary.next8hMs) {
      var el = $('kpiCountdown');
      if (el) el.textContent = fmtCountdown(state.data.summary.next8hMs);
    }
  }, 1000);

  setInterval(function () {
    if (document.visibilityState === 'visible') load(false);
  }, 60000);
})();
