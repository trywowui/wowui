import { Container } from '@/components/ui/Container';

const customers = [
  { name: 'Quillmark', file: 'quillmark', width: 150, height: 32 },
  { name: 'Talentry', file: 'talentry', width: 104, height: 32 },
  { name: 'Brickway', file: 'brickway', width: 128, height: 32 },
  { name: 'Emberline', file: 'emberline', width: 176, height: 32 },
  { name: 'Vantwatch', file: 'vantwatch', width: 180, height: 32 },
  { name: 'Linkforge', file: 'linkforge', width: 124, height: 32 },
  { name: 'Stackwell', file: 'stackwell', width: 136, height: 32 },
];

const logo = 'h-auto max-h-7 w-auto max-w-[118px] object-contain brightness-0';

// Customer wordmarks under the hero, flattened to black.
export function Logos() {
  return (
    <section className="pb-10 text-center" aria-label="Customers">
      <Container>
        <p className="mb-5 text-[14px] font-medium text-mute">Relied on by support teams at</p>
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
          {customers.map(({ name, file, width, height }) => (
            <span key={name} className="flex h-9 items-center justify-center">
              <img
                src={`./media/customers/${file}.svg`}
                alt={name}
                width={width}
                height={height}
                loading="lazy"
                decoding="async"
                className={logo}
              />
            </span>
          ))}
        </div>
      </Container>
    </section>
  );
}
