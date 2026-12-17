import { presets } from "mlc-isometric-heatmap/presets";

// One value per day of September 2026.
const events = Array.from({ length: 30 }, (_, i) => ({
  date: `2026-09-${String(i + 1).padStart(2, "0")}`,
  value: Math.round(14 + 6 * Math.sin(i / 3) + (i % 7 >= 5 ? -4 : 2)),
}));

const grid = presets.aggregateCalendarMonth(events, {
  year: 2026,
  month: 8, // Months count from 0, as in JavaScript dates.
  startOfWeek: 1,
  locale: "de-DE",
  weekLabel: (week: number) => `KW ${week}`,
});

const chart = document.querySelector("#chart");
if (chart) chart.innerHTML = grid.render({ colorScheme: "emerald" });
