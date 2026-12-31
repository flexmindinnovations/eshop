import type { PageSection } from '@eshop/shared-types';
import { groupSections } from './section-groups';

function section(id: string, type: 'hero' | 'recently_viewed'): PageSection {
  return { id, type, is_visible: true };
}

describe('groupSections', () => {
  it('keeps the order and shares a container only between neighbours', () => {
    const groups = groupSections([
      section('a', 'recently_viewed'),
      section('b', 'recently_viewed'),
      section('c', 'hero'),
      section('d', 'hero'),
      section('e', 'recently_viewed'),
    ]);

    expect(
      groups.map((group) => group.sections.map((item) => item.id)),
    ).toEqual([['a', 'b'], ['c'], ['d'], ['e']]);
    expect(groups.map((group) => group.isFullWidth)).toEqual([
      false,
      true,
      true,
      false,
    ]);
  });
});
