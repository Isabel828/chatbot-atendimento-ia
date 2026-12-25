export type Categoria = 'Falta de energia' | 'Fatura' | 'Religação' | 'Dúvida' | 'Outro';
export type Prioridade = 'Alta' | 'Média' | 'Baixa';
export type Status = 'Aguardando validação' | 'Aprovado' | 'Recusado';

export interface Card {
  id: number;
  cliente: string;
  mensagem: string;
  categoria: Categoria;
  prioridade: Prioridade;
  resumo: string;
  origemTriagem: 'IA' | 'Regras';
  status: Status;
  criadoEm: string;
  validadoEm?: string;
}

export interface Triagem {
  categoria: Categoria;
  prioridade: Prioridade;
  resumo: string;
  resposta: string;
}
