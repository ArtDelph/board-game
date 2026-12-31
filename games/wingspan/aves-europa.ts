// Pacote Europa: espécies reais, atributos e poderes criados para o Revoada.
import { lerAves } from './aves';

const EUROPA = `
Pisco-de-peito-ruivo|Erithacus rubecula|f|i f|3|t|5|21|m:sup:i:1
Chapim-real|Parus major|f|i s|4|c|4|24|f:descTuck:5
Chapim-azul|Cyanistes caeruleus|fc|i|2|c|5|19|m:tuckVarios:3
Pardal-comum|Passer domesticus|c|s|2|c|5|23|f:acoes:c
Estorninho-malhado|Sturnus vulgaris|fc|i f|3|c|5|40|f:acoes:f
Pintassilgo-europeu|Carduelis carduelis|c|s|3|t|4|24|f:tuckAte:3
Tentilhão|Fringilla coelebs|f|s|3|t|4|27|m:tuckVarios:5
Rola-turca|Streptopelia decaocto|c|s s|4|p|4|51|f:acoes:a
Andorinhão-preto|Apus apus|a|i i|4|c|3|42|f:tuckAte:3
Cegonha-branca|Ciconia ciconia|ca|p i r|8|p|2|200|b:bonusDado
Flamingo-rosado|Phoenicopterus roseus|a|i i s|7|p|2|160|f:tuckAte:3
Cisne-branco|Cygnus olor|a|s s f|8|s|2|230|m:tuckVarios:3
Garça-real|Ardea cinerea|a|p i|5|p|3|185|m:roubar:p
Guarda-rios|Alcedo atthis|a|p|4|c|4|25|m:reiniciaCom:p
Gaio-comum|Garrulus glandarius|f|s *|3|t|4|54|m:reiniciaCom:s
Pega-rabuda|Pica pica|fc|* *|4|e|3|56|m:roubar:s
Gralha-cinzenta|Corvus cornix|fca|* *|4|p|3|98|f:acoes:c
Picanço-de-dorso-ruivo|Lanius collurio|c|i r|4|t|4|28|m:roubar:r
Abelharuco|Merops apiaster|fa|i i|4|c|4|45|f:reiniciaTudo:i
Dom-fafe|Pyrrhula pyrrhula|f|s f|4|t|4|25|f:reiniciaTudo:s
Guincho-comum|Chroicocephalus ridibundus|a|p *|3|s|3|100|f:reiniciaTudo:p
Ganso-patola|Morus bassanus|a|p p p|9|s|1|170|m:cacaTodos:p
Peneireiro-vulgar|Falco tinnunculus|c|r|4|p|4|73|m:cacaTodos:r
Açor|Accipiter gentilis|f|r r *|7|p|2|105|m:caca:100
Águia-imperial|Aquila heliaca|c|r r r|9|p|1|200|m:caca:120
Coruja-das-neves|Bubo scandiacus|c|r r|6|s|2|150|b:bonusDado
Mocho-d'orelhas|Otus scops|f|i r|4|c|3|52|m:cacaDado:i
Mergulhão-de-crista|Podiceps cristatus|a|p i|5|p|3|88|m:compraVazias
Painho|Hydrobates pelagicus|a|p|3|s|2|39|m:compraVazias
Maçarico-galego|Numenius phaeopus|a|i s|4|s|4|80|b:bonusOvo
Seixoeira|Calidris canutus|a|i|3|s|4|50|b:bonusOvo
Escrevedeira-das-neves|Plectrophenax nivalis|c|s i|4|s|4|35|f:descTuck:5
Alvéola-branca|Motacilla alba|ca|i|2|e|4|27|f:maisAve
Escrevedeira-amarela|Emberiza citrinella|c|s|3|t|4|26|f:maisAve
Felosa-comum|Phylloscopus collybita|f|i|2|t|5|18|m:compraJunta
Gaivota-de-audouin|Ichthyaetus audouinii|a|p p|5|s|2|128|f:tuckAte:3
Melro-preto|Turdus merula|fc|i f|3|t|4|36|r:tuck:baralho
Rouxinol-comum|Luscinia megarhynchos|f|i f|4|t|4|24|r:tuck:mao
Gralha-calva|Corvus frugilegus|c|s i|4|p|4|90|r:tuck:baralho
Ferreirinha|Prunella modularis|fc|i|2|t|4|20|f:acoes:c
Peto-verde|Picus viridis|f|i i|4|c|3|46|f:descTuck:5
Cotovia|Alauda arvensis|c|s i|3|s|5|33|b:ovoCada:s
Gavião-da-europa|Accipiter nisus|f|r r|5|p|3|62|p:cartas:r
Águia-de-bonelli|Aquila fasciata|c|r r r|8|p|2|160|p:cartas:r
Milhafre-real|Milvus milvus|c|r i|4|p|3|160|p:sobre
Ógea|Falco subbuteo|fc|i r|4|p|3|82|p:sobre
Chapim-rabilongo|Aegithalos caudatus|f|i i|5|e|4|18|p:dupla
Garça-imperial|Ardea purpurea|a|p p i|7|p|3|130|p:dupla
Ganso-bravo|Anser anser|a|s s|5|s|4|165|p:dobro
Rouxinol-bravo|Cettia cetti|fa|i|2|t|4|18|p:dobro
`;

export const AVES_EUROPA = lerAves(EUROPA, 'europa', 'e');
