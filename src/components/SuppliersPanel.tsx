import { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpCircle,
  ArrowUpRight,
  Check,
  Clock,
  Factory,
  Leaf,
  Lock,
  Search,
  ShoppingCart,
  Truck,
  Zap,
} from 'lucide-react';
import { CATEGORY_LABELS, GAME_IMAGES, SUPPLIER_LOGISTICS_TIERS } from '../data/gameData';
import {
  getAllProducts,
  getIncomingWarehouseSlots,
  getSupplierDeliveryInfo,
  getSupplierLogisticsTier,
  getSupplierUnitPrice,
  getUsedWarehouseSlots,
  getVolumeDiscountRate,
  getWarehouseCapacity,
} from '../engine/simulation';
import { GameState, ProductCategory, ProductDef } from '../types/game';
import { formatClockTime, formatCurrency, formatNumber, getCalendarDate } from '../utils/format';
import { ProductIcon } from './ProductIcon';
import { SafeImage } from './SafeImage';

export interface PrivateLabelDraft {
  name: string;
  category: ProductCategory;
  iconKey: ProductDef['iconKey'];
  tier: 'essencial' | 'premium' | 'luxo';
  ecoPackaging: boolean;
  setupCost: number;
  unitCost: number;
  suggestedPrice: number;
  slotSize: number;
  quality: number;
  initialBatchQty: number;
}

interface SuppliersPanelProps {
  state: GameState;
  onBuyProduct: (product: ProductDef, quantity: number, express: boolean) => void;
  onCreatePrivateLabel: (draft: PrivateLabelDraft) => void;
  onUpgradeSupplierLogistics: () => void;
  onGoToWarehouse: () => void;
}

const STANDARD_QTY_OPTIONS = [5, 10, 25, 50];
const BULK_STANDARD_QTY_OPTIONS = [10, 50, 150, 400];
const VEHICLE_QTY_OPTIONS = [1, 2, 5, 10];
const BULK_VEHICLE_QTY_OPTIONS = [2, 10, 25, 60];

function isLargeTicketProduct(prod: ProductDef): boolean {
  return prod.slotSize >= 8 || prod.supplierPrice >= 450;
}

const ICON_OPTIONS: { key: ProductDef['iconKey']; label: string }[] = [
  { key: 'headphones', label: 'Áudio' },
  { key: 'phone', label: 'Smartphone' },
  { key: 'laptop', label: 'Portátil' },
  { key: 'console', label: 'Consola' },
  { key: 'scooter', label: 'Trotinete' },
  { key: 'motorcycle', label: 'Mota Elétrica' },
  { key: 'car', label: 'Carro Elétrico' },
  { key: 'watch', label: 'Relógio' },
  { key: 'sneakers', label: 'Calçado' },
  { key: 'backpack', label: 'Mochila' },
  { key: 'coffee', label: 'Café' },
  { key: 'lamp', label: 'Iluminação' },
  { key: 'sunglasses', label: 'Óculos' },
  { key: 'bottle', label: 'Garrafa' },
  { key: 'keyboard', label: 'Teclado' },
  { key: 'camera', label: 'Câmara' },
];

const TIER_SPECS = {
  essencial: {
    label: 'Linha Essencial',
    setupCost: 950,
    unitCost: 14,
    suggestedPrice: 42,
    slotSize: 1,
    quality: 4.5,
    desc: 'Alta rotação, fabrico rápido e margem sólida acima de 65%.',
  },
  premium: {
    label: 'Linha Premium',
    setupCost: 2400,
    unitCost: 34,
    suggestedPrice: 108,
    slotSize: 2,
    quality: 4.8,
    desc: 'Acabamentos superiores, maior valor de marca e margem de ~68%.',
  },
  luxo: {
    label: 'Edição Assinatura Luxo',
    setupCost: 5800,
    unitCost: 78,
    suggestedPrice: 255,
    slotSize: 3,
    quality: 5.0,
    desc: 'Produto bandeira da tua marca com margens de elite e forte prestígio.',
  },
};

