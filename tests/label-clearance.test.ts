/**
 * Labels in front of the grid stay clear of shapes that sink below the floor.
 * Measured on the finished SVG, not on the numbers the renderer works with.
 */
import { describe, expect, it } from 'vitest';
import { HeatmapGrid } from '../src/index';
import type { HeatmapOptions, HeatmapShape } from '../src/index';

type RenderOptions = Partial<HeatmapOptions>;

function grid(value: (c: number, r: number) => number | null = (c, r) => ((c + r) % 3 === 0 ? 6 : -10)): HeatmapGrid {
  const result = new HeatmapGrid(8, 6);
  for (let c = 0; c < 8; c++) {
    for (let r = 0; r < 6; r++) result.setCell(c, r, value(c, r));
  }
  result.colLabels = Array.from({ length: 8 }, (_, c) => `Col ${c}`);
  result.rowLabels = Array.from({ length: 6 }, (_, r) => `Row ${r}`);
  return result;
}

/** Points along every outline that belongs to the data. */
function outlinePoints(svg: string): [number, number][] {
  const body = svg.slice(0, svg.indexOf('<g class="iso-col-labels">'));
  const outlines = [...body.matchAll(/<(?:polygon|path) (?:class="iso-face-[^"]*" )?(?:points|d)="([^"]+)"/g)];
  return outlines.flatMap(([, data]) => {
    const points = [...data.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m): [number, number] => [Number(m[1]), Number(m[2])]);
    return points.flatMap(([x, y], i) => {
      const [nx, ny] = points[(i + 1) % points.length];
      return Array.from({ length: 10 }, (_, s): [number, number] => [x + ((nx - x) * s) / 10, y + ((ny - y) * s) / 10]);
    });
  });
}

interface Label {
  x: number;
  y: number;
  angle: number;
  anchor: string;
  width: number;
}

function labels(svg: string): Label[] {
  const tail = svg.slice(svg.indexOf('<g class="iso-col-labels">'));
  const rotated = [...tail.matchAll(/translate\((\S+) (\S+)\) rotate\((\S+)\)">.*?text-anchor="(\w+)">([^<]+)/g)]
    .map(([, x, y, angle, anchor, text]) => ({ x: +x, y: +y, angle: +angle, anchor, width: text.length * 9 * 0.5 }));
  if (rotated.length > 0) return rotated;
  return [...tail.matchAll(/<text x="(\S+)" y="(\S+)"[^>]*text-anchor="(\w+)">([^<]+)/g)]
    .map(([, x, y, anchor, text]) => ({ x: +x, y: +y - 3, angle: 0, anchor, width: text.length * 9 * 0.5 }));
}

function coveredLabels(svg: string): number {
  const points = outlinePoints(svg);
  expect(points.length).toBeGreaterThan(0);
  const found = labels(svg);
  expect(found.length).toBe(14);
  return found.filter(({ x, y, angle, anchor, width }) => {
    const a = (-angle * Math.PI) / 180;
    const left = anchor === 'end' ? -width : anchor === 'middle' ? -width / 2 : 0;
    return points.some(([px, py]) => {
      const u = (px - x) * Math.cos(a) - (py - y) * Math.sin(a);
      const v = (px - x) * Math.sin(a) + (py - y) * Math.cos(a);
      return u > left && u < left + width && Math.abs(v) < 3;
    });
  }).length;
}

const SHAPES: HeatmapShape[] = ['prism', 'cylinder', 'ribbon', 'flatribbon', 'mesh'];
const MODES = ['screen', 'axis'] as const;

describe('negative values below the labels', () => {
  const cases = SHAPES.flatMap(shape => MODES.map(labelMode => ({ shape, labelMode })));

  it.each(cases)('$shape, $labelMode: no label is covered', ({ shape, labelMode }) => {
    const options: RenderOptions = { shape, labelMode, animated: false };
    expect(coveredLabels(grid().render({ ...options, labelLift: 0 }))).toBeGreaterThan(0);
    expect(coveredLabels(grid().render(options))).toBe(0);
  });

  it('uses the height a value domain gives the bars', () => {
    const svg = (max: number): string => grid().render({ animated: false, valueDomain: { min: -max, max } });
    expect(coveredLabels(svg(10))).toBe(0);
    expect(coveredLabels(svg(20))).toBe(0);
    expect(labels(svg(20))[0].y).toBeLessThan(labels(svg(10))[0].y);
  });

  it('keeps the moved labels inside the picture', () => {
    const svg = grid().render({ animated: false, padding: 0 });
    const [, minY, , height] = /viewBox="([^"]+)"/.exec(svg)![1].split(' ').map(Number);
    for (const { y } of labels(svg)) expect(y + 3).toBeLessThanOrEqual(minY + height);
  });
});

describe('labels that stay in place', () => {
  const untouched = (g: HeatmapGrid, options: RenderOptions): void => {
    expect(g.render(options)).toBe(g.render({ ...options, labelLift: 0 }));
  };

  it('without negative values', () => untouched(grid(() => 5), {}));
  it('when only bars far from the labels sink', () => untouched(grid((c, r) => (c + r === 0 ? -5 : 5)), {}));
  it('behind the grid', () => untouched(grid(), { labelPosition: 'behind' }));
  it('in the flat view', () => untouched(grid(), { view: 'flat' }));

  it('only the row labels move when a height grid puts them in front', () => {
    const options: RenderOptions = { labelPosition: 'behind', heightGrid: { ticks: 3 }, animated: false };
    const [auto, fixed] = [labels(grid().render(options)), labels(grid().render({ ...options, labelLift: 0 }))];
    expect(auto.slice(0, 8)).toEqual(fixed.slice(0, 8));
    expect(auto[8].y).toBeGreaterThan(fixed[8].y);
  });
});
