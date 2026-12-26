import { useEffect, useRef, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { marca, type Acao, type LobisomemState } from '../../../games/lobisomem/game';
import { PAPEIS, PAPEL, type Id } from '../../../games/lobisomem/papeis';
import { arte, Carta, type IdCarta } from '../../../assets/lobisomem';
import { useRelogio } from '../festa/Mesa';
import { Zoom, type Galeria } from './Zoom';
import { cena, frase, useVoz, VENCEU } from './narrador';
import './lobisomem.css';

interface Sel { alvos: string[]; carta: number | null; lobo: boolean | null; liga: boolean; pergunta: number }
const VAZIA: Sel = { alvos: [], carta: null, lobo: null, liga: false, pergunta: 0 };

/** Jogada de `agir`; null = passar (ou a confirmação de fachada). */
function jogada(a: Acao | null | undefined, s: Sel) {
  const alvo = s.alvos[0];
  switch (a?.tipo) {
    case undefined: return null;
    case 'ladrao': case 'ator': return s.carta === null ? null : { carta: s.carta };
    case 'cupido': return s.alvos.length === 2 ? { alvos: s.alvos } : null;
    case 'flautista': case 'bode': return s.alvos.length ? { alvos: s.alvos } : null;
    case 'caoLobo': return s.lobo === null ? null : { lobo: s.lobo };
    case 'menina': return s.liga ? { espiar: true } : null;
    case 'paiInfecto': return s.liga ? { infectar: true } : null;
    case 'serva': return s.liga ? { assumir: true } : null;
    case 'bruxa': return s.liga || alvo ? { curar: s.liga, ...(alvo ? { matar: alvo } : {}) } : null;
    case 'cigana': return alvo ? { alvo, pergunta: s.pergunta } : null;
    default: return alvo ? { alvo } : null;
  }
}
const PEDIDO: Record<string, string> = {
  ladrao: 'Ladrão: troque sua carta por uma destas, se quiser.', ator: 'Ator: que poder você usa nesta noite?', cupido: 'Cupido: toque nos dois apaixonados.',
  crianca: 'Criança Selvagem: escolha o seu modelo.', caoLobo: 'Cão-Lobo: de que lado você fica?', vidente: 'Vidente: de quem quer ver a carta?',
  protetor: 'Protetor: quem você protege?', raposa: 'Raposa: toque no centro do trio que vai farejar.', corvo: 'Fofoqueiro: quer acusar alguém?',
  incendiario: 'Incendiário: quer queimar uma casa?', flautista: 'Flautista: quem você encanta?', cigana: 'Cigana: quem faz a pergunta?',
  lobos: 'Alcateia: quem será devorado?', menina: 'Menina Curiosa: vai espiar os lobos?', paiInfecto: 'Pai Infecto: quer transformar a vítima?',
  loboMau: 'Lobo Mau: escolha a segunda vítima.', loboBranco: 'Lobo Branco: quer eliminar um lobo?', bruxa: 'Bruxa: curar, envenenar ou deixar passar.',
  serva: 'Serva: assumir a carta de quem foi condenado?', cacador: 'Caçador: em quem vai atirar?', sucessor: 'Escolha o novo Xerife.', bode: 'Bode: toque em quem poderá votar amanhã.',
};

export function LobisomemBoard({ G, ctx, moves, playerID, matchData }: BoardProps<LobisomemState>) {
  const eu = playerID ?? null;
  const nome = (p: string) => matchData?.find((m) => String(m.id) === p)?.name ?? `Jogador ${Number(p) + 1}`;
  const mim = G.mim;
  const m = marca(G);
  const [sel, setSel] = useState<Sel>(VAZIA);
  const [votoEm, setVotoEm] = useState<string | null>(null);
  const [sinal, setSinal] = useState(false);
  const [aberta, setAberta] = useState(false);
  const [guia, setGuia] = useState(false);
  const [galeria, setGaleria] = useState<Galeria>(null);
  // A segunda votação começa na mesma jogada em que a primeira acaba: a marca não muda.
  const revotos = G.log.filter((e) => e.k === 'segundoVoto').length;
  useEffect(() => { setSel(VAZIA); setVotoEm(null); setSinal(false); }, [m, revotos]);

  const cheia = !!matchData && matchData.length >= ctx.numPlayers && matchData.every((x) => x.name);
  useEffect(() => { if (G.fase === 'espera' && cheia && eu !== null) moves.comecar(); }, [G.fase, cheia, eu]); // eslint-disable-line react-hooks/exhaustive-deps
  const seg = useRelogio(G, eu, () => moves.tempo());
  const texto = cena(G, nome);
  const falas = G.log.map((e) => frase(e, nome));
  const voz = useVoz(texto, falas);
  // O que aconteceu desde a última vez que a noite caiu (e a votação que veio antes dela).
  const noites = G.log.flatMap((e, i) => (e.k === 'noite' ? [i] : []));
  const desde = noites.length > 1 && G.fase === 'noite' ? noites[noites.length - 2] : noites[noites.length - 1] ?? 0;
  const recentes = falas.slice(desde);

  const vivo = eu !== null && !G.mortos.includes(eu);
  const fim = G.fase === 'fim';
  const noite = G.fase === 'noite';
  // Na noite e na janela da Serva todos os vivos têm a mesma tela; quem não age só confirma de fachada.
  const secreta = (noite || G.fase === 'serva') && vivo;
  const pendenteMinha = G.fase === 'pendente' && G.pendente?.p === eu;
  const a = secreta || pendenteMinha ? mim?.acao : null;
  const podeVotar = !!mim?.podeVotar && (G.fase === 'eleicao' || G.fase === 'voto');
  const max = a?.n ?? 1;

  const tocar = (p: string) => {
    if (G.fase === 'eleicao' && podeVotar) { if (!G.mortos.includes(p)) setVotoEm(p); return; }
    if (G.fase === 'voto' && podeVotar) { if (p !== eu && p !== mim?.amante && !G.mortos.includes(p)) setVotoEm(p); return; }
    if (!secreta && !pendenteMinha) return;
    if (a?.alvos ? !a.alvos.includes(p) : G.mortos.includes(p)) return;
    setSel((s) => ({ ...s, alvos: s.alvos.includes(p) ? s.alvos.filter((x) => x !== p) : max === 1 ? [p] : s.alvos.length < max ? [...s.alvos, p] : s.alvos }));
  };
  const tocavel = secreta || pendenteMinha || podeVotar;
  const marcado = (p: string) => (podeVotar ? (votoEm ?? G.votos[eu!]) === p : sel.alvos.includes(p));

  const lobosNaCaca = noite && G.etapa === 'lobos' && !!mim?.lobo && vivo;
  const escolhas = lobosNaCaca ? mim!.escolhas : {};
  const nota = (p: string) => {
    const l: string[] = [];
    if (p === eu) l.push('você');
    if (G.xerife === p) l.push('★ Xerife');
    if (G.revelados[p] && !fim) l.push(PAPEL[G.revelados[p]].nome);
    if (fim && G.papeis) l.push(PAPEL[G.papeis[p]].nome);
    if (G.mortos.includes(p)) l.push('✝ morto');
    if (G.semVoto.includes(p)) l.push('sem voto');
    if (G.acusadoPorCorvo === p) l.push('acusado +2');
    if ((G.fase === 'voto' || G.fase === 'eleicao') && p in G.votos) l.push('✓ votou');
    if (G.fase === 'debate' && G.prontosDebate.includes(p)) l.push('✓ pronto');
    if (lobosNaCaca && mim!.alcateia.includes(p)) l.push('lobo');
    const miraram = Object.entries(escolhas).filter(([, v]) => v === p).map(([q]) => nome(q));
    if (miraram.length) l.push(`🐾 ${miraram.join(', ')}`);
    return l.join(' · ');
  };

  const vivosN = G.ordem.length - G.mortos.length;
  const cartasSala = PAPEIS.filter((p) => G.cfg.papeis[p.id]).map((p) => p.id as IdCarta);
  const guiaIds: IdCarta[] = G.cfg.xerife ? [...cartasSala, 'xerife'] : cartasSala;
  const zoom = (cartas: IdCarta[], id: IdCarta) => setGaleria({ cartas, i: cartas.indexOf(id) });
  const morto = G.pergunta?.morto === eu && eu !== null && !fim;
  const condenado = [...G.log].reverse().find((e) => e.k === 'condenado')?.p;
  const lista = (l: string[]) => l.map(nome).join(', ');

  const fundo = arte(noite ? 'noite' : 'dia');
  return (
    <div className="lob" data-noite={noite || undefined} style={fundo ? { ['--fundo' as string]: `url("${fundo}")` } : undefined}>
      <header className="lob-topo">
        <h2>Lobisomem</h2>
        <p className="lob-info">{fim ? 'Fim' : noite ? `Noite ${G.noite}` : `Dia ${G.dia}`} · {vivosN} vivos{seg !== null && !fim && <> · <b role="timer" aria-label={`${seg} segundos`}>{seg}s</b></>}</p>
      </header>

      <section className="lob-narrador" aria-label="Narrador">
        <p className="lob-cena" role="status" aria-live="polite">{texto}</p>
        {recentes.length > 0 && !noite && <ul>{recentes.map((t, i) => <li key={desde + i}>{t}</li>)}</ul>}
        {G.eventoHoje && !noite && !fim && <p><b>Evento de hoje:</b> {frase({ k: 'evento', t: G.eventoHoje }, nome)}</p>}
        <div className="lob-botoes">
          <button type="button" className="lob-btn lob-btn--sec" aria-pressed={voz.ligada} onClick={voz.alternar}>{voz.ligada ? '🔊 Voz ligada' : '🔇 Voz desligada'}</button>
          <button type="button" className="lob-btn lob-btn--sec" aria-expanded={guia} onClick={() => setGuia(!guia)}>Guia de papéis</button>
        </div>
      </section>

      {guia && (
        <section className="lob-painel" aria-label="Guia de papéis">
          <p>{(Object.values(G.cfg.papeis) as number[]).reduce((s, q) => s + q, 0) > G.ordem.length ? `Cartas que podem ter saído (${G.ordem.length} foram sorteadas).` : 'Cartas desta sala.'} Toque para ler.</p>
          <div className="lob-cartas">
            {guiaIds.map((id) => (
              <button key={id} type="button" className="lob-carta-btn" onClick={() => zoom(guiaIds, id)}>
                <Carta id={id} />{id !== 'xerife' && G.cfg.papeis[id as Id]! > 1 && <small>x{G.cfg.papeis[id as Id]}</small>}
              </button>
            ))}
          </div>
        </section>
      )}

      {fim && G.papeis && (
        <section className="lob-painel lob-fim" aria-label="Fim de jogo">
          <h3>{VENCEU[G.vencedor!]}!</h3>
          {eu !== null && <p><b>{G.vencedores.includes(eu) ? 'Você venceu.' : 'Você não venceu desta vez.'}</b></p>}
          <ul className="lob-placar">
            {G.ordem.map((p) => (
              <li key={p} data-venceu={G.vencedores.includes(p) || undefined}>
                <button type="button" className="lob-carta-btn" onClick={() => zoom([G.papeis![p]], G.papeis![p])}><Carta id={G.papeis![p]} /></button>
                <b>{nome(p)}</b><small>{G.vencedores.includes(p) ? 'venceu' : G.mortos.includes(p) ? 'morto' : 'vivo'}</small>
              </li>
            ))}
          </ul>
          <a className="lob-btn" href={location.pathname}>Voltar ao início</a>
        </section>
      )}

      {!fim && (
        <section className="lob-roda" aria-label="Jogadores">
          {G.ordem.map((p) => (
            <button key={p} type="button" data-assento={p} className="lob-pessoa" data-morto={G.mortos.includes(p) || undefined}
              aria-pressed={tocavel ? marcado(p) : undefined} aria-disabled={!tocavel || undefined} onClick={() => tocar(p)}>
              <strong>{nome(p)}</strong><small>{nota(p)}</small>
            </button>
          ))}
        </section>
      )}

      {!fim && eu !== null && G.fase !== 'espera' && (
        <section className="lob-painel" aria-label="Sua ação">
          {(secreta || pendenteMinha) && (
            <>
              <p><b>{a ? PEDIDO[a.tipo] : 'Toque em um nome e confirme.'}</b></p>
              {a?.tipo === 'serva' && condenado && <p>Condenado: {nome(condenado)}.</p>}
              {a?.cartas && (
                <div className="lob-cartas">
                  {a.cartas.map((c, i) => <button key={i} type="button" className="lob-carta-btn" aria-pressed={sel.carta === i} onClick={() => setSel((s) => ({ ...s, carta: s.carta === i ? null : i }))}><Carta id={c} /></button>)}
                </div>
              )}
              {a?.tipo === 'ladrao' && a.obrigatorio && <p>As duas são lobos: você terá de ficar com uma.</p>}
              {a?.tipo === 'caoLobo' && (
                <div className="lob-botoes">
                  {([[false, 'Aldeão'], [true, 'Lobisomem']] as const).map(([v, t]) => <button key={t} type="button" className="lob-btn lob-btn--sec" aria-pressed={sel.lobo === v} onClick={() => setSel((s) => ({ ...s, lobo: v }))}>{t}</button>)}
                </div>
              )}
              {a?.tipo === 'bruxa' && <p>{a.vitima ? `Os lobos atacaram ${nome(a.vitima)}.` : 'Ninguém para curar.'}{a.podeMatar ? ' Para envenenar, toque em um nome.' : ' O veneno já acabou.'}</p>}
              {(a?.tipo === 'menina' || a?.tipo === 'paiInfecto' || a?.tipo === 'serva' || (a?.tipo === 'bruxa' && a.podeCurar)) && (
                <button type="button" className="lob-btn lob-btn--sec" aria-pressed={sel.liga} onClick={() => setSel((s) => ({ ...s, liga: !s.liga }))}>
                  {sel.liga ? '✓ ' : ''}{a.tipo === 'menina' ? 'Espiar' : a.tipo === 'paiInfecto' ? `Infectar ${nome(a.vitima!)}` : a.tipo === 'serva' ? 'Assumir a carta' : 'Usar a poção de cura'}
                </button>
              )}
              {a?.perguntas && (
                <label className="lob-pergunta">Pergunta
                  <select value={sel.pergunta} onChange={(e) => setSel((s) => ({ ...s, pergunta: Number(e.target.value) }))}>{a.perguntas.map((q, i) => <option key={q} value={i}>{q}</option>)}</select>
                </label>
              )}
              {lobosNaCaca && new Set([...Object.values(escolhas), ...sel.alvos]).size > 1 && <p role="alert">A alcateia discorda: sem acordo até o fim do tempo, ninguém é devorado.</p>}
              <button type="button" className="lob-btn" disabled={(a?.tipo === 'cupido' && sel.alvos.length === 1) || (pendenteMinha && !sel.alvos.length)} onClick={() => moves.agir(jogada(a, sel), m)}>
                {secreta && mim?.pronto ? 'Confirmado ✓ (tocar de novo)' : 'Confirmar'}
              </button>
              {secreta && <p className="lob-dica">Confirmar sem escolher é passar. Depois, confira sua carta.</p>}
            </>
          )}
          {G.fase === 'pendente' && !pendenteMinha && <p>Aguardando {nome(G.pendente!.p)}…</p>}
          {G.fase === 'debate' && vivo && (
            <>
              <p>{G.prontosDebate.length} de {vivosN} prontos para votar.</p>
              <button type="button" className="lob-btn" disabled={G.prontosDebate.includes(eu)} onClick={() => moves.agir(null, m)}>Pronto para votar</button>
            </>
          )}
          {podeVotar && (
            <>
              <p><b>{G.fase === 'eleicao' ? 'Toque em quem será o Xerife.' : 'Toque em quem você quer condenar.'}</b></p>
              {mim?.sinal && <button type="button" className="lob-btn lob-btn--sec" aria-pressed={sinal} onClick={() => setSinal(!sinal)}>{sinal ? '✓ ' : ''}Juiz: pedir segunda votação</button>}
              <button type="button" className="lob-btn" disabled={!votoEm} onClick={() => moves.votar(votoEm, sinal)}>{votoEm ? `Votar em ${nome(votoEm)}` : G.votos[eu] ? `Voto em ${nome(G.votos[eu])}` : 'Votar'}</button>
            </>
          )}
          {G.fase === 'voto' && vivo && !podeVotar && <p>Você não vota hoje.</p>}
          {!vivo && !pendenteMinha && <p>Você morreu: assista sem contar o que sabe.</p>}
          {morto && (
            <>
              <p><b>Os vivos perguntam: {frase({ k: 'pergunta', p: G.pergunta!.medium, t: [...G.log].reverse().find((e) => e.k === 'pergunta')?.t }, nome)}</b></p>
              <div className="lob-botoes">
                <button type="button" className="lob-btn" onClick={() => moves.responder(true)}>Sim</button>
                <button type="button" className="lob-btn" onClick={() => moves.responder(false)}>Não</button>
              </div>
            </>
          )}
        </section>
      )}

      {!fim && mim?.papel && (
        <section className="lob-painel" aria-label="Sua carta">
          <button type="button" className="lob-carta-btn lob-minha" aria-pressed={aberta} aria-label={aberta ? 'Esconder minha carta' : 'Ver minha carta'} onClick={() => setAberta(!aberta)}>
            <Carta id={aberta ? mim.papel : null} />
          </button>
          <p className="lob-dica">{aberta ? 'Toque na carta para esconder.' : 'Toque na carta para ver. Esconda a tela dos vizinhos.'}</p>
          {aberta && (
            <>
              <p>{PAPEL[mim.papel].descricao}</p>
              <button type="button" className="lob-btn lob-btn--sec" onClick={() => zoom([mim.papel!], mim.papel!)}>Ampliar</button>
              {mim.lobo && <p><b>Você é lobo.</b> Alcateia: {lista(mim.alcateia) || 'só você'}.</p>}
              {mim.amante && <p>Apaixonado por <b>{nome(mim.amante)}</b>.</p>}
              {mim.familia.length > 0 && <p>Sua família: {lista(mim.familia)}.</p>}
              {mim.modelo && <p>Seu modelo: {nome(mim.modelo)}.</p>}
              {mim.encantados.length > 0 && <p>Encantados: {lista(mim.encantados)}.</p>}
              {mim.visoes.map((v, i) => <p key={i}>Noite {v.noite}: {v.k === 'vidente' ? `${nome(v.ps[0])} é ${PAPEL[v.papel!].nome}.` : v.k === 'raposa' ? `${v.v ? 'há lobo' : 'não há lobo'} entre ${lista(v.ps)}.` : `um destes é lobo: ${lista(v.ps)}.`}</p>)}
            </>
          )}
          {G.grupos && <p className="lob-dica">Grupos do Sectário: {G.grupos.map(lista).join(' / ')}.</p>}
        </section>
      )}
      <Zoom galeria={galeria} mudar={setGaleria} />
    </div>
  );
}
