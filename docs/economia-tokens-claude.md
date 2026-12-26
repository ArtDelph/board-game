# Economia de tokens no Claude — kit portátil + tutorial

Baseado no diagnóstico de 14/11 a 21/12/2026 (127 sessões, 14.812 requisições, ~US$ 5.749 a preço de tabela):
96,9% do custo foi Opus; cache read = 66,6% do custo; contexto médio de **192 mil tokens/requisição**;
18 sessões com >200 req = 63,4% do custo; 73,8% dos `Read` foram sem `offset`/`limit`;
catálogo de até 61 skills (~5,8 mil tokens/sessão) e ~25 mil tokens/req de schemas de ferramentas nos projetos com MCP.

As mudanças abaixo valem para **qualquer instalação do Claude Code** (qualquer projeto/máquina) e a seção 3 traz a versão para Claude.ai/desktop.

---

## 1. O que aplicar

### 1.1 `~/.claude/CLAUDE.md` (global — vale em todos os projetos)

- Windows: `C:\Users\<voce>\.claude\CLAUDE.md`
- macOS/Linux: `~/.claude/CLAUDE.md`

Conteúdo sugerido (mantenha o bloco `# graphify` se você usa; remova-o se não usa):

```md
# graphify
- **graphify** (`~/.claude/skills/graphify/SKILL.md`) - any input to knowledge graph. Trigger: `/graphify`
When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

# Economia de token (todas as sessoes)
- Modelo padrao Sonnet; Opus so quando pedido explicitamente ou para arquitetura/revisao dificil. Conferir com /model.
- Sessao curta: /clear ao concluir e ao passar de ~25 turnos ou ~80k tokens; tarefa longa -> resumo curto e novo chat (skill handoff).
- NUNCA tirar print/screenshot do navegador ou da tela (Playwright, Puppeteer, ferramenta de browser ou script de captura). Layout se confere por codigo/DOM/curl. Excecao so com pedido explicito do usuario.
- NAO rodar testes, browser, dev server nem scripts temporarios de verificacao sem o usuario pedir.
- Read sempre com offset/limit (<=150 linhas); proibido ler PDF/imagem inteiro e abrir .png/.jpg/.pdf sem pedido; preferir Grep/Glob e nunca abrir node_modules/dist.
- Rodar build/lint uma unica vez no fim, so se mudou codigo.
- Nao habilitar MCP/skills/plugins sem uso; rodar /context e /mcp para ver o que pesa e manter o catalogo de skills enxuto.
- Nao colar arquivos/logs gigantes: usar trechos ou pedir resumo.
```

### 1.2 `~/.claude/settings.json` (mesclar, não substituir)

Adicione/ajuste as chaves abaixo **dentro do JSON existente** (não crie um segundo `"skillOverrides"`).
Os nomes são os que aparecem no catálogo de skills (`/context all` mostra os nomes exatos):

```json
{
  "model": "sonnet",
  "skillOverrides": {
    "clips": "off",
    "short-editing": "off",
    "ponytail": "off",
    "ui-ux-pro-max": "off",
    "keybindings-help": "off",
    "simplify": "off",
    "loop": "off",
    "schedule": "off",
    "eval-builder": "off",
    "plugin-authoring": "off",
    "run": "off",
    "init": "off",
    "fewer-permission-prompts": "off",
    "claude-approvals": "off",
    "orca-native-chat:orca-chat-visuals": "off",
    "anidoodle:anidoodle": "off",
    "anthropic-skills:audio-editing": "off",
    "anthropic-skills:cartoon-audio-short": "off",
    "anthropic-skills:import-memory": "off"
  }
}
```

Notas:
- `model`: se a sua instalação já usa um nome completo (ex.: `claude-sonnet-5-6`), mantenha o que já funciona; o importante é não deixar Opus como padrão.
- **Não desative** skills de projeto que você usa: no Data-SuS ficam ligadas as `clinical-*`, `scientific-*`, `statistical-*`, `paper-lookup`, `citation-management`, `literature-review`, `database-lookup`, `research-lookup`, `hypothesis-generation`, `experimental-design`, `peer-review`, `infographics`, `scientific-slides`, `scientific-schematics`, `markdown-mermaid-writing`, `frontend-design`, `hyperframes`, `find-skills`, `built-in-browser`, `dataviz`, `claude-api`, `security-review`, `update-config`, `skill-creator`.
- Se você realmente usa alguma da lista acima (ex.: `/ponytail`, `/loop`), remova-a dos overrides.
- Plugins: se não usa o plugin `anidoodle`, pode removê-lo de `enabledPlugins` em vez de só desligar a skill.
- Valide o JSON depois de editar (Passo 2 do tutorial).

