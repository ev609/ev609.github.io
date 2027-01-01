/* AlfaFond /gpu-pricing — живой бенчмарк цен облачных GPU (RunPod + Vast.ai)
 * и калькулятор окупаемости Self-Host GPU vs AI Token API.
 * Источники: ТОЛЬКО реальные публичные API (никаких выдуманных цен):
 * - https://alfafond-gpu-pricing.9690000.workers.dev/gpus (RunPod GraphQL + Vast.ai Verified)
 * - https://alfafond-ai-pricing.9690000.workers.dev/models (OpenRouter Public Catalog)
 */
(function () {
  'use strict';

  var GPU_API = 'https://alfafond-gpu-pricing.9690000.workers.dev/gpus';
  var AI_API = 'https://alfafond-ai-pricing.9690000.workers.dev/models';
  var THEME_KEY = 'af_check_theme';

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

  function renderSourcesBar() {
    var box = $('gpuSources');
    if (!box || !state.data || !state.data.sources) return;
    box.innerHTML = state.data.sources.map(function (s) {
      var cls = 'ex-chip' + (s.ok ? '' : ' off');
      return '<span class="' + cls + '"><span class="dot"></span><b>' + esc(s.name) + '</b> ' + esc(s.count) + ' GPUs</span>';
    }).join('');
    var upd = $('gpuUpdated');
    if (upd && state.data.ts) {
      var d = new Date(state.data.ts);
      upd.textContent = 'Synced ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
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
        k1.textContent = fmtHr(best.bestHourly) + '/hr';
        if (k1s) k1s.textContent = best.name + ' · ' + best.vramGb + ' GB VRAM';
      }
      if (k2) {
        k2.textContent = bestRp ? fmtHr(bestRp.px) + '/hr' : '—';
        if (k2s) k2s.textContent = bestRp ? bestRp.gpu.name + ' (RunPod live)' : 'No active RunPod tier';
      }
      if (k3) {
        k3.textContent = bestVast ? fmtHr(bestVast.vastMin) + '/hr' : '—';
        if (k3s) k3s.textContent = bestVast ? bestVast.name + ' · ' + (bestVast.vastOffers || 1) + ' verified hosts' : 'No active Vast.ai host';
      }
      if (k4 && best) {
        var estMo = calcMonthly(best);
        k4.textContent = fmtUsd(estMo) + '/mo';
        if (k4s) k4s.textContent = state.gpuCount + '× · ' + state.hoursMo + 'h/mo · ' + best.name;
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
      e1.textContent = fmtHr(s.h100.bestHourly) + '/hr';
      if (e1s) e1s.textContent = s.h100.name + ' · ' + s.h100.vramGb + ' GB VRAM';
    }
    if (e2 && s.a100) {
      e2.textContent = fmtHr(s.a100.bestHourly) + '/hr';
      if (e2s) e2s.textContent = s.a100.name + ' · ' + s.a100.vramGb + ' GB VRAM';
    }
    if (e3 && s.rtx4090) {
      e3.textContent = fmtHr(s.rtx4090.bestHourly) + '/hr';
      if (e3s) e3s.textContent = '24 GB · ' + fmtUsd(s.rtx4090.bestHourly * 730) + '/mo 24/7';
    }
    if (e4 && s.bestValueVram) {
      e4.textContent = '$' + s.bestValueVram.usdPerGbHr.toFixed(4);
      if (e4s) e4s.textContent = s.bestValueVram.name + ' (' + fmtHr(s.bestValueVram.bestHourly) + '/hr)';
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

    if (badge) badge.textContent = 'Showing ' + filtered.length + ' of ' + all.length;
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="dim">No GPUs match these filters. Try lowering minimum VRAM or clearing search.</td></tr>';
      return;
    }

    var rpLink = runpodUrl();
    var rpRel = rpLink.sponsored ? 'sponsored noopener noreferrer' : 'noopener noreferrer';
    var apiBill = Math.max(0, Number(state.apiBillMo) || 0);

    tbody.innerHTML = filtered.map(function (g) {
      var mo = calcMonthly(g);
      var diff = apiBill - mo;
      var deltaHtml = apiBill > 0
        ? (diff >= 0
            ? '<span class="delta-pill save">Save ' + esc(fmtUsd(diff)) + '/mo</span>'
            : '<span class="delta-pill more">+' + esc(fmtUsd(Math.abs(diff))) + ' vs API</span>')
        : '<span class="dim">—</span>';

      var vramCls = 'vram-pill' + (g.gpuClass === 'datacenter' ? ' dc' : '');
      var rpSecCls = g.runpodSecure != null && g.runpodSecure === g.bestHourly ? 'px-best' : '';
      var rpCommCls = g.runpodCommunity != null && g.runpodCommunity === g.bestHourly ? 'px-best' : '';
      var vastCls = g.vastMin != null && g.vastMin === g.bestHourly ? 'px-best' : '';
      var vastCell = g.vastMin != null
        ? '<span class="' + vastCls + '">' + esc(fmtHr(g.vastMin)) + '</span>' +
          (g.vastOffers ? '<span class="vast-sub">' + esc(g.vastOffers) + ' verified</span>' : '')
        : '<span class="dim">—</span>';

      var hasRunpod = g.runpodSecure != null || g.runpodCommunity != null;
      var actionBtn = hasRunpod
        ? '<a class="trade-btn" href="' + esc(rpLink.href) + '" target="_blank" rel="' + rpRel + '" data-track-gpu="' + esc(g.name) + '">RunPod →</a>'
        : '<a class="trade-btn" href="https://vast.ai/" target="_blank" rel="noopener noreferrer" data-track-gpu="' + esc(g.name) + '_vast">Vast.ai →</a>';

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
    var doUrl = urls.digitalocean_ref || '/ai-pricing/';
    var doExt = !!urls.digitalocean_ref;
    var rpRel = rp.sponsored ? ' rel="sponsored noopener noreferrer" target="_blank"' : ' target="_blank" rel="noopener noreferrer"';
    var doRel = doExt ? ' rel="sponsored noopener noreferrer" target="_blank"' : '';

    slot.hidden = false;
    slot.innerHTML =
      '<div class="offer-card" data-slot="gpu_pricing_bottom">' +
        '<div class="offer-body">' +
          '<span class="offer-tag">Pay-per-second cloud GPUs</span>' +
          '<h3 class="offer-title">Deploy DeepSeek, Qwen, or Llama on RunPod with zero idle burn</h3>' +
          '<p class="offer-desc">Spin up dedicated H100, A100, L40S, or RTX 4090 pods or autoscaling serverless GPU endpoints in seconds — or pair with a $200 DigitalOcean backend credit.</p>' +
        '</div>' +
        '<div class="offer-actions">' +
          '<a class="btn btn-ok offer-primary" href="' + esc(rp.href) + '"' + rpRel + '>Launch GPU on RunPod →</a>' +
          '<a class="btn btn-ghost offer-secondary" href="' + esc(doUrl) + '"' + doRel + '>Get $200 cloud credit →</a>' +
        '</div>' +
      '</div>';

    if (window.AF_OFFERS && window.AF_OFFERS.track) {
      window.AF_OFFERS.track('view', 'gpu_pricing_bottom', 'runpod_gpu_bench', { lang: 'en' });
      var p = slot.querySelector('.offer-primary');
      if (p) p.addEventListener('click', function () {
        window.AF_OFFERS.track('click', 'gpu_pricing_bottom', 'runpod_gpu_bench', { lang: 'en' });
      });
      var s = slot.querySelector('.offer-secondary');
      if (s) s.addEventListener('click', function () {
        window.AF_OFFERS.track('click', 'gpu_pricing_bottom', 'digitalocean_gpu_bench', { lang: 'en' });
      });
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
        var html = '<option value="">Pick live LLM API (100M tok/mo)…</option>';
        picked.forEach(function (m) {
          var mo100 = Math.round(75 * m.inPer1M + 25 * m.outPer1M);
          html += '<option value="' + esc(mo100) + '">' + esc(m.providerName + ' · ' + m.name + ' (~$' + mo100 + '/mo)') + '</option>';
        });
        sel.innerHTML = html;
      })
      .catch(function () {});
  }

  function load(forceFresh) {
    var tbody = $('gpuBody');
    var btn = $('btnRefresh');
    if (btn) { btn.disabled = true; btn.textContent = 'Refreshing…'; }
    if (!state.data && tbody) {
      tbody.innerHTML = '<tr><td colspan="9" class="dim">Loading live GPU prices from RunPod and Vast.ai…</td></tr>';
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
          tbody.innerHTML = '<tr><td colspan="9"><span class="bad-t">Failed to load live GPU pricing</span> <button type="button" class="btn btn-ghost" id="btnGpuRetry">Retry</button></td></tr>';
          var rb = $('btnGpuRetry');
          if (rb) rb.addEventListener('click', function () { load(true); });
        }
      })
      .finally(function () {
        if (btn) { btn.disabled = false; btn.textContent = 'Refresh'; }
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
        copyBtn.textContent = 'Copy link';
        copyBtn.addEventListener('click', function () {
          var shareUrl = buildShareUrl();
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(shareUrl).then(function () {
              copyBtn.textContent = 'Copied!';
              setTimeout(function () { copyBtn.textContent = 'Copy link'; }, 1600);
            }).catch(function () {});
          }
          if (window.AF_OFFERS && window.AF_OFFERS.track) {
            window.AF_OFFERS.track('click', 'gpu_share_link', pageSlug, { lang: 'en' });
          }
        });
        meta.appendChild(copyBtn);
      }
      if (meta && !meta.querySelector('.fund-tg-btn') && window.AF_OFFERS && window.AF_OFFERS.telegramChannel) {
        var ch = window.AF_OFFERS.telegramChannel('en');
        var tg = document.createElement('a');
        tg.className = 'btn btn-ghost fund-tg-btn';
        tg.href = ch.href;
        tg.target = '_blank';
        tg.rel = 'noopener noreferrer';
        tg.textContent = 'Telegram · Daily';
        tg.addEventListener('click', function () {
          if (window.AF_OFFERS && window.AF_OFFERS.track) {
            window.AF_OFFERS.track('click', 'gpu_tg', ch.id, { lang: 'en' });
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
        window.AF_OFFERS.track('click', 'gpu_row_click', a.getAttribute('data-track-gpu'), { lang: 'en' });
      });
    }
  }

  wireTheme();
  wireControls();
  renderOfferSlot();
  populateApiBenchmark();
  load(false);
})();
