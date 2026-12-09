# Roadmap de Evolução — EnglishLive

## Estado Atual (Salvo)
- [x] MVP completo da sessão ao vivo com `gemini-3.8-live` e Web Audio API (`AudioWorklet` 16kHz + reprodução 24kHz com *barge-in*).
- [x] Relatório pós-sessão estruturado com `gemini-4-hydrogen`.
- [x] Histórico com gráfico de evolução, Caderno de Revisão no IndexedDB e Backup/Restore em JSON.
- [x] Configuração de container (`Dockerfile`, `docker-compose.yml`, `nginx.conf`) e testes unitários (`vitest`).

## Próximas Melhorias Sugeridas (Para Continuar Depois)
1. **Atualizar modelo Live para `gemini-4-live`** (menor latência e acesso ao catálogo estendido de vozes com prévia de sotaques EUA/Reino Unido/Austrália).
2. **Aquecimento inteligente com erros anteriores:** injetar os últimos itens pendentes do Caderno de Revisão na abertura da próxima aula para praticar por voz.
3. **Missões em Roleplay:** 3 objetivos interativos por cenário que são marcados conforme o aluno conclui falando.
4. **Áudio nos cards de Revisão e Relatório:** botão para ouvir a pronúncia da frase *"Natural English"* e das palavras novas.
5. **Modo Shadowing / Treino de Pronúncia** e **Controle de ritmo pré-aula** (*Calmo / Natural / Rápido*).
6. **Streak (dias seguidos), meta diária e Flashcards com repetição espaçada**.
7. **Suporte a novos idiomas** (Espanhol, Francês, etc.) aproveitando `LanguageCode` já preparado em `src/types/session.ts`.
