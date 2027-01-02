import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Opcional } from './Opcional';
import { TodasAsCartas } from './listas/Lista';
import { LISTAS } from './listas/dados';
import { ajuda } from '../games/ajuda';
import turno from '../assets/coup/resumo-turno.jpg';
import personagens from '../assets/coup/resumo-personagens.webp';

/** Demonstração animada de cada jogo, baixada só ao abrir a janela. */
const DEMOS: Record<string, ComponentType> = {
  'coup': lazy(() => import('./ExplicaPromos').then((m) => ({ default: m.PromosAnimados }))),
  'xadrez': lazy(() => import('./ExplicaClassicos').then((m) => ({ default: m.XadrezAnimado }))),
  'dama': lazy(() => import('./ExplicaClassicos').then((m) => ({ default: m.DamaAnimado }))),
  'exploding-kittens': lazy(() => import('./ExplicaClassicos').then((m) => ({ default: m.ExplodingAnimado }))),
  'unstable': lazy(() => import('./ExplicaClassicos').then((m) => ({ default: m.UnstableAnimado }))),
  'unstable-oficial': lazy(() => import('./ExplicaClassicos').then((m) => ({ default: m.UnstableOficialAnimado }))),
  'unstable-solo': lazy(() => import('./ExplicaClassicos').then((m) => ({ default: m.UnstableSoloAnimado }))),
  'vitrine': lazy(() => import('./ExplicaDuasFaces').then((m) => ({ default: m.VitrineAnimado }))),
  'viravira': lazy(() => import('./ExplicaDuasFaces').then((m) => ({ default: m.ViraViraAnimado }))),
  'monumentos': lazy(() => import('./ExplicaMonumentos').then((m) => ({ default: m.MonumentosAnimado }))),
  'imobiliaria': lazy(() => import('./ExplicaImobiliaria').then((m) => ({ default: m.ImobiliariaAnimado }))),
  'lobisomem': lazy(() => import('./ExplicaLobisomem').then((m) => ({ default: m.LobisomemAnimado }))),
  'dracula': lazy(() => import('./ExplicaDracula').then((m) => ({ default: m.DraculaAnimado }))),
  'jaipur': lazy(() => import('./ExplicaJaipur').then((m) => ({ default: m.JaipurAnimado }))),
  'bangduel': lazy(() => import('./ExplicaBangDuel').then((m) => ({ default: m.BangDuelAnimado }))),
  'cripta': lazy(() => import('./ExplicaCripta').then((m) => ({ default: m.CriptaAnimado }))),
  'skyteam': lazy(() => import('./ExplicaSkyTeam').then((m) => ({ default: m.SkyTeamAnimado }))),
  'harmonies': lazy(() => import('./ExplicaHarmonies').then((m) => ({ default: m.HarmoniesAnimado }))),
  'coroasal': lazy(() => import('./ExplicaCoroaSal').then((m) => ({ default: m.CoroaSalAnimado }))),
  'wildventure': lazy(() => import('./ExplicaWildVenture').then((m) => ({ default: m.WildVentureAnimado }))),
  'olimpiada': lazy(() => import('./games/olimpiada/Explica').then((x) => ({ default: x.OlimpiadaAnimado }))),
  'bang': lazy(() => import('./games/bang/Explica').then((x) => ({ default: x.BangAnimado }))),
  'catan': lazy(() => import('./games/catan/Explica').then((x) => ({ default: x.SesmariaAnimado }))),
  'wingspan': lazy(() => import('./games/wingspan/Explica').then((x) => ({ default: x.WingspanAnimado }))),
  'flamecraft': lazy(() => import('./games/flamecraft/Explica').then((x) => ({ default: x.FlamecraftAnimado }))),
  'bombbusters': lazy(() => import('./games/bombbusters/Explica').then((x) => ({ default: x.BombbustersAnimado }))),
  'root': lazy(() => import('./games/root/ExplicaRoot').then((x) => ({ default: x.RootAnimado }))),
  'flamecraftduals': lazy(() => import('./games/flamecraftduals/Explica').then((x) => ({ default: x.FlamecraftdualsAnimado }))),
  'detetive': lazy(() => import('./ExplicaDetetive').then((m) => ({ default: m.DetetiveAnimado }))),
  'mochilao': lazy(() => import('./ExplicaMochilao').then((m) => ({ default: m.MochilaoAnimado }))),
  'skull': lazy(() => import('./ExplicaSkull').then((m) => ({ default: m.SkullAnimado }))),
  'loveletter': lazy(() => import('./ExplicaLoveLetter').then((m) => ({ default: m.LoveLetterAnimado }))),
  'dixit': lazy(() => import('./ExplicaDixit').then((m) => ({ default: m.DixitAnimado }))),
  'saboteur': lazy(() => import('./ExplicaSaboteur').then((m) => ({ default: m.SaboteurAnimado }))),
  'ito': lazy(() => import('./ExplicaIto').then((m) => ({ default: m.ItoAnimado }))),
  'impostor': lazy(() => import('./ExplicaFesta').then((m) => ({ default: m.ImpostorAnimado }))),
  'resistance': lazy(() => import('./games/resistance/Explica').then((x) => ({ default: x.ResistanceAnimado }))),
  'meio': lazy(() => import('./ExplicaMeio').then((m) => ({ default: m.MeioAnimado }))),
  'ziquizira': lazy(() => import('./ExplicaZiquizira').then((m) => ({ default: m.ZiquiziraAnimado }))),
  'tierup': lazy(() => import('./ExplicaTierUp').then((m) => ({ default: m.TierUpAnimado }))),
  'cruzamento': lazy(() => import('./ExplicaCruzamento').then((m) => ({ default: m.CruzamentoAnimado }))),
  'passo': lazy(() => import('./ExplicaPasso').then((m) => ({ default: m.PassoAnimado }))),
  'pavio': lazy(() => import('./ExplicaPavio').then((m) => ({ default: m.PavioAnimado }))),
  'fileira': lazy(() => import('./ExplicaFileira').then((m) => ({ default: m.FileiraAnimado }))),
  'quemsera': lazy(() => import('./ExplicaQuemSera').then((m) => ({ default: m.QuemSeraAnimado }))),
  'grampo': lazy(() => import('./ExplicaGrampo').then((m) => ({ default: m.GrampoAnimado }))),
  'termometro': lazy(() => import('./ExplicaTermometro').then((m) => ({ default: m.TermometroAnimado }))),
  'letreiro': lazy(() => import('./ExplicaLetreiro').then((m) => ({ default: m.LetreiroAnimado }))),
  'namedida': lazy(() => import('./ExplicaNaMedida').then((m) => ({ default: m.NaMedidaAnimado }))),
  'xepa': lazy(() => import('./ExplicaXepa').then((m) => ({ default: m.XepaAnimado }))),
  'beirario': lazy(() => import('./ExplicaBeiraRio').then((m) => ({ default: m.BeiraRioAnimado }))),
  'varal': lazy(() => import('./ExplicaVaral').then((m) => ({ default: m.VaralAnimado }))),
  'pistaunica': lazy(() => import('./ExplicaPistaUnica').then((m) => ({ default: m.PistaUnicaAnimado }))),
  'ultima': lazy(() => import('./ExplicaUltima').then((m) => ({ default: m.UltimaAnimado }))),
  'quintal': lazy(() => import('./ExplicaQuintal').then((m) => ({ default: m.QuintalAnimado }))),
  'duvido': lazy(() => import('./ExplicaDuvido').then((m) => ({ default: m.DuvidoAnimado }))),
  'quatro': lazy(() => import('./ExplicaQuatro').then((m) => ({ default: m.QuatroAnimado }))),
  'flip7': lazy(() => import('./ExplicaFlip7').then((m) => ({ default: m.Flip7Animado }))),
  'nimmt': lazy(() => import('./ExplicaNimmt').then((m) => ({ default: m.NimmtAnimado }))),
  'balaio': lazy(() => import('./ExplicaBalaio').then((m) => ({ default: m.BalaioAnimado }))),
  'dizai': lazy(() => import('./ExplicaFesta').then((m) => ({ default: m.DizAiAnimado }))),
  'masmorra': lazy(() => import('./ExplicaMasmorra').then((m) => ({ default: m.MasmorraAnimado }))),
  'stop': lazy(() => import('./ExplicaFesta').then((m) => ({ default: m.StopAnimado }))),
  'elo': lazy(() => import('./ExplicaFesta').then((m) => ({ default: m.EloAnimado }))),
  'rabisco': lazy(() => import('./ExplicaFesta').then((m) => ({ default: m.RabiscoAnimado }))),
  'cacheta': lazy(() => import('./ExplicaCacheta').then((m) => ({ default: m.CachetaAnimado }))),
  'poquer': lazy(() => import('./ExplicaPoquer').then((m) => ({ default: m.PoquerAnimado }))),
  'copas': lazy(() => import('./ExplicaCopas').then((m) => ({ default: m.CopasAnimado }))),
  'maumau': lazy(() => import('./ExplicaMauMau').then((m) => ({ default: m.MauMauAnimado }))),
  'livre': lazy(() => import('./ExplicaLivre').then((m) => ({ default: m.LivreAnimado }))),
  'blackjack': lazy(() => import('./ExplicaBlackjack').then((m) => ({ default: m.BlackjackAnimado }))),
  'escopa': lazy(() => import('./ExplicaEscopa').then((m) => ({ default: m.EscopaAnimado }))),
  'fodinha': lazy(() => import('./ExplicaFodinha').then((m) => ({ default: m.FodinhaAnimado }))),
  'pife': lazy(() => import('./ExplicaPife').then((m) => ({ default: m.PifeAnimado }))),
  'trucomineiro': lazy(() => import('./ExplicaTrucoMineiro').then((m) => ({ default: m.TrucoMineiroAnimado }))),
  'truco': lazy(() => import('./ExplicaTruco').then((m) => ({ default: m.TrucoAnimado }))),
  'buraco': lazy(() => import('./ExplicaBuraco').then((m) => ({ default: m.BuracoAnimado }))),
  'sueca': lazy(() => import('./ExplicaSueca').then((m) => ({ default: m.SuecaAnimado }))),
  'igarape': lazy(() => import('./ExplicaIgarape').then((m) => ({ default: m.IgarapeAnimado }))),
  'viacao': lazy(() => import('./ExplicaViacao').then((m) => ({ default: m.ViacaoAnimado }))),
  'arraial': lazy(() => import('./ExplicaArraial').then((m) => ({ default: m.ArraialAnimado }))),
  'quitutes': lazy(() => import('./ExplicaQuitutes').then((m) => ({ default: m.QuitutesAnimado }))),
  'encantados': lazy(() => import('./ExplicaEncantados').then((m) => ({ default: m.EncantadosAnimado }))),
  'barracao': lazy(() => import('./ExplicaBarracao').then((m) => ({ default: m.BarracaoAnimado }))),
  'abissal': lazy(() => import('./ExplicaAbissal').then((m) => ({ default: m.AbissalAnimado }))),
  'aceiro': lazy(() => import('./ExplicaAceiro').then((m) => ({ default: m.AceiroAnimado }))),
  'ladrilheiro': lazy(() => import('./ExplicaLadrilheiro').then((m) => ({ default: m.LadrilheiroAnimado }))),
  'azulduelo': lazy(() => import('./ExplicaAzulDuelo').then((m) => ({ default: m.AzulDueloAnimado }))),
  'duelo': lazy(() => import('./ExplicaDuelo').then((m) => ({ default: m.DueloAnimado }))),
  'novecaudas': lazy(() => import('./ExplicaNoveCaudas').then((m) => ({ default: m.NoveCaudasAnimado }))),
};

