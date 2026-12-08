import { useState } from 'react';
import {
  ArrowUpCircle,
  Eye,
  EyeOff,
  Globe,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Tag,
} from 'lucide-react';
import { CATEGORY_LABELS, GAME_IMAGES, STORE_TIERS } from '../data/gameData';
import {
  getActiveCarrier,
  getAllProducts,
  getEffectiveSellingPrice,
  getPriceCompetitiveness,
  getStoreTier,
  getWorkSchedule,
} from '../engine/simulation';
import { GameState, ProductCategory, StoreBrandConfig } from '../types/game';
import { formatCurrency, formatHour, formatNumber, formatPercent } from '../utils/format';
import { ProductIcon } from './ProductIcon';
import { SafeImage } from './SafeImage';

interface StorePanelProps {
  state: GameState;
  initialView?: 'manage' | 'preview';
  onUpdateStoreConfig: (patch: Partial<StoreBrandConfig>) => void;
  onUpgradeStore: () => void;
  onUpdateProductPrice: (productId: string, price: number) => void;
  onToggleListed: (productId: string) => void;
  onToggleFlashSale: (productId: string) => void;
  onGoToSuppliers: () => void;
}

const ACCENT_PRESETS = [
  { label: 'Azul Royal', hex: '#1D4ED8' },
  { label: 'Esmeralda', hex: '#047857' },
  { label: 'Ardósia', hex: '#0F172A' },
  { label: 'Vinho', hex: '#9F1239' },
  { label: 'Âmbar', hex: '#B45309' },
];

