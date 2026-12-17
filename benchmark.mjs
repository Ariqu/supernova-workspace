import { performance } from "node:perf_hooks";
import { writeFileSync } from "node:fs";
import { validGraph, tree, arrange, windowed, bounds } from "./graph.mjs";
import assert from "node:assert/strict";
export function dataset(size) {
  const nodes = Array.from({ length: size }, (_, i) => ({
    id: "n" + i,
    title: "Dział " + i,
    type: "Dział",
  }));
  const edges = nodes
    .slice(1)
    .map((n, i) => ({
      id: "e" + i,
      a: "n" + Math.floor(i / 4),
      b: n.id,
      type: "Podlega pod",
    }));
  return { nodes, edges };
}
function bench(run, n) {
  const times = [];
  for (let i = 0; i < n + 5; i++) {
    const start = performance.now();
    run(i);
    if (i >= 5) times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  return [0.5, 0.95]
    .map((k) => times[Math.ceil(k * n) - 1].toFixed(3))
    .join(" / ");
}
const lines = [
  "# Wydajność mapy struktur",
  "",
  "Node " +
    process.version +
    " · " +
    process.platform +
    " " +
    process.arch +
    ". Wyniki w milisekundach, mediana / percentyl 95. Uruchomienie przez `npm.cmd run benchmark` odświeża ten raport.",
  "",
  "| Węzły | Walidacja | Rozmieszczenie | Wybór widocznych elementów | Maks. widocznych węzłów |",
  "|---:|---:|---:|---:|---:|",
];
for (const count of [100, 500, 1000, 5000]) {
  const input = dataset(count),
    validate = () =>
      validGraph(
        input,
        () => true,
        () => true,
      );
  const { nodes, edges } = validate(),
    layout = () => arrange(nodes, edges, 0);
  const data = { nodes: layout(), edges },
    graph = tree(data.nodes, edges),
    box = bounds(data.nodes);
  assert.equal(graph.shown.size, count);
  let max = 0;
  const pan = (i) => {
    const region = windowed(
      data,
      graph,
      { x: -Math.max(0, box.w - 1440) * 0.8, y: 450 - box.h / 2 + i * 6, z: 1 },
      1440,
      900,
    );
    max = Math.max(max, region.nodes.length);
  };
  const row = [
    count,
    bench(validate, 30),
    bench(layout, 30),
    bench(pan, 100),
    max,
  ];
  assert(max > 0 && max < count);
  lines.push("| " + row.join(" | ") + " |");
}
lines.push(
  "",
  "Każdy rozmiar to drzewo, w którym rodzic ma do czterech dzieci. Walidacja i układ poziomy mają po 30 próbek, przesuwanie okna 1440 × 900 przy skali 100% ma 100 próbek. Każdy pomiar poprzedza pięć rozgrzewek. Okno widoczności uwzględnia margines 120 px. Pomiar obejmuje kod współdzielony z aplikacją. Koszt komunikacji z serwerem, Reacta, rysowania w przeglądarce i zapisu na dysk pozostaje poza tym testem.",
  "",
);
console.log(lines.join("\n"));
writeFileSync("docs/wydajnosc-mapy.md", lines.join("\n"));
