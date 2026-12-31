// Pacote Oceania (parcial): espécies reais, atributos e poderes criados para o Revoada. Envergadura 0 = não voa.
import { lerAves } from './aves';

const OCEANIA = `
Emu|Dromaius novaehollandiae|c|s f f|8|s|4|0|j:ovoCada:s
Casuar|Casuarius casuarius|f|f f f|9|s|2|0|j:ovoFileira
Quivi-marrom|Apteryx mantelli|f|i i|5|c|2|0|j:ovoPorPar:f
Kakapo|Strigops habroptila|f|f s|6|s|2|0|j:guardaAte:f:4
Takahe|Porphyrio hochstetteri|c|s s|5|s|2|0|j:ovoPorPar:c
Weka|Gallirallus australis|ca|i *|4|s|3|0|m:sup:i:1
Pinguim-azul|Eudyptula minor|a|p p|5|c|2|0|j:guardaAte:p:4
Kookaburra|Dacelo novaeguineae|f|r i|5|c|3|60|m:caca:50
Pega-australiana|Gymnorhina tibicen|c|i *|4|t|3|75|j:guardaAte:i:3
Corvo-australiano|Corvus coronoides|fc|* *|4|p|3|100|j:guardaAte:r:3
Cacatua-de-crista-amarela|Cacatua galerita|fc|s s|5|c|3|100|m:tuckMao:compra
Cacatua-rosa|Eolophus roseicapilla|c|s|3|c|3|75|j:tuckFileira
Periquito-australiano|Melopsittacus undulatus|c|s|2|c|5|30|j:tuckFileira
Lóris-arco-íris|Trichoglossus moluccanus|f|f f|4|c|2|46|m:com:f
Rosela-oriental|Platycercus eximius|fc|s f|4|c|4|48|m:todosSup:s
Carriça-azul|Malurus cyaneus|c|i|2|e|4|10|j:ovoCada:e
Cauda-de-leque|Rhipidura leucophrys|fca|i|3|t|3|30|j:ovoCada:t
Melífago-de-nova-holanda|Phylidonyris novaehollandiae|f|f i|4|t|3|20|m:compraJunta
Tuí|Prosthemadera novaeseelandiae|f|f f|5|t|3|46|r:joga:f:f
Cisne-negro|Cygnus atratus|a|s s|6|s|3|180|j:ovoCada:s
Pelicano-australiano|Pelecanus conspicillatus|a|p p p|8|s|2|250|m:distribui
Íbis-branco|Threskiornis molucca|ca|i *|3|p|4|120|m:ovoComida:2
Colhereiro-real|Platalea regia|a|p i|6|p|2|120|j:bonus4
Águia-de-cauda-cunha|Aquila audax|c|r r r|9|p|1|230|m:caca:120
Boobook|Ninox boobook|f|r i|4|c|3|72|m:cacaDado:r
Frogmouth|Podargus strigoides|f|i r|5|p|3|80|j:ovoPorPar:f
Pássaro-lira|Menura novaehollandiae|f|i i|6|t|1|76|j:bonus4
Jacu-de-peru|Alectura lathami|f|f s|5|s|4|85|j:ovoFileira
Galinha-sultana|Porphyrio melanotus|a|s i|4|p|5|90|j:ovoFileira
Caimão-de-mallee|Leipoa ocellata|c|s s i|7|s|5|70|j:ovoCada:s
`;

export const AVES_OCEANIA = lerAves(OCEANIA, 'oceania', 'o');
