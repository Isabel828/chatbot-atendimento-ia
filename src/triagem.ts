import { Categoria, Prioridade, Triagem } from './types';

const CATEGORIAS: Categoria[] = ['Falta de energia', 'Fatura', 'Religação', 'Dúvida', 'Outro'];
const PRIORIDADES: Prioridade[] = ['Alta', 'Média', 'Baixa'];

const PROMPT = `Você é um assistente de triagem de atendimento de uma distribuidora de energia.
Leia a mensagem do cliente e responda SOMENTE com um JSON válido, sem texto extra, neste formato:
{"categoria": "...", "prioridade": "...", "resumo": "...", "resposta": "..."}
Regras:
- categoria: uma de ${CATEGORIAS.join(', ')}.
- prioridade: Alta (risco à segurança, hospital, falta de energia geral), Média (problema que impede o uso), Baixa (dúvidas e informações).
- resumo: uma frase curta, em português, para o card da equipe.
- resposta: mensagem cordial ao cliente, em até 2 frases, dizendo que o pedido foi registrado e será validado pela equipe.`;

/** Triagem com IA (API compatível com OpenAI). Lança erro se falhar. */
async function triarComIA(mensagem: string): Promise<Triagem> {
  const baseUrl = process.env.LLM_BASE_URL || 'https://api.openai.com/v1';
  const resp = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.LLM_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.LLM_MODEL || 'gpt-4o-mini',
      temperature: 0,
      messages: [
        { role: 'system', content: PROMPT },
        { role: 'user', content: mensagem },
      ],
    }),
  });
  if (!resp.ok) throw new Error(`API respondeu ${resp.status}`);

  const json: any = await resp.json();
  const texto: string = json.choices?.[0]?.message?.content ?? '';
  const dados = JSON.parse(texto.replace(/```json|```/g, '').trim());

  // Valida o que veio da IA antes de confiar
  if (!CATEGORIAS.includes(dados.categoria)) dados.categoria = 'Outro';
  if (!PRIORIDADES.includes(dados.prioridade)) dados.prioridade = 'Média';
  return dados as Triagem;
}

/** Triagem por palavras-chave: funciona sem internet e serve de plano B. */
export function triarPorRegras(mensagem: string): Triagem {
  const m = mensagem.toLowerCase();
  let categoria: Categoria = 'Outro';
  let prioridade: Prioridade = 'Baixa';

  if (/(sem energia|sem luz|falta de (energia|luz)|apag|caiu a energia|poste|fio)/.test(m)) {
    categoria = 'Falta de energia';
    prioridade = 'Média';
  } else if (/(religa|cortad|corte)/.test(m)) {
    categoria = 'Religação';
    prioridade = 'Média';
  } else if (/(fatura|conta|boleto|cobran|pagamento|valor)/.test(m)) {
    categoria = 'Fatura';
  } else if (/(como|qual|quando|onde|dúvida|duvida|informa)/.test(m)) {
    categoria = 'Dúvida';
  }

  if (/(hospital|risco|fogo|faísca|faisca|choque|urgente|idoso|aparelho m[ée]dico)/.test(m)) {
    prioridade = 'Alta';
  }

  return {
    categoria,
    prioridade,
    resumo: mensagem.length > 90 ? mensagem.slice(0, 87) + '...' : mensagem,
    resposta: `Recebemos seu pedido sobre "${categoria}" com prioridade ${prioridade}. Nossa equipe vai validar e dar andamento em breve.`,
  };
}

/** Usa a IA se houver chave; se não houver ou se falhar, usa as regras. */
export async function triar(mensagem: string): Promise<Triagem & { origem: 'IA' | 'Regras' }> {
  if (process.env.LLM_API_KEY) {
    try {
      return { ...(await triarComIA(mensagem)), origem: 'IA' };
    } catch (erro) {
      console.warn('Falha na IA, usando regras:', (erro as Error).message);
    }
  }
  return { ...triarPorRegras(mensagem), origem: 'Regras' };
}
