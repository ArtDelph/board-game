# Unstable Unicorns — manual

Jogo original de cartas para 2 a 8 jogadores (ideal 3 a 5). Cada jogador cuida de um estábulo de criaturas do bosque
e tenta ser o primeiro a reunir criaturas suficientes. Este manual é a fonte da verdade do motor (`games/unstable/`);
o código cita as seções (§n).

## §1 Termos

- **Estábulo**: área à sua frente onde ficam suas Criaturas, Melhorias e Maldições.
- **Berçário**: pilha aberta com os Filhotes.
- **COMPRAR**: pegar a carta do topo do baralho. **DESCARTAR**: pôr uma carta da mão no descarte.
- **SACRIFICAR**: tirar uma carta do *seu* estábulo para o descarte. **DESTRUIR**: tirar uma carta do estábulo de *outro* jogador.
- **ROUBAR**: mover uma carta do estábulo de outro jogador para o seu. **Devolver**: a carta volta à mão do dono.

## §2 Preparação

- §2.1 Separe os Filhotes no Berçário. Embaralhe as demais cartas: é o baralho.
- §2.2 Cada jogador recebe 5 cartas.
- §2.3 Cada jogador escolhe 1 Filhote do Berçário e o coloca no próprio estábulo.
- §2.4 Comece pelo primeiro jogador e siga em sentido horário.
- §2.5 Com 2 jogadores: tire do baralho todas as Criaturas Comuns e as cartas Abelha Soberana, Serpente Hipnótica,
  Ouriço Chamador, Toca Exposta, Fome do Inverno, Lama Pegajosa, Escudo de Folhas, Pata Cuidadora e Corvo Sombrio.
  Cada jogador recebe 1 Contravento além das 5 cartas.

## §3 Vitória

Vence quem tiver **7 Criaturas** no estábulo (**6** com 6 a 8 jogadores). Filhotes, Criaturas Comuns e Mágicas contam 1
cada (algumas cartas dizem que contam 2). Se o baralho acabar, o jogo termina e vence quem tiver mais Criaturas.
Desempate: quem tiver mais cartas no estábulo (contando Melhorias e Maldições). Persistindo, ninguém vence.

## §4 Turno

- §4.1 **Início**: cartas do seu estábulo com efeito "no início do seu turno" acontecem. Os obrigatórios acontecem sozinhos;
  os opcionais ("você pode") só podem ser usados antes da compra.
- §4.2 **Compra**: compre 1 carta.
- §4.3 **Ação**: faça UMA coisa: jogar 1 carta da mão ou comprar mais 1 carta.
- §4.4 **Fim**: efeitos de fim de turno acontecem; depois descarte até ficar com 7 cartas na mão (algumas cartas mudam esse limite).

## §5 Tipos de carta

- §5.1 **Filhote**: começa no Berçário. Se fosse sacrificado, destruído ou devolvido à mão, volta ao Berçário.
- §5.2 **Criatura Comum**: entra no seu estábulo; não tem efeito.
- §5.3 **Criatura Mágica**: entra no seu estábulo e tem efeito (ao entrar, no início do turno, ao sair, ou contínuo).
- §5.4 **Magia**: efeito único; depois vai ao descarte.
- §5.5 **Melhoria**: efeito bom e contínuo; pode ser jogada em qualquer estábulo.
- §5.6 **Maldição**: efeito ruim e contínuo; pode ser jogada em qualquer estábulo.
- §5.7 **Instantânea**: só pode ser jogada como resposta (§7), mesmo fora da sua vez, e não gasta ação.

## §6 Efeitos

