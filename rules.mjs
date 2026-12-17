import { condition, rule, clean, ensure } from "./schema.mjs";
import { levels, ticketStates } from "./seed.mjs";
export const triggers = [
  "Utworzono zgłoszenie",
  "Zmieniono status",
  "Dodano użytkownika",
  "Opublikowano formularz",
  "Dodano komentarz",
  "Przekroczono SLA",
  "Osiągnięto datę",
  "Zmieniono skład działu",
];
export const actions = [
  "Przypisz agenta",
  "Przypisz dział",
  "Zmień status",
  "Ustaw priorytet",
  "Utwórz zadanie",
  "Powiadom",
  "Wyślij e-mail",
  "Poproś o akceptację",
  "Dodaj zależność",
  "Wywołaj API",
  "Odczekaj",
];
export const traits = [
  ["type", "Typ sprawy"],
  ["priority", "Priorytet"],
  ["status", "Status"],
  ["group", "Dział"],
  ["role", "Rola autora"],
  ["hour", "Godzina"],
  ["weekday", "Dzień tygodnia (0 = niedziela)"],
  ["presence", "Dostępność opiekuna"],
].map(([id, label]) => ({
  id,
  label,
  options: id === "priority" ? levels : id === "status" ? ticketStates : [],
}));
export const vars = (x, get, now) => ({
  type: x.tag || x.kind,
  priority: levels[x.priority],
  status: ticketStates[x.status],
  group: get(x.department)?.title,
  role: get(x.by)?.role,
  hour: new Date(now).getHours(),
  weekday: new Date(now).getDay(),
  presence: get(x.who)?.availability || "Dostępny",
  ...Object.fromEntries(
    Object.entries(x.submission?.values || {}).map(([k, v]) => [
      "answer_" + k,
      v,
    ]),
  ),
});
export const matches = (a, x, get, now) =>
  !!x &&
  (!a.form || a.form === x.submission?.form) &&
  condition(a.when, vars(x, get, now));
