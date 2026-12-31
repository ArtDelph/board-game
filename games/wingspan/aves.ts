// Conjunto próprio de Revoada. Nomes são de espécies reais; custos, pontos e poderes são criação do projeto.
import type { Ave, Hab, Ninho, Pacote } from './tipos';

/** nome | latim | habitats | custo | pontos | ninho | ovos | envergadura | poder */
const BASE = `
Sabiá-laranjeira|Turdus rufiventris|fc|i f|3|t|4|39|m:sup:f:1
Bem-te-vi|Pitangus sulphuratus|fca|*|2|p|3|42|r:joga:f:i
João-de-barro|Furnarius rufus|c|i i|3|e|4|36|m:ovoNinho:e
Tico-tico|Zonotrichia capensis|c|s|2|t|5|23|r:ovos:t
Canário-da-terra|Sicalis flaveola|c|s|3|c|4|24|m:troca
Saíra-sete-cores|Tangara seledon|f|f f|5|t|3|22|m:com:f
Tiê-sangue|Ramphocelus bresilia|f|f i|4|t|3|27|m:sup:f:1
Sanhaço-cinzento|Thraupis sayaca|fc|f|3|t|3|28|m:todosSup:f
Tucano-toco|Ramphastos toco|f|f f *|7|c|2|118|m:ovoComida:2
Araçari-castanho|Pteroglossus castanotis|f|f *|4|c|3|55|m:ovoCartas
Arara-canindé|Ara ararauna|f|f f s|8|c|2|110|
Arara-azul|Anodorhynchus hyacinthinus|fc|s s f|9|c|2|128|
Papagaio-verdadeiro|Amazona aestiva|f|f s|5|c|3|68|m:troca
Maritaca|Pionus maximiliani|f|s f|3|c|4|48|m:tuckMao:compra
Periquito-rei|Eupsittula aurea|c|s|3|c|3|40|m:tuckMao:ovo
Tuim|Forpus xanthopterygius|fc|s|1|c|5|20|m:tuckPaga:s
Pica-pau-de-banda-branca|Dryocopus lineatus|f|i i|4|c|3|52|m:cacheSup:i
Pica-pau-do-campo|Colaptes campestris|fc|i i|3|c|3|47|m:com:i
Pica-pau-anão|Picumnus cirratus|f|i|2|c|4|16|m:sup:i:1
Gralha-cancã|Cyanocorax cyanopogon|f|* *|3|t|4|50|m:cacheCom:s
Gralha-picaça|Cyanocorax chrysops|f|* *|4|t|3|52|m:cacheCom:f
Gralha-azul|Cyanocorax caeruleus|f|s f|5|t|3|54|m:cacheSup:s
Araçuã|Ortalis squamata|f|f s|4|p|3|60|m:ovoAqui
Jacuguaçu|Penelope obscura|f|f f *|7|p|2|92|
Mutum-de-penacho|Crax fasciolata|fc|f s s|8|p|2|110|
Jacutinga|Aburria jacutinga|f|f f f|9|p|2|105|
Surucuá-variado|Trogon surrucura|f|f i|4|c|2|40|m:com:i
Udu-de-coroa-azul|Momotus momota|f|i f|5|c|2|45|b:ganha:i:2
Beija-flor-tesoura|Eupetomena macroura|fc|f|4|t|2|16|m:todosCom
Beija-flor-de-veste-preta|Anthracothorax nigricollis|fa|f|3|t|2|15|m:menosFlor
Rabo-branco-acanelado|Phaethornis pretrei|f|f|2|t|3|14|m:com:f
Choca-da-mata|Thamnophilus caerulescens|f|i i|3|t|4|22|m:com:i
Trepador-coleira|Anabazenops fuscus|f|i|3|c|3|26|m:sup:i:1
Arapaçu-do-cerrado|Lepidocolaptes angustirostris|fc|i|2|c|4|28|m:repete
Tangará|Chiroxiphia caudata|f|f|2|t|4|18|r:comida:f
Araponga|Procnias nudicollis|f|f f|6|t|2|50|
Anambé-branco-de-rabo-preto|Tityra cayana|f|i f|4|c|3|36|b:outra:f
Uirapuru|Cyphorhinus arada|f|i i i|6|t|2|20|m:repete
Gaturamo|Euphonia violacea|f|f|3|c|4|18|b:tudo:f
Sabiá-do-campo|Mimus saturninus|c|i f|3|t|4|37|m:repete
Gavião-carijó|Rupornis magnirostris|fc|r *|4|p|3|72|m:caca:60
Gavião-caboclo|Heterospizias meridionalis|c|r r|5|p|2|129|m:caca:100
Harpia|Harpia harpyja|f|r r r|9|p|1|200|m:caca:130
Águia-cinzenta|Urubitinga coronata|c|r r *|8|p|1|178|m:caca:100
Carcará|Caracara plancus|c|r i|5|p|3|123|r:predador
Quiriquiri|Falco sparverius|c|r|3|c|4|57|m:caca:40
Falcão-de-coleira|Falco femoralis|c|r *|4|p|3|90|m:caca:65
Acauã|Herpetotheres cachinnans|fc|r r|6|c|1|90|m:cacaDado:r
Coruja-buraqueira|Athene cunicularia|c|i r|5|s|3|57|m:cacaDado:r
Suindara|Tyto furcata|cf|r r|5|c|4|100|m:cacaDado:r
Murucututu|Pulsatrix perspicillata|f|r r i|7|c|2|120|m:cacaDado:r
Caburé|Glaucidium brasilianum|f|r|3|c|4|38|m:caca:30
Urubu-rei|Sarcoramphus papa|fc|* * *|7|p|1|190|r:predador
Urubu-de-cabeça-preta|Coragyps atratus|fca|*|2|e|2|145|r:predador
Seriema|Cariama cristata|c|i r|5|p|3|100|m:ovoComida:2
Ema|Rhea americana|c|s s i|8|s|6|150|b:ovoCada:s
Perdigão|Rhynchotus rufescens|c|s i|5|s|5|65|m:ovoAqui
Codorna-amarela|Nothura maculosa|c|s|3|s|6|40|m:ovoAqui
Quero-quero|Vanellus chilensis|ca|i|2|s|4|83|r:ovos:s
Coleirinho|Sporophila caerulescens|c|s|2|t|4|19|m:ovo
Curió|Sporophila angolensis|ca|s s|4|t|3|24|m:ovo
Azulão|Cyanoloxia brissonii|fc|s i|4|t|3|27|m:sup:s:1
Cardeal|Paroaria coronata|ca|s f|4|t|3|30|b:ganha:s:3
Pássaro-preto|Gnorimopsar chopi|c|s i|3|c|4|37|m:tuckMao:comida:s
Chopim|Molothrus bonariensis|c|*|1|e|3|33|r:ovos:t
Guaxe|Cacicus haemorrhous|fa|f i|4|p|3|42|m:tuckMao:ovo
Japu|Psarocolius decumanus|f|f i *|5|e|3|70|m:todosCompram
Polícia-inglesa|Leistes superciliaris|ca|s|2|s|5|30|m:tuckPaga:s
Noivinha-branca|Xolmis velatus|c|i|3|c|3|32|b:bonus
Tesourinha|Tyrannus savana|c|i i|4|t|3|40|m:tuckPaga:i
Suiriri|Tyrannus melancholicus|fca|i|2|t|3|38|r:joga:c:i
Príncipe|Pyrocephalus rubinus|ca|i|3|t|3|24|b:ganha:i:1
Lavadeira-mascarada|Fluvicola nengeta|a|i|2|e|3|23|m:sup:i:1
Andorinha-do-campo|Progne tapera|ca|i i|2|c|5|32|m:tuckMao:compra
Andorinha-pequena-de-casa|Pygochelidon cyanoleuca|fca|i|1|c|5|26|m:tuckPaga:i
Andorinhão-do-temporal|Chaetura meridionalis|fa|i i|3|c|4|34|m:tuckMao:comida:i
Anu-branco|Guira guira|c|i *|3|p|5|46|m:ovoNinho:p
Anu-preto|Crotophaga ani|ca|i|2|t|5|44|m:ovoNinho:t
Alma-de-gato|Piaya cayana|f|i i|5|t|3|46|m:ovoCartas
Pomba-asa-branca|Patagioenas picazuro|fc|s s|4|p|4|70|m:ovoNinho:p
Rolinha-roxa|Columbina talpacoti|c|s|1|t|5|28|m:ovoNinho:t
Avoante|Zenaida auriculata|c|s|2|s|5|40|m:ovoNinho:s
Juriti|Leptotila verreauxi|f|s f|3|p|4|48|b:ovoCada:p
Tuiuiú|Jabiru mycteria|a|p p r|9|p|2|260|
Cabeça-seca|Mycteria americana|a|p p|6|p|3|160|m:menosAgua
Colhereiro|Platalea ajaja|a|p i|6|p|2|127|m:compraDesc
Guará|Eudocimus ruber|a|i i|5|p|2|95|b:bandeja:3
Garça-branca-grande|Ardea alba|a|p *|4|p|3|140|m:compraDesc
Garça-moura|Ardea cocoi|a|p p *|7|p|2|180|m:distribui
Socó-boi|Tigrisoma lineatum|a|p r|6|p|2|120|m:cacaDado:p
Savacu|Nycticorax nycticorax|a|p|4|p|4|112|m:cacaDado:p
Biguá|Nannopterum brasilianum|a|p|3|p|4|100|m:cacaDado:p
Biguatinga|Anhinga anhinga|a|p p|5|p|3|114|m:caca:75
Martim-pescador-grande|Megaceryle torquata|a|p|4|c|3|65|m:cacaDado:p
Martim-pescador-pequeno|Chloroceryle americana|a|p|3|c|4|30|m:caca:30
Jaçanã|Jacana jacana|a|i|3|s|4|45|m:ovo
Frango-d'água|Gallinula galeata|a|s i|3|t|5|55|m:ovoAqui
Irerê|Dendrocygna viduata|a|s|3|s|6|85|m:tuckMao:ovo
Marreca-ananaí|Amazonetta brasiliensis|a|s i|4|s|5|65|m:compra
Pato-do-mato|Cairina moschata|a|s s p|7|c|5|130|b:compra3
Anhuma|Anhima cornuta|a|s s f|7|s|3|170|
Curicaca|Theristicus caudatus|ca|i r|5|p|3|140|m:com:i
Maçarico-de-perna-amarela|Tringa flavipes|a|i|2|s|4|64|m:muda
Talha-mar|Rynchops niger|a|p p|4|s|3|110|m:tuckPaga:p
Trinta-réis-grande|Phaetusa simplex|a|p|3|s|3|92|m:muda
Gavião-caramujeiro|Rostrhamus sociabilis|a|i i|4|p|3|106|b:tudo:i
Águia-pescadora|Pandion haliaetus|a|p|5|p|2|170|m:todosSup:p
Mergulhão-caçador|Podilymbus podiceps|a|p i|3|p|5|45|m:compra
Saracura-do-mato|Aramides saracura|fa|i s|4|t|4|55|b:compra3
Curutié|Certhiaxis cinnamomeus|a|i|2|e|3|17|b:bonus
`;

export function lerAves(texto: string, pacote: Pacote, prefixo: string): Ave[] {
  return texto.trim().split('\n').map((linha, i) => {
    const [nome, latim, hab, custo, pontos, ninho, ovos, env, poder] = linha.split('|');
    return {
      id: `${prefixo}${i + 1}`, nome, latim, habitats: hab.split('') as Hab[], custo: custo ? custo.split(' ') : [],
      pontos: +pontos, ninho: ninho as Ninho, ovos: +ovos, env: +env, poder: poder ?? '', pacote,
    };
  });
}

export const AVES_BASE = lerAves(BASE, 'base', 'b');
