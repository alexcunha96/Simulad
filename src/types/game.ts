export type ProductCategory =
  | 'eletronica'
  | 'moda'
  | 'casa'
  | 'desporto'
  | 'mobilidade';

export type MarketingChannel = 'redes_sociais' | 'radio' | 'tv';

export type SimulationSpeed = 0 | 1 | 2 | 4;

export type NavSection =
  | 'visao_geral'
  | 'fornecedores'
  | 'armazem'
  | 'loja'
  | 'publicidade'
  | 'mercado'
  | 'gestao'
  | 'imperio'
  | 'conquistas';

export interface ProductDef {
  id: string;
  name: string;
  category: ProductCategory;
  description: string;
  supplierPrice: number;
  suggestedPrice: number;
  slotSize: number; // Espaço ocupado no armazém por unidade
  baseDemand: number; // Procura relativa base
  quality: number; // 1-5
  unlockLevel: number;
  isPrivateLabel?: boolean;
  ecoPackaging?: boolean;
  iconKey:
    | 'headphones'
    | 'watch'
    | 'keyboard'
    | 'camera'
    | 'sneakers'
    | 'backpack'
    | 'sunglasses'
    | 'coffee'
    | 'lamp'
    | 'chair'
    | 'bottle'
    | 'bike'
    | 'car'
    | 'motorcycle'
    | 'scooter'
    | 'phone'
    | 'console'
    | 'laptop'
    | 'drone'
    | 'jacket'
    | 'bag'
    | 'vacuum'
    | 'tv'
    | 'racket';
}

export interface InventoryItem {
  productId: string;
  quantity: number;
  avgCost: number;
  sellingPrice: number;
  listed: boolean;
  flashSale: boolean; // -20% de desconto na loja
  autoRestockThreshold: number; // 0 = desativado (requer WMS)
  autoRestockQty: number;
  totalUnitsSold: number;
  totalRevenue: number;
}

export interface IncomingShipment {
  id: string;
  productId: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  orderDay: number;
  arrivalDay: number;
  arrivalMinute?: number; // minutos desde 00:00 quando chega durante o turno
  express: boolean;
}

export interface SupplierLogisticsTier {
  level: number;
  name: string;
  description: string;
  upgradeCost: number;
  minCompanyLevel: number;
  standardDays: number; // 0 = no próprio dia (usa standardHours)
  standardHours: number;
  expressDays: number; // 0 = no próprio dia (usa expressHours)
  expressHours: number; // 0 = entrega imediata no armazém
  expressSurcharge: number; // ex: 0.15 = +15%
  costDiscount: number; // ex: 0.04 = -4% no preço base dos fornecedores
  speedSummary: string;
}

export interface WarehouseTier {
  level: number;
  name: string;
  description: string;
  capacity: number; // Total de slots
  dailyRent: number;
  upgradeCost: number;
  baseDispatchLimit: number; // Encomendas expedidas por dia sem operadores
  imageVariant: 'garage' | 'automated';
}

export interface WarehouseUpgradeDef {
  id: string;
  name: string;
  description: string;
  cost: number;
  dailyUpkeep: number;
  minWarehouseLevel: number;
  effectLabel: string;
  dispatchBonus: number;
  returnReduction: number;
  capacityMultiplierBonus?: number;
  unlocksAutoRestock?: boolean;
}

export interface CarrierContractDef {
  id: string;
  name: string;
  description: string;
  setupCost: number;
  dailyFixedCost: number;
  costPerOrder: number;
  deliverySpeedLabel: string;
  ratingBonus: number;
  conversionMultiplier: number;
  minWarehouseLevel: number;
}

export interface InternationalMarketDef {
  id: string;
  country: string;
  regionLabel: string;
  description: string;
  unlockCost: number;
  dailyComplianceCost: number;
  trafficMultiplierBonus: number; // ex: +0.35 = +35% tráfego
  avgOrderValueBonus: number; // ex: 1.05
  minCompanyLevel: number;
}

export interface StoreTier {
  level: number;
  name: string;
  description: string;
  upgradeCost: number;
  dailyHostingCost: number;
  conversionRate: number;
  organicDailyVisits: number;
  maxDailyTraffic: number;
  seoBonus: number;
}

export interface StoreBrandConfig {
  name: string;
  slogan: string;
  domain: string;
  accentColor: string;
  freeShippingThreshold: number;
}

