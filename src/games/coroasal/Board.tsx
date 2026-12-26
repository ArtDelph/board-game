import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { bloqueio, type CoroaSalState, type Atributo } from '../../../games/coroasal/game';
import { SECOES, ITENS } from '../../../games/coroasal/historia';
import { arte } from '../../../assets/coroasal';
import { Mesa, useSomAoMudar } from '../festa/Mesa';
import './coroasal.css';

const POCOES: [Atributo, string, string][] = [['hab', 'Poção de Habilidade', 'Restaura a Habilidade'], ['ene', 'Poção de Energia', 'Restaura a Energia'], ['sorte', 'Poção de Sorte', 'Restaura a Sorte']];

const Gravura = ({ nome }: { nome: string }) => (arte(nome) ? <img className="cs-arte" src={arte(nome)} alt="" /> : null);

export function CoroaSalBoard({ G, moves, playerID: eu }: BoardProps<CoroaSalState>) {
  const h = G.heroi;
  const s = SECOES[G.secao];
  const c = G.combate;
  const inimigo = c ? s.combate!.inimigos[c.indice] : null;
  const jogo = eu != null && !G.resultado;
  useSomAoMudar(`${G.secao}-${c?.rodada ?? 0}-${G.resultado}`, G.resultado === 'vitoria' ? 'skVitoria' : 'virar');
  const status = G.resultado === 'vitoria' ? 'Vitória! A maré desceu.' : G.resultado ? 'Fim da aventura.' : !h ? 'Crie o seu herói' : c ? `Combate: ${inimigo!.nome}` : `Parágrafo ${G.secao}`;

  return <Mesa titulo="Aventuras Fantásticas" status={status} extra="A Coroa de Sal">
    <div className="cs-mesa">
      {!h ? <section className="cs-pagina">
        <Gravura nome="capa" />
        <p>O mar não desce há sete noites. Escolha uma poção e role os dados da sua ficha.</p>
        <div className="cs-opcoes">{POCOES.map(([k, nome, d]) => <button type="button" key={k} disabled={eu == null} onClick={() => moves.criar(k)}><strong>{nome}</strong><small>{d}, 2 doses</small></button>)}</div>
      </section> : <>
        <section className="cs-ficha" data-assento="0" aria-label="Sua ficha">
          <dl>
            <div><dt>Habilidade</dt><dd>{h.hab}<small>/{h.habMax}</small></dd></div>
            <div><dt>Energia</dt><dd>{Math.max(0, h.ene)}<small>/{h.eneMax}</small></dd></div>
            <div><dt>Sorte</dt><dd>{h.sorte}<small>/{h.sorteMax}</small></dd></div>
            <div><dt>Moedas</dt><dd>{h.ouro}</dd></div>
            <div><dt>Comida</dt><dd>{h.prov}</dd></div>
          </dl>
          <p>{h.itens.length ? h.itens.map((i) => ITENS[i]).join(' · ') : 'Mochila sem itens especiais'}</p>
          <div className="cs-usar">
            <button type="button" disabled={!jogo || !!c || h.prov <= 0 || h.ene >= h.eneMax} onClick={() => moves.comer()} title="Recupera 4 de Energia; fora de combate">Comer (+4)</button>
            <button type="button" disabled={!jogo || !h.pocao || h.ene <= 0} onClick={() => moves.beber()} title="Duas doses por aventura">{h.pocao ? `${POCOES.find((p) => p[0] === h.pocao)![1]} (${h.doses})` : 'Poção acabou'}</button>
          </div>
        </section>
        <motion.section key={G.secao} className="cs-pagina" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Gravura nome={G.resultado === 'derrota' ? 'derrota' : s.arte} />
          <p>{s.texto}</p>
          {G.resultado === 'derrota' && !s.fim && <p><strong>Você caiu pelo caminho. O mar continua subindo.</strong></p>}
          {c && inimigo && jogo && <div className="cs-combate">
            <p><strong>{inimigo.nome}</strong> · Habilidade {inimigo.hab} · Energia {c.ene}/{inimigo.ene}</p>
            <div className="cs-opcoes">
              <button type="button" disabled={h.ene <= 0} onClick={() => moves.atacar()}><strong>Atacar</strong><small>2 dados + Habilidade de cada lado</small></button>
              <button type="button" disabled={!c.golpe || h.sorte <= 0} onClick={() => moves.sorteCombate()}><strong>Usar a sorte</strong><small>{c.golpe === 'deu' ? 'Tentar ferir mais' : c.golpe === 'levou' ? 'Tentar aliviar o ferimento' : 'Depois de um golpe'}</small></button>
              {s.combate!.foge != null && <button type="button" disabled={h.ene <= 0} onClick={() => moves.fugir()}><strong>Fugir</strong><small>Perde 2 de Energia</small></button>}
              {h.ene <= 0 && <button type="button" onClick={() => moves.render()}><strong>Aceitar o fim</strong><small>Golpe fatal: só a sorte salva</small></button>}
            </div>
          </div>}
          {s.teste && jogo && <div className="cs-opcoes"><button type="button" onClick={() => moves.testar()}><strong>Testar {s.teste.tipo === 'sorte' ? 'a Sorte' : 'a Habilidade'}</strong><small>Role 2 dados: igual ou menor passa</small></button></div>}
          {s.opcoes && jogo && <div className="cs-opcoes">{s.opcoes.map((o, i) => { const motivo = bloqueio(h, o); return <button type="button" key={i} disabled={!!motivo} onClick={() => moves.escolher(i)}><strong>{o.texto}</strong><small>{motivo ?? `vá para ${o.para}`}</small></button>; })}</div>}
        </motion.section>
      </>}
      {G.log.length > 0 && <ol className="cs-log" aria-label="Acontecimentos" aria-live="polite">{G.log.map((t, i) => <li key={`${i}-${t}`}>{t}</li>)}</ol>}
    </div>
  </Mesa>;
}
