import { Pipe, PipeTransform } from '@angular/core';
import { formatPrice } from '@eshop/utils';

/** Shows paise as rupees: {{ 149900 | price }} -> ₹1,499.00 */
@Pipe({ name: 'price' })
export class PricePipe implements PipeTransform {
  transform(amountInPaise: number): string {
    return formatPrice(amountInPaise);
  }
}
