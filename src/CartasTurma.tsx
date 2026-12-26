import { useEffect, useState } from 'react';
import { tokenConta } from './Conta';
import { API } from './grupoApi';

/** Cartas da turma: temas proprios no Ito (salvos no aparelho) e fotos no Dixit (salvas na conta). */
export type Turma = { temas: boolean; fotos: boolean };
const CHAVE = 'bg:temas-ito';
let fotosAtuais: string[] = [];

const lerTexto = () => { try { return localStorage.getItem(CHAVE) ?? ''; } catch { return ''; } };
/** Uma linha por tema: "tema | o que e 1 | o que e 100". */
const linhas = (t: string) => t.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((p) => p[0])
  .slice(0, 100).map((p) => [p[0], p[1] || 'pouco', p[2] || 'muito'] as [string, string, string]);

export function setupTurma(jogo: string, turma: Turma) {
  if (jogo === 'ito' && turma.temas && linhas(lerTexto()).length) return { temas: linhas(lerTexto()) };
  if (jogo === 'dixit' && turma.fotos && tokenConta() && fotosAtuais.length) return { fotos: fotosAtuais };
  return undefined;
}

/** Recorta no formato de carta e comprime (o servidor aceita ate 90 mil caracteres). */
async function reduzir(f: File) {
  const img = await createImageBitmap(f);
  const [w, h] = [360, 520];
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const k = Math.max(w / img.width, h / img.height);
  c.getContext('2d')!.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k);
  for (let q = 0.82; q > 0.3; q -= 0.12) {
    const url = c.toDataURL('image/jpeg', q);
    if (url.length < 90_000) return url;
  }
  throw new Error('Foto grande demais');
}

function Fotos({ usar, setUsar }: { usar: boolean; setUsar: (v: boolean) => void }) {
  const [ids, setIds] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const auth = () => ({ authorization: `Bearer ${tokenConta()}` });
  const guardar = (l: string[]) => { fotosAtuais = l; setIds(l); };
  useEffect(() => {
    if (!tokenConta()) { fotosAtuais = []; setIds([]); return; }
    let vivo = true;
    fetch(`${API}/fotos`, { headers: auth() }).then((r) => (r.ok ? r.json() : Promise.reject())).then((l) => { if (vivo) guardar(l); }).catch(() => { if (vivo) setMsg('Fotos indisponíveis no servidor.'); });
    return () => { vivo = false; };
  }, []);

  async function enviar(e: React.ChangeEvent<HTMLInputElement>) {
    const arqs = [...(e.target.files ?? [])];
    e.target.value = '';
    let lista = fotosAtuais;
    for (const [i, f] of arqs.entries()) {
      setMsg(`Enviando ${i + 1} de ${arqs.length}…`);
      try {
        const r = await fetch(`${API}/fotos`, { method: 'POST', headers: auth(), body: await reduzir(f) });
        if (!r.ok) throw new Error(await r.text());
        lista = [...lista, (await r.json()).id];
        guardar(lista);
      } catch (x) { setMsg((x as Error).message || 'Não consegui enviar a foto.'); return; }
    }
    setMsg('');
  }

  if (!tokenConta()) return <p className="hp-msg">Entre na sua conta para criar cartas com fotos.</p>;
  return (
    <>
      <div className="tu-lista">
        {ids.map((id) => (
          <div key={id} className="tu-foto">
            <img src={`${API}/foto/${id}`} alt="Carta da turma" loading="lazy" />
            <button type="button" onClick={() => { fetch(`${API}/fotos/apagar?id=${id}`, { method: 'POST', headers: auth() }); guardar(ids.filter((x) => x !== id)); }}>Apagar</button>
          </div>
        ))}
      </div>
      <label className="hp-btn">Adicionar fotos<input type="file" accept="image/*" multiple hidden onChange={enviar} /></label>
      {ids.length > 0 && <label><input type="checkbox" checked={usar} onChange={(e) => setUsar(e.target.checked)} /> Misturar as {ids.length} fotos no baralho desta sala</label>}
      {msg && <p className="hp-msg" role="status">{msg}</p>}
    </>
  );
}

function Temas({ usar, setUsar }: { usar: boolean; setUsar: (v: boolean) => void }) {
  const [texto, setTexto] = useState(lerTexto);
  const n = linhas(texto).length;
  return (
    <>
      <textarea className="tu-area" value={texto} aria-label="Temas da turma, um por linha" placeholder={'Um por linha: tema | o que é 1 | o que é 100\nDesculpas pra faltar no rolê | ninguém cai | infalível'}
        onChange={(e) => { setTexto(e.target.value); try { localStorage.setItem(CHAVE, e.target.value); } catch { /* ok */ } }} />
      {n > 0 && <label><input type="checkbox" checked={usar} onChange={(e) => setUsar(e.target.checked)} /> Usar os {n} temas da turma nesta sala</label>}
    </>
  );
}

export function CartasTurma({ jogo, turma, setTurma }: { jogo: string; turma: Turma; setTurma: (t: Turma) => void }) {
  if (jogo !== 'ito' && jogo !== 'dixit') return null;
  return (
    <fieldset>
      <legend>Cartas da turma</legend>
      {jogo === 'ito'
        ? <Temas usar={turma.temas} setUsar={(temas) => setTurma({ ...turma, temas })} />
        : <Fotos usar={turma.fotos} setUsar={(fotos) => setTurma({ ...turma, fotos })} />}
    </fieldset>
  );
}
