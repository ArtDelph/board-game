/** Escalas próprias: "menos|mais" (0 = todo à esquerda, 100 = todo à direita). */
const LISTA = `
Comida de dia de semana|Comida de festa
Cheiro que dá vontade de fugir|Cheiro que dá vontade de morar dentro
Presente que decepciona|Presente que faz chorar de alegria
Desculpa esfarrapada|Desculpa à prova de tudo
Bicho que eu pegaria no colo|Bicho que eu não chego perto
Profissão tranquila|Profissão de tirar o sono
Coisa de criança|Coisa de gente velha
Barulho que acalma|Barulho que enlouquece
Programa de pobre|Programa de rico
Fácil de cozinhar|Precisa de chef
Mico pequeno|Vergonha para a vida toda
Roupa de ficar em casa|Roupa de casamento
Invenção inútil|Invenção que mudou o mundo
Música para dormir|Música para acordar o prédio
Lugar para primeiro encontro ruim|Lugar para primeiro encontro perfeito
Sabor sem graça|Sabor que explode na boca
Tarefa gostosa|Tarefa que ninguém quer
Superpoder fraco|Superpoder apelão
Mentira inocente|Mentira imperdoável
Esporte de gente calma|Esporte de gente doida
Fruta subestimada|Fruta superestimada
Coisa barata que parece cara|Coisa cara que parece barata
Filme para chorar|Filme para gargalhar
Viagem cansativa|Viagem relaxante
Animal burro|Animal esperto
Hábito nojento|Hábito admirável
Matéria fácil da escola|Matéria impossível da escola
Objeto que some sempre|Objeto impossível de perder
Sobremesa esquecível|Sobremesa inesquecível
Apelido carinhoso|Apelido que dá briga
Atraso perdoável|Atraso que acaba amizade
Coisa que cabe na mochila|Coisa que precisa de caminhão
Fantasia preguiçosa|Fantasia caprichada
Vizinho dos sonhos|Vizinho dos pesadelos
Sonho possível|Sonho delirante
Comida leve|Comida que derruba no sofá
Programa de TV cabeça|Programa de TV para desligar o cérebro
Meio de transporte confortável|Meio de transporte sofrido
Coisa que se empresta sem pensar|Coisa que não se empresta nunca
Dor de mentirinha|Dor de ver estrelas
Festa caída|Festa lendária
Assunto de elevador|Assunto de madrugada
Celebridade esquecida|Celebridade que todo mundo conhece
Tempero discreto|Tempero que domina o prato
Emprego que eu faria de graça|Emprego que não faço nem por milhão
Cor apagada|Cor que grita
Brinquedo sem graça|Brinquedo que todo mundo queria
Coisa que envelhece mal|Coisa que envelhece bem
Regra que pode quebrar|Regra sagrada
Susto leve|Susto de quase morrer
Planta que sobrevive a tudo|Planta que morre só de olhar
Lanche saudável|Lanche que é puro pecado
Coisa de dia frio|Coisa de dia de calor
Personagem vilão|Personagem herói
Conselho péssimo|Conselho de ouro
Compra por impulso|Compra muito pensada
Lugar silencioso|Lugar barulhento
Jeito de acordar péssimo|Jeito de acordar maravilhoso
Coisa mole|Coisa dura
Perigo imaginário|Perigo de verdade
Arte que qualquer um faz|Arte que é coisa de gênio
Mensagem que dá preguiça|Mensagem que eu respondo correndo
Bebida de manhã|Bebida de noite
Talento inútil|Talento que dá dinheiro
Coisa antiga|Coisa do futuro
Clima de velório|Clima de carnaval
Prato que eu como frio|Prato que só presta quente
Mania fofa|Mania irritante
Coisa que se faz sozinho|Coisa que precisa de turma
Modinha passageira|Clássico eterno
Cheio de frescura|Pau para toda obra
Esconderijo óbvio|Esconderijo genial
Promessa de ano novo fácil|Promessa de ano novo impossível
Cheiro de lembrança ruim|Cheiro de infância feliz
Animal lento|Animal veloz
Chefe tranquilo|Chefe carrasco
Comida de comer com garfo|Comida de se lambuzar
Aplicativo que eu apagaria|Aplicativo sem o qual não vivo
Motivo bobo para faltar|Motivo sério para faltar
Coisa que dá sorte|Coisa que dá azar
Dança discreta|Dança de chamar atenção
Passeio de um dia|Passeio para a vida inteira
Coisa pesada|Coisa leve
Pergunta inofensiva|Pergunta que constrange
Móvel enfeite|Móvel indispensável
Sapato de tortura|Sapato de nuvem
Nome comum|Nome que ninguém sabe escrever
Coisa que criança entende|Coisa que nem adulto entende
Economia boba|Economia que vale a pena
Jogo de sorte|Jogo de estratégia
Gosto de poucos|Gosto de todo mundo
Coisa nojenta mas gostosa|Coisa bonita mas ruim de comer
Herança indesejada|Herança disputada a tapa
Encontro de família leve|Encontro de família tenso
Pessoa matinal|Pessoa da madrugada
Coisa que se conserta|Coisa que só jogando fora
Novidade que ninguém pediu|Novidade esperada há anos
Lugar para morar isolado|Lugar para morar no agito
Risco que vale a pena|Loucura completa
Frase de quem não sabe|Frase de especialista
Item de acampamento supérfluo|Item de acampamento essencial
Celular na mesa tudo bem|Celular na mesa é falta de educação
Comida que criança odeia|Comida que criança ama
Esquisitice aceitável|Esquisitice preocupante
Coisa rápida|Coisa que demora uma eternidade
Castigo leve|Castigo cruel
Animal de estimação prático|Animal de estimação trabalhoso
Lembrancinha que vai para o lixo|Lembrancinha que fica na estante
Elogio duvidoso|Elogio que ganha o dia
Fila que eu encaro|Fila que eu abandono
Som de fundo agradável|Som que interrompe tudo
Coisa que se aprende em um dia|Coisa que leva a vida toda
Domingo desperdiçado|Domingo perfeito
Invasão de privacidade pequena|Invasão de privacidade absurda
Queijo suave|Queijo que anuncia a chegada
Ferramenta de amador|Ferramenta de profissional
História que ninguém acredita|História que todo mundo compra
Coisa que combina com praia|Coisa que combina com montanha
Sofrência de leve|Sofrência de fim de mundo
Sorvete de sempre|Sorvete ousado
Desafio de brincadeira|Desafio que dá medo
Coisa de se guardar segredo|Coisa de contar para o mundo
Bagunça tolerável|Caos total
Professor que dá sono|Professor que prende a turma
Mordomia boba|Luxo de verdade
Recheio triste|Recheio generoso
Cumprimento formal|Cumprimento íntimo
Lugar onde dormir é fácil|Lugar onde dormir é impossível
Coisa que todo mundo finge gostar|Coisa que todo mundo gosta escondido
Problema de cinco minutos|Problema de tirar férias
Peça de roupa cafona|Peça de roupa estilosa
Animal que daria um bom síndico|Animal que daria um péssimo síndico
Gasto que dói|Gasto que dá prazer
Coisa que se faz de pijama|Coisa que exige banho tomado
Doce demais|Azedo demais
Surpresa indesejada|Surpresa maravilhosa
Tradição que pode acabar|Tradição que tem que continuar
Meia verdade|Verdade nua e crua
Objeto de decoração brega|Objeto de decoração chique
Torcida morna|Torcida fanática
Coisa que assusta de dia|Coisa que só assusta à noite
Chuva boa de ouvir|Chuva de arruinar o dia
Amizade de ocasião|Amizade para qualquer hora
Truque de salão|Mágica de cair o queixo
Internet lenta dá para viver|Internet lenta é o fim do mundo
Trabalho de formiguinha|Sorte grande
Feriado sem graça|Feriado sagrado
Comida de se comer de pé|Comida de sentar com calma
Abraço de protocolo|Abraço de quebrar costela
Compra que se faz de olhos fechados|Compra que exige pesquisa
Caminhada até a esquina|Caminhada de peregrino
`;
export const ESCALAS: [string, string][] = LISTA.trim().split('\n').map((l) => l.split('|') as [string, string]);
