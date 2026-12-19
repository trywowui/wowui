import { WrenlyMark } from './WrenlyMark';

interface LogoProps {
  readonly className?: string;
  readonly filled?: boolean;
  /** Mark height in pixels; the wordmark scales with it (23 gives the 147px wide nav logo). */
  readonly size?: number;
}

export function Logo({ className = '', filled = false, size = 23 }: LogoProps) {
  return (
    <span
      className={`inline-flex items-center gap-[0.3em] leading-none text-ink ${className}`}
      style={{ fontSize: size }}
    >
      <WrenlyMark filled={filled} className="h-[1em] w-auto shrink-0" />
      <span className="translate-y-[-0.04em] text-[1.06em] font-semibold tracking-[-0.035em]">
        Wrenly
      </span>
    </span>
  );
}