- §6.1 Se uma Maldição diz que os efeitos das suas Criaturas não disparam, nenhum efeito escrito em Criaturas suas acontece.
- §6.2 "Ao entrar" acontece toda vez que a carta entra num estábulo (também quando é roubada ou trazida).
- §6.3 Sacrificar = do seu estábulo; destruir = do estábulo de outro jogador, salvo quando o texto diz "qualquer carta".
- §6.4 Carta roubada entra no seu estábulo e dispara seu efeito de entrada.
- §6.5 Carta devolvida volta à mão do dono (Filhote volta ao Berçário).
- §6.6 "Você pode" = opcional; você decide antes de começar.
- §6.7 "Se fizer" / "depois": se a primeira parte não puder ser feita por completo, o resto não acontece.
- §6.8 Se um efeito obrigatório não tem alvo válido, ele simplesmente não acontece.
- §6.9 "Escolha um jogador" pode ser você mesmo; "outro jogador" não.
- §6.10 Efeitos contínuos valem enquanto a carta estiver no estábulo. Guardiões (Urso Guardião, Cavaleira Texugo) podem
  ser sacrificados no lugar de outra Criatura do mesmo dono que seria destruída.
- §6.11 Toda carta pega do baralho ou do descarte é mostrada a todos.
- §6.12 Depois de procurar no baralho inteiro, embaralhe-o.

## §7 Resposta com Instantâneas

- §7.1 Quando alguém joga uma carta da mão, abre-se a janela de resposta antes do efeito.
- §7.2 Qualquer outro jogador pode jogar um **Contravento**: a carta jogada é cancelada e vai ao descarte.
- §7.3 Um Contravento também pode ser respondido por outro, formando uma cadeia. No fim, se houver número ímpar de
  Instantâneas, a carta original é cancelada; se par, ela resolve normalmente. Todas as Instantâneas vão ao descarte.
- §7.4 **Tempestade** cancela como o Contravento, mas não pode ser respondida: a cadeia termina nela.
- §7.5 Escudo de Folhas e Brasão da Guilda impedem respostas às cartas do dono; cartas que proíbem Instantâneas
  impedem o dono de responder.
- §7.6 Ninguém responde à própria carta. A janela fecha quando todos que podem responder passarem.

## §8 Lista de cartas do jogo base (113 cartas)

### §8.1 Filhotes (13)

- **Filhote de Raposa-lunar** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.
- **Filhote de Texugo-musgo** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.
- **Filhote de Corça-de-orvalho** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.
- **Filhote de Ouriço-faísca** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.
- **Filhote de Lontra-de-junco** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.
- **Filhote de Coruja-cinza** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.
- **Filhote de Lebre-de-geada** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.
- **Filhote de Esquilo-castanho** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.
- **Filhote de Sapo-sino** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.
- **Filhote de Mariposa-lume** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.
- **Filhote de Cervo-de-casca** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.
- **Filhote de Javali-de-pedra** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.
- **Filhote de Toupeira-veludo** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.

### §8.2 Criaturas Comuns (22)

- **Texugo-musgo** ×3 — Dorme de dia, cava de noite e nunca devolve a pá emprestada.
- **Corça-de-orvalho** ×3 — Pisa tão leve que as gotas nem caem da grama.
- **Lontra-de-junco** ×3 — Coleciona pedrinhas lisas. Todas têm nome.
- **Lebre-de-geada** ×3 — Chega antes do inverno e vai embora depois do degelo.
- **Coruja-cinza** ×3 — Sabe a resposta. Só não quer contar.
- **Sapo-sino** ×3 — Canta uma nota só, mas canta muito bem.
- **Esquilo-castanho** ×3 — Enterrou mil nozes. Lembra de onze.
- **Toupeira Sonolenta** — Não tem poder nenhum, mas a toca dela é a mais aconchegante do bosque.

### §8.3 Criaturas Mágicas (30)

