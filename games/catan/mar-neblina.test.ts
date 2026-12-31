import { describe } from 'vitest';
import { partidasDe } from './teste-apoio';

describe('navegadores: neblina', () => partidasDe({ expansao: 'mar', cenario: 'neblina' }, 'mar-neblina', [3, 4, 6]));
