import { describe } from 'vitest';
import { partidasDe } from './teste-apoio';

describe('exploradores: covis', () => partidasDe({ expansao: 'exploradores', cenario: 'covis' }, 'ep-covis', [3]));
