import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  CalendarDays,
  Check,
  Landmark,
  LifeBuoy,
  ListOrdered,
  Lock,
  Receipt,
  TrendingUp,
  Users,
} from 'lucide-react';
import { INVESTOR_ROUNDS, LOAN_OFFERS, STAFF_ROLES } from '../data/gameData';
import {
  calculateCompanyValuation,
  getCashDiagnosis,
  getDailyFixedCosts,
  getEmergencyRescuePackage,
  getEmpire,
  getEmpireBonuses,
  getMonthlyPayroll,
} from '../engine/simulation';
import {
  CashTransaction,
  GameState,
  InvestorRoundDef,
  LoanOfferDef,
  NavSection,
  StaffRoleDef,
} from '../types/game';
import {
  PAYROLL_DAY_OF_MONTH,
  formatCurrency,
  formatNumber,
  getCalendarDate,
} from '../utils/format';

interface ManagementPanelProps {
  state: GameState;
  onUpgradeStaff: (roleId: StaffRoleDef['id'], cost: number) => void;
  onTakeLoan: (offer: LoanOfferDef) => void;
  onRepayLoan: (loanId: string) => void;
  onRaiseInvestment: (round: InvestorRoundDef, cashOffer: number) => void;
  onActivateEmergencyRescue: () => void;
  onNavigate: (section: NavSection) => void;
}

const TX_CATEGORY_LABELS: Record<CashTransaction['category'], string> = {
  vendas: 'Vendas',
  custos_fixos: 'Custos Fixos',
  stock: 'Stock',
  publicidade: 'Publicidade',
  upgrades: 'Upgrades',
  impostos: 'Impostos',
  financiamento: 'Financiamento',
  outros: 'Outros',
};

