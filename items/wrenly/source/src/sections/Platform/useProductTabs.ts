import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

const IN_VIEW = 0.3;
const AUTO_MIN_WIDTH = '(min-width: 1024px)';

function tabFromHash(ids: readonly string[]) {
  return ids.indexOf(window.location.hash.slice(1));
}

// Tabs that switch product panels. Once the box is 30% in view the open panel plays its entrance, and on
// wide screens with motion allowed the tabs rotate on their own: each progress bar's end opens the next
// tab. Any click or arrow key hands control back to the visitor. A #<id> hash opens that tab.
export function useProductTabs(ids: readonly string[]) {
  const boxRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [active, setActive] = useState(() => Math.max(0, tabFromHash(ids)));
  const [seen, setSeen] = useState(false);
  const [auto, setAuto] = useState(false);

  useEffect(() => {
    const onHash = () => {
      const i = tabFromHash(ids);
      if (i >= 0) setActive(i);
    };
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('hashchange', onHash);
    };
  }, [ids]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        setSeen(true);
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reduce && window.matchMedia(AUTO_MIN_WIDTH).matches) setAuto(true);
        io.disconnect();
      },
      { threshold: IN_VIEW },
    );
    io.observe(box);
    return () => {
      io.disconnect();
    };
  }, []);

  const select = (i: number) => {
    setAuto(false);
    setActive(i);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (active + step + ids.length) % ids.length;
    select(next);
    tabRefs.current[next]?.focus();
  };

  // Called when a tab's progress bar finishes filling; the bar only animates in auto mode.
  const advance = (i: number) => {
    if (auto) setActive((i + 1) % ids.length);
  };

  return { boxRef, tabRefs, active, seen, auto, select, onKeyDown, advance };
}
