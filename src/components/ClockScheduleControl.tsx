import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Clock, FastForward, Pause, Play, SkipForward, X } from 'lucide-react';
import { STAFF_ROLES } from '../data/gameData';
import { getWorkSchedule, getWorkScheduleImpact, isShiftOpen } from '../engine/simulation';
import { GameState, SimulationSpeed, WorkSchedule } from '../types/game';
import { formatClockTime, formatCurrency, formatHour, getCalendarDate } from '../utils/format';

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

  const baseSalaries = STAFF_ROLES.reduce(
    (sum, role) => sum + state.staffLevels[role.id] * role.dailySalaryPerLevel,
    0
  );
  const impact = getWorkScheduleImpact(schedule, baseSalaries);
  const calendar = getCalendarDate(state.day);

  const [draftOpen, setDraftOpen] = useState(schedule.openHour);
  const [draftClose, setDraftClose] = useState(schedule.closeHour);

  useEffect(() => {
    setDraftOpen(schedule.openHour);
    setDraftClose(schedule.closeHour);
  }, [schedule.openHour, schedule.closeHour]);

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

  const draftImpact = getWorkScheduleImpact(
    { openHour: draftOpen, closeHour: draftClose },
    baseSalaries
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

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => onTogglePopover(!isOpenPopover)}
        title="Ver relógio e alterar horário de funcionamento"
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
        <Clock className={`w-3.5 h-3.5 shrink-0 ${shiftOpen ? 'text-slate-500' : 'text-amber-700'}`} />
        <span className="font-mono tabular-nums font-semibold text-sm leading-none">
          {formatClockTime(currentMinute)}
        </span>
        <span className="hidden xl:inline text-slate-400" aria-hidden="true">
          |
        </span>
        <span className="hidden xl:inline font-mono tabular-nums text-slate-500">
          {formatHour(schedule.openHour)}–{formatHour(schedule.closeHour)}
        </span>
        <span className="hidden md:inline text-slate-300" aria-hidden="true">
          ·
        </span>
        <span className="hidden md:inline font-mono tabular-nums text-slate-600">
          Dia {state.day} ({calendar.dayOfMonth} {calendar.monthName.slice(0, 3)})
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {isOpenPopover && (
        <div className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-full sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Relógio & Horário de Funcionamento
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                Dia {state.day} · {calendar.dayOfMonth} {calendar.monthName} {calendar.year}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onTogglePopover(false)}
              className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              aria-label="Fechar horário"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-5">
            {/* Current Clock & Shift Progress */}
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      !shiftOpen ? 'bg-amber-500' : speed === 0 ? 'bg-slate-400' : 'bg-emerald-500'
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

              {shiftOpen ? (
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
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onAdvanceDay();
                    onTogglePopover(false);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  Fechar Contas e Avançar para o Dia {state.day + 1}
                </button>
              )}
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
                        applySchedule({ openHour: preset.openHour, closeHour: preset.closeHour });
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
                      <span className="text-[11px] text-slate-500 block mt-0.5">{preset.note}</span>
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
                O dia nunca passa automaticamente: às {formatHour(schedule.closeHour)} o expediente
                encerra e aguardas até carregares em <strong className="text-slate-700">Avançar Dia</strong>.
                {impact.overtimeHours > 0
                  ? ` Turno atual inclui ${impact.overtimeHours}h extra.`
                  : ''}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
