import { DEFAULT_CATEGORIES } from './default-categories';

// The Firestore rules refuse a category whose name or color is invalid:
// the defaults must respect the same limits.
describe('DEFAULT_CATEGORIES', () => {
  it('has unique ids', () => {
    const ids = DEFAULT_CATEGORIES.map((category) => category.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has valid names, colors and icons', () => {
    for (const { name, color, icon } of DEFAULT_CATEGORIES) {
      expect(name.length).toBeGreaterThan(0);
      expect(name.length).toBeLessThanOrEqual(40);
      expect(color).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(icon.length).toBeGreaterThan(0);
    }
  });
});