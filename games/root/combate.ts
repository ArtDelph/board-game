// Batalha em passos retomáveis: emboscada > dados > efeitos > contagem > baixas (Lei 4.3).
import { type Faccao } from './tabuleiro';
import { CARTA, construcoesETokens, descartar, pidDe, pontuar, registrar, removerGuerreiros, removerPeca, temPecas, tirarDaMao, type Batalha, type Estado, type J, type Peca } from './estado';

const temMelhoria = (G: Estado, f: Faccao, id: string) => G.jogadores[pidDe(G, f)!].area.find((c) => CARTA[c].id === id);
export const espadas = (G: Estado) => G.mochila.filter((i) => i.tipo === 'espada' && !i.danificado && !i.coagido).length;
const guerreiros = (G: Estado, i: number, f: Faccao) => G.clareiras[i].guerreiros[f] ?? 0;

/** Cartas que cada lado pode usar depois da rolagem. */
export function efeitosDe(G: Estado, b: Batalha, lado: 'ataque' | 'defesa') {
  const f = lado === 'ataque' ? b.atacante : b.defensor;
  const ids = lado === 'ataque' ? ['armeiros', 'taticas-brutais'] : ['armeiros', 'armadilheiros'];
  const validos = ids.filter((id) => temMelhoria(G, f, id) !== undefined);
  const rapido = f === 'malandro' && G.personagem === 'ronin' &&
    G.mochila.some((i) => i.tipo === 'espada' && !i.virado && !i.danificado);
  return rapido ? [...validos, 'golpe-rapido'] : validos;
}

export function iniciarBatalha(j: J, atacante: Faccao, defensor: Faccao, clareira: number, aliado: Faccao | null = null) {
  const { G } = j;
  if (G.batalha || atacante === defensor || !G.clareiras[clareira] || !pidDe(G, defensor)) return false;
  const atacaCom = atacante === 'malandro' ? temPecas(G, clareira, 'malandro') : guerreiros(G, clareira, atacante) > 0;
  if (!atacaCom || !temPecas(G, clareira, defensor)) return false;
  if (aliado && (atacante !== 'malandro' || aliado === defensor || G.relacoes[aliado] !== 3 || !guerreiros(G, clareira, aliado))) {
    return false;
  }
  G.batalha = {
    clareira, atacante, defensor, aliado, passo: 'emboscada', dadoAtaque: 0, dadoDefesa: 0, extraAtaque: 0,
    extraDefesa: 0, ignoraAtaque: false, ignoraDefesa: false, acertosNoDefensor: 0, acertosNoAtacante: 0,
  };
  registrar(G, `${atacante} ataca ${defensor} na clareira ${clareira}`);
  const def = pidDe(G, defensor)!;
  // Proteção do Árbitro: a pergunta vem antes dos dados (depois da emboscada na fila de decisões).
  const arbitro = G.personagem === 'arbitro' && atacante !== 'malandro' && defensor !== 'malandro' && temPecas(G, clareira, 'malandro');
  // Batedores: o atacante não é afetado por emboscadas.
  if (temMelhoria(G, atacante, 'batedores') === undefined && G.jogadores[def].mao.length) {
    G.pendente.push({ tipo: 'emboscada', quem: def });
  } else G.batalha.passo = 'rolar';
  if (arbitro) G.pendente.push({ tipo: 'arbitro', quem: def });
  return true;
}

/** Os dois acertos imediatos da emboscada e, se sobrar atacante, segue a batalha. */
export function resolverEmboscada(j: J) {
  const b = j.G.batalha!;
  b.passo = 'rolar';
  causarBaixas(j, b.atacante, b.defensor, 2);
}

export function usarEmboscada(j: J, pid: string, carta: number) {
  tirarDaMao(j.G, pid, carta);
  descartar(j.G, carta);
}

/** O lado `f` sofre `n` acertos causados por `por`. Guerreiros saem primeiro. */
export function causarBaixas(j: J, f: Faccao, por: Faccao, n: number) {
  const { G } = j;
  const b = G.batalha!;
  if (n <= 0) return;
  if (f === 'malandro') {
    const inteiros = G.mochila.filter((i) => !i.danificado && !i.coagido).length;
    const comAliados = b.atacante === 'malandro' && b.aliado ? guerreiros(G, b.clareira, b.aliado) : 0;
    const total = Math.min(n, inteiros + comAliados);
    if (total) G.pendente.push({ tipo: 'danos', quem: pidDe(G, f)!, n: total, comAliados });
    return;
  }
  const k = removerGuerreiros(j, b.clareira, f, n, { por, batalha: true });
  const resto = n - k;
  const pecas = construcoesETokens(G, b.clareira, f);
  if (resto <= 0 || !pecas.length) return;
  if (resto >= pecas.length || new Set(pecas).size === 1) removerEmBatalha(j, pecas.slice(0, resto), por);
  else G.pendente.push({ tipo: 'baixas', quem: pidDe(G, f)!, n: resto, por });
}