- **Raposa Ladina** — Ao entrar no seu estábulo, você pode ROUBAR uma Melhoria.
- **Gralha Batedora** — Ao entrar no seu estábulo, escolha outro jogador e pegue uma carta aleatória da mão dele.
- **Cervo Ancião** — No início do seu turno, você pode SACRIFICAR esta carta. Se fizer, traga uma Criatura do descarte direto para o seu estábulo.
- **Morcego Fujão** — Ao entrar no seu estábulo, você pode escolher um jogador: ele DESCARTA uma carta. Se esta carta for sacrificada ou destruída, volta para a sua mão.
- **Urso Guardião** — Se outra Criatura sua fosse destruída, você pode SACRIFICAR esta carta no lugar dela.
- **Castor Serrador** — Ao entrar no seu estábulo, você pode SACRIFICAR ou DESTRUIR uma Melhoria ou Maldição.
- **Pavão Vaidoso** — Ao entrar no seu estábulo, você pode procurar uma Melhoria no baralho e pô-la na mão. Embaralhe o baralho.
- **Javali Furioso** — Ao entrar no seu estábulo, cada jogador (você também) SACRIFICA uma Criatura.
- **Coelha Prolífica** — No início do seu turno, você pode DESCARTAR uma carta. Se fizer, traga um Filhote do Berçário para o seu estábulo.
- **Alce Colossal** — Esta carta conta como 2 Criaturas. Você não pode jogar Instantâneas.
- **Pardal Curioso** — Ao entrar no seu estábulo, COMPRE uma carta. Se esta carta for sacrificada ou destruída, volta para a sua mão.
- **Lesma Remexedora** — Ao entrar no seu estábulo, cada jogador DESCARTA uma carta. Depois embaralhe o descarte no baralho.
- **Coruja Arquivista** — Ao entrar no seu estábulo, você pode pegar uma Magia do descarte para a mão. Se esta carta for sacrificada ou destruída, volta para a sua mão.
- **Tartaruga Casco-de-Pedra** — Esta carta não pode ser destruída nem afetada por Magias.
- **Garça Saudosa** — Ao entrar no seu estábulo, você pode pegar uma Criatura do descarte para a mão. Se esta carta for sacrificada ou destruída, volta para a sua mão.
- **Lontra Brincalhona** — Ao entrar no seu estábulo, você pode devolver uma carta de qualquer estábulo à mão do dono.
- **Formiga Faxineira** — Ao entrar no seu estábulo, SACRIFIQUE todas as Maldições do seu estábulo.
- **Gato-do-mato Errante** — No início do turno de cada jogador, esta carta vai para o estábulo dele. Não pode ser sacrificada nem destruída.
- **Abelha Soberana** — Criaturas Comuns não podem entrar no estábulo dos outros jogadores.
- **Ouriço Chamador** — Ao entrar no seu estábulo, você pode baixar uma Criatura Comum da sua mão direto no estábulo.
- **Cabra Teimosa** — No início do seu turno, você pode DESTRUIR uma Criatura. Se fizer, seu turno termina na hora.
- **Serpente Hipnótica** — Ao entrar no seu estábulo, ROUBE uma Criatura. Se esta carta sair do seu estábulo, a Criatura volta para onde estava.
- **Lobo Faminto** — Ao entrar no seu estábulo, você pode SACRIFICAR esta carta. Se fizer, DESTRUA uma Criatura.
- **Vespa Vingativa** — Se esta carta for sacrificada ou destruída, você pode DESTRUIR uma Criatura.
- **Andorinha Veloz** — Ao entrar no seu estábulo, você pode pegar uma Instantânea do descarte para a mão. Se esta carta for sacrificada ou destruída, volta para a sua mão.
- **Esquilo Acumulador** — Ao entrar no seu estábulo, COMPRE 2 cartas e DESCARTE 1.
- **Salamandra Renascida** — Ao entrar no seu estábulo, DESCARTE uma carta. Se esta carta for sacrificada ou destruída e você tiver ao menos 1 carta na mão, ela fica no seu estábulo.
- **Pata Cuidadora** — Ao entrar no seu estábulo, traga um Filhote do Berçário para o seu estábulo.
- **Mocho Vidente** — Ao entrar no seu estábulo, olhe as 3 cartas do topo do baralho e ponha 1 delas na mão.
- **Corvo Sombrio** — Ao entrar no seu estábulo, você pode SACRIFICAR uma Criatura. Se fizer, traga uma Criatura do descarte para o seu estábulo.

### §8.4 Magias (18)

