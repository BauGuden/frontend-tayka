import Decimal from 'decimal.js';

Decimal.set({ precision: 48 });
export const decimal = (value: string) => new Decimal(value);
export const quantity = (value: string | Decimal) => new Decimal(value).toFixed().replace('.', ',');
export const money = (value: string | Decimal, currency: string) => `${currency === 'BOB' ? 'Bs' : currency} ${new Decimal(value).toFixed(Math.max(2, new Decimal(value).decimalPlaces())).replace('.', ',')}`;

export function savings(price: string, reference: string | null) {
  if (!reference || !decimal(reference).gt(price) || !decimal(reference).gt(0)) return null;
  const amount = decimal(reference).minus(price);
  return { amount, percent: amount.div(reference).times(100).toDecimalPlaces(1) };
}

export function progress(current: string, minimum: string) {
  const target = decimal(minimum);
  return {
    remaining: Decimal.max(target.minus(current), 0),
    percent: target.gt(0) ? Decimal.min(100, Decimal.max(0, decimal(current).div(target).times(100))).toNumber() : 0,
  };
}
