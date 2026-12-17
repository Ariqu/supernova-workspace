import { useState, useRef } from "react";
import {
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  CornerDownRight,
  Crown,
  FolderTree,
  ListChecks,
  LockKeyhole,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { day } from "../seed.mjs";
import "./organization.css";

const formatDate = (date: string) =>
  new Date(date + "T12:00:00").toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "short",
    year: date.slice(0, 4) !== day().slice(0, 4) ? "numeric" : undefined,
  });
const matches = (name: string, q: string) =>
  name.toLocaleLowerCase("pl").includes(q.trim().toLocaleLowerCase("pl"));

export function TodoPage({ ctx }) {
  const { all, open, call } = ctx;
  const [title, setTitle] = useState(""),
    [date, setDate] = useState(day()),
    [star, setStar] = useState(false),
    [filter, setFilter] = useState(0),
    [search, setSearch] = useState(""),
    [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const todos = all("personal"),
    done = todos.filter((t) => t.done).length,
    today = day(),
    tomorrow = day(1);
  const filters: [string, (t: any) => boolean][] = [
    ["Do zrobienia", (t) => !t.done],
    ["Dzisiaj", (t) => !t.done && t.date === today],
    ["Ważne", (t) => !t.done && t.star],
    ["Ukończone", (t) => t.done],
  ];
  const active = todos
    .filter(filters[filter][1])
    .filter((t) => matches(t.title, search))
    .sort(
      (a, b) =>
        Number(!!b.star) - Number(!!a.star) ||
        (a.date || "9999").localeCompare(b.date || "9999") ||
        b.at - a.at,
    );
  const groups: [string, (t: any) => boolean][] =
    filter === 3
      ? [["Ukończone", () => true]]
      : [
          ["Zaległe", (t) => t.date && t.date < today],
          ["Dzisiaj", (t) => t.date === today],
          ["Nadchodzące", (t) => t.date > today],
          ["Bez terminu", (t) => !t.date],
        ];
  async function add(e) {
    e.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    if (
      await call(
        "personal",
        { title, date, star, done: false },
        "Dodano do To Do",
      )
    ) {
      setTitle("");
      setSearch("");
      setStar(false);
      if (!filters[filter][1]({ date, star, done: false })) setFilter(0);
      input.current?.focus();
    }
    setBusy(false);
  }
  return (
    <div className="todo-page stack">
      <div className="todo-progress">
        <div
          className="progress-circle"
          style={
            {
              "--progress":
                (todos.length ? (done / todos.length) * 360 : 0) + "deg",
            } as any
          }
        >
          <ListChecks />
        </div>
        <div>
          <h2>
            {new Date().toLocaleDateString("pl", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </h2>
          <small>
            <LockKeyhole />
            Prywatna lista · tylko dla Ciebie
          </small>
        </div>
        <div className="spacer" />
        <div>
          <strong>
            {done} / {todos.length}
          </strong>
          <small>Ukończone</small>
        </div>
      </div>
      <form onSubmit={add} className="todo-create">
        <label className="todo-input">
          <Plus />
          <input
            ref={input}
            aria-label="Nowe zadanie To Do"
            placeholder="Co chcesz zrobić?"
            maxLength={150}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <input
          aria-label="Termin To Do"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <button
          type="button"
          className="mark-todo"
          aria-label="Oznacz nowe zadanie jako ważne"
          aria-pressed={star}
          onClick={() => setStar(!star)}
        >
          <Star fill={star ? "currentColor" : "none"} />
        </button>
        <button disabled={busy || !title.trim()} className="primary">
          Dodaj
        </button>
      </form>
      <div className="row wrap todo-bar">
        <div className="pills">
          {filters.map(([label, match], i) => (
            <button
              key={label}
              aria-pressed={i === filter}
              onClick={() => setFilter(i)}
            >
              {label} <span>{todos.filter(match).length}</span>
            </button>
          ))}
        </div>
        <div className="spacer" />
        <div className="find">
          <Search />
          <input
            placeholder="Szukaj w To Do…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>
      {groups.map(([label, match]) => {
        const list = active.filter(match);
        if (!list.length) return null;
        return (
          <section className="todo-group" key={label}>
            <h3 className={label === "Zaległe" ? "urgent" : ""}>
              {label} <small>{list.length}</small>
            </h3>
            <div className="records">
              {list.map((t) => (
                <div
                  key={t.id}
                  className={"todo-line " + (t.done ? "complete" : "")}
                >
                  <button
                    className="completion"
                    role="checkbox"
                    aria-label={t.title}
                    aria-checked={t.done}
                    onClick={() => call("personal", { ...t, done: !t.done })}
                  >
                    {t.done ? <CheckCircle2 /> : <Circle />}
                  </button>
                  <button
                    className="todo-title"
                    onClick={() => open("personal", t)}
                  >
                    {t.title}
                  </button>
                  <button
                    className={
                      "todo-date " +
                      (!t.done && t.date && t.date < today ? "urgent" : "")
                    }
                    onClick={() => open("personal", t)}
                  >
                    <CalendarDays />
                    {t.date === today
                      ? "Dziś"
                      : t.date === tomorrow
                        ? "Jutro"
                        : t.date
                          ? formatDate(t.date)
                          : "Dodaj termin"}
                  </button>
                  <button
                    className="mark-todo"
                    title={t.star ? "Usuń z ważnych" : "Oznacz jako ważne"}
                    aria-pressed={!!t.star}
                    onClick={() => call("personal", { ...t, star: !t.star })}
                  >
                    <Star fill={t.star ? "currentColor" : "none"} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        );
      })}
      {!active.length && (
        <div className="empty records">
          <CheckCircle2 />
          {search
            ? "Brak pasujących zadań."
            : [
                "Nie masz otwartych zadań. Dodaj pierwsze powyżej.",
                "Brak zadań na dziś.",
                "Oznacz zadanie gwiazdką, aby trafiło na tę listę.",
                "Tutaj znajdziesz ukończone zadania.",
              ][filter]}
        </div>
      )}
    </div>
  );
}

type Department = {
  id?: string;
  title: string;
  parent: string;
  lead: string;
  members: string[];
  version?: number;
};
const suggestions = [
  "Zarząd",
  "HR",
  "IT",
  "Finanse",
  "Marketing",
  "Sprzedaż",
  "Operacje",
  "Obsługa klienta",
];
const emptyDepartment = (parent = "", title = ""): Department => ({
  title,
  parent,
  lead: "",
  members: [],
});

export function CompanyStructure({ ctx }) {
  const { all, company, admin, users, get, call } = ctx;
  const departments: Department[] = all("department").sort((a, b) =>
    a.title.localeCompare(b.title, "pl"),
  );
  const [draft, setDraft] = useState<Department | null>(null),
    [saving, setSaving] = useState(false),
    [query, setQuery] = useState("");
  const [expanded, expand] = useState<string[]>([]);
  const editor = useRef<HTMLFormElement>(null);
  const assigned = new Set(departments.flatMap((d) => d.members));
  const presets = suggestions.filter(
    (title) =>
      !departments.some(
        (d) => matches(d.title, title) && d.title.length === title.length,
      ),
  );
  const children = (id: string) => departments.filter((d) => d.parent === id);
  const blocked = new Set<string>();
  function excludeBranch(id: string) {
    if (blocked.has(id)) return;
    blocked.add(id);
    children(id).forEach((d) => excludeBranch(d.id));
  }
  if (draft?.id) excludeBranch(draft.id);
  function edit(d: Department) {
    setDraft(d);
    setQuery("");
    requestAnimationFrame(() => {
      editor.current?.scrollIntoView({ block: "nearest" });
      editor.current?.querySelector("input")?.focus({ preventScroll: true });
    });
  }
  async function save(e) {
    e.preventDefault();
    if (!draft?.title.trim() || saving) return;
    setSaving(true);
    if (
      await call(
        "department",
        draft,
        draft.id ? "Zapisano dział" : "Dodano dział",
      )
    ) {
      setDraft(null);
      if (draft.parent) expand((old) => [...new Set([...old, draft.parent])]);
    }
    setSaving(false);
  }
  async function remove(d: Department) {
    if (
      !confirm(
        "Usunąć dział „" + d.title + "”? Konta i zadania pozostaną bez zmian.",
      )
    )
      return;
    setSaving(true);
    if (
      await call(
        "removeDepartment",
        { id: d.id, version: d.version },
        "Usunięto dział",
      )
    )
      setDraft(null);
    setSaving(false);
  }
  function branch(parent: string, depth = 0) {
    return children(parent).map((d) => {
      const open = expanded.includes(d.id);
      return (
        <div key={d.id} className="org-branch">
          <div className={"org-node " + (draft?.id === d.id ? "selected" : "")}>
            <div className="row">
              <button
                className="org-name"
                aria-expanded={open}
                onClick={() =>
                  expand(
                    open
                      ? expanded.filter((id) => id !== d.id)
                      : [...expanded, d.id],
                  )
                }
              >
                <span className={"dept-icon color" + (depth % 3)}>
                  {depth ? <CornerDownRight /> : <FolderTree />}
                </span>
                <span>
                  <b>{d.title}</b>
                  <small>
                    {d.lead
                      ? "Kierownik · " + get(d.lead)?.name
                      : "Bez kierownika"}
                  </small>
                </span>
                <span className="member-count">
                  <Users />
                  {d.members.length}
                </span>
                <ChevronRight />
              </button>
              {admin && (
                <div className="row org-actions">
                  <button
                    disabled={saving}
                    title={"Dodaj poddział do " + d.title}
                    onClick={() => edit(emptyDepartment(d.id))}
                  >
                    <Plus />
                  </button>
                  <button
                    disabled={saving}
                    title={"Edytuj dział " + d.title}
                    onClick={() => edit(d)}
                  >
                    <Pencil />
                  </button>
                </div>
              )}
            </div>
            {open && (
              <div className="org-members">
                {!d.members.length && (
                  <small>Do działu nie przypisano jeszcze osób.</small>
                )}
                {d.members.map((id) => (
                  <span key={id}>
                    {id === d.lead && <Crown />}
                    {get(id)?.name}
                    {get(id)?.disabled ? " · konto zawieszone" : ""}
                  </span>
                ))}
              </div>
            )}
          </div>
          {!!children(d.id).length && (
            <div className="org-children">{branch(d.id, depth + 1)}</div>
          )}
        </div>
      );
    });
  }
  return (
    <div className="org-panel stack">
      <div className="row wrap">
        <span className="dept-icon org-building">
          <Building2 />
        </span>
        <div className="org-info">
          <h2>{company.title}</h2>
          <small>
            Działy · {departments.length}　 Osoby w działach · {assigned.size} z{" "}
            {users.length}
          </small>
        </div>
        <div className="spacer" />
        {admin && (
          <button
            className="primary"
            disabled={saving}
            onClick={() => edit(emptyDepartment())}
          >
            <Plus />
            Dodaj dział
          </button>
        )}
      </div>
      {admin && !draft && presets.length > 0 && (
        <div className="row wrap quick">
          <small>Szybkie dodawanie</small>
          {presets.map((name) => (
            <button key={name} onClick={() => edit(emptyDepartment("", name))}>
              <Plus />
              {name}
            </button>
          ))}
        </div>
      )}
      <div className={"org-layout " + (admin && draft ? "editing" : "")}>
        <div className="org-tree">
          {departments.length ? (
            branch("")
          ) : (
            <div className="empty records">
              <FolderTree />
              <strong>Brak działów</strong>
              <small>
                {admin
                  ? "Wybierz gotową nazwę albo dodaj własny dział."
                  : "Administrator może dodać pierwszy dział."}
              </small>
            </div>
          )}
        </div>
        {admin && draft && (
          <form className="stack org-form" onSubmit={save} ref={editor}>
            <div className="row">
              <h3>{draft.id ? "Edytuj dział" : "Nowy dział"}</h3>
              <div className="spacer" />
              <button
                type="button"
                disabled={saving}
                aria-label="Anuluj edycję"
                onClick={() => setDraft(null)}
              >
                <X />
              </button>
            </div>
            <label>
              Nazwa działu
              <input
                required
                maxLength={64}
                value={draft.title}
                placeholder="np. HR"
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </label>
            <label>
              Dział nadrzędny
              <select
                aria-label="Dział nadrzędny"
                value={draft.parent}
                onChange={(e) => setDraft({ ...draft, parent: e.target.value })}
              >
                <option value="">Bezpośrednio pod grupą</option>
                {departments
                  .filter((d) => !blocked.has(d.id))
                  .map((d) => (
                    <option value={d.id} key={d.id}>
                      {d.title}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Kierownik
              <select
                aria-label="Kierownik"
                value={draft.lead}
                onChange={(e) => {
                  const lead = e.target.value;
                  setDraft({
                    ...draft,
                    lead,
                    members: lead
                      ? [...new Set([lead, ...draft.members])]
                      : draft.members,
                  });
                }}
              >
                <option value="">Bez kierownika</option>
                {users
                  .filter((x) => !x.disabled || draft.lead === x.id)
                  .map((x) => (
                    <option value={x.id} key={x.id}>
                      {x.name}
                    </option>
                  ))}
              </select>
            </label>
            <div className="org-picker">
              <strong>Członkowie · {draft.members.length}</strong>
              {users.length > 5 && (
                <input
                  type="search"
                  placeholder="Szukaj osób…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              )}
              <div>
                {users
                  .filter((x) => matches(x.name, query))
                  .map((x) => (
                    <label key={x.id} className="row">
                      <input
                        type="checkbox"
                        disabled={x.id === draft.lead}
                        checked={draft.members.includes(x.id)}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            members: e.target.checked
                              ? [...draft.members, x.id]
                              : draft.members.filter((id) => id !== x.id),
                          })
                        }
                      />
                      {x.name}
                      {x.id === draft.lead && <Crown />}
                      {x.disabled && <small>Zawieszone</small>}
                    </label>
                  ))}
              </div>
            </div>
            <small>
              Osoba może należeć do kilku działów. Funkcja kierownika nie
              zmienia uprawnień konta.
            </small>
            {draft.id && children(draft.id).length > 0 && (
              <small>Przed usunięciem przenieś podległe działy.</small>
            )}
            <div className="row">
              {draft.id && (
                <button
                  type="button"
                  className="urgent"
                  disabled={saving || !!children(draft.id).length}
                  onClick={() => remove(draft)}
                >
                  <Trash2 />
                  Usuń
                </button>
              )}
              <div className="spacer" />
              <button
                disabled={saving || !draft.title.trim()}
                className="primary"
              >
                <Check />
                Zapisz dział
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
