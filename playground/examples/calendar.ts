import { presets } from "mlc-isometric-heatmap/presets";

const day = 86_400_000;
const start = Date.UTC(2026, 0, 1);

const events = Array.from({ length: 365 }, (_, i) => ({
  date: new Date(start + i * day).toISOString().slice(0, 10),
  value: Math.round(10 + 8 * Math.sin(i / 30) + Math.random() * 6),
}));

const svg = presets.aggregateYear(events, { year: 2026, startOfWeek: 1 }).render({
  colorScheme: "emerald",
  maxHeight: 30,
});

const chart = document.querySelector("#chart");
if (chart) chart.innerHTML = svg;