- **Rajada de Vento** ×2 — Devolva uma carta de qualquer estábulo à mão do dono. Depois, esse jogador DESCARTA uma carta.
- **Espiar a Toca** — Escolha outro jogador, olhe a mão dele e pegue uma carta para você.
- **Lua Cheia** — COMPRE 2 cartas e DESCARTE 3. Depois jogue mais um turno.
- **Redemoinho de Folhas** — Devolva uma carta do estábulo de cada jogador à mão do dono.
- **Colheita** — COMPRE 3 cartas e DESCARTE 1.
- **Neblina** — Cada jogador DESCARTA uma carta. Depois embaralhe o descarte no baralho.
- **Mudança de Ventos** — Mova uma Melhoria ou Maldição de um estábulo para o de outro jogador.
- **Queimada Controlada** — Cada jogador SACRIFICA todas as Melhorias e Maldições do seu estábulo. Depois embaralhe o descarte no baralho.
- **Recomeço** — Embaralhe esta carta, sua mão e o descarte no baralho. COMPRE 5 cartas.
- **Poda** — SACRIFIQUE ou DESTRUA uma Melhoria ou Maldição.
- **Escambo** — Troque de mão com outro jogador.
- **Armadilha de Caçador** ×3 — DESTRUA uma Criatura.
- **Permuta** — Dê uma Criatura sua a outro jogador. Depois ROUBE uma Criatura do estábulo dele.
- **Chamado da Mata** — Traga uma Criatura do descarte direto para o seu estábulo.
- **Garimpo** — Pegue qualquer carta do descarte para a mão.

### §8.5 Melhorias (9)

- **Ninho Duplo** — Na sua fase de ação, você pode jogar 2 cartas.
- **Espinheiro** — No início do seu turno, você pode SACRIFICAR uma carta. Se fizer, DESTRUA uma carta.
- **Círculo de Cogumelos** — Suas Criaturas não podem ser destruídas.
- **Seiva Energética** — No início do seu turno, você pode SACRIFICAR esta carta. Se fizer, ganhe 1 ação extra neste turno.
- **Torre de Vigia** — No início do seu turno, você pode DESCARTAR 2 cartas. Se fizer, DESTRUA uma Criatura.
- **Laço de Cipó** — No início do seu turno, você pode ROUBAR uma Criatura. No fim do turno, ela volta para onde estava.
- **Escudo de Folhas** ×2 — Ninguém pode responder com Instantâneas às cartas que você joga.
- **Bolsa de Avelãs** — No início do seu turno, você pode COMPRAR uma carta.

### §8.6 Maldições (6)

- **Cerca de Espinhos** — Toda vez que uma Criatura entrar ou sair do seu estábulo, DESCARTE uma carta.
- **Névoa Cegante** — Os efeitos das suas Criaturas não disparam.
- **Porteira Quebrada** — Você não pode jogar Melhorias.
- **Toca Exposta** — Sua mão fica visível para todos.
- **Fome do Inverno** — No início do seu turno, SACRIFIQUE uma Criatura e depois COMPRE uma carta.
- **Lama Pegajosa** — Você não pode jogar Instantâneas.

### §8.7 Instantâneas (15)

- **Contravento** ×14 — Jogue quando outro jogador tentar jogar uma carta: ela é cancelada e vai ao descarte. Pode ser respondida por outra Instantânea.
- **Tempestade** — Jogue quando outro jogador tentar jogar uma carta: ela é cancelada e vai ao descarte. Esta carta não pode ser respondida.

## §9 Pacotes opcionais

Escolhidos ao criar a sala (campo `pacotes`). As cartas dos pacotes escolhidos são embaralhadas junto com o baralho base;
Filhotes de pacote vão para o Berçário.

- **Eclipse**: catástrofes e os Cavaleiros do Fim.
- **Dragões**: palavra-chave **Dragão** — uma Criatura é Dragão se tiver a palavra "Dragão" no nome
  (ex.: Dragão do Pântano, Filhote de Dragão Verde; Caçador de Dragões *não* é). Cartas que citam "Criatura Dragão" só
  afetam essas Criaturas. Traz 3 Filhotes extras para o Berçário.
- **Ofícios**: profissões do bosque medieval.
- **Festa Proibida**: humor adulto de bar (§9.4). Liga como os outros, só pela lista `pacotes`; desligado por padrão.

