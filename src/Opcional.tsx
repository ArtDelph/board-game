import { Component, type ReactNode } from 'react';

/** Recurso extra (voz, demonstração): se falhar, some sem derrubar a mesa. */
export class Opcional extends Component<{ children: ReactNode; reserva?: ReactNode }, { falhou: boolean }> {
  state = { falhou: false };
  static getDerivedStateFromError() { return { falhou: true }; }
  componentDidCatch(e: unknown) { console.error('[opcional]', e); }
  render() { return this.state.falhou ? this.props.reserva ?? null : this.props.children; }
}