export interface MarketingCampaignDef {
  id: string;
  channel: MarketingChannel;
  name: string;
  description: string;
  cost: number;
  durationDays: number;
  dailyVisits: number;
  brandAwarenessGain: number;
  minCompanyLevel: number;
  supportsCategoryTarget: boolean;
}

export interface ActiveCampaign {
  instanceId: string;
  campaignId: string;
  channel: MarketingChannel;
  name: string;
  targetCategory: ProductCategory | 'todas';
  startDay: number;
  endDay: number;
  totalDays: number;
  cost: number;
  dailyVisitsBase: number;
  brandAwarenessPerDay: number;
  visitsGenerated: number;
  estimatedRevenue: number;
}

export interface DiscountCoupon {
  id: string;
  code: string;
  discountPercent: number; // 5 a 25
  active: boolean;
  usesCount: number;
  createdDay: number;
}

export interface EmailCampaignDef {
  id: string;
  name: string;
  description: string;
  cost: number;
  cooldownDays: number;
  openRate: number; // percentagem da lista que visita a loja
  brandAwarenessGain: number;
  minSubscribers: number;
}

export interface CompetitorState {
  id: string;
  name: string;
  strategy: 'Low-Cost' | 'Premium' | 'Especialista Tech' | 'Generalista';
  description: string;
  dailyRevenue: number;
  rating: number;
  brandPower: number; // 0-100
  acquired: boolean;
  acquisitionPrice: number;
  acquiredDay?: number;
  activePromo: boolean;
  subscribersBonus: number;
  organicVisitsBonus: number;
}

export interface CeoDilemmaOption {
  id: string;
  label: string;
  detail: string;
  cashDelta: number;
  ratingDelta: number;
  brandDelta: number;
  xpDelta: number;
  subscribersDelta?: number;
  outcomeText: string;
}

export interface CeoDilemmaDef {
  id: string;
  title: string;
  category: string;
  description: string;
  minCompanyLevel: number;
  options: CeoDilemmaOption[];
}

export interface ResolvedDilemmaRecord {
  day: number;
  title: string;
  chosenLabel: string;
  outcomeText: string;
}

export interface InvestorRoundDef {
  id: string;
  name: string;
  investorName: string;
  description: string;
  equityPercent: number; // ex: 10 = 10%
  minValuation: number;
  minCompanyLevel: number;
  cashMultiplierOfValuation: number; // ex: 0.12 -> recebe 12% da valuation (ou mínimo)
  minCashOffer: number;
}

export interface CompletedInvestorRound {
  roundId: string;
  name: string;
  investorName: string;
  equityPercent: number;
  cashRaised: number;
  day: number;
}

export interface TaxRecord {
  monthNumber: number;
  monthLabel?: string;
  dayPaid: number;
  taxableProfit: number;
  taxPaid: number;
  investorDividends: number;
}

export interface PayrollBreakdownItem {
  roleId: StaffRoleDef['id'] | ExecutiveRoleId;
  roleName: string;
  level: number;
  amount: number;
}

export interface PayrollRecord {
  id: string;
  monthLabel: string;
  dayPaid: number;
  dateLabel: string;
  totalPaid: number;
  staffCount: number;
  breakdown: PayrollBreakdownItem[];
}

export interface StaffRoleDef {
  id: 'armazem' | 'marketing' | 'compras' | 'suporte';
  name: string;
  roleTitle: string;
  description: string;
  maxLevel: number;
  hireCostBase: number;
  dailySalaryPerLevel: number;
  effectPerLevelLabel: string;
}

export interface MarketEventDef {
  id: string;
  title: string;
  description: string;
  durationDays: number;
  demandMultipliers: Partial<Record<ProductCategory | 'all', number>>;
  supplierCostMultiplier: number;
  trafficMultiplier: number;
  positive: boolean;
}

export interface ActiveMarketEvent {
  eventId: string;
  title: string;
  description: string;
  startDay: number;
  endDay: number;
  demandMultipliers: Partial<Record<ProductCategory | 'all', number>>;
  supplierCostMultiplier: number;
  trafficMultiplier: number;
  positive: boolean;
}

export interface LoanOfferDef {
  id: string;
  name: string;
  description: string;
  principal: number;
  interestRate: number;
  durationDays: number;
  minCompanyLevel: number;
}

export interface ActiveLoan {
  id: string;
  offerId: string;
  name: string;
  principal: number;
  remainingBalance: number;
  dailyPayment: number;
  daysLeft: number;
}

export interface DailyFinancialRecord {
  day: number;
  revenue: number;
  cogs: number;
  marketingSpend: number;
  operatingExpenses: number;
  netProfit: number;
  orders: number;
  visits: number;
  cashEnd: number;
}

