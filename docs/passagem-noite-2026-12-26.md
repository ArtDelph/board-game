# Passagem da noite de 26/12/2026

Trabalho pedido pelo Arthur até as 5:00 (ou até acabar a cota da semana). **Tudo em commit local, sem push: quem publica é ele, de manhã.**

## Pedidos
1. Todos os jogos funcionando bem, sem erros. Testes, navegador, prints e servidor de teste estão liberados.
2. Visual no celular, com um agente só para isso.
3. Jogos novos, fora do padrão.
4. Juntar o trabalho das outras sessões e commitar as anotações.
5. Melhorar os grupos e a organização do site: fácil jogar em grupo e alternar entre jogos.
6. Deixar o site otimizado.

Não usar a ferramenta advisor.

## Pronto
- Sete jogos do dia 25 (Impostor, Stop, Elo, Rabisco, Mochilão, Detetive, Imobiliária): travas e visual.
- Monumentos, que veio da sessão "Melhorias no site", integrado.
- Grupos: `server/grupos.ts`, `src/Grupo.tsx`, `src/EscolherJogo.tsx`, `src/GrupoBarra.tsx`, `src/grupoApi.ts`, `src/grupoJogo.ts`. Início dividido por tipo em `src/Lobby.tsx`.

## Falta
- [ ] Conferir os grupos no navegador com 3 pessoas: entrar, escolher, trocar no meio, líder sumir, sala avulsa virar grupo, celular e modo noturno.
- [ ] Receber o resultado do agente do celular, que edita só `src/games/**` (menos `mesa.tsx`, `chat.tsx`, `voz.tsx`, `clientes.ts`). Até ele acabar, não mexer nem commitar esses arquivos.
- [ ] Partida simulada em todos os jogos. Pista: Exploding Kittens com o baralho Zombie pode nunca acabar; conferir a regra oficial antes de mudar.
- [ ] Otimização: `voz` 572 KB, `index` 420 KB e PNGs de 400 a 900 KB (capas do Exploding Kittens e do Unstable, verso, cartas). Medir antes e depois.
- [ ] Jogo novo fora do padrão, pela skill `novo-jogo`.
- [ ] Testes completos, `npm run build` e commit final.

## Cuidados
- `npm run server` usa o banco de produção. Para testar, servidor em memória: `npx tsx "C:/Users/ARTHU/AppData/Local/Temp/claude/s/887677315308/scratchpad/prova/srv.mts"` (porta 8000, partidas prontas, credencial `x`). Ele não tem as rotas de grupo; incluir `rotasGrupos` para testar grupos.
- Não commitar `55 th/` (outro projeto), `.serena/` nem `.claude/launch.json`.
- Nenhum elemento da tela pode cobrir outro.

## Atualização (sessão do Orca "Jogo Everything Ever" assumiu; a anterior foi encerrada)
Pedidos somados: rodar sem parar; agente de UI no celular; personalizações no site; jogos novos (pesquisar os melhores; originais, nome e cartas próprios, incluindo o "Diz Aí!", no estilo de Everything Ever); melhorar grupos e troca de jogo; testar os jogos; UI boa; usar Codex e Antigravity (arte com Nano Banana onde a arte importa).
Estado: 612 testes e tipos passaram; correção do grupo e ajustes de celular commitados; servidores 8200/5175 desligados.

## Fila do ciclo contínuo (buscar melhorias e jogos, aplicar, repetir)
1. [x] "Diz Aí!" (games/dizai): falta conferir na tela.
2. [ ] Integrar agentes (celular, grupos, personalização) e achados do Codex (~/.cache/bg-noite/codex/revisao.md).
3. [ ] "Termômetro": festa, equipe adivinha a posição numa escala pela dica (temas próprios).
4. [x] "Balaio" (games/balaio): falta conferir na tela. Revisão do Antigravity em ~/.cache/bg-noite/codex/agy-revisao.md.
5. [ ] Otimização (voz, index, PNGs grandes), partidas simuladas, testes e build finais.

## Jogos pedidos, um de cada vez ("pode ir criando aos poucos")
Todos com nome, cartas, textos e arte próprios.
- Feitos também: Quintal e Última! (com modo "Sem dó"); telas por conferir.
- Próximo, quando esses forem integrados: Grampo (equipes, códigos e interceptação).
- Depois: outros entre os mais votados do BoardGameGeek (a página recusou acesso automático), um por vez.
- Feitos: Quatro em Linha, Duvido! (as respostas vão no pacote do navegador; aceito para site privado).
- Também na fila, um por vez: Grampo, "Quem Será?" (estilo Cara a Cara, personagens próprios) e "Fileira" (estilo Sequence, baralho francês, cinco em linha).
- Pedidos novos (nomes e arte próprios): 1º "Cruzamento" (estilo Entre Linhas/Cross Clues) e "Passo!" (No Thanks!), em construção; depois "Meio a Meio" (Splito: 3-8, escolha simultânea, cada carta vai para a zona dividida com o vizinho da esquerda ou direita; objetivos por zona) e "Ziquizira" (Mojo: descarte; valor maior compra, igual joga de novo; com 3 cartas ficam viradas; menor pontuação vence). Depois, os de docs/proximos-jogos.md.

## Fechamento
Todos os jogos pedidos feitos e em commit local; agentes encerrados. Falta: `npm install`, reiniciar o servidor, conferir nas telas (os jogos do fim da fila não passaram pelo navegador), celular de verdade, e o push (só o Arthur).

## Segunda leva (26/12, manhã)

Jogos novos (nome no site ← inspiração): Termômetro ← Wavelength; Pista Única ← Just One; Varal do Arraial ← Hanabi; Xepa ← Splendor; Beira-Rio ← Carcassonne; Igarapé ← The Crew; Viação ← Ticket to Ride; Arraial ← Catan; Quitutes ← Sushi Go; Encantados ← King of Tokyo; Barracão ← Dominion.

- Melhorias de `docs/melhorias.md`: 1-18 e 20 feitas. A 19 (avisos no celular) depende do dono: chaves VAPID no Render, tabela no banco e dependência nova.
- Capas novas (Nano Banana) em 12 jogos; faltam as demais (cota). Ninguém olhou as imagens.
- Antes de testar: `npm install` (dicionário e `uqr`) e reiniciar `npm run server`. Nada publicado.
- Sem conferir: aparelho real, voz/câmera, contas, pausa, aparência e som.
- Conferidor de telas no celular: `node tools/celular/conferir.mjs [jogo]`.
- A pedido do dono, o site exibe os nomes originais dos jogos (ids, pastas e código seguem os antigos; os antigos valem na busca).
