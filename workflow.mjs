import { services, day } from "./seed.mjs";
import { measure } from "./sla.mjs";
export const processTemplates = [
  {
    type: services[3],
    title: "Wdrożenie pracownika",
    caption: "Przygotowanie kont, urządzenia i dostępów przed pierwszym dniem.",
    fields: [
      "Imię i nazwisko",
      "Zespół i rola",
      "Przełożony",
      "Potrzebny sprzęt",
    ],
    steps: [
      "Potwierdź zakres dostępów z przełożonym",
      "Przygotuj konto i metodę logowania",
      "Nadaj zatwierdzone grupy i licencje",
      "Przekaż sprzęt i instrukcje",
      "Potwierdź z pracownikiem działanie dostępów",
    ],
  },
  {
    type: services[4],
    title: "Zmiana stanowiska",
    caption: "Przegląd dotychczasowych uprawnień i przekazanie obowiązków.",
    fields: [
      "Imię i nazwisko",
      "Nowy zespół i rola",
      "Uprawnienia do cofnięcia",
      "Potrzebne dostępy",
    ],
    steps: [
      "Zweryfikuj obecną rolę i zakres zmiany",
      "Przekaż odpowiedzialność za otwarte sprawy",
      "Cofnij zbędne uprawnienia",
      "Nadaj zaakceptowane dostępy",
      "Potwierdź nowy zakres z przełożonym",
    ],
  },
  {
    type: services[5],
    title: "Odejście pracownika",
    caption: "Przekazanie zadań, odebranie dostępów i rozliczenie sprzętu.",
    fields: ["Imię i nazwisko", "Osoba przejmująca", "Zespół"],
    steps: [
      "Potwierdź termin i osobę przejmującą",
      "Zakończ sesje i odbierz dostępy zewnętrzne",
      "Przekaż dokumenty, zadania i zgłoszenia",
      "Zawieś konto i rozlicz licencje",
      "Odbierz urządzenia i potwierdź zwrot",
    ],
  },
  {
    type: services[1],
    title: "Nowy dostęp",
    caption: "Uzasadnienie, decyzja i weryfikacja uprawnień.",
    fields: ["System", "Zakres dostępu", "Uzasadnienie"],
    steps: [
      "Zweryfikuj zgodę i zakres",
      "Nadaj uzgodniony dostęp",
      "Potwierdź z użytkownikiem",
    ],
  },
  {
    type: services[2],
    title: "Zmiana dostępu",
    caption: "Zmiana lub cofnięcie uprawnień.",
    fields: ["System", "Zakres zmiany", "Uzasadnienie"],
    steps: [
      "Zweryfikuj aktualny dostęp",
      "Zastosuj zatwierdzone zmiany",
      "Potwierdź wynik",
    ],
  },
  {
    type: services[8],
    title: "Licencja",
    caption: "Obsługa wniosku o oprogramowanie.",
    fields: ["Program", "Uzasadnienie"],
    steps: [
      "Sprawdź dostępność licencji",
      "Przypisz licencję i potwierdź aktywację",
    ],
  },
];
export const templateFor = (tag) =>
  processTemplates.find((t) => t.type === tag);
export const needsApproval = (tag) => !!templateFor(tag);
export const dateOK = (s) =>
  typeof s === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
export function validateDependencies(item, rows) {
  const byId = new Map(rows.map((t) => [t.id, t]));
  const pending = [...item.depends],
    seen = new Set();
  while (pending.length) {
    const id = pending.pop(),
      node = byId.get(id);
    if (id === item.id) throw Error("Zależność utworzyłaby pętlę.");
    if (!node || node.project !== item.project)
      throw Error("Wybierz zadanie z tego projektu.");
    if (seen.has(id)) continue;
    seen.add(id);
    pending.push(...(node.depends || []));
  }
  if (item.status > 0 && item.depends.some((id) => byId.get(id).status !== 3))
    throw Error(
      "Najpierw ukończ zadania blokujące albo przenieś tę kartę do „Do zrobienia”.",
    );
}
export function risk(t) {
  const { first, left } = measure(t);
  return t.status >= 4
    ? Infinity
    : Math.min(
        t.reply ? Infinity : first,
        [2, 3].includes(t.status) ? Infinity : left,
      );
}
export function deskReport(tickets) {
  const result = {
    total: tickets.length,
    open: 0,
    waiting: 0,
    risk: 0,
    breached: 0,
    unassigned: 0,
    reopened: 0,
  };
  for (const t of tickets) {
    if (t.reopened) result.reopened++;
    if (t.status >= 4) continue;
    result.open++;
    if (!t.who) result.unassigned++;
    if (t.status === 2) result.waiting++;
    const left = risk(t);
    if (left < 0) result.breached++;
    else if (left <= 1) result.risk++;
  }
  const metric = (kind) => {
    const samples = tickets
      .filter(
        (t) =>
          t.status !== 6 &&
          (kind === "first" ? t.reply || t.resolved : t.resolved),
      )
      .map((t) => measure(t)[kind]);
    const times = tickets
      .filter(
        (t) =>
          t.status !== 6 &&
          (kind === "first" ? t.reply || t.resolved : t.resolved),
      )
      .map(
        (t) =>
          measure(t)[kind === "first" ? "responseHours" : "resolutionHours"],
      )
      .sort((a, b) => a - b);
    const n = times.length;
    return {
      n,
      met: samples.filter((x) => x >= 0).length,
      p90: n ? times[Math.ceil(0.9 * n) - 1] : null,
      median: n
        ? (times[Math.floor((n - 1) / 2)] + times[Math.floor(n / 2)]) / 2
        : null,
    };
  };
  return { ...result, first: metric("first"), solution: metric("left") };
}

