import { roles } from "./seed.mjs";
import { dateOK } from "./workflow.mjs";
export const operations = new Set([
  "teamTodo",
  "discardTodo",
  "focusStart",
  "focusPause",
  "focusResume",
  "focusSave",
  "focusCancel",
  "handover",
  "processStep",
]);
export const personalKinds = [
  "personal",
  "event",
  "prefs",
  "notice",
  "focus",
  "worklog",
];
export async function executeOperation(
  b,
  {
    now,
    u,
    r,
    org,
    all,
    get,
    put,
    make,
    admin,
    agent,
    check,
    required,
    notify,
    visible,
  },
) {
  const belongs = (k, id) => get(id)?.kind === k && get(id).org === org;
  const active = (id) => belongs("user", id) && !get(id).disabled;
  const sameVersion = () =>
    check(
      (b.version ?? 0) === (r?.version ?? 0),
      "Dane zmieniły się w innej sesji. Odśwież widok.",
    );
  const send = (by, title, body, target) => ({
    ...make("notice"),
    by,
    title,
    body,
    target,
  });
  const audit = (action, title, detail) => ({
    ...make("audit"),
    action,
    title,
    detail,
  });
  if (b.op === "teamTodo" || b.op === "discardTodo") {
    check(!r || belongs("teamTodo", r.id));
    sameVersion();
    if (b.op === "discardTodo") {
      check(r && (admin(u) || u.id === r.by));
      await put({ id: r.id, deleted: true });
      return;
    }
    const own = !r || admin(u) || r.by === u.id;
    check(own || r.who === u.id || !r.who, "To zadanie należy do innej osoby.");
    const who = b.who || "";
    check(
      !who || active(who) || who === r?.who,
      "Wybierz aktywną osobę z grupy.",
    );
    check(!b.date || dateOK(b.date), "Sprawdź termin.");
    if (!own)
      check(
        r.title === b.title &&
          r.date === (b.date || "") &&
          (who === r.who || (!r.who && who === u.id)),
        "Tylko autor lub administrator zmienia treść i przydział.",
      );
    const x = {
      ...(r || make("teamTodo")),
      title: required(b.title),
      date: b.date || "",
      who,
      done: !!b.done,
      changed: now,
      version: (r?.version || 0) + 1,
    };
    await put(
      x,
      ...[...new Set([x.by, who, r?.who])]
        .filter((id) => id && id !== u.id)
        .map((id) =>
          send(
            id,
            u.name + (x.done ? " kończy zadanie To Do" : " aktualizuje To Do"),
            x.title,
            x.id,
          ),
        ),
    );
    return;
  }
  if (b.op === "processStep") {
    check(agent(u) && r && belongs("ticket", r.id) && r.process);
    sameVersion();
    check(
      [0, 1].includes(r.status),
      "Krok wymaga akceptacji i aktywnej realizacji.",
    );
    const index = r.checks.findIndex((x) => !x.done);
    check(
      index >= 0 && index === b.index,
      "Wykonaj bieżący krok w odpowiedniej kolejności.",
    );
    const step = r.checks[index];
    const x = {
      ...r,
      version: (r.version || 0) + 1,
      status: 1,
      changed: r.status === 0 ? now : r.changed,
      who: r.who || u.id,
      checks: r.checks.map((s, i) =>
        i === index ? { ...s, done: true, name: u.name, at: now } : s,
      ),
      history: [
        ...(r.history || []),
        { status: 1, name: u.name, at: now, detail: step.text },
      ].slice(-100),
    };
    await put(
      x,
      audit("Krok procesu", r.key, step.text),
      ...notify(x, "potwierdza krok procesu"),
    );
    return;
  }
  if (b.op === "handover") {
    check(
      admin(u) && active(b.to) && belongs("user", b.from) && b.to !== b.from,
    );
    const target = get(b.to);
    check(target.role !== roles[4], "Wybierz osobę z prawem edycji.");
    const affected = all("task").filter(
      (t) => t.org === org && t.who === b.from && t.status !== 3,
    );
    const cases = all("ticket").filter(
      (t) => !t.removedAt && t.org === org && t.who === b.from && t.status < 4,
    );
    check(
      !cases.length || agent(target),
      "Do przejęcia zgłoszeń potrzebny jest agent IT lub administrator.",
    );
    check(
      affected.every(
        (t) =>
          admin(target) || get(t.project)?.members?.[target.id] !== roles[4],
      ),
      "Odbiorca jest obserwatorem w jednym z projektów.",
    );
    const list = [...affected, ...cases];
    check(
      list.every((t) => visible(t, target)),
      "Odbiorca nie ma dostępu do wszystkich wskazanych działów.",
    );
    check(
      list.length > 0 &&
        Array.isArray(b.preview) &&
        b.preview.length === list.length &&
        list.every((t) =>
          b.preview.some(
            (p) => p.id === t.id && p.version === (t.version || 0),
          ),
        ),
      "Zakres przekazania uległ zmianie. Sprawdź podgląd ponownie.",
    );
    const detail = get(b.from).name + " → " + target.name;
    await put(
      ...list.map((t) => ({
        ...t,
        who: b.to,
        version: (t.version || 0) + 1,
        history: [
          ...(t.history || []),
          { name: u.name, status: t.status, at: now, detail },
        ].slice(-100),
      })),
      audit("Przekazanie pracy", detail, list.map((t) => t.key).join(", ")),
      send(
        b.to,
        "Przekazano Ci pracę",
        list.length + " pozycji · " + detail,
        list[0].id,
      ),
    );
    return;
  }
  const current = all("focus").find((f) => f.by === u.id);
  if (b.op === "focusStart") {
    check(!current, "Masz rozpoczętą sesję. Zapisz ją albo anuluj.");
    const item = get(b.target);
    check(
      item &&
        visible(item, u) &&
        ["task", "personal", "teamTodo", "ticket"].includes(item.kind),
      "Wybierz dostępne zadanie.",
    );
    check(
      !item.done &&
        !(item.kind === "ticket" && item.status >= 4) &&
        !(item.kind === "task" && item.status === 3),
      "Ta pozycja jest już zakończona.",
    );
    check(
      !item.depends?.some((id) => get(id)?.status !== 3),
      "Zadanie jest zablokowane.",
    );
    check([15, 25, 50, 0].includes(b.minutes), "Wybierz długość sesji.");
    await put({
      ...make("focus"),
      target: item.id,
      start: now,
      limit: b.minutes * 60000,
      value: 0,
      version: 1,
    });
    return;
  }
  check(current && current.id === b.id, "Sesja została zakończona.");
  sameVersion();
  const value =
    current.value + (current.start ? Math.max(0, now - current.start) : 0);
  const updated = { ...current, value, version: current.version + 1 };
  if (b.op === "focusPause") {
    check(current.start);
    await put({ ...updated, start: 0 });
    return;
  }
  if (b.op === "focusResume") {
    check(!current.start);
    await put({ ...updated, start: now });
    return;
  }
  const remove = { id: current.id, deleted: true };
  if (b.op === "focusCancel") {
    await put(remove);
    return;
  }
  await put(remove, {
    ...make("worklog"),
    target: current.target,
    elapsed: value,
    started: current.at,
  });
}
