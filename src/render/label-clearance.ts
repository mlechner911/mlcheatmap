/**
 * MLC Isometric Heatmap Library
 * Copyright (c) 2026 Michael Lechner
 * Licensed under the MIT License.
 */

import type { HeatmapDataPoint, HeatmapOptions, LabelMode, RowLabelStyle } from '../data/types';
import { type GeometryConfig, getBarVertices, getGridIntersection, getRibbonPoints, shapeForRow } from './geometry';
import { axisLabelAnchor, axisLabelCorners, estimateTextWidth, labelGridPoint, type LabelLines } from './label-layout';

/** Free space between a label and the lowest edge above it in px. */
const CLEARANCE = 2;

interface Point {
  x: number;
  y: number;
}

type Segment = readonly [Point, Point];

/** Uplift in px per axis; negative values move labels down. */
export interface LabelLifts {
  col: number;
  row: number;
}

interface HangingParams {
  cols: number;
  rows: number;
  shape: HeatmapOptions['shape'];
  maxHeight: number;
  maxAbsValue: number;
  geometryConfig: GeometryConfig;
  getPoint: (col: number, row: number) => HeatmapDataPoint;
}

interface LabelParams {
  cols: number;
  rows: number;
  colLabels?: string[];
  rowLabels?: string[];
  colLabelInterval: number;
  rowLabelInterval: number;
  colLabelAngle: number;
  rowLabelAngle: number;
  rowLabelStyle?: RowLabelStyle;
  labelFontSize: number;
  labelMode: LabelMode;
  lines: LabelLines;
  geometryConfig: GeometryConfig;
}

function polyline(points: readonly Point[]): Segment[] {
  return points.slice(1).map((point, index) => [points[index], point] as const);
}

/** Lower edge of one ribbon cell. The control points of its curves enclose the curves themselves. */
function ribbonEdges(c: number, r: number, params: HangingParams, thickness: number): Segment[] {
  const { cols, geometryConfig } = params;
  const height = (col: number): number => (col < 0 || col >= cols ? 0 : heightAt(col, r, params) ?? 0);
  const [prev, h, next] = [height(c - 1), height(c), height(c + 1)];
  const start = prev !== 0 ? (prev + h) / 2 : 0;
  const end = next !== 0 ? (h + next) / 2 : 0;
  const heights = [start, start + (h - prev) / 6, h, h, h, end - (next - h) / 6, end];
  if (h === 0 || Math.min(...heights) >= 0) return [];

  const sections = heights.map((value, i) => getRibbonPoints(c + i / 6, r, Math.min(value, 0) - thickness, geometryConfig));
  const last = sections[sections.length - 1];
  return [...polyline(sections.map(section => section.front)), [last.front, last.back]];
}

/** Surface edges from one grid point to its neighbours. */
function meshEdges(c: number, r: number, params: HangingParams): Segment[] {
  const { cols, rows, geometryConfig } = params;
  const h = heightAt(c, r, params);
  if (h === null) return [];
  const vertex = (col: number, row: number, value: number): Point => {
    const floor = getGridIntersection(col, row, geometryConfig);
    return { x: floor.x, y: floor.y - Math.min(value, 0) };
  };
  return [[c + 1, r], [c, r + 1]].flatMap(([col, row]): Segment[] => {
    const neighbour = col < cols && row < rows ? heightAt(col, row, params) : null;
    if (neighbour === null || Math.min(h, neighbour) >= 0) return [];
    return [[vertex(c, r, h), vertex(col, row, neighbour)]];
  });
}

/** Lower edges of the bottom face of a prism; a cylinder stays inside them. */
function barEdges(c: number, r: number, params: HangingParams): Segment[] {
  const h = heightAt(c, r, params);
  if (h === null || h >= 0) return [];
  const { left, front, right } = getBarVertices(c, r, h, params.geometryConfig);
  return polyline([left, front, right]);
}

function heightAt(c: number, r: number, params: HangingParams): number | null {
  const { value } = params.getPoint(c, r);
  if (value === null) return null;
  return params.maxAbsValue > 0 ? (value / params.maxAbsValue) * params.maxHeight : 0;
}

/** Lower edges of everything that reaches below the floor. */
function hangingEdges(params: HangingParams): Segment[] {
  const edges: Segment[] = [];
  for (let r = 0; r < params.rows; r++) {
    const shape = shapeForRow(params.shape, r);
    for (let c = 0; c < params.cols; c++) {
      if (shape === 'mesh') edges.push(...meshEdges(c, r, params));
      else if (shape === 'ribbon') edges.push(...ribbonEdges(c, r, params, 0));
      else if (shape === 'flatribbon') edges.push(...ribbonEdges(c, r, params, Math.max(4, params.maxHeight * 0.1)));
      else edges.push(...barEdges(c, r, params));
    }
  }
  return edges;
}

interface BoxStyle {
  fontSize: number;
  padding: number;
  angleDeg: number;
}

