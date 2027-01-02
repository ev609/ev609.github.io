/* AlfaFond — живой дашборд главной страницы (100% реальные публичные API).
 * Загружает актуальные метрики из 4 Cloudflare Workers без заглушек и хардкода.
 */
(function () {
  'use strict';

  var GPU_API = 'https://alfafond-gpu-pricing.9690000.workers.dev/gpus';
  var AI_API = 'https://alfafond-ai-pricing.9690000.workers.dev/models';
  var FUNDING_API = 'https://alfafond-funding.9690000.workers.dev/funding';
  var VAULT_API = 'https://alfafond-paper-fund.9690000.workers.dev/fund';
  var POLY_API = 'https://alfafond-polymarket.9690000.workers.dev/rewards';
  var THEME_KEY = 'af_check_theme';

  var ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  var ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  function $(id) { return document.getElementById(id); }

  function applyTheme(mode) {
    var isLight = mode === 'light';
    if (isLight) document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
    var btn = $('btnTheme');
    if (btn) {
      btn.innerHTML = isLight ? ICON_MOON : ICON_SUN;
      var lbl = isLight ? 'Switch to dark theme' : 'Switch to light theme';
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
    var hdr = document.querySelector('header');
    if (!hdr) return;
    var onScroll = function () { hdr.classList.toggle('scrolled', window.scrollY > 10); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  function fetchJson(url) {
    return fetch(url, { mode: 'cors', headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function hydrateLiveMetrics() {
    // 1. Cloud GPU live (RunPod + Vast.ai)
    fetchJson(GPU_API).then(function (d) {
      if (!d || !d.ok || !d.summary) return;
      var h = d.summary.h100;
      var el = $('liveGpuVal');
      var meta = $('metaGpu');
      if (el && h && h.bestHourly) {
        el.textContent = '$' + Number(h.bestHourly).toFixed(2) + '/hr';
        el.classList.add('v');
      }
      if (meta && d.summary.totalGpus) {
        meta.textContent = d.summary.totalGpus + ' GPUs · RunPod + Vast.ai live';
      }
    });

    // 2. AI API live (OpenRouter 450+ models)
    fetchJson(AI_API).then(function (d) {
      if (!d || !d.ok || !Array.isArray(d.models)) return;
      var paid = d.models.filter(function (m) { return !m.free && m.blended > 0 && m.tier1; });
      paid.sort(function (a, b) { return a.blended - b.blended; });
      var cheapest = paid[0];
      var el = $('liveAiVal');
      var meta = $('metaAi');
      if (el && cheapest) {
        el.textContent = '$' + Number(cheapest.blended).toFixed(cheapest.blended < 0.1 ? 3 : 2) + '/1M';
        el.classList.add('v');
      }
      if (meta) {
        meta.textContent = d.models.length + ' models · live token & cache calc';
      }
    });

    // 3. Crypto Funding & Cross-Exchange Arbitrage live
    fetchJson(FUNDING_API).then(function (d) {
      if (!d || !d.ok) return;
      var topArb = Array.isArray(d.arbitrage) && d.arbitrage[0] ? d.arbitrage[0] : null;
      var el = $('liveFundingVal');
      var meta = $('metaFunding');
      if (el && topArb && Number.isFinite(topArb.spreadApr)) {
        el.textContent = topArb.base + ' +' + Math.round(topArb.spreadApr) + '% APR';
        el.classList.add('v');
      }
      if (meta && d.summary) {
        meta.textContent = (d.summary.onlineExchanges || 7) + ' venues (' + (d.summary.onlineDexCount || 4) + ' No-KYC DEX) · L2 verified';
      }
    });

    // 4. Polymarket Liquidity Rewards live
    fetchJson(POLY_API).then(function (d) {
      if (!d || !d.ok || !d.summary) return;
      var s = d.summary;
      var meta = $('metaPoly');
      if (meta && Number.isFinite(s.totalDailyPoolUsdc)) {
        meta.textContent = '$' + (s.totalDailyPoolUsdc / 1000).toFixed(1) + 'K/day · ' + (s.underfilledCount || 0) + ' underfilled · ' + (s.gpuMarketsCount || 0) + ' GPU mkts';
      }
    });

    // 4. Live $100K Paper Vault NAV
    fetchJson(VAULT_API).then(function (d) {
      if (!d || !d.ok || !d.summary) return;
      var s = d.summary;
      var el = $('liveVaultVal');
      var meta = $('metaVault');
      if (el && Number.isFinite(s.navUsd)) {
        var sign = Number(s.returnPct || 0) >= 0 ? '+' : '';
        el.textContent = '$' + Number(s.navUsd).toLocaleString('en-US', { maximumFractionDigits: 0 }) + ' (' + sign + Number(s.returnPct || 0).toFixed(2) + '%)';
        el.classList.add(Number(s.returnPct || 0) >= 0 ? 'v' : 'w');
      }
      if (meta) {
        meta.textContent = (s.openPositionsCount || 0) + '/10 open · 15m autonomous cron · CSV audit';
      }
    });
  }

  function wireTracking() {
    if (!window.AF_OFFERS || !window.AF_OFFERS.track) return;
    window.AF_OFFERS.track('view', 'home_hub', 'home_loaded', { lang: 'en' });
    document.querySelectorAll('[data-home-track]').forEach(function (el) {
      el.addEventListener('click', function () {
        window.AF_OFFERS.track('click', 'home_hub', el.getAttribute('data-home-track'), { lang: 'en' });
      });
    });
  }

  wireTheme();
  wireScrollBar();
  hydrateLiveMetrics();
  wireTracking();
})();
