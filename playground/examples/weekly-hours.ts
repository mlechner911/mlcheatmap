import { presets } from "mlc-isometric-heatmap/presets";

const hour = 3_600_000;
const start = Date.UTC(2026, 5, 1);

// Orders per hour for a week, busiest around midday.
const events = Array.from({ length: 24 * 7 }, (_, i) => ({
  timestamp: new Date(start + i * hour).toISOString(),
  // Quieter on the last two days of the week.
  value: Math.round(
    (i < 24 * 5 ? 1 : 0.4) * (4 + 20 * Math.max(0, Math.sin(((i % 24) - 6) / 3.8))),
  ),
}));

const grid = presets.aggregate24h(events, { startOfWeek: 1 });

const chart = document.querySelector("#chart");
if (chart) {
  chart.innerHTML = grid.render({
    colorScheme: "coral",
    shape: "prism",
    maxHeight: 40,
    interpolateColors: true,
    heightGrid: { ticks: 4, solid: true },
    // The presets do not know what the values mean, so name the unit here. Hover over a bar.
    tooltipFormatter: (point) => `${point.label} orders`,
  });
}
