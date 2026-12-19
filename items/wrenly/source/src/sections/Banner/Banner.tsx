import { useLayoutEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'wrenly_banner_dismissed';

const inner =
  'relative mx-auto flex min-h-12 max-w-[1200px] items-center justify-center gap-4 py-2.5 pr-[60px] pl-6 ' +
  'max-[768px]:gap-3 max-[768px]:pr-[50px] max-[768px]:pl-4 max-[640px]:min-h-auto max-[640px]:gap-2 max-[640px]:py-2 max-[640px]:pl-3';
const tag =
  'inline-block shrink-0 whitespace-nowrap rounded-[4px] bg-brand px-2.5 pt-1 pb-[3px] text-[11px] font-bold leading-[1.2] ' +
  'tracking-[0.08em] uppercase max-[640px]:hidden';
const cta =
  'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-stamp bg-brand px-4 py-[7px] ' +
  'text-[15px] font-semibold leading-[1.2] shadow-[0_0_0_#000] transition-[transform,box-shadow,background-color] ' +
  'duration-[140ms] ease-out-soft hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-brand-hover ' +
  'hover:shadow-[3px_3px_0_#000] active:translate-0 active:shadow-[0_0_0_#000] max-[768px]:px-3.5 max-[768px]:py-1.5 ' +
  'max-[768px]:text-sm max-[640px]:gap-1 max-[640px]:px-3';
const closeButton =
  'absolute top-1/2 right-4 flex size-8 -translate-y-1/2 items-center justify-center text-white/50 transition-colors ' +
  'duration-200 hover:text-white/90 max-[768px]:right-3 max-[640px]:right-2 max-[640px]:size-7';

// Fixed promo strip above the nav. Closing it is remembered for the session, and --banner-h on <html> always holds
// its height (0px once closed) so the nav and the page offset sit right below it.
export function Banner() {
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem(STORAGE_KEY) === 'true');
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = document.documentElement.style;
    const el = ref.current;
    if (!el) {
      root.setProperty('--banner-h', '0px');
      return;
    }
    const sync = () => {
      root.setProperty('--banner-h', `${Math.ceil(el.getBoundingClientRect().height)}px`);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, [dismissed]);

  const dismiss = () => {
    sessionStorage.setItem(STORAGE_KEY, 'true');
    setDismissed(true);
  };

  if (dismissed) return null;

  return (
    <div
      ref={ref}
      className="fixed inset-x-0 top-0 z-[61] w-full border-b border-stamp bg-[#111] font-sans text-ink"
    >
      <div className={inner}>
        <span className={tag}>Free Scan</span>
        <div className="flex min-w-0 flex-1 items-center gap-3 max-[640px]:flex-[0_1_auto] max-[640px]:gap-1.5">
          <span className="whitespace-nowrap text-[15px] font-semibold leading-[1.3] text-white max-[768px]:text-sm max-[640px]:shrink-0">
            <span className="max-[640px]:hidden">Free API Exposure Scan for Customer Teams</span>
            <span className="hidden max-[640px]:inline">Free API Exposure Scan</span>
          </span>
          <span className="whitespace-nowrap text-sm leading-[1.3] text-white/70 max-[1024px]:hidden">
            See if your public APIs leak data in 90 seconds
          </span>
        </div>
        <a href="#demo" className={cta}>
          <span className="max-[640px]:hidden">Run Free Scan</span>
          <span className="hidden max-[640px]:inline">Free Scan</span>
          <svg
            className="size-3.5 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </a>
        <button
          type="button"
          className={closeButton}
          aria-label="Hide announcement"
          onClick={dismiss}
        >
          <svg
            className="size-[18px] max-[640px]:size-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
