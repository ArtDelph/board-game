import { useRef, useState } from 'react';
import { Aparencia } from '../Aparencia';
import { Avatar, type Eu } from '../Conta';
import { conta, oculto, setOculto } from '../presenca';
import { AVATARES, avatarParaFoto } from './avatares';

/** Reduz a foto para um quadrado 128px JPEG (data URL ~10KB). */
function reduzir(f: File): Promise<string> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const l = Math.min(img.width, img.height);
      c.getContext('2d')!.drawImage(img, (img.width - l) / 2, (img.height - l) / 2, l, l, 0, 0, 128, 128);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Não consegui abrir essa imagem.')); };
    img.src = url;
  });
}

/** Foto, nome, e-mail, senha e privacidade. */
export function Ajustes({ eu, mudou }: { eu: Eu; mudou: (u: Eu) => void }) {
  const [nome, setNome] = useState(eu.nome);
  const [email, setEmail] = useState(eu.email ?? '');
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [some, setSome] = useState(oculto);
  const [msg, setMsg] = useState('');
  const [erro, setErro] = useState('');
  const arq = useRef<HTMLInputElement>(null);

  async function salvar(corpo: object, ok: string) {
    setMsg(''); setErro('');
    try {
      const u = await conta<Eu>('/conta/perfil', { corpo });
      mudou(u); setNome(u.nome); setEmail(u.email ?? ''); setAtual(''); setNova(''); setMsg(ok);
    } catch (e) { setErro((e as Error).message); }
  }
  async function foto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try { await salvar({ avatar: await reduzir(f) }, 'Foto atualizada.'); } catch (x) { setErro((x as Error).message); }
  }
  return (
    <section className="pf-bloco" aria-labelledby="aj-tit">
      <h2 id="aj-tit">Ajustes da conta</h2>
      <p className="ui-msg" role="status" aria-live="polite">{msg}</p>
      {erro && <p className="ui-msg ui-msg--erro" role="alert">{erro}</p>}
      <div className="pf-ajustes">
        <div className="pf-form">
          <h3>Foto e aparência</h3>
          <Avatar eu={eu} size={96} />
          <input ref={arq} type="file" accept="image/*" hidden onChange={foto} />
          <div className="ui-link">
            <button type="button" className="ui-btn" onClick={() => arq.current?.click()}>Trocar foto</button>
            {eu.avatar && <button type="button" className="ui-btn" onClick={() => salvar({ avatar: '' }, 'Foto removida.')}>Remover foto</button>}
            <Aparencia className="ui-btn" />
          </div>
          <p className="pf-rotulo" id="aj-desenhos">Ou escolha um desenho</p>
          <div className="pf-desenhos" role="group" aria-labelledby="aj-desenhos">
            {AVATARES.map((a) => (
              <button key={a.id} type="button" title={a.nome} aria-label={`Usar o avatar ${a.nome}`}
                onClick={async () => { try { await salvar({ avatar: await avatarParaFoto(a.src) }, 'Avatar atualizado.'); } catch (x) { setErro((x as Error).message); } }}>
                <img src={a.src} alt="" />
              </button>
            ))}
          </div>
          <label className="pf-chave"><input type="checkbox" checked={!some} onChange={(e) => { setSome(!e.target.checked); setOculto(!e.target.checked); }} /><span>Mostrar aos amigos quando estou online<small>Vale para este aparelho.</small></span></label>
        </div>
        <form className="pf-form" onSubmit={(e) => { e.preventDefault(); void salvar({ nome }, 'Nome trocado.'); }}>
          <h3>Nome de jogador</h3>
          <label className="ui-campo">Nome<input value={nome} minLength={2} maxLength={20} required autoComplete="nickname" onChange={(e) => setNome(e.target.value)} /></label>
          <button type="submit" className="ui-btn" disabled={nome.trim() === eu.nome || nome.trim().length < 2}>Salvar nome</button>
        </form>
        <form className="pf-form" onSubmit={(e) => { e.preventDefault(); void salvar({ email }, 'E-mail salvo.'); }}>
          <h3>E-mail</h3>
          <label className="ui-campo">Serve para recuperar a senha<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
          <button type="submit" className="ui-btn" disabled={email.trim() === (eu.email ?? '')}>Salvar e-mail</button>
        </form>
        <form className="pf-form" onSubmit={(e) => { e.preventDefault(); void salvar({ senhaAtual: atual, senhaNova: nova }, 'Senha trocada.'); }}>
          <h3>Senha</h3>
          <label className="ui-campo">Senha atual<input type="password" autoComplete="current-password" value={atual} onChange={(e) => setAtual(e.target.value)} /></label>
          <label className="ui-campo">Senha nova (4 letras ou mais)<input type="password" autoComplete="new-password" value={nova} onChange={(e) => setNova(e.target.value)} /></label>
          <button type="submit" className="ui-btn" disabled={!atual || nova.length < 4}>Trocar senha</button>
        </form>
      </div>
    </section>
  );
}
