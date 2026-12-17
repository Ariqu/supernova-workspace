import { levels, ticketStates } from "./seed.mjs";
import { dateOK } from "./workflow.mjs";
export const kinds = {
  text: "Krótki tekst",
  textarea: "Długi tekst",
  number: "Liczba",
  email: "E-mail",
  tel: "Telefon",
  url: "Adres URL",
  checkbox: "Pole wyboru",
  radio: "Jedna odpowiedź",
  select: "Lista",
  multi: "Wielokrotny wybór",
  toggle: "Przełącznik",
  date: "Data",
  time: "Godzina",
  range: "Zakres dat",
  file: "Załączniki",
  user: "Użytkownik",
  team: "Zespół",
  department: "Dział",
  asset: "Zasób",
  ticket: "Zgłoszenie",
  priority: "Priorytet",
  status: "Status",
  location: "Lokalizacja",
  rich: "Tekst z formatowaniem",
  table: "Tabela",
  repeat: "Powtarzalny wpis",
  rating: "Ocena",
  slider: "Suwak",
  color: "Kolor",
  related: "Powiązany rekord",
  group: "Grupa warunkowa",
  heading: "Nagłówek",
  description: "Opis",
  divider: "Separator",
  section: "Sekcja",
  accordion: "Sekcja zwijana",
  container: "Kontener",
  columns: "Kolumny",
  tab: "Karta",
  info: "Informacja",
  warning: "Ostrzeżenie",
  image: "Obraz",
  page: "Nowa strona",
};
export const structural = Object.keys(kinds).slice(
  Object.keys(kinds).indexOf("group"),
);
export const operators = {
  eq: "równa się",
  contains: "zawiera",
  gt: "większe niż",
  lt: "mniejsze niż",
  empty: "puste",
  filled: "wypełnione",
  in: "na liście",
};
export const refs = {
  user: ["user"],
  team: ["department"],
  department: ["department"],
  asset: ["asset"],
  ticket: ["ticket"],
  related: ["task", "project", "asset", "post", "ticket"],
};
export const choices = (f) =>
  f.type === "priority"
    ? levels
    : f.type === "status"
      ? ticketStates
      : f.options || [];
export const clean = (v, n = 160) =>
  typeof v === "string" ? v.trim().slice(0, n) : "";
export function ensure(ok, msg = "Nieprawidłowe dane") {
  if (!ok) throw Error(msg);
}
export const strVal = (v) =>
  Array.isArray(v)
    ? v.map(strVal).join(" · ")
    : v === true
      ? "Tak"
      : v === false
        ? "Nie"
        : String(v ?? "");
export const empty = (v) =>
  v == null || v === "" || (Array.isArray(v) && !v.length);
export function condition(c, values) {
  if (!c) return true;
  if (c.mode)
    return c.mode === "all"
      ? c.rules.every((r) => condition(r, values))
      : c.mode === "any"
        ? c.rules.some((r) => condition(r, values))
        : !condition(c.rules[0], values);
  const v = values[c.field],
    a = strVal(v).toLowerCase(),
    b = String(c.value ?? "").toLowerCase();
  switch (c.op) {
    case "eq":
      return a === b;
    case "contains":
      return Array.isArray(v)
        ? v.some((z) => strVal(z).toLowerCase() === b)
        : a.includes(b);
    case "gt":
      return !empty(v) && +v > +b;
    case "lt":
      return !empty(v) && +v < +b;
    case "empty":
      return empty(v);
    case "filled":
      return !empty(v);
    case "in":
      return b
        .split(",")
        .map((s) => s.trim())
        .includes(a);
    default:
      return false;
  }
}
export function rule(c, ids, depth = 0) {
  if (!c) return null;
  ensure(depth < 5, "Warunki mają zbyt wiele poziomów.");
  if (c.mode) {
    ensure(
      ["all", "any", "not"].includes(c.mode) &&
        Array.isArray(c.rules) &&
        c.rules.length &&
        c.rules.length < 16 &&
        c.rules.every(Boolean) &&
        (c.mode !== "not" || c.rules.length === 1),
      "Sprawdź grupę warunków.",
    );
    return { mode: c.mode, rules: c.rules.map((r) => rule(r, ids, depth + 1)) };
  }
  ensure(
    Object.hasOwn(operators, c.op) && ids.has(c.field),
    "Warunek musi wskazywać istniejące wcześniejsze pole.",
  );
  return { field: c.field, op: c.op, value: clean(c.value, 500) };
}
export const safeKey = (k) =>
  typeof k === "string" &&
  /^[a-zA-Z][a-zA-Z0-9_-]{0,60}$/.test(k) &&
  !Object.hasOwn(Object.prototype, k);
