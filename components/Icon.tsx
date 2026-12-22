import { CircleCheck, CircleX, TriangleExclamationPoint, type LucideIcon } from 'lucide-react';
import logoOnDark from '@/brand/logo/panoplie-logo-small-on-dark.svg';
import logoOnDark2x from '@/brand/logo/panoplie-logo-small-on-dark-2x.svg';
import logoOnLight from '@/brand/logo/panoplie-logo-small-on-light.svg';
import logoOnLight2x from '@/brand/logo/panoplie-logo-small-on-light-2x.svg';
import stackedLogoOnDark from '@/brand/logo/panoplie-logo-stacked-small-on-dark.svg';
import stackedLogoOnDark2x from '@/brand/logo/panoplie-logo-stacked-small-on-dark-2x.svg';
import stackedLogoOnLight from '@/brand/logo/panoplie-logo-stacked-small-on-light.svg';
import stackedLogoOnLight2x from '@/brand/logo/panoplie-logo-stacked-small-on-light-2x.svg';
import { i18n } from '@/utils/i18n';
import { logoShapes, logoViewBox } from '@/utils/logo';

interface IconProps {
  icon: LucideIcon;
  small?: boolean;
  large?: boolean;
  filled?: boolean;
}

// The icon repeats the status, so that color is never the only cue.
export const statusIcons = { pass: CircleCheck, warn: TriangleExclamationPoint, fail: CircleX };

export function Icon({ icon: Glyph, small = false, large = false, filled = false }: IconProps) {
  return (
    <Glyph
      className={small ? 'icon icon--small' : large ? 'icon icon--large' : 'icon'}
      fill={filled ? 'currentColor' : 'none'}
      strokeWidth={1.75}
      aria-hidden="true"
      focusable="false"
    />
  );
}

interface LogoProps {
  inline?: boolean;
  large?: boolean;
}

export function Logo({ inline = false, large = false }: LogoProps) {
  const size = inline ? 'inline' : large ? 'large' : null;
  return (
    <svg
      className={size === null ? 'logo' : `logo logo--${size}`}
      viewBox={logoViewBox}
      aria-hidden="true"
      focusable="false"
    >
      {logoShapes.map(({ path, fill }) => (
        <path key={path} d={path} fill={fill} />
      ))}
    </svg>
  );
}

const fullLogos = [
  { theme: 'light', image: logoOnLight, image2x: logoOnLight2x },
  { theme: 'dark', image: logoOnDark, image2x: logoOnDark2x },
];

const stackedLogos = [
  { theme: 'light', image: stackedLogoOnLight, image2x: stackedLogoOnLight2x },
  { theme: 'dark', image: stackedLogoOnDark, image2x: stackedLogoOnDark2x },
];

// Both images are in the page, and the theme shows one of them: an image cannot read its tokens.
export function FullLogo({ stacked = false }: { stacked?: boolean }) {
  return (stacked ? stackedLogos : fullLogos).map(({ theme, image, image2x }) => (
    <picture key={theme} className={`full-logo full-logo--on-${theme}`}>
      {/* Not a 2x srcset on the image: Chrome always picks the largest of two inlined files. */}
      <source media="(min-resolution: 1.5dppx)" srcSet={image2x} />
      <img
        className={stacked ? 'full-logo__image full-logo__image--stacked' : 'full-logo__image'}
        src={image}
        alt={i18n.t('extName')}
      />
    </picture>
  ));
}