export function compile(input, ctx) {
  const { get, org, agent } = ctx;
  const is = (id, k) => get(id)?.kind === k && get(id).org === org;
  ensure(
    triggers.includes(input.trigger) &&
      Array.isArray(input.actions) &&
      input.actions.length &&
      input.actions.length <= 24,
    "Dodaj od 1 do 24 akcji.",
  );
  const form = clean(input.form);
  ensure(!form || (is(form, "form") && get(form).published));
  const ids = new Set(traits.map((t) => t.id));
  if (form)
    for (const f of get(form).published.definition.fields)
      ids.add("answer_" + f.id);
  const list = input.actions.map((a) => {
    const name = a.name,
      value = clean(a.value, 250),
      extra = clean(a.extra, 250);
    ensure(actions.includes(name));
    const i = actions.indexOf(name);
    if ([0, 5, 6].includes(i))
      ensure(
        (i === 5 && !value) ||
          (is(value, "user") &&
            !get(value).disabled &&
            (i !== 0 || agent(get(value)))),
        "Sprawdź odbiorcę akcji.",
      );
    if (i === 1) ensure(is(value, "department"), "Wybierz dział.");
    if (i === 2)
      ensure(
        ["0", "1", "3"].includes(value),
        "Niedozwolony status automatyczny.",
      );
    if (i === 3)
      ensure(["0", "1", "2", "3"].includes(value), "Wybierz priorytet.");
    if (i === 4)
      ensure(is(value, "project") && extra, "Wybierz projekt i tytuł zadania.");
    if (i === 8)
      ensure(
        is(value, "task") &&
          is(extra, "task") &&
          get(value).project === get(extra).project &&
          get(value).department === get(extra).department,
        "Wybierz zadania z jednej listy dostępu.",
      );
    if (i === 10)
      ensure(
        +value >= 1 && +value <= 43200,
        "Podaj opóźnienie w minutach od 1 do 43200.",
      );
    return { name, value, extra };
  });
  return {
    title: ctx.required(input.title),
    trigger: input.trigger,
    form,
    when: rule(input.when, ids),
    actions: list,
    enabled: !!input.enabled,
  };
}
function events(x, p) {
  const events = [];
  if (x.kind === "ticket" && !x.removedAt) {
    if (!p) events.push(triggers[0]);
    else if (x.status !== p.status) events.push(triggers[1]);
    if (!p?.slaEvent && x.slaEvent) events.push(triggers[5]);
    if (!p?.dateEvent && x.dateEvent) events.push(triggers[6]);
  }
  if (x.kind === "user" && !p) events.push(triggers[2]);
  if (x.kind === "form" && x.published?.number !== p?.published?.number)
    events.push(triggers[3]);
  if (
    x.kind === "department" &&
    JSON.stringify(x.members) !== JSON.stringify(p?.members)
  )
    events.push(triggers[7]);
  if (p && x.comments?.length > p.comments?.length) events.push(triggers[4]);
  return events;
}
export function engine(items, ctx, resume = null) {
  const { all, get, uid, admin, agent, visible, validateDependencies } = ctx,
    now = Date.now();
  const rules = all("automation").filter((r) => r.enabled);
  if (!rules.length && !resume) return items;
  const pending = new Map(items.map((t) => [t.id, t]));
  const find = (id) => pending.get(id) || get(id);
  const ids = new Map();
  for (const initial of items) {
    const triggersFor = resume
      ? [resume.trigger]
      : events(initial, get(initial.id));
    for (const trigger of triggersFor)
      for (const r of rules) {
        if (
          r.org !== initial.org ||
          r.trigger !== trigger ||
          (resume && resume.rule !== r.id)
        )
          continue;
        const owner = get(r.by);
        const source = find(initial.id);
        if (!resume && !matches(r, source, find, now)) continue;
        const make = (kind) => ({
          id: uid(),
          kind,
          org: r.org,
          by: r.by,
          at: now,
        });
        const extra = [];
        let x = { ...source },
          message = "Wykonano",
          count = 0,
          changed = false;
        try {
          ensure(
            owner && !owner.disabled && admin(owner) && visible(source, owner),
            "Brak dostępu autora automatyzacji.",
          );
          if (resume)
            ensure(
              r.version === resume.version,
              "Po zaplanowaniu zmieniono regułę.",
            );
          const index = resume?.next || 0;
          for (const [offset, a] of r.actions.slice(index).entries()) {
            const i = actions.indexOf(a.name),
              v = a.value,
              person = find(v),
              text = a.extra || x.title || x.name || r.title;
            if ([0, 1, 2, 3, 7].includes(i)) {
              ensure(
                x.kind === "ticket" && x.status < 4,
                "Akcja wymaga otwartej sprawy.",
              );
              if (i === 0) {
                ensure(
                  person?.org === r.org &&
                    !person.disabled &&
                    agent(person) &&
                    visible(x, person),
                  "Agent nie ma dostępu.",
                );
                x.who = v;
              }
              if (i === 1) {
                ensure(
                  person?.kind === "department" && person.org === r.org,
                  "Brak działu.",
                );
                x.department = v;
                if (x.who && !visible(x, find(x.who))) x.who = "";
              }
              if (i === 2 || i === 7) {
                ensure(
                  x.status !== 2 || i === 7,
                  "Automatyzacja nie może zatwierdzić wniosku.",
                );
                if (x.status === 3)
                  x.pauses = [...(x.pauses || []), [x.changed, now]];
                x.status = i === 7 ? 2 : +v;
                x.changed = now;
                if (i === 7) x.decision = null;
              }
              if (i === 3) x.priority = +v;
              changed = true;
            } else if (i === 4) {
              ensure(person?.kind === "project" && person.org === r.org);
              const start =
                ids.get(v) ||
                all("task")
                  .filter((t) => t.project === v)
                  .reduce(
                    (max, t) => Math.max(max, +t.key.split("-").pop() || 0),
                    0,
                  );
              ids.set(v, start + 1);
              extra.push({
                ...make("task"),
                title: a.extra,
                project: v,
                key: person.key + "-" + (start + 1),
                status: 0,
                version: 1,
                body: "",
                tag: "Automatyzacja",
                who: "",
                date: "",
                comments: [],
                checks: [],
                priority: 1,
                depends: [],
              });
            } else if (i === 5) {
              const target = find(v || x.by);
              ensure(
                target && !target.disabled && visible(x, target),
                "Odbiorca nie ma dostępu.",
              );
              extra.push({
                ...make("notice"),
                by: target.id,
                target: x.id,
                title: r.title,
                body: text,
              });
            } else if (i === 8) {
              const t = extra.findLast((n) => n.id === v) || person,
                prev = find(a.extra);
              ensure(
                t &&
                  prev &&
                  t.project === prev.project &&
                  (t.department || "") === (prev.department || "") &&
                  t.org === r.org,
              );
              const next = {
                ...t,
                version: (t.version || 0) + 1,
                depends: [...new Set([...(t.depends || []), prev.id])],
              };
              validateDependencies(next, [
                ...all("task").map((t) => find(t.id)),
                ...extra.filter((t) => t.kind === "task"),
              ]);
              extra.push(next);
            } else if (i === 10) {
              extra.push({
                ...make("job"),
                type: "delay",
                rule: r.id,
                version: r.version,
                trigger: r.trigger,
                target: x.id,
                next: index + offset + 1,
                due: now + +v * 60000,
              });
              message = "Odroczono";
              break;
            } else {
              const type = i === 6 ? "email" : "api";
              ensure(
                endpoint(type),
                "Brak skonfigurowanego połączenia " + type + ".",
              );
              if (i === 6)
                ensure(
                  person?.org === r.org && visible(x, person),
                  "Brak dostępu odbiorcy.",
                );
              extra.push({
                ...make("job"),
                type,
                rule: r.id,
                version: r.version,
                target: x.id,
                due: now,
                to: v,
                text,
              });
              message = "Przekazano do kolejki";
            }
            count++;
          }
          if (changed) {
            x.version = (x.version || 0) + 1;
            x.history = [
              ...(x.history || []),
              {
                at: now,
                name: "Automatyzacja",
                by: r.by,
                status: x.status,
                detail: r.title,
              },
            ];
            pending.set(x.id, x);
            if (x.who && x.who !== source.who)
              extra.push({
                ...make("notice"),
                by: x.who,
                target: x.id,
                title: "Przydzielono " + x.key,
                body: x.title,
              });
          }
          for (const t of extra) pending.set(t.id, t);
        } catch (e) {
          message = "Błąd · " + e.message;
          count = 0;
        }
        const log = {
          ...make("run"),
          title: r.title,
          rule: r.id,
          target: source.id,
          message,
          count,
        };
        pending.set(log.id, log);
      }
  }
  return [...pending.values()].filter(
    (item) =>
      item.kind !== "notice" ||
      !find(item.target) ||
      visible(find(item.target), find(item.by)),
  );
}
export function endpoint(type) {
  const url =
    process.env[type === "email" ? "SUPERNOVA_EMAIL_URL" : "SUPERNOVA_API_URL"];
  return url && /^https:\/\//i.test(url) && URL.canParse(url) ? url : "";
}
