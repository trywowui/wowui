import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Highlight } from '@/components/ui/Highlight';
import { Topo } from '@/components/ui/Topo';
import { HeroStage } from './HeroStage';
import { Icon } from './icons';
import { paths } from './paths';
import './Hero.effects.css';

const glow = 'pointer-events-none absolute h-[420px] rounded-full blur-[70px]';
const headline =
  'mt-3 max-w-[1120px] text-[clamp(44px,6.2vw,88px)] leading-[0.98] font-semibold tracking-[-0.048em] text-balance';
const headlineMobile =
  'max-[760px]:text-[min(40px,9.6vw)] max-[760px]:leading-[1.06] max-[760px]:tracking-[-0.04em]';
const lede =
  'mt-7 max-w-[660px] text-[clamp(18px,1.45vw,20px)] leading-[1.55] text-mute text-balance max-[760px]:mt-[22px] max-[760px]:text-[17px] max-[760px]:text-ink-2';
const ctaFull = 'max-[480px]:flex-[1_1_100%]';
const topoFade =
  '[mask-image:radial-gradient(ellipse_80%_70%_at_50%_35%,#000_30%,transparent_80%)]';

const trust = [
  { icon: paths.shield, label: 'SOC 2 audited' },
  { icon: paths.lock, label: 'Your data stays yours' },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-14 pb-24 max-[760px]:pt-9 max-[760px]:pb-16">
      <div
        className={`${glow} top-[60px] left-[-120px] w-[560px] bg-[#e6c23547] max-[760px]:opacity-45`}
      />
      <Topo className={`text-ink opacity-[0.09] max-[760px]:opacity-[0.04] ${topoFade}`} />
      <Container className="relative z-1 flex flex-col items-center text-center">
        <h1 className={`${headline} ${headlineMobile}`}>
          <span className="min-[720px]:block">Run your entire</span>{' '}
          <Highlight className="hero-mark whitespace-nowrap">customer operation.</Highlight>
        </h1>
        <p className={lede}>
          Wrenly is the AI operations platform for customer teams. It carries hard requests end to
          end, even in your legacy tools.
        </p>
        <div className="mt-[34px] flex flex-wrap justify-center gap-3 max-[480px]:w-full">
          <Button href="#demo" arrow className={ctaFull}>
            See a demo
          </Button>
          <Button href="#demo" variant="ghost" className={ctaFull}>
            Start free
          </Button>
        </div>
        <ul className="mt-[22px] flex flex-wrap justify-center gap-x-[22px] gap-y-2 text-[14px] text-mute">
          {trust.map(({ icon, label }) => (
            <li key={label} className="inline-flex items-center gap-[7px]">
              <Icon d={icon} className="size-4 text-brand-ink" />
              {label}
            </li>
          ))}
        </ul>
      </Container>
      <Container>
        <HeroStage />
      </Container>
      <div className={`${glow} top-[240px] right-[-140px] w-[520px] bg-[#6b4eff21]`} />
    </section>
  );
}
