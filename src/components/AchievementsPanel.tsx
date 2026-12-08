import { Award, CheckCircle2 } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/gameData';
import { getAchievementCurrentValue, getNextLevelXpInfo } from '../engine/simulation';
import { GameState } from '../types/game';
import { formatCurrency, formatNumber } from '../utils/format';

interface AchievementsPanelProps {
  state: GameState;
}

export function AchievementsPanel({ state }: AchievementsPanelProps) {
  const xpInfo = getNextLevelXpInfo(state.xp, state.companyLevel);
  const completedCount = state.unlockedAchievements.length;

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Progressão da Empresa · {completedCount} de {ACHIEVEMENTS.length} conquistas concluídas
          </p>
          <h2 className="text-2xl font-semibold text-slate-900 mt-1">
            Nível {state.companyLevel} — Marcos & Conquistas
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-xl">
            Cada objetivo concluído deposita automaticamente um prémio em dinheiro na tua conta e
            atribui experiência (XP) para desbloquear produtos premium e campanhas de televisão.
          </p>
        </div>

        <div className="min-w-[240px] space-y-2">
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-medium text-slate-700">Experiência (XP)</span>
            <span className="font-mono tabular-nums text-slate-600">
              {xpInfo.isMax
                ? `${formatNumber(state.xp)} XP (Máx.)`
                : `${formatNumber(xpInfo.current)} / ${formatNumber(xpInfo.next)} XP`}
            </span>
          </div>
          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-700 transition-all duration-300"
              style={{ width: `${Math.round(xpInfo.progress * 100)}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500">
            {xpInfo.isMax
              ? 'Todos os níveis de catálogo desbloqueados.'
              : `Próximo nível desbloqueia novos produtos e campanhas.`}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {ACHIEVEMENTS.map((ach) => {
          const unlocked = state.unlockedAchievements.includes(ach.id);
          const current = getAchievementCurrentValue(state, ach);
          const pct = Math.min(100, Math.round((current / ach.targetValue) * 100));

          return (
            <div
              key={ach.id}
              className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                unlocked ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {unlocked ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <Award className="w-5 h-5 text-slate-400 shrink-0" />
                    )}
                    <h3 className="text-sm font-semibold text-slate-900">{ach.title}</h3>
                  </div>
                  <span
                    className={`text-xs font-mono tabular-nums shrink-0 ${
                      unlocked ? 'text-emerald-700 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    {unlocked ? 'Concluído' : `${pct}%`}
                  </span>
                </div>

                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{ach.description}</p>
              </div>

              <div className="space-y-2">
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      unlocked ? 'bg-emerald-600' : 'bg-blue-700'
                    }`}
                    style={{ width: `${unlocked ? 100 : pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono tabular-nums">
                    {formatNumber(Math.min(current, ach.targetValue))} /{' '}
                    {formatNumber(ach.targetValue)} {ach.unit}
                  </span>
                  <span className="font-mono tabular-nums font-medium text-slate-700">
                    +{formatCurrency(ach.rewardCash)} · +{ach.rewardXp} XP
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
