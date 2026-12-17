import { HeatmapGrid } from "mlc-isometric-heatmap";

const grid = new HeatmapGrid(16, 5);

for (let col = 0; col < 16; col++) {
  for (let row = 0; row < 5; row++) {
    const value = Math.round(14 * Math.sin(col / 2.2 + row / 1.5));
    // Negative values sink below the floor, a missing value leaves a gap.
    grid.setCell(col, row, col === 7 && row === 2 ? null : value, `${value}`);
  }
}

// The labels move down until no bar below the floor covers them.
grid.colLabels = Array.from({ length: 16 }, (_, col) => `W${col + 1}`);
grid.rowLabels = ["North", "East", "South", "West", "Online"];

const chart = document.querySelector("#chart");
if (chart) {
  chart.innerHTML = grid.render({
    colorScheme: "purple",
    maxHeight: 45,
    title: "Balance by week",
  });
}
