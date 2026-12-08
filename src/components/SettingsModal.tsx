import { useState } from 'react';
import {
  Bell,
  Clock,
  Home,
  RotateCcw,
  Save,
  Settings,
  Store,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getWorkSchedule } from '../engine/simulation';
import { GameState, SimulationSpeed, WorkSchedule } from '../types/game';
import { formatHour } from '../utils/format';

export interface UserSettings {
  defaultClockSpeed: Exclude<SimulationSpeed, 0>;
  liveSaleToasts: boolean;
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  defaultClockSpeed: 1,
  liveSaleToasts: true,
};

interface SettingsModalProps {
  open: boolean;
  inGame: boolean;
  state: GameState;
  userSettings: UserSettings;
  onClose: () => void;
  onUpdateUserSettings: (patch: Partial<UserSettings>) => void;
  onToggleSound: () => void;
  onToggleGuide: () => void;
  onUpdateStoreName: (name: string) => void;
  onUpdateSchedule: (next: WorkSchedule) => void;
  onOpenSaveManager: () => void;
  onReturnToStartMenu: () => void;
  onResetGame: () => void;
}

const OPEN_HOURS = Array.from({ length: 11 }, (_, i) => 6 + i);
const CLOSE_HOURS = Array.from({ length: 14 }, (_, i) => 10 + i);

export function SettingsModal({
  open,
  inGame,
  state,
  userSettings,
  onClose,
  onUpdateUserSettings,
  onToggleSound,
  onToggleGuide,
  onUpdateStoreName,
  onUpdateSchedule,
  onOpenSaveManager,
  onReturnToStartMenu,
  onResetGame,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const schedule = getWorkSchedule(state);

  const handleOpenHourChange = (nextOpen: number) => {
    const nextClose = schedule.closeHour - nextOpen < 4 ? Math.min(23, nextOpen + 4) : schedule.closeHour;
    onUpdateSchedule({ openHour: nextOpen, closeHour: nextClose });
  };

  const handleCloseHourChange = (nextClose: number) => {
    const nextOpen = nextClose - schedule.openHour < 4 ? Math.max(6, nextClose - 4) : schedule.openHour;
    onUpdateSchedule({ openHour: nextOpen, closeHour: nextClose });
  };

  const handleResetClick = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    setConfirmReset(false);
    onResetGame();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Definições</h2>
              <p className="text-xs text-slate-500">
                Áudio, notificações, velocidade do relógio e gestão da empresa
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
            aria-label="Fechar definições"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Audio & Notifications */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500">Áudio & Alertas</h3>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
              <div className="px-4 py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {state.soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-blue-700 shrink-0" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <span className="text-sm font-medium text-slate-900 block">
                      Efeitos Sonoros
                    </span>
                    <span className="text-xs text-slate-500 block">
                      Sons suaves de vendas, compras, upgrades e conquistas
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleSound}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    state.soundEnabled
                      ? 'bg-blue-700 border-blue-700 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {state.soundEnabled ? 'Ligado' : 'Desligado'}
                </button>
              </div>

              <div className="px-4 py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <Bell
                    className={`w-4 h-4 shrink-0 ${
                      userSettings.liveSaleToasts ? 'text-blue-700' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <span className="text-sm font-medium text-slate-900 block">
                      Notificações de Vendas ao Vivo
                    </span>
                    <span className="text-xs text-slate-500 block">
                      Mostra avisos quando clientes compram durante o turno
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateUserSettings({ liveSaleToasts: !userSettings.liveSaleToasts })
                  }
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    userSettings.liveSaleToasts
                      ? 'bg-blue-700 border-blue-700 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {userSettings.liveSaleToasts ? 'Ativas' : 'Silenciadas'}
                </button>
              </div>

              <div className="px-4 py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <span className="text-sm font-medium text-slate-900 block">
                    Guia Rápido na Visão Geral
                  </span>
                  <span className="text-xs text-slate-500 block">
                    Exibe o resumo de boas-vindas no topo do painel principal
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onToggleGuide}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    !state.guideDismissed
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {!state.guideDismissed ? 'Visível' : 'Oculto'}
                </button>
              </div>
            </div>
          </section>

          {/* Simulation Speed & Working Hours */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Ritmo do Relógio & Horário
            </h3>

            <div className="border border-slate-200 rounded-xl p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-sm font-medium text-slate-900 block">
                    Velocidade Padrão ao Iniciar Dia
                  </span>
                  <span className="text-xs text-slate-500">
                    Ritmo usado ao entrar no jogo ou avançar para um novo dia
                  </span>
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 w-fit">
                  {([1, 2, 4] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => onUpdateUserSettings({ defaultClockSpeed: spd })}
                      className={`px-3 py-1 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                        userSettings.defaultClockSpeed === spd
                          ? 'bg-blue-700 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs font-medium text-slate-600 block">
                    Abertura do Turno
                  </span>
                  <select
                    value={schedule.openHour}
                    onChange={(e) => handleOpenHourChange(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                  >
                    {OPEN_HOURS.map((h) => (
                      <option key={h} value={h}>
                        {formatHour(h)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-medium text-slate-600 block">Fecho do Turno</span>
                  <select
                    value={schedule.closeHour}
                    onChange={(e) => handleCloseHourChange(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                  >
                    {CLOSE_HOURS.map((h) => (
                      <option key={h} value={h} disabled={h - schedule.openHour < 4}>
                        {formatHour(h)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </section>

          {/* Company & Save Management */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5" />
              Empresa & Dados Guardados
            </h3>

            <div className="border border-slate-200 rounded-xl p-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome da Loja Online
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={state.storeConfig.name}
                  onChange={(e) => onUpdateStoreName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSaveManager();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5 text-blue-700" />
                  Guardar / Carregar Jogo
                </button>

                {inGame && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onReturnToStartMenu();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Home className="w-3.5 h-3.5 text-slate-500" />
                    Voltar ao Menu Inicial
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleResetClick}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    confirmReset
                      ? 'bg-rose-600 text-white hover:bg-rose-700'
                      : 'text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {confirmReset ? 'Confirmar Reinício?' : 'Reiniciar do Zero'}
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
}
