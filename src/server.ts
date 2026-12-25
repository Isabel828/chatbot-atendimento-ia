import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { triar } from './triagem';
import { lerCards, salvarCards, registrarNaPlanilha, caminhoPlanilha } from './armazenamento';
import { Card } from './types';

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

const agora = () => new Date().toLocaleString('pt-BR', { timeZone: 'America/Fortaleza' });

/** Cliente envia mensagem no chat → IA faz a triagem → card é criado. */
app.post('/api/mensagens', async (req, res) => {
  const cliente = String(req.body.cliente || '').trim();
  const mensagem = String(req.body.mensagem || '').trim();
  if (!cliente || !mensagem) {
    return res.status(400).json({ erro: 'Informe seu nome e a mensagem.' });
  }

  const t = await triar(mensagem);
  const cards = lerCards();
  const card: Card = {
    id: cards.length ? Math.max(...cards.map((c) => c.id)) + 1 : 1,
    cliente,
    mensagem,
    categoria: t.categoria,
    prioridade: t.prioridade,
    resumo: t.resumo,
    origemTriagem: t.origem,
    status: 'Aguardando validação',
    criadoEm: agora(),
  };
  cards.push(card);
  salvarCards(cards);

  res.json({ resposta: t.resposta, card });
});

/** Painel da equipe: lista os cards, os mais urgentes primeiro. */
app.get('/api/cards', (_req, res) => {
  const peso = { Alta: 0, Média: 1, Baixa: 2 } as const;
  const cards = lerCards().sort(
    (a, b) => peso[a.prioridade] - peso[b.prioridade] || a.id - b.id,
  );
  res.json(cards);
});

/** Funcionário valida: aprovado vai direto para a planilha. */
app.post('/api/cards/:id/:acao', (req, res) => {
  const { id, acao } = req.params;
  if (acao !== 'aprovar' && acao !== 'recusar') return res.status(400).json({ erro: 'Ação inválida.' });

  const cards = lerCards();
  const card = cards.find((c) => c.id === Number(id));
  if (!card) return res.status(404).json({ erro: 'Card não encontrado.' });
  if (card.status !== 'Aguardando validação') return res.status(409).json({ erro: 'Card já validado.' });

  card.status = acao === 'aprovar' ? 'Aprovado' : 'Recusado';
  card.validadoEm = agora();
  if (card.status === 'Aprovado') registrarNaPlanilha(card);
  salvarCards(cards);
  res.json(card);
});

/** Download da planilha gerada automaticamente. */
app.get('/api/planilha', (_req, res) => {
  if (!fs.existsSync(caminhoPlanilha)) return res.status(404).send('Nenhum card aprovado ainda.');
  res.download(caminhoPlanilha);
});

export default app;

if (require.main === module) {
  const porta = Number(process.env.PORT) || 3000;
  app.listen(porta, () => {
    console.log(`Chatbot rodando em http://localhost:${porta}`);
    console.log(`Painel da equipe em http://localhost:${porta}/painel.html`);
    console.log(process.env.LLM_API_KEY ? 'Triagem: IA (com regras de reserva)' : 'Triagem: regras (sem chave de IA)');
  });
}
