// Contour-line texture. Colour and strength come from the className (text colour and opacity);
// the mask (src/styles/effects.css) can be faded per use with a mask-image utility.
export function Topo({ className = '' }: { readonly className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 z-0 ${className}`} aria-hidden="true">
      <i className="topo-lines absolute inset-0 bg-current" />
    </div>
  );
}