## §9.1 Eclipse (22 cartas)

### Criaturas Mágicas (7)

- **Cavaleiro da Guerra** — Ao entrar no seu estábulo, DESTRUA uma Criatura.
- **Cavaleiro da Fome** — Ao entrar no seu estábulo, escolha outro jogador: ele DESCARTA 2 cartas.
- **Cavaleiro da Peste** — Ao entrar no seu estábulo, cada jogador (você também) SACRIFICA uma Melhoria, se tiver.
- **Cavaleiro do Fim** — Ao entrar no seu estábulo, você pode DESTRUIR uma Melhoria ou Maldição no estábulo de cada outro jogador.
- **Arauto do Eclipse** — No início do seu turno, você pode DESCARTAR uma carta. Se fizer, DESTRUA uma carta.
- **Corvo do Crepúsculo** — Ao entrar no seu estábulo, você pode DESTRUIR uma Melhoria. Se esta carta for sacrificada ou destruída, volta para a sua mão.
- **Mariposa Negra** — Ao entrar no seu estábulo, você pode procurar uma Maldição no baralho e pô-la na mão. Embaralhe o baralho.

### Magias (8)

- **Terremoto** — Cada jogador (você também) SACRIFICA uma Criatura.
- **Chuva de Cinzas** ×2 — Cada jogador DESCARTA uma carta. Depois embaralhe o descarte no baralho.
- **Eclipse Total** — Escolha um jogador. Todas as Criaturas dele vão ao descarte sem disparar efeitos; depois ele recebe o mesmo número de Filhotes do Berçário.
- **Enchente** — Devolva uma carta do estábulo de cada jogador à mão do dono.
- **Meteoro** ×2 — DESTRUA uma carta.
- **Praga de Gafanhotos** — SACRIFIQUE uma carta. Se fizer, DESTRUA 2 cartas.

### Melhorias (2)

- **Abrigo Subterrâneo** — Suas Criaturas não podem ser destruídas.
- **Relógio do Fim** — No início do seu turno, você pode SACRIFICAR esta carta. Se fizer, jogue mais um turno depois deste.

### Maldições (4)

- **Céu Escuro** — Os efeitos das suas Criaturas não disparam.
- **Solo Rachado** — Toda vez que uma Criatura entrar ou sair do seu estábulo, DESCARTE uma carta.
- **Mau Presságio** — No início do seu turno, DESCARTE uma carta.
- **Racionamento** — Seu limite de mão passa a ser 3 cartas.

### Instantâneas (1)

- **Grito do Eclipse** — Jogue quando outro jogador tentar jogar uma carta: ela é cancelada e vai ao descarte. Pode ser respondida por outra Instantânea.

## §9.2 Dragões (26 cartas)

### Filhotes (3)

- **Filhote de Dragão Verde** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.
- **Filhote de Dragão Rubro** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.
- **Filhote de Dragão Dourado** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.

### Criaturas Comuns (5)

- **Dragão do Pântano** ×3 — Cochila na lama morna e ronca bolhas.
- **Dragão das Nuvens** ×2 — Ninguém sabe onde ele pousa. Talvez nunca pouse.

### Criaturas Mágicas (9)

- **Dragão Ancestral** — Esta carta conta como 2 Criaturas. Você não pode jogar Melhorias.
- **Dragão Ladrão** — Ao entrar no seu estábulo, você pode ROUBAR uma Criatura Dragão.
- **Dragão de Brasa** — Ao entrar no seu estábulo, você pode DESCARTAR uma carta. Se fizer, DESTRUA uma Criatura.
- **Dragão Chocador** — Ao entrar no seu estábulo, traga um Filhote do Berçário para o seu estábulo.
- **Dragão Sábio** — Ao entrar no seu estábulo, você pode procurar uma Criatura Dragão no baralho e pô-la na mão. Embaralhe o baralho.
- **Dragão de Escamas** — Esta carta não pode ser destruída.
- **Dragão das Cinzas** — Se esta carta for sacrificada ou destruída e você tiver ao menos 1 carta na mão, ela fica no seu estábulo.
- **Caçador de Dragões** — Ao entrar no seu estábulo, você pode DESTRUIR uma Criatura Dragão.
- **Domadora de Dragões** — Ao entrar no seu estábulo, você pode trazer uma Criatura Dragão do descarte para o seu estábulo.

