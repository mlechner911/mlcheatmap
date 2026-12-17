import { presets } from "mlc-isometric-heatmap/presets";

// A quiet month and a busy one.
function month(index: number, level: number) {
  const days = new Date(Date.UTC(2026, index + 1, 0)).getUTCDate();
  const events = Array.from({ length: days }, (_, i) => ({
    date: new Date(Date.UTC(2026, index, i + 1)).toISOString().slice(0, 10),
    value: Math.round(level * (0.7 + 0.3 * Math.sin(i / 3))),
  }));
  return presets.aggregateMonth(events, { year: 2026, month: index, startOfWeek: 1 });
}

// With the same domain, the same height means the same value in every grid.
const options = {
  colorScheme: "amber",
  gridSize: 14,
  maxHeight: 40,
  valueDomain: { min: 0, max: 40 },
} as const;

const chart = document.querySelector("#chart");
if (chart) {
  chart.innerHTML = `
    <h3>March: around 10</h3>${month(2, 10).render(options)}
    <h3>July: around 35</h3>${month(6, 35).render(options)}`;
}
