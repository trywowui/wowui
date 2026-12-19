import { useRef, useState, type KeyboardEvent } from 'react';
import { Container } from '@/components/ui/Container';
import { SectionHead } from '@/components/ui/SectionHead';
import { FlowCard } from './components/FlowCard';
import { ProofCard } from './components/ProofCard';
import { workloads } from './workloads.data';
import './Workloads.effects.css';

const TAB_LIST =
  'mx-auto mb-8 flex w-fit max-w-full justify-center gap-2 border-b border-line-2 text-[16px] font-medium leading-none ' +
  'max-[480px]:grid max-[480px]:w-full max-[480px]:grid-cols-4 max-[480px]:gap-0 max-[480px]:text-[14.5px]';
// Buttons inherit their font from the list, so the selected weight sits on the labels.
const TAB =
  'wl-tab group relative h-12 flex-none cursor-pointer border-0 bg-transparent px-3.5 text-mute transition-colors duration-150 ' +
  'hover:text-ink aria-selected:text-ink max-[480px]:px-1';
const LABEL = 'group-aria-selected:font-semibold';
const PANEL =
  'grid grid-cols-2 items-center gap-10 rounded-[30px] bg-white p-11 animate-[pv-in_0.45s_ease_both] ' +
  'shadow-[0_0_0_1px_var(--color-line),0_30px_70px_-44px_#0f0e0a4d] ' +
  'max-[960px]:grid-cols-1 max-[960px]:gap-7 max-[960px]:p-7 max-[480px]:rounded-3xl max-[480px]:px-[18px] max-[480px]:py-[22px]';

export function Workloads() {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Arrow keys move the selection along the tabs (wrapping) and keep focus on the selected one.
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (active + step + workloads.length) % workloads.length;
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <section className="pb-28 pt-16 max-[760px]:pb-[72px]" id="use-cases">
      <Container>
        <SectionHead
          className="rv"
          title="Hand off entire workloads, not single steps."
          sub="Choose a queue your team clears daily. Wrenly takes on the work across systems."
        />
        <div className="rv mx-auto max-w-[1080px]">
          <div
            className={TAB_LIST}
            role="tablist"
            aria-label="Workloads by team"
            onKeyDown={onKeyDown}
          >
            {workloads.map((item, i) => (
              <button
                key={item.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${item.id}`}
                aria-controls={`panel-${item.id}`}
                aria-selected={i === active}
                tabIndex={i === active ? 0 : -1}
                className={TAB}
                onClick={() => {
                  setActive(i);
                }}
              >
                <span className={`${LABEL} max-[480px]:hidden`}>{item.tab}</span>
                <span className={`${LABEL} hidden max-[480px]:inline`}>{item.tabShort}</span>
              </button>
            ))}
          </div>
          {workloads.map((item, i) => (
            <div
              key={item.id}
              className={PANEL}
              role="tabpanel"
              id={`panel-${item.id}`}
              aria-labelledby={`tab-${item.id}`}
              hidden={i !== active}
            >
              <div>
                <h3 className="font-semibold text-[clamp(28px,3vw,42px)] leading-[1.04] tracking-[-0.036em] text-balance">
                  {item.title}
                </h3>
                <p className="max-w-[440px] pt-4 text-[18px] text-mute">{item.body}</p>
                <ProofCard {...item.proof} />
              </div>
              <FlowCard steps={item.steps} />
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
