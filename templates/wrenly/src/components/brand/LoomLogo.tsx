interface LoomLogoProps {
  readonly className?: string;
  /** Tile height in pixels (25 by default). */
  readonly size?: number;
}

// Wrenly Loom product lockup: the violet tile and the "Loom" wordmark.
export function LoomLogo({ className = '', size = 25 }: LoomLogoProps) {
  return (
    <span
      className={`inline-flex items-center gap-[0.28em] leading-none text-ink ${className}`}
      style={{ fontSize: size }}
    >
      <img src="./media/brand/loom-mark.svg" alt="" className="size-[1em] shrink-0" />
      <span className="text-[0.84em] font-semibold tracking-[-0.03em]">Loom</span>
    </span>
  );
}
