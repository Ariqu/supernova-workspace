import { useState as S, useEffect as E } from "react";
import {
  ArrowUpRight,
  Bell,
  CalendarPlus,
  Check,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  Clock3,
  Headphones,
  ListChecks,
  LockKeyhole,
  Pause,
  Pencil,
  Play,
  Plus,
  Save,
  Trash2,
  Users,
  VolumeX,
  X,
} from "lucide-react";
import { day, stages, ticketStates } from "../seed.mjs";
import { risk } from "../workflow.mjs";
import { sla } from "../sla.mjs";
import "./work.css";

const shortDate = (date) =>
  date === day()
    ? "Dziś"
    : date === day(1)
      ? "Jutro"
      : new Date(date + "T12:00").toLocaleDateString("pl", {
          day: "numeric",
          month: "short",
        });
export const duration = (ms) => {
  const s = Math.floor(Math.max(0, ms) / 1000);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .slice(s < 3600 ? 1 : 0)
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
};
export const elapsedFocus = (f, now) =>
  f ? f.value + (f.start ? Math.max(0, now - f.start) : 0) : 0;
export const blocked = (x, get) =>
  x.depends?.filter((id) => get(id)?.status !== 3) || [];
const source = (x, get) =>
  x.kind === "task"
    ? get(x.project)?.title
    : x.kind === "ticket"
      ? "Service Desk"
      : x.kind === "teamTodo"
        ? "Wspólne To Do"
        : "Prywatne";
