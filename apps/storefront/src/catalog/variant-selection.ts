import type { VariantDetail } from '@eshop/shared-types';

export interface OptionGroup {
  name: string;
  values: string[];
}

export type ValueAvailability = 'available' | 'sold_out' | 'not_made';

/** The choices a product offers, colour first. Values keep the API's order. */
export function getOptionGroups(variants: VariantDetail[]): OptionGroup[] {
  const groups: OptionGroup[] = [];

  for (const variant of variants) {
    for (const [name, value] of Object.entries(variant.options)) {
      let group = groups.find((item) => item.name === name);
      if (group === undefined) {
        group = { name, values: [] };
        groups.push(group);
      }
      if (!group.values.includes(value)) {
        group.values.push(value);
      }
    }
  }

  return groups.sort(
    (first, second) =>
      Number(second.name === 'Colour') - Number(first.name === 'Colour'),
  );
}

/** The variant to show first: one that can be bought, if there is one. */
export function getInitialVariant(variants: VariantDetail[]): VariantDetail {
  return (
    variants.find((variant) => variant.available_quantity > 0) ?? variants[0]
  );
}

/** The variant that differs from `current` only in this one option. */
function findExactVariant(
  variants: VariantDetail[],
  current: VariantDetail,
  name: string,
  value: string,
): VariantDetail | undefined {
  const wanted: Record<string, string> = { ...current.options, [name]: value };
  return variants.find((variant) => {
    const names = Object.keys(variant.options);
    return (
      names.length === Object.keys(wanted).length &&
      names.every((item) => variant.options[item] === wanted[item])
    );
  });
}

/** What a shopper gets by picking this value and keeping the other choices. */
export function getValueAvailability(
  variants: VariantDetail[],
  current: VariantDetail,
  name: string,
  value: string,
): ValueAvailability {
  const variant = findExactVariant(variants, current, name, value);
  if (variant === undefined) {
    return 'not_made';
  }
  return variant.available_quantity > 0 ? 'available' : 'sold_out';
}

/**
 * The variant after picking a value. When that combination is not made, the other
 * choices move to one that is, so the page always shows a real variant.
 */
export function selectValue(
  variants: VariantDetail[],
  current: VariantDetail,
  name: string,
  value: string,
): VariantDetail {
  const exact = findExactVariant(variants, current, name, value);
  if (exact !== undefined) {
    return exact;
  }

  const candidates = variants.filter(
    (variant) => variant.options[name] === value,
  );
  return candidates.length > 0 ? getInitialVariant(candidates) : current;
}
