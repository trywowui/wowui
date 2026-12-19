// Stroke icons of the hero (24 viewBox, round caps), drawn from one or more path strings.
interface IconProps {
  readonly d: string | readonly string[];
  readonly className?: string;
  readonly strokeWidth?: number;
}

export function Icon({ d, className = '', strokeWidth = 1.8 }: IconProps) {
  const paths = typeof d === 'string' ? [d] : d;
  return (
    <svg
      className={`shrink-0 ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths.map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}