### Magias (5)

- **Chamado do Covil** — Procure uma Criatura Dragão no baralho e traga-a direto para o seu estábulo. Embaralhe o baralho.
- **Ovo Rachado** — Traga um Filhote do Berçário para o seu estábulo.
- **Tesouro do Covil** — COMPRE 2 cartas.
- **Lança Matadragão** ×2 — DESTRUA uma Criatura Dragão.

### Melhorias (2)

- **Ninho de Brasas** — No início do seu turno, você pode DESCARTAR uma carta. Se fizer, pegue uma Criatura Dragão do descarte para a mão.
- **Sela de Montaria** — Na sua fase de ação, você pode jogar 2 cartas.

### Maldições (1)

- **Fumaça Sufocante** — Você não pode jogar Instantâneas.

### Instantâneas (1)

- **Rugido** — Jogue quando outro jogador tentar jogar uma carta: ela é cancelada e vai ao descarte. Pode ser respondida por outra Instantânea.

## §9.3 Ofícios (33 cartas)

### Criaturas Comuns (5)

- **Lebre Mensageira** ×3 — Entrega cartas no bosque inteiro antes do almoço.
- **Rato Escudeiro** ×2 — Carrega o escudo do cavaleiro. O escudo é uma tampa de panela.

### Criaturas Mágicas (13)

- **Ferreira Toupeira** — Ao entrar no seu estábulo, você pode pegar uma Melhoria do descarte para a mão.
- **Alquimista Sapo** — Ao entrar no seu estábulo, COMPRE 2 cartas e DESCARTE 2.
- **Bardo Grilo** — Ao entrar no seu estábulo, você pode escolher outro jogador e pegar uma carta aleatória da mão dele.
- **Curandeira Corça** — Ao entrar no seu estábulo, você pode pegar uma Criatura do descarte para a mão.
- **Mercador Guaxinim** — Ao entrar no seu estábulo, você pode trocar de mão com outro jogador.
- **Ladino Furão** — Ao entrar no seu estábulo, você pode ROUBAR uma Melhoria ou Maldição.
- **Cavaleira Texugo** — Se outra Criatura sua fosse destruída, você pode SACRIFICAR esta carta no lugar dela.
- **Arqueiro Esquilo** — Ao entrar no seu estábulo, você pode DESTRUIR uma Melhoria ou Maldição de outro jogador.
- **Mago Coruja** — Ao entrar no seu estábulo, você pode procurar uma Magia no baralho e pô-la na mão. Embaralhe o baralho.
- **Sentinela Javali** — Esta carta não pode ser afetada por Magias.
- **Ermitão Caracol** — Esta carta não pode ser sacrificada nem destruída.
- **Cozinheiro Urso** — No início do seu turno, você pode DESCARTAR uma carta. Se fizer, COMPRE 2 cartas.
- **Pastora Ovelha** — No início do seu turno, você pode DESCARTAR 2 cartas. Se fizer, traga um Filhote do Berçário para o seu estábulo.

### Magias (7)

- **Reunião da Guilda** — Baixe uma Criatura Comum da sua mão direto no seu estábulo. Se fizer, COMPRE uma carta.
- **Imposto do Rei** ×2 — Cada jogador (você também) DESCARTA uma carta.
- **Encomenda** — Olhe as 3 cartas do topo do baralho e ponha 1 delas na mão.
- **Feira Livre** — COMPRE uma carta e ganhe 1 ação extra neste turno.
- **Duelo** — SACRIFIQUE uma Criatura. Se fizer, DESTRUA uma Criatura.
- **Forja** — Procure uma Melhoria no baralho e traga-a direto para o seu estábulo. Embaralhe o baralho.

### Melhorias (5)

