/* AlfaFond /widgets — конструктор живых SVG-бейджей (Cloud GPU, LLM API, Crypto Funding).
 * Все значения бейджей обновляются напрямую из Cloudflare Workers по реальным публичным API.
 */
(function () {
  'use strict';

  var GPU_ORIGIN = 'https://alfafond-gpu-pricing.9690000.workers.dev';
  var AI_ORIGIN = 'https://alfafond-ai-pricing.9690000.workers.dev';
  var FUND_ORIGIN = 'https://alfafond-funding.9690000.workers.dev';
  var POLY_ORIGIN = 'https://alfafond-polymarket.9690000.workers.dev';
  var VAULT_ORIGIN = 'https://alfafond-paper-fund.9690000.workers.dev';
  var SITE = 'https://alfafond.com';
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

  function copyText(text, btn, trackSlot, trackId) {
    if (!text) return;
    var done = function () {
      var prev = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(function () { btn.textContent = prev; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(done);
    } else {
      done();
    }
    if (window.AF_OFFERS && window.AF_OFFERS.track) {
      window.AF_OFFERS.track('click', trackSlot, trackId, { lang: 'en' });
    }
  }

  function formatSnippet(fmt, svgUrl, linkUrl, alt) {
    if (fmt === 'html') {
      return '<a href="' + linkUrl + '" target="_blank" rel="noopener"><img src="' + svgUrl + '" alt="' + alt + '"></a>';
    }
    if (fmt === 'url') {
      return svgUrl;
    }
    return '[![' + alt + '](' + svgUrl + ')](' + linkUrl + ')';
  }

  function gpuLinkFor(name) {
    var u = String(name || '').toUpperCase();
    if (u.indexOf('H100') !== -1) return SITE + '/gpu-pricing/h100/';
    if (u.indexOf('A100') !== -1) return SITE + '/gpu-pricing/a100/';
    if (u.indexOf('4090') !== -1 || u.indexOf('5090') !== -1 || u.indexOf('3090') !== -1) return SITE + '/gpu-pricing/rtx-4090/';
    if (u.indexOf('B200') !== -1 || u.indexOf('B300') !== -1 || u.indexOf('H200') !== -1 || u.indexOf('MI300') !== -1) return SITE + '/gpu-pricing/b200/';
    if (u.indexOf('L40') !== -1 || u.indexOf('A40') !== -1 || u.indexOf('6000') !== -1) return SITE + '/gpu-pricing/l40s/';
    return SITE + '/gpu-pricing/';
  }

  function aiLinkFor(modelId) {
    var p = String(modelId || '').split('/')[0].toLowerCase();
    if (p === 'openai') return SITE + '/ai-pricing/openai-api-pricing/';
    if (p === 'anthropic') return SITE + '/ai-pricing/claude-api-pricing/';
    if (p === 'deepseek') return SITE + '/ai-pricing/deepseek-api-pricing/';
    if (p === 'google') return SITE + '/ai-pricing/gemini-api-pricing/';
    if (p === 'qwen') return SITE + '/ai-pricing/qwen-api-pricing/';
    if (p === 'x-ai') return SITE + '/ai-pricing/grok-api-pricing/';
    if (p === 'mistralai') return SITE + '/ai-pricing/mistral-api-pricing/';
    return SITE + '/ai-pricing/';
  }

  var COIN_PAGES = {
    BTC: 1, ETH: 1, SOL: 1, BNB: 1, XRP: 1, DOGE: 1, SUI: 1,
    AVAX: 1, LINK: 1, ADA: 1, ARB: 1, OP: 1, HYPE: 1, AAVE: 1, PEPE: 1
  };

  function fundingLinkFor(coin) {
    var c = String(coin || 'BTC').toUpperCase();
    if (COIN_PAGES[c]) return SITE + '/funding/' + c.toLowerCase() + '/';
    return SITE + '/funding/';
  }

  var state = {
    gpuName: 'H100 SXM',
    gpuLabel: '',
    gpuFmt: 'md',
    aiModel: 'deepseek/deepseek-chat',
    aiMode: 'blend',
    aiLabel: '',
    aiFmt: 'md',
    fundCoin: 'BTC',
    fundMode: 'apr',
    fundLabel: '',
    fundFmt: 'md',
    polyLabel: '',
    polyFmt: 'md',
    vaultSleeve: 'core',
    vaultFmt: 'md'
  };

  function updateGpuCard() {
    var params = new URLSearchParams({ gpu: state.gpuName });
    if (state.gpuLabel.trim()) params.set('label', state.gpuLabel.trim());
    var svgUrl = GPU_ORIGIN + '/badge?' + params.toString();
    var linkUrl = gpuLinkFor(state.gpuName);
    var alt = state.gpuName + ' Live Cloud GPU Price';

    var img = $('gpuBadgeImg');
    if (img) { img.src = svgUrl; img.alt = alt; }
    var lnk = $('gpuBadgeLink');
    if (lnk) lnk.href = linkUrl;
    var code = $('gpuBadgeCode');
    if (code) code.textContent = formatSnippet(state.gpuFmt, svgUrl, linkUrl, alt);
  }

  function updateAiCard() {
    var params = new URLSearchParams({ model: state.aiModel });
    if (state.aiMode === 'io') params.set('mode', 'io');
    if (state.aiLabel.trim()) params.set('label', state.aiLabel.trim());
    var svgUrl = AI_ORIGIN + '/badge?' + params.toString();
    var linkUrl = aiLinkFor(state.aiModel);
    var alt = state.aiModel + ' Live API Price';

    var img = $('aiBadgeImg');
    if (img) { img.src = svgUrl; img.alt = alt; }
    var lnk = $('aiBadgeLink');
    if (lnk) lnk.href = linkUrl;
    var code = $('aiBadgeCode');
    if (code) code.textContent = formatSnippet(state.aiFmt, svgUrl, linkUrl, alt);
  }

  function updateFundCard() {
    var params = new URLSearchParams({ coin: state.fundCoin });
    if (state.fundMode === 'spread') params.set('mode', 'spread');
    if (state.fundLabel.trim()) params.set('label', state.fundLabel.trim());
    var svgUrl = FUND_ORIGIN + '/badge?' + params.toString();
    var linkUrl = fundingLinkFor(state.fundCoin);
    var alt = state.fundCoin + (state.fundMode === 'spread' ? ' Live Arb Spread' : ' Live Funding APR');

    var img = $('fundBadgeImg');
    if (img) { img.src = svgUrl; img.alt = alt; }
    var lnk = $('fundBadgeLink');
    if (lnk) lnk.href = linkUrl;
    var code = $('fundBadgeCode');
    if (code) code.textContent = formatSnippet(state.fundFmt, svgUrl, linkUrl, alt);
  }

  function updatePolyCard() {
    var params = new URLSearchParams();
    if (state.polyLabel.trim()) params.set('label', state.polyLabel.trim());
    var qs = params.toString();
    var svgUrl = POLY_ORIGIN + '/badge' + (qs ? ('?' + qs) : '');
    var linkUrl = SITE + '/polymarket/';
    var alt = 'Polymarket Live Liquidity Rewards Pool';
    var img = $('polyBadgeImg');
    if (img) { img.src = svgUrl; img.alt = alt; }
    var code = $('polyBadgeCode');
    if (code) code.textContent = formatSnippet(state.polyFmt, svgUrl, linkUrl, alt);
  }

  function updateVaultCard() {
    var isNk = state.vaultSleeve === 'nokyc';
    var svgUrl = VAULT_ORIGIN + '/badge' + (isNk ? '?sleeve=nokyc' : '');
    var linkUrl = SITE + '/fund/';
    var alt = isNk ? 'AlfaFond No-KYC $50K Paper Sleeve' : 'AlfaFond Live Paper Vault';
    var img = $('vaultBadgeImg');
    if (img) { img.src = svgUrl; img.alt = alt; }
    var code = $('vaultBadgeCode');
    if (code) code.textContent = formatSnippet(state.vaultFmt, svgUrl, linkUrl, alt);
  }

  function wireScrollBar() {
    var bar = document.querySelector('.bar');
    if (!bar) return;
    var onScroll = function () { bar.classList.toggle('scrolled', window.scrollY > 10); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  function wireTabs(groupAttr, onChange) {
    document.querySelectorAll('[' + groupAttr + ']').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var val = btn.getAttribute(groupAttr);
        document.querySelectorAll('[' + groupAttr + ']').forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('on', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        onChange(val);
      });
    });
  }

  function hydrateLiveDropdowns() {
    fetch(GPU_ORIGIN + '/gpus', { mode: 'cors' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.ok || !Array.isArray(d.gpus) || !d.gpus.length) return;
        var sel = $('gpuSelect');
        if (!sel) return;
        var current = sel.value || state.gpuName;
        sel.innerHTML = '';
        d.gpus.forEach(function (g) {
          var opt = document.createElement('option');
          opt.value = g.name;
          var px = g.bestHourly < 1 ? '$' + g.bestHourly.toFixed(3) : '$' + g.bestHourly.toFixed(2);
          opt.textContent = g.name + ' (' + g.vramGb + ' GB) — ' + px + '/hr';
          if (g.name === current) opt.selected = true;
          sel.appendChild(opt);
        });
        state.gpuName = sel.value;
        updateGpuCard();
      })
      .catch(function () {});

    fetch(AI_ORIGIN + '/models', { mode: 'cors' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.ok || !Array.isArray(d.models) || !d.models.length) return;
        var sel = $('aiSelect');
        if (!sel) return;
        var current = sel.value || state.aiModel;
        var picks = d.models.filter(function (m) { return m.tier1 && !m.free; }).slice(0, 45);
        if (!picks.length) return;
        sel.innerHTML = '';
        var matched = false;
        picks.forEach(function (m) {
          var opt = document.createElement('option');
          opt.value = m.id;
          var px = m.blended < 0.1 ? '$' + m.blended.toFixed(3) : '$' + m.blended.toFixed(2);
          opt.textContent = m.providerName + ' · ' + m.name + ' (' + px + '/1M)';
          if (m.id === current) { opt.selected = true; matched = true; }
          sel.appendChild(opt);
        });
        if (!matched) {
          var deepseek = picks.find(function (m) { return m.id.indexOf('deepseek') !== -1; });
          if (deepseek) sel.value = deepseek.id;
        }
        state.aiModel = sel.value;
        updateAiCard();
      })
      .catch(function () {});

    fetch(FUND_ORIGIN + '/funding', { mode: 'cors' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.ok || !Array.isArray(d.rates) || !d.rates.length) return;
        var sel = $('fundSelect');
        if (!sel) return;
        var current = sel.value || state.fundCoin;
        var core = ['BTC', 'ETH', 'SOL', 'HYPE', 'BNB', 'XRP', 'DOGE', 'SUI', 'AVAX', 'LINK', 'ADA', 'ARB', 'OP', 'AAVE', 'PEPE'];
        var seen = {};
        var ordered = [];
        core.forEach(function (c) {
          if (d.rates.some(function (r) { return r.base === c; })) {
            seen[c] = true;
            ordered.push(c);
          }
        });
        d.rates.forEach(function (r) {
          if (!seen[r.base] && ordered.length < 40) {
            seen[r.base] = true;
            ordered.push(r.base);
          }
        });
        sel.innerHTML = '';
        ordered.forEach(function (c) {
          var opt = document.createElement('option');
          opt.value = c;
          opt.textContent = c + ' Perpetual Funding';
          if (c === current) opt.selected = true;
          sel.appendChild(opt);
        });
        state.fundCoin = sel.value;
        updateFundCard();
      })
      .catch(function () {});
  }

  function renderOfferSlot() {
    var slot = $('widgetsOfferSlot');
    if (!slot) return;
    var urls = (window.AF_OFFERS && window.AF_OFFERS.PARTNER_URLS) || {};
    var rp = urls.cloud_gpu_ref || 'https://www.runpod.io/pricing';
    var doUrl = urls.digitalocean_ref || '/gpu-pricing/';
    var rpRel = urls.cloud_gpu_ref ? 'sponsored noopener noreferrer' : 'noopener noreferrer';
    var doRel = urls.digitalocean_ref ? 'sponsored noopener noreferrer' : 'noopener noreferrer';

    slot.hidden = false;
    slot.innerHTML =
      '<div class="offer-card" data-slot="widgets_bottom">' +
        '<div class="offer-body">' +
          '<span class="offer-tag">Built for AI engineers &amp; quant devs</span>' +
          '<h3 class="offer-title">Launch GPU pods or claim $200 cloud infrastructure credit</h3>' +
          '<p class="offer-desc">All AlfaFond badges are free forever with zero rate limits. Need production GPUs for vLLM/SGLang or an always-on VPS for bots and trackers?</p>' +
        '</div>' +
        '<div class="offer-actions">' +
          '<a class="btn btn-ok offer-primary" href="' + rp + '" target="_blank" rel="' + rpRel + '">Launch GPU on RunPod →</a>' +
          '<a class="btn btn-ghost offer-secondary" href="' + doUrl + '" target="_blank" rel="' + doRel + '">Get $200 DigitalOcean credit →</a>' +
        '</div>' +
      '</div>';

    if (window.AF_OFFERS && window.AF_OFFERS.track) {
      window.AF_OFFERS.track('view', 'widgets_bottom', 'runpod_widgets', { lang: 'en' });
      var p = slot.querySelector('.offer-primary');
      if (p) p.addEventListener('click', function () {
        window.AF_OFFERS.track('click', 'widgets_bottom', 'runpod_widgets', { lang: 'en' });
      });
      var s = slot.querySelector('.offer-secondary');
      if (s) s.addEventListener('click', function () {
        window.AF_OFFERS.track('click', 'widgets_bottom', 'digitalocean_widgets', { lang: 'en' });
      });
    }
    if (window.AF_OFFERS && window.AF_OFFERS.appendStarsProCard) {
      window.AF_OFFERS.appendStarsProCard(slot, 'widgets', 'en');
    }
  }

  function wireBuilder() {
    var gpuSel = $('gpuSelect');
    if (gpuSel) gpuSel.addEventListener('change', function () { state.gpuName = gpuSel.value; updateGpuCard(); });
    var gpuLbl = $('gpuLabel');
    if (gpuLbl) gpuLbl.addEventListener('input', function () { state.gpuLabel = gpuLbl.value; updateGpuCard(); });
    wireTabs('data-gpu-fmt', function (v) { state.gpuFmt = v; updateGpuCard(); });
    var gpuCopy = $('btnCopyGpu');
    if (gpuCopy) gpuCopy.addEventListener('click', function () {
      copyText($('gpuBadgeCode').textContent, gpuCopy, 'widget_copy', 'gpu_' + state.gpuName);
    });

    var aiSel = $('aiSelect');
    if (aiSel) aiSel.addEventListener('change', function () { state.aiModel = aiSel.value; updateAiCard(); });
    var aiLbl = $('aiLabel');
    if (aiLbl) aiLbl.addEventListener('input', function () { state.aiLabel = aiLbl.value; updateAiCard(); });
    wireTabs('data-ai-mode', function (v) { state.aiMode = v; updateAiCard(); });
    wireTabs('data-ai-fmt', function (v) { state.aiFmt = v; updateAiCard(); });
    var aiCopy = $('btnCopyAi');
    if (aiCopy) aiCopy.addEventListener('click', function () {
      copyText($('aiBadgeCode').textContent, aiCopy, 'widget_copy', 'ai_' + state.aiModel);
    });

    var fundSel = $('fundSelect');
    if (fundSel) fundSel.addEventListener('change', function () { state.fundCoin = fundSel.value; updateFundCard(); });
    var fundLbl = $('fundLabel');
    if (fundLbl) fundLbl.addEventListener('input', function () { state.fundLabel = fundLbl.value; updateFundCard(); });
    wireTabs('data-fund-mode', function (v) { state.fundMode = v; updateFundCard(); });
    wireTabs('data-fund-fmt', function (v) { state.fundFmt = v; updateFundCard(); });
    var fundCopy = $('btnCopyFund');
    if (fundCopy) fundCopy.addEventListener('click', function () {
      copyText($('fundBadgeCode').textContent, fundCopy, 'widget_copy', 'fund_' + state.fundCoin);
    });

    var polyLbl = $('polyLabel');
    if (polyLbl) polyLbl.addEventListener('input', function () { state.polyLabel = polyLbl.value; updatePolyCard(); });
    wireTabs('data-poly-fmt', function (v) { state.polyFmt = v; updatePolyCard(); });
    var polyCopy = $('btnCopyPoly');
    if (polyCopy) polyCopy.addEventListener('click', function () {
      copyText($('polyBadgeCode').textContent, polyCopy, 'widget_copy', 'polymarket_rewards');
    });

    var vaultCopy = $('btnCopyVault');
    wireTabs('data-vault-sleeve', function (v) { state.vaultSleeve = v; updateVaultCard(); });
    wireTabs('data-vault-fmt', function (v) { state.vaultFmt = v; updateVaultCard(); });
    if (vaultCopy) vaultCopy.addEventListener('click', function () {
      copyText($('vaultBadgeCode').textContent, vaultCopy, 'widget_copy', 'paper_vault_' + state.vaultSleeve);
    });

    var stripCopy = $('btnCopyStrip');
    if (stripCopy) stripCopy.addEventListener('click', function () {
      var md = [
        '[![H100 Live Cloud GPU Price](' + GPU_ORIGIN + '/badge?gpu=H100)](' + SITE + '/gpu-pricing/h100/)',
        '[![DeepSeek V3 Live API Price](' + AI_ORIGIN + '/badge?model=deepseek/deepseek-chat)](' + SITE + '/ai-pricing/deepseek-api-pricing/)',
        '[![BTC Live Funding Rate](' + FUND_ORIGIN + '/badge?coin=BTC)](' + SITE + '/funding/btc/)',
        '[![Polymarket Liquidity Rewards](' + POLY_ORIGIN + '/badge)](' + SITE + '/polymarket/)',
        '[![AlfaFond Live Paper Vault](' + VAULT_ORIGIN + '/badge)](' + SITE + '/fund/)'
      ].join(' ');
      copyText(md, stripCopy, 'widget_copy', 'readme_5pack');
    });
  }

  wireTheme();
  wireScrollBar();
  wireBuilder();
  updateGpuCard();
  updateAiCard();
  updateFundCard();
  updatePolyCard();
  updateVaultCard();
  hydrateLiveDropdowns();
  renderOfferSlot();
})();
