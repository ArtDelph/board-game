/** Trilhas de aproximação, da casa inicial ao aeroporto. Cada casa: "aviões[+dados de tráfego][@eixoMin:eixoMax]" (eixo negativo = lado do piloto). */
export interface Casa { avioes: number; trafego: number; eixo?: [number, number] }
export type Modulo = 'querosene' | 'vazamento' | 'vento' | 'ventoContra' | 'gelo' | 'estagiario' | 'tempo' | 'semMotor';
export interface Cenario { id: string; nome: string; cor: string; origem: 'manual' | 'promo' | 'nosso'; modulos: Modulo[]; casas: Casa[]; rodadaInicial: number; habilidades: number }

const casa = (t: string): Casa => {
  const [, a, d, min, max] = t.match(/^(\d)(?:\+(\d))?(?:@(-?\d):(-?\d))?$/)!;
  return { avioes: +a, trafego: +(d ?? 0), eixo: min === undefined ? undefined : [+min, +max] };
};
const c = (id: string, nome: string, cor: string, origem: Cenario['origem'], modulos: Modulo[], trilha: string, habilidades = 0, rodadaInicial = 1): Cenario =>
  ({ id, nome, cor, origem, modulos, casas: trilha.split(' ').map(casa), habilidades, rodadaInicial });

