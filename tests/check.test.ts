// Testy sprawdzania odpowiedzi (liczby, ułamki, tekst).
import { describe, expect, it } from 'vitest';
import { checkMultiple, checkOrder, checkTyped, normalizeText, parseNumber } from '../src/engine/check';

describe('parseNumber', () => {
  it('czyta przecinek i kropkę', () => {
    expect(parseNumber('0,5')).toBe(0.5);
    expect(parseNumber('0.5')).toBe(0.5);
  });
  it('czyta ułamki i liczby mieszane', () => {
    expect(parseNumber('1/2')).toBe(0.5);
    expect(parseNumber('2 1/4')).toBe(2.25);
    expect(parseNumber('-3/4')).toBe(-0.75);
    expect(parseNumber('−2')).toBe(-2); // minus typograficzny
  });
  it('czyta spacje tysięcy i procenty', () => {
    expect(parseNumber('35 000')).toBe(35000);
    expect(parseNumber('25%')).toBe(25);
  });
  it('odrzuca tekst i dzielenie przez zero', () => {
    expect(parseNumber('kot')).toBeNull();
    expect(parseNumber('1/0')).toBeNull();
    expect(parseNumber('')).toBeNull();
  });
});

describe('checkTyped – liczby', () => {
  it('akceptuje 0,5 i 1/2 jako równe', () => {
    expect(checkTyped('0,5', '1/2')).toBe(true);
    expect(checkTyped('1/2', '0,5')).toBe(true);
    expect(checkTyped('2/4', '1/2')).toBe(true);
    expect(checkTyped('0.75', '3/4')).toBe(true);
  });
  it('liczby mieszane', () => {
    expect(checkTyped('2 1/4', '9/4')).toBe(true);
    expect(checkTyped('2,25', '2 1/4')).toBe(true);
  });
  it('odrzuca złe liczby', () => {
    expect(checkTyped('0,6', '1/2')).toBe(false);
  });
  it('numeric:false wymaga dokładnego zapisu (np. skracanie ułamka)', () => {
    expect(checkTyped('2/3', '2/3', false)).toBe(true);
    expect(checkTyped('4/6', '2/3', false)).toBe(false);
  });
});

describe('checkTyped – tekst', () => {
  it('ignoruje wielkość liter i spacje', () => {
    expect(checkTyped('  Watches ', 'watches')).toBe(true);
    expect(checkTyped('SHE  doesn’t drink coffee.', "She doesn't drink coffee")).toBe(true);
  });
  it('akceptuje warianty z listy', () => {
    expect(checkTyped('supper', ['dinner', 'supper'])).toBe(true);
    expect(checkTyped('lunch', ['dinner', 'supper'])).toBe(false);
  });
  it('normalizeText', () => {
    expect(normalizeText('  Ala   ma  KOTA. ')).toBe('ala ma kota');
  });
});

describe('wybór i kolejność', () => {
  it('checkMultiple porównuje zbiory', () => {
    expect(checkMultiple([2, 0], [0, 2])).toBe(true);
    expect(checkMultiple([0], [0, 2])).toBe(false);
  });
  it('checkOrder', () => {
    expect(checkOrder(['I', 'have', 'lunch'], ['I', 'have', 'lunch'])).toBe(true);
    expect(checkOrder(['have', 'I', 'lunch'], ['I', 'have', 'lunch'])).toBe(false);
  });
});
