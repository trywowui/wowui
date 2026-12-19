import { Container } from '@/components/ui/Container';
import { ArrowRight } from '@/components/ui/icons';

interface Story {
  readonly company: string;
  readonly logo: string;
  readonly quote: string;
  readonly name: string;
  readonly role: string;
  readonly photo: string;
  readonly figure: string;
  readonly result: string;
  readonly wide?: boolean;
}

const stories: readonly Story[] = [
  {
    company: 'Vantwatch',
    logo: './media/customers/vantwatch.svg',
    quote:
      "I worry less at night since I can read the answers and know we're giving people the right things.",
    name: 'Daniel Brennan',
    role: 'VP of Global Support, Vantwatch',
    photo: './media/people/daniel-brennan.webp',
    figure: '47%',
    result: 'of 6,200 monthly queries deflected, with CSAT kept at 98%',
    wide: true,
  },
  {
    company: 'Carewell',
    logo: './media/customers/carewell.svg',
    quote: "Wrenly took the routine questions off our Customer Care team's plate.",
    name: 'Hannah Moreau',
    role: 'COO, Carewell',
    photo: './media/people/hannah-moreau.webp',
    figure: '28% → 81%',
    result: 'self-service, with zero extra hires',
  },
  {
    company: 'Emberline',
    logo: './media/customers/emberline.svg',
    quote: 'With Wrenly, I believe our help center is the finest in all of software.',
    name: 'Amara Nwosu',
    role: 'Senior CX Designer, Emberline',
    photo: './media/people/amara-nwosu.webp',
    figure: '712%',
    result: 'return on what we spent on Wrenly',
  },
];

const compareLinks = ['See the comparison', 'Weigh other options'];

const cardBase =
  'group rv flex flex-col rounded-[22px] bg-white p-[22px] shadow-[0_0_0_1px_var(--color-line)] max-[760px]:rounded-3xl';
// Lift on hover. delay-0 drops the reveal delay so hover reacts at once, as in the original.
const cardHover = [
  'transition-[transform,box-shadow] delay-0 duration-[250ms] ease-[ease] hover:-translate-y-[3px]',
  'hover:shadow-[0_0_0_1px_var(--color-line-2),0_24px_40px_-28px_#0f0e0a59]',
].join(' ');
// The featured story spans both columns: logo and quote on the left, person and figure on the right.
const wideCard = [
  'col-span-full grid grid-cols-[minmax(0,1fr)_320px] items-start gap-x-12 px-[34px] py-[30px]',
  '[grid-template-areas:"logo_side"_"q_side"] max-[1080px]:grid-cols-[minmax(0,1fr)_260px] max-[1080px]:gap-x-8',
  'max-[760px]:grid-cols-[minmax(0,1fr)] max-[760px]:[grid-template-areas:"logo"_"q"_"side"]',
].join(' ');
const wideSide = [
  'flex flex-col self-stretch pl-8 shadow-[inset_1px_0_0_var(--color-line)] [grid-area:side]',
  'max-[760px]:mt-[18px] max-[760px]:pl-0 max-[760px]:pt-[18px] max-[760px]:shadow-[inset_0_1px_0_var(--color-line)]',
].join(' ');
const quoteStyle = {
  wide: 'mt-[18px] text-[clamp(24px,2.6vw,34px)] leading-[1.2] tracking-[-0.025em] [grid-area:q]',
  normal: 'mt-4 text-[17px] leading-[1.38] tracking-[-0.01em]',
};

function StoryCard({ story }: { readonly story: Story }) {
  const { wide } = story;
  return (
    <a className={`${cardBase} ${cardHover} ${wide ? wideCard : ''}`} href="#customers">
      <img
        className={`w-auto max-w-[140px] object-contain object-left brightness-0 ${wide ? 'h-6 [grid-area:logo]' : 'h-5'}`}
        src={story.logo}
        alt={story.company}
        loading="lazy"
        decoding="async"
      />
      <p className={`font-medium ${wide ? quoteStyle.wide : quoteStyle.normal}`}>“{story.quote}”</p>
      <span className={wide ? wideSide : 'contents'}>
        <span
          className={`mb-4 flex items-center gap-2.5 text-[13px] leading-[1.35] text-mute ${wide ? '' : 'mt-4'}`}
        >
          <img
            className="size-9 flex-none rounded-full object-cover"
            src={story.photo}
            alt=""
            width="44"
            height="44"
            loading="lazy"
            decoding="async"
          />
          <span>
            <b className="block font-semibold text-ink">{story.name}</b>
            {story.role}
          </span>
        </span>
        <span className="mt-auto grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 border-t border-line pt-3.5">
          <b
            className={`whitespace-nowrap font-semibold leading-none tracking-[-0.035em] ${wide ? 'text-[30px]' : 'text-[22px]'}`}
          >
            {story.figure}
          </b>
          <span className="text-[13px] leading-[1.3]">{story.result}</span>
          <ArrowRight className="size-4 flex-none transition-transform duration-200 ease-[ease] group-hover:translate-x-[3px]" />
        </span>
      </span>
    </a>
  );
}

const compareLink = [
  'group inline-flex items-center gap-1.5 rounded-full border border-line-2 bg-white px-6 py-3 text-[15px] font-semibold',
  'leading-[1.2] transition-all duration-200 ease-[ease] hover:-translate-y-0.5 hover:border-brand hover:bg-brand-soft',
  'hover:shadow-[0_8px_20px_-10px_#24221633]',
].join(' ');

const allStories =
  'inline-flex flex-none items-center gap-1.5 pb-2 text-[15.5px] font-semibold leading-[1.2] underline decoration-brand decoration-2 underline-offset-[6px]';

export function Proof() {
  return (
    <section className="pb-[72px] pt-16" id="customers">
      <Container>
        <div className="rv mb-6 flex items-end justify-between gap-x-10 gap-y-4 max-[760px]:mb-7 max-[760px]:flex-col max-[760px]:items-start">
          <p className="max-w-[760px] text-[clamp(26px,2.8vw,36px)] font-semibold leading-[1.1] tracking-[-0.03em] text-balance">
            Relied on for work that has to be right.
          </p>
          <a className={allStories} href="#customers">
            Every customer story
            <ArrowRight className="size-4 flex-none" />
          </a>
        </div>
        <div className="grid grid-cols-2 gap-3.5 max-[760px]:grid-cols-1">
          {stories.map((story) => (
            <StoryCard key={story.company} story={story} />
          ))}
        </div>
        <div className="rv mt-8 flex flex-wrap justify-center gap-3">
          {compareLinks.map((label) => (
            <a key={label} href="#why" className={compareLink}>
              {label}
              <ArrowRight className="size-4 flex-none transition-transform duration-200 ease-[ease] group-hover:translate-x-[3px]" />
            </a>
          ))}
        </div>
      </Container>
    </section>
  );
}
