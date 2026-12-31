import type { PageProduct, PageSection } from '@eshop/shared-types';
import { findSectionProblem } from './section-types';
import {
  newSectionValues,
  readAmounts,
  toSection,
  toSectionValues,
} from './section-values';

const KURTA: PageProduct = {
  slug: 'kurta',
  name: 'Kurta',
  image_url: null,
  is_on_sale: true,
};
const PICKED_ROW: PageSection = {
  id: 'row',
  is_visible: true,
  type: 'product_row',
  title: 'Our choice',
  source: 'picked',
  category_slug: null,
  product_slugs: ['kurta', 'gone'],
};

describe('section settings', () => {
  it.each<PageSection>([
    PICKED_ROW,
    {
      ...PICKED_ROW,
      source: 'category',
      category_slug: 'audio',
      product_slugs: [],
    },
    {
      id: 'promo',
      is_visible: false,
      type: 'promo_band',
      title: 'Cookware',
      text: '',
      button_label: 'Shop',
      category_slug: null,
      product_slug: 'kurta',
      colour: 'pink',
    },
    {
      id: 'budget',
      is_visible: true,
      type: 'budget_links',
      title: 'Budget',
      amounts_paise: [99900, 199900],
    },
    { id: 'tiles', is_visible: true, type: 'category_tiles', title: 'Tiles' },
    { id: 'hero', is_visible: true, type: 'hero' },
  ])('stay the same when the form is saved unchanged: $type', (section) => {
    const values = toSectionValues(section, [KURTA]);
    expect(
      toSection(section.type, values, section.id, section.is_visible),
    ).toEqual(section);
  });

  it('drops a category that the chosen kind of row does not use', () => {
    const values = {
      ...newSectionValues('product_row'),
      title: ' New in ',
      categorySlug: 'audio',
    };
    expect(toSection('product_row', values, 'row', true)).toMatchObject({
      title: 'New in',
      category_slug: null,
    });
  });
});

describe('readAmounts', () => {
  it('reads whole rupees', () => {
    expect(readAmounts('999, 1999,')).toEqual([99900, 199900]);
  });

  it.each(['', '0', '99.50', '999, 999', 'abc', '1,2,3,4,5,6,7,8,9'])(
    'refuses "%s"',
    (text) => {
      expect(readAmounts(text)).toBeNull();
    },
  );
});

describe('findSectionProblem', () => {
  it('counts products that shoppers do not see', () => {
    expect(findSectionProblem(PICKED_ROW, [KURTA], [])).toContain(
      '1 of its products is not on sale',
    );
    expect(findSectionProblem(PICKED_ROW, [], [])).toContain('None');
  });
});