### 1.3 Por projeto (recomendado)

1. **`.claude/settings.json` local**: copie/adapte só os overrides que fazem sentido para aquele projeto. Exemplo mínimo:
   ```json
   {
     "skillOverrides": {
       "clips": "off",
       "short-editing": "off",
       "orca-cli": "off",
       "web-design-guidelines": "off"
     }
   }
   ```
   O Board Game já tem `.claude/settings.json` com ~42 overrides (inclui skills de conta/design/ciência desligadas). Pode copiar para projetos web, mas **nunca** para o Data-SuS (que usa as skills científicas/clínicas).
2. **MCP**: em cada projeto rode `/mcp` e desative servidores que você não está usando naquele momento. Nos outros projetos, os que mais pesaram foram `Claude_Browser`, `terminal`, `visualize`, `claude-artifacts`, Notion (`1a59c906-...`), `computer-use` e `ccd_*`. Isso costuma tirar 15–20 mil tokens de schema por requisição. O Board Game já está sem MCP.
3. **`.claude/CLAUDE.md` do projeto**: mantenha curto e com as mesmas regras (ver seção 2, Passo 4). O Board Game já está atualizado em 28 linhas.
4. **Opcional — agentes**: `.claude/agents/frontend.md` está como `model: opus`; trocar para `model: sonnet` reduz custo em UI. `animacao`/`arte`/`arquiteto`/`regras` podem ficar em opus (chamados raramente).

### 1.4 Rotina diária (é o que mais economiza)

1. Comece com Sonnet (`/model` para confirmar).
2. Tarefa nova = sessão nova (`/clear`). Nunca emende tarefa não relacionada.
3. A cada ~25 turnos ou se `/context` passar de ~80k tokens: `/compact`; se a tarefa continua em outro chat, use a skill `handoff` antes.
4. Leia sempre com `offset`/`limit` (≤150 linhas); use `Grep`; não abra PDF/imagem inteiro; não cole logs/arquivos grandes.
5. `/mcp` → desligue servidores sem uso; carregue skill só quando a tarefa pedir.
6. 1x por semana rode `npx ccusage@latest daily --breakdown` (seção 2, Passo 5) e revise sessões longas.

---

## 2. Tutorial de instalação

Os caminhos abaixo são do Windows (PowerShell). Em macOS/Linux, troque `$env:USERPROFILE\.claude` por `~/.claude`.

### Passo 0 — Backup

```powershell
$c = "$env:USERPROFILE\.claude"
Copy-Item "$c\CLAUDE.md" "$c\CLAUDE.md.bak-$(Get-Date -Format yyyyMMdd-HHmmss)"
Copy-Item "$c\settings.json" "$c\settings.json.bak-$(Get-Date -Format yyyyMMdd-HHmmss)"
```

Em bash:

```bash
cp ~/.claude/CLAUDE.md ~/.claude/CLAUDE.md.bak-$(date +%F)
cp ~/.claude/settings.json ~/.claude/settings.json.bak-$(date +%F)
```

### Passo 1 — Atualizar o `CLAUDE.md` global

```powershell
notepad "$env:USERPROFILE\.claude\CLAUDE.md"
```

Cole o bloco de 1.1 (preservando o `# graphify` se usar), salve e feche.

### Passo 2 — Atualizar o `settings.json` global

```powershell
notepad "$env:USERPROFILE\.claude\settings.json"
```

1. Se já existir `"skillOverrides": { ... }`, acrescente as linhas da lista **dentro** desse objeto (vírgulas entre chaves).
2. Se existir `"model"`, mantenha o valor atual se já for Sonnet; senão ajuste.
3. Valide (se der erro, restaure o backup do Passo 0):

```powershell
Get-Content "$env:USERPROFILE\.claude\settings.json" -Raw | ConvertFrom-Json | Out-Null; "JSON ok"
```

### Passo 3 — Conferir numa sessão nova

Abra o Claude Code em qualquer projeto e rode:

