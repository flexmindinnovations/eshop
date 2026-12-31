import type { PageSection } from '@eshop/shared-types';

/** Sections that reach from one side of the window to the other. */
const FULL_WIDTH_TYPES: PageSection['type'][] = ['hero', 'promo_band'];

export interface SectionGroup {
  isFullWidth: boolean;
  sections: PageSection[];
}

/**
 * Splits the page into full-width sections, each on its own, and runs of normal ones that
 * share one container and its spacing.
 */
export function groupSections(sections: PageSection[]): SectionGroup[] {
  const groups: SectionGroup[] = [];
  for (const section of sections) {
    const isFullWidth = FULL_WIDTH_TYPES.includes(section.type);
    const lastGroup = groups.at(-1);
    if (lastGroup === undefined || isFullWidth || lastGroup.isFullWidth) {
      groups.push({ isFullWidth, sections: [section] });
    } else {
      lastGroup.sections.push(section);
    }
  }
  return groups;
}
