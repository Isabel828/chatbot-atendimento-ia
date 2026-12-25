import { test } from 'node:test';
import assert from 'node:assert/strict';
import { triarPorRegras } from '../src/triagem';

test('falta de energia com idoso e aparelho médico recebe prioridade Alta', () => {
  const t = triarPorRegras('Estou sem energia e tenho idoso com aparelho médico em casa');
  assert.equal(t.categoria, 'Falta de energia');
  assert.equal(t.prioridade, 'Alta');
});

test('falta de energia sem risco recebe prioridade Média', () => {
  const t = triarPorRegras('Caiu a energia na minha rua');
  assert.equal(t.categoria, 'Falta de energia');
  assert.equal(t.prioridade, 'Média');
});

test('pedido de religação é classificado como Religação', () => {
  const t = triarPorRegras('Fui cortado e já paguei, preciso da religação');
  assert.equal(t.categoria, 'Religação');
  assert.equal(t.prioridade, 'Média');
});

test('reclamação de conta é classificada como Fatura com prioridade Baixa', () => {
  const t = triarPorRegras('A fatura veio com valor muito alto');
  assert.equal(t.categoria, 'Fatura');
  assert.equal(t.prioridade, 'Baixa');
});

test('pergunta geral é classificada como Dúvida', () => {
  assert.equal(triarPorRegras('Qual o horário de atendimento da agência?').categoria, 'Dúvida');
});

test('mensagem sem palavra-chave é classificada como Outro', () => {
  assert.equal(triarPorRegras('Bom dia').categoria, 'Outro');
});

test('resumo longo é cortado em 90 caracteres', () => {
  const t = triarPorRegras('a'.repeat(200));
  assert.equal(t.resumo.length, 90);
  assert.ok(t.resumo.endsWith('...'));
});
