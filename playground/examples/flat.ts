import { presets } from "mlc-isometric-heatmap/presets";

// A quiet night and a busy day, for each hour of one week in June 2026.
const events = Array.from({ length: 7 * 24 }, (_, i) => {
  const hour = i % 24;
  return {
    timestamp: new Date(2026, 5, 8 + Math.floor(i / 24), hour),
    value: Math.max(0, Math.round(10 + 9 * Math.sin((hour - 6) / 4))),
  };
});

const chart = document.querySelector("#chart");
if (chart) {
  // Same data and preset as in 3D: remove `view` to see the difference.
  chart.innerHTML = presets.aggregate24h(events, { startOfWeek: 1 }).render({
    view: "flat",
    colorScheme: "sky",
    interpolateColors: true,
    gridSize: 26,
    labelFontSize: 11,
    colLabelInterval: "auto",
  });
}
