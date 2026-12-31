import { describe } from 'vitest';
import { partidasDe } from './teste-apoio';

describe('exploradores: especiarias', () => partidasDe({ expansao: 'exploradores', cenario: 'especiarias' }, 'ep-especiarias', [3, 4]));