export const CENARIOS: Cenario[] = [
  c('yul', 'YUL Montreal', 'verde', 'manual', [], '0 0 1 2 1 3 2'),

  // Print-and-play oficial da Scorpion Masqué (ST_Print&Play_EN.pdf).
  c('blq', 'BLQ Bolonha', 'verde', 'promo', ['vazamento'], '1+3 1@-1:0 1+1 1@0:1 2 2'),
  c('blq-v', 'BLQ Bolonha', 'vermelho', 'promo', ['querosene'], '1+3 1@0:0 2 1@0:0 1 2', 1),
  c('bud', 'BUD Budapeste', 'amarelo', 'promo', ['vento'], '0+3 1 1@0:1 2+1 1@-2:-1 2'),
  c('bud-v', 'BUD Budapeste', 'vermelho', 'promo', ['vento'], '1+4 1 1+1@0:1 1+1@1:2 1@-2:-1 1', 2, 2),
  c('nzir-v', 'NZIR Pista de Gelo', 'vermelho', 'promo', ['ventoContra', 'gelo'], '0+3 0@-2:-1 0 1 1@0:1 1 0 0', 1),
  c('nzir-p', 'NZIR Pista de Gelo', 'preto', 'promo', ['ventoContra', 'gelo', 'querosene', 'estagiario'], '0+2 1 0@-1:0 0 0@1:2 0 0@-1:0 0'),
  c('ter', 'TER Lajes (sem motores)', 'amarelo', 'promo', ['semMotor', 'gelo'], '0+3@-2:-1 0@0:2 0@-2:-1 0@1:2 1@-2:-1 1@1:2 1', 2),
  c('ter-p', 'TER Lajes (sem motores)', 'preto', 'promo', ['semMotor', 'gelo'], '0+3@-2:-1 0@1:2 0@-2:-1 1@1:2 1@-2:-1 1@1:2 1', 1),
  c('cdg', 'CDG Paris', 'amarelo', 'promo', ['vento', 'estagiario'], '0+3 1 0 0+1 2+1 2+1 1 2'),
  c('cdg-v', 'CDG Paris', 'vermelho', 'promo', ['querosene', 'vento', 'estagiario'], '1+2 0 0 0+1@-2:-1 1 1+1@1:2 2 1'),
  c('dus', 'DUS Düsseldorf', 'amarelo', 'promo', ['vazamento'], '0+3 1 1 2@-1:1 1 2+2@-1:1 1 1', 2),
  c('dus-p', 'DUS Düsseldorf', 'preto', 'promo', ['tempo', 'vazamento'], '1+2 0@0:0 0+1 1+2@-2:-1 2 1+1@1:2 3 2', 1),
  c('lga', 'LGA LaGuardia', 'amarelo', 'promo', ['gelo'], '0+1 0@0:2 0+1 1@-2:0 2+1 1 1', 2),
  c('lga-p', 'LGA LaGuardia', 'preto', 'promo', ['querosene', 'gelo'], '0@0:2 0 0+1@1:2 0 1+1@-2:-1 1 0', 1),

  // Nossos: aeroportos e módulos do Flight Log, com trilhas criadas para este site.
  c('lhr', 'LHR Londres', 'verde', 'nosso', [], '0 1 1 2 1 2 2'),
  c('hnd', 'HND Tóquio', 'verde', 'nosso', [], '0 0@-1:0 1@-2:0 1 2 1 1'),
  c('osl', 'OSL Oslo', 'verde', 'nosso', ['querosene'], '0 1 1 1 2 1 2'),
  c('atl', 'ATL Atlanta', 'verde', 'nosso', ['estagiario'], '0+2 1 1 1+1 1 2 1'),
  c('prg', 'PRG Praga', 'verde', 'nosso', ['querosene'], '0 1 2 1 1@-1:1 2 2', 2),
  c('lhr-a', 'LHR Londres', 'amarelo', 'nosso', ['estagiario'], '0+2 1 1+1 2 1+1 2 2'),
  c('tgu-a', 'TGU Tegucigalpa', 'amarelo', 'nosso', ['querosene'], '0 0@0:2 1@1:2 1 1@0:1 1 1', 2),
  c('gig-a', 'GIG Rio de Janeiro', 'amarelo', 'nosso', ['vento'], '0 0 1@-2:0 1@-2:-1 2 1 1 1', 1),
  c('kef-a', 'KEF Keflavík', 'amarelo', 'nosso', ['gelo'], '0 1 1@-1:1 1 2 1 2', 1),
  c('prg-a', 'PRG Praga', 'amarelo', 'nosso', ['vazamento'], '0 1 2@-1:1 1 2 1 2', 2),
  c('kul-a', 'KUL Kuala Lumpur', 'amarelo', 'nosso', ['querosene'], '0+2 1 1@-1:1 2+1 1@-1:1 2 1', 1),
  c('atl-a', 'ATL Atlanta', 'amarelo', 'nosso', ['vazamento'], '1+3 1 2+1 2 1+1 2 2', 1),
  c('pbh-v', 'PBH Paro', 'vermelho', 'nosso', ['querosene', 'tempo'], '0 0@-2:0 1@0:2 1@-2:0 1@0:2 1 2', 2),
  c('hnd-v', 'HND Tóquio', 'vermelho', 'nosso', ['estagiario'], '0+2 0@-2:-1 1+1@-2:0 2 2+1 2 2', 1),
  c('gig-v', 'GIG Rio de Janeiro', 'vermelho', 'nosso', ['vento', 'vazamento'], '0+1 0 1@1:2 2@0:2 1 2+1 1 1', 2),
  c('osl-v', 'OSL Oslo', 'vermelho', 'nosso', ['vazamento', 'gelo'], '0 1 1+1 2 1@-1:1 2 2', 2),
  c('tgu-v', 'TGU Tegucigalpa', 'vermelho', 'nosso', ['querosene', 'vento'], '0 0@0:2 1@1:2 1@1:2 2@0:1 1 1', 2),
  c('kef-p', 'KEF Keflavík', 'preto', 'nosso', ['vento', 'gelo'], '0+1 1 1@-1:1 2+1 1@-2:0 2 1 2', 2),
  c('kul-p', 'KUL Kuala Lumpur', 'preto', 'nosso', ['querosene', 'tempo'], '0+2 1@-1:1 2+1 2@-2:0 1+1@0:2 2 2', 2),
  c('pbh-p', 'PBH Paro', 'preto', 'nosso', ['querosene', 'tempo'], '0+2 0@-2:-1 1@1:2 2+1@-2:-1 1@1:2 2+1 2', 2),
];
export const cenario = (id: unknown) => CENARIOS.find((x) => x.id === id) ?? CENARIOS[0];
export const rotulo = (x: Cenario) => `${x.nome} · ${x.cor}${x.origem === 'nosso' ? ' · não oficial' : x.origem === 'promo' ? ' · promo oficial' : ''}`;
