import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  nome: string;
  /** Video do jogador (ex.: MediaStream do LiveKit). Sem ele, mostra o avatar. */
  stream?: MediaStream | null;
  /** Alternativa ao stream: qualquer elemento (ex.: <VideoTrack/>). */
  children?: ReactNode;
  eu?: boolean;
  /** id do jogador; o LiveKit (voz.tsx) anexa o video aqui. */
  id?: string;
}

const iniciais = (nome: string) =>
  nome.trim().split(/\s+/).slice(0, 2).map((s) => s[0]?.toUpperCase() ?? '').join('') || '?';

const matiz = (nome: string) => [...nome].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

export function CameraSlot({ nome, stream, children, eu, id }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream ?? null;
  }, [stream]);
  return (
    <div className="coup-cam" data-cam={id} data-video={stream || children ? 'sim' : 'nao'} style={{ ['--h' as string]: matiz(nome) }}>
      {children ?? (stream ? (
        <video ref={ref} autoPlay playsInline muted={eu} aria-label={`Câmera de ${nome}`} />
      ) : (
        <span className="coup-cam__avatar" role="img" aria-label={`${nome}, sem câmera`}>{iniciais(nome)}</span>
      ))}
    </div>
  );
}
