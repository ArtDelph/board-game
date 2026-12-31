import { describe } from 'vitest';
import { partidasDe } from './teste-apoio';

describe('mercadores: caravanas', () => partidasDe({ expansao: 'mercadores', cenario: 'caravanas' }, 'tb-caravanas', [3, 4]));
