# Manual global — Economia de tokens no Claude

Manual portátil para aplicar em qualquer instalação do **Claude Code** (qualquer pessoa, projeto ou máquina). As otimizações vêm de uma análise real de ~15 mil requisições; os principais achados foram:

- **Modelo**: Opus era 97% do custo; trocar o padrão para Sonnet derruba ~80% do gasto (Opus custa 5x Sonnet).
- **Contexto**: a média era de 192 mil tokens por requisição; 63% do custo vinha de 14% das sessões (as com mais de 200 turnos). Cache read = 66% do custo.
- **Leituras**: 74% das chamadas de `Read` não usavam `offset`/`limit` (média de 91 KB contra 5 KB com limite), incluindo PDFs e imagens inteiros.
- **Sobrecarga fixa**: ~25 mil tokens por requisição só em definições de ferramentas (MCP) e catálogo de 60–80 skills (~2–7 mil tokens por sessão).

Nada aqui depende de um projeto específico: são regras de comportamento (CLAUDE.md) + configuração (settings.json) + rotina.

---

## Parte 1 — Claude Code: instalação em 5 minutos

### Onde ficam os arquivos

| Arquivo | Windows | macOS / Linux |
|---|---|---|
| Instruções globais | `C:\Users\<voce>\.claude\CLAUDE.md` | `~/.claude/CLAUDE.md` |
| Configurações globais | `C:\Users\<voce>\.claude\settings.json` | `~/.claude/settings.json` |

### Passo 1 — Backup

PowerShell:

```powershell
$c = "$env:USERPROFILE\.claude"
New-Item -ItemType Directory -Force $c | Out-Null
if (Test-Path "$c\CLAUDE.md")     { Copy-Item "$c\CLAUDE.md"     "$c\CLAUDE.md.bak-$(Get-Date -Format yyyyMMdd-HHmmss)" }
if (Test-Path "$c\settings.json") { Copy-Item "$c\settings.json" "$c\settings.json.bak-$(Get-Date -Format yyyyMMdd-HHmmss)" }
```

macOS / Linux:

```bash
mkdir -p ~/.claude
[ -f ~/.claude/CLAUDE.md ]     && cp ~/.claude/CLAUDE.md     ~/.claude/CLAUDE.md.bak-$(date +%F)
[ -f ~/.claude/settings.json ] && cp ~/.claude/settings.json ~/.claude/settings.json.bak-$(date +%F)
```

### Passo 2 — `CLAUDE.md` global

Crie/edite `~/.claude/CLAUDE.md` com o texto abaixo (vale para todos os projetos):

```md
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

Ajuste as linhas 3 e 4 se o seu trabalho for diferente (ex.: se você realmente quer que o Claude rode testes sozinho). O resto vale para qualquer área.

### Passo 3 — `settings.json` global

Abra `~/.claude/settings.json` e **mescle** as chaves abaixo no JSON existente (não substitua o arquivo; não crie um segundo `"skillOverrides"`). Se o arquivo não existir, crie com este conteúdo:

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
    "anthropic-skills:audio-editing": "off",
    "anthropic-skills:cartoon-audio-short": "off",
    "anthropic-skills:import-memory": "off"
  }
}
```

Observações:
- `"model": "sonnet"` é um alias válido; se a sua instalação usar um nome completo (ex.: `claude-sonnet-5-6`), pode manter o nome que já funciona — desde que não seja Opus.
- A lista de skills acima é um ponto de partida: **remove** o que você usa e **acrescenta** outras que apareçam no `/context all` e você nunca usa. Nomes de skills são os do catálogo; plugins usam o prefixo `plugin:skill`.
- Se você usa um plugin específico (ex.: geração de imagens), pode desligá-lo em `"enabledPlugins"` em vez de só desligar a skill.
- Se sua empresa gerencia o Claude Code (políticas de organização), o arquivo global pode ser sobrescrito por configurações corporativas.

Valide o JSON:

```powershell
# Windows
Get-Content "$env:USERPROFILE\.claude\settings.json" -Raw | ConvertFrom-Json | Out-Null; "JSON ok"
```

```bash
# macOS / Linux
python3 -c "import json,sys; json.load(open(sys.argv[1])); print('JSON ok')" ~/.claude/settings.json
```

### Passo 4 — Conferir numa sessão nova

Abra o Claude Code em qualquer pasta e rode:

