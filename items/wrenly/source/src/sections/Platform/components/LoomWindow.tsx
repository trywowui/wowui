import { Badge } from '@/components/ui/Badge';
import type { FlowNode } from '../platform.types';
import { flowBranches, flowEnd, flowStart, paths } from '../platform.data';
import { enterAt } from '../enterAt';
import { ProductWindow } from './ProductWindow';
import { StrokeIcon } from './StrokeIcon';
import { WindowMark } from './WindowMark';

const badgeLabel = { code: 'Code', ai: 'AI', person: 'Person' } as const;

const node =
  'plat-node relative flex items-center gap-[9px] rounded-xl bg-white px-2.5 py-2 shadow-[0_0_0_1px_#edebe7,0_8px_18px_-12px_#24221638]';
// Branch nodes stack icon and badge over the text once the canvas is narrow.
const branchNode =
  '@max-[480px]:grid @max-[480px]:grid-cols-[auto_minmax(0,1fr)_auto] @max-[480px]:gap-y-1.5';
const canvasDots =
  'bg-[#fbfaf8] bg-[radial-gradient(circle,rgba(15,14,10,0.07)_1px,transparent_1.4px)] bg-size-[16px_16px]';
const flowStep = (i: number) => enterAt(1.3 + i * 0.3, 0.45);

function FlowNodeCard({
  data,
  branch = false,
}: {
  readonly data: FlowNode;
  readonly branch?: boolean;
}) {
  return (
    <>
      <span
        className={`grid size-7 flex-none place-items-center rounded-lg bg-white shadow-[0_0_0_1px_#edebe7] ${branch ? '@max-[480px]:col-start-1 @max-[480px]:row-start-1' : ''}`}
      >
        {data.logo ? (
          <img
            src={data.logo}
            alt=""
            width="18"
            height="18"
            className="size-[18px] rounded-[4px]"
          />
        ) : (
          <StrokeIcon d={data.icon} className="size-4" />
        )}
      </span>
      <span
        className={`min-w-0 flex-1 ${branch ? '@max-[480px]:col-span-full @max-[480px]:row-start-2' : ''}`}
      >
        <b className="block text-[12.5px] font-semibold leading-[1.25]">{data.title}</b>
        <small className="block text-[11px] leading-[1.3] text-mute">{data.detail}</small>
      </span>
      {data.badge && (
        <span className={branch ? '@max-[480px]:col-start-3 @max-[480px]:row-start-1' : 'contents'}>
          <Badge kind={data.badge}>{badgeLabel[data.badge]}</Badge>
        </span>
      )}
    </>
  );
}

// Wrenly Loom composing a workflow: the brief in a chat on the left, the generated steps on a canvas.
export function LoomWindow() {
  return (
    <ProductWindow className="h-[calc(100%-104px)] flex-row max-[640px]:flex-col">
      <div className="flex w-[40%] flex-col gap-3 border-r border-[#f0eeea] p-4 max-[640px]:w-auto max-[640px]:border-r-0 max-[640px]:border-b max-[640px]:border-line">
        <div className="flex items-center gap-2 text-[13.5px] font-semibold leading-[1.2]">
          <WindowMark className="size-[22px] rounded-[6px]" />
          Workflow Composer
        </div>
        <p
          className="plat-in max-w-[94%] self-end rounded-[14px_14px_4px] bg-[#f2efe4] px-3 py-2.5 text-ink-2"
          style={enterAt(0.15)}
        >
          When a customer flags a card charge, confirm who they are and run our fraud checks. Refund
          anything below $400. Route the rest to an analyst.
        </p>
        <div
          className="plat-in max-w-[96%] rounded-[14px_14px_14px_4px] bg-[#f6f5f2] px-3 py-2.5"
          style={enterAt(0.9)}
        >
          <p>
            Plan ready: six steps, and only the reply needs AI. Should refunds above $400 wait for
            sign-off?
          </p>
          <span className="mt-2 inline-flex rounded-full bg-[#f2f0fa] px-2.5 py-[5px] text-[12px] font-semibold leading-[1.2] text-[#6a60a8]">
            Yes, an analyst signs off
          </span>
        </div>
        <div className="mt-auto flex items-end justify-between gap-2.5 rounded-xl py-2 pr-2 pl-3 text-[12.5px] shadow-[inset_0_0_0_1px_var(--color-line-2)] max-[640px]:mt-1">
          Request an edit…
          <span className="grid size-[26px] flex-none place-items-center rounded-full bg-ink-2 text-white">
            <StrokeIcon d={paths.arrowUp} className="size-3.5" />
          </span>
        </div>
      </div>

      <div className={`@container flex min-w-0 flex-1 flex-col px-4 py-3.5 ${canvasDots}`}>
        <div className="flex items-center justify-between gap-2.5">
          <b className="text-[13.5px] font-semibold leading-[1.2]">Charge dispute flow</b>
          <span className="rounded-full bg-white px-[9px] py-1 text-[11.5px] font-semibold leading-[1.2] shadow-[0_0_0_1px_var(--color-line)]">
            Draft · 6 nodes
          </span>
        </div>
        <div className="plat-flow my-auto flex flex-col items-center gap-4 py-2.5 max-[1023px]:mt-4 max-[1023px]:mb-0">
          {flowStart.map((data, i) => (
            <div
              key={data.title}
              className={`plat-in w-[min(100%,300px)] ${node}`}
              style={flowStep(i)}
            >
              <FlowNodeCard data={data} />
            </div>
          ))}
          <div
            className="plat-in plat-split relative my-3 grid w-full grid-cols-2 gap-2.5"
            style={flowStep(3)}
          >
            {flowBranches.map((data) => (
              <div key={data.title} className={`${node} ${branchNode}`}>
                <FlowNodeCard data={data} branch />
              </div>
            ))}
          </div>
          <div className={`plat-in w-[min(100%,300px)] ${node}`} style={flowStep(4)}>
            <FlowNodeCard data={flowEnd} />
          </div>
        </div>
      </div>
    </ProductWindow>
  );
}
