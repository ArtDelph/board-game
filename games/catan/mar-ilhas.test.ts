import { describe } from 'vitest';
import { partidasDe } from './teste-apoio';

describe('navegadores: ilhas', () => partidasDe({ expansao: 'mar', cenario: 'ilhas' }, 'mar-ilhas', [3, 4, 6]));
