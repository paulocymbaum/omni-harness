# Boas e más práticas de frontend web (React/HTML/CSS)

Antes/depois curtos por dimensão. Severidade nos comentários: 🔴 violação de heurística, 🟡 risco.
O padrão visual do projeto (tokens/design system) sempre prevalece sobre os exemplos aqui.

## 1. Semântica HTML

| ❌ Má prática | ✅ Boa prática | Por quê |
|---|---|---|
| `<div onClick={...}>Salvar</div>` | `<button onClick={...}>Salvar</button>` | foco, Enter/Espaço, papel para leitor de tela de graça (🔴) |
| `<div class="titulo">Título</div>` estilizado grande | `<h2>Título</h2>` com classe de estilo | hierarquia navegável por headings (🔴) |
| `<div class="nav">…</div>` | `<nav>`, `<main>`, `<header>`, `<footer>` | landmarks: leitor de tela e atalhos de navegação (🟡) |
| `<a onClick={...}>` sem `href` para "ação" | `<button>` para ação, `<a href>` para navegação | âncora sem href não é focável nem anunciada como link (🔴) |

## 2. Acessibilidade

| ❌ | ✅ | Severidade |
|---|---|---|
| `<img src={foto}>` sem `alt` | `alt` descritivo; `alt=""` só se decorativa | 🔴 (WCAG 1.1.1) |
| ícone-clicado-sozinho (`<Icon onClick/>`) | ícone + texto visível, ou `aria-label` preciso | 🔴 (WCAG 4.1.2) |
| `outline: none` sem alternativa | `:focus-visible` estilizado (nunca removido) | 🔴 (WCAG 2.4.7) |
| modal aberto sem capturar foco | foco entra no modal, `Escape` fecha, foco volta ao gatilho, `aria-modal` | 🔴 |
| `aria-*` espalhado por precaução | HTML nativo primeiro; `aria-expanded/controls` só em widget custom | 🟡 |
| texto cinza-claro sobre branco "clean" | contraste ≥ 4.5:1 (texto normal), ≥ 3:1 (≥24px ou negrito) | 🔴 (WCAG 1.4.3) |
| alvo de toque de 24px | ≥ 44×44px com espaço entre alvos | 🟡 (WCAG 2.5.8) |
| conteúdo muda sozinho sem avisar | `aria-live="polite"` em regiões que atualizam (toast, resultado de busca) | 🟡 (WCAG 4.1.3) |

## 3. Estados da tela

```jsx
// 🔴 tela branca enquanto carrega e quando a lista vem vazia
if (!data) return null;
return <Lista itens={data} />;

// ✅ quatro estados desenhados: carregando, vazio, erro, sucesso
if (loading) return <ListaSkeleton />;
if (error) return <ErroAoCarregar onRetry={recarregar} />;
if (!data.length) return <ListaVazia onCriar={abrirForm} />;
return <Lista itens={data} />;
```

- 🟡 submit sem feedback: botão deve mostrar pending (`disabled` + spinner/rótulo "Salvando…") e
  impedir duplo envio.
- 🟡 `setTimeout` como "loading" fake ou estado que nunca sai de carregando: trate erro do fetch.

## 4. Formulários

| ❌ | ✅ |
|---|---|
| validar tudo no submit e `alert("Campo inválido")` | validar campo a campo no blur; erro abaixo do campo, ligado por `aria-describedby` |
| "Valor inválido" | "Informe um e-mail válido (ex.: nome@empresa.com)" — diz o que falta e um exemplo |
| `<input placeholder="Nome">` como único rótulo | `<label htmlFor>` persistente; placeholder é dica de formato |
| desabilitar "Salvar" sem explicar por quê | hint do requisito faltante ao lado do botão |
| `type="text"` para tudo | `type`/`inputmode`/`autocomplete` corretos (`type="email"`, `inputmode="numeric"`, `autocomplete="cc-number"`) |

## 5. Consistência visual (tokens)

```css
/* 🔴 valores mágicos espalhados, dark mode quebra */
.card { color: #3b82f6; margin: 13px; border-radius: 7px; }

/* ✅ tokens do design system */
.card { color: var(--color-primary); margin: var(--space-4); border-radius: var(--radius-md); }
```

- 🟡 `@media (prefers-color-scheme)` com hex hardcoded em cada componente: cor por token, tema no
  topo.
- 🟡 terceiro tamanho de fonte/espacamento "quase igual" ao existente: reuse a escala.

## 6. Copy de UI

| ❌ | ✅ |
|---|---|
| "Erro 500", "Falha na requisição", "Ops!" | "Não conseguimos salvar. Tente de novo — se persistir, fale com o suporte." |
| "Clique aqui" | verbo + resultado: "Salvar rascunho", "Enviar pedido" |
| jargão interno ("disparar job de ingestão") | linguagem do usuário ("Processar os arquivos") |
| data/hora crua ISO | formato do usuário, com fuso explícito quando decisivo |

## 7. Performance percebida

| ❌ | ✅ | Severidade |
|---|---|---|
| `{lista.map((i) => <Linha key={index} …/>)}` em lista que reordena/filtra | `key={item.id}` estável | 🟡 (estado errado migra de linha) |
| `<img src>` sem dimensões | `width`/`height` + `loading="lazy"` (CLS) | 🟡 |
| import estático de rota pesada | `React.lazy`/dynamic import para rota raramente usada | 🟡 |
| efeito pesado no body do componente | memoizar o que mede caro; medir antes de otimizar | 🟡 |

## 8. Responsividade

| ❌ | ✅ |
|---|---|
| `width: 1200px` fixo em container | `max-width` + larguras fluidas (`%`, `rem`, `clamp()`) |
| breakpoint que esconde conteúdo em mobile | conteúdo reflow: mesma informação, layout adaptado |
| ignora área segura/notch | `env(safe-area-inset-*)` em bordas fixas |
| tabela larga sem escape | scroll horizontal próprio ou colunas prioritárias em mobile |

## 9. React idiomático

| ❌ | ✅ |
|---|---|
| duplicar estado derivado (`const [nomeUpper, setNomeUpper]`) | calcular no render: `const nomeUpper = nome.toUpperCase()` |
| `useEffect` para reagir a clique/submit | handler no evento; efeito é para sincronizar com o mundo externo |
| modal/estado de UI em context global | estado local o mais perto do uso possível |
