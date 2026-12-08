import {
  ACHIEVEMENTS,
  CARRIER_CONTRACTS,
  CEO_DILEMMAS,
  COMPANY_LEVEL_THRESHOLDS,
  CUSTOMER_NAMES,
  INITIAL_COMPETITORS,
  INTERNATIONAL_MARKETS,
  MARKET_CITIES,
  MARKET_EVENTS,
  PRODUCTS,
  STAFF_ROLES,
  STORE_TIERS,
  SUPPLIER_LOGISTICS_TIERS,
  WAREHOUSE_TIERS,
  WAREHOUSE_UPGRADES,
} from '../data/gameData';
import {
  AchievementDef,
  ActiveCampaign,
  CarrierContractDef,
  CashTransaction,
  CustomerOrder,
  CustomerReview,
  DailyFinancialRecord,
  GameState,
  IncomingShipment,
  InventoryItem,
  NotificationToast,
  PayrollBreakdownItem,
  PayrollRecord,
  ProductCategory,
  ProductDef,
  SupplierLogisticsTier,
  TodayProgress,
  WorkSchedule,
} from '../types/game';
import { formatClockTime, formatCurrency, getCalendarDate } from '../utils/format';

export const SAVE_STORAGE_KEY = 'mercato_ecommerce_sim_v1';
export const SAVE_SLOTS_STORAGE_KEY = 'mercato_ecommerce_save_slots_v1';
export const CORPORATE_TAX_RATE = 0.18;
export const DEFAULT_WORK_SCHEDULE: WorkSchedule = {
  openHour: 9,
  closeHour: 18,
};

export function getWorkSchedule(state: GameState): WorkSchedule {
  const open = state.workSchedule?.openHour ?? DEFAULT_WORK_SCHEDULE.openHour;
  const close = state.workSchedule?.closeHour ?? DEFAULT_WORK_SCHEDULE.closeHour;
  return {
    openHour: Math.max(6, Math.min(18, Math.floor(open))),
    closeHour: Math.max(10, Math.min(23, Math.floor(close))),
  };
}

export function getWorkScheduleImpact(
  schedule: WorkSchedule,
  baseStaffSalaries = 0
): {
  hours: number;
  overtimeHours: number;
  dispatchMultiplier: number;
  demandMultiplier: number;
  overtimeCost: number;
} {
  const hours = Math.max(4, Math.min(17, schedule.closeHour - schedule.openHour));
  const diff = hours - 9;
  const dispatchMultiplier = Math.round(Math.max(0.55, 1 + diff * 0.08) * 100) / 100;
  const demandMultiplier = Math.round(Math.max(0.75, 1 + diff * 0.035) * 100) / 100;
  const overtimeHours = Math.max(0, hours - 9);
  const overtimeCost =
    overtimeHours > 0
      ? Math.round((overtimeHours * 6 + overtimeHours * baseStaffSalaries * 0.1) * 100) / 100
      : 0;
  return {
    hours,
    overtimeHours,
    dispatchMultiplier,
    demandMultiplier,
    overtimeCost,
  };
}

export function isShiftOpen(state: GameState): boolean {
  const schedule = getWorkSchedule(state);
  const minute = state.currentMinuteOfDay ?? schedule.openHour * 60;
  return minute >= schedule.openHour * 60 && minute < schedule.closeHour * 60;
}

export function createEmptyTodayProgress(day: number): TodayProgress {
  return {
    day,
    revenue: 0,
    cogs: 0,
    shippingVarCost: 0,
    orders: 0,
    units: 0,
    visits: 0,
    missedStockouts: 0,
    campaignVisitsTotal: 0,
    emailVisitsApplied: false,
  };
}

export function getHourlyTrafficProfile(minuteOfDay: number): {
  weight: number;
  label: string;
} {
  const hour = minuteOfDay / 60;
  if (hour < 9) return { weight: 0.68, label: 'Manhã Calma' };
  if (hour < 11.5) return { weight: 0.96, label: 'Ritmo Matinal' };
  if (hour < 14.5) return { weight: 1.38, label: 'Pico de Almoço' };
  if (hour < 17.5) return { weight: 1.02, label: 'Tarde Estável' };
  if (hour < 21) return { weight: 1.48, label: 'Pico de Final de Tarde' };
  return { weight: 0.88, label: 'Fim de Noite' };
}

export function getPlayerMarketRanking(state: GameState): {
  rank: number;
  total: number;
  rankingMultiplier: number;
  effectLabel: string;
} {
  const recent = state.financialHistory.slice(-7);
  const avgHistRev =
    recent.length > 0
      ? recent.reduce((s, r) => s + r.revenue, 0) / recent.length
      : (state.todayProgress?.revenue ?? 0);
  const activeRivals = (state.competitors ?? []).filter((c) => !c.acquired);
  const total = activeRivals.length + 1;
  const higherCount = activeRivals.filter((c) => c.dailyRevenue > avgHistRev).length;
  const rank = higherCount + 1;

  let rankingMultiplier = 0.86;
  let effectLabel = '-14% (Loja emergente)';
  if (rank === 1) {
    rankingMultiplier = 1.32;
    effectLabel = '+32% (Líder nacional)';
  } else if (rank === 2) {
    rankingMultiplier = 1.18;
    effectLabel = '+18% (Top 2 do mercado)';
  } else if (rank === 3) {
    rankingMultiplier = 1.05;
    effectLabel = '+5% (Top 3 reconhecido)';
  } else if (rank === 4) {
    rankingMultiplier = 0.94;
    effectLabel = '-6% (Em crescimento)';
  }

  return { rank, total, rankingMultiplier, effectLabel };
}

export function getLiveDemandContext(state: GameState): {
  ranking: ReturnType<typeof getPlayerMarketRanking>;
  hourly: ReturnType<typeof getHourlyTrafficProfile>;
  activePromoRivals: number;
  activeCampaignsCount: number;
  demandLevelLabel: 'Muito Alta' | 'Alta' | 'Normal' | 'Calma';
  demandTone: 'emerald' | 'blue' | 'slate' | 'amber';
} {
  const schedule = getWorkSchedule(state);
  const minute = state.currentMinuteOfDay ?? schedule.openHour * 60;
  const ranking = getPlayerMarketRanking(state);
  const hourly = getHourlyTrafficProfile(minute);
  const activePromoRivals = (state.competitors ?? []).filter(
    (c) => !c.acquired && c.activePromo
  ).length;
  const activeCampaignsCount = state.activeCampaigns.filter((c) => c.endDay >= state.day).length;
  const calendar = getCalendarDate(state.day);

  const eventBoost = state.activeEvent ? state.activeEvent.trafficMultiplier : 1;
  const campaignBoost = activeCampaignsCount > 0 ? 1 + Math.min(0.6, activeCampaignsCount * 0.22) : 1;
  const rivalPenalty = Math.pow(0.95, activePromoRivals);
  const combined =
    ranking.rankingMultiplier *
    hourly.weight *
    calendar.seasonDemandMultiplier *
    eventBoost *
    campaignBoost *
    rivalPenalty;

  let demandLevelLabel: 'Muito Alta' | 'Alta' | 'Normal' | 'Calma' = 'Normal';
  let demandTone: 'emerald' | 'blue' | 'slate' | 'amber' = 'slate';
  if (combined >= 1.5) {
    demandLevelLabel = 'Muito Alta';
    demandTone = 'emerald';
  } else if (combined >= 1.15) {
    demandLevelLabel = 'Alta';
    demandTone = 'blue';
  } else if (combined < 0.85) {
    demandLevelLabel = 'Calma';
    demandTone = 'amber';
  }

  return {
    ranking,
    hourly,
    activePromoRivals,
    activeCampaignsCount,
    demandLevelLabel,
    demandTone,
  };
}

export function createCashTx(
  day: number,
  category: CashTransaction['category'],
  label: string,
  detail: string,
  amount: number,
  balanceAfter: number
): CashTransaction {
  return {
    id: `tx_${day}_${Date.now()}_${Math.floor(Math.random() * 99999)}`,
    day,
    category,
    label,
    detail,
    amount: Math.round(amount * 100) / 100,
    balanceAfter: Math.round(balanceAfter * 100) / 100,
  };
}

