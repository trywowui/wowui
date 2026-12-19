import { Logo } from '@/components/brand/Logo';
import { paths, runSteps } from '../platform.data';
import { enterAt } from '../enterAt';
import { ProductWindow } from './ProductWindow';
import { StrokeIcon } from './StrokeIcon';
import { WindowMark } from './WindowMark';

const bubble = 'px-3 py-2.5';
const systemChip =
  'ml-auto inline-flex items-center gap-[5px] whitespace-nowrap rounded-full bg-paper-2 px-2 py-0.5 text-[11.5px] max-[640px]:text-[11px]';
const closedPill =
  "ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#f5f4ec] px-2.5 py-1 text-[12px] font-semibold leading-[1.2] text-[#727147] before:size-1.5 before:rounded-full before:bg-current before:content-['']";

// Wrenly Answer at work: a customer asks for a refund and the agent runs the steps and replies.
export function AnswerWindow() {
  return (
    <ProductWindow className="h-fit max-h-[calc(100%-128px)] max-[1023px]:max-h-none">
      <div className="flex items-center gap-3.5 border-b border-[#f0eeea] px-4 py-3">
        <Logo size={16} />
        <span className="flex items-center gap-1 text-[12.5px]">
          Logs
          <StrokeIcon d={paths.chevron} className="size-3 -rotate-90" />
          <b>Billing refund</b>
        </span>
        <span className={closedPill}>Closed</span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <img
            src="./media/people/nora-ellis.webp"
            alt=""
            width="34"
            height="34"
            className="size-[34px] rounded-full object-cover"
          />
          <span>
            <b className="block text-[13.5px] font-semibold leading-[1.2]">Nora E.</b>
            <small className="block text-[12px] text-mute">Team plan · In-app chat</small>
          </span>
        </div>

        <p
          className={`plat-in max-w-[88%] rounded-[14px_14px_14px_4px] bg-paper-2 ${bubble}`}
          style={enterAt(0.15)}
        >
          Hello, my card was billed for five seats but only two people use them. Could you refund
          the other three?
        </p>

        <div className="rounded-[14px] px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--color-line)]">
          <div className="mb-1 flex items-center gap-1.5 text-[12.5px] font-semibold leading-[1.2]">
            <StrokeIcon d={paths.bolt} className="size-3.5 text-brand-ink" />
            <b>Billing refunds</b>
            <span className="ml-auto text-[11.5px]">v9</span>
          </div>
          <ol>
            {runSteps.map((step, i) => (
              <li
                key={step.label}
                className="plat-in flex items-center gap-2 py-[5px] text-[12.5px]"
                style={enterAt(0.5 + i * 0.45, 0.4)}
              >
                <span
                  className="plat-pop grid size-[18px] flex-none place-items-center rounded-full bg-brand"
                  style={enterAt(0.75 + i * 0.45)}
                >
                  <StrokeIcon d={paths.check} strokeWidth={2.8} className="size-[11px]" />
                </span>
                {step.label}
                <span className={systemChip}>
                  {step.logo ? (
                    <img
                      src={step.logo}
                      alt=""
                      width="14"
                      height="14"
                      className="size-[13px] rounded-[3px]"
                    />
                  ) : (
                    <StrokeIcon d={step.icon} className="size-[13px]" />
                  )}
                  {step.system}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div
          className={`plat-in max-w-[92%] self-end rounded-[14px_14px_4px] bg-[#f3f0e3] ${bubble}`}
          style={enterAt(2.5)}
        >
          <span className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold leading-[1.2]">
            <WindowMark className="size-[18px] rounded-[5px]" />
            Wrenly
          </span>
          <p>
            All set, Nora. The three unused seats are refunded, $87.00 in total. Your two active
            seats stay on the Team plan, renewing on 3 March.
          </p>
          <span className="mt-1.5 inline-flex items-center gap-[5px] rounded-full bg-white px-[9px] py-[3px] text-[11.5px] font-semibold leading-[1.3] text-[#6e6d2c]">
            <StrokeIcon d={paths.check} strokeWidth={2.6} className="size-3" />
            Refunded $87.00
          </span>
        </div>

        <div
          className="plat-in mt-auto flex flex-wrap items-center gap-2 text-[12px]"
          style={enterAt(2.9)}
        >
          <b className="font-semibold">Closed in 14.2s</b>
          <span>Your team never had to step in.</span>
        </div>
      </div>
    </ProductWindow>
  );
}
