# Fila da orquestração (iniciada 2026-12-30)

Pedido: montar cada jogo em sessão própria, com expansões oficiais, testes e correções; arte pelo Codex (via Orca); ao fim, commit, push na `main`, resumo e desligar o PC.

## Regras para as sessões
- Só escrever em `games/<id>/`, `src/games/<id>/`, `assets/<id>/`, `docs/<id>.md`.
- Arquivos compartilhados (registro) são só da orquestradora.
- Sessão não faz commit, push nem desliga nada.

## Fila (2-3 por vez)
| Jogo | id | Sessão | Estado |
|---|---|---|---|
| Sky Team (cenários) | skyteam | Fases da equipe Sky | pronto, falta commit |
| Root | root | ? (perguntado a "Envio de cartas") | motor feito; falta tela, ajuda, testes |
| Pacts | pacts | | a iniciar |
| Flamecraft Duals | flamecraftduals | | a iniciar |
| Bomb Busters | bombbusters | | a iniciar |
| Bang! + todas as expansões | bang | | a iniciar |
| Flamecraft + expansões | flamecraft | | a iniciar |
| Catan + expansões | catan | | a iniciar |
| Wingspan + expansões | wingspan | | a iniciar |

## Antes de desligar
Todas as sessões terminadas, `npm run verificar` e `npm run build` ok, push e deploy no ar, resumo salvo em `docs/resumo-orquestracao.md`, `shutdown /s /t 300`.
