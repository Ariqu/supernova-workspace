import {
  useEffect as E,
  useState as S,
  useRef as R,
  Component,
  lazy,
  Suspense,
} from "react";
import { motion } from "motion/react";
import {
  Archive,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronRight,
  Clock,
  Columns3,
  FileText,
  FolderTree,
  Globe2,
  Headphones,
  House,
  Inbox,
  ListChecks,
  Maximize2,
  Minimize2,
  Monitor,
  Network,
  PanelLeft,
  Pin,
  Plus,
  Search,
  Settings2,
  SlidersHorizontal,
  SquareCheckBig,
  Star,
  Users,
  Workflow,
  X,
  ClipboardList,
  Package,
  PenTool,
  ShieldCheck,
  Flame,
} from "lucide-react";
import { levels, day, ticketStates } from "../seed.mjs";
import { deskReport } from "../workflow.mjs";

import {
  Builder,
  Portal as Forms,
  TicketView as Ticket,
  Fill,
  Picker,
  nameOf,
  when,
} from "./Forms";
import "./system.css";

const Canvas = lazy(() => import("./Canvas"));
const Rules = lazy(() => import("./Rules"));

export class Boundary extends Component<any, any> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="hint" role="alert">
        Nie udało się otworzyć tego widoku.{" "}
        <button onClick={() => location.reload()}>Odśwież</button>
      </div>
    ) : (
      this.props.children
    );
  }
}
const menu: any[] = [
  [
    "Przestrzeń",
    [
      ["Pulpit", House],
      ["Moja praca", SquareCheckBig],
      ["To Do", ListChecks],
      ["Skrzynka", Inbox],
      ["Ulubione", Star],
      ["Ostatnio otwierane", Clock],
    ],
  ],
  [
    "Obsługa IT",
    [
      ["Zgłoś sprawę", Plus],
      ["Moje zgłoszenia", ClipboardList],
      ["Service Desk", Headphones],
      ["Incydenty", Flame],
      ["Akceptacje", ShieldCheck],
      ["SLA", ChartNoAxesCombined],
      ["Procesy", Workflow],
    ],
  ],
  [
    "Organizacja",
    [
      ["Mapa struktur", Network],
      ["Zespół", Users],
      ["Zasoby", Package],
      ["Strony", FileText],
      ["Baza wiedzy", BookOpen],
    ],
  ],
  [
    "Studio",
    [
      ["Kreator formularzy", PenTool],
      ["Automatyzacje", Workflow],
      ["Audyt", Archive],
    ],
  ],
  ["Projekty", []],
  ["Odkrywaj", [["WORLD", Globe2]]],
];
function menuGroups(ctx) {
  const { projects, admin, prefs } = ctx;
  const main = menu
    .filter(([title]) => title !== "Studio" || admin)
    .map(([title, items]) => [
      title,
      title === "Projekty"
        ? projects.map((x) => [x.title, Columns3, x.id])
        : items,
    ]);
  const groups = prefs.groups || [];
  const flat = main.flatMap((g) => g[1]);
  return [
    ...main,
    ...groups.map((g) => [
      g.title,
      flat.filter(([name, , id]) => g.items.includes(id || name)),
    ]),
  ];
}
const keyOf = ([name, , id]) => id || name;
function reorder(arr, from, to) {
  const a = [...arr];
  a.splice(to, 0, a.splice(from, 1)[0]);
  return a;
}
export function Sidebar({ ctx, project }) {
  const { go, view, prefs: f, pref, admin, unread, all, open, p } = ctx;
  const groups = menuGroups(ctx),
    [config, C] = S(false),
    [title, T] = S(""),
    [items, A] = S([]);
  const pin = f.navPins || [],
    hidden = f.hidden || [],
    fold = f.fold || [],
    order = f.navOrder || [];
  const toggle = (k, arr, id) =>
    pref(k, arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  const flat = groups
    .slice(0, menu.length - (admin ? 0 : 1))
    .flatMap(([_, items]) => items);
  const entries = flat
    .slice()
    .sort(
      (a, b) =>
        (order.indexOf(keyOf(a)) + 1 || 10000) -
        (order.indexOf(keyOf(b)) + 1 || 10000),
    );
  const link = ([name, Icon, id], copy = false) => {
    const key = id || name,
      n =
        name === "Skrzynka"
          ? unread
          : name === "Akceptacje"
            ? all("ticket").filter((t) => t.status === 2).length
            : name === "To Do"
              ? all("personal").filter((t) => !t.done).length
              : 0;
    return (
      <div
        key={key}
        className="nav-item"
        draggable={!copy}
        onDragStart={(e) => e.dataTransfer.setData("nav", key)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          const a = entries.map(keyOf),
            i = a.indexOf(e.dataTransfer.getData("nav"));
          if (i >= 0) pref("navOrder", reorder(a, i, a.indexOf(key)));
        }}
      >
        <button
          title={name}
          aria-label={copy ? "Przypięte · " + name : name}
          className={
            (id ? project && p?.id === id : view === name) ? "active" : ""
          }
          onClick={() => go(id ? "Tablica" : name, id)}
        >
          <Icon />
          <span>{name}</span>
          {!!n && (
            <b
              aria-hidden
              className={name === "Skrzynka" ? "count" : "nav-number"}
            >
              {n}
            </b>
          )}
        </button>
        <button
          className="pin-btn"
          aria-label={(pin.includes(key) ? "Odepnij " : "Przypnij ") + name}
          onClick={() => toggle("navPins", pin, key)}
        >
          <Pin fill={pin.includes(key) ? "currentColor" : "none"} />
        </button>
      </div>
    );
  };
  return (
    <>
      <nav className="finder">
        {pin.length > 0 && (
          <div>
            {entries
              .filter((x) => pin.includes(keyOf(x)))
              .map((x) => link(x, true))}
          </div>
        )}
        {groups.map(([group, items], j) =>
          hidden.includes(group) ? null : (
            <div key={group} className="nav-group">
              <div className="group-line">
                <button
                  aria-expanded={!fold.includes(group)}
                  onClick={() => toggle("fold", fold, group)}
                >
                  {fold.includes(group) ? <ChevronRight /> : <ChevronDown />}
                  {group}
                </button>
                {admin && group === "Projekty" && (
                  <button title="Dodaj projekt" onClick={() => open("project")}>
                    <Plus />
                  </button>
                )}
              </div>
              {!fold.includes(group) &&
                entries
                  .filter((x) => items.includes(x))
                  .map((x) => link(x, j >= menu.length - (admin ? 0 : 1)))}
            </div>
          ),
        )}
      </nav>
      <button
        title="Edytuj pasek boczny"
        className="edit-nav"
        onClick={() => C(true)}
      >
        <Settings2 />
        <span>Dostosuj menu</span>
      </button>
      {config && (
        <Sheet ctx={ctx} title="Dostosuj menu" close={() => C(false)}>
          <div className="stack">
            <b>Widoczne sekcje</b>
            {groups.map(([g]) => (
              <label key={g} className="row">
                <input
                  type="checkbox"
                  checked={!hidden.includes(g)}
                  onChange={() => toggle("hidden", hidden, g)}
                />
                {g}
                {(f.groups || []).some((z) => z.title === g) && (
                  <button
                    onClick={() =>
                      pref(
                        "groups",
                        f.groups.filter((z) => z.title !== g),
                      )
                    }
                  >
                    Usuń grupę
                  </button>
                )}
              </label>
            ))}
            <b>Własna grupa skrótów</b>
            <input
              value={title}
              placeholder="Nazwa grupy"
              onChange={(e) => T(e.target.value)}
            />
            {entries.map((x) => (
              <label key={keyOf(x)} className="row">
                <input
                  type="checkbox"
                  checked={items.includes(keyOf(x))}
                  onChange={() =>
                    A(
                      items.includes(keyOf(x))
                        ? items.filter((i) => i !== keyOf(x))
                        : [...items, keyOf(x)],
                    )
                  }
                />
                {x[0]}
              </label>
            ))}
            <button
              className="primary"
              disabled={
                !title.trim() ||
                !items.length ||
                groups.some(([g]) => g === title.trim())
              }
              onClick={() => {
                pref("groups", [
                  ...(f.groups || []),
                  { title: title.trim(), items },
                ]);
                T("");
                A([]);
              }}
            >
              Utwórz grupę
            </button>
            <small>
              Przeciągnij pozycje w obrębie sekcji, aby zmienić kolejność.
              Pinezka umieszcza skrót u góry.
            </small>
          </div>
        </Sheet>
      )}
      <Resize side="left" ctx={ctx} name="sidebarWidth" min={204} max={350} />
    </>
  );
}
function Resize({ ctx, name, side, min, max }) {
  return (
    <div
      className={"resize-grip " + side}
      role="separator"
      aria-label="Zmień szerokość"
      aria-orientation="vertical"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight")
          ctx.pref(
            name,
            Math.min(
              max,
              Math.max(
                min,
                (ctx.prefs[name] || min) + (e.key === "ArrowLeft" ? -10 : 10),
              ),
            ),
          );
      }}
      onPointerDown={(e) => {
        e.preventDefault();
        const node = e.currentTarget.parentElement;
        const start = node.offsetWidth,
          x = e.clientX;
        let width = start;
        const move = (event) => {
          width = Math.min(
            max,
            Math.max(
              min,
              start + (event.clientX - x) * (side === "left" ? 1 : -1),
            ),
          );
          node.style.width = width + "px";
        };
        document.addEventListener("pointermove", move);
        document.addEventListener(
          "pointerup",
          () => {
            document.removeEventListener("pointermove", move);
            ctx.pref(name, width);
          },
          { once: true },
        );
      }}
    />
  );
}
export function ToolActions({ ctx }) {
  const [active, A] = S(""),
    { prefs, call, pref, me, open, go } = ctx;
  const toggle = (k, label, inverse = false) => (
    <label className="row" key={k}>
      <input
        type="checkbox"
        checked={inverse ? prefs[k] !== false : !!prefs[k]}
        onChange={(e) => pref(k, e.target.checked)}
      />
      {label}
    </label>
  );
  E(() => {
    const key = (e) => {
      if (e.key === "Escape") A("");
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <>
      <button
        className="ico top-create"
        aria-label="Szybkie tworzenie"
        onClick={() => A("create")}
      >
        <Plus />
      </button>
      <button
        className="ico"
        aria-label="Centrum sterowania"
        onClick={() => A("control")}
      >
        <SlidersHorizontal />
      </button>
      {active && (
        <>
          <div className="control-shade" onClick={() => A("")} />
          <div
            className="control-glass stack"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row">
              <strong className="spacer">
                {active === "create" ? "Utwórz" : "Centrum sterowania"}
              </strong>
              <button aria-label="Zamknij panel" onClick={() => A("")}>
                <X />
              </button>
            </div>
            {active === "create" ? (
              [
                ["Zgłoszenie", () => go("Zgłoś sprawę")],
                ["Prywatne zadanie", () => open("personal")],
                ["Wydarzenie", () => open("event")],
                ...(ctx.canWrite(ctx.p)
                  ? [["Zadanie projektu", () => open("task")]]
                  : []),
                ...(ctx.admin
                  ? [["Formularz", () => go("Kreator formularzy")]]
                  : []),
              ].map(([label, fn]: any) => (
                <button
                  key={label}
                  onClick={() => {
                    A("");
                    fn();
                  }}
                >
                  <Plus />
                  {label}
                </button>
              ))
            ) : (
              <>
                <button
                  className="outline"
                  onClick={() =>
                    call("prefs", {
                      data: {
                        theme: prefs.dark ? "light" : "dark",
                        themeRevision: ctx.company.themeRevision || 0,
                      },
                    })
                  }
                >
                  <Monitor />
                  {prefs.dark ? "Włącz jasny motyw" : "Włącz ciemny motyw"}
                </button>
                <select
                  aria-label="Dostępność"
                  value={me.availability || "Dostępny"}
                  onChange={(e) =>
                    call("availability", { value: e.target.value })
                  }
                >
                  {[
                    "Dostępny",
                    "Zajęty",
                    "Na przerwie",
                    "Nie przeszkadzać",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                {toggle("focusMode", "Skupienie")}
                {toggle("quiet", "Wycisz alerty")}
                {toggle("compact", "Kompaktowy układ")}
                {toggle("solid", "Ogranicz przezroczystość")}
                {toggle("reduce", "Ogranicz ruch")}
                <label>
                  Rozmiar tekstu · {prefs.textSize || 14} px
                  <input
                    type="range"
                    min="13"
                    max="18"
                    key={prefs.textSize}
                    defaultValue={prefs.textSize || 14}
                    onPointerUp={(e) =>
                      pref("textSize", +e.currentTarget.value)
                    }
                    onKeyUp={(e) => pref("textSize", +e.currentTarget.value)}
                  />
                </label>
                {toggle("sound", "Dźwięki", true)}
                <details>
                  <summary>Kategorie i głośność</summary>
                  <input
                    type="range"
                    aria-label="Głośność dźwięków"
                    min="0"
                    max="1"
                    step=".05"
                    defaultValue={prefs.vol ?? 0.24}
                    onPointerUp={(e) => pref("vol", +e.currentTarget.value)}
                    onKeyUp={(e) => pref("vol", +e.currentTarget.value)}
                  />
                  {[
                    ["bell", "Powiadomienia"],
                    ["ok", "Zapis"],
                    ["error", "Błędy"],
                    ["warning", "Ostrzeżenia"],
                    ["done", "Zakończenie"],
                    ["upload", "Transfery"],
                    ["message", "Wiadomości"],
                    ["assign", "Przydziały"],
                    ["ticket", "Nowe sprawy"],
                  ].map(([k, label]) => toggle("sound_" + k, label, true))}
                </details>
                <button
                  onClick={() => {
                    ctx.B(!ctx.side);
                    A("");
                  }}
                >
                  <PanelLeft />
                  Pasek boczny
                </button>
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}
export function Dock({ ctx }) {
  return (
    <div className="dock">
      {[
        ["Pulpit", House],
        ["To Do", ListChecks],
        ["Zgłoś sprawę", Plus],
        ["Skrzynka", Inbox],
        ["Menu", PanelLeft],
      ].map(([n, Icon]: any) => (
        <button
          key={n}
          title={n}
          aria-label={"Nawigacja · " + n}
          aria-pressed={ctx.view === n}
          onClick={() => (n === "Menu" ? ctx.B(false) : ctx.go(n))}
        >
          <Icon />
          <span>{n === "Zgłoś sprawę" ? "Zgłoś" : n}</span>
        </button>
      ))}
    </div>
  );
}
function Sheet({
  ctx,
  children,
  title,
  close = () => ctx.M(null),
  item = null,
  spot = false,
}: any) {
  const [full, F] = S(false),
    [pin, P] = S(false);
  const ref = R<HTMLDivElement>(null);
  E(() => {
    const prev = document.activeElement as HTMLElement;
    if (spot) ref.current?.querySelector("input")?.focus();
    else ref.current?.focus();
    return () => prev?.focus?.();
  }, []);
  const swipe = R(0);
  return (
    <motion.div
      className={
        "panel-layer " + (spot ? "spot-layer " : "") + (pin ? "pinned" : "")
      }
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !pin) close();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          close();
        }
        if (e.key === "Tab" && !pin) {
          const nodes = ref.current.querySelectorAll<HTMLElement>(
            "button:not(:disabled),input,select,textarea,a,summary",
          );
          const a = nodes[0],
            z = nodes[nodes.length - 1];
          if (e.shiftKey && document.activeElement === a) {
            e.preventDefault();
            z?.focus();
          } else if (!e.shiftKey && document.activeElement === z) {
            e.preventDefault();
            a?.focus();
          }
        }
      }}
    >
      <motion.div
        role="dialog"
        aria-modal={!pin}
        aria-label={title}
        tabIndex={-1}
        ref={ref}
        className={"inspector editor " + (full ? "full" : "")}
        style={{ width: spot ? 650 : ctx.prefs.inspectorWidth || 560 }}
        initial={{ opacity: 0, x: spot ? 0 : 50, y: spot ? -12 : 0 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        exit={{ opacity: 0, x: 40 }}
        transition={{ type: "spring", stiffness: 385, damping: 34 }}
      >
        {!spot && (
          <Resize
            ctx={ctx}
            side="right"
            name="inspectorWidth"
            min={390}
            max={990}
          />
        )}
        <div
          className="panel-title row"
          onTouchStart={(e) => (swipe.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (e.changedTouches[0].clientX - swipe.current > 100) close();
          }}
        >
          <strong className="spacer">{title}</strong>
          {item && (
            <button
              aria-label="Dodaj do ulubionych"
              aria-pressed={ctx.prefs.favorites?.includes(item.id) || false}
              onClick={() => {
                let ids = ctx.prefs.favorites || [];
                ctx.pref(
                  "favorites",
                  ids.includes(item.id)
                    ? ids.filter((i) => i !== item.id)
                    : [item.id, ...ids].slice(0, 100),
                );
              }}
            >
              <Star />
            </button>
          )}
          {!spot && (
            <>
              <button
                title="Przypnij panel"
                aria-pressed={pin}
                onClick={() => P(!pin)}
              >
                <Pin />
              </button>
              <button title="Pełny ekran" onClick={() => F(!full)}>
                {full ? <Minimize2 /> : <Maximize2 />}
              </button>
            </>
          )}
          <button title="Zamknij" aria-label="Zamknij" onClick={close}>
            <X />
          </button>
        </div>
        <div className="inspector-body">
          {ctx.transfer && (
            <button className="outline" onClick={ctx.transfer.cancel}>
              {ctx.transfer.title} · {ctx.transfer.percent}% · Anuluj
            </button>
          )}
          <Suspense fallback={<div className="skeleton" />}>
            {children}
          </Suspense>
        </div>
      </motion.div>
    </motion.div>
  );
}
const typeNames = {
  user: "Osoba",
  department: "Dział",
  project: "Projekt",
  task: "Zadanie",
  teamTodo: "Wspólne To Do",
  personal: "Prywatne",
  event: "Wydarzenie",
  post: "Dokument",
  ticket: "Zgłoszenie",
  asset: "Zasób",
  form: "Formularz",
  canvas: "Mapa",
  automation: "Automatyzacja",
  folder: "Struktura projektu",
};
export function visit(ctx, x) {
  if (!x) return;
  if (x.kind === "nodeTemplate") return ctx.go("Mapa struktur");
  if (x.kind === "project") ctx.go("Tablica", x.id);
  else if (x.kind === "form") {
    if (x.archived || !x.published) ctx.go("Kreator formularzy");
    else ctx.open("fill", x);
  } else if (x.kind === "canvas") {
    ctx.go("Mapa struktur");
    ctx.pref("canvasId", x.id);
  } else if (x.kind === "automation") ctx.go("Automatyzacje");
  else if (x.kind === "folder") ctx.go("Struktura", x.project);
  else if (["user", "department"].includes(x.kind)) ctx.open("peek", x);
  else ctx.open(x.kind, x);
}
function Spotlight({ ctx }) {
  const [q, Q] = S(""),
    [idx, J] = S(0),
    [peek, K] = S(false);
  const query = q.trim().toLowerCase(),
    { admin, open, go, pref, prefs } = ctx;
  const items: any[] = Object.keys(typeNames)
    .flatMap<any>(ctx.all)
    .map((x) => ({
      x,
      label: nameOf(x),
      tag: typeNames[x.kind],
      run: () => visit(ctx, x),
      search:
        (x.submission?.files || []).map((f) => f.name).join(" ") +
        (x.nodes || []).map((n) => n.title).join(" "),
    }));
  if (query.length >= 2 && !query.startsWith(">")) {
    let found = 0;
    for (const m of ctx.all("canvas")) {
      if (found >= 60) break;
      for (const n of m.nodes)
        if (n.title.toLowerCase().includes(query)) {
          items.unshift({
            x: n,
            label: n.title,
            tag: "Element · " + m.title,
            search: "",
            run: () => {
              go("Mapa struktur");
              ctx.MapTarget({ map: m.id, node: n.id });
              if (prefs.canvasId !== m.id) pref("canvasId", m.id);
            },
          });
          if (++found >= 60) break;
        }
    }
  }
  const actions: any[] = [
    ["Otwórz mapę struktur", () => go("Mapa struktur")],
    ...(ctx.agent ? [["Przypisz zgłoszenie", () => go("Service Desk")]] : []),
    ["Utwórz zgłoszenie", () => go("Zgłoś sprawę")],
    ["Pokaż moje zadania", () => go("Moja praca")],
    ["Przełącz motyw", () => pref("theme", prefs.dark ? "light" : "dark")],
    ["Dodaj prywatne zadanie", () => open("personal")],
    ...(ctx.canWrite(ctx.p) ? [["Utwórz zadanie", () => open("task")]] : []),
    ...(admin
      ? [
          ["Dodaj użytkownika", () => open("user")],
          ["Utwórz formularz", () => go("Kreator formularzy")],
        ]
      : []),
    ["Ustawienia", () => go("Ustawienia")],
    ...menuGroups(ctx)
      .flatMap((g) => g[1])
      .map(([n, , id]) => [n, () => go(id ? "Tablica" : n, id)]),
  ];
  const matches: any[] = [
    ...actions.map(([label, run]) => ({
      label,
      run,
      tag: "Akcja",
      search: "",
    })),
    ...items,
  ]
    .filter(
      (i: any) =>
        (i.label + " " + i.tag + " " + i.search)
          .toLowerCase()
          .includes(query.replace(/^>\s*/, "")) &&
        (!query.startsWith(">") || !i.x),
    )
    .slice(0, 80);
  const selected = matches[idx];
  const exec = (m) => {
    if (m) {
      ctx.M(null);
      m.run();
    }
  };
  E(() => {
    document
      .querySelector(".spot-results .active")
      ?.scrollIntoView({ block: "nearest" });
  }, [idx]);
  return (
    <div
      className="spotlight"
      onKeyDown={(e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          J(
            (idx + (e.key === "ArrowDown" ? 1 : -1) + matches.length) %
              (matches.length || 1),
          );
        }
        if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
          e.preventDefault();
          exec(selected);
        }
        if (
          e.key === " " &&
          selected?.x &&
          (e.altKey || !(e.target instanceof HTMLInputElement))
        ) {
          e.preventDefault();
          K(!peek);
        }
      }}
    >
      <div className="row">
        <Search />
        <input
          ref={(el) => {
            if (el && el.closest(".inspector") === document.activeElement)
              el.focus();
          }}
          autoFocus
          value={q}
          placeholder="Szukaj lub wpisz > i nazwę akcji"
          onChange={(e) => {
            Q(e.target.value);
            J(0);
            K(false);
          }}
        />
      </div>
      <div className="spot-results">
        {matches.map((m, i) => (
          <button
            key={i}
            className={i === idx ? "active" : ""}
            onFocus={() => J(i)}
            onClick={() => exec(m)}
          >
            <span className="spacer">{m.label}</span>
            <small>{m.tag}</small>
            <ArrowUpRight />
          </button>
        ))}
        {!matches.length && <p>Brak wyników</p>}
      </div>
      {peek && selected?.x && <Peek ctx={ctx} x={selected.x} />}
      <small>↑ ↓ Wybierz · Enter Otwórz · Alt + Spacja Podgląd</small>
    </div>
  );
}
function Peek({ ctx, x }) {
  const people = ctx.users.filter((u) => x.members?.includes?.(u.id));
  return (
    <div className="stack">
      <small>
        {typeNames[x.kind]} · {x.key}
      </small>
      <h2>{nameOf(x)}</h2>
      <p>
        {x.description ||
          x.role ||
          x.body?.replace(/<[^>]+>/g, "") ||
          x.published?.definition.description}
      </p>
      {x.kind === "user" && (
        <>
          <span>{x.availability || "Dostępny"}</span>
          <small>
            {
              ctx.all("task").filter((t) => t.who === x.id && t.status !== 3)
                .length
            }{" "}
            otwartych zadań
          </small>
          {ctx.admin && (
            <button onClick={() => ctx.open("user", x)}>
              Ustawienia konta
            </button>
          )}
        </>
      )}
      {people.map((p) => (
        <button key={p.id} onClick={() => ctx.open("peek", p)}>
          {p.name} · {p.role}
        </button>
      ))}
      {x.kind === "ticket" && (
        <b>
          {ticketStates[x.status]} · {levels[x.priority]}
        </b>
      )}
      {x.published?.definition.fields.map((f) => (
        <small key={f.id}>{f.label}</small>
      ))}
      {x.kind && !["department", "user"].includes(x.kind) && (
        <button className="outline" onClick={() => visit(ctx, x)}>
          Otwórz
          <ArrowUpRight />
        </button>
      )}
    </div>
  );
}

function Asset({ ctx, x }) {
  const [draft, D] = S(x);
  const set = (k, v) => D({ ...draft, [k]: v });
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await ctx.call("asset", draft, "Zapisano zasób")) ctx.M(null);
      }}
    >
      <fieldset className="stack" disabled={!ctx.admin}>
        {[
          ["title", "Nazwa"],
          ["code", "Numer inwentarzowy"],
          ["status", "Stan"],
          ["description", "Opis"],
        ].map(([k, label]) => (
          <label key={k}>
            {label}
            <input
              required={k === "title"}
              value={draft[k] || ""}
              onChange={(e) => set(k, e.target.value)}
            />
          </label>
        ))}
        <Picker
          items={ctx.users}
          label="Opiekun"
          value={draft.who}
          set={(v) => set("who", v)}
        />
        <Picker
          items={ctx.all("department")}
          none="Cała organizacja"
          label="Widoczność"
          value={draft.department}
          set={(v) => set("department", v)}
        />
      </fieldset>
      {ctx.admin && <button className="primary">Zapisz zasób</button>}
    </form>
  );
}
export function inspector(kind, row) {
  return (
    [
      "asset",
      "search",
      "peek",
      "fill",
      "department",
      "form",
      "canvasNode",
    ].includes(kind) ||
    (kind === "ticket" && row.id)
  );
}
export function Inspector({ ctx, modal }) {
  const { kind: k, row: r } = modal,
    x = r.id && k !== "canvasNode" ? ctx.get(r.id) : r;
  const title =
    k === "search"
      ? "Spotlight"
      : k === "ticket"
        ? x?.key
        : k === "asset"
          ? "Zasób"
          : nameOf(x);
  return (
    <Sheet
      ctx={ctx}
      title={title}
      spot={k === "search"}
      item={x?.id && k !== "canvasNode" ? x : null}
    >
      {!x ? (
        <p>Ten rekord nie jest już dostępny.</p>
      ) : k === "search" ? (
        <Spotlight ctx={ctx} />
      ) : k === "ticket" ? (
        <Ticket ctx={ctx} x={x} />
      ) : k === "fill" || k === "form" ? (
        <Fill ctx={ctx} form={r.published ? r : x} />
      ) : k === "asset" ? (
        <Asset ctx={ctx} x={x} />
      ) : (
        <Peek ctx={ctx} x={x} />
      )}
    </Sheet>
  );
}
const widgets = [
  "Dzisiaj",
  "Moje zgłoszenia",
  "Terminy",
  "Akceptacje",
  "Aktywność",
  "Kalendarz",
  "Obciążenie",
  "SLA",
  "Współpracownicy",
  "Ulubione",
  "Ostatnio otwierane",
  "Skróty",
  "Notatka",
  "Mapa struktur",
  "Oczekujące",
];
function Dashboard({ ctx }) {
  const { prefs: f, pref, all, get, go, open, me } = ctx;
  const order = f.widgets || [0, 1, 7, 5, 6, 11, 12, 14],
    large = f.largeWidgets || [],
    [config, C] = S(false);
  const tasks = all("task").filter((t) => t.status !== 3),
    tickets = all("ticket").filter((t) => t.status < 4),
    stats = deskReport(all("ticket"));
  const toggle = (a, i) =>
    a.includes(i) ? a.filter((x) => x !== i) : [...a, i];
  const content = (n) => {
    const list = [
      ...tasks.filter((x) => x.who === me.id),
      ...all("personal").filter((t) => !t.done),
      ...all("teamTodo").filter((t) => t.who === me.id && !t.done),
    ];
    const data: any = {
      0: list.filter((x) => x.date && x.date <= day()),
      1: tickets.filter((x) => x.by === me.id),
      2: list
        .filter((t) => t.date > day())
        .sort((a, b) => a.date.localeCompare(b.date)),
      3: tickets.filter((x) => x.status === 2),
      4: ctx.notes.map((t) => get(t.target)).filter(Boolean),
      5: all("event")
        .filter((x) => x.date >= day())
        .sort((a, b) => a.date.localeCompare(b.date)),
      9: (f.favorites || []).map(get).filter(Boolean),
      10: (f.recent || []).map(get).filter(Boolean),
      14: tickets.filter((t) => [2, 3].includes(t.status)),
    };
    if (n === 6)
      return ctx.users.map((u) => (
        <button key={u.id} onClick={() => open("peek", u)}>
          {u.name}
          <span className="spacer" />
          {tasks.filter((t) => t.who === u.id).length} zadań
        </button>
      ));
    if (n === 7)
      return (
        <button onClick={() => go("SLA")}>
          <strong>{stats.open}</strong> otwartych · {stats.risk} zagrożonych ·{" "}
          {stats.breached} po czasie
        </button>
      );
    if (n === 8)
      return ctx.users
        .filter((u) => u.id === ctx.me.id || ctx.presence[u.id])
        .map((u) => (
          <button key={u.id} onClick={() => open("peek", u)}>
            {u.name} · {u.availability || "Dostępny"}
          </button>
        ));
    if (n === 11)
      return ["Zgłoś sprawę", "To Do", "Pokaż skrzynkę"].map((t, i) => (
        <button key={t} onClick={() => go(i === 2 ? "Skrzynka" : t)}>
          <ChevronRight />
          {t}
        </button>
      ));
    if (n === 12)
      return (
        <textarea
          aria-label="Prywatna notatka"
          defaultValue={f.memo || ""}
          maxLength={3500}
          placeholder="Zapisz myśl…"
          onBlur={(e) => pref("memo", e.target.value)}
        />
      );
    if (n === 13) {
      const map = get(f.canvasId) || all("canvas")[0];
      const nodes = map?.nodes.slice(0, 250) || [],
        minX = Math.min(...nodes.map((n) => n.x)),
        minY = Math.min(...nodes.map((n) => n.y)),
        scale = Math.min(
          210 / (Math.max(...nodes.map((n) => n.x)) - minX || 1),
          62 / (Math.max(...nodes.map((n) => n.y)) - minY || 1),
        );
      return (
        <button onClick={() => go("Mapa struktur")}>
          {map ? (
            <>
              <svg viewBox="0 0 220 70">
                {nodes.map((p) => (
                  <rect
                    key={p.id}
                    width={8}
                    height={5}
                    x={(p.x - minX) * scale}
                    y={(p.y - minY) * scale}
                    fill="currentColor"
                  />
                ))}
              </svg>
              {map.title}
            </>
          ) : (
            "Otwórz mapę struktur"
          )}
        </button>
      );
    }
    const rows = data[n] || [];
    if (!rows.length) {
      const hints = {
        0: [
          "Na dziś masz wolny plan",
          "Dodaj zadanie",
          () => open("personal", { date: day() }),
        ],
        1: ["Brak otwartych spraw", "Otwórz portal", () => go("Zgłoś sprawę")],
        2: [
          "Brak nadchodzących terminów",
          "Otwórz projekt",
          () => go("Tablica"),
        ],
        3: ["Brak decyzji do podjęcia"],
        4: ["Nowe zdarzenia pojawią się tutaj."],
        5: [
          "Nie masz zaplanowanych wydarzeń",
          "Dodaj wydarzenie",
          () => open("event"),
        ],
        9: ["Kliknij gwiazdkę w panelu szczegółów."],
        10: ["Tutaj wrócisz do otwieranych materiałów."],
        14: ["Nikt nie czeka na odpowiedź."],
      };
      const [hint, label, action] = hints[n] || ["Brak pozycji"];
      return (
        <>
          <small>{hint}</small>
          {action && (
            <button className="dash-action" onClick={action}>
              <Plus />
              {label}
            </button>
          )}
        </>
      );
    }
    return rows.length ? (
      rows.slice(0, 8).map((x, i) => (
        <button key={i} onClick={() => visit(ctx, x)}>
          <span className="spacer">{nameOf(x)}</span>
          <small>{x.date || x.tag}</small>
        </button>
      ))
    ) : (
      <small>Brak pozycji</small>
    );
  };
  return (
    <div className="hub stack">
      <div className="row wrap">
        <h2>Dzień dobry, {me.name.split(" ")[0]}</h2>
        <div className="spacer" />
        {ctx.p && (
          <button className="outline" onClick={() => go("Tablica", ctx.p.id)}>
            <Columns3 />
            {ctx.p.title}
          </button>
        )}
        <button className="outline" onClick={() => C(!config)}>
          <SlidersHorizontal />
          {config ? "Gotowe" : "Dostosuj pulpit"}
        </button>
      </div>
      {config && (
        <div className="pills">
          {widgets.map((w, i) => (
            <button
              key={i}
              aria-pressed={order.includes(i)}
              onClick={() => pref("widgets", toggle(order, i))}
            >
              {w}
            </button>
          ))}
        </div>
      )}
      {ctx.admin && ctx.users.length === 1 && !f.hideWelcome && !config && (
        <div className="welcome-strip row wrap">
          <div className="spacer">
            <strong>{ctx.company.title}</strong>
            <small>
              {ctx.company.groupType === "company"
                ? "Zaproś zespół i ustal zakresy odpowiedzialności."
                : ctx.company.groupType === "freelance"
                  ? "Zacznij od zlecenia. Dodaj termin i oszacuj czas pracy."
                  : "Zapisz pomysł lub dodaj pierwsze zadanie do planu dnia."}
            </small>
          </div>
          {ctx.company.groupType === "company" ? (
            <button className="outline" onClick={() => go("Zespół")}>
              Zaproś osobę
            </button>
          ) : (
            <button
              className="outline"
              onClick={() =>
                open(ctx.company.groupType === "private" ? "personal" : "task")
              }
            >
              Zacznij planowanie
            </button>
          )}
          <button
            title="Ukryj wskazówkę"
            onClick={() => pref("hideWelcome", true)}
          >
            <X />
          </button>
        </div>
      )}
      <div className="dash-grid">
        {order.map((n, j) => (
          <div
            className={"dash-widget " + (large.includes(n) ? "large" : "")}
            key={n}
            draggable={config}
            onDragStart={(e) => e.dataTransfer.setData("widget", j + "")}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const val = e.dataTransfer.getData("widget");
              if (config && val) pref("widgets", reorder(order, +val, j));
            }}
          >
            <div className="row">
              <b className="spacer">{widgets[n]}</b>
              {config && (
                <>
                  <button
                    title="Przesuń wcześniej"
                    disabled={!j}
                    onClick={() => pref("widgets", reorder(order, j, j - 1))}
                  >
                    <ArrowLeft />
                  </button>
                  <button
                    title="Zmień rozmiar"
                    onClick={() => pref("largeWidgets", toggle(large, n))}
                  >
                    <Maximize2 />
                  </button>
                  <button
                    title="Ukryj widżet"
                    onClick={() => pref("widgets", toggle(order, n))}
                  >
                    <X />
                  </button>
                </>
              )}
            </div>
            <div>{content(n)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
function Structure({ ctx }) {
  const [folder, F] = S<any>({ level: "Przestrzeń" }),
    { all, p, get, admin, call } = ctx;
  const items = all("folder").filter((x) => x.project === p.id);
  const render = (parent) =>
    items
      .filter((x) => (!parent ? !x.parent : x.parent === parent))
      .map((x) => (
        <div key={x.id} className="folder-node">
          <div className="row">
            <FolderTree />
            <strong>{x.title}</strong>
            <small>{x.level}</small>
            {admin && <button onClick={() => F(x)}>Właściwości</button>}
            {x.level === "Lista" && ctx.canWrite(p) && (
              <button onClick={() => ctx.open("task", { folder: x.id })}>
                <Plus />
                Zadanie
              </button>
            )}
          </div>
          <p>{x.description}</p>
          {ctx.tasks
            .filter((t) => t.folder === x.id)
            .map((t) => (
              <button key={t.id} onClick={() => ctx.open("task", t)}>
                {nameOf(t)}
              </button>
            ))}
          {render(x.id)}
        </div>
      ));
  return (
    <div className="hub stack">
      {admin && (
        <form
          className="hint row wrap"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await call(
                "folder",
                {
                  ...folder,
                  project: p.id,
                  department:
                    get(folder.parent)?.department || folder.department,
                },
                "Zapisano strukturę",
              )
            )
              F({ level: "Przestrzeń" });
          }}
        >
          <label>
            Poziom
            <select
              disabled={!!folder.id}
              value={folder.level}
              onChange={(e) => F({ level: e.target.value })}
            >
              {["Przestrzeń", "Folder", "Lista"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          {folder.level === "Przestrzeń" ? (
            <Picker
              label="Widoczność"
              none="Cała organizacja"
              disabled={!!folder.id}
              items={all("department")}
              value={folder.department}
              set={(department) => F({ ...folder, department })}
            />
          ) : (
            <Picker
              label="Element nadrzędny"
              required
              items={items.filter(
                (x) =>
                  x.level ===
                  (folder.level === "Lista" ? "Folder" : "Przestrzeń"),
              )}
              value={folder.parent}
              set={(parent) => F({ ...folder, parent })}
            />
          )}
          <label>
            Nazwa
            <input
              required
              value={folder.title || ""}
              onChange={(e) => F({ ...folder, title: e.target.value })}
            />
          </label>
          <label>
            Opis
            <input
              value={folder.description || ""}
              onChange={(e) => F({ ...folder, description: e.target.value })}
            />
          </label>
          <button className="primary">
            {folder.id ? "Zapisz" : "Dodaj element"}
          </button>
          {folder.id && (
            <button type="button" onClick={() => F({ level: "Przestrzeń" })}>
              Anuluj
            </button>
          )}
        </form>
      )}
      {render("")}
      {!items.length && (
        <p>Utwórz przestrzeń, a następnie folder i listę dla zadań projektu.</p>
      )}
    </div>
  );
}
function Table({ ctx }) {
  const [sort, Srt] = S("date"),
    [q, Q] = S("");
  const list = ctx.tasks
    .filter((t) => t.title.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) =>
      String(a[sort]).localeCompare(String(b[sort]), "pl", { numeric: true }),
    );
  return (
    <div className="hub stack">
      <input
        placeholder="Filtruj tabelę…"
        value={q}
        onChange={(e) => Q(e.target.value)}
      />
      <div className="data-table">
        <table>
          <thead>
            <tr>
              {[
                ["key", "Numer"],
                ["title", "Zadanie"],
                ["who", "Wykonawca"],
                ["date", "Termin"],
                ["estimate", "Godziny"],
                ["priority", "Priorytet"],
              ].map(([k, l]) => (
                <th key={k}>
                  <button onClick={() => Srt(k)}>
                    {l}
                    {sort === k ? " ↑" : ""}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((x) => (
              <tr key={x.id}>
                <td>{x.key}</td>
                <td>
                  <button onClick={() => ctx.open("task", x)}>{x.title}</button>
                </td>
                <td>{ctx.get(x.who)?.name}</td>
                <td>{x.date}</td>
                <td>{x.estimate || "—"}</td>
                <td>{levels[x.priority]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
export const extraViews = [
  "Pulpit",
  "Ulubione",
  "Ostatnio otwierane",
  "Zgłoś sprawę",
  "Kreator formularzy",
  "Mapa struktur",
  "Automatyzacje",
  "Audyt",
  "Zasoby",
  "Baza wiedzy",
  "Struktura",
  "Tabela",
];
export function Extra({ ctx }) {
  const { view, all, get, prefs, admin } = ctx;
  const [q, Q] = S("");
  const screens = {
    "Zgłoś sprawę": Forms,
    "Kreator formularzy": Builder,
    Pulpit: Dashboard,
    "Mapa struktur": Canvas,
    Automatyzacje: Rules,
    Struktura: Structure,
    Tabela: Table,
  };
  const Screen = screens[view];
  if (Screen)
    return (
      <Suspense fallback={<div className="skeleton" />}>
        <Screen ctx={ctx} />
      </Suspense>
    );
  const rows =
    view === "Zasoby"
      ? all("asset")
      : view === "Baza wiedzy"
        ? all("post").filter((x) => x.org === ctx.me.org)
        : view === "Audyt"
          ? all("audit").sort((a, b) => b.at - a.at)
          : ((view === "Ulubione" ? prefs.favorites : prefs.recent) || [])
              .map(get)
              .filter(Boolean);
  const matches = rows.filter((x) =>
    [nameOf(x), x.description, x.code, x.action, x.detail, x.body]
      .join(" ")
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  return (
    <div className="hub stack">
      <div className="row">
        <input
          placeholder="Szukaj…"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        {view === "Zasoby" && admin && (
          <button className="primary" onClick={() => ctx.open("asset")}>
            <Plus />
            Dodaj zasób
          </button>
        )}
        {view === "Baza wiedzy" && ctx.write && (
          <button onClick={() => ctx.open("post")}>
            <Plus />
            Artykuł
          </button>
        )}
      </div>
      <div className="records">
        {matches.map((x) => (
          <div className="workline" key={x.id}>
            {x.kind === "audit" ? (
              <>
                <small>
                  {when(x.at)} · {get(x.by)?.name}
                </small>
                {x.action} · {x.title} · {x.detail}
              </>
            ) : (
              <button
                className="work-desc"
                onKeyDown={(e) => {
                  if (e.key === " ") {
                    e.preventDefault();
                    ctx.open("peek", x);
                  }
                }}
                onClick={() => visit(ctx, x)}
              >
                <span>
                  <b>{nameOf(x)}</b>
                  <small>
                    {typeNames[x.kind]} {x.code}{" "}
                    {typeof x.status === "string" && x.status}
                  </small>
                </span>
              </button>
            )}
          </div>
        ))}
        {!matches.length && (
          <div className="empty">Brak elementów w tym widoku.</div>
        )}
      </div>
    </div>
  );
}