| Comando | O que verificar |
|---|---|
| `/model` | Sonnet é o modelo padrão. |
| `/context` ou `/context all` | Quanto pesa System, CLAUDE.md, Skills, MCP e mensagens. |
| `/mcp` | Desligue servidores que você não está usando. |

Metas práticas: catálogo de skills em ~2 mil tokens (não 6–8 mil); em projeto com MCP, as definições de ferramentas devem cair bastante; `/context` no meio de uma tarefa deve ficar abaixo de ~80–100 mil tokens.

### Passo 5 — Rotina diária (o que mais economiza)

1. Tarefa nova = sessão nova: `/clear` ao concluir — e também no meio, se passar de ~25 turnos ou ~80k tokens.
2. Tarefa longa: peça um resumo curto (ou use a skill `handoff`) e continue em um chat novo.
3. Leia por trecho: sempre `offset`/`limit` (≤150 linhas); use `Grep`/`Glob`; nunca abra PDF/imagem inteiro nem cole logs/arquivos gigantes.
4. `/mcp` → desligue o que não está usando. Carregue skill só quando a tarefa pedir.
5. Não faça o Claude rodar testes/screenshots/dev server sem você pedir.
6. 1x por semana: monitore com `ccusage` (Parte 4).

---

## Parte 2 — Configuração por projeto (recomendado)

Repita nos projetos que você mais usa:

1. **`<projeto>/.claude/settings.json`** — só o que faz sentido naquele projeto. Exemplo:
   ```json
   {
     "skillOverrides": {
       "clips": "off",
       "short-editing": "off",
       "web-design-guidelines": "off"
     }
   }
   ```
   Mantenha ligadas as skills que o projeto usa de verdade (ex.: skills de domínio, ciência, clínica, design).
2. **`<projeto>/CLAUDE.md`** — mantenha curto (idealmente <40 linhas). Inclua as 3 regras que mais pesam:
   ```md
   - Modelo padrao Sonnet; Opus so sob pedido ou arquitetura/revisao dificil.
   - Sessao curta: /clear ao concluir e a cada ~25 turnos ou ~80k tokens; tarefa longa -> resumo/handoff em chat novo.
   - Read sempre com offset/limit (<=150 linhas); nunca ler PDF/imagem inteiro; usar Grep/Glob.
   ```
3. **MCP**: rode `/mcp` no projeto e desative servidores sem uso (navegador, terminal, visualização, artifacts, conectores como Notion, computer-use etc.). Isso costuma poupar 15–20 mil tokens de schema por requisição.
4. **Subagentes** (se usar): deixe o modelo barato para busca/leitura (haiku/sonnet) e sonnet para implementação; reserve Opus para arquitetura/revisão difícil.

---

## Parte 3 — Claude.ai, app desktop e outros chats

Os arquivos do Claude Code não valem para o Claude web/desktop. Lá, cole o bloco abaixo nas **Custom Instructions** ou nas **instruções de um Projeto**:

```md
Regras fixas para todas as conversas:
- Respostas curtas e diretas; sem resumos longos do que já foi feito.
- Uma tarefa por conversa: quando terminar, eu abro um chat novo. Se a tarefa for longa, resuma o estado em até 10 linhas antes de continuar.
- Antes de ler arquivos grandes, peça só o trecho necessário; não cole arquivos/logs inteiros.
- Não anexar PDF/imagem inteiro sem necessidade; preferir trechos de texto.
- Não usar ferramentas nem fazer verificações extras sem eu pedir.
- Ao final de cada tarefa, lembrar: "use /clear antes da próxima" (ou "abra um chat novo").
```

Dicas específicas de Claude.ai/desktop:
- **Conversa nova por tarefa** (o histórico inteiro é reenviado a cada mensagem; conversa longa = custo quadrático).
- Evite anexar arquivos grandes que você não vai usar; prefira colar trechos ou pedir busca no arquivo.
- Em Projetos, mantenha só o conhecimento essencial; remova arquivos desatualizados.
- Peça respostas curtas (o modelo obedece bem a "responda em 5 linhas").

---

## Parte 4 — Monitoramento

### `ccusage` (gasto por dia/modelo/sessão)

Ferramenta de terceiros que lê os registros locais do Claude Code (`~/.claude/projects`), sem gastar tokens de contexto:

```bash
npx ccusage@latest daily --breakdown
npx ccusage@latest session
```

`npx` baixa e executa sob demanda, sem instalação global. Rode 1x por semana; se aparecerem sessões com centenas de requisições ou custo/requisição alto, aplique `/clear` mais cedo e revise `/mcp` e o catálogo de skills.

