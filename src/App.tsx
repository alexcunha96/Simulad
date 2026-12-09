import { ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  Crown,
  FastForward,
  Home,
  LayoutDashboard,
  Megaphone,
  Menu,
  Package,
  Pause,
  Play,
  Save,
  Settings,
  ShoppingCart,
  SkipForward,
  Store,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { AchievementsPanel } from './components/AchievementsPanel';
import { ClockScheduleControl } from './components/ClockScheduleControl';
import { EmpirePanel } from './components/EmpirePanel';
import { ManagementPanel } from './components/ManagementPanel';
import { MarketPanel } from './components/MarketPanel';
import { MarketingPanel } from './components/MarketingPanel';
import { OverviewPanel } from './components/OverviewPanel';
import {
  SaveManagerModal,
  SaveSlotEntry,
  decodeSaveCode,
} from './components/SaveManagerModal';
import {
  DEFAULT_USER_SETTINGS,
  SettingsModal,
  UserSettings,
} from './components/SettingsModal';
import { StartMenuScreen } from './components/StartMenuScreen';
import { StorePanel } from './components/StorePanel';
import { PrivateLabelDraft, SuppliersPanel } from './components/SuppliersPanel';
import { WarehousePanel } from './components/WarehousePanel';
import {
  ACHIEVEMENTS,
  CARRIER_CONTRACTS,
  INTERNATIONAL_MARKETS,
  STORE_TIERS,
  SUPPLIER_LOGISTICS_TIERS,
  WAREHOUSE_TIERS,
  WAREHOUSE_UPGRADES,
} from './data/gameData';
import {
  EXECUTIVES,
  FACTORY_TIERS,
  HEADQUARTERS_TIERS,
  IPO_MIN_COMPANY_LEVEL,
  IPO_MIN_VALUATION,
  MOBILE_APP_TIERS,
  PHYSICAL_STORES,
  PHYSICAL_STORE_LEVEL_LABELS,
  RESEARCH_PROJECTS,
  VIP_CLUB_SETUP_COST,
} from './data/empireData';
import {
  DEFAULT_WORK_SCHEDULE,
  SAVE_SLOTS_STORAGE_KEY,
  SAVE_STORAGE_KEY,
  WAREHOUSE_ANNEX_DAILY_RENT,
  WAREHOUSE_ANNEX_DISPATCH,
  WAREHOUSE_ANNEX_MIN_LEVEL,
  WAREHOUSE_ANNEX_SLOTS,
  advanceSimulationDay,
  calculateCompanyValuation,
  createCashTx,
  createEmptyTodayProgress,
  createInitialEmpireState,
  createInitialGameState,
  getCashDiagnosis,
  getEmergencyRescuePackage,
  getEmpire,
  getEmpireBonuses,
  getNextWarehouseAnnexCost,
  getSupplierDeliveryInfo,
  getSupplierUnitPrice,
  getUsedWarehouseSlots,
  getWarehouseCapacity,
  getWarehouseCapacityMultiplier,
  getWorkSchedule,
  isShiftOpen,
  simulateIntradayTick,
} from './engine/simulation';
import {
  CeoDilemmaOption,
  CompetitorState,
  EmailCampaignDef,
  ExecutiveRoleId,
  GameState,
  InvestorRoundDef,
  LoanOfferDef,
  MarketingCampaignDef,
  NavSection,
  NotificationToast,
  ProductCategory,
  ProductDef,
  SimulationSpeed,
  StaffRoleDef,
  StoreBrandConfig,
  WorkSchedule,
} from './types/game';
import {
  formatClockTime,
  formatCurrency,
  formatHour,
  getCalendarDate,
  playSound,
} from './utils/format';

function hydrateGameState(parsed: Partial<GameState>): GameState {
  const base = createInitialGameState();
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    typeof parsed.day !== 'number' ||
    !Number.isFinite(parsed.day) ||
    typeof parsed.cash !== 'number' ||
    !Number.isFinite(parsed.cash)
  ) {
    return base;
  }

  const safeDay = Math.max(1, Math.floor(parsed.day));
  const safeArr = <T,>(val: unknown, fallback: T[]): T[] => (Array.isArray(val) ? (val as T[]) : fallback);
  const safeNum = (val: unknown, fallback: number): number =>
    typeof val === 'number' && Number.isFinite(val) ? val : fallback;

  return {
    ...base,
    ...parsed,
    day: safeDay,
    cash: parsed.cash,
    xp: safeNum(parsed.xp, base.xp),
    companyLevel: Math.max(1, Math.floor(safeNum(parsed.companyLevel, base.companyLevel))),
    brandAwareness: safeNum(parsed.brandAwareness, base.brandAwareness),
    customerRating: safeNum(parsed.customerRating, base.customerRating),
    warehouseLevel: Math.max(1, Math.floor(safeNum(parsed.warehouseLevel, base.warehouseLevel))),
    warehouseAnnexes: Math.max(0, Math.floor(safeNum(parsed.warehouseAnnexes, 0))),
    storeLevel: Math.max(1, Math.floor(safeNum(parsed.storeLevel, base.storeLevel))),
    founderEquityPercent: safeNum(parsed.founderEquityPercent, base.founderEquityPercent),
    storeConfig: { ...base.storeConfig, ...(parsed.storeConfig ?? {}) },
    inventory: { ...base.inventory, ...(parsed.inventory ?? {}) },
    marketPriceFactors: { ...base.marketPriceFactors, ...(parsed.marketPriceFactors ?? {}) },
    staffLevels: { ...base.staffLevels, ...(parsed.staffLevels ?? {}) },
    stats: { ...base.stats, ...(parsed.stats ?? {}) },
    customProducts: safeArr(parsed.customProducts, base.customProducts),
    purchasedWarehouseUpgrades: safeArr(
      parsed.purchasedWarehouseUpgrades,
      base.purchasedWarehouseUpgrades
    ),
    shipments: safeArr(parsed.shipments, base.shipments),
    activeCampaigns: safeArr(parsed.activeCampaigns, base.activeCampaigns),
    loans: safeArr(parsed.loans, base.loans),
    financialHistory: safeArr(parsed.financialHistory, base.financialHistory),
    recentOrders: safeArr(parsed.recentOrders, base.recentOrders),
    reviews: safeArr(parsed.reviews, base.reviews),
    unlockedAchievements: safeArr(parsed.unlockedAchievements, base.unlockedAchievements),
    supplierLogisticsLevel: Math.max(
      1,
      Math.floor(safeNum(parsed.supplierLogisticsLevel, base.supplierLogisticsLevel))
    ),
    unlockedCarriers: safeArr(parsed.unlockedCarriers, base.unlockedCarriers),
    unlockedMarkets: safeArr(parsed.unlockedMarkets, base.unlockedMarkets),
    coupons: safeArr(parsed.coupons, base.coupons),
    competitors: safeArr(parsed.competitors, base.competitors),
    dilemmaHistory: safeArr(parsed.dilemmaHistory, base.dilemmaHistory),
    completedInvestorRounds: safeArr(
      parsed.completedInvestorRounds,
      base.completedInvestorRounds
    ),
    taxHistory: safeArr(parsed.taxHistory, base.taxHistory),
    accruedPayroll: safeNum(parsed.accruedPayroll, base.accruedPayroll),
    payrollHistory: safeArr(parsed.payrollHistory, base.payrollHistory),
    cashLedger: safeArr(parsed.cashLedger, base.cashLedger),
    workSchedule: parsed.workSchedule
      ? { ...DEFAULT_WORK_SCHEDULE, ...parsed.workSchedule }
      : base.workSchedule,
    currentMinuteOfDay: safeNum(
      parsed.currentMinuteOfDay,
      (parsed.workSchedule?.openHour ?? DEFAULT_WORK_SCHEDULE.openHour) * 60
    ),
    todayProgress:
      parsed.todayProgress && parsed.todayProgress.day === safeDay
        ? parsed.todayProgress
        : createEmptyTodayProgress(safeDay),
    empire: (() => {
      const baseEmp = createInitialEmpireState();
      const pe = parsed.empire;
      if (!pe || typeof pe !== 'object') return baseEmp;
      const rawStocks =
        pe.ipo && Array.isArray(pe.ipo.marketStocks) && pe.ipo.marketStocks.length > 0
          ? pe.ipo.marketStocks.map((st, idx) => {
              const fb = baseEmp.ipo.marketStocks[idx] ?? baseEmp.ipo.marketStocks[0];
              return {
                ...fb,
                ...st,
                history:
                  Array.isArray(st?.history) && st.history.length > 0 ? st.history : fb.history,
              };
            })
          : baseEmp.ipo.marketStocks;
      return {
        ...baseEmp,
        ...pe,
        physicalStores: safeArr(pe.physicalStores, baseEmp.physicalStores),
        b2bContracts: safeArr(pe.b2bContracts, baseEmp.b2bContracts),
        completedResearch: safeArr(pe.completedResearch, baseEmp.completedResearch),
        hiredExecutives: safeArr(pe.hiredExecutives, baseEmp.hiredExecutives),
        ipo: {
          ...baseEmp.ipo,
          ...(pe.ipo ?? {}),
          priceHistory: safeArr(pe.ipo?.priceHistory, baseEmp.ipo.priceHistory),
          marketStocks: rawStocks,
        },
        vipClub: { ...baseEmp.vipClub, ...(pe.vipClub ?? {}) },
        annualGoal: { ...baseEmp.annualGoal, ...(pe.annualGoal ?? {}) },
        economicCycle: { ...baseEmp.economicCycle, ...(pe.economicCycle ?? {}) },
      };
    })(),
  };
}

function loadSavedState(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw) as Partial<GameState>;
    return hydrateGameState(parsed);
  } catch {
    return createInitialGameState();
  }
}

function loadSaveSlots(): Record<number, SaveSlotEntry | undefined> {
  try {
    const raw = localStorage.getItem(SAVE_SLOTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<number, SaveSlotEntry | undefined>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'visao_geral', label: 'Visão Geral', icon: LayoutDashboard },
  { id: 'fornecedores', label: 'Fornecedores', icon: ShoppingCart },
  { id: 'armazem', label: 'Armazém', icon: Package },
  { id: 'loja', label: 'Loja Online', icon: Store },
  { id: 'publicidade', label: 'Publicidade', icon: Megaphone },
  { id: 'mercado', label: 'Mercado & Rivais', icon: Swords },
  { id: 'gestao', label: 'Equipa & Finanças', icon: Users },
  { id: 'imperio', label: 'Império & Expansão', icon: Crown },
  { id: 'conquistas', label: 'Conquistas', icon: Award },
];

const USER_SETTINGS_STORAGE_KEY = 'mercato_user_settings_v1';

function loadUserSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(USER_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_USER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    const defaultClockSpeed =
      parsed.defaultClockSpeed === 1 ||
      parsed.defaultClockSpeed === 2 ||
      parsed.defaultClockSpeed === 4
        ? parsed.defaultClockSpeed
        : DEFAULT_USER_SETTINGS.defaultClockSpeed;
    return {
      defaultClockSpeed,
      liveSaleToasts:
        typeof parsed.liveSaleToasts === 'boolean'
          ? parsed.liveSaleToasts
          : DEFAULT_USER_SETTINGS.liveSaleToasts,
    };
  } catch {
    return DEFAULT_USER_SETTINGS;
  }
}

function hasStoredGameSave(): boolean {
  try {
    return Boolean(localStorage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return false;
  }
}

function makeStoreDomain(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 22);
  return `${slug || 'minhaloja'}.pt`;
}