export function SuppliersPanel({
  state,
  onBuyProduct,
  onCreatePrivateLabel,
  onUpgradeSupplierLogistics,
  onGoToWarehouse,
}: SuppliersPanelProps) {
  const [subTab, setSubTab] = useState<'catalog' | 'delivery_upgrades' | 'private_label'>('catalog');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory | 'todas' | 'marca_propria'>(
    'todas'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedQty, setSelectedQty] = useState<Record<string, number>>({});
  const [expressDelivery, setExpressDelivery] = useState(false);

  // Private Label Creator State
  const [plName, setPlName] = useState('');
  const [plCategory, setPlCategory] = useState<ProductCategory>('eletronica');
  const [plIcon, setPlIcon] = useState<ProductDef['iconKey']>('headphones');
  const [plTier, setPlTier] = useState<'essencial' | 'premium' | 'luxo'>('essencial');
  const [plEco, setPlEco] = useState(true);
  const [plBatchQty, setPlBatchQty] = useState(15);

  const allProducts = getAllProducts(state);
  const capacity = getWarehouseCapacity(state);
  const usedSlots = getUsedWarehouseSlots(state);
  const incomingSlots = getIncomingWarehouseSlots(state);
  const freeSlots = Math.max(0, capacity - usedSlots - incomingSlots);

  const currentLogLevel = state.supplierLogisticsLevel ?? 1;
  const currentLogTier = getSupplierLogisticsTier(currentLogLevel);
  const nextLogTier = SUPPLIER_LOGISTICS_TIERS.find((t) => t.level === currentLogLevel + 1);
  const activeDelivery = getSupplierDeliveryInfo(state, expressDelivery);
  const standardDelivery = getSupplierDeliveryInfo(state, false);
  const expressDeliveryInfo = getSupplierDeliveryInfo(state, true);
  const totalBaseDiscountPct =
    state.staffLevels.compras * 4 + Math.round(currentLogTier.costDiscount * 100);

  const filteredProducts = allProducts.filter((p) => {
    const matchCat =
      categoryFilter === 'todas' ||
      (categoryFilter === 'marca_propria' ? Boolean(p.isPrivateLabel) : p.category === categoryFilter);
    const matchSearch =
      searchTerm.trim() === '' ||
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchSearch;
  });

  const isBulkMode = state.warehouseLevel >= 4;
  const getQty = (prod: ProductDef) =>
    selectedQty[prod.id] ??
    (isLargeTicketProduct(prod) ? (isBulkMode ? 2 : 1) : isBulkMode ? 50 : 10);

  // Private label cost calc
  const spec = TIER_SPECS[plTier];
  const ecoCostAdd = plEco ? 2 : 0;
  const plUnitCost = spec.unitCost + ecoCostAdd;
  const plSuggestedPrice = spec.suggestedPrice + (plEco ? 6 : 0);
  const plInitialBatchCost = plUnitCost * plBatchQty;
  const plTotalLaunchCost = spec.setupCost + plInitialBatchCost;
  const plSlotsNeeded = plBatchQty * spec.slotSize;
  const plMarginPct = Math.round(((plSuggestedPrice - plUnitCost) / plSuggestedPrice) * 100);
  const canLaunchPrivateLabel =
    plName.trim().length >= 3 &&
    state.cash >= plTotalLaunchCost &&
    freeSlots >= plSlotsNeeded &&
    (state.customProducts?.length ?? 0) < 6;

  const handleLaunchPrivateLabel = () => {
    if (!canLaunchPrivateLabel) return;
    onCreatePrivateLabel({
      name: plName.trim(),
      category: plCategory,
      iconKey: plIcon,
      tier: plTier,
      ecoPackaging: plEco,
      setupCost: spec.setupCost,
      unitCost: plUnitCost,
      suggestedPrice: plSuggestedPrice,
      slotSize: spec.slotSize,
      quality: Math.min(5, spec.quality + (plEco ? 0.1 : 0)),
      initialBatchQty: plBatchQty,
    });
    setPlName('');
    setSubTab('catalog');
    setCategoryFilter('marca_propria');
  };

  return (
    <div className="space-y-8">
      {/* Header Banner + Sub-tabs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Central de Compras & Fábrica Própria · Descontos até 18% por volume
            </p>
            <h2 className="text-2xl font-semibold text-slate-900 mt-1">
              Fornecedores & Marca Própria
            </h2>
            <p className="text-sm text-slate-600 mt-2 max-w-xl leading-relaxed">
              Encomenda lotes a fornecedores externos ou desenha os teus próprios produtos
              exclusivos na Fábrica de Marca Própria para alcançar margens superiores a 65%.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-100">
            <div>
              <span className="text-xs text-slate-500 block">Espaço disponível</span>
              <span className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                {formatNumber(freeSlots)}{' '}
                <span className="text-xs font-sans font-normal text-slate-500">
                  / {formatNumber(capacity)} slots
                </span>
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Velocidade de Entrega</span>
              <span className="text-sm sm:text-base font-semibold font-mono tabular-nums text-blue-700">
                Nv.{currentLogTier.level} · {standardDelivery.shortLabel}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Desconto de Compras</span>
              <span className="text-lg font-semibold font-mono tabular-nums text-emerald-700">
                -{totalBaseDiscountPct}%
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[200px]">
          <SafeImage
            src={GAME_IMAGES.productShowcase}
            alt="Produtos modernos de retalho e eletrónica"
            className="w-full h-full object-cover lg:h-full"
            fallbackTitle="Fornecedores & Fábrica"
          />
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          <button
            type="button"
            onClick={() => setSubTab('catalog')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'catalog'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Catálogo ({allProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('delivery_upgrades')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'delivery_upgrades'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Velocidade de Entrega (Nv.{currentLogTier.level}/5)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('private_label')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'private_label'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Factory className="w-3.5 h-3.5" />
            Criar Marca Própria
          </button>
        </div>

        {subTab === 'catalog' && (
          <button
            type="button"
            onClick={() => setExpressDelivery((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              expressDelivery
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            {expressDelivery
              ? `Expresso · ${expressDeliveryInfo.shortLabel}`
              : `Standard · ${standardDelivery.shortLabel}`}
          </button>
        )}
      </div>

      {subTab === 'delivery_upgrades' ? (
        /* Supplier Delivery Speed Upgrade Panel */
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-blue-700">
                  Logística de Abastecimento · Nível {currentLogTier.level} de{' '}
                  {SUPPLIER_LOGISTICS_TIERS.length}
                </p>
                <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
                  {currentLogTier.name}
                </h3>
                <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                  {nextLogTier
                    ? `Faz upgrade para "${nextLogTier.name}" para reduzir os tempos de chegada das tuas compras (${nextLogTier.speedSummary}).`
                    : 'Atingiste o nível máximo de velocidade de fornecedores! Entregas expresso chegam imediatamente ao armazém.'}
                </p>
              </div>

              {nextLogTier && (
                <div className="shrink-0">
                  {state.companyLevel < nextLogTier.minCompanyLevel ? (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-slate-500 bg-slate-100 rounded-lg whitespace-nowrap">
                      <Lock className="w-3.5 h-3.5" />
                      Requer Nível de Empresa {nextLogTier.minCompanyLevel}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={state.cash < nextLogTier.upgradeCost}
                      onClick={onUpgradeSupplierLogistics}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        state.cash >= nextLogTier.upgradeCost
                          ? 'bg-blue-700 text-white hover:bg-blue-800'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <ArrowUpCircle className="w-4 h-4" />
                      Fazer Upgrade · {formatCurrency(nextLogTier.upgradeCost)}
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-6 pt-5 border-t border-slate-100">
              {SUPPLIER_LOGISTICS_TIERS.map((tier) => {
                const isCurrent = tier.level === currentLogTier.level;
                const isDone = tier.level < currentLogTier.level;
                const isNext = tier.level === currentLogTier.level + 1;

                const stdText =
                  tier.standardDays === 0
                    ? `Hoje (${tier.standardHours}h)`
                    : tier.standardDays === 1
                      ? '1 dia'
                      : `${tier.standardDays} dias`;
                const expText =
                  tier.expressDays === 0 && tier.expressHours === 0
                    ? 'Imediata'
                    : tier.expressDays === 0
                      ? `Hoje (${tier.expressHours}h)`
                      : tier.expressDays === 1
                        ? '1 dia'
                        : `${tier.expressDays} dias`;

                return (
                  <div
                    key={tier.level}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                      isCurrent
                        ? 'border-blue-600 bg-blue-50/40'
                        : isNext
                          ? 'border-slate-300 bg-white'
                          : isDone
                            ? 'border-slate-200 bg-slate-50/70'
                            : 'border-slate-200 bg-white opacity-80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 text-xs">
                        <span className="font-mono font-semibold text-slate-500">
                          Nv.{tier.level}
                        </span>
                        {isCurrent && (
                          <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                            <Check className="w-3.5 h-3.5" />
                            Atual
                          </span>
                        )}
                        {isDone && <span className="text-emerald-700 font-medium">Concluído</span>}
                      </div>
                      <h4 className="text-sm font-semibold text-slate-900 mt-1">{tier.name}</h4>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        {tier.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Standard</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {stdText}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Expresso</span>
                        <span className="font-mono tabular-nums font-semibold text-amber-800">
                          {expText} (+{Math.round(tier.expressSurcharge * 100)}%)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Desconto base</span>
                        <span className="font-mono tabular-nums font-semibold text-emerald-700">
                          {tier.costDiscount > 0
                            ? `-${Math.round(tier.costDiscount * 100)}%`
                            : '—'}
                        </span>
                      </div>
                      {!isCurrent && !isDone && (
                        <div className="pt-2 text-[11px] font-mono tabular-nums text-slate-500">
                          {formatCurrency(tier.upgradeCost)} · Nv. Empresa {tier.minCompanyLevel}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : subTab === 'private_label' ? (
        /* Private Label Product Designer */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Laboratório de Marca Própria ({state.storeConfig.name})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Desenha produtos exclusivos com o teu logótipo. Produtos de marca própria têm
                procura +18%, aumentam a notoriedade a cada venda e oferecem margens superiores.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome do Produto Exclusivo
                </label>
                <input
                  type="text"
                  maxLength={36}
                  value={plName}
                  onChange={(e) => setPlName(e.target.value)}
                  placeholder="Ex: Coluna Studio Norte Pro"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Categoria</label>
                <select
                  value={plCategory}
                  onChange={(e) => setPlCategory(e.target.value as ProductCategory)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  {(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">
                Ícone do Produto
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {ICON_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setPlIcon(opt.key)}
                    title={opt.label}
                    className={`h-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                      plIcon === opt.key
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <ProductIcon iconKey={opt.key} className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">
                Gama de Fabrico & Qualidade
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['essencial', 'premium', 'luxo'] as const).map((tierKey) => {
                  const t = TIER_SPECS[tierKey];
                  const active = plTier === tierKey;
                  return (
                    <button
                      key={tierKey}
                      type="button"
                      onClick={() => setPlTier(tierKey)}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-blue-50/50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900">{t.label}</div>
                      <div className="text-xs font-mono tabular-nums text-blue-700 mt-1">
                        Molde: {formatCurrency(t.setupCost)}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 leading-snug">{t.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lote Inicial de Produção:{' '}
                  <span className="font-mono tabular-nums font-semibold">{plBatchQty} un.</span>
                </label>
                <input
                  type="range"
                  min={10}
                  max={60}
                  step={5}
                  value={plBatchQty}
                  onChange={(e) => setPlBatchQty(Number(e.target.value))}
                  className="w-full accent-blue-700 cursor-pointer"
                />
                <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                  Ocupa {plSlotsNeeded} slots no armazém
                </span>
              </div>

              <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
                <div className="pr-3">
                  <div className="text-xs font-semibold text-slate-900 inline-flex items-center gap-1.5">
                    <Leaf className="w-3.5 h-3.5 text-emerald-600" />
                    Embalagem Ecológica
                  </div>
                  <p className="text-[11px] text-slate-500">
                    +2€/un. no fabrico · +6€ PVP sugerido e qualidade extra
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPlEco((v) => !v)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                    plEco
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  {plEco ? 'Ativo' : 'Desligado'}
                </button>
              </div>
            </div>
          </div>

          {/* Live Financial Summary of the New Private Label */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
                <ProductIcon iconKey={plIcon} className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <span className="text-xs text-blue-700 font-medium">
                  Marca Própria · {CATEGORY_LABELS[plCategory]}
                </span>
                <h4 className="text-base font-semibold text-slate-900 truncate">
                  {plName.trim() || 'Nome do teu novo produto'}
                </h4>
              </div>
            </div>

            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Design, Molde & Certificação</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatCurrency(spec.setupCost)}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">
                  Produção inicial ({plBatchQty} un. × {formatCurrency(plUnitCost)})
                </span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatCurrency(plInitialBatchCost)}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">PVP Sugerido na Loja</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatCurrency(plSuggestedPrice)}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Margem Bruta Estimada</span>
                <span className="font-mono tabular-nums font-semibold text-emerald-700">
                  {plMarginPct}% (+{formatCurrency(plSuggestedPrice - plUnitCost)}/un.)
                </span>
              </div>
              <div className="py-3 flex justify-between text-base font-semibold">
                <span className="text-slate-900">Investimento Total</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatCurrency(plTotalLaunchCost)}
                </span>
              </div>
            </div>

            {(state.customProducts?.length ?? 0) >= 6 ? (
              <p className="text-xs text-amber-700">
                Atingiste o limite máximo de 6 produtos exclusivos de Marca Própria.
              </p>
            ) : freeSlots < plSlotsNeeded ? (
              <button
                type="button"
                onClick={onGoToWarehouse}
                className="w-full py-2.5 text-xs font-semibold rounded-lg border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
              >
                Espaço insuficiente ({plSlotsNeeded} slots) — Expandir Armazém
              </button>
            ) : (
              <button
                type="button"
                disabled={!canLaunchPrivateLabel}
                onClick={handleLaunchPrivateLabel}
                className={`w-full py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  canLaunchPrivateLabel
                    ? 'bg-blue-700 text-white hover:bg-blue-800'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {plName.trim().length < 3
                  ? 'Escreve um nome (mín. 3 letras)'
                  : state.cash < plTotalLaunchCost
                    ? 'Saldo insuficiente'
                    : `Produzir & Lançar · ${formatCurrency(plTotalLaunchCost)}`}
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Wholesale Catalog + Reordering */
        <>
          {/* Compact Supplier Delivery Speed Upgrade Bar */}
          {nextLogTier && (
            <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                  <Truck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">
                    Entregas de Fornecedores: {currentLogTier.name} ({currentLogTier.speedSummary})
                  </p>
                  <p className="text-xs text-slate-500">
                    Próximo nível: <strong>{nextLogTier.name}</strong> ({nextLogTier.speedSummary})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setSubTab('delivery_upgrades')}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  Ver Níveis
                </button>
                {state.companyLevel >= nextLogTier.minCompanyLevel ? (
                  <button
                    type="button"
                    disabled={state.cash < nextLogTier.upgradeCost}
                    onClick={onUpgradeSupplierLogistics}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                      state.cash >= nextLogTier.upgradeCost
                        ? 'bg-blue-700 text-white hover:bg-blue-800'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    Acelerar · {formatCurrency(nextLogTier.upgradeCost)}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-400 whitespace-nowrap">
                    <Lock className="w-3 h-3" />
                    Nv. {nextLogTier.minCompanyLevel}
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              <button
                type="button"
                onClick={() => setCategoryFilter('todas')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === 'todas'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Todas ({allProducts.length})
              </button>
              {(state.customProducts?.length ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={() => setCategoryFilter('marca_propria')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    categoryFilter === 'marca_propria'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Marca Própria ({state.customProducts.length})
                </button>
              )}
              {(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Pesquisar produto..."
                className="pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 w-56"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredProducts.map((prod) => {
              const locked = state.companyLevel < prod.unlockLevel;
              const useBulkOptions = state.warehouseLevel >= 4;
              const qtyOptions = isLargeTicketProduct(prod)
                ? useBulkOptions
                  ? BULK_VEHICLE_QTY_OPTIONS
                  : VEHICLE_QTY_OPTIONS
                : useBulkOptions
                  ? BULK_STANDARD_QTY_OPTIONS
                  : STANDARD_QTY_OPTIONS;
              const qty = getQty(prod);
              const baseUnit = getSupplierUnitPrice(state, prod, qty);
              const finalUnit = Math.round(baseUnit * activeDelivery.surchargeMultiplier * 100) / 100;
              const totalCost = Math.round(finalUnit * qty * 100) / 100;
              const slotsNeeded = qty * prod.slotSize;
              const discountPct = Math.round(getVolumeDiscountRate(qty) * 100);
              const stockQty = state.inventory[prod.id]?.quantity ?? 0;
              const marketFactor = prod.isPrivateLabel ? 1 : (state.marketPriceFactors[prod.id] ?? 1);
              const priceDiffPct = Math.round((marketFactor - 1) * 100);

              const hasCash = state.cash >= totalCost;
              const hasSpace = freeSlots >= slotsNeeded;
              const canBuy = !locked && hasCash && hasSpace;

              const estimatedMargin = Math.round(
                ((prod.suggestedPrice - finalUnit) / prod.suggestedPrice) * 100
              );

              return (
                <div
                  key={prod.id}
                  className={`bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                    locked ? 'opacity-70' : 'hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                          {locked ? (
                            <Lock className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ProductIcon iconKey={prod.iconKey} className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-semibold text-slate-900 truncate">
                            {prod.name}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {prod.isPrivateLabel ? 'Marca Própria · ' : ''}
                            {CATEGORY_LABELS[prod.category]} · {prod.slotSize}{' '}
                            {prod.slotSize === 1 ? 'slot' : 'slots'} · Stock:{' '}
                            <span className="font-mono tabular-nums text-slate-700 font-medium">
                              {stockQty}
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                      {prod.description}
                    </p>

                    <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 text-xs">
                      <div>
                        <span className="text-slate-500 block">
                          {prod.isPrivateLabel ? 'Fabrico un.' : 'Custo un.'}
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900 text-sm">
                          {formatCurrency(finalUnit, 2)}
                        </span>
                        {priceDiffPct !== 0 && (
                          <span
                            className={`inline-flex items-center gap-0.5 text-[11px] font-mono ml-1 ${
                              priceDiffPct < 0 ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {priceDiffPct < 0 ? (
                              <ArrowDownRight className="w-3 h-3" />
                            ) : (
                              <ArrowUpRight className="w-3 h-3" />
                            )}
                            {priceDiffPct > 0 ? `+${priceDiffPct}%` : `${priceDiffPct}%`}
                          </span>
                        )}
                      </div>
                      <div>
                        <span className="text-slate-500 block">PVP sugerido</span>
                        <span className="font-mono tabular-nums font-medium text-slate-700 text-sm">
                          {formatCurrency(prod.suggestedPrice)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-500 block">Margem est.</span>
                        <span className="font-mono tabular-nums font-semibold text-emerald-700 text-sm">
                          {estimatedMargin}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {locked ? (
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>Desbloqueado no Nível de Empresa {prod.unlockLevel}</span>
                      <span className="font-mono tabular-nums">
                        Atual: Nv. {state.companyLevel}
                      </span>
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                          {qtyOptions.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setSelectedQty((prev) => ({ ...prev, [prod.id]: opt }))
                              }
                              className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md transition-colors cursor-pointer ${
                                qty === opt
                                  ? 'bg-white text-slate-900 font-semibold shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {opt}x
                            </button>
                          ))}
                        </div>
                        <span className="text-xs text-slate-500 font-mono tabular-nums">
                          {slotsNeeded} slots{discountPct > 0 ? ` · -${discountPct}%` : ''}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs">
                          <span className="text-slate-500 block">Total do lote</span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900 text-sm">
                            {formatCurrency(totalCost, 2)}
                          </span>
                        </div>

                        {!hasSpace ? (
                          <button
                            type="button"
                            onClick={onGoToWarehouse}
                            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Expandir Armazém
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => onBuyProduct(prod, qty, expressDelivery)}
                            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              canBuy
                                ? 'bg-blue-700 text-white hover:bg-blue-800'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            {hasCash
                              ? prod.isPrivateLabel
                                ? `Produzir ${qty} un.`
                                : `Comprar ${qty} un.`
                              : 'Saldo insuficiente'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Active Shipments in Transit */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Lotes em Trânsito & Produção
            </h3>
            <p className="text-xs text-slate-500">
              Mercadoria a caminho do teu armazém
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            {state.shipments.length} entregas pendentes
          </span>
        </div>

        {state.shipments.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-slate-500">
            Não tens mercadoria em trânsito neste momento.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-500">
                  <th className="py-3 px-6 font-medium">Produto</th>
                  <th className="py-3 px-4 font-medium text-right">Quantidade</th>
                  <th className="py-3 px-4 font-medium text-right">Custo Total</th>
                  <th className="py-3 px-4 font-medium">Modalidade</th>
                  <th className="py-3 px-6 font-medium text-right">Chegada Prevista</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.shipments.map((ship) => {
                  const prod = allProducts.find((p) => p.id === ship.productId);
                  const daysRemaining = Math.max(0, ship.arrivalDay - state.day);
                  const arrCal = getCalendarDate(ship.arrivalDay);
                  const arrivalLabel =
                    ship.arrivalDay === state.day && ship.arrivalMinute !== undefined
                      ? `Hoje às ${formatClockTime(ship.arrivalMinute)}`
                      : ship.arrivalMinute !== undefined
                        ? `${arrCal.shortDateLabel} às ${formatClockTime(ship.arrivalMinute)}`
                        : `${arrCal.shortDateLabel} (${Math.max(1, daysRemaining)} ${
                            Math.max(1, daysRemaining) === 1 ? 'dia' : 'dias'
                          })`;
                  return (
                    <tr key={ship.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-6 font-medium text-slate-900">
                        <span className="inline-flex items-center gap-2">
                          <Truck className="w-4 h-4 text-slate-400" />
                          {prod?.name ?? ship.productId}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {ship.quantity} un.
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {formatCurrency(ship.totalCost, 2)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {ship.express ? 'Expresso' : 'Standard'}
                      </td>
                      <td className="py-3 px-6 text-right font-mono tabular-nums text-blue-700 font-medium">
                        {arrivalLabel}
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
  );
}
