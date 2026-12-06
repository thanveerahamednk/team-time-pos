import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { CURRENCY } from '../config';
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
const moneyFormat = new Intl.NumberFormat(CURRENCY.locale, {
  style: 'currency',
  currency: CURRENCY.code,
  currencyDisplay: 'code',
  minimumFractionDigits: CURRENCY.fractionDigits,
  maximumFractionDigits: CURRENCY.fractionDigits,
});
export const money = (amount: number) => moneyFormat.format(amount).replace(/\u00a0/g, ' ');
