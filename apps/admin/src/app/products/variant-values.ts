import type { AdminVariant, VariantInput } from '@eshop/shared-types';
import { paiseToRupees, rupeesToPaise } from '../core/money';

export interface OptionValues {
  name: string;
  value: string;
}

/** What the variant form edits. Prices are in rupees, as people type them. */
export interface VariantValues {
  sku: string;
  options: OptionValues[];
  price: string;
  earlierPrice: string;
  isActive: boolean;
}

export function toFormValues(variant: AdminVariant | null): VariantValues {
  if (variant === null) {
    return {
      sku: '',
      options: [{ name: '', value: '' }],
      price: '',
      earlierPrice: '',
      isActive: true,
    };
  }
  return {
    sku: variant.sku,
    options: Object.entries(variant.options).map(([name, value]) => ({
      name,
      value,
    })),
    price: paiseToRupees(variant.price_paise),
    earlierPrice:
      variant.compare_at_price_paise === null
        ? ''
        : paiseToRupees(variant.compare_at_price_paise),
    isActive: variant.is_active,
  };
}

/** What the API expects. Call it only with values that passed the form's checks. */
export function toVariantInput(values: VariantValues): VariantInput {
  const options: Record<string, string> = {};
  for (const option of values.options) {
    // An empty row means "no option".
    if (option.name.trim() !== '') {
      options[option.name.trim()] = option.value.trim();
    }
  }
  return {
    sku: values.sku.trim(),
    options,
    price_paise: rupeesToPaise(values.price) ?? 0,
    compare_at_price_paise:
      values.earlierPrice.trim() === ''
        ? null
        : rupeesToPaise(values.earlierPrice),
    is_active: values.isActive,
  };
}

/** A sentence about what is wrong with the options, or null when they are fine. */
export function findOptionProblem(options: OptionValues[]): string | null {
  const names: string[] = [];
  for (const option of options) {
    const name = option.name.trim();
    const value = option.value.trim();
    if (name === '' && value === '') {
      continue;
    }
    if (name === '' || value === '') {
      return 'Give every option both a name and a value';
    }
    if (names.includes(name)) {
      return `The option "${name}" is there twice`;
    }
    names.push(name);
  }
  return null;
}
