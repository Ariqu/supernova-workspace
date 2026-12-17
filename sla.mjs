export function measure(t, now = Date.now()) {
  const end = t.resolved || now;
  function hours(a, b) {
    let h = 0,
      d = new Date(a);
    d.setHours(9, 0, 0, 0);
    while (+d < b) {
      if (d.getDay() % 6)
        h += Math.max(0, Math.min(+d + 28800000, b) - Math.max(+d, a));
      d.setDate(d.getDate() + 1);
    }
    return h / 36e5;
  }
  const paused = [
    ...(t.pauses || []),
    ...([2, 3].includes(t.status) ? [[t.changed, end]] : []),
  ].reduce((n, [a, b]) => n + hours(a, b), 0);
  const left = [40, 24, 8, 4][t.priority] - hours(t.at, end) + paused,
    first = [8, 4, 2, 0.5][t.priority] - hours(t.at, t.reply || end);
  return {
    left,
    first,
    responseHours: [8, 4, 2, 0.5][t.priority] - first,
    resolutionHours: [40, 24, 8, 4][t.priority] - left,
  };
}
export function sla(t) {
  const { left, first } = measure(t);
  const val = (v) =>
    (v < 0 ? "−" : "") +
    Math.floor(Math.abs(v)) +
    " h " +
    Math.floor((Math.abs(v) % 1) * 60) +
    " min";
  return (
    "Odpowiedź " +
    (t.reply || t.resolved ? (first >= 0 ? "✓" : "po czasie") : val(first)) +
    " · SLA " +
    val(left) +
    ([2, 3].includes(t.status) ? " (pauza)" : "")
  );
}
