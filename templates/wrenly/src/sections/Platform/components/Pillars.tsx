import { pillars } from '../platform.data';
import { StrokeIcon } from './StrokeIcon';

// Three platform promises under the product tabs.
export function Pillars() {
  return (
    <ul className="rv mt-14 grid grid-cols-3 gap-8 border-t border-line pt-8 max-[1023px]:grid-cols-1 max-[1023px]:gap-6">
      {pillars.map((pillar) => (
        <li
          key={pillar.title}
          className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5"
        >
          <span className="grid size-[34px] place-items-center rounded-[10px] bg-white text-ink shadow-[0_0_0_1px_var(--color-line)]">
            <StrokeIcon className="size-[17px]">{pillar.icon}</StrokeIcon>
          </span>
          <b className="text-[17px] font-semibold leading-[1.2] tracking-[-0.01em]">
            {pillar.title}
          </b>
          <p className="col-span-full text-[15px] leading-[1.5] text-mute">{pillar.text}</p>
        </li>
      ))}
    </ul>
  );
}
