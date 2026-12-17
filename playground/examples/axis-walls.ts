import { HeatmapGrid } from "mlc-isometric-heatmap";

const hours = Array.from({ length: 12 }, (_, i) => `${i * 2}:00`);
const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const grid = new HeatmapGrid(hours.length, days.length);

for (let col = 0; col < hours.length; col++) {
  for (let row = 0; row < days.length; row++) {
    grid.setCell(col, row, Math.round(6 + 14 * Math.sin((col / hours.length) * Math.PI) + row));
  }
}
grid.colLabels = hours;
grid.rowLabels = days;

const chart = document.querySelector("#chart");
if (chart) {
  chart.innerHTML = grid.render({
    colorScheme: "purple",
    maxHeight: 50,
    gridSize: 24,
    showAxis: true,
    showAxisWalls: true,
    // Behind the bars and lifted, so the labels sit on the rim of the walls.
    labelPosition: "behind",
    labelLift: 50,
  });
}
