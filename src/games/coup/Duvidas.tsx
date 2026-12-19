import { useEffect, useRef, useState } from 'react';

const FAQ: [string, string][] = [
  ['O que cada personagem faz?', 'Duque: pega 3 moedas (bloqueia Ajuda externa). Assassino: paga 3 moedas e o alvo perde uma influência. Capitão: rouba 2 moedas de alguém (bloqueia roubo). Embaixador: compra 2 cartas da Corte e devolve 2 (bloqueia roubo). Condessa: bloqueia o Assassino.'],
  ['E o Inquisidor (cartas extras)?', 'Quando a sala é criada com a opção "Inquisidor", ele substitui o Embaixador. Trocar: compra 1 carta da Corte, fica com a que quiser e devolve uma. Examinar: o alvo escolhe e entrega uma carta oculta; só você a vê e decide devolver ou forçar o alvo a trocá-la por outra da Corte. Também bloqueia Extorquir.'],
  ['Quais são os personagens promocionais?', 'Ao criar a sala (tema Funbox) dá para trocar o Embaixador por Inquisidor, Bufão ou Benfeitor, e o Duque por Burocrata ou Burguês. Bufão: Desordem (compra 1 carta da Corte e 1 de um adversário, pode trocar uma delas por uma sua e devolve as outras); bloqueia Extorquir e Desordem. Burocrata: Cooperação (pega 3 moedas do Tesouro e dá 1 a um adversário); bloqueia Ajuda Externa. Burguês: Dividendos (pega 4 moedas; outros podem declarar o Burguês e ganham 1 moeda cada). Benfeitor: Redistribuição (3 moedas do mais rico para o mais pobre; empate: o jogador da vez decide); bloqueia Redistribuição. Quem substitui uma carta herda os efeitos dela, mas o personagem original sai do jogo.'],
  ['O que é A Reforma?', 'Variante com religiões. Cada jogador é Católico ou Protestante (alternados pela ordem de turno). Quem é da mesma religião não pode receber Golpe, Assassinar nem Extorquir seu, nem bloquear sua Ajuda Externa, a menos que todos os vivos sejam da mesma religião. Conversão (ação geral): pague 1 para mudar a própria religião ou 2 para mudar a de outro; as moedas vão para o Asilo. Corrupção: alegue NÃO ter o Duque e pegue todas as moedas do Asilo. Quem contestar acusa você de ter o Duque: se você tinha, devolve as moedas e perde uma influência; se não tinha, o contestador perde uma influência e suas cartas são embaralhadas na Corte.'],
  ['O que é A Inquisição?', 'Variante que usa o Inquisidor (no lugar do Embaixador) e o Duque original. Há um marcador que começa no lado do Inquisidor. Subverter (ação geral): pague 1 moeda ao Tesouro e vire o marcador. Com o marcador no Inquisidor, quando alguém usa Taxar, outro jogador pode alegar o Inquisidor: o Duque paga 1 moeda a ele e recebe só 2 do Tesouro (pode ser contestado). Nesta mesa vale o primeiro a alegar.'],
  ['O que é Desordem Ineficaz?', 'Opção do Bufão: quando a Desordem é bloqueada com sucesso, o jogador que a fez não realiza ação alguma (nem compra nem troca carta).'],
  ['Posso mentir sobre ter a carta?', 'Sim, é o coração do jogo. Qualquer outro jogador pode contestar; quem perde a contestação perde uma influência.'],
  ['Contestei e o outro tinha a carta. E agora?', 'Quem contestou perde uma influência. O jogador que mostrou a carta a devolve à Corte e compra outra.'],
  ['Contestei o Assassino e falhei. O alvo ainda pode bloquear?', 'Sim. Se a contestação da ação falha, o alvo ainda tem a janela de bloqueio (por exemplo, com a Condessa).'],
  ['Quem responde primeiro quando vários querem contestar ou bloquear?', 'Vale quem clicar primeiro: a ordem de chegada no servidor decide.'],
  ['Tenho só uma carta oculta e preciso perder influência.', 'Ela é revelada automaticamente, sem escolha.'],
  ['Posso extorquir alguém com 0 moedas?', 'Pode. Você rouba 0 moedas e a ação conta como feita.'],
  ['Quando o Golpe é obrigatório?', 'Se você começa o turno com 10 ou mais moedas, deve dar Golpe (7 moedas, não pode ser bloqueado nem contestado).'],
  ['E as moedas acabam?', 'O tesouro não tem limite no jogo; não é preciso se preocupar com isso.'],
  ['Quem começa?', 'O assento 1. Na partida de 2 jogadores, o primeiro jogador começa com apenas 1 moeda.'],
];

/** Botão "Dúvidas" + janela com perguntas frequentes sobre como o Coup é resolvido nesta mesa. */
export function Duvidas() {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);
  return (
    <>
      <button type="button" className="coup-duvidas" onClick={() => setAberto(true)} aria-haspopup="dialog">Dúvidas</button>
      <dialog ref={ref} onClose={() => setAberto(false)} onClick={(e) => e.target === ref.current && setAberto(false)} aria-label="Dúvidas de Coup"
        style={{ maxWidth: 560, width: '92vw', maxHeight: '85vh', border: '3px solid #1b2250', borderRadius: 16, background: '#f7f0df', color: '#1b2250', padding: 24 }}>
        <h2 style={{ marginTop: 0 }}>Dúvidas de Coup</h2>
        <div style={{ display: 'grid', gap: 8 }}>
          {FAQ.map(([p, r]) => (
            <details key={p}><summary style={{ cursor: 'pointer', fontWeight: 700 }}>{p}</summary><p style={{ margin: '6px 0 0' }}>{r}</p></details>
          ))}
        </div>
        <p style={{ fontSize: 13, opacity: 0.75 }}>Alguns casos o manual não define; aqui está como esta mesa resolve.</p>
        <button type="button" className="hp-btn hp-btn--azul" autoFocus onClick={() => setAberto(false)}>Fechar</button>
      </dialog>
    </>
  );
}
