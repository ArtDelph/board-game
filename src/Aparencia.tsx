import { useRef } from 'react';
import { playSom, setSom, useSom } from './games/coup/som';
import { VERSOS_DESENHADOS } from './perfil/versos';
import { CORES, PANOS, TEXTOS, VERSOS, mudarPrefs, usePrefs } from './prefs';

const versos = import.meta.glob('../assets/baralho/back*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const urlVerso = (c: string) => versos[`../assets/baralho/${c === 'blue' ? 'back' : `back-${c}`}.png`];

/** Botao + janela de personalizacao (cor, leitura e movimento, sons, pano da mesa, verso das cartas). */
export function Aparencia({ className = 'hp-btn' }: { className?: string }) {
  const p = usePrefs();
  const som = useSom();
  const dlg = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={className} onClick={() => dlg.current?.showModal()}>Personalizar</button>
      <dialog ref={dlg} className="pp-dlg ap-dlg" aria-labelledby="ap-tit">
        <h2 id="ap-tit">Do seu jeito</h2>
        <p>Fica salvo neste aparelho.</p>
        <fieldset>
          <legend>Sua cor (os outros veem na mesa; vale para as próximas salas)</legend>
          <div className="ap-linha">
            <button type="button" className="ap-op" aria-pressed={!p.cor} onClick={() => mudarPrefs({ cor: '' })}>Nenhuma</button>
            {CORES.map(([c, nome]) => <button key={c} type="button" className="ap-cor" style={{ background: c }} title={nome} aria-label={nome} aria-pressed={p.cor === c} onClick={() => mudarPrefs({ cor: c })} />)}
          </div>
        </fieldset>
        <fieldset>
          <legend>Modo noturno</legend>
          <label className="ap-linha ap-marca"><input type="checkbox" checked={p.noite} onChange={(e) => mudarPrefs({ noite: e.target.checked })} /> Escurecer o site (nas mesas, baixa o brilho)</label>
        </fieldset>
        <fieldset>
          <legend>Tamanho do texto (menus e páginas)</legend>
          <div className="ap-linha">
            {TEXTOS.map(([id, nome]) => <button key={id} type="button" className="ap-op" aria-pressed={p.texto === id} onClick={() => mudarPrefs({ texto: id })}>{nome}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend>Movimento</legend>
          <label className="ap-linha ap-marca"><input type="checkbox" checked={p.calma} onChange={(e) => mudarPrefs({ calma: e.target.checked })} /> Reduzir animações</label>
        </fieldset>
        <fieldset>
          <legend>Sons</legend>
          <label className="ap-linha ap-marca"><input type="checkbox" checked={!som.mudo} onChange={(e) => setSom({ mudo: !e.target.checked })} /> Tocar sons</label>
          <label className="ap-linha ap-marca">Volume
            <input type="range" className="ap-volume" min={0} max={1} step={0.05} value={som.volume} disabled={som.mudo} onChange={(e) => setSom({ volume: Number(e.target.value) })} onPointerUp={() => playSom('virar')} onKeyUp={() => playSom('virar')} />
          </label>
        </fieldset>
        <fieldset>
          <legend>Pano da mesa (só na sua tela)</legend>
          <div className="ap-linha">
            {PANOS.map(([id, nome]) => <button key={id} type="button" className="ap-op ap-pano" data-amostra={id} aria-pressed={p.pano === id} onClick={() => mudarPrefs({ pano: id })}>{nome}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend>Verso das cartas (jogos de baralho, só na sua tela)</legend>
          <div className="ap-linha">
            {VERSOS.map((v) => <button key={v} type="button" className="ap-verso" aria-label={`Verso ${v}`} aria-pressed={p.verso === v} onClick={() => mudarPrefs({ verso: v })}><img src={urlVerso(v)} alt="" /></button>)}
            {Object.entries(VERSOS_DESENHADOS).map(([v, d]) => <button key={v} type="button" className="ap-verso" title={d.nome} aria-label={`Verso ${d.nome}`} aria-pressed={p.verso === v} onClick={() => mudarPrefs({ verso: v })}><img src={d.src} alt="" /></button>)}
          </div>
        </fieldset>
        <button type="button" className="ui-btn ui-btn--primario" onClick={() => dlg.current?.close()}>Pronto</button>
      </dialog>
    </>
  );
}