export function getCashDiagnosis(state: GameState): {
  headline: string;
  reasons: string[];
} {
  const reasons: string[] = [];
  const allProducts = getAllProducts(state);
  const listedInStock = allProducts.filter((p) => {
    const it = state.inventory[p.id];
    return it && it.listed && it.quantity > 0;
  });

  if (listedInStock.length === 0) {
    reasons.push(
      'Rutura total de stock: não tens produtos disponíveis à venda na loja online, pelo que a receita diária é 0 € enquanto os custos fixos continuam a ser cobrados.'
    );
  }

  const fixed = getDailyFixedCosts(state);
  const recent5 = state.financialHistory.slice(-5);
  const avgRev =
    recent5.length > 0 ? recent5.reduce((s, r) => s + r.revenue, 0) / recent5.length : 0;

  if (fixed.total > avgRev && state.day > 2) {
    const biggestParts: string[] = [];
    if (fixed.warehouseRent > 0)
      biggestParts.push(`Renda armazém (${formatCurrency(fixed.warehouseRent)}/dia)`);
    if (fixed.loanPayments > 0)
      biggestParts.push(`Empréstimos (${formatCurrency(fixed.loanPayments)}/dia)`);
    if (fixed.carrierFixed > 0)
      biggestParts.push(`Transportadora (${formatCurrency(fixed.carrierFixed)}/dia)`);
    if (fixed.marketsCompliance > 0)
      biggestParts.push(`Mercados (${formatCurrency(fixed.marketsCompliance)}/dia)`);

    reasons.push(
      `Custos fixos (${formatCurrency(fixed.total)}/dia) superiores à faturação recente (${formatCurrency(avgRev)}/dia): ${biggestParts.join(', ')}.`
    );
  }

  const lastPayroll = (state.payrollHistory ?? [])[0];
  if (lastPayroll && state.day - lastPayroll.dayPaid <= 5 && lastPayroll.totalPaid > 0) {
    reasons.push(
      `Folha de Pagamentos processada em ${lastPayroll.dateLabel} (${lastPayroll.monthLabel}): -${formatCurrency(lastPayroll.totalPaid, 2)} para ${lastPayroll.staffCount} colaboradores.`
    );
  }

  const lastTax = (state.taxHistory ?? [])[0];
  if (lastTax && state.day - lastTax.dayPaid <= 5 && lastTax.taxPaid + lastTax.investorDividends > 0) {
    const taxDate = getCalendarDate(lastTax.dayPaid).shortDateLabel;
    reasons.push(
      `Fecho fiscal recente em ${taxDate}: IRC de ${formatCurrency(lastTax.taxPaid)}${
        lastTax.investorDividends > 0
          ? ` + dividendos de ${formatCurrency(lastTax.investorDividends)}`
          : ''
      }.`
    );
  }

  const recentAutoRestock = (state.cashLedger ?? []).filter(
    (tx) => tx.day >= state.day - 4 && tx.label.includes('Auto-Reposição')
  );
  if (recentAutoRestock.length > 0) {
    const autoSum = recentAutoRestock.reduce((s, t) => s + Math.abs(t.amount), 0);
    reasons.push(
      `O Software WMS fez reposições automáticas de stock nos últimos dias (-${formatCurrency(autoSum)}).`
    );
  }

  if (reasons.length === 0) {
    reasons.push(
      'Investimentos recentes em stock, publicidade ou upgrades deixaram pouca margem para os débitos diários (renda, servidores e envios).'
    );
  }

  return {
    headline: reasons[0],
    reasons,
  };
}

export function getAllProducts(state: GameState): ProductDef[] {
  return [...PRODUCTS, ...(state.customProducts ?? [])];
}

export function getProductById(state: GameState, productId: string): ProductDef | undefined {
  return getAllProducts(state).find((p) => p.id === productId);
}

export function getWarehouseTier(level: number) {
  return WAREHOUSE_TIERS.find((w) => w.level === level) ?? WAREHOUSE_TIERS[0];
}

export function getSupplierLogisticsTier(level: number): SupplierLogisticsTier {
  return (
    SUPPLIER_LOGISTICS_TIERS.find((t) => t.level === level) ?? SUPPLIER_LOGISTICS_TIERS[0]
  );
}

export function getSupplierDeliveryInfo(
  state: GameState,
  express: boolean
): {
  tier: SupplierLogisticsTier;
  days: number;
  hours: number;
  isInstant: boolean;
  isSameDay: boolean;
  surchargeMultiplier: number;
  surchargePercent: number;
  shortLabel: string;
} {
  const tier = getSupplierLogisticsTier(state.supplierLogisticsLevel ?? 1);
  const days = express ? tier.expressDays : tier.standardDays;
  const hours = express ? tier.expressHours : tier.standardHours;
  const isInstant = days === 0 && hours === 0;
  const isSameDay = days === 0 && hours > 0;
  const surchargeMultiplier = express ? 1 + tier.expressSurcharge : 1;
  const surchargePercent = express ? Math.round(tier.expressSurcharge * 100) : 0;

  let shortLabel: string;
  if (isInstant) {
    shortLabel = express ? `Imediata (+${surchargePercent}%)` : 'Imediata';
  } else if (isSameDay) {
    shortLabel = express
      ? `Hoje · ${hours}h (+${surchargePercent}%)`
      : `Hoje · ${hours}h`;
  } else {
    const dayStr = days === 1 ? '1 dia' : `${days} dias`;
    shortLabel = express ? `${dayStr} (+${surchargePercent}%)` : dayStr;
  }

  return {
    tier,
    days,
    hours,
    isInstant,
    isSameDay,
    surchargeMultiplier,
    surchargePercent,
    shortLabel,
  };
}

export function getStoreTier(level: number) {
  return STORE_TIERS.find((s) => s.level === level) ?? STORE_TIERS[0];
}

export function getActiveCarrier(state: GameState): CarrierContractDef {
  return (
    CARRIER_CONTRACTS.find((c) => c.id === state.activeCarrierId) ?? CARRIER_CONTRACTS[0]
  );
}

export function getWarehouseCapacity(state: GameState): number {
  return getWarehouseTier(state.warehouseLevel).capacity;
}

export function getUsedWarehouseSlots(state: GameState): number {
  let total = 0;
  for (const prod of getAllProducts(state)) {
    const item = state.inventory[prod.id];
    if (item && item.quantity > 0) {
      total += item.quantity * prod.slotSize;
    }
  }
  return total;
}

export function getIncomingWarehouseSlots(state: GameState): number {
  let total = 0;
  for (const ship of state.shipments) {
    const prod = getProductById(state, ship.productId);
    if (prod) {
      total += ship.quantity * prod.slotSize;
    }
  }
  return total;
}

export function getDailyDispatchCapacity(state: GameState): number {
  const base = getWarehouseTier(state.warehouseLevel).baseDispatchLimit;
  const staffBonus = state.staffLevels.armazem * 35;
  const upgradeBonus = state.purchasedWarehouseUpgrades.reduce((acc, id) => {
    const def = WAREHOUSE_UPGRADES.find((u) => u.id === id);
    return acc + (def ? def.dispatchBonus : 0);
  }, 0);
  const scheduleImpact = getWorkScheduleImpact(getWorkSchedule(state));
  return Math.max(5, Math.round((base + staffBonus + upgradeBonus) * scheduleImpact.dispatchMultiplier));
}

export function hasAutoRestock(state: GameState): boolean {
  return state.purchasedWarehouseUpgrades.includes('upg_wms');
}

export function getMarketsTrafficMultiplier(state: GameState): number {
  const unlocked = state.unlockedMarkets ?? ['pt'];
  const bonus = INTERNATIONAL_MARKETS.reduce((sum, m) => {
    return unlocked.includes(m.id) ? sum + m.trafficMultiplierBonus : sum;
  }, 0);
  return Math.round((1 + bonus) * 100) / 100;
}

export function getActiveCouponEffect(state: GameState): {
  activeCount: number;
  maxDiscountRate: number;
  conversionBoost: number;
} {
  const active = (state.coupons ?? []).filter((c) => c.active);
  if (active.length === 0) {
    return { activeCount: 0, maxDiscountRate: 0, conversionBoost: 1.0 };
  }
  const bestPct = Math.max(...active.map((c) => c.discountPercent));
  // Effective average discount applied across orders (~35% of shoppers use an active coupon)
  const effectiveDiscount = (bestPct / 100) * 0.35;
  const conversionBoost = 1 + (bestPct / 100) * 0.85;
  return {
    activeCount: active.length,
    maxDiscountRate: effectiveDiscount,
    conversionBoost,
  };
}

export function calculateCompanyValuation(state: GameState): number {
  const recent7 = state.financialHistory.slice(-7);
  const avgDailyRevenue =
    recent7.length > 0
      ? recent7.reduce((s, r) => s + r.revenue, 0) / recent7.length
      : 0;
  const avgDailyProfit =
    recent7.length > 0
      ? recent7.reduce((s, r) => s + Math.max(0, r.netProfit), 0) / recent7.length
      : 0;

  const annualizedRevComponent = avgDailyRevenue * 120; // ~4 meses de vendas
  const profitMultiple = avgDailyProfit * 240;
  const stockAssetValue = getAllProducts(state).reduce((sum, p) => {
    const item = state.inventory[p.id];
    return sum + (item ? item.quantity * item.avgCost : 0);
  }, 0);
  const infraValue =
    WAREHOUSE_TIERS.filter((w) => w.level <= state.warehouseLevel).reduce(
      (s, w) => s + w.upgradeCost,
      0
    ) *
      0.8 +
    STORE_TIERS.filter((st) => st.level <= state.storeLevel).reduce(
      (s, st) => s + st.upgradeCost,
      0
    ) *
      0.8 +
    SUPPLIER_LOGISTICS_TIERS.filter(
      (lt) => lt.level <= (state.supplierLogisticsLevel ?? 1)
    ).reduce((s, lt) => s + lt.upgradeCost, 0) *
      0.8;
  const brandEquity = state.brandAwareness * 380 + (state.emailSubscribers ?? 0) * 8;
  const acquiredEquity = (state.competitors ?? [])
    .filter((c) => c.acquired)
    .reduce((s, c) => s + c.acquisitionPrice * 0.85, 0);
  const debt = state.loans.reduce((s, l) => s + l.remainingBalance, 0);

  const total =
    Math.max(0, state.cash) +
    stockAssetValue +
    infraValue +
    brandEquity +
    acquiredEquity +
    annualizedRevComponent +
    profitMultiple -
    debt;

  return Math.max(2500, Math.round(total));
}

