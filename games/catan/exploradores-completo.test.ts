import { describe } from 'vitest';
import { partidasDe } from './teste-apoio';

describe('exploradores: completo', () => partidasDe({ expansao: 'exploradores', cenario: 'completo' }, 'ep-completo', [3, 4]));
