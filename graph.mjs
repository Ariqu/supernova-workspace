import { clean, ensure, safeKey } from "./schema.mjs";
export const nodeTypes = [
  "Organizacja",
  "Dział",
  "Zespół",
  "Grupa",
  "Osoba",
  "Stanowisko",
  "Projekt",
  "Zadanie",
  "Zgłoszenie",
  "Proces",
  "Dokument",
  "Formularz",
  "Zasób",
  "Baza danych",
  "Notatka",
  "Odnośnik",
  "Checklista",
  "Własny",
];
export const relations = [
  "Podlega pod",
  "Zarządza",
  "Należy do",
  "Odpowiada za",
  "Współpracuje z",
  "Zależy od",
  "Blokuje",
  "Realizuje",
  "Zatwierdza",
  "Przekazuje do",
  "Korzysta z",
  "Powiązanie",
  "Własna",
];
export const shapes = [
  "Karta",
  "Prostokąt",
  "Zaokrąglony",
  "Koło",
  "Romb",
  "Sześciokąt",
  "Kapsuła",
  "Karteczka",
  "Kontener",
];
export const layouts = [
  "Drzewo poziome",
  "Drzewo pionowe",
  "Schemat organizacji",
  "Mapa radialna",
  "Sieć",
  "Tory",
  "Proces",
];
export const hierarchy = (e) => relations.slice(0, 3).includes(e.type);
export function tree(nodes, edges) {
  const index = new Map(),
    children = new Map(),
    indegree = new Map();
  for (const n of nodes) {
    index.set(n.id, n);
    children.set(n.id, []);
    indegree.set(n.id, 0);
  }
  for (const e of edges)
    if (hierarchy(e) && index.has(e.a) && index.has(e.b)) {
      children.get(e.a).push(e.b);
      indegree.set(e.b, indegree.get(e.b) + 1);
    }
  const roots = nodes.filter((n) => !indegree.get(n.id)).map((n) => n.id),
    queue = roots.slice(),
    depth = new Map(roots.map((id) => [id, 0]));
  const shown = new Set(roots);
  for (const id of queue) {
    for (const child of children.get(id)) {
      if (shown.has(id) && !index.get(id).collapsed) shown.add(child);
      depth.set(child, Math.max(depth.get(child) || 0, depth.get(id) + 1));
      indegree.set(child, indegree.get(child) - 1);
      if (!indegree.get(child)) queue.push(child);
    }
  }
  ensure(
    queue.length === nodes.length,
    "To połączenie utworzyłoby cykl hierarchii.",
  );
  return { index, children, roots, queue, shown, depth };
}
export function branch(id, children) {
  const selected = new Set([id]);
  for (const n of selected)
    for (const child of children.get(n) || []) selected.add(child);
  return selected;
}
export function arrange(nodes, edges, mode) {
  const { index, depth, queue, children: all } = tree(nodes, edges);
  // Shared descendants occupy one slot even when several parents refer to them.
  const primary = new Set(),
    children = new Map();
  for (const id of queue)
    children.set(
      id,
      all.get(id).filter((k) => {
        if (primary.has(k) || depth.get(id) + 1 !== depth.get(k)) return false;
        primary.add(k);
        return true;
      }),
    );
  const widths = new Map(),
    offset = new Map(),
    placed = new Map(),
    lanes = new Map();
  for (const id of [...queue].reverse())
    widths.set(
      id,
      Math.max(
        1,
        children.get(id).reduce((s, c) => s + widths.get(c), 0),
      ),
    );
  let root = 0;
  const spanX = Math.max(270, ...nodes.map((n) => n.w + 64)),
    spanY = Math.max(142, ...nodes.map((n) => n.h + 48));
  for (const [i, id] of queue.entries()) {
    const d = depth.get(id),
      n = index.get(id),
      width = widths.get(id);
    if (!offset.has(id)) {
      offset.set(id, root);
      root += width;
    }
    let left = offset.get(id);
    for (const k of children.get(id)) {
      if (!offset.has(k)) offset.set(k, left);
      left += widths.get(k);
    }
    const y = offset.get(id) + (width - 1) / 2;
    let a = d,
      b = y;
    if (mode === 1 || mode === 2) {
      a = y;
      b = d;
    }
    if (mode === 3 || mode === 4) {
      const r = mode === 3 ? d * 1.6 : Math.sqrt(i) * 1.3,
        angle =
          mode === 3
            ? (2 * Math.PI * (y + 0.5)) / Math.max(1, root)
            : i * 2.39996;
      a = Math.cos(angle) * r + (mode === 3 && d === 0 ? y : 0);
      b = Math.sin(angle) * r * 1.6;
    }
    if (mode === 5) {
      if (!lanes.has(n.type)) lanes.set(n.type, lanes.size);
      b = lanes.get(n.type);
      a = offset.get("lane:" + n.type) || 0;
      offset.set("lane:" + n.type, a + 1);
    }
    if (mode === 6) {
      a = i % 5;
      b = Math.floor(i / 5);
    }
    placed.set(id, {
      ...n,
      x: Math.round(70 + a * spanX),
      y: Math.round(70 + b * spanY),
    });
  }
  return nodes.map((n) => placed.get(n.id));
}
export function bounds(nodes) {
  let l = Infinity,
    r = -Infinity,
    t = Infinity,
    b = -Infinity;
  for (const n of nodes) {
    l = Math.min(l, n.x);
    r = Math.max(r, n.x + n.w);
    t = Math.min(t, n.y);
    b = Math.max(b, n.y + n.h);
  }
  return nodes.length
    ? { l, t, w: r - l, h: b - t }
    : { l: 0, t: 0, w: 1, h: 1 };
}
export function windowed(data, graph, view, w, h) {
  const l = (-view.x - 120) / view.z,
    t = (-view.y - 120) / view.z,
    r = (w - view.x + 120) / view.z,
    b = (h - view.y + 120) / view.z;
  const nodes = [],
    edges = [];
  for (const n of data.nodes)
    if (
      graph.shown.has(n.id) &&
      n.x + n.w >= l &&
      n.x <= r &&
      n.y + n.h >= t &&
      n.y <= b
    )
      nodes.push(n);
  for (const e of data.edges) {
    const x = graph.index.get(e.a),
      y = graph.index.get(e.b);
    if (
      x &&
      y &&
      graph.shown.has(e.a) &&
      graph.shown.has(e.b) &&
      Math.max(x.x + x.w, y.x + y.w) >= l &&
      Math.min(x.x, y.x) <= r &&
      Math.max(x.y + x.h, y.y + y.h) >= t &&
      Math.min(x.y, y.y) <= b
    )
      edges.push(e);
  }
  return { nodes, edges };
}
export function line(e, p, q) {
  const invert = p.x > q.x;
  const x = p.x + (invert ? 0 : p.w),
    y = p.y + p.h / 2,
    X = q.x + (invert ? q.w : 0),
    Y = q.y + q.h / 2,
    mid = (x + X) / 2;
  if (e.a === e.b) return "M" + x + " " + y + "c90 -80 90 80 0 12";
  if (Math.abs(p.x - q.x) < p.w * 0.55) {
    const a = p.x + p.w / 2,
      b = p.y + (p.y < q.y ? p.h : 0),
      c = q.x + q.w / 2,
      d = q.y + (p.y < q.y ? 0 : q.h),
      m = (b + d) / 2;
    return (
      "M" +
      a +
      " " +
      b +
      (e.style === "Prosta"
        ? "L" + c + " " + d
        : e.style === "Kątowa"
          ? "V" + m + "H" + c + "V" + d
          : "C" + a + " " + m + " " + c + " " + m + " " + c + " " + d)
    );
  }
  return (
    "M" +
    x +
    " " +
    y +
    (e.style === "Prosta"
      ? "L" + X + " " + Y
      : e.style === "Kątowa"
        ? "H" + mid + "V" + Y
        : "C" + mid + " " + y + " " + mid + " " + Y + " " + X + " " + Y)
  );
}
const strList = (a, max = 100) => [
  ...new Set(
    (a || [])
      .slice(0, max)
      .map((x) => clean(x))
      .filter(Boolean),
  ),
];
const num = (n, a, b, d = a) =>
  Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d;
