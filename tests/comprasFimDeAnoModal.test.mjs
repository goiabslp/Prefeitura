import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  getSaoPauloDateString,
  isComprasFimDeAnoPeriodActive,
  shouldShowComprasFimDeAnoModal,
  markComprasFimDeAnoModalSeen,
} from '../utils/comprasComunicado.ts';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      map.set(key, String(value));
    },
  };
}

test('1. Conversão de data respeita o fuso horário America/Sao_Paulo', () => {
  // 2026-12-21T02:59:59Z corresponde a 2026-12-20 23:59:59 em America/Sao_Paulo (UTC-3)
  const beforeMidnightSp = new Date('2026-12-21T02:59:59Z');
  assert.equal(getSaoPauloDateString(beforeMidnightSp), '2026-12-20');
  assert.equal(isComprasFimDeAnoPeriodActive(beforeMidnightSp), false);

  // 2026-12-21T03:00:00Z corresponde a 2026-12-21 00:00:00 em America/Sao_Paulo (UTC-3)
  const exactStartSp = new Date('2026-12-21T03:00:00Z');
  assert.equal(getSaoPauloDateString(exactStartSp), '2026-12-21');
  assert.equal(isComprasFimDeAnoPeriodActive(exactStartSp), true);
});

test('2. Período ativo entre 21/12/2026 e 31/12/2026 e desativado em 01/01/2027', () => {
  assert.equal(isComprasFimDeAnoPeriodActive(new Date('2026-12-20T23:59:59-03:00')), false);
  assert.equal(isComprasFimDeAnoPeriodActive(new Date('2026-12-21T00:00:00-03:00')), true);
  assert.equal(isComprasFimDeAnoPeriodActive(new Date('2026-12-25T12:00:00-03:00')), true);
  assert.equal(isComprasFimDeAnoPeriodActive(new Date('2026-12-31T23:59:59-03:00')), true);
  assert.equal(isComprasFimDeAnoPeriodActive(new Date('2027-01-01T00:00:00-03:00')), false);
});

test('3. Exibição uma vez por dia por usuário', () => {
  const storage = createMemoryStorage();
  const day21 = new Date('2026-12-21T10:00:00-03:00');
  const day21Later = new Date('2026-12-21T18:30:00-03:00');
  const day22 = new Date('2026-12-22T08:00:00-03:00');

  // Usuário 1 ainda não viu hoje
  assert.equal(shouldShowComprasFimDeAnoModal('user-1', day21, storage), true);
  // Usuário 2 também ainda não viu hoje
  assert.equal(shouldShowComprasFimDeAnoModal('user-2', day21, storage), true);

  // Usuário 1 clica em CIENTE
  markComprasFimDeAnoModalSeen('user-1', day21, storage);

  // Usuário 1 não deve ver novamente no mesmo dia, mas Usuário 2 ainda vê
  assert.equal(shouldShowComprasFimDeAnoModal('user-1', day21Later, storage), false);
  assert.equal(shouldShowComprasFimDeAnoModal('user-2', day21Later, storage), true);

  // No dia seguinte (22/12/2026), Usuário 1 deve ver novamente uma vez
  assert.equal(shouldShowComprasFimDeAnoModal('user-1', day22, storage), true);
});

test('4. Componente ComprasFimDeAnoModal contém os textos obrigatórios e integração em /Compras', () => {
  const modalCode = fs.readFileSync('components/compras/ComprasFimDeAnoModal.tsx', 'utf8');
  assert.ok(modalCode.includes('COMUNICADO IMPORTANTE'));
  assert.ok(modalCode.includes('Balanço de Fim de Ano'));
  assert.ok(
    modalCode.includes(
      'Informamos que o Setor de Compras estará temporariamente paralisado para realização do balanço e encerramento das atividades do exercício de 2026.'
    )
  );
  assert.ok(modalCode.includes('Período de paralisação'));
  assert.ok(modalCode.includes('21/12/2026 a 31/12/2026'));
  assert.ok(modalCode.includes('Agradecemos a compreensão de todos e desejamos boas festas!'));
  assert.ok(modalCode.includes('CIENTE'));
  assert.ok(modalCode.includes('backdrop-blur-md'));
  assert.equal(/\balert\s*\(/.test(modalCode), false, 'Não deve usar alert nativo');

  const homeCode = fs.readFileSync('components/HomeScreen.tsx', 'utf8');
  assert.ok(homeCode.includes('ComprasFimDeAnoModal'));
  assert.ok(homeCode.includes("activeBlock === 'compras'"));
});
