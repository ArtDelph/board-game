// Fotos do Wikimedia Commons (reduzidas para 640 px). Manter autor, licença e link em toda exibição.
import alter from '../../../assets/mochilao/alter.webp';
import veropeso from '../../../assets/mochilao/veropeso.webp';
import teatro from '../../../assets/mochilao/teatro.webp';
import jalapao from '../../../assets/mochilao/jalapao.webp';
import bonito from '../../../assets/mochilao/bonito.webp';
import pantanal from '../../../assets/mochilao/pantanal.webp';
import veadeiros from '../../../assets/mochilao/veadeiros.webp';
import brasilia from '../../../assets/mochilao/brasilia.webp';
import iguacu from '../../../assets/mochilao/iguacu.webp';
import gramado from '../../../assets/mochilao/gramado.webp';
import floripa from '../../../assets/mochilao/floripa.webp';
import jardim from '../../../assets/mochilao/jardim.webp';
import pelourinho from '../../../assets/mochilao/pelourinho.webp';
import lencois from '../../../assets/mochilao/lencois.webp';
import galinhas from '../../../assets/mochilao/galinhas.webp';
import noronha from '../../../assets/mochilao/noronha.webp';
import ouropreto from '../../../assets/mochilao/ouropreto.webp';
import paraty from '../../../assets/mochilao/paraty.webp';
import cristo from '../../../assets/mochilao/cristo.webp';
import paulista from '../../../assets/mochilao/paulista.webp';

export interface Foto { src: string; autor: string; licenca: string; pagina: string }
export const FOTOS: Record<string, Foto> = {
  "Alter do Chão": { src: alter, autor: "idobi", licenca: "CC BY-SA 3.0", pagina: "https://commons.wikimedia.org/wiki/File:Alter_do_Ch%C3%A3o_486a.jpg" },
  "Ver-o-Peso": { src: veropeso, autor: "Mauricio Mercer", licenca: "CC BY-SA 2.0", pagina: "https://commons.wikimedia.org/wiki/File:Ver-oPeso-Belem.jpg" },
  "Teatro Amazonas": { src: teatro, autor: "Susan Valentim", licenca: "CC BY-SA 4.0", pagina: "https://commons.wikimedia.org/wiki/File:Noite_no_Teatro_Amazonas_(cropped).jpg" },
  "Jalapão": { src: jalapao, autor: "Gabriel Castaldini", licenca: "CC BY-SA 3.0", pagina: "https://commons.wikimedia.org/wiki/File:Terras_Altas_do_Brasil.jpg" },
  "Bonito": { src: bonito, autor: "Caio Vilela", licenca: "CC BY-SA 3.0", pagina: "https://commons.wikimedia.org/wiki/File:Abismo_Anhumas,_Bonito,_MS.JPG" },
  "Pantanal": { src: pantanal, autor: "Ale Bertassoni", licenca: "CC BY-SA 4.0", pagina: "https://commons.wikimedia.org/wiki/File:As_montanhas_da_plan%C3%ADcie.jpg" },
  "Chapada dos Veadeiros": { src: veadeiros, autor: "MTur Destinos", licenca: "Domínio público", pagina: "https://commons.wikimedia.org/wiki/File:Chapada_Veadeiros,_Alto_Paraiso_GO_-_40252529604.jpg" },
  "Brasília": { src: brasilia, autor: "Casa de América", licenca: "CC BY-SA 2.0", pagina: "https://commons.wikimedia.org/wiki/File:Senado_Federal._Brasilia_2010_(32579481737).jpg" },
  "Cataratas do Iguaçu": { src: iguacu, autor: "Mariordo (Mario Roberto Durán Ortiz)", licenca: "CC BY-SA 4.0", pagina: "https://commons.wikimedia.org/wiki/File:Aerial_Foz_de_Igua%C3%A7u_26_Nov_2005.jpg" },
  "Gramado": { src: gramado, autor: "Felipe Valduga from Porto Alegre, Brazil", licenca: "CC BY 2.0", pagina: "https://commons.wikimedia.org/wiki/File:Panorama_of_Centro_de_Gramado_at_night_(24884860720).jpg" },
  "Florianópolis": { src: floripa, autor: "FREITASFOTOS", licenca: "CC BY-SA 4.0", pagina: "https://commons.wikimedia.org/wiki/File:Ponte_Herc%C3%ADlio_Luz_FREITASFOTOS_002.jpg" },
  "Jardim Botânico": { src: jardim, autor: "Hicham El Banine", licenca: "CC BY-SA 4.0", pagina: "https://commons.wikimedia.org/wiki/File:Jardim_Bot%C3%A2nico_Centro_Curitiba.jpg" },
  "Pelourinho": { src: pelourinho, autor: "Andrevruas", licenca: "CC BY-SA 3.0", pagina: "https://commons.wikimedia.org/wiki/File:Salvadorpelourinho.jpg" },
  "Lençóis Maranhenses": { src: lencois, autor: "Julius Dadalti", licenca: "CC BY-SA 4.0", pagina: "https://commons.wikimedia.org/wiki/File:Len%C3%A7%C3%B3is_Maranhenses_2018.jpg" },
  "Porto de Galinhas": { src: galinhas, autor: "Cleferson Comarela", licenca: "CC BY-SA 3.0", pagina: "https://commons.wikimedia.org/wiki/File:Porto_de_Galinhas-003.jpg" },
  "Fernando de Noronha": { src: noronha, autor: "Eduardo Muruci", licenca: "CC BY-SA 3.0", pagina: "https://commons.wikimedia.org/wiki/File:EDUARDO_MURUCI_-_BAIA_DOS_PORCOS-(recorte).jpg" },
  "Ouro Preto": { src: ouropreto, autor: "Rosino", licenca: "CC BY-SA 2.0", pagina: "https://commons.wikimedia.org/wiki/File:Ouro_Preto,_Brazil,_2011_(cropped).jpg" },
  "Paraty": { src: paraty, autor: "Ministério da Cultura", licenca: "CC BY 2.0", pagina: "https://commons.wikimedia.org/wiki/File:Museu_de_Arte_Sacra_de_Paraty_01.jpg" },
  "Cristo Redentor": { src: cristo, autor: "Arne Müseler", licenca: "CC BY-SA 3.0 de", pagina: "https://commons.wikimedia.org/wiki/File:Christ_the_Redeemer_-_Cristo_Redentor.jpg" },
  "Avenida Paulista": { src: paulista, autor: "Mike Peel (www.mikepeel.net)", licenca: "CC BY-SA 4.0", pagina: "https://commons.wikimedia.org/wiki/File:At_Avenida_Paulista,_S%C3%A3o_Paulo_2019_40.jpg" },
};
