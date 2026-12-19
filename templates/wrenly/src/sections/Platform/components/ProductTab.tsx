import type { Ref } from 'react';
import type { Product } from '../platform.types';

interface ProductTabProps {
  readonly product: Product;
  readonly selected: boolean;
  readonly rotating: boolean;
  readonly tabRef: Ref<HTMLButtonElement>;
  readonly onSelect: () => void;
  readonly onBarEnd: () => void;
}

const tab =
  'relative flex cursor-pointer items-center gap-3.5 overflow-hidden rounded-[6px] px-[18px] pt-4 pb-5 text-left text-ink transition-[background,box-shadow] duration-200 ease-[ease] max-[640px]:gap-2.5 max-[640px]:px-3 max-[640px]:pt-3 max-[640px]:pb-[18px]';
const tabState = {
  on: 'bg-white shadow-[inset_0_0_0_1px_#262626]',
  off: 'bg-transparent shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-[#ffffffb3] hover:shadow-[inset_0_0_0_1px_var(--color-line-2)]',
};
const tile =
  'grid size-[42px] flex-none place-items-center overflow-hidden rounded-xl max-[640px]:size-[34px] max-[640px]:rounded-[10px]';
const track =
  'absolute inset-x-[18px] bottom-[9px] h-0.5 overflow-hidden rounded-[2px] bg-line max-[640px]:inset-x-3 max-[640px]:bottom-2';

function ProductTile({ id }: { readonly id: Product['id'] }) {
  return id === 'answer' ? (
    <span className={`${tile} bg-brand`}>
      <img
        src="./media/brand/wrenly-mark.svg"
        alt=""
        width="116"
        height="61"
        className="h-auto w-[68%] -scale-x-100"
      />
    </span>
  ) : (
    <span className={tile}>
      <img
        src="./media/brand/loom-mark.svg"
        alt=""
        width="592"
        height="592"
        className="size-full"
      />
    </span>
  );
}

// One product tab. Its bar is full while selected and fills over 9s while the tabs rotate.
export function ProductTab({
  product,
  selected,
  rotating,
  tabRef,
  onSelect,
  onBarEnd,
}: ProductTabProps) {
  const fill = !selected
    ? '[transform:scaleX(0)]'
    : rotating
      ? 'animate-[pp-fill_9s_linear_both]'
      : '';
  return (
    <button
      ref={tabRef}
      type="button"
      role="tab"
      id={`plat-tab-${product.id}`}
      aria-controls={`plat-panel-${product.id}`}
      aria-selected={selected}
      tabIndex={selected ? 0 : -1}
      onClick={onSelect}
      className={`${tab} ${selected ? tabState.on : tabState.off}`}
    >
      <ProductTile id={product.id} />
      <span className="min-w-0">
        <b className="block text-[17px] font-semibold leading-[1.2] tracking-[-0.01em] max-[640px]:text-[15px]">
          {product.name}
        </b>
        <small className="mt-[3px] block text-[14px] leading-[1.35] text-mute max-[640px]:hidden">
          {product.tagline}
        </small>
      </span>
      <i className={track} aria-hidden="true">
        <i className={`absolute inset-0 origin-left bg-brand ${fill}`} onAnimationEnd={onBarEnd} />
      </i>
    </button>
  );
}