export function getPlayerMarketShare(state: GameState): {
  playerDailyRevenue: number;
  totalMarketDailyRevenue: number;
  sharePercent: number;
} {
  const recent = state.financialHistory.slice(-7);
  const playerDailyRevenue =
    recent.length > 0
      ? Math.round(recent.reduce((s, r) => s + r.revenue, 0) / recent.length)
      : 0;
  const rivalsRevenue = (state.competitors ?? [])
    .filter((c) => !c.acquired)
    .reduce((s, c) => s + c.dailyRevenue, 0);
  const totalMarketDailyRevenue = Math.max(1, playerDailyRevenue + rivalsRevenue);
  const sharePercent =
    Math.round((playerDailyRevenue / totalMarketDailyRevenue) * 1000) / 10;
  return { playerDailyRevenue, totalMarketDailyRevenue, sharePercent };
}

export function getVolumeDiscountRate(quantity: number): number {
  if (quantity >= 50) return 0.18;
  if (quantity >= 25) return 0.12;
  if (quantity >= 10) return 0.06;
  return 0;
}

export function getSupplierUnitPrice(
  state: GameState,
  product: ProductDef,
  quantity = 1
): number {
  const marketFactor = product.isPrivateLabel
    ? 1
    : (state.marketPriceFactors[product.id] ?? 1);
  const eventFactor = state.activeEvent ? state.activeEvent.supplierCostMultiplier : 1;
  const buyerDiscount = 1 - state.staffLevels.compras * 0.04;
  const logisticsDiscount =
    1 - getSupplierLogisticsTier(state.supplierLogisticsLevel ?? 1).costDiscount;
  const volumeDiscount = 1 - getVolumeDiscountRate(quantity);
  const raw =
    product.supplierPrice *
    marketFactor *
    eventFactor *
    buyerDiscount *
    logisticsDiscount *
    volumeDiscount;
  return Math.max(1, Math.round(raw * 100) / 100);
}

export function getEffectiveSellingPrice(item: InventoryItem): number {
  return item.flashSale
    ? Math.round(item.sellingPrice * 0.8 * 100) / 100
    : item.sellingPrice;
}

export function getPriceCompetitiveness(
  product: ProductDef,
  effectivePrice: number
): {
  label: 'Muito Competitivo' | 'Preço Justo' | 'Acima da Média' | 'Excessivo';
  multiplier: number;
  tone: 'emerald' | 'blue' | 'amber' | 'rose';
} {
  const ratio = effectivePrice / product.suggestedPrice;
  if (ratio <= 0.88) {
    return { label: 'Muito Competitivo', multiplier: 1.42, tone: 'emerald' };
  }
  if (ratio <= 1.06) {
    return { label: 'Preço Justo', multiplier: 1.05, tone: 'blue' };
  }
  if (ratio <= 1.24) {
    return { label: 'Acima da Média', multiplier: 0.65, tone: 'amber' };
  }
  return { label: 'Excessivo', multiplier: 0.25, tone: 'rose' };
}

export function getMonthlyPayroll(state: GameState): {
  totalMonthly: number;
  staffCount: number;
  breakdown: PayrollBreakdownItem[];
} {
  const breakdown: PayrollBreakdownItem[] = [];
  let totalMonthly = 0;
  let staffCount = 0;

  for (const role of STAFF_ROLES) {
    const level = state.staffLevels[role.id] ?? 0;
    const amount = level * role.dailySalaryPerLevel * 30;
    if (level > 0) {
      totalMonthly += amount;
      staffCount += level;
      breakdown.push({
        roleId: role.id,
        roleName: role.name,
        level,
        amount,
      });
    }
  }

  return {
    totalMonthly: Math.round(totalMonthly * 100) / 100,
    staffCount,
    breakdown,
  };
}

export function getDailyFixedCosts(state: GameState): {
  warehouseRent: number;
  warehouseUpgrades: number;
  storeHosting: number;
  carrierFixed: number;
  marketsCompliance: number;
  salaries: number; // 0 diariamente (salários pagos na Folha de Pagamentos dia 28)
  monthlyPayroll: number;
  dailyPayrollAccrual: number;
  overtimeCost: number;
  loanPayments: number;
  total: number;
} {
  const warehouseRent = getWarehouseTier(state.warehouseLevel).dailyRent;
  const warehouseUpgrades = state.purchasedWarehouseUpgrades.reduce((sum, id) => {
    const def = WAREHOUSE_UPGRADES.find((u) => u.id === id);
    return sum + (def ? def.dailyUpkeep : 0);
  }, 0);
  const storeHosting = getStoreTier(state.storeLevel).dailyHostingCost;
  const carrierFixed = getActiveCarrier(state).dailyFixedCost;
  const unlockedMarkets = state.unlockedMarkets ?? ['pt'];
  const marketsCompliance = INTERNATIONAL_MARKETS.reduce(
    (sum, m) => (unlockedMarkets.includes(m.id) ? sum + m.dailyComplianceCost : sum),
    0
  );
  const calendar = getCalendarDate(state.day);
  const monthlyPayroll = getMonthlyPayroll(state).totalMonthly;
  const dailyPayrollAccrual =
    monthlyPayroll > 0 ? Math.round((monthlyPayroll / calendar.daysInMonth) * 100) / 100 : 0;
  const { overtimeCost } = getWorkScheduleImpact(getWorkSchedule(state), dailyPayrollAccrual);
  const loanPayments = state.loans.reduce((sum, loan) => sum + loan.dailyPayment, 0);

  return {
    warehouseRent,
    warehouseUpgrades,
    storeHosting,
    carrierFixed,
    marketsCompliance,
    salaries: 0,
    monthlyPayroll,
    dailyPayrollAccrual,
    overtimeCost,
    loanPayments,
    total:
      Math.round(
        (warehouseRent +
          warehouseUpgrades +
          storeHosting +
          carrierFixed +
          marketsCompliance +
          overtimeCost +
          loanPayments) *
          100
      ) / 100,
  };
}

export function getCompanyLevelFromXp(xp: number): number {
  let level = 1;
  for (let i = 0; i < COMPANY_LEVEL_THRESHOLDS.length; i++) {
    if (xp >= COMPANY_LEVEL_THRESHOLDS[i]) {
      level = i + 1;
    }
  }
  return level;
}

export function getNextLevelXpInfo(xp: number, level: number) {
  const currentThreshold = COMPANY_LEVEL_THRESHOLDS[level - 1] ?? 0;
  const nextThreshold = COMPANY_LEVEL_THRESHOLDS[level];
  if (!nextThreshold) {
    return { current: xp, next: xp, progress: 1, isMax: true };
  }
  const progress = Math.min(
    1,
    Math.max(0, (xp - currentThreshold) / (nextThreshold - currentThreshold))
  );
  return { current: xp, next: nextThreshold, progress, isMax: false };
}

export function getAchievementCurrentValue(
  state: GameState,
  ach: AchievementDef
): number {
  switch (ach.metricKey) {
    case 'totalOrders':
      return state.stats.totalOrders;
    case 'totalRevenue':
      return Math.floor(state.stats.totalRevenue);
    case 'warehouseLevel':
      return state.warehouseLevel;
    case 'storeLevel':
      return state.storeLevel;
    case 'brandAwareness':
      return Math.floor(state.brandAwareness);
    case 'tvCampaigns':
      return state.stats.tvCampaignsLaunched;
    case 'radioCampaigns':
      return state.stats.radioCampaignsLaunched;
    case 'socialCampaigns':
      return state.stats.socialCampaignsLaunched;
    case 'staffTotal':
      return (
        state.staffLevels.armazem +
        state.staffLevels.marketing +
        state.staffLevels.compras +
        state.staffLevels.suporte
      );
    case 'rating':
      return state.customerRating;
    case 'cash':
      return Math.floor(state.cash);
    case 'productsSoldVariety':
      return Object.values(state.inventory).filter((i) => i.totalUnitsSold > 0).length;
    case 'privateLabelCount':
      return (state.customProducts ?? []).length;
    case 'unlockedMarketsCount':
      return (state.unlockedMarkets ?? ['pt']).length;
    case 'acquiredCompetitorsCount':
      return (state.competitors ?? []).filter((c) => c.acquired).length;
    case 'valuation':
      return calculateCompanyValuation(state);
    default:
      return 0;
  }
}

