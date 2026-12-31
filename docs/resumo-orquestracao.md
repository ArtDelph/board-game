# Resumo da orquestração (31/12/2026)

## Publicados
| No site | Modelo | Expansões | Ficou de fora |
|---|---|---|---|
| Root | Root | Conspiração dos Corvos, 6 Malandros | mapa de inverno e demais facções (faltam os tabuleiros) |
| Sky Team | (já existia) | 35 cenários (14 transcritos, 20 nossos) | cartas de habilidade |
| Vila Fornalha | Flamecraft Duals | chafariz, mimos, solo | 3 mimos deduzidos (Joia, Floreio, Alfaiate) |
| Brasa e Ofício | Flamecraft | Dragons & Dragons (3 módulos incompletos) | Dragons of the Past, 15 lojas, 12 híbridos, 4 companheiros |
| Sesmaria | Catan | 5-6, Navegadores, Cidades e Cavaleiros, Mercadores, Exploradores | Covis/Peixe/Completo escondidos (números das fichas não confirmados) |
| Revoada | Wingspan | Europa, Oceania (sem néctar), Ásia, Américas | néctar, 6-7 jogadores, solo das Américas |
| Poeira e Chumbo | Bang! | todas as que têm texto confirmado, mais promos | Cactus e Gag; ver "Simplificações" em docs/bang.md |
| Fio a Fio | Bomb Busters | 30 missões próprias | missões da editora e The Pro Kit |

## Não publicado
- **Pacts:** sem o manual oficial; baralho, mapa e fichas são suposições. Pasta pronta no PC (não commitada). Coloque o PDF em `assets/originais/pacts/`.

## Conferir
- Nenhum jogo novo foi visto em navegador: layout e cliques não testados.
- Valores de cartas de Brasa e Ofício, Vila Fornalha e Revoada são nossos (os manuais não listam).
- Arte: Revoada tem base, Europa, Oceania e Ásia (as três últimas em desenho bem mais simples; não foram abertas para conferir); faltam as 16 aves das Américas. Poeira e Chumbo: faltam as expansões (assets/bang/BRIEF.md). O Codex atingiu o limite de uso às ~06:10.
- O repositório é público e agora contém as cartas traduzidas do Root em `assets/originais/root/`.
- `assets/originais/wildventure/` segue fora do git, como estava.

## Publicação
Push `741b185..5e9c966`. Vercel: sucesso. Servidor (Render) conferido: lista os 7 jogos novos. Antes do push: build ok e 1.645 testes passando e 4 falhas esperadas (1.649 no total).
Depois das salas de teste no servidor (7 jogos novos e Sky Team, com opções: todas criadas), um segundo push levou a arte do Wingspan.
