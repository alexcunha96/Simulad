import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Check,
  Crown,
  Factory,
  FlaskConical,
  Handshake,
  Landmark,
  LineChart,
  Lock,
  Smartphone,
  Sparkles,
  Store,
  Target,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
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
  VIP_FEE_OPTIONS,
} from '../data/empireData';
import {
  calculateCompanyValuation,
  getAllProducts,
  getEmpire,
  getEmpireBonuses,
} from '../engine/simulation';
import { ExecutiveRoleId, GameState } from '../types/game';
import {
  PAYROLL_DAY_OF_MONTH,
  formatCurrency,
  formatNumber,
  getCalendarDate,
} from '../utils/format';

type EmpireTab = 'lojas' | 'b2b' | 'bolsa' | 'vip' | 'fabrica' | 'sede';

interface EmpirePanelProps {
  state: GameState;
  onOpenPhysicalStore: (storeId: string) => void;
  onUpgradePhysicalStore: (storeId: string) => void;
  onAcceptB2BContract: (contractId: string) => void;
  onFulfillB2BContract: (contractId: string) => void;
  onLaunchIpo: (ticker: string, floatPercent: 10 | 20) => void;
  onBuybackShares: () => void;
  onTradeMarketStock: (ticker: string, deltaShares: number) => void;
  onActivateVipClub: () => void;
  onSetVipFee: (fee: number) => void;
  onUpgradeMobileApp: () => void;
  onUpgradeFactory: () => void;
  onSelectFactoryProduct: (productId: string | null) => void;
  onStartResearch: (projectId: string) => void;
  onUpgradeHq: () => void;
  onHireExecutive: (execId: ExecutiveRoleId) => void;
  onFireExecutive: (execId: ExecutiveRoleId) => void;
}

const SUB_TABS: { id: EmpireTab; label: string; icon: typeof Store }[] = [
  { id: 'lojas', label: 'Lojas Físicas', icon: Store },
  { id: 'b2b', label: 'Contratos B2B', icon: Handshake },
  { id: 'bolsa', label: 'Bolsa & IPO', icon: LineChart },
  { id: 'vip', label: 'Clube VIP & App', icon: Smartphone },
  { id: 'fabrica', label: 'Fábrica & I&D', icon: Factory },
  { id: 'sede', label: 'Sede & Diretores', icon: Building2 },
];

