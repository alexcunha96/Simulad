import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FastForward,
  Pause,
  Play,
  SkipForward,
  X,
} from 'lucide-react';
import {
  getDailyFixedCosts,
  getEmpire,
  getEmpireBonuses,
  getMonthlyPayroll,
  getWorkSchedule,
  getWorkScheduleImpact,
  isShiftOpen,
} from '../engine/simulation';
import { GameState, SimulationSpeed, WorkSchedule } from '../types/game';
import {
  CALENDAR_START_YEAR,
  CALENDAR_WEEKDAY_HEADERS,
  PAYROLL_DAY_OF_MONTH,
  formatClockTime,
  formatCurrency,
  formatHour,
  getCalendarDate,
  getMonthCalendarGrid,
} from '../utils/format';

interface ClockScheduleControlProps {
  state: GameState;
  speed: SimulationSpeed;
  isOpenPopover: boolean;
  onTogglePopover: (open: boolean) => void;
  onSetSpeed: (speed: SimulationSpeed) => void;
  onUpdateSchedule: (next: WorkSchedule) => void;
  onAdvanceDay: () => void;
}

const SCHEDULE_PRESETS: { label: string; openHour: number; closeHour: number; note: string }[] = [
  { label: 'Part-Time', openHour: 10, closeHour: 16, note: '6h · Menor ritmo' },
  { label: 'Comercial', openHour: 9, closeHour: 18, note: '9h · Equilibrado' },
  { label: 'Alargado', openHour: 8, closeHour: 20, note: '12h · +Expedição' },
  { label: 'Intensivo', openHour: 7, closeHour: 22, note: '15h · Máx. volume' },
];

const OPEN_HOUR_OPTIONS = Array.from({ length: 11 }, (_, i) => 6 + i); // 06:00 .. 16:00
const CLOSE_HOUR_OPTIONS = Array.from({ length: 14 }, (_, i) => 10 + i); // 10:00 .. 23:00