export function definition(input, strict = true) {
  ensure(
    input &&
      Array.isArray(input.fields) &&
      input.fields.length <= 120 &&
      JSON.stringify(input).length < 120000,
    "Formularz może mieć do 120 elementów.",
  );
  const ids = new Set(),
    available = new Set();
  const title = clean(input.title);
  ensure(title, "Podaj nazwę formularza.");
  const fields = input.fields.map((f) => {
    ensure(
      safeKey(f.id) && !ids.has(f.id) && Object.hasOwn(kinds, f.type),
      "Niedozwolony lub powtórzony identyfikator pola.",
    );
    const label = clean(f.label),
      options = [
        ...new Set((f.options || []).map((v) => clean(v)).filter(Boolean)),
      ].slice(0, 100);
    if (strict) {
      ensure(label || f.type === "divider", "Każde pole musi mieć nazwę.");
      if (["select", "multi", "radio", "table"].includes(f.type))
        ensure(options.length, "Dodaj opcje lub kolumny w polu " + label);
      if (f.type === "image")
        ensure(/^https:\/\/[^ ]+$/i.test(f.image), "Wklej adres HTTPS obrazu.");
    }
    const bound = (n) =>
      n !== "" && n != null && Number.isFinite(+n) ? +n : null;
    const min = bound(f.min),
      max = bound(f.max);
    ensure(
      min === null || max === null || max >= min,
      "Sprawdź zakres pola " + label,
    );
    const out = {
      id: f.id,
      type: f.type,
      label,
      options,
      help: clean(f.help, 1500),
      hint: clean(f.hint, 250),
      image: clean(f.image, 1000),
      half: !!f.half,
      required: !!f.required,
      min,
      max,
      show: rule(f.show, available),
      require: rule(f.require, available),
    };
    ids.add(f.id);
    if (!structural.includes(f.type)) available.add(f.id);
    return out;
  });
  if (strict)
    ensure(available.size, "Dodaj przynajmniej jedno pole odpowiedzi.");
  const steps = (input.steps || [])
    .map((t) => clean(t))
    .filter(Boolean)
    .slice(0, 40);
  return {
    title,
    fields,
    steps,
    description: clean(input.description, 1600),
    category: clean(input.category) || "Ogólne",
    department: clean(input.department),
    route: clean(input.route),
    priority: [0, 1, 2, 3].includes(input.priority) ? input.priority : 1,
    approval: !!input.approval || !!steps.length,
    comments: input.comments !== false,
    accent: /^#[\da-f]{6}$/i.test(input.accent) ? input.accent : "#007aff",
  };
}
// Iterate in definition order. Hidden responses must never satisfy later conditions.
export function layout(def, raw) {
  const values = Object.create(null),
    out = [];
  let group = true,
    columns = false;
  for (const f of def.fields) {
    if (
      [
        "group",
        "section",
        "accordion",
        "container",
        "page",
        "tab",
        "columns",
      ].includes(f.type)
    ) {
      group = condition(f.show, values);
      columns = f.type === "columns";
    }
    if (!group || !condition(f.show, values)) continue;
    const required =
      f.required || (!!f.require && condition(f.require, values));
    out.push({
      ...f,
      half: f.half || (columns && !structural.includes(f.type)),
      required,
    });
    if (!structural.includes(f.type)) values[f.id] = raw?.[f.id];
  }
  return out;
}
export function normalize(def, raw, resolve = () => true) {
  ensure(
    raw && typeof raw === "object" && !Array.isArray(raw),
    "Brak odpowiedzi.",
  );
  const result = {};
  for (const f of layout(def, raw)) {
    if (structural.includes(f.type)) continue;
    let v = raw[f.id];
    const bad = () => {
      throw Error("Sprawdź pole „" + f.label + "”.");
    };
    const test = (b) => {
      if (!b) bad();
    };
    if (typeof v === "string") v = v.trim();
    if (empty(v)) {
      if (f.required) bad();
      continue;
    }
    const string = (x) => {
      test(typeof x === "string" && x.length <= 8000);
      return x.trim();
    };
    if (["toggle", "checkbox"].includes(f.type)) {
      test(typeof v === "boolean" && (!f.required || v));
    } else if (["multi", "range", "file", "repeat", "table"].includes(f.type)) {
      test(Array.isArray(v) && v.length <= 100);
      if (f.type === "table") {
        v = v.map((row) => {
          test(Array.isArray(row) && row.length === f.options.length);
          return row.map(string);
        });
        test(v.every((row) => row.some(Boolean)));
      } else {
        v = [...v.map(string)];
        test(v.every(Boolean));
      }
      if (f.type === "multi") test(v.every((z) => choices(f).includes(z)));
      if (f.type === "range")
        test(v.length === 2 && v.every(dateOK) && v[0] <= v[1]);
      if (f.type === "file")
        test(v.length <= 5 && v.every((id) => resolve("file", id)));
    } else if (["number", "slider", "rating"].includes(f.type)) {
      test(["string", "number"].includes(typeof v) && Number.isFinite(+v));
      v = +v;
      if (f.type === "rating") test(Number.isInteger(v) && v >= 1 && v <= 5);
      if (f.type === "slider") test(v >= (f.min ?? 0) && v <= (f.max ?? 100));
    } else {
      v = string(v);
      if (Object.hasOwn(refs, f.type)) test(resolve(f.type, v));
      if (["radio", "priority", "status", "select"].includes(f.type))
        test(choices(f).includes(v));
      if (f.type === "date") test(dateOK(v));
      if (f.type === "time") test(/^([01]\d|2[0-3]):[0-5]\d$/.test(v));
      if (f.type === "email") test(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v));
      if (f.type === "tel") test(/^\+?[\d ()-]{5,32}$/.test(v));
      if (f.type === "color") test(/^#[\da-f]{6}$/i.test(v));
      if (f.type === "url")
        test(/^https?:\/\/\S+$/i.test(v) && URL.canParse(v));
    }
    const n = typeof v === "number" ? v : v.length;
    test(!((f.min != null && n < f.min) || (f.max != null && n > f.max)));
    result[f.id] = v;
  }
  const keys = layout(def, result)
    .filter((f) => !structural.includes(f.type))
    .map((f) => f.id);
  ensure(
    Object.keys(result).every((k) => keys.includes(k)) &&
      layout(def, result).every(
        (f) =>
          !f.required || structural.includes(f.type) || !empty(result[f.id]),
      ),
    "Odśwież pola zależne i sprawdź wartości.",
  );
  ensure(JSON.stringify(result).length <= 95000, "Za duża odpowiedź.");
  return result;
}
export function changes(def, before, after) {
  return def.fields
    .filter(
      (f) =>
        JSON.stringify(before[f.id] ?? "") !==
        JSON.stringify(after[f.id] ?? ""),
    )
    .map((f) => ({
      field: f.id,
      label: f.label,
      before: before[f.id] ?? null,
      after: after[f.id] ?? null,
    }));
}
export function classic(ticket) {
  const fields = [
    { id: "title", type: "text", label: "Tytuł", required: true, max: 150 },
    { id: "body", type: "textarea", label: "Opis" },
  ];
  const values = { title: ticket.title, body: ticket.body || "" };
  for (const [i, a] of (ticket.answers || []).entries()) {
    fields.push({
      id: "a" + i,
      label: a.label,
      type: "text",
      required: true,
      max: 150,
    });
    values["a" + i] = a.value;
  }
  if (ticket.tag === "Awaria") {
    for (const [key, label, options] of [
      ["scope", "Kogo dotyczy?", ["Jedna osoba", "Zespół", "Cała firma"]],
      ["urgency", "Czy możesz pracować?", ["Tak", "Z obejściem", "Nie"]],
    ]) {
      fields.push({ id: key, label, type: "select", options, required: true });
      values[key] = options[ticket[key] ?? 0];
    }
  } else {
    fields.push({
      id: "date",
      label: "Termin",
      type: "date",
      required: !!ticket.date,
    });
    values.date = ticket.date || "";
  }
  return {
    definition: { fields, title: ticket.tag, category: ticket.tag },
    values,
    number: 1,
  };
}
