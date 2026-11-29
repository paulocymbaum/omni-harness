---
name: frontend-ui-ux
description: >-
  Analisa frontend web (React/HTML/CSS) para qualidade de UI/UX — semântica HTML, acessibilidade,
  estados de tela, formulários, consistência visual com tokens, copy de interface, performance
  percebida e responsividade — apontando boas e más práticas com evidência arquivo:linha,
  heurística violada e correção mínima. Use ao criar ou alterar tela, componente, rota ou estilo,
  ao revisar UI antes de merge, ao investigar bug de interface ou quando o usuário pedir análise
  de UI/UX, acessibilidade ou usabilidade. Não use para tarefa exclusiva de backend, dados ou
  infraestrutura.
allowed-tools: Bash(git diff *), Bash(git status *), Read, Grep, Glob
---

# Frontend web — análise de UI/UX (boas e más práticas)

> **Contrato:** entrada = o diff em andamento (ou os arquivos/telas que o usuário apontou).
> Saída = achados classificados 🔴🟡🟢 com evidência `arquivo:linha`, a heurística violada e a
> correção mínima. A skill é **consultiva**: não bloqueia fluxo — bloquear é papel dos gates
> determinísticos (`node quality/run.mjs`). Análise não altera código sem pedido.

## Passo a passo

1. **Delimite o alvo.** Com alteração em andamento, leia `git diff` (e `git status` para arquivos
   novos). Sem diff e sem alvo indicado, pergunte qual tela/componente analisar.
2. **Ache o padrão do projeto antes de julgar.** Procure tokens/design system (`tokens.*`,
   `theme`, variáveis CSS, componentes base) e componentes de UI existentes. Julgue visual contra
   **eles** — nunca contra gosto pessoal. Se o projeto não tem tokens, diga isso e sugira criar.
3. **Varra as dimensões** na tabela abaixo, no código do alvo. Cada achado exige evidência
   `arquivo:linha`. Sem evidência, não é achado — é opinião.
4. **Classifique cada achado:**
   - 🔴 **violação** — contraria heurística estabelecida (WCAG, semântica HTML, Nielsen) ou quebra
     estado/fluxo do usuário;
   - 🟡 **risco** — depende de contexto; explique o cenário em que machuca;
   - 🟢 **boa prática** — vale registrar para não regredir na revisão.
5. **Proponha a correção mínima** para cada 🔴 e 🟡 (trecho antes/depois, curto). Não refatore fora
   do escopo; não proponha redesign.
6. **Reporte** numa tabela por dimensão (achado, evidência, severidade, correção) e feche com o
   que **não foi avaliado** — contraste/medidas dependem de render: sem medir em runtime ou
   screenshot, escreva "não avaliado" em vez de afirmar.

## Dimensões (referência rápida)

| # | Dimensão | Má prática típica | Boa prática |
|---|---|---|---|
| 1 | Semântica HTML | `<div onClick>` como botão; heading por tamanho | elemento nativo certo; `<h1>–<h6>` na ordem |
| 2 | Acessibilidade | `alt` ausente; `outline: none`; modal sem foco preso | HTML nativo primeiro, `aria-*` só onde falta; foco visível |
| 3 | Estados da tela | `return null` sem dados (tela branca) | loading + vazio + erro com retry sempre desenhados |
| 4 | Formulários | validar só no submit com `alert`; erro vago | validação inline, erro acionável e anunciado (`aria-live`) |
| 5 | Consistência visual | cor/espaço hardcoded no componente | tokens/variáveis do design system; dark mode por token |
| 6 | Copy de UI | "Erro 500", jargão interno | erro acionável em pt-BR, verbo de resultado no botão |
| 7 | Performance percebida | `key={index}` em lista que reordena; `<img>` sem dimensão | `key` estável; `loading="lazy"` + width/height |
| 8 | Responsividade | largura fixa em px; overflow não testado | mobile-first, unidades fluidas, safe-area |
| 9 | React idiomático | estado duplicado derivado; efeito no lugar de evento | derivar no render; handler no evento |

Aprofundamento com antes/depois por dimensão: [boas-e-mas-praticas-web.md](references/boas-e-mas-praticas-web.md).
Checklist WCAG-prático ponto a ponto: [checklist-acessibilidade.md](references/checklist-acessibilidade.md).

## Regras invioláveis

- Achado sem `arquivo:linha` não entra no relatório.
- Todo 🔴 cita a fonte da heurística (WCAG 2.x critério, Nielsen #n, spec HTML) — "eu acharia feio" não é critério.
- Correção mínima dentro do padrão visual existente; redesign só se o usuário pedir.
- Nunca desabilite regra de acessibilidade/lint (`eslint-disable jsx-a11y`, `/* eslint-disable */`) para fechar achado.
- Contraste, medida de toque e comportamento em runtime **não afirmados sem medir** — marque "não avaliado".
- Análise não deixa arquivo modificado: abra, avalie, reporte — edite só se o usuário pedir a correção.

## Quando NÃO usar

Diff ou alvo sem nenhum arquivo de UI (HTML/JSX/CSS/componente de interface): diga que a skill não
se aplica e siga com a avaliação normal de código (`avaliar-qualidade`).
