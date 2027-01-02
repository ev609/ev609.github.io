/* AlfaFond /fund — живой клиент облачного модельного виртуального фонда ($100,000 Paper Vault).
 * Источник данных: Cloudflare Worker https://alfafond-paper-fund.9690000.workers.dev/fund
 * (100% реальные публичные API криптобирж, полные комиссии 0.20% round-trip, Cron 15 мин).
 */
(function () {
  'use strict';

  var API_BASE = 'https://alfafond-paper-fund.9690000.workers.dev';
  var THEME_KEY = 'af_check_theme';
  var RAW_LANG = (document.documentElement.lang || 'en').toLowerCase();
  var LANG = RAW_LANG.indexOf('zh') === 0 ? 'zh'
    : RAW_LANG.indexOf('es') === 0 ? 'es'
    : RAW_LANG.indexOf('ru') === 0 ? 'ru' : 'en';

  var EX_NAMES = {
    binance: 'Binance', bybit: 'Bybit', bitget: 'Bitget', gate: 'Gate.io',
    kucoin: 'KuCoin', mexc: 'MEXC', hyperliquid: 'Hyperliquid', lighter: 'Lighter',
    paradex: 'Paradex', dydx: 'dYdX', spot: 'Spot', polymarket: 'Polymarket'
  };

  var I18N = {
    en: {
      liveStatus: function (ex, ticks) { return 'Live Cron 15m · ' + ex + ' ex · ' + ticks + ' ticks'; },
      updated: 'Last tick',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      screenerBtn: 'Funding Screener',
      screenerHref: '/funding/',
      csvBtn: 'Export CSV',
      errTitle: 'Failed to load live Paper Vault data',
      retry: 'Retry',
      themeLight: 'Switch to light theme',
      themeDark: 'Switch to dark theme',
      ccTitle: 'Cash & Carry',
      ccSub: 'Long Spot + Short Perp · $50K',
      arbTitle: 'Cross-Exchange Arbitrage',
      arbSub: 'Short High + Long Low · $50K',
      dexTitle: 'No-KYC DEX L2 Funding',
      dexSub: 'Lighter 0% ↔ HL / Paradex · $25K',
      polyTitle: 'Polymarket Liquidity MM',
      polySub: 'Polygon USDC · 0% Maker · $25K',
      serCore: 'Core ($100K)',
      serNokyc: 'No-KYC ($50K)',
      serCc: 'Cash & Carry ($50K)',
      serArb: 'Cross-Arb ($50K)',
      serDex: 'DEX L2 ($25K)',
      serPoly: 'Poly MM ($25K)',
      rDexTrade: '$5K / trade',
      rDexFee: '0.09% + live L2 slip',
      rDexFilt: 'Vol ≥ $500K · BE ≤ 48h',
      rPolyTrade: '$5K / market',
      rPolyFee: '0% maker fee',
      rPolyFilt: 'Pool ≥ $35/d · Mid 14–86¢',
      rPolyAdv: 'Adverse-fill model',
      rPolySl: 'SL −2.0%',
      mRewards: 'Rewards PnL',
      mAdverse: 'Adverse / Skew',
      mMakerFee: 'Maker fee (0%)',
      closedShort: 'closed',
      mNav: 'Strategy NAV',
      mFunding: 'Funding PnL',
      mBasis: 'Price / Basis PnL',
      mFees: 'Fees paid (0.2%)',
      mOpen: 'Active slots',
      mDd: 'Max drawdown',
      rTrade: '$10K / trade',
      rFee: '0.20% round-trip fee',
      rSl: 'SL −1.5%',
      rVolCc: 'Vol ≥ $5M · APR ≥ 27%',
      rVolArb: 'Vol ≥ $2M · Spread ≥ 88%',
      rConfirm: '2-scan anti-spike',
      chartSub: function (pts, start) { return pts + ' live snapshots since ' + start + ' UTC · mark-to-market after 0.20% exit fee'; },
      chartHoverHint: 'Hover or tap any point on the curve to inspect snapshot details',
      chartPt: function (dt, nav, ret, open, dd) { return dt + ' UTC · NAV ' + nav + ' (' + ret + ') · ' + open + ' open · DD ' + dd; },
      tabOpen: 'Open positions',
      tabWatch: 'Signal queue',
      tabClosed: 'Closed trades',
      tabEvents: 'Audit log',
      emptyOpen: 'No open positions yet — qualified pairs are currently completing the 2-scan anti-spike confirmation (15 min) before entry.',
      viewWatchBtn: 'View signal queue →',
      emptyWatch: 'No pairs currently pass the strict liquidity, basis & breakeven filters. Checked every 15 minutes.',
      emptyClosed: 'No closed trades yet. Positions remain open while funding covers round-trip fees.',
      emptyEvents: 'Audit events will appear here automatically on each open, funding payout, and close.',
      thAsset: 'Asset',
      thStrat: 'Strategy',
      thLegs: 'Execution legs',
      thNotional: 'Notional',
      thApr: 'Entry → Live APR',
      thFunding: 'Funding',
      thBasis: 'Basis PnL',
      thFees: 'Fees (in+out)',
      thNet: 'Net PnL',
      thHold: 'Held',
      thStatus: 'Confirm',
      thBe: 'Breakeven',
      thVol: '24h vol',
      thReason: 'Exit reason',
      thTime: 'Time UTC',
      thType: 'Event',
      thSummary: 'Details',
      thAmount: 'Impact',
      offerTag: 'Automated strategy engineering',
      offerTitle: 'Want to run this funding engine on your own exchange accounts?',
      offerDesc: 'We deploy production Cash & Carry and cross-exchange bots with maker execution, margin guards, and real-time Telegram reporting.',
      offerBtn: 'Discuss bot setup →',
      offerUrl: '/dev/?utm_source=paper_fund#hire',
      offerSecondary: 'Live Funding Screener →',
      offerSecondaryUrl: '/funding/',
      kpiSubDeployed: function (dep, init) { return 'Deployed ' + dep + ' of ' + init; },
      kpiSubSplit: function (f, p) { return 'Funding ' + f + ' · Basis ' + p; },
      kpiSubFees: function (r, u) { return 'Realized ' + r + ' · Open ' + u; },
      kpiSubRisk: function (wr, dd) { return 'Winrate ' + wr + ' · Max DD ' + dd; },
      payments: function (n) { return n + ' payouts'; }
    },
    zh: {
      liveStatus: function (ex, ticks) { return '每 15 分钟自动运行 · ' + ex + ' 家交易所 · ' + ticks + ' 次扫描'; },
      updated: '上次扫描',
      refresh: '刷新',
      refreshing: '刷新中…',
      screenerBtn: '资金费率筛选器',
      screenerHref: '/funding/zh/',
      csvBtn: '导出 CSV',
      errTitle: '无法加载模拟基金实时数据',
      retry: '重试',
      themeLight: '切换浅色主题',
      themeDark: '切换深色主题',
      ccTitle: '期现套利 Cash & Carry',
      ccSub: '现货做多 + 永续做空 · $50K',
      arbTitle: '跨交易所套利 Cross-Arb',
      arbSub: '做空高费率 + 做多低费率 · $50K',
      dexTitle: '免 KYC 链上 DEX L2 套利',
      dexSub: 'Lighter 0% ↔ HL / Paradex · $25K',
      polyTitle: 'Polymarket 流动性做市 MM',
      polySub: 'Polygon USDC · 0% 挂单 · $25K',
      serCore: '核心 ($100K)',
      serNokyc: '免KYC ($50K)',
      serCc: '期现 ($50K)',
      serArb: '跨所 ($50K)',
      serDex: 'DEX L2 ($25K)',
      serPoly: 'Poly MM ($25K)',
      rDexTrade: '单笔 $5K',
      rDexFee: '0.09% + 实时 L2 滑点',
      rDexFilt: '量 ≥ $500K · 回本 ≤ 48h',
      rPolyTrade: '单市场 $5K',
      rPolyFee: '0% 挂单费',
      rPolyFilt: '奖池 ≥ $35/日 · Mid 14–86¢',
      rPolyAdv: '逆向成交扣损模型',
      rPolySl: '止损 −2.0%',
      mRewards: '做市奖励 PnL',
      mAdverse: '逆向成交损耗',
      mMakerFee: '挂单手续费 (0%)',
      closedShort: '平仓',
      mNav: '策略净值 NAV',
      mFunding: '资金费率收益',
      mBasis: '基差盈亏',
      mFees: '已付手续费 (0.2%)',
      mOpen: '活跃仓位',
      mDd: '最大回撤',
      rTrade: '单笔 $10K',
      rFee: '双边 0.20% 手续费',
      rSl: '止损 −1.5%',
      rVolCc: '量 ≥ $5M · APR ≥ 27%',
      rVolArb: '量 ≥ $2M · 价差 ≥ 88%',
      rConfirm: '连续 2 次防插针确认',
      chartSub: function (pts, start) { return '自 ' + start + ' UTC 起共 ' + pts + ' 个实时快照 · 已计入 0.20% 平仓费用'; },
      chartHoverHint: '悬停或点击曲线上的节点查看当时净值与回撤',
      chartPt: function (dt, nav, ret, open, dd) { return dt + ' UTC · 净值 ' + nav + ' (' + ret + ') · 持仓 ' + open + ' · 回撤 ' + dd; },
      tabOpen: '当前持仓',
      tabWatch: '信号观察队列',
      tabClosed: '历史成交',
      tabEvents: '审计日志',
      emptyOpen: '暂无持仓 — 符合条件的交易对正在完成连续 2 次防插针确认（15 分钟）后自动开仓。',
      viewWatchBtn: '查看信号队列 →',
      emptyWatch: '当前暂无满足严格流动性、基差与回本周期条件的标的，每 15 分钟自动检测。',
      emptyClosed: '暂无已平仓交易。仓位将在资金费率持续覆盖手续费期间保持持有。',
      emptyEvents: '每次开仓、费率结算与平仓均会在此自动记录。',
      thAsset: '币种',
      thStrat: '策略',
      thLegs: '执行腿',
      thNotional: '名义本金',
      thApr: '开仓 → 当前 APR',
      thFunding: '费率收益',
      thBasis: '基差盈亏',
      thFees: '手续费 (开+平)',
      thNet: '净盈亏',
      thHold: '持仓时长',
      thStatus: '确认进度',
      thBe: '预计回本',
      thVol: '24h 成交额',
      thReason: '平仓原因',
      thTime: '时间 UTC',
      thType: '类型',
      thSummary: '明细',
      thAmount: '金额影响',
      offerTag: '量化系统定制',
      offerTitle: '希望在自己的交易所账户部署这套资金费率套利引擎？',
      offerDesc: '提供生产级期现套利与跨所套利机器人开发，支持挂单执行、保证金风控与 Telegram 实时播报。',
      offerBtn: '咨询量化开发 →',
      offerUrl: '/dev/?utm_source=paper_fund_zh#hire',
      offerSecondary: '实时费率筛选器 →',
      offerSecondaryUrl: '/funding/zh/',
      kpiSubDeployed: function (dep, init) { return '已投入 ' + dep + ' / ' + init; },
      kpiSubSplit: function (f, p) { return '费率 ' + f + ' · 基差 ' + p; },
      kpiSubFees: function (r, u) { return '已实现 ' + r + ' · 浮动 ' + u; },
      kpiSubRisk: function (wr, dd) { return '胜率 ' + wr + ' · 最大回撤 ' + dd; },
      payments: function (n) { return n + ' 次结算'; }
    },
    es: {
      liveStatus: function (ex, ticks) { return 'Cron 15m en vivo · ' + ex + ' ex · ' + ticks + ' ciclos'; },
      updated: 'Último ciclo',
      refresh: 'Actualizar',
      refreshing: 'Actualizando…',
      screenerBtn: 'Escáner Funding',
      screenerHref: '/funding/es/',
      csvBtn: 'Exportar CSV',
      errTitle: 'Error al cargar los datos del fondo simulado',
      retry: 'Reintentar',
      themeLight: 'Cambiar a tema claro',
      themeDark: 'Cambiar a tema oscuro',
      ccTitle: 'Cash & Carry',
      ccSub: 'Long Spot + Short Perp · $50K',
      arbTitle: 'Arbitraje entre Exchanges',
      arbSub: 'Short Alto + Long Bajo · $50K',
      dexTitle: 'DEX L2 Sin KYC (Lighter 0%)',
      dexSub: 'Lighter 0% ↔ HL / Paradex · $25K',
      polyTitle: 'Polymarket Liquidity MM',
      polySub: 'Polygon USDC · 0% Maker · $25K',
      serCore: 'Core ($100K)',
      serNokyc: 'Sin KYC ($50K)',
      serCc: 'Cash & Carry ($50K)',
      serArb: 'Cross-Arb ($50K)',
      serDex: 'DEX L2 ($25K)',
      serPoly: 'Poly MM ($25K)',
      rDexTrade: '$5K / operación',
      rDexFee: '0.09% + L2 slip real',
      rDexFilt: 'Vol ≥ $500K · BE ≤ 48h',
      rPolyTrade: '$5K / mercado',
      rPolyFee: '0% fee maker',
      rPolyFilt: 'Pool ≥ $35/d · Mid 14–86¢',
      rPolyAdv: 'Modelo adverse-fill',
      rPolySl: 'SL −2.0%',
      mRewards: 'Recompensas PnL',
      mAdverse: 'Adverse / Skew',
      mMakerFee: 'Fee maker (0%)',
      closedShort: 'cerr.',
      mNav: 'NAV Estrategia',
      mFunding: 'PnL Funding',
      mBasis: 'PnL Base precio',
      mFees: 'Comisiones (0.2%)',
      mOpen: 'Posiciones activas',
      mDd: 'Max Drawdown',
      rTrade: '$10K / operación',
      rFee: '0.20% fee ida/vuelta',
      rSl: 'SL −1.5%',
      rVolCc: 'Vol ≥ $5M · APR ≥ 27%',
      rVolArb: 'Vol ≥ $2M · Spread ≥ 88%',
      rConfirm: 'Confirmación 2 ciclos',
      chartSub: function (pts, start) { return pts + ' puntos en vivo desde ' + start + ' UTC · valoración neta tras 0.20% de comisiones'; },
      chartHoverHint: 'Pasa el cursor o toca la curva para ver el detalle de cada punto',
      chartPt: function (dt, nav, ret, open, dd) { return dt + ' UTC · NAV ' + nav + ' (' + ret + ') · ' + open + ' abiertas · DD ' + dd; },
      tabOpen: 'Posiciones abiertas',
      tabWatch: 'Cola de señales',
      tabClosed: 'Historial cerrado',
      tabEvents: 'Auditoría',
      emptyOpen: 'Aún sin posiciones abiertas — los candidatos válidos están completando la confirmación de 2 ciclos (15 min).',
      viewWatchBtn: 'Ver cola de señales →',
      emptyWatch: 'Ningún par supera ahora los filtros estrictos de liquidez, base y equilibrio. Revisión cada 15 min.',
      emptyClosed: 'Aún no hay operaciones cerradas.',
      emptyEvents: 'Cada apertura, pago de funding y cierre queda registrado aquí automáticamente.',
      thAsset: 'Activo',
      thStrat: 'Estrategia',
      thLegs: 'Patas',
      thNotional: 'Nominal',
      thApr: 'APR entrada → vivo',
      thFunding: 'Funding',
      thBasis: 'Base PnL',
      thFees: 'Fees (ent+sal)',
      thNet: 'PnL Neto',
      thHold: 'Tiempo',
      thStatus: 'Confirm.',
      thBe: 'Equilibrio',
      thVol: 'Vol. 24h',
      thReason: 'Motivo cierre',
      thTime: 'Hora UTC',
      thType: 'Evento',
      thSummary: 'Detalle',
      thAmount: 'Impacto',
      offerTag: 'Infraestructura de trading',
      offerTitle: '¿Quieres ejecutar este motor de funding en tus propias cuentas?',
      offerDesc: 'Implementamos bots Cash & Carry y cross-exchange con control de margen, ejecución API real y alertas en Telegram.',
      offerBtn: 'Hablar sobre un bot →',
      offerUrl: '/dev/?utm_source=paper_fund_es#hire',
      offerSecondary: 'Escáner Funding en vivo →',
      offerSecondaryUrl: '/funding/es/',
      kpiSubDeployed: function (dep, init) { return 'Desplegado ' + dep + ' de ' + init; },
      kpiSubSplit: function (f, p) { return 'Funding ' + f + ' · Base ' + p; },
      kpiSubFees: function (r, u) { return 'Realizado ' + r + ' · Abierto ' + u; },
      kpiSubRisk: function (wr, dd) { return 'Winrate ' + wr + ' · Max DD ' + dd; },
      payments: function (n) { return n + ' pagos'; }
    },
    ru: {
      liveStatus: function (ex, ticks) { return 'Облачный Cron 15м · ' + ex + ' бирж · ' + ticks + ' тиков'; },
      updated: 'Последний тик',
      refresh: 'Обновить',
      refreshing: 'Обновляем…',
      screenerBtn: 'Скринер фандинга',
      screenerHref: '/funding/ru/',
      csvBtn: 'Скачать CSV',
      errTitle: 'Не удалось загрузить данные модельного фонда',
      retry: 'Повторить',
      themeLight: 'Включить светлую тему',
      themeDark: 'Включить тёмную тему',
      ccTitle: 'Cash & Carry',
      ccSub: 'Спот Лонг + Перп Шорт · $50K',
      arbTitle: 'Кросс-биржевой арбитраж',
      arbSub: 'Шорт высокий + Лонг низкий · $50K',
      dexTitle: 'No-KYC DEX L2 Фандинг',
      dexSub: 'Lighter 0% ↔ HL / Paradex · $25K',
      polyTitle: 'Polymarket Liquidity MM',
      polySub: 'Polygon USDC · 0% мейкер · $25K',
      serCore: 'Core ($100K)',
      serNokyc: 'No-KYC ($50K)',
      serCc: 'Cash & Carry ($50K)',
      serArb: 'Кросс-арб ($50K)',
      serDex: 'DEX L2 ($25K)',
      serPoly: 'Poly MM ($25K)',
      rDexTrade: '$5K / сделка',
      rDexFee: '0.09% + живой L2 слип',
      rDexFilt: 'Объём ≥ $500K · BE ≤ 48ч',
      rPolyTrade: '$5K / рынок',
      rPolyFee: '0% комиссия мейкера',
      rPolyFilt: 'Пул ≥ $35/д · Mid 14–86¢',
      rPolyAdv: 'Учёт adverse-fill',
      rPolySl: 'Стоп −2.0%',
      mRewards: 'Награды LP PnL',
      mAdverse: 'Adverse / Пробой',
      mMakerFee: 'Комиссия мейкера (0%)',
      closedShort: 'закр.',
      mNav: 'NAV стратегии',
      mFunding: 'Фандинг PnL',
      mBasis: 'Базис цены PnL',
      mFees: 'Комиссии (0.2%)',
      mOpen: 'Открыто слотов',
      mDd: 'Макс. просадка',
      rTrade: '$10K / сделка',
      rFee: 'Комиссия 0.20% на круг',
      rSl: 'Стоп −1.5%',
      rVolCc: 'Объём ≥ $5M · APR ≥ 27%',
      rVolArb: 'Объём ≥ $2M · Спред ≥ 88%',
      rConfirm: 'Анти-спайк 2 скана',
      chartSub: function (pts, start) { return pts + ' живых снимков с ' + start + ' UTC · mark-to-market с учётом комиссии выхода 0.20%'; },
      chartHoverHint: 'Наведите или нажмите на точку кривой для деталей снимка',
      chartPt: function (dt, nav, ret, open, dd) { return dt + ' UTC · NAV ' + nav + ' (' + ret + ') · открыто ' + open + ' · DD ' + dd; },
      tabOpen: 'Открытые позиции',
      tabWatch: 'Очередь сигналов',
      tabClosed: 'История сделок',
      tabEvents: 'Журнал событий',
      emptyOpen: 'Открытых позиций пока нет — отобранные пары сейчас проходят 2-этапное анти-спайк подтверждение (15 мин) перед входом.',
      viewWatchBtn: 'Смотреть очередь сигналов →',
      emptyWatch: 'Сейчас ни одна пара не проходит строгий фильтр по объёму, базису и окупаемости. Проверка каждые 15 минут.',
      emptyClosed: 'Закрытых сделок пока нет — позиции удерживаются, пока фандинг окупает вход.',
      emptyEvents: 'Каждое открытие, реальная выплата фандинга и закрытие записываются сюда автоматически.',
      thAsset: 'Актив',
      thStrat: 'Стратегия',
      thLegs: 'Исполнение ног',
      thNotional: 'Номинал',
      thApr: 'APR вход → тек.',
      thFunding: 'Фандинг',
      thBasis: 'Базис PnL',
      thFees: 'Комиссии',
      thNet: 'Чистый PnL',
      thHold: 'В сделке',
      thStatus: 'Подтв.',
      thBe: 'Окупаем.',
      thVol: 'Объём 24ч',
      thReason: 'Причина выхода',
      thTime: 'Время UTC',
      thType: 'Событие',
      thSummary: 'Детали',
      thAmount: 'Сумма',
      offerTag: 'Автоматизация и запуск',
      offerTitle: 'Хотите запустить такой же движок на своих биржевых аккаунтах?',
      offerDesc: 'Внедряем торговые системы Cash & Carry и кросс-биржевого арбитража на реальных API бирж с риск-контролем и отчётами в Telegram.',
      offerBtn: 'Обсудить разработку →',
      offerUrl: '/dev/ru/?utm_source=paper_fund_ru#hire',
      offerSecondary: 'Живой скринер фандинга →',
      offerSecondaryUrl: '/funding/ru/',
      kpiSubDeployed: function (dep, init) { return 'В работе ' + dep + ' из ' + init; },
      kpiSubSplit: function (f, p) { return 'Фандинг ' + f + ' · Базис ' + p; },
      kpiSubFees: function (r, u) { return 'Реализ. ' + r + ' · Открыто ' + u; },
      kpiSubRisk: function (wr, dd) { return 'Winrate ' + wr + ' · Max DD ' + dd; },
      payments: function (n) { return n + ' выпл.'; }
    }
  };

  var T = I18N[LANG] || I18N.en;
  var state = { data: null, series: 'total', tab: 'open' };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function exName(id) { return EX_NAMES[id] || String(id || '').toUpperCase(); }
  function fmtUsd(v) {
    var n = Number(v || 0);
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtCompactUsd(v) {
    var n = Number(v || 0), a = Math.abs(n);
    if (a >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (a >= 1e3) return '$' + (n / 1e3).toFixed(0) + 'K';
    return '$' + n.toFixed(0);
  }
  function fmtSignedUsd(v) {
    var n = Number(v || 0);
    if (!Number.isFinite(n)) return '—';
    var sign = n > 0 ? '+' : (n < 0 ? '−' : '');
    return sign + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtSignedPct(v, d) {
    var n = Number(v || 0);
    if (!Number.isFinite(n)) return '—';
    var sign = n > 0 ? '+' : (n < 0 ? '−' : '');
    return sign + Math.abs(n).toFixed(d != null ? d : 2) + '%';
  }
  function fmtUtcShort(ms) {
    if (!ms) return '—';
    return new Date(Number(ms)).toISOString().slice(5, 16).replace('T', ' ');
  }
  function fmtUtcDate(ms) {
    if (!ms) return '—';
    return new Date(Number(ms)).toISOString().slice(0, 10);
  }
  function fmtDuration(fromMs, toMs) {
    var diff = Math.max(0, Math.floor(((toMs || Date.now()) - Number(fromMs || 0)) / 60000));
    if (diff < 60) return diff + 'm';
    var h = Math.floor(diff / 60), m = diff % 60;
    if (h < 48) return h + 'h ' + m + 'm';
    return Math.floor(h / 24) + 'd ' + (h % 24) + 'h';
  }
  function pnlCls(v) { return Number(v) > 0 ? 'ok-t' : (Number(v) < 0 ? 'bad-t' : 'dim'); }

  // Тема (синхронно с остальным сайтом)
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
    if (btn) btn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      applyTheme(next);
    });
  }

  function stratMeta(id) {
    if (id === 'cash_carry') return { cls: 'cc', tag: 'Cash & Carry', title: T.ccTitle, sub: T.ccSub, cap: 50000 };
    if (id === 'dex_l2_arb') return { cls: 'dex', tag: 'DEX L2', title: T.dexTitle, sub: T.dexSub, cap: 25000 };
    if (id === 'poly_mm') return { cls: 'poly', tag: 'Poly MM', title: T.polyTitle, sub: T.polySub, cap: 25000 };
    return { cls: 'arb', tag: 'Cross-Arb', title: T.arbTitle, sub: T.arbSub, cap: 50000 };
  }

  function estExitFeeForPos(p) {
    if (p.strategy_id === 'poly_mm') return 0;
    if (p.strategy_id === 'dex_l2_arb') return Number(p.entry_fee_usd || 0);
    return Number(p.notional_usd || 0) * 0.001;
  }

  function tradeLinkHtml(exId, symbol, base, text) {
    if (exId === 'spot') return '<span class="ex-badge">Spot</span>';
    if (exId === 'polymarket') {
      return '<a class="trade-btn" href="https://polymarket.com" target="_blank" rel="noopener noreferrer" data-track-slot="fund_leg" data-track-offer="polymarket">' + esc(text) + '</a>';
    }
    var info = (window.AF_OFFERS && window.AF_OFFERS.exchangeTradeUrl)
      ? window.AF_OFFERS.exchangeTradeUrl(exId, symbol, base)
      : { href: '#', sponsored: false };
    var rel = info.sponsored ? 'sponsored noopener noreferrer' : 'noopener noreferrer';
    return '<a class="trade-btn" href="' + esc(info.href) + '" target="_blank" rel="' + rel + '" data-track-slot="fund_leg" data-track-offer="' + esc(exId) + '">' + esc(text) + '</a>';
  }

  function renderSummary() {
    var d = state.data;
    if (!d || !d.summary) return;
    var s = d.summary;

    var pill = $('vaultLivePill');
    if (pill) pill.innerHTML = '<span class="dot"></span>' + esc(T.liveStatus(s.onlineExchanges || 0, s.tickCount || 0));

    var upd = $('vaultUpdated');
    if (upd) upd.textContent = T.updated + ' ' + fmtUtcShort(s.lastTickAt || d.ts) + ' UTC';

    var elNav = $('kpiNav'), elNavSub = $('kpiNavSub');
    if (elNav) {
      elNav.textContent = fmtUsd(s.navUsd);
      elNav.className = s.totalPnlUsd >= 0 ? 'ok' : 'bad-t';
    }
    if (elNavSub) {
      var nkPart = s.nokycInitialCapitalUsd
        ? (' · No-KYC ' + fmtUsd(s.nokycNavUsd) + ' (' + fmtSignedPct(s.nokycReturnPct, 2) + ')')
        : (' · ' + T.kpiSubDeployed(fmtCompactUsd(s.deployedUsd), fmtCompactUsd(s.initialCapitalUsd)));
      elNavSub.textContent = fmtSignedUsd(s.totalPnlUsd) + ' (' + fmtSignedPct(s.returnPct, 2) + ')' + nkPart;
    }

    var elPnl = $('kpiFunding'), elPnlSub = $('kpiFundingSub');
    if (elPnl) {
      elPnl.textContent = fmtSignedUsd(s.fundingPnlUsd);
      elPnl.className = pnlCls(s.fundingPnlUsd);
    }
    if (elPnlSub) elPnlSub.textContent = T.kpiSubSplit(fmtSignedUsd(s.fundingPnlUsd), fmtSignedUsd(s.pricePnlUsd));

    var elFees = $('kpiFees'), elFeesSub = $('kpiFeesSub');
    if (elFees) elFees.textContent = s.feesPaidUsd > 0 ? ('−' + fmtUsd(s.feesPaidUsd)) : '$0.00';
    if (elFeesSub) elFeesSub.textContent = T.kpiSubFees(fmtSignedUsd(s.realizedPnlUsd), fmtSignedUsd(s.unrealizedPnlUsd));

    var maxSlots = s.maxPositionsTotal || 10;
    var elPos = $('kpiPos'), elPosSub = $('kpiPosSub');
    if (elPos) elPos.textContent = String(s.openPositionsCount) + ' / ' + String(maxSlots) + ' · ' + String(s.tradesCount) + ' ' + T.closedShort;
    if (elPosSub) elPosSub.textContent = T.kpiSubRisk(s.winratePct != null ? (s.winratePct.toFixed(0) + '%') : '—', fmtSignedPct(s.maxDrawdownPct, 2));
  }

  function renderStrategies() {
    var box = $('stratGrid');
    if (!box || !state.data) return;
    var list = state.data.strategies || [];
    box.innerHTML = list.map(function (s) {
      var meta = stratMeta(s.id);
      var retCls = s.totalPnlUsd > 0 ? 'pos' : (s.totalPnlUsd < 0 ? 'neg' : '');
      var rules, lblFund = T.mFunding, lblBasis = T.mBasis, lblFees = T.mFees;
      if (s.id === 'cash_carry') {
        rules = [T.rTrade, T.rFee, T.rVolCc, T.rConfirm, T.rSl];
      } else if (s.id === 'cross_arb') {
        rules = [T.rTrade, T.rFee, T.rVolArb, T.rConfirm, T.rSl];
      } else if (s.id === 'dex_l2_arb') {
        rules = [T.rDexTrade, T.rDexFee, T.rDexFilt, T.rConfirm, T.rSl];
        lblFees = 'L2 Fees + Slip';
      } else {
        rules = [T.rPolyTrade, T.rPolyFee, T.rPolyFilt, T.rPolyAdv, T.rPolySl];
        lblFund = T.mRewards;
        lblBasis = T.mAdverse;
        lblFees = T.mMakerFee;
      }
      return '<article class="strat-card">' +
        '<div class="strat-head">' +
          '<div><div class="strat-kicker">' + esc(meta.sub) + '</div><h3 class="strat-title">' + esc(meta.title) + '</h3></div>' +
          '<span class="strat-ret ' + retCls + '">' + esc(fmtSignedPct(s.returnPct, 2)) + ' · ' + esc(fmtSignedUsd(s.totalPnlUsd)) + '</span>' +
        '</div>' +
        '<div class="strat-metrics">' +
          '<div class="strat-m"><span>' + esc(T.mNav) + '</span><b>' + esc(fmtUsd(s.navUsd)) + '</b></div>' +
          '<div class="strat-m"><span>' + esc(lblFund) + '</span><b class="' + pnlCls(s.fundingPnlUsd) + '">' + esc(fmtSignedUsd(s.fundingPnlUsd)) + '</b></div>' +
          '<div class="strat-m"><span>' + esc(lblBasis) + '</span><b class="' + pnlCls(s.pricePnlUsd) + '">' + esc(fmtSignedUsd(s.pricePnlUsd)) + '</b></div>' +
          '<div class="strat-m"><span>' + esc(lblFees) + '</span><b class="dim">' + (s.feesPaidUsd > 0 ? ('−' + esc(fmtUsd(s.feesPaidUsd))) : '$0.00') + '</b></div>' +
          '<div class="strat-m"><span>' + esc(T.mOpen) + '</span><b>' + esc(s.openCount + ' / ' + s.maxPositions) + '</b></div>' +
          '<div class="strat-m"><span>' + esc(T.mDd) + '</span><b class="' + (s.maxDrawdownPct < 0 ? 'bad-t' : 'dim') + '">' + esc(fmtSignedPct(s.maxDrawdownPct, 2)) + '</b></div>' +
        '</div>' +
        '<div class="strat-rules">' + rules.map(function (r) { return '<span class="rule-pill">' + esc(r) + '</span>'; }).join('') + '</div>' +
      '</article>';
    }).join('');
  }

  function renderChart() {
    var box = $('navSvgBox');
    var sub = $('navChartSub');
    var tip = $('navTooltip');
    if (!box || !state.data) return;

    var raw = (state.data.navHistory && state.data.navHistory[state.series]) || [];
    var baseCap = state.series === 'total' ? 100000
      : (state.series === 'dex_l2_arb' || state.series === 'poly_mm') ? 25000 : 50000;
    var startTs = (state.series === 'nokyc_total' || state.series === 'dex_l2_arb' || state.series === 'poly_mm')
      ? (state.data.summary.nokycStartedAt || state.data.summary.startedAt)
      : state.data.summary.startedAt;
    var pts = raw.length ? raw : [{ ts: startTs, nav: baseCap, ret: 0, open: 0, dd: 0 }];
    if (pts.length === 1) {
      pts = [pts[0], { ts: state.data.ts, nav: pts[0].nav, ret: pts[0].ret, open: pts[0].open, dd: pts[0].dd }];
    }

    if (sub) sub.textContent = T.chartSub(raw.length || 1, fmtUtcDate(startTs));

    var W = 900, H = 210, padL = 72, padR = 16, padT = 18, padB = 28;
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var vals = pts.map(function (p) { return Number(p.nav); }).concat([baseCap]);
    var minV = Math.min.apply(null, vals), maxV = Math.max.apply(null, vals);
    var span = Math.max(maxV - minV, baseCap * 0.004);
    minV -= span * 0.18;
    maxV += span * 0.18;

    function xAt(i) { return padL + (pts.length > 1 ? (i / (pts.length - 1)) * plotW : plotW / 2); }
    function yAt(v) { return padT + ((maxV - v) / (maxV - minV)) * plotH; }

    var last = pts[pts.length - 1];
    var isPos = Number(last.nav) >= baseCap;
    var stroke = isPos ? '#4ae39e' : '#f87171';
    var gradId = 'navGrad_' + state.series;

    var poly = pts.map(function (p, i) { return xAt(i).toFixed(1) + ',' + yAt(p.nav).toFixed(1); }).join(' ');
    var area = 'M ' + xAt(0).toFixed(1) + ' ' + (padT + plotH).toFixed(1) +
      ' L ' + pts.map(function (p, i) { return xAt(i).toFixed(1) + ' ' + yAt(p.nav).toFixed(1); }).join(' L ') +
      ' L ' + xAt(pts.length - 1).toFixed(1) + ' ' + (padT + plotH).toFixed(1) + ' Z';

    var baseY = yAt(baseCap).toFixed(1);
    var ticksY = [maxV, (maxV + minV) / 2, minV];

    var gridSvg = ticksY.map(function (tv) {
      var y = yAt(tv).toFixed(1);
      return '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="currentColor" stroke-opacity=".08" />' +
        '<text x="' + (padL - 8) + '" y="' + (Number(y) + 4) + '" text-anchor="end" fill="currentColor" fill-opacity=".48" font-size="11" font-family="IBM Plex Mono, monospace">$' + Math.round(tv).toLocaleString('en-US') + '</text>';
    }).join('');

    var dotsSvg = pts.map(function (p, i) {
      var showDot = pts.length <= 48 || i === 0 || i === pts.length - 1 || i % Math.ceil(pts.length / 24) === 0;
      if (!showDot) return '';
      return '<circle class="nav-pt" data-idx="' + i + '" cx="' + xAt(i).toFixed(1) + '" cy="' + yAt(p.nav).toFixed(1) + '" r="' + (i === pts.length - 1 ? 4.5 : 3) + '" fill="' + stroke + '" fill-opacity="' + (i === pts.length - 1 ? '1' : '.65') + '" style="cursor:pointer" />';
    }).join('');

    box.innerHTML =
      '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="NAV equity curve">' +
        '<defs><linearGradient id="' + gradId + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + stroke + '" stop-opacity=".24"/>' +
          '<stop offset="100%" stop-color="' + stroke + '" stop-opacity="0"/>' +
        '</linearGradient></defs>' +
        gridSvg +
        '<line x1="' + padL + '" y1="' + baseY + '" x2="' + (W - padR) + '" y2="' + baseY + '" stroke="currentColor" stroke-opacity=".22" stroke-dasharray="4 4"/>' +
        '<path d="' + area + '" fill="url(#' + gradId + ')"/>' +
        '<polyline fill="none" stroke="' + stroke + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="' + poly + '"/>' +
        dotsSvg +
        '<text x="' + padL + '" y="' + (H - 6) + '" fill="currentColor" fill-opacity=".48" font-size="11" font-family="IBM Plex Mono, monospace">' + esc(fmtUtcShort(pts[0].ts)) + '</text>' +
        '<text x="' + (W - padR) + '" y="' + (H - 6) + '" text-anchor="end" fill="currentColor" fill-opacity=".48" font-size="11" font-family="IBM Plex Mono, monospace">' + esc(fmtUtcShort(last.ts)) + ' UTC</text>' +
      '</svg>';

    if (tip) {
      tip.innerHTML = '<span>' + esc(T.chartPt(fmtUtcShort(last.ts), fmtUsd(last.nav), fmtSignedPct(last.ret, 2), last.open, fmtSignedPct(last.dd, 2))) + '</span><span class="dim">' + esc(T.chartHoverHint) + '</span>';
    }
    box.querySelectorAll('.nav-pt').forEach(function (c) {
      var show = function () {
        var p = pts[Number(c.getAttribute('data-idx'))];
        if (p && tip) tip.innerHTML = '<span>' + esc(T.chartPt(fmtUtcShort(p.ts), fmtUsd(p.nav), fmtSignedPct(p.ret, 2), p.open, fmtSignedPct(p.dd, 2))) + '</span>';
      };
      c.addEventListener('mouseenter', show);
      c.addEventListener('click', show);
    });
  }

  function renderTabsLabels() {
    if (!state.data) return;
    var map = {
      open: T.tabOpen + ' (' + (state.data.openPositions || []).length + ')',
      watch: T.tabWatch + ' (' + (state.data.watchlist || []).length + ')',
      closed: T.tabClosed + ' (' + (state.data.closedPositions || []).length + ')',
      events: T.tabEvents + ' (' + (state.data.events || []).length + ')'
    };
    document.querySelectorAll('[data-vtab]').forEach(function (b) {
      var k = b.getAttribute('data-vtab');
      if (map[k]) b.textContent = map[k];
      var on = k === state.tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function renderTable() {
    renderTabsLabels();
    var thead = $('vaultHead'), tbody = $('vaultBody');
    if (!thead || !tbody || !state.data) return;

    if (state.tab === 'open') {
      var rows = state.data.openPositions || [];
      thead.innerHTML = '<tr><th>' + esc(T.thAsset) + '</th><th>' + esc(T.thStrat) + '</th><th>' + esc(T.thLegs) + '</th><th class="num">' + esc(T.thNotional) + '</th><th class="num">' + esc(T.thApr) + '</th><th class="num">' + esc(T.thFunding) + '</th><th class="num">' + esc(T.thBasis) + '</th><th class="num">' + esc(T.thFees) + '</th><th class="num">' + esc(T.thNet) + '</th><th class="num">' + esc(T.thHold) + '</th></tr>';
      if (!rows.length) {
        var wLen = (state.data.watchlist || []).length;
        tbody.innerHTML = '<tr><td colspan="10"><div class="vault-empty"><p>' + esc(T.emptyOpen) + '</p>' +
          (wLen ? '<button type="button" class="btn btn-ghost" id="btnJumpWatch" style="height:32px;padding:0 12px;font-size:.78rem">' + esc(T.viewWatchBtn) + ' (' + wLen + ')</button>' : '') +
          '</div></td></tr>';
        var jb = $('btnJumpWatch');
        if (jb) jb.addEventListener('click', function () { state.tab = 'watch'; renderTable(); });
        return;
      }
      tbody.innerHTML = rows.map(function (p) {
        var sm = stratMeta(p.strategy_id);
        var estExit = estExitFeeForPos(p);
        var feesTot = Number(p.entry_fee_usd || 0) + estExit;
        var legsHtml = p.strategy_id === 'poly_mm'
          ? ('<div class="arb-legs">' + tradeLinkHtml('polymarket', p.short_symbol, p.base, 'MM: ' + (Number(p.short_cur_price || 0) * 100).toFixed(1) + '¢') + '<span class="ex-badge">' + esc(String(p.long_exchange || 'poly')) + '</span></div>')
          : ('<div class="arb-legs">' +
              tradeLinkHtml(p.short_exchange, p.short_symbol, p.base, 'S: ' + exName(p.short_exchange)) +
              tradeLinkHtml(p.long_exchange, p.long_symbol, p.base, 'L: ' + exName(p.long_exchange)) +
            '</div>');
        return '<tr>' +
          '<td><div class="asset-cell"><span class="asset-base">' + esc(p.base) + '</span><span class="asset-sub">' + esc(T.payments(p.funding_payments_count || 0)) + '</span></div></td>' +
          '<td><span class="strat-tag ' + sm.cls + '">' + esc(sm.tag) + '</span></td>' +
          '<td>' + legsHtml + '</td>' +
          '<td class="num mono-xs">' + esc(fmtCompactUsd(p.notional_usd)) + '</td>' +
          '<td class="num mono-xs"><span class="dim">+' + Number(p.entry_apr).toFixed(0) + '%</span> → <b class="' + (Number(p.cur_apr) >= 0 ? 'ok-t' : 'bad-t') + '">' + (Number(p.cur_apr) >= 0 ? '+' : '') + Number(p.cur_apr).toFixed(0) + '%</b></td>' +
          '<td class="num mono-xs ' + pnlCls(p.funding_pnl_usd) + '">' + esc(fmtSignedUsd(p.funding_pnl_usd)) + '</td>' +
          '<td class="num mono-xs ' + pnlCls(p.price_pnl_usd) + '">' + esc(fmtSignedUsd(p.price_pnl_usd)) + '</td>' +
          '<td class="num mono-xs dim">' + (feesTot > 0 ? ('−' + esc(fmtUsd(feesTot))) : '$0.00') + '</td>' +
          '<td class="num mono-xs ' + pnlCls(p.net_pnl_usd) + '"><b>' + esc(fmtSignedUsd(p.net_pnl_usd)) + '</b></td>' +
          '<td class="num mono-xs dim">' + esc(fmtDuration(p.opened_at)) + '</td>' +
        '</tr>';
      }).join('');
      return;
    }

    if (state.tab === 'watch') {
      var wl = state.data.watchlist || [];
      thead.innerHTML = '<tr><th>' + esc(T.thAsset) + '</th><th>' + esc(T.thStrat) + '</th><th>' + esc(T.thLegs) + '</th><th class="num">APR</th><th class="num">8h %</th><th class="num">Basis</th><th class="num">' + esc(T.thBe) + '</th><th class="num">' + esc(T.thVol) + '</th><th class="num">' + esc(T.thStatus) + '</th></tr>';
      if (!wl.length) {
        tbody.innerHTML = '<tr><td colspan="9" class="dim">' + esc(T.emptyWatch) + '</td></tr>';
        return;
      }
      tbody.innerHTML = wl.map(function (w) {
        var sm = stratMeta(w.strategyId);
        var legs = w.strategyId === 'cash_carry'
          ? ('Spot + Short ' + exName(w.shortExchange))
          : w.strategyId === 'poly_mm'
            ? ('Polymarket · pool $' + Math.round(Number(w.dailyPool || 0)) + '/d')
            : ('S: ' + exName(w.shortExchange) + ' / L: ' + exName(w.longExchange));
        return '<tr>' +
          '<td><span class="asset-base">' + esc(w.base) + '</span></td>' +
          '<td><span class="strat-tag ' + sm.cls + '">' + esc(sm.tag) + '</span></td>' +
          '<td class="mono-xs">' + esc(legs) + '</td>' +
          '<td class="num"><span class="apr-big pos">+' + Number(w.apr || 0).toFixed(Number(w.apr) >= 100 ? 0 : 1) + '%</span></td>' +
          '<td class="num mono-xs ok-t">+' + Number(w.rate8hPct || 0).toFixed(3) + '%</td>' +
          '<td class="num mono-xs ' + (Number(w.basisPct) < -0.2 ? 'bad-t' : 'dim') + '">' + (w.strategyId === 'poly_mm' ? (Number(w.basisPct || 0).toFixed(1) + '¢') : esc(fmtSignedPct(w.basisPct, 2))) + '</td>' +
          '<td class="num mono-xs dim">' + (w.breakevenHours != null ? (Number(w.breakevenHours).toFixed(1) + 'h') : '—') + '</td>' +
          '<td class="num mono-xs dim">' + esc(fmtCompactUsd(w.volume24h)) + '</td>' +
          '<td class="num"><span class="streak-pill">' + esc(w.count + '/' + w.required) + '</span></td>' +
        '</tr>';
      }).join('');
      return;
    }

    if (state.tab === 'closed') {
      var cl = state.data.closedPositions || [];
      thead.innerHTML = '<tr><th>' + esc(T.thAsset) + '</th><th>' + esc(T.thStrat) + '</th><th>' + esc(T.thLegs) + '</th><th class="num">' + esc(T.thFunding) + '</th><th class="num">' + esc(T.thBasis) + '</th><th class="num">' + esc(T.thFees) + '</th><th class="num">' + esc(T.thNet) + '</th><th class="num">' + esc(T.thHold) + '</th><th>' + esc(T.thReason) + '</th></tr>';
      if (!cl.length) {
        tbody.innerHTML = '<tr><td colspan="9" class="dim">' + esc(T.emptyClosed) + '</td></tr>';
        return;
      }
      tbody.innerHTML = cl.map(function (p) {
        var sm = stratMeta(p.strategy_id);
        var feesTot = Number(p.entry_fee_usd || 0) + Number(p.exit_fee_usd || 0);
        return '<tr>' +
          '<td><div class="asset-cell"><span class="asset-base">' + esc(p.base) + '</span><span class="asset-sub">' + esc(fmtUtcShort(p.closed_at)) + '</span></div></td>' +
          '<td><span class="strat-tag ' + sm.cls + '">' + esc(sm.tag) + '</span></td>' +
          '<td class="mono-xs">' + (p.strategy_id === 'poly_mm' ? ('Polymarket · ' + esc(p.long_exchange)) : ('S: ' + esc(exName(p.short_exchange)) + ' / L: ' + esc(exName(p.long_exchange)))) + '</td>' +
          '<td class="num mono-xs ' + pnlCls(p.funding_pnl_usd) + '">' + esc(fmtSignedUsd(p.funding_pnl_usd)) + '</td>' +
          '<td class="num mono-xs ' + pnlCls(p.price_pnl_usd) + '">' + esc(fmtSignedUsd(p.price_pnl_usd)) + '</td>' +
          '<td class="num mono-xs dim">' + (feesTot > 0 ? ('−' + esc(fmtUsd(feesTot))) : '$0.00') + '</td>' +
          '<td class="num mono-xs ' + pnlCls(p.net_pnl_usd) + '"><b>' + esc(fmtSignedUsd(p.net_pnl_usd)) + '</b></td>' +
          '<td class="num mono-xs dim">' + esc(fmtDuration(p.opened_at, p.closed_at)) + '</td>' +
          '<td class="mono-xs dim">' + esc(p.close_reason || '—') + '</td>' +
        '</tr>';
      }).join('');
      return;
    }

    var evs = state.data.events || [];
    thead.innerHTML = '<tr><th>' + esc(T.thTime) + '</th><th>' + esc(T.thType) + '</th><th>' + esc(T.thStrat) + '</th><th>' + esc(T.thAsset) + '</th><th>' + esc(T.thSummary) + '</th><th class="num">' + esc(T.thAmount) + '</th></tr>';
    if (!evs.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="dim">' + esc(T.emptyEvents) + '</td></tr>';
      return;
    }
    tbody.innerHTML = evs.map(function (e) {
      var sm = stratMeta(e.strategyId);
      return '<tr>' +
        '<td class="mono-xs dim">' + esc(fmtUtcShort(e.ts)) + '</td>' +
        '<td><span class="evt-badge ' + esc(e.type) + '">' + esc(e.type) + '</span></td>' +
        '<td><span class="strat-tag ' + sm.cls + '">' + esc(sm.tag) + '</span></td>' +
        '<td><span class="asset-base">' + esc(e.base) + '</span></td>' +
        '<td class="mono-xs">' + esc(e.summary) + '</td>' +
        '<td class="num mono-xs ' + pnlCls(e.amountUsd) + '">' + esc(fmtSignedUsd(e.amountUsd)) + '</td>' +
      '</tr>';
    }).join('');
  }

  function renderOfferSlot() {
    var slot = $('vaultOfferSlot');
    if (!slot) return;
    slot.hidden = false;
    slot.innerHTML =
      '<div class="offer-card" data-slot="fund_bottom">' +
        '<div class="offer-body">' +
          '<span class="offer-tag">' + esc(T.offerTag) + '</span>' +
          '<h3 class="offer-title">' + esc(T.offerTitle) + '</h3>' +
          '<p class="offer-desc">' + esc(T.offerDesc) + '</p>' +
        '</div>' +
        '<div class="offer-actions">' +
          '<a class="btn btn-ok offer-primary" href="' + esc(T.offerUrl) + '">' + esc(T.offerBtn) + '</a>' +
          '<a class="btn btn-ghost offer-secondary" href="' + esc(T.offerSecondaryUrl) + '">' + esc(T.offerSecondary) + '</a>' +
        '</div>' +
      '</div>';

    if (window.AF_OFFERS && window.AF_OFFERS.track) {
      window.AF_OFFERS.track('view', 'fund_bottom', 'fund_bot_' + LANG, { lang: LANG });
      var p = slot.querySelector('.offer-primary');
      if (p) p.addEventListener('click', function () { window.AF_OFFERS.track('click', 'fund_bottom', 'fund_bot_' + LANG, { lang: LANG }); });
      var s = slot.querySelector('.offer-secondary');
      if (s) s.addEventListener('click', function () { window.AF_OFFERS.track('click', 'fund_bottom', 'fund_to_screener_' + LANG, { lang: LANG }); });
    }
    if (window.AF_OFFERS && window.AF_OFFERS.appendStarsProCard) {
      window.AF_OFFERS.appendStarsProCard(slot, 'funding', LANG);
    }
  }

  function load() {
    var btn = $('btnRefresh');
    if (btn) { btn.disabled = true; btn.textContent = T.refreshing; }
    fetch(API_BASE + '/fund', { mode: 'cors', cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        if (!data || !data.ok) throw new Error('bad_payload');
        var firstLoad = !state.data;
        state.data = data;
        // Если на самом первом открытии ещё нет открытых позиций, но есть живая очередь сигналов — остаёмся на вкладке open с кнопкой перехода, либо сразу всё рендерим
        if (firstLoad && !(data.openPositions || []).length && (data.watchlist || []).length) {
          state.tab = 'watch';
        }
        renderSummary();
        renderStrategies();
        renderChart();
        renderTable();
      })
      .catch(function () {
        var tbody = $('vaultBody');
        if (tbody) {
          tbody.innerHTML = '<tr><td colspan="10"><div class="vault-empty"><span class="bad-t">' + esc(T.errTitle) + '</span><button type="button" class="btn btn-ghost" id="btnVaultRetry" style="height:32px;padding:0 12px;font-size:.78rem">' + esc(T.retry) + '</button></div></td></tr>';
          var rb = $('btnVaultRetry');
          if (rb) rb.addEventListener('click', load);
        }
      })
      .finally(function () {
        if (btn) { btn.disabled = false; btn.textContent = T.refresh; }
      });
  }

  function wireControls() {
    // Динамически расширяем переключатель графика NAV до всех 6 серий (Core + No-KYC)
    var seriesSeg = document.querySelector('.nav-chart-head .fund-mode-seg');
    if (seriesSeg) {
      var seriesList = [
        { id: 'total', label: T.serCore },
        { id: 'nokyc_total', label: T.serNokyc },
        { id: 'cash_carry', label: T.serCc },
        { id: 'cross_arb', label: T.serArb },
        { id: 'dex_l2_arb', label: T.serDex },
        { id: 'poly_mm', label: T.serPoly }
      ];
      seriesSeg.innerHTML = seriesList.map(function (s, i) {
        return '<button type="button"' + (i === 0 ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + ' data-series="' + s.id + '">' + esc(s.label) + '</button>';
      }).join('');
    }
    document.querySelectorAll('[data-series]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.series = btn.getAttribute('data-series') || 'total';
        document.querySelectorAll('[data-series]').forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('on', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        renderChart();
      });
    });

    document.querySelectorAll('[data-vtab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.tab = btn.getAttribute('data-vtab') || 'open';
        renderTable();
      });
    });

    var btnRef = $('btnRefresh');
    if (btnRef) {
      btnRef.addEventListener('click', load);
      var meta = btnRef.parentElement;
      if (meta && !meta.querySelector('.fund-alert-btn') && window.AF_OFFERS && window.AF_OFFERS.proAlertsUrl) {
        var al = document.createElement('a');
        var sc = window.AF_OFFERS.starsCopy ? window.AF_OFFERS.starsCopy(LANG) : { topBtn: 'Alerts' };
        al.className = 'btn btn-ghost fund-alert-btn';
        al.href = window.AF_OFFERS.proAlertsUrl('fund', LANG);
        al.target = '_blank';
        al.rel = 'noopener noreferrer';
        al.textContent = '★ ' + sc.topBtn;
        meta.appendChild(al);
      }
    }

    var csv = $('btnExportCsv');
    if (csv) csv.href = API_BASE + '/fund/csv?scope=all';

    var tbody = $('vaultBody');
    if (tbody) {
      tbody.addEventListener('click', function (ev) {
        var a = ev.target && ev.target.closest ? ev.target.closest('a[data-track-slot]') : null;
        if (!a || !window.AF_OFFERS || !window.AF_OFFERS.track) return;
        window.AF_OFFERS.track('click', a.getAttribute('data-track-slot'), a.getAttribute('data-track-offer'), { lang: LANG });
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
  load();

  setInterval(function () {
    if (document.visibilityState === 'visible') load();
  }, 60000);
})();
