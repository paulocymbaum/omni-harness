# Checklist de acessibilidade web (WCAG-prático)

Verificação ponto a ponto, na ordem em que um usuário real sente. Cada item é verificável lendo o
código; o que exige runtime (contraste medido, navegação de verdade) está marcado ⚠️ **meça antes
de afirmar**. Fonte: WCAG 2.1/2.2 (nível AA como referência) — cite o critério no achado.

## Teclado (Operar)

- [ ] Todo elemento clicável é `<button>`, `<a href>` ou tem `tabIndex` justificado — sem `div` clicável 🔴 (2.1.1)
- [ ] Ordem de tab faz sentido visual (DOM segue a leitura; sem `tabIndex` positivo solto) 🟡 (2.4.3)
- [ ] Nenhum `outline: none` sem `:focus-visible` estilizado no lugar 🔴 (2.4.7)
- [ ] Modal: foco entra nele, fica preso, `Escape` fecha e foco volta ao gatilho 🔴 (2.4.3)
- [ ] Sem atalho/trap que prende o teclado (slider, datepicker custom) 🟡
- ⚠️ Meça: percorrer a tela só com Tab/Shift+Tab/Enter/Espaço.

## Leitor de tela (Perceber/Robusto)

- [ ] `img` com `alt` descritivo (ou `alt=""` se decorativa) 🔴 (1.1.1)
- [ ] Ícone sozinho tem `aria-label`; ícone + texto dispensa label duplicado 🔴 (1.1.1)
- [ ] Landmarks presentes: `<main>`, `<nav>`, `<header>` — um `<main>` por página 🟡 (1.3.6)
- [ ] Headings em hierarquia sem pular nível (`h1 → h2 → h3`) 🟡 (1.3.1)
- [ ] Widget custom (accordion, tab, dropdown) expõe estado: `aria-expanded`, `aria-selected`, `aria-controls` 🔴 (4.1.2)
- [ ] Regiões que atualizam sozinhas (toast, contagem, resultado) têm `aria-live="polite"` 🟡 (4.1.3)
- [ ] `<html lang="pt-BR">` (ou idioma correto por página) 🔴 (3.1.1)

## Visual (Perceber)

- [ ] Contraste texto normal ≥ 4.5:1; texto grande (≥24px ou negrito) ≥ 3:1 ⚠️ meça 🔴 (1.4.3)
- [ ] Informação nunca só por cor ("campo em vermelho" + texto/mensagem) 🔴 (1.4.1)
- [ ] Zoom 200% mantém conteúdo legível e sem corte 🟡 (1.4.4)
- [ ] Alvo de toque ≥ 44×44px (recomendado); mínimo WCAG 2.2: 24×24px ⚠️ meça 🟡 (2.5.8)
- [ ] `prefers-reduced-motion` respeitado em animações longas 🟡 (2.3.3)

## Formulários (Entender)

- [ ] Todo input tem `<label>` associado (`htmlFor`/`id`) — placeholder não é label 🔴 (3.3.2)
- [ ] Erro de campo: mensagem texto + ligada por `aria-describedby` + foco levado ao primeiro erro 🔴 (3.3.1)
- [ ] Erro diz **o que** falta e **como** corrigir, com exemplo quando ajuda 🔴 (3.3.3)
- [ ] `type`/`inputmode`/`autocomplete` corretos no campo 🟡 (1.3.5)
- [ ] Campos obrigatórios indicados por texto, não só asterisco vermelho 🟡

## Robustez

- [ ] Nenhum `role` inventado conflitando com HTML nativo (`role="button"` em `<button>` é ruído) 🟡 (4.1.2)
- [ ] Conteúdo dinâmico inserido fora de `aria-live` tem mecanismo alternativo 🟡
- [ ] Testes/E2E usam papel e rótulo acessíveis (`getByRole`), não só classe/CSS 🟢
