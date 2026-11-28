import { formatMoney, formatNumber, numberToInput, parseDecimal } from './format';

describe('parseDecimal', () => {
  it('accepts French and English decimal separators', () => {
    expect(parseDecimal('1234,5')).toBe(1234.5);
    expect(parseDecimal('1234.5')).toBe(1234.5);
    expect(parseDecimal('1 234,5')).toBe(1234.5);
    expect(parseDecimal('1,234.5')).toBe(1234.5);
    expect(parseDecimal('1.234,5')).toBe(1234.5);
    expect(parseDecimal(' 42 ')).toBe(42);
  });

  it('rejects text that is not a number', () => {
    expect(parseDecimal('')).toBeNaN();
    expect(parseDecimal('abc')).toBeNaN();
    expect(parseDecimal('1,2,3')).toBeNaN();
    expect(parseDecimal('12kWh')).toBeNaN();
  });
});

describe('locale formats', () => {
  it('formats numbers per locale', () => {
    expect(formatNumber(1234.5, 'en-US', 1)).toBe('1,234.5');
    expect(formatNumber(1234.5, 'fr-FR', 1).replace(/[  ]/g, ' ')).toBe('1 234,5');
  });

  it('formats money with the currency', () => {
    expect(formatMoney(12.5, 'en-US', 'USD')).toBe('$12.50');
    expect(formatMoney(12.5, 'fr-FR', 'EUR').replace(/[  ]/g, ' ')).toBe('12,50 €');
  });
});

describe('numberToInput', () => {
  it('drops thousands separators and keeps the local decimal sign', () => {
    expect(numberToInput(45200, 'fr-FR', 0)).toBe('45200');
    expect(numberToInput(1234.5, 'en-US')).toBe('1234.5');
    expect(numberToInput(1234.5, 'fr-FR')).toBe('1234,5');
    expect(numberToInput(42.25, 'fr-FR')).toBe('42,25');
    expect(numberToInput(0.125, 'en-US', 3)).toBe('0.125');
    expect(numberToInput(null, 'en-US')).toBe('');
    expect(parseDecimal(numberToInput(1234567.89, 'fr-FR'))).toBe(1234567.89);
  });
});

describe('formatMoney with fixed decimals', () => {
  it('shows a price per litre with 3 decimals', () => {
    expect(formatMoney(1.8125, 'en-US', 'EUR', 3)).toBe('€1.813');
    expect(formatMoney(1.8, 'fr-FR', 'EUR', 3).replace(/[\u00a0\u202f]/g, ' ')).toBe('1,800 €');
  });
});
