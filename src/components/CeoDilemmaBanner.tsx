import { Briefcase } from 'lucide-react';
import { CeoDilemmaDef, CeoDilemmaOption } from '../types/game';
import { formatCurrency } from '../utils/format';

interface CeoDilemmaBannerProps {
  dilemma: CeoDilemmaDef;
  cash: number;
  onResolve: (option: CeoDilemmaOption) => void;
}

export function CeoDilemmaBanner({ dilemma, cash, onResolve }: CeoDilemmaBannerProps) {
  return (
    <div className="bg-white border border-blue-200 rounded-xl p-6 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
          <Briefcase className="w-4 h-4" />
        </div>
        <div>
          <span className="text-xs font-medium text-blue-700">
            Decisão de CEO · {dilemma.category}
          </span>
          <h3 className="text-base font-semibold text-slate-900 mt-0.5">{dilemma.title}</h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed max-w-3xl">
            {dilemma.description}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
        {dilemma.options.map((opt) => {
          const requiresCash = opt.cashDelta < 0;
          const canAfford = !requiresCash || cash >= Math.abs(opt.cashDelta);

          return (
            <button
              key={opt.id}
              type="button"
              disabled={!canAfford}
              onClick={() => onResolve(opt)}
              className={`text-left p-4 rounded-xl border transition-colors flex flex-col justify-between gap-2.5 ${
                canAfford
                  ? 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-blue-600 cursor-pointer'
                  : 'border-slate-200 bg-slate-50 opacity-55 cursor-not-allowed'
              }`}
            >
              <div>
                <div className="text-xs font-semibold text-slate-900">{opt.label}</div>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{opt.detail}</p>
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500 pt-2 border-t border-slate-200/70">
                {opt.cashDelta !== 0
                  ? `${opt.cashDelta > 0 ? '+' : ''}${formatCurrency(opt.cashDelta)}`
                  : '0€'}
                {opt.brandDelta !== 0
                  ? ` · ${opt.brandDelta > 0 ? '+' : ''}${opt.brandDelta} marca`
                  : ''}
                {opt.ratingDelta !== 0
                  ? ` · ${opt.ratingDelta > 0 ? '+' : ''}${opt.ratingDelta.toFixed(2)}★`
                  : ''}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