export function createInitialGameState(): GameState {
  const inventory: Record<string, InventoryItem> = {};
  const marketPriceFactors: Record<string, number> = {};

  for (const prod of PRODUCTS) {
    const starterQty =
      prod.id === 'prod_fones' ? 12 : prod.id === 'prod_garrafa' ? 18 : 0;
    inventory[prod.id] = {
      productId: prod.id,
      quantity: starterQty,
      avgCost: prod.supplierPrice,
      sellingPrice: prod.suggestedPrice,
      listed: starterQty > 0,
      flashSale: false,
      autoRestockThreshold: 0,
      autoRestockQty: 15,
      totalUnitsSold: 0,
      totalRevenue: 0,
    };
    marketPriceFactors[prod.id] = 1.0;
  }

  return {
    day: 1,
    workSchedule: { ...DEFAULT_WORK_SCHEDULE },
    currentMinuteOfDay: DEFAULT_WORK_SCHEDULE.openHour * 60,
    todayProgress: createEmptyTodayProgress(1),
    cash: 2200,
    xp: 0,
    companyLevel: 1,
    brandAwareness: 8,
    customerRating: 4.5,
    warehouseLevel: 1,
    supplierLogisticsLevel: 1,
    purchasedWarehouseUpgrades: [],
    activeCarrierId: 'carrier_standard',
    unlockedCarriers: ['carrier_standard'],
    unlockedMarkets: ['pt'],
    storeLevel: 1,
    storeConfig: {
      name: 'Norte & Linha',
      slogan: 'Essenciais modernos entregues em 24h em todo o país.',
      domain: 'nortelinha.pt',
      accentColor: '#1D4ED8',
      freeShippingThreshold: 50,
    },
    customProducts: [],
    inventory,
    marketPriceFactors,
    shipments: [],
    activeCampaigns: [],
    coupons: [
      {
        id: 'coup_welcome',
        code: 'BEMVINDO10',
        discountPercent: 10,
        active: false,
        usesCount: 0,
        createdDay: 1,
      },
    ],
    emailSubscribers: 15,
    lastEmailCampaignDay: -10,
    pendingEmailBoostVisits: 0,
    competitors: INITIAL_COMPETITORS.map((c) => ({ ...c })),
    activeDilemma: null,
    dilemmaHistory: [],
    lastDilemmaDay: 0,
    founderEquityPercent: 100,
    completedInvestorRounds: [],
    monthProfitAccumulator: 0,
    taxHistory: [],
    accruedPayroll: 0,
    payrollHistory: [],
    staffLevels: {
      armazem: 0,
      marketing: 0,
      compras: 0,
      suporte: 0,
    },
    activeEvent: null,
    loans: [],
    financialHistory: [],
    cashLedger: [
      {
        id: 'tx_init_capital',
        day: 1,
        category: 'financiamento',
        label: 'Capital inicial da empresa',
        detail: 'Fundo de arranque disponível em caixa.',
        amount: 2200,
        balanceAfter: 2200,
      },
    ],
    recentOrders: [],
    reviews: [
      {
        id: 'rev_init_1',
        day: 1,
        customerName: 'Mariana Silva',
        city: 'Porto',
        productName: 'Auscultadores Soney WH-X5',
        rating: 5,
        comment: 'Chegou super bem embalado logo no dia seguinte. Qualidade acima do esperado!',
      },
    ],
    unlockedAchievements: [],
    stats: {
      totalRevenue: 0,
      totalProfit: 0,
      totalOrders: 0,
      totalUnitsSold: 0,
      totalVisits: 0,
      totalMarketingSpend: 0,
      totalTaxesPaid: 0,
      tvCampaignsLaunched: 0,
      radioCampaignsLaunched: 0,
      socialCampaignsLaunched: 0,
      emailCampaignsSent: 0,
      stockoutMissedSales: 0,
      delayedOrders: 0,
    },
    soundEnabled: true,
    guideDismissed: false,
  };
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateReviewComment(rating: number, delayed: boolean, overpriced: boolean): string {
  if (delayed) {
    return pickRandom([
      'O produto é bom, mas a expedição demorou mais do que o previsto.',
      'Gostei da qualidade, embora o armazém tenha atrasado o envio.',
    ]);
  }
  if (overpriced) {
    return pickRandom([
      'Boa entrega, mas o preço parece-me um pouco alto face à concorrência.',
      'Artigo conforme descrito, porém um pouco caro.',
    ]);
  }
  if (rating >= 5) {
    return pickRandom([
      'Entrega impecável e produto excelente. Voltarei a comprar!',
      'Adorei a experiência na loja online. Muito rápido e bem embalado.',
      'Excelente relação qualidade-preço, recomendo sem hesitar.',
      'Acompanhei a encomenda sem problemas e chegou tudo perfeito.',
    ]);
  }
  if (rating >= 4) {
    return pickRandom([
      'Tudo certinho com a encomenda, boa compra.',
      'Produto de boa qualidade e envio dentro do prazo.',
      'Experiência positiva, loja organizada e simples.',
    ]);
  }
  return pickRandom([
    'Podia ter chegado um pouco mais rápido, mas resolveu.',
    'Experiência razoável, embalagem ligeiramente amolgada.',
  ]);
}

function samplePoisson(lambda: number): number {
  if (lambda <= 0) return 0;
  if (lambda > 18) {
    const u1 = Math.max(1e-7, Math.random());
    const u2 = Math.random();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * z));
  }
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k += 1;
    p *= Math.random();
  } while (p > L);
  return k - 1;
}

export interface IntradayTickResult {
  nextState: GameState;
  newOrders: CustomerOrder[];
  toasts: NotificationToast[];
  hadSale: boolean;
}

