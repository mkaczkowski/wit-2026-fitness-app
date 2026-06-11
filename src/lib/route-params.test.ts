import { parseRouteId } from './route-params';

describe('parseRouteId', () => {
  it('parses a numeric string into a number', () => {
    expect(parseRouteId('42')).toBe(42);
  });

  it('returns undefined for an absent param', () => {
    expect(parseRouteId(undefined)).toBeUndefined();
  });

  it('returns undefined for a non-numeric string (NaN guard)', () => {
    expect(parseRouteId('abc')).toBeUndefined();
  });

  it('treats an empty string as absent rather than a misleading 0', () => {
    expect(parseRouteId('')).toBeUndefined();
  });
});