export interface CashTransaction {
  id: string;
  day: number;
  category:
    | 'vendas'
    | 'custos_fixos'
    | 'stock'
    | 'publicidade'
    | 'upgrades'
    | 'impostos'
    | 'financiamento'
    | 'outros';
  label: string;
  detail: string;
  amount: number; // positivo = entrada, negativo = saída
  balanceAfter: number;
}

export interface CustomerOrder {
  id: string;
  day: number;
  timeLabel?: string;
  customerName: string;
  city: string;
  country: string;
  productId: string;
  productName: string;
  quantity: number;
  totalPrice: number;
  profit: number;
  channelSource: 'Organico' | 'Redes Sociais' | 'Radio' | 'Televisao' | 'Email';
  delayed: boolean;
}

export interface TodayProgress {
  day: number;
  revenue: number;
  cogs: number;
  shippingVarCost: number;
  orders: number;
  units: number;
  visits: number;
  missedStockouts: number;
  campaignVisitsTotal: number;
  emailVisitsApplied: boolean;
}

export interface CustomerReview {
  id: string;
  day: number;
  customerName: string;
  city: string;
  productName: string;
  rating: number;
  comment: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCash: number;
  rewardXp: number;
  targetValue: number;
  unit: string;
  metricKey:
    | 'totalOrders'
    | 'totalRevenue'
    | 'warehouseLevel'
    | 'storeLevel'
    | 'brandAwareness'
    | 'tvCampaigns'
    | 'radioCampaigns'
    | 'socialCampaigns'
    | 'staffTotal'
    | 'rating'
    | 'cash'
    | 'productsSoldVariety'
    | 'privateLabelCount'
    | 'unlockedMarketsCount'
    | 'acquiredCompetitorsCount'
    | 'valuation';
}

export interface NotificationToast {
  id: string;
  title: string;
  detail: string;
  tone: 'info' | 'success' | 'warning';
}

export interface WorkSchedule {
  openHour: number; // 6..14 (ex: 9 = 09:00)
  closeHour: number; // 14..23 (ex: 18 = 18:00)
}

export type EconomicCycleId =
  | 'estavel'
  | 'expansao'
  | 'boom_tech'
  | 'inflacao'
  | 'recessao';

export interface EconomicCycleState {
  id: EconomicCycleId;
  name: string;
  description: string;
  demandMultiplier: number;
  supplierCostMultiplier: number;
  stockMarketBias: number;
  startedDay: number;
  nextReviewDay: number;
}

export interface PhysicalStoreDef {
  id: string;
  city: string;
  country: string;
  district: string;
  description: string;
  openCost: number;
  dailyRent: number;
  baseDailyRevenue: number;
  brandBonus: number;
  minCompanyLevel: number;
}

export interface OwnedPhysicalStore {
  storeId: string;
  level: number; // 1 = Pop-up, 2 = Concept, 3 = Flagship
  openedDay: number;
  totalRevenue: number;
}

export interface B2BContract {
  id: string;
  clientName: string;
  sector: string;
  productId: string;
  productName: string;
  quantity: number;
  rewardCash: number;
  rewardXp: number;
  penaltyCash: number;
  createdDay: number;
  deadlineDay: number;
  status: 'disponivel' | 'ativo' | 'concluido' | 'falhado';
}

export interface MarketStockState {
  ticker: string;
  name: string;
  sector: string;
  price: number;
  prevPrice: number;
  volatility: number;
  sharesOwned: number;
  avgBuyPrice: number;
  history: number[];
}

export interface IpoState {
  isPublic: boolean;
  ticker: string;
  ipoDay: number | null;
  totalShares: number;
  publicFloatPercent: number;
  sharePrice: number;
  priceHistory: { day: number; price: number }[];
  totalRaisedInIpo: number;
  marketStocks: MarketStockState[];
}

export interface VipClubState {
  active: boolean;
  monthlyFee: number; // 4.99, 7.99, 11.99
  members: number;
  totalRevenue: number;
  lastBillingMonthKey: string | null;
}

export interface MobileAppTierDef {
  level: number;
  name: string;
  description: string;
  cost: number;
  dailyUpkeep: number;
  organicVisitsBonus: number;
  conversionBonus: number;
  minCompanyLevel: number;
}

export interface FactoryTierDef {
  level: number;
  name: string;
  description: string;
  cost: number;
  dailyUpkeep: number;
  costDiscount: number; // desconto adicional nos fornecedores/fabrico
  dailyAutoUnits: number; // unidades produzidas automaticamente por dia
  minCompanyLevel: number;
}

