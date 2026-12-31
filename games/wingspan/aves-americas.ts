// Pacote Americas: aves do México, Caribe e Andes; atributos e poderes criados para o Revoada.
import { lerAves } from './aves';

const AMERICAS = `
Quetzal-resplandecente|Pharomachrus mocinno|f|f f f|8|c|2|38|
Condor-dos-andes|Vultur gryphus|c|* * *|7|p|1|300|r:predador
Albatroz-errante|Diomedea exulans|a|p p p|9|s|1|320|
Galo-da-serra-andino|Rupicola peruvianus|f|f f i|6|p|2|60|
Momoto-de-testa-turquesa|Eumomota superciliosa|fc|i f|4|c|3|40|m:com:i
Tucano-de-bico-arco-íris|Ramphastos sulfuratus|f|f f|5|c|3|100|m:ovoComida:2
Flamingo-andino|Phoenicoparrus andinus|a|i s|6|p|1|150|m:compraDesc
Papa-léguas|Geococcyx californianus|c|i r|4|p|4|55|m:caca:50
Tordo-cubano|Turdus plumbeus|fc|i f|3|t|3|35|m:sup:f:1
Todi-de-cuba|Todus multicolor|f|i|2|c|4|17|m:sup:i:1
Fragata|Fregata magnificens|a|p p|5|p|2|230|m:roubar:p
Pinguim-de-humboldt|Spheniscus humboldti|a|p p|4|s|2|0|m:cacaDado:p
Ibis-escarlate|Plegadis chihi|ca|i|3|p|4|94|m:ovo
Peru-ocelado|Meleagris ocellata|c|s s f|6|s|4|120|b:ovoCada:s
Saí-azul|Dacnis cayana|f|f|3|t|3|22|m:tuckMao:compra
Caracará-da-patagônia|Phalcoboenus australis|ca|r|4|p|3|120|m:caca:65
`;

export const AVES_AMERICAS = lerAves(AMERICAS, 'americas', 'm');
