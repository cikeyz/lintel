/**
 * The brand slot: the one place the app reads its name and logo from. The
 * files live in web/public/brand/ (served at /brand/), next to the favicons,
 * the app icons and the web manifest. Until a logo is chosen, logo stays null
 * and BrandMark sets the plain wordmark in the display face; no symbol is drawn.
 * Drop-in steps: docs/04-ui/design-language.md, section "Theme and brand swap".
 */
export type BrandLogo = {
  /** Path under web/public, for example '/brand/logo-on-beam.svg'. */
  src: string;
  /** Intrinsic size of the SVG viewBox; the header sets it 24px high. */
  width: number;
  height: number;
};

export const brand: { name: string; wordmark: string; logo: BrandLogo | null } = {
  name: 'Lintel',
  wordmark: 'lintel',
  logo: { src: '/brand/logo-on-beam.svg', width: 508, height: 140 },
};
