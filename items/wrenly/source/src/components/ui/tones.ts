export type Tone = 'mint' | 'sky' | 'gold' | 'lilac' | 'peach' | 'sand' | 'ink' | 'white';

// Tailwind needs whole class names, so each tone maps to literal classes.
export const toneBg: Record<Tone, string> = {
  mint: 'bg-tone-mint [--tone:var(--color-tone-mint)]',
  sky: 'bg-tone-sky [--tone:var(--color-tone-sky)]',
  gold: 'bg-tone-gold [--tone:var(--color-tone-gold)]',
  lilac: 'bg-tone-lilac [--tone:var(--color-tone-lilac)]',
  peach: 'bg-tone-peach [--tone:var(--color-tone-peach)]',
  sand: 'bg-tone-sand [--tone:var(--color-tone-sand)]',
  ink: 'bg-tone-ink text-brand [--tone:var(--color-tone-ink)]',
  white: 'bg-white [--tone:var(--color-white)]',
};
