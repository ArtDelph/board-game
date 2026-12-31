import { describe } from 'vitest';
import { partidasDe } from './teste-apoio';

describe('cidades e cavaleiros: mesa de 5-6', () => partidasDe({ expansao: 'cidades' }, 'ck-grande', [6]));