export function simulateIntradayTick(
  prev: GameState,
  stepMinutes: number,
  nextMinuteOfDay: number
): IntradayTickResult {
  const schedule = getWorkSchedule(prev);
  const shiftTotalMinutes = Math.max(60, (schedule.closeHour - schedule.openHour) * 60);
  const safeStep = Math.max(1, stepMinutes);
  const tickFraction = safeStep / shiftTotalMinutes;
  const hourly = getHourlyTrafficProfile(nextMinuteOfDay);
  const weightedFraction = tickFraction * hourly.weight;

  const toasts: NotificationToast[] = [];
  const allProducts = getAllProducts(prev);
  const currentToday: TodayProgress =
    prev.todayProgress && prev.todayProgress.day === prev.day
      ? { ...prev.todayProgress }
      : createEmptyTodayProgress(prev.day);

  const storeTier = getStoreTier(prev.storeLevel);
  const activeCarrier = getActiveCarrier(prev);
  const calendar = getCalendarDate(prev.day);
  const marketingEfficiency = 1 + prev.staffLevels.marketing * 0.16;
  const marketsTrafficMult = getMarketsTrafficMultiplier(prev);
  const ranking = getPlayerMarketRanking(prev);
  const competitors = prev.competitors ?? INITIAL_COMPETITORS;

  const rivalPromoPressure = competitors.reduce(
    (mult, c) => (!c.acquired && c.activePromo ? mult * 0.95 : mult),
    1.0
  );
  const acquiredOrganicBonus = competitors
    .filter((c) => c.acquired)
    .reduce((sum, c) => sum + c.organicVisitsBonus, 0);

  const organicDaily =
    (storeTier.organicDailyVisits +
      acquiredOrganicBonus +
      prev.brandAwareness * 4.5 * storeTier.seoBonus) *
    marketsTrafficMult *
    calendar.seasonDemandMultiplier *
    (prev.activeEvent ? prev.activeEvent.trafficMultiplier : 1);

  const emailDaily = prev.pendingEmailBoostVisits ?? 0;

  let campaignDailyTotal = 0;
  const categoryBoosts: Record<ProductCategory, number> = {
    eletronica: 1,
    mobilidade: 1,
    moda: 1,
    casa: 1,
    desporto: 1,
  };
  const channelShares: Record<CustomerOrder['channelSource'], number> = {
    Organico: organicDaily,
    'Redes Sociais': 0,
    Radio: 0,
    Televisao: 0,
    Email: emailDaily,
  };

  const activeTodayCampaigns = prev.activeCampaigns.filter((c) => c.endDay >= prev.day);
  for (const camp of activeTodayCampaigns) {
    const campDaily =
      camp.dailyVisitsBase *
      marketingEfficiency *
      Math.min(1.5, 0.85 + marketsTrafficMult * 0.15);
    campaignDailyTotal += campDaily;
    if (camp.channel === 'redes_sociais') channelShares['Redes Sociais'] += campDaily;
    if (camp.channel === 'radio') channelShares.Radio += campDaily;
    if (camp.channel === 'tv') channelShares.Televisao += campDaily;
    if (camp.targetCategory !== 'todas') {
      categoryBoosts[camp.targetCategory] += 0.35;
    }
  }

  const rawDailyVisits = organicDaily + campaignDailyTotal + emailDaily;
  const cappedDailyVisits = Math.min(storeTier.maxDailyTraffic, rawDailyVisits);
  const tickVisits = Math.max(
    0,
    Math.round(cappedDailyVisits * weightedFraction * (0.7 + Math.random() * 0.6))
  );
  const tickCampaignVisits = Math.round(campaignDailyTotal * weightedFraction);

  const listedProducts = allProducts.filter((p) => {
    const it = prev.inventory[p.id];
    return it && it.listed;
  });

  const ratingFactor = 0.68 + (prev.customerRating / 5) * 0.48;
  const freeShippingBonus =
    prev.storeConfig.freeShippingThreshold <= 45
      ? 1.12
      : prev.storeConfig.freeShippingThreshold <= 75
        ? 1.04
        : 0.96;
  const couponEffect = getActiveCouponEffect(prev);
  const scheduleImpact = getWorkScheduleImpact(schedule);
  const catalogVarietyFactor = Math.min(1.5, 0.78 + listedProducts.length * 0.1);

  const expectedDailyOrders =
    listedProducts.length > 0 && cappedDailyVisits > 0
      ? cappedDailyVisits *
        storeTier.conversionRate *
        activeCarrier.conversionMultiplier *
        couponEffect.conversionBoost *
        rivalPromoPressure *
        ratingFactor *
        ranking.rankingMultiplier *
        freeShippingBonus *
        catalogVarietyFactor *
        scheduleImpact.demandMultiplier
      : 0;

  const lambda = expectedDailyOrders * weightedFraction;
  const intentOrders = samplePoisson(lambda);

  const inventory: Record<string, InventoryItem> = { ...prev.inventory };

  // Process intraday (same-day) supplier deliveries scheduled up to nextMinuteOfDay
  let shipments: IncomingShipment[] = prev.shipments;
  const hasDueSameDay = prev.shipments.some(
    (s) =>
      s.arrivalDay < prev.day ||
      (s.arrivalDay === prev.day &&
        s.arrivalMinute !== undefined &&
        nextMinuteOfDay >= s.arrivalMinute)
  );
  if (hasDueSameDay) {
    const whCap = getWarehouseCapacity(prev);
    let currentUsedSlots = 0;
    for (const prod of allProducts) {
      const it = inventory[prod.id];
      if (it && it.quantity > 0) currentUsedSlots += it.quantity * prod.slotSize;
    }
    const nextShipments: IncomingShipment[] = [];
    for (const ship of prev.shipments) {
      const dueNow =
        ship.arrivalDay < prev.day ||
        (ship.arrivalDay === prev.day &&
          ship.arrivalMinute !== undefined &&
          nextMinuteOfDay >= ship.arrivalMinute);
      if (dueNow) {
        const prod = getProductById(prev, ship.productId);
        if (!prod) continue;
        const neededSlots = ship.quantity * prod.slotSize;
        if (currentUsedSlots + neededSlots <= whCap) {
          const prevItem = inventory[prod.id] ?? {
            productId: prod.id,
            quantity: 0,
            avgCost: prod.supplierPrice,
            sellingPrice: prod.suggestedPrice,
            listed: true,
            flashSale: false,
            autoRestockThreshold: 0,
            autoRestockQty: 15,
            totalUnitsSold: 0,
            totalRevenue: 0,
          };
          const prevQty = prevItem.quantity;
          const newQty = prevQty + ship.quantity;
          const newAvgCost =
            newQty > 0
              ? (prevQty * prevItem.avgCost + ship.quantity * ship.unitCost) / newQty
              : ship.unitCost;
          inventory[prod.id] = {
            ...prevItem,
            quantity: newQty,
            avgCost: Math.round(newAvgCost * 100) / 100,
            listed: prevQty === 0 ? true : prevItem.listed,
          };
          currentUsedSlots += neededSlots;
          toasts.push({
            id: `arr_live_${prev.day}_${nextMinuteOfDay}_${ship.id}`,
            title: `Entrega recebida às ${formatClockTime(nextMinuteOfDay)} (${ship.quantity}x ${prod.name})`,
            detail: 'Mercadoria já arrumada no armazém e pronta para venda!',
            tone: 'success',
          });
        } else {
          nextShipments.push({ ...ship, arrivalDay: prev.day + 1, arrivalMinute: undefined });
          toasts.push({
            id: `dock_live_${prev.day}_${ship.id}`,
            title: 'Armazém sem espaço para entrega rápida',
            detail: `${ship.quantity}x ${prod.name} ficou retido no cais. Faz upgrade ao armazém!`,
            tone: 'warning',
          });
        }
      } else {
        nextShipments.push(ship);
      }
    }
    shipments = nextShipments;
  }

  const stats = { ...prev.stats, totalVisits: prev.stats.totalVisits + tickVisits };
  let cash = prev.cash;
  let brandAwareness = prev.brandAwareness;
  let emailSubscribers = prev.emailSubscribers ?? 15;
  const coupons = (prev.coupons ?? []).map((c) => ({ ...c }));
  const newOrders: CustomerOrder[] = [];
  const newReviews: CustomerReview[] = [];
  const dispatchCapacity = getDailyDispatchCapacity(prev);
  const unlockedMarkets = prev.unlockedMarkets ?? ['pt'];

  let tickRevenue = 0;
  let tickCogs = 0;
  let tickShipping = 0;
  let tickOrders = 0;
  let tickUnits = 0;
  let tickMissedStockouts = 0;

  const hadStockBefore = allProducts.some(
    (p) => inventory[p.id]?.listed && inventory[p.id]?.quantity > 0
  );

  if (intentOrders > 0 && listedProducts.length > 0) {
    const weights = listedProducts.map((prod) => {
      const item = inventory[prod.id];
      const effPrice = getEffectiveSellingPrice(item);
      const comp = getPriceCompetitiveness(prod, effPrice);
      const eventMult =
        (prev.activeEvent?.demandMultipliers[prod.category] ?? 1) *
        (prev.activeEvent?.demandMultipliers.all ?? 1);
      const flashBoost = item.flashSale ? 1.25 : 1;
      const privateLabelBoost = prod.isPrivateLabel ? 1.18 : 1;
      const w =
        prod.baseDemand *
        comp.multiplier *
        categoryBoosts[prod.category] *
        eventMult *
        flashBoost *
        privateLabelBoost;
      return { prod, weight: Math.max(0.05, w), comp, effPrice };
    });
    const totalWeight = weights.reduce((s, w) => s + w.weight, 0);

    const pickWeightedProduct = () => {
      let r = Math.random() * totalWeight;
      for (const entry of weights) {
        r -= entry.weight;
        if (r <= 0) return entry;
      }
      return weights[weights.length - 1];
    };

    const pickChannelSource = (): CustomerOrder['channelSource'] => {
      const sum =
        channelShares.Organico +
        channelShares['Redes Sociais'] +
        channelShares.Radio +
        channelShares.Televisao +
        channelShares.Email;
      if (sum <= 0) return 'Organico';
      let r = Math.random() * sum;
      for (const ch of ['Organico', 'Redes Sociais', 'Radio', 'Televisao', 'Email'] as const) {
        r -= channelShares[ch];
        if (r <= 0) return ch;
      }
      return 'Organico';
    };

    const pickOrderLocation = () => {
      const marketKey = pickRandom(unlockedMarkets);
      const pool = MARKET_CITIES[marketKey] ?? MARKET_CITIES.pt;
      return { country: pool.country, city: pickRandom(pool.cities) };
    };

    const timeLabel = formatClockTime(nextMinuteOfDay);

    for (let i = 0; i < intentOrders; i++) {
      const entry = pickWeightedProduct();
      const item = { ...inventory[entry.prod.id] };

      if (item.quantity <= 0) {
        tickMissedStockouts += 1;
        continue;
      }

      const qtyWanted = entry.effPrice < 45 && Math.random() < 0.28 ? 2 : 1;
      const actualQty = Math.min(item.quantity, qtyWanted);
      item.quantity -= actualQty;

      const netUnitPrice = entry.effPrice * (1 - couponEffect.maxDiscountRate);
      const lineRevenue = Math.round(actualQty * netUnitPrice * 100) / 100;
      const lineCogs = Math.round(actualQty * item.avgCost * 100) / 100;
      const lineShipping = Math.round(activeCarrier.costPerOrder * 100) / 100;
      const lineProfit = Math.round((lineRevenue - lineCogs - lineShipping) * 100) / 100;

      item.totalUnitsSold += actualQty;
      item.totalRevenue = Math.round((item.totalRevenue + lineRevenue) * 100) / 100;
      inventory[entry.prod.id] = item;

      tickRevenue = Math.round((tickRevenue + lineRevenue) * 100) / 100;
      tickCogs = Math.round((tickCogs + lineCogs) * 100) / 100;
      tickShipping = Math.round((tickShipping + lineShipping) * 100) / 100;
      tickOrders += 1;
      tickUnits += actualQty;

      if (entry.prod.isPrivateLabel) {
        brandAwareness = Math.min(100, Math.round((brandAwareness + 0.08) * 10) / 10);
      }

      const ordersSoFarToday = currentToday.orders + tickOrders;
      const isDelayed = ordersSoFarToday > dispatchCapacity;
      const loc = pickOrderLocation();

      if (newOrders.length < 4) {
        newOrders.push({
          id: `ord_${prev.day}_${nextMinuteOfDay}_${i}_${Math.floor(Math.random() * 9999)}`,
          day: prev.day,
          timeLabel,
          customerName: pickRandom(CUSTOMER_NAMES),
          city: loc.city,
          country: loc.country,
          productId: entry.prod.id,
          productName: entry.prod.name,
          quantity: actualQty,
          totalPrice: lineRevenue,
          profit: lineProfit,
          channelSource: pickChannelSource(),
          delayed: isDelayed,
        });
      }

      if (newReviews.length < 1 && Math.random() < 0.16) {
        const isOverpriced =
          entry.comp.label === 'Excessivo' || entry.comp.label === 'Acima da Média';
        let revStars = Math.round(entry.prod.quality);
        if (isDelayed) revStars = Math.max(2, revStars - 2);
        if (isOverpriced) revStars = Math.max(2, revStars - 1);
        if (
          (prev.staffLevels.suporte >= 2 || activeCarrier.ratingBonus >= 0.18) &&
          revStars < 5 &&
          !isDelayed
        ) {
          revStars = Math.min(5, revStars + 1);
        }
        newReviews.push({
          id: `rev_${prev.day}_${nextMinuteOfDay}_${Math.floor(Math.random() * 9999)}`,
          day: prev.day,
          customerName: pickRandom(CUSTOMER_NAMES),
          city: loc.city,
          productName: entry.prod.name,
          rating: revStars,
          comment: generateReviewComment(revStars, isDelayed, isOverpriced),
        });
      }
    }
  }

  // Apply live cash & ledger update immediately on sales
  let cashLedger = prev.cashLedger ?? [];
  if (tickRevenue > 0) {
    cash = Math.round((cash + tickRevenue) * 100) / 100;
    const chunkPrefix = `tx_sales_chunk_${prev.day}_`;
    const topTx = cashLedger[0];
    if (topTx && topTx.id.startsWith(chunkPrefix)) {
      const prevCountMatch = topTx.label.match(/\((\d+)/);
      const prevCount = prevCountMatch ? Number(prevCountMatch[1]) : 0;
      const newCount = prevCount + tickOrders;
      const prevUnitsMatch = topTx.detail.match(/(\d+)\s+un\./);
      const prevUnits = prevUnitsMatch ? Number(prevUnitsMatch[1]) : 0;
      const newUnits = prevUnits + tickUnits;
      cashLedger = [
        {
          ...topTx,
          label: `Vendas na Loja (${newCount} ${newCount === 1 ? 'encomenda' : 'encomendas'})`,
          detail: `${newUnits} un. vendidas · Última às ${formatClockTime(nextMinuteOfDay)}`,
          amount: Math.round((topTx.amount + tickRevenue) * 100) / 100,
          balanceAfter: cash,
        },
        ...cashLedger.slice(1),
      ];
    } else {
      cashLedger = [
        {
          id: `${chunkPrefix}${nextMinuteOfDay}_${Math.floor(Math.random() * 999)}`,
          day: prev.day,
          category: 'vendas' as const,
          label: `Vendas na Loja (${tickOrders} ${tickOrders === 1 ? 'encomenda' : 'encomendas'})`,
          detail: `${tickUnits} un. vendidas · Última às ${formatClockTime(nextMinuteOfDay)}`,
          amount: tickRevenue,
          balanceAfter: cash,
        },
        ...cashLedger,
      ].slice(0, 100);
    }
  }

  if (tickOrders > 0) {
    if (Math.random() < Math.min(1, tickOrders * 0.45)) {
      emailSubscribers += Math.max(1, Math.round(tickOrders * 0.45));
    }
    const activeCoupons = coupons.filter((c) => c.active);
    if (activeCoupons.length > 0 && Math.random() < 0.45) {
      activeCoupons[0].usesCount += Math.max(1, Math.round(tickOrders * 0.35));
    }
  }

  const paidShare =
    campaignDailyTotal > 0 && rawDailyVisits > 0
      ? Math.min(0.85, campaignDailyTotal / rawDailyVisits)
      : 0;
  const sumCampBase = Math.max(
    1,
    activeTodayCampaigns.reduce((s, c) => s + c.dailyVisitsBase, 0)
  );

  const nextCampaigns: ActiveCampaign[] = prev.activeCampaigns.map((camp) => {
    if (camp.endDay < prev.day) return camp;
    const share = camp.dailyVisitsBase / sumCampBase;
    const addVisits = Math.round(tickCampaignVisits * share);
    const addRev = tickRevenue > 0 && paidShare > 0 ? tickRevenue * paidShare * share : 0;
    return {
      ...camp,
      visitsGenerated: camp.visitsGenerated + addVisits,
      estimatedRevenue: Math.round((camp.estimatedRevenue + addRev) * 100) / 100,
    };
  });

  currentToday.revenue = Math.round((currentToday.revenue + tickRevenue) * 100) / 100;
  currentToday.cogs = Math.round((currentToday.cogs + tickCogs) * 100) / 100;
  currentToday.shippingVarCost =
    Math.round((currentToday.shippingVarCost + tickShipping) * 100) / 100;
  currentToday.orders += tickOrders;
  currentToday.units += tickUnits;
  currentToday.visits += tickVisits;
  currentToday.missedStockouts += tickMissedStockouts;
  currentToday.campaignVisitsTotal += tickCampaignVisits;

  stats.totalRevenue = Math.round((stats.totalRevenue + tickRevenue) * 100) / 100;
  stats.totalOrders += tickOrders;
  stats.totalUnitsSold += tickUnits;
  stats.stockoutMissedSales += tickMissedStockouts;

  const hasStockAfter = allProducts.some(
    (p) => inventory[p.id]?.listed && inventory[p.id]?.quantity > 0
  );
  if (hadStockBefore && !hasStockAfter) {
    toasts.push({
      id: `stockout_${prev.day}_${nextMinuteOfDay}`,
      title: 'Stock esgotado na loja online',
      detail:
        'Acabaste de vender a última unidade disponível! Compra mais stock para não perderes vendas.',
      tone: 'warning',
    });
  }

  return {
    nextState: {
      ...prev,
      currentMinuteOfDay: nextMinuteOfDay,
      todayProgress: currentToday,
      cash,
      brandAwareness,
      emailSubscribers,
      inventory,
      shipments,
      coupons,
      activeCampaigns: nextCampaigns,
      cashLedger,
      recentOrders:
        newOrders.length > 0
          ? [...newOrders, ...prev.recentOrders].slice(0, 28)
          : prev.recentOrders,
      reviews:
        newReviews.length > 0 ? [...newReviews, ...prev.reviews].slice(0, 18) : prev.reviews,
      stats,
    },
    newOrders,
    toasts,
    hadSale: tickOrders > 0,
  };
}

export interface DayTickResult {
  nextState: GameState;
  toasts: NotificationToast[];
  hadSale: boolean;
  hadAchievement: boolean;
}

export function advanceSimulationDay(prev: GameState): DayTickResult {
  const toasts: NotificationToast[] = [];
  let hadAchievement = false;

  // 0. If player advances early before closing hour, finish simulating remaining shift hours
  const schedule = getWorkSchedule(prev);
  const closeMin = schedule.closeHour * 60;
  let working = prev;
  let curMin = working.currentMinuteOfDay ?? schedule.openHour * 60;
  let hadRemainingSale = false;

  while (curMin < closeMin) {
    const step = Math.min(30, closeMin - curMin);
    const nextM = curMin + step;
    const tick = simulateIntradayTick(working, step, nextM);
    working = tick.nextState;
    if (tick.hadSale) hadRemainingSale = true;
    if (tick.toasts.length > 0) toasts.push(...tick.toasts);
    curMin = nextM;
  }

  const closingDay = working.day;
  const nextDay = closingDay + 1;
  const today: TodayProgress =
    working.todayProgress && working.todayProgress.day === closingDay
      ? working.todayProgress
      : createEmptyTodayProgress(closingDay);

  const allProducts = getAllProducts(working);
  const inventory: Record<string, InventoryItem> = {};
  for (const key of Object.keys(working.inventory)) {
    inventory[key] = { ...working.inventory[key] };
  }

  let cash = working.cash;
  let xp = working.xp;
  let brandAwareness = working.brandAwareness;
  let customerRating = working.customerRating;
  let monthProfitAccumulator = working.monthProfitAccumulator ?? 0;
  let accruedPayroll = working.accruedPayroll ?? 0;
  const taxHistory = [...(working.taxHistory ?? [])];
  const payrollHistory: PayrollRecord[] = [...(working.payrollHistory ?? [])];
  const stats = { ...working.stats };
  const marketPriceFactors = { ...working.marketPriceFactors };
  const newTx: CashTransaction[] = [];
  const closingCal = getCalendarDate(closingDay);

  // 1. Settle end-of-day returns, fixed costs, variable shipping, and loans for closingDay
  const dispatchCapacity = getDailyDispatchCapacity(working);
  const activeCarrier = getActiveCarrier(working);
  const delayedCount = Math.max(0, today.orders - dispatchCapacity);
  stats.delayedOrders += delayedCount;

  const baseReturnRate = Math.max(
    0.01,
    0.045 -
      working.staffLevels.suporte * 0.006 -
      working.purchasedWarehouseUpgrades.reduce((acc, id) => {
        const u = WAREHOUSE_UPGRADES.find((d) => d.id === id);
        return acc + (u ? u.returnReduction : 0);
      }, 0)
  );
  const returnRefunds = Math.round(today.revenue * baseReturnRate * 100) / 100;
  const netSalesRevenue = Math.max(0, Math.round((today.revenue - returnRefunds) * 100) / 100);

  if (returnRefunds > 0) {
    cash = Math.round((cash - returnRefunds) * 100) / 100;
    stats.totalRevenue = Math.max(0, Math.round((stats.totalRevenue - returnRefunds) * 100) / 100);
    newTx.push(
      createCashTx(
        closingDay,
        'outros',
        'Devoluções de Clientes',
        `Taxa de devolução ${(baseReturnRate * 100).toFixed(1)}% sobre vendas de ${closingCal.shortDateLabel}`,
        -returnRefunds,
        cash
      )
    );
  }

  if (delayedCount > 0) {
    customerRating = Math.max(2.2, customerRating - 0.08);
  } else if (today.orders > 0) {
    const ratingCap = Math.min(
      5.0,
      4.3 + working.staffLevels.suporte * 0.14 + activeCarrier.ratingBonus
    );
    customerRating = Math.min(ratingCap, customerRating + 0.03);
  }
  customerRating = Math.round(customerRating * 100) / 100;

  const marketingEfficiency = 1 + working.staffLevels.marketing * 0.16;
  const activeTodayCamps = working.activeCampaigns.filter((c) => c.endDay >= closingDay);
  if (activeTodayCamps.length > 0) {
    for (const camp of activeTodayCamps) {
      brandAwareness = Math.min(100, brandAwareness + camp.brandAwarenessPerDay * marketingEfficiency);
    }
  } else if (brandAwareness > 6) {
    brandAwareness = Math.max(6, brandAwareness - 0.16);
  }
  brandAwareness = Math.round(brandAwareness * 10) / 10;

  const fixedCosts = getDailyFixedCosts(working);
  const nextLoans = [];
  let loanPaidToday = 0;

  for (const loan of working.loans) {
    const payment = Math.min(loan.remainingBalance, loan.dailyPayment);
    loanPaidToday += payment;
    const rem = Math.round((loan.remainingBalance - payment) * 100) / 100;
    const daysLeft = loan.daysLeft - 1;
    if (rem > 0.5 && daysLeft > 0) {
      nextLoans.push({ ...loan, remainingBalance: rem, daysLeft });
    } else {
      toasts.push({
        id: `loan_done_${closingDay}_${loan.id}`,
        title: 'Empréstimo liquidado',
        detail: `${loan.name} foi totalmente pago.`,
        tone: 'success',
      });
    }
  }

  const dailyOperatingExpenses =
    Math.round(
      (fixedCosts.warehouseRent +
        fixedCosts.warehouseUpgrades +
        fixedCosts.storeHosting +
        fixedCosts.carrierFixed +
        fixedCosts.marketsCompliance +
        fixedCosts.overtimeCost +
        loanPaidToday +
        today.shippingVarCost) *
        100
    ) / 100;

  if (dailyOperatingExpenses > 0) {
    cash = Math.round((cash - dailyOperatingExpenses) * 100) / 100;
    const parts: string[] = [];
    if (fixedCosts.warehouseRent > 0) parts.push(`Renda ${formatCurrency(fixedCosts.warehouseRent)}`);
    if (fixedCosts.warehouseUpgrades > 0)
      parts.push(`Equip. ${formatCurrency(fixedCosts.warehouseUpgrades)}`);
    if (fixedCosts.storeHosting > 0) parts.push(`Loja ${formatCurrency(fixedCosts.storeHosting)}`);
    if (fixedCosts.carrierFixed > 0) parts.push(`Transp. ${formatCurrency(fixedCosts.carrierFixed)}`);
    if (fixedCosts.marketsCompliance > 0)
      parts.push(`Mercados ${formatCurrency(fixedCosts.marketsCompliance)}`);
    if (fixedCosts.overtimeCost > 0)
      parts.push(`Horas Extra ${formatCurrency(fixedCosts.overtimeCost, 2)}`);
    if (loanPaidToday > 0) parts.push(`Crédito ${formatCurrency(loanPaidToday, 2)}`);
    if (today.shippingVarCost > 0) parts.push(`Envios ${formatCurrency(today.shippingVarCost, 2)}`);

    newTx.push(
      createCashTx(
        closingDay,
        'custos_fixos',
        `Custos Operacionais (${closingCal.shortDateLabel})`,
        parts.join(' · '),
        -dailyOperatingExpenses,
        cash
      )
    );
  }

  // 1b. Accrue monthly payroll daily and settle on the 28th of every calendar month
  const payrollInfo = getMonthlyPayroll(working);
  if (fixedCosts.dailyPayrollAccrual > 0) {
    accruedPayroll = Math.round((accruedPayroll + fixedCosts.dailyPayrollAccrual) * 100) / 100;
  }

  let payrollPaidToday = 0;
  if (closingCal.isPayrollDay) {
    payrollPaidToday = Math.round(accruedPayroll * 100) / 100;
    if (payrollPaidToday > 0) {
      cash = Math.round((cash - payrollPaidToday) * 100) / 100;
      const monthLabel = `${closingCal.monthName} ${closingCal.year}`;
      const scale =
        payrollInfo.totalMonthly > 0 ? payrollPaidToday / payrollInfo.totalMonthly : 1;
      const breakdown: PayrollBreakdownItem[] = payrollInfo.breakdown.map((item) => ({
        ...item,
        amount: Math.round(item.amount * scale * 100) / 100,
      }));

      payrollHistory.unshift({
        id: `pay_${closingDay}_${closingCal.isoDate}`,
        monthLabel,
        dayPaid: closingDay,
        dateLabel: closingCal.shortDateLabel,
        totalPaid: payrollPaidToday,
        staffCount: payrollInfo.staffCount,
        breakdown,
      });

      newTx.push(
        createCashTx(
          closingDay,
          'custos_fixos',
          `Folha de Pagamentos — ${monthLabel}`,
          `${payrollInfo.staffCount} ${
            payrollInfo.staffCount === 1 ? 'colaborador' : 'colaboradores'
          } · Dia 28 (${closingCal.shortDateLabel})`,
          -payrollPaidToday,
          cash
        )
      );

      toasts.push({
        id: `payroll_${closingDay}`,
        title: `Folha de Pagamentos — ${monthLabel}`,
        detail: `Salários processados em ${closingCal.shortDateLabel}: -${formatCurrency(
          payrollPaidToday,
          2
        )} (${payrollInfo.staffCount} ${
          payrollInfo.staffCount === 1 ? 'colaborador' : 'colaboradores'
        }).`,
        tone: 'info',
      });
    }
    accruedPayroll = 0;
  }

  const operatingExpenses = Math.round((dailyOperatingExpenses + payrollPaidToday) * 100) / 100;
  const dayNetProfit = Math.round((netSalesRevenue - today.cogs - operatingExpenses) * 100) / 100;
  monthProfitAccumulator = Math.round((monthProfitAccumulator + dayNetProfit) * 100) / 100;
  stats.totalProfit = Math.round((stats.totalProfit + dayNetProfit) * 100) / 100;
  xp += today.orders * 4 + Math.floor(netSalesRevenue / 150) + 10;

  // 2. Monthly Corporate Tax & Investor Dividends Settlement (real last day of each calendar month)
  if (closingCal.isLastDayOfMonth) {
    const monthNumber = (closingCal.year - 2026) * 12 + closingCal.monthIndex + 1;
    const monthLabel = `${closingCal.monthName} ${closingCal.year}`;
    const taxableProfit = Math.max(0, monthProfitAccumulator);
    const taxPaid = Math.round(taxableProfit * CORPORATE_TAX_RATE * 100) / 100;
    const investorEquity = Math.max(0, 100 - (working.founderEquityPercent ?? 100));
    const afterTaxProfit = Math.max(0, taxableProfit - taxPaid);
    const investorDividends =
      Math.round(afterTaxProfit * (investorEquity / 100) * 0.25 * 100) / 100;

    if (taxPaid > 0 || investorDividends > 0) {
      cash = Math.round((cash - taxPaid - investorDividends) * 100) / 100;
      stats.totalTaxesPaid = Math.round(((stats.totalTaxesPaid ?? 0) + taxPaid) * 100) / 100;
      newTx.push(
        createCashTx(
          closingDay,
          'impostos',
          `Fecho Fiscal — ${monthLabel}`,
          `IRC (18%): ${formatCurrency(taxPaid)}${
            investorDividends > 0 ? ` · Dividendos: ${formatCurrency(investorDividends)}` : ''
          }`,
          -(taxPaid + investorDividends),
          cash
        )
      );
      toasts.push({
        id: `tax_${closingDay}`,
        title: `Fecho Contabilístico — ${monthLabel}`,
        detail: `IRC pago: ${formatCurrency(taxPaid)}${
          investorDividends > 0 ? ` · Dividendos investidores: ${formatCurrency(investorDividends)}` : ''
        }.`,
        tone: 'info',
      });
    }

    taxHistory.unshift({
      monthNumber,
      monthLabel,
      dayPaid: closingDay,
      taxableProfit,
      taxPaid,
      investorDividends,
    });
    monthProfitAccumulator = 0;
  }

  const financialRecord: DailyFinancialRecord = {
    day: closingDay,
    revenue: netSalesRevenue,
    cogs: Math.round(today.cogs * 100) / 100,
    marketingSpend: 0,
    operatingExpenses,
    netProfit: dayNetProfit,
    orders: today.orders,
    visits: today.visits,
    cashEnd: cash,
  };

  // 3. Prepare Next Day — supplier price drift, competitors, shipments, WMS, events, dilemmas
  if (nextDay % 3 === 0) {
    for (const prod of PRODUCTS) {
      const current = marketPriceFactors[prod.id] ?? 1;
      const drift = (Math.random() - 0.5) * 0.08;
      const meanReversion = (1.0 - current) * 0.25;
      const updated = Math.min(1.22, Math.max(0.82, current + drift + meanReversion));
      marketPriceFactors[prod.id] = Math.round(updated * 100) / 100;
    }
  }

  const competitors = (working.competitors ?? INITIAL_COMPETITORS).map((comp) => {
    if (comp.acquired) return comp;
    const growth = 1 + (Math.random() - 0.44) * 0.03;
    const activePromo =
      nextDay % 11 === 0 ? Math.random() < 0.35 : comp.activePromo && Math.random() < 0.72;
    const newDailyRev = Math.max(250, Math.round(comp.dailyRevenue * growth));
    return {
      ...comp,
      dailyRevenue: newDailyRev,
      activePromo,
      acquisitionPrice: Math.max(9000, Math.round(newDailyRev * 38)),
    };
  });

  const capacity = getWarehouseCapacity(working);
  const remainingShipments = [];
  let usedSlots = 0;
  for (const prod of allProducts) {
    const it = inventory[prod.id];
    if (it && it.quantity > 0) usedSlots += it.quantity * prod.slotSize;
  }

  for (const ship of working.shipments) {
    const arrivesAtOpening =
      ship.arrivalDay < nextDay ||
      (ship.arrivalDay === nextDay &&
        (ship.arrivalMinute === undefined || ship.arrivalMinute <= schedule.openHour * 60));

    if (arrivesAtOpening) {
      const prod = getProductById(working, ship.productId);
      if (!prod) continue;
      const neededSlots = ship.quantity * prod.slotSize;
      if (usedSlots + neededSlots <= capacity) {
        const item = inventory[prod.id];
        if (item) {
          const prevQty = item.quantity;
          const newQty = prevQty + ship.quantity;
          const newAvgCost =
            newQty > 0
              ? (prevQty * item.avgCost + ship.quantity * ship.unitCost) / newQty
              : ship.unitCost;
          item.quantity = newQty;
          item.avgCost = Math.round(newAvgCost * 100) / 100;
          if (prevQty === 0) {
            item.listed = true;
          }
          usedSlots += neededSlots;
          toasts.push({
            id: `arr_${nextDay}_${ship.id}`,
            title: `Stock recebido (${ship.quantity}x ${prod.name})`,
            detail: `Já disponível no armazém para venda na loja online.`,
            tone: 'success',
          });
        }
      } else {
        remainingShipments.push({ ...ship, arrivalDay: nextDay + 1, arrivalMinute: undefined });
        toasts.push({
          id: `dock_${nextDay}_${ship.id}`,
          title: 'Armazém sem espaço para entrega',
          detail: `${ship.quantity}x ${prod.name} ficou retido no cais. Faz upgrade ao armazém!`,
          tone: 'warning',
        });
      }
    } else {
      remainingShipments.push(ship);
    }
  }

  if (hasAutoRestock(working)) {
    const logTier = getSupplierLogisticsTier(working.supplierLogisticsLevel ?? 1);
    const incomingSlots = remainingShipments.reduce((acc, s) => {
      const p = getProductById(working, s.productId);
      return acc + (p ? p.slotSize * s.quantity : 0);
    }, 0);
    let projectedSlots = usedSlots + incomingSlots;

    for (const prod of allProducts) {
      const item = inventory[prod.id];
      if (!item || item.autoRestockThreshold <= 0 || item.autoRestockQty <= 0) continue;
      const alreadyInTransit = remainingShipments.some((s) => s.productId === prod.id);
      if (item.quantity <= item.autoRestockThreshold && !alreadyInTransit) {
        const qty = item.autoRestockQty;
        const slotsReq = qty * prod.slotSize;
        const unitCost = getSupplierUnitPrice(working, prod, qty);
        const totalCost = Math.round(unitCost * qty * 100) / 100;
        if (projectedSlots + slotsReq <= capacity && cash >= totalCost + 250) {
          cash = Math.round((cash - totalCost) * 100) / 100;
          projectedSlots += slotsReq;
          newTx.push(
            createCashTx(
              nextDay,
              'stock',
              `Auto-Reposição WMS (${qty}x ${prod.name})`,
              `Encomenda automática desencadeada por stock baixo`,
              -totalCost,
              cash
            )
          );
          const wmsSameDay = logTier.standardDays === 0;
          remainingShipments.push({
            id: `auto_${nextDay}_${prod.id}_${Math.floor(Math.random() * 999)}`,
            productId: prod.id,
            quantity: qty,
            unitCost,
            totalCost,
            orderDay: nextDay,
            arrivalDay: wmsSameDay ? nextDay : nextDay + logTier.standardDays,
            arrivalMinute: wmsSameDay
              ? Math.min(schedule.closeHour * 60, schedule.openHour * 60 + logTier.standardHours * 60)
              : undefined,
            express: false,
          });
        }
      }
    }
  }

  let activeEvent = working.activeEvent;
  if (activeEvent && activeEvent.endDay < nextDay) {
    activeEvent = null;
  }
  if (!activeEvent && nextDay >= 4 && Math.random() < 0.16) {
    const chosen = pickRandom(MARKET_EVENTS);
    activeEvent = {
      eventId: chosen.id,
      title: chosen.title,
      description: chosen.description,
      startDay: nextDay,
      endDay: nextDay + chosen.durationDays - 1,
      demandMultipliers: chosen.demandMultipliers,
      supplierCostMultiplier: chosen.supplierCostMultiplier,
      trafficMultiplier: chosen.trafficMultiplier,
      positive: chosen.positive,
    };
    toasts.push({
      id: `evt_${nextDay}_${chosen.id}`,
      title: `Evento de Mercado: ${chosen.title}`,
      detail: chosen.description,
      tone: chosen.positive ? 'info' : 'warning',
    });
  }

  let activeDilemma = working.activeDilemma ?? null;
  let lastDilemmaDay = working.lastDilemmaDay ?? 0;
  if (!activeDilemma && nextDay >= 5 && nextDay - lastDilemmaDay >= 8 && Math.random() < 0.35) {
    const eligible = CEO_DILEMMAS.filter((d) => working.companyLevel >= d.minCompanyLevel);
    if (eligible.length > 0) {
      activeDilemma = pickRandom(eligible);
      lastDilemmaDay = nextDay;
      toasts.push({
        id: `dil_${nextDay}_${activeDilemma.id}`,
        title: `Decisão de CEO: ${activeDilemma.title}`,
        detail: 'Tens uma decisão estratégica à espera de resposta na Visão Geral ou Mercado.',
        tone: 'info',
      });
    }
  }

  const nextCampaigns: ActiveCampaign[] = working.activeCampaigns.filter(
    (c) => c.endDay >= nextDay
  );

  const provisionalState: GameState = {
    ...working,
    day: nextDay,
    workSchedule: schedule,
    currentMinuteOfDay: schedule.openHour * 60,
    todayProgress: createEmptyTodayProgress(nextDay),
    cash,
    xp,
    companyLevel: getCompanyLevelFromXp(xp),
    brandAwareness,
    customerRating,
    inventory,
    marketPriceFactors,
    shipments: remainingShipments,
    activeCampaigns: nextCampaigns,
    pendingEmailBoostVisits: 0,
    competitors,
    activeDilemma,
    lastDilemmaDay,
    monthProfitAccumulator,
    taxHistory: taxHistory.slice(0, 12),
    accruedPayroll,
    payrollHistory: payrollHistory.slice(0, 24),
    activeEvent,
    loans: nextLoans,
    financialHistory: [...working.financialHistory.slice(-44), financialRecord],
    cashLedger: [...newTx.reverse(), ...(working.cashLedger ?? [])].slice(0, 100),
    stats,
  };

  // Check Achievements
  const unlocked = [...provisionalState.unlockedAchievements];
  for (const ach of ACHIEVEMENTS) {
    if (unlocked.includes(ach.id)) continue;
    const currentVal = getAchievementCurrentValue(provisionalState, ach);
    if (currentVal >= ach.targetValue) {
      unlocked.push(ach.id);
      provisionalState.cash = Math.round((provisionalState.cash + ach.rewardCash) * 100) / 100;
      provisionalState.xp += ach.rewardXp;
      provisionalState.cashLedger = [
        createCashTx(
          nextDay,
          'outros',
          `Prémio de Conquista: ${ach.title}`,
          `Recompensa automática de marco atingido`,
          ach.rewardCash,
          provisionalState.cash
        ),
        ...provisionalState.cashLedger,
      ].slice(0, 100);
      hadAchievement = true;
      toasts.push({
        id: `ach_${nextDay}_${ach.id}`,
        title: `Conquista desbloqueada: ${ach.title}`,
        detail: `Prémio recebido: ${formatCurrency(ach.rewardCash)} e +${ach.rewardXp} XP.`,
        tone: 'success',
      });
    }
  }

  provisionalState.unlockedAchievements = unlocked;
  const newLevel = getCompanyLevelFromXp(provisionalState.xp);
  if (newLevel > working.companyLevel) {
    provisionalState.companyLevel = newLevel;
    toasts.push({
      id: `lvl_${nextDay}_${newLevel}`,
      title: `Empresa subiu para Nível ${newLevel}`,
      detail: 'Novos produtos, mercados internacionais, campanhas e rondas de investimento desbloqueados.',
      tone: 'success',
    });
  }

  return {
    nextState: provisionalState,
    toasts,
    hadSale: today.orders > 0 || hadRemainingSale,
    hadAchievement,
  };
}
