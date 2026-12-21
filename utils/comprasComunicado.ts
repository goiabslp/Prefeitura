/**
 * Regras de exibição e controle diário do Comunicado de Fim de Ano
 * do Setor de Compras (/Compras).
 *
 * - Fuso horário oficial: America/Sao_Paulo
 * - Período ativo: 21/12/2026 a 31/12/2026 (inclusive)
 * - Desativado automaticamente a partir de 01/01/2027
 * - Exibição: 1 vez por dia, por usuário
 */

export const COMPRAS_FIM_DE_ANO_TIMEZONE = 'America/Sao_Paulo';
export const COMPRAS_FIM_DE_ANO_START_DATE = '2026-12-21';
export const COMPRAS_FIM_DE_ANO_END_DATE = '2026-12-31';
export const COMPRAS_FIM_DE_ANO_STORAGE_PREFIX = 'prefeitura_compras_comunicado_fim_ano_2026_';
export const CIENTE_PARALISACAO_TAG_LABEL = '⚠️ CIENTE DA PARALISAÇÃO';
export const CIENTE_PARALISACAO_HISTORY_TAG = 'CIENTE_PARALISACAO_2026';

export interface CienteParalisacaoRecord {
  ciente: boolean;
  tag: string;
  solicitanteId?: string;
  solicitanteNome: string;
  dataHora: string;
  dataSaoPaulo: string;
  periodoParalisacao: string;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

/**
 * Retorna a data no formato YYYY-MM-DD considerando o fuso horário America/Sao_Paulo.
 */
export function getSaoPauloDateString(referenceDate: Date = new Date()): string {
  try {
    const formatter = new Intl.DateTimeFormat('pt-BR', {
      timeZone: COMPRAS_FIM_DE_ANO_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });

    const parts = formatter.formatToParts(referenceDate);
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;

    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fallback seguro caso o ambiente não suporte timeZone IANA
  }

  // Fallback aproximado UTC-3 (Brasília)
  const spOffsetMs = -3 * 60 * 60 * 1000;
  const spDate = new Date(referenceDate.getTime() + spOffsetMs);
  const y = spDate.getUTCFullYear();
  const m = String(spDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(spDate.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Verifica se a data atual (America/Sao_Paulo) está dentro do período de exibição:
 * 21/12/2026 a 31/12/2026, inclusive. Desativa automaticamente em 01/01/2027.
 */
export function isComprasFimDeAnoPeriodActive(referenceDate: Date = new Date()): boolean {
  const todaySp = getSaoPauloDateString(referenceDate);
  return todaySp >= COMPRAS_FIM_DE_ANO_START_DATE && todaySp <= COMPRAS_FIM_DE_ANO_END_DATE;
}

/**
 * Chave de armazenamento por usuário para controle diário.
 */
export function getComprasFimDeAnoStorageKey(userId?: string | null): string {
  const safeUserId = (userId || '').trim() || 'guest';
  return `${COMPRAS_FIM_DE_ANO_STORAGE_PREFIX}${safeUserId}`;
}

function resolveStorage(customStorage?: StorageLike | null): StorageLike | null {
  if (customStorage) return customStorage;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

/**
 * Indica se o modal deve ser exibido agora para o usuário informado:
 * - Deve estar dentro do período 21/12/2026 a 31/12/2026 (America/Sao_Paulo)
 * - Não deve ter sido marcado como "Ciente" hoje para o mesmo usuário
 */
export function shouldShowComprasFimDeAnoModal(
  userId?: string | null,
  referenceDate: Date = new Date(),
  customStorage?: StorageLike | null
): boolean {
  if (!isComprasFimDeAnoPeriodActive(referenceDate)) {
    return false;
  }

  const todaySp = getSaoPauloDateString(referenceDate);
  const storage = resolveStorage(customStorage);

  if (!storage) {
    return true;
  }

  try {
    const lastSeenDate = storage.getItem(getComprasFimDeAnoStorageKey(userId));
    return lastSeenDate !== todaySp;
  } catch {
    return true;
  }
}

/**
 * Registra que o usuário visualizou/confirmou ciência do comunicado na data de hoje (America/Sao_Paulo).
 */
export function markComprasFimDeAnoModalSeen(
  userId?: string | null,
  referenceDate: Date = new Date(),
  customStorage?: StorageLike | null
): void {
  const storage = resolveStorage(customStorage);
  if (!storage) return;

  try {
    const todaySp = getSaoPauloDateString(referenceDate);
    storage.setItem(getComprasFimDeAnoStorageKey(userId), todaySp);
  } catch {
    // Ignora falhas de acesso ao storage (ex.: navegação privada restritiva)
  }
}

/**
 * Gera o registro permanente de ciência da paralisação de fim de ano caso a data
 * esteja entre 21/12/2026 e 31/12/2026 (America/Sao_Paulo).
 * Fora desse período, retorna null (não aplica retroativamente nem após 31/12/2026).
 */
export function buildCienteParalisacaoRecord(
  solicitanteNome: string,
  solicitanteId?: string,
  referenceDate: Date = new Date()
): CienteParalisacaoRecord | null {
  if (!isComprasFimDeAnoPeriodActive(referenceDate)) {
    return null;
  }

  return {
    ciente: true,
    tag: CIENTE_PARALISACAO_TAG_LABEL,
    solicitanteId,
    solicitanteNome: solicitanteNome || 'Solicitante',
    dataHora: referenceDate.toISOString(),
    dataSaoPaulo: getSaoPauloDateString(referenceDate),
    periodoParalisacao: '21/12/2026 a 31/12/2026',
  };
}

/**
 * Extrai o registro permanente de ciência da paralisação vinculado a um pedido,
 * verificando exclusivamente os metadados persistidos no pedido (sem aplicação retroativa).
 */
export function getOrderCienteParalisacaoInfo(order: any): CienteParalisacaoRecord | null {
  if (!order) return null;

  const directRecord = order.cienteParalisacao;
  if (directRecord && directRecord.ciente) {
    return directRecord;
  }

  const snapshotRecord = order.documentSnapshot?.content?.cienteParalisacaoFimAno;
  if (snapshotRecord && snapshotRecord.ciente) {
    return snapshotRecord;
  }

  const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];
  const historyMatch = history.find(
    (item: any) =>
      item?.tag === CIENTE_PARALISACAO_HISTORY_TAG ||
      (typeof item?.statusLabel === 'string' && item.statusLabel.includes('Ciência da Paralisação'))
  );

  if (historyMatch) {
    return {
      ciente: true,
      tag: CIENTE_PARALISACAO_TAG_LABEL,
      solicitanteId: order.userId,
      solicitanteNome: historyMatch.userName || order.userName || 'Solicitante',
      dataHora: historyMatch.date || order.createdAt,
      dataSaoPaulo: getSaoPauloDateString(new Date(historyMatch.date || order.createdAt)),
      periodoParalisacao: '21/12/2026 a 31/12/2026',
    };
  }

  return null;
}

export function hasOrderCienteParalisacao(order: any): boolean {
  return getOrderCienteParalisacaoInfo(order) !== null;
}

