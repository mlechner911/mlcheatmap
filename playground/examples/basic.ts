import { HeatmapGrid } from "mlc-isometric-heatmap";

const hours = 12;
const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const grid = new HeatmapGrid(hours, days.length);

for (let col = 0; col < hours; col++) {
  for (let row = 0; row < days.length; row++) {
    const value = 5 + 20 * Math.sin((col / hours) * Math.PI) + row * 2;
    grid.setCell(col, row, Math.round(value), `${days[row]}, hour ${col + 8}`);
  }
}

grid.colLabels = Array.from({ length: hours }, (_, i) => `${i + 8}`);
grid.rowLabels = days;

const svg = grid.render({
  shape: "cylinder",
  colorScheme: "sunset",
  maxHeight: 50,
  interpolateColors: true,
  heightGrid: { ticks: 5, solid: true },
});

const chart = document.querySelector("#chart");
if (chart) chart.innerHTML = svg;
