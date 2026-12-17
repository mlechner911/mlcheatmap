import { HeatmapGrid } from "mlc-isometric-heatmap";

const shapes = ["flatribbon", "ribbon", "cylinder", "prism"] as const;
const grid = new HeatmapGrid(24, shapes.length);

for (let col = 0; col < 24; col++) {
  for (let row = 0; row < shapes.length; row++) {
    grid.setCell(col, row, Math.round(12 + 10 * Math.sin(col / 3 + row)));
  }
}

const chart = document.querySelector("#chart");
if (chart) {
  chart.innerHTML = grid.render({
    // Each row can have a shape of its own.
    shape: (row) => shapes[row] ?? "prism",
    rowLabels: ["Flat", "Ribbon", "Round", "Prism"],
    gridSize: 22,
    colorScheme: "sky",
    maxHeight: 45,
    interpolateColors: true,
  });
}
