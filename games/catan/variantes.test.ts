import { describe } from 'vitest';
import { partidasDe } from './teste-apoio';

describe('variantes: onca amiga + capitao dos portos', () => {
  partidasDe({ amigavel: true, portosFortes: true }, 'var', [3, 5]);
});
