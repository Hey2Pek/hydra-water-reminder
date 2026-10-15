import { creditedBeverageMl, parseDrinkAmount, summarizeBeverages } from '../src/core/fluid-intake';
import { BEVERAGE_CATALOG } from '../src/core/beverageCatalog';

describe('recorded drink volume', () => {
  test.each(['', '-1', '0', 'NaN', 'Infinity', '1e3', '250abc', '1..2', '2,3,4', '5001', '0.5'])
  ('rejects invalid amount %s without truncation', (text) => expect(parseDrinkAmount(text)).toBeNull());
  test.each([['250', 250], [' 250 ', 250], ['83,5', 83.5], ['83.5', 83.5], ['1', 1], ['5000', 5000]])
  ('accepts %s', (text, amount) => expect(parseDrinkAmount(String(text))).toBe(amount));
  it('counts non-alcoholic volume, not a retention coefficient', () => {
    expect(creditedBeverageMl({ beverageId: 'filter_coffee', amountMl: 240 })).toBe(240);
    expect(creditedBeverageMl({ beverageId: 'milk', amountMl: 180 })).toBe(180);
  });
  it('excludes alcohol, unknown drinks, invalid and legacy unknown amounts', () => {
    for (const log of [
      { beverageId: 'beer', amountMl: 330 }, { beverageId: 'unknown', amountMl: 250 },
      { beverageId: 'black_tea' }, { beverageId: 'black_tea', amountMl: NaN },
    ]) expect(creditedBeverageMl(log)).toBe(0);
    expect(summarizeBeverages([
      { beverageId: 'black_tea', amountMl: 200 }, { beverageId: 'beer', amountMl: 330 }, { beverageId: 'milk' },
    ])).toEqual({ creditedMl: 200, alcoholMl: 330, unknownCount: 1 });
  });
  it('never assigns a catalog water debt', () => {
    expect(BEVERAGE_CATALOG.every((drink) => drink.waterCompensationMl === 0)).toBe(true);
  });
});