const CHAVE_REGRAS = 'bg:regras';
const regrasVistas = (): string[] => {
  try { const v: unknown = JSON.parse(localStorage.getItem(CHAVE_REGRAS) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; }
};
/** Este aparelho ainda não abriu as regras deste jogo? */
export const regrasNovas = (jogo: string) => jogo in ajuda && !regrasVistas().includes(jogo);
const marcarVistas = (jogo: string) => {
  try { localStorage.setItem(CHAVE_REGRAS, JSON.stringify([...new Set([...regrasVistas(), jogo])])); } catch { /* sem espaco: abre de novo na proxima */ }
};

/** Botão + janela "Como jogar" com o resumo das regras do jogo. Com `aoFechar`, abre sozinha e sem botão. */
export function ComoJogar({ jogo, nome, className = 'hp-btn', children, aoFechar, naMesa }: { jogo: string; nome: string; className?: string; children?: ReactNode; aoFechar?: () => void; naMesa?: boolean }) {
  const [aberto, setAberto] = useState(!!aoFechar);
  const [verDemo, setVerDemo] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const a = ajuda[jogo];
  const Demo = DEMOS[jogo];
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto) marcarVistas(jogo);
    // O foco vai para o "Entendi", no fim do texto: volta para o começo das regras.
    if (aberto && !d.open) { d.showModal(); d.scrollTop = 0; }
    if (!aberto && d.open) d.close();
  }, [aberto, jogo]);
  if (!a) return null;
  const visual = (
    <>
      {jogo === 'coup' && (
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center', margin: '8px 0 16px' }}>
          <img src={turno} alt="Resumo de turno do Coup" style={{ width: 'min(100%, 240px)', height: 'auto', borderRadius: 10, boxShadow: '0 4px 12px #0004' }} />
          <img src={personagens} alt="Resumo dos personagens do Coup" style={{ width: 'min(100%, 300px)', height: 'auto', borderRadius: 10, boxShadow: '0 4px 12px #0004' }} />
        </div>
      )}
      {Demo && aberto && <Opcional><Suspense fallback={<p role="status">Montando a demonstração…</p>}><Demo /></Suspense></Opcional>}
    </>
  );
  return (
    <>
      {!aoFechar && <button type="button" className={className} onClick={() => setAberto(true)} {...(children ? { 'aria-label': `Como jogar ${nome}`, title: `Como jogar ${nome}` } : {})}>{children ?? `Como jogar ${nome}`}</button>}
      <dialog ref={ref} onClose={(e) => { if (e.target !== ref.current) return; setAberto(false); setVerDemo(false); aoFechar?.(); }} onClick={(e) => e.target === ref.current && setAberto(false)} aria-label={`Como jogar ${nome}`}
        style={{ maxWidth: 720, width: '92vw', maxHeight: '90dvh', overflow: 'auto', overscrollBehavior: 'contain', border: '3px solid #1b2250', borderRadius: 16, background: '#f7f0df', color: '#1b2250', padding: 24 }}>
        <h2 style={{ marginTop: 0 }}>Como jogar {nome}</h2>
        <p><strong>Objetivo:</strong> {a.objetivo}</p>
        {jogo in LISTAS && aberto && <TodasAsCartas key={jogo} jogo={jogo} />}
        {!naMesa && visual}
        <ol style={{ paddingLeft: 20, display: 'grid', gap: 6 }}>{a.passos.map((p) => <li key={p}>{p}</li>)}</ol>
        <p style={{ marginBottom: 4 }}><strong>Dicas</strong></p>
        <ul style={{ paddingLeft: 20, marginTop: 0 }}>{a.dicas.map((p) => <li key={p}>{p}</li>)}</ul>
        {naMesa && (Demo || jogo === 'coup') && (
          <details key={String(aberto)} style={{ marginBottom: 16 }} onToggle={(e) => setVerDemo(e.currentTarget.open)}>
            <summary style={{ cursor: 'pointer', fontWeight: 700, padding: '10px 0' }}>Ver demonstração</summary>
            {verDemo && visual}
          </details>
        )}
        <button type="button" className="hp-btn hp-btn--azul" onClick={() => setAberto(false)}>Entendi</button>
      </dialog>
    </>
  );
}
