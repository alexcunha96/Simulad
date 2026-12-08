import { useState } from 'react';
import {
  ArrowUpCircle,
  Boxes,
  Check,
  Globe2,
  Lock,
  Package,
  Plus,
  RefreshCw,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  CARRIER_CONTRACTS,
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  GAME_IMAGES,
  INTERNATIONAL_MARKETS,
  WAREHOUSE_TIERS,
  WAREHOUSE_UPGRADES,
} from '../data/gameData';
import {
  WAREHOUSE_ANNEX_DAILY_RENT,
  WAREHOUSE_ANNEX_DISPATCH,
  WAREHOUSE_ANNEX_MIN_LEVEL,
  WAREHOUSE_ANNEX_SLOTS,
  getActiveCarrier,
  getAllProducts,
  getDailyDispatchCapacity,
  getIncomingWarehouseSlots,
  getMarketsTrafficMultiplier,
  getNextWarehouseAnnexCost,
  getUsedWarehouseSlots,
  getWarehouseCapacity,
  getWarehouseCapacityMultiplier,
  getWarehouseTier,
  hasAutoRestock,
} from '../engine/simulation';
import { GameState, ProductCategory } from '../types/game';
import { formatCurrency, formatNumber } from '../utils/format';
import { ProductIcon } from './ProductIcon';
import { SafeImage } from './SafeImage';

const WMS_PRESETS: { threshold: number; qty: number }[] = [
  { threshold: 0, qty: 15 },
  { threshold: 8, qty: 15 },
  { threshold: 30, qty: 75 },
  { threshold: 100, qty: 250 },
  { threshold: 300, qty: 800 },
];

function getNextWmsPreset(currentThreshold: number): { threshold: number; qty: number } {
  if (currentThreshold <= 0) return WMS_PRESETS[1];
  const idx = WMS_PRESETS.findIndex((p) => p.threshold === currentThreshold);
  if (idx === -1 || idx >= WMS_PRESETS.length - 1) return WMS_PRESETS[0];
  return WMS_PRESETS[idx + 1];
}

interface WarehousePanelProps {
  state: GameState;
  onUpgradeWarehouse: () => void;
  onBuildWarehouseAnnex: () => void;
  onBuyWarehouseUpgrade: (upgradeId: string) => void;
  onSelectCarrier: (carrierId: string) => void;
  onUnlockMarket: (marketId: string) => void;
  onLiquidateProduct: (productId: string) => void;
  onUpdateAutoRestock: (productId: string, threshold: number, qty: number) => void;
  onGoToSuppliers: () => void;
}

