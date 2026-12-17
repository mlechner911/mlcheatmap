/**
 * MLC Isometric Heatmap Library
 * Copyright (c) 2026 Michael Lechner
 * Licensed under the MIT License.
 */

export interface HeatmapDataPoint {
  col: number;
  row: number;
  value: number | null;
  label?: string;
  color?: string; // Optional specific color override for this data point
  faceText?: string; // Short text lying on the top face of a prism or cylinder (e.g. a day number)
}

/**
 * Named color palette for bars and terrain.
 * Eight built-in sequential/diverging themes; pass a {@link CustomColorScheme}
 * object instead for full control. Pair with `interpolateColors` for smooth
 * gradients between stops.
 */
export type ColorSchemeType =
  | 'github'
  | 'emerald'
  | 'sky'
  | 'coral'
  | 'amber'
  | 'purple'
  | 'sunset'
  | 'grayscale';

/**
 * 3D geometry used for data cells.
 * - `prism`: sharp rectangular columns (default).
 * - `cylinder`: smooth pillars with gradient shading.
 * - `ribbon`: continuous spline band along each row.
 * - `flatribbon`: floating band of constant thickness.
 * - `mesh`: contiguous terrain surface with Lambertian shading; cells with a
 *   `null` corner are skipped, leaving holes for missing data.
 */
export type HeatmapShape = 'prism' | 'cylinder' | 'ribbon' | 'flatribbon' | 'mesh';

/**
 * How the grid is drawn.
 * - `3d`: isometric 3D shapes, height and color both carry the value (default).
 *   `isometric`, the name until 1.4, means the same and stays valid.
 * - `flat`: a standard 2D heatmap of colored cells, only color carries the value.
 *   Ignores `shape`, `maxHeight`, `projectionAngle`, `labelMode`, `labelLift`,
 *   `showAxisWalls` and `heightGrid`.
 */
export type HeatmapView = '3d' | 'flat' | 'isometric';

/**
 * User-defined palette: a flat `empty` color for zero values plus an ordered
 * `steps` ramp from low to high magnitudes. Negative values reuse the ramp
 * hue-rotated by 150 degrees unless a diverging theme provides its own.
 */
export interface CustomColorScheme {
  empty: string; // Color for zero value
  steps: string[]; // Progression of colors from low to high
}

/**
 * Vertical reference wall drawn along the back-left grid edge.
 * Shows horizontal scale lines (`ticks`) with data-value labels and optional
 * vertical row guides, either solid-filled or wireframe. Moves row labels to
 * the front side while active.
 */
export interface HeightGridOptions {
  ticks: number;
  solid?: boolean;
  wallColor?: string;
  gridColor?: string;
  labelColor?: string;
}

/**
 * How axis labels are oriented.
 * - `screen`: horizontal text next to the axis (default).
 * - `axis`: text rotated to run along the neighbouring grid axis. Parallel labels
 *   stay clear of each other as long as `gridSize * sin(2 * projectionAngle)`
 *   exceeds the font size. Ignores `colLabelAngle` and `rowLabelAngle`.
 */
export type LabelMode = 'screen' | 'axis';

/**
 * Styling for row (series) text annotations. A `backgroundColor` adds a pill
 * backdrop behind each label (auto-contrasting text unless `color` is set);
 * combine with `rowLabelAngle: -90` for vertical, overlap-free day labels.
 */
export interface RowLabelStyle {
  show?: boolean;            // Easily turn off (default: true)
  fontSize?: number;         // Font size in px (default: 9)
  fontFamily?: string;       // Font family (default: 'sans-serif')
  color?: string;            // Text color (default: theme labelColor)
  backgroundColor?: string;  // Background box color (optional)
  backgroundOpacity?: number;// Background box opacity (optional, default: 0.8)
  padding?: number;          // Padding around the text in px (optional, default: 4 when background present)
  borderRadius?: number;     // Border radius of the background box (optional, default: 2)
}

/**
 * Fixed data domain for height/color scaling. Overrides the per-grid data
 * min/max — pass the same domain to every block of a composite (e.g. monthly
 * grids in one SVG) so identical heights always mean identical values.
 */
export interface ValueDomain {
  min: number; // Fixed data minimum for height/color scaling
  max: number; // Fixed data maximum for height/color scaling
}

/**
 * Rendering configuration for {@link renderHeatmap} and `HeatmapGrid.render`.
 * All fields optional except `cols`/`rows`. Notable interactions:
 * - `valueDomain` keeps composite grids on a shared scale.
 * - `wrapper: 'g'` returns a translatable group for multi-gridSVG canvases.
 * - `showRowLabels: false` hides labels inherited from a `HeatmapGrid`
 *   (`rowLabels: undefined` alone falls back to them).
 */
