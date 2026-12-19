import { Logo } from '@/components/brand/Logo';
import { Container } from '@/components/ui/Container';
import { footerColumns, legalLinks, socialLinks } from './footer.data';

const socialLink =
  'grid size-[34px] place-items-center rounded-[4px] text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line-2)] ' +
  'transition-[background,color] duration-150 hover:bg-white hover:text-ink';

export function Footer() {
  return (
    <footer className="bg-paper pt-[72px] pb-8 font-sans text-[15px] leading-[1.55] text-ink antialiased">
      <Container>
        <div className="flex flex-wrap justify-between gap-10">
          <div>
            <a href="#" aria-label="Wrenly home">
              <Logo />
            </a>
            <p className="mt-3.5 max-w-[280px] text-mute">
              AI agents and workflows that run the work behind every customer reply.
            </p>
            <ul className="mt-[18px] flex gap-1.5" aria-label="Follow Wrenly online">
              {socialLinks.map(({ href, label, path }) => (
                <li key={label}>
                  <a href={href} aria-label={label} className={socialLink}>
                    <svg
                      viewBox="0 0 256 256"
                      className="size-4"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d={path} />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-[repeat(4,minmax(130px,auto))] gap-10 max-[860px]:w-full max-[860px]:grid-cols-2 max-[860px]:gap-7">
            {footerColumns.map(({ title, links }) => (
              <div key={title} className="flex flex-col gap-2.5 text-mute">
                <b className="mb-1 text-sm leading-[1.2] font-semibold text-ink">{title}</b>
                {links.map(({ href, label }) => (
                  <a
                    key={label}
                    href={href}
                    className="transition-colors duration-200 hover:text-ink"
                  >
                    {label}
                  </a>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-14 flex flex-wrap justify-between gap-x-6 gap-y-3 border-t border-line pt-6 text-[14px] text-mute">
          <span>© 2026 Wrenly Labs Inc. Portland and Dublin</span>
          <span>
            {legalLinks.map(({ href, label }) => (
              <a key={label} href={href} className="ml-[18px] first:ml-0 hover:text-ink">
                {label}
              </a>
            ))}
          </span>
        </div>
      </Container>
    </footer>
  );
}
