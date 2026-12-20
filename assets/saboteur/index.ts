// Arte nao oficial (scans do Saboteur 2): versos das cartas e anoes dos papeis.
export { default as versoCaminho } from './verso-caminho.jpg';
export { default as versoPapel } from './verso-papel.jpg';
export { default as papelMinerador } from './papel-minerador.jpg';
export { default as papelSaboteiro } from './papel-saboteiro.jpg';
export { CartaAcao, CartaOuro, Destino, IconeFerr, Pepita, type Ferr } from './Cartas';

// Cartas de acao (scans do Saboteur: The Duel, nao oficiais), por chave de carta do jogo.
import a_qPica from './acao-q-pica.jpg';
import a_qLanterna from './acao-q-lanterna.jpg';
import a_qCarrinho from './acao-q-carrinho.jpg';
import a_cPica from './acao-c-pica.jpg';
import a_cLanterna from './acao-c-lanterna.jpg';
import a_cCarrinho from './acao-c-carrinho.jpg';
import a_c2PL from './acao-c2-pica_lanterna.jpg';
import a_c2PC from './acao-c2-pica_carrinho.jpg';
import a_c2LC from './acao-c2-lanterna_carrinho.jpg';
import a_desaba from './acao-desaba.jpg';
import a_mapa from './acao-mapa.jpg';
export const imgAcao: Record<string, string> = {
  'q:pica': a_qPica,
  'q:lanterna': a_qLanterna,
  'q:carrinho': a_qCarrinho,
  'c:pica': a_cPica,
  'c:lanterna': a_cLanterna,
  'c:carrinho': a_cCarrinho,
  'c2:pica+lanterna': a_c2PL,
  'c2:pica+carrinho': a_c2PC,
  'c2:lanterna+carrinho': a_c2LC,
  'desaba': a_desaba,
  'mapa': a_mapa,
};

// Caminhos, inicio, destinos e ouro (scans do Saboteur 1, nao oficiais).
import cam_cruz from './cam-cruz.jpg';
import cam_tNES from './cam-tNES.jpg';
import cam_tESW from './cam-tESW.jpg';
import cam_retaV from './cam-retaV.jpg';
import cam_retaH from './cam-retaH.jpg';
import cam_curvaNE from './cam-curvaNE.jpg';
import cam_curvaES from './cam-curvaES.jpg';
import cam_xCruz from './cam-xCruz.jpg';
import cam_xNES from './cam-xNES.jpg';
import cam_xESW from './cam-xESW.jpg';
import cam_xNS from './cam-xNS.jpg';
import cam_xEW from './cam-xEW.jpg';
import cam_xNE from './cam-xNE.jpg';
import cam_xES from './cam-xES.jpg';
import cam_xN from './cam-xN.jpg';
import cam_xE from './cam-xE.jpg';
import inicio_img from './inicio.jpg';
import meta_ouro_img from './meta-ouro.jpg';
import meta_carvao_img from './meta-carvao.jpg';
import ouro_1_img from './ouro-1.jpg';
import ouro_2_img from './ouro-2.jpg';
import ouro_3_img from './ouro-3.jpg';
export const camImg: Record<string, string> = { cruz: cam_cruz, tNES: cam_tNES, tESW: cam_tESW, retaV: cam_retaV, retaH: cam_retaH, curvaNE: cam_curvaNE, curvaES: cam_curvaES, xCruz: cam_xCruz, xNES: cam_xNES, xESW: cam_xESW, xNS: cam_xNS, xEW: cam_xEW, xNE: cam_xNE, xES: cam_xES, xN: cam_xN, xE: cam_xE };
export const imgInicio = inicio_img;
export const imgMeta = { ouro: meta_ouro_img, carvao: meta_carvao_img };
export const imgOuro: Record<number, string> = { 1: ouro_1_img, 2: ouro_2_img, 3: ouro_3_img };
