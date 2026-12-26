/** Rojão de festa junina com pavio. */
export function Rojao({ aceso }: { aceso?: boolean }) {
  return (
    <svg className="pv-rojao" data-aceso={aceso || undefined} viewBox="0 0 120 72" fill="none" stroke="#1b2250" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M72 36q10-20 22-10t14-10" />
      <rect x="14" y="26" width="58" height="24" rx="5" fill="#d8432a" />
      <path d="M28 26v24M44 26v24M58 26v24" stroke="#f2b632" strokeWidth="6" />
      <path d="M14 30L4 38l10 8" fill="#f2b632" />
      {aceso && <path className="pv-faisca" d="M108 4l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#f2b632" />}
    </svg>
  );
}
