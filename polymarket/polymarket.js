/* AlfaFond /polymarket — живой радар официальных Liquidity Rewards на Polymarket.
 * Источник: Cloudflare Worker https://alfafond-polymarket.9690000.workers.dev/rewards
 * (100% реальные публичные Gamma + CLOB L2 стаканы, без моков).
 */
(function () {
  'use strict';

  var API = 'https://alfafond-polymarket.9690000.workers.dev/rewards';
  var GPU_API = 'https://alfafond-gpu-pricing.9690000.workers.dev/gpus';
  var VAULT_API = 'https://alfafond-paper-fund.9690000.workers.dev/fund';
  var THEME_KEY = 'af_check_theme';
  var RAW_LANG = (document.documentElement.lang || 'en').toLowerCase();
  var LANG = RAW_LANG.indexOf('ru') === 0 ? 'ru' : 'en';

  var I18N = {
    en: {
      loading: 'Scanning live Polymarket CLOB order books & Liquidity Rewards…',
      empty: 'No reward markets match the selected filter. Try clearing search or choosing "All".',
      errTitle: 'Failed to load live Polymarket CLOB feed',
      retry: 'Retry',
      updated: 'Updated',
      refreshing: 'Refreshing…',
      refresh: 'Refresh',
      themeLight: 'Switch to light theme',
      themeDark: 'Switch to dark theme',
      shown: function (n, total) { return 'Showing ' + n + ' of ' + total + ' L2-scored'; },
      open: 'Open →',
      underfilled: 'Underfilled',
      zeroFee: '0% fee',
      gpuTag: 'GPU · Ornn',
      minSz: 'min',
      gpuRef: function (h100, h200) {
        var parts = [];
        if (h100) parts.push('H100 $' + h100.toFixed(2) + '/hr');
        if (h200) parts.push('H200 $' + h200.toFixed(2) + '/hr');
        return parts.length ? ('Live cloud ref: ' + parts.join(' · ')) : '17 Ornn GPU markets live';
      },
      estTip: 'Conservative 0.65× two-sided quadratic score estimate vs current L2 book depth inside [mid ± maxSpread], capped at 35% of daily pool. Subject to adverse selection risk.',
      offerTag: 'Synergy · Delta-Neutral & GPU Data',
      offerTitle: 'Combine Polymarket Rewards with 0%-Fee DEX Funding & Live GPU Benchmarks',
      offerDesc: 'Track Lighter (0% fee) ↔ Hyperliquid L2-verified funding spreads or use our live RunPod/Vast.ai H100 & H200 pricing as fair-value reference for Ornn GPU prediction markets.',
      offerPrimary: 'Open DEX L2 Funding →',
      offerPrimaryUrl: '/funding/',
      offerSecondary: 'Live H100 / H200 Prices →',
      offerSecondaryUrl: '/gpu-pricing/',
      tgAlerts: 'Alerts Bot',
      paperTitle: '24/7 Cloud Paper MM ($25K · 0% maker + adverse fill)',
      paperLink: 'Open live audit on /fund/ →',
      paperHref: '/fund/'
    },
    ru: {
      loading: 'Сканируем живые L2-стаканы Polymarket CLOB и пулы Liquidity Rewards…',
      empty: 'По выбранному фильтру рынков нет. Попробуйте очистить поиск или выбрать «Все».',
      errTitle: 'Не удалось загрузить живой фид Polymarket CLOB',
      retry: 'Повторить',
      updated: 'Обновлено',
      refreshing: 'Обновляем…',
      refresh: 'Обновить',
      themeLight: 'Включить светлую тему',
      themeDark: 'Включить тёмную тему',
      shown: function (n, total) { return 'Показано ' + n + ' из ' + total + ' (L2)'; },
      open: 'Открыть →',
      underfilled: 'Недозаполнен',
      zeroFee: '0% комис.',
      gpuTag: 'GPU · Ornn',
      minSz: 'мин.',
      gpuRef: function (h100, h200) {
        var parts = [];
        if (h100) parts.push('H100 $' + h100.toFixed(2) + '/ч');
        if (h200) parts.push('H200 $' + h200.toFixed(2) + '/ч');
        return parts.length ? ('Облако сейчас: ' + parts.join(' · ')) : '17 GPU-рынков Ornn онлайн';
      },
      estTip: 'Консервативная оценка (коэф. 0.65) двусторонней котировки по квадратичной формуле Polymarket против реального L2-стакана внутри окна [mid ± maxSpread], с лимитом 35% пула. Не учитывает риск движения цены (adverse selection).',
      offerTag: 'Синергия · DEX-фандинг и цены GPU',
      offerTitle: 'Совмещайте Polymarket Rewards с 0%-фандингом DEX и живым трекером GPU',
      offerDesc: 'Отслеживайте L2-проверенные спреды Lighter (0% fee) ↔ Hyperliquid и используйте наши живые цены RunPod/Vast.ai на H100 и H200 как ориентир для рынков Ornn GPU.',
      offerPrimary: 'Открыть DEX L2-фандинг →',
      offerPrimaryUrl: '/funding/ru/',
      offerSecondary: 'Живые цены H100 / H200 →',
      offerSecondaryUrl: '/gpu-pricing/ru/',
      tgAlerts: 'Бот алертов',
      paperTitle: 'Облачный 24/7 Paper MM ($25K · 0% мейкер + adverse-fill)',
      paperLink: 'Открыть аудит на /fund/ru/ →',
      paperHref: '/fund/ru/'
    }
  };

  var T = I18N[LANG] || I18N.en;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtUsd(n) {
    var v = Number(n);
    if (!Number.isFinite(v)) return '—';
    if (v >= 1e6) return '$' + (v / 1e6).toFixed(2) + 'M';
    if (v >= 1e4) return '$' + (v / 1e3).toFixed(1) + 'K';
    if (v >= 1e3) return '$' + Math.round(v).toLocaleString('en-US');
    return '$' + v.toFixed(v >= 100 ? 0 : 2);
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

  function wireScrollBar() {
    var bar = document.querySelector('.bar');
    if (!bar) return;
    var onScroll = function () { bar.classList.toggle('scrolled', window.scrollY > 10); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  var state = {
    data: null,
    filter: 'all', // all | underfilled | gpu | macro | zerofee | geopolitics | tech | crypto
    query: '',
    capital: 1000,
    sortCol: 'estDaily',
    sortDir: 'desc'
  };

  function calcEstForCapital(m, capitalUsd) {
    if (m.mid == null || m.mid <= 0.03 || m.mid >= 0.97) return { daily: null, apr: null };
    var cap = Math.max(100, Number(capitalUsd) || 1000);
    var half = cap / 2;
    var myBid = 0.5625 * (half / m.mid);
    var myAsk = 0.5625 * (half / (1 - m.mid));
    var myTwoSided = Math.min(myBid, myAsk);
    var existing = Math.max(Number(m.existingScore || 0), 1);
    var share = myTwoSided / (myTwoSided + existing);
    var daily = Math.min(Number(m.dailyUsdc || 0) * 0.45, Number(m.dailyUsdc || 0) * share * 0.65);
    var apr = (daily / cap) * 365 * 100;
    return { daily: daily, apr: apr, sharePct: share * 100 };
  }

  function renderKpis() {
    if (!state.data || !state.data.summary) return;
    var s = state.data.summary;
    var elPool = $('kpiPool');
    var elPoolSub = $('kpiPoolSub');
    var elUnder = $('kpiUnder');
    var elGpu = $('kpiGpuPool');
    var elGpuSub = $('kpiGpuSub');
    var elTop = $('kpiTopEst');

    if (elPool) elPool.textContent = '$' + Number(s.totalDailyPoolUsdc || 0).toLocaleString('en-US', { maximumFractionDigits: 0 }) + '/d';
    if (elPoolSub) elPoolSub.textContent = (s.marketsWithRewards || 0) + ' markets · ' + (s.zeroFeeMarkets || 0) + ' zero-fee';
    if (elUnder) elUnder.textContent = String(s.underfilledCount || 0) + ' / ' + String(s.l2ScannedCount || 0);
    if (elGpu) elGpu.textContent = '$' + Number(s.gpuDailyPoolUsdc || 0).toLocaleString('en-US', { maximumFractionDigits: 0 }) + '/d';
    if (elGpuSub && (s.h100LiveRef || s.h200LiveRef)) elGpuSub.textContent = T.gpuRef(s.h100LiveRef, s.h200LiveRef);
    if (elTop && s.topEstDailyPer1k != null) {
      elTop.textContent = '$' + Number(s.topEstDailyPer1k).toFixed(1) + '/d';
    }

    var upd = $('polyUpdated');
    if (upd && state.data.ts) {
      var dt = new Date(state.data.ts);
      upd.textContent = T.updated + ' ' +
        String(dt.getHours()).padStart(2, '0') + ':' +
        String(dt.getMinutes()).padStart(2, '0') + ':' +
        String(dt.getSeconds()).padStart(2, '0');
    }
  }

  function renderTable() {
    var tbody = $('polyBody');
    var badge = $('polyCountBadge');
    if (!tbody || !state.data) return;

    var all = state.data.markets || [];
    var q = state.query.trim().toLowerCase();
    var cap = Math.max(100, Number(state.capital) || 1000);

    var filtered = all.filter(function (m) {
      if (state.filter === 'underfilled' && !m.isUnderfilled) return false;
      if (state.filter === 'gpu' && !m.isGpuSynergy) return false;
      if (state.filter === 'zerofee' && m.feesEnabled) return false;
      if (['macro', 'geopolitics', 'tech', 'crypto'].indexOf(state.filter) !== -1 && m.category !== state.filter) return false;
      if (q && (String(m.question || '') + ' ' + String(m.eventTitle || '') + ' ' + String(m.category || '')).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    var enriched = filtered.map(function (m) {
      var est = calcEstForCapital(m, cap);
      return { m: m, est: est };
    });

    var mul = state.sortDir === 'asc' ? 1 : -1;
    enriched.sort(function (a, b) {
      var av = 0, bv = 0;
      if (state.sortCol === 'estDaily') { av = a.est.daily != null ? a.est.daily : -1; bv = b.est.daily != null ? b.est.daily : -1; }
      else if (state.sortCol === 'dailyUsdc') { av = a.m.dailyUsdc; bv = b.m.dailyUsdc; }
      else if (state.sortCol === 'depthInWindowUsd') { av = a.m.depthInWindowUsd; bv = b.m.depthInWindowUsd; }
      else if (state.sortCol === 'liveSpreadCents') { av = a.m.liveSpreadCents != null ? a.m.liveSpreadCents : -1; bv = b.m.liveSpreadCents != null ? b.m.liveSpreadCents : -1; }
      else if (state.sortCol === 'vol24Usd') { av = a.m.vol24Usd; bv = b.m.vol24Usd; }
      return (av - bv) * mul;
    });

    if (badge) badge.textContent = T.shown(enriched.length, all.length);
    if (!enriched.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="dim">' + esc(T.empty) + '</td></tr>';
      return;
    }

    tbody.innerHTML = enriched.map(function (row) {
      var m = row.m;
      var est = row.est;
      var tags = [];
      if (m.isUnderfilled) tags.push('<span class="poly-tag ok">' + esc(T.underfilled) + '</span>');
      if (m.isGpuSynergy) tags.push('<span class="poly-tag gpu">' + esc(T.gpuTag) + '</span>');
      if (!m.feesEnabled) tags.push('<span class="poly-tag zero">' + esc(T.zeroFee) + '</span>');
      if (m.endDate) tags.push('<span class="dim">' + esc(m.endDate) + '</span>');

      var spreadOpen = m.liveSpreadCents != null && m.maxSpreadCents > 0 && m.liveSpreadCents > m.maxSpreadCents;
      var spreadHtml = m.liveSpreadCents != null
        ? ('<span class="' + (spreadOpen ? 'ok-t' : '') + '">' + esc(m.liveSpreadCents.toFixed(1)) + '¢</span> <span class="dim">/ ' + esc(m.maxSpreadCents) + '¢</span>')
        : '<span class="dim">—</span>';

      var midHtml = m.mid != null
        ? ('<span>' + esc((m.mid * 100).toFixed(1)) + '¢</span><small class="dim">' + esc(T.minSz) + ' ' + esc(m.minSize) + '</small>')
        : '<span class="dim">—</span>';

      var estHtml = est.daily != null
        ? ('<span class="apr-big pos">+$' + esc(est.daily.toFixed(est.daily >= 10 ? 1 : 2)) + '/d</span><small class="dim">~' + esc(Math.round(est.apr)) + '% APR · ' + esc(est.sharePct.toFixed(1)) + '%</small>')
        : '<span class="dim">—</span>';

      var depthCls = m.depthInWindowUsd < 4000 ? 'ok-t' : 'dim';

      return '<tr>' +
        '<td><div class="poly-q-cell"><span class="poly-q">' + esc(m.question) + '</span><div class="poly-tags">' + tags.join('') + '</div></div></td>' +
        '<td class="num mono-xs"><b class="ok-t">$' + esc(Math.round(m.dailyUsdc).toLocaleString('en-US')) + '</b></td>' +
        '<td class="num mono-xs"><div class="net-cell"><span class="' + depthCls + '">' + esc(fmtUsd(m.depthInWindowUsd)) + '</span><small class="dim">tot ' + esc(fmtUsd(m.liqUsd)) + '</small></div></td>' +
        '<td class="num mono-xs">' + spreadHtml + '</td>' +
        '<td class="num mono-xs"><div class="net-cell">' + midHtml + '</div></td>' +
        '<td class="num mono-xs" title="' + esc(T.estTip) + '"><div class="net-cell">' + estHtml + '</div></td>' +
        '<td class="num"><a class="trade-btn" href="' + esc(m.url) + '" target="_blank" rel="noopener noreferrer" data-poly-open="' + esc(m.id) + '">' + esc(T.open) + '</a></td>' +
      '</tr>';
    }).join('');
  }

  function renderOfferSlot() {
    var slot = $('polyOfferSlot');
    if (!slot) return;
    slot.hidden = false;
    slot.innerHTML =
      '<div class="offer-card" data-slot="poly_bottom">' +
        '<div class="offer-body">' +
          '<span class="offer-tag">' + esc(T.offerTag) + '</span>' +
          '<h3 class="offer-title">' + esc(T.offerTitle) + '</h3>' +
          '<p class="offer-desc">' + esc(T.offerDesc) + '</p>' +
        '</div>' +
        '<div class="offer-actions">' +
          '<a class="btn btn-ok offer-primary" href="' + esc(T.offerPrimaryUrl) + '">' + esc(T.offerPrimary) + '</a>' +
          '<a class="btn btn-ghost offer-secondary" href="' + esc(T.offerSecondaryUrl) + '">' + esc(T.offerSecondary) + '</a>' +
        '</div>' +
      '</div>';

    if (window.AF_OFFERS && window.AF_OFFERS.track) {
      window.AF_OFFERS.track('view', 'poly_bottom', 'poly_to_funding_' + LANG, { lang: LANG });
    }
    if (window.AF_OFFERS && window.AF_OFFERS.appendStarsProCard) {
      window.AF_OFFERS.appendStarsProCard(slot, 'polymarket', LANG);
    }
  }

  function hydrateGpuRef() {
    fetch(GPU_API, { mode: 'cors', headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.ok || !Array.isArray(d.gpus)) return;
        var h100 = d.gpus.find(function (g) { return g.name === 'H100 SXM'; }) || d.gpus.find(function (g) { return g.name === 'H100 PCIe'; });
        var h200 = d.gpus.find(function (g) { return g.name === 'H200 SXM'; }) || d.gpus.find(function (g) { return String(g.name || '').indexOf('H200') !== -1; });
        var elSub = $('kpiGpuSub');
        if (elSub && (h100 || h200)) {
          elSub.textContent = T.gpuRef(h100 ? Number(h100.bestHourly) : null, h200 ? Number(h200.bestHourly) : null);
        }
      })
      .catch(function () {});
  }

  function load(forceFresh) {
    var btn = $('btnRefresh');
    var tbody = $('polyBody');
    if (btn) { btn.disabled = true; btn.textContent = T.refreshing; }
    if (!state.data && tbody) tbody.innerHTML = '<tr><td colspan="7" class="dim">' + esc(T.loading) + '</td></tr>';

    fetch(API + (forceFresh ? '?fresh=1' : ''), { mode: 'cors', cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        if (!data || !data.ok) throw new Error('bad_payload');
        state.data = data;
        renderKpis();
        renderTable();
      })
      .catch(function () {
        if (tbody) {
          tbody.innerHTML = '<tr><td colspan="7"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
            '<span class="bad-t">' + esc(T.errTitle) + '</span>' +
            '<button type="button" class="btn btn-ghost" id="btnPolyRetry">' + esc(T.retry) + '</button>' +
            '</div></td></tr>';
          var rb = $('btnPolyRetry');
          if (rb) rb.addEventListener('click', function () { load(true); });
        }
      })
      .finally(function () {
        if (btn) { btn.disabled = false; btn.textContent = T.refresh; }
      });
  }

  function wireControls() {
    document.querySelectorAll('[data-poly-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.filter = btn.getAttribute('data-poly-filter') || 'all';
        document.querySelectorAll('[data-poly-filter]').forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('on', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        renderTable();
      });
    });

    document.querySelectorAll('[data-poly-sort]').forEach(function (th) {
      th.addEventListener('click', function () {
        var col = th.getAttribute('data-poly-sort');
        if (state.sortCol === col) state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
        else { state.sortCol = col; state.sortDir = 'desc'; }
        document.querySelectorAll('[data-poly-sort]').forEach(function (el) {
          el.classList.remove('sorted', 'asc', 'desc');
        });
        th.classList.add('sorted', state.sortDir);
        renderTable();
      });
    });

    var search = $('polySearch');
    if (search) search.addEventListener('input', function () { state.query = search.value || ''; renderTable(); });

    var capIn = $('capitalInput');
    if (capIn) capIn.addEventListener('input', function () {
      var v = Number(capIn.value);
      if (Number.isFinite(v) && v >= 100) { state.capital = v; renderTable(); }
    });

    var btnRef = $('btnRefresh');
    if (btnRef) btnRef.addEventListener('click', function () { load(true); });

    var tbody = $('polyBody');
    if (tbody) {
      tbody.addEventListener('click', function (ev) {
        var a = ev.target && ev.target.closest ? ev.target.closest('a[data-poly-open]') : null;
        if (!a || !window.AF_OFFERS || !window.AF_OFFERS.track) return;
        window.AF_OFFERS.track('click', 'poly_table_open', a.getAttribute('data-poly-open'), { lang: LANG });
      });
    }
  }

  function hydratePaperMm() {
    fetch(VAULT_API, { mode: 'cors', headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.ok || !Array.isArray(d.strategies)) return;
        var pm = d.strategies.find(function (s) { return s.id === 'poly_mm'; });
        if (!pm) return;
        var hero = document.querySelector('header.hero');
        if (!hero) return;
        var bar = $('polyPaperBar');
        if (!bar) {
          bar = document.createElement('div');
          bar.id = 'polyPaperBar';
          bar.style.cssText = 'margin-top:14px;padding:10px 14px;border-radius:12px;background:var(--surface-soft);border:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:.8rem;color:var(--sub)';
          hero.appendChild(bar);
        }
        var sign = Number(pm.returnPct || 0) >= 0 ? '+' : '−';
        var rew = Number(pm.fundingPnlUsd || 0);
        var adv = Number(pm.pricePnlUsd || 0);
        var queueCnt = (d.watchlist || []).filter(function (w) { return w.strategyId === 'poly_mm'; }).length;
        bar.innerHTML =
          '<span style="display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<span class="poly-tag ok" style="font-size:.66rem">LIVE 24/7</span>' +
            '<b style="color:var(--txt)">' + esc(T.paperTitle) + ':</b>' +
            '<span class="mono-xs">NAV <b class="' + (pm.totalPnlUsd >= 0 ? 'ok-t' : 'bad-t') + '">$' + Number(pm.navUsd).toLocaleString('en-US', { minimumFractionDigits: 2 }) + '</b> (' + sign + Math.abs(Number(pm.returnPct || 0)).toFixed(2) + '%)</span>' +
            '<span class="mono-xs dim">· Rewards ' + (rew >= 0 ? '+' : '−') + '$' + Math.abs(rew).toFixed(2) + ' · Adverse ' + (adv >= 0 ? '+' : '−') + '$' + Math.abs(adv).toFixed(2) + ' · ' + pm.openCount + '/' + pm.maxPositions + ' open' + (queueCnt ? (' · ' + queueCnt + ' queued') : '') + '</span>' +
          '</span>' +
          '<a class="btn btn-ghost" style="height:28px;padding:0 11px;font-size:.74rem;white-space:nowrap" href="' + esc(T.paperHref) + '">' + esc(T.paperLink) + '</a>';
      })
      .catch(function () {});
  }

  wireTheme();
  wireScrollBar();
  wireControls();
  renderOfferSlot();
  hydrateGpuRef();
  hydratePaperMm();
  load(false);

  setInterval(function () {
    if (document.visibilityState === 'visible') load(false);
  }, 120000);
})();