const color = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : "");
export function validGraph(data, linkAllowed, memberAllowed, base) {
  ensure(
    Array.isArray(data.nodes) &&
      data.nodes.length <= 6000 &&
      Array.isArray(data.edges) &&
      data.edges.length <= 18000,
    "Przekroczono limit mapy.",
  );
  const old = new Map((base?.nodes || []).map((n) => [n.id, n]));
  const ids = new Set();
  const unique = (n) => {
    ensure(safeKey(n.id) && !ids.has(n.id), "Identyfikator nie jest unikalny.");
    ids.add(n.id);
  };
  const nodes = data.nodes.map((n) => {
    unique(n);
    const links = strList(n.links),
      members = strList(n.members);
    ensure(
      links.every(linkAllowed) && members.every(memberAllowed),
      "Powiązanie jest niedostępne.",
    );
    for (const hidden of old.get(n.id)?.links || [])
      if (!linkAllowed(hidden)) links.push(hidden);
    const title = clean(n.title);
    ensure(title, "Podaj nazwę elementu.");
    const min = num(n.min, 90, 600, 135),
      max = num(n.max, min, 1200, 680);
    return {
      id: n.id,
      title,
      type: clean(n.type, 60) || "Grupa",
      description: clean(n.description, 4000),
      links,
      members,
      lead: members.includes(n.lead) ? n.lead : "",
      location: clean(n.location),
      hours: clean(n.hours),
      contact: clean(n.contact),
      status: clean(n.status),
      tags: clean(n.tags),
      progress: num(n.progress, 0, 100),
      icon: clean(n.icon, 12),
      photo: /^https:\/\/[^ ]+$/i.test(n.photo) ? clean(n.photo, 600) : "",
      shape: num(n.shape, 0, 8),
      font: num(n.font, 10, 30, 15),
      bg: color(n.bg),
      color: color(n.color),
      border: color(n.border),
      borderWidth: num(n.borderWidth, 0, 8, 1),
      shadow: n.shadow !== false,
      alpha: num(n.alpha, 0.3, 1, 1),
      radius: num(n.radius, 0, 100, 16),
      min,
      max,
      w: num(n.w, min, max, 216),
      h: num(n.h, 74, 600, 106),
      x: num(n.x, -1e7, 1e7, 0),
      y: num(n.y, -1e7, 1e7, 0),
      collapsed: !!n.collapsed,
      locked: !!n.locked,
      group: clean(n.group),
      tabs: (n.tabs || [])
        .slice(0, 20)
        .map((t) => ({
          title: clean(t.title),
          content: clean(t.content, 6000),
          type: clean(t.type),
        })),
    };
  });
  const nodeIds = new Set(ids);
  const edges = data.edges.map((e) => {
    unique(e);
    ensure(
      nodeIds.has(e.a) && nodeIds.has(e.b) && relations.includes(e.type),
      "Sprawdź połączenie.",
    );
    return {
      id: e.id,
      a: e.a,
      b: e.b,
      type: e.type,
      style: clean(e.style),
      label: clean(e.label),
      description: clean(e.description, 800),
      condition: clean(e.condition, 300),
      color: color(e.color),
      dashed: !!e.dashed,
      flow: !!e.flow,
      arrow: num(e.arrow, 0, 2, 1),
    };
  });
  tree(nodes, edges);
  return { nodes, edges };
}
