import { brand, type BrandLogo } from '../brand';

/**
 * The logo slot used by the beam (app header) and the sign-in header. With no
 * logo chosen it renders the plain wordmark "lintel" in the display face, the
 * same type the header used before. With brand.logo set it renders that SVG
 * from web/public/brand/ at 24px high; the image carries the product name as
 * its text alternative. The logo prop exists for tests and previews.
 */
export function BrandMark({ logo = brand.logo }: { logo?: BrandLogo | null }) {
  if (logo) {
    return <img src={logo.src} width={logo.width} height={logo.height} alt={brand.name} className="block h-24 w-auto" />;
  }
  return (
    <span className="inline-flex items-center text-on-beam">
      <span className="lt-display text-[21px] leading-none font-heavy tracking-[-0.01em]">{brand.wordmark}</span>
    </span>
  );
}
