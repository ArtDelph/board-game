// Motor da corrida. Cada "passo" (largada ou uma vez) é determinístico: parte de uma foto do estado + respostas.
// Quando falta uma resposta, lança Pausa; quem chama guarda a foto e roda o passo de novo depois.
import { CORREDORES, PISTAS, REVIRAVOLTAS, TROFEUS, porId, type Pista, type PistaId } from './dados';

export interface Vaga {
  dono: string;
  carta: string;
  /** Poderes em vigor (ids de corredores). */
  poderes: string[];
  /** Progresso no sentido da corrida: 0 = largada, >= pista.fim = cruzou. */
  pos: number;
  caido: boolean;
  fora: boolean;
  lugar: number;
  extra: boolean;
  javalis: number;
  fera: boolean;
  usouLula: boolean;
  turnos: number;
  alma?: string;
  copia?: string;
  naFrente?: boolean;
  aposta?: string;
}

export interface Corrida {
  n: number;
  pista: PistaId;
  vagas: Vaga[];
  vez: number;
  proximo: number | null;
  invertida: boolean;
  efeitos: string[];
  reviravoltas: string[];
  pinhata: number[];
  fixo: Record<string, number>;
  feraSolta: number | null;
  final: boolean;
  chegadas: string[];
  eliminados: string[];
  fim: boolean;
}

export interface Dado { seq: number; carta: string; valores: number[] }

export interface Mesa {
  R: Corrida;
  ordem: string[];
  pontos: Record<string, number>;
  baralho: string[];
  baralhoR: string[];
  /** Cartas que venceram corridas anteriores (poder do Gêmeo). */
  vencedores: string[];
  /** Corredores extras para a próxima corrida, por jogador. */
  extras: Record<string, string[]>;
  log: string[];
  dado: Dado | null;
}

export interface Opcao { v: string; r: string }
export interface Pergunta { de: string; texto: string; opcoes: Opcao[]; carta?: string }

export class Pausa { constructor(public pergunta: Pergunta) {} }
class FimCorrida {}

const PRE_CORRIDA = ['ovo', 'gemeo', 'dubla', 'alma', 'pedra', 'herdeiro', 'javali'];
const NAO_COPIA = [...PRE_CORRIDA, 'repetente', 'imitao'];
const LIMITE_PODERES = 150;

