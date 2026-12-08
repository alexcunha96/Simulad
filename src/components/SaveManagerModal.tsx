import { ChangeEvent, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FolderOpen,
  HardDrive,
  KeyRound,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { GameState } from '../types/game';
import { formatClockTime, formatCurrency, getCalendarDate } from '../utils/format';

export interface SaveSlotEntry {
  slotId: number;
  savedAt: string;
  storeName: string;
  day: number;
  minuteOfDay: number;
  companyLevel: number;
  cash: number;
  state: GameState;
}

interface SaveManagerModalProps {
  open: boolean;
  state: GameState;
  lastSavedAt: string | null;
  slots: Record<number, SaveSlotEntry | undefined>;
  onClose: () => void;
  onQuickSave: () => void;
  onSaveToSlot: (slotId: number) => void;
  onLoadFromSlot: (slotId: number) => void;
  onDeleteSlot: (slotId: number) => void;
  onExportJson: () => void;
  onImportJsonFile: (e: ChangeEvent<HTMLInputElement>) => void;
  onImportSaveCode: (rawCode: string) => boolean;
}

const SLOT_IDS = [1, 2, 3];

export function encodeSaveCode(state: GameState): string {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `MERCATO1:${btoa(binary)}`;
}

export function decodeSaveCode(rawInput: string): Partial<GameState> {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Código vazio');
  }
  if (trimmed.startsWith('{')) {
    return JSON.parse(trimmed) as Partial<GameState>;
  }
  const payload = trimmed.startsWith('MERCATO1:') ? trimmed.slice('MERCATO1:'.length) : trimmed;
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json) as Partial<GameState>;
}

function formatSavedTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('pt-PT', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function SaveManagerModal({
  open,
  state,
  lastSavedAt,
  slots,
  onClose,
  onQuickSave,
  onSaveToSlot,
  onLoadFromSlot,
  onDeleteSlot,
  onExportJson,
  onImportJsonFile,
  onImportSaveCode,
}: SaveManagerModalProps) {
  const [activeTab, setActiveTab] = useState<'slots' | 'transfer'>('slots');
  const [copiedCode, setCopiedCode] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [confirmLoadSlot, setConfirmLoadSlot] = useState<number | null>(null);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleCopyCode = async () => {
    const code = encodeSaveCode(state);
    setGeneratedCode(code);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      // Fallback: code is shown in readonly field for manual copy on strict browsers
      setCopiedCode(false);
    }
  };

  const handleApplyCode = () => {
    const ok = onImportSaveCode(codeInput);
    if (ok) {
      setCodeInput('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <Save className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900">
                Guardar & Carregar Jogo
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {state.storeConfig.name} · {getCalendarDate(state.day).compactDateLabel}{' '}
                {getCalendarDate(state.day).year} (
                {formatClockTime(state.currentMinuteOfDay ?? 540)}) ·{' '}
                {formatCurrency(state.cash, 2)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
            aria-label="Fechar janela de gravação"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Save Strip */}
        <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600">
            <span className="font-medium text-slate-900 block">
              Gravação automática ativa neste dispositivo
            </span>
            <span>
              {lastSavedAt
                ? `Última gravação: ${formatSavedTimestamp(lastSavedAt)}`
                : 'O progresso é guardado automaticamente no navegador.'}
            </span>
          </div>
          <button
            type="button"
            onClick={onQuickSave}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Guardar Agora
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="px-6 pt-4 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setActiveTab('slots')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'slots'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <HardDrive className="w-3.5 h-3.5" />
              Ranhuras de Gravação (3)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('transfer')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'transfer'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Código & Ficheiro Backup
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {activeTab === 'slots' ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Guarda até 3 jogos diferentes ou cria pontos de segurança antes de decisões
                arriscadas.
              </p>

              {SLOT_IDS.map((slotId) => {
                const entry = slots[slotId];
                const isConfirmingLoad = confirmLoadSlot === slotId;
                const isConfirmingDel = confirmDeleteSlot === slotId;

                return (
                  <div
                    key={slotId}
                    className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-semibold text-blue-700">
                          Ranhura {slotId}
                        </span>
                        {entry ? (
                          <span className="text-xs text-slate-400">
                            · Guardado em {formatSavedTimestamp(entry.savedAt)}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">· Vazia</span>
                        )}
                      </div>

                      {entry ? (
                        <div className="mt-1">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {entry.storeName}
                          </div>
                          <div className="text-xs font-mono tabular-nums text-slate-600 mt-0.5">
                            {getCalendarDate(entry.day).compactDateLabel}{' '}
                            {getCalendarDate(entry.day).year} ({formatClockTime(entry.minuteOfDay)}) ·
                            Nv. {entry.companyLevel} · {formatCurrency(entry.cash, 2)}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 mt-1">
                          Sem gravação guardada nesta ranhura.
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmLoadSlot(null);
                          setConfirmDeleteSlot(null);
                          onSaveToSlot(slotId);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {entry ? 'Substituir' : 'Guardar'}
                      </button>

                      {entry && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              if (!isConfirmingLoad) {
                                setConfirmLoadSlot(slotId);
                                setConfirmDeleteSlot(null);
                                return;
                              }
                              setConfirmLoadSlot(null);
                              onLoadFromSlot(slotId);
                              onClose();
                            }}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                              isConfirmingLoad
                                ? 'bg-blue-700 border-blue-700 text-white'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            {isConfirmingLoad ? 'Confirmar?' : 'Carregar'}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (!isConfirmingDel) {
                                setConfirmDeleteSlot(slotId);
                                setConfirmLoadSlot(null);
                                return;
                              }
                              setConfirmDeleteSlot(null);
                              onDeleteSlot(slotId);
                            }}
                            title="Apagar ranhura"
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                              isConfirmingDel
                                ? 'bg-rose-600 border-rose-600 text-white'
                                : 'bg-white border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Copy/Paste Save Code (great for iPhone & cross-device) */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Código de Gravação (Telemóvel ↔ PC)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Copia o código do teu progresso para o guardares nas Notas ou passares o jogo
                    para outro dispositivo.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Código copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Gerar e Copiar Código do Jogo
                    </>
                  )}
                </button>

                {generatedCode && (
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">
                      Se não copiou automaticamente, seleciona e copia o texto abaixo:
                    </label>
                    <textarea
                      readOnly
                      rows={2}
                      value={generatedCode}
                      onFocus={(e) => e.currentTarget.select()}
                      className="w-full p-2.5 text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-700 resize-none focus:outline-none focus:border-blue-600"
                    />
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Carregar a partir de um código guardado
                  </label>
                  <textarea
                    rows={2}
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="Cola aqui o código MERCATO1:... ou JSON"
                    className="w-full p-2.5 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 resize-none focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    disabled={codeInput.trim().length < 10}
                    onClick={handleApplyCode}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      codeInput.trim().length >= 10
                        ? 'bg-slate-900 text-white hover:bg-slate-800'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    Carregar Código
                  </button>
                </div>
              </div>

              {/* File Backup (.json) */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Backup em Ficheiro (.json)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Transfere uma cópia completa da empresa para os teus ficheiros ou importa um
                    backup anterior.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onExportJson}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Transferir Ficheiro (.json)
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Importar Ficheiro (.json)
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={(e) => {
                      onImportJsonFile(e);
                      onClose();
                    }}
                    className="hidden"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
