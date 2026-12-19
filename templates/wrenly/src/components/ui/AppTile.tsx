import type { ReactNode } from 'react';
import { toneBg, type Tone } from './tones';

interface AppTileProps {
  readonly tone: Tone;
  readonly src?: string;
  readonly alt?: string;
  readonly className?: string;
  /** Size and radius classes; the default is the 76px tile. */
  readonly sizeClassName?: string;
  readonly children?: ReactNode;
}

// A chunky toy-block tile: soft pastel square with studs on top and an app icon in a white chip.
export function AppTile({
  tone,
  src,
  alt = '',
  className = '',
  sizeClassName = 'size-[76px] rounded-[22px]',
  children,
}: AppTileProps) {
  return (
    <span
      className={`app-tile relative grid flex-none place-items-center text-ink shadow-[inset_0_-5px_#0f0e0a14,inset_0_1px_#ffffffbf,0_14px_28px_-16px_#0f0e0a66] ${sizeClassName} ${toneBg[tone]} ${tone === 'ink' ? 'app-tile-dark' : ''} ${className}`}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          width="42"
          height="42"
          className="size-[42px] rounded-[11px] bg-white object-contain p-[7px] shadow-[0_1px_3px_#0f0e0a1f]"
        />
      ) : (
        children
      )}
    </span>
  );
}
