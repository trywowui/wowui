import { useEffect, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import './Navbar.effects.css';
import { Logo } from '@/components/brand/Logo';
import { LoomLogo } from '@/components/brand/LoomLogo';
import { Button } from '@/components/ui/Button';
import { MenuLink } from './MenuLink';
import { productLinks, resourceLinks, solutionLinks, topLinks } from './navbar.data';
import type { NavLinkItem } from './navbar.types';

type MenuId = 'product' | 'solutions' | 'resources';

// Top-level link or dropdown trigger: grey text that darkens and gains a gold underline on hover or when open.
const navLink =
  'inline-flex h-[38px] cursor-pointer items-center gap-1 px-[11px] text-[15px] leading-none font-medium whitespace-nowrap ' +
  'text-ink-2 underline decoration-transparent decoration-2 underline-offset-[7px] transition-[text-decoration-color,color] ' +
  'duration-150 ease-[ease] hover:text-ink hover:decoration-brand aria-expanded:text-ink aria-expanded:decoration-brand ' +
  'group-hover/item:text-ink group-hover/item:decoration-brand';
const card =
  'rounded-2xl bg-white shadow-[0_0_0_1px_var(--color-line),0_28px_56px_-24px_#0f0e0a4d]';
const feature =
  'group/feat grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3.5 rounded-xl py-3.5 pr-4 pl-3.5 ' +
  'bg-[linear-gradient(120deg,#f1eeff,#f6f4ff_45%,#f6f4ee)] shadow-[inset_0_0_0_1px_#e4defa] transition-shadow ' +
  'duration-200 hover:shadow-[inset_0_0_0_1px_#c9bef5]';
const burger =
  'hidden size-[34px] place-items-center rounded-[4px] border border-stamp bg-white text-ink shadow-[0_0_0_#000] ' +
  'transition-[transform,box-shadow] duration-[140ms] ease-out-soft hover:-translate-x-0.5 hover:-translate-y-0.5 ' +
  'hover:shadow-[3px_3px_0_#000] active:translate-0 active:shadow-[0_0_0_#000] max-[1080px]:grid max-[480px]:size-8';
const mobileRow =
  'flex cursor-pointer list-none items-center justify-between px-1 py-4 text-lg font-semibold leading-[1.2]';
const mobileList =
  'flex flex-col pb-2.5 pl-2 text-ink-2 [&>a]:flex [&>a]:items-center [&>a]:gap-2.5 [&>a]:px-1 [&>a]:py-2.5 ' +
  '[&>a]:text-base [&>a]:leading-[1.2] [&>a]:font-medium';
const mobilePanel =
  'absolute inset-x-0 top-full max-h-[calc(100dvh-var(--nav-h))] overflow-y-auto bg-paper px-4 pt-1 pb-6 ' +
  'shadow-[0_1px_0_var(--color-line),0_24px_40px_-24px_#0f0e0a4d]';

function Icon({
  className,
  children,
}: {
  readonly className: string;
  readonly children: ReactNode;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const chevron = <path d="M6 9l6 6 6-6" />;

interface NavMenuProps {
  readonly id: MenuId;
  readonly label: string;
  readonly open: boolean;
  readonly onToggle: (id: MenuId) => void;
  readonly children: ReactNode;
}

// Desktop dropdown: opens on hover and keyboard focus, and stays open after a click on its trigger.
function NavMenu({ id, label, open, onToggle, children }: NavMenuProps) {
  return (
    <div className="nav-item group/item relative" data-open={open || undefined}>
      <button
        type="button"
        className={navLink}
        aria-expanded={open}
        aria-controls={`nav-${id}`}
        onClick={() => {
          onToggle(id);
        }}
      >
        {label}
        <Icon className="size-[18px] opacity-60 transition-transform duration-200 group-hover/item:rotate-180 group-data-open/item:rotate-180">
          {chevron}
        </Icon>
      </button>
      <div className="nav-panel absolute top-full -left-2.5 z-70 pt-3" id={`nav-${id}`}>
        {children}
      </div>
    </div>
  );
}

function MobileGroup({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}) {
  return (
    <details className="group/acc border-b border-line" name="nav-mobile">
      <summary className={`${mobileRow} [&::-webkit-details-marker]:hidden`}>
        {label}
        <Icon className="size-[18px] text-mute transition-transform duration-200 ease-[ease] group-open/acc:rotate-180">
          {chevron}
        </Icon>
      </summary>
      <div className={mobileList}>{children}</div>
    </details>
  );
}

const linksOf = (links: readonly NavLinkItem[]) =>
  links.map(({ href, label }) => (
    <a key={label} href={href}>
      {label}
    </a>
  ));

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!(e.target as Element).closest('.nav-item')) setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpenMenu(null);
      setMobileOpen(false);
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    document.body.style.overflow = 'hidden';
    const wide = window.matchMedia('(min-width: 961px)');
    const onWide = () => {
      if (wide.matches) setMobileOpen(false);
    };
    wide.addEventListener('change', onWide);
    return () => {
      document.body.style.overflow = '';
      wide.removeEventListener('change', onWide);
    };
  }, [mobileOpen]);

  const toggleMenu = (id: MenuId) => {
    setOpenMenu((open) => (open === id ? null : id));
  };
  const closeMobileOnLink = (e: ReactMouseEvent) => {
    if ((e.target as Element).closest('a')) setMobileOpen(false);
  };

  const surface = mobileOpen ? 'bg-paper' : scrolled ? 'bg-[#faf9f6db]' : 'bg-transparent';
  const raised = mobileOpen || scrolled ? 'shadow-[0_1px_0_var(--color-line)]' : '';
  const blur = scrolled ? 'backdrop-blur-[14px] backdrop-saturate-[1.4]' : '';

  return (
    <header
      className={`fixed inset-x-0 top-[var(--banner-h)] z-60 font-sans text-[17px] leading-[1.55] text-ink antialiased transition-[background,box-shadow,top] duration-[250ms] ease-[ease] ${surface} ${raised} ${blur}`}
    >
      <div className="mx-auto flex h-[var(--nav-h)] max-w-[1200px] items-center gap-6 px-6 max-[1080px]:justify-between max-[480px]:px-4">
        <a href="#" className="flex-none" aria-label="Wrenly home">
          <Logo filled />
        </a>
        <nav className="mr-auto flex items-center gap-0.5 max-[1080px]:hidden" aria-label="Main">
          <NavMenu id="product" label="Product" open={openMenu === 'product'} onToggle={toggleMenu}>
            <div className={`${card} w-[440px] p-2.5`}>
              <a
                className={feature}
                href="#platform"
                aria-label="Loom: describe a workflow and the agent writes it as code."
              >
                <span>
                  <b className="flex items-center gap-2.5 text-[16.5px] leading-[1.2] font-semibold tracking-[-0.01em] text-ink">
                    <LoomLogo size={26} />
                    <em className="rounded-[4px] bg-brand px-1.5 pt-0.5 pb-px text-[10.5px] leading-[1.4] font-bold tracking-[0.04em] text-black uppercase not-italic">
                      Beta
                    </em>
                  </b>
                  <span className="mt-2 block text-sm leading-[1.4] text-mute">
                    Describe a workflow and Loom writes it as code.
                  </span>
                </span>
                <Icon className="size-[18px] text-mute transition-[transform,color] duration-200 group-hover/feat:translate-x-[3px] group-hover/feat:text-ink">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </Icon>
              </a>
              <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)] gap-0.5">
                {productLinks.map((item) => (
                  <MenuLink key={item.label} {...item} />
                ))}
              </div>
            </div>
          </NavMenu>
          <NavMenu
            id="solutions"
            label="Solutions"
            open={openMenu === 'solutions'}
            onToggle={toggleMenu}
          >
            <div className={`${card} w-[360px] p-2`}>
              {solutionLinks.map((item) => (
                <MenuLink key={item.label} {...item} />
              ))}
            </div>
          </NavMenu>
          {topLinks.map(({ href, label }) => (
            <a key={label} href={href} className={navLink}>
              {label}
            </a>
          ))}
          <NavMenu
            id="resources"
            label="Resources"
            open={openMenu === 'resources'}
            onToggle={toggleMenu}
          >
            <div className={`${card} grid w-[400px] grid-cols-2 p-2`}>
              {resourceLinks.map((item) => (
                <MenuLink key={item.label} {...item} />
              ))}
            </div>
          </NavMenu>
        </nav>
        <div className="flex flex-none items-center gap-2">
          <a href="#demo" className={`${navLink} max-[1080px]:hidden`}>
            Log in
          </a>
          <Button
            href="#demo"
            size="sm"
            className="max-[480px]:px-3 max-[480px]:py-[5px] max-[480px]:text-[15px]"
          >
            Get a demo
          </Button>
          <button
            type="button"
            className={burger}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            aria-controls="nav-mobile"
            onClick={() => {
              setMobileOpen((open) => !open);
            }}
          >
            <Icon className="size-[18px]">
              {mobileOpen ? (
                <path d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </Icon>
          </button>
        </div>
      </div>
      <div className={mobilePanel} id="nav-mobile" hidden={!mobileOpen} onClick={closeMobileOnLink}>
        <MobileGroup label="Product">
          <a href="#platform">
            <LoomLogo size={22} />
          </a>
          {linksOf(productLinks)}
        </MobileGroup>
        <MobileGroup label="Solutions">{linksOf(solutionLinks)}</MobileGroup>
        {topLinks.map(({ href, label }) => (
          <a key={label} href={href} className={`${mobileRow} border-b border-line`}>
            {label}
          </a>
        ))}
        <MobileGroup label="Resources">{linksOf(resourceLinks)}</MobileGroup>
        <div className="mt-[18px] grid grid-cols-2 gap-2.5">
          <Button href="#demo" variant="ghost">
            Log in
          </Button>
          <Button href="#demo">Get a demo</Button>
        </div>
      </div>
    </header>
  );
}
