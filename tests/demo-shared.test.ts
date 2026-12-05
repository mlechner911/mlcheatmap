/**
 * Shared demo helpers: reproducible mock data and composites.
 */
import { describe, expect, it } from 'vitest';
import { presets } from '../src/presets';
import { createRandom, renderMonthBlocks, renderMultiMonth, sixMonthsDailyEvents } from '../demo/shared.mjs';

describe('createRandom', () => {
  it('repeats its sequence for the same seed', () => {
    const a = createRandom(7);
    const b = createRandom(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('differs between seeds and stays within [0, 1)', () => {
    const a = createRandom(1);
    const b = createRandom(2);
    expect(a()).not.toBe(b());
    for (let i = 0; i < 1000; i++) {
      const value = a();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe('composites', () => {
  const quarter = (): string =>
    renderMonthBlocks({
      presets,
      year: 2026,
      months: [0, 1, 2],
      events: sixMonthsDailyEvents(createRandom()),
      options: { gridSize: 11, gap: 1 },
      title: 'Title',
    });

  it('renders the same SVG twice', () => {
    expect(quarter()).toBe(quarter());
  });

  it('nests one block per month and shows weekdays only once', () => {
    const svg = quarter();
    expect(svg.match(/iso-month-block/g)!.length).toBe(3);
    expect(svg.match(/iso-row-labels/g)!.length).toBe(1);
  });

  // The demo's view switch reaches the composites too: flat blocks sit side by
  // side on one row, not stepped along the isometric axis.
  it('lays flat blocks out side by side', () => {
    const svg = renderMonthBlocks({
      presets,
      year: 2026,
      months: [0, 1, 2],
      events: sixMonthsDailyEvents(createRandom()),
      options: { gridSize: 11, gap: 1, view: 'flat' },
      title: 'Title',
    });
    const offsets = [...svg.matchAll(/iso-month-block" data-month="\d+" transform="translate\(([-\d.]+), ([-\d.]+)\)"/g)]
      .map((m) => [parseFloat(m[1]), parseFloat(m[2])]);
    expect(offsets.length).toBe(3);
    expect(offsets.map(([, y]) => y)).toEqual([0, 0, 0]);
    // January has 5 week columns at 11 px, then 2 spacer columns.
    expect(offsets[1][0]).toBeCloseTo((5 + 2) * 11, 5);
    expect(svg).not.toContain('iso-bar-side');

    const mixed = renderMultiMonth({ presets, options: { gridSize: 20, gap: 3, view: 'flat' } });
    const [, x, y] = mixed.match(/<g transform="translate\(([-\d.]+), ([-\d.]+)\)">/)!;
    expect(parseFloat(y)).toBe(0);
    expect(parseFloat(x)).toBeGreaterThan(0);
  });

  it('adapts label backgrounds and title to dark mode', () => {
    const svg = renderMultiMonth({ presets, options: { dark: true } });
    expect(svg).toContain('fill="#f0f6fc"');
    expect(svg).toContain('fill="#1f2937"');
  });
});
