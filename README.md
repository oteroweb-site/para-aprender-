# EnglishLive — Tutor Particular de Inglês em Tempo Real

Aplicação web pessoal (100% no navegador) para prática de conversação em inglês por voz em tempo real usando a **Gemini Live API** (`gemini-3.8-live`) e geração automática de relatórios pós-sessão com `gemini-4-hydrogen` via `@google/genai`.

## Funcionalidades Implementadas (MVP)

- **Conversação por voz em tempo real:** captura de microfone a 16 kHz PCM (`AudioWorklet`) e reprodução contínua a 24 kHz PCM com suporte a interrupção natural (*barge-in*).
- **Configuração pré-aula:**
  - Foco: *Conversação Livre*, *Situações Reais / Roleplay* (Cotidiano, Viagens, Atendimento ao Público, Entrevista de Emprego) e *Estrutura e Gramática*.
  - Seleção de voz nativa do professor e nível do aluno (padrão `A2 → B1`).
- **Controles e apoio rápido:** Mute/Unmute, indicador visual de ondas, transcrição em tempo real oculta por padrão e botões *"Say that slower"*, *"How can I reply?"* e *"Translate last message"*.
- **Relatório pós-sessão em JSON:** duração, resumo, correções (*"You said" → "Natural English"* + explicação em PT), vocabulário, pontuação (0–100) e 1 meta prática.
- **Persistência local:** histórico de aulas, gráfico de evolução e **Caderno de Revisão** salvos no IndexedDB com exportação/importação de backup em JSON.
- **Privacidade:** `GEMINI_API_KEY` salva apenas no `localStorage` do navegador.

## Como Rodar Localmente (Sem Docker)

```powershell
bun install
bun run dev
```

Depois abra `http://localhost:5173/` no navegador e insira sua `GEMINI_API_KEY` em **Configurações**.

### Testes e Build

```powershell
bun run test
bun run build
```

## Como Rodar em Container (Docker)

Caso tenha o Docker Desktop instalado, basta executar na raiz do projeto:

```powershell
docker compose up -d --build
```

A aplicação ficará disponível em `http://localhost:5173/`.
