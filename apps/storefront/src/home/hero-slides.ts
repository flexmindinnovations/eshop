import type { ProductCard } from '@eshop/shared-types';
import { buildProductsHref } from '../catalog/product-filters';
import type {
  FestivalArtName,
  FestivalTheme,
  ProductPick,
} from '../festivals/festivals';

/** One slide of the home page banner, before its product is loaded. */
export interface HeroSlide {
  title: string;
  text: string;
  linkLabel: string;
  href: string;
  productSlug: string;
  colour?: string;
  background: string;
  isDark: boolean;
  /** Drawn behind the product. */
  decoration: { art: FestivalArtName; colours: string[] } | null;
}

export interface HeroSlideWithProduct extends HeroSlide {
  /** Null when the product is not on sale. The slide then shows without it. */
  product: ProductCard | null;
}

type SlideContent = Pick<
  HeroSlide,
  'title' | 'text' | 'linkLabel' | 'href' | 'productSlug' | 'colour'
>;

const PICKS: Record<ProductPick, SlideContent> = {
  kurtas: {
    title: 'Handloom kurtas',
    text: 'Light cotton that works all day.',
    linkLabel: 'Shop men',
    href: buildProductsHref({ category: 'mens-clothing' }),
    productSlug: 'handloom-cotton-kurta',
    colour: 'Indigo',
  },
  printedKurtas: {
    title: 'Block prints to dress up in',
    text: 'Printed kurtas in easy shapes.',
    linkLabel: 'Shop women',
    href: buildProductsHref({ category: 'womens-clothing' }),
    productSlug: 'block-print-a-line-kurta',
    colour: 'Rust',
  },
  sarees: {
    title: 'Sarees in silk and cotton',
    text: 'Light enough to wear through the evening.',
    linkLabel: 'Shop women',
    href: buildProductsHref({ category: 'womens-clothing' }),
    productSlug: 'chanderi-silk-cotton-saree',
    colour: 'Emerald',
  },
  shirts: {
    title: 'Linen that breathes',
    text: 'Shirts and chinos for warm days.',
    linkLabel: 'Shop men',
    href: buildProductsHref({ category: 'mens-clothing' }),
    productSlug: 'linen-blend-casual-shirt',
    colour: 'White',
  },
  cookware: {
    title: 'Pots for the whole family',
    text: 'Triply steel for gas and induction.',
    linkLabel: 'Shop cookware',
    href: buildProductsHref({ category: 'cookware' }),
    productSlug: 'triply-stainless-steel-saucepan',
  },
  pans: {
    title: 'Cast iron for the feast',
    text: 'Kadhais and tawas that last for years.',
    linkLabel: 'Shop cookware',
    href: buildProductsHref({ category: 'cookware' }),
    productSlug: 'pre-seasoned-cast-iron-kadhai',
  },
  bedding: {
    title: 'Fresh sheets for guests',
    text: 'Cotton percale, quilts and pillows.',
    linkLabel: 'Shop bedding',
    href: buildProductsHref({ category: 'bedding' }),
    productSlug: 'cotton-percale-bedsheet-set',
    colour: 'Ivory',
  },
  quilts: {
    title: 'Quilts for cool nights',
    text: 'Reversible cotton, printed in Jaipur style.',
    linkLabel: 'Shop bedding',
    href: buildProductsHref({ category: 'bedding' }),
    productSlug: 'jaipuri-reversible-cotton-quilt',
    colour: 'Blue',
  },
  speakers: {
    title: 'Turn the music up',
    text: 'Speakers and earbuds to carry anywhere.',
    linkLabel: 'Shop audio',
    href: buildProductsHref({ category: 'audio' }),
    productSlug: 'portable-bluetooth-speaker',
    colour: 'Teal',
  },
  headphones: {
    title: 'Hear only the good part',
    text: 'Headphones and earbuds for every day.',
    linkLabel: 'Shop audio',
    href: buildProductsHref({ category: 'audio' }),
    productSlug: 'wireless-noise-cancelling-headphones',
    colour: 'Sand',
  },
  sandals: {
    title: 'Kolhapuris for the day',
    text: 'Leather sandals that go with everything.',
    linkLabel: 'Shop sandals',
    href: buildProductsHref({ category: 'sandals' }),
    productSlug: 'leather-kolhapuri-sandals',
    colour: 'Tan',
  },
  sneakers: {
    title: 'Shoes for every plan',
    text: 'Canvas sneakers and knit slip-ons.',
    linkLabel: 'Shop footwear',
    href: buildProductsHref({ category: 'footwear' }),
    productSlug: 'everyday-canvas-sneakers',
    colour: 'White',
  },
};

/** The banner on a day without a festival. */
export const EVERYDAY_SLIDES: HeroSlide[] = [
  {
    ...PICKS.sneakers,
    title: 'Good things for every day',
    text: 'Clothing, footwear, home and electronics.',
    linkLabel: 'Shop all products',
    href: buildProductsHref({}),
    background: 'var(--es-stage-orange)',
    isDark: false,
    decoration: null,
  },
  {
    ...PICKS.sarees,
    background: 'var(--es-stage-pink)',
    isDark: false,
    decoration: null,
  },
  {
    ...PICKS.speakers,
    background: 'var(--es-stage-yellow)',
    isDark: false,
    decoration: null,
  },
  {
    ...PICKS.headphones,
    background: 'var(--es-stage-blue)',
    isDark: false,
    decoration: null,
  },
];

/** A greeting first, then one slide for each kind of product the festival puts forward. */
export function getHeroSlides(festival: FestivalTheme | null): HeroSlide[] {
  if (festival === null) {
    return EVERYDAY_SLIDES;
  }
  const contents: SlideContent[] = [
    {
      ...PICKS[festival.lead],
      title: festival.greeting,
      text: festival.text,
      linkLabel: 'Shop all products',
      href: buildProductsHref({}),
    },
    PICKS[festival.picks[0]],
    PICKS[festival.picks[1]],
  ];
  return contents.map((content, index) => ({
    ...content,
    background: festival.backgrounds[index],
    isDark: festival.isDark,
    decoration: { art: festival.art, colours: festival.colours },
  }));
}

export function addProducts(
  slides: HeroSlide[],
  products: ProductCard[],
): HeroSlideWithProduct[] {
  return slides.map((slide) => ({
    ...slide,
    product: products.find((item) => item.slug === slide.productSlug) ?? null,
  }));
}
