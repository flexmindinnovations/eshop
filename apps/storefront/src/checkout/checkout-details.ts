import type { AccountUser, DeliveryDetails } from '@eshop/shared-types';
import {
  getEmailError,
  getPhoneError,
  getRequiredError,
  normalizePhone,
} from '../auth/validation';
import { isPincode } from '../delivery/delivery-pincode';

export const INDIAN_STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const;

/** What the shopper types at checkout. */
export interface CheckoutDetails {
  email: string;
  phone: string;
  fullName: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
}

export type CheckoutDetailErrors = Partial<
  Record<keyof CheckoutDetails, string>
>;

/** Fills in what we already know: the account, the last order and the chosen pincode. */
export function getInitialDetails(
  user: AccountUser | null,
  lastOrder: DeliveryDetails | null,
  savedPincode: string | null,
): CheckoutDetails {
  const address = lastOrder?.shipping_address;
  return {
    email: user?.email ?? '',
    phone: user?.phone ?? lastOrder?.phone ?? '',
    fullName: address?.full_name ?? user?.full_name ?? '',
    line1: address?.line1 ?? '',
    line2: address?.line2 ?? '',
    city: address?.city ?? '',
    state: address?.state ?? '',
    pincode: address?.pincode ?? savedPincode ?? '',
  };
}

/** Removes spaces around the texts, and the ways to write a phone number differently. */
export function cleanDetails(details: CheckoutDetails): CheckoutDetails {
  return {
    email: details.email.trim(),
    phone: normalizePhone(details.phone),
    fullName: details.fullName.trim(),
    line1: details.line1.trim(),
    line2: details.line2.trim(),
    city: details.city.trim(),
    state: details.state,
    pincode: details.pincode,
  };
}

/** Checks cleaned details. The API has the same rules. An empty result means all is well. */
export function getDetailErrors(
  details: CheckoutDetails,
): CheckoutDetailErrors {
  const errors: CheckoutDetailErrors = {
    email: getEmailError(details.email),
    phone: getPhoneError(details.phone),
    fullName: getRequiredError(
      details.fullName,
      'Enter the name of the person who receives the parcel',
    ),
    line1: getRequiredError(
      details.line1,
      'Enter the house number and the street',
    ),
    city: getRequiredError(details.city, 'Enter the city or town'),
    state: getRequiredError(details.state, 'Choose the state'),
    pincode: isPincode(details.pincode)
      ? undefined
      : 'Enter a 6-digit pincode, such as 560001',
  };
  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message !== undefined),
  );
}
