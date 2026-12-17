import { Workspace } from "./Workspace";
import { useState as S, useEffect as E, useRef as R } from "react";
import {
  Archive,
  ArchiveRestore,
  X,
  Check,
  CheckCheck,
  ChevronRight,
  Copy,
  Download,
  Inbox,
  Mail,
  MailOpen,
  Moon,
  PanelLeft,
  RotateCcw,
  Search,
  Settings,
  Star,
  Sun,
  Terminal,
  Timer,
  UserPlus,
  Volume2,
} from "lucide-react";
import { catalog } from "../catalog.mjs";
import { roles, levels, services, ticketStates } from "../seed.mjs";
import { DeskMetrics } from "./Operations";
import { risk } from "../workflow.mjs";
import { sla } from "../sla.mjs";
import { lazy, Suspense } from "react";
const CompanyStructure = lazy(() =>
  import("./Organization").then((m) => ({ default: m.CompanyStructure })),
);

const date = (n) =>
  new Date(n).toLocaleString("pl", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const contains = (text, q) =>
  text.toLocaleLowerCase("pl").includes(q.trim().toLocaleLowerCase("pl"));
function Empty({ children }) {
  return (
    <div className="empty">
      <Inbox />
      {children}
    </div>
  );
}

export function AdminConsole({ ctx, close }) {
  const { call, me, company } = ctx;
  const [log, L] = S([]),
    [input, Q] = S(""),
    [busy, B] = S(false),
    [cursor, C] = S(-1),
    [full, F] = S(false),
    [mini, M] = S(false),
    [idx, J] = S(0);
  const box = R<HTMLDivElement>(null),
    field = R<HTMLInputElement>(null),
    draft = R("");
  const suggestions =
    input.startsWith("/") && !input.includes(" ")
      ? catalog
          .filter((c) => c.usage.startsWith(input.toLowerCase()))
          .slice(0, 6)
      : [];
  const help = catalog.find(
    (c) => "/" + c.name === input.split(" ")[0].toLowerCase(),
  );
  E(() => {
    if (!mini) {
      field.current?.focus();
      box.current.scrollTop = box.current.scrollHeight;
    }
  }, [log, busy, mini]);
  function set(v) {
    Q(v);
    J(0);
  }
  function complete(c) {
    set("/" + c.name + (c.args.length ? " " : ""));
    field.current?.focus();
  }
  async function run(e) {
    e.preventDefault();
    const cmd = input.trim();
    if (!cmd || busy) return;
    B(true);
    C(-1);
    set("");
    draft.current = "";
    const result = await call("console", { line: cmd });
    if (cmd.toLowerCase() === "/clear" && !result.error) L([]);
    else L((old) => [...old, { cmd, ...result }].slice(-100));
    B(false);
  }
  function keyboard(e) {
    if (e.key === "Tab" && suggestions.length) {
      e.preventDefault();
      complete(suggestions[idx] || suggestions[0]);
      return;
    }
    if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const step = e.key === "ArrowUp" ? 1 : -1;
    if (suggestions.length > 1 && cursor === -1) {
      J((idx - step + suggestions.length) % suggestions.length);
      return;
    }
    if (cursor === -1) draft.current = input;
    const next = Math.max(-1, Math.min(log.length - 1, cursor + step));
    C(next);
    set(next < 0 ? draft.current : log[log.length - 1 - next].cmd);
  }
  return (
    <div
      className={"shell-layer " + (mini ? "minimized" : "")}
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div
        role="dialog"
        aria-label="Konsola administratora"
        aria-modal={!mini}
        className={"shell " + (full ? "full" : "")}
      >
        <div className="shell-bar">
          <div>
            <button title="Zamknij" onClick={close} />
            <button title="Zwiń lub przywróć" onClick={() => M(!mini)} />
            <button
              title="Zmień rozmiar"
              onClick={() => {
                M(false);
                F(!full);
              }}
            />
          </div>
          <button onClick={() => M(!mini)}>
            <Terminal /> {company.title} —{" "}
            {mini ? "Przywróć konsolę" : "Supernova"}
          </button>
        </div>
        {!mini && (
          <>
            <div
              className="shell-log"
              ref={box}
              onClick={() => {
                if (!window.getSelection()?.toString()) field.current?.focus();
              }}
            >
              <b>Supernova 0.2</b> / {me.role} / {catalog.length} poleceń
              <p>
                Wpisz /help, aby zobaczyć listę. Tab uzupełnia, ↑ ↓ przewijają
                historię.
              </p>
              {log.map(({ cmd, output, error }, i) => (
                <div key={i}>
                  <div>
                    <b>❯ </b>
                    {cmd}
                  </div>
                  <pre className={error ? "failure" : ""}>
                    {error || output}
                  </pre>
                </div>
              ))}
              {busy && <p>Wykonywanie…</p>}
            </div>
            <form onSubmit={run} className="shell-prompt">
              <b>❯</b>
              <input
                ref={field}
                aria-label="Polecenie"
                value={input}
                placeholder="/help"
                onKeyDown={keyboard}
                onChange={(e) => {
                  set(e.target.value);
                  C(-1);
                }}
                spellCheck={false}
                autoCorrect="off"
                autoComplete="off"
                disabled={busy}
              />
              <button disabled={busy}>Enter ↵</button>
            </form>
            <div className="shell-help">
              {suggestions.length > 0 ? (
                suggestions.map((c, i) => (
                  <button
                    key={c.name}
                    aria-selected={i === idx}
                    onClick={() => complete(c)}
                  >
                    {c.usage}
                  </button>
                ))
              ) : help ? (
                <span>
                  {help.usage} · {help.description}
                </span>
              ) : (
                [
                  "/alluser -list -alphabet",
                  "/projects",
                  "/summary",
                  "/help",
                ].map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      set(s);
                      field.current.focus();
                    }}
                  >
                    {s}
                  </button>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function Invitations({ ctx }) {
  const { call, all, flash } = ctx,
    [role, A] = S(roles[3]),
    [busy, B] = S(false);
  const invites = all("invite")
    .filter((i) => i.expires > Date.now())
    .sort((a, b) => b.at - a.at);
  return (
    <div className="invite-panel stack">
      <strong>Zaproszenia do grupy</strong>
      <small>
        Jeden kod pozwala założyć jedno konto w ciągu 24 godzin. Przekaż go
        wybranej osobie prywatnie.
      </small>
      <div className="row wrap">
        <select
          aria-label="Rola po dołączeniu"
          value={role}
          onChange={(e) => A(e.target.value)}
        >
          {[...roles.slice(1), ...all("role").map((x) => x.title)].map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <button
          className="primary"
          disabled={busy}
          onClick={async () => {
            B(true);
            await call("invite", { role }, "Wygenerowano zaproszenie");
            B(false);
          }}
        >
          <UserPlus />
          Wygeneruj kod
        </button>
      </div>
      {invites.map((x) => (
        <div className="row wrap" key={x.id}>
          <code>{x.code}</code>
          <small>
            {x.role} · do {date(x.expires)}
          </small>
          <button
            title="Kopiuj kod"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(x.code);
                flash("Skopiowano kod");
              } catch {
                flash("Zaznacz i skopiuj kod ręcznie");
              }
            }}
          >
            <Copy />
          </button>
          <button
            onClick={() => call("revoke", { id: x.id }, "Cofnięto zaproszenie")}
          >
            Cofnij
          </button>
        </div>
      ))}
    </div>
  );
}

export function Mailbox({ ctx }) {
  const { notices, call, open, get, unread } = ctx,
    [tab, A] = S(0),
    [q, Q] = S(""),
    [kind, K] = S("");
  const list = notices.filter(
    (n) =>
      (tab === 3
        ? n.archived
        : !n.archived &&
          (tab === 0 || (tab === 1 && !n.read) || (tab === 2 && n.star))) &&
      (!kind || get(n.target)?.kind === kind) &&
      contains(n.title + " " + n.body, q),
  );
  const change = async (x, data) => {
    if ((await call("notice", { id: x.id, ...data })) && data.archived)
      ctx.flash("Przeniesiono do archiwum", "Kliknij, aby cofnąć", "ok", () =>
        call(
          "notice",
          { id: x.id, archived: false },
          "Przywrócono powiadomienie",
        ),
      );
  };
  return (
    <div className="hub stack">
      <div className="row wrap">
        <div className="pills">
          {["Wszystkie", "Nieprzeczytane", "Ważne", "Archiwum"].map((t, i) => (
            <button key={i} aria-pressed={i === tab} onClick={() => A(i)}>
              {t}
              {i === 1 ? " · " + unread : ""}
            </button>
          ))}
        </div>
        <div className="spacer" />
        <button
          className="outline"
          disabled={!unread}
          onClick={() => call("read", {}, "Przeczytano wszystkie")}
        >
          <CheckCheck />
          Oznacz wszystkie jako przeczytane
        </button>
      </div>
      <div className="row wrap">
        <div className="find">
          <Search />
          <input
            placeholder="Szukaj w skrzynce…"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </div>
        <select
          aria-label="Źródło"
          value={kind}
          onChange={(e) => K(e.target.value)}
        >
          <option value="">Wszystkie źródła</option>
          <option value="task">Zadania</option>
          <option value="teamTodo">Wspólne To Do</option>
          <option value="ticket">Service Desk</option>
          <option value="post">Wpisy</option>
        </select>
      </div>
      <div className="records">
        {list.map((n) => {
          const target = get(n.target);
          return (
            <div key={n.id} className={"mail-row " + (!n.read ? "fresh" : "")}>
              <button
                className={n.star ? "gold" : ""}
                title={n.star ? "Usuń z ważnych" : "Oznacz jako ważne"}
                onClick={() => change(n, { star: !n.star })}
              >
                <Star fill={n.star ? "currentColor" : "none"} />
              </button>
              <button
                className="mail-text"
                onClick={() => {
                  if (!n.read) change(n, { read: true });
                  if (target) open(target.kind, target);
                }}
              >
                <span>
                  {n.title}
                  <small>
                    {target?.key ||
                      (!target
                        ? "Element niedostępny"
                        : target.kind === "teamTodo"
                          ? "Wspólne To Do"
                          : "Wpis")}{" "}
                    · {n.body}
                  </small>
                </span>
                <small>{date(n.at)}</small>
              </button>
              {!n.archived && (
                <button
                  title={
                    n.read
                      ? "Oznacz jako nieprzeczytane"
                      : "Oznacz jako przeczytane"
                  }
                  onClick={() => change(n, { read: !n.read })}
                >
                  {n.read ? <Mail /> : <MailOpen />}
                </button>
              )}
              <button
                title={n.archived ? "Przywróć" : "Archiwizuj"}
                onClick={() => change(n, { archived: !n.archived })}
              >
                {n.archived ? <ArchiveRestore /> : <Archive />}
              </button>
            </div>
          );
        })}
        {!list.length && (
          <Empty>
            {tab === 1 && !unread
              ? "Wszystko przeczytane"
              : "Brak powiadomień w tym widoku"}
          </Empty>
        )}
      </div>
    </div>
  );
}

export function Desk({ ctx }) {
  const { all, me, get, agent, open, call, users } = ctx;
  const [q, Q] = S(""),
    [status, A] = S(""),
    [tag, T] = S(""),
    [sort, H] = S("SLA"),
    [tab, V] = S(0),
    [who, W] = S("");
  const [name, Name] = S(""),
    [pageSize, Limit] = S(50);
  const folders = (ctx.prefs.deskFilters || []).filter(
    (f) => f.view === ctx.view,
  );
  const saveFolders = (next) =>
    ctx.pref(
      "deskFilters",
      [
        ...(ctx.prefs.deskFilters || []).filter((f) => f.view !== ctx.view),
        ...next,
      ].slice(-30),
    );
  E(() => Limit(50), [q, status, tag, sort, tab, who]);
  const [, tick] = S(0);
  E(() => {
    const timer = setInterval(() => tick((x) => x + 1), 30000);
    return () => clearInterval(timer);
  }, []);
  const tickets = all("ticket")
    .filter((t) =>
      ctx.view === "Moje zgłoszenia"
        ? t.by === me.id
        : ctx.view === "Incydenty"
          ? ["Awaria", "Incydent"].includes(t.tag)
          : ctx.view === "Akceptacje"
            ? t.status === 2
            : true,
    )
    .map((t) => ({ ...t, remaining: risk(t) }));
  const tabs = [
    ["Wszystkie", () => true],
    ["Otwarte", (t) => t.status < 4],
    ["Do akceptacji", (t) => t.status === 2],
    ["Zagrożone SLA", (t) => t.remaining <= 1],
    ...(agent
      ? [
          ["Moja kolejka", (t) => t.who === me.id && t.status < 4],
          ["Bez opiekuna", (t) => !t.who && t.status < 4],
          ["Procesy IT", (t) => !!t.process],
        ]
      : []),
  ] as [string, (x: any) => boolean][];
  const list = tickets
    .filter(
      (t) =>
        (tabs[tab] || tabs[0])[1](t) &&
        (!tag || t.tag === tag) &&
        (!status || t.status === +status) &&
        (!who || (who === "-" ? !t.who : t.who === who)) &&
        contains(
          [
            t.key,
            t.title,
            t.tag,
            t.body,
            get(t.by)?.name,
            ...Object.values(t.submission?.values || {}),
            ...(t.submission?.files || []).map((f) => f.name),
          ].join(" "),
          q,
        ),
    )
    .sort(
      (a, b) =>
        (sort === "Priorytet"
          ? b.priority - a.priority
          : sort === "SLA"
            ? a.remaining - b.remaining
            : 0) || b.at - a.at,
    );
  const csv = [
    "Numer;Status;Priorytet;SLA",
    ...list.map((t) =>
      [t.key, ticketStates[t.status], levels[t.priority], sla(t)].join(";"),
    ),
  ].join("\n");
  function clear() {
    A("");
    Q("");
    T("");
    W("");
    V(0);
  }
  return (
    <div className="hub stack">
      {agent && <DeskMetrics expanded={ctx.view === "SLA"} tickets={tickets} />}
      <div className="desk-tabs">
        {tabs.map(([name, filter], i) => (
          <button
            key={i}
            aria-pressed={tab === i}
            onClick={() => {
              V(i);
              A("");
            }}
          >
            <span>{name}</span>
            <b>{tickets.filter(filter).length}</b>
          </button>
        ))}
      </div>
      <div className="row wrap desk-filters">
        <div className="find">
          <Search />
          <input
            placeholder="Szukaj zgłoszeń…"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </div>
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => {
            V(0);
            A(e.target.value);
          }}
        >
          <option value="">Każdy status</option>
          {ticketStates.map((x, i) => (
            <option key={x} value={i}>
              {x}
            </option>
          ))}
        </select>
        <select
          aria-label="Usługa"
          value={tag}
          onChange={(e) => T(e.target.value)}
        >
          <option value="">Wszystkie usługi</option>
          {[...new Set([...services, ...tickets.map((t) => t.tag)])].map(
            (x) => (
              <option key={x}>{x}</option>
            ),
          )}
        </select>
        {agent && (
          <select
            aria-label="Opiekun"
            value={who}
            onChange={(e) => W(e.target.value)}
          >
            <option value="">Każdy opiekun</option>
            <option value="-">Bez opiekuna</option>
            {users
              .filter((x) => roles.slice(0, 3).includes(x.role))
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
          </select>
        )}
        <select
          aria-label="Sortowanie"
          value={sort}
          onChange={(e) => H(e.target.value)}
        >
          {["SLA", "Priorytet", "Najnowsze"].map((t) => (
            <option key={t} value={t}>
              Sortuj · {t}
            </option>
          ))}
        </select>
        <button title="Wyczyść filtry" onClick={clear}>
          <RotateCcw />
        </button>
        <div className="spacer" />
        {agent && (
          <a
            download="raport-sla.csv"
            className="outline"
            href={
              "data:text/csv;charset=utf-8," +
              encodeURIComponent("\uFEFF" + csv)
            }
          >
            <Download />
            CSV
          </a>
        )}
      </div>
      <details className="saved-filters">
        <summary>Moje filtry · {folders.length}</summary>
        <div className="row wrap">
          {folders.map((f) => (
            <div key={f.title} className="row filter-chip">
              <button
                onClick={() => {
                  A(f.status);
                  Q(f.q);
                  T(f.tag);
                  W(agent ? f.who : "");
                  H(f.sort);
                  V(tabs[f.tab] ? f.tab : 0);
                }}
              >
                {f.title}
              </button>
              <button
                aria-label={"Usuń filtr " + f.title}
                onClick={() => saveFolders(folders.filter((y) => y !== f))}
              >
                <X />
              </button>
            </div>
          ))}
        </div>
        <form
          className="row wrap"
          onSubmit={(e) => {
            e.preventDefault();
            const title = name.trim();
            if (!title) return;
            saveFolders([
              ...folders.filter((f) => f.title !== title),
              { view: ctx.view, title, q, status, tag, who, sort, tab },
            ]);
            Name("");
          }}
        >
          <input
            maxLength={45}
            value={name}
            onChange={(e) => Name(e.target.value)}
            placeholder="Nazwa filtra"
            aria-label="Nazwa filtra"
          />
          <button className="outline" disabled={!name.trim() || q.length > 180}>
            {folders.some((f) => f.title === name.trim())
              ? "Zastąp filtr"
              : "Zapisz filtr"}
          </button>
        </form>
        <small>
          Zapamiętaj bieżące kryteria. Po otwarciu widzisz aktualne wyniki.
          Możesz zachować 30 filtrów we wszystkich kolejkach.
        </small>
      </details>
      <div className="records">
        {list.slice(0, pageSize).map((t) => (
          <div className="desk-line" key={t.id}>
            <button
              className="desk-record"
              onKeyDown={(e) => {
                if (e.key === " ") {
                  e.preventDefault();
                  open("peek", t);
                }
              }}
              onClick={() => open("ticket", t)}
            >
              <span className={"severity sev" + t.priority}>
                {levels[t.priority]}
              </span>
              <span>
                <small>
                  {t.key} · {t.tag} · {get(t.by)?.name}
                </small>
                <strong>{t.title}</strong>
                <small className={t.remaining <= 1 ? "urgent" : ""}>
                  {sla(t)}
                </small>
              </span>
              <span className={"status-label state" + t.status}>
                {ticketStates[t.status]}
              </span>
              <span>{get(t.who)?.name || "Nieprzypisane"}</span>
            </button>
            {agent && t.status < 4 && t.who !== me.id ? (
              <button
                className="outline"
                onClick={() =>
                  call(
                    "triage",
                    {
                      id: t.id,
                      version: t.version,
                      status: t.status,
                      priority: t.priority,
                      who: me.id,
                    },
                    "Przejęto zgłoszenie",
                  )
                }
              >
                Przejmij
              </button>
            ) : (
              <button
                aria-label={"Otwórz " + t.key}
                onClick={() => open("ticket", t)}
              >
                <ChevronRight />
              </button>
            )}
          </div>
        ))}
        {!list.length && (
          <Empty>
            Brak spraw w tej kolejce
            <button onClick={clear}>Wyczyść filtry</button>
          </Empty>
        )}
      </div>
      <small>
        {list.length > pageSize && (
          <button className="outline" onClick={() => Limit(pageSize + 50)}>
            Pokaż więcej · {list.length - pageSize}
          </button>
        )}
        {list.length} z {tickets.length} zgłoszeń · SLA w dni robocze 9–17 ·
        Zagrożone, gdy do aktywnego terminu została godzina lub mniej.
      </small>
    </div>
  );
}

const defaults = {
  theme: "group",
  textSize: 14,
  limit: 1500,
  radius: 14,
  compact: false,
  covers: true,
  reduce: false,
  bg: "",
  accent: "",
  mini: "status",
  firstTab: 0,
  font: 14,
  width: 402,
  opacity: 0.96,
  family: "Inter Variable",
  sound: true,
  feedback: true,
  quiet: false,
  vol: 0.24,
};
export function SettingsPage({ ctx, preview, sections }) {
  const { prefs, company, call, open, admin, showTerminal } = ctx;
  const [changes, A] = S<any>({}),
    [tab, T] = S(ctx.groupTab ? 5 : 0),
    [busy, B] = S(false);
  const f = { startView: "Tablica", ...defaults, ...prefs, ...changes };
  const set = (key, v) => A((old) => ({ ...old, [key]: v }));
  const toggle = (key, label) => (
    <label className="setting">
      <span>{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={!!f[key]}
        onChange={(e) => set(key, e.target.checked)}
      />
    </label>
  );
  const range = (key, label, min, max, step = 1, unit = "px") => (
    <label className="setting">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={f[key]}
        onChange={(e) => set(key, +e.target.value)}
      />
      <output>
        {unit === "%" ? Math.round(f[key] * 100) : f[key]}
        {unit}
      </output>
    </label>
  );
  const choice = (key, label, options) => (
    <label className="setting">
      <span>{label}</span>
      <select
        value={f[key]}
        onChange={(e) =>
          set(key, key === "firstTab" ? +e.target.value : e.target.value)
        }
      >
        {options.map(([id, text]) => (
          <option key={id} value={id}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
  async function save() {
    B(true);
    const payload = { ...changes };
    if ("theme" in changes) payload.themeRevision = company.themeRevision || 0;
    if (await call("prefs", { data: payload }, "Zapisano ustawienia")) A({});
    B(false);
  }
  const colors = (key, label, list) => (
    <div className="setting">
      <span>{label}</span>
      <div className="row swatches">
        {list.map((color) => (
          <button
            key={color}
            title={color}
            style={{ background: color }}
            onClick={() => set(key, color)}
          >
            {color === f[key] && <Check />}
          </button>
        ))}
        <input
          type="color"
          aria-label={label}
          value={f[key] || list[0]}
          onChange={(e) => set(key, e.target.value)}
        />
        <button title="Domyślny" onClick={() => set(key, "")}>
          <RotateCcw />
        </button>
      </div>
    </div>
  );
  const dark =
    f.theme === "group"
      ? company.defaultTheme === "default_black"
      : f.theme === "dark";
  return (
    <div className="preferences stack">
      <div className="pills">
        {[
          "Wygląd",
          "Dynamic Island",
          "Powiadomienia",
          "Konto i skróty",
          "Struktura firmy",
          "Moja grupa",
        ].map((t, i) => (
          <button onClick={() => T(i)} aria-pressed={tab === i} key={t}>
            {t}
          </button>
        ))}
      </div>
      {tab === 5 ? (
        <>
          <Workspace ctx={ctx} key={company.version || 0} />
          {admin && <Invitations ctx={ctx} />}
          <button onClick={() => ctx.go("Zespół")}>
            Członkowie grupy <ChevronRight />
          </button>
        </>
      ) : tab === 4 ? (
        <Suspense fallback={<small>Wczytywanie struktury…</small>}>
          <CompanyStructure ctx={ctx} />
        </Suspense>
      ) : (
        <>
          <div className="settings-card stack">
            {tab === 0 && (
              <>
                <div className="theme-grid">
                  {[
                    ["group", "Grupowy", PanelLeft],
                    ["light", "Jasny", Sun],
                    ["dark", "Ciemny", Moon],
                  ].map(([key, title, Icon]: any) => (
                    <button
                      key={key}
                      aria-pressed={f.theme === key}
                      onClick={() => set("theme", key)}
                    >
                      <Icon />
                      {title}
                      {f.theme === key && <Check />}
                    </button>
                  ))}
                </div>
                <div
                  className="theme-preview"
                  style={{
                    background: f.bg || (dark ? "#12121b" : "#edf0fa"),
                    color: dark ? "#fff" : "#171725",
                    fontSize: f.textSize,
                  }}
                >
                  <div
                    style={{
                      background: dark ? "#23232e" : "#fff",
                      borderRadius: f.radius,
                      padding: f.compact ? 10 : 19,
                    }}
                  >
                    <span style={{ background: f.accent || "#7855f7" }} />
                    Podgląd zadania <strong>Supernova</strong>
                  </div>
                </div>
                {choice(
                  "startView",
                  "Po zalogowaniu",
                  [
                    "Tablica",
                    "Pulpit",
                    "Moja praca",
                    "To Do",
                    "Zgłoś sprawę",
                    "Mapa struktur",
                    "Skrzynka",
                  ].map((n) => [n, n]),
                )}
                {colors("accent", "Akcent", [
                  "#7956eb",
                  "#3066df",
                  "#087d77",
                  "#ce492b",
                  "#b3397e",
                ])}
                {colors("bg", "Tło przestrzeni", [
                  "#9275ff",
                  "#62a9ef",
                  "#69d7bc",
                  "#ffc475",
                  "#ff809d",
                ])}
                {range("limit", "Maksymalna szerokość", 1040, 2000, 20)}
                {range("textSize", "Rozmiar tekstu", 12, 18)}
                {range("radius", "Zaokrąglenie kart", 4, 24)}
                {toggle("compact", "Kompaktowa tablica")}
                {toggle("covers", "Pokaż okładki zadań")}
                {toggle("reduce", "Ogranicz animacje")}
              </>
            )}
            {tab === 1 && (
              <>
                <div className="island-preview">
                  <div
                    style={{
                      fontSize: f.font,
                      fontFamily: f.family,
                      width: f.width,
                      opacity: f.opacity,
                    }}
                  >
                    <img src="/mark.svg" alt="" />
                    {sections[f.firstTab]}
                    <Timer />
                  </div>
                </div>
                {choice("mini", "Zwinięta wyspa", [
                  ["status", "Zadania i alerty"],
                  ["timer", "Stoper"],
                  ["minimal", "Minimalna"],
                ])}
                {choice(
                  "firstTab",
                  "Pierwsza zakładka",
                  sections.map((s, i) => [i, s]),
                )}
                {choice(
                  "family",
                  "Krój pisma",
                  ["Inter Variable", "Arial", "Georgia", "monospace"].map(
                    (s) => [s, s],
                  ),
                )}
                {range("font", "Rozmiar tekstu", 12, 20)}
                {range("width", "Szerokość panelu", 330, 520, 1)}
                {range("opacity", "Krycie", 0.65, 1, 0.01, "%")}
              </>
            )}
            {tab === 2 && (
              <>
                {toggle("quiet", "Wycisz nowe alerty na wyspie")}
                <small>
                  Wiadomości nadal trafiają do skrzynki. Alarm odliczania działa
                  niezależnie od wyciszenia alertów.
                </small>
                {toggle("sound", "Włącz dźwięki")}
                {toggle("feedback", "Dźwięk potwierdzenia zapisu")}
                {range("vol", "Głośność", 0, 1, 0.01, "%")}
                <button
                  className="outline"
                  onClick={() => preview("bell", f.vol)}
                >
                  <Volume2 />
                  Odsłuchaj
                </button>
              </>
            )}
            {tab === 3 && (
              <>
                <button onClick={() => open("account")}>
                  <Settings />
                  Moje konto i hasło
                  <ChevronRight />
                </button>
                {admin && (
                  <button onClick={() => showTerminal(true)}>
                    <Terminal />
                    Konsola administratora<kbd>Ctrl + &#96;</kbd>
                  </button>
                )}
                {Object.entries({
                  "Ctrl + K": "Wyszukaj w przestrzeni",
                  "Ctrl + Spacja": "Przełącz wyspę",
                  "Ctrl + kółko": "Zmień zakładkę rozwiniętej wyspy",
                  N: "Dodaj zadanie",
                  I: "Skrzynka",
                  Esc: "Zamknij panel",
                }).map(([k, v]) => (
                  <div key={k} className="row">
                    {v}
                    <kbd>{k}</kbd>
                  </div>
                ))}
              </>
            )}
          </div>
          <div className="row wrap settings-actions">
            <button onClick={() => A({ ...defaults })}>
              <RotateCcw />
              Przywróć domyślne
            </button>
            <div className="spacer" />
            {!!Object.keys(changes).length && (
              <button onClick={() => A({})}>Anuluj</button>
            )}
            <button
              className="primary"
              disabled={busy || !Object.keys(changes).length}
              onClick={save}
            >
              <Check />
              Zapisz ustawienia
            </button>
          </div>
        </>
      )}
    </div>
  );
}