export function EmpirePanel({
  state,
  onOpenPhysicalStore,
  onUpgradePhysicalStore,
  onAcceptB2BContract,
  onFulfillB2BContract,
  onLaunchIpo,
  onBuybackShares,
  onTradeMarketStock,
  onActivateVipClub,
  onSetVipFee,
  onUpgradeMobileApp,
  onUpgradeFactory,
  onSelectFactoryProduct,
  onStartResearch,
  onUpgradeHq,
  onHireExecutive,
  onFireExecutive,
}: EmpirePanelProps) {
  const [activeTab, setActiveTab] = useState<EmpireTab>('lojas');
  const [ipoTickerInput, setIpoTickerInput] = useState<string>(() => {
    const clean = state.storeConfig.name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z]/g, '')
      .toUpperCase()
      .slice(0, 4);
    return clean.length >= 3 ? clean : 'MRCT';
  });
  const [ipoFloatPercent, setIpoFloatPercent] = useState<10 | 20>(10);

  const emp = getEmpire(state);
  const bonuses = getEmpireBonuses(state);
  const valuation = calculateCompanyValuation(state);
  const allProducts = useMemo(() => getAllProducts(state), [state]);
  const unlockedProducts = useMemo(
    () => allProducts.filter((p) => p.unlockLevel <= state.companyLevel),
    [allProducts, state.companyLevel]
  );

  const cycle = emp.economicCycle;
  const cycleReviewCal = getCalendarDate(cycle.nextReviewDay);
  const annualGoal = emp.annualGoal;
  const revGoalPct = Math.min(
    100,
    Math.round((annualGoal.yearRevenue / Math.max(1, annualGoal.targetRevenue)) * 100)
  );
  const ordGoalPct = Math.min(
    100,
    Math.round((annualGoal.yearOrders / Math.max(1, annualGoal.targetOrders)) * 100)
  );

  const activeB2B = emp.b2bContracts.filter((c) => c.status === 'ativo');
  const availableB2B = emp.b2bContracts.filter((c) => c.status === 'disponivel');
  const pastB2B = emp.b2bContracts.filter(
    (c) => c.status === 'concluido' || c.status === 'falhado'
  );

  const currentHq = HEADQUARTERS_TIERS.find((h) => h.level === emp.hqLevel);
  const maxExecs = currentHq?.maxExecutives ?? 0;

  // Portfolio totals
  const portfolioValue = emp.ipo.marketStocks.reduce((s, st) => s + st.sharesOwned * st.price, 0);
  const portfolioCost = emp.ipo.marketStocks.reduce(
    (s, st) => s + st.sharesOwned * st.avgBuyPrice,
    0
  );
  const portfolioPnL = portfolioValue - portfolioCost;

  // IPO estimates
  const founderEquity = state.founderEquityPercent ?? 100;
  const canLaunchIpoValuation = valuation >= IPO_MIN_VALUATION;
  const canLaunchIpoLevel = state.companyLevel >= IPO_MIN_COMPANY_LEVEL;
  const canLaunchIpoEquity = founderEquity - ipoFloatPercent >= 40;
  const sanitizedTicker = ipoTickerInput.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 5);
  const canLaunchIpo =
    !emp.ipo.isPublic &&
    canLaunchIpoValuation &&
    canLaunchIpoLevel &&
    canLaunchIpoEquity &&
    sanitizedTicker.length >= 3;
  const ipoEstimatedRaise = Math.round(valuation * (ipoFloatPercent / 100) * 1.15);
  const ipoEstimatedSharePrice = Math.round((valuation / 10000) * 100) / 100;

  const buybackCost = emp.ipo.isPublic
    ? Math.round(emp.ipo.sharePrice * emp.ipo.totalShares * 0.05 * 1.05)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 flex items-center gap-2.5">
            <Crown className="w-6 h-6 text-blue-700 shrink-0" />
            Império & Expansão Corporativa
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Expande para lojas físicas, contratos B2B, entrada em Bolsa, fábrica própria, I&D e
            administração C-Level
          </p>
        </div>
        <div className="text-xs text-slate-500 font-mono tabular-nums">
          Manutenção Império: {formatCurrency(bonuses.dailyEmpireUpkeep)}/dia
        </div>
      </div>

      {/* Top Executive KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Economic Cycle */}
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Ciclo Económico</span>
            <span className="text-[11px] font-mono tabular-nums text-slate-400">
              Rev. {cycleReviewCal.shortDateLabel}
            </span>
          </div>
          <div className="text-base font-semibold text-slate-900 mt-1 truncate">{cycle.name}</div>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            Procura{' '}
            <span
              className={
                cycle.demandMultiplier > 1
                  ? 'text-emerald-700 font-semibold'
                  : cycle.demandMultiplier < 1
                    ? 'text-amber-700 font-semibold'
                    : 'text-slate-700'
              }
            >
              {cycle.demandMultiplier >= 1 ? '+' : ''}
              {Math.round((cycle.demandMultiplier - 1) * 100)}%
            </span>{' '}
            · Fornec.{' '}
            <span
              className={
                cycle.supplierCostMultiplier < 1
                  ? 'text-emerald-700 font-semibold'
                  : cycle.supplierCostMultiplier > 1
                    ? 'text-rose-700 font-semibold'
                    : 'text-slate-700'
              }
            >
              {cycle.supplierCostMultiplier >= 1 ? '+' : ''}
              {Math.round((cycle.supplierCostMultiplier - 1) * 100)}%
            </span>
          </p>
        </div>

        {/* Annual Board Goal */}
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
              <Target className="w-3.5 h-3.5 text-blue-700" />
              Meta Anual ({annualGoal.year})
            </span>
            <span className="text-[11px] font-mono tabular-nums font-semibold text-emerald-700">
              {annualGoal.claimed ? 'Concluída' : `+${formatCurrency(annualGoal.rewardCash)}`}
            </span>
          </div>
          <div className="mt-2 space-y-1.5">
            <div>
              <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-600">
                <span>Receita</span>
                <span>
                  {formatCurrency(annualGoal.yearRevenue)} /{' '}
                  {formatCurrency(annualGoal.targetRevenue)}
                </span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mt-0.5">
                <div className="h-full bg-blue-700" style={{ width: `${revGoalPct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-600">
                <span>Encomendas</span>
                <span>
                  {formatNumber(annualGoal.yearOrders)} / {formatNumber(annualGoal.targetOrders)}
                </span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mt-0.5">
                <div className="h-full bg-emerald-600" style={{ width: `${ordGoalPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* IPO & Valuation */}
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              {emp.ipo.isPublic ? `Cotada · ${emp.ipo.ticker}` : 'Empresa Privada'}
            </span>
            <span className="text-[11px] font-mono tabular-nums text-slate-400">
              Equity {founderEquity}%
            </span>
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-blue-700 mt-1">
            {emp.ipo.isPublic
              ? `${formatCurrency(emp.ipo.sharePrice, 2)} / ação`
              : formatCurrency(valuation)}
          </div>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            {emp.ipo.isPublic
              ? `Cap. Bolsista: ${formatCurrency(emp.ipo.sharePrice * emp.ipo.totalShares)}`
              : `IPO disponível a partir de ${formatCurrency(IPO_MIN_VALUATION)}`}
          </p>
        </div>

        {/* Empire Assets Summary */}
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Infraestrutura Global</span>
          <div className="text-base font-semibold text-slate-900 mt-1 font-mono tabular-nums">
            {emp.physicalStores.length}/{PHYSICAL_STORES.length} Lojas · Nv.{emp.factoryLevel}{' '}
            Fábrica
          </div>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            Sede Nv.{emp.hqLevel} · {emp.hiredExecutives.length}/{maxExecs} Diretores ·{' '}
            {emp.vipClub.active ? `${formatNumber(emp.vipClub.members)} VIP` : 'VIP inativo'}
          </p>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-1.5 flex items-center gap-1 overflow-x-auto">
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          let countTag: string | null = null;
          if (tab.id === 'lojas' && emp.physicalStores.length > 0) {
            countTag = `${emp.physicalStores.length}`;
          }
          if (tab.id === 'b2b' && activeB2B.length > 0) {
            countTag = `${activeB2B.length}`;
          }
          if (tab.id === 'bolsa' && emp.ipo.isPublic) {
            countTag = emp.ipo.ticker;
          }
          if (tab.id === 'fabrica' && emp.activeResearch) {
            countTag = 'I&D';
          }
          if (tab.id === 'sede' && emp.hiredExecutives.length > 0) {
            countTag = `${emp.hiredExecutives.length}`;
          }

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
              {countTag && (
                <span
                  className={`font-mono tabular-nums text-[11px] ${
                    isSelected ? 'text-slate-300' : 'text-blue-700 font-semibold'
                  }`}
                >
                  {countTag}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PHYSICAL STORES */}
      {activeTab === 'lojas' && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Lojas Físicas & Flagship Stores
              </h3>
              <p className="text-xs text-slate-500">
                Cada loja gera vendas presenciais diárias, +135 visitas orgânicas por nível e reduz
                devoluções online via Click & Collect
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {emp.physicalStores.length} de {PHYSICAL_STORES.length} cidades abertas
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {PHYSICAL_STORES.map((def) => {
              const owned = emp.physicalStores.find((s) => s.storeId === def.id);
              const locked = !owned && state.companyLevel < def.minCompanyLevel;
              const level = owned?.level ?? 0;
              const isMax = level >= 3;
              const currentRent = owned
                ? Math.round(def.dailyRent * (1 + (level - 1) * 0.4))
                : def.dailyRent;
              const levelMult = level === 3 ? 2.45 : level === 2 ? 1.65 : 1;
              const estDailySales = Math.round(def.baseDailyRevenue * levelMult);
              const upgradeCost = owned
                ? Math.round(def.openCost * (level === 1 ? 0.85 : 1.35))
                : def.openCost;
              const canAfford = state.cash >= upgradeCost;

              return (
                <div
                  key={def.id}
                  className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                    owned ? 'border-blue-200' : 'border-slate-200'
                  } ${locked ? 'opacity-75' : ''}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs text-slate-500">
                          {def.country} · {def.district}
                        </span>
                        <h4 className="text-base font-semibold text-slate-900">{def.city}</h4>
                      </div>
                      {owned ? (
                        <span className="text-xs font-semibold text-blue-700 whitespace-nowrap">
                          {PHYSICAL_STORE_LEVEL_LABELS[level]}
                        </span>
                      ) : locked ? (
                        <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : null}
                    </div>

                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{def.description}</p>

                    {owned && (
                      <div className="grid grid-cols-3 gap-1.5 mt-3">
                        {[1, 2, 3].map((step) => (
                          <div
                            key={step}
                            className={`h-1.5 rounded-full ${
                              step <= level ? 'bg-blue-700' : 'bg-slate-100'
                            }`}
                          />
                        ))}
                      </div>
                    )}

                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                      <div className="flex justify-between">
                        <span>Receita presencial base</span>
                        <span className="font-mono tabular-nums font-semibold text-emerald-700">
                          ~{formatCurrency(estDailySales)}/dia
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Renda diária</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {formatCurrency(currentRent)}/dia
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Notoriedade de marca</span>
                        <span className="font-mono tabular-nums text-blue-700">
                          +{def.brandBonus} pts
                        </span>
                      </div>
                      {owned && (
                        <div className="flex justify-between">
                          <span>Faturação acumulada</span>
                          <span className="font-mono tabular-nums font-medium text-slate-900">
                            {formatCurrency(owned.totalRevenue)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    {locked ? (
                      <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        Requer Nível {def.minCompanyLevel}
                      </span>
                    ) : !owned ? (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onOpenPhysicalStore(def.id)}
                        className={`w-full py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                          canAfford
                            ? 'bg-slate-900 text-white hover:bg-slate-800'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        Abrir Pop-Up · {formatCurrency(def.openCost)}
                      </button>
                    ) : isMax ? (
                      <div className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5">
                        <Check className="w-4 h-4" />
                        Flagship Store no nível máximo
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUpgradePhysicalStore(def.id)}
                        className={`w-full py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                          canAfford
                            ? 'bg-blue-700 text-white hover:bg-blue-800'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        Evoluir para {PHYSICAL_STORE_LEVEL_LABELS[level + 1]} ·{' '}
                        {formatCurrency(upgradeCost)}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: B2B CONTRACTS */}
      {activeTab === 'b2b' && (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Contratos B2B & Encomendas Empresariais
              </h3>
              <p className="text-xs text-slate-500">
                Aceita grandes lotes para empresas e entrega diretamente do teu armazém antes do
                prazo no calendário real
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {emp.completedB2BCount} contratos concluídos · {activeB2B.length}/3 ativos
            </span>
          </div>

          {/* Active B2B Contracts */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">Contratos em Execução</h4>
            {activeB2B.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
                Não tens contratos B2B ativos neste momento. Aceita uma proposta empresarial abaixo.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeB2B.map((c) => {
                  const stockQty = state.inventory[c.productId]?.quantity ?? 0;
                  const ready = stockQty >= c.quantity;
                  const daysLeft = Math.max(0, c.deadlineDay - state.day);
                  const deadlineCal = getCalendarDate(c.deadlineDay);

                  return (
                    <div
                      key={c.id}
                      className="bg-white border border-blue-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-xs text-slate-500">{c.sector}</span>
                            <h5 className="text-base font-semibold text-slate-900">
                              {c.clientName}
                            </h5>
                          </div>
                          <span
                            className={`text-xs font-mono tabular-nums font-semibold whitespace-nowrap ${
                              daysLeft <= 2 ? 'text-rose-700' : 'text-blue-700'
                            }`}
                          >
                            Prazo: {deadlineCal.shortDateLabel} ({daysLeft}d)
                          </span>
                        </div>

                        <div className="mt-3 p-3 bg-slate-50 border border-slate-200/70 rounded-lg space-y-1.5 text-xs">
                          <div className="flex justify-between">
                            <span className="text-slate-600">Produto pedido</span>
                            <span className="font-semibold text-slate-900">{c.productName}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-600">Stock disponível / Pedido</span>
                            <span
                              className={`font-mono tabular-nums font-semibold ${
                                ready ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {formatNumber(stockQty)} / {formatNumber(c.quantity)} un.
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-600">Pagamento na entrega</span>
                            <span className="font-mono tabular-nums font-semibold text-emerald-700">
                              +{formatCurrency(c.rewardCash)} · +{c.rewardXp} XP
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-600">Penalização por falha</span>
                            <span className="font-mono tabular-nums text-rose-700">
                              -{formatCurrency(c.penaltyCash)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => onFulfillB2BContract(c.id)}
                        className={`w-full py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                          ready
                            ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {ready
                          ? `Entregar Lote (${c.quantity} un.) · +${formatCurrency(c.rewardCash)}`
                          : `Faltam ${c.quantity - stockQty} un. no armazém`}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Available B2B Proposals */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">
              Propostas Comerciais Disponíveis
            </h4>
            {availableB2B.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
                Novas propostas empresariais chegam automaticamente ao avançar dias no calendário.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {availableB2B.map((c) => {
                  const deadlineCal = getCalendarDate(c.deadlineDay);
                  const daysLeft = Math.max(0, c.deadlineDay - state.day);
                  const maxActiveReached = activeB2B.length >= 3;

                  return (
                    <div
                      key={c.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <span className="text-xs text-slate-500">{c.sector}</span>
                        <h5 className="text-base font-semibold text-slate-900">{c.clientName}</h5>
                        <div className="mt-3 pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                          <div className="flex justify-between gap-2">
                            <span>Pedido</span>
                            <span className="font-medium text-slate-900 text-right">
                              {c.quantity}x {c.productName}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Valor do contrato</span>
                            <span className="font-mono tabular-nums font-semibold text-emerald-700">
                              {formatCurrency(c.rewardCash)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Prazo limite</span>
                            <span className="font-mono tabular-nums text-slate-900">
                              {deadlineCal.compactDateLabel} ({daysLeft}d)
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Multa se falhar</span>
                            <span className="font-mono tabular-nums text-rose-700">
                              -{formatCurrency(c.penaltyCash)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={maxActiveReached}
                        onClick={() => onAcceptB2BContract(c.id)}
                        className={`w-full py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                          !maxActiveReached
                            ? 'bg-slate-900 text-white hover:bg-slate-800'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {maxActiveReached ? 'Limite de 3 contratos ativos' : 'Aceitar Contrato'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* History */}
          {pastB2B.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h4 className="text-sm font-semibold text-slate-900 mb-3">Histórico B2B Recente</h4>
              <div className="divide-y divide-slate-100 text-xs">
                {pastB2B.slice(0, 8).map((c) => (
                  <div key={c.id} className="py-2 flex items-center justify-between gap-3">
                    <span className="text-slate-700">
                      <strong className="font-medium text-slate-900">{c.clientName}</strong> ·{' '}
                      {c.quantity}x {c.productName}
                    </span>
                    <span
                      className={`font-mono tabular-nums font-semibold whitespace-nowrap ${
                        c.status === 'concluido' ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {c.status === 'concluido'
                        ? `Concluído · +${formatCurrency(c.rewardCash)}`
                        : `Falhado · -${formatCurrency(c.penaltyCash)}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: IPO & STOCK MARKET */}
      {activeTab === 'bolsa' && (
        <section className="space-y-6">
          {/* Player IPO Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-blue-700" />
                  {emp.ipo.isPublic
                    ? `Bolsa de Valores · ${state.storeConfig.name} (${emp.ipo.ticker})`
                    : 'Entrada em Bolsa (IPO)'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {emp.ipo.isPublic
                    ? 'A tua empresa está cotada na Euronext Mercato. O preço das ações evolui diariamente conforme os lucros e o ciclo económico.'
                    : 'Abre capital em Bolsa para captar financiamento massivo e ganhar prestígio institucional.'}
                </p>
              </div>
              {emp.ipo.isPublic && emp.ipo.ipoDay && (
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  IPO em {getCalendarDate(emp.ipo.ipoDay).compactDateLabel}{' '}
                  {getCalendarDate(emp.ipo.ipoDay).year}
                </span>
              )}
            </div>

            {!emp.ipo.isPublic ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="space-y-1 block">
                      <span className="text-xs font-medium text-slate-700 block">
                        Símbolo Bolsista (Ticker · 3 a 5 letras)
                      </span>
                      <input
                        type="text"
                        value={ipoTickerInput}
                        maxLength={5}
                        onChange={(e) =>
                          setIpoTickerInput(e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())
                        }
                        className="w-full px-3 py-2 text-sm font-mono uppercase bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                        placeholder="MRCT"
                      />
                    </label>

                    <div className="space-y-1">
                      <span className="text-xs font-medium text-slate-700 block">
                        Capital a Dispersar em Bolsa (Float)
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {([10, 20] as const).map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setIpoFloatPercent(pct)}
                            className={`py-2 text-xs font-mono font-semibold rounded-lg border transition-colors cursor-pointer ${
                              ipoFloatPercent === pct
                                ? 'border-blue-700 bg-blue-50 text-blue-800'
                                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {pct}% Float
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Requisitos de admissão</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        Nível {IPO_MIN_COMPANY_LEVEL}+ · Valuation ≥{' '}
                        {formatCurrency(IPO_MIN_VALUATION)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Estado atual da empresa</span>
                      <span
                        className={`font-mono tabular-nums font-semibold ${
                          canLaunchIpoLevel && canLaunchIpoValuation
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        Nível {state.companyLevel} · {formatCurrency(valuation)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Participação restante após IPO</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {founderEquity - ipoFloatPercent}% (mínimo 40%)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                  <span className="text-xs font-medium text-slate-500 block">
                    Prospeto de Emissão ({sanitizedTicker || '----'})
                  </span>
                  <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700">
                    +{formatCurrency(ipoEstimatedRaise)}
                  </div>
                  <p className="text-xs text-slate-600">
                    Preço inicial estimado:{' '}
                    <strong className="font-mono tabular-nums text-slate-900">
                      {formatCurrency(ipoEstimatedSharePrice, 2)}/ação
                    </strong>{' '}
                    (10.000 ações totais, prémio IPO +15%).
                  </p>
                  <button
                    type="button"
                    disabled={!canLaunchIpo}
                    onClick={() => onLaunchIpo(sanitizedTicker, ipoFloatPercent)}
                    className={`w-full py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      canLaunchIpo
                        ? 'bg-blue-700 text-white hover:bg-blue-800'
                        : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {!canLaunchIpoLevel
                      ? `Requer Nível ${IPO_MIN_COMPANY_LEVEL}`
                      : !canLaunchIpoValuation
                        ? `Valuation mínima ${formatCurrency(IPO_MIN_VALUATION)}`
                        : !canLaunchIpoEquity
                          ? 'Equity insuficiente (mín. 40%)'
                          : `Tocar o Sino · Lançar IPO (${sanitizedTicker})`}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4">
                    <span className="text-xs text-slate-500 block">Cotação ({emp.ipo.ticker})</span>
                    <span className="text-xl font-bold font-mono tabular-nums text-blue-700 block mt-1">
                      {formatCurrency(emp.ipo.sharePrice, 2)}
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4">
                    <span className="text-xs text-slate-500 block">Capitalização Bolsista</span>
                    <span className="text-xl font-bold font-mono tabular-nums text-slate-900 block mt-1">
                      {formatCurrency(emp.ipo.sharePrice * emp.ipo.totalShares)}
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4">
                    <span className="text-xs text-slate-500 block">Capital em Bolsa (Float)</span>
                    <span className="text-xl font-bold font-mono tabular-nums text-slate-900 block mt-1">
                      {emp.ipo.publicFloatPercent}%
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4">
                    <span className="text-xs text-slate-500 block">Captado no IPO</span>
                    <span className="text-xl font-bold font-mono tabular-nums text-emerald-700 block mt-1">
                      {formatCurrency(emp.ipo.totalRaisedInIpo)}
                    </span>
                  </div>
                </div>

                {/* Share Price History Spark Chart */}
                {emp.ipo.priceHistory.length > 0 && (
                  <div className="border border-slate-200 rounded-xl p-4">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                      <span>Evolução da Cotação ({emp.ipo.ticker} · últimos dias)</span>
                      <span className="font-mono tabular-nums">
                        {emp.ipo.priceHistory.length} sessões
                      </span>
                    </div>
                    {(() => {
                      const hist = emp.ipo.priceHistory.slice(-24);
                      const minP = Math.min(...hist.map((h) => h.price));
                      const maxP = Math.max(...hist.map((h) => h.price));
                      const span = Math.max(0.01, maxP - minP);
                      return (
                        <div className="h-24 flex items-end gap-1">
                          {hist.map((pt, i) => {
                            const hPct = Math.max(15, Math.round(((pt.price - minP) / span) * 100));
                            return (
                              <div
                                key={`${pt.day}_${i}`}
                                title={`${getCalendarDate(pt.day).shortDateLabel}: ${formatCurrency(pt.price, 2)}`}
                                className="flex-1 bg-blue-600/80 hover:bg-blue-700 rounded-t transition-colors"
                                style={{ height: `${hPct}%` }}
                              />
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Buyback Action */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  <p className="text-xs text-slate-600">
                    Recompra ações próprias em mercado aberto para recuperar +5% de participação
                    acionista e reduzir dividendos pagos a terceiros.
                  </p>
                  <button
                    type="button"
                    disabled={emp.ipo.publicFloatPercent < 5 || state.cash < buybackCost}
                    onClick={onBuybackShares}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      emp.ipo.publicFloatPercent >= 5 && state.cash >= buybackCost
                        ? 'bg-slate-900 text-white hover:bg-slate-800'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {emp.ipo.publicFloatPercent < 5
                      ? 'Float mínimo atingido'
                      : `Recomprar 5% Ações · ${formatCurrency(buybackCost)}`}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Investment Portfolio — 4 Fictional Stocks */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-slate-500" />
                  Carteira de Ações (Mercado Europeu)
                </h3>
                <p className="text-xs text-slate-500">
                  Investe o excedente de tesouraria em empresas cotadas — as cotações oscilam todos
                  os dias com o ciclo económico
                </p>
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-700">
                Carteira: <strong>{formatCurrency(portfolioValue, 2)}</strong>
                {portfolioValue > 0 && (
                  <span
                    className={`ml-2 font-semibold ${
                      portfolioPnL >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    ({portfolioPnL >= 0 ? '+' : ''}
                    {formatCurrency(portfolioPnL, 2)})
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {emp.ipo.marketStocks.map((st) => {
                const diff = st.price - st.prevPrice;
                const pct = st.prevPrice > 0 ? (diff / st.prevPrice) * 100 : 0;
                const posValue = st.sharesOwned * st.price;
                const posPnL = st.sharesOwned * (st.price - st.avgBuyPrice);
                const cost10 = Math.round(st.price * 10 * 100) / 100;
                const cost50 = Math.round(st.price * 50 * 100) / 100;
                const minH = Math.min(...st.history);
                const maxH = Math.max(...st.history);
                const spanH = Math.max(0.01, maxH - minH);

                return (
                  <div
                    key={st.ticker}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-sm text-slate-900">
                              {st.ticker}
                            </span>
                            <span className="text-xs text-slate-500">{st.sector}</span>
                          </div>
                          <h4 className="text-sm font-semibold text-slate-800 mt-0.5">{st.name}</h4>
                        </div>
                        <div className="text-right">
                          <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                            {formatCurrency(st.price, 2)}
                          </div>
                          <div
                            className={`inline-flex items-center gap-0.5 text-xs font-mono tabular-nums font-semibold ${
                              diff >= 0 ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {diff >= 0 ? (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowDownRight className="w-3.5 h-3.5" />
                            )}
                            {pct >= 0 ? '+' : ''}
                            {pct.toFixed(2)}%
                          </div>
                        </div>
                      </div>

                      {/* Mini Spark Bars */}
                      <div className="h-10 flex items-end gap-1 mt-3">
                        {st.history.slice(-16).map((p, idx) => {
                          const h = Math.max(18, Math.round(((p - minH) / spanH) * 100));
                          return (
                            <div
                              key={idx}
                              className={`flex-1 rounded-t ${
                                diff >= 0 ? 'bg-emerald-500/70' : 'bg-rose-500/70'
                              }`}
                              style={{ height: `${h}%` }}
                            />
                          );
                        })}
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-slate-600 font-mono tabular-nums">
                          Posição: <strong className="text-slate-900">{st.sharesOwned}</strong>{' '}
                          ações ({formatCurrency(posValue, 2)})
                        </span>
                        {st.sharesOwned > 0 && (
                          <span
                            className={`font-mono tabular-nums font-semibold ${
                              posPnL >= 0 ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {posPnL >= 0 ? '+' : ''}
                            {formatCurrency(posPnL, 2)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        disabled={state.cash < cost10}
                        onClick={() => onTradeMarketStock(st.ticker, 10)}
                        className={`py-1.5 text-xs font-mono font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                          state.cash >= cost10
                            ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        +10
                      </button>
                      <button
                        type="button"
                        disabled={state.cash < cost50}
                        onClick={() => onTradeMarketStock(st.ticker, 50)}
                        className={`py-1.5 text-xs font-mono font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                          state.cash >= cost50
                            ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        +50
                      </button>
                      <button
                        type="button"
                        disabled={st.sharesOwned < 10}
                        onClick={() => onTradeMarketStock(st.ticker, -10)}
                        className={`py-1.5 text-xs font-mono font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                          st.sharesOwned >= 10
                            ? 'bg-slate-900 text-white hover:bg-slate-800'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        -10
                      </button>
                      <button
                        type="button"
                        disabled={st.sharesOwned <= 0}
                        onClick={() => onTradeMarketStock(st.ticker, -st.sharesOwned)}
                        className={`py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                          st.sharesOwned > 0
                            ? 'bg-white border border-slate-300 text-slate-800 hover:bg-slate-50'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        Vender
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: VIP CLUB & MOBILE APP & ECONOMY */}
      {activeTab === 'vip' && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* VIP Club */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-blue-700" />
                      Clube VIP (Subscrição Mensal)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Receita recorrente cobrada automaticamente no dia 1 de cada mês do calendário
                      real
                    </p>
                  </div>
                  {emp.vipClub.active && (
                    <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap">
                      Ativo
                    </span>
                  )}
                </div>

                {!emp.vipClub.active ? (
                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4 space-y-2 text-xs text-slate-600">
                    <p className="leading-relaxed">
                      Cria um programa de subscrição ao estilo Prime com entregas prioritárias e
                      acesso antecipado a promoções. Quanto maior a tua notoriedade e avaliação,
                      mais depressa crescem os membros.
                    </p>
                    <p className="font-mono tabular-nums text-slate-900">
                      Custo de lançamento único: <strong>{formatCurrency(VIP_CLUB_SETUP_COST)}</strong>
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5">
                        <span className="text-xs text-slate-500 block">Membros Ativos</span>
                        <span className="text-xl font-bold font-mono tabular-nums text-slate-900 block mt-0.5">
                          {formatNumber(emp.vipClub.members)}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5">
                        <span className="text-xs text-slate-500 block">
                          Previsão Dia 1 (Mensal)
                        </span>
                        <span className="text-xl font-bold font-mono tabular-nums text-emerald-700 block mt-0.5">
                          +{formatCurrency(emp.vipClub.members * emp.vipClub.monthlyFee, 2)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-slate-700 block">
                        Mensalidade do Clube (preço menor = crescimento mais rápido)
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {VIP_FEE_OPTIONS.map((fee) => (
                          <button
                            key={fee}
                            type="button"
                            onClick={() => onSetVipFee(fee)}
                            className={`py-2 text-xs font-mono tabular-nums font-semibold rounded-lg border transition-colors cursor-pointer ${
                              emp.vipClub.monthlyFee === fee
                                ? 'border-blue-700 bg-blue-50 text-blue-800'
                                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {formatCurrency(fee, 2)}/mês
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="text-xs text-slate-500 flex justify-between pt-2 border-t border-slate-100">
                      <span>Receita acumulada do Clube VIP</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(emp.vipClub.totalRevenue, 2)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {!emp.vipClub.active && (
                <button
                  type="button"
                  disabled={state.cash < VIP_CLUB_SETUP_COST}
                  onClick={onActivateVipClub}
                  className={`w-full py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    state.cash >= VIP_CLUB_SETUP_COST
                      ? 'bg-slate-900 text-white hover:bg-slate-800'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  Lançar Clube VIP · {formatCurrency(VIP_CLUB_SETUP_COST)}
                </button>
              )}
            </div>

            {/* Mobile App Tiers */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-blue-700" />
                    App Móvel Oficial ({state.storeConfig.name})
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Aumenta o tráfego orgânico diário e a taxa de conversão de todas as vendas
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums font-semibold text-slate-700 whitespace-nowrap">
                  Nível {emp.mobileAppLevel} / 3
                </span>
              </div>

              <div className="space-y-3">
                {MOBILE_APP_TIERS.map((tier) => {
                  const owned = emp.mobileAppLevel >= tier.level;
                  const isNext = emp.mobileAppLevel + 1 === tier.level;
                  const lockedLevel = state.companyLevel < tier.minCompanyLevel;
                  const canUpgrade = isNext && !lockedLevel && state.cash >= tier.cost;

                  return (
                    <div
                      key={tier.level}
                      className={`border rounded-lg p-4 space-y-2 ${
                        owned
                          ? 'border-emerald-200 bg-emerald-50/20'
                          : isNext
                            ? 'border-slate-300 bg-white'
                            : 'border-slate-200 opacity-65'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-semibold text-slate-900">{tier.name}</h4>
                          <p className="text-xs text-slate-600 mt-0.5">{tier.description}</p>
                        </div>
                        {owned && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                            <Check className="w-4 h-4" />
                            Ativa
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                        <span className="font-mono tabular-nums text-blue-700">
                          +{tier.organicVisitsBonus} visitas/dia · +
                          {Math.round(tier.conversionBonus * 100)}% conversão ·{' '}
                          {formatCurrency(tier.dailyUpkeep)}/dia
                        </span>
                        {isNext && (
                          <button
                            type="button"
                            disabled={!canUpgrade}
                            onClick={onUpgradeMobileApp}
                            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              canUpgrade
                                ? 'bg-blue-700 text-white hover:bg-blue-800'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            {lockedLevel
                              ? `Nível ${tier.minCompanyLevel}`
                              : `Desenvolver · ${formatCurrency(tier.cost)}`}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Board Annual Goal + Macro Cycle Detail */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Target className="w-4 h-4 text-blue-700" />
                Meta Anual do Conselho ({annualGoal.year})
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Atinge os objetivos anuais de faturação e encomendas dentro do ano civil{' '}
                {annualGoal.year} para receber automaticamente o prémio do conselho de{' '}
                <strong className="font-mono text-emerald-700">
                  +{formatCurrency(annualGoal.rewardCash)}
                </strong>{' '}
                e <strong className="font-mono">+{annualGoal.rewardXp} XP</strong>.
              </p>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                Metas anuais concluídas até hoje: {emp.completedAnnualGoalsCount}
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-slate-900">
                Conjuntura Macroeconómica: {cycle.name}
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">{cycle.description}</p>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                Próxima revisão trimestral prevista: {cycleReviewCal.compactDateLabel}{' '}
                {cycleReviewCal.year}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* TAB 5: FACTORY & R&D LAB */}
      {activeTab === 'fabrica' && (
        <section className="space-y-6">
          {/* Factory */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <Factory className="w-4 h-4 text-blue-700" />
                  Fábrica Própria & Produção Vertical
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reduz permanentemente o preço de compra e fabrica unidades gratuitas todos os dias
                  direto para o armazém
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-700">
                Fábrica Nível {emp.factoryLevel} / 3
              </span>
            </div>

            {emp.factoryLevel > 0 && (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-slate-900 block">
                    Linha de Produção Automática Diária
                  </span>
                  <span className="text-xs text-slate-500">
                    Escolhe qual produto a fábrica produz diariamente (
                    {FACTORY_TIERS.find((f) => f.level === emp.factoryLevel)?.dailyAutoUnits ?? 0}{' '}
                    un./dia, sujeito a espaço no armazém)
                  </span>
                </div>
                <select
                  value={emp.factoryProductId ?? ''}
                  onChange={(e) => onSelectFactoryProduct(e.target.value || null)}
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600 sm:min-w-[260px]"
                >
                  <option value="">— Produção em pausa —</option>
                  {unlockedProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Stock atual: {state.inventory[p.id]?.quantity ?? 0})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {FACTORY_TIERS.map((tier) => {
                const owned = emp.factoryLevel >= tier.level;
                const isNext = emp.factoryLevel + 1 === tier.level;
                const lockedLevel = state.companyLevel < tier.minCompanyLevel;
                const canUpgrade = isNext && !lockedLevel && state.cash >= tier.cost;

                return (
                  <div
                    key={tier.level}
                    className={`border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                      owned
                        ? 'border-emerald-200 bg-emerald-50/20'
                        : isNext
                          ? 'border-slate-300 bg-white'
                          : 'border-slate-200 opacity-65'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-base font-semibold text-slate-900">{tier.name}</h4>
                        {owned && <Check className="w-4 h-4 text-emerald-700 shrink-0" />}
                      </div>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        {tier.description}
                      </p>
                      <div className="mt-3 pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                        <div className="flex justify-between">
                          <span>Desconto fornecedores</span>
                          <span className="font-mono tabular-nums font-semibold text-emerald-700">
                            -{Math.round(tier.costDiscount * 100)}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Produção automática</span>
                          <span className="font-mono tabular-nums font-semibold text-blue-700">
                            +{tier.dailyAutoUnits} un./dia
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Manutenção</span>
                          <span className="font-mono tabular-nums text-slate-900">
                            {formatCurrency(tier.dailyUpkeep)}/dia
                          </span>
                        </div>
                      </div>
                    </div>

                    {owned ? (
                      <span className="text-xs font-semibold text-emerald-700">Construída</span>
                    ) : isNext ? (
                      <button
                        type="button"
                        disabled={!canUpgrade}
                        onClick={onUpgradeFactory}
                        className={`w-full py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                          canUpgrade
                            ? 'bg-slate-900 text-white hover:bg-slate-800'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {lockedLevel
                          ? `Requer Nível ${tier.minCompanyLevel}`
                          : `Construir · ${formatCurrency(tier.cost)}`}
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">
                        Requer Fábrica Nível {tier.level - 1}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* R&D Lab */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-blue-700" />
                  Laboratório de I&D (Investigação & Desenvolvimento)
                </h3>
                <p className="text-xs text-slate-500">
                  Desenvolve patentes permanentes e desbloqueia produtos exclusivos de margem
                  milionária
                  {bonuses.hasCto ? ' · CTO reduz a duração em 25%' : ''}
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-600">
                {emp.completedResearch.length} / {RESEARCH_PROJECTS.length} patentes concluídas
              </span>
            </div>

            {emp.activeResearch && (
              <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 space-y-2">
                {(() => {
                  const activeProj = RESEARCH_PROJECTS.find(
                    (p) => p.id === emp.activeResearch?.projectId
                  );
                  const totalDays = Math.max(
                    1,
                    emp.activeResearch.endDay - emp.activeResearch.startDay
                  );
                  const elapsed = Math.max(
                    0,
                    Math.min(totalDays, state.day - emp.activeResearch.startDay)
                  );
                  const pct = Math.round((elapsed / totalDays) * 100);
                  const endCal = getCalendarDate(emp.activeResearch.endDay);
                  return (
                    <>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                        <span className="font-semibold text-blue-950">
                          Em Investigação: {activeProj?.name ?? emp.activeResearch.projectId}
                        </span>
                        <span className="font-mono tabular-nums text-blue-800">
                          Conclusão prevista: {endCal.compactDateLabel} {endCal.year} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 bg-white rounded-full overflow-hidden border border-blue-200">
                        <div className="h-full bg-blue-700" style={{ width: `${pct}%` }} />
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {RESEARCH_PROJECTS.map((proj) => {
                const done = emp.completedResearch.includes(proj.id);
                const inProgress = emp.activeResearch?.projectId === proj.id;
                const lockedFactory = emp.factoryLevel < proj.minFactoryLevel;
                const effectiveDays = Math.max(
                  2,
                  Math.round(proj.durationDays * bonuses.researchSpeedMult)
                );
                const canStart =
                  !done &&
                  !emp.activeResearch &&
                  !lockedFactory &&
                  state.cash >= proj.cost;

                return (
                  <div
                    key={proj.id}
                    className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                      done
                        ? 'border-emerald-200 bg-emerald-50/20'
                        : inProgress
                          ? 'border-blue-300 bg-blue-50/20'
                          : 'border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-base font-semibold text-slate-900">{proj.name}</h4>
                        {done ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                            <Check className="w-4 h-4" />
                            Concluído
                          </span>
                        ) : inProgress ? (
                          <span className="text-xs font-semibold text-blue-700 shrink-0">
                            Em curso
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        {proj.description}
                      </p>
                      <p className="text-xs font-medium text-blue-700 mt-2.5">
                        {proj.effectLabel}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        Duração: {effectiveDays} dias · Fábrica Nv.{proj.minFactoryLevel}+
                      </span>
                      {!done && !inProgress && (
                        <button
                          type="button"
                          disabled={!canStart}
                          onClick={() => onStartResearch(proj.id)}
                          className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            canStart
                              ? 'bg-slate-900 text-white hover:bg-slate-800'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {lockedFactory
                            ? `Fábrica Nv.${proj.minFactoryLevel}`
                            : emp.activeResearch
                              ? 'Lab ocupado'
                              : `Investigar · ${formatCurrency(proj.cost)}`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* TAB 6: HQ & C-LEVEL EXECUTIVES */}
      {activeTab === 'sede' && (
        <section className="space-y-6">
          {/* Headquarters */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-700" />
                  Sede Corporativa
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Aumenta a valorização institucional da empresa e abre vagas para Diretores C-Level
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-600">
                Vagas de Direção: {emp.hiredExecutives.length} / {maxExecs}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {HEADQUARTERS_TIERS.map((tier) => {
                const owned = emp.hqLevel >= tier.level;
                const isNext = emp.hqLevel + 1 === tier.level;
                const lockedLevel = state.companyLevel < tier.minCompanyLevel;
                const canUpgrade = isNext && !lockedLevel && state.cash >= tier.cost;

                return (
                  <div
                    key={tier.level}
                    className={`border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                      owned
                        ? 'border-emerald-200 bg-emerald-50/20'
                        : isNext
                          ? 'border-slate-300 bg-white'
                          : 'border-slate-200 opacity-65'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-base font-semibold text-slate-900">{tier.name}</h4>
                        {owned && <Check className="w-4 h-4 text-emerald-700 shrink-0" />}
                      </div>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        {tier.description}
                      </p>
                      <div className="mt-3 pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                        <div className="flex justify-between">
                          <span>Vagas C-Level</span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900">
                            Até {tier.maxExecutives} diretores
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Bónus Valuation</span>
                          <span className="font-mono tabular-nums font-semibold text-blue-700">
                            +{formatCurrency(tier.valuationBonus)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Manutenção</span>
                          <span className="font-mono tabular-nums text-slate-900">
                            {formatCurrency(tier.dailyUpkeep)}/dia
                          </span>
                        </div>
                      </div>
                    </div>

                    {owned ? (
                      <span className="text-xs font-semibold text-emerald-700">Ativa</span>
                    ) : isNext ? (
                      <button
                        type="button"
                        disabled={!canUpgrade}
                        onClick={onUpgradeHq}
                        className={`w-full py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                          canUpgrade
                            ? 'bg-slate-900 text-white hover:bg-slate-800'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {lockedLevel
                          ? `Requer Nível ${tier.minCompanyLevel}`
                          : `Adquirir Sede · ${formatCurrency(tier.cost)}`}
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">
                        Requer Sede Nível {tier.level - 1}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* C-Level Executives */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-slate-500" />
                  Conselho Executivo (Diretores C-Level)
                </h3>
                <p className="text-xs text-slate-500">
                  Os salários mensais dos diretores são integrados automaticamente na Folha de
                  Pagamentos do dia {PAYROLL_DAY_OF_MONTH}
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-600">
                Salários C-Level:{' '}
                {formatCurrency(
                  EXECUTIVES.filter((e) => emp.hiredExecutives.includes(e.id)).reduce(
                    (s, e) => s + e.monthlySalary,
                    0
                  )
                )}
                /mês
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {EXECUTIVES.map((exec) => {
                const hired = emp.hiredExecutives.includes(exec.id);
                const lockedHq = emp.hqLevel < exec.minHqLevel;
                const slotsFull = !hired && emp.hiredExecutives.length >= maxExecs;
                const canHire = !hired && !lockedHq && !slotsFull && state.cash >= exec.hireCost;

                return (
                  <div
                    key={exec.id}
                    className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                      hired ? 'border-blue-200 bg-blue-50/15' : 'border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-xs text-slate-500">{exec.title}</span>
                          <h4 className="text-base font-semibold text-slate-900">{exec.name}</h4>
                        </div>
                        {hired && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 shrink-0">
                            <UserCheck className="w-4 h-4" />
                            Em funções
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        {exec.description}
                      </p>
                      <p className="text-xs font-medium text-blue-700 mt-2.5">{exec.effectLabel}</p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                      <span className="text-xs font-mono tabular-nums text-slate-600">
                        Salário: {formatCurrency(exec.monthlySalary)}/mês
                      </span>

                      {hired ? (
                        <button
                          type="button"
                          onClick={() => onFireExecutive(exec.id)}
                          className="px-3.5 py-1.5 text-xs font-medium text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Dispensar
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canHire}
                          onClick={() => onHireExecutive(exec.id)}
                          className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            canHire
                              ? 'bg-slate-900 text-white hover:bg-slate-800'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {lockedHq
                            ? `Requer Sede Nv.${exec.minHqLevel}`
                            : slotsFull
                              ? 'Sem vagas na Sede'
                              : `Contratar · ${formatCurrency(exec.hireCost)}`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
