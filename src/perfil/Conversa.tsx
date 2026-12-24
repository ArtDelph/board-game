import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { conta, sinalizar } from '../presenca';

type Msg = { id: number; de: number; txt: string; em: number };
const juntar = (a: Msg[], b: Msg[]) => [...new Map([...a, ...b].map((m) => [m.id, m])).values()].sort((x, y) => x.id - y.id);
const dia = (t: number) => {
  const d = new Date(t), hoje = new Date(), ontem = new Date(Date.now() - 86_400_000);
  return d.toDateString() === hoje.toDateString() ? 'Hoje' : d.toDateString() === ontem.toDateString() ? 'Ontem' : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
};

/** Conversa com um amigo. Busca as novas a cada 4 s enquanto a aba esta visivel. */
export function Conversa({ amigo }: { amigo: { id: number; nome: string } }) {
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [txt, setTxt] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const caixa = useRef<HTMLOListElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const ultima = useRef(0);
  const noFim = useRef(true);
  ultima.current = msgs?.at(-1)?.id ?? 0;

  useEffect(() => {
    let vivo = true;
    const ler = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const l = await conta<Msg[]>(`/chat/${amigo.id}?desde=${ultima.current}`);
        if (!vivo) return;
        setErro('');
        setMsgs((a) => (a && !l.length ? a : juntar(a ?? [], l)));
        if (l.some((m) => m.de === amigo.id)) void sinalizar();
      } catch (e) { if (vivo) setErro((e as Error).message); }
    };
    void ler();
    const t = setInterval(ler, 4000);
    document.addEventListener('visibilitychange', ler);
    return () => { vivo = false; clearInterval(t); document.removeEventListener('visibilitychange', ler); };
  }, [amigo.id]);
  // Mensagem nova so puxa a rolagem de quem ja estava no fim.
  useLayoutEffect(() => { const c = caixa.current; if (c && noFim.current) c.scrollTop = c.scrollHeight; }, [msgs]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const t = txt.trim();
    if (!t || busy) return;
    setBusy(true); setErro('');
    try {
      const m = await conta<Msg>(`/chat/${amigo.id}`, { corpo: { txt: t } });
      noFim.current = true;
      setMsgs((a) => juntar(a ?? [], [m]));
      setTxt('');
    } catch (x) { setErro((x as Error).message); }
    setBusy(false);
    campo.current?.focus();
  }

  return (
    <div className="pf-conversa">
      <ol ref={caixa} className="pf-msgs" role="log" aria-label={`Conversa com ${amigo.nome}`} tabIndex={0}
        onScroll={(e) => { const c = e.currentTarget; noFim.current = c.scrollHeight - c.scrollTop - c.clientHeight < 40; }}>
        {msgs === null && !erro && <li className="pf-aviso">Abrindo a conversa…</li>}
        {msgs?.length === 0 && <li className="pf-aviso">Nenhuma mensagem ainda. Chame {amigo.nome} para uma partida.</li>}
        {msgs?.map((m, i) => (
          <Fragment key={m.id}>
            {(i === 0 || dia(msgs[i - 1].em) !== dia(m.em)) && <li className="pf-dia">{dia(m.em)}</li>}
            <li className="pf-msg" data-minha={m.de !== amigo.id || undefined}>
              <p>{m.txt}</p><time dateTime={new Date(m.em).toISOString()}>{new Date(m.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</time>
            </li>
          </Fragment>
        ))}
      </ol>
      {erro && <p className="ui-msg ui-msg--erro" role="alert">{erro}</p>}
      <form className="pf-escrever" onSubmit={enviar}>
        <input ref={campo} value={txt} maxLength={500} aria-label={`Mensagem para ${amigo.nome}`} placeholder="Escreva uma mensagem" autoComplete="off" enterKeyHint="send" onChange={(e) => setTxt(e.target.value)} />
        <button type="submit" className="ui-btn ui-btn--primario" disabled={!txt.trim() || busy}>{busy ? 'Enviando…' : 'Enviar'}</button>
      </form>
    </div>
  );
}
