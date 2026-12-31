import { describe } from 'vitest';
import { partidasDe } from './teste-apoio';

describe('mercadores: pesca', () => partidasDe({ expansao: 'mercadores', cenario: 'pesca' }, 'tb-pesca', [3, 4]));
