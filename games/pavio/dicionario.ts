// SÓ SERVIDOR (lê arquivos). Nunca importar no navegador.
// Dicionário: VERO pt-BR (LibreOffice), pacote npm `dictionary-pt` 4.0.0, licença LGPL-3.0 OU MPL-2.0.
// (c) Raimundo Santos Moura e equipe. Lido como dado; nenhum código do pacote é executado.
// Em vez de expandir milhões de formas, desfaz o sufixo/prefixo da palavra e procura o radical.
import { readFileSync } from 'node:fs';
import { chave } from '../festa';
import { definirDicionario, type Dicionario } from './game';

export const MIN_POR_TRECHO = 300;
interface Regra { flag: string; cruza: boolean; tira: string; poe: string; cond: RegExp }
interface Radical { w: string; f: string }

const ler = (nome: string) => readFileSync(new URL(`../../node_modules/dictionary-pt/${nome}`, import.meta.url), 'utf8').split(/\r?\n/);

export function carregarDicionario(): Dicionario {
  // Regras indexadas pelo que acrescentam (sem acento).
  const pre = new Map<string, Regra[]>(), suf = new Map<string, Regra[]>(), cruza = new Set<string>();
  for (const linha of ler('index.aff')) {
    const [tipo, flag, a, b, cond] = linha.split(/\s+/);
    if (tipo !== 'PFX' && tipo !== 'SFX') continue;
    if (cond === undefined) { if (a === 'Y') cruza.add(tipo + flag); continue; } // cabeçalho
    const poe = b.split('/')[0].replace(/^0$/, '');
    if (poe.includes('-')) continue; // formas com hífen (ênclise) ficam fora
    const r = { flag, cruza: cruza.has(tipo + flag), tira: a === '0' ? '' : a, poe: chave(poe), cond: new RegExp(tipo === 'PFX' ? `^(?:${cond})` : `(?:${cond})$`) };
    const m = tipo === 'PFX' ? pre : suf;
    m.get(r.poe)?.push(r) ?? m.set(r.poe, [r]);
  }

  const radicais = new Map<string, Radical[]>();
  for (const linha of ler('index.dic').slice(1)) {
    const [w, f = ''] = linha.split(/\s/)[0].split('/');
    // Fora: nomes próprios, siglas, números e formas proibidas.
    if (!w || w !== w.toLowerCase() || f.includes('ý') || !/^[\p{L}-]+$/u.test(w)) continue;
    const k = chave(w);
    radicais.get(k)?.push({ w, f }) ?? radicais.set(k, [{ w, f }]);
  }

  const tem = (k: string, ok: (r: Radical) => boolean) => !!radicais.get(k)?.some(ok);
  /** `pf` = prefixo já retirado (precisa constar no radical e aceitar cruzar). */
  const comSufixo = (p: string, pf?: Regra): boolean => {
    for (let n = 0; n <= p.length; n++) {
      for (const r of suf.get(p.slice(p.length - n)) ?? []) {
        if (pf && !r.cruza) continue;
        if (tem(p.slice(0, p.length - n) + chave(r.tira), (x) => x.f.includes(r.flag) && (!pf || x.f.includes(pf.flag)) && x.w.endsWith(r.tira) && r.cond.test(x.w))) return true;
      }
    }
    return false;
  };
  const existe = (p: string) => {
    if (radicais.has(p) || comSufixo(p)) return true;
    for (let n = 0; n <= p.length; n++) {
      for (const r of pre.get(p.slice(0, n)) ?? []) {
        const resto = chave(r.tira) + p.slice(n);
        if (tem(resto, (x) => x.f.includes(r.flag) && x.w.startsWith(r.tira) && r.cond.test(x.w))) return true;
        if (r.cruza && comSufixo(resto, r)) return true;
      }
    }
    return false;
  };

  // Contando só radicais, todo trecho escolhido tem pelo menos esse tanto de palavras.
  const conta = new Map<string, number>();
  for (const k of radicais.keys()) {
    if (k.length < 3) continue;
    const vistos = new Set<string>();
    for (const n of [2, 3]) for (let i = 0; i + n <= k.length; i++) vistos.add(k.slice(i, i + n));
    for (const t of vistos) conta.set(t, (conta.get(t) ?? 0) + 1);
  }
  const trechos = [...conta].filter(([t, n]) => n >= MIN_POR_TRECHO && !/[kwy]/.test(t)).map(([t]) => t).sort();
  return { existe, trechos };
}

export const ligarDicionario = () => definirDicionario(carregarDicionario());
