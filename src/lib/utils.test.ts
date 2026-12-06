import { describe, expect, it } from 'vitest';
import { money } from './utils';

describe('Omani rial display', () => {
  it.each([
    [0, 'OMR 0.000'],
    [63, 'OMR 63.000'],
    [1.2345, 'OMR 1.235'],
  ])('formats %s with the currency code and three decimals', (amount, expected) => {
    expect(money(amount).replace(/\s/g, ' ')).toBe(expected);
  });
});