export function WarehousePanel({
  state,
  onUpgradeWarehouse,
  onBuildWarehouseAnnex,
  onBuyWarehouseUpgrade,
  onSelectCarrier,
  onUnlockMarket,
  onLiquidateProduct,
  onUpdateAutoRestock,
  onGoToSuppliers,
}: WarehousePanelProps) {
  const [subTab, setSubTab] = useState<'storage' | 'logistics'>('storage');

  const allProducts = getAllProducts(state);
  const currentTier = getWarehouseTier(state.warehouseLevel);
  const nextTier = WAREHOUSE_TIERS.find((w) => w.level === state.warehouseLevel + 1);
  const annexes = state.warehouseAnnexes ?? 0;
  const capacityMult = getWarehouseCapacityMultiplier(state);
  const nextAnnexCost = getNextWarehouseAnnexCost(annexes);
  const effectiveAnnexSlots = Math.round(WAREHOUSE_ANNEX_SLOTS * capacityMult);
  const canBuildAnnex =
    state.warehouseLevel >= WAREHOUSE_ANNEX_MIN_LEVEL && state.cash >= nextAnnexCost;
  const activeCarrier = getActiveCarrier(state);
  const capacity = getWarehouseCapacity(state);
  const usedSlots = getUsedWarehouseSlots(state);
  const incomingSlots = getIncomingWarehouseSlots(state);
  const dispatchCapacity = getDailyDispatchCapacity(state);
  const occupancyPct = Math.min(100, Math.round((usedSlots / capacity) * 100));
  const wmsUnlocked = hasAutoRestock(state);
  const marketTrafficMult = getMarketsTrafficMultiplier(state);

  const slotsByCategory: Record<ProductCategory, number> = {
    eletronica: 0,
    moda: 0,
    casa: 0,
    desporto: 0,
    mobilidade: 0,
  };
  let totalStockValue = 0;

  for (const prod of allProducts) {
    const item = state.inventory[prod.id];
    if (item && item.quantity > 0) {
      slotsByCategory[prod.category] += item.quantity * prod.slotSize;
      totalStockValue += item.quantity * item.avgCost;
    }
  }

  const stockedProducts = allProducts.filter((p) => (state.inventory[p.id]?.quantity ?? 0) > 0);
  const warehouseImage =
    currentTier.imageVariant === 'automated'
      ? GAME_IMAGES.warehouseAutomated
      : GAME_IMAGES.warehouseGarage;

  return (
    <div className="space-y-8">
      {/* Top Warehouse Overview + Visual Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="lg:col-span-6 relative min-h-[240px]">
          <SafeImage
            src={warehouseImage}
            alt={currentTier.name}
            className="w-full h-full object-cover lg:h-full"
            fallbackTitle={currentTier.name}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent flex flex-col justify-end p-6 text-white">
            <span className="text-xs font-medium text-slate-200">
              Nível {currentTier.level} de {WAREHOUSE_TIERS.length}
              {annexes > 0 ? ` + ${annexes} ${annexes === 1 ? 'Anexo' : 'Anexos'}` : ''}
              {capacityMult > 1 ? ` (${capacityMult}x densidade)` : ''} · Renda{' '}
              {formatCurrency(currentTier.dailyRent + annexes * WAREHOUSE_ANNEX_DAILY_RENT)}/dia
            </span>
            <h2 className="text-2xl font-semibold mt-0.5">{currentTier.name}</h2>
          </div>
        </div>

        <div className="lg:col-span-6 p-6 flex flex-col justify-between gap-5">
          <div>
            <p className="text-sm text-slate-600 leading-relaxed">{currentTier.description}</p>

            {/* Occupancy Visual Rack Map */}
            <div className="mt-5">
              <div className="flex items-baseline justify-between mb-2">
                <span className="text-xs font-medium text-slate-700">
                  Ocupação das Prateleiras
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-600">
                  {formatNumber(usedSlots)} / {formatNumber(capacity)} slots ({occupancyPct}%)
                  {incomingSlots > 0 ? ` · +${formatNumber(incomingSlots)} em trânsito` : ''}
                </span>
              </div>

              <div className="h-3.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                {(Object.keys(slotsByCategory) as ProductCategory[]).map((cat) => {
                  const pct = (slotsByCategory[cat] / capacity) * 100;
                  if (pct <= 0) return null;
                  return (
                    <div
                      key={cat}
                      style={{ width: `${pct}%`, backgroundColor: CATEGORY_COLORS[cat] }}
                      title={`${CATEGORY_LABELS[cat]}: ${slotsByCategory[cat]} slots`}
                      className="h-full transition-all duration-300"
                    />
                  );
                })}
                {incomingSlots > 0 && (
                  <div
                    style={{
                      width: `${Math.min(100 - occupancyPct, (incomingSlots / capacity) * 100)}%`,
                    }}
                    title={`Em trânsito: ${incomingSlots} slots`}
                    className="h-full bg-slate-300"
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2.5 text-xs text-slate-500">
                {(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map((cat) => (
                  <span key={cat} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                    />
                    {CATEGORY_LABELS[cat]}:{' '}
                    <span className="font-mono tabular-nums text-slate-700">
                      {slotsByCategory[cat]}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-100">
            <div>
              <span className="text-xs text-slate-500 block">Valor em Stock</span>
              <span className="text-base font-semibold font-mono tabular-nums text-slate-900">
                {formatCurrency(totalStockValue)}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Expedição Máx.</span>
              <span className="text-base font-semibold font-mono tabular-nums text-slate-900">
                {formatNumber(dispatchCapacity)}/dia
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Mercados Ativos</span>
              <span className="text-base font-semibold font-mono tabular-nums text-blue-700">
                {(state.unlockedMarkets ?? ['pt']).length} países ({marketTrafficMult}x)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Tabs: Armazém & Stock vs Transportadoras & Exportação */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setSubTab('storage')}
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === 'storage'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          Armazém, Upgrades & Inventário
        </button>
        <button
          type="button"
          onClick={() => setSubTab('logistics')}
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === 'logistics'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Globe2 className="w-3.5 h-3.5" />
          Transportadoras & Expansão Internacional
        </button>
      </div>

      {subTab === 'logistics' ? (
        <div className="space-y-8">
          {/* Carrier Contracts */}
          <section className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Truck className="w-4 h-4 text-slate-500" />
                Contratos de Transportadoras & Frota
              </h3>
              <p className="text-xs text-slate-500">
                Entregas mais rápidas elevam a conversão da loja e o teto de avaliação dos clientes
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {CARRIER_CONTRACTS.map((carrier) => {
                const isActive = state.activeCarrierId === carrier.id;
                const isUnlocked = (state.unlockedCarriers ?? ['carrier_standard']).includes(
                  carrier.id
                );
                const lockedLevel = state.warehouseLevel < carrier.minWarehouseLevel;
                const canAfford = state.cash >= carrier.setupCost;

                return (
                  <div
                    key={carrier.id}
                    className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                      isActive ? 'border-blue-600 bg-blue-50/30' : 'border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-xs text-slate-500">
                            {carrier.deliverySpeedLabel}
                          </span>
                          <h4 className="text-base font-semibold text-slate-900">
                            {carrier.name}
                          </h4>
                        </div>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 whitespace-nowrap">
                            <Check className="w-4 h-4" />
                            Contrato Ativo
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                        {carrier.description}
                      </p>

                      <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 text-xs">
                        <div>
                          <span className="text-slate-500 block">Por envio</span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900">
                            {formatCurrency(carrier.costPerOrder, 2)}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Fixo / dia</span>
                          <span className="font-mono tabular-nums font-medium text-slate-700">
                            {formatCurrency(carrier.dailyFixedCost)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-500 block">Conversão</span>
                          <span className="font-mono tabular-nums font-semibold text-emerald-700">
                            +{Math.round((carrier.conversionMultiplier - 1) * 100)}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                      <span className="text-xs text-slate-500">
                        Bónus avaliação: +{carrier.ratingBonus.toFixed(2)}★
                      </span>

                      {isActive ? (
                        <span className="text-xs text-slate-400">Em utilização</span>
                      ) : lockedLevel ? (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <Lock className="w-3.5 h-3.5" />
                          Req. Armazém Nv.{carrier.minWarehouseLevel}
                        </span>
                      ) : isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectCarrier(carrier.id)}
                          className="px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Ativar Contrato
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onSelectCarrier(carrier.id)}
                          className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                            canAfford
                              ? 'bg-blue-700 text-white hover:bg-blue-800'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          Contratar · {formatCurrency(carrier.setupCost)}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* International Expansion */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <Globe2 className="w-4 h-4 text-slate-500" />
                  Expansão Internacional (Europa)
                </h3>
                <p className="text-xs text-slate-500">
                  Abre a tua loja a novos países europeus para multiplicar o tráfego orgânico e de
                  campanhas
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-blue-700 font-semibold">
                Multiplicador atual de procura: {marketTrafficMult}x
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {INTERNATIONAL_MARKETS.map((mkt) => {
                const unlocked = (state.unlockedMarkets ?? ['pt']).includes(mkt.id);
                const lockedLevel = state.companyLevel < mkt.minCompanyLevel;
                const canBuy = !unlocked && !lockedLevel && state.cash >= mkt.unlockCost;

                return (
                  <div
                    key={mkt.id}
                    className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                      unlocked ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-xs text-slate-500">{mkt.regionLabel}</span>
                          <h4 className="text-base font-semibold text-slate-900">{mkt.country}</h4>
                        </div>
                        {unlocked && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <Check className="w-4 h-4" />
                            Ativo
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                        {mkt.description}
                      </p>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-slate-600">
                          {mkt.trafficMultiplierBonus > 0
                            ? `+${Math.round(mkt.trafficMultiplierBonus * 100)}% tráfego global`
                            : 'Mercado base'}
                        </span>
                        <span className="font-mono tabular-nums text-slate-500">
                          {mkt.dailyComplianceCost > 0
                            ? `${formatCurrency(mkt.dailyComplianceCost)}/dia`
                            : 'Sem taxa'}
                        </span>
                      </div>
                    </div>

                    {!unlocked && (
                      <div className="pt-2">
                        {lockedLevel ? (
                          <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5" />
                            Requer Nível de Empresa {mkt.minCompanyLevel}
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => onUnlockMarket(mkt.id)}
                            className={`w-full py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                              canBuy
                                ? 'bg-blue-700 text-white hover:bg-blue-800'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            Abrir {mkt.country} · {formatCurrency(mkt.unlockCost)}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        <>
          {/* Upgrade Warehouse Tier Section */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Expansão do Armazém</h3>
                {nextTier ? (
                  <p className="text-sm text-slate-600 mt-1">
                    Próximo nível: <strong className="text-slate-900">{nextTier.name}</strong> —
                    aumenta a capacidade de{' '}
                    <span className="font-mono tabular-nums">
                      {formatNumber(currentTier.capacity)}
                    </span>{' '}
                    para{' '}
                    <span className="font-mono tabular-nums font-semibold text-blue-700">
                      {formatNumber(nextTier.capacity)} slots
                    </span>{' '}
                    e expedição base para{' '}
                    <span className="font-mono tabular-nums">
                      {nextTier.baseDispatchLimit} enc./dia
                    </span>
                    . Renda diária: {formatCurrency(nextTier.dailyRent)}.
                  </p>
                ) : (
                  <p className="text-sm text-emerald-700 mt-1">
                    Alcançaste o nível máximo de infraestrutura logística ({currentTier.name}).
                  </p>
                )}
              </div>

              {nextTier && (
                <button
                  type="button"
                  disabled={state.cash < nextTier.upgradeCost}
                  onClick={onUpgradeWarehouse}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    state.cash >= nextTier.upgradeCost
                      ? 'bg-blue-700 text-white hover:bg-blue-800'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <ArrowUpCircle className="w-4 h-4" />
                  Fazer Upgrade · {formatCurrency(nextTier.upgradeCost)}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-100">
              {WAREHOUSE_TIERS.map((tier) => {
                const isCurrent = tier.level === state.warehouseLevel;
                const isDone = tier.level < state.warehouseLevel;
                return (
                  <div
                    key={tier.level}
                    className={`p-3 rounded-lg border text-xs ${
                      isCurrent
                        ? 'border-blue-600 bg-blue-50/50'
                        : isDone
                          ? 'border-slate-200 bg-slate-50 text-slate-500'
                          : 'border-slate-200 bg-white text-slate-500'
                    }`}
                  >
                    <div className="font-medium text-slate-900 truncate">
                      Nv.{tier.level} · {tier.name}
                    </div>
                    <div className="font-mono tabular-nums mt-1 text-slate-600">
                      {formatNumber(Math.round(tier.capacity * capacityMult))} slots
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {isCurrent
                        ? 'Atual'
                        : isDone
                          ? 'Concluído'
                          : formatCurrency(tier.upgradeCost)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Infinite Modular Warehouse Annexes */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Boxes className="w-4 h-4 text-blue-700 shrink-0" />
                <h3 className="text-base font-semibold text-slate-900">
                  Anexos & Silos Modulares (Expansão Sem Limite)
                </h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Constrói quantos anexos logísticos precisares sem teto máximo. Cada anexo acrescenta{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  +{formatNumber(effectiveAnnexSlots)} slots
                </strong>{' '}
                e{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  +{formatNumber(WAREHOUSE_ANNEX_DISPATCH)} enc./dia
                </strong>{' '}
                (renda +{formatCurrency(WAREHOUSE_ANNEX_DAILY_RENT)}/dia).
              </p>
              <p className="text-xs font-mono tabular-nums text-slate-500">
                Anexos ativos: <strong className="text-slate-900">{annexes}</strong>
                {annexes > 0
                  ? ` (+${formatNumber(annexes * effectiveAnnexSlots)} slots · +${formatNumber(
                      annexes * WAREHOUSE_ANNEX_DISPATCH
                    )} enc./dia)`
                  : ' · Desbloqueado a partir do Armazém Nível 5'}
              </p>
            </div>

            {state.warehouseLevel < WAREHOUSE_ANNEX_MIN_LEVEL ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 whitespace-nowrap shrink-0">
                <Lock className="w-3.5 h-3.5" />
                Requer Armazém Nv.{WAREHOUSE_ANNEX_MIN_LEVEL}
              </span>
            ) : (
              <button
                type="button"
                disabled={!canBuildAnnex}
                onClick={onBuildWarehouseAnnex}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  canBuildAnnex
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Plus className="w-4 h-4" />
                Construir Anexo (+{formatNumber(effectiveAnnexSlots)} slots) ·{' '}
                {formatCurrency(nextAnnexCost)}
              </button>
            )}
          </div>

          {/* Logistics Equipment Upgrades */}
          <div>
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-slate-900">
                Equipamentos & Automação Logística
              </h3>
              <p className="text-xs text-slate-500">
                Aumenta a velocidade de expedição, reduz devoluções e desbloqueia reposição
                automática
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {WAREHOUSE_UPGRADES.map((upg) => {
                const owned = state.purchasedWarehouseUpgrades.includes(upg.id);
                const lockedLevel = state.warehouseLevel < upg.minWarehouseLevel;
                const canBuy = !owned && !lockedLevel && state.cash >= upg.cost;

                return (
                  <div
                    key={upg.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-slate-900">{upg.name}</h4>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {upg.description}
                      </p>
                      <p className="text-xs font-medium text-blue-700 mt-2">
                        {upg.effectLabel} · Manutenção {formatCurrency(upg.dailyUpkeep)}/dia
                      </p>
                    </div>

                    <div className="shrink-0">
                      {owned ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 py-2">
                          <Check className="w-4 h-4" />
                          Instalado
                        </span>
                      ) : lockedLevel ? (
                        <span className="text-xs text-slate-400 whitespace-nowrap">
                          Req. Armazém Nv.{upg.minWarehouseLevel}
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => onBuyWarehouseUpgrade(upg.id)}
                          className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                            canBuy
                              ? 'bg-slate-900 text-white hover:bg-slate-800'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          Comprar · {formatCurrency(upg.cost)}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Stock Inventory Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Inventário Guardado no Armazém
                </h3>
                <p className="text-xs text-slate-500">
                  Controla unidades em stock, espaço ocupado
                  {wmsUnlocked ? ' e reposição automática WMS' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToSuppliers}
                className="px-3.5 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Comprar Mais Produtos
              </button>
            </div>

            {stockedProducts.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700">Armazém vazio</p>
                <p className="text-xs text-slate-500 mt-1">
                  Vai aos Fornecedores para comprar os teus primeiros produtos e começar a vender.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500">
                      <th className="py-3 px-6 font-medium">Produto</th>
                      <th className="py-3 px-4 font-medium text-right">Stock</th>
                      <th className="py-3 px-4 font-medium text-right">Espaço</th>
                      <th className="py-3 px-4 font-medium text-right">Custo Médio</th>
                      <th className="py-3 px-4 font-medium text-right">Vendidos</th>
                      {wmsUnlocked && (
                        <th className="py-3 px-4 font-medium text-right">Auto-Repor (WMS)</th>
                      )}
                      <th className="py-3 px-6 font-medium text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stockedProducts.map((prod) => {
                      const item = state.inventory[prod.id];
                      const slots = item.quantity * prod.slotSize;
                      const liquidationReturn = Math.round(item.quantity * item.avgCost * 0.65);

                      return (
                        <tr key={prod.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-6">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-md bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                                <ProductIcon iconKey={prod.iconKey} className="w-4 h-4" />
                              </div>
                              <div>
                                <div className="font-medium text-slate-900">{prod.name}</div>
                                <div className="text-xs text-slate-500">
                                  {prod.isPrivateLabel ? 'Marca Própria · ' : ''}
                                  {CATEGORY_LABELS[prod.category]} ·{' '}
                                  {item.listed ? 'Visível na loja' : 'Oculto na loja'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {formatNumber(item.quantity)} un.
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                            {formatNumber(slots)} slots
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                            {formatCurrency(item.avgCost, 2)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                            {formatNumber(item.totalUnitsSold)}
                          </td>
                          {wmsUnlocked && (
                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                title="Clica para alternar entre níveis de reposição automática WMS"
                                onClick={() => {
                                  const next = getNextWmsPreset(item.autoRestockThreshold);
                                  onUpdateAutoRestock(prod.id, next.threshold, next.qty);
                                }}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium font-mono tabular-nums rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                                  item.autoRestockThreshold > 0
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                <RefreshCw className="w-3 h-3" />
                                {item.autoRestockThreshold > 0
                                  ? `≤${item.autoRestockThreshold} (+${item.autoRestockQty})`
                                  : 'Desativado'}
                              </button>
                            </td>
                          )}
                          <td className="py-3.5 px-6 text-right">
                            <button
                              type="button"
                              onClick={() => onLiquidateProduct(prod.id)}
                              title={`Liquidar todo o stock por 65% do custo (${formatCurrency(liquidationReturn)})`}
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-700 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Liquidar ({formatCurrency(liquidationReturn)})
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
