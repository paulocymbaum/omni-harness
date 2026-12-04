# ADR-0001 — Suporte ao Cursor (Grok Build) via import de hooks do Claude Code

Status: DECIDIDA
Data: 2026-12-04
Entrega: suporte-cursor

## Contexto
O Cursor (Agents Window, docs em docs.grok.com/build) importa nativamente hooks no protocolo do
Claude Code: lê `.claude/settings.json` (setting "Include Third-Party Plugins, Skills, and Other
Configs", ligado por default) e mapeia `PreToolUse/PostToolUse/Stop/SessionStart/...`,
aceitando `hookSpecificOutput.permissionDecision`, `updatedInput`, exit 2 e `timeout` por hook
(docs: reference/third-party-hooks). O harness já mantém todos os hooks do motor nesse protocolo
(`quality/hooks/pre-bash-dispatch.mjs`, `post-edit.mjs`, `stop.mjs` etc.), então o motor inteiro
funciona no Cursor sem ponte nova. Faltam: (1) registro do host como dado em `quality/lib/hosts.mjs`
(padronização R-distribuição), (2) carrier de instruções no formato nativo `.cursor/rules/*.mdc`
(o Agents Window ignora `.md`; exige frontmatter `description`/`alwaysApply`), e (3) ajustes de
matcher no settings.json porque o Cursor mapeia nomes de ferramentas (Bash→Shell, Edit→Write).

## Decisão
Tier 0: Cursor consome os hooks do Claude Code via Third-Party Imports (zero arquivo de hook novo);
o host `cursor` entra como dado em `quality/lib/hosts.mjs` com carrier `.cursor/rules/omni-harness.mdc`
(com suporte a frontmatter no `carrierFor`) e os matchers do `.claude/settings.json` ganham `Shell`
(Bash→Shell) e perdem o matcher restrito do SessionStart. Tier 1 (`.cursor/hooks.json` nativo) fica
como plano B documentado, acionado só se a homologação mostrar gap real (ex.: necessidade de `failClosed`).

## Alternativas consideradas
- Tier 1 direto: `.cursor/hooks.json` nativo com ponte própria (padrão do plugin OpenCode) — duplica
  ponto de entrada dos mesmos scripts e quebra com o vendor mudando o schema sem ganho imediato.
- Só carrier (como VS Code/Kiro) — desperdiça a compatibilidade nativa de hooks: guardas (gitflow,
  busca, backlog) e autofix deixariam de bloquear no host que hoje tem o melhor suporte ao protocolo.
- Não registrar o cursor em `hosts.mjs` — quebra a padronização (todo host é dado no registro +
  gates R-PROVEDORES) e o `harness-init` não o instalaría.

## Consequências
- Positivas: motor inteiro (guardas, autofix, gates de sessão, rtk) ativo no Cursor sem código de
  ponte novo; host vira dado; ajuste de vendor é override em `quality/hosts.json`.
- Negativas / ônus aceitos: depende do setting Third-Party Imports ficar ligado (default ON);
  `SubagentStop` com nomes de agentes do Claude não dispara no Cursor (subagents próprios) — gap
  documentado, não bloqueante; fail-closed do Agents Window em resposta malformada exige hooks
  sempre com JSON válido (já coberto pelos testes existentes).

## Referências
- Docs do vendor: https://docs.grok.com/build/agents-window/reference/third-party-hooks e .../hooks.md
- ADR da padronização de hosts: `quality/lib/hosts.mjs` (R-distribuição, R-pendência) e
  `quality/test/ide-providers.test.mjs` (R-PROVEDORES)
- Plano da sessão: branch `feat/suporte-cursor` (F0–F6)