function agenda({ all, me, admin, get }, privateToo = true) {
  const rows = [
    ...(privateToo ? all("personal").filter((x) => !x.done) : []),
    ...all("teamTodo").filter((x) => !x.done && x.who === me.id),
    ...all("task").filter((x) => x.status !== 3 && x.who === me.id),
    ...all("ticket").filter(
      (x) =>
        x.status < 4 &&
        (x.who === me.id || (privateToo && admin && x.status === 2)),
    ),
  ];
  const rank = (x) =>
    blocked(x, get).length
      ? 6
      : x.kind === "ticket" && risk(x) <= 1
        ? 0
        : x.date && x.date < day()
          ? 1
          : x.date === day()
            ? 2
            : x.star ||
                x.priority === 3 ||
                (x.status === 2 && x.kind === "ticket")
              ? 3
              : x.status === 1
                ? 4
                : 5;
  const sorted = rows
    .map((x) => ({ x, n: rank(x) }))
    .sort(
      (a, b) =>
        a.n - b.n ||
        (a.x.date || "9999").localeCompare(b.x.date || "9999") ||
        (b.x.priority || 0) - (a.x.priority || 0),
    );
  return sorted.map(({ x }) => x);
}
export function FocusButton({ ctx, item }) {
  const { call, all, get, I, M } = ctx;
  const focus = all("focus")[0];
  if (
    blocked(item, get).length ||
    item.done ||
    (item.kind === "task" && item.status === 3) ||
    (item.kind === "ticket" && item.status >= 4)
  )
    return null;
  if (focus && item.id !== focus.target) return null;
  return (
    <button
      type="button"
      className="focus-action"
      title={focus ? "Otwórz sesję" : "Pracuj przez 25 minut"}
      onClick={async () => {
        if (
          focus ||
          (await call("focusStart", { target: item.id, minutes: 25 }))
        ) {
          M(null);
          I(0);
        }
      }}
    >
      {focus ? <Clock3 /> : <Play />}
      {focus ? "Sesja" : "25 min"}
    </button>
  );
}
export function LivePanel({ ctx, now }) {
  const { all, get, open, go, I, unread, call, pref, prefs } = ctx;
  const [choice, choose] = S(""),
    [minutes, setMinutes] = S(25),
    [confirm, ask] = S(false);
  const f = all("focus")[0],
    rows = agenda(ctx),
    candidates = rows.filter((x) => !blocked(x, get).length);
  const x = f
    ? get(f.target)
    : candidates.find((t) => t.id === choice) || candidates[0];
  const elapsed = elapsedFocus(f, now),
    limit = f ? f.limit : minutes * 60000,
    ended = limit > 0 && elapsed >= limit;
  const ring = limit ? Math.min(elapsed / limit, 1) : 0;
  const action = async (op) => {
    if (
      await call(
        op,
        { id: f.id, version: f.version },
        op === "focusSave" ? "Zapisano czas w Mojej pracy" : "",
      )
    )
      ask(false);
  };
  const due = rows.filter((y) => y.date && y.date <= day()).length;
  const event = all("event")
    .filter(
      (y) =>
        y.date >= day() &&
        (!y.hour || Date.parse(y.date + "T" + y.hour) >= now),
    )
    .sort((a, b) =>
      (a.date + (a.hour || "")).localeCompare(b.date + (b.hour || "")),
    )[0];
  const urgent = rows.find((y) => y.kind === "ticket" && risk(y) <= 1);
  const next = urgent || event || candidates.find((y) => y !== x);
  return (
    <div className="live">
      <div className="live-mission">
        <div className="live-main">
          <div
            className={"orbit " + (f && elapsed >= 3600000 ? "wide" : "")}
            style={{ "--arc": (f ? ring : 1) * 360 + "deg" } as any}
            aria-live="off"
          >
            <div>
              <strong>
                {f
                  ? duration(limit && !ended ? limit - elapsed : elapsed)
                  : minutes || "∞"}
              </strong>
              <small>
                {f
                  ? ended
                    ? "cel osiągnięty"
                    : !f.start
                      ? "pauza"
                      : limit
                        ? "zostało"
                        : "czas pracy"
                  : minutes
                    ? "minut"
                    : "stoper"}
              </small>
            </div>
          </div>
          <div className="live-info">
            <small>
              {f
                ? f.start
                  ? "Sesja skupienia"
                  : "Wstrzymano"
                : x
                  ? source(x, get)
                  : "Plan dnia"}{" "}
              {x?.key && " · " + x.key}
            </small>
            <b>
              {x?.title ||
                (f ? "Pozycja niedostępna" : "Co chcesz dziś zrobić?")}
            </b>
            {!f && candidates.length > 1 && (
              <select
                aria-label="Wybierz zadanie do skupienia"
                value=""
                onChange={(e) => choose(e.target.value)}
              >
                <option value="" disabled>
                  Zmień zadanie
                </option>
                {candidates.map((y) => (
                  <option key={y.id} value={y.id}>
                    {(y.key || source(y, get)) + " · " + y.title}
                  </option>
                ))}
              </select>
            )}
            {f && <small>Przepracowano {duration(elapsed)}</small>}
          </div>
        </div>
        <div className="live-buttons">
          {!f ? (
            <>
              <div className="live-presets">
                {[15, 25, 50, 0].map((m) => (
                  <button
                    key={m}
                    aria-label={m ? m + " min" : "Bez limitu"}
                    aria-pressed={minutes === m}
                    onClick={() => setMinutes(m)}
                  >
                    {m || "∞"}
                  </button>
                ))}
              </div>
              <button
                className="live-start"
                onClick={() =>
                  x
                    ? call("focusStart", { target: x.id, minutes })
                    : open("personal", { date: day() })
                }
              >
                {x ? <Play /> : <Plus />}
                {x ? "Zacznij" : "Zaplanuj"}
              </button>
            </>
          ) : confirm ? (
            <>
              <span>Odrzucić czas?</span>
              <button onClick={() => ask(false)}>Wróć</button>
              <button onClick={() => action("focusCancel")}>Odrzuć</button>
            </>
          ) : (
            <>
              <button title="Anuluj sesję" onClick={() => ask(true)}>
                <X />
              </button>
              <button
                onClick={() => action(f.start ? "focusPause" : "focusResume")}
              >
                {f.start ? <Pause /> : <Play />}
                {f.start ? "Pauza" : "Wznów"}
              </button>
              <button
                className="live-start"
                onClick={() => action("focusSave")}
              >
                <Save />
                Zapisz czas
              </button>
            </>
          )}
        </div>
      </div>
      <div className="island-grid">
        <button onClick={() => go("Moja praca")}>
          <ListChecks />
          <span>
            Moja praca<small>{due} na dziś i zaległych</small>
          </span>
        </button>
        <button onClick={() => I(1)}>
          <Bell />
          <span>
            Skrzynka<small>{unread} nieprzeczytanych</small>
          </span>
        </button>
      </div>
      {next && (
        <button className="live-next" onClick={() => open(next.kind, next)}>
          {urgent ? (
            <Headphones />
          ) : event ? (
            <CalendarPlus />
          ) : (
            <CircleDashed />
          )}
          <span>
            <small>
              {urgent
                ? "Pilne · " + sla(urgent)
                : event
                  ? shortDate(event.date) + " " + (event.hour || "")
                  : "Następne w kolejce"}
            </small>
            {next.title}
          </span>
          <ChevronRight />
        </button>
      )}
      <div className="live-buttons shortcuts">
        <button onClick={() => open("personal", { date: day() })}>
          <Plus />
          Moje zadanie
        </button>
        <button
          title="Dodaj wydarzenie"
          onClick={() => open("event", { date: day() })}
        >
          <CalendarPlus />
        </button>
        <button title="Stoper i odliczanie" onClick={() => I(2)}>
          <Clock3 />
        </button>
        <button
          title={prefs.quiet ? "Włącz powiadomienia" : "Wycisz powiadomienia"}
          onClick={() => pref("quiet", !prefs.quiet)}
        >
          {prefs.quiet ? <VolumeX /> : <Bell />}
        </button>
      </div>
    </div>
  );
}
function TaskLine({ ctx, x }) {
  const { get, open } = ctx,
    locks = blocked(x, get),
    ticket = x.kind === "ticket";
  return (
    <div className="workline">
      <button className="work-desc" onClick={() => open(x.kind, x)}>
        {locks.length ? (
          <LockKeyhole />
        ) : ticket ? (
          <Headphones />
        ) : (
          <CircleDashed />
        )}
        <span>
          <small>
            {source(x, get)} {x.key && " · " + x.key}{" "}
            {ticket && " · " + ticketStates[x.status]}
            {x.kind === "task" && " · " + stages[x.status]}
          </small>
          <b>{x.title}</b>
          {locks.length > 0 && (
            <small>Czeka na {locks.map((id) => get(id)?.key).join(", ")}</small>
          )}
          {ticket && (
            <small className={risk(x) <= 1 ? "urgent" : ""}>{sla(x)}</small>
          )}
        </span>
      </button>
      {x.date && (
        <small className={x.date < day() ? "urgent" : ""}>
          {shortDate(x.date)}
        </small>
      )}
      <FocusButton ctx={ctx} item={x} />
    </div>
  );
}
export function MyWork({ ctx, assigned = false }) {
  const { all, get, open, I } = ctx;
  const [filter, F] = S(0),
    [q, Q] = S("");
  const list = agenda(ctx, !assigned),
    logs = all("worklog").sort((a, b) => b.at - a.at),
    f = all("focus")[0];
  const filters: [string, (t: any) => boolean][] = [
    ["Otwarte", () => true],
    ["Na dziś i zaległe", (t) => t.date && t.date <= day()],
    ["Zablokowane", (t) => !!blocked(t, get).length],
    ["Zgłoszenia", (t) => t.kind === "ticket"],
  ];
  const shown = list
    .filter(filters[filter][1])
    .filter((x) =>
      (x.title + " " + x.key + " " + source(x, get))
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
    );
  const today = logs
    .filter((l) => l.at >= new Date().setHours(0, 0, 0, 0))
    .reduce((n, l) => n + l.elapsed, 0);
  return (
    <div className="hub stack">
      {!assigned && (
        <div className="work-head">
          <div>
            <small>Czas zapisany dzisiaj</small>
            <h2>{duration(today)}</h2>
          </div>
          <button onClick={() => I(0)}>
            <Clock3 />
            {f
              ? get(f.target)?.title || "Aktywna sesja"
              : "Otwórz Dynamic Island"}
            <ArrowUpRight />
          </button>
          <button onClick={() => open("personal", { date: day() })}>
            <Plus />
            Prywatne zadanie
          </button>
        </div>
      )}
      <div className="row wrap">
        <div className="pills">
          {filters.map(([label, fn], i) => (
            <button
              key={label}
              aria-pressed={i === filter}
              onClick={() => F(i)}
            >
              {label} · {list.filter(fn).length}
            </button>
          ))}
        </div>
        <input
          className="work-search"
          aria-label="Szukaj w mojej pracy"
          placeholder="Nazwa, numer, projekt…"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
      </div>
      <div className="records">
        {shown.map((x) => (
          <TaskLine key={x.id} ctx={ctx} x={x} />
        ))}
        {!shown.length && (
          <div className="empty">Brak pozycji w tym widoku.</div>
        )}
      </div>
      {!assigned && (
        <details className="records log">
          <summary>Moje sesje · {logs.length}</summary>
          <small>
            Czas od rozpoczęcia do zapisu, po odjęciu pauz. Widoczny tylko dla
            Ciebie.
          </small>
          {logs.map((l) => (
            <div key={l.id} className="workline">
              <small>{new Date(l.at).toLocaleString("pl")}</small>
              <span className="spacer">
                {get(l.target)?.title || "Pozycja niedostępna"}
              </span>
              <b>{duration(l.elapsed)}</b>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
function SharedList({ ctx }) {
  const { me, company, admin, users, all, get, call, todoTarget } = ctx;
  const blank = { title: "", who: "", date: "", done: false };
  const [draft, D] = S<any>(blank),
    [filter, F] = S(0),
    [remove, R] = S("");
  const items = all("teamTodo").sort(
    (a, b) =>
      Number(a.done) - Number(b.done) ||
      (a.date || "9999").localeCompare(b.date || "9999") ||
      b.changed - a.changed,
  );
  const list = items.filter(
    (t) =>
      !filter ||
      (filter === 1 ? t.who === me.id : filter === 2 ? !t.who : !t.done),
  );
  E(() => {
    if (todoTarget)
      document
        .getElementById("todo-" + todoTarget)
        ?.scrollIntoView({ block: "center" });
  }, [todoTarget]);
  return (
    <div className="hub stack">
      <small>
        Wpisy widzi cała grupa {company.title}. Autor i administrator edytują
        treść. Każdy może przejąć wolne zadanie.
      </small>
      <form
        className="team-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            await call(
              "teamTodo",
              draft,
              draft.id ? "Zapisano zmiany" : "Dodano do wspólnej listy",
            )
          )
            D(blank);
        }}
      >
        <input
          required
          maxLength={150}
          aria-label="Wspólne zadanie"
          placeholder="Co jest do zrobienia?"
          value={draft.title}
          onChange={(e) => D({ ...draft, title: e.target.value })}
        />
        <select
          aria-label="Wykonawca To Do"
          value={draft.who}
          onChange={(e) => D({ ...draft, who: e.target.value })}
        >
          <option value="">Do przejęcia</option>
          {users
            .filter((u) => !u.disabled || u.id === draft.who)
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
        </select>
        <input
          aria-label="Termin To Do"
          type="date"
          value={draft.date}
          onChange={(e) => D({ ...draft, date: e.target.value })}
        />
        {draft.id && (
          <button type="button" onClick={() => D(blank)}>
            Anuluj
          </button>
        )}
        <button type="submit" className="primary">
          {draft.id ? <Check /> : <Plus />}
          {draft.id ? "Zapisz" : "Dodaj wspólne"}
        </button>
      </form>
      <div className="pills">
        {["Wszystkie", "Moje", "Bez wykonawcy", "Otwarte"].map((n, i) => (
          <button key={n} onClick={() => F(i)} aria-pressed={i === filter}>
            {n}
          </button>
        ))}
      </div>
      <div className="records">
        {list.map((x) => {
          const own = x.by === me.id || admin;
          return (
            <div
              key={x.id}
              id={"todo-" + x.id}
              className={
                "workline team-line " + (todoTarget === x.id ? "targeted" : "")
              }
            >
              <input
                type="checkbox"
                checked={x.done}
                aria-label={"Zakończ " + x.title}
                disabled={!own && x.who && x.who !== me.id}
                onChange={() => call("teamTodo", { ...x, done: !x.done })}
              />
              <span className="work-desc">
                {x.done ? <s>{x.title}</s> : <b>{x.title}</b>}
                <small>
                  {get(x.who)?.name || "Do przejęcia"} · od {get(x.by)?.name}
                  {x.date && " · " + shortDate(x.date)}
                </small>
              </span>
              {!x.done && !x.who && (
                <button onClick={() => call("teamTodo", { ...x, who: me.id })}>
                  Przejmij
                </button>
              )}
              {x.done ? <CircleCheck /> : <FocusButton ctx={ctx} item={x} />}
              {own && (
                <>
                  <button
                    title="Edytuj wspólne zadanie"
                    onClick={() => {
                      D(x);
                      document
                        .querySelector<HTMLInputElement>(".team-form input")
                        ?.focus();
                    }}
                  >
                    <Pencil />
                  </button>
                  {remove === x.id ? (
                    <>
                      <button onClick={() => R("")}>Anuluj</button>
                      <button
                        onClick={async () => {
                          if (await call("discardTodo", x)) {
                            if (x.id === draft.id) D(blank);
                            R("");
                          }
                        }}
                      >
                        Usuń na stałe
                      </button>
                    </>
                  ) : (
                    <button
                      title="Usuń wspólne zadanie"
                      onClick={() => R(x.id)}
                    >
                      <Trash2 />
                    </button>
                  )}
                </>
              )}
            </div>
          );
        })}
        {!list.length && (
          <div className="empty">Brak wspólnych zadań w tym widoku.</div>
        )}
      </div>
    </div>
  );
}
export function TodoHub({ ctx, children }) {
  const [scope, setScope] = S(ctx.todoTarget ? 2 : 0);
  E(() => {
    if (ctx.todoTarget) setScope(2);
  }, [ctx.todoTarget]);
  return (
    <>
      <div className="pills todo-scopes">
        {["Prywatne", "Przypisane do mnie", "Wspólne"].map((n, i) => (
          <button
            key={n}
            aria-pressed={scope === i}
            onClick={() => {
              ctx.setTodoTarget("");
              setScope(i);
            }}
          >
            {i === 2 ? <Users /> : i ? <ListChecks /> : <LockKeyhole />}
            {n}
          </button>
        ))}
      </div>
      {scope === 0 ? (
        children
      ) : scope === 1 ? (
        <MyWork ctx={ctx} assigned />
      ) : (
        <SharedList key={ctx.todoTarget} ctx={ctx} />
      )}
    </>
  );
}
