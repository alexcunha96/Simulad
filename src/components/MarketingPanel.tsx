import { useState } from 'react';
import {
  Lock,
  Mail,
  Megaphone,
  Plus,
  Radio,
  Send,
  Share2,
  TicketPercent,
  Trash2,
  Tv,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  CHANNEL_LABELS,
  EMAIL_CAMPAIGNS,
  GAME_IMAGES,
  MARKETING_CAMPAIGNS,
} from '../data/gameData';
import {
  EmailCampaignDef,
  GameState,
  MarketingCampaignDef,
  MarketingChannel,
  ProductCategory,
} from '../types/game';
import { formatCurrency, formatNumber } from '../utils/format';
import { SafeImage } from './SafeImage';

interface MarketingPanelProps {
  state: GameState;
  onLaunchCampaign: (
    campaign: MarketingCampaignDef,
    targetCategory: ProductCategory | 'todas'
  ) => void;
  onSendEmailCampaign: (campaign: EmailCampaignDef) => void;
  onCreateCoupon: (code: string, discountPercent: number) => void;
  onToggleCoupon: (couponId: string) => void;
  onDeleteCoupon: (couponId: string) => void;
}

export function MarketingPanel({
  state,
  onLaunchCampaign,
  onSendEmailCampaign,
  onCreateCoupon,
  onToggleCoupon,
  onDeleteCoupon,
}: MarketingPanelProps) {
  const [subTab, setSubTab] = useState<'media' | 'retention'>('media');
  const [channelFilter, setChannelFilter] = useState<MarketingChannel | 'todos'>('todos');
  const [targets, setTargets] = useState<Record<string, ProductCategory | 'todas'>>({});
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponPct, setNewCouponPct] = useState(15);

  const marketingBonusPct = state.staffLevels.marketing * 16;
  const efficiencyMultiplier = 1 + state.staffLevels.marketing * 0.16;
  const subscribers = state.emailSubscribers ?? 0;
  const coupons = state.coupons ?? [];

  const filteredCampaigns = MARKETING_CAMPAIGNS.filter(
    (c) => channelFilter === 'todos' || c.channel === channelFilter
  );

  const getChannelIcon = (channel: MarketingChannel) => {
    if (channel === 'tv') return <Tv className="w-4 h-4" />;
    if (channel === 'radio') return <Radio className="w-4 h-4" />;
    return <Share2 className="w-4 h-4" />;
  };

  const handleAddCoupon = () => {
    const clean = newCouponCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length < 3 || coupons.length >= 6) return;
    onCreateCoupon(clean, newCouponPct);
    setNewCouponCode('');
  };

  return (
    <div className="space-y-8">
      {/* Studio Banner + Brand Awareness Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Agência de Media & Retenção · TV, Rádio, Redes Sociais, Email e Cupões
            </p>
            <h2 className="text-2xl font-semibold text-slate-900 mt-1">
              Central de Publicidade & Fidelização
            </h2>
            <p className="text-sm text-slate-600 mt-2 max-w-xl leading-relaxed">
              Conquista novos compradores através de TV, rádio e redes sociais, e transforma-os em
              clientes fiéis com newsletters de custo quase zero e códigos de desconto.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-100">
            <div>
              <span className="text-xs text-slate-500 block">Notoriedade da Marca</span>
              <span className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                {state.brandAwareness.toFixed(1)}
                <span className="text-xs font-sans font-normal text-slate-500"> / 100</span>
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Subscritores Email</span>
              <span className="text-lg font-semibold font-mono tabular-nums text-blue-700">
                {formatNumber(subscribers)}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Bónus Gestor Marketing</span>
              <span className="text-lg font-semibold font-mono tabular-nums text-emerald-700">
                +{marketingBonusPct}%
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[210px]">
          <SafeImage
            src={GAME_IMAGES.marketingStudio}
            alt="Estúdio de produção de publicidade em TV, rádio e redes sociais"
            className="w-full h-full object-cover lg:h-full"
            fallbackTitle="Estúdio de Publicidade"
          />
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setSubTab('media')}
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === 'media'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Megaphone className="w-3.5 h-3.5" />
          TV, Rádio & Redes Sociais ({state.activeCampaigns.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('retention')}
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === 'retention'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          Email Marketing & Cupões
        </button>
      </div>

      {subTab === 'retention' ? (
        <div className="space-y-8">
          {/* Email Marketing Section */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-slate-500" />
                  Campanhas de Email Marketing
                </h3>
                <p className="text-xs text-slate-500">
                  A tua lista cresce automaticamente com cada venda e rival adquirido. Dispara picos
                  imediatos de visitas com custo mínimo.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-600">
                Base atual: {formatNumber(subscribers)} contactos · Enviadas:{' '}
                {state.stats.emailCampaignsSent ?? 0}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {EMAIL_CAMPAIGNS.map((camp) => {
                const daysSinceLast = state.day - (state.lastEmailCampaignDay ?? -10);
                const onCooldown = daysSinceLast < camp.cooldownDays;
                const cooldownLeft = Math.max(0, camp.cooldownDays - daysSinceLast);
                const enoughSubs = subscribers >= camp.minSubscribers;
                const canAfford = state.cash >= camp.cost;
                const canSend = !onCooldown && enoughSubs && canAfford;
                const estVisits = Math.round(subscribers * camp.openRate * efficiencyMultiplier);

                return (
                  <div
                    key={camp.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <span className="text-xs text-slate-500">
                        Intervalo: {camp.cooldownDays} dias · Mín. {camp.minSubscribers} contactos
                      </span>
                      <h4 className="text-base font-semibold text-slate-900 mt-0.5">{camp.name}</h4>
                      <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                        {camp.description}
                      </p>

                      <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-slate-100 text-xs">
                        <div>
                          <span className="text-slate-500 block">Visitas imediatas</span>
                          <span className="font-mono tabular-nums font-semibold text-blue-700 text-sm">
                            +{formatNumber(estVisits)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-500 block">Notoriedade</span>
                          <span className="font-mono tabular-nums font-semibold text-emerald-700 text-sm">
                            +{camp.brandAwarenessGain} pts
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="font-mono tabular-nums font-semibold text-slate-900 text-sm">
                        {formatCurrency(camp.cost)}
                      </span>
                      <button
                        type="button"
                        disabled={!canSend}
                        onClick={() => onSendEmailCampaign(camp)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                          canSend
                            ? 'bg-slate-900 text-white hover:bg-slate-800'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <Send className="w-3.5 h-3.5" />
                        {!enoughSubs
                          ? `Faltam ${camp.minSubscribers - subscribers} cont.`
                          : onCooldown
                            ? `Aguardar ${cooldownLeft}d`
                            : 'Enviar Agora'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Discount Coupons Section */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <TicketPercent className="w-4 h-4 text-slate-500" />
                  Cupões de Desconto na Loja Online
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cupões ativos aparecem no topo da tua loja e aumentam a taxa de conversão de
                  visitantes em compradores.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="text"
                  maxLength={14}
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                  placeholder="Ex: VERAO15"
                  className="px-3 py-2 text-xs font-mono uppercase bg-white border border-slate-200 rounded-lg text-slate-900 w-36 focus:outline-none focus:border-blue-600"
                />
                <select
                  value={newCouponPct}
                  onChange={(e) => setNewCouponPct(Number(e.target.value))}
                  className="px-2.5 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  <option value={5}>-5%</option>
                  <option value={10}>-10%</option>
                  <option value={15}>-15%</option>
                  <option value={20}>-20%</option>
                  <option value={25}>-25%</option>
                </select>
                <button
                  type="button"
                  disabled={newCouponCode.trim().length < 3 || coupons.length >= 6}
                  onClick={handleAddCoupon}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    newCouponCode.trim().length >= 3 && coupons.length < 6
                      ? 'bg-blue-700 text-white hover:bg-blue-800'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Criar Cupão
                </button>
              </div>
            </div>

            {coupons.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-slate-500">
                Ainda não tens cupões criados. Cria o primeiro código promocional acima.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500">
                      <th className="py-3 px-6 font-medium">Código</th>
                      <th className="py-3 px-4 font-medium text-right">Desconto</th>
                      <th className="py-3 px-4 font-medium text-right">Impacto Conversão</th>
                      <th className="py-3 px-4 font-medium text-right">Utilizações</th>
                      <th className="py-3 px-6 font-medium text-right">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {coupons.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-6 font-mono font-semibold text-slate-900">
                          {c.code}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-amber-700 font-semibold">
                          -{c.discountPercent}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                          +{Math.round(c.discountPercent * 0.85)}% conversão
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                          {formatNumber(c.usesCount)}
                        </td>
                        <td className="py-3 px-6 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onToggleCoupon(c.id)}
                              className={`px-3 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                                c.active
                                  ? 'bg-emerald-700 border-emerald-700 text-white'
                                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              {c.active ? 'Ativo na Loja' : 'Ativar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteCoupon(c.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-700 cursor-pointer"
                              aria-label={`Remover cupão ${c.code}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Paid Media (TV, Radio, Social Media) */
        <>
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Campanhas no Ar</h3>
                <p className="text-xs text-slate-500">
                  Acompanha o alcance gerado, dias restantes e retorno estimado em vendas
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                Investimento histórico: {formatCurrency(state.stats.totalMarketingSpend)}
              </span>
            </div>

            {state.activeCampaigns.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-slate-500">
                Nenhuma campanha ativa de momento. Seleciona um formato abaixo em Redes Sociais,
                Rádio ou Televisão para acelerar o tráfego da tua loja.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {state.activeCampaigns.map((camp) => {
                  const daysElapsed = Math.min(camp.totalDays, state.day - camp.startDay + 1);
                  const daysLeft = Math.max(0, camp.endDay - state.day + 1);
                  const progressPct = Math.round((daysElapsed / camp.totalDays) * 100);
                  const roiPct =
                    camp.cost > 0
                      ? Math.round(((camp.estimatedRevenue - camp.cost) / camp.cost) * 100)
                      : 0;

                  return (
                    <div key={camp.instanceId} className="px-6 py-4 space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                            {getChannelIcon(camp.channel)}
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-slate-900">{camp.name}</div>
                            <div className="text-xs text-slate-500">
                              {CHANNEL_LABELS[camp.channel]}
                              {camp.targetCategory !== 'todas'
                                ? ` · Foco: ${CATEGORY_LABELS[camp.targetCategory]}`
                                : ' · Toda a loja'}{' '}
                              · {daysLeft} {daysLeft === 1 ? 'dia restante' : 'dias restantes'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-6 text-xs">
                          <div>
                            <span className="text-slate-500 block">Visitas geradas</span>
                            <span className="font-mono tabular-nums font-semibold text-slate-900">
                              {formatNumber(camp.visitsGenerated)}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Receita est.</span>
                            <span className="font-mono tabular-nums font-semibold text-slate-900">
                              {formatCurrency(camp.estimatedRevenue)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-slate-500 block">ROI est.</span>
                            <span
                              className={`font-mono tabular-nums font-semibold ${
                                roiPct >= 0 ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {roiPct >= 0 ? `+${roiPct}%` : `${roiPct}%`}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-700 transition-all duration-300"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Channel Filter Bar */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setChannelFilter('todos')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  channelFilter === 'todos'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Todos os Canais ({MARKETING_CAMPAIGNS.length})
              </button>
              <button
                type="button"
                onClick={() => setChannelFilter('redes_sociais')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  channelFilter === 'redes_sociais'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Share2 className="w-3.5 h-3.5" />
                Redes Sociais
              </button>
              <button
                type="button"
                onClick={() => setChannelFilter('radio')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  channelFilter === 'radio'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                Rádio
              </button>
              <button
                type="button"
                onClick={() => setChannelFilter('tv')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  channelFilter === 'tv'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Tv className="w-3.5 h-3.5" />
                Televisão
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Dica: garante que tens stock suficiente no armazém antes de lançar campanhas de TV.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredCampaigns.map((camp) => {
              const locked = state.companyLevel < camp.minCompanyLevel;
              const alreadyRunning = state.activeCampaigns.some((a) => a.campaignId === camp.id);
              const canAfford = state.cash >= camp.cost;
              const canLaunch = !locked && !alreadyRunning && canAfford;
              const selectedTarget = targets[camp.id] ?? 'todas';
              const boostedVisits = Math.round(camp.dailyVisits * efficiencyMultiplier);
              const boostedAwareness =
                Math.round(camp.brandAwarenessGain * efficiencyMultiplier * 10) / 10;

              return (
                <div
                  key={camp.id}
                  className={`bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 ${
                    locked ? 'opacity-70' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                          {locked ? (
                            <Lock className="w-4 h-4 text-slate-400" />
                          ) : (
                            getChannelIcon(camp.channel)
                          )}
                        </div>
                        <div>
                          <span className="text-xs text-slate-500 block">
                            {CHANNEL_LABELS[camp.channel]} · {camp.durationDays} dias
                          </span>
                          <h3 className="text-base font-semibold text-slate-900">{camp.name}</h3>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                      {camp.description}
                    </p>

                    <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-slate-100 text-xs">
                      <div>
                        <span className="text-slate-500 block">Alcance estimado</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900 text-sm">
                          +{formatNumber(boostedVisits)} visitas/dia
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-500 block">Notoriedade</span>
                        <span className="font-mono tabular-nums font-semibold text-emerald-700 text-sm">
                          +{boostedAwareness} pts
                        </span>
                      </div>
                    </div>

                    {camp.supportsCategoryTarget && !locked && (
                      <div className="mt-3">
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                          Segmentação de Categoria
                        </label>
                        <select
                          value={selectedTarget}
                          onChange={(e) =>
                            setTargets((prev) => ({
                              ...prev,
                              [camp.id]: e.target.value as ProductCategory | 'todas',
                            }))
                          }
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
                        >
                          <option value="todas">Toda a Loja</option>
                          {(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map((cat) => (
                            <option key={cat} value={cat}>
                              Foco em {CATEGORY_LABELS[cat]} (+35% procura)
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] text-slate-500 block">Investimento</span>
                      <span className="text-base font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(camp.cost)}
                      </span>
                    </div>

                    {locked ? (
                      <span className="text-xs text-slate-500 whitespace-nowrap">
                        Requer Nível {camp.minCompanyLevel}
                      </span>
                    ) : alreadyRunning ? (
                      <span className="text-xs font-semibold text-blue-700 whitespace-nowrap">
                        Em emissão
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canLaunch}
                        onClick={() => onLaunchCampaign(camp, selectedTarget)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          canLaunch
                            ? 'bg-blue-700 text-white hover:bg-blue-800'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <Megaphone className="w-3.5 h-3.5" />
                        {canAfford ? 'Lançar Campanha' : 'Saldo insuficiente'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