export interface HeatmapOptions {
  cols: number;
  rows: number;
  view?: HeatmapView;      // 3D shapes or a standard 2D heatmap (default: '3d'; 'isometric' is the same)
  gridSize?: number;       // Size of each grid cell in pixels (default: 16)
  gap?: number;            // Gap between cells in pixels (default: 2)
  maxHeight?: number;      // Maximum height of a bar for max value in pixels (default: 40)
  valueDomain?: ValueDomain; // Fixed value domain for height/color scaling. Overrides the per-grid data min/max — use this to keep several composite grids (e.g. monthly blocks) on a shared scale.
  colorScheme?: ColorSchemeType | CustomColorScheme; // Preset or custom colors
  showGrid?: boolean;      // Show isometric bottom grid lines (default: true)
  gridCells?: 'all' | 'data'; // Draw floor lines for every cell or only under cells with a value (default: 'all')
  gridColor?: string;      // Color of grid lines (default: '#e1e4e8' or dark equivalent)
  showAxis?: boolean;      // Draw baseline axis rules with tick marks along the label edges (default: false)
  axisColor?: string;      // Color of axis rules and ticks (default: theme labelColor)
  axisWidth?: number;      // Stroke width of axis rules in px (default: 1)
  axisTickLength?: number; // Length of axis tick marks in px (default: 5)
  showAxisWalls?: boolean; // Translucent back walls along both rear floor edges as label backdrop (default: false)
  axisWallHeight?: number; // Wall height in px (default: maxHeight)
  axisWallColor?: string;  // Wall fill color (default: height-grid wall default)
  colLabels?: string[];    // Column labels (e.g. Months or Hours)
  colLabelInterval?: number | 'auto'; // Label interval for columns (default: 1). 'auto' drops as many labels as needed to avoid overlaps.
  colLabelAngle?: number;  // Column label rotation in degrees about the anchor (default: 0). ~projectionAngle aligns labels with the column axis.
  rowLabels?: string[];    // Row labels (e.g. Days of the week)
  rowLabelInterval?: number | 'auto'; // Label interval for rows (default: 1). 'auto' drops as many labels as needed to avoid overlaps.
  rowLabelAngle?: number;  // Row label rotation in degrees about the anchor (default: 0). ~-projectionAngle aligns labels with the row axis.
  labelMode?: LabelMode;     // Orientation of axis labels (default: 'screen')
  labelFontSize?: number;    // Font size of axis labels in px (default: 9)
  labelLift?: number;        // Vertical uplift in px for all axis labels. Set to wall height to seat labels on top of axis walls. By default, labels in front of the grid move down as far as negative values require; 0 turns that off.
  showRowLabels?: boolean; // Toggle visibility of row labels (default: true). NOTE: pass false to hide labels inherited from a HeatmapGrid — passing rowLabels: undefined falls back to the grid's own labels.
  rowLabelStyle?: RowLabelStyle; // Styling options for row labels
  interactive?: boolean;   // Enable SVG hover effects & tooltips (default: true)
  dark?: boolean;          // Toggle dark mode presets (default: false)
  padding?: number;        // Padding around the drawing (default: 20)
  title?: string;          // Optional title for the heatmap
  tooltipFormatter?: (point: HeatmapDataPoint) => string;
  projectionAngle?: number; // Projection angle in degrees (default: 30)
  labelPosition?: 'behind' | 'front'; // Position of axis labels relative to the grid (default: 'front'; rear labels can be hidden by tall bars). With view: 'flat' it places column labels above ('behind', the default there) or below ('front') the grid.
  zeroColor?: string;      // Custom color for zero value elements
  shape?: HeatmapShape | HeatmapShape[] | ((row: number) => HeatmapShape); // Shape of the 3D bars (default: 'prism')
  opacity?: number;        // Opacity of the 3D bars (default: 1.0)
  animated?: boolean;      // Enable staggered load animations (default: true)
  renderFlatZero?: boolean; // Render flat 2D cells for zero-value points (default: true)
  heightGrid?: HeightGridOptions;
  wrapper?: 'svg' | 'g';   // Output wrapper element ('svg' or 'g', default: 'svg')
  interpolateColors?: boolean; // Enable smooth color interpolation (default: false)
  triangulateMesh?: boolean; // Triangulate the 3D mesh surface into planar triangles for accurate 3D shading (default: true)
  useSvg2Mesh?: boolean;    // Experimental: use SVG 2.0 meshGradient for smooth bilinear color shading (default: false)
  shading?: boolean;        // Toggle 3D light shading on the mesh terrain (default: true)
  creator?: string;        // Creator name for SVG RDF metadata (default: 'Michael Lechner')
  generatorComment?: string;// Custom XML generator comment string (default: 'Generated with MLC Isometric 3D Heatmap Library')
}

/**
 * Options a {@link HeatmapOptions | grid} brings along for rendering, for example
 * from a preset. Options passed to the render call take precedence.
 */
export type RenderDefaults = Partial<Omit<HeatmapOptions, 'cols' | 'rows'>>;