export function ClockScheduleControl({
  state,
  speed,
  isOpenPopover,
  onTogglePopover,
  onSetSpeed,
  onUpdateSchedule,
  onAdvanceDay,
}: ClockScheduleControlProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const schedule = getWorkSchedule(state);
  const shiftOpen = isShiftOpen(state);
  const currentMinute = state.currentMinuteOfDay ?? schedule.openHour * 60;
  const openMinute = schedule.openHour * 60;
  const closeMinute = schedule.closeHour * 60;
  const shiftDurationMin = Math.max(60, closeMinute - openMinute);
  const elapsedMin = Math.max(0, Math.min(shiftDurationMin, currentMinute - openMinute));
  const progressPct = Math.round((elapsedMin / shiftDurationMin) * 100);
  const remainingMin = Math.max(0, closeMinute - currentMinute);
  const remH = Math.floor(remainingMin / 60);
  const remM = remainingMin % 60;

  const calendar = getCalendarDate(state.day);
  const nextDayCal = getCalendarDate(state.day + 1);
  const nextPayrollCal = getCalendarDate(calendar.nextPayrollSimDay);
  const monthEndCal = getCalendarDate(calendar.monthEndSimDay);

  const fixedCosts = getDailyFixedCosts(state);
  const payroll = getMonthlyPayroll(state);
  const impact = getWorkScheduleImpact(schedule, fixedCosts.dailyPayrollAccrual);

  const [popoverTab, setPopoverTab] = useState<'calendario' | 'horario'>('calendario');
  const [viewYear, setViewYear] = useState(calendar.year);
  const [viewMonth, setViewMonth] = useState(calendar.monthIndex);
  const [selectedSimDay, setSelectedSimDay] = useState<number>(state.day);

  const [draftOpen, setDraftOpen] = useState(schedule.openHour);
  const [draftClose, setDraftClose] = useState(schedule.closeHour);

  useEffect(() => {
    setDraftOpen(schedule.openHour);
    setDraftClose(schedule.closeHour);
  }, [schedule.openHour, schedule.closeHour]);

  useEffect(() => {
    if (isOpenPopover) {
      setViewYear(calendar.year);
      setViewMonth(calendar.monthIndex);
      setSelectedSimDay(state.day);
    }
  }, [isOpenPopover, calendar.year, calendar.monthIndex, state.day]);

  useEffect(() => {
    if (!isOpenPopover) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onTogglePopover(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onTogglePopover(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpenPopover, onTogglePopover]);

  const monthGrid = useMemo(
    () => getMonthCalendarGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const shipmentCountByDay = useMemo(() => {
    const map = new Map<number, number>();
    for (const s of state.shipments) {
      map.set(s.arrivalDay, (map.get(s.arrivalDay) ?? 0) + 1);
    }
    return map;
  }, [state.shipments]);

  const emp = getEmpire(state);
  const empBonuses = getEmpireBonuses(state);
  const b2bDeadlinesByDay = useMemo(() => {
    const map = new Map<number, number>();
    for (const c of emp.b2bContracts) {
      if (c.status === 'ativo') {
        map.set(c.deadlineDay, (map.get(c.deadlineDay) ?? 0) + 1);
      }
    }
    return map;
  }, [emp.b2bContracts]);

  const campaignDaysSet = useMemo(() => {
    const set = new Set<number>();
    for (const c of state.activeCampaigns) {
      for (let d = Math.max(state.day, c.startDay); d <= c.endDay; d++) {
        set.add(d);
      }
    }
    return set;
  }, [state.activeCampaigns, state.day]);

  const canGoPrevMonth =
    viewYear > CALENDAR_START_YEAR || (viewYear === CALENDAR_START_YEAR && viewMonth > 0);

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    setViewYear(calendar.year);
    setViewMonth(calendar.monthIndex);
    setSelectedSimDay(state.day);
  };

  const selectedCal = getCalendarDate(selectedSimDay);
  const selectedShipments = shipmentCountByDay.get(selectedSimDay) ?? 0;
  const selectedB2BCount = b2bDeadlinesByDay.get(selectedSimDay) ?? 0;
  const selectedIsResearchEnd = emp.activeResearch?.endDay === selectedSimDay;
  const selectedIsVipBilling = emp.vipClub.active && selectedCal.dayOfMonth === 1;
  const selectedHasCampaign = campaignDaysSet.has(selectedSimDay);
  const selectedPaidPayroll = (state.payrollHistory ?? []).find(
    (p) => p.dayPaid === selectedSimDay
  );

  const draftImpact = getWorkScheduleImpact(
    { openHour: draftOpen, closeHour: draftClose },
    fixedCosts.dailyPayrollAccrual
  );
  const isDraftValid = draftClose - draftOpen >= 4;
  const hasDraftChanges = draftOpen !== schedule.openHour || draftClose !== schedule.closeHour;

  const handleOpenChange = (nextOpen: number) => {
    setDraftOpen(nextOpen);
    if (draftClose - nextOpen < 4) {
      setDraftClose(Math.min(23, nextOpen + 4));
    }
  };

  const handleCloseChange = (nextClose: number) => {
    setDraftClose(nextClose);
    if (nextClose - draftOpen < 4) {
      setDraftOpen(Math.max(6, nextClose - 4));
    }
  };

  const applySchedule = (next: WorkSchedule) => {
    if (next.closeHour - next.openHour < 4) return;
    onUpdateSchedule(next);
  };

  const dispatchPct = Math.round((draftImpact.dispatchMultiplier - 1) * 100);
  const demandPct = Math.round((draftImpact.demandMultiplier - 1) * 100);
  const isViewingCurrentMonth =
    viewYear === calendar.year && viewMonth === calendar.monthIndex;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => onTogglePopover(!isOpenPopover)}
        title="Abrir calendário real, folha de pagamentos e horário"
        className={`inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          !shiftOpen
            ? 'bg-amber-50 border-amber-300 hover:bg-amber-100/70 text-amber-950'
            : speed === 0
              ? 'bg-slate-100 border-slate-300 hover:bg-slate-200/70 text-slate-900'
              : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
        }`}
      >
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${
            !shiftOpen ? 'bg-amber-500' : speed === 0 ? 'bg-slate-400' : 'bg-emerald-500'
          }`}
        />
        <CalendarDays
          className={`w-3.5 h-3.5 shrink-0 ${shiftOpen ? 'text-blue-700' : 'text-amber-700'}`}
        />
        <span className="font-medium text-slate-900 hidden md:inline">
          {calendar.compactDateLabel} {calendar.year}
        </span>
        <span className="font-medium text-slate-900 md:hidden">
          {calendar.shortDateLabel}
        </span>
        <span className="text-slate-300" aria-hidden="true">
          ·
        </span>
        <span className="font-mono tabular-nums font-semibold text-sm leading-none">
          {formatClockTime(currentMinute)}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {isOpenPopover && (
        <div className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-full sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-[416px] bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden max-h-[85vh] flex flex-col">
          {/* Header */}
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900 truncate">
                {calendar.fullDateLabel}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                {calendar.season} · Turno {formatHour(schedule.openHour)}–
                {formatHour(schedule.closeHour)} · {formatClockTime(currentMinute)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onTogglePopover(false)}
              className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer shrink-0"
              aria-label="Fechar calendário"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Tabs: Calendário vs Horário */}
          <div className="px-5 pt-3 shrink-0">
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setPopoverTab('calendario')}
                className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  popoverTab === 'calendario'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                Calendário Real
              </button>
              <button
                type="button"
                onClick={() => setPopoverTab('horario')}
                className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  popoverTab === 'horario'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                Relógio & Horário
              </button>
            </div>
          </div>

          <div className="p-5 overflow-y-auto space-y-4">
            {popoverTab === 'calendario' ? (
              <>
                {/* Month Navigator */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={!canGoPrevMonth}
                    onClick={handlePrevMonth}
                    className={`p-1.5 rounded-lg border transition-colors ${
                      canGoPrevMonth
                        ? 'border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer'
                        : 'border-slate-100 text-slate-300 cursor-not-allowed'
                    }`}
                    aria-label="Mês anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {monthGrid.monthName} {monthGrid.year}
                    </span>
                    {!isViewingCurrentMonth && (
                      <button
                        type="button"
                        onClick={handleJumpToday}
                        className="text-[11px] font-medium text-blue-700 hover:underline cursor-pointer"
                      >
                        Hoje
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleNextMonth}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    aria-label="Mês seguinte"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Weekday Headers + Gregorian Day Grid */}
                <div>
                  <div className="grid grid-cols-7 gap-1 mb-1">
                    {CALENDAR_WEEKDAY_HEADERS.map((wd) => (
                      <div
                        key={wd}
                        className="text-center text-[11px] font-medium text-slate-400 py-1"
                      >
                        {wd}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {monthGrid.cells.map((cell, idx) => {
                      if (!cell) {
                        return <div key={`empty_${idx}`} className="h-9" />;
                      }

                      const isToday = cell.simDay === state.day;
                      const isSelected = cell.simDay === selectedSimDay;
                      const isPast = cell.simDay < state.day;
                      const hasShipment = (shipmentCountByDay.get(cell.simDay) ?? 0) > 0;
                      const hasCampaign = campaignDaysSet.has(cell.simDay);
                      const hasB2B = (b2bDeadlinesByDay.get(cell.simDay) ?? 0) > 0;
                      const hasResearchEnd = emp.activeResearch?.endDay === cell.simDay;

                      return (
                        <button
                          key={cell.simDay}
                          type="button"
                          onClick={() => setSelectedSimDay(cell.simDay)}
                          className={`relative h-9 rounded-lg flex flex-col items-center justify-center text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                            isToday
                              ? 'bg-blue-700 text-white font-bold shadow-xs'
                              : isSelected
                                ? 'bg-slate-900 text-white font-semibold'
                                : isPast
                                  ? 'text-slate-400 hover:bg-slate-100'
                                  : cell.isWeekend
                                    ? 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                                    : 'text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          <span className="leading-none">{cell.dayOfMonth}</span>
                          <span className="flex items-center gap-0.5 mt-1 h-1.5">
                            {cell.isPayrollDay && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isToday || isSelected ? 'bg-emerald-300' : 'bg-emerald-500'
                                }`}
                                title="Dia de Folha de Pagamentos"
                              />
                            )}
                            {cell.isLastDayOfMonth && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isToday || isSelected ? 'bg-rose-300' : 'bg-rose-500'
                                }`}
                                title="Fecho Fiscal IRC"
                              />
                            )}
                            {(hasShipment || hasB2B || hasResearchEnd) && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isToday || isSelected ? 'bg-sky-200' : 'bg-sky-500'
                                }`}
                                title={
                                  hasB2B
                                    ? 'Prazo de contrato B2B'
                                    : hasResearchEnd
                                      ? 'Conclusão de projeto I&D'
                                      : 'Chegada de encomenda'
                                }
                              />
                            )}
                            {(cell.specialPeriod || hasCampaign) && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isToday || isSelected ? 'bg-amber-300' : 'bg-amber-500'
                                }`}
                                title={cell.specialPeriod ?? 'Campanha ativa'}
                              />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Legend */}
                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-slate-500 pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Salários (dia {PAYROLL_DAY_OF_MONTH})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    Fecho IRC
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-sky-500" />
                    Entregas
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    Época/Ads
                  </span>
                </div>

                {/* Selected Date Detail Box */}
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {selectedCal.fullDateLabel}
                    </span>
                    {selectedSimDay === state.day && (
                      <span className="font-mono text-[11px] font-semibold text-blue-700">
                        Hoje
                      </span>
                    )}
                  </div>

                  {selectedCal.isPayrollDay && (
                    <p className="text-emerald-800">
                      <strong>Folha de Pagamentos (Dia {PAYROLL_DAY_OF_MONTH}):</strong>{' '}
                      {selectedPaidPayroll
                        ? `Pago ${formatCurrency(selectedPaidPayroll.totalPaid, 2)} (${selectedPaidPayroll.staffCount} colab.).`
                        : payroll.totalMonthly > 0
                          ? `Previsão mensal de ${formatCurrency(payroll.totalMonthly)} (${payroll.staffCount} colab.).`
                          : 'Sem colaboradores contratados ainda.'}
                    </p>
                  )}

                  {selectedCal.isLastDayOfMonth && (
                    <p className="text-rose-800">
                      <strong>Fecho Contabilístico ({selectedCal.shortDateLabel}):</strong>{' '}
                      Apuramento do IRC ({Math.round(empBonuses.effectiveTaxRate * 100)}%) e
                      dividendos do mês de {selectedCal.monthName}.
                    </p>
                  )}

                  {selectedIsVipBilling && (
                    <p className="text-blue-800">
                      <strong>Clube VIP (Dia 1):</strong> Renovação mensal de{' '}
                      {emp.vipClub.members} membros (~
                      {formatCurrency(emp.vipClub.members * emp.vipClub.monthlyFee, 2)}).
                    </p>
                  )}

                  {selectedB2BCount > 0 && (
                    <p className="text-blue-800">
                      <strong>Prazo B2B:</strong> {selectedB2BCount}{' '}
                      {selectedB2BCount === 1
                        ? 'contrato empresarial termina'
                        : 'contratos empresariais terminam'}{' '}
                      neste dia.
                    </p>
                  )}

                  {selectedIsResearchEnd && (
                    <p className="text-emerald-800">
                      <strong>Laboratório I&D:</strong> Conclusão prevista da investigação atual.
                    </p>
                  )}

                  {selectedShipments > 0 && (
                    <p className="text-sky-800">
                      <strong>Abastecimento:</strong> {selectedShipments}{' '}
                      {selectedShipments === 1
                        ? 'lote de fornecedor previsto'
                        : 'lotes de fornecedores previstos'}{' '}
                      para chegar neste dia.
                    </p>
                  )}

                  {selectedCal.specialPeriod && (
                    <p className="text-amber-800">
                      <strong>Época Especial:</strong> {selectedCal.specialPeriod} (procura
                      elevada).
                    </p>
                  )}

                  {!selectedCal.isPayrollDay &&
                    !selectedCal.isLastDayOfMonth &&
                    !selectedIsVipBilling &&
                    selectedB2BCount === 0 &&
                    !selectedIsResearchEnd &&
                    selectedShipments === 0 &&
                    !selectedCal.specialPeriod && (
                      <p className="text-slate-500">
                        {selectedHasCampaign
                          ? 'Dia com campanha publicitária ativa na loja.'
                          : selectedCal.isWeekend
                            ? 'Fim de semana · A loja funciona conforme o teu horário.'
                            : 'Dia normal de operação comercial.'}
                      </p>
                    )}
                </div>

                {/* Upcoming Financial Dates */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="border border-slate-200 rounded-lg p-2.5">
                    <span className="text-[11px] text-slate-500 block">Próxima Folha Salarial</span>
                    <span className="font-semibold text-slate-900 block mt-0.5">
                      {nextPayrollCal.compactDateLabel}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-emerald-700">
                      {calendar.daysUntilPayroll === 0
                        ? 'Processa hoje no fecho'
                        : `Em ${calendar.daysUntilPayroll} ${
                            calendar.daysUntilPayroll === 1 ? 'dia' : 'dias'
                          }`}{' '}
                      · {formatCurrency(payroll.totalMonthly)}/mês
                    </span>
                  </div>
                  <div className="border border-slate-200 rounded-lg p-2.5">
                    <span className="text-[11px] text-slate-500 block">Próximo Fecho IRC</span>
                    <span className="font-semibold text-slate-900 block mt-0.5">
                      {monthEndCal.compactDateLabel}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-slate-600">
                      {calendar.daysUntilMonthEnd === 0
                        ? 'Fecha hoje no fim do dia'
                        : `Em ${calendar.daysUntilMonthEnd} ${
                            calendar.daysUntilMonthEnd === 1 ? 'dia' : 'dias'
                          }`}
                    </span>
                  </div>
                </div>

                {/* Action button at bottom */}
                {!shiftOpen ? (
                  <button
                    type="button"
                    onClick={() => {
                      onAdvanceDay();
                      onTogglePopover(false);
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    Fechar Dia e Avançar para {nextDayCal.compactDateLabel}
                  </button>
                ) : (
                  <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => onSetSpeed(0)}
                      className={`inline-flex items-center justify-center gap-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        speed === 0
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Pause className="w-3.5 h-3.5" />
                      Pausa
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetSpeed(1)}
                      className={`inline-flex items-center justify-center gap-1 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                        speed === 1
                          ? 'bg-blue-700 text-white shadow-xs'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      <Play className="w-3 h-3" />
                      1x
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetSpeed(2)}
                      className={`inline-flex items-center justify-center py-1.5 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                        speed === 2
                          ? 'bg-blue-700 text-white shadow-xs'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      2x
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetSpeed(4)}
                      className={`inline-flex items-center justify-center gap-1 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                        speed === 4
                          ? 'bg-blue-700 text-white shadow-xs'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      <FastForward className="w-3 h-3" />
                      4x
                    </button>
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Current Clock & Shift Progress */}
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          !shiftOpen
                            ? 'bg-amber-500'
                            : speed === 0
                              ? 'bg-slate-400'
                              : 'bg-emerald-500'
                        }`}
                      />
                      <span
                        className={`text-xs font-semibold ${
                          !shiftOpen
                            ? 'text-amber-700'
                            : speed === 0
                              ? 'text-slate-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {!shiftOpen
                          ? 'Expediente Encerrado'
                          : speed === 0
                            ? 'Relógio em Pausa'
                            : `Em Expediente (${speed}x)`}
                      </span>
                    </div>
                    <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                      {formatClockTime(currentMinute)}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          shiftOpen ? 'bg-blue-700' : 'bg-amber-500'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500">
                      <span>Abre {formatHour(schedule.openHour)}</span>
                      <span>
                        {shiftOpen
                          ? `Faltam ${remH > 0 ? `${remH}h ` : ''}${String(remM).padStart(2, '0')}m`
                          : 'Turno concluído'}
                      </span>
                      <span>Fecha {formatHour(schedule.closeHour)}</span>
                    </div>
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="space-y-2 pt-3 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-700 block">
                    Horários Predefinidos
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {SCHEDULE_PRESETS.map((preset) => {
                      const isCurrent =
                        draftOpen === preset.openHour && draftClose === preset.closeHour;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setDraftOpen(preset.openHour);
                            setDraftClose(preset.closeHour);
                            applySchedule({
                              openHour: preset.openHour,
                              closeHour: preset.closeHour,
                            });
                          }}
                          className={`text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                            isCurrent
                              ? 'border-blue-600 bg-blue-50/70'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-semibold text-slate-900">
                              {preset.label}
                            </span>
                            <span className="text-[11px] font-mono tabular-nums text-slate-600">
                              {formatHour(preset.openHour)}–{formatHour(preset.closeHour)}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 block mt-0.5">
                            {preset.note}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Schedule Selectors */}
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-700 block">
                    Personalizar Horário de Trabalho
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-slate-500 block">
                        Hora de Abertura
                      </span>
                      <select
                        value={draftOpen}
                        onChange={(e) => handleOpenChange(Number(e.target.value))}
                        className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                      >
                        {OPEN_HOUR_OPTIONS.map((h) => (
                          <option key={h} value={h}>
                            {formatHour(h)}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-slate-500 block">
                        Hora de Fecho
                      </span>
                      <select
                        value={draftClose}
                        onChange={(e) => handleCloseChange(Number(e.target.value))}
                        className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                      >
                        {CLOSE_HOUR_OPTIONS.map((h) => (
                          <option key={h} value={h} disabled={h - draftOpen < 4}>
                            {formatHour(h)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* Impact preview */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Duração do turno</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {draftImpact.hours}h / dia
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Capacidade de expedição</span>
                      <span
                        className={`font-mono tabular-nums font-semibold ${
                          dispatchPct > 0
                            ? 'text-emerald-700'
                            : dispatchPct < 0
                              ? 'text-amber-700'
                              : 'text-slate-800'
                        }`}
                      >
                        {dispatchPct > 0 ? `+${dispatchPct}%` : `${dispatchPct}%`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Captação de vendas</span>
                      <span
                        className={`font-mono tabular-nums font-semibold ${
                          demandPct > 0
                            ? 'text-emerald-700'
                            : demandPct < 0
                              ? 'text-amber-700'
                              : 'text-slate-800'
                        }`}
                      >
                        {demandPct > 0 ? `+${demandPct}%` : `${demandPct}%`}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-slate-200/70">
                      <span className="text-slate-600">
                        Horas extra / energia ({draftImpact.overtimeHours}h)
                      </span>
                      <span
                        className={`font-mono tabular-nums font-semibold ${
                          draftImpact.overtimeCost > 0 ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {draftImpact.overtimeCost > 0
                          ? `+${formatCurrency(draftImpact.overtimeCost, 2)}/dia`
                          : '0,00 €/dia'}
                      </span>
                    </div>
                  </div>

                  {hasDraftChanges && (
                    <button
                      type="button"
                      disabled={!isDraftValid}
                      onClick={() => applySchedule({ openHour: draftOpen, closeHour: draftClose })}
                      className="w-full px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                    >
                      Guardar Horário ({formatHour(draftOpen)} – {formatHour(draftClose)})
                    </button>
                  )}

                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    O dia nunca passa automaticamente: às {formatHour(schedule.closeHour)} o
                    expediente encerra e aguardas até carregares em{' '}
                    <strong className="text-slate-700">Avançar Dia</strong>.
                    {impact.overtimeHours > 0
                      ? ` Turno atual inclui ${impact.overtimeHours}h extra.`
                      : ''}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
