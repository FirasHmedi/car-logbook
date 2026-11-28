import { consumptionIn, consumptionUnit, kmToMiles, lPer100kmToMpg, milesToKm, mpgToLPer100km } from './units';

describe('unit conversions', () => {
  it('converts kilometres and miles both ways', () => {
    expect(milesToKm(1)).toBeCloseTo(1.609344, 6);
    expect(kmToMiles(100)).toBeCloseTo(62.137, 3);
    expect(kmToMiles(milesToKm(15000))).toBeCloseTo(15000, 6);
  });

  it('converts L/100 km to UK and US mpg', () => {
    // Well-known reference points: 5 L/100 km ≈ 56.5 mpg (UK) ≈ 47.0 mpg (US)
    expect(lPer100kmToMpg(5, 'mi_uk')).toBeCloseTo(56.5, 1);
    expect(lPer100kmToMpg(5, 'mi_us')).toBeCloseTo(47.04, 2);
    expect(mpgToLPer100km(lPer100kmToMpg(7.3, 'mi_us'), 'mi_us')).toBeCloseTo(7.3, 9);
  });

  it('computes consumption in the unit of the vehicle', () => {
    expect(consumptionIn('km', 30, 500)).toBeCloseTo(6, 9);
    // 300 miles on 30 L: 30 L = 6.599 UK gallons -> 45.46 mpg
    expect(consumptionIn('mi_uk', 30, 300)).toBeCloseTo(45.46, 2);
    expect(consumptionIn('mi_us', 30, 300)).toBeCloseTo(37.85, 2);
    // the same trip measured in km and in miles gives the same result once converted
    const l100 = consumptionIn('km', 30, milesToKm(300))!;
    expect(lPer100kmToMpg(l100, 'mi_uk')).toBeCloseTo(consumptionIn('mi_uk', 30, 300)!, 9);
    expect(consumptionIn('km', 30, 0)).toBeNull();
    expect(consumptionUnit('mi_us')).toBe('mpg (US)');
  });
});
