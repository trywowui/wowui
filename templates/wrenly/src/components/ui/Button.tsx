import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { ArrowRight } from './icons';

type Variant = 'primary' | 'ghost' | 'dark';

interface ButtonProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  readonly variant?: Variant;
  readonly size?: 'md' | 'sm';
  readonly arrow?: boolean;
  readonly children: ReactNode;
}

const base =
  'group inline-flex cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-[4px] border border-stamp font-medium tracking-[-0.01em] text-black shadow-[0_0_0_#000] transition-[transform,box-shadow,background-color] duration-[140ms] ease-out-soft hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#000] active:translate-0 active:shadow-[0_0_0_#000]';

const variants: Record<Variant, string> = {
  primary: 'bg-brand hover:bg-brand-hover',
  ghost: 'bg-white text-stamp hover:bg-[#fafafa]',
  dark: 'bg-black text-white hover:bg-[#1a1a1a]',
};

const sizes = {
  md: 'min-h-11 px-4 py-[9px] text-[18px] leading-6',
  sm: 'px-3.5 py-1.5 text-base leading-5',
};

// The site's stamped button: lifts up and left on hover, leaving a hard black shadow.
export function Button({
  variant = 'primary',
  size = 'md',
  arrow = false,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <a className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest}>
      {children}
      {arrow && (
        <ArrowRight className="size-[18px] transition-transform duration-[250ms] ease-out-soft group-hover:translate-x-[3px]" />
      )}
    </a>
  );
}
