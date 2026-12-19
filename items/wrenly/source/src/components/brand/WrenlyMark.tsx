// The Wrenly mark: a wren in flight, drawn as one outline. `filled` paints the body in the brand gold.
interface WrenlyMarkProps {
  readonly className?: string;
  readonly filled?: boolean;
}

export function WrenlyMark({ className, filled = false }: WrenlyMarkProps) {
  return (
    <svg className={className} viewBox="-1 -1 46 26" fill="none" aria-hidden="true">
      <path
        d="M3 12.6 8.6 10.4C10.4 5.9 15.2 3.2 20.4 3.6 24.5 3.9 27.6 6 29.6 9L38.4 2.3C40.2 1 42.6 2.9 41.5 4.9L35.6 14.4C32.6 19.3 26.8 21.9 20.3 21.4 13.4 20.9 9.2 17.5 8.2 14.4Z"
        fill={filled ? 'var(--color-brand)' : 'none'}
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <circle cx="15.4" cy="9.6" r="1.6" fill="currentColor" />
      <path
        d="M19 15.2c3.2 1.4 6.6 1.2 9.6-.8"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
