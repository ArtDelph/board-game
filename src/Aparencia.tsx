import { useRef, useState } from 'react';
import { TIMBRES, playSom, setSom, useSom } from './games/coup/som';
import { festejar } from './perfil/Comemoracao';
import { VERSOS_DESENHADOS } from './perfil/versos';
import { CAPAS_TAM, CORES, FESTAS, FICHAS, MOLDURAS, ORDENS, PALETAS, PANOS, SELOS, TEXTOS, VERSOS, mudarPrefs, usePrefs, type Prefs } from './prefs';

const versos = import.meta.glob('../assets/baralho/back*.webp', { eager: true, query: '?url&no-inline', import: 'default' }) as Record<string, string>;
const urlVerso = (c: string) => versos[`../assets/baralho/${c === 'blue' ? 'back' : `back-${c}`}.webp`];
const ABAS = ['Site', 'Mesa', 'Você', 'Som e festa', 'Jogos'];

/** Botao + janela de personalizacao, em abas. Tudo vale so neste aparelho (cor, moldura e selo os outros veem). */
export function Aparencia({ className = 'hp-btn' }: { className?: string }) {
  const p = usePrefs();
  const som = useSom();
  const dlg = useRef<HTMLDialogElement>(null);
  const [aba, setAba] = useState(ABAS[0]);
  const opcoes = (chave: keyof Prefs, lista: [string, string][]) => (
    <div className="ap-linha">
      {lista.map(([id, nome]) => <button key={id} type="button" className="ap-op" aria-pressed={p[chave] === id} onClick={() => mudarPrefs({ [chave]: id })}>{nome}</button>)}
    </div>
  );
  return (
    <>
      <button type="button" className={className} onClick={() => dlg.current?.showModal()}>Personalizar</button>
      <dialog ref={dlg} className="pp-dlg ap-dlg" aria-labelledby="ap-tit">
        <h2 id="ap-tit">Do seu jeito</h2>
        <p>Fica salvo neste aparelho.</p>
        <div className="ap-abas" role="group" aria-label="Partes da personalização">
          {ABAS.map((a) => <button key={a} type="button" className="ap-op" aria-pressed={aba === a} onClick={() => setAba(a)}>{a}</button>)}
        </div>
        {aba === 'Site' && <>
          <fieldset>
            <legend>Cores do site (menus e páginas)</legend>
            <div className="ap-linha">
              {PALETAS.map(([id, nome, fundo, tinta]) => <button key={id} type="button" className="ap-op" aria-pressed={p.paleta === id} onClick={() => mudarPrefs({ paleta: id })}><span className="ap-amostra" style={{ background: `linear-gradient(90deg,${fundo} 50%,${tinta} 50%)` }} />{nome}</button>)}
            </div>
          </fieldset>
          <fieldset>
            <legend>Modo noturno</legend>
            <label className="ap-linha ap-marca"><input type="checkbox" checked={p.noite} onChange={(e) => mudarPrefs({ noite: e.target.checked })} /> Escurecer o site (nas mesas, baixa o brilho)</label>
          </fieldset>
          <fieldset><legend>Tamanho do texto (menus e páginas)</legend>{opcoes('texto', TEXTOS)}</fieldset>
          <fieldset>
            <legend>Movimento</legend>
            <label className="ap-linha ap-marca"><input type="checkbox" checked={p.calma} onChange={(e) => mudarPrefs({ calma: e.target.checked })} /> Reduzir animações</label>
          </fieldset>
        </>}
        {aba === 'Mesa' && <>
          <fieldset>
            <legend>Pano da mesa (só na sua tela)</legend>
            <div className="ap-linha">
              {PANOS.map(([id, nome]) => <button key={id} type="button" className="ap-op ap-pano" data-amostra={id} aria-pressed={p.pano === id} onClick={() => mudarPrefs({ pano: id })}>{nome}</button>)}
            </div>
          </fieldset>
          <fieldset>
            <legend>Formato das peças (damas e Fileira de quatro)</legend>
            <div className="ap-linha">
              {FICHAS.map(([id, nome]) => <button key={id} type="button" className="ap-op" aria-pressed={p.ficha === id} onClick={() => mudarPrefs({ ficha: id })}><span className="ap-ficha" data-forma={id} />{nome}</button>)}
            </div>
          </fieldset>
          <fieldset>
            <legend>Verso das cartas (jogos de baralho)</legend>
            <div className="ap-linha">
              {Object.entries(VERSOS_DESENHADOS).map(([v, d]) => <button key={v} type="button" className="ap-verso" title={d.nome} aria-label={`Verso ${d.nome}`} aria-pressed={p.verso === v} onClick={() => mudarPrefs({ verso: v })}><img src={d.src} alt="" /></button>)}
              {VERSOS.map((v) => <button key={v} type="button" className="ap-verso" aria-label={`Verso ${v}`} aria-pressed={p.verso === v} onClick={() => mudarPrefs({ verso: v })}><img src={urlVerso(v)} alt="" /></button>)}
            </div>
          </fieldset>
        </>}
        {aba === 'Você' && <>
          <p>Os outros veem na mesa. Vale para as próximas salas em que você entrar.</p>
          <fieldset>
            <legend>Sua cor</legend>
            <div className="ap-linha">
              <button type="button" className="ap-op" aria-pressed={!p.cor} onClick={() => mudarPrefs({ cor: '' })}>Nenhuma</button>
              {CORES.map(([c, nome]) => <button key={c} type="button" className="ap-cor" style={{ background: c }} title={nome} aria-label={nome} aria-pressed={p.cor === c} onClick={() => mudarPrefs({ cor: c })} />)}
            </div>
          </fieldset>
          <fieldset><legend>Moldura do seu lugar</legend>{opcoes('moldura', MOLDURAS)}</fieldset>
          <fieldset>
            <legend>Selo ao lado do nome</legend>
            <div className="ap-linha">
              {SELOS.map(([id, nome, cod]) => <button key={id} type="button" className="ap-op" aria-pressed={p.selo === id} onClick={() => mudarPrefs({ selo: id })}>{cod && <span aria-hidden="true">{String.fromCharCode(parseInt(cod, 16), 0xfe0e)} </span>}{nome}</button>)}
            </div>
          </fieldset>
        </>}
        {aba === 'Som e festa' && <>
          <fieldset>
            <legend>Sons</legend>
            <label className="ap-linha ap-marca"><input type="checkbox" checked={!som.mudo} onChange={(e) => setSom({ mudo: !e.target.checked })} /> Tocar sons</label>
            <label className="ap-linha ap-marca">Volume
              <input type="range" className="ap-volume" min={0} max={1} step={0.05} value={som.volume} disabled={som.mudo} onChange={(e) => setSom({ volume: Number(e.target.value) })} onPointerUp={() => playSom('virar')} onKeyUp={() => playSom('virar')} />
            </label>
          </fieldset>
          <fieldset>
            <legend>Timbre dos sons</legend>
            <div className="ap-linha">
              {TIMBRES.map(([id, nome]) => <button key={id} type="button" className="ap-op" aria-pressed={(som.timbre ?? '') === id} disabled={som.mudo} onClick={() => { setSom({ timbre: id }); playSom('moeda'); }}>{nome}</button>)}
            </div>
          </fieldset>
          <fieldset>
            <legend>Comemoração quando você vence</legend>
            <div className="ap-linha">
              {FESTAS.map(([id, nome]) => <button key={id} type="button" className="ap-op" aria-pressed={p.festa === id} onClick={() => { mudarPrefs({ festa: id }); festejar(dlg.current ?? undefined); }}>{nome}</button>)}
            </div>
            {p.calma && <p>Com “Reduzir animações” ligado, a comemoração não aparece.</p>}
          </fieldset>
        </>}
        {aba === 'Jogos' && <>
          <p>Como a lista de jogos aparece na tela inicial. Favoritos (a estrela) continuam na frente.</p>
          <fieldset><legend>Tamanho dos cartazes</legend>{opcoes('capas', CAPAS_TAM)}</fieldset>
          <fieldset>
            <legend>Ordem</legend>
            <select value={p.ordem} aria-label="Ordem dos jogos" onChange={(e) => mudarPrefs({ ordem: e.target.value })}>{ORDENS.map(([v, nome]) => <option key={v} value={v}>{nome}</option>)}</select>
          </fieldset>
          <fieldset><legend>Divisão</legend>{opcoes('lista', [['', 'Separados por tipo'], ['unica', 'Uma lista só']])}</fieldset>
        </>}
        <button type="button" className="ui-btn ui-btn--primario" onClick={() => dlg.current?.close()}>Pronto</button>
      </dialog>
    </>
  );
}
