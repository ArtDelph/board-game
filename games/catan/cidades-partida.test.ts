import { describe } from 'vitest';
import { partidasDe } from './teste-apoio';

describe('cidades e cavaleiros: partidas inteiras', () => partidasDe({ expansao: 'cidades' }, 'ck', [3, 4]));
