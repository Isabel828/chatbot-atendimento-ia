## Chatbot de Atendimento com IA

**Triagem automática de pedidos, validação humana e registro em planilha**

`Node.js 20+` · `TypeScript 5` · `Express 4` · `LLM compatível com OpenAI (opcional)` · `13 testes automatizados aprovados`

[Instalação](#instalação-e-execução) · [Endpoints](#endpoints) · [Exemplos](#exemplos-de-requisição-e-resposta) · [Regras de triagem](#regras-de-triagem) · [Testes](#testes-automatizados)

| Chat do cliente | Painel da equipe |
|---|---|
| <img src="docs/chat.png" alt="Chat do cliente" width="420"> | <img src="docs/painel.png" alt="Painel de validação" width="420"> |

O cliente descreve o problema em um chat. A mensagem é classificada automaticamente em **categoria**, **prioridade** e **resumo**, por um modelo de linguagem (LLM) ou, sem chave de API, por regras de palavras-chave. Cada pedido vira um card no painel da equipe, ordenado por urgência. Um funcionário aprova ou recusa o card, e os aprovados são gravados automaticamente em uma planilha CSV compatível com o Excel.

O projeto usa Express com TypeScript, uma API REST que pode ser integrada a outros canais (como WhatsApp, via n8n) e uma interface web em HTML, CSS e JavaScript. O cenário é uma distribuidora de energia fictícia.

**Projeto autoral · Isabel Conceição Sousa**

### Sumário

- [Descrição do problema](#descrição-do-problema)
- [Objetivo do sistema](#objetivo-do-sistema)
- [Tecnologias](#tecnologias)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Instalação e execução](#instalação-e-execução)
- [Modelo de dados](#modelo-de-dados)
- [Endpoints](#endpoints)
- [Exemplos de requisição e resposta](#exemplos-de-requisição-e-resposta)
- [Regras de triagem](#regras-de-triagem)
- [Regras de negócio](#regras-de-negócio)
- [Decisões de projeto](#decisões-de-projeto)
- [Erros HTTP](#erros-http)
- [Testes automatizados](#testes-automatizados)
- [Limitações e próximos passos](#limitações-e-próximos-passos)
- [Segurança](#segurança)

### Descrição do problema

Em centrais de atendimento, as solicitações chegam por vários canais sem organização. A equipe precisa ler cada mensagem, decidir a urgência e digitar os dados em planilhas. O processo é lento, sujeito a erros de digitação e não garante que casos graves, como falta de energia em casa com equipamento médico, sejam atendidos primeiro.

### Objetivo do sistema

- receber mensagens de clientes por chat ou por API;
- classificar cada mensagem em categoria e prioridade, com IA ou com regras de reserva;
- validar a saída da IA antes de aceitá-la;
- apresentar os pedidos em um painel ordenado por prioridade;
- exigir validação humana antes do registro;
- gravar os atendimentos aprovados em planilha, sem digitação manual.

### Tecnologias

| Tecnologia | Versão / configuração |
|---|---|
| Node.js | 20 ou superior (usa `fetch` nativo e o executor de testes `node:test`) |
| TypeScript | 5.7 |
| Express | 4.21 |
| dotenv | 16.4, para variáveis de ambiente |
| tsx | 4.19, para execução em desenvolvimento e testes |
| LLM | Qualquer API compatível com OpenAI (OpenAI, Groq, OpenRouter), opcional |
| Testes | `node:test` (executor nativo do Node.js) |

### Estrutura de pastas

```
chatbot-atendimento-ia/
├── src/
│   ├── server.ts          # Rotas da API e inicialização do servidor
│   ├── triagem.ts         # Triagem com IA e triagem por regras
│   ├── armazenamento.ts   # Leitura e gravação dos cards e da planilha
│   └── types.ts           # Tipos: Card, Categoria, Prioridade, Status
├── public/
│   ├── index.html         # Chat do cliente
│   ├── painel.html        # Painel de validação da equipe
│   └── estilo.css
├── tests/
│   ├── triagem.test.ts    # Testes das regras de classificação
│   └── api.test.ts        # Testes de integração da API
├── data/                  # Cards e planilha gerados em execução (não versionados)
├── docs/                  # Imagens do README
├── .env.example           # Modelo de variáveis de ambiente
├── package.json
└── tsconfig.json
```

### Instalação e execução

**Pré-requisitos:** Git e Node.js 20 ou superior com npm.

1. Clonar o repositório

```bash
git clone https://github.com/Isabel828/chatbot-atendimento-ia.git
cd chatbot-atendimento-ia
```

2. Instalar as dependências

```bash
npm install
```

3. Configurar as variáveis de ambiente (opcional)

```bash
cp .env.example .env
```

| Variável | Descrição | Padrão |
|---|---|---|
| `LLM_API_KEY` | Chave da API de IA. Sem ela, a triagem é feita por regras | vazio |
| `LLM_BASE_URL` | Endereço da API compatível com OpenAI | `https://api.openai.com/v1` |
| `LLM_MODEL` | Modelo usado na triagem | `gpt-4o-mini` |
| `PORT` | Porta do servidor | `3000` |
| `DATA_DIR` | Pasta onde ficam os cards e a planilha | `data/` |

4. Iniciar em modo de desenvolvimento

```bash
npm run dev
```

5. Gerar a versão de produção

```bash
npm run build
npm start
```

| Endereço | Conteúdo |
|---|---|
| http://localhost:3000/ | Chat do cliente |
| http://localhost:3000/painel.html | Painel de validação da equipe |
| http://localhost:3000/api/cards | Lista de cards em JSON |
| http://localhost:3000/api/planilha | Download da planilha de aprovados |

### Modelo de dados

Cada pedido é armazenado como um **Card**.

| Campo | Tipo | Regra / descrição |
|---|---|---|
| `id` | number | Sequencial, gerado pelo sistema |
| `cliente` | string | Obrigatório |
| `mensagem` | string | Obrigatório; texto original do cliente |
| `categoria` | Categoria | `Falta de energia`, `Fatura`, `Religação`, `Dúvida` ou `Outro` |
| `prioridade` | Prioridade | `Alta`, `Média` ou `Baixa` |
| `resumo` | string | Frase curta para a equipe, com no máximo 90 caracteres na triagem por regras |
| `origemTriagem` | string | `IA` ou `Regras`, indicando quem classificou |
| `status` | Status | `Aguardando validação`, `Aprovado` ou `Recusado` |
| `criadoEm` | string | Data e hora de criação (fuso America/Fortaleza) |
| `validadoEm` | string | Data e hora da validação; ausente enquanto pendente |

Os cards ficam em `data/cards.json`. Os aprovados também são gravados em `data/planilha_atendimentos.csv`, com separador `;` e codificação UTF-8 com BOM para abrir corretamente no Excel em português.

### Endpoints

URL base local: `http://localhost:3000`

| Método | Rota | Descrição | Sucesso |
|---|---|---|---|
| POST | `/api/mensagens` | Recebe a mensagem, faz a triagem e cria o card | 200 |
| GET | `/api/cards` | Lista os cards, os mais urgentes primeiro | 200 |
| POST | `/api/cards/{id}/aprovar` | Aprova o card e registra na planilha | 200 |
| POST | `/api/cards/{id}/recusar` | Recusa o card | 200 |
| GET | `/api/planilha` | Baixa a planilha de atendimentos aprovados | 200 ou 404 |

### Exemplos de requisição e resposta

Os exemplos abaixo foram obtidos executando a API localmente, sem chave de IA (triagem por regras).

**Enviar mensagem:** `POST /api/mensagens`

```json
{
  "cliente": "Maria Souza",
  "mensagem": "Estou sem energia desde ontem e tenho idoso com aparelho médico em casa"
}
```

Resposta:

```json
{
  "resposta": "Recebemos seu pedido sobre \"Falta de energia\" com prioridade Alta. Nossa equipe vai validar e dar andamento em breve.",
  "card": {
    "id": 1,
    "cliente": "Maria Souza",
    "mensagem": "Estou sem energia desde ontem e tenho idoso com aparelho médico em casa",
    "categoria": "Falta de energia",
    "prioridade": "Alta",
    "resumo": "Estou sem energia desde ontem e tenho idoso com aparelho médico em casa",
    "origemTriagem": "Regras",
    "status": "Aguardando validação",
    "criadoEm": "25/12/2026, 19:20:29"
  }
}
```

**Aprovar card:** `POST /api/cards/1/aprovar`

```json
{
  "id": 1,
  "cliente": "Maria Souza",
  "categoria": "Falta de energia",
  "prioridade": "Alta",
  "status": "Aprovado",
  "criadoEm": "25/12/2026, 19:20:29",
  "validadoEm": "25/12/2026, 19:20:29"
}
```

**Planilha gerada:** `GET /api/planilha`

```
id;data;cliente;categoria;prioridade;resumo;triagem;validado_em
1;25/12/2026, 19:20:29;Maria Souza;Falta de energia;Alta;Estou sem energia desde ontem e tenho idoso com aparelho médico em casa;Regras;25/12/2026, 19:20:29
```

### Regras de triagem

Com `LLM_API_KEY` definida, a mensagem é enviada ao modelo com instruções para responder somente em JSON. Sem chave, ou se a IA falhar, a triagem por regras assume automaticamente.

| Categoria | Palavras-chave (trechos) | Prioridade inicial |
|---|---|---|
| Falta de energia | sem energia, sem luz, falta de energia, apag, caiu a energia, poste, fio | Média |
| Religação | religa, cortad, corte | Média |
| Fatura | fatura, conta, boleto, cobran, pagamento, valor | Baixa |
| Dúvida | como, qual, quando, onde, dúvida, informa | Baixa |
| Outro | nenhuma das anteriores | Baixa |

A prioridade sobe para **Alta** quando a mensagem contém indício de risco ou vulnerabilidade: hospital, risco, fogo, faísca, choque, urgente, idoso ou aparelho médico.

### Regras de negócio

- Nome do cliente e mensagem são obrigatórios.
- Todo card nasce com status `Aguardando validação`.
- Somente cards aprovados entram na planilha.
- Um card validado (aprovado ou recusado) não pode ser validado novamente.
- A saída da IA só é aceita se a categoria e a prioridade estiverem entre os valores permitidos; caso contrário, são substituídas por `Outro` e `Média`.
- A listagem de cards é ordenada por prioridade (Alta, Média e Baixa) e, em seguida, por ordem de chegada.

### Decisões de projeto

| Decisão | Motivo |
|---|---|
| Triagem por regras como plano B | O sistema continua funcionando sem internet, sem chave de API ou quando a IA falha |
| Validação da resposta da IA | Evita que uma resposta fora do padrão quebre o painel ou gere categorias inexistentes |
| API compatível com OpenAI | Permite trocar de provedor (OpenAI, Groq, OpenRouter) apenas mudando variáveis de ambiente |
| Validação humana antes do registro | A IA sugere; a equipe decide. Reduz o risco de registrar classificações erradas |
| CSV com `;` e BOM UTF-8 | Abre diretamente no Excel em português, com acentos corretos |
| Armazenamento em arquivos JSON | Simplicidade para demonstração, sem depender de banco de dados |
| `DATA_DIR` configurável | Permite isolar os dados nos testes automatizados |
| `app` exportado separadamente de `listen` | Permite testar a API sem abrir uma porta fixa |

### Erros HTTP

| Status | Significado | Exemplo no projeto |
|---|---|---|
| 200 OK | Requisição concluída | Mensagem registrada ou card validado |
| 400 Bad Request | Dados ou ação inválidos | Nome ou mensagem vazios; ação diferente de `aprovar` ou `recusar` |
| 404 Not Found | Recurso inexistente | Card com ID inexistente; planilha ainda sem aprovações |
| 409 Conflict | Regra de negócio impede a operação | Validar novamente um card já validado |

Exemplos reais de resposta:

```json
{ "erro": "Informe seu nome e a mensagem." }
```

```json
{ "erro": "Card não encontrado." }
```

```json
{ "erro": "Card já validado." }
```

### Testes automatizados

```bash
npm test
```

Resultado da última execução: **13 testes, 13 aprovados, 0 falhas**.

Os testes e a checagem de tipos do TypeScript rodam automaticamente no GitHub Actions a cada envio de código.

| Arquivo | O que é testado |
|---|---|
| `tests/triagem.test.ts` | Classificação de cada categoria, elevação para prioridade Alta, mensagem sem palavra-chave e corte do resumo |
| `tests/api.test.ts` | Fluxo completo (mensagem, card, aprovação e planilha), ordenação por prioridade e respostas 400, 404 e 409 |

Os testes de API usam uma pasta temporária de dados e são executados sem chave de IA, para não depender de serviços externos.

### Limitações e próximos passos

**Limitações**

- O painel da equipe não exige autenticação.
- Os dados ficam em arquivos locais, adequados para demonstração, mas não para vários usuários simultâneos.
- A triagem por regras depende de palavras-chave e não entende contexto como a IA.

**Próximos passos**

- Integração com WhatsApp por meio do n8n.
- Banco de dados PostgreSQL no lugar dos arquivos JSON.
- Autenticação para o painel da equipe.
- Indicadores de volume por categoria e tempo médio de validação.

### Segurança

- A chave da IA é lida de variável de ambiente e o arquivo `.env` está no `.gitignore`.
- Nenhuma chave, senha ou dado real de cliente é versionado; os exemplos usam nomes fictícios.
- A chamada à IA é feita pelo servidor, então a chave nunca é exposta no navegador.
- A API não exige autenticação na configuração atual; para uso real, o painel e as rotas de validação devem ser protegidos.

### Autora

Isabel Conceição Sousa · Engenharia da Computação (UFMA) · Especialização em Ciência de Dados e IA
[LinkedIn](https://www.linkedin.com/in/isabel-sousa-49b588197) · [GitHub](https://github.com/Isabel828)

### Licença

Distribuído sob a licença MIT. Veja o arquivo [LICENSE](LICENSE).
