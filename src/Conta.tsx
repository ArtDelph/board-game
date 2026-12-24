import { useEffect, useRef, useState } from 'react';
import { API } from './grupoApi';
import { mensagensNovas, sinalizar, usePresenca } from './presenca';

const CHAVE = 'bg:token';
const GOOGLE_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
export const tokenConta = () => localStorage.getItem(CHAVE) ?? sessionStorage.getItem(CHAVE) ?? '';
const guardar = (t: string, lembrar: boolean) => {
  localStorage.removeItem(CHAVE); sessionStorage.removeItem(CHAVE);
  (lembrar ? localStorage : sessionStorage).setItem(CHAVE, t);
};
const limpar = () => { localStorage.removeItem(CHAVE); sessionStorage.removeItem(CHAVE); };
export type Eu = { id: number; nome: string; avatar?: string | null; email?: string | null };

export function Avatar({ eu, size = 28 }: { eu: Pick<Eu, 'nome' | 'avatar'>; size?: number }) {
  const st = { width: size, height: size, borderRadius: '50%', border: '2px solid #1b2250', flex: 'none' as const };
  return eu.avatar
    ? <img src={eu.avatar} alt="" style={{ ...st, objectFit: 'cover' }} />
    : <span aria-hidden style={{ ...st, display: 'inline-grid', placeItems: 'center', background: '#f2b632', color: '#1b2250', font: `700 ${size * 0.5}px 'DM Sans',sans-serif` }}>{eu.nome[0]?.toUpperCase()}</span>;
}

/** Botao oficial "Entrar com Google" (Google Identity Services). So aparece se VITE_GOOGLE_CLIENT_ID existir. */
function BotaoGoogle({ onCred }: { onCred: (c: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!GOOGLE_ID) return;
    const iniciar = () => {
      const g = (window as any).google?.accounts?.id;
      if (!g || !ref.current) return;
      g.initialize({ client_id: GOOGLE_ID, callback: (r: any) => onCred(r.credential) });
      g.renderButton(ref.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: 246 });
    };
    if ((window as any).google?.accounts) return iniciar();
    const sc = document.createElement('script');
    sc.src = 'https://accounts.google.com/gsi/client';
    sc.async = true;
    sc.onload = iniciar;
    document.head.appendChild(sc);
  }, []);
  return GOOGLE_ID ? <div ref={ref} className="cx-google" /> : null;
}

