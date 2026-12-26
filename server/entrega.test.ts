import { expect, it } from 'vitest';
import { Entrega } from './entrega';

it('diferença de jogada atrasada sai com o número do estado certo, e jogada recusada não é enviada', () => {
  const e = new Entrega(), saiu: unknown[][] = [];
  e.subscribe('s', (x) => saiu.push(x.args));
  e.publish('s', { type: 'patch', args: ['m', 3, { _stateID: 7 }, { _stateID: 8 }] });
  e.publish('s', { type: 'patch', args: ['m', 8, { _stateID: 8 }, { _stateID: 8 }] });
  e.publish('s', { type: 'update', args: ['m', { _stateID: 8 }] });
  expect(saiu.map((a) => a[1])).toEqual([7, { _stateID: 8 }]);
});