export default function App() {
  const [state, setState] = useState<GameState>(() => loadSavedState());
  const [hasSavedSession, setHasSavedSession] = useState<boolean>(() => hasStoredGameSave());
  const [showStartMenu, setShowStartMenu] = useState<boolean>(true);
  const [userSettings, setUserSettings] = useState<UserSettings>(() => loadUserSettings());
  const [activeNav, setActiveNav] = useState<NavSection>('visao_geral');
  const [storeViewMode, setStoreViewMode] = useState<'manage' | 'preview'>('manage');
  const [speed, setSpeed] = useState<SimulationSpeed>(0);
  const [schedulePopoverOpen, setSchedulePopoverOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [saveSlots, setSaveSlots] = useState<Record<number, SaveSlotEntry | undefined>>(() =>
    loadSaveSlots()
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<NotificationToast[]>([]);
  const lastLiveSaleFeedbackRef = useRef<number>(0);

  const pushToasts = useCallback((items: NotificationToast[]) => {
    if (items.length === 0) return;
    setToasts((prev) => [...items, ...prev].slice(0, 4));
  }, []);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.slice(0, -1));
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [toasts]);

  useEffect(() => {
    if (showStartMenu && !hasSavedSession) return;
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
      setLastSavedAt(new Date().toISOString());
      setHasSavedSession(true);
    } catch {
      // Ignore storage quota errors
    }
  }, [state, showStartMenu, hasSavedSession]);

  const handleUpdateUserSettings = (patch: Partial<UserSettings>) => {
    setUserSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(USER_SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleContinueFromStartMenu = () => {
    playSound('click', state.soundEnabled);
    setShowStartMenu(false);
    setHasSavedSession(true);
    setSpeed(isShiftOpen(state) ? userSettings.defaultClockSpeed : 0);
  };

  const handleStartNewGameFromMenu = (storeName: string, slogan: string) => {
    const fresh = createInitialGameState();
    fresh.soundEnabled = state.soundEnabled;
    fresh.storeConfig = {
      ...fresh.storeConfig,
      name: storeName,
      slogan,
      domain: makeStoreDomain(storeName),
    };
    setState(fresh);
    setHasSavedSession(true);
    setShowStartMenu(false);
    setActiveNav('visao_geral');
    setSpeed(userSettings.defaultClockSpeed);
    playSound('upgrade', fresh.soundEnabled);
    pushToasts([
      {
        id: `new_game_${Date.now()}`,
        title: `Bem-vindo à ${storeName}!`,
        detail: 'A tua loja abriu em 1 de Janeiro de 2026 com 2.200 € de capital inicial.',
        tone: 'success',
      },
    ]);
  };

  const handleReturnToStartMenu = () => {
    setSpeed(0);
    setMobileMenuOpen(false);
    setSchedulePopoverOpen(false);
    setShowStartMenu(true);
  };

  const schedule = getWorkSchedule(state);
  const shiftOpen = isShiftOpen(state);

  const ensureWorkingHours = useCallback((): boolean => {
    if (isShiftOpen(state)) return true;
    const sch = getWorkSchedule(state);
    pushToasts([
      {
        id: `closed_${Date.now()}`,
        title: `Fora do horário (${formatHour(sch.openHour)}–${formatHour(sch.closeHour)})`,
        detail:
          'O expediente de hoje já encerrou. Carrega em "Avançar Dia" ou prolonga o horário no relógio.',
        tone: 'warning',
      },
    ]);
    return false;
  }, [state, pushToasts]);

  const stepOneDay = useCallback(() => {
    const wasClosed = !isShiftOpen(state);
    setState((prev) => {
      const result = advanceSimulationDay(prev);
      if (result.toasts.length > 0) {
        queueMicrotask(() => pushToasts(result.toasts));
      }
      if (result.hadAchievement) {
        playSound('achievement', prev.soundEnabled);
      } else if (result.hadSale) {
        playSound('sale', prev.soundEnabled);
      } else {
        playSound('click', prev.soundEnabled);
      }
      return result.nextState;
    });
    if (wasClosed) {
      setSpeed(userSettings.defaultClockSpeed);
    }
  }, [state, pushToasts, userSettings.defaultClockSpeed]);

  const handleSetClockSpeed = (nextSpeed: SimulationSpeed) => {
    if (nextSpeed > 0 && !shiftOpen) {
      pushToasts([
        {
          id: `shift_done_${Date.now()}`,
          title: `Turno encerrado (${formatHour(schedule.closeHour)})`,
          detail: 'Carrega em "Avançar Dia" para iniciar o próximo dia de trabalho.',
          tone: 'info',
        },
      ]);
      return;
    }
    setSpeed(nextSpeed);
  };

  const handleUpdateWorkSchedule = (next: WorkSchedule) => {
    if (next.closeHour - next.openHour < 4) return;
    playSound('click', state.soundEnabled);
    const wasClosed = !isShiftOpen(state);
    setState((prev) => {
      const openMin = next.openHour * 60;
      const closeMin = next.closeHour * 60;
      const curMin = prev.currentMinuteOfDay ?? openMin;
      const clampedMin = Math.max(openMin, Math.min(closeMin, curMin));
      if (clampedMin >= closeMin) {
        queueMicrotask(() => setSpeed(0));
      } else if (wasClosed && clampedMin < closeMin) {
        queueMicrotask(() => setSpeed(1));
      }
      return {
        ...prev,
        workSchedule: next,
        currentMinuteOfDay: clampedMin,
      };
    });
    const hours = next.closeHour - next.openHour;
    pushToasts([
      {
        id: `sch_${Date.now()}`,
        title: `Horário atualizado: ${formatHour(next.openHour)} – ${formatHour(next.closeHour)}`,
        detail: `Turno diário configurado para ${hours} horas de trabalho.`,
        tone: 'success',
      },
    ]);
  };

  // In-day clock ticker — advances ONLY within today's working hours, simulating random live purchases, and NEVER auto-advances the day
  useEffect(() => {
    if (speed === 0 || showStartMenu) return;
    const stepMinutes = speed === 1 ? 5 : speed === 2 ? 10 : 15;
    const intervalMs = speed === 1 ? 500 : speed === 2 ? 400 : 220;

    const id = window.setInterval(() => {
      setState((prev) => {
        const sch = getWorkSchedule(prev);
        const closeMin = sch.closeHour * 60;
        const curMin = prev.currentMinuteOfDay ?? sch.openHour * 60;
        if (curMin >= closeMin) {
          queueMicrotask(() => setSpeed(0));
          return prev;
        }
        const actualStep = Math.min(stepMinutes, closeMin - curMin);
        const nextMin = curMin + actualStep;
        const tickResult = simulateIntradayTick(prev, actualStep, nextMin);

        if (tickResult.toasts.length > 0) {
          queueMicrotask(() => pushToasts(tickResult.toasts));
        }

        if (tickResult.hadSale && tickResult.newOrders.length > 0) {
          const nowTs = Date.now();
          if (nowTs - lastLiveSaleFeedbackRef.current >= 2800) {
            lastLiveSaleFeedbackRef.current = nowTs;
            const latest = tickResult.newOrders[0];
            const extraCount = tickResult.newOrders.length - 1;
            queueMicrotask(() => {
              playSound('sale', prev.soundEnabled);
              if (userSettings.liveSaleToasts) {
                pushToasts([
                  {
                    id: `live_sale_${latest.id}`,
                    title: `Venda às ${latest.timeLabel ?? formatHour(sch.openHour)} · +${formatCurrency(latest.totalPrice, 2)}`,
                    detail: `${latest.customerName} (${latest.city}) comprou ${latest.quantity}x ${latest.productName}${
                      extraCount > 0 ? ` (+${extraCount} ${extraCount === 1 ? 'outra' : 'outras'})` : ''
                    }`,
                    tone: 'success',
                  },
                ]);
              }
            });
          }
        }

        if (nextMin >= closeMin) {
          const dayOrders = tickResult.nextState.todayProgress?.orders ?? 0;
          const dayRev = tickResult.nextState.todayProgress?.revenue ?? 0;
          queueMicrotask(() => {
            setSpeed(0);
            pushToasts([
              {
                id: `end_shift_${prev.day}_${Date.now()}`,
                title: `Expediente encerrado (${formatHour(sch.closeHour)})`,
                detail: `Hoje: ${dayOrders} ${dayOrders === 1 ? 'encomenda' : 'encomendas'} (${formatCurrency(dayRev, 2)}). Carrega em "Avançar Dia" para fechar contas.`,
                tone: 'info',
              },
            ]);
          });
        }

        return tickResult.nextState;
      });
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [speed, showStartMenu, userSettings.liveSaleToasts, pushToasts]);

  // Suppliers & Private Label
  const handleUpgradeSupplierLogistics = () => {
    if (!ensureWorkingHours()) return;
    const currentLevel = state.supplierLogisticsLevel ?? 1;
    const nextTier = SUPPLIER_LOGISTICS_TIERS.find((t) => t.level === currentLevel + 1);
    if (!nextTier) return;
    if (state.companyLevel < nextTier.minCompanyLevel || state.cash < nextTier.upgradeCost) return;

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const nextCash = Math.round((prev.cash - nextTier.upgradeCost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        supplierLogisticsLevel: nextTier.level,
        xp: prev.xp + 80 * nextTier.level,
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            `Logística Fornecedores: ${nextTier.name}`,
            nextTier.speedSummary,
            -nextTier.upgradeCost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
      };
    });

    pushToasts([
      {
        id: `sup_log_${Date.now()}`,
        title: `Logística atualizada: ${nextTier.name}`,
        detail: `Nova velocidade: ${nextTier.speedSummary}.`,
        tone: 'success',
      },
    ]);
  };

  const handleBuyProduct = (product: ProductDef, quantity: number, express: boolean) => {
    if (!ensureWorkingHours()) return;
    const delivery = getSupplierDeliveryInfo(state, express);
    const unitBase = getSupplierUnitPrice(state, product, quantity);
    const unitCost = Math.round(unitBase * delivery.surchargeMultiplier * 100) / 100;
    const totalCost = Math.round(unitCost * quantity * 100) / 100;

    if (state.cash < totalCost) return;

    const sch = getWorkSchedule(state);
    const curMin = state.currentMinuteOfDay ?? sch.openHour * 60;
    const closeMin = sch.closeHour * 60;
    const openMin = sch.openHour * 60;

    let arrivalDay = state.day + delivery.days;
    let arrivalMinute: number | undefined = undefined;

    if (delivery.isSameDay) {
      const targetMin = curMin + delivery.hours * 60;
      if (targetMin <= closeMin) {
        arrivalDay = state.day;
        arrivalMinute = targetMin;
      } else {
        const overflow = targetMin - closeMin;
        arrivalDay = state.day + 1;
        arrivalMinute = Math.min(closeMin, openMin + overflow);
      }
    }

    playSound('buy', state.soundEnabled);
    setState((prev) => {
      const nextCash = Math.round((prev.cash - totalCost) * 100) / 100;

      if (delivery.isInstant) {
        const prevItem = prev.inventory[product.id] ?? {
          productId: product.id,
          quantity: 0,
          avgCost: product.supplierPrice,
          sellingPrice: product.suggestedPrice,
          listed: true,
          flashSale: false,
          autoRestockThreshold: 0,
          autoRestockQty: 15,
          totalUnitsSold: 0,
          totalRevenue: 0,
        };
        const prevQty = prevItem.quantity;
        const newQty = prevQty + quantity;
        const newAvgCost =
          newQty > 0
            ? (prevQty * prevItem.avgCost + quantity * unitCost) / newQty
            : unitCost;

        return {
          ...prev,
          cash: nextCash,
          cashLedger: [
            createCashTx(
              prev.day,
              'stock',
              `Compra Imediata (${quantity}x ${product.name})`,
              `Entrega Imediata Just-in-Time · ${formatCurrency(unitCost, 2)}/un.`,
              -totalCost,
              nextCash
            ),
            ...(prev.cashLedger ?? []),
          ].slice(0, 100),
          inventory: {
            ...prev.inventory,
            [product.id]: {
              ...prevItem,
              quantity: newQty,
              avgCost: Math.round(newAvgCost * 100) / 100,
              listed: prevQty === 0 ? true : prevItem.listed,
            },
          },
        };
      }

      return {
        ...prev,
        cash: nextCash,
        cashLedger: [
          createCashTx(
            prev.day,
            'stock',
            `Compra de Stock (${quantity}x ${product.name})`,
            `${express ? 'Expresso' : 'Standard'} (${delivery.shortLabel}) · ${formatCurrency(unitCost, 2)}/un.`,
            -totalCost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        shipments: [
          ...prev.shipments,
          {
            id: `ship_${Date.now()}_${Math.floor(Math.random() * 999)}`,
            productId: product.id,
            quantity,
            unitCost,
            totalCost,
            orderDay: prev.day,
            arrivalDay,
            arrivalMinute,
            express,
          },
        ],
      };
    });

    if (delivery.isInstant) {
      pushToasts([
        {
          id: `buy_${Date.now()}`,
          title: `Entrega imediata (${quantity}x ${product.name})`,
          detail: `Já está disponível no armazém para venda! Total ${formatCurrency(totalCost, 2)}.`,
          tone: 'success',
        },
      ]);
    } else {
      const arrCal = getCalendarDate(arrivalDay);
      const arrivalDesc =
        arrivalDay === state.day && arrivalMinute !== undefined
          ? `hoje às ${formatClockTime(arrivalMinute)}`
          : arrivalMinute !== undefined
            ? `em ${arrCal.shortDateLabel} às ${formatClockTime(arrivalMinute)}`
            : `em ${arrCal.compactDateLabel}`;
      pushToasts([
        {
          id: `buy_${Date.now()}`,
          title: `Encomenda confirmada (${quantity}x ${product.name})`,
          detail: `Chega ao armazém ${arrivalDesc} · Total ${formatCurrency(totalCost, 2)}.`,
          tone: 'info',
        },
      ]);
    }
  };

  const handleCreatePrivateLabel = (draft: PrivateLabelDraft) => {
    if (!ensureWorkingHours()) return;
    const totalCost = draft.setupCost + draft.unitCost * draft.initialBatchQty;
    if (state.cash < totalCost) return;

    const newId = `pl_${Date.now()}`;
    const newProduct: ProductDef = {
      id: newId,
      name: draft.name,
      category: draft.category,
      description: `Produto exclusivo da marca ${state.storeConfig.name}${
        draft.ecoPackaging ? ' com embalagem ecológica certificada.' : '.'
      }`,
      supplierPrice: draft.unitCost,
      suggestedPrice: draft.suggestedPrice,
      slotSize: draft.slotSize,
      baseDemand: draft.tier === 'essencial' ? 1.4 : draft.tier === 'premium' ? 1.15 : 0.9,
      quality: draft.quality,
      unlockLevel: 1,
      isPrivateLabel: true,
      ecoPackaging: draft.ecoPackaging,
      iconKey: draft.iconKey,
    };

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const nextCash = Math.round((prev.cash - totalCost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        cashLedger: [
          createCashTx(
            prev.day,
            'stock',
            `Marca Própria: ${draft.name}`,
            `Molde ${formatCurrency(draft.setupCost)} + ${draft.initialBatchQty} un. iniciais`,
            -totalCost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        xp: prev.xp + 120,
        brandAwareness: Math.min(100, Math.round((prev.brandAwareness + 4) * 10) / 10),
        customProducts: [...(prev.customProducts ?? []), newProduct],
        inventory: {
          ...prev.inventory,
          [newId]: {
            productId: newId,
            quantity: draft.initialBatchQty,
            avgCost: draft.unitCost,
            sellingPrice: draft.suggestedPrice,
            listed: true,
            flashSale: false,
            autoRestockThreshold: 0,
            autoRestockQty: 15,
            totalUnitsSold: 0,
            totalRevenue: 0,
          },
        },
      };
    });

    pushToasts([
      {
        id: `pl_created_${Date.now()}`,
        title: `Marca Própria lançada: ${draft.name}`,
        detail: `${draft.initialBatchQty} unidades produzidas e já publicadas na tua loja online!`,
        tone: 'success',
      },
    ]);
  };

  // Warehouse, Carriers & International Markets
  const handleUpgradeWarehouse = () => {
    if (!ensureWorkingHours()) return;
    const nextTier = WAREHOUSE_TIERS.find((w) => w.level === state.warehouseLevel + 1);
    if (!nextTier || state.cash < nextTier.upgradeCost) return;

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const nextCash = Math.round((prev.cash - nextTier.upgradeCost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            `Upgrade de Armazém: ${nextTier.name}`,
            `Capacidade ${nextTier.capacity} slots · Nova renda ${formatCurrency(nextTier.dailyRent)}/dia`,
            -nextTier.upgradeCost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        warehouseLevel: nextTier.level,
        xp: prev.xp + 90 * nextTier.level,
      };
    });

    pushToasts([
      {
        id: `wh_up_${Date.now()}`,
        title: `Armazém atualizado: ${nextTier.name}`,
        detail: `Nova capacidade base: ${nextTier.capacity.toLocaleString('pt-PT')} slots de armazenamento.`,
        tone: 'success',
      },
    ]);
  };

  const handleBuildWarehouseAnnex = () => {
    if (!ensureWorkingHours()) return;
    if (state.warehouseLevel < WAREHOUSE_ANNEX_MIN_LEVEL) return;
    const currentAnnexes = state.warehouseAnnexes ?? 0;
    const cost = getNextWarehouseAnnexCost(currentAnnexes);
    if (state.cash < cost) return;
    const effectiveSlots = Math.round(
      WAREHOUSE_ANNEX_SLOTS * getWarehouseCapacityMultiplier(state)
    );

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const nextAnnexes = (prev.warehouseAnnexes ?? 0) + 1;
      const nextCash = Math.round((prev.cash - cost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        warehouseAnnexes: nextAnnexes,
        xp: prev.xp + 250,
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            `Anexo Logístico Modular #${nextAnnexes}`,
            `+${effectiveSlots.toLocaleString('pt-PT')} slots · +${WAREHOUSE_ANNEX_DISPATCH} enc./dia · Renda +${formatCurrency(WAREHOUSE_ANNEX_DAILY_RENT)}/dia`,
            -cost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
      };
    });

    pushToasts([
      {
        id: `wh_annex_${Date.now()}`,
        title: `Anexo Modular #${currentAnnexes + 1} construído!`,
        detail: `+${effectiveSlots.toLocaleString('pt-PT')} slots e +${WAREHOUSE_ANNEX_DISPATCH} encomendas/dia de expedição.`,
        tone: 'success',
      },
    ]);
  };

  const handleBuyWarehouseUpgrade = (upgradeId: string) => {
    if (!ensureWorkingHours()) return;
    const def = WAREHOUSE_UPGRADES.find((u) => u.id === upgradeId);
    if (!def || state.cash < def.cost || state.purchasedWarehouseUpgrades.includes(upgradeId)) {
      return;
    }

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const nextCash = Math.round((prev.cash - def.cost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            `Equipamento: ${def.name}`,
            `${def.effectLabel} · Manutenção ${formatCurrency(def.dailyUpkeep)}/dia`,
            -def.cost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        purchasedWarehouseUpgrades: [...prev.purchasedWarehouseUpgrades, upgradeId],
        xp: prev.xp + 65,
      };
    });

    pushToasts([
      {
        id: `wh_eq_${Date.now()}`,
        title: `Equipamento instalado: ${def.name}`,
        detail: def.effectLabel,
        tone: 'success',
      },
    ]);
  };

  const handleSelectCarrier = (carrierId: string) => {
    if (!ensureWorkingHours()) return;
    const carrier = CARRIER_CONTRACTS.find((c) => c.id === carrierId);
    if (!carrier) return;
    const alreadyUnlocked = (state.unlockedCarriers ?? ['carrier_standard']).includes(carrierId);
    if (!alreadyUnlocked && state.cash < carrier.setupCost) return;

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const nextCash = alreadyUnlocked
        ? prev.cash
        : Math.round((prev.cash - carrier.setupCost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        cashLedger:
          alreadyUnlocked || carrier.setupCost === 0
            ? prev.cashLedger ?? []
            : [
                createCashTx(
                  prev.day,
                  'upgrades',
                  `Contrato Transportadora: ${carrier.name}`,
                  `Fixo ${formatCurrency(carrier.dailyFixedCost)}/dia · ${formatCurrency(carrier.costPerOrder, 2)}/envio`,
                  -carrier.setupCost,
                  nextCash
                ),
                ...(prev.cashLedger ?? []),
              ].slice(0, 100),
        activeCarrierId: carrierId,
        unlockedCarriers: alreadyUnlocked
          ? prev.unlockedCarriers
          : [...(prev.unlockedCarriers ?? ['carrier_standard']), carrierId],
        xp: alreadyUnlocked ? prev.xp : prev.xp + 75,
      };
    });

    pushToasts([
      {
        id: `car_${Date.now()}`,
        title: `Transportadora ativa: ${carrier.name}`,
        detail: `${carrier.deliverySpeedLabel} · Conversão +${Math.round((carrier.conversionMultiplier - 1) * 100)}%.`,
        tone: 'success',
      },
    ]);
  };

  const handleUnlockMarket = (marketId: string) => {
    if (!ensureWorkingHours()) return;
    const mkt = INTERNATIONAL_MARKETS.find((m) => m.id === marketId);
    if (!mkt) return;
    if ((state.unlockedMarkets ?? ['pt']).includes(marketId) || state.cash < mkt.unlockCost) return;

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const nextCash = Math.round((prev.cash - mkt.unlockCost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            `Expansão Internacional: ${mkt.country}`,
            `Operação ${formatCurrency(mkt.dailyComplianceCost)}/dia`,
            -mkt.unlockCost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        unlockedMarkets: [...(prev.unlockedMarkets ?? ['pt']), marketId],
        xp: prev.xp + 140,
        brandAwareness: Math.min(100, Math.round((prev.brandAwareness + 4) * 10) / 10),
      };
    });

    pushToasts([
      {
        id: `mkt_open_${Date.now()}`,
        title: `Expansão concluída: ${mkt.country}`,
        detail: `A tua loja já vende em ${mkt.country} (+${Math.round(mkt.trafficMultiplierBonus * 100)}% tráfego).`,
        tone: 'success',
      },
    ]);
  };

  const handleLiquidateProduct = (productId: string) => {
    if (!ensureWorkingHours()) return;
    const item = state.inventory[productId];
    if (!item || item.quantity <= 0) return;
    const refund = Math.round(item.quantity * item.avgCost * 0.65);

    playSound('sale', state.soundEnabled);
    setState((prev) => {
      const nextCash = Math.round((prev.cash + refund) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        cashLedger: [
          createCashTx(
            prev.day,
            'stock',
            'Liquidação de Stock',
            `Venda de saldo de inventário (65% do custo)`,
            refund,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        inventory: {
          ...prev.inventory,
          [productId]: {
            ...prev.inventory[productId],
            quantity: 0,
          },
        },
      };
    });

    pushToasts([
      {
        id: `liq_${Date.now()}`,
        title: 'Stock liquidado',
        detail: `Recuperaste ${formatCurrency(refund)} e libertaste espaço no armazém.`,
        tone: 'info',
      },
    ]);
  };

  const handleUpdateAutoRestock = (productId: string, threshold: number, qty: number) => {
    playSound('click', state.soundEnabled);
    setState((prev) => ({
      ...prev,
      inventory: {
        ...prev.inventory,
        [productId]: {
          ...prev.inventory[productId],
          autoRestockThreshold: threshold,
          autoRestockQty: qty,
        },
      },
    }));
  };

  // Storefront
  const handleUpdateStoreConfig = (patch: Partial<StoreBrandConfig>) => {
    setState((prev) => ({
      ...prev,
      storeConfig: { ...prev.storeConfig, ...patch },
    }));
  };

  const handleUpgradeStore = () => {
    if (!ensureWorkingHours()) return;
    const nextTier = STORE_TIERS.find((t) => t.level === state.storeLevel + 1);
    if (!nextTier || state.cash < nextTier.upgradeCost) return;

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const nextCash = Math.round((prev.cash - nextTier.upgradeCost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            `Upgrade Loja Online: ${nextTier.name}`,
            `Servidores ${formatCurrency(nextTier.dailyHostingCost)}/dia`,
            -nextTier.upgradeCost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        storeLevel: nextTier.level,
        xp: prev.xp + 85 * nextTier.level,
      };
    });

    pushToasts([
      {
        id: `st_up_${Date.now()}`,
        title: `Loja Online atualizada: ${nextTier.name}`,
        detail: `A tua taxa de conversão e SEO aumentaram.`,
        tone: 'success',
      },
    ]);
  };

  const handleUpdateProductPrice = (productId: string, price: number) => {
    setState((prev) => ({
      ...prev,
      inventory: {
        ...prev.inventory,
        [productId]: {
          ...prev.inventory[productId],
          sellingPrice: price,
        },
      },
    }));
  };

  const handleToggleListed = (productId: string) => {
    playSound('click', state.soundEnabled);
    setState((prev) => ({
      ...prev,
      inventory: {
        ...prev.inventory,
        [productId]: {
          ...prev.inventory[productId],
          listed: !prev.inventory[productId].listed,
        },
      },
    }));
  };

  const handleToggleFlashSale = (productId: string) => {
    playSound('click', state.soundEnabled);
    setState((prev) => ({
      ...prev,
      inventory: {
        ...prev.inventory,
        [productId]: {
          ...prev.inventory[productId],
          flashSale: !prev.inventory[productId].flashSale,
        },
      },
    }));
  };

  // Marketing, Email & Coupons
  const handleLaunchCampaign = (
    campaign: MarketingCampaignDef,
    targetCategory: ProductCategory | 'todas'
  ) => {
    if (!ensureWorkingHours()) return;
    if (state.cash < campaign.cost) return;

    playSound('campaign', state.soundEnabled);
    setState((prev) => {
      const nextCash = Math.round((prev.cash - campaign.cost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        monthProfitAccumulator: Math.round(((prev.monthProfitAccumulator ?? 0) - campaign.cost) * 100) / 100,
        cashLedger: [
          createCashTx(
            prev.day,
            'publicidade',
            `Publicidade: ${campaign.name}`,
            `Duração ${campaign.durationDays} dias (dedutível no IRC)`,
            -campaign.cost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        xp: prev.xp + Math.round(campaign.cost / 40),
        activeCampaigns: [
          ...prev.activeCampaigns,
          {
            instanceId: `camp_${Date.now()}_${Math.floor(Math.random() * 999)}`,
            campaignId: campaign.id,
            channel: campaign.channel,
            name: campaign.name,
            targetCategory,
            startDay: prev.day,
            endDay: prev.day + campaign.durationDays - 1,
            totalDays: campaign.durationDays,
            cost: campaign.cost,
            dailyVisitsBase: campaign.dailyVisits,
            brandAwarenessPerDay: campaign.brandAwarenessGain / campaign.durationDays,
            visitsGenerated: 0,
            estimatedRevenue: 0,
          },
        ],
        stats: {
          ...prev.stats,
          totalMarketingSpend: prev.stats.totalMarketingSpend + campaign.cost,
          tvCampaignsLaunched:
            prev.stats.tvCampaignsLaunched + (campaign.channel === 'tv' ? 1 : 0),
          radioCampaignsLaunched:
            prev.stats.radioCampaignsLaunched + (campaign.channel === 'radio' ? 1 : 0),
          socialCampaignsLaunched:
            prev.stats.socialCampaignsLaunched + (campaign.channel === 'redes_sociais' ? 1 : 0),
        },
      };
    });

    pushToasts([
      {
        id: `mkt_${Date.now()}`,
        title: `Campanha lançada: ${campaign.name}`,
        detail: `No ar durante ${campaign.durationDays} dias.`,
        tone: 'success',
      },
    ]);
  };

  const handleSendEmailCampaign = (campaign: EmailCampaignDef) => {
    if (!ensureWorkingHours()) return;
    if (state.cash < campaign.cost) return;
    const efficiency = 1 + state.staffLevels.marketing * 0.16;
    const boostVisits = Math.round((state.emailSubscribers ?? 0) * campaign.openRate * efficiency);

    playSound('campaign', state.soundEnabled);
    setState((prev) => {
      const nextCash = Math.round((prev.cash - campaign.cost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        monthProfitAccumulator: Math.round(((prev.monthProfitAccumulator ?? 0) - campaign.cost) * 100) / 100,
        cashLedger: [
          createCashTx(
            prev.day,
            'publicidade',
            `Email Marketing: ${campaign.name}`,
            `Envio para ${prev.emailSubscribers ?? 0} subscritores`,
            -campaign.cost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        lastEmailCampaignDay: prev.day,
        pendingEmailBoostVisits: (prev.pendingEmailBoostVisits ?? 0) + boostVisits,
        brandAwareness: Math.min(
          100,
          Math.round((prev.brandAwareness + campaign.brandAwarenessGain) * 10) / 10
        ),
        xp: prev.xp + 25,
        stats: {
          ...prev.stats,
          totalMarketingSpend: prev.stats.totalMarketingSpend + campaign.cost,
          emailCampaignsSent: (prev.stats.emailCampaignsSent ?? 0) + 1,
        },
      };
    });

    pushToasts([
      {
        id: `email_${Date.now()}`,
        title: `Email enviado: ${campaign.name}`,
        detail: `+${boostVisits} visitas esperadas no próximo dia simulado.`,
        tone: 'success',
      },
    ]);
  };

  const handleCreateCoupon = (code: string, discountPercent: number) => {
    playSound('click', state.soundEnabled);
    setState((prev) => ({
      ...prev,
      coupons: [
        ...(prev.coupons ?? []),
        {
          id: `coup_${Date.now()}`,
          code,
          discountPercent,
          active: true,
          usesCount: 0,
          createdDay: prev.day,
        },
      ],
    }));
  };

  const handleToggleCoupon = (couponId: string) => {
    playSound('click', state.soundEnabled);
    setState((prev) => ({
      ...prev,
      coupons: (prev.coupons ?? []).map((c) =>
        c.id === couponId ? { ...c, active: !c.active } : c
      ),
    }));
  };

  const handleDeleteCoupon = (couponId: string) => {
    playSound('click', state.soundEnabled);
    setState((prev) => ({
      ...prev,
      coupons: (prev.coupons ?? []).filter((c) => c.id !== couponId),
    }));
  };

  // Market, Competitors & CEO Dilemmas
  const handleAcquireCompetitor = (comp: CompetitorState) => {
    if (!ensureWorkingHours()) return;
    if (comp.acquired || state.cash < comp.acquisitionPrice) return;

    playSound('achievement', state.soundEnabled);
    setState((prev) => {
      const nextCash = Math.round((prev.cash - comp.acquisitionPrice) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            `Aquisição M&A: ${comp.name}`,
            `+${comp.organicVisitsBonus} visitas/dia e +${comp.subscribersBonus} subscritores`,
            -comp.acquisitionPrice,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        xp: prev.xp + 350,
        brandAwareness: Math.min(100, Math.round((prev.brandAwareness + 12) * 10) / 10),
        emailSubscribers: (prev.emailSubscribers ?? 0) + comp.subscribersBonus,
        competitors: (prev.competitors ?? []).map((c) =>
          c.id === comp.id ? { ...c, acquired: true, acquiredDay: prev.day } : c
        ),
      };
    });

    pushToasts([
      {
        id: `acq_${Date.now()}`,
        title: `Aquisição concluída: ${comp.name}`,
        detail: `Absorveste +${comp.subscribersBonus} subscritores e +${comp.organicVisitsBonus} visitas orgânicas/dia!`,
        tone: 'success',
      },
    ]);
  };

  const handleResolveDilemma = (option: CeoDilemmaOption) => {
    if (!state.activeDilemma) return;
    if (option.cashDelta < 0 && state.cash < Math.abs(option.cashDelta)) return;

    const dilemmaTitle = state.activeDilemma.title;
    playSound(option.cashDelta >= 0 ? 'upgrade' : 'click', state.soundEnabled);

    setState((prev) => {
      const nextCash = Math.round((prev.cash + option.cashDelta) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        cashLedger:
          option.cashDelta === 0
            ? prev.cashLedger ?? []
            : [
                createCashTx(
                  prev.day,
                  'outros',
                  `Decisão CEO: ${dilemmaTitle}`,
                  option.label,
                  option.cashDelta,
                  nextCash
                ),
                ...(prev.cashLedger ?? []),
              ].slice(0, 100),
        customerRating: Math.min(
          5.0,
          Math.max(1.5, Math.round((prev.customerRating + option.ratingDelta) * 100) / 100)
        ),
        brandAwareness: Math.min(
          100,
          Math.max(0, Math.round((prev.brandAwareness + option.brandDelta) * 10) / 10)
        ),
        xp: prev.xp + option.xpDelta,
        emailSubscribers: (prev.emailSubscribers ?? 0) + (option.subscribersDelta ?? 0),
        activeDilemma: null,
        dilemmaHistory: [
          {
            day: prev.day,
            title: dilemmaTitle,
            chosenLabel: option.label,
            outcomeText: option.outcomeText,
          },
          ...(prev.dilemmaHistory ?? []),
        ].slice(0, 20),
      };
    });

    pushToasts([
      {
        id: `dil_res_${Date.now()}`,
        title: `Decisão aplicada: ${dilemmaTitle}`,
        detail: option.outcomeText,
        tone: option.ratingDelta < 0 ? 'warning' : 'success',
      },
    ]);
  };

  // Staff, Investors & Bank
  const handleUpgradeStaff = (roleId: StaffRoleDef['id'], cost: number) => {
    if (!ensureWorkingHours()) return;
    if (state.cash < cost) return;
    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const nextCash = Math.round((prev.cash - cost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            `Contratação / Formação (${roleId})`,
            `Novo nível de equipa: ${prev.staffLevels[roleId] + 1}`,
            -cost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        xp: prev.xp + 50,
        staffLevels: {
          ...prev.staffLevels,
          [roleId]: prev.staffLevels[roleId] + 1,
        },
      };
    });
  };

  const handleRaiseInvestment = (round: InvestorRoundDef, cashOffer: number) => {
    if (!ensureWorkingHours()) return;
    const alreadyDone = (state.completedInvestorRounds ?? []).some(
      (r) => r.roundId === round.id
    );
    if (alreadyDone || (state.founderEquityPercent ?? 100) - round.equityPercent < 50) return;

    playSound('achievement', state.soundEnabled);
    setState((prev) => {
      const nextCash = Math.round((prev.cash + cashOffer) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        cashLedger: [
          createCashTx(
            prev.day,
            'financiamento',
            `Investimento: ${round.name}`,
            `${round.investorName} (${round.equityPercent}% equity)`,
            cashOffer,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        founderEquityPercent: (prev.founderEquityPercent ?? 100) - round.equityPercent,
        xp: prev.xp + 200,
        brandAwareness: Math.min(100, Math.round((prev.brandAwareness + 5) * 10) / 10),
        completedInvestorRounds: [
          ...(prev.completedInvestorRounds ?? []),
          {
            roundId: round.id,
            name: round.name,
            investorName: round.investorName,
            equityPercent: round.equityPercent,
            cashRaised: cashOffer,
            day: prev.day,
          },
        ],
      };
    });

    pushToasts([
      {
        id: `inv_${Date.now()}`,
        title: `${round.name} fechada!`,
        detail: `${round.investorName} investiu ${formatCurrency(cashOffer)} por ${round.equityPercent}% da empresa.`,
        tone: 'success',
      },
    ]);
  };

  const handleTakeLoan = (offer: LoanOfferDef) => {
    if (!ensureWorkingHours()) return;
    if (state.loans.length >= 3) return;
    const totalPayback = Math.round(offer.principal * (1 + offer.interestRate));
    const dailyPayment = Math.round((totalPayback / offer.durationDays) * 100) / 100;

    playSound('buy', state.soundEnabled);
    setState((prev) => {
      const nextCash = Math.round((prev.cash + offer.principal) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        cashLedger: [
          createCashTx(
            prev.day,
            'financiamento',
            `Crédito Bancário: ${offer.name}`,
            `Prestação diária ${formatCurrency(dailyPayment, 2)} durante ${offer.durationDays}d`,
            offer.principal,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        loans: [
          ...prev.loans,
          {
            id: `loan_${Date.now()}`,
            offerId: offer.id,
            name: offer.name,
            principal: offer.principal,
            remainingBalance: totalPayback,
            dailyPayment,
            daysLeft: offer.durationDays,
          },
        ],
      };
    });

    pushToasts([
      {
        id: `loan_new_${Date.now()}`,
        title: `Financiamento depositado: ${formatCurrency(offer.principal)}`,
        detail: `Prestação diária de ${formatCurrency(dailyPayment, 2)} durante ${offer.durationDays} dias.`,
        tone: 'info',
      },
    ]);
  };

  const handleActivateEmergencyRescue = () => {
    if (state.cash >= 0) return;
    const pkg = getEmergencyRescuePackage(state);

    playSound('buy', state.soundEnabled);
    setState((prev) => {
      if (prev.cash >= 0) return prev;
      const freshPkg = getEmergencyRescuePackage(prev);
      const nextCash = Math.round((prev.cash + freshPkg.principal) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        cashLedger: [
          createCashTx(
            prev.day,
            'financiamento',
            'Linha de Resgate & Reestruturação Bancária',
            `Liquidez de emergência · prestação ${formatCurrency(freshPkg.dailyPayment, 2)}/dia durante ${freshPkg.durationDays}d`,
            freshPkg.principal,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        loans: [
          ...prev.loans,
          {
            id: `loan_rescue_${Date.now()}`,
            offerId: 'loan_emergency_rescue',
            name: 'Linha de Resgate Bancário (90d)',
            principal: freshPkg.principal,
            remainingBalance: freshPkg.totalPayback,
            dailyPayment: freshPkg.dailyPayment,
            daysLeft: freshPkg.durationDays,
          },
        ],
      };
    });

    pushToasts([
      {
        id: `rescue_${Date.now()}`,
        title: `Resgate bancário depositado: +${formatCurrency(pkg.principal)}`,
        detail: `Saldo imediato de ${formatCurrency(pkg.resultingCash, 2)}. Vai já aos Fornecedores repor stock!`,
        tone: 'success',
      },
    ]);
  };

  const handleRepayLoan = (loanId: string) => {
    if (!ensureWorkingHours()) return;
    const loan = state.loans.find((l) => l.id === loanId);
    if (!loan || state.cash < loan.remainingBalance) return;

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const nextCash = Math.round((prev.cash - loan.remainingBalance) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        cashLedger: [
          createCashTx(
            prev.day,
            'financiamento',
            `Amortização: ${loan.name}`,
            `Liquidação antecipada do saldo em dívida`,
            -loan.remainingBalance,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        loans: prev.loans.filter((l) => l.id !== loanId),
      };
    });

    pushToasts([
      {
        id: `loan_paid_${Date.now()}`,
        title: 'Crédito amortizado',
        detail: `${loan.name} liquidado antecipadamente.`,
        tone: 'success',
      },
    ]);
  };

  // Empire & Expansion Handlers
  const handleOpenPhysicalStore = (storeId: string) => {
    if (!ensureWorkingHours()) return;
    const def = PHYSICAL_STORES.find((s) => s.id === storeId);
    const emp = getEmpire(state);
    if (!def || state.companyLevel < def.minCompanyLevel || state.cash < def.openCost) return;
    if (emp.physicalStores.some((s) => s.storeId === storeId)) return;

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const prevEmp = getEmpire(prev);
      const nextCash = Math.round((prev.cash - def.openCost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        xp: prev.xp + 180,
        brandAwareness: Math.min(100, Math.round((prev.brandAwareness + def.brandBonus) * 10) / 10),
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            `Loja Física: ${def.city}`,
            `Abertura Pop-Up Store · Renda ${formatCurrency(def.dailyRent)}/dia`,
            -def.openCost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        empire: {
          ...prevEmp,
          physicalStores: [
            ...prevEmp.physicalStores,
            { storeId: def.id, level: 1, openedDay: prev.day, totalRevenue: 0 },
          ],
        },
      };
    });

    pushToasts([
      {
        id: `store_open_${Date.now()}`,
        title: `Loja aberta em ${def.city}!`,
        detail: `Pop-Up Store inaugurada em ${def.district} (+${def.brandBonus} notoriedade).`,
        tone: 'success',
      },
    ]);
  };

  const handleUpgradePhysicalStore = (storeId: string) => {
    if (!ensureWorkingHours()) return;
    const def = PHYSICAL_STORES.find((s) => s.id === storeId);
    const emp = getEmpire(state);
    const owned = emp.physicalStores.find((s) => s.storeId === storeId);
    if (!def || !owned || owned.level >= 3) return;
    const cost = Math.round(def.openCost * (owned.level === 1 ? 0.85 : 1.35));
    if (state.cash < cost) return;
    const nextLevel = owned.level + 1;

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const prevEmp = getEmpire(prev);
      const nextCash = Math.round((prev.cash - cost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        xp: prev.xp + 150 * nextLevel,
        brandAwareness: Math.min(100, Math.round((prev.brandAwareness + 4) * 10) / 10),
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            `Remodelação Loja ${def.city}`,
            `Evolução para ${PHYSICAL_STORE_LEVEL_LABELS[nextLevel]}`,
            -cost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        empire: {
          ...prevEmp,
          physicalStores: prevEmp.physicalStores.map((s) =>
            s.storeId === storeId ? { ...s, level: nextLevel } : s
          ),
        },
      };
    });

    pushToasts([
      {
        id: `store_up_${Date.now()}`,
        title: `${def.city} agora é ${PHYSICAL_STORE_LEVEL_LABELS[nextLevel]}!`,
        detail: 'As vendas presenciais e o tráfego orgânico da loja aumentaram significativamente.',
        tone: 'success',
      },
    ]);
  };

  const handleAcceptB2BContract = (contractId: string) => {
    if (!ensureWorkingHours()) return;
    const emp = getEmpire(state);
    const activeCount = emp.b2bContracts.filter((c) => c.status === 'ativo').length;
    const target = emp.b2bContracts.find((c) => c.id === contractId && c.status === 'disponivel');
    if (!target || activeCount >= 3) return;

    playSound('click', state.soundEnabled);
    setState((prev) => {
      const prevEmp = getEmpire(prev);
      return {
        ...prev,
        empire: {
          ...prevEmp,
          b2bContracts: prevEmp.b2bContracts.map((c) =>
            c.id === contractId ? { ...c, status: 'ativo' as const } : c
          ),
        },
      };
    });

    pushToasts([
      {
        id: `b2b_acc_${Date.now()}`,
        title: `Contrato B2B aceite: ${target.clientName}`,
        detail: `Prepara ${target.quantity}x ${target.productName} até ${getCalendarDate(target.deadlineDay).compactDateLabel}.`,
        tone: 'info',
      },
    ]);
  };

  const handleFulfillB2BContract = (contractId: string) => {
    if (!ensureWorkingHours()) return;
    const emp = getEmpire(state);
    const contract = emp.b2bContracts.find((c) => c.id === contractId && c.status === 'ativo');
    if (!contract) return;
    const invItem = state.inventory[contract.productId];
    if (!invItem || invItem.quantity < contract.quantity) return;

    playSound('achievement', state.soundEnabled);
    setState((prev) => {
      const prevEmp = getEmpire(prev);
      const item = prev.inventory[contract.productId];
      if (!item || item.quantity < contract.quantity) return prev;
      const cogs = Math.round(item.avgCost * contract.quantity * 100) / 100;
      const profit = Math.round((contract.rewardCash - cogs) * 100) / 100;
      const nextCash = Math.round((prev.cash + contract.rewardCash) * 100) / 100;

      return {
        ...prev,
        cash: nextCash,
        xp: prev.xp + contract.rewardXp,
        monthProfitAccumulator: Math.round(((prev.monthProfitAccumulator ?? 0) + profit) * 100) / 100,
        brandAwareness: Math.min(100, Math.round((prev.brandAwareness + 2.5) * 10) / 10),
        inventory: {
          ...prev.inventory,
          [contract.productId]: {
            ...item,
            quantity: item.quantity - contract.quantity,
            totalUnitsSold: item.totalUnitsSold + contract.quantity,
            totalRevenue: Math.round((item.totalRevenue + contract.rewardCash) * 100) / 100,
          },
        },
        stats: {
          ...prev.stats,
          totalRevenue: Math.round((prev.stats.totalRevenue + contract.rewardCash) * 100) / 100,
          totalProfit: Math.round((prev.stats.totalProfit + profit) * 100) / 100,
          totalOrders: prev.stats.totalOrders + 1,
          totalUnitsSold: prev.stats.totalUnitsSold + contract.quantity,
        },
        cashLedger: [
          createCashTx(
            prev.day,
            'vendas',
            `Contrato B2B: ${contract.clientName}`,
            `${contract.quantity}x ${contract.productName} entregues`,
            contract.rewardCash,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        empire: {
          ...prevEmp,
          completedB2BCount: prevEmp.completedB2BCount + 1,
          annualGoal: {
            ...prevEmp.annualGoal,
            yearRevenue: Math.round((prevEmp.annualGoal.yearRevenue + contract.rewardCash) * 100) / 100,
            yearOrders: prevEmp.annualGoal.yearOrders + 1,
          },
          b2bContracts: prevEmp.b2bContracts.map((c) =>
            c.id === contractId ? { ...c, status: 'concluido' as const } : c
          ),
        },
      };
    });

    pushToasts([
      {
        id: `b2b_done_${Date.now()}`,
        title: `Contrato B2B entregue!`,
        detail: `${contract.clientName} liquidou +${formatCurrency(contract.rewardCash)} (+${contract.rewardXp} XP).`,
        tone: 'success',
      },
    ]);
  };

  const handleLaunchIpo = (ticker: string, floatPercent: 10 | 20) => {
    if (!ensureWorkingHours()) return;
    const emp = getEmpire(state);
    const valuation = calculateCompanyValuation(state);
    const founderEq = state.founderEquityPercent ?? 100;
    const cleanTicker = ticker.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 5);
    if (
      emp.ipo.isPublic ||
      cleanTicker.length < 3 ||
      valuation < IPO_MIN_VALUATION ||
      state.companyLevel < IPO_MIN_COMPANY_LEVEL ||
      founderEq - floatPercent < 40
    ) {
      return;
    }

    const totalShares = 10000;
    const sharePrice = Math.max(1, Math.round((valuation / totalShares) * 100) / 100);
    const raised = Math.round(valuation * (floatPercent / 100) * 1.15);

    playSound('achievement', state.soundEnabled);
    setState((prev) => {
      const prevEmp = getEmpire(prev);
      const nextCash = Math.round((prev.cash + raised) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        founderEquityPercent: (prev.founderEquityPercent ?? 100) - floatPercent,
        xp: prev.xp + 600,
        brandAwareness: Math.min(100, Math.round((prev.brandAwareness + 15) * 10) / 10),
        cashLedger: [
          createCashTx(
            prev.day,
            'financiamento',
            `Entrada em Bolsa (IPO ${cleanTicker})`,
            `Dispersão de ${floatPercent}% · ${formatCurrency(sharePrice, 2)}/ação`,
            raised,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        empire: {
          ...prevEmp,
          ipo: {
            ...prevEmp.ipo,
            isPublic: true,
            ticker: cleanTicker,
            ipoDay: prev.day,
            totalShares,
            publicFloatPercent: floatPercent,
            sharePrice,
            priceHistory: [{ day: prev.day, price: sharePrice }],
            totalRaisedInIpo: raised,
          },
        },
      };
    });

    pushToasts([
      {
        id: `ipo_launch_${Date.now()}`,
        title: `IPO concluído! ${cleanTicker} entrou em Bolsa`,
        detail: `Captaste +${formatCurrency(raised)} a ${formatCurrency(sharePrice, 2)} por ação.`,
        tone: 'success',
      },
    ]);
  };

  const handleBuybackShares = () => {
    if (!ensureWorkingHours()) return;
    const emp = getEmpire(state);
    if (!emp.ipo.isPublic || emp.ipo.publicFloatPercent < 5) return;
    const cost = Math.round(emp.ipo.sharePrice * emp.ipo.totalShares * 0.05 * 1.05);
    if (state.cash < cost) return;

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const prevEmp = getEmpire(prev);
      const nextCash = Math.round((prev.cash - cost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        founderEquityPercent: Math.min(100, (prev.founderEquityPercent ?? 100) + 5),
        cashLedger: [
          createCashTx(
            prev.day,
            'financiamento',
            `Recompra de Ações (${prevEmp.ipo.ticker})`,
            '+5% de participação recuperada em Bolsa',
            -cost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        empire: {
          ...prevEmp,
          ipo: {
            ...prevEmp.ipo,
            publicFloatPercent: Math.max(0, prevEmp.ipo.publicFloatPercent - 5),
          },
        },
      };
    });

    pushToasts([
      {
        id: `buyback_${Date.now()}`,
        title: 'Recompra de ações concluída (+5% equity)',
        detail: `Investiste ${formatCurrency(cost)} para reforçar o teu controlo acionista.`,
        tone: 'success',
      },
    ]);
  };

  const handleTradeMarketStock = (ticker: string, deltaShares: number) => {
    if (!ensureWorkingHours() || deltaShares === 0) return;
    const emp = getEmpire(state);
    const stock = emp.ipo.marketStocks.find((s) => s.ticker === ticker);
    if (!stock) return;

    if (deltaShares > 0) {
      const cost = Math.round(stock.price * deltaShares * 100) / 100;
      if (state.cash < cost) return;
      playSound('buy', state.soundEnabled);
      setState((prev) => {
        const prevEmp = getEmpire(prev);
        const nextCash = Math.round((prev.cash - cost) * 100) / 100;
        return {
          ...prev,
          cash: nextCash,
          cashLedger: [
            createCashTx(
              prev.day,
              'outros',
              `Compra Ações: ${deltaShares}x ${stock.ticker}`,
              `${stock.name} a ${formatCurrency(stock.price, 2)}/ação`,
              -cost,
              nextCash
            ),
            ...(prev.cashLedger ?? []),
          ].slice(0, 100),
          empire: {
            ...prevEmp,
            ipo: {
              ...prevEmp.ipo,
              marketStocks: prevEmp.ipo.marketStocks.map((s) => {
                if (s.ticker !== ticker) return s;
                const newOwned = s.sharesOwned + deltaShares;
                const newAvg =
                  newOwned > 0
                    ? Math.round(
                        ((s.sharesOwned * s.avgBuyPrice + deltaShares * s.price) / newOwned) * 100
                      ) / 100
                    : 0;
                return { ...s, sharesOwned: newOwned, avgBuyPrice: newAvg };
              }),
            },
          },
        };
      });
    } else {
      const sellQty = Math.min(stock.sharesOwned, Math.abs(deltaShares));
      if (sellQty <= 0) return;
      const proceeds = Math.round(stock.price * sellQty * 100) / 100;
      playSound('sale', state.soundEnabled);
      setState((prev) => {
        const prevEmp = getEmpire(prev);
        const nextCash = Math.round((prev.cash + proceeds) * 100) / 100;
        return {
          ...prev,
          cash: nextCash,
          cashLedger: [
            createCashTx(
              prev.day,
              'outros',
              `Venda Ações: ${sellQty}x ${stock.ticker}`,
              `${stock.name} a ${formatCurrency(stock.price, 2)}/ação`,
              proceeds,
              nextCash
            ),
            ...(prev.cashLedger ?? []),
          ].slice(0, 100),
          empire: {
            ...prevEmp,
            ipo: {
              ...prevEmp.ipo,
              marketStocks: prevEmp.ipo.marketStocks.map((s) => {
                if (s.ticker !== ticker) return s;
                const rem = s.sharesOwned - sellQty;
                return { ...s, sharesOwned: rem, avgBuyPrice: rem > 0 ? s.avgBuyPrice : 0 };
              }),
            },
          },
        };
      });
    }
  };

  const handleActivateVipClub = () => {
    if (!ensureWorkingHours()) return;
    const emp = getEmpire(state);
    if (emp.vipClub.active || state.cash < VIP_CLUB_SETUP_COST) return;

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const prevEmp = getEmpire(prev);
      const nextCash = Math.round((prev.cash - VIP_CLUB_SETUP_COST) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        xp: prev.xp + 120,
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            'Lançamento Clube VIP',
            'Plataforma de subscrições mensais (cobrança dia 1)',
            -VIP_CLUB_SETUP_COST,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        empire: {
          ...prevEmp,
          vipClub: {
            ...prevEmp.vipClub,
            active: true,
            members: Math.max(12, Math.round((prev.emailSubscribers ?? 0) * 0.08)),
          },
        },
      };
    });

    pushToasts([
      {
        id: `vip_on_${Date.now()}`,
        title: 'Clube VIP lançado!',
        detail: 'Os teus clientes já podem subscrever. A faturação ocorre no dia 1 de cada mês.',
        tone: 'success',
      },
    ]);
  };

  const handleSetVipFee = (fee: number) => {
    playSound('click', state.soundEnabled);
    setState((prev) => {
      const prevEmp = getEmpire(prev);
      return {
        ...prev,
        empire: {
          ...prevEmp,
          vipClub: { ...prevEmp.vipClub, monthlyFee: fee },
        },
      };
    });
  };

  const handleUpgradeMobileApp = () => {
    if (!ensureWorkingHours()) return;
    const emp = getEmpire(state);
    const nextTier = MOBILE_APP_TIERS.find((t) => t.level === emp.mobileAppLevel + 1);
    if (!nextTier || state.companyLevel < nextTier.minCompanyLevel || state.cash < nextTier.cost) {
      return;
    }

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const prevEmp = getEmpire(prev);
      const nextCash = Math.round((prev.cash - nextTier.cost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        xp: prev.xp + 140 * nextTier.level,
        brandAwareness: Math.min(100, Math.round((prev.brandAwareness + 4) * 10) / 10),
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            `App Móvel: ${nextTier.name}`,
            `+${nextTier.organicVisitsBonus} visitas/dia · +${Math.round(nextTier.conversionBonus * 100)}% conversão`,
            -nextTier.cost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        empire: {
          ...prevEmp,
          mobileAppLevel: nextTier.level,
        },
      };
    });

    pushToasts([
      {
        id: `app_up_${Date.now()}`,
        title: `${nextTier.name} publicada!`,
        detail: `+${nextTier.organicVisitsBonus} visitas orgânicas/dia e maior conversão.`,
        tone: 'success',
      },
    ]);
  };

  const handleUpgradeFactory = () => {
    if (!ensureWorkingHours()) return;
    const emp = getEmpire(state);
    const nextTier = FACTORY_TIERS.find((t) => t.level === emp.factoryLevel + 1);
    if (!nextTier || state.companyLevel < nextTier.minCompanyLevel || state.cash < nextTier.cost) {
      return;
    }

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const prevEmp = getEmpire(prev);
      const nextCash = Math.round((prev.cash - nextTier.cost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        xp: prev.xp + 220 * nextTier.level,
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            `Fábrica: ${nextTier.name}`,
            `-${Math.round(nextTier.costDiscount * 100)}% custo · +${nextTier.dailyAutoUnits} un./dia`,
            -nextTier.cost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        empire: {
          ...prevEmp,
          factoryLevel: nextTier.level,
        },
      };
    });

    pushToasts([
      {
        id: `fac_up_${Date.now()}`,
        title: `${nextTier.name} inaugurada!`,
        detail: `Seleciona um produto para fabricar ${nextTier.dailyAutoUnits} un./dia automaticamente.`,
        tone: 'success',
      },
    ]);
  };

  const handleSelectFactoryProduct = (productId: string | null) => {
    playSound('click', state.soundEnabled);
    setState((prev) => {
      const prevEmp = getEmpire(prev);
      return {
        ...prev,
        empire: {
          ...prevEmp,
          factoryProductId: productId,
        },
      };
    });
  };

  const handleStartResearch = (projectId: string) => {
    if (!ensureWorkingHours()) return;
    const emp = getEmpire(state);
    const proj = RESEARCH_PROJECTS.find((p) => p.id === projectId);
    if (
      !proj ||
      emp.activeResearch ||
      emp.completedResearch.includes(projectId) ||
      emp.factoryLevel < proj.minFactoryLevel ||
      state.cash < proj.cost
    ) {
      return;
    }

    const bonuses = getEmpireBonuses(state);
    const effectiveDays = Math.max(2, Math.round(proj.durationDays * bonuses.researchSpeedMult));
    const endDay = state.day + effectiveDays;

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const prevEmp = getEmpire(prev);
      const nextCash = Math.round((prev.cash - proj.cost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            `Laboratório I&D: ${proj.name}`,
            `Conclusão em ${getCalendarDate(endDay).compactDateLabel} (${effectiveDays}d)`,
            -proj.cost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        empire: {
          ...prevEmp,
          activeResearch: {
            projectId: proj.id,
            startDay: prev.day,
            endDay,
          },
        },
      };
    });

    pushToasts([
      {
        id: `rd_start_${Date.now()}`,
        title: `Investigação iniciada: ${proj.name}`,
        detail: `Conclusão prevista para ${getCalendarDate(endDay).compactDateLabel} ${getCalendarDate(endDay).year}.`,
        tone: 'info',
      },
    ]);
  };

  const handleUpgradeHq = () => {
    if (!ensureWorkingHours()) return;
    const emp = getEmpire(state);
    const nextTier = HEADQUARTERS_TIERS.find((t) => t.level === emp.hqLevel + 1);
    if (!nextTier || state.companyLevel < nextTier.minCompanyLevel || state.cash < nextTier.cost) {
      return;
    }

    playSound('upgrade', state.soundEnabled);
    setState((prev) => {
      const prevEmp = getEmpire(prev);
      const nextCash = Math.round((prev.cash - nextTier.cost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        xp: prev.xp + 200 * nextTier.level,
        brandAwareness: Math.min(100, Math.round((prev.brandAwareness + 5) * 10) / 10),
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            `Sede Corporativa: ${nextTier.name}`,
            `Até ${nextTier.maxExecutives} Diretores C-Level · +${formatCurrency(nextTier.valuationBonus)} valuation`,
            -nextTier.cost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        empire: {
          ...prevEmp,
          hqLevel: nextTier.level,
        },
      };
    });

    pushToasts([
      {
        id: `hq_up_${Date.now()}`,
        title: `${nextTier.name} inaugurada!`,
        detail: `Podes contratar até ${nextTier.maxExecutives} Diretores C-Level.`,
        tone: 'success',
      },
    ]);
  };

  const handleHireExecutive = (execId: ExecutiveRoleId) => {
    if (!ensureWorkingHours()) return;
    const emp = getEmpire(state);
    const def = EXECUTIVES.find((e) => e.id === execId);
    const hqTier = HEADQUARTERS_TIERS.find((t) => t.level === emp.hqLevel);
    const maxExecs = hqTier?.maxExecutives ?? 0;
    if (
      !def ||
      emp.hiredExecutives.includes(execId) ||
      emp.hqLevel < def.minHqLevel ||
      emp.hiredExecutives.length >= maxExecs ||
      state.cash < def.hireCost
    ) {
      return;
    }

    playSound('achievement', state.soundEnabled);
    setState((prev) => {
      const prevEmp = getEmpire(prev);
      const nextCash = Math.round((prev.cash - def.hireCost) * 100) / 100;
      return {
        ...prev,
        cash: nextCash,
        xp: prev.xp + 180,
        cashLedger: [
          createCashTx(
            prev.day,
            'upgrades',
            `Contratação C-Level: ${def.title}`,
            `${def.name} · Salário ${formatCurrency(def.monthlySalary)}/mês (dia 28)`,
            -def.hireCost,
            nextCash
          ),
          ...(prev.cashLedger ?? []),
        ].slice(0, 100),
        empire: {
          ...prevEmp,
          hiredExecutives: [...prevEmp.hiredExecutives, execId],
        },
      };
    });

    pushToasts([
      {
        id: `exec_hire_${Date.now()}`,
        title: `${def.name} entrou para a administração!`,
        detail: def.effectLabel,
        tone: 'success',
      },
    ]);
  };

  const handleFireExecutive = (execId: ExecutiveRoleId) => {
    const def = EXECUTIVES.find((e) => e.id === execId);
    if (!def) return;
    playSound('click', state.soundEnabled);
    setState((prev) => {
      const prevEmp = getEmpire(prev);
      return {
        ...prev,
        empire: {
          ...prevEmp,
          hiredExecutives: prevEmp.hiredExecutives.filter((id) => id !== execId),
        },
      };
    });
    pushToasts([
      {
        id: `exec_fire_${Date.now()}`,
        title: `${def.name} dispensado(a)`,
        detail: 'O respetivo salário foi removido da folha mensal de pagamentos.',
        tone: 'info',
      },
    ]);
  };

  // Save Export / Import / Reset
  const handleQuickSave = () => {
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
      setLastSavedAt(new Date().toISOString());
      playSound('upgrade', state.soundEnabled);
      pushToasts([
        {
          id: `qsave_${Date.now()}`,
          title: 'Jogo guardado!',
          detail: `${state.storeConfig.name} · ${getCalendarDate(state.day).compactDateLabel} ${getCalendarDate(state.day).year} guardado neste dispositivo.`,
          tone: 'success',
        },
      ]);
    } catch {
      pushToasts([
        {
          id: `qsave_err_${Date.now()}`,
          title: 'Não foi possível guardar no navegador',
          detail: 'Usa a opção "Código & Ficheiro Backup" para copiar o teu progresso.',
          tone: 'warning',
        },
      ]);
    }
  };

  const persistSlots = (nextSlots: Record<number, SaveSlotEntry | undefined>) => {
    setSaveSlots(nextSlots);
    try {
      localStorage.setItem(SAVE_SLOTS_STORAGE_KEY, JSON.stringify(nextSlots));
    } catch {
      // Ignore quota errors
    }
  };

  const handleSaveToSlot = (slotId: number) => {
    const entry: SaveSlotEntry = {
      slotId,
      savedAt: new Date().toISOString(),
      storeName: state.storeConfig.name,
      day: state.day,
      minuteOfDay: state.currentMinuteOfDay ?? 540,
      companyLevel: state.companyLevel,
      cash: state.cash,
      state,
    };
    persistSlots({ ...saveSlots, [slotId]: entry });
    playSound('upgrade', state.soundEnabled);
    pushToasts([
      {
        id: `slot_save_${slotId}_${Date.now()}`,
        title: `Guardado na Ranhura ${slotId}`,
        detail: `${entry.storeName} · Dia ${entry.day} (${formatCurrency(entry.cash, 2)}).`,
        tone: 'success',
      },
    ]);
  };

  const handleLoadFromSlot = (slotId: number) => {
    const entry = saveSlots[slotId];
    if (!entry) return;
    const loaded = hydrateGameState(entry.state);
    setState(loaded);
    setHasSavedSession(true);
    setShowStartMenu(false);
    setSpeed(isShiftOpen(loaded) ? userSettings.defaultClockSpeed : 0);
    playSound('click', loaded.soundEnabled);
    pushToasts([
      {
        id: `slot_load_${slotId}_${Date.now()}`,
        title: `Ranhura ${slotId} carregada`,
        detail: `${loaded.storeConfig.name} · ${getCalendarDate(loaded.day).compactDateLabel} ${getCalendarDate(loaded.day).year} restaurado.`,
        tone: 'success',
      },
    ]);
  };

  const handleDeleteSlot = (slotId: number) => {
    const next = { ...saveSlots };
    delete next[slotId];
    persistSlots(next);
    playSound('click', state.soundEnabled);
    pushToasts([
      {
        id: `slot_del_${slotId}_${Date.now()}`,
        title: `Ranhura ${slotId} apagada`,
        detail: 'A ranhura está agora livre para uma nova gravação.',
        tone: 'info',
      },
    ]);
  };

  const handleImportSaveCode = (rawCode: string): boolean => {
    try {
      const parsed = decodeSaveCode(rawCode);
      if (typeof parsed.day !== 'number' || typeof parsed.cash !== 'number') {
        throw new Error('Código inválido');
      }
      const loaded = hydrateGameState(parsed);
      setState(loaded);
      setHasSavedSession(true);
      setShowStartMenu(false);
      setSpeed(isShiftOpen(loaded) ? userSettings.defaultClockSpeed : 0);
      playSound('upgrade', loaded.soundEnabled);
      pushToasts([
        {
          id: `code_imp_${Date.now()}`,
          title: 'Progresso carregado por código!',
          detail: `${loaded.storeConfig.name} · ${getCalendarDate(loaded.day).compactDateLabel} ${getCalendarDate(loaded.day).year} restaurado.`,
          tone: 'success',
        },
      ]);
      return true;
    } catch {
      pushToasts([
        {
          id: `code_err_${Date.now()}`,
          title: 'Código de gravação inválido',
          detail: 'Confirma que colaste o código MERCATO1:... completo sem cortar o início ou fim.',
          tone: 'warning',
        },
      ]);
      return false;
    }
  };

  const handleExportSave = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mercato-save-${getCalendarDate(state.day).isoDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToasts([
      {
        id: `exp_${Date.now()}`,
        title: 'Progresso exportado',
        detail: `Ficheiro JSON guardado (${getCalendarDate(state.day).shortDateLabel} ${getCalendarDate(state.day).year}).`,
        tone: 'info',
      },
    ]);
  };

  const handleImportSave = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<GameState>;
        if (typeof parsed.day !== 'number' || typeof parsed.cash !== 'number') {
          throw new Error('Formato inválido');
        }
        const loaded = hydrateGameState(parsed);
        setState(loaded);
        setHasSavedSession(true);
        setShowStartMenu(false);
        setSpeed(isShiftOpen(loaded) ? userSettings.defaultClockSpeed : 0);
        pushToasts([
          {
            id: `imp_${Date.now()}`,
            title: 'Save importado com sucesso',
            detail: `Carregado progresso de ${getCalendarDate(loaded.day).compactDateLabel} ${getCalendarDate(loaded.day).year}.`,
            tone: 'success',
          },
        ]);
      } catch {
        pushToasts([
          {
            id: `imp_err_${Date.now()}`,
            title: 'Erro ao importar ficheiro',
            detail: 'Verifica se escolheste um ficheiro JSON válido do Mercato.',
            tone: 'warning',
          },
        ]);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetGameImmediate = () => {
    const fresh = createInitialGameState();
    fresh.soundEnabled = state.soundEnabled;
    setState(fresh);
    localStorage.removeItem(SAVE_STORAGE_KEY);
    setHasSavedSession(false);
    setActiveNav('visao_geral');
    setSpeed(showStartMenu ? 0 : userSettings.defaultClockSpeed);
    pushToasts([
      {
        id: `rst_${Date.now()}`,
        title: 'Novo jogo iniciado',
        detail: 'Começaste uma nova empresa do zero em 1 de Janeiro de 2026.',
        tone: 'info',
      },
    ]);
  };

  const savedSlotsCount = Object.values(saveSlots).filter(Boolean).length;
  const hasExistingProgress =
    hasSavedSession ||
    state.day > 1 ||
    state.stats.totalOrders > 0 ||
    state.cash !== 2200 ||
    state.storeConfig.name !== 'Norte & Linha';

  const usedSlots = getUsedWarehouseSlots(state);
  const capacity = getWarehouseCapacity(state);
  const occupancyPct = Math.round((usedSlots / capacity) * 100);
  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeNav) ?? NAV_ITEMS[0];
  const todayCal = getCalendarDate(state.day);
  const tomorrowCal = getCalendarDate(state.day + 1);

  const navigateTo = (section: NavSection, previewStore = false) => {
    setActiveNav(section);
    if (section === 'loja') {
      setStoreViewMode(previewStore ? 'preview' : 'manage');
    }
    setMobileMenuOpen(false);
  };

  return (
    <>
      {showStartMenu ? (
        <StartMenuScreen
          state={state}
          hasExistingProgress={hasExistingProgress}
          savedSlotsCount={savedSlotsCount}
          onContinueGame={handleContinueFromStartMenu}
          onStartNewGame={handleStartNewGameFromMenu}
          onOpenLoadModal={() => setSaveModalOpen(true)}
          onOpenSettings={() => setSettingsModalOpen(true)}
        />
      ) : (
        <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/40 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0">
          <div className="h-16 px-6 border-b border-slate-200 flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('visao_geral')}
              className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Mercato
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              aria-label="Fechar menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              let trailingText: string | null = null;
              if (item.id === 'armazem') trailingText = `${occupancyPct}%`;
              if (item.id === 'publicidade' && state.activeCampaigns.length > 0) {
                trailingText = `${state.activeCampaigns.length}`;
              }
              if (item.id === 'mercado' && state.activeDilemma) {
                trailingText = 'CEO';
              }
              if (item.id === 'imperio') {
                const empState = getEmpire(state);
                const activeB2BCount = empState.b2bContracts.filter(
                  (c) => c.status === 'ativo'
                ).length;
                if (empState.ipo.isPublic) {
                  trailingText = empState.ipo.ticker;
                } else if (activeB2BCount > 0) {
                  trailingText = `${activeB2BCount} B2B`;
                }
              }
              if (item.id === 'conquistas') {
                trailingText = `${state.unlockedAchievements.length}/${ACHIEVEMENTS.length}`;
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="inline-flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {trailingText && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isActive
                          ? 'text-slate-300'
                          : trailingText === 'CEO'
                            ? 'text-blue-700 font-semibold'
                            : 'text-slate-400'
                      }`}
                    >
                      {trailingText}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Summary & Save Utilities */}
        <div className="p-4 border-t border-slate-200 space-y-4 shrink-0">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="truncate pr-2">{state.storeConfig.name}</span>
              <span className="font-mono tabular-nums shrink-0">Nv. {state.companyLevel}</span>
            </div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
              {formatCurrency(state.cash, 2)}
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500">
              <span>Hoje: {state.todayProgress?.orders ?? 0} enc.</span>
              <span className="text-emerald-700 font-medium">
                +{formatCurrency(state.todayProgress?.revenue ?? 0, 2)}
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setSaveModalOpen(true);
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Guardar / Carregar Jogo
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSettingsModalOpen(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-slate-600" />
                Definições
              </button>

              <button
                type="button"
                onClick={handleReturnToStartMenu}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Home className="w-3.5 h-3.5 text-slate-600" />
                Início
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 cursor-pointer"
              aria-label="Abrir navegação"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 whitespace-nowrap">
                {state.storeConfig.name}
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate whitespace-nowrap">
                {activeNavMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <ClockScheduleControl
              state={state}
              speed={speed}
              isOpenPopover={schedulePopoverOpen}
              onTogglePopover={setSchedulePopoverOpen}
              onSetSpeed={handleSetClockSpeed}
              onUpdateSchedule={handleUpdateWorkSchedule}
              onAdvanceDay={stepOneDay}
            />

            {/* Mobile compact Play/Pause button (always visible on small viewports) */}
            <button
              type="button"
              onClick={() => handleSetClockSpeed(speed === 0 ? 1 : 0)}
              title={speed === 0 ? 'Retomar relógio (1x)' : 'Pausar relógio'}
              className={`sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                speed === 0 && shiftOpen
                  ? 'bg-blue-700 text-white hover:bg-blue-800 shadow-xs'
                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
            >
              {speed === 0 ? (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Play</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span className="font-mono">{speed}x</span>
                </>
              )}
            </button>

            {/* Full Speed Controls on sm+ */}
            <div className="hidden sm:flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => handleSetClockSpeed(0)}
                title="Pausar relógio do turno"
                className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  speed === 0
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Pause className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleSetClockSpeed(1)}
                title="Relógio a velocidade normal (1x) — pausa na hora de fecho"
                className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  speed === 1
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Play className="w-3 h-3" />
                1x
              </button>
              <button
                type="button"
                onClick={() => handleSetClockSpeed(2)}
                title="Relógio rápido (2x) — pausa na hora de fecho"
                className={`px-2 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  speed === 2
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                2x
              </button>
              <button
                type="button"
                onClick={() => handleSetClockSpeed(4)}
                title="Relógio muito rápido (4x) — pausa na hora de fecho"
                className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  speed === 4
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FastForward className="w-3 h-3" />
                4x
              </button>
            </div>

            <button
              type="button"
              onClick={stepOneDay}
              title="Fechar contas do dia e avançar manualmente para o dia seguinte"
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !shiftOpen
                  ? 'bg-blue-700 text-white hover:bg-blue-800 shadow-xs'
                  : 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-50'
              }`}
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Avançar Dia</span>
              <span className="sm:hidden">Avançar</span>
            </button>

            <button
              type="button"
              onClick={() => setSaveModalOpen(true)}
              title="Guardar ou carregar jogo (ranhuras, código e ficheiro)"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold bg-white text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Guardar jogo"
            >
              <Save className="w-3.5 h-3.5 text-blue-700" />
              <span className="hidden md:inline">Guardar</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsModalOpen(true)}
              title="Abrir definições do simulador"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold bg-white text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Definições"
            >
              <Settings className="w-3.5 h-3.5 text-slate-600" />
              <span className="hidden lg:inline">Definições</span>
            </button>
          </div>

          <div className="hidden xl:block shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('loja', true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ver Loja
            </button>
          </div>
        </header>

        {shiftOpen && speed === 0 && (
          <div className="bg-slate-100 border-b border-slate-200 px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-800">
            <span>
              <strong>Relógio em pausa:</strong> o tempo está parado. Carrega em{' '}
              <strong>Retomar</strong> para continuar o turno de trabalho e receber compras.
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleSetClockSpeed(1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Retomar (1x)
              </button>
              <button
                type="button"
                onClick={() => handleSetClockSpeed(2)}
                className="px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
              >
                2x
              </button>
              <button
                type="button"
                onClick={() => handleSetClockSpeed(4)}
                className="px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
              >
                4x
              </button>
            </div>
          </div>
        )}

        {!shiftOpen && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-950">
            <span>
              <strong>Expediente encerrado ({formatHour(schedule.closeHour)}):</strong> O turno de{' '}
              {todayCal.compactDateLabel} {todayCal.year} terminou. Avança para o dia seguinte ou
              prolonga o horário para continuar a trabalhar hoje.
            </span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setSchedulePopoverOpen(true)}
                className="font-semibold text-amber-900 underline whitespace-nowrap cursor-pointer"
              >
                Alterar Horário
              </button>
              <button
                type="button"
                onClick={stepOneDay}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                Avançar para {tomorrowCal.compactDateLabel}
              </button>
            </div>
          </div>
        )}

        {state.cash < 0 && (
          <div className="bg-rose-50 border-b border-rose-200 px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-rose-900">
            <span>
              <strong>Saldo negativo ({formatCurrency(state.cash, 2)}):</strong>{' '}
              {getCashDiagnosis(state).headline}
            </span>
            <div className="flex items-center gap-3 self-start sm:self-auto shrink-0">
              <button
                type="button"
                onClick={() => navigateTo('gestao')}
                className="px-3 py-1.5 rounded-lg bg-rose-700 text-white font-semibold hover:bg-rose-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                Plano de Resgate
              </button>
              <button
                type="button"
                onClick={() => navigateTo('gestao')}
                className="font-semibold underline whitespace-nowrap cursor-pointer"
              >
                Ver Extrato
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {activeNav === 'visao_geral' && (
            <OverviewPanel
              state={state}
              onNavigate={(sec) => navigateTo(sec)}
              onDismissGuide={() => setState((prev) => ({ ...prev, guideDismissed: true }))}
              onResolveDilemma={handleResolveDilemma}
            />
          )}

          {activeNav === 'fornecedores' && (
            <SuppliersPanel
              state={state}
              onBuyProduct={handleBuyProduct}
              onCreatePrivateLabel={handleCreatePrivateLabel}
              onUpgradeSupplierLogistics={handleUpgradeSupplierLogistics}
              onGoToWarehouse={() => navigateTo('armazem')}
            />
          )}

          {activeNav === 'armazem' && (
            <WarehousePanel
              state={state}
              onUpgradeWarehouse={handleUpgradeWarehouse}
              onBuildWarehouseAnnex={handleBuildWarehouseAnnex}
              onBuyWarehouseUpgrade={handleBuyWarehouseUpgrade}
              onSelectCarrier={handleSelectCarrier}
              onUnlockMarket={handleUnlockMarket}
              onLiquidateProduct={handleLiquidateProduct}
              onUpdateAutoRestock={handleUpdateAutoRestock}
              onGoToSuppliers={() => navigateTo('fornecedores')}
            />
          )}

          {activeNav === 'loja' && (
            <StorePanel
              key={storeViewMode}
              state={state}
              initialView={storeViewMode}
              onUpdateStoreConfig={handleUpdateStoreConfig}
              onUpgradeStore={handleUpgradeStore}
              onUpdateProductPrice={handleUpdateProductPrice}
              onToggleListed={handleToggleListed}
              onToggleFlashSale={handleToggleFlashSale}
              onGoToSuppliers={() => navigateTo('fornecedores')}
            />
          )}

          {activeNav === 'publicidade' && (
            <MarketingPanel
              state={state}
              onLaunchCampaign={handleLaunchCampaign}
              onSendEmailCampaign={handleSendEmailCampaign}
              onCreateCoupon={handleCreateCoupon}
              onToggleCoupon={handleToggleCoupon}
              onDeleteCoupon={handleDeleteCoupon}
            />
          )}

          {activeNav === 'mercado' && (
            <MarketPanel
              state={state}
              onAcquireCompetitor={handleAcquireCompetitor}
              onResolveDilemma={handleResolveDilemma}
            />
          )}

          {activeNav === 'gestao' && (
            <ManagementPanel
              state={state}
              onUpgradeStaff={handleUpgradeStaff}
              onTakeLoan={handleTakeLoan}
              onRepayLoan={handleRepayLoan}
              onRaiseInvestment={handleRaiseInvestment}
              onActivateEmergencyRescue={handleActivateEmergencyRescue}
              onNavigate={(sec) => navigateTo(sec)}
            />
          )}

          {activeNav === 'imperio' && (
            <EmpirePanel
              state={state}
              onOpenPhysicalStore={handleOpenPhysicalStore}
              onUpgradePhysicalStore={handleUpgradePhysicalStore}
              onAcceptB2BContract={handleAcceptB2BContract}
              onFulfillB2BContract={handleFulfillB2BContract}
              onLaunchIpo={handleLaunchIpo}
              onBuybackShares={handleBuybackShares}
              onTradeMarketStock={handleTradeMarketStock}
              onActivateVipClub={handleActivateVipClub}
              onSetVipFee={handleSetVipFee}
              onUpgradeMobileApp={handleUpgradeMobileApp}
              onUpgradeFactory={handleUpgradeFactory}
              onSelectFactoryProduct={handleSelectFactoryProduct}
              onStartResearch={handleStartResearch}
              onUpgradeHq={handleUpgradeHq}
              onHireExecutive={handleHireExecutive}
              onFireExecutive={handleFireExecutive}
            />
          )}

          {activeNav === 'conquistas' && <AchievementsPanel state={state} />}
        </main>
      </div>
    </div>
      )}

      <SaveManagerModal
        open={saveModalOpen}
        state={state}
        lastSavedAt={lastSavedAt}
        slots={saveSlots}
        onClose={() => setSaveModalOpen(false)}
        onQuickSave={handleQuickSave}
        onSaveToSlot={handleSaveToSlot}
        onLoadFromSlot={handleLoadFromSlot}
        onDeleteSlot={handleDeleteSlot}
        onExportJson={handleExportSave}
        onImportJsonFile={handleImportSave}
        onImportSaveCode={handleImportSaveCode}
      />

      <SettingsModal
        open={settingsModalOpen}
        inGame={!showStartMenu}
        state={state}
        userSettings={userSettings}
        onClose={() => setSettingsModalOpen(false)}
        onUpdateUserSettings={handleUpdateUserSettings}
        onToggleSound={() =>
          setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
        }
        onToggleGuide={() =>
          setState((prev) => ({ ...prev, guideDismissed: !prev.guideDismissed }))
        }
        onUpdateStoreName={(name) => handleUpdateStoreConfig({ name })}
        onUpdateSchedule={handleUpdateWorkSchedule}
        onOpenSaveManager={() => setSaveModalOpen(true)}
        onReturnToStartMenu={handleReturnToStartMenu}
        onResetGame={handleResetGameImmediate}
      />

      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto bg-white border rounded-xl px-4 py-3 shadow-sm flex items-start justify-between gap-3 ${
                toast.tone === 'success'
                  ? 'border-emerald-200'
                  : toast.tone === 'warning'
                    ? 'border-amber-200'
                    : 'border-slate-200'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900">{toast.title}</p>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{toast.detail}</p>
              </div>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="text-slate-400 hover:text-slate-700 shrink-0 cursor-pointer"
                aria-label="Fechar notificação"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
