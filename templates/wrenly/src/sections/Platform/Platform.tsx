import './Platform.effects.css';
import { Container } from '@/components/ui/Container';
import { Pillars } from './components/Pillars';
import { ProductShowcase } from './components/ProductShowcase';

const title =
  'text-[clamp(34px,3.9vw,56px)] font-semibold leading-[1.04] tracking-[-0.034em] text-balance max-[760px]:text-[min(34px,8.4vw)]';

export function Platform() {
  return (
    <section id="platform" className="py-28 max-[760px]:pt-10 max-[760px]:pb-[72px]">
      <Container>
        {/* Wider and tighter than the shared SectionHead: two long lines over the product tabs. */}
        <div className="rv mx-auto mb-10 max-w-[1120px] text-center">
          <h2 className={title}>
            <span className="block">Agents that know each person.</span> Workflows that run right on
            every pass.
          </h2>
          <p className="mx-auto mt-[18px] max-w-[600px] text-[18px] text-mute text-pretty">
            Wrenly Answer puts a personal agent in front of every customer and teammate to reply,
            act and close. Wrenly Loom writes and runs the workflows and agents underneath.
          </p>
        </div>
        <ProductShowcase />
        <Pillars />
      </Container>
    </section>
  );
}
