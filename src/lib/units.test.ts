import { formatVolume, formatWeight } from './units';

describe('formatWeight', () => {
  it('suffixes the value with its unit', () => {
    expect(formatWeight(60, 'kg')).toBe('60 kg');
    expect(formatWeight(60, 'lb')).toBe('60 lb');
  });

  it('preserves fractional weights', () => {
    expect(formatWeight(22.5, 'kg')).toBe('22.5 kg');
  });
});

describe('formatVolume', () => {
  it('suffixes the rounded total with its unit', () => {
    expect(formatVolume(100, 'kg')).toBe('100 kg');
    expect(formatVolume(102.5, 'lb')).toBe('102.5 lb');
  });

  it('clamps IEEE-754 accumulation noise to one decimal', () => {
    expect(formatVolume(102.50000000001, 'kg')).toBe('102.5 kg');
  });

  it('drops a trailing .0', () => {
    expect(formatVolume(100.0, 'lb')).toBe('100 lb');
  });
});
