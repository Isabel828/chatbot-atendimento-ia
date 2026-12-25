## Chatbot de Atendimento com IA

Sistema de atendimento em que o cliente descreve o problema em um chat, a mensagem é classificada automaticamente
(categoria, prioridade e resumo) e vira um card para a equipe. Um funcionário valida o card e, quando aprovado,
o atendimento é registrado automaticamente em planilha, sem digitação manual.

O cenário é uma distribuidora de energia fictícia, usada apenas para demonstração.

| Chat do cliente | Painel da equipe |
|---|---|
| <img src="docs/chat.png" alt="Chat do cliente" width="420"> | <img src="docs/painel.png" alt="Painel de validação" width="420"> |

### Contexto

Em centrais de atendimento, muitas solicitações chegam sem organização e precisam ser classificadas e registradas
manualmente em planilhas, o que gera atraso e erros. Este projeto automatiza a triagem e o registro, mantendo a
validação humana antes de qualquer informação entrar na base.

### Fluxo

1. **Chat:** o cliente informa nome e mensagem.
2. **Triagem:** um modelo de linguagem (LLM) classifica a mensagem em categoria, prioridade e resumo e gera a resposta ao cliente.
   Sem chave de API, ou em caso de falha da IA, uma triagem por regras assume automaticamente.
3. **Validação da saída da IA:** categoria e prioridade são conferidas contra os valores permitidos antes de serem aceitas.
4. **Card:** o pedido entra no painel da equipe, ordenado por prioridade (Alta, Média e Baixa).
5. **Validação humana:** o funcionário aprova ou recusa o card.
6. **Registro:** cards aprovados são gravados automaticamente em planilha CSV (compatível com Excel), disponível para download.

### Regras de triagem

| Categoria | Exemplos de mensagem |
|---|---|
| Falta de energia | "estou sem luz", "caiu a energia", "fio no chão" |
| Religação | "fui cortado", "como peço a religação" |
| Fatura | "conta muito alta", "segunda via do boleto" |
| Dúvida | "qual o horário de atendimento" |

A prioridade sobe para **Alta** quando a mensagem indica risco ou vulnerabilidade, como hospital, choque, fogo, idoso ou
aparelho médico.

### API

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/mensagens` | Recebe a mensagem do cliente, faz a triagem e cria o card |
| GET | `/api/cards` | Lista os cards por prioridade |
| POST | `/api/cards/:id/aprovar` | Aprova o card e registra na planilha |
| POST | `/api/cards/:id/recusar` | Recusa o card |
| GET | `/api/planilha` | Baixa a planilha de atendimentos aprovados |

As rotas permitem integrar o chatbot a outros canais, como WhatsApp, via n8n ou qualquer ferramenta que faça requisições HTTP.

### Tecnologias

TypeScript · Node.js · Express · LLM via API compatível com OpenAI (OpenAI, Groq, OpenRouter) · HTML, CSS e JavaScript

### Execução

```bash
npm install
cp .env.example .env      # opcional: preencha LLM_API_KEY para usar a triagem com IA
npm run dev
```

- Chat: http://localhost:3000
- Painel da equipe: http://localhost:3000/painel.html

Para produção:

```bash
npm run build
npm start
```

### Configuração

| Variável | Descrição | Padrão |
|---|---|---|
| `LLM_API_KEY` | Chave da API de IA. Sem ela, a triagem é feita por regras | vazio |
| `LLM_BASE_URL` | Endereço da API compatível com OpenAI | `https://api.openai.com/v1` |
| `LLM_MODEL` | Modelo usado na triagem | `gpt-4o-mini` |
| `PORT` | Porta do servidor | `3000` |

### Estrutura

```
chatbot-atendimento-ia/
├── src/
│   ├── server.ts         # rotas da API e servidor
│   ├── triagem.ts        # triagem com IA e triagem por regras
│   ├── armazenamento.ts  # cards e planilha
│   └── types.ts          # tipos (card, categoria, prioridade)
├── public/
│   ├── index.html        # chat do cliente
│   ├── painel.html       # painel de validação da equipe
│   └── estilo.css
├── data/                 # cards e planilha gerados em execução
└── docs/                 # imagens do README
```

### Evoluções previstas

- Integração com WhatsApp via n8n
- Banco de dados (PostgreSQL) no lugar dos arquivos locais
- Autenticação para o painel da equipe
- Indicadores de tempo médio de validação e volume por categoria

### Autora

Isabel Conceição Sousa · Engenharia da Computação (UFMA) · Especialização em Ciência de Dados e IA
[LinkedIn](https://www.linkedin.com/in/isabel-sousa-49b588197) · [GitHub](https://github.com/Isabel828)