function pontuarDespota(G: Estado, por: Faccao, pecas: Peca[]) {
  if (por === 'aguias' && G.lider === 'despota' && pecas.length) pontuar(G, pidDe(G, por)!, 1);
}

export function removerEmBatalha(j: J, pecas: Peca[], por: Faccao) {
  const { G } = j;
  const b = G.batalha!;
  // Instigar: construções e fichas contam como removidas pelo Vagante.
  const autor = b.instigada ? 'malandro' : por;
  for (const p of pecas) removerPeca(j, b.clareira, p, { por: autor, batalha: true });
  pontuarDespota(G, autor, pecas);
}

/** Avança a batalha até precisar de alguma decisão. */
export function continuarBatalha(j: J) {
  const { G, rnd } = j;
  while (G.batalha && !G.pendente.length && !G.vencedor) {
    const b = G.batalha;
    const c = b.clareira;
    if (b.passo === 'emboscada') b.passo = 'rolar'; // o defensor passou
    else if (b.passo === 'rolar') {
      const vivo = b.atacante === 'malandro' || guerreiros(G, c, b.atacante) > 0;
      if (!vivo) { b.passo = 'fim'; continue; }
      const d = [rnd.Die(4) - 1, rnd.Die(4) - 1].sort((x, y) => y - x);
      // Guerrilha: defendendo, a Aliança usa o maior.
      const [atk, def] = b.defensor === 'alianca' ? [d[1], d[0]] : [d[0], d[1]];
      const limite = (f: Faccao) =>
        (f === 'malandro' ? espadas(G) + (f === b.atacante && b.aliado ? guerreiros(G, c, b.aliado) : 0) : guerreiros(G, c, f)) +
        (f === b.defensor ? b.arbitro ?? 0 : 0);
      b.dadoAtaque = Math.min(atk, limite(b.atacante));
      b.dadoDefesa = Math.min(def, limite(b.defensor));
      registrar(G, `Dados: ${d[0]} e ${d[1]}`);
      b.passo = 'efeitoAtaque';
    } else if (b.passo === 'efeitoAtaque') {
      b.passo = 'efeitoDefesa';
      if (efeitosDe(G, b, 'ataque').length) G.pendente.push({ tipo: 'efeitoBatalha', quem: pidDe(G, b.atacante)!, lado: 'ataque' });
    } else if (b.passo === 'efeitoDefesa') {
      b.passo = 'contar';
      if (efeitosDe(G, b, 'defesa').length) G.pendente.push({ tipo: 'efeitoBatalha', quem: pidDe(G, b.defensor)!, lado: 'defesa' });
    } else if (b.passo === 'contar') {
      const semDefesa = b.defensor === 'malandro' ? espadas(G) === 0 : guerreiros(G, c, b.defensor) === 0;
      const comandante = b.atacante === 'aguias' && G.lider === 'comandante' ? 1 : 0;
      b.acertosNoDefensor = (b.ignoraDefesa ? 0 : b.dadoAtaque) + b.extraAtaque + comandante + (semDefesa ? 1 : 0);
      // Agentes Infiltrados: trama fechada dos Corvos dá um acerto a mais na defesa.
      const infiltrados = b.defensor === 'corvos' && G.clareiras[c].trama && !G.clareiras[c].trama!.aberta ? 1 : 0;
      b.acertosNoAtacante = (b.ignoraAtaque ? 0 : b.dadoDefesa) + b.extraDefesa + infiltrados;
      b.passo = 'baixasDefesa';
    } else if (b.passo === 'baixasDefesa') {
      b.passo = 'baixasAtaque';
      causarBaixas(j, b.defensor, b.atacante, b.acertosNoDefensor);
    } else if (b.passo === 'baixasAtaque') {
      b.passo = 'fim';
      causarBaixas(j, b.atacante, b.defensor, b.acertosNoAtacante);
    } else G.batalha = null;
  }
}
