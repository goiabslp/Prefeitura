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
