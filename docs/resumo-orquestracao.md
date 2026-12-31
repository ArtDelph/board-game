# Resumo da orquestração (31/12/2026)

## Publicados
| No site | Expansões | Ficou de fora |
|---|---|---|
| Root | Conspiração dos Corvos, 6 Malandros, mapas de inverno, lago e montanha, marcos | demais facções e um marco |
| Sky Team | 35 cenários (14 transcritos, 20 nossos), cartas de habilidade | — |
| Flamecraft Duals | chafariz, mimos, solo | 3 mimos deduzidos (Joia, Floreio, Alfaiate) |
| Flamecraft | Dragons & Dragons (3 módulos incompletos), Sew Cute, 11 de 18 escamas, Cofre do Dragão | Dragons of the Past, 13 lojas, 11 híbridos, 4 companheiros, 7 escamas |
| Catan com Expansões | 5-6, Navegadores, Cidades e Cavaleiros, Mercadores, Exploradores | Covis/Peixe/Completo escondidos (números das fichas não confirmados) |
| Wingspan | Europa, Oceania (sem néctar), Ásia, Américas | néctar, 6-7 jogadores, solo das Américas |
| Bang! | todas as que têm texto confirmado, mais promos, Cactus (efeito não oficial) e Gag | ver "Simplificações" em docs/bang.md |
| Bomb Busters | 30 missões próprias e 39 oficiais | oficiais 19, 30, 42 e 43–66, The Pro Kit |

## Não publicado
- **Pacts:** sem o manual oficial; baralho, mapa e fichas são suposições. Pasta pronta no PC (não commitada). Coloque o PDF em `assets/originais/pacts/`.

## Conferir
- Nenhum jogo novo foi visto em navegador: layout e cliques não testados.
- Valores de cartas de Flamecraft, Flamecraft Duals e Wingspan são nossos (os manuais não listam).
- Arte: as cartas do Bang! e as aves das Américas do Wingspan entraram depois (`4914743`). As aves de Europa, Oceania e Ásia têm desenho bem mais simples e não foram abertas para conferir.
- O repositório é público e agora contém as cartas traduzidas do Root em `assets/originais/root/`.
- `assets/originais/wildventure/` segue fora do git, como estava.

## Publicação
Push `741b185..5e9c966`. Vercel: sucesso. Servidor (Render) conferido: lista os 7 jogos novos. Antes do push: build ok e 1.645 testes passando e 4 falhas esperadas (1.649 no total).
Depois das salas de teste no servidor (7 jogos novos e Sky Team, com opções: todas criadas), um segundo push levou a arte do Wingspan.