/** Outline of a label as drawn without any uplift. */
function labelBox(axis: 'col' | 'row', index: number, text: string, style: BoxStyle, params: LabelParams): Point[] {
  const { lines, labelMode, geometryConfig } = params;
  const { fontSize, padding, angleDeg } = style;
  const width = estimateTextWidth(text, fontSize) + 2 * padding;
  const height = fontSize + 2 * padding;
  const a = (angleDeg * Math.PI) / 180;

  if (labelMode === 'axis') {
    const { x, y, textAnchor } = axisLabelAnchor(axis, index, lines, geometryConfig);
    const shift = textAnchor === 'start' ? -padding : padding;
    return axisLabelCorners({ x: x + shift * Math.cos(a), y: y + shift * Math.sin(a), angleDeg, textAnchor, width, height });
  }

  // Horizontal labels rotate about their baseline, which lies below the middle of the text.
  const up = fontSize * 0.35;
  if (axis === 'col') {
    const { x, y } = labelGridPoint(index, lines.rLabel, geometryConfig);
    return axisLabelCorners({ x: x + up * Math.sin(a), y: y + 10 - up * Math.cos(a), angleDeg, textAnchor: 'middle', width, height });
  }
  const { x, y } = labelGridPoint(lines.cLabel, index, geometryConfig);
  const textAnchor = Math.abs(angleDeg) === 90 ? 'middle' : 'start';
  const shift = textAnchor === 'start' ? -padding : 0;
  return axisLabelCorners({
    x: x + 6 + shift * Math.cos(a) + up * Math.sin(a),
    y: y + fontSize * 0.3 + shift * Math.sin(a) - up * Math.cos(a),
    angleDeg,
    textAnchor,
    width,
    height,
  });
}

/** How far `upper` reaches below `lower` where both share an x position. */
function overlapDepth(upper: Segment, lower: Segment): number {
  const span = ([p, q]: Segment): [number, number] => [Math.min(p.x, q.x), Math.max(p.x, q.x)];
  const [upperMin, upperMax] = span(upper);
  const [lowerMin, lowerMax] = span(lower);
  const from = Math.max(upperMin, lowerMin);
  const to = Math.min(upperMax, lowerMax);
  // Vertical edges end where their neighbours begin, so those already cover them.
  if (from >= to) return -Infinity;
  const yAt = ([p, q]: Segment, x: number): number => p.y + ((x - p.x) / (q.x - p.x)) * (q.y - p.y);
  return Math.max(yAt(upper, from) - yAt(lower, from), yAt(upper, to) - yAt(lower, to));
}

/** Distance one label has to move down to be clear of every edge. */
function boxDrop(box: readonly Point[], edges: readonly Segment[]): number {
  const sides = polyline([...box, box[0]]);
  const left = Math.min(...box.map(point => point.x));
  const right = Math.max(...box.map(point => point.x));
  const top = Math.min(...box.map(point => point.y));

  let drop = 0;
  for (const edge of edges) {
    const [p, q] = edge;
    const isBeside = Math.max(p.x, q.x) <= left || Math.min(p.x, q.x) >= right;
    if (isBeside || Math.max(p.y, q.y) + CLEARANCE - top <= drop) continue;
    drop = Math.max(drop, ...sides.map(side => overlapDepth(edge, side) + CLEARANCE));
  }
  return drop;
}

/** Distance the labels of one axis have to move down together. */
function requiredDrop(boxes: readonly Point[][], edges: readonly Segment[]): number {
  const highest = Math.min(...boxes.flat().map(point => point.y));
  // Most edges end above all labels; only those near the front can need room.
  const near = edges.filter(([p, q]) => Math.max(p.y, q.y) + CLEARANCE > highest);
  return boxes.reduce((drop, box) => Math.max(drop, boxDrop(box, near)), 0);
}

function labelBoxes(axis: 'col' | 'row', params: LabelParams): Point[][] {
  const { rowLabelStyle, labelFontSize } = params;
  const isCol = axis === 'col';
  const labels = isCol ? params.colLabels : params.rowLabels;
  const count = isCol ? params.cols : params.rows;
  const interval = isCol ? params.colLabelInterval : params.rowLabelInterval;
  const style: BoxStyle = isCol
    ? { fontSize: labelFontSize, padding: 0, angleDeg: params.colLabelAngle }
    : {
        fontSize: rowLabelStyle?.fontSize ?? labelFontSize,
        padding: rowLabelStyle?.backgroundColor ? rowLabelStyle.padding ?? 4 : 0,
        angleDeg: params.rowLabelAngle,
      };

  const boxes: Point[][] = [];
  for (let i = 0; labels && i < count; i += interval) {
    if (labels[i]) boxes.push(labelBox(axis, i, labels[i], style, params));
  }
  return boxes;
}

/**
 * Moves labels in front of the grid below whatever sinks through the floor.
 * Both axes share one distance, so the labels keep forming a frame around the
 * grid. Labels behind the grid stay where they are.
 */
export function clearHangingShapes(params: HangingParams & LabelParams): LabelLifts {
  const { lines } = params;
  const edges = hangingEdges(params);
  if (edges.length === 0) return { col: 0, row: 0 };
  const colDrop = lines.colSide === 'front' ? requiredDrop(labelBoxes('col', params), edges) : 0;
  const rowDrop = lines.rowSide === 'front' ? requiredDrop(labelBoxes('row', params), edges) : 0;
  const lift = -Math.max(colDrop, rowDrop);
  return {
    col: lines.colSide === 'front' ? lift : 0,
    row: lines.rowSide === 'front' ? lift : 0,
  };
}
