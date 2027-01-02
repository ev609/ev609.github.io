/* AlfaFond — единый конфиг офферов и обезличенный трекинг конверсий (CTR).
 *
 * Как подключить партнёрскую или платёжную ссылку:
 * Достаточно прописать URL в PARTNER_URLS ниже — обновление сразу подхватят
 * все языковые версии (/check/, /check/rating/, будущие /funding/ и /ru/portfolio/).
 *
 * Пока URL пустой (''), работают честные продуктовые переходы (живой рейтинг,
 * инструкция, секция CLI-мониторинга), а показы и клики уже записываются в D1
 * (GET https://alfafond-check-feed.9690000.workers.dev/metrics), чтобы видеть реальный CTR.
 */
(function () {
  'use strict';

  var EVENTS_API = 'https://alfafond-check-feed.9690000.workers.dev/event';

  // Единая точка подстановки партнёрских/платёжных ссылок (1 строка → сразу на всём сайте)
  var PARTNER_URLS = {
    en_residential_proxy: 'https://www.webshare.io/?referral_code=plsn65p0fpie', // Webshare (EN/ZH/ES при score < 85)
    ru_ai_payment: '',        // Партнёрка оплаты ChatGPT / Claude / Cursor для RU при score >= 85
    en_monitor_saas: '',      // Подписка на 24/7 cron-мониторинг IP/прокси для EN/ZH/ES при score >= 85
    rating_featured: 'https://www.webshare.io/?referral_code=plsn65p0fpie',      // Webshare на странице рейтинга (EN/ZH/ES)
    // Партнёрские ссылки криптобирж (RevShare 30–60%) для скринера /funding/
    binance_ref: '',
    bybit_ref: '',
    bitget_ref: '',
    gate_ref: '',
    kucoin_ref: '',
    mexc_ref: '',
    hyperliquid_ref: '',
    lighter_ref: '',
    paradex_ref: '',
    dydx_ref: '',
    // Партнёрские ссылки для AI API бенчмарка (/ai-pricing/) и хостинга ботов (/funding/)
    openrouter_ref: '',
    cloud_gpu_ref: 'https://runpod.io?ref=fvqzdel6',
    vast_ref: 'https://cloud.vast.ai/?ref_id=962314',
    digitalocean_ref: 'https://m.do.co/c/aaa6b9cd2a8b',
    // Партнёрские ссылки для RU портфеля и акций MOEX (/ru/portfolio/, /ru/stocks/)
    tbank_broker_ref: '',
    finam_broker_ref: '',
    alfa_broker_ref: '',
    portfolio_sub_url: 'https://t.me/alfafond_ru',
    // Публичные Telegram-каналы с ежедневными авто-обзорами и Pro-бот Telegram Stars
    telegram_en_url: 'https://t.me/alfafond_markets',
    telegram_ru_url: 'https://t.me/alfafond_ru',
    tg_bot_url: 'https://t.me/alfafond_daily_bot',
    tg_pro_channel_url: 'https://t.me/+5kdhTWiZCSE1YjYy'
  };

  function proAlertsUrl(topic, lang) {
    var l = (lang || document.documentElement.lang || 'en').toLowerCase().slice(0, 2);
    if (['en', 'zh', 'es', 'ru'].indexOf(l) === -1) l = 'en';
    var t = String(topic || 'alerts').toLowerCase().replace(/[^a-z0-9]/g, '') || 'alerts';
    return (PARTNER_URLS.tg_bot_url || 'https://t.me/alfafond_daily_bot') + '?start=' + t + '_' + l;
  }

  function proChannelUrl() {
    return PARTNER_URLS.tg_pro_channel_url || '';
  }

  function telegramChannel(lang) {
    var l = (lang || document.documentElement.lang || 'en').toLowerCase().slice(0, 2);
    if (l === 'ru') {
      return { href: PARTNER_URLS.telegram_ru_url || 'https://t.me/alfafond_ru', handle: '@alfafond_ru', id: 'tg_alfafond_ru' };
    }
    return { href: PARTNER_URLS.telegram_en_url || 'https://t.me/alfafond_markets', handle: '@alfafond_markets', id: 'tg_alfafond_markets' };
  }

  function aiModelUrl(modelId) {
    if (PARTNER_URLS.openrouter_ref) {
      return { href: PARTNER_URLS.openrouter_ref, sponsored: true };
    }
    return { href: 'https://openrouter.ai/' + encodeURI(modelId || ''), sponsored: false };
  }

  function ruBrokerUrl(brokerId, ticker) {
    var key = String(brokerId || '').toLowerCase() + '_broker_ref';
    if (PARTNER_URLS[key]) {
      return { href: PARTNER_URLS[key], sponsored: true };
    }
    var t = encodeURIComponent(ticker || '');
    var fallback = {
      tbank: t ? 'https://www.tbank.ru/invest/stocks/' + t + '/' : 'https://www.tbank.ru/invest/',
      finam: t ? 'https://www.finam.ru/quote/moex/' + t.toLowerCase() + '/' : 'https://www.finam.ru/',
      alfa: 'https://alfabank.ru/make-money/investments/'
    };
    return { href: fallback[brokerId] || 'https://alfafond.com/ru/portfolio/', sponsored: false };
  }

  function exchangeTradeUrl(exchangeId, symbol, base) {
    var ex = String(exchangeId || '').toLowerCase();
    var partnerKey = ex + '_ref';
    if (PARTNER_URLS[partnerKey]) {
      return { href: PARTNER_URLS[partnerKey], sponsored: true };
    }
    var sym = encodeURIComponent(symbol || '');
    var b = encodeURIComponent(base || '');
    var fallback = {
      gate: 'https://www.gate.io/futures/USDT/' + sym,
      kucoin: 'https://www.kucoin.com/futures/trade/' + sym,
      mexc: 'https://futures.mexc.com/exchange/' + sym,
      hyperliquid: 'https://app.hyperliquid.xyz/trade/' + b,
      lighter: 'https://app.lighter.xyz/trade/' + b,
      paradex: 'https://app.paradex.trade/trade/' + sym,
      dydx: 'https://trade.dydx.exchange/trade/' + sym,
      bitget: 'https://www.bitget.com/futures/usdt/' + sym,
      binance: 'https://www.binance.com/en/futures/' + sym,
      bybit: 'https://www.bybit.com/trade/usdt/' + sym
    };
    return { href: fallback[ex] || 'https://alfafond.com/funding/', sponsored: false };
  }

  function getUtmSource() {
    try {
      var sp = new URLSearchParams(location.search);
      var fromUrl = (sp.get('utm_source') || '').trim().toLowerCase().slice(0, 32);
      if (fromUrl) {
        sessionStorage.setItem('af_utm_source', fromUrl);
        return fromUrl;
      }
      return sessionStorage.getItem('af_utm_source') || '';
    } catch (e) {
      return '';
    }
  }

  function scoreBandOf(score) {
    if (typeof score !== 'number' || isNaN(score)) return 'na';
    if (score >= 85) return 'high';
    if (score >= 70) return 'mid';
    return 'low';
  }

  function track(kind, slot, offerId, extra) {
    try {
      var host = location.hostname || '';
      if (!host || host === 'localhost' || host === '127.0.0.1' || location.protocol === 'file:') return;
      if (location.search && location.search.indexOf('headless=1') !== -1) return;

      var lang = ((extra && extra.lang) || document.documentElement.lang || 'ru').toLowerCase().slice(0, 2);
      if (['ru', 'en', 'zh', 'es'].indexOf(lang) === -1) lang = 'ru';

      var payload = JSON.stringify({
        kind: kind,
        slot: slot,
        offerId: offerId,
        lang: lang,
        page: location.pathname || '/',
        scoreBand: (extra && extra.scoreBand) || 'na',
        utmSource: getUtmSource()
      });

      fetch(EVENTS_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
        mode: 'cors'
      }).catch(function () {});
    } catch (e) { /* no-op */ }
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function ratingPath(lang) {
    if (lang === 'en') return '/check/en/rating/';
    if (lang === 'zh') return '/check/zh/rating/';
    if (lang === 'es') return '/check/es/rating/';
    return '/check/rating/';
  }

  function aiPricingPath(lang) {
    if (lang === 'zh') return '/ai-pricing/zh/';
    if (lang === 'es') return '/ai-pricing/es/';
    if (lang === 'ru') return '/ai-pricing/ru/';
    return '/ai-pricing/';
  }

  function gpuPricingPath(lang) {
    if (lang === 'zh') return '/gpu-pricing/zh/';
    if (lang === 'es') return '/gpu-pricing/es/';
    if (lang === 'ru') return '/gpu-pricing/ru/';
    return '/gpu-pricing/';
  }

  function guidePath(lang) {
    if (lang === 'en') return '/blog/why-chatgpt-and-claude-block-vpns/';
    if (lang === 'zh') return '/blog/zh-chatgpt-claude-vpn/';
    if (lang === 'es') return '/blog/es-por-que-chatgpt-y-claude-bloquean-vpn/';
    return '/blog/pochemu-chatgpt-i-claude-baniat-vpn/';
  }

  var COPY = {
    ru: {
      low: {
        tag: 'Следующий шаг',
        title: 'Сравните, какие типы адресов и провайдеров дают 95–100/100',
        desc: 'Посмотрите живой рейтинг по обезличенным проверкам пользователей и разберите, почему нейросети ограничивают текущее подключение.',
        ctaPrimary: 'Открыть рейтинг сетей →',
        ctaSecondary: 'Почему ИИ блокируют IP',
        offerId: 'ru_fix_rating'
      },
      high: {
        tag: 'Сеть готова к ИИ',
        title: 'Подключение чистое — нужна оплата ChatGPT / Claude или настройка для команды?',
        desc: 'С этой сетью нейросети не будут резать сессию. Можем помочь с командной инфраструктурой ИИ, ботами и автоматизацией под ключ.',
        ctaPrimaryPartner: 'Оплатить подписку ИИ →',
        ctaPrimaryFallback: 'Обсудить задачу / доступ →',
        ctaSecondary: 'Живой рейтинг сетей',
        offerIdPartner: 'ru_pay_partner',
        offerIdFallback: 'ru_pay_demand_test'
      }
    },
    en: {
      low: {
        tag: 'How to reach 95+/100',
        title: 'Switch from flagged datacenter/VPN IPs to a clean residential route',
        desc: 'See which network types and providers score 95–100/100 across 18 AI services in real browser tests.',
        ctaPrimaryPartner: 'Get a clean residential route →',
        ctaPrimaryFallback: 'See 95+ providers rating →',
        ctaSecondary: 'Why AI services block VPNs',
        offerIdPartner: 'en_proxy_partner',
        offerIdFallback: 'en_fix_rating'
      },
      high: {
        tag: 'Clean route · Ready for AI',
        title: 'Your connection is clean — now cut your AI API & GPU bill',
        desc: 'Compare live token prices across 450+ OpenAI, Claude, Gemini & DeepSeek models and check when self-hosting on cloud GPUs saves 50%+.',
        ctaPrimaryPartner: 'Enable 24/7 IP monitoring →',
        ctaPrimaryFallback: 'Compare AI API & GPU prices →',
        ctaSecondary: 'Live provider rating',
        offerIdPartner: 'en_monitor_partner',
        offerIdFallback: 'en_clean_to_ai_pricing'
      }
    },
    zh: {
      low: {
        tag: '提升至 95+/100',
        title: '从高风险机房/VPN IP 切换至纯净住宅线路',
        desc: '查看真实浏览器测试中 18 个 AI 服务稳定获得 95–100/100 的网络类型与运营商榜单。',
        ctaPrimaryPartner: '获取纯净住宅线路 →',
        ctaPrimaryFallback: '查看 95+ 运营商榜单 →',
        ctaSecondary: '为何 AI 会封禁 VPN',
        offerIdPartner: 'zh_proxy_partner',
        offerIdFallback: 'zh_fix_rating'
      },
      high: {
        tag: '网络已就绪 · 节省 AI 成本',
        title: '网络纯净可用 — 立即对比 450+ 模型 AI API 与云 GPU 实时价格',
        desc: '实时对比 OpenAI、Claude、DeepSeek 与 Gemini 百万 Token 价格与 Prompt 缓存折扣，快速算出月度最优方案。',
        ctaPrimaryPartner: '开启 24/7 IP 监控 →',
        ctaPrimaryFallback: '对比 AI API 实时价格 →',
        ctaSecondary: '实时运营商榜单',
        offerIdPartner: 'zh_monitor_partner',
        offerIdFallback: 'zh_clean_to_ai_pricing'
      }
    },
    es: {
      low: {
        tag: 'Cómo llegar a 95+/100',
        title: 'Cambia de una IP de centro de datos/VPN a una ruta residencial limpia',
        desc: 'Consulta qué tipos de red y proveedores logran 95–100/100 en los 18 servicios de IA según pruebas reales.',
        ctaPrimaryPartner: 'Conseguir ruta residencial →',
        ctaPrimaryFallback: 'Ver ranking de redes 95+ →',
        ctaSecondary: 'Por qué las IA bloquean VPN',
        offerIdPartner: 'es_proxy_partner',
        offerIdFallback: 'es_fix_rating'
      },
      high: {
        tag: 'Conexión lista · Ahorra en IA',
        title: 'Tu red está limpia — ahora optimiza tu gasto en APIs de IA y GPUs',
        desc: 'Compara precios en vivo por millón de tokens en 450+ modelos (OpenAI, Claude, DeepSeek, Gemini) y estima tu presupuesto mensual.',
        ctaPrimaryPartner: 'Activar monitoreo 24/7 →',
        ctaPrimaryFallback: 'Comparar precios de API IA →',
        ctaSecondary: 'Ranking en vivo',
        offerIdPartner: 'es_monitor_partner',
        offerIdFallback: 'es_clean_to_ai_pricing'
      }
    }
  };

  var viewedKeys = {};

  function buildCheckOffer(res, lang) {
    var l = COPY[lang] ? lang : 'en';
    var score = typeof res.score === 'number' ? res.score : 0;
    var isLow = score < 85;
    var band = scoreBandOf(score);
    var rUrl = ratingPath(l);
    var gUrl = guidePath(l);

    if (l === 'ru') {
      if (isLow) {
        var cLow = COPY.ru.low;
        return {
          slot: 'check_fix_ru',
          offerId: cLow.offerId,
          band: band,
          tag: cLow.tag,
          title: cLow.title,
          desc: cLow.desc,
          primary: { label: cLow.ctaPrimary, href: rUrl, external: false, sponsored: false },
          secondary: { label: cLow.ctaSecondary, href: gUrl, offerId: 'ru_fix_guide' }
        };
      }
      var cHigh = COPY.ru.high;
      var hasRuPay = !!PARTNER_URLS.ru_ai_payment;
      return {
        slot: 'check_pay_ru',
        offerId: hasRuPay ? cHigh.offerIdPartner : cHigh.offerIdFallback,
        band: band,
        tag: cHigh.tag,
        title: cHigh.title,
        desc: cHigh.desc,
        primary: hasRuPay
          ? { label: cHigh.ctaPrimaryPartner, href: PARTNER_URLS.ru_ai_payment, external: true, sponsored: true }
          : { label: cHigh.ctaPrimaryFallback, href: '/dev/ru/?utm_source=check_pay#hire', external: false, sponsored: false },
        secondary: { label: cHigh.ctaSecondary, href: rUrl, offerId: 'ru_high_rating' }
      };
    }

    // EN / ZH / ES
    var pack = COPY[l];
    if (isLow) {
      var hasProxy = !!PARTNER_URLS.en_residential_proxy;
      return {
        slot: 'check_fix',
        offerId: hasProxy ? pack.low.offerIdPartner : pack.low.offerIdFallback,
        band: band,
        tag: pack.low.tag,
        title: pack.low.title,
        desc: pack.low.desc,
        primary: hasProxy
          ? { label: pack.low.ctaPrimaryPartner, href: PARTNER_URLS.en_residential_proxy, external: true, sponsored: true }
          : { label: pack.low.ctaPrimaryFallback, href: rUrl + '?filter=residential', external: false, sponsored: false },
        secondary: { label: pack.low.ctaSecondary, href: gUrl, offerId: l + '_fix_guide' }
      };
    }

    var hasMon = !!PARTNER_URLS.en_monitor_saas;
    return {
      slot: 'check_monitor',
      offerId: hasMon ? pack.high.offerIdPartner : pack.high.offerIdFallback,
      band: band,
      tag: pack.high.tag,
      title: pack.high.title,
      desc: pack.high.desc,
      primary: hasMon
        ? { label: pack.high.ctaPrimaryPartner, href: PARTNER_URLS.en_monitor_saas, external: true, sponsored: true }
        : { label: pack.high.ctaPrimaryFallback, href: aiPricingPath(l) + '?utm_source=check_clean', external: false, sponsored: false },
      secondary: { label: pack.high.ctaSecondary, href: rUrl, offerId: l + '_high_rating' }
    };
  }

  function renderCheckOffer(container, res, lang) {
    if (!container || !res) return;
    var l = (lang || document.documentElement.lang || 'ru').toLowerCase().slice(0, 2);
    var cfg = buildCheckOffer(res, l);

    var relAttr = cfg.primary.sponsored
      ? ' rel="sponsored noopener noreferrer" target="_blank"'
      : cfg.primary.external
        ? ' rel="noopener noreferrer" target="_blank"'
        : '';

    container.hidden = false;
    container.innerHTML =
      '<div class="offer-card" data-slot="' + escHtml(cfg.slot) + '" data-offer="' + escHtml(cfg.offerId) + '">' +
        '<div class="offer-body">' +
          '<span class="offer-tag">' + escHtml(cfg.tag) + '</span>' +
          '<h3 class="offer-title">' + escHtml(cfg.title) + '</h3>' +
          '<p class="offer-desc">' + escHtml(cfg.desc) + '</p>' +
        '</div>' +
        '<div class="offer-actions">' +
          '<a class="btn btn-ok offer-primary" href="' + escHtml(cfg.primary.href) + '"' + relAttr + '>' + escHtml(cfg.primary.label) + '</a>' +
          '<a class="btn btn-ghost offer-secondary" href="' + escHtml(cfg.secondary.href) + '">' + escHtml(cfg.secondary.label) + '</a>' +
        '</div>' +
      '</div>';

    var viewKey = cfg.slot + ':' + cfg.offerId + ':' + cfg.band;
    if (!viewedKeys[viewKey]) {
      viewedKeys[viewKey] = true;
      track('view', cfg.slot, cfg.offerId, { lang: l, scoreBand: cfg.band });
    }

    var primaryBtn = container.querySelector('.offer-primary');
    if (primaryBtn) {
      primaryBtn.addEventListener('click', function () {
        track('click', cfg.slot, cfg.offerId, { lang: l, scoreBand: cfg.band });
      });
    }
    var secondaryBtn = container.querySelector('.offer-secondary');
    if (secondaryBtn) {
      secondaryBtn.addEventListener('click', function () {
        track('click', cfg.slot, cfg.secondary.offerId, { lang: l, scoreBand: cfg.band });
      });
    }
  }

  function wireFooterTelegram() {
    try {
      var nav = document.querySelector('.af-foot-nav');
      if (!nav) return;
      var l = (document.documentElement.lang || 'en').toLowerCase().slice(0, 2);
      if (['ru', 'en', 'zh', 'es'].indexOf(l) === -1) l = 'en';
      var ch = telegramChannel(l);
      var existing = nav.querySelector('a[href*="t.me/"]');
      var link = existing;
      if (!link) {
        link = document.createElement('a');
        link.href = ch.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Telegram';
        nav.appendChild(link);
      }
      link.addEventListener('click', function () {
        track('click', 'footer_telegram', ch.id, { lang: l });
      });
    } catch (e) { /* no-op */ }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireFooterTelegram);
  } else {
    wireFooterTelegram();
  }

  var STARS_COPY = {
    en: {
      tag: 'Telegram Stars · Live Alerts',
      titles: {
        funding: '15-min Funding & Arbitrage Alerts + CSV/JSON API',
        gpu: 'Cloud GPU Price Drop Alerts + CSV/JSON API',
        ai: 'LLM API Price Change Alerts + CSV/JSON API',
        polymarket: '15-min Polymarket Liquidity Rewards & DEX L2 Alerts',
        widgets: '15-min Funding, GPU & AI API Alerts + JSON API'
      },
      desc: 'Track custom APR, GPU $/hr & token price targets in @alfafond_daily_bot (1 alert free; 25 alerts + API for 350 Stars/mo) or join AlfaFond Pro Signals (250 Stars/mo).',
      btnBot: 'Open Alerts Bot →',
      btnVip: 'Pro Signals · ⭐250/mo',
      topBtn: 'Alerts'
    },
    zh: {
      tag: 'Telegram Stars · 实时提醒',
      titles: {
        funding: '每 15 分钟资金费率套利提醒 + CSV/JSON API',
        gpu: '云 GPU 降价实时提醒 + CSV/JSON API',
        ai: '大模型 API 调价提醒 + CSV/JSON API'
      },
      desc: '在 @alfafond_daily_bot 设定自定义年化、GPU 小时价或 Token 阈值（免费 1 个；350 Stars/月解锁 25 个提醒与 API），或加入 VIP 信号频道（250 Stars/月）。',
      btnBot: '开启提醒机器人 →',
      btnVip: 'Pro 频道 · ⭐250/月',
      topBtn: '实时提醒'
    },
    es: {
      tag: 'Telegram Stars · Alertas en vivo',
      titles: {
        funding: 'Alertas de Funding y Arbitraje cada 15 min + API',
        gpu: 'Alertas de bajada de GPU en la nube + API CSV/JSON',
        ai: 'Alertas de precios LLM API + Exportación CSV/JSON'
      },
      desc: 'Configura umbrales en @alfafond_daily_bot (1 alerta gratis; 25 alertas + API por 350 Stars/mes) o únete a AlfaFond Pro Signals (250 Stars/mes).',
      btnBot: 'Abrir bot de alertas →',
      btnVip: 'Pro Signals · ⭐250/mes',
      topBtn: 'Alertas'
    },
    ru: {
      tag: 'Telegram Stars · Живые алерты',
      titles: {
        funding: 'Алерты по фандингу и спредам каждые 15 мин + API',
        gpu: 'Алерты падения цен GPU + выгрузки CSV и JSON API',
        ai: 'Алерты цен LLM API + выгрузки CSV и JSON API',
        polymarket: 'Алерты Polymarket Rewards (USDC/день) и DEX L2-спредов'
      },
      desc: 'Задайте пороги в @alfafond_daily_bot (1 алерт бесплатно; 25 алертов + CSV и API за 350 Stars/мес) или подпишитесь на закрытый канал AlfaFond Pro Signals (250 Stars/мес).',
      btnBot: 'Открыть бот алертов →',
      btnVip: 'VIP-канал · ⭐250/мес',
      topBtn: 'Алерты'
    }
  };

  function starsCopy(lang) {
    var l = (lang || document.documentElement.lang || 'en').toLowerCase().slice(0, 2);
    return STARS_COPY[l] || STARS_COPY.en;
  }

  function appendStarsProCard(slotEl, topic, lang) {
    if (!slotEl || slotEl.querySelector('.offer-stars')) return;
    var l = (lang || document.documentElement.lang || 'en').toLowerCase().slice(0, 2);
    if (['en', 'zh', 'es', 'ru'].indexOf(l) === -1) l = 'en';
    var t = String(topic || 'funding').toLowerCase();
    var c = starsCopy(l);
    var botHref = proAlertsUrl(t, l);
    var vipHref = proChannelUrl();
    var title = (c.titles && c.titles[t]) || c.titles.funding;

    var existingCard = slotEl.querySelector('.offer-card');
    var grid = slotEl.querySelector('.offer-grid');
    if (!grid) {
      grid = document.createElement('div');
      grid.className = 'offer-grid';
      if (existingCard) {
        slotEl.innerHTML = '';
        grid.appendChild(existingCard);
      }
      slotEl.appendChild(grid);
    }

    var wrap = document.createElement('div');
    wrap.innerHTML =
      '<div class="offer-card offer-stars" data-slot="' + escHtml(t + '_stars_pro') + '">' +
        '<div class="offer-body">' +
          '<span class="offer-tag">' + escHtml(c.tag) + '</span>' +
          '<h3 class="offer-title">' + escHtml(title) + '</h3>' +
          '<p class="offer-desc">' + escHtml(c.desc) + '</p>' +
        '</div>' +
        '<div class="offer-actions">' +
          '<a class="btn btn-ok offer-stars-bot" href="' + escHtml(botHref) + '" target="_blank" rel="noopener noreferrer">' + escHtml(c.btnBot) + '</a>' +
          (vipHref
            ? '<a class="btn btn-ghost offer-stars-vip" href="' + escHtml(vipHref) + '" target="_blank" rel="noopener noreferrer">' + escHtml(c.btnVip) + '</a>'
            : '') +
        '</div>' +
      '</div>';

    var starsCard = wrap.firstElementChild;
    if (!starsCard) return;
    grid.appendChild(starsCard);

    track('view', t + '_stars_pro', 'tg_pro_bot_' + t, { lang: l });
    var bBtn = starsCard.querySelector('.offer-stars-bot');
    if (bBtn) {
      bBtn.addEventListener('click', function () {
        track('click', t + '_stars_pro', 'tg_pro_bot_' + t, { lang: l });
      });
    }
    var vBtn = starsCard.querySelector('.offer-stars-vip');
    if (vBtn) {
      vBtn.addEventListener('click', function () {
        track('click', t + '_stars_pro', 'tg_pro_channel_' + t, { lang: l });
      });
    }
  }

  window.AF_OFFERS = {
    PARTNER_URLS: PARTNER_URLS,
    track: track,
    scoreBandOf: scoreBandOf,
    ratingPath: ratingPath,
    aiPricingPath: aiPricingPath,
    gpuPricingPath: gpuPricingPath,
    exchangeTradeUrl: exchangeTradeUrl,
    aiModelUrl: aiModelUrl,
    ruBrokerUrl: ruBrokerUrl,
    telegramChannel: telegramChannel,
    proAlertsUrl: proAlertsUrl,
    proChannelUrl: proChannelUrl,
    starsCopy: starsCopy,
    appendStarsProCard: appendStarsProCard,
    renderCheckOffer: renderCheckOffer
  };
})();
