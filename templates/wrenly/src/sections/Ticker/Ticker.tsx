import { tasks } from './ticker.data';

// The track holds the list twice and slides by half its width, so the loop has no seam.
// Chips use side margins (not list padding) so each copy ends with the same half gap it starts with.
const TRACK =
  'flex w-max in-[.anim]:animate-[pv-marquee_50s_linear_infinite] group-hover:[animation-play-state:paused] ' +
  'motion-reduce:w-auto motion-reduce:flex-wrap motion-reduce:justify-center';
const LIST = 'flex motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-3';
const CHIP =
  'mx-1.5 inline-flex h-12 items-center gap-2.5 whitespace-nowrap rounded-full bg-paper pl-2 pr-3 ' +
  'text-[15px] font-medium leading-none text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]';

function TaskList({ hidden = false }: { readonly hidden?: boolean }) {
  return (
    <ul
      className={`${LIST} ${hidden ? 'motion-reduce:hidden' : ''}`}
      aria-hidden={hidden || undefined}
    >
      {tasks.map((task) => (
        <li key={task.label} className={CHIP}>
          <span className="grid size-8 place-items-center rounded-[10px] bg-white shadow-[0_1px_2px_#0f0e0a1f]">
            {task.app ? (
              <img
                src={task.app}
                alt=""
                width="20"
                height="20"
                loading="lazy"
                className="size-5 rounded-[5px]"
              />
            ) : (
              task.glyph
            )}
          </span>
          {task.label}
          <span className="grid size-5 place-items-center rounded-full bg-brand">
            <svg
              className="size-3"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Ticker() {
  return (
    <section
      className="group border-y border-line bg-white py-9"
      aria-label="Workflows live on Wrenly right now"
    >
      <p className="pb-[18px] text-center text-[14px] font-semibold leading-none text-mute">
        Live on Wrenly right now
      </p>
      <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
        <div className={TRACK}>
          <TaskList />
          <TaskList hidden />
        </div>
      </div>
    </section>
  );
}
