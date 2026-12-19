import type { CSSProperties } from 'react';

// Inline timing for a part that enters once its panel is on (see .plat-in in Platform.effects.css).
export function enterAt(delay: number, duration?: number): CSSProperties {
  return { '--delay': `${delay}s`, ...(duration && { '--dur': `${duration}s` }) } as CSSProperties;
}
