const LUGARES: Record<number, [number, number][]> = { 1: [[32, 34]], 2: [[21, 24], [43, 44]], 3: [[20, 22], [44, 26], [31, 46]] };

/** Face do dado: 1 a 3 frutas, ou podre (0). */
export function Dado({ v }: { v: number }) {
  return (
    <svg className="bl-dado" viewBox="0 0 64 64" role="img" aria-label={v ? `${v} ${v === 1 ? 'fruta' : 'frutas'}` : 'podre'}>
      <rect x="3" y="3" width="58" height="58" rx="13" fill={v ? '#fffdf7' : '#1b2250'} stroke="#1b2250" strokeWidth="3.5" />
      {v ? LUGARES[v].map(([x, y]) => (
        <g key={`${x}-${y}`} stroke="#1b2250" strokeWidth="2">
          <circle cx={x} cy={y} r="9.5" fill="#d8432a" />
          <path d={`M${x} ${y - 9}q1-6 8-6-1 7-8 6z`} fill="#8fbe6a" />
        </g>
      )) : <path d="M22 22l20 20M42 22L22 42" stroke="#f2b632" strokeWidth="7" strokeLinecap="round" />}
    </svg>
  );
}
