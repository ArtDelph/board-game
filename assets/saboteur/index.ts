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

// Saboteur 2 (expansao): papeis e acoes (scans nao oficiais).
import s2Aprov_img from './s2-aproveitador.jpg';
import s2Geo_img from './s2-geologo.jpg';
import s2Chefe_img from './s2-chefe.jpg';
import s2Verde_img from './s2-verde.jpg';
import s2Azul_img from './s2-azul.jpg';
import a2Livre_img from './a2-livre.jpg';
import a2Roubo_img from './a2-roubo.jpg';
import a2Preso_img from './a2-preso.jpg';
import a2Insp_img from './a2-inspecao.jpg';
import a2Chap_img from './a2-chapeus.jpg';
import a2Trocar_img from './a2-trocar.jpg';
import a2Maos_img from './a2-maosfora.jpg';
export const papelS2: Record<string, string> = { aprov: s2Aprov_img, geo: s2Geo_img, chefe: s2Chefe_img, vd: s2Verde_img, az: s2Azul_img };
Object.assign(imgAcao, { livre: a2Livre_img, roubo: a2Roubo_img, preso: a2Preso_img, inspecao: a2Insp_img, chapeus: a2Chap_img, trocar: a2Trocar_img, maosfora: a2Maos_img });

// Caminhos novos do Saboteur 2.
import s2c_dAz1 from './s2-cam-dAz1.jpg';
import s2c_dAz2 from './s2-cam-dAz2.jpg';
import s2c_dAz3 from './s2-cam-dAz3.jpg';
import s2c_dVd1 from './s2-cam-dVd1.jpg';
import s2c_dVd2 from './s2-cam-dVd2.jpg';
import s2c_dVd3 from './s2-cam-dVd3.jpg';
import s2c_esc1 from './s2-cam-esc1.jpg';
import s2c_esc2 from './s2-cam-esc2.jpg';
import s2c_esc3 from './s2-cam-esc3.jpg';
import s2c_esc4 from './s2-cam-esc4.jpg';
import s2c_ponte from './s2-cam-ponte.jpg';
import s2c_dcA from './s2-cam-dcA.jpg';
import s2c_dcB from './s2-cam-dcB.jpg';
import s2c_o1 from './s2-cam-o1.jpg';
import s2c_o2 from './s2-cam-o2.jpg';
import s2c_o3 from './s2-cam-o3.jpg';
import s2c_o4 from './s2-cam-o4.jpg';
import s2c_o5 from './s2-cam-o5.jpg';
import s2c_o6 from './s2-cam-o6.jpg';
import s2c_o7 from './s2-cam-o7.jpg';
import s2c_o8 from './s2-cam-o8.jpg';
import s2c_o9 from './s2-cam-o9.jpg';
import s2c_o10 from './s2-cam-o10.jpg';
import s2c_o11 from './s2-cam-o11.jpg';
import s2c_o12 from './s2-cam-o12.jpg';
import s2c_o13 from './s2-cam-o13.jpg';
import s2c_o14 from './s2-cam-o14.jpg';
import s2c_o15 from './s2-cam-o15.jpg';
Object.assign(camImg, { dAz1: s2c_dAz1, dAz2: s2c_dAz2, dAz3: s2c_dAz3, dVd1: s2c_dVd1, dVd2: s2c_dVd2, dVd3: s2c_dVd3, esc1: s2c_esc1, esc2: s2c_esc2, esc3: s2c_esc3, esc4: s2c_esc4, ponte: s2c_ponte, dcA: s2c_dcA, dcB: s2c_dcB, o1: s2c_o1, o2: s2c_o2, o3: s2c_o3, o4: s2c_o4, o5: s2c_o5, o6: s2c_o6, o7: s2c_o7, o8: s2c_o8, o9: s2c_o9, o10: s2c_o10, o11: s2c_o11, o12: s2c_o12, o13: s2c_o13, o14: s2c_o14, o15: s2c_o15 });
