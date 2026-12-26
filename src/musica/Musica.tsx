import { useCallback, useEffect, useRef, useState } from 'react';
import { lerCred } from '../assento';
import { API, chamar, lerId, textoErro } from '../grupoApi';
import { mudarMusica, useMusica } from './loja';
import './musica.css';

interface Estado { id: string; tipo: 'lista' | 'video'; indice: number; pos: number; tocando: boolean; em: number; v: number }
type Resposta = { musica: Estado | null; agora: number };

/** Aceita o link do YouTube (playlist ou vídeo) ou só o código da playlist. */
export function lerLink(texto: string): { id: string; tipo: 'lista' | 'video' } | null {
  const t = texto.trim();
  if (/^(PL|UU|OL|RD|FL)[\w-]{10,62}$/.test(t)) return { id: t, tipo: 'lista' };
  let u: URL;
  try { u = new URL(/^https?:/i.test(t) ? t : `https://${t}`); } catch { return null; }
  const curto = u.hostname === 'youtu.be';
  if (!curto && !/(^|\.)youtube\.com$/.test(u.hostname)) return null;
  const lista = u.searchParams.get('list');
  if (lista && /^[\w-]{12,64}$/.test(lista)) return { id: lista, tipo: 'lista' };
  const video = curto ? u.pathname.slice(1) : u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)/)?.[1];
  return video && /^[\w-]{11}$/.test(video) ? { id: video, tipo: 'video' } : null;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
let api: Promise<any> | null = null;
const carregarApi = () => (api ??= new Promise((ok, falha) => {
  const w = window as any;
  if (w.YT?.Player) return ok(w.YT);
  w.onYouTubeIframeAPIReady = () => ok(w.YT);
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = () => { api = null; s.remove(); falha(new Error('YouTube bloqueado')); };
  document.head.append(s);
}));

const ler = (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } };
const gravar = (k: string, v: string | null) => { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* sem espaço */ } };

