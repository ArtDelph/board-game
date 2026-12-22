import { Face as Desenhada } from '../duasfaces/Carta';
import { Face as DoPdf, temArte, Verso } from '../viravira/Arte';

/** Usa a carta do PDF quando o par existe; os outros pares usam o desenho proprio. */
export const Face = ({ a, b }: { a: number; b: number }) => (temArte(a, b) ? <DoPdf a={a} b={b} /> : <Desenhada a={a} b={b} />);
export { Verso };
