import { validGraph, nodeTypes } from "./graph.mjs";
import { compile, matches } from "./rules.mjs";
import {
  ensure as check,
  clean,
  definition,
  normalize,
  refs,
  changes,
  classic,
  strVal,
} from "./schema.mjs";
import { levels } from "./seed.mjs";
export const studioOps = new Set([
  "nodeTemplate",
  "canvas",
  "automation",
  "testAutomation",
  "saveForm",
  "publishForm",
  "archiveForm",
  "submit",
  "correct",
  "discardSubmission",
  "upload",
  "asset",
  "routeTicket",
  "relation",
  "availability",
  "folder",
]);
export const isMember = (id, u, get) =>
  !id ||
  (get(id)?.kind === "department" &&
    get(id).org === u.org &&
    get(id).members.includes(u.id));
export const nextKey = (all, org) =>
  "IT-" +
  (all("ticket").reduce(
    (m, t) => (t.org === org ? Math.max(m, parseInt(t.key.slice(3)) || 0) : m),
    0,
  ) +
    1);
export function scope(r, u, { get, admin, agent }) {
  if (r.removedAt || r.kind === "blob") return false;
  if (["automation", "run", "job", "formEdit"].includes(r.kind))
    return r.org === u.org && admin(u);
  if (r.kind === "ticket")
    return (
      r.org === u.org &&
      (admin(u) ||
        r.by === u.id ||
        (agent(u) && isMember(r.department, u, get)))
    );
  if (["form", "canvas", "asset", "folder"].includes(r.kind)) {
    if (r.org !== u.org) return false;
    if (admin(u)) return true;
    if (r.kind === "form" && r.archived) return false;
    return (
      isMember(r.department, u, get) &&
      (!r.readers?.length ||
        r.readers.includes(u.id) ||
        r.by === u.id ||
        r.editors?.includes(u.id))
    );
  }
  return null;
}
export function redact(x, u, { get, admin, visible }) {
  if (x.kind === "canvas") {
    x.nodes = x.nodes.map((n) => ({
      ...n,
      links: n.links.filter((id) => get(id) && visible(get(id), u)),
      members: n.members.filter((id) => get(id) && visible(get(id), u)),
    }));
  }
  if (x.kind === "form" && !admin(u)) {
    delete x.versions;
    delete x.draft;
  }
  if (x.kind === "ticket") {
    if (x.links)
      x.links = x.links.filter((id) => get(id) && visible(get(id), u));
    if (x.submission) {
      const sub = x.submission;
      const redactValues = (values) =>
        Object.fromEntries(
          Object.entries(values).map(([k, v]) => [
            k,
            Object.hasOwn(
              refs,
              sub.definition.fields.find((f) => f.id === k)?.type,
            ) &&
            (!get(v) || !visible(get(v), u))
              ? "Niedostępny rekord"
              : v,
          ]),
        );
      x.submission = {
        ...sub,
        original: redactValues(sub.original),
        values: redactValues(sub.values),
        corrections: sub.corrections.map((c) => ({
          ...c,
          changes: c.changes.map((d) => ({
            ...d,
            before:
              d.before == null
                ? null
                : redactValues({ [d.field]: d.before })[d.field],
            after:
              d.after == null
                ? null
                : redactValues({ [d.field]: d.after })[d.field],
          })),
        })),
      };
    }
  }
  return x;
}
export function fileAccess(r, u, { get, visible }) {
  if (!r || r.kind !== "blob" || !u || u.disabled || r.org !== u.org)
    return false;
  if (!r.target) return r.by === u.id;
  const owner = get(r.target);
  return !!owner && visible(owner, u);
}
export function checkRevision(b, r) {
  check(
    !r || b.version === (r.version || 0),
    "Wersja zmieniła się. Sprawdź najnowsze dane przed zapisem.",
  );
}
export async function studio(b, ctx) {
  const {
    r,
    get,
    all,
    now,
    org,
    u,
    put,
    make,
    admin,
    agent,
    visible,
    notify,
    required,
  } = ctx;
  const own = (kind, id) => get(id)?.kind === kind && get(id).org === org;
  const active = (id) => own("user", id) && !get(id).disabled;
  const validDept = (id) => !id || own("department", id);
  const audit = (action, title, detail = "") => ({
    ...make("audit"),
    action,
    title,
    detail,
  });
  const observe = (id) => get(id) && visible(get(id), u);
  const related = (type, id) =>
    observe(id) && get(id).org === org && refs[type].includes(get(id).kind);
  const version = (r?.version || 0) + 1;
  const history = (x, detail) => [
    ...(x.history || []),
    { at: now, by: u.id, name: u.name, status: x.status, detail },
  ];

  if (["automation", "testAutomation"].includes(b.op)) {
    check(admin(u) && (!r || own("automation", r.id)));
    const data = compile(b, ctx);
    if (b.op === "testAutomation") {
      const target = get(b.target);
      check(
        target?.org === org &&
          visible(target, u) &&
          ["ticket", "task", "user", "department", "form"].includes(
            target.kind,
          ),
        "Wybierz rekord testowy.",
      );
      return {
        simulation: matches(data, target, get, now)
          ? data.actions.map((a) => a.name)
          : [],
      };
    }
    checkRevision(b, r);
    const x = { ...(r || make("automation")), ...data, by: u.id, version };
    await put(
      x,
      audit(
        data.enabled ? "Włączono automatyzację" : "Zapisano regułę",
        x.title,
      ),
    );
    return { saved: x.id };
  }
  if (b.op === "nodeTemplate") {
    check(!r && admin(u), "Nowe typy elementów tworzy administrator.");
    const title = required(b.title),
      names = all("nodeTemplate")
        .filter((t) => t.org === org)
        .map((t) => t.title);
    check(
      names.length < 80 &&
        title.length <= 55 &&
        ![...nodeTypes, ...names].some(
          (t) => t.toLowerCase() === title.toLowerCase(),
        ),
      "Podaj unikalną nazwę typu do 55 znaków.",
    );
    check(
      Array.isArray(b.fields) && b.fields.length > 0 && b.fields.length <= 20,
      "Podaj od 1 do 20 pól.",
    );
    const fields = b.fields.map((t) => required(t));
    check(
      new Set(fields).size === fields.length,
      "Nazwy pól muszą być unikalne.",
    );
    const x = { ...make("nodeTemplate"), title, fields };
    await put(x, audit("Utworzono typ elementu", title));
    return { saved: x.id };
  }
  if (b.op === "canvas") {
    check(!r || own("canvas", r.id));
    check(
      admin(u) ||
        (!r
          ? u.role !== "Obserwator"
          : r.by === u.id || r.editors.includes(u.id)),
      "Mapa jest tylko do odczytu.",
    );
    checkRevision(b, r);
    const person = (id) => own("user", id),
      link = (id) =>
        observe(id) &&
        get(id).org === org &&
        [
          "user",
          "department",
          "task",
          "ticket",
          "post",
          "project",
          "asset",
          "form",
          "canvas",
          "automation",
        ].includes(get(id).kind);
    const data = validGraph(b, link, person, r);
    const types = new Set([
      ...nodeTypes,
      ...all("nodeTemplate")
        .filter((t) => t.org === org)
        .map((t) => t.title),
    ]);
    check(
      data.nodes.every((n) => types.has(n.type)),
      "Nieznany typ elementu.",
    );
    const x = {
      ...(r || make("canvas")),
      ...data,
      version,
      title: required(b.title),
      updated: now,
      department: clean(b.department),
      editors: [...new Set(b.editors || [])],
      readers: [...new Set(b.readers || [])],
    };
    check(
      (validDept(x.department) && isMember(x.department, u, get)) ||
        (admin(u) && validDept(x.department)),
    );
    check(
      x.readers.every(person) &&
        x.editors.every(person) &&
        x.editors.every((id) => get(id).role !== "Obserwator"),
      "Obserwator może wyłącznie czytać mapę.",
    );
    if (r && !admin(u) && r.by !== u.id)
      check(
        r.department === x.department &&
          ["readers", "editors"].every(
            (k) => JSON.stringify(r[k]) === JSON.stringify(x[k]),
          ),
        "Tylko właściciel udostępnia mapę.",
      );
    check(
      Buffer.byteLength(JSON.stringify(x)) < 11000000,
      "Mapa jest za duża.",
    );
    x.log = [
      ...(r?.log || []),
      {
        by: u.id,
        name: u.name,
        at: now,
        detail: clean(b.detail) || "Zapisano układ",
        version,
      },
    ].slice(-150);
    await put(x);
    return { saved: x.id };
  }
  if (b.op === "availability") {
    check(
      ["Dostępny", "Zajęty", "Na przerwie", "Nie przeszkadzać"].includes(
        b.value,
      ),
    );
    return put({ ...u, availability: b.value });
  }
  if (b.op === "upload") {
    check(
      !r && typeof b.content === "string" && b.content.length <= 4200000,
      "Limit pliku to 3 MB.",
    );
    const name = required(b.name).replace(/[\\/\x00-\x1f]/g, "_"),
      bytes = Buffer.from(b.content, "base64");
    check(
      bytes.length &&
        bytes.length <= 3145728 &&
        bytes.toString("base64") === b.content &&
        /\.(png|jpe?g|webp|pdf|txt|csv|docx|xlsx|zip)$/i.test(name),
      "Wybierz obraz, PDF, TXT, CSV, DOCX, XLSX lub ZIP do 3 MB.",
    );
    check(
      all("blob").filter((x) => x.by === u.id && !x.target).length < 35,
      "Za dużo nieprzypisanych załączników.",
    );
    const file = {
      ...make("blob"),
      name,
      size: bytes.length,
      content: b.content,
    };
    await put(file);
    return { file: { id: file.id, name, size: file.size } };
  }
  if (["saveForm", "publishForm", "archiveForm"].includes(b.op)) {
    check(
      admin(u) && (!r || own("form", r.id)),
      "Formularze publikuje administrator.",
    );
    checkRevision(b, r);
    if (b.op === "archiveForm") {
      check(r?.published);
      return put(
        { ...r, archived: !r.archived, version },
        audit(
          r.archived ? "Przywrócono formularz" : "Wycofano formularz",
          r.title,
        ),
      );
    }
    const publish = b.op === "publishForm",
      draft = definition(b.definition, publish);
    check(
      validDept(draft.department) && validDept(draft.route),
      "Niedostępny dział.",
    );
    const x = { ...(r || make("form")), draft, version, updated: now };
    if (publish) {
      const published = {
        number: (r?.published?.number || 0) + 1,
        at: now,
        by: u.id,
        definition: draft,
      };
      Object.assign(x, {
        title: draft.title,
        department: draft.department,
        versions: [...(r?.versions || []), published],
        published,
        archived: false,
      });
    } else if (!x.published) {
      x.title = draft.title;
      x.archived = true;
    }
    check(
      Buffer.byteLength(JSON.stringify(x)) < 12000000,
      "Osiągnięto limit wersji. Utwórz kopię formularza.",
    );
    await put(
      x,
      ...(publish
        ? [audit("Opublikowano formularz", x.title, "v" + x.published.number)]
        : []),
    );
    return { saved: x.id };
  }
  if (b.op === "submit") {
    check(
      r?.kind === "form" &&
        r.published &&
        !r.archived &&
        b.number === r.published.number,
      "Formularz uległ zmianie. Otwórz aktualną wersję.",
    );
    const { definition: def, number } = r.published;
    const x = make("ticket"),
      files = [];
    const values = normalize(def, b.values, (type, id) => {
      if (type !== "file") return related(type, id);
      const f = get(id);
      if (
        !own("blob", id) ||
        f.target ||
        f.by !== u.id ||
        files.some((y) => y.id === id)
      )
        return false;
      files.push({ ...f, target: x.id });
      return true;
    });
    const initial = (type) =>
      values[def.fields.find((f) => f.type === type)?.id];
    const department = def.route || def.department;
    check(validDept(department), "Zaktualizuj dział obsługujący formularz.");
    const activeTickets = all("ticket").filter(
      (t) => t.org === org && !t.removedAt && t.status < 4,
    );
    const count = (id) => activeTickets.filter((t) => t.who === id).length;
    const owners = all("user")
      .filter(
        (a) =>
          a.org === org &&
          !a.disabled &&
          agent(a) &&
          !admin(a) &&
          isMember(department, a, get),
      )
      .sort((a, b) => count(a.id) - count(b.id));
    const status = def.approval ? 2 : 0;
    Object.assign(x, {
      version: 1,
      key: nextKey(all, org),
      tag: def.category,
      title: def.title,
      body: "",
      department,
      who: owners[0]?.id || "",
      status,
      changed: now,
      priority: initial("priority")
        ? levels.indexOf(initial("priority"))
        : def.priority,
      comments: [],
      checks: def.steps.map((text) => ({ text, done: false })),
      ...(def.steps.length ? { process: def.title, answers: [] } : {}),
      submission: {
        form: r.id,
        definition: def,
        number,
        values,
        original: values,
        corrections: [],
        files: files.map(({ id, name, size }) => ({ id, name, size })),
      },
    });
    x.history = history(x, "Wysłano formularz v" + number);
    await put(x, ...files, ...notify(x, "dodaje zgłoszenie"));
    return { saved: x.id };
  }
  if (b.op === "folder" || b.op === "asset") {
    check(admin(u) && (!r || own(b.op, r.id)));
    checkRevision(b, r);
    const x = {
      ...(r || make(b.op)),
      title: required(b.title),
      description: clean(b.description, 3000),
      version,
      department: clean(b.department),
      who: clean(b.who),
      status: clean(b.status),
      code: clean(b.code),
    };
    check(validDept(x.department) && (!x.who || active(x.who)));
    if (b.op === "folder") {
      x.project = b.project;
      x.parent = clean(b.parent);
      x.level = b.level;
      check(
        own("project", x.project) &&
          ["Przestrzeń", "Folder", "Lista"].includes(x.level),
      );
      if (x.parent)
        check(
          own("folder", x.parent) &&
            get(x.parent).project === x.project &&
            get(x.parent).level ===
              (x.level === "Lista" ? "Folder" : "Przestrzeń") &&
            get(x.parent).department === x.department &&
            x.level !== "Przestrzeń",
        );
      else check(x.level === "Przestrzeń", "Wybierz element nadrzędny.");
      if (r)
        check(
          r.project === x.project &&
            r.level === x.level &&
            r.department === x.department,
        );
    }
    return put(
      x,
      audit("Zapisano " + (b.op === "asset" ? "zasób" : "strukturę"), x.title),
    );
  }
  check(r?.kind === "ticket" && r.org === org && !r.removedAt);
  checkRevision(b, r);
  if (b.op === "discardSubmission") {
    check(
      (admin(u) || r.by === u.id) && b.confirm === true,
      "Potwierdź usunięcie własnego wpisu.",
    );
    return put(
      { ...r, removedAt: now, removedBy: u.id, version },
      audit("Usunięto wpis", r.key),
      ...all("notice")
        .filter((n) => n.target === r.id)
        .map((n) => ({ id: n.id, deleted: true })),
    );
  }
  if (b.op === "routeTicket" || b.op === "relation") {
    check(agent(u));
    const x = { ...r, version };
    if (b.op === "routeTicket") {
      check(admin(u) && validDept(b.department));
      x.department = clean(b.department);
      if (x.who && !isMember(x.department, get(x.who), get)) x.who = "";
    } else {
      const t = get(b.link);
      check(
        t &&
          t.id !== r.id &&
          t.org === org &&
          visible(t, u) &&
          ["task", "project", "asset", "form", "post", "ticket"].includes(
            t.kind,
          ),
      );
      x.links = r.links?.includes(t.id)
        ? r.links.filter((i) => i !== t.id)
        : [...(r.links || []), t.id];
    }
    x.history = history(
      r,
      b.op === "relation"
        ? "Zmieniono powiązania"
        : "Zmieniono zespół realizujący",
    );
    return put(x, ...notify(x, "aktualizuje zgłoszenie"));
  }
  check(
    admin(u) && b.correct === true && b.confirm === true,
    "Wymagana potwierdzona korekta administratora.",
  );
  const reason = required(b.reason),
    prev = r.submission || classic(r);
  const raw = { ...b.values };
  for (const f of prev.definition.fields)
    if (f.type === "file") {
      check(
        JSON.stringify(raw[f.id]) === JSON.stringify(prev.values[f.id]),
        "Załączniki pozostają niezmienne.",
      );
    }
  const values = normalize(
    prev.definition,
    raw,
    (type, id) => type === "file" || related(type, id),
  );
  for (const f of prev.definition.fields)
    if (f.type === "file")
      check(
        JSON.stringify(values[f.id]) === JSON.stringify(prev.values[f.id]),
        "Korekta nie może ukryć załączników.",
      );
  const diff = changes(prev.definition, prev.values, values);
  check(diff.length > 0, "Brak zmian do zapisania.");
  const correction = { at: now, by: u.id, name: u.name, reason, changes: diff };
  const x = {
    ...r,
    version,
    submission: {
      ...prev,
      original: prev.original || prev.values,
      values,
      corrections: [...(prev.corrections || []), correction],
    },
    history: history(r, "Korekta · " + reason),
  };
  if (!prev.form) {
    x.title = values.title;
    x.body = values.body || "";
    x.date = values.date || "";
    x.answers = r.answers?.map((a, i) => ({ ...a, value: values["a" + i] }));
    if (x.tag === "Odejście" && x.answers?.length >= 2)
      check(
        x.answers[0].value.toLowerCase() !== x.answers[1].value.toLowerCase(),
        "Wskaż inną osobę.",
      );
    for (const key of ["scope", "urgency"])
      if (values[key])
        x[key] = prev.definition.fields
          .find((f) => f.id === key)
          .options.indexOf(values[key]);
  }
  check(
    Buffer.byteLength(JSON.stringify(x)) < 12000000,
    "Osiągnięto limit historii wpisu.",
  );
  return put(
    x,
    audit(
      "Korekta odpowiedzi",
      r.key,
      reason + " · " + diff.map((d) => d.label).join(", "),
    ),
    ...notify(x, "koryguje odpowiedzi"),
  );
}
