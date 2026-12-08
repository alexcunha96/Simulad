import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Megaphone,
  Package,
  ShoppingCart,
  Star,
  Store,
  TrendingUp,
  X,
} from 'lucide-react';
import { CHANNEL_LABELS } from '../data/gameData';
import {
  calculateCompanyValuation,
  getDailyDispatchCapacity,
  getDailyFixedCosts,
  getLiveDemandContext,
  getUsedWarehouseSlots,
  getWarehouseCapacity,
  getWarehouseTier,
} from '../engine/simulation';
import { CeoDilemmaOption, GameState, NavSection } from '../types/game';
import { formatCurrency, formatNumber, getCalendarDate } from '../utils/format';
import { CeoDilemmaBanner } from './CeoDilemmaBanner';

interface OverviewPanelProps {
  state: GameState;
  onNavigate: (section: NavSection) => void;
  onDismissGuide: () => void;
  onResolveDilemma: (option: CeoDilemmaOption) => void;
}

export function OverviewPanel({
  state,
  onNavigate,
  onDismissGuide,
  onResolveDilemma,
}: OverviewPanelProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const lastRecord = state.financialHistory[state.financialHistory.length - 1];
  const prevRecord = state.financialHistory[state.financialHistory.length - 2];
  const calendar = getCalendarDate(state.day);
  const warehouseTier = getWarehouseTier(state.warehouseLevel);
  const usedSlots = getUsedWarehouseSlots(state);
  const capacity = getWarehouseCapacity(state);
  const occupancyPct = Math.round((usedSlots / capacity) * 100);
  const fixedCosts = getDailyFixedCosts(state);
  const dispatchCap = getDailyDispatchCapacity(state);
  const valuation = calculateCompanyValuation(state);
  const today = state.todayProgress;
  const liveDemand = getLiveDemandContext(state);

  const chartData = state.financialHistory.slice(-24);
  const maxVal = Math.max(
    200,
    ...chartData.map((d) => Math.max(d.revenue, Math.abs(d.netProfit)))
  );

  const activePoint = hoveredIdx !== null ? chartData[hoveredIdx] : lastRecord;

  const revenueDelta =
    lastRecord && prevRecord && prevRecord.revenue > 0
      ? Math.round(((lastRecord.revenue - prevRecord.revenue) / prevRecord.revenue) * 100)
      : null;

  return (
    <div className="space-y-6">
      {/* Active CEO Dilemma Banner */}
      {state.activeDilemma && (
        <CeoDilemmaBanner
          dilemma={state.activeDilemma}
          cash={state.cash}
          onResolve={onResolveDilemma}
        />
      )}

      {/* Inline Non-Blocking Quick Start Guide for Day 1 */}
      {!state.guideDismissed && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Bem-vindo ao teu negócio de e-commerce — {state.storeConfig.name}
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
              Já tens stock inicial na garagem e os clientes compram aleatoriamente ao longo do teu
              horário de funcionamento (mais depressa em horas de ponta, com campanhas ativas e
              quanto melhor for o teu <strong className="text-slate-900">Ranking Nacional</strong>).
              Quando o turno encerrar, carrega em{' '}
              <strong className="text-slate-900">Avançar Dia</strong> para fechar contas.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('fornecedores')}
              className="px-3.5 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              Comprar Stock
            </button>
            <button
              type="button"
              onClick={onDismissGuide}
              aria-label="Fechar guia inicial"
              className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Active Market Event or Seasonal Banner */}
      {(state.activeEvent || calendar.specialPeriod) && (
        <div
          className={`border rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            state.activeEvent && !state.activeEvent.positive
              ? 'bg-amber-50/70 border-amber-200'
              : 'bg-blue-50/60 border-blue-200'
          }`}
        >
          <div className="flex items-start gap-3">
            {state.activeEvent && !state.activeEvent.positive ? (
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            ) : (
              <TrendingUp className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="text-sm font-semibold text-slate-900">
                {state.activeEvent
                  ? state.activeEvent.title
                  : `Campanha Sazonal: ${calendar.specialPeriod}`}
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                {state.activeEvent
                  ? `${state.activeEvent.description} (Termina em ${getCalendarDate(state.activeEvent.endDay).shortDateLabel})`
                  : 'A procura geral dos consumidores está elevada durante este período do ano.'}
              </p>
            </div>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap shrink-0">
            {calendar.season} · {calendar.monthName} {calendar.year}
          </span>
        </div>
      )}

      {/* 4 Primary KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Saldo em Caixa</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {formatCurrency(state.cash, 2)}
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Custos fixos:{' '}
            <span className="font-mono tabular-nums text-slate-700">
              {formatCurrency(fixedCosts.total)}/dia
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Vendas de Hoje (Ao Vivo)</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {formatCurrency(today?.revenue ?? 0, 2)}
          </div>
          <p className="text-xs text-slate-500 mt-2">
            {lastRecord ? (
              <>
                {getCalendarDate(lastRecord.day).shortDateLabel}:{' '}
                <span className="font-mono tabular-nums text-slate-700">
                  {formatCurrency(lastRecord.revenue, 2)}
                </span>
                {revenueDelta !== null ? ` (${revenueDelta >= 0 ? '+' : ''}${revenueDelta}%)` : ''}
              </>
            ) : (
              <>
                {today?.units ?? 0} {(today?.units ?? 0) === 1 ? 'unidade vendida' : 'unidades vendidas'} neste turno
              </>
            )}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Encomendas & Procura</span>
            <span
              className={`text-[11px] font-semibold ${
                liveDemand.demandTone === 'emerald'
                  ? 'text-emerald-700'
                  : liveDemand.demandTone === 'blue'
                    ? 'text-blue-700'
                    : liveDemand.demandTone === 'amber'
                      ? 'text-amber-700'
                      : 'text-slate-500'
              }`}
            >
              {liveDemand.demandLevelLabel}
            </span>
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {formatNumber(today?.orders ?? 0)}{' '}
            <span className="text-sm font-sans font-normal text-slate-500">hoje</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            {liveDemand.hourly.label} ·{' '}
            <span className="font-mono tabular-nums text-slate-700">
              {formatNumber(today?.visits ?? 0)} visitas
            </span>{' '}
            · Env. {dispatchCap}/d
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Ranking & Reputação</span>
            <span className="text-xs font-mono tabular-nums font-semibold text-blue-700">
              #{liveDemand.ranking.rank}/{liveDemand.ranking.total}
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {state.customerRating.toFixed(1)}
            </span>
            <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
            <span className="text-xs text-slate-500 font-mono tabular-nums ml-auto">
              {liveDemand.ranking.rankingMultiplier >= 1 ? '+' : ''}
              {Math.round((liveDemand.ranking.rankingMultiplier - 1) * 100)}% vendas
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Marca {state.brandAwareness.toFixed(0)}/100 · Val.{' '}
            <span className="font-mono tabular-nums font-medium text-slate-700">
              {formatCurrency(valuation)}
            </span>
          </p>
        </div>
      </div>

      {/* Main Middle Split: Financial Chart + Operational Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive Revenue & Profit Chart */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Evolução Diária de Receita & Lucro
              </h3>
              <p className="text-xs text-slate-500">
                Passa o cursor sobre as barras para inspecionar cada dia
              </p>
            </div>
            {activePoint ? (
              <div className="text-xs font-mono tabular-nums text-slate-700">
                {getCalendarDate(activePoint.day).compactDateLabel} · Rec.{' '}
                {formatCurrency(activePoint.revenue)} · Lucro{' '}
                <span
                  className={
                    activePoint.netProfit >= 0
                      ? 'text-emerald-700 font-semibold'
                      : 'text-rose-700 font-semibold'
                  }
                >
                  {activePoint.netProfit >= 0 ? '+' : ''}
                  {formatCurrency(activePoint.netProfit)}
                </span>
              </div>
            ) : (
              <span className="text-xs text-slate-400">
                Aguardando fecho de {calendar.shortDateLabel}...
              </span>
            )}
          </div>

          {chartData.length === 0 ? (
            <div className="h-52 flex flex-col items-center justify-center border border-dashed border-slate-200 rounded-lg text-center px-4">
              <p className="text-sm font-medium text-slate-700">
                O gráfico começa a preencher assim que o primeiro dia terminar
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Usa os controlos de velocidade (1x, 2x ou 4x) na barra superior para avançar o
                simulador.
              </p>
            </div>
          ) : (
            <div className="h-52 flex items-end gap-1.5 pt-4">
              {chartData.map((d, idx) => {
                const revHeight = Math.max(4, Math.round((d.revenue / maxVal) * 100));
                const profitHeight = Math.max(
                  4,
                  Math.round((Math.abs(d.netProfit) / maxVal) * 100)
                );
                const isHovered = hoveredIdx === idx;
                return (
                  <div
                    key={d.day}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className={`flex-1 h-full flex flex-col justify-end items-center gap-1 rounded-md px-0.5 transition-colors ${
                      isHovered ? 'bg-slate-100/80' : ''
                    }`}
                  >
                    <div className="w-full h-full flex items-end justify-center gap-0.5">
                      <div
                        className="w-1/2 bg-blue-600 rounded-t-xs transition-all duration-200"
                        style={{ height: `${revHeight}%` }}
                      />
                      <div
                        className={`w-1/2 rounded-t-xs transition-all duration-200 ${
                          d.netProfit >= 0 ? 'bg-emerald-500' : 'bg-rose-400'
                        }`}
                        style={{ height: `${profitHeight}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono tabular-nums text-slate-400">
                      {getCalendarDate(d.day).dayOfMonth}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-5 mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-600" />
              Receita Diária
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
              Lucro Líquido Positivo
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-400" />
              Prejuízo Diário
            </span>
          </div>
        </div>

        {/* Operational Quick Panel */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-slate-900">Estado da Operação</h3>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">Armazém ({warehouseTier.name})</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {occupancyPct}% cheio
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    occupancyPct >= 88 ? 'bg-amber-600' : 'bg-blue-700'
                  }`}
                  style={{ width: `${Math.min(100, occupancyPct)}%` }}
                />
              </div>
              <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                {formatNumber(usedSlots)} / {formatNumber(capacity)} slots ocupados
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">Publicidade Ativa</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {state.activeCampaigns.length}{' '}
                  {state.activeCampaigns.length === 1 ? 'campanha' : 'campanhas'}
                </span>
              </div>
              {state.activeCampaigns.length > 0 ? (
                <ul className="space-y-1 text-xs text-slate-600">
                  {state.activeCampaigns.slice(0, 3).map((c) => (
                    <li key={c.instanceId} className="flex items-center justify-between">
                      <span className="truncate pr-2">{c.name}</span>
                      <span className="font-mono tabular-nums text-slate-500 shrink-0">
                        {CHANNEL_LABELS[c.channel]}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">
                  Sem anúncios ativos. Lança campanhas em TV, Rádio ou Redes Sociais para escalar.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onNavigate('fornecedores')}
              className="flex items-center justify-between px-3 py-2.5 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <ShoppingCart className="w-3.5 h-3.5 text-slate-500" />
                Comprar
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('armazem')}
              className="flex items-center justify-between px-3 py-2.5 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-slate-500" />
                Armazém
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('publicidade')}
              className="flex items-center justify-between px-3 py-2.5 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Megaphone className="w-3.5 h-3.5 text-slate-500" />
                Anúncios
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('loja')}
              className="flex items-center justify-between px-3 py-2.5 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-slate-500" />
                Loja Online
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Split: Recent Orders + Customer Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">Encomendas Recentes</h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              Total: {formatNumber(state.stats.totalOrders)}
            </span>
          </div>

          {state.recentOrders.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-500">
              Assim que os clientes comprarem na tua loja online, as encomendas aparecerão aqui em
              tempo real.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500">
                    <th className="py-2.5 px-6 font-medium">Cliente</th>
                    <th className="py-2.5 px-3 font-medium">Produto</th>
                    <th className="py-2.5 px-3 font-medium">Origem</th>
                    <th className="py-2.5 px-6 font-medium text-right">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.recentOrders.slice(0, 7).map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-6">
                        <span className="font-medium text-slate-900">{ord.customerName}</span>
                        <span className="text-slate-500 block font-mono tabular-nums">
                          {ord.city} · {getCalendarDate(ord.day).shortDateLabel}
                          {ord.timeLabel ? ` às ${ord.timeLabel}` : ''}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {ord.quantity}x {ord.productName}
                        {ord.delayed && (
                          <span className="text-amber-700 font-medium block">Envio atrasado</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">{ord.channelSource}</td>
                      <td className="py-2.5 px-6 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(ord.totalPrice, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">Avaliações de Clientes</h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              Média {state.customerRating.toFixed(1)}/5.0
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {state.reviews.slice(0, 4).map((rev) => (
              <div key={rev.id} className="px-6 py-3.5 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-900">
                    {rev.customerName} · {rev.city}
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-mono tabular-nums font-semibold text-amber-600">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    {rev.rating}.0
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">"{rev.comment}"</p>
                <p className="text-[11px] text-slate-400">
                  {rev.productName} · {getCalendarDate(rev.day).shortDateLabel}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