export interface ResearchProjectDef {
  id: string;
  name: string;
  description: string;
  cost: number;
  durationDays: number;
  effectLabel: string;
  minFactoryLevel: number;
  unlocksProduct?: ProductDef;
  demandBonus?: number;
  costDiscountBonus?: number;
  returnReductionBonus?: number;
  dispatchBonusPercent?: number;
}

export interface ActiveResearch {
  projectId: string;
  startDay: number;
  endDay: number;
}

export interface HeadquartersTierDef {
  level: number;
  name: string;
  description: string;
  cost: number;
  dailyUpkeep: number;
  maxExecutives: number;
  valuationBonus: number;
  minCompanyLevel: number;
}

export type ExecutiveRoleId = 'cfo' | 'cmo' | 'coo' | 'cto';

export interface ExecutiveDef {
  id: ExecutiveRoleId;
  title: string;
  name: string;
  description: string;
  hireCost: number;
  monthlySalary: number;
  effectLabel: string;
  minHqLevel: number;
}

export interface AnnualGoalState {
  year: number;
  targetRevenue: number;
  targetOrders: number;
  yearRevenue: number;
  yearOrders: number;
  rewardCash: number;
  rewardXp: number;
  claimed: boolean;
}

export interface EmpireState {
  physicalStores: OwnedPhysicalStore[];
  b2bContracts: B2BContract[];
  completedB2BCount: number;
  ipo: IpoState;
  vipClub: VipClubState;
  mobileAppLevel: number; // 0..3
  factoryLevel: number; // 0..3
  factoryProductId: string | null;
  completedResearch: string[];
  activeResearch: ActiveResearch | null;
  hqLevel: number; // 0..3
  hiredExecutives: ExecutiveRoleId[];
  annualGoal: AnnualGoalState;
  completedAnnualGoalsCount: number;
  economicCycle: EconomicCycleState;
}

export interface GameState {
  day: number;
  workSchedule: WorkSchedule;
  currentMinuteOfDay: number; // minutos desde 00:00 (ex: 540 = 09:00)
  todayProgress: TodayProgress;
  cash: number;
  xp: number;
  companyLevel: number;
  brandAwareness: number; // 0 a 100
  customerRating: number; // 1.0 a 5.0
  warehouseLevel: number;
  warehouseAnnexes?: number;
  supplierLogisticsLevel: number;
  purchasedWarehouseUpgrades: string[];
  activeCarrierId: string;
  unlockedCarriers: string[];
  unlockedMarkets: string[]; // ['pt', 'es', 'fr', 'de', 'eu']
  storeLevel: number;
  storeConfig: StoreBrandConfig;
  customProducts: ProductDef[];
  inventory: Record<string, InventoryItem>;
  marketPriceFactors: Record<string, number>;
  shipments: IncomingShipment[];
  activeCampaigns: ActiveCampaign[];
  coupons: DiscountCoupon[];
  emailSubscribers: number;
  lastEmailCampaignDay: number;
  pendingEmailBoostVisits: number;
  competitors: CompetitorState[];
  activeDilemma: CeoDilemmaDef | null;
  dilemmaHistory: ResolvedDilemmaRecord[];
  lastDilemmaDay: number;
  founderEquityPercent: number; // começa a 100%
  completedInvestorRounds: CompletedInvestorRound[];
  monthProfitAccumulator: number;
  taxHistory: TaxRecord[];
  accruedPayroll: number;
  payrollHistory: PayrollRecord[];
  staffLevels: Record<'armazem' | 'marketing' | 'compras' | 'suporte', number>;
  activeEvent: ActiveMarketEvent | null;
  loans: ActiveLoan[];
  financialHistory: DailyFinancialRecord[];
  cashLedger: CashTransaction[];
  recentOrders: CustomerOrder[];
  reviews: CustomerReview[];
  unlockedAchievements: string[];
  empire: EmpireState;
  stats: {
    totalRevenue: number;
    totalProfit: number;
    totalOrders: number;
    totalUnitsSold: number;
    totalVisits: number;
    totalMarketingSpend: number;
    totalTaxesPaid: number;
    tvCampaignsLaunched: number;
    radioCampaignsLaunched: number;
    socialCampaignsLaunched: number;
    emailCampaignsSent: number;
    stockoutMissedSales: number;
    delayedOrders: number;
  };
  soundEnabled: boolean;
  guideDismissed: boolean;
}