/** Login opcional: convidado joga sem historico. */
export function Conta() {
  const presenca = usePresenca();
  const avisos = mensagensNovas(presenca) + presenca.pedidos;
  const [eu, setEu] = useState<Eu | null>(null);
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [lembrar, setLembrar] = useState(true);
  const [erro, setErro] = useState('');
  const [info, setInfo] = useState('');
  const [modo, setModo] = useState<'entrar' | 'criar' | 'esqueci'>('entrar');
  const [ver, setVer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [gcred, setGcred] = useState(''); // Google novo: falta escolher o nickname

  useEffect(() => {
    if (!tokenConta()) return;
    fetch(`${API}/conta/eu`, { headers: { authorization: `Bearer ${tokenConta()}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setEu)
      .catch(limpar);
  }, []);

  function aceitar(d: any) {
    guardar(d.token, lembrar);
    setEu({ id: d.id, nome: d.nome, avatar: d.avatar });
    setAberto(false);
    setSenha('');
    void sinalizar();
  }
  async function enviar() {
    setErro(''); setInfo('');
    if (modo === 'esqueci') {
      const r = await fetch(`${API}/conta/esqueci?${new URLSearchParams({ email })}`, { method: 'POST' });
      return r.ok ? setInfo('Se esse e-mail estiver cadastrado, enviamos um link para criar nova senha.') : setErro(await r.text());
    }
    const q = new URLSearchParams({ nome, lembrar: lembrar ? '1' : '0' });
    if (modo === 'criar') q.set('email', email);
    const r = await fetch(`${API}/conta/${modo}?${q}`, { method: 'POST', headers: { 'x-senha': senha } });
    if (!r.ok) return setErro(await r.text());
    aceitar(await r.json());
  }
  async function google(cred: string, nick = '') {
    setErro('');
    const r = await fetch(`${API}/conta/google?${new URLSearchParams({ lembrar: lembrar ? '1' : '0', nome: nick })}`, { method: 'POST', headers: { 'x-credential': cred } });
    if (!r.ok) return setErro(await r.text());
    const d = await r.json();
    if (d.precisaNome) { setGcred(cred); setNome(d.sugestao ?? ''); return; }
    setGcred('');
    aceitar(d);
  }
  async function sair() {
    await fetch(`${API}/conta/sair`, { method: 'POST', headers: { authorization: `Bearer ${tokenConta()}` } });
    limpar();
    setEu(null);
    void sinalizar();
  }
  const mudar = (m: typeof modo) => { setModo(m); setErro(''); setInfo(''); };

  if (eu) return <span className="hp-conta" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><a href={avisos ? '?perfil=1&aba=amigos' : '?perfil=1'} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 40 }}><Avatar eu={eu} />{eu.nome}{avisos > 0 && <b className="cx-avisos" aria-label={avisos === 1 ? '1 aviso de amigos' : `${avisos} avisos de amigos`}>{avisos > 99 ? '99+' : avisos}</b>}</a> · <button type="button" onClick={sair}>Sair</button></span>;
  const criar = modo === 'criar', esqueci = modo === 'esqueci';
  if (gcred) return (
    <span className="hp-conta" style={{ position: 'relative' }}>
      <form className="cx-form" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await google(gcred, nome).catch(() => setErro('Sem conexão com o servidor')); setBusy(false); }}>
        <strong>Escolha seu nickname</strong>
        <label>Nickname<input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={20} minLength={2} required autoFocus /></label>
        <button type="submit" className="cx-ok" disabled={busy}>Continuar</button>
        <button type="button" className="cx-link" onClick={() => setGcred('')}>Cancelar</button>
        {erro && <small role="alert" className="cx-erro">{erro}</small>}
      </form>
    </span>
  );
  return (
    <span className="hp-conta" style={{ position: 'relative' }}>
      <button type="button" className="cx-abrir" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>Entrar</button>
      {aberto && (
        <form className="cx-form" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await enviar().catch(() => setErro('Sem conexão com o servidor')); setBusy(false); }}>
          {!esqueci && (
            <div className="cx-abas" role="tablist">
              <button type="button" role="tab" aria-selected={!criar} onClick={() => mudar('entrar')}>Entrar</button>
              <button type="button" role="tab" aria-selected={criar} onClick={() => mudar('criar')}>Criar conta</button>
            </div>
          )}
          {esqueci && <strong>Recuperar senha</strong>}
          {!esqueci && (
            <label>{criar ? 'Nickname' : 'Nome ou nickname'}
              <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={20} minLength={2} required autoFocus autoComplete="username" />
            </label>
          )}
          {(criar || esqueci) && (
            <label>E-mail{criar && ' (p/ recuperar a senha)'}
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus={esqueci} autoComplete="email" />
            </label>
          )}
          {!esqueci && (
            <label>Senha
              <span className="cx-senha">
                <input value={senha} onChange={(e) => setSenha(e.target.value)} type={ver ? 'text' : 'password'} minLength={4} required autoComplete={criar ? 'new-password' : 'current-password'} />
                <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? 'Ocultar senha' : 'Mostrar senha'}>{ver ? 'Ocultar' : 'Ver'}</button>
              </span>
            </label>
          )}
          {!esqueci && (
            <div className="cx-linha">
              <label className="cx-check"><input type="checkbox" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} /> Manter conectado</label>
              {!criar && <button type="button" className="cx-link" onClick={() => mudar('esqueci')}>Esqueci a senha</button>}
            </div>
          )}
          <button type="submit" className="cx-ok" disabled={busy}>{busy ? 'Aguarde…' : esqueci ? 'Enviar link' : criar ? 'Criar conta' : 'Entrar'}</button>
          {esqueci
            ? <button type="button" className="cx-link" onClick={() => mudar('entrar')}>← Voltar</button>
            : <><BotaoGoogle onCred={google} /><small>Sem conta você joga como convidado, sem histórico.</small></>}
          {info && <small role="status">{info}</small>}
          {erro && <small role="alert" className="cx-erro">{erro}</small>}
        </form>
      )}
    </span>
  );
}