- `/model` — confirme Sonnet como padrão.
- `/context` (ou `/context all`) — veja quanto pesa System, CLAUDE.md, Skills, MCP e mensagens.
- `/mcp` — desligue servidores que não usa.

Se o catálogo de skills ainda estiver grande (acima de ~2–3 mil tokens), adicione em `skillOverrides` os nomes exatos que aparecem no `/context all` e que você não usa.

### Passo 4 — Ajustar cada projeto (repita nos principais)

1. Crie/edite `<projeto>/.claude/settings.json` com os overrides locais (exemplo em 1.3). Não copie o do Board Game para o Data-SuS.
2. Rode `/mcp` no projeto e desative MCP que você não está usando ali.
3. No `<projeto>/CLAUDE.md`, garanta estas 3 regras no topo (o Board Game já tem):
   ```md
   - Modelo padrao Sonnet; Opus so sob pedido ou arquitetura/revisao dificil.
   - Sessao curta: /clear ao concluir e a cada ~25 turnos ou ~80k tokens; tarefa longa -> resumo/handoff em chat novo.
   - Read sempre com offset/limit (<=150 linhas); nunca ler PDF/imagem inteiro; usar Grep/Glob.
   ```
4. (Opcional) Em `.claude/agents/frontend.md`, troque `model: opus` por `model: sonnet`.

### Passo 5 — Monitorar o gasto

Sem instalar nada globalmente:

```powershell
npx ccusage@latest daily --breakdown
npx ccusage@latest session
```

`ccusage` lê de `~/.claude/projects` (mesma base do diagnóstico deste documento) e mostra tokens/custo por dia, modelo e sessão. Use 1x por semana e sempre que o custo subir.

### Passo 6 — Verificação de que funcionou

Numa sessão nova, depois de ~10 turnos:

- `/context` deve mostrar contexto total bem abaixo do que você via antes (o alvo prático é ficar ≤80–100k tokens no meio da tarefa).
- O catálogo de skills deve listar só o que você usa (~2 mil tokens em vez de ~6 mil).
- Em projeto com MCP, a linha de tool definitions deve cair (ou desaparecer).
- `npx ccusage@latest session` não deve mais mostrar sessões de 500–800 requisições.

### Problemas comuns

- **JSON inválido**: `ConvertFrom-Json` acusa erro → restaure o `.bak` do Passo 0 e refaça com atenção às vírgulas.
- **Skill não desligou**: o nome precisa ser exatamente o do catálogo (`/context all`); plugins usam prefixo `plugin:skill`.
- **Claude.ai / app desktop** (fora do Claude Code): esses dois arquivos não valem. Cole na seção de instruções do Projeto (ou nas Custom Instructions) o bloco curto da seção 3.
- **Custo em assinatura**: os valores em US$ são preço de tabela; numa assinatura o que importa é a cota, mas os pesos relativos (Opus, contexto longo, sessões gigantes) são os mesmos.

---

## 3. Versão para Claude.ai / desktop (sem arquivos)

Cole nas "Instruções do projeto" / "Custom Instructions":

```md
Regras fixas para todas as conversas:
- Respostas curtas e diretas; sem resumos longos do que já foi feito.
- Uma tarefa por conversa: quando terminar, eu abro um chat novo. Se a tarefa for longa, resuma o estado em até 10 linhas antes de continuar.
- Antes de ler arquivos grandes, peça só o trecho necessário; não cole arquivos/logs inteiros.
- Não anexar PDF/imagem inteiro sem necessidade; preferir trechos de texto.
- Não usar ferramentas nem fazer verificações extras sem eu pedir.
- Ao final de cada tarefa, lembrar: "use /clear antes da próxima" (ou "abra um chat novo").
```

---

## 4. Checklist rápido

- [ ] Backup de `~/.claude/CLAUDE.md` e `~/.claude/settings.json`
- [ ] `CLAUDE.md` global com as 8 regras de economia
- [ ] `settings.json` global com Sonnet + `skillOverrides` dos não usados (JSON validado)
- [ ] `/model` confirma Sonnet; `/context` mostra catálogo enxuto
- [ ] `/mcp` sem servidores não usados nos projetos principais
- [ ] Data-SuS preserva skills clínicas/científicas
- [ ] `npx ccusage@latest daily --breakdown` rodando 1x/semana
- [ ] Rotina: `/clear` a cada tarefa/~25 turnos, `Read` com limite, sem colar arquivo gigante
