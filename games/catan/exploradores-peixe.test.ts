import { describe } from 'vitest';
import { partidasDe } from './teste-apoio';

describe('exploradores: peixe', () => partidasDe({ expansao: 'exploradores', cenario: 'peixe' }, 'ep-peixe', [3, 4]));