- **Oficina** — No início do seu turno, você pode COMPRAR uma carta.
- **Brasão da Guilda** — Ninguém pode responder com Instantâneas às cartas que você joga.
- **Estandarte** — Suas Criaturas não podem ser destruídas.
- **Carroça** — Na sua fase de ação, você pode jogar 2 cartas.
- **Mochila de Viagem** — Seu limite de mão aumenta em 2.

### Maldições (2)

- **Greve** — Você não pode jogar Melhorias.
- **Pedágio** — Toda vez que uma Criatura entrar ou sair do seu estábulo, DESCARTE uma carta.

### Instantâneas (1)

- **Veto da Guilda** — Jogue quando outro jogador tentar jogar uma carta: ela é cancelada e vai ao descarte. Pode ser respondida por outra Instantânea.

## §9.4 Festa Proibida (38 cartas)

Pacote de humor adulto (bebida, ressaca, paquera, fofoca, ciúme e más decisões), com duplo sentido leve e sem conteúdo
explícito. Conteúdo 100% original. Liga só pela lista `pacotes` (id `festa-proibida`), desligado por padrão. Os 2 Filhotes
vão para o Berçário. Face da carta = bloco de texto (sem arte por enquanto).

### Filhotes (2)

- **Filhote de Gambá-de-balada**, **Filhote de Coruja-boêmia** — Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.

### Criaturas Comuns (5)

- **Gambá Boêmio** ×3 — Chega às dez, jura que sai à meia-noite e ajuda a fechar o bar.
- **Coruja da Madrugada** ×2 — Só aparece depois das duas. Ninguém pergunta de onde veio.

### Criaturas Mágicas (10)

- **Raposa Fofoqueira** — Ao entrar no seu estábulo, escolha outro jogador, olhe a mão dele e pegue uma carta.
- **Hiena da Saideira** — Ao entrar no seu estábulo, COMPRE 2 cartas e DESCARTE 1.
- **Lontra Ciumenta** — Ao entrar no seu estábulo, você pode DESTRUIR uma Criatura Comum.
- **Gato Ex-Namorado** — No início do turno de cada jogador, esta carta vai para o estábulo dele. Não pode ser sacrificada nem destruída.
- **Bode Ressaqueado** — Esta carta conta como 2 Criaturas. Você não pode jogar Instantâneas.
- **Cisne Sedutor** — Ao entrar no seu estábulo, você pode dar uma Criatura sua a outro jogador e ROUBAR uma Criatura dele.
- **Morcego Baladeiro** — No início do seu turno, você pode DESCARTAR uma carta. Se fizer, ganhe 1 ação extra neste turno.
- **Sapo do Karaokê** — Ao entrar no seu estábulo, cada jogador DESCARTA uma carta.
- **Galo Que Não Dormiu** — No início do seu turno, você pode SACRIFICAR esta carta. Se fizer, jogue mais um turno depois deste.
- **Flamingo Equilibrista** — Se esta carta for sacrificada ou destruída e você tiver ao menos 1 carta na mão, ela fica no seu estábulo.

### Magias (10)

- **Rodada por Minha Conta** — COMPRE 2 cartas.
- **Ressaca Coletiva** ×2 — Cada jogador (você também) DESCARTA uma carta.
- **Fofoca no Banheiro** — Escolha outro jogador e pegue uma carta aleatória da mão dele.
- **Troca de Celulares** — Troque de mão com outro jogador.
- **Mensagem às 3 da Manhã** — Devolva uma carta de qualquer estábulo à mão do dono. Depois, esse jogador DESCARTA uma carta.
- **Briga de Bar** ×2 — DESTRUA uma Criatura.
- **Flashback Constrangedor** — Pegue qualquer carta do descarte para a mão.
- **Fim de Noite** — Cada jogador SACRIFICA todas as Melhorias e Maldições do seu estábulo. Depois embaralhe o descarte no baralho.

### Melhorias (4)

- **Pulseira VIP** — Ninguém pode responder com Instantâneas às cartas que você joga.
- **Open Bar** — No início do seu turno, você pode COMPRAR uma carta.
- **Copo Sem Fundo** — Seu limite de mão aumenta em 2.
- **Dose Dupla** — Na sua fase de ação, você pode jogar 2 cartas.

