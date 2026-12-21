# Personagens promocionais do Coup (Funbox) — regra OFICIAL

Fonte: PDFs oficiais "Regras Bufao e Burocrata" e "Regras Burgues e Benfeitor" (Downloads do usuário). A folha de resumo da imagem `assets/originais/coup-expansao/7.webp` (Ridicularizar/Burocracia/Arrecadar/Doação) é NÃO oficial e foi DESCARTADA.

## Substituição de cartas (3 cópias cada)
- Vaga do **Embaixador** pode ser ocupada por: Inquisidor (já existe), **Bufão** ou **Benfeitor** (escolha única; nunca dois juntos).
- Vaga do **Duque** pode ser ocupada por: **Burocrata** ou **Burguês** (escolha única).
- "Para todos os efeitos que mencionam Embaixador/Duque, considere o substituto": a ação/bloqueio do original some.
- Cada vaga é escolhida na criação da sala; uma partida pode ter 0, 1 ou 2 trocas (uma por vaga).

## Ações de personagem (contestáveis: mostrar a carta)
- **Bufão — Desordem**: pegue 1 carta aleatória da Corte e uma carta de um adversário (escolhida PELO adversário). Você pode trocar uma dessas duas por uma de suas cartas viradas para baixo. Devolva uma carta à Corte e a outra ao adversário.
- **Burocrata — Cooperação**: pegue 3 moedas do Tesouro e entregue 1 moeda a um adversário.
- **Benfeitor — Redistribuição**: pegue 3 moedas do jogador com MAIS moedas e dê ao jogador com MENOS. Empate: o jogador ativo decide o alvo.
- **Burguês — Dividendos**: pegue 4 moedas. Outros jogadores também podem declarar influenciar o Burguês. Após todas as declarações, as contestações (se houver) são resolvidas em sentido horário a partir do jogador ativo. O jogador ativo dá 1 moeda a cada declarante que não foi contestado com sucesso.

## Ações contrárias (bloqueios, contestáveis)
- **Bufão**: bloqueia **Extorsão** (o alvo; o extorsionário não recebe moedas) e bloqueia **Desordem** (o alvo; evita que sua carta seja tomada; o ator ainda pega a carta da Corte e pode trocar). Variante opcional "Desordem Ineficaz": quem tem a Desordem bloqueada não realiza ação alguma.
- **Burocrata**: bloqueia **Ajuda Externa** (qualquer jogador que reivindique; quem tentava não recebe moedas).
- **Benfeitor**: bloqueia **Redistribuição** (qualquer jogador que reivindique; ninguém redistribui neste turno).
- Burguês: sem bloqueio.

# Variantes oficiais (PDFs "A Reforma", "A Inquisição", cartas Religiões e Asilo)

Opções de sala (`setupData`): `reforma`, `inquisicao`, `desordemIneficaz` (além de `inquisidor`, `embaixador`, `duque`).

## A Reforma (`reforma`)
- Cada jogador tem uma Religião (Católico ou Protestante), alternadas pela ordem de turno (o 1º jogador é Católico). Carta Asilo no centro (`G.asilo`).
- Não é permitido Golpe, Assassinar, Extorquir nem bloquear a Ajuda Externa de jogador da mesma Religião, a menos que todos os vivos sejam da mesma.
- **Conversão** (ação geral): pague 1 moeda para mudar a própria Religião ou 2 para mudar a de outro jogador. As moedas vão para o Asilo.
- **Corrupção**: alegue NÃO possuir o Duque e pegue todas as moedas do Asilo. Qualquer um pode contestar (acusando que possui o Duque). Se possui: admite, perde a contestação, devolve as moedas e perde uma influência. Se não possui: mostra as cartas, o desafiante perde uma influência e as cartas reveladas são embaralhadas na Corte e substituídas.

## A Inquisição (`inquisicao`)
- Usa o Inquisidor no lugar do Embaixador e o Duque original (ignora as promos). Marcador começa no lado do Inquisidor (`G.marcador`).
- **Subverter** (ação geral): pague 1 moeda ao Tesouro e vire o marcador.
- Com o marcador no Inquisidor e alguém usando **Taxar**: outro jogador pode alegar o Inquisidor; o Duque paga 1 moeda a ele e recebe só 2 do Tesouro (contestável). Vários alegantes: preferência a quem tem menos moedas (empate: o Duque escolhe). Nesta mesa: aplicada a preferência oficial; sem segunda alegação se a primeira cair (ver `docs/duvidas.md`).

## Desordem Ineficaz (`desordemIneficaz`)
- Variante do Bufão: se a Desordem é bloqueada com sucesso, o jogador que a fez não realiza ação alguma.

Arte: `assets/originais/coup/religiao-catolico.jpg`, `religiao-protestante.jpg`, `asilo.jpg` (dos PDFs).
