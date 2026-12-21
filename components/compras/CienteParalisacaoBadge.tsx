import React from 'react';
import { Order } from '../../types';
import { CIENTE_PARALISACAO_TAG_LABEL, getOrderCienteParalisacaoInfo } from '../../utils/comprasComunicado';

interface CienteParalisacaoBadgeProps {
  order?: Partial<Order> | null;
  showDetails?: boolean;
  className?: string;
}

/**
 * Tag compacta na cor laranja vinculada permanentemente aos pedidos de compras
 * realizados durante o período de paralisação de fim de ano (21/12/2026 a 31/12/2026).
 */
export const CienteParalisacaoBadge: React.FC<CienteParalisacaoBadgeProps> = ({
  order,
  showDetails = false,
  className = '',
}) => {
  const info = getOrderCienteParalisacaoInfo(order);
  if (!info) return null;

  const formattedDate = info.dataHora
    ? new Date(info.dataHora).toLocaleString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  const tooltip = `Solicitante: ${info.solicitanteNome}${formattedDate ? ` • ${formattedDate}` : ''}`;

  return (
    <div className={`inline-flex flex-col gap-0.5 ${className}`}>
      <span
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-[9px] font-black uppercase tracking-tight w-fit whitespace-nowrap shadow-2xs"
        title={tooltip}
      >
        <span>{CIENTE_PARALISACAO_TAG_LABEL}</span>
      </span>
      {showDetails && (
        <span className="text-[10px] font-semibold text-orange-700/85">
          Ciência registrada por {info.solicitanteNome}
          {formattedDate ? ` em ${formattedDate}` : ''}
        </span>
      )}
    </div>
  );
};
