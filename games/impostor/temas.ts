import { CATEGORIAS } from '../palavras';
import { PARES } from './pares';

/** Assunto da sala: de onde saem a categoria, a palavra e os pares. Só do Impostor (o Rabisco usa `games/palavras.ts`). */
export const ASSUNTOS = [
  ['todos', 'Todos misturados'], ['geral', 'Clássico (coisas do dia a dia)'], ['games', 'Video games'], ['filmes', 'Filmes'],
  ['series', 'Séries e novelas'], ['desenhos', 'Desenhos e animes'], ['musica', 'Música'], ['futebol', 'Futebol'], ['internet', 'Internet e apps'],
] as const;
export type Assunto = (typeof ASSUNTOS)[number][0];

const lista = (s: string) => s.split(', ');
const pares = (s: string) => s.split(', ').map((x) => x.split('/') as [string, string]);
interface Tema { categorias: Record<string, string[]>; pares: [string, string][] }

const TEMAS: Record<Exclude<Assunto, 'todos'>, Tema> = {
  geral: { categorias: CATEGORIAS, pares: PARES },
  games: {
    categorias: {
      'Video games': lista('Minecraft, Fortnite, Roblox, GTA, Super Mario, Sonic, Tetris, Pac-Man, The Sims, Free Fire, League of Legends, Valorant, Counter-Strike, Among Us, Zelda, Pokémon, FIFA, Just Dance, God of War, Resident Evil, Street Fighter, Mortal Kombat, Candy Crush, Stardew Valley, Fall Guys, Clash Royale'),
      'Personagens de video game': lista('Mario, Luigi, Sonic, Pikachu, Kratos, Lara Croft, Link, Princesa Peach, Bowser, Donkey Kong, Kirby, Pac-Man, Steve do Minecraft, Creeper, Yoshi, Scorpion, Sub-Zero, Chun-Li, Ryu, Crash Bandicoot, Master Chief, Jinx'),
    },
    pares: pares('Minecraft/Roblox, Fortnite/Free Fire, Valorant/Counter-Strike, Super Mario/Sonic, FIFA/Rocket League, The Sims/Animal Crossing, Street Fighter/Mortal Kombat, Tetris/Pac-Man, God of War/Assassin\'s Creed, League of Legends/Dota, Resident Evil/Silent Hill, Among Us/Fall Guys, Zelda/Elden Ring, Pokémon/Digimon, Clash Royale/Clash of Clans, Mario Kart/Crash Team Racing, Just Dance/Guitar Hero, Mario/Luigi, Kratos/Master Chief, Lara Croft/Nathan Drake, PlayStation/Xbox, Nintendo Switch/Steam Deck'),
  },
  filmes: {
    categorias: {
      'Filmes': lista('Titanic, Avatar, O Rei Leão, Harry Potter, Star Wars, Jurassic Park, Matrix, Vingadores, Toy Story, Shrek, Frozen, Procurando Nemo, Cidade de Deus, Tropa de Elite, O Auto da Compadecida, Tubarão, De Volta para o Futuro, Velozes e Furiosos, Piratas do Caribe, O Senhor dos Anéis, Barbie, Esqueceram de Mim, Homem-Aranha, Coringa, Divertida Mente, Ratatouille'),
      'Personagens de filme': lista('Harry Potter, Darth Vader, Homem de Ferro, Jack Sparrow, Shrek, Elsa, Coringa, Batman, James Bond, Indiana Jones, Yoda, Homem-Aranha, Forrest Gump, Rocky Balboa, Gandalf, E.T., King Kong, Godzilla, Capitão Nascimento, João Grilo, Hulk, Barbie'),
    },
    pares: pares('Titanic/Avatar, Harry Potter/O Senhor dos Anéis, Star Wars/Star Trek, Shrek/Madagascar, Frozen/Enrolados, Vingadores/Liga da Justiça, Toy Story/Monstros S.A., Procurando Nemo/O Espanta Tubarões, O Rei Leão/Tarzan, Jurassic Park/King Kong, Cidade de Deus/Tropa de Elite, Batman/Homem-Aranha, Matrix/A Origem, Velozes e Furiosos/Missão Impossível, Jack Sparrow/Indiana Jones, Darth Vader/Voldemort, Yoda/Gandalf, Homem de Ferro/Capitão América, Coringa/Thanos, Divertida Mente/Soul, Esqueceram de Mim/O Grinch, Invocação do Mal/Annabelle'),
  },
  series: {
    categorias: {
      'Séries': lista('Friends, Stranger Things, La Casa de Papel, Game of Thrones, Breaking Bad, The Office, Round 6, Wandinha, Chaves, Chapolin, Grey\'s Anatomy, The Walking Dead, Black Mirror, Lost, Sherlock, The Crown, Cobra Kai, The Last of Us, Modern Family, Todo Mundo Odeia o Chris, Eu a Patroa e as Crianças, A Grande Família, Sintonia, Dark'),
      'Novelas e TV': lista('Avenida Brasil, O Clone, Pantanal, Carrossel, Chiquititas, Rebelde, Caminho das Índias, Mulheres de Areia, Malhação, Big Brother Brasil, A Fazenda, MasterChef, The Voice, Jornal Nacional, Fantástico, Domingão, Programa do Ratinho, Castelo Rá-Tim-Bum, Sítio do Picapau Amarelo, Roque Santeiro, Vale Tudo, Senhora do Destino'),
    },
    pares: pares('Friends/How I Met Your Mother, Stranger Things/Dark, La Casa de Papel/Lupin, Game of Thrones/The Witcher, Breaking Bad/Narcos, The Office/Parks and Recreation, Round 6/Alice in Borderland, Wandinha/A Família Addams, Chaves/Chapolin, Grey\'s Anatomy/Dr. House, The Walking Dead/The Last of Us, Black Mirror/Lost, Avenida Brasil/Pantanal, Carrossel/Chiquititas, Big Brother Brasil/A Fazenda, MasterChef/Bake Off, The Voice/Ídolos, Rebelde/Malhação, Jornal Nacional/Fantástico, Cobra Kai/Karatê Kid, A Grande Família/Toma Lá Dá Cá, Sherlock/CSI'),
  },
  desenhos: {
    categorias: {
      'Desenhos': lista('Bob Esponja, Os Simpsons, Tom e Jerry, Scooby-Doo, Turma da Mônica, Pica-Pau, Ben 10, As Meninas Superpoderosas, Peppa Pig, Galinha Pintadinha, Hora de Aventura, Os Flintstones, Looney Tunes, Phineas e Ferb, Os Padrinhos Mágicos, Caverna do Dragão, Patrulha Canina, Gravity Falls, Apenas um Show, A Pantera Cor-de-Rosa'),
      'Animes': lista('Naruto, Dragon Ball, One Piece, Cavaleiros do Zodíaco, Pokémon, Death Note, Attack on Titan, Demon Slayer, Jujutsu Kaisen, Sailor Moon, My Hero Academia, Hunter x Hunter, Fullmetal Alchemist, Yu-Gi-Oh, Digimon, Beyblade, Super Campeões, InuYasha, Bleach, One Punch Man'),
    },
    pares: pares('Bob Esponja/Patrick, Os Simpsons/Family Guy, Tom e Jerry/Frajola e Piu-Piu, Scooby-Doo/Coragem o Cão Covarde, Turma da Mônica/Menino Maluquinho, Pica-Pau/Pernalonga, Ben 10/Mutante Rex, Peppa Pig/Galinha Pintadinha, Hora de Aventura/Apenas um Show, Os Flintstones/Os Jetsons, Naruto/Dragon Ball, One Piece/Hunter x Hunter, Death Note/Code Geass, Demon Slayer/Jujutsu Kaisen, Pokémon/Digimon, Sailor Moon/Sakura Card Captors, Yu-Gi-Oh/Beyblade, Goku/Vegeta, Mônica/Magali, Cebolinha/Cascão, Mickey/Pato Donald, Patrulha Canina/PJ Masks'),
  },
  musica: {
    categorias: {
      'Instrumentos': lista('violão, guitarra, bateria, piano, flauta, pandeiro, berimbau, sanfona, violino, trompete, saxofone, cavaquinho, contrabaixo, harpa, tambor, triângulo, cuíca, gaita, teclado, ukulele'),
      'Ritmos': lista('samba, forró, sertanejo, funk, rock, pagode, axé, bossa nova, rap, jazz, reggae, música clássica, pop, piseiro, brega, MPB, frevo, maracatu, K-pop, eletrônica'),
      'Artistas': lista('Anitta, Michael Jackson, Beyoncé, Roberto Carlos, Ivete Sangalo, Luan Santana, Taylor Swift, Beatles, Queen, Madonna, Shakira, Zeca Pagodinho, Marília Mendonça, Gusttavo Lima, Ludmilla, Caetano Veloso, Gilberto Gil, Elvis Presley, BTS, Raul Seixas, Rita Lee, Alok'),
    },
    pares: pares('violão/cavaquinho, guitarra/contrabaixo, piano/teclado, flauta/gaita, bateria/tambor, violino/violoncelo, trompete/saxofone, samba/pagode, forró/piseiro, sertanejo/brega, funk/rap, rock/heavy metal, axé/frevo, bossa nova/MPB, jazz/blues, Anitta/Ludmilla, Michael Jackson/Elvis Presley, Beyoncé/Rihanna, Ivete Sangalo/Claudia Leitte, Beatles/Queen, Gusttavo Lima/Luan Santana, Taylor Swift/Ariana Grande, karaokê/show, fone de ouvido/caixa de som'),
  },
  futebol: {
    categorias: {
      'Futebol': lista('pênalti, escanteio, impedimento, goleiro, zagueiro, atacante, juiz, bandeirinha, VAR, cartão vermelho, cartão amarelo, trave, chuteira, gandula, torcida, técnico, falta, lateral, gol contra, drible, bicicleta, prorrogação, Copa do Mundo, estádio, apito, caneleira'),
      'Craques': lista('Pelé, Marta, Neymar, Messi, Cristiano Ronaldo, Ronaldinho, Ronaldo Fenômeno, Romário, Zico, Maradona, Vinícius Júnior, Mbappé, Haaland, Kaká, Rivaldo, Roberto Carlos, Cafu, Garrincha, Sócrates, Formiga'),
    },
    pares: pares('pênalti/falta, escanteio/lateral, goleiro/zagueiro, atacante/meio-campista, juiz/bandeirinha, cartão vermelho/cartão amarelo, trave/rede, chuteira/caneleira, torcida/gandula, drible/carretilha, Copa do Mundo/Libertadores, Brasileirão/Champions League, Messi/Cristiano Ronaldo, Pelé/Maradona, Neymar/Vinícius Júnior, Romário/Bebeto, Ronaldinho/Kaká, Mbappé/Haaland, Marta/Formiga, Flamengo/Fluminense, Corinthians/Palmeiras, Grêmio/Internacional, futsal/futebol de areia'),
  },
  internet: {
    categorias: {
      'Apps e sites': lista('WhatsApp, Instagram, TikTok, YouTube, Netflix, Spotify, Google, iFood, Uber, Discord, Twitch, Pinterest, LinkedIn, Telegram, Shopee, Mercado Livre, Duolingo, Wikipédia, Waze, ChatGPT'),
      'Coisas da internet': lista('meme, figurinha, selfie, live, hashtag, influenciador, filtro, senha, wi-fi, vírus, emoji, podcast, fake news, stories, curtida, bloqueio, print, grupo da família, áudio de 5 minutos, textão'),
    },
    pares: pares('WhatsApp/Telegram, Instagram/TikTok, YouTube/Twitch, Netflix/Prime Video, Spotify/Deezer, Google/ChatGPT, iFood/Rappi, Uber/99, Discord/Teams, Shopee/Mercado Livre, Waze/Google Maps, meme/figurinha, selfie/foto 3x4, live/videochamada, hashtag/arroba, influenciador/youtuber, filtro/maquiagem, senha/PIN, wi-fi/bluetooth, emoji/GIF, stories/reels, curtida/comentário'),
  },
};

export const ehAssunto = (v: unknown): v is Assunto => ASSUNTOS.some(([k]) => k === v);
const escolhidos = (a: Assunto) => (a === 'todos' ? Object.values(TEMAS) : [TEMAS[a]]);
export const categoriasDe = (a: Assunto) => escolhidos(a).flatMap((t) => Object.entries(t.categorias));
export const paresDe = (a: Assunto) => escolhidos(a).flatMap((t) => t.pares);
