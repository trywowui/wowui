import type { ReactNode } from 'react';
import './Closing.effects.css';
import { AppTile } from '@/components/ui/AppTile';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Topo } from '@/components/ui/Topo';
import type { Tone } from '@/components/ui/tones';

const panel =
  'rv relative isolate grid grid-cols-[1.25fr_1fr] items-center gap-10 overflow-hidden rounded-[40px] bg-brand px-16 py-[76px]';
const panelResponsive =
  'max-[1080px]:px-12 max-[1080px]:py-16 max-[960px]:grid-cols-1 max-[760px]:rounded-[28px] max-[760px]:px-[26px] max-[760px]:py-12';
const heading =
  'm-0 max-w-[13ch] text-[clamp(34px,4.6vw,60px)] font-semibold leading-[1.04] tracking-[-0.034em] text-balance';
const fullOnPhone = 'max-[480px]:flex-[1_1_100%]';

const bankIcon = (
  <svg
    className="size-8 text-brand"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 10h18L12 4zM5.5 10v8M9.8 10v8M14.2 10v8M18.5 10v8M3 20.5h18" />
  </svg>
);

const wrenMark = (
  <img
    src="./media/brand/wrenly-mark.svg"
    alt=""
    width="116"
    height="61"
    className="h-auto w-[46px] -scale-x-100 object-contain"
  />
);

// Floating stack: app tiles hold an app icon (src) or custom content.
const appTiles: readonly { tone: Tone; src?: string; content?: ReactNode }[] = [
  { tone: 'sky', src: './media/apps/cirrus.svg' },
  { tone: 'mint', src: './media/apps/helmdesk.svg' },
  { tone: 'ink', content: bankIcon },
  { tone: 'lilac', src: './media/apps/paylane.svg' },
  { tone: 'white', content: wrenMark },
  { tone: 'peach', src: './media/apps/chorus.svg' },
];

export function Closing() {
  return (
    <section className="pb-16 pt-10 max-[760px]:pt-6" id="demo">
      <Container>
        <div className={`${panel} ${panelResponsive}`}>
          <Topo className="text-ink opacity-10" />
          <div className="relative z-[1]">
            <h2 className={heading}>Hand us your messiest workflow.</h2>
            <p className="mt-[18px] max-w-[460px] text-[19px] text-[#3a3214]">
              Bring the task every tool has failed to automate. We will show Wrenly running it live.
            </p>
            <div className="mt-[34px] flex flex-wrap justify-start gap-3 max-[480px]:w-full">
              <Button href="#demo" variant="dark" arrow className={fullOnPhone}>
                See it live
              </Button>
              <Button href="#demo" variant="ghost" className={fullOnPhone}>
                Start free
              </Button>
            </div>
          </div>
          <div
            className="relative z-[1] grid -rotate-6 grid-cols-[repeat(3,84px)] justify-center gap-x-4 gap-y-[22px] max-[960px]:hidden"
            aria-hidden="true"
          >
            {appTiles.map(({ tone, src, content }) =>
              src ? (
                <AppTile
                  key={tone}
                  tone={tone}
                  src={src}
                  className="close-tile"
                  sizeClassName="size-[84px] rounded-[22px]"
                />
              ) : (
                <AppTile
                  key={tone}
                  tone={tone}
                  className="close-tile"
                  sizeClassName="size-[84px] rounded-[22px]"
                >
                  {content}
                </AppTile>
              ),
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
