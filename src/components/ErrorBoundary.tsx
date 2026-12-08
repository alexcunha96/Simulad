import { Component, ErrorInfo, ReactNode } from 'react';
import { SAVE_STORAGE_KEY } from '../engine/simulation';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Erro inesperado ao carregar o simulador.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Mercato runtime error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleRepairAndReload = () => {
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              Não foi possível carregar o Mercato
            </h1>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Ocorreu um erro ao restaurar a sessão atual. Podes tentar recarregar a página ou
              reparar os dados guardados no navegador.
            </p>
          </div>

          {this.state.errorMessage && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs font-mono text-rose-700 break-words">
              {this.state.errorMessage}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="flex-1 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              Recarregar Página
            </button>
            <button
              type="button"
              onClick={this.handleRepairAndReload}
              className="flex-1 px-4 py-2.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
            >
              Reparar Save e Reiniciar
            </button>
          </div>
        </div>
      </div>
    );
  }
}
