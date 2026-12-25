import fs from 'fs';
import path from 'path';
import { Card } from './types';

const PASTA = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const ARQ_CARDS = path.join(PASTA, 'cards.json');
const ARQ_PLANILHA = path.join(PASTA, 'planilha_atendimentos.csv');
const CABECALHO = 'id;data;cliente;categoria;prioridade;resumo;triagem;validado_em\n';

function garantirPasta() {
  if (!fs.existsSync(PASTA)) fs.mkdirSync(PASTA, { recursive: true });
}

export function lerCards(): Card[] {
  garantirPasta();
  if (!fs.existsSync(ARQ_CARDS)) return [];
  return JSON.parse(fs.readFileSync(ARQ_CARDS, 'utf-8'));
}

export function salvarCards(cards: Card[]) {
  garantirPasta();
  fs.writeFileSync(ARQ_CARDS, JSON.stringify(cards, null, 2));
}

/** Escapa um campo para CSV com ponto e vírgula (abre direto no Excel em português). */
function campo(valor: string | number | undefined): string {
  const texto = String(valor ?? '');
  return /[;"\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

/** Registra um card aprovado na planilha, sem digitação manual. */
export function registrarNaPlanilha(card: Card) {
  garantirPasta();
  if (!fs.existsSync(ARQ_PLANILHA)) fs.writeFileSync(ARQ_PLANILHA, '\uFEFF' + CABECALHO);
  const linha = [
    card.id,
    card.criadoEm,
    card.cliente,
    card.categoria,
    card.prioridade,
    card.resumo,
    card.origemTriagem,
    card.validadoEm,
  ].map(campo).join(';');
  fs.appendFileSync(ARQ_PLANILHA, linha + '\n');
}

export const caminhoPlanilha = ARQ_PLANILHA;