export function Musica({ game, match }: { game: string; match: string }) {
  const { aberto } = useMusica();
  const [musica, setMusica] = useState<Estado | null>(null);
  const [link, setLink] = useState('');
  const [erro, setErro] = useState('');
  const [parado, setParado] = useState(() => ler('bg:musica:parado') === '1');
  const [bloqueado, setBloqueado] = useState(false);
  const [pronto, setPronto] = useState(false);
  const [logado, setLogado] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const player = useRef<any>(null);
  const atual = useRef<Estado | null>(null);
  const folga = useRef(0); // diferença entre o relógio do servidor e o do aparelho
  const carregada = useRef('');
  const aplicouEm = useRef(0);

  const credenciais = useCallback((): Record<string, string> | null => {
    if (game === 'grupo') { const eu = lerId(match); return eu && { game, match, playerID: String(eu.pid), cred: eu.token }; }
    const c = lerCred(game, match);
    return c && { game, match, playerID: String(c.playerID), cred: c.credentials };
  }, [game, match]);

  const receber = useCallback((r: Resposta) => {
    folga.current = r.agora - Date.now();
    // Versão menor só vale se o servidor reiniciou (resposta antiga fora de ordem é ignorada).
    if (r.musica && atual.current && r.musica.v < atual.current.v && r.musica.em <= atual.current.em) return;
    atual.current = r.musica;
    setMusica(r.musica);
  }, []);

  const mandar = useCallback(async (acao: string, extra: Record<string, string> = {}) => {
    const c = credenciais();
    if (!c) return;
    try { receber(await chamar<Resposta>('/musica', { ...c, acao, ...extra })); setErro(''); }
    catch (e) { setErro(textoErro(e)); }
  }, [credenciais, receber]);

  useEffect(() => {
    let vivo = true;
    const buscar = async () => {
      const c = credenciais();
      setLogado(!!c);
      // Aba escondida só consulta se já tem música: quem ouve costuma estar em outra aba.
      if (!c || (document.visibilityState === 'hidden' && !atual.current)) return;
      try {
        const r = await fetch(`${API}/musica?${new URLSearchParams(c)}`);
        if (r.ok && vivo) receber(await r.json());
      } catch { /* sem rede: tenta de novo */ }
    };
    buscar();
    const t = setInterval(buscar, 4000);
    return () => { vivo = false; clearInterval(t); mudarMusica({ aberto: false, tocando: false }); };
  }, [credenciais, receber]);

  // Playlist nova: o player aparece para todo mundo (cada um oculta se quiser).
  useEffect(() => {
    mudarMusica({ tocando: !!musica?.tocando && !parado });
    if (!musica || parado || ler('bg:musica:vista') === musica.id) return;
    gravar('bg:musica:vista', musica.id);
    mudarMusica({ aberto: true });
  }, [musica, parado]);

  /** Onde a sala está agora, em segundos. */
  const posicao = (m: Estado) => m.pos + (m.tocando ? Math.max(0, Date.now() + folga.current - m.em) / 1000 : 0);

  const aplicar = useCallback(() => {
    const p = player.current, m = atual.current;
    if (!p || !m) return;
    const chave = `${m.id}:${m.indice}`;
    if (carregada.current !== chave) {
      carregada.current = chave;
      aplicouEm.current = Date.now();
      const startSeconds = posicao(m);
      if (m.tipo === 'video') p[m.tocando ? 'loadVideoById' : 'cueVideoById']({ videoId: m.id, startSeconds });
      else p[m.tocando ? 'loadPlaylist' : 'cuePlaylist']({ listType: 'playlist', list: m.id, index: m.indice, startSeconds });
      return;
    }
    const s = p.getPlayerState(); // 0 fim, 1 tocando, 3 carregando
    if (!m.tocando) { if (s === 1 || s === 3) p.pauseVideo(); return; }
    if (s === 0) return;
    if (Math.abs(p.getCurrentTime() - posicao(m)) > 3) p.seekTo(posicao(m), true);
    if (s !== 1 && s !== 3) p.playVideo();
  }, []);

  const ligado = !!musica && !parado;
  useEffect(() => {
    if (!ligado) return;
    let vivo = true;
    carregarApi().then((YT) => {
      if (!vivo || !caixa.current) return;
      const alvo = caixa.current.appendChild(document.createElement('div'));
      const p = new YT.Player(alvo, {
        width: '100%', height: '100%',
        playerVars: { playsinline: 1, rel: 0 },
        events: {
          onReady: () => { if (!vivo) return p.destroy(); player.current = p; setPronto(true); },
          onAutoplayBlocked: () => { setBloqueado(true); mudarMusica({ aberto: true }); },
          onError: () => setErro('O YouTube não deixa tocar este vídeo aqui.'),
          onStateChange: (e: { data: number }) => {
            if (e.data !== 1) return;
            setBloqueado(false);
            setErro('');
            const m = atual.current;
            if (!m || m.tipo !== 'lista' || Date.now() - aplicouEm.current < 4000) return;
            const i = p.getPlaylistIndex();
            if (i > m.indice) { carregada.current = `${m.id}:${i}`; mandar('avancou', { de: String(m.indice), para: String(i) }); }
          },
        },
      });
    }).catch(() => setErro('Não deu para abrir o YouTube (bloqueador de anúncios?).'));
    return () => {
      vivo = false;
      player.current?.destroy();
      player.current = null;
      carregada.current = '';
      setPronto(false);
      setBloqueado(false);
      if (caixa.current) caixa.current.innerHTML = '';
    };
  }, [ligado, mandar]);

  // Só quando a sala muda algo (ou o player fica pronto): anúncio e travadinha não fazem pular.
  useEffect(() => { if (pronto) aplicar(); }, [musica?.v, pronto, aplicar]);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const l = lerLink(link);
    if (!l) return setErro('Cole um link de playlist ou vídeo do YouTube.');
    setLink('');
    parar(false);
    mandar('tocar', l);
  };
  function parar(sim: boolean) {
    gravar('bg:musica:parado', sim ? '1' : null);
    setParado(sim);
  }
  const trocar = (passo: number) => {
    const m = atual.current, n = player.current?.getPlaylist()?.length;
    if (m && n) mandar('faixa', { para: String((m.indice + passo + n) % n) });
  };

  if (!logado) return null;
  return (
    // Oculto = fora da tela, sem desmontar: a música continua.
    <section className="musica" data-aberto={aberto || undefined} aria-label="Playlist da sala" aria-hidden={!aberto} inert={!aberto}>
      <header>
        <strong>🎵 Playlist da sala</strong>
        <button type="button" onClick={() => mudarMusica({ aberto: false })}>Ocultar</button>
      </header>
      {ligado && <div className="musica-video" ref={caixa} />}
      {ligado && (
        <div className="musica-botoes">
          {musica.tipo === 'lista' && <button type="button" onClick={() => trocar(-1)} aria-label="Faixa anterior">⏮</button>}
          <button type="button" onClick={() => mandar(musica.tocando ? 'pausar' : 'continuar')}>{musica.tocando ? '⏸ Pausar geral' : '▶ Tocar geral'}</button>
          {musica.tipo === 'lista' && <button type="button" onClick={() => trocar(1)} aria-label="Próxima faixa">⏭</button>}
          <button type="button" onClick={() => parar(true)}>Parar pra mim</button>
        </div>
      )}
      {ligado && bloqueado && <button type="button" className="musica-ouvir" onClick={() => { carregada.current = ''; aplicar(); }}>▶ Toque para ouvir</button>}
      {musica && parado && <button type="button" className="musica-ouvir" onClick={() => parar(false)}>▶ Voltar a ouvir</button>}
      <form onSubmit={enviar}>
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Link da playlist do YouTube" aria-label="Link da playlist do YouTube" />
        <button type="submit" disabled={!link.trim()}>Tocar</button>
      </form>
      {erro && <p role="alert">{erro}</p>}
    </section>
  );
}
