import type { MenuLinkItem } from './navbar.types';

// One row of a desktop dropdown: an icon chip that turns gold on hover, a label and an optional description.
export function MenuLink({ href, label, icon, description }: MenuLinkItem) {
  const row = description ? 'items-start px-3 py-2.5' : 'items-center px-2.5 py-2';
  return (
    <a
      href={href}
      className={`group/link flex gap-3 rounded-[10px] transition-[background] duration-150 hover:bg-paper focus-visible:bg-paper ${row}`}
    >
      <span className="grid size-8 flex-none place-items-center rounded-[9px] bg-paper-2 text-ink-2 transition-[background] duration-150 group-hover/link:bg-brand-soft group-hover/link:text-brand-ink">
        <svg
          className="size-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {icon}
        </svg>
      </span>
      <span className={`min-w-0 ${description ? 'pt-px' : ''}`}>
        <b
          className={`block text-[14.5px] font-semibold text-ink ${description ? 'leading-[1.25]' : 'leading-[1.2]'}`}
        >
          {label}
        </b>
        {description && (
          <span className="mt-0.5 block text-[13px] leading-[1.35] text-mute">{description}</span>
        )}
      </span>
    </a>
  );
}
