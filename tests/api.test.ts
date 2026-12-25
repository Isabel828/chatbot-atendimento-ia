import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { Server } from 'http';

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'chatbot-'));
delete process.env.LLM_API_KEY;
// eslint-disable-next-line @typescript-eslint/no-var-requires
const app = require('../src/server').default;

let servidor: Server;
let base = '';

before(async () => {
  servidor = app.listen(0);
  await new Promise((ok) => servidor.once('listening', ok));
  const endereco = servidor.address();
  base = `http://127.0.0.1:${typeof endereco === 'object' && endereco ? endereco.port : 0}/api`;
});

after(() => {
  servidor.close();
  fs.rmSync(process.env.DATA_DIR!, { recursive: true, force: true });
});

const postar = (rota: string, corpo?: object) =>
  fetch(base + rota, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });

test('fluxo completo: mensagem, card, aprovação e planilha', async () => {
  const r1 = await postar('/mensagens', { cliente: 'Maria', mensagem: 'Estou sem luz e tenho idoso em casa' });
  assert.equal(r1.status, 200);
  const { card } = await r1.json();
  assert.equal(card.prioridade, 'Alta');
  assert.equal(card.status, 'Aguardando validação');

  const r2 = await postar(`/cards/${card.id}/aprovar`);
  assert.equal(r2.status, 200);
  assert.equal((await r2.json()).status, 'Aprovado');

  const planilha = await (await fetch(base + '/planilha')).text();
  assert.match(planilha, /Maria;Falta de energia;Alta/);
});

test('cards são listados com os mais urgentes primeiro', async () => {
  await postar('/mensagens', { cliente: 'João', mensagem: 'Qual o horário da agência?' });
  await postar('/mensagens', { cliente: 'Ana', mensagem: 'Hospital sem energia, urgente' });
  const cards = await (await fetch(base + '/cards')).json();
  const pesos = { Alta: 0, Média: 1, Baixa: 2 } as Record<string, number>;
  const ordem = cards.map((c: { prioridade: string }) => pesos[c.prioridade]);
  assert.deepEqual(ordem, [...ordem].sort());
});

test('mensagem sem nome retorna 400', async () => {
  assert.equal((await postar('/mensagens', { cliente: '', mensagem: 'oi' })).status, 400);
});

test('card inexistente retorna 404', async () => {
  assert.equal((await postar('/cards/999/aprovar')).status, 404);
});

test('ação inválida retorna 400', async () => {
  assert.equal((await postar('/cards/1/excluir')).status, 400);
});

test('validar o mesmo card duas vezes retorna 409', async () => {
  assert.equal((await postar('/cards/1/recusar')).status, 409);
});
