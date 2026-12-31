import { describe } from 'vitest';
import { partidasDe } from './teste-apoio';

describe('mercadores: rios', () => partidasDe({ expansao: 'mercadores', cenario: 'rios' }, 'tb-rios', [3, 4]));
