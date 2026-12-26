// Tamanhos típicos (aproximados) em cm. `d` diz qual lado foi medido: 'a' altura, 'c' comprimento (largura do desenho).
// O desenho é o emoji do aparelho, recortado rente. Muda de aparelho para aparelho e ainda não foi conferido na tela.
export type Dim = 'a' | 'c';
export interface Item { nome: string; emoji: string; d: Dim; cm: number }
const i = (emoji: string, nome: string, d: Dim, cm: number): Item => ({ emoji, nome, d, cm });

export const ITENS: Item[] = [
  i('🐜', 'Formiga', 'c', 0.8), i('🐞', 'Joaninha', 'c', 0.8), i('🐝', 'Abelha', 'c', 1.5), i('🎲', 'Dado', 'a', 1.6),
  i('🪙', 'Moeda de 1 real', 'a', 2.7), i('🥚', 'Ovo de galinha', 'a', 5.8), i('🐌', 'Caracol de jardim', 'c', 7), i('🎾', 'Bola de tênis', 'a', 6.7),
  i('🦋', 'Borboleta (asas abertas)', 'c', 10), i('💡', 'Lâmpada', 'a', 11), i('📱', 'Celular', 'a', 15), i('🐁', 'Camundongo (com cauda)', 'c', 17),
  i('⚽', 'Bola de futebol', 'a', 22), i('🏀', 'Bola de basquete', 'a', 24), i('🦔', 'Ouriço', 'c', 25), i('🍍', 'Abacaxi (com coroa)', 'a', 35),
  i('🧸', 'Urso de pelúcia', 'a', 40), i('🐇', 'Coelho (até as orelhas)', 'a', 40), i('🧯', 'Extintor', 'a', 50), i('🐓', 'Galo', 'a', 60),
  i('🦆', 'Pato-real', 'c', 55), i('🐈', 'Gato (com cauda)', 'c', 75), i('🐕', 'Cachorro labrador (até a cabeça)', 'a', 75), i('🪑', 'Cadeira', 'a', 90),
  i('🐑', 'Ovelha (até a cabeça)', 'a', 100), i('🐢', 'Tartaruga-marinha', 'c', 110), i('🐧', 'Pinguim-imperador', 'a', 110), i('🦩', 'Flamingo', 'a', 130),
  i('🐖', 'Porco', 'c', 150), i('🐄', 'Vaca (até a cabeça)', 'a', 160), i('🦘', 'Canguru', 'a', 160), i('🧍', 'Pessoa adulta', 'a', 170),
  i('🚲', 'Bicicleta', 'c', 175), i('🦙', 'Lhama', 'a', 180), i('🏍️', 'Moto', 'c', 205), i('🚪', 'Porta', 'a', 210),
  i('🐎', 'Cavalo (até a cabeça)', 'a', 210), i('🐅', 'Tigre (com cauda)', 'c', 280), i('🐪', 'Dromedário', 'a', 220), i('🐬', 'Golfinho', 'c', 250),
  i('🐘', 'Elefante-africano', 'a', 330), i('🦏', 'Rinoceronte', 'c', 380), i('🚜', 'Trator', 'c', 420), i('🚗', 'Carro', 'c', 430),
  i('🐊', 'Crocodilo', 'c', 450), i('🦈', 'Tubarão-branco', 'c', 450), i('🦒', 'Girafa adulta', 'a', 520), i('🌵', 'Cacto saguaro adulto', 'a', 900),
  i('🚌', 'Ônibus urbano', 'c', 1200), i('🦖', 'Tiranossauro rex', 'c', 1200), i('🐋', 'Baleia-azul', 'c', 2500),
];
