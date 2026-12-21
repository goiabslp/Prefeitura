import React, { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, CheckCircle2, Megaphone, Sparkles, Star, X } from 'lucide-react';
import {
  markComprasFimDeAnoModalSeen,
  shouldShowComprasFimDeAnoModal,
} from '../../utils/comprasComunicado';

interface ComprasFimDeAnoModalProps {
  /** Controla se o usuário está atualmente na rota/módulo /Compras */
  isActive: boolean;
  userId?: string | null;
}

export const ComprasFimDeAnoModal: React.FC<ComprasFimDeAnoModalProps> = ({
  isActive,
  userId,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isActive) {
      setIsOpen(false);
      return;
    }

    if (shouldShowComprasFimDeAnoModal(userId)) {
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 150);
      return () => clearTimeout(timer);
    }

    setIsOpen(false);
  }, [isActive, userId]);

  const handleAcknowledge = useCallback(() => {
    markComprasFimDeAnoModalSeen(userId);
    setIsOpen(false);
  }, [userId]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleAcknowledge();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleAcknowledge]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 bg-slate-950/55 backdrop-blur-md animate-in fade-in duration-300"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compras-fim-ano-titulo"
      onClick={handleAcknowledge}
    >
      <div
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-[0_25px_70px_-15px_rgba(15,23,42,0.45)] border border-emerald-200/70 overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho institucional com detalhes festivos discretos */}
        <div className="relative bg-gradient-to-br from-emerald-700 via-teal-700 to-emerald-900 px-5 pt-5 pb-6 sm:px-7 sm:pt-6 sm:pb-7 text-white overflow-hidden">
          {/* Elementos decorativos discretos de fim de ano */}
          <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-amber-300/15 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-12 -left-10 w-32 h-32 rounded-full bg-emerald-300/15 blur-2xl" />
          <Star className="pointer-events-none absolute top-4 right-14 w-3.5 h-3.5 text-amber-200/40 fill-amber-200/20" />
          <Sparkles className="pointer-events-none absolute bottom-3 right-6 w-5 h-5 text-amber-200/35" />
          <Star className="pointer-events-none absolute bottom-4 left-6 w-3 h-3 text-emerald-200/30 fill-emerald-200/20" />

          {/* Botão fechar discreto */}
          <button
            type="button"
            onClick={handleAcknowledge}
            className="absolute top-3.5 right-3.5 z-20 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/85 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Fechar comunicado"
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="relative z-10 flex flex-col items-start gap-2.5 pr-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-100 text-[11px] font-black uppercase tracking-wider shadow-xs">
              <span aria-hidden="true">📢</span>
              <span>COMUNICADO IMPORTANTE</span>
            </span>

            <div className="flex items-center gap-3 mt-0.5">
              <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0 shadow-inner">
                <Megaphone className="w-5 h-5 text-amber-200" />
              </div>
              <div>
                <h2
                  id="compras-fim-ano-titulo"
                  className="text-xl sm:text-2xl font-black tracking-tight text-white leading-tight"
                >
                  Balanço de Fim de Ano
                </h2>
                <p className="text-xs font-semibold text-emerald-100/85 mt-0.5">
                  Setor de Compras • Prefeitura Integrada
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Corpo do comunicado */}
        <div className="px-5 py-5 sm:px-7 sm:py-6 space-y-4 bg-gradient-to-b from-white to-slate-50/70">
          <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed font-medium">
            Informamos que o Setor de Compras estará temporariamente paralisado para realização do balanço e encerramento das atividades do exercício de 2026.
          </p>

          {/* Destaque visual para o período de paralisação */}
          <div className="relative rounded-2xl border border-amber-200/90 bg-gradient-to-r from-amber-50 via-amber-50/70 to-emerald-50/50 p-4 shadow-2xs">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-300/60 flex items-center justify-center text-amber-700 shrink-0">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-extrabold uppercase tracking-wider text-amber-800/90">
                  Período de paralisação
                </span>
                <span className="block text-base sm:text-lg font-black text-slate-900 tracking-tight mt-0.5">
                  21/12/2026 a 31/12/2026
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3.5 py-2.5 text-xs sm:text-[13px] text-emerald-900 font-semibold leading-snug">
            Novos pedidos poderão ser realizados normalmente durante a paralisação.
          </div>

          <p className="text-sm text-slate-600 font-semibold text-center pt-0.5 flex items-center justify-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Agradecemos a compreensão de todos e desejamos boas festas!</span>
          </p>

          {/* Ação principal */}
          <div className="pt-1">
            <button
              type="button"
              onClick={handleAcknowledge}
              className="w-full py-3 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-sm uppercase tracking-wider shadow-md shadow-emerald-600/20 hover:shadow-lg hover:shadow-emerald-600/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>CIENTE</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