export function ManagementPanel({
  state,
  onUpgradeStaff,
  onTakeLoan,
  onRepayLoan,
  onRaiseInvestment,
  onActivateEmergencyRescue,
  onNavigate,
}: ManagementPanelProps) {
  const [ledgerFilter, setLedgerFilter] = useState<
    'todos' | 'entradas' | 'saidas' | 'custos_fixos' | 'impostos'
  >('todos');

  const fixedCosts = getDailyFixedCosts(state);
  const payroll = getMonthlyPayroll(state);
  const calendar = getCalendarDate(state.day);
  const nextPayrollCal = getCalendarDate(calendar.nextPayrollSimDay);
  const monthEndCal = getCalendarDate(calendar.monthEndSimDay);
  const diagnosis = getCashDiagnosis(state);
  const rescuePkg = state.cash < 0 ? getEmergencyRescuePackage(state) : null;
  const empire = getEmpire(state);
  const stockPortfolioValue = (empire.ipo?.marketStocks ?? []).reduce(
    (s, st) => s + st.sharesOwned * st.price,
    0
  );
  const ledger = state.cashLedger ?? [];
  const filteredLedger = ledger.filter((tx) => {
    if (ledgerFilter === 'entradas') return tx.amount > 0;
    if (ledgerFilter === 'saidas') return tx.amount < 0;
    if (ledgerFilter === 'custos_fixos') return tx.category === 'custos_fixos';
    if (ledgerFilter === 'impostos') return tx.category === 'impostos';
    return true;
  });
  const valuation = calculateCompanyValuation(state);
  const founderEquity = state.founderEquityPercent ?? 100;
  const investorEquity = 100 - founderEquity;
  const empireBonuses = getEmpireBonuses(state);
  const taxRatePct = Math.round(empireBonuses.effectiveTaxRate * 100);
  const monthTaxEstimate = Math.round(
    Math.max(0, state.monthProfitAccumulator ?? 0) * empireBonuses.effectiveTaxRate
  );
  const daysToTaxClose = calendar.daysUntilMonthEnd;
  const accruedPayroll = state.accruedPayroll ?? 0;
  const payrollHistory = state.payrollHistory ?? [];

  const last30 = state.financialHistory.slice(-30);
  const sumRevenue30 = last30.reduce((s, r) => s + r.revenue, 0);
  const sumCogs30 = last30.reduce((s, r) => s + r.cogs, 0);
  const sumOpex30 = last30.reduce((s, r) => s + r.operatingExpenses, 0);
  const sumProfit30 = last30.reduce((s, r) => s + r.netProfit, 0);
  const sumOrders30 = last30.reduce((s, r) => s + r.orders, 0);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">
          Equipa, Finanças, Impostos & Investidores
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Consulta o extrato detalhado de movimentos de caixa, gere a equipa, fecha rondas de
          investimento e controla o apuramento fiscal mensal
        </p>
      </div>

      {/* Emergency Rescue & Restructuring Plan when in negative cash */}
      {rescuePkg && (
        <section className="bg-rose-50/90 border border-rose-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-base font-semibold text-rose-950">
                <LifeBuoy className="w-5 h-5 text-rose-700 shrink-0" />
                Plano de Resgate & Reestruturação Bancária
              </div>
              <p className="text-xs text-rose-900 leading-relaxed max-w-2xl">
                A tua conta está em saldo negativo ({formatCurrency(state.cash, 2)}), impedindo a
                reposição de stock. Com base na avaliação da empresa ({formatCurrency(valuation)}),
                o banco aprova uma linha de emergência imediata para liquidar o descoberto e voltar
                a comprar mercadoria.
              </p>
            </div>
          </div>

          <ul className="space-y-1 text-xs text-rose-900/90 list-disc pl-5">
            {diagnosis.reasons.map((reason, idx) => (
              <li key={idx} className="leading-relaxed">
                {reason}
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white border border-rose-200/80 rounded-lg p-3.5">
              <span className="text-[11px] text-slate-500 block">Capital Injetado</span>
              <span className="text-base font-mono tabular-nums font-semibold text-slate-900">
                +{formatCurrency(rescuePkg.principal)}
              </span>
            </div>
            <div className="bg-white border border-rose-200/80 rounded-lg p-3.5">
              <span className="text-[11px] text-slate-500 block">Saldo Imediato Após Resgate</span>
              <span className="text-base font-mono tabular-nums font-semibold text-emerald-700">
                +{formatCurrency(rescuePkg.resultingCash, 2)}
              </span>
            </div>
            <div className="bg-white border border-rose-200/80 rounded-lg p-3.5">
              <span className="text-[11px] text-slate-500 block">
                Prestação ({rescuePkg.durationDays} dias · {Math.round(rescuePkg.interestRate * 100)}%)
              </span>
              <span className="text-base font-mono tabular-nums font-semibold text-slate-900">
                {formatCurrency(rescuePkg.dailyPayment, 2)}/dia
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onActivateEmergencyRescue}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-rose-700 text-white hover:bg-rose-800 transition-colors cursor-pointer"
            >
              <LifeBuoy className="w-4 h-4" />
              Ativar Linha de Resgate (+{formatCurrency(rescuePkg.principal)})
            </button>

            {stockPortfolioValue > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('imperio')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg bg-white border border-rose-300 text-rose-900 hover:bg-rose-100/70 transition-colors cursor-pointer"
              >
                Vender Ações em Bolsa ({formatCurrency(stockPortfolioValue)})
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            <span className="text-[11px] text-rose-800">
              Podes amortizar o crédito antecipadamente assim que o stock volte a gerar vendas.
            </span>
          </div>
        </section>
      )}

      {/* Live Cash Flow Diagnosis when cash is low (but positive) */}
      {state.cash >= 0 && state.cash < 250 && (
        <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            Diagnóstico de Tesouraria (Saldo atual:{' '}
            <span className="font-mono tabular-nums">{formatCurrency(state.cash, 2)}</span>)
          </div>
          <ul className="space-y-1 text-xs text-amber-900 list-disc pl-5">
            {diagnosis.reasons.map((reason, idx) => (
              <li key={idx} className="leading-relaxed">
                {reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Cash Flow Statement / Extrato de Movimentos */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <ListOrdered className="w-4 h-4 text-slate-500" />
              Extrato de Movimentos (Fluxo de Caixa)
            </h3>
            <p className="text-xs text-slate-500">
              Registo exato de todas as entradas e saídas da tua conta bancária
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(
              [
                ['todos', 'Todos'],
                ['saidas', 'Saídas (-)'],
                ['entradas', 'Entradas (+)'],
                ['custos_fixos', 'Custos Fixos'],
                ['impostos', 'Impostos'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setLedgerFilter(id)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  ledgerFilter === id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredLedger.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-slate-500">
            Nenhum movimento registado para este filtro ainda. Avança o simulador para ver cada
            débito e crédito discriminado.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-xs text-left">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 px-6 font-medium">Data</th>
                  <th className="py-2.5 px-3 font-medium">Tipo</th>
                  <th className="py-2.5 px-3 font-medium">Descrição</th>
                  <th className="py-2.5 px-3 font-medium text-right">Valor</th>
                  <th className="py-2.5 px-6 font-medium text-right">Saldo Após</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLedger.slice(0, 40).map((tx) => {
                  const txCal = getCalendarDate(tx.day);
                  return (
                  <tr key={tx.id} className="hover:bg-slate-50/70">
                    <td
                      className="py-2.5 px-6 font-mono tabular-nums text-slate-500 whitespace-nowrap"
                      title={txCal.fullDateLabel}
                    >
                      {txCal.shortDateLabel} {txCal.year}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                      {TX_CATEGORY_LABELS[tx.category]}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-900">{tx.label}</div>
                      <div className="text-[11px] text-slate-500">{tx.detail}</div>
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        tx.amount >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {tx.amount >= 0 ? '+' : ''}
                      {formatCurrency(tx.amount, 2)}
                    </td>
                    <td
                      className={`py-2.5 px-6 text-right font-mono tabular-nums whitespace-nowrap ${
                        tx.balanceAfter < 0 ? 'text-rose-700 font-semibold' : 'text-slate-700'
                      }`}
                    >
                      {formatCurrency(tx.balanceAfter, 2)}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Valuation & Ownership Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Valorização (Valuation)</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">
            {formatCurrency(valuation)}
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Baseada em vendas, lucros, marca e ativos
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">A Tua Participação (Equity)</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {founderEquity}%
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Investidores: {investorEquity}% · Valor pessoal:{' '}
            <span className="font-mono tabular-nums text-slate-700">
              {formatCurrency(Math.round(valuation * (founderEquity / 100)))}
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Imposto IRC Estimado ({calendar.monthName})</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {formatCurrency(monthTaxEstimate)}
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Taxa {taxRatePct}% s/ lucro{empireBonuses.hasCfo ? ' (CFO)' : ''} ·{' '}
            {daysToTaxClose === 0
              ? `Fecha hoje (${monthEndCal.shortDateLabel})`
              : `Fecha em ${monthEndCal.shortDateLabel} (${daysToTaxClose} ${
                  daysToTaxClose === 1 ? 'dia' : 'dias'
                })`}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Impostos Pagos (Total)</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {formatCurrency(state.stats.totalTaxesPaid ?? 0)}
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            {(state.taxHistory ?? []).length} fechos contabilísticos registados
          </p>
        </div>
      </div>

      {/* Monthly Payroll Sheet (Calendário Real — Dia 28) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-blue-700" />
              Folha de Pagamentos Mensal (Dia {PAYROLL_DAY_OF_MONTH} de cada mês)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Os salários acumulam diariamente conforme o calendário real e são debitados automaticamente no dia {PAYROLL_DAY_OF_MONTH}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
            Próximo pagamento: {nextPayrollCal.compactDateLabel} {nextPayrollCal.year}
            {calendar.daysUntilPayroll === 0
              ? ' (Hoje)'
              : ` · ${calendar.daysUntilPayroll} ${
                  calendar.daysUntilPayroll === 1 ? 'dia' : 'dias'
                }`}
          </span>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-50 border border-slate-200/70 rounded-lg p-4">
              <span className="text-xs text-slate-500 block">Folha Mensal Atual</span>
              <span className="text-xl font-bold font-mono tabular-nums text-slate-900 block mt-1">
                {formatCurrency(payroll.totalMonthly)}
                <span className="text-xs font-sans font-normal text-slate-500"> / mês</span>
              </span>
              <span className="text-[11px] text-slate-500 mt-1 block">
                {payroll.staffCount}{' '}
                {payroll.staffCount === 1 ? 'colaborador ativo' : 'colaboradores ativos'}
              </span>
            </div>

            <div className="bg-slate-50 border border-slate-200/70 rounded-lg p-4">
              <span className="text-xs text-slate-500 block">Acumulado a Pagar (Mês Atual)</span>
              <span className="text-xl font-bold font-mono tabular-nums text-blue-700 block mt-1">
                {formatCurrency(accruedPayroll, 2)}
              </span>
              <span className="text-[11px] text-slate-500 mt-1 block font-mono tabular-nums">
                +{formatCurrency(fixedCosts.dailyPayrollAccrual, 2)}/dia até {nextPayrollCal.shortDateLabel}
              </span>
            </div>

            <div className="bg-slate-50 border border-slate-200/70 rounded-lg p-4">
              <span className="text-xs text-slate-500 block">Total Pago em Salários</span>
              <span className="text-xl font-bold font-mono tabular-nums text-slate-900 block mt-1">
                {formatCurrency(
                  payrollHistory.reduce((s, p) => s + p.totalPaid, 0),
                  2
                )}
              </span>
              <span className="text-[11px] text-slate-500 mt-1 block">
                {payrollHistory.length}{' '}
                {payrollHistory.length === 1 ? 'folha processada' : 'folhas processadas'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
            <div>
              <h4 className="text-xs font-semibold text-slate-700 mb-2.5">
                Mapa de Salários por Departamento
              </h4>
              {payroll.breakdown.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Ainda não contrataste equipa. Contrata abaixo para acelerar a expedição, marketing,
                  compras e apoio ao cliente.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {payroll.breakdown.map((item) => (
                    <div key={item.roleId} className="py-2 flex items-center justify-between gap-2">
                      <span className="text-slate-700">
                        {item.roleName}{' '}
                        <span className="text-slate-400 font-mono">Nv.{item.level}</span>
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(item.amount)}/mês
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-700 mb-2.5">
                Histórico de Folhas Processadas
              </h4>
              {payrollHistory.length === 0 ? (
                <p className="text-xs text-slate-500">
                  A primeira folha de pagamentos será processada automaticamente no dia{' '}
                  {PAYROLL_DAY_OF_MONTH} de {nextPayrollCal.monthName} (assim que tiveres equipa).
                </p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs max-h-40 overflow-y-auto">
                  {payrollHistory.slice(0, 6).map((rec) => (
                    <div key={rec.id} className="py-2 flex items-center justify-between gap-2">
                      <span className="text-slate-700">
                        <strong className="font-medium text-slate-900">{rec.monthLabel}</strong> ·{' '}
                        {rec.dateLabel} ({rec.staffCount} colab.)
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-rose-700">
                        -{formatCurrency(rec.totalPaid, 2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Staff Hiring Grid */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-500" />
              Equipa & Departamentos
            </h3>
            <p className="text-xs text-slate-500">
              Cada contratação melhora permanentemente a eficiência da operação (pago dia {PAYROLL_DAY_OF_MONTH})
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            Folha mensal: {formatCurrency(payroll.totalMonthly)}/mês
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {STAFF_ROLES.map((role) => {
            const currentLevel = state.staffLevels[role.id];
            const isMax = currentLevel >= role.maxLevel;
            const nextHireCost = Math.round(role.hireCostBase * Math.pow(1.75, currentLevel));
            const canHire = !isMax && state.cash >= nextHireCost;

            return (
              <div
                key={role.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs text-slate-500">{role.roleTitle}</span>
                      <h4 className="text-base font-semibold text-slate-900">{role.name}</h4>
                    </div>
                    <span className="text-xs font-mono tabular-nums font-semibold text-slate-700">
                      Nível {currentLevel} / {role.maxLevel}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{role.description}</p>

                  <div className="grid grid-cols-5 gap-1.5 mt-4">
                    {Array.from({ length: role.maxLevel }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-1.5 rounded-full ${
                          idx < currentLevel ? 'bg-blue-700' : 'bg-slate-100'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="text-xs">
                    <span className="text-blue-700 font-medium block">
                      {role.effectPerLevelLabel}
                    </span>
                    <span className="text-slate-500 font-mono tabular-nums">
                      +{formatCurrency(role.dailySalaryPerLevel * 30)}/mês salário
                    </span>
                  </div>

                  {isMax ? (
                    <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap">
                      Nível Máximo
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canHire}
                      onClick={() => onUpgradeStaff(role.id, nextHireCost)}
                      className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        canHire
                          ? 'bg-slate-900 text-white hover:bg-slate-800'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {currentLevel === 0 ? 'Contratar' : 'Evoluir'} ·{' '}
                      {formatCurrency(nextHireCost)}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Investors & Equity Rounds */}
      <section className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-slate-500" />
            Investidores & Capital de Risco (Seed / Série A)
          </h3>
          <p className="text-xs text-slate-500">
            Recebe grandes injeções de capital sem pagar juros bancários, cedendo uma parte do
            capital social da empresa
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {INVESTOR_ROUNDS.map((round) => {
            const done = (state.completedInvestorRounds ?? []).some(
              (r) => r.roundId === round.id
            );
            const lockedLevel = state.companyLevel < round.minCompanyLevel;
            const lowVal = valuation < round.minValuation;
            const cashOffer = Math.max(
              round.minCashOffer,
              Math.round(valuation * round.cashMultiplierOfValuation)
            );
            const canRaise = !done && !lockedLevel && !lowVal && founderEquity - round.equityPercent >= 50;

            return (
              <div
                key={round.id}
                className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                  done ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs text-slate-500">{round.investorName}</span>
                      <h4 className="text-base font-semibold text-slate-900">{round.name}</h4>
                    </div>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                        <Check className="w-4 h-4" />
                        Fechada
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {round.description}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span>Capital a receber</span>
                      <span className="font-mono tabular-nums font-semibold text-emerald-700">
                        +{formatCurrency(cashOffer)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Participação cedida</span>
                      <span className="font-mono tabular-nums font-medium text-slate-900">
                        {round.equityPercent}% equity
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Valuation mínima</span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {formatCurrency(round.minValuation)}
                      </span>
                    </div>
                  </div>
                </div>

                {!done && (
                  <div>
                    {lockedLevel ? (
                      <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        Requer Nível {round.minCompanyLevel}
                      </span>
                    ) : lowVal ? (
                      <span className="text-xs text-slate-500">
                        Aumenta a Valuation para {formatCurrency(round.minValuation)}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canRaise}
                        onClick={() => onRaiseInvestment(round, cashOffer)}
                        className="w-full py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        Fechar Ronda · +{formatCurrency(cashOffer)}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Financial P&L + Daily Fixed Cost Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-slate-500" />
                Demonstração de Resultados (Últimos {last30.length} dias)
              </h3>
              <p className="text-xs text-slate-500">
                Resumo contabilístico das vendas, mercadorias e operação
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {formatNumber(sumOrders30)} encomendas
            </span>
          </div>

          <div className="divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Faturação Líquida (Vendas - Devoluções)</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatCurrency(sumRevenue30, 2)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Custo das Mercadorias Vendidas (CMV)</span>
              <span className="font-mono tabular-nums text-slate-700">
                -{formatCurrency(sumCogs30, 2)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Margem Bruta Comercial</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {formatCurrency(sumRevenue30 - sumCogs30, 2)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">
                Custos Operacionais (Renda, Salários, Envios, Crédito)
              </span>
              <span className="font-mono tabular-nums text-slate-700">
                -{formatCurrency(sumOpex30, 2)}
              </span>
            </div>
            <div className="py-3 flex justify-between text-base font-semibold">
              <span className="text-slate-900">Resultado Líquido do Período</span>
              <span
                className={`font-mono tabular-nums ${
                  sumProfit30 >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {sumProfit30 >= 0 ? '+' : ''}
                {formatCurrency(sumProfit30, 2)}
              </span>
            </div>
          </div>

          {/* Monthly Tax Ledger */}
          {(state.taxHistory ?? []).length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-100">
              <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-2">
                <Receipt className="w-3.5 h-3.5 text-slate-400" />
                Últimos Fechos Fiscais (IRC {taxRatePct}%)
              </h4>
              <div className="space-y-1.5 text-xs">
                {state.taxHistory.slice(0, 4).map((t) => {
                  const taxCal = getCalendarDate(t.dayPaid);
                  return (
                    <div
                      key={t.dayPaid}
                      className="flex items-center justify-between text-slate-600"
                    >
                      <span>
                        {t.monthLabel ?? `Mês ${t.monthNumber}`} ({taxCal.shortDateLabel}) · Lucro
                        tributável: {formatCurrency(t.taxableProfit)}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900">
                        IRC {formatCurrency(t.taxPaid)}
                        {t.investorDividends > 0
                          ? ` · Div. ${formatCurrency(t.investorDividends)}`
                          : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900">Custos Fixos Diários</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Despesas debitadas automaticamente ao final de cada dia simulado
          </p>

          <div className="divide-y divide-slate-100 text-sm">
            <div className="py-2 flex justify-between">
              <span className="text-slate-600">Renda do Armazém</span>
              <span className="font-mono tabular-nums text-slate-900">
                {formatCurrency(fixedCosts.warehouseRent)}
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-600">Equipamentos Logísticos</span>
              <span className="font-mono tabular-nums text-slate-900">
                {formatCurrency(fixedCosts.warehouseUpgrades)}
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-600">Servidores da Loja Online</span>
              <span className="font-mono tabular-nums text-slate-900">
                {formatCurrency(fixedCosts.storeHosting)}
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-600">Transportadora & Frota</span>
              <span className="font-mono tabular-nums text-slate-900">
                {formatCurrency(fixedCosts.carrierFixed)}
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-600">Operação Internacional</span>
              <span className="font-mono tabular-nums text-slate-900">
                {formatCurrency(fixedCosts.marketsCompliance)}
              </span>
            </div>
            {fixedCosts.empireUpkeep > 0 && (
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Império (Lojas, Fábrica, App, Sede)</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatCurrency(fixedCosts.empireUpkeep)}
                </span>
              </div>
            )}
            <div className="py-2 flex justify-between">
              <span className="text-slate-600">Salários da Equipa (Dia {PAYROLL_DAY_OF_MONTH})</span>
              <span className="font-mono tabular-nums text-slate-500">
                {fixedCosts.monthlyPayroll > 0
                  ? `${formatCurrency(fixedCosts.monthlyPayroll)}/mês`
                  : '0 €'}
              </span>
            </div>
            {fixedCosts.overtimeCost > 0 && (
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Horas Extra / Energia (Horário)</span>
                <span className="font-mono tabular-nums text-rose-700">
                  {formatCurrency(fixedCosts.overtimeCost, 2)}
                </span>
              </div>
            )}
            <div className="py-2 flex justify-between">
              <span className="text-slate-600">Prestações Bancárias</span>
              <span className="font-mono tabular-nums text-slate-900">
                {formatCurrency(fixedCosts.loanPayments, 2)}
              </span>
            </div>
            <div className="py-3 flex justify-between font-semibold text-slate-900">
              <span>Total Fixo / Dia</span>
              <span className="font-mono tabular-nums">{formatCurrency(fixedCosts.total, 2)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Bank & Financing */}
      <section className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Landmark className="w-4 h-4 text-slate-500" />
            Banco & Financiamento Empresarial
          </h3>
          <p className="text-xs text-slate-500">
            Solicita capital sem ceder participação na empresa (máximo 3 créditos em simultâneo)
          </p>
        </div>

        {state.loans.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {state.loans.map((loan) => (
              <div
                key={loan.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">{loan.name}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Prestação diária: {formatCurrency(loan.dailyPayment, 2)} · {loan.daysLeft} dias
                    restantes
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="text-xs text-slate-500 block">Saldo devedor</span>
                    <span className="text-sm font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(loan.remainingBalance, 2)}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={state.cash < loan.remainingBalance}
                    onClick={() => onRepayLoan(loan.id)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      state.cash >= loan.remainingBalance
                        ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    Amortizar Agora
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {LOAN_OFFERS.map((offer) => {
            const locked = state.companyLevel < offer.minCompanyLevel;
            const maxReached = state.loans.length >= 3;
            const totalPayback = Math.round(offer.principal * (1 + offer.interestRate));
            const dailyInstallment = Math.round((totalPayback / offer.durationDays) * 100) / 100;

            return (
              <div
                key={offer.id}
                className={`bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 ${
                  locked ? 'opacity-70' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-base font-semibold text-slate-900">{offer.name}</h4>
                    {locked && <Lock className="w-4 h-4 text-slate-400" />}
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {offer.description}
                  </p>
                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span>Capital recebido</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(offer.principal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total a reembolsar ({Math.round(offer.interestRate * 100)}%)</span>
                      <span className="font-mono tabular-nums text-slate-700">
                        {formatCurrency(totalPayback)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Prestação ({offer.durationDays} dias)</span>
                      <span className="font-mono tabular-nums text-slate-700">
                        {formatCurrency(dailyInstallment, 2)}/dia
                      </span>
                    </div>
                  </div>
                </div>

                {locked ? (
                  <span className="text-xs text-slate-500">
                    Desbloqueado no Nível {offer.minCompanyLevel}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={maxReached}
                    onClick={() => onTakeLoan(offer)}
                    className={`w-full py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      !maxReached
                        ? 'bg-blue-700 text-white hover:bg-blue-800'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {maxReached ? 'Limite de 3 créditos atingido' : 'Contratar Financiamento'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