// A forecast in working hours from today's start. Finish-to-start dependencies,
// no implicit leveling. Completed work contributes no remaining duration.
export function forecast(tasks, today = day()) {
  const a = new Date(today + "T12:00:00Z");
  const dates = [];
  const extend = () => {
    while (!(a.getUTCDay() % 6)) a.setUTCDate(a.getUTCDate() + 1);
    dates.push(a.toISOString().slice(0, 10));
    a.setUTCDate(a.getUTCDate() + 1);
  };
  extend();
  const dateAt = (i) => {
    while (dates.length <= i) extend();
    return dates[i];
  };
  const active = tasks.filter((t) => t.status !== 3);
  const nodes = new Map(
    active.map((t) => [
      t.id,
      {
        task: t,
        hours: t.estimate || 8,
        start: 0,
        end: 0,
        children: [],
        incoming: 0,
      },
    ]),
  );
  for (const node of nodes.values()) {
    for (const id of node.task.depends || []) {
      const prev = nodes.get(id);
      if (prev) {
        prev.children.push(node);
        node.incoming++;
      }
    }
  }
  const sorted = [...nodes.values()].filter((n) => !n.incoming);
  for (const node of sorted) {
    const date = node.task.startDate;
    if (date && date > today) {
      const limit = Math.min(
        Math.floor((Date.parse(date) - Date.parse(today)) / 86400000),
        36525,
      );
      const weeks = Math.floor(limit / 7);
      let at = Math.max(0, weeks * 5 - 1);
      while (dateAt(at) < date && at < 26100) at++;
      node.start = Math.max(node.start, at * 8);
    }
    node.end = node.start + node.hours;
    node.from = dateAt(Math.floor(node.start / 8));
    node.to = dateAt(Math.ceil(node.end / 8) - 1);
    node.late = !!node.task.date && node.task.date < node.to;
    for (const next of node.children) {
      next.start = Math.max(next.start, node.end);
      if (--next.incoming === 0) sorted.push(next);
    }
  }
  if (sorted.length !== active.length) throw Error("Pętla zależności");
  const end = sorted.reduce((max, n) => Math.max(max, n.end), 0);
  for (const node of [...sorted].reverse()) {
    const latest = node.children.length
      ? Math.min(...node.children.map((x) => x.latest))
      : end;
    node.latest = latest - node.hours;
    node.slack = Math.max(0, node.latest - node.start);
    node.critical = node.slack < 0.001;
  }
  return {
    items: sorted,
    dates,
    end,
    finish: end ? dateAt(Math.ceil(end / 8) - 1) : null,
  };
}
// Sweep per assignee. Report one overlapping neighbour per conflicting task.
export function collisions(items) {
  const last = new Map(),
    conflicts = new Map();
  for (const n of [...items].sort((a, b) => a.start - b.start)) {
    if (!n.task.who) continue;
    const prev = last.get(n.task.who);
    if (prev && prev.end > n.start) {
      conflicts.set(n.task.id, prev.task.id);
      conflicts.set(prev.task.id, n.task.id);
    }
    if (!prev || prev.end < n.end) last.set(n.task.who, n);
  }
  return conflicts;
}
// Keep the actual graph untouched. The extra edges belong only to the scenario.
// A predecessor has strictly earlier baseline start, so this order stays acyclic.
export function simulateCapacity(tasks, base, today = day()) {
  const order = [...base.items].sort(
    (a, b) =>
      a.start - b.start ||
      (b.task.priority || 0) - (a.task.priority || 0) ||
      (a.task.date || "9999").localeCompare(b.task.date || "9999") ||
      a.task.id.localeCompare(b.task.id),
  );
  const previous = new Map(),
    predecessor = new Map();
  for (const { task: t } of order) {
    if (!t.who) continue;
    const before = previous.get(t.who);
    if (before && !t.depends?.includes(before)) predecessor.set(t.id, before);
    previous.set(t.who, t.id);
  }
  const scenario = forecast(
    tasks.map((t) =>
      predecessor.has(t.id)
        ? { ...t, depends: [...(t.depends || []), predecessor.get(t.id)] }
        : t,
    ),
    today,
  );
  const original = new Map(base.items.map((n) => [n.task.id, n]));
  for (const n of scenario.items) {
    const before = original.get(n.task.id);
    n.task = before.task;
    n.after = predecessor.get(n.task.id);
    n.delay = n.start - before.start;
  }
  return scenario;
}
