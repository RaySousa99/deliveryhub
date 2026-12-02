/** Ilustração simples e leve (SVG inline, sem imagem externa) reaproveitada pelas duas
 * páginas 404 do sistema (site e painel admin) — usa `currentColor`, então herda a cor de
 * texto de quem a envolve (`text-primary` no site, `text-admin-primary` no painel). */
export function NotFoundIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 140" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <ellipse cx="100" cy="122" rx="70" ry="10" className="fill-current opacity-10" />
      <circle cx="100" cy="62" r="52" className="stroke-current opacity-20" strokeWidth="3" strokeDasharray="6 8" />
      <text x="100" y="78" textAnchor="middle" className="fill-current" fontSize="46" fontWeight="800">
        404
      </text>
      <path
        d="M52 100c8-6 18-9 48-9s40 3 48 9"
        className="stroke-current opacity-40"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="60" cy="40" r="4" className="fill-current opacity-30" />
      <circle cx="146" cy="46" r="3" className="fill-current opacity-30" />
      <circle cx="140" cy="24" r="2.5" className="fill-current opacity-30" />
    </svg>
  );
}
