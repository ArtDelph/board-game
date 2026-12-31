import { describe } from 'vitest';
import { partidasDe } from './teste-apoio';

describe('navegadores: arquipelago', () => partidasDe({ expansao: 'mar', cenario: 'arquipelago' }, 'mar-arquipelago', [3, 4, 6]));
