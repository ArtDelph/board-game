// Lista própria de palavras secretas.
import { chave } from '../festa';

export const PALAVRAS: string[] = `
abacate abacaxi abelha abóbora abraço açaí academia acampamento acarajé açougue açúcar adesivo advogado aeroporto
agenda agulha água águia alarme alface alfaiate algema algodão alho aliança almofada alpinista aluguel amendoim
amizade âncora andorinha anel anjo antena aniversário apartamento apelido apito aposta aquário aranha árbitro arco
areia armadilha armário arquibancada arroz árvore asa aspirador assobio astronauta atalho atleta aula automóvel
avalanche aventura avestruz avião avó azeitona azulejo
babá bagagem baile bairro baiano balada balança balanço balão balde baleia banana banco bandeira bandeja banheira
baralho barata barba barco barraca barriga barulho basquete batata batedeira bateria batom baú bebê beijo beliche
berço berinjela besouro bexiga biblioteca bicicleta bigode bilhete biquíni biscoito boate bobagem boca bode boi
bola boleto bolha bolo bolsa bombeiro boneca borboleta borracha bosque bota botão boteco boxe braço brasa brigadeiro
brinco brinde brinquedo brisa broa bruxa bueiro bule buraco burro bússola buzina
cabana cabelo cabide cabra caça cachecol cachimbo cachoeira cachorro cacto cadarço cadeado cadeira caderno café
cafuné caipirinha caixa caju calçada calcanhar calendário calor cama camaleão camarão camelo câmera caminhão
camisa campainha campeão camundongo canal canário caneca canela caneta canguru canivete canoa cansaço cantina
canudo capacete capital capitão capivara capoeira caracol caramelo caranguejo carnaval carneiro carpinteiro
carrapato carrinho carro carroça carta carteira carteiro carvão casaco casamento casca cascata caspa castelo catapora
catraca cavalo caverna cebola cegonha celular cemitério cenoura cera cerca cereja cérebro certidão cerveja céu
chácara chafariz chalé chaleira chaminé champanhe chapéu charada charrete chave chefe cheiro cheque chiclete
chifre chimarrão chinelo chocalho chocolate chope chupeta churrasco chute chuva chuveiro cicatriz cidade ciência
cigarra cinema cinto cinzeiro circo cirurgia cisne ciúme classe cliente clima cobertor cobra cocada coceira cócegas
coco coelho cofre cogumelo coice cola colar colchão coleira colete colher colina colmeia colo coluna comandante
comédia cometa comício comida compasso computador concha concurso confete congresso conselho conserto consulta conta
contrato convite copa copo coqueiro coração corcunda corda cordel cordilheira coroa coronel corredor correio
corrente corrida cortina coruja corvo costela costura cotovelo couro couve cova coxinha cozinha crachá cratera
cravo creche crediário creme criança crocodilo crochê crônica cruz cueca cuíca culpa cunhado cupim cupom curativo
curinga curiosidade curral curso curva cuscuz
dado dama dança dardo data debate dedal dedo defeito delegacia delivery dente dentista deputado deserto desfile
desenho despedida destino detetive deus dezembro diamante diário dicionário dieta digestão dilúvio dinheiro
dinossauro diploma direção diretor disco disfarce dívida divórcio doação doce documento doença dominó domingo
dono dor dormitório dose dourado dragão drama drible drone ducha duelo duende dueto duna dupla duque
eclipse eco edifício edital educação efeito egoísmo eixo elástico elefante eleição elenco elevador elmo elogio
embaixada embalagem embarque embrulho emenda emergência emoção empada empate emprego empresa enchente enciclopédia
encomenda encontro endereço energia enfeite enfermeira enigma enjoo enredo ensaio ensino enterro entrada entrega
entrevista entulho envelope enxada enxame enxaqueca enxoval epidemia equador equilíbrio equipe erosão erro ervilha
escada escala escama escândalo escavadeira escola escolta escoteiro escova  escritor escritório escudo
escultura escuridão esfinge esfirra esgoto esmalte esmeralda esmola espada espaguete espantalho esparadrapo
espátula especiaria espelho espera esperança esperteza espião espiga espinafre espinho espiral espírito esponja
espuma esqueleto esquilo esquina estaca estação estádio estado estágio estalagem estampa estante estátua estepe
esterco estetoscópio estilingue estilo estofado estojo estômago estopim estoque estrada estrado estrago estrangeiro
estreia estrela estribo estrofe estudante estúdio estufa etapa etiqueta eucalipto eufonia evento exagero exame
exceção excursão exemplo exercício exército exibição exílio êxito expedição experiência explosão exportação
exposição expresso extintor extrato
fábrica fábula faca fachada faculdade fada faísca faixa fala falcão falência falha fama família fanfarra fantasia
fantasma fantoche faraó farda farelo farinha farmácia farofa farol farpa farra farsa fartura fatia fatura fauna
favela favo faxina fazenda febre fechadura feijão feijoada feira feitiço feltro fêmur fenda feno feriado ferida
fermento ferradura ferragem ferramenta ferrão ferreiro ferro ferrovia ferrugem fervura festa fiado fiança fiapo
fibra ficha ficção fichário fígado figo figurino fila filé filhote filial filme filosofia filtro fim finança
fio firma fiscal física fita fivela flagrante flanela flauta flecha flerte flexão floco flor floresta florista
fluxo foca focinho fofoca fogão fogo fogueira foguete foice folclore fole fôlego folga folha folheto folia fome
fone fonte forca força forja forma formatura formiga fornalha fornecedor forno forró forro fortaleza fortuna
fórum fóssil foto fotógrafo foz fração fragata fralda framboesa franja franquia frango fraqueza frasco frase
fraude freguês freio freira frente frequência frescura fresta frete frevo frigideira frio fritura fronha fronteira
frota fruta fuga fuinha fulano fuligem fumaça função funcionário fundação fundo funeral fungo funil funk furacão
furadeira furo furto fusca fusível fuso futebol futuro fuzil
gabarito gabinete gado gafanhoto gafe gaiola gaita gaivota gala galã galáxia galera galeria galho galinha galo
galocha galope galpão gambá gamela gancho gangorra ganso garagem garantia garça garçom garfo gargalhada gargalo
garganta gargarejo gari garimpo garoa garra garrafa garupa gás gasolina gasto gata gatilho gato gaveta gavião
gaze gazeta geada gelatina geladeira geleia geleira gelo gema gêmeo gemido gene general gênero gengibre gengiva
gênio genro gente geografia geração gerador gerente gergelim germe gesso gesto gibi gigante ginásio gincana
ginga girafa girassol gíria giro giz glacê gladiador glicose globo glória goiaba goiabada gol gola gole goleiro
golfe golfinho golpe goma gomo gôndola gongo gorila gorjeta gorro gosto gota goteira governador governo gozação
graça grade gado gráfico gralha grama gramado gramática grampo granada grandeza granizo granja granola grão
grasnido gratidão gravata grave gravidez gravura graxa grelha grêmio grená greve grife grilo grinalda gringo gripe
grisalho grito groselha grossura grua grude grumo grupo gruta guaraná guarda guardanapo guarita guerra guerreiro
guia guidão guincho guindaste guirlanda guitarra gula gume guri guru
hálito harmonia harpa haste hélice helicóptero hematoma hemisfério herança herdeiro herói hiato hibisco hidrante
hiena hierarquia hieróglifo higiene hino hipismo hipnose hipopótamo hipoteca história holofote homenagem honra hora
horário horizonte horóscopo horror horta hortelã hóspede hospício hospital hotel humor
iate içá iceberg ideia identidade ídolo iglu ignorância igreja igualdade ilha ilusão ilustração ímã imagem
imaginação imitação imobiliária imortal impacto império implante imposto imprensa impressora improviso imunidade
incêndio incenso inchaço incidente indústria infância infarto infecção inferno infinito inflação influência
informação infração ingresso inhame inimigo início injeção injustiça inocência inquilino inquérito inscrição
inseto insígnia insônia inspetor inspiração instante instinto instrumento insulto inteligência intenção interior
interrogação intervalo intestino intriga intruso intuição inundação inveja invenção inventário inverno investigação
inverso iogurte ioiô ipê íris irmandade irmão ironia irrigação isca isolamento isopor isqueiro itinerário
jabá jabuti jabuticaba jaca jacaré jade jaguar jamanta janeiro janela jangada janta japona jaqueta jararaca jardim
jardineiro jargão jarra jasmim jato jaula javali jazida jazigo jazz jeans jegue jeito jejum jenipapo jiboia
jiló jipe joalheiro joaninha joça joelho jogada jogador jogo joia joio jóquei jornada jornal jovem juba jubileu
judô juiz juízo julgamento jumento junco junho junta júpiter jura jurado juramento júri juro justiça juventude
ketchup kit
labareda lábio labirinto laboratório laço lacraia lacre ladainha ladeira lado ladrão ladrilho lagarta lagartixa
lago lagoa lagosta lágrima laguna laje lajota lama lamaçal lambada lambari lambreta lamparina lâmpada lança
lanchonete lanche lantejoula lanterna lápide lápis lapso laquê lar laranja lareira largada larva lasanha lasca
laser lata latão lateral látex laticínio latido latitude lava lavabo lavadeira lavagem lavanda lavanderia lavoura
lazer leão lebre legado legenda legião legume lei leilão leitão leite leiteiro leito leitor leitura lema lembrança
leme lenço lençol lenda lenha lenhador lentilha leoa leopardo  leque lesma lesão letra letreiro levedura
libélula liberdade libra lição licença licor liderança liga ligação lima limão limbo limite limonada limpeza
lince linchamento linda linguagem língua linguiça linha linho liquidação liquidificador líquido lírio lisonja lista
listra litoral litro liturgia livraria livre livro lixa lixeira lixo lobisomem lobo locadora locomotiva locutor
lodo logotipo loja lombada lombo lona longitude lontra lorota losango lotação lote loteria lótus louça louco loura
louro lousa louvor lua luar lucidez lucro lufada lugar lula lume luminária lunar luneta lupa lúpulo lustre luta
lutador luto luva luxo luz
maçã macaco macarrão machado madeira madrinha mágica maiô mala malabarista mamadeira mamão manga mangueira manteiga mapa maquiagem máquina maracujá marinheiro mariposa marreta martelo máscara mato medalha médico medo meia mel melancia melão memória mendigo mentira mercado mergulho mesa metrô microfone milho mímica mina mingau minhoca mochila moeda moinho mola moldura montanha morango morcego mortadela mosca mosquito moto motor muleta múmia muralha muro museu música
nabo nadador namoro nariz nascente natação natal navalha navio neblina negócio neto neve ninho nobreza noite noiva nome novela novelo noz nuvem
oásis óculos oficina oitava óleo olfato olho olimpíada ombro onça ônibus onda ópera orelha órfão orquestra orquídea orvalho osso ostra ouriço ouro outono ouvido ovelha ovo
pá paçoca padaria padeiro padre pagode paiol paisagem palácio palco palhaço palito palmeira pamonha panela pandeiro pano pantufa pão papagaio paraquedas parede parque passaporte pássaro pastel pata patim pato pavão paz pé pedal pedra pedreiro peixe peneira pente pepino pera perfume pergaminho periquito pérola peru peruca pesadelo pescador pescoço peteca piada piano picada picolé pijama pilha piloto pimenta pinça pincel pinguim pinheiro pintor piolho pipa pipoca piquenique pirâmide pirata pires pirulito piscina pista pistola pitanga pizza placa planeta plantação plateia pneu pó poço poeira poesia polícia polvo pomada pombo ponte porão porco porta porteiro porto poste pote praça praia prateleira prato preço prefeito preguiça presente presépio prisão professor promessa prova pudim pulga pulmão pulseira punho
quadra quadrilha quadro quarentena quartel quarto quartzo queijo queimada queixo querosene quiabo quilombo quintal quiosque
rabanete rabo radar rádio rainha raio raiz ralador ramo rampa rancho rapadura raposa raquete rasteira ratoeira rato receita recheio recibo recorde recreio rede rédea redemoinho refém refrigerante régua rei relâmpago religião relógio remédio remo renda repolho repórter represa réptil resfriado resgate respeito restaurante retrato reunião réveillon revista riacho rima ringue rins rio riqueza risada ritmo robô rocha rodamoinho rodeio rodovia rodízio roleta rolha romance ronco rosa rosca rosto roteiro roubo roupa rua rubi ruga rugido ruído ruína
sábado sabão sabiá sabonete sabor sacada saca-rolhas sacola sacristia safári safira saia saída sal sala salada salame salário saleiro salgado saliva salmão salsicha salto salva-vidas samambaia samba sandália sanduíche sanfona sangue sanguessuga santo sapateiro sapato sapo saque sarampo sardinha sargento satélite saudade saúva saxofone seca secador sede seda segredo segurança seiva sela selo selva semáforo semana semente senado senha sentinela sepultura sereia serenata seringa serpente serra serralheiro serrote sertão servente sigilo sílaba silêncio silo sinal sinfonia sino sintoma sirene siri sítio skate soberano sobrado sobrancelha sobremesa sobrenome sobrinho sociedade soco sofá sogra sol solado soldado soldador solidão solo soluço sombra sombrancelha sombrinha sonâmbulo soneca sonho sono sopa sopro soro sorriso sorte sorteio sorvete sótão sotaque suco sucata suéter suor supermercado surdo surfe surpresa suspeito suspensório suspiro sussurro susto sutiã
tabaco tabela tabuada tábua tabuleiro taça tacho taco tagarela tainha tala talco talento talher talismã talo tamanco tamanduá tambor tamborim tampa tanajura tanga tangerina tanque tapa tapete tapioca tapume taquara tarde tarefa tarifa tarimba tarraxa tarraqueta tartaruga tatu tatuagem taxa táxi tear teatro tecelão tecido tecla teclado técnica teia teimosia tela telefone telégrafo telescópio televisão telha telhado tema temperatura tempestade templo tempo temporada tenaz tenda tênis tenor tentação tentáculo teor teoria termômetro terno terra terraço terremoto terreno território terror tesouro tesoura testa testamento testemunha teto texto tia tigela tigre tijolo timão time timidez tina tinta tinteiro tio tipo tirano tiro título toalha toca tocha toco toga toldo tomada tomate tombo tonel tontura topete topo toque tora tórax torcedor torcida tormenta torneio torneira torniquete torno tornozelo toró torrada torre torresmo torta tortura tosse tostão touca toucinho toupeira tourada touro toxina trabalho traça tração tradição tradutor tráfego tragédia trago traição traidor trailer traje trajeto trama trambolho trampolim tranca trança trancoso tranquilidade transe trânsito transmissão transplante transporte trapaça trapézio trapiche trapo traqueia trator trauma travesseiro travessa travessia travessura trégua treino trem tremor tremoço trena trenó trepadeira tresloucado trevo trevas triagem tribo tribuna tributo tricô tridente trigo trilha trilho trimestre trincheira trinco trindade trinta trio tripa tripé triplo tripulação tristeza triunfo troco troça troféu trombeta trombone trompa tronco trono tropa tropeço tropeiro trópico trote trouxa trovão trovador trufa truque truta tubarão tubo tucano tufão tule tulipa tumba tumor tumulto túmulo túnel túnica turbante turbina turista turma turno turquesa tutano tutela tutor
uísque uivo úlcera ultimato ultraje umbigo umidade unguento unha união unicórnio uniforme universo universidade urgência urina urna urro urso urtiga urubu usina usura usurpador útero utopia uva
vaca vacina vácuo vadiagem vaga vagalume vagão vagem vaia vaidade vaivém vala vale valentia validade valsa válvula vampiro vandalismo vaqueiro vaquinha vara varal varanda vareta variedade varinha varíola várzea vasilha vaso vassoura vastidão vatapá vaticínio vau vazamento veado vedação vegetação veia veículo veio vela veleiro veludo vencedor venda vendaval vendedor veneno veneziana ventania ventarola ventilador vento ventosa ventre ventríloquo ventura verão verba verbete verbo verdade verdura vereador vereda veredito vergonha verme verniz verruga versão verso vértebra vertigem vesícula vespa véspera veste vestiário vestíbulo vestido vestígio veterano veterinário véu vexame vez via viaduto viagem viajante viatura víbora vício vida videira vidraça vidro viela viga vigarice vigário vigia vigilância vigor vila vilão vime vinagre vinco vínculo vingança vinha vinho viola violão violência violeta violino violoncelo virada virilha virtude vírus viseira visgo visita visto vista vitamina vitória vitrine vitrola viúva viveiro vivenda viver vizinhança vizinho voador voadeira vocação vocabulário vodca vogal volante vôlei volume voluntário volúpia volta vontade voo vovó vozerio vulcão vulto
xadrez xale xampu xangô xará xarope xavante xaxim xepa xerife xícara xilofone xilogravura xingamento xixi
zabumba zagueiro zanga zangão zarabatana zebra zelador zelo zênite zepelim zero zigoto zigue-zague zinco zíper zodíaco zoeira zombaria zona zoológico zoom zumbi zumbido zunido
martelinho marmita marmelada massagem mastro matagal matemática maternidade matilha matraca maxixe mecânico medida megafone meleca merenda mergulhador mestre metade meteoro mexerica mexerico mico migalha milagre milionário mina-de-ouro ministro minuto miolo mirante miragem missa missão mistério mobília moça moda modelo moeda moela mofo moleque moletom molho monge monstro monumento morada mordaça mordida mordomo morro mosaico mosteiro mostarda motel motorista mourão mudança muda mudo mugido mulher multa multidão mundo munição mural muçarela músculo mutirão
`.split(/\s+/).filter(Boolean).filter((p, i, a) => a.findIndex((q) => chave(q) === chave(p)) === i);
