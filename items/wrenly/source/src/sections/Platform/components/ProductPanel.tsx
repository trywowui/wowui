import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Topo } from '@/components/ui/Topo';
import type { Product } from '../platform.types';
import { paths } from '../platform.data';
import { StrokeIcon } from './StrokeIcon';

interface ProductPanelProps {
  readonly product: Product;
  readonly hidden: boolean;
  readonly on: boolean;
  readonly stage: 'sky' | 'gold';
  readonly children: ReactNode;
}

const layout =
  'plat-panel mt-7 grid grid-cols-[minmax(0,400px)_minmax(0,1fr)] items-center gap-14 max-[1180px]:grid-cols-[minmax(0,340px)_minmax(0,1fr)] max-[1180px]:gap-9 max-[1023px]:grid-cols-1 max-[1023px]:gap-7';
const stageBox =
  'stage-field plat-stage relative isolate h-[620px] overflow-hidden rounded-[28px] max-[1023px]:h-auto max-[1023px]:rounded-3xl max-[1023px]:p-5 max-[640px]:p-3';
const stageTone = { sky: 'plat-sky', gold: 'plat-gold' };

// A product's tab panel: pitch and checklist on the left, its app window on a coloured stage on the right.
export function ProductPanel({ product, hidden, on, stage, children }: ProductPanelProps) {
  return (
    <div
      className={`${layout} ${on ? 'plat-on' : ''}`}
      id={`plat-panel-${product.id}`}
      role="tabpanel"
      aria-labelledby={`plat-tab-${product.id}`}
      hidden={hidden}
    >
      <div>
        <h3 className="text-[clamp(28px,2.8vw,40px)] font-semibold leading-[1.05] tracking-[-0.035em] text-balance">
          {product.title}
        </h3>
        <p className="mt-4 text-[17px] leading-[1.55] text-mute">{product.intro}</p>
        <ul className="mt-6 flex flex-col gap-[11px]">
          {product.points.map((point) => (
            <li
              key={point}
              className="flex items-start gap-2.5 text-[15.5px] font-medium leading-[1.4] text-ink-2"
            >
              <StrokeIcon
                d={paths.check}
                strokeWidth={2.6}
                className="size-5 rounded-[6px] bg-brand-soft p-[3px] text-brand-ink"
              />
              {point}
            </li>
          ))}
        </ul>
        <Button href="#platform" variant="ghost" arrow className="mt-7">
          {product.cta}
        </Button>
      </div>
      <div className={`${stageBox} ${stageTone[stage]}`}>
        <Topo className="text-ink opacity-[0.08]" />
        {children}
      </div>
    </div>
  );
}