export function StorePanel({
  state,
  initialView = 'manage',
  onUpdateStoreConfig,
  onUpgradeStore,
  onUpdateProductPrice,
  onToggleListed,
  onToggleFlashSale,
  onGoToSuppliers,
}: StorePanelProps) {
  const [subTab, setSubTab] = useState<'manage' | 'preview'>(initialView);
  const [previewCategory, setPreviewCategory] = useState<ProductCategory | 'todas'>('todas');

  const allProducts = getAllProducts(state);
  const currentTier = getStoreTier(state.storeLevel);
  const activeCarrier = getActiveCarrier(state);
  const workSchedule = getWorkSchedule(state);
  const activeCoupon = (state.coupons ?? []).find((c) => c.active);
  const nextTier = STORE_TIERS.find((t) => t.level === state.storeLevel + 1);

  const ownedOrEverSoldProducts = allProducts.filter((p) => {
    const item = state.inventory[p.id];
    return item && (item.quantity > 0 || item.totalUnitsSold > 0 || item.listed);
  });

  const previewListedProducts = allProducts.filter((p) => {
    const item = state.inventory[p.id];
    const catOk = previewCategory === 'todas' || p.category === previewCategory;
    return item && item.listed && catOk;
  });

  return (
    <div className="space-y-6">
      {/* Sub-navigation between Store Management & Live Customer Preview */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">A Minha Loja Online</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {state.storeConfig.domain} · {currentTier.name} · Horário{' '}
            <span className="font-mono tabular-nums">
              {formatHour(workSchedule.openHour)}–{formatHour(workSchedule.closeHour)}
            </span>{' '}
            · Conversão base {formatPercent(currentTier.conversionRate)}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setSubTab('manage')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'manage'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Gestão & Preços
          </button>
          <button
            type="button"
            onClick={() => setSubTab('preview')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'preview'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            Ver Loja como Cliente
          </button>
        </div>
      </div>

      {subTab === 'manage' ? (
        <div className="space-y-8">
          {/* Brand Customization & Platform Tier Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Brand Identity Editor */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Identidade da Loja</h3>
                <p className="text-xs text-slate-500">
                  Personaliza o nome, domínio e política de portes grátis da tua marca
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nome da Loja
                  </label>
                  <input
                    type="text"
                    maxLength={28}
                    value={state.storeConfig.name}
                    onChange={(e) => onUpdateStoreConfig({ name: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Domínio Web
                  </label>
                  <input
                    type="text"
                    maxLength={32}
                    value={state.storeConfig.domain}
                    onChange={(e) => onUpdateStoreConfig({ domain: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Slogan</label>
                <input
                  type="text"
                  maxLength={85}
                  value={state.storeConfig.slogan}
                  onChange={(e) => onUpdateStoreConfig({ slogan: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Cor da Marca
                  </label>
                  <div className="flex items-center gap-2">
                    {ACCENT_PRESETS.map((preset) => (
                      <button
                        key={preset.hex}
                        type="button"
                        title={preset.label}
                        onClick={() => onUpdateStoreConfig({ accentColor: preset.hex })}
                        className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                          state.storeConfig.accentColor === preset.hex
                            ? 'ring-2 ring-offset-2 ring-slate-900 scale-105'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: preset.hex }}
                        aria-label={`Cor ${preset.label}`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Portes Grátis a partir de:{' '}
                    <span className="font-mono tabular-nums font-semibold">
                      {formatCurrency(state.storeConfig.freeShippingThreshold)}
                    </span>
                  </label>
                  <input
                    type="range"
                    min={25}
                    max={120}
                    step={5}
                    value={state.storeConfig.freeShippingThreshold}
                    onChange={(e) =>
                      onUpdateStoreConfig({ freeShippingThreshold: Number(e.target.value) })
                    }
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                  <span className="text-[11px] text-slate-500">
                    Valores mais baixos aumentam a taxa de conversão
                  </span>
                </div>
              </div>
            </div>

            {/* Online Store Platform Upgrade */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-baseline justify-between">
                  <h3 className="text-base font-semibold text-slate-900">
                    Plataforma & Infraestrutura Web
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    Nível {currentTier.level} / {STORE_TIERS.length}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  <strong className="text-slate-900">{currentTier.name}</strong> —{' '}
                  {currentTier.description}
                </p>

                <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-500 block">Conversão base</span>
                    <span className="text-base font-mono tabular-nums font-semibold text-slate-900">
                      {formatPercent(currentTier.conversionRate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Tráfego orgânico</span>
                    <span className="text-base font-mono tabular-nums font-semibold text-slate-900">
                      ~{formatNumber(currentTier.organicDailyVisits)}/dia
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Servidores</span>
                    <span className="text-base font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(currentTier.dailyHostingCost)}/dia
                    </span>
                  </div>
                </div>
              </div>

              {nextTier ? (
                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-900 block">
                      Próximo: {nextTier.name}
                    </span>
                    Conversão {formatPercent(nextTier.conversionRate)} · Cap.{' '}
                    {formatNumber(nextTier.maxDailyTraffic)} visitas/dia
                  </div>
                  <button
                    type="button"
                    disabled={state.cash < nextTier.upgradeCost}
                    onClick={onUpgradeStore}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      state.cash >= nextTier.upgradeCost
                        ? 'bg-blue-700 text-white hover:bg-blue-800'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <ArrowUpCircle className="w-4 h-4" />
                    Upgrade · {formatCurrency(nextTier.upgradeCost)}
                  </button>
                </div>
              ) : (
                <div className="pt-4 border-t border-slate-100 text-xs font-medium text-emerald-700">
                  Plataforma no nível máximo de desempenho e conversão.
                </div>
              )}
            </div>
          </div>

          {/* Pricing & Merchandising Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Montra de Produtos & Política de Preços
                </h3>
                <p className="text-xs text-slate-500">
                  Define o preço de venda ao público, ativa promoções flash (-20%) e controla o que
                  aparece na tua loja online
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {ownedOrEverSoldProducts.length} produtos ativos
              </span>
            </div>

            {ownedOrEverSoldProducts.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Ainda não tens produtos para listar na loja online.
                </p>
                <button
                  type="button"
                  onClick={onGoToSuppliers}
                  className="mt-3 px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
                >
                  Ir aos Fornecedores
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500">
                      <th className="py-3 px-6 font-medium">Produto</th>
                      <th className="py-3 px-4 font-medium text-right">Stock</th>
                      <th className="py-3 px-4 font-medium text-right">Custo Médio</th>
                      <th className="py-3 px-4 font-medium">Preço na Loja (€)</th>
                      <th className="py-3 px-4 font-medium text-right">Margem</th>
                      <th className="py-3 px-4 font-medium">Competitividade</th>
                      <th className="py-3 px-6 font-medium text-right">Controlos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ownedOrEverSoldProducts.map((prod) => {
                      const item = state.inventory[prod.id];
                      const effPrice = getEffectiveSellingPrice(item);
                      const comp = getPriceCompetitiveness(prod, effPrice);
                      const marginEuro = effPrice - item.avgCost;
                      const marginPct = effPrice > 0 ? Math.round((marginEuro / effPrice) * 100) : 0;

                      const compColor =
                        comp.tone === 'emerald'
                          ? 'text-emerald-700'
                          : comp.tone === 'blue'
                            ? 'text-blue-700'
                            : comp.tone === 'amber'
                              ? 'text-amber-700'
                              : 'text-rose-700';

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
                                  Sugerido: {formatCurrency(prod.suggestedPrice)} · Vendidos:{' '}
                                  <span className="font-mono tabular-nums">
                                    {item.totalUnitsSold}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                            <span
                              className={
                                item.quantity === 0
                                  ? 'text-rose-700 font-semibold'
                                  : item.quantity <= 5
                                    ? 'text-amber-700 font-semibold'
                                    : 'text-slate-900'
                              }
                            >
                              {item.quantity} un.
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                            {formatCurrency(item.avgCost, 2)}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min={1}
                                max={prod.suggestedPrice * 3}
                                step={1}
                                value={item.sellingPrice}
                                onChange={(e) => {
                                  const v = Math.max(1, Number(e.target.value) || 1);
                                  onUpdateProductPrice(prod.id, v);
                                }}
                                className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
                              />
                              {item.flashSale && (
                                <span className="text-xs font-mono tabular-nums text-amber-700 font-semibold">
                                  → {formatCurrency(effPrice, 2)}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                            <span
                              className={
                                marginEuro > 0
                                  ? 'text-emerald-700 font-semibold'
                                  : 'text-rose-700 font-semibold'
                              }
                            >
                              {marginPct}% ({formatCurrency(marginEuro, 0)})
                            </span>
                          </td>
                          <td className={`py-3.5 px-4 text-xs font-medium ${compColor}`}>
                            {comp.label}
                          </td>
                          <td className="py-3.5 px-6 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onToggleFlashSale(prod.id)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                                  item.flashSale
                                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                <Tag className="w-3.5 h-3.5" />
                                {item.flashSale ? 'Promo -20%' : 'Promo'}
                              </button>

                              <button
                                type="button"
                                onClick={() => onToggleListed(prod.id)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                                  item.listed
                                    ? 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
                                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                {item.listed ? (
                                  <>
                                    <Eye className="w-3.5 h-3.5" />
                                    Publicado
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="w-3.5 h-3.5" />
                                    Oculto
                                  </>
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Live Customer Storefront Preview */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Simulated Browser Bar */}
          <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span className="font-mono">https://{state.storeConfig.domain}</span>
            <span>
              Expedição {formatHour(workSchedule.openHour)}–{formatHour(workSchedule.closeHour)} ·
              Portes grátis acima de {formatCurrency(state.storeConfig.freeShippingThreshold)} ·
              Avaliação {state.customerRating.toFixed(1)}/5.0
              {activeCoupon
                ? ` · Cupão ativo: ${activeCoupon.code} (-${activeCoupon.discountPercent}%)`
                : ''}
            </span>
          </div>

          {/* Storefront Header */}
          <div className="px-8 py-5 border-b border-slate-100 flex items-center justify-between gap-6">
            <span className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap">
              {state.storeConfig.name || 'A Minha Loja'}
            </span>
            <div className="hidden sm:flex items-center gap-5 text-xs font-medium text-slate-600">
              <button
                type="button"
                onClick={() => setPreviewCategory('todas')}
                className={`hover:text-slate-900 cursor-pointer ${
                  previewCategory === 'todas' ? 'text-slate-900 underline underline-offset-4' : ''
                }`}
              >
                Catálogo
              </button>
              {(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPreviewCategory(cat)}
                  className={`hover:text-slate-900 cursor-pointer whitespace-nowrap ${
                    previewCategory === cat ? 'text-slate-900 underline underline-offset-4' : ''
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
            <div
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white px-3.5 py-2 rounded-lg whitespace-nowrap"
              style={{ backgroundColor: state.storeConfig.accentColor }}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {activeCarrier.deliverySpeedLabel}
            </div>
          </div>

          {/* Storefront Hero */}
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch border-b border-slate-100">
            <div className="lg:col-span-5 p-8 flex flex-col justify-center gap-4">
              <p className="text-xs font-medium text-slate-500">
                Coleção {new Date().getFullYear()} · {state.stats.totalOrders} encomendas entregues
                {(state.unlockedMarkets?.length ?? 1) > 1
                  ? ` · Envios em ${state.unlockedMarkets.length} mercados`
                  : ''}
              </p>
              <h3 className="text-3xl font-semibold text-slate-900 leading-tight">
                {state.storeConfig.name || 'A Minha Loja'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{state.storeConfig.slogan}</p>
              <div className="pt-2">
                <span
                  className="inline-block px-4 py-2 text-xs font-semibold text-white rounded-lg"
                  style={{ backgroundColor: state.storeConfig.accentColor }}
                >
                  Explorar {previewListedProducts.length} produtos disponíveis
                </span>
              </div>
            </div>
            <div className="lg:col-span-7 relative min-h-[260px]">
              <SafeImage
                src={GAME_IMAGES.storefrontBanner}
                alt="Montra editorial da loja online"
                className="w-full h-full object-cover lg:h-full"
                fallbackTitle={state.storeConfig.name}
              />
            </div>
          </div>

          {/* Storefront Products */}
          <div className="p-8">
            <div className="flex items-center justify-between mb-5">
              <h4 className="text-lg font-semibold text-slate-900">Em Destaque na Loja</h4>
              <span className="text-xs text-slate-500">
                {previewListedProducts.length} artigos publicados
              </span>
            </div>

            {previewListedProducts.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
                Nenhum produto publicado nesta categoria. Volta a "Gestão & Preços" para publicar o
                teu stock.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {previewListedProducts.map((prod) => {
                  const item = state.inventory[prod.id];
                  const effPrice = getEffectiveSellingPrice(item);
                  const outOfStock = item.quantity <= 0;

                  return (
                    <div
                      key={prod.id}
                      className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <div className="w-11 h-11 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                            <ProductIcon iconKey={prod.iconKey} className="w-5 h-5" />
                          </div>
                          <span className="text-xs text-slate-500">
                            {prod.isPrivateLabel ? 'Exclusivo · ' : ''}
                            {CATEGORY_LABELS[prod.category]}
                            {item.flashSale ? ' · -20% Flash' : ''}
                          </span>
                        </div>
                        <h5 className="text-base font-semibold text-slate-900 mt-4">
                          {prod.name}
                        </h5>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          {prod.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-end justify-between">
                        <div>
                          {item.flashSale && (
                            <span className="text-xs font-mono line-through text-slate-400 block">
                              {formatCurrency(item.sellingPrice, 2)}
                            </span>
                          )}
                          <span className="text-lg font-mono tabular-nums font-semibold text-slate-900">
                            {formatCurrency(effPrice, 2)}
                          </span>
                        </div>
                        <span
                          className={`text-xs font-medium ${
                            outOfStock ? 'text-rose-700' : 'text-emerald-700'
                          }`}
                        >
                          {outOfStock ? 'Esgotado' : `${item.quantity} em stock`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Storefront Reviews */}
            {state.reviews.length > 0 && (
              <div className="mt-10 pt-8 border-t border-slate-100">
                <h4 className="text-base font-semibold text-slate-900 mb-4">
                  Opiniões Verificadas de Clientes
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {state.reviews.slice(0, 3).map((rev) => (
                    <div key={rev.id} className="border border-slate-200 rounded-lg p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-medium text-slate-900">
                          {rev.customerName} · {rev.city}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-mono text-amber-600 font-semibold">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          {rev.rating}.0
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">"{rev.comment}"</p>
                      <p className="text-[11px] text-slate-400">{rev.productName}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
