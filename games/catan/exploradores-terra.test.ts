import { describe } from 'vitest';
import { partidasDe } from './teste-apoio';

describe('exploradores: terra', () => partidasDe({ expansao: 'exploradores', cenario: 'terra' }, 'ep-terra', [3, 4]));
