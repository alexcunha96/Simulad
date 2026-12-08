import { useState } from 'react';
import {
  ArrowRight,
  FolderOpen,
  Play,
  PlusCircle,
  Settings,
  Store,
} from 'lucide-react';
import { GAME_IMAGES } from '../data/gameData';
import { GameState } from '../types/game';
import {
  formatClockTime,
  formatCurrency,
  getCalendarDate,
} from '../utils/format';
import { SafeImage } from './SafeImage';

interface StartMenuScreenProps {
  state: GameState;
  hasExistingProgress: boolean;
  savedSlotsCount: number;
  onContinueGame: () => void;
  onStartNewGame: (storeName: string, slogan: string) => void;
  onOpenLoadModal: () => void;
  onOpenSettings: () => void;
}

export function StartMenuScreen({
  state,
  hasExistingProgress,
  savedSlotsCount,
  onContinueGame,
  onStartNewGame,
  onOpenLoadModal,
  onOpenSettings,
}: StartMenuScreenProps) {
  const [creatingNew, setCreatingNew] = useState(false);
  const [newStoreName, setNewStoreName] = useState('Norte & Linha');
  const [newSlogan, setNewSlogan] = useState(
    'Essenciais modernos entregues em 24h em todo o país.'
  );

  const cal = getCalendarDate(state.day);
  const currentMinute = state.currentMinuteOfDay ?? 540;

  const handleConfirmNewGame = () => {
    const cleanName = newStoreName.trim() || 'Norte & Linha';
    const cleanSlogan =
      newSlogan.trim() || 'Essenciais modernos entregues em 24h em todo o país.';
    onStartNewGame(cleanName, cleanSlogan);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Minimal Single-Row Header */}
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Mercato
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings className="w-4 h-4 text-slate-500" />
              Definições
            </button>
          </div>
        </div>
      </header>

      {/* Main Centered Split Hero */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Column: Menu & Actions */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="text-xs font-medium text-slate-500">
                Simulador de E-Commerce · Gestão, Logística & Calendário Real
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight">
                Constrói a tua loja online da garagem até à liderança nacional.
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
                Compra stock a fornecedores, define preços e campanhas, contrata equipa com folha de
                pagamentos mensal e acompanha as vendas em tempo real durante o teu horário de
                trabalho.
              </p>
            </div>

            {creatingNew ? (
              <div className="border-t border-slate-200 pt-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <Store className="w-4 h-4 text-blue-700" />
                    Configurar Nova Empresa
                  </h2>
                  <button
                    type="button"
                    onClick={() => setCreatingNew(false)}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nome da Tua Loja
                    </label>
                    <input
                      type="text"
                      maxLength={32}
                      value={newStoreName}
                      onChange={(e) => setNewStoreName(e.target.value)}
                      placeholder="Ex: Norte & Linha"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Slogan da Marca
                    </label>
                    <input
                      type="text"
                      maxLength={70}
                      value={newSlogan}
                      onChange={(e) => setNewSlogan(e.target.value)}
                      placeholder="Ex: Tecnologia e essenciais com entrega em 24h"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                {hasExistingProgress && (
                  <p className="text-xs text-amber-700">
                    Iniciar uma nova empresa substitui a gravação automática atual. Se quiseres
                    manter a empresa atual, guarda-a primeiro numa ranhura em Carregar / Guardar.
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleConfirmNewGame}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Começar em 1 Jan 2026
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreatingNew(false)}
                    className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Voltar
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {hasExistingProgress && (
                  <div className="border-t border-b border-slate-100 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-xs text-slate-500 block">Empresa guardada</span>
                      <span className="text-base font-semibold text-slate-900">
                        {state.storeConfig.name}
                      </span>
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-600 sm:text-right">
                      <div>
                        {cal.compactDateLabel} {cal.year} · {formatClockTime(currentMinute)}
                      </div>
                      <div className="font-semibold text-slate-900 mt-0.5">
                        Nv. {state.companyLevel} · {formatCurrency(state.cash, 2)}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                  {hasExistingProgress ? (
                    <>
                      <button
                        type="button"
                        onClick={onContinueGame}
                        className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-4 h-4" />
                        Continuar Jogo
                      </button>

                      <button
                        type="button"
                        onClick={() => setCreatingNew(true)}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <PlusCircle className="w-4 h-4 text-slate-500" />
                        Novo Jogo
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={onContinueGame}
                        className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-4 h-4" />
                        Iniciar Jogo
                      </button>

                      <button
                        type="button"
                        onClick={() => setCreatingNew(true)}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Store className="w-4 h-4 text-slate-500" />
                        Personalizar Loja
                      </button>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-5 pt-2 text-xs font-medium text-slate-600">
                  <button
                    type="button"
                    onClick={onOpenLoadModal}
                    className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    <FolderOpen className="w-4 h-4 text-slate-400" />
                    Carregar Jogo{savedSlotsCount > 0 ? ` (${savedSlotsCount}/3 ranhuras)` : ''}
                  </button>

                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>

                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-slate-400" />
                    Definições do Simulador
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Visual Backdrop */}
          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-[460px] bg-slate-900">
            <SafeImage
              src={GAME_IMAGES.storefrontBanner}
              alt="Centro logístico e montra digital do simulador Mercato"
              className="w-full h-full object-cover lg:h-full"
              fallbackTitle="Mercato E-Commerce"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white">
              <div className="space-y-2.5">
                <p className="text-xs text-slate-300 font-mono tabular-nums">
                  Capital inicial 2.200 € · 28+ produtos · Calendário 2026+
                </p>
                <div className="space-y-1 text-xs text-slate-200 leading-relaxed">
                  <p>Vendas ao vivo conforme horário, procura e ranking nacional.</p>
                  <p>Folha de pagamentos mensal no dia 28 e fecho fiscal no fim do mês.</p>
                  <p>Logística, marca própria, carros elétricos e expansão europeia.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
