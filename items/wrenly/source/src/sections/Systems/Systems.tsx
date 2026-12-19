import type { CSSProperties } from 'react';
import { AppTile } from '@/components/ui/AppTile';
import { Container } from '@/components/ui/Container';
import type { Tone } from '@/components/ui/tones';
import './Systems.effects.css';

// Each tile starts scattered at (x, y) with a tilt, then snaps into the row when the wire scrolls into view.
interface ScatteredApp {
  readonly app: string;
  readonly tone: Tone;
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

const apps: readonly ScatteredApp[] = [
  { app: 'cirrus', tone: 'sky', x: -140, y: -60, r: -14 },
  { app: 'helmdesk', tone: 'mint', x: -60, y: 70, r: 10 },
  { app: 'paylane', tone: 'lilac', x: -20, y: -90, r: -6 },
  { app: 'keyport', tone: 'sand', x: 30, y: 60, r: 16 },
  { app: 'servio', tone: 'mint', x: 70, y: -50, r: -12 },
  { app: 'ledgra', tone: 'sky', x: 110, y: 80, r: 8 },
  { app: 'chorus', tone: 'peach', x: 150, y: -70, r: 18 },
];

const scatter = ({ x, y, r }: ScatteredApp, i: number) =>
  ({
    '--x': `${x}px`,
    '--y': `${y}px`,
    '--r': `${r}deg`,
    transitionDelay: `${i * 70}ms`,
  }) as CSSProperties;

export function Systems() {
  return (
    <section className="pb-28 pt-24 max-[760px]:pb-[72px]" id="systems">
      <Container>
        <p className="rv mx-auto max-w-[940px] text-center text-[clamp(30px,4.2vw,54px)] font-semibold leading-[1.08] tracking-[-0.038em] text-balance">
          Your most important work touches five systems.{' '}
          <span className="text-mute-2">
            It's far too important to trust to an AI that guesses.
          </span>
        </p>
        <div
          className="sys-snap relative isolate mx-auto mt-[72px] flex w-fit justify-center gap-3.5 max-[760px]:mt-12 max-[760px]:gap-1.5"
          data-snap=""
          aria-hidden="true"
        >
          {apps.map((item, i) => (
            <span key={item.app} className="sys-tile flex" style={scatter(item, i)}>
              <AppTile
                tone={item.tone}
                src={`./media/apps/${item.app}.svg`}
                sizeClassName="size-[76px] rounded-[22px] max-[760px]:size-10 max-[760px]:rounded-xl"
              />
            </span>
          ))}
        </div>
        <p className="rv mt-14 text-center text-[20px] font-medium leading-[1.4] text-ink-2 max-[760px]:mt-10 max-[760px]:text-[18px]">
          Wrenly automates the work between them, and runs it the same way on every pass.
        </p>
      </Container>
    </section>
  );
}
