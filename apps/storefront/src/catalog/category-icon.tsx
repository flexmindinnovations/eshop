import {
  BedDouble,
  CookingPot,
  Footprints,
  Headphones,
  House,
  Package,
  Plug,
  Shirt,
  type LucideIcon,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  clothing: Shirt,
  'mens-clothing': Shirt,
  'womens-clothing': Shirt,
  footwear: Footprints,
  'casual-shoes': Footprints,
  sandals: Footprints,
  'home-kitchen': House,
  cookware: CookingPot,
  bedding: BedDouble,
  electronics: Headphones,
  audio: Headphones,
  accessories: Plug,
};

interface CategoryIconProps {
  categorySlug: string;
  className?: string;
  strokeWidth?: number;
}

/** A decorative icon. Always put the category or product name next to it as text. */
export function CategoryIcon({
  categorySlug,
  className,
  strokeWidth,
}: CategoryIconProps) {
  const Icon = ICONS[categorySlug] ?? Package;
  return (
    <Icon aria-hidden="true" className={className} strokeWidth={strokeWidth} />
  );
}
