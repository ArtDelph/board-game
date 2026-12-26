import { motion, MotionConfig } from 'motion/react';
import { apurar, type Carta, type NaMesa } from '../games/novecaudas/game';
import { Resumo, usePasso } from './ExplicaResumo';
import {
  CLAES, CartaDaVaza, Emblema, IconeFicha, SeloCla, Trilha,
} from './games/novecaudas/Pecas';
import './games/novecaudas/novecaudas.css';

const AZUL_QUATRO: Carta = { id: 0, tipo: 'num', cor: 0, valor: 4 };
const LARANJA_DOIS: Carta = { id: 1, tipo: 'num', cor: 1, valor: 2 };
const AZUL_UM: Carta = { id: 2, tipo: 'num', cor: 0, valor: 1 };
const KATANA: Carta = { id: 3, tipo: 'katana', cor: null, valor: 0 };

const JOGADAS = [AZUL_QUATRO, LARANJA_DOIS, AZUL_UM, KATANA];

const CENAS = [
  { qtd: 1, avanco: 0, texto: 'Num duelo, cada pessoa joga duas cartas, alternando. A primeira joga um 4 para o Azul.' },
  { qtd: 2, avanco: 0, texto: 'A segunda joga um 2 para o Laranja. Os números contam para a cor da carta, mesmo quando alguém do outro clã os joga.' },
  { qtd: 3, avanco: 0, texto: 'A primeira joga mais um número azul. O total fica 5 a 2 para o Azul.' },
  { qtd: 4, avanco: 5, texto: 'A Katana destrói o 2 laranja, jogado pela outra pessoa. A vaza fecha em 5 a 0 e a raposa azul anda cinco casas.' },
  { qtd: 4, avanco: 5, texto: 'Como o Azul avançou pelo menos quatro casas, o Laranja pode escolher uma ficha livre se ainda não tiver uma.' },
];

export function NoveCaudasAnimado() {
  const k = usePasso(CENAS.length, 5300);
  const cena = CENAS[k];
  const mesa: NaMesa[] = JOGADAS.slice(0, cena.qtd).map((carta, i) => ({
    p: String(i % 2),
    carta,
    ficha: null,
    lado: null,
    oculta: false,
    destruida: cena.qtd === 4 && i === 1,
  }));
  const { totais } = apurar(mesa);

  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={cena.texto} cartoes={[
        [
          <><Emblema cla={0} grande /><Emblema cla={1} grande /></>,
          'Jogar para os clãs',
          'Na sua vez, jogue um número de qualquer clã ou uma carta especial.',
        ],
        [
          <svg className="nc-icone-grande" viewBox="0 0 36 36" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 30h8v-7h8v-7h8V7m-5 5 5-5 5 5" />
            <circle cx="7" cy="24" r="2" fill="#f2b632" />
          </svg>,
          'Avançar na trilha',
          'A cor com maior total anda a diferença. Chegue à casa 13 e vença duas rodadas.',
        ],
        [
          <IconeFicha ficha="mais3" grande />,
          'Guardar uma ficha',
          'Se o rival andar 4 casas ou mais, seu clã pode receber uma ficha para usar com uma carta.',
        ],
      ]}>
        <div className="nc-demo">
          <div className="nc-demo-cartas">
            {mesa.map((m, i) => (
              <motion.div key={i} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.22 }}>
                <CartaDaVaza carta={m.carta} destruida={m.destruida} />
              </motion.div>
            ))}
          </div>
          <div className="nc-totais">
            {CLAES.map((cla) => (
              <div key={cla} className="nc-total" data-cla={cla}>
                <SeloCla cla={cla} /><strong>{totais[cla]}</strong>
              </div>
            ))}
          </div>
          <Trilha posicoes={[cena.avanco, 0]} />
        </div>
      </Resumo>
    </MotionConfig>
  );
}
