/** O pato de quem errou a conta. */
export const Pato = ({ largura = 40 }: { largura?: number }) => (
  <svg width={largura} viewBox="0 0 24 20" stroke="#1b2250" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 6l5 1.5-5 2z" fill="#d8432a" />
    <path d="M2 9q4 3 8 1-1-8 4.5-8T19 7q-.5 2-2 3 3 8-6 8T2 9z" fill="#ffd75e" />
    <path d="M6 13q3 2 6-1" fill="none" />
    <circle cx="15.5" cy="5.5" r=".7" fill="#1b2250" />
  </svg>
);
