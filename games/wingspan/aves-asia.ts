// Pacote Asia (só cartas): espécies reais, atributos e poderes criados para o Revoada.
import { lerAves } from './aves';

const ASIA = `
Pavão-indiano|Pavo cristatus|fc|s f f|8|s|3|160|b:ovoColuna
Faisão-dourado|Chrysolophus pictus|f|s s i|6|s|4|70|b:ovoColuna
Galo-banquiva|Gallus gallus|fc|s i|4|s|5|55|j:grupoNinho:s
Pato-mandarim|Aix galericulata|fa|s s|4|c|5|70|j:grupoNinho:c
Grou-da-manchúria|Grus japonensis|a|p s r|9|s|1|240|
Calau-bicorne|Buceros bicornis|f|f f r|7|c|1|160|m:cacheSup:f
Martim-pescador-arbóreo|Halcyon smyrnensis|fa|p i|4|c|3|40|m:cacaDado:p
Picanço-castanho|Lanius cristatus|c|i r|4|t|4|30|m:cacheSup:i
Alfaiate-comum|Orthotomus sutorius|c|i|2|t|4|16|j:grupoNinho:t
Rouxinol-do-japão|Leiothrix lutea|f|i f|4|t|4|22|b:ovoColuna
Mainá-comum|Acridotheres tristis|fc|*|2|c|5|38|m:tuckMao:ovo
Bulbul-de-bigode-vermelho|Pycnonotus jocosus|fc|f|3|t|3|28|m:sup:f:1
Tecelão-baya|Ploceus philippinus|c|s|3|p|4|22|j:grupoNinho:p
Garça-boieira|Bubulcus ibis|ca|i|2|p|4|92|m:ovo
Cormorão-pequeno|Microcarbo niger|a|p|3|p|4|90|m:cacaDado:p
Papa-figos-da-nuca-preta|Oriolus chinensis|f|f i|4|t|3|46|m:com:f
Andorinha-das-chaminés|Hirundo rustica|fca|i|2|t|4|33|b:ovoColuna
Milhafre-preto|Milvus migrans|fca|* r|4|p|3|150|r:predador
`;

export const AVES_ASIA = lerAves(ASIA, 'asia', 'a');