### Maldições (4)

- **Ressaca Moral** — No início do seu turno, DESCARTE uma carta.
- **Ex no Mesmo Bar** — Você não pode jogar Melhorias.
- **Print Vazado** — Sua mão fica visível para todos.
- **Conta Dividida** — Toda vez que uma Criatura entrar ou sair do seu estábulo, DESCARTE uma carta.

### Instantâneas (3)

- **Hoje Não** ×2 — Jogue quando outro jogador tentar jogar uma carta: ela é cancelada e vai ao descarte. Pode ser respondida por outra Instantânea.
- **Segurança da Balada** — Jogue quando outro jogador tentar jogar uma carta: ela é cancelada e vai ao descarte. Esta carta não pode ser respondida.

(Os textos completos das cartas, com as piadas, estão em `games/unstable/cartas.ts`.)

## §10 Modos

Escolhido ao criar a sala (campo `modo`: `classico`, `controle` ou `caos`; padrão `classico`, que segue §2 a §7 sem
mudança). Modo desconhecido é recusado. Combina com qualquer lista de `pacotes` (§9).

- §10.1 **Controle**: cada jogador recebe 7 cartas (§2.2); o limite de mão no fim do turno é 6 (§4.4); 6 Contraventos
  extras são embaralhados no baralho; a meta sobe 1 (8 Criaturas; 7 com 6 a 8 jogadores).
- §10.2 **Caos**: compre 2 cartas na fase de compra (§4.2); faça 2 ações por turno (cada uma: jogar 1 carta ou comprar 1;
  pode encerrar após a primeira); a meta cai 1 (6 Criaturas; 5 com 6 a 8 jogadores).
- §10.3 **Eventos do Bosque** (só no Caos): no início do turno do primeiro jogador (início de rodada; turno extra não
  conta) o Evento anterior termina e vira o próximo da pilha (acabou a pilha: embaralhe os usados). O Evento vale até o
  início da rodada seguinte. Efeitos "ao virar" acontecem antes dos efeitos de início do turno.
  - **Neblina**: ninguém pode jogar Instantâneas nesta rodada.
  - **Estação Farta**: sempre que uma Criatura entrar num estábulo, o dono compra 1 carta.
  - **Debandada**: ao virar, quem tem mais Criaturas sacrifica 1 Criatura (empate: todos os empatados).
  - **Chuva de Sementes**: ao virar, cada jogador compra 1 carta.
  - **Geada**: o limite de mão de todos é no máximo 4 nesta rodada.
  - **Lua Cheia**: cada turno desta rodada tem 1 ação a mais.
  - **Trilha Estreita**: cada turno desta rodada tem só 1 ação.
  - **Ninho Aberto**: ao virar, quem tem menos Criaturas pega 1 Filhote do Berçário (empate: todos os empatados).
  - **Folhas Secas**: ninguém pode jogar Magias nesta rodada.
  - **Espinheiro**: nenhuma carta pode ser destruída nesta rodada.
  - **Redemoinho**: ao virar, cada jogador passa a mão inteira para o próximo jogador da ordem.
  - **Ventania**: ao virar, cada jogador descarta 1 carta.

## Unstable Unicorns oficial: edições do Base
- A sala escolhe a edição do Base (`edicao`: 2ª padrão, 1ª opcional). Só 9 cartas mudam (2ª: Mother Goose, Unicorn Oracle, Necromancer, Dark Angel, Kiss of Life, Claw Machine, Stable Artillery, Caffeine Overload, Rainbow Lasso; 1ª: Extremely Fertile, Puppicorn, Zombie, Angel, Shrinkray, Extra Tail, Rainbow Mane, Summoning Ritual, Unicorn Lasso). Super Neigh (1) nas duas; expansões iguais.
- Diferenças de regra da 2ª ed.: o texto diz "Neigh" onde a 1ª dizia "Instant"; alvos Opção 1/2 (`alvo`). Textos da 1ª ed. das demais cartas não são implementados (ver docs/duvidas.md).
