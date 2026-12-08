import { Building2, Check, Crown, Star, Swords } from 'lucide-react';
import {
  calculateCompanyValuation,
  getPlayerMarketRanking,
  getPlayerMarketShare,
} from '../engine/simulation';
import { CeoDilemmaOption, CompetitorState, GameState } from '../types/game';
import { formatCurrency, formatNumber } from '../utils/format';
import { CeoDilemmaBanner } from './CeoDilemmaBanner';

interface MarketPanelProps {
  state: GameState;
  onAcquireCompetitor: (competitor: CompetitorState) => void;
  onResolveDilemma: (option: CeoDilemmaOption) => void;
}

export function MarketPanel({
  state,
  onAcquireCompetitor,
  onResolveDilemma,
}: MarketPanelProps) {
  const competitors = state.competitors ?? [];
  const marketShare = getPlayerMarketShare(state);
  const ranking = getPlayerMarketRanking(state);
  const valuation = calculateCompanyValuation(state);
  const acquiredCount = competitors.filter((c) => c.acquired).length;

  // Build unified national ranking (Player + Active Competitors)
  const leaderboard = [
    {
      id: 'player',
      name: state.storeConfig.name,
      strategy: 'A Tua Loja',
      dailyRevenue: marketShare.playerDailyRevenue,
      rating: state.customerRating,
      brandPower: Math.round(state.brandAwareness),
      isPlayer: true,
      activePromo: (state.coupons ?? []).some((c) => c.active),
    },
    ...competitors
      .filter((c) => !c.acquired)
      .map((c) => ({
        id: c.id,
        name: c.name,
        strategy: c.strategy,
        dailyRevenue: c.dailyRevenue,
        rating: c.rating,
        brandPower: c.brandPower,
        isPlayer: false,
        activePromo: c.activePromo,
      })),
  ].sort((a, b) => b.dailyRevenue - a.dailyRevenue);

  const playerRank = leaderboard.findIndex((row) => row.isPlayer) + 1;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">
          Mercado, Concorrentes & Decisões de CEO
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Compara a tua quota de mercado com as principais lojas rivais, adquire concorrentes para
          absorver a sua base de clientes e responde a dilemas estratégicos
        </p>
      </div>

      {/* Active CEO Dilemma if present */}
      {state.activeDilemma && (
        <CeoDilemmaBanner
          dilemma={state.activeDilemma}
          cash={state.cash}
          onResolve={onResolveDilemma}
        />
      )}

      {/* Market Position KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Ranking Nacional</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            #{playerRank}{' '}
            <span className="text-sm font-sans font-normal text-slate-500">
              de {leaderboard.length}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Impacto nas vendas: <span className="font-medium text-slate-700">{ranking.effectLabel}</span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Quota de Mercado</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">
            {marketShare.sharePercent.toFixed(1)}%
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Média: {formatCurrency(marketShare.playerDailyRevenue)}/dia
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Valorização da Empresa</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {formatCurrency(valuation)}
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Participação fundador: {state.founderEquityPercent ?? 100}%
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Aquisições Concluídas</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {acquiredCount} / {competitors.length}
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Cada compra absorve subscritores e tráfego
          </p>
        </div>
      </div>

      {/* National E-Commerce Leaderboard */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-500" />
              Ranking de Lojas Online
            </h3>
            <p className="text-xs text-slate-500">
              Volume médio diário de vendas e quota estimada no setor
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            Mercado total: {formatCurrency(marketShare.totalMarketDailyRevenue)}/dia
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500">
                <th className="py-3 px-6 font-medium">Pos.</th>
                <th className="py-3 px-4 font-medium">Empresa</th>
                <th className="py-3 px-4 font-medium">Posicionamento</th>
                <th className="py-3 px-4 font-medium text-right">Vendas / Dia</th>
                <th className="py-3 px-4 font-medium text-right">Quota</th>
                <th className="py-3 px-6 font-medium text-right">Avaliação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leaderboard.map((row, idx) => {
                const share =
                  Math.round((row.dailyRevenue / marketShare.totalMarketDailyRevenue) * 1000) / 10;
                return (
                  <tr
                    key={row.id}
                    className={row.isPlayer ? 'bg-blue-50/50 font-medium' : 'hover:bg-slate-50/70'}
                  >
                    <td className="py-3.5 px-6 font-mono tabular-nums text-slate-500">
                      #{idx + 1}
                    </td>
                    <td className="py-3.5 px-4 text-slate-900">
                      <span className="font-semibold">{row.name}</span>
                      {row.activePromo && (
                        <span className="text-xs text-amber-700 font-normal block">
                          Em campanha de descontos
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{row.strategy}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {formatCurrency(row.dailyRevenue)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-blue-700 font-semibold">
                      {share.toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono tabular-nums text-slate-700">
                      <span className="inline-flex items-center gap-1 justify-end">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        {row.rating.toFixed(1)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* M&A: Competitor Acquisitions */}
      <section className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Swords className="w-4 h-4 text-slate-500" />
            Concorrentes & Aquisições (M&A)
          </h3>
          <p className="text-xs text-slate-500">
            Compra lojas rivais para eliminar concorrência, herdar os seus subscritores de email e
            somar tráfego orgânico permanente
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {competitors.map((comp) => {
            const canBuy = !comp.acquired && state.cash >= comp.acquisitionPrice;

            return (
              <div
                key={comp.id}
                className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                  comp.acquired ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs text-slate-500">
                        {comp.strategy} · Força de marca {comp.brandPower}/100
                      </span>
                      <h4 className="text-base font-semibold text-slate-900">{comp.name}</h4>
                    </div>
                    {comp.acquired && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap">
                        <Check className="w-4 h-4" />
                        Adquirida
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{comp.description}</p>

                  <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-500 block">Vendas/dia</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(comp.dailyRevenue)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Bónus Tráfego</span>
                      <span className="font-mono tabular-nums font-semibold text-blue-700">
                        +{formatNumber(comp.organicVisitsBonus)}/dia
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-500 block">Subscritores</span>
                      <span className="font-mono tabular-nums font-semibold text-emerald-700">
                        +{formatNumber(comp.subscribersBonus)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-slate-500 block">Preço de Aquisição</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 text-sm">
                      {formatCurrency(comp.acquisitionPrice)}
                    </span>
                  </div>

                  {comp.acquired ? (
                    <span className="text-xs text-slate-500">
                      Integrada no Dia {comp.acquiredDay ?? '-'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onAcquireCompetitor(comp)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        canBuy
                          ? 'bg-slate-900 text-white hover:bg-slate-800'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      {canBuy ? 'Adquirir Empresa' : 'Saldo insuficiente'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Past CEO Decisions Log */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Histórico de Decisões de CEO
            </h3>
            <p className="text-xs text-slate-500">
              Dilemas estratégicos resolvidos ao longo do crescimento da empresa
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {(state.dilemmaHistory ?? []).length} decisões
          </span>
        </div>

        {(state.dilemmaHistory ?? []).length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-slate-500">
            Novos dilemas de gestão surgem automaticamente conforme os dias avançam.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {state.dilemmaHistory.slice(0, 8).map((rec, idx) => (
              <div key={`${rec.day}_${idx}`} className="px-6 py-3.5 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{rec.title}</span>
                  <span className="font-mono tabular-nums text-slate-500">Dia {rec.day}</span>
                </div>
                <p className="text-xs text-blue-700 font-medium">Escolha: {rec.chosenLabel}</p>
                <p className="text-xs text-slate-600">{rec.outcomeText}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