export function geradorSemente(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function novaVaga(dono: string, carta: string, extra = false): Vaga {
  return { dono, carta, poderes: [carta], pos: 0, caido: false, fora: false, lugar: 0, extra, javalis: 0, fera: false, usouLula: false, turnos: 0 };
}

export function novaCorrida(n: number, pista: PistaId, vagas: Vaga[], vez: number): Corrida {
  return { n, pista, vagas, vez, proximo: null, invertida: false, efeitos: [], reviravoltas: [], pinhata: [], fixo: {}, feraSolta: null, final: false, chegadas: [], eliminados: [], fim: false };
}

class Passo {
  private i = 0;
  private usos = 0;
  private rng: () => number;
  /** Chegadas em andamento, para não repetir o mesmo laço. */
  private vistos = new Set<string>();

  constructor(private m: Mesa, private respostas: string[], semente: number) {
    this.rng = geradorSemente(semente);
  }

  private get R() { return this.m.R; }
  private get pista(): Pista { return PISTAS[this.R.pista]; }

  // ---------- básicos ----------
  private nome(v: Vaga) { return porId[v.carta].nome; }
  private diz(s: string) {
    this.m.log.push(s);
    if (this.m.log.length > 60) this.m.log.splice(0, this.m.log.length - 60);
  }
  private ponto(dono: string, n: number) { this.m.pontos[dono] = Math.max(0, (this.m.pontos[dono] ?? 0) + n); }
  private d6() { return 1 + Math.floor(this.rng() * 6); }
  private sorteia<T>(lista: T[]): T | undefined { return lista.length ? lista.splice(Math.floor(this.rng() * lista.length), 1)[0] : undefined; }

  private pergunta(de: string, texto: string, opcoes: Opcao[], carta?: string): string {
    if (opcoes.length === 1) return opcoes[0].v;
    if (this.i < this.respostas.length) return this.respostas[this.i++];
    throw new Pausa({ de, texto, opcoes, carta });
  }
  private quer(v: Vaga, texto: string) {
    return this.pergunta(v.dono, `${this.nome(v)}: ${texto}`, [{ v: 's', r: 'Usar' }, { v: 'n', r: 'Agora não' }], v.carta) === 's';
  }
  private escolheVaga(de: Vaga, texto: string, alvos: Vaga[], pode = false): Vaga | undefined {
    if (!alvos.length) return undefined;
    const opcoes = alvos.map((a) => ({ v: a.carta, r: this.nome(a) }));
    if (pode) opcoes.push({ v: '', r: 'Agora não' });
    const r = this.pergunta(de.dono, `${this.nome(de)}: ${texto}`, opcoes, de.carta);
    return alvos.find((a) => a.carta === r);
  }

  // ---------- consultas ----------
  private ativos() { return this.R.vagas.filter((v) => !v.fora); }
  /** Ativos a partir da vez atual, em sentido horário. */
  private emOrdem() {
    const n = this.R.vagas.length;
    return Array.from({ length: n }, (_, k) => this.R.vagas[(this.R.vez + k) % n]).filter((v) => !v.fora);
  }
  private lideres() { const a = this.ativos(); const m = Math.max(...a.map((v) => v.pos)); return a.filter((v) => v.pos === m); }
  private ultimos() { const a = this.ativos(); const m = Math.min(...a.map((v) => v.pos)); return a.filter((v) => v.pos === m); }
  private junto(v: Vaga) { return this.emOrdem().filter((o) => o !== v && o.pos === v.pos); }

  private anulado(v: Vaga) {
    return this.ativos().some((o) => o !== v && o.poderes.includes('vazio') && v.pos > o.pos);
  }
  private poderesDe(v: Vaga): string[] {
    if (v.fora || this.anulado(v)) return [];
    if (!v.poderes.includes('imitao')) return v.poderes;
    const alvo = this.lideres().filter((o) => o !== v);
    const copia = alvo.find((o) => o.carta === v.copia) ?? alvo[0];
    return copia ? [...v.poderes, ...copia.poderes.filter((p) => !NAO_COPIA.includes(p))] : v.poderes;
  }
  private tem(v: Vaga, p: string) { return this.poderesDe(v).includes(p); }
  private donos(p: string, menos?: Vaga) { return this.emOrdem().filter((v) => v !== menos && this.tem(v, p)); }

  /** Um poder aconteceu: o Xereta aproveita. */
  private poder(v: Vaga, nota?: string) {
    if (nota) this.diz(`⚡ ${this.nome(v)}: ${nota}`);
    if (++this.usos > LIMITE_PODERES) return;
    for (const x of this.donos('xereta', v)) this.mover(x, 1);
  }

  private tropeca(v: Vaga) {
    if (v.fora || v.caido) return;
    v.caido = true;
    this.diz(`${this.nome(v)} tropeçou.`);
  }

  // ---------- fim de corrida ----------
  private sairDaPista(v: Vaga) { v.fora = true; v.javalis = 0; }

  elimina(v: Vaga) {
    if (v.fora) return;
    this.sairDaPista(v);
    this.R.eliminados.push(v.carta);
    this.diz(`${this.nome(v)} foi eliminado.`);
    this.sobrouUm();
  }

  private sobrouUm() {
    const a = this.ativos();
    if (a.length > 1) return;
    if (a.length === 1) this.chega(a[0], true);
    this.encerra();
  }

  private trofeu(lugar: number) { return TROFEUS[Math.min(this.R.n, TROFEUS.length - 1)][lugar - 1]; }

  private chega(v: Vaga, sozinho = false) {
    if (v.fora) return;
    const primeiro = this.R.chegadas.length === 0;
    const sosia = this.donos('sosia')[0];
    if (primeiro && sosia && !sozinho) {
      const ganha = v.poderes.filter((p) => !NAO_COPIA.includes(p));
      if (sosia !== v) sosia.poderes = [...sosia.poderes, ...ganha];
      this.poder(sosia, `${this.nome(v)} é eliminado em vez de vencer`);
      this.elimina(v);
      return;
    }
    this.sairDaPista(v);
    v.pos = Math.max(v.pos, this.pista.fim);
    this.R.chegadas.push(v.carta);
    v.lugar = this.R.chegadas.length;
    this.diz(`🏁 ${this.nome(v)} chegou em ${v.lugar}º!`);
    if (this.R.final) {
      this.ponto(v.dono, this.trofeu(1) + this.trofeu(2));
      this.encerra();
    }
    const naFinal = this.R.efeitos.includes('final');
    if (!naFinal) this.ponto(v.dono, this.trofeu(v.lugar));
    if (v.lugar === 1) {
      this.m.vencedores.push(v.carta);
      const n = this.R.vagas.length;
      const enteado = this.R.vagas.indexOf(v);
      for (const p of this.donos('padrasto')) {
        if ((this.R.vagas.indexOf(p) + 1) % n === enteado) { this.poder(p, 'o enteado venceu: +3'); this.ponto(p.dono, 3); }
      }
      if (v.aposta === v.carta && v.poderes.includes('vidente') && !this.anulado(v)) {
        this.diz(`${this.nome(v)} apostou em si: leva também o 2º.`);
        this.R.chegadas.push(v.carta);
        if (!naFinal) this.ponto(v.dono, this.trofeu(2));
      }
      const vidente = this.emOrdem().find((o) => o.aposta === v.carta && this.tem(o, 'vidente'));
      if (vidente) {
        this.poder(vidente, 'acertou a aposta e fica em 2º');
        this.sairDaPista(vidente);
        this.R.chegadas.push(vidente.carta);
        vidente.lugar = 2;
        if (!naFinal) this.ponto(vidente.dono, this.trofeu(2));
      }
    }
    if (this.R.chegadas.length >= 2) {
      if (naFinal) this.comecaFinal();
      this.encerra();
    }
    if (!sozinho) this.sobrouUm();
  }

  /** Final de temporada: 1º e 2º disputam um contra um, da 2ª curva. */
  private comecaFinal(): never {
    const dois = this.R.chegadas.slice(0, 2).map((c) => this.R.vagas.find((v) => v.carta === c)!);
    for (const v of dois) { v.fora = false; v.lugar = 0; v.pos = this.pista.curva2; v.caido = false; }
    this.R.vagas = dois;
    this.R.vez = 0;
    this.R.proximo = 0;
    this.R.chegadas = [];
    this.R.efeitos = [];
    this.R.feraSolta = null;
    this.R.final = true;
    this.diz('Final um contra um, a partir da 2ª curva!');
    throw new FinalAberta();
  }

  private encerra(anulada = false): never {
    const R = this.R;
    if (!anulada) {
      for (const v of R.vagas) {
        if (v.poderes.includes('preguicoso') && !R.eliminados.includes(v.carta) && v.pos <= this.pista.curva2) {
          this.diz(`${this.nome(v)} ficou para trás e ganha 3.`);
          this.ponto(v.dono, 3);
        }
      }
    }
    R.fim = true;
    throw new FimCorrida();
  }

  // ---------- movimento ----------
  private casaDe(pos: number) { return this.pista.casas[this.R.invertida ? this.pista.fim - pos : pos]; }
  private posDaCasa(casa: number) { return this.R.invertida ? this.pista.fim - casa : casa; }
  private curva(n: 1 | 2) {
    const p = this.pista;
    return this.R.invertida ? p.fim - (n === 1 ? p.curva2 : p.curva1) : n === 1 ? p.curva1 : p.curva2;
  }

  /** Anda `n` casas (negativo = para trás). `principal` = movimento do dado. */
  mover(v: Vaga, n: number, principal = false, com: Vaga[] = []) {
    if (v.fora || !n || this.usos > LIMITE_PODERES * 2) return;
    this.usos++;
    const de = v.pos;
    const dir = Math.sign(n);
    let para = de;
    const perereca = this.tem(v, 'perereca');
    let pulos = 0;
    for (let k = 0; k < Math.abs(n); k++) {
      para += dir;
      while (perereca && para > 0 && para < this.pista.fim && this.ativos().some((o) => o !== v && o.pos === para)) { para += dir; pulos++; }
    }
    para = Math.max(0, para);
    if (para === de) return;
    if (para > this.pista.fim && this.donos('fiscal', v).length) {
      this.poder(this.donos('fiscal', v)[0], `${this.nome(v)} precisa do número exato`);
      return;
    }
    const carona = this.emOrdem().filter((o) => o !== v && o.pos === de && this.tem(o, 'remora'))
      .filter((o) => this.quer(o, `ir junto com ${this.nome(v)}?`));
    v.pos = para;
    for (let k = 0; k < pulos; k++) this.poder(v);
    const passados = this.emOrdem().filter((o) => o !== v && !carona.includes(o) && (dir > 0 ? o.pos > de && o.pos < para : o.pos < de && o.pos > para));
    for (const o of carona) { o.pos = para; this.poder(o, 'pegou carona'); }
    this.passou(v, passados, principal);
    const cruza = this.pista.reviravolta;
    const passouNoMeio = cruza !== undefined && dir > 0 && de <= this.posDaCasa(cruza) && para > this.posDaCasa(cruza);
    if (!v.fora && v.pos === para) this.parar(v, false, [...com, ...carona]);
    for (const o of carona) if (!o.fora && o.pos === para) this.parar(o, false, [v, ...carona]);
    if (passouNoMeio && !this.R.reviravoltas.length) this.reviravolta(v);
  }

  private passou(v: Vaga, passados: Vaga[], principal: boolean) {
    if (!passados.length) return;
    if (principal && this.tem(v, 'pelado')) { this.ponto(v.dono, 1); this.poder(v, '+1 ponto por ultrapassar'); }
    for (const o of passados) {
      if (v.fora) return;
      if (o.fora) continue;
      if (this.tem(o, 'banana')) { this.tropeca(v); this.poder(o, 'escorregão!'); }
      if (this.tem(o, 'pinguim')) { this.tropeca(o); this.poder(o, 'caiu de barriga'); }
      if (v.fera || (principal && v.poderes.includes('arcano6'))) {
        if (v.fera && !this.anulado(v)) { this.poder(v, `engoliu ${this.nome(o)}`); this.elimina(o); continue; }
        if (!v.fera) this.tropeca(o);
      }
      if (this.tem(v, 'centauro')) { this.poder(v, `coice em ${this.nome(o)}`); this.mover(o, -2); }
    }
  }

  /** Teleporte: não conta como andar nem ultrapassar, mas conta como parar (salvo chegadas simultâneas). */
  teleportar(v: Vaga, pos: number, simultaneo = false, semRedemoinho = false) {
    if (v.fora) return;
    v.pos = Math.max(0, pos);
    if (simultaneo) { if (v.pos >= this.pista.fim) this.chega(v); return; }
    this.parar(v, semRedemoinho);
  }

  /** Efeitos de parar numa casa: primeiro a pista, depois os poderes. */
  private parar(v: Vaga, semRedemoinho = false, com: Vaga[] = []) {
    if (v.fora) return;
    if (v.pos >= this.pista.fim) { this.chega(v); return; }

    // Bebezão
    if (v.pos > 0) {
      if (this.tem(v, 'bebezao')) {
        const outros = this.junto(v).filter((o) => !this.tem(o, 'bebezao'));
        if (outros.length) {
          for (const o of outros) o.pos = v.pos - 1;
          this.poder(v, 'empurrou quem estava aqui');
          this.passou(v, outros.filter((o) => this.tem(o, 'banana')), false);
        }
      } else if (this.junto(v).some((o) => this.tem(o, 'bebezao'))) {
        const b = this.junto(v).find((o) => this.tem(o, 'bebezao'))!;
        v.pos -= 1;
        this.poder(b, `${this.nome(v)} fica na casa de trás`);
      }
    }
    if (v.fora) return;

    const aqui = v.pos;
    const chave = `${v.carta}:${aqui}`;
    const repetido = this.vistos.has(chave);
    this.vistos.add(chave);
    try {
      if (!repetido) this.efeitoDaCasa(v, semRedemoinho);
      if (v.fora || v.pos !== aqui) return;
      this.efeitoDeGente(v, com);
    } finally {
      this.vistos.delete(chave);
    }
  }

  private efeitoDaCasa(v: Vaga, semRedemoinho: boolean) {
    const aqui = v.pos;
    const casa = this.casaDe(aqui);
    if (this.R.pinhata.includes(aqui)) {
      this.R.pinhata = this.R.pinhata.filter((p) => p !== aqui);
      this.ponto(v.dono, 1);
      this.diz(`${this.nome(v)} pegou um ponto da pinhata.`);
    }
    if (casa?.estrela) { this.ponto(v.dono, 1); this.diz(`${this.nome(v)} pegou uma estrela (+1).`); }
    if (casa?.tropeco) this.tropeca(v);
    if (casa?.seta) { this.diz(`Seta: ${casa.seta > 0 ? '+' : ''}${casa.seta}.`); this.mover(v, casa.seta); }
    else if (casa?.redemoinho !== undefined && !semRedemoinho) {
      this.diz(`${this.nome(v)} caiu no redemoinho.`);
      this.teleportar(v, this.posDaCasa(casa.redemoinho), false, true);
    }
    if (!v.fora && v.pos === aqui && this.R.efeitos.includes('insetos') && aqui >= this.pista.fim - 2) {
      this.diz('Praga na chegada: volta 5.');
      this.mover(v, -5);
    }
  }

  private efeitoDeGente(v: Vaga, com: Vaga[]) {
    const aqui = v.pos;
    const ainda = () => !v.fora && v.pos === aqui;
    for (const o of this.junto(v).filter((x) => !com.includes(x))) {
      if (!ainda()) return;
      if (this.tem(v, 'bruxa')) { this.tropeca(o); this.poder(v, `rasteira em ${this.nome(o)}`); }
      if (!o.fora && this.tem(o, 'bruxa')) { this.tropeca(v); this.poder(o, `rasteira em ${this.nome(v)}`); }
      if (ainda() && o.javalis) { o.javalis--; v.javalis++; this.diz(`${this.nome(v)} pegou o javali.`); }
    }
    for (const h of this.junto(v).filter((o) => this.tem(o, 'hotel'))) {
      if (!ainda()) return;
      if (this.m.pontos[v.dono] > 0) { this.ponto(v.dono, -1); this.ponto(h.dono, 1); this.poder(h, `${this.nome(v)} pagou 1 ponto`); }
      else { this.tropeca(v); this.poder(h, `${this.nome(v)} não pode pagar`); }
    }
    if (ainda() && this.tem(v, 'bocarra') && this.junto(v).length === 1 && !com.includes(this.junto(v)[0])) {
      const o = this.junto(v)[0];
      this.poder(v, `nhac em ${this.nome(o)}`);
      this.elimina(o);
    }
    if (ainda() && this.junto(v).length === 1 && !com.includes(this.junto(v)[0])) {
      for (const r of this.donos('romantica')) { this.poder(r, 'que amor, anda 2'); this.mover(r, 2); }
    }
    if (ainda()) this.duelos(v);
  }

  private duelos(v: Vaga) {
    for (const e of this.donos('espadachim')) {
      if (e.fora || v.fora) return;
      const rival = e === v ? this.junto(e)[0] : e.pos === v.pos ? v : undefined;
      if (!rival) continue;
      const chave = `duelo:${e.carta}:${rival.carta}:${e.pos}`;
      if (this.vistos.has(chave)) continue;
      this.vistos.add(chave);
      if (!this.quer(e, `duelar com ${this.nome(rival)}?`)) continue;
      const a = this.rolar(e);
      const b = this.rolar(rival);
      const venceu = a >= b ? e : rival;
      this.poder(e, `duelo ${a} × ${b}: ${this.nome(venceu)} anda 2`);
      this.mover(venceu, 2);
    }
  }

  // ---------- dados ----------
  private rolar(v: Vaga, registrar = false, vezes = 0): number {
    let x = this.d6();
    if (this.R.fixo[v.dono]) x = this.R.fixo[v.dono];
    if (this.donos('galante', v).some((g) => Math.abs(g.pos - v.pos) <= 1)) x = 1;
    if (registrar) this.mostraDado(v, [x]);
    if (x === 6 && vezes < 6 && this.donos('estraga').length) {
      for (const e of this.donos('estraga')) { this.poder(e, '6 não vale'); this.mover(e, 1); }
      return this.rolar(v, registrar, vezes + 1);
    }
    return x;
  }
  private mostraDado(v: Vaga, valores: number[]) {
    this.m.dado = { seq: (this.m.dado?.seq ?? 0) + 1, carta: v.carta, valores };
    this.diz(`🎲 ${this.nome(v)} tirou ${valores.join(', ')}.`);
  }

  /** Rolagem do movimento principal, já com todas as rerrolagens. */
  private rolarPrincipal(v: Vaga): number {
    let x = this.rolar(v, true);
    let magico = 2;
    let crupie = true;
    const criticos = new Set<string>();
    for (let guarda = 0; guarda < 20; guarda++) {
      if (magico && this.tem(v, 'magico') && this.quer(v, `tirou ${x}. Rerrolar?`)) {
        magico--; x = this.rolar(v, true); this.poder(v); continue;
      }
      const dealer = this.donos('crupie');
      if (crupie && dealer.length && this.quer(v, `tirou ${x}. Rerrolar (poder do Crupiê)?`)) {
        crupie = false;
        for (const d of dealer) if (d !== v) { this.poder(d, 'ganha 1 casa'); this.mover(d, 1); }
        x = this.rolar(v, true);
        continue;
      }
      const critico = this.donos('critico', v).find((c) => !criticos.has(c.carta) && v.pos > c.pos);
      if (critico) {
        criticos.add(critico.carta);
        if (this.quer(critico, `${this.nome(v)} tirou ${x}. Mandar rerrolar?`)) { this.poder(critico, 'refaça!'); x = this.rolar(v, true); continue; }
      }
      break;
    }
    return x;
  }

  /** Soma todos os modificadores. Devolve casas com sinal. */
  private casas(v: Vaga, base: number, dado: number | null): number {
    let n = base;
    let inverte = false;
    if (dado !== null && v.caido && this.tem(v, 'pinguim')) n *= 2;
    if (this.tem(v, 'trapalhao')) {
      if (this.ultimos().includes(v)) { n *= 3; this.poder(v, 'triplo!'); }
      else { inverte = !inverte; this.poder(v, 'vai de ré'); }
    }
    const mais = (x: number, quem?: Vaga) => { n += x; if (quem) this.poder(quem); };
    for (const o of this.emOrdem()) {
      if (o.pos === v.pos && this.tem(o, 'treinador')) mais(1, o);
      if (o !== v && this.tem(o, 'gosma')) mais(-1, o);
      if (o !== v && this.tem(o, 'vazio') && v.pos > o.pos) mais(-1);
      if (o !== v && this.tem(o, 'padrasto')) {
        const i = this.R.vagas.indexOf(o);
        if (this.R.vagas[(i + 1) % this.R.vagas.length] === v) mais(2, o);
      }
    }
    if (this.tem(v, 'lebre')) mais(2, v);
    if (this.tem(v, 'zepelim')) mais(v.pos < this.curva(2) ? 3 : -1, v);
    if (this.tem(v, 'festeiro')) for (const _ of this.junto(v)) mais(1, v);
    if (this.tem(v, 'icaro')) mais(3, v);
    if (this.tem(v, 'preguicoso')) mais(-1, v);
    if (this.tem(v, 'passador')) { const a = this.ativos().filter((o) => o.pos > v.pos).length; if (a) mais(a, v); }
    if (this.tem(v, 'demonio') && this.m.pontos[v.dono]) mais(this.m.pontos[v.dono], v);
    if (v.javalis) mais(2 * v.javalis);
    if (this.R.efeitos.includes('esteira')) mais(3);
    n = Math.max(0, n);
    if (dado === 3 && this.donos('sabotador', v).length) { inverte = !inverte; this.poder(this.donos('sabotador', v)[0], 'au revoir!'); }
    return inverte ? -n : n;
  }

  private andaPrincipal(v: Vaga, base: number, dado: number | null) {
    const n = this.casas(v, base, dado);
    if (v.fora) return;
    if (this.R.efeitos.includes('fonte') && Math.abs(n) >= 6) { this.diz('Proibido correr na fonte!'); this.elimina(v); return; }
    this.mover(v, n, true);
  }

  // ---------- vez ----------
  private inicioDaVez(v: Vaga): 'pula' | undefined {
    if (this.tem(v, 'imitao') || v.poderes.includes('imitao')) {
      const l = this.lideres().filter((o) => o !== v);
      if (l.length > 1) v.copia = this.escolheVaga(v, 'copiar qual líder?', l)!.carta;
    }
    if (v.turnos === 1 && this.tem(v, 'vidente')) {
      v.aposta = this.escolheVaga(v, 'quem vai vencer?', this.ativos())!.carta;
      this.poder(v, `apostou em ${porId[v.aposta].nome}`);
    }
    if (this.tem(v, 'chorao') && this.ativos().every((o) => o === v || o.pos >= v.pos + 5)) {
      this.poder(v, 'não valeu! Corrida anulada (+3)');
      this.ponto(v.dono, 3);
      this.encerra(true);
    }
    if (this.tem(v, 'demonio') && this.ativos().every((o) => o === v || v.pos >= o.pos + 4)) {
      this.poder(v, 'rápido demais');
      this.elimina(v);
      return 'pula';
    }
    if (this.tem(v, 'azarado') && this.ultimos().length === 1 && this.ultimos()[0] === v) { this.ponto(v.dono, 1); this.poder(v, '+1 ponto'); }
    if (this.tem(v, 'diva')) {
      const ultimo = this.ultimos().includes(v);
      const alvos = (ultimo ? this.lideres() : this.ultimos()).filter((o) => o !== v && o.pos !== v.pos);
      const a = this.escolheVaga(v, 'trocar de casa com quem?', alvos);
      if (a) { this.poder(v, `trocou com ${this.nome(a)}`); this.troca(v, a); }
    }
    if (!v.fora && this.tem(v, 'alma')) {
      const a = this.ativos().find((o) => o.carta === v.alma);
      if (a && a.pos !== v.pos && Math.abs(a.pos - v.pos) <= 5) { this.poder(v, `foi até ${this.nome(a)}`); this.teleportar(v, a.pos); }
    }
    if (!v.fora && this.tem(v, 'rabo')) {
      const frente = this.ativos().filter((o) => o.pos > v.pos).sort((a, b) => a.pos - b.pos)[0];
      if (frente && frente.pos - 1 !== v.pos && this.quer(v, 'ir para a cola do próximo?')) { this.poder(v, 'na cola'); this.teleportar(v, frente.pos - 1); }
    }
    if (!v.fora && this.tem(v, 'lula') && !v.usouLula && this.quer(v, 'puxar todos para a sua casa?')) {
      v.usouLula = true;
      this.poder(v, 'vem cá!');
      for (const o of this.emOrdem().filter((x) => x !== v)) { this.teleportar(o, v.pos, true); this.tropeca(o); }
    }
    if (!v.fora && this.tem(v, 'reizinho')) {
      const a = this.escolheVaga(v, 'derrubar o líder?', this.lideres().filter((o) => !o.caido), true);
      if (a) { this.tropeca(a); this.poder(v, `derrubou ${this.nome(a)}`); }
    }
    if (!v.fora && this.tem(v, 'hipnotista')) {
      const a = this.escolheVaga(v, 'trazer quem para a sua casa?', this.ativos().filter((o) => o !== v && o.pos !== v.pos), true);
      if (a) { this.poder(v, `hipnotizou ${this.nome(a)}`); this.teleportar(a, v.pos); }
    }
    if (!v.fora && this.tem(v, 'torcida') && this.quer(v, 'torcer pelos últimos (e andar 1)?')) {
      const ult = this.ultimos();
      this.poder(v, 'ra ra!');
      for (const o of ult) this.mover(o, 2);
      this.mover(v, 1);
    }
    if (!v.fora && this.tem(v, 'vela')) {
      const casas = [...new Set(this.ativos().map((o) => o.pos))]
        .filter((p) => p !== v.pos && this.ativos().filter((o) => o.pos === p).length === 2);
      if (casas.length) {
        const r = this.pergunta(v.dono, `${this.nome(v)}: teleportar para qual casa?`, [...casas.map((p) => ({ v: String(p), r: `Casa ${p}` })), { v: '', r: 'Agora não' }], v.carta);
        if (r) { this.poder(v, 'cheguei junto'); this.teleportar(v, Number(r)); }
      }
    }
    if (!v.fora && this.tem(v, 'festeiro')) {
      this.poder(v, 'todo mundo para cá');
      const outros = this.emOrdem().filter((x) => x !== v);
      const saida = new Map(outros.map((o) => [o, o.pos]));
      for (const o of outros) this.mover(o, Math.sign(v.pos - o.pos), false, outros.filter((x) => x !== o && saida.get(x) === saida.get(o)));
    }
    if (!v.fora) this.duelos(v);
    return undefined;
  }

  private troca(a: Vaga, b: Vaga) {
    const x = a.pos;
    a.pos = b.pos;
    b.pos = x;
  }

  private principal(v: Vaga): boolean {
    if (this.tem(v, 'lebre') && v.naFrente) { this.poder(v, 'sozinha na frente, cochila'); return false; }
    if (v.caido && !this.tem(v, 'pinguim')) { v.caido = false; this.diz(`${this.nome(v)} se levanta.`); return false; }

    let extra = false;
    const opcoes: Opcao[] = [{ v: 'dado', r: 'Rolar o dado' }];
    if (this.tem(v, 'pernas')) opcoes.push({ v: 'pernas', r: 'Andar 5 sem rolar' });
    if (this.tem(v, 'toupeira') && !this.ativos().some((o) => o !== v && Math.abs(o.pos - v.pos) <= 1)) opcoes.push({ v: 'toupeira', r: 'Túnel: andar 6' });
    if (this.tem(v, 'chinelo') && this.ativos().some((o) => o !== v && o.pos !== v.pos)) opcoes.push({ v: 'chinelo', r: 'Trocar de casa' });
    const como = opcoes.length > 1 ? this.pergunta(v.dono, `${this.nome(v)}: como vai ser?`, opcoes, v.carta) : 'dado';

    if (como === 'pernas' || como === 'toupeira') {
      this.poder(v, como === 'pernas' ? 'trote' : 'túnel');
      this.andaPrincipal(v, como === 'pernas' ? 5 : 6, null);
    } else if (como === 'chinelo') {
      const a = this.escolheVaga(v, 'trocar com quem?', this.ativos().filter((o) => o !== v && o.pos !== v.pos))!;
      this.poder(v, `trocou com ${this.nome(a)}`);
      this.troca(v, a);
    } else if (this.tem(v, 'trapaceiro')) {
      const seis = [1, 2, 3, 4, 5, 6].map((k) => ({ v: String(k), r: String(k) }));
      const x = Number(this.pergunta(v.dono, `${this.nome(v)}: escolha seu número em segredo`, seis, v.carta));
      const i = this.m.ordem.indexOf(v.dono);
      const direita = this.m.ordem[(i - 1 + this.m.ordem.length) % this.m.ordem.length];
      const palpite = Number(this.pergunta(direita, `Adivinhe o número do ${this.nome(v)}`, seis, v.carta));
      this.mostraDado(v, [x]);
      if (palpite === x) this.diz('Palpite certo: não anda.');
      else { this.poder(v); this.andaPrincipal(v, x, null); }
    } else {
      extra = this.comDado(v);
    }
    if (v.caido && this.tem(v, 'pinguim')) v.caido = false;
    return extra;
  }

  private comDado(v: Vaga): boolean {
    let previsto = 0;
    if (this.tem(v, 'crack')) {
      previsto = Number(this.pergunta(v.dono, `${this.nome(v)}: que número vai sair?`, [1, 2, 3, 4, 5, 6].map((k) => ({ v: String(k), r: String(k) })), v.carta));
    }
    let x: number;
    let base: number;
    let seisDados: number[] | null = null;
    if (this.tem(v, 'dadao')) {
      seisDados = Array.from({ length: 6 }, () => this.rolar(v));
      this.mostraDado(v, seisDados);
      const rep = [...new Set(seisDados.filter((a, i) => seisDados!.indexOf(a) !== i))].sort();
      if (!rep.length) { this.diz('Nenhum repetido: não anda.'); return false; }
      x = Number(this.pergunta(v.dono, `${this.nome(v)}: qual número usar?`, rep.map((k) => ({ v: String(k), r: String(k) })), v.carta));
      base = x;
      this.poder(v);
    } else {
      x = this.rolarPrincipal(v);
      base = x;
    }
    if (v.fora) return false;
    if (this.tem(v, 'exibido')) {
      let ult = x;
      while (this.quer(v, `soma ${base}, último ${ult}. Rolar de novo?`)) {
        const y = this.rolar(v, true);
        if (y <= ult) { base = 0; this.poder(v, 'errou a manobra'); break; }
        base += y; ult = y;
        if (y === 6) break;
      }
    }
    const acertou = previsto === x;

    for (const a of this.donos('puxasaco', v)) if (x === 6) { this.poder(a, 'anda 2 antes'); this.mover(a, 2); }
    if (x === 1) { const s = this.donos('marujo')[0]; if (s) { this.R.proximo = this.R.vagas.indexOf(s); this.poder(s, 'joga em seguida'); } }
    const minhoca = this.donos('minhoca', v)[0];
    if (v.fora) return false;

    if (x === 1 && minhoca) {
      this.poder(minhoca, `${this.nome(v)} perde o movimento`);
      this.mover(minhoca, 1);
    } else if (x === 6 && this.tem(v, 'icaro')) {
      this.poder(v, 'voou perto demais do sol');
      this.elimina(v);
    } else if (x === 6 && this.tem(v, 'pedra')) {
      this.poder(v, 'volta à largada');
      this.ponto(v.dono, -1);
      this.teleportar(v, 0);
    } else if (this.tem(v, 'arcano')) {
      this.flexomancia(v, x);
    } else {
      if (x <= 2 && this.tem(v, 'mingau')) {
        const nova = this.sorteia(this.m.baralhoR);
        if (nova) { v.poderes = [...v.poderes, nova]; this.poder(v, `engoliu o poder de ${porId[nova].nome}`); this.preCorrida(v, nova); }
      }
      if (x <= 2 && this.tem(v, 'lobisboca') && !v.fera) { v.fera = true; this.poder(v, 'virou o Lobisboca!'); }
      if (x <= 2 && this.tem(v, 'boticario') && this.quer(v, `tirou ${x}. Andar 4?`)) { base = 4; this.poder(v); }
      let dobrou = false;
      if (this.tem(v, 'foguete') && this.quer(v, `tirou ${x}. Andar o dobro e tropeçar?`)) { base *= 2; dobrou = true; this.poder(v); }
      this.andaPrincipal(v, base, x);
      if (dobrou) this.tropeca(v);
    }

    for (const r of this.donos('rival', v)) {
      if (!v.fora && this.quer(r, `${this.nome(v)} tirou ${x}. Rolar a rixa?`)) {
        const y = this.rolar(r, true);
        if (y === x) { this.poder(r, 'empatou a rixa'); this.mover(r, x); }
      }
    }
    if (acertou && !v.fora) { this.poder(v, 'acertou: joga de novo'); return true; }
    return x === 4 && this.tem(v, 'arcano') && !v.fora;
  }

  private flexomancia(v: Vaga, x: number) {
    this.poder(v, `flexomancia ${x}`);
    if (x === 1) this.andaPrincipal(v, 7, null);
    else if (x === 2) for (const o of this.ultimos().filter((u) => u !== v)) this.teleportar(o, v.pos);
    else if (x === 3) {
      const a = this.escolheVaga(v, 'ir até quem?', this.ativos().filter((o) => o !== v));
      if (a) { this.teleportar(v, a.pos); for (const o of this.junto(v)) this.tropeca(o); }
    } else if (x === 4) this.andaPrincipal(v, 4, null);
    else if (x === 5) for (const o of this.lideres()) this.mover(o, -5);
    else {
      v.poderes = [...v.poderes, 'arcano6'];
      this.andaPrincipal(v, 6, null);
      v.poderes = v.poderes.filter((p) => p !== 'arcano6');
    }
  }

  private fimDaVez(v: Vaga, comecouEm: number): boolean {
    let extra = false;
    if (Math.abs(v.pos - comecouEm) <= 1 && !v.fora) for (const h of this.donos('vaia')) { this.poder(h, 'vaiou e anda 2'); this.mover(h, 2); }
    if (!v.fora && this.tem(v, 'mangueira')) {
      const d = this.rolar(v);
      this.poder(v, `esguicho de ${d}`);
      for (const o of this.ativos()) if (o.pos > v.pos && o.pos - v.pos <= d) this.tropeca(o);
    }
    if (!v.fora && this.tem(v, 'trocador')) {
      const perto = this.ativos().filter((o) => o !== v && o.dono !== v.dono && Math.abs(o.pos - v.pos) <= 1);
      const a = this.escolheVaga(v, 'trocar de corredor com quem?', perto, true);
      if (a) {
        this.poder(v, `trocou de dono com ${this.nome(a)}`);
        const d = v.dono;
        v.dono = a.dono;
        a.dono = d;
        const i = this.R.vagas.indexOf(v);
        const j = this.R.vagas.indexOf(a);
        [this.R.vagas[i], this.R.vagas[j]] = [a, v];
      }
    }
    if (!v.fora && this.tem(v, 'sapo') && this.ativos().some((o) => o.pos === v.pos + 1)) { this.poder(v, 'boing! joga de novo'); extra = true; }
    return extra;
  }

  vez() {
    const R = this.R;
    const v = R.vagas[R.vez];
    R.proximo = null;
    let extra = false;
    if (!v.fora) {
      v.turnos++;
      const comecouEm = v.pos;
      v.naFrente = this.lideres().length === 1 && this.lideres()[0] === v;
      if (this.inicioDaVez(v) !== 'pula' && !v.fora) extra = this.principal(v);
      extra = this.fimDaVez(v, comecouEm) || extra;
    }
    if (R.feraSolta !== null) this.andaFera();
    this.passaVez(v, extra);
  }

  private passaVez(v: Vaga, extra: boolean) {
    const R = this.R;
    const n = R.vagas.length;
    const i = R.vagas.indexOf(v);
    if (R.proximo !== null) R.vez = R.proximo;
    else if (extra && !v.fora) R.vez = i;
    else {
      let k = (i + 1) % n;
      if (R.efeitos.includes('varinhas')) {
        const pula = this.d6();
        k = (k + pula) % n;
        this.diz(`Varinhas: pula ${pula}.`);
      }
      for (let g = 0; g < n && R.vagas[k].fora; g++) k = (k + 1) % n;
      R.vez = k;
    }
    R.proximo = null;
  }

  // ---------- reviravoltas ----------
  private andaFera() {
    const de = this.R.feraSolta!;
    const para = de + this.d6();
    this.R.feraSolta = para >= this.pista.fim ? this.pista.fim : para;
    for (const o of this.ativos()) if (o.pos > de && o.pos < para && !o.fera) this.elimina(o);
  }

  private reviravolta(gatilho: Vaga, forcada?: string) {
    const restantes = REVIRAVOLTAS.filter((r) => !this.R.reviravoltas.includes(r.id));
    const carta = forcada ? REVIRAVOLTAS.find((r) => r.id === forcada)! : this.sorteia([...restantes]);
    if (!carta) return;
    this.R.reviravoltas.push(carta.id);
    this.diz(`🌀 Reviravolta: ${carta.nome}`);
    const id = carta.id;
    if (id === 'caos') { this.reviravolta(gatilho); this.reviravolta(gatilho); return; }
    if (id === 'laboratorio') {
      this.R.feraSolta = 0;
      for (const o of this.ativos()) if (o.fera) o.pos = 0;
    } else if (id === 'insetos' || id === 'fonte' || id === 'varinhas' || id === 'final') this.R.efeitos.push(id);
    else if (id === 'espelho') {
      this.R.invertida = !this.R.invertida;
      for (const o of this.R.vagas) if (!o.fora) o.pos = Math.max(0, this.pista.fim - o.pos);
      this.R.pinhata = this.R.pinhata.map((p) => this.pista.fim - p);
      for (const o of this.emOrdem()) if (o.pos >= this.pista.fim) this.chega(o);
    } else if (id === 'esteira') {
      this.R.efeitos.push(id);
      for (const o of this.ativos()) o.pos = 1;
    } else if (id === 'pinhata') {
      for (let p = this.curva(1) + 1; p < this.pista.fim; p++) if (!this.ativos().some((o) => o.pos === p)) this.R.pinhata.push(p);
    } else if (id === 'sorte') {
      for (const pid of this.m.ordem) { this.R.fixo[pid] = this.d6(); this.diz(`Jogador ${Number(pid) + 1} tira sempre ${this.R.fixo[pid]}.`); }
    } else if (id === 'diabrete') {
      (this.m.extras[gatilho.dono] ??= []).push(gatilho.carta);
      this.elimina(gatilho);
    } else if (id === 'frango') {
      for (const o of this.ultimos()) this.mover(o, 7);
    } else if (id === 'feira') {
      for (const o of this.emOrdem()) {
        const nova = this.sorteia(this.m.baralhoR);
        if (!nova) break;
        const sim = this.pergunta(o.dono, `Trocar ${this.nome(o)} por ${porId[nova].nome}? (${porId[nova].texto})`, [{ v: 's', r: 'Trocar' }, { v: 'n', r: 'Ficar' }], nova) === 's';
        if (sim) { o.carta = nova; o.poderes = [nova]; o.fera = false; }
      }
    }
  }

  // ---------- largada ----------
  private preCorrida(v: Vaga, p: string, fundo = 0) {
    if (fundo > 3) return;
    const ganha = (nova: string) => {
      v.poderes = v.poderes.filter((x) => x !== p).concat(nova);
      this.preCorrida(v, nova, fundo + 1);
    };
    if (p === 'ovo') {
      const tres = [this.sorteia(this.m.baralhoR), this.sorteia(this.m.baralhoR), this.sorteia(this.m.baralhoR)].filter((x): x is string => !!x);
      if (!tres.length) return;
      const r = this.pergunta(v.dono, `${this.nome(v)}: qual poder sai do ovo?`, tres.map((c) => ({ v: c, r: `${porId[c].nome}: ${porId[c].texto}` })), v.carta);
      this.diz(`${this.nome(v)} virou ${porId[r].nome}.`);
      ganha(r);
    } else if (p === 'gemeo') {
      const lista = [...new Set(this.m.vencedores)];
      if (!lista.length) return;
      ganha(this.pergunta(v.dono, `${this.nome(v)}: poder de qual vencedor?`, lista.map((c) => ({ v: c, r: porId[c].nome })), v.carta));
    } else if (p === 'dubla') {
      const rivais = this.R.vagas.filter((o) => o.dono !== v.dono);
      const a = this.escolheVaga(v, 'copiar quem?', rivais);
      if (a) { this.diz(`${this.nome(v)} copiou ${this.nome(a)}.`); ganha(a.carta); }
    } else if (p === 'alma') {
      const a = this.escolheVaga(v, 'quem é a sua alma gêmea?', this.R.vagas.filter((o) => o.dono !== v.dono));
      if (a) v.alma = a.carta;
    } else if (p === 'pedra') this.ponto(v.dono, 4);
    else if (p === 'herdeiro') v.pos = this.curva(1);
    else if (p === 'javali') v.javalis++;
  }

  largada() {
    for (const v of this.emOrdem()) for (const p of [...v.poderes]) if (PRE_CORRIDA.includes(p)) this.preCorrida(v, p);
  }

  /** Só para testes e para a própria reviravolta. */
  forcar(id: string) { this.reviravolta(this.R.vagas[this.R.vez], id); }
}

class FinalAberta {}

export type Acao = 'largada' | 'vez';

/**
 * Executa um passo sobre `m` (alterando-o). Devolve a pergunta pendente, se houver.
 * `m` precisa ser uma cópia descartável quando o passo puder pausar.
 */
export function executar(m: Mesa, acao: Acao, respostas: string[], semente: number): Pergunta | null {
  const p = new Passo(m, respostas, semente);
  try {
    p[acao]();
  } catch (e) {
    if (e instanceof Pausa) return e.pergunta;
    if (!(e instanceof FimCorrida) && !(e instanceof FinalAberta)) throw e;
  }
  return null;
}

/** Acesso direto às operações, para testes. */
export const passoDeTeste = (m: Mesa, respostas: string[] = [], semente = 1) => new Passo(m, respostas, semente);

export const TODOS = CORREDORES.map((c) => c.id);
