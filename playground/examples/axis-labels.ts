import { HeatmapGrid } from "mlc-isometric-heatmap";

const days = Array.from({ length: 30 }, (_, i) => `November ${i + 1}`);
const rows = ["North", "East", "South", "West"];
const grid = new HeatmapGrid(days.length, rows.length);

for (let col = 0; col < days.length; col++) {
  for (let row = 0; row < rows.length; row++) {
    grid.setCell(col, row, Math.round(10 + 8 * Math.sin(col / 4 + row)));
  }
}
grid.colLabels = days;
grid.rowLabels = rows;

const shared = { colorScheme: "sky", maxHeight: 25, gridSize: 10, gap: 1 } as const;

// Every label, next to the axis.
const standard = grid.render(shared);

// Along the axis, and only as many as fit.
const clear = grid.render({ ...shared, labelMode: "axis", colLabelInterval: "auto" });

const chart = document.querySelector("#chart");
if (chart) {
  chart.innerHTML = `<h3>Default labels</h3>${standard}<h3>labelMode: "axis"</h3>${clear}`;
}