### `/context` (o que está no contexto agora)

Rode no meio de tarefas longas. Se o total passar de ~80–100k tokens, faça `/compact` ou abra um chat novo com resumo. Use `/context all` para ver skills e arquivos que mais pesam.

### `/model`

Confirme que está em Sonnet antes de começar. Troque para Opus só de forma consciente (`/model opus`) em decisões realmente difíceis — e volte para Sonnet depois.

---

## Parte 5 — Aplicar automaticamente com um prompt

Se preferir, copie este prompt e cole numa sessão do Claude Code (ele mesmo faz backup e aplica):

```text
Aplique a configuração global de economia de tokens neste computador:
1. Faça backup de ~/.claude/CLAUDE.md e ~/.claude/settings.json (sufixo .bak-<data>) se existirem.
2. Crie/atualize ~/.claude/CLAUDE.md mantendo o conteúdo atual que não seja de economia e adicionando a seção:
   - Modelo padrao Sonnet; Opus so quando pedido explicitamente ou para arquitetura/revisao dificil. Conferir com /model.
   - Sessao curta: /clear ao concluir e ao passar de ~25 turnos ou ~80k tokens; tarefa longa -> resumo curto e novo chat (skill handoff).
   - NUNCA tirar print/screenshot do navegador ou da tela sem pedido explicito; layout se confere por codigo/DOM/curl.
   - NAO rodar testes, browser, dev server nem scripts temporarios sem o usuario pedir.
   - Read sempre com offset/limit (<=150 linhas); proibido ler PDF/imagem inteiro e abrir .png/.jpg/.pdf sem pedido; preferir Grep/Glob e nunca abrir node_modules/dist.
   - Rodar build/lint uma unica vez no fim, so se mudou codigo.
   - Nao habilitar MCP/skills/plugins sem uso; rodar /context e /mcp para ver o que pesa e manter o catalogo de skills enxuto.
   - Nao colar arquivos/logs gigantes: usar trechos ou pedir resumo.
3. Em ~/.claude/settings.json (caso exista, mescle sem apagar outras chaves): ajuste "model" para "sonnet" se estiver opus, e adicione em "skillOverrides" os itens ausentes desta lista como "off": clips, short-editing, ponytail, ui-ux-pro-max, keybindings-help, simplify, loop, schedule, eval-builder, plugin-authoring, run, init, fewer-permission-prompts, claude-approvals, anthropic-skills:audio-editing, anthropic-skills:cartoon-audio-short, anthropic-skills:import-memory. Nao desative skills que eu uso (pergunte se estiver em duvida).
4. Valide o JSON. Mostre o que mudou e o caminho dos backups. Nao mexa em mais nada.
```

---

## Parte 6 — Problemas comuns

- **JSON inválido**: restaure o `.bak` e refaça com atenção às vírgulas; valide com o comando do Passo 3.
- **Skill não desligou**: o nome precisa ser exatamente o do catálogo (`/context all`); plugins usam prefixo `plugin:skill`.
- **Continua carregando MCP**: rode `/mcp` em cada projeto; conectores de conta podem ser gerenciados nas configurações do app.
- **Modelo voltou para Opus**: confira `/model` e, se houver `settings.local.json` ou configuração de projeto/empresa com `"model": "opus"`, ajuste lá também.
- **Custo em assinatura**: os valores em US$ são preço de tabela; na assinatura o que importa é a cota, mas os pesos relativos (Opus, contexto longo, sessões gigantes) são os mesmos.
- **Regras ignoradas**: `CLAUDE.md` é carregado automaticamente, mas o modelo pode flexibilizar. Regras curtas, imperativas e no início do arquivo funcionam melhor; se você precisa de garantia, use hooks/permissões do Claude Code.

---

## Checklist final

- [ ] Backup de `~/.claude/CLAUDE.md` e `~/.claude/settings.json`
- [ ] `CLAUDE.md` global com as 8 regras de economia
- [ ] `settings.json` global com `model` Sonnet + `skillOverrides` dos não usados (JSON validado)
- [ ] `/model` confirma Sonnet; `/context` mostra catálogo de skills enxuto
- [ ] `/mcp` sem servidores não usados nos projetos principais
- [ ] `.claude/settings.json` e `CLAUDE.md` por projeto (quando fizer sentido)
- [ ] Rotina: `/clear` a cada tarefa/~25 turnos, `Read` com limite, sem colar arquivo gigante
- [ ] `npx ccusage@latest daily --breakdown` rodando 1x/semana
