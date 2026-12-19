import { products } from '../platform.data';
import { useProductTabs } from '../useProductTabs';
import { AnswerWindow } from './AnswerWindow';
import { LoomWindow } from './LoomWindow';
import { ProductPanel } from './ProductPanel';
import { ProductTab } from './ProductTab';

const productIds = products.map((p) => p.id);
const windows = { answer: <AnswerWindow />, loom: <LoomWindow /> };
const stages = { answer: 'sky', loom: 'gold' } as const;

// Two product tabs that rotate on their own, each opening a pitch and a live product window.
export function ProductShowcase() {
  const { boxRef, tabRefs, active, seen, auto, select, onKeyDown, advance } =
    useProductTabs(productIds);
  return (
    <div ref={boxRef} className="rv">
      <div
        className="grid grid-cols-2 gap-3 max-[640px]:gap-2"
        role="tablist"
        aria-label="Wrenly product tour"
        onKeyDown={onKeyDown}
      >
        {products.map((product, i) => (
          <ProductTab
            key={product.id}
            product={product}
            selected={i === active}
            rotating={auto}
            tabRef={(el) => {
              tabRefs.current[i] = el;
            }}
            onSelect={() => {
              select(i);
            }}
            onBarEnd={() => {
              advance(i);
            }}
          />
        ))}
      </div>
      {products.map((product, i) => (
        <ProductPanel
          key={product.id}
          product={product}
          hidden={i !== active}
          on={seen && i === active}
          stage={stages[product.id]}
        >
          {windows[product.id]}
        </ProductPanel>
      ))}
    </div>
  );
}
