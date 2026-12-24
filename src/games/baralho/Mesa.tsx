import type { CSSProperties, ReactNode } from 'react';
import { Carta, faceDe, nomeCarta, type Face } from './Carta';
import { CartaMesa, type Marca } from './CartaMesa';
import { assento, useCompraAlheia, useMesaPronta } from './voo';
import './mesa.css';

type Dados = { id: string | number; name?: string }[] | undefined;
export const nomeDe = (dados: Dados) => (id: string) => dados?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;

type MesaProps = {
  /** Classe raiz do jogo (o pano da mesa é aplicado nela). */
  classe: string; titulo: string;
  status: ReactNode; minha?: boolean; info?: ReactNode;
  adv?: ReactNode; nAdv?: number; centro: ReactNode;
  mao?: ReactNode; base?: ReactNode;
};

/** Moldura das mesas de baralho: topo > adversários e centro > minha mão > ações. Só o meio rola, se faltar altura. */
export function Mesa({ classe, titulo, status, minha, info, adv, nAdv = 0, centro, mao, base }: MesaProps) {
  useMesaPronta();
  return (
    <div className={`mb ${classe}`}>
      <header className="mb-topo">
        <h1 className="mb-so-leitor">{titulo}</h1>
        <p className="mb-status" role="status" aria-live="polite" data-minha={minha || undefined}><span key={String(status)}>{status}</span></p>
        {info && <div className="mb-info">{info}</div>}
      </header>
      <div className="mb-area">
        {adv && <section className="mb-adv" aria-label="Outros jogadores" style={{ '--n': nAdv, '--cols': nAdv > 4 ? Math.ceil(nAdv / 2) : Math.max(1, nAdv) } as CSSProperties}>{adv}</section>}
        <section className="mb-centro" aria-label="Mesa">{centro}</section>
      </div>
      {mao && <section className="mb-eu" aria-label="Você">{mao}</section>}
      <footer className="mb-base">{base}</footer>
    </div>
  );
}

type AssentoProps = {
  p: string; nome: string; vez?: boolean; fora?: boolean; parceiro?: boolean;
  /** Cartas na mão: desenha o macinho e anima a compra. */
  n?: number; sub?: ReactNode; children?: ReactNode;
};

/** Outro jogador: nome, cartas na mão e uma linha de dados. A câmera entra em `data-cam`. */
export function Assento({ p, nome, vez, fora, parceiro, n, sub, children }: AssentoProps) {
  useCompraAlheia(p, n);
  return (
    <div data-assento={p} className="mb-assento" data-vez={vez || undefined} data-fora={fora || undefined}>
      <span className="mb-cam" data-cam={p} />
      <strong title={nome}>{nome}</strong>
      <span className="mb-assento__linha">
        {!!n && <span className="mb-macinho" aria-hidden="true">{Array.from({ length: Math.min(n, 4) }, (_, i) => <Carta key={i} verso />)}</span>}
        {n !== undefined && <b aria-label={`${n} cartas na mão`}>{n}</b>}
        {parceiro && <span className="mb-dupla" title="Sua dupla">dupla</span>}
        {sub && <span>{sub}</span>}
      </span>
      {children}
    </div>
  );
}

/** Etiqueta de quem está jogando neste aparelho. */
export function Eu({ p, nome, vez, children }: { p: string; nome: string; vez?: boolean; children?: ReactNode }) {
  return (
    <div data-assento={p} className="mb-euchip" data-vez={vez || undefined}>
      <span className="mb-cam" data-cam={p} />
      <strong title={nome}>{nome}</strong>{children && <span>{children}</span>}
    </div>
  );
}

type PilhaProps = {
  tipo: 'monte' | 'descarte'; rotulo: ReactNode; topo?: { id: string; face: Face } | null; n?: number;
  /** De onde vem a carta que cai aqui (quem descartou). */
  de?: string; pode?: boolean; acao?: string; onClick?: () => void; marca?: Marca;
};

/** Monte ou descarte. Vira botão só quando dá para usar agora. */
export function Pilha({ tipo, rotulo, topo, n, de, pode, acao, onClick, marca }: PilhaProps) {
  const vazia = n === 0 || (tipo === 'descarte' && !topo);
  const carta = vazia ? <span className="mb-vaga" />
    : topo ? <CartaMesa key={topo.id} id={topo.id} face={topo.face} de={de} pilha marca={marca} /> : <CartaMesa face={{ verso: true }} pilha={false} />;
  const dentro = <><span className="mb-pilha__carta" data-pilha={tipo} data-grossa={(n ?? 0) > 1 || undefined}>{carta}</span><span className="mb-pilha__rot">{rotulo}</span></>;
  return pode
    ? <button type="button" className="mb-pilha" data-pode onClick={onClick} aria-label={acao} title={acao}>{dentro}</button>
    : <div className="mb-pilha">{dentro}</div>;
}

type VazaProps = {
  jogadas: { p: string; c: string }[]; eu: string; ordem: string[];
  vez?: string; vencedor?: string | null; nome: (p: string) => string;
};

/** Vaza de 4 em cruz: cada carta fica do lado de quem jogou (mesma ordem dos assentos). */
export function VazaCruz({ jogadas, eu, ordem, vez, vencedor, nome }: VazaProps) {
  const lugar = (r: number) => ordem[(ordem.indexOf(eu) + r) % ordem.length];
  return (
    <div className="mb-cruz">
      {[0, 1, 2, 3].map((r) => {
        const p = lugar(r), j = jogadas.find((x) => x.p === p);
        return (
          <div key={p} className="mb-cruz__vaga" data-lado={r}>
            {j ? <CartaMesa key={j.c} id={j.c} face={faceDe(j.c)} de={assento(p)} marca={vencedor === p ? 'venceu' : undefined} apagada={!!vencedor && vencedor !== p} titulo={`${nome(p)}: ${nomeCarta(faceDe(j.c))}`} />
              : <span className="mb-vaga" data-vez={(vez === p && !vencedor) || undefined} title={nome(p)} />}
          </div>
        );
      })}
    </div>
  );
}

/** Ordenar a mão por naipe ou por valor. */
export function Ordenar({ porValor, trocar }: { porValor: boolean; trocar: () => void }) {
  return <button type="button" className="mb-ordenar" onClick={trocar} title="Trocar a ordem das cartas na mão">{porValor ? 'Ver por naipe' : 'Ver por valor'}</button>;
}
