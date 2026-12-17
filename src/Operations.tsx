import { FormRenderer } from "./Forms";
import { useState as S, useEffect as E } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Clock3,
  GitBranch,
  KeyRound,
  Monitor,
  RefreshCw,
  ShieldCheck,
  UserMinus,
  UserPlus,
} from "lucide-react";
import {
  processTemplates,
  templateFor,
  forecast,
  deskReport,
  collisions,
  simulateCapacity,
} from "../workflow.mjs";
import { roles, ticketStates } from "../seed.mjs";
import "./operations.css";

const dateLabel = (date) =>
  date
    ? new Date(date + "T12:00").toLocaleDateString("pl", {
        day: "numeric",
        month: "short",
      })
    : "—";
const stamp = (at) =>
  new Date(at).toLocaleString("pl", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const percent = (value, total) => (100 * value) / (total || 1) + "%";
const icons = [UserPlus, RefreshCw, UserMinus, KeyRound, ShieldCheck, Monitor];

function Metrics({ data }) {
  return (
    <div className="op-metrics">
      {data.map(([label, value]) => (
        <div key={label}>
          <small>{label}</small>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
export function DeskMetrics({ tickets, expanded = false }) {
  const r = deskReport(tickets);
  return (
    <details
      key={String(expanded)}
      open={expanded}
      className="records log desk-metrics"
    >
      <summary>
        Raport SLA · {r.open} otwartych · {r.risk} blisko limitu · {r.breached}{" "}
        po czasie
      </summary>
      <Metrics
        data={[
          ["Bez opiekuna", r.unassigned],
          ["Do akceptacji", r.waiting],
          ["Wznowione po rozwiązaniu", r.reopened],
        ]}
      />
      {(
        [
          ["Pierwsza odpowiedź", r.first],
          ["Rozwiązanie", r.solution],
        ] as const
      ).map(([label, m]) => (
        <div className="workline" key={label}>
          <b className="spacer">{label}</b>
          {m.n ? (
            <>
              <span>
                W SLA {m.met}/{m.n}
              </span>
              <span>Mediana {m.median.toFixed(2)} h</span>
              <span>P90 {m.p90.toFixed(2)} h</span>
            </>
          ) : (
            <small>Brak zakończonych pomiarów</small>
          )}
        </div>
      ))}
      <small>
        Cała kolejka, bez filtrów. Czasy w godzinach roboczych. P90 wskazuje
        czas, w którym zmieściło się co najmniej 90% pomiarów. Odrzucone
        zgłoszenia pomijamy w statystykach czasu.
      </small>
    </details>
  );
}
export function Dependencies({ ctx, x, set }) {
  const [q, Q] = S("");
  const deps = x.depends || [],
    choices = ctx
      .all("task")
      .filter((t) => t.project === x.project && t.id !== x.id);
  if (!choices.length) return null;
  const matches = choices
    .filter(
      (t) =>
        deps.includes(t.id) ||
        (t.key + " " + t.title).toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) => Number(deps.includes(b.id)) - Number(deps.includes(a.id)));
  return (
    <details className="dependencies">
      <summary>
        <GitBranch /> Zadania poprzedzające · {deps.length}
      </summary>
      <small>Rozpoczęcie pracy wymaga ukończenia zaznaczonych zadań.</small>
      <input
        value={q}
        placeholder="Znajdź po numerze lub tytule"
        aria-label="Szukaj poprzednika"
        onChange={(e) => Q(e.target.value)}
      />
      <div>
        {matches.map((t) => (
          <label key={t.id} className="row">
            <input
              type="checkbox"
              checked={deps.includes(t.id)}
              onChange={() =>
                set(
                  "depends",
                  deps.includes(t.id)
                    ? deps.filter((id) => id !== t.id)
                    : [...deps, t.id],
                )
              }
            />
            {t.key} · {t.title}
            {t.status === 3 && <Check />}
          </label>
        ))}
      </div>
    </details>
  );
}
export function Planner({ ctx }) {
  const [view, V] = S(0),
    [who, W] = S("");
  const { tasks, get, open } = ctx;
  const [level, L] = S(false);
  const base = forecast(tasks);
  const { items, finish, end } = level ? simulateCapacity(tasks, base) : base;
  const conflicts = collisions(items);
  const people = [
    ...new Set<string>(items.map((n) => n.task.who).filter(Boolean)),
  ];
  const shown = items
    .filter(
      (n) =>
        (!who || n.task.who === who) &&
        [true, n.critical, n.late, conflicts.has(n.task.id)][view],
    )
    .sort((a, b) => a.start - b.start || b.hours - a.hours);
  return (
    <div className="hub stack">
      <div className="row wrap">
        <label className="row">
          <input
            type="checkbox"
            checked={level}
            onChange={(e) => {
              L(e.target.checked);
              V(0);
            }}
          />
          Symuluj pracę bez nakładania zadań
        </label>
        <small>
          {level
            ? "Plan bazowy · " +
              dateLabel(base.finish) +
              " · zmiana o " +
              Number((end - base.end).toFixed(2)) +
              " h"
            : "Podgląd bez zmiany kart"}
        </small>
      </div>
      {level && (
        <div className="hint">
          Każda osoba wykonuje jedno zadanie naraz. Kolejność wynika z
          planowanego startu, następnie z priorytetu i terminu. Symulacja
          obejmuje cały projekt. Zamknij ją, odznaczając opcję powyżej.
        </div>
      )}
      <Metrics
        data={[
          ["Prognozowany koniec", dateLabel(finish)],
          ["Na ścieżce krytycznej", items.filter((x) => x.critical).length],
          ["Po planowanym terminie", items.filter((x) => x.late).length],
          ["Zadania z konfliktem", conflicts.size],
        ]}
      />
      <div className="row wrap">
        <div className="pills">
          {[
            "Wszystkie",
            "Ścieżka krytyczna",
            "Ryzyko opóźnienia",
            ...(level ? [] : ["Równoległe zadania"]),
          ].map((x, i) => (
            <button key={x} aria-pressed={i === view} onClick={() => V(i)}>
              {x}
            </button>
          ))}
        </div>
        <div className="spacer" />
        <select
          aria-label="Wykonawca w harmonogramie"
          value={who}
          onChange={(e) => W(e.target.value)}
        >
          <option value="">Cały zespół</option>
          {people.map((id) => (
            <option key={id} value={id}>
              {get(id)?.name || "Partner"}
            </option>
          ))}
        </select>
      </div>
      <div className="records schedule">
        {shown.map(
          ({
            task: x,
            late,
            critical,
            start,
            hours,
            from,
            to,
            slack,
            after,
            delay,
          }) => (
            <button
              className="plan-row"
              key={x.id}
              onClick={() => open("task", x)}
            >
              <span>
                <small>
                  {x.key} ·{" "}
                  {get(x.who)?.name || (x.who ? "Partner" : "Bez wykonawcy")}
                </small>
                <b>{x.title}</b>
                {x.depends?.length > 0 && (
                  <small>
                    Po {x.depends.map((id) => get(id)?.key).join(", ")}
                  </small>
                )}
              </span>
              <span>
                <span className="plan-track">
                  <span
                    style={{
                      left: percent(start, end),
                      width: percent(hours, end),
                    }}
                    className={critical ? "critical" : ""}
                  />
                </span>
                <small>
                  {dateLabel(from)} – {dateLabel(to)} · {hours} h
                  {!x.estimate && " (domyślnie)"} ·{" "}
                  {critical
                    ? "krytyczne"
                    : "zapas " + Number(slack.toFixed(2)) + " h"}
                </small>
              </span>
              <span>
                <small className={late ? "urgent" : ""}>
                  {late ? "Po terminie" : "Termin"} · {dateLabel(x.date)}
                </small>
                {level && delay > 0 && (
                  <small>
                    Start +{Number(delay.toFixed(2))} h{" "}
                    {after ? " · po " + get(after)?.key : ""}
                  </small>
                )}
                {conflicts.has(x.id) && (
                  <small className="urgent">
                    Nakłada się z {get(conflicts.get(x.id))?.key}
                  </small>
                )}
              </span>
              <ChevronRight />
            </button>
          ),
        )}
        {!shown.length && (
          <div className="empty">
            Brak otwartych zadań spełniających te warunki.
          </div>
        )}
      </div>
      <small>
        Od dziś · pon.–pt., 8 godzin dziennie. Długość paska odpowiada
        oszacowaniu. Fiolet oznacza brak zapasu do końca projektu. Konflikt to
        nakładające się zadania jednej osoby. Prognoza nie zmienia dat na
        kartach.
      </small>
    </div>
  );
}
export function Intake({ x, set }) {
  const template = templateFor(x.tag);
  if (!template) return null;
  return (
    <div className="stack intake">
      <FormRenderer
        def={{
          fields: template.fields.map((label, i) => ({
            id: "a" + i,
            label,
            type: "text",
            required: true,
            max: 150,
          })),
        }}
        values={Object.fromEntries(
          (x.answers || []).map((v, i) => ["a" + i, v]),
        )}
        set={(key, v) => {
          const a = [...(x.answers || [])];
          a[Number(key.slice(1))] = v;
          set("answers", a);
        }}
      />
      <details className="dependencies" open>
        <summary>Plan realizacji · {template.steps.length} kroków</summary>
        <ol>
          {template.steps.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ol>
        <small>
          Po akceptacji administratora agent wykonuje kroki ręcznie i potwierdza
          je w zgłoszeniu.
        </small>
      </details>
    </div>
  );
}
export function ProcessInfo({ ctx, x, load, dirty }) {
  const next = x.checks.findIndex((c) => !c.done);
  const [pending, P] = S<number | null>(null);
  E(() => {
    if (pending !== null && x.checks[pending]?.done) {
      load({ ...x });
      P(null);
    }
  }, [pending, x.version]);
  return (
    <div className="process-info">
      {x.answers.map((a) => (
        <div key={a.label}>
          <small>{a.label}</small>
          {a.value}
        </div>
      ))}
      <div>
        <b>{x.process}</b>
        <small>
          {x.decision
            ? (x.decision.approved ? "Akceptacja" : "Odrzucenie") +
              " · " +
              x.decision.name +
              " · " +
              stamp(x.decision.at)
            : ticketStates[x.status]}
        </small>
      </div>
      <progress
        value={x.checks.filter((c) => c.done).length}
        max={x.checks.length}
      />
      {x.checks.map((c, i) => (
        <div key={i} className={"proc-step " + (c.done ? "finished" : "")}>
          <i>{c.done ? <Check /> : i + 1}</i>
          <span>
            {c.text}
            {c.done && (
              <small>
                {c.name} · {stamp(c.at)}
              </small>
            )}
            {i === next && ctx.agent && [0, 1].includes(x.status) && (
              <button
                type="button"
                className="outline"
                disabled={pending !== null || dirty}
                onClick={async () => {
                  P(i);
                  if (
                    !(await ctx.call(
                      "processStep",
                      { id: x.id, version: x.version, index: i },
                      "Potwierdzono krok",
                    ))
                  )
                    P(null);
                }}
              >
                {dirty ? "Najpierw zapisz zmiany" : "Potwierdź wykonanie"}
              </button>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}
function Handover({ ctx }) {
  const { users, all, me, call } = ctx;
  const [from, F] = S(""),
    [to, T] = S(""),
    [preview, P] = S<any[]>(null),
    [busy, B] = S(false);
  const tasks = all("task").filter((t) => t.org === me.org && t.status !== 3);
  const tickets = all("ticket").filter((t) => t.status < 4);
  const items = [...tasks, ...tickets].filter((t) => t.who === from);
  const eligible = users.filter(
    (u) =>
      u.id !== from &&
      !u.disabled &&
      u.role !== roles[4] &&
      (!items.some((x) => x.kind === "ticket") ||
        roles.slice(0, 3).includes(u.role)) &&
      items.every(
        (t) =>
          t.kind !== "task" ||
          roles.slice(0, 2).includes(u.role) ||
          ctx.get(t.project)?.members?.[u.id] !== roles[4],
      ),
  );
  const options = (arr) =>
    arr.map((u) => (
      <option key={u.id} value={u.id}>
        {u.name} · {u.role}
        {u.disabled ? " (zawieszono)" : ""}
      </option>
    ));
  const stale =
    preview &&
    (preview.length !== items.length ||
      preview.some(
        (x) => !items.some((y) => y.id === x.id && x.version === y.version),
      ));
  return (
    <div className="stack">
      <div className="hint">
        Przekaż otwarte zadania i zgłoszenia swojej grupy. Jeśli lista zawiera
        zgłoszenia, odbiorcą musi być agent IT lub administrator. Konto i dane
        prywatne pozostaną bez zmian.
      </div>
      <div className="row wrap">
        <label>
          Od kogo
          <select
            value={from}
            onChange={(e) => {
              F(e.target.value);
              T("");
              P(null);
            }}
          >
            <option value="">Wybierz osobę</option>
            {options(users)}
          </select>
        </label>
        <ArrowRight />
        <label>
          Do kogo
          <select
            value={to}
            onChange={(e) => {
              T(e.target.value);
              P(null);
            }}
          >
            <option value="">Wybierz odbiorcę</option>
            {options(eligible)}
          </select>
        </label>
        <button
          className="outline"
          disabled={!from || !to || !items.length}
          onClick={() => P(items)}
        >
          Pokaż plan ({items.length})
        </button>
      </div>
      {from && !items.length && (
        <small>Ta osoba nie ma otwartych spraw do przekazania.</small>
      )}
      {preview && (
        <div className="records">
          {preview.map((x) => (
            <div className="workline" key={x.id}>
              <small>{x.key}</small>
              <b>{x.title}</b>
            </div>
          ))}
          <div className="workline">
            {stale ? (
              <small>Zakres zmienił się. Wyświetl plan ponownie.</small>
            ) : (
              <button
                className="primary"
                disabled={busy}
                onClick={async () => {
                  B(true);
                  if (
                    await call(
                      "handover",
                      {
                        from,
                        to,
                        preview: preview.map((x) => ({
                          id: x.id,
                          version: x.version || 0,
                        })),
                      },
                      "Przekazano pracę",
                    )
                  ) {
                    P(null);
                    F("");
                    T("");
                  }
                  B(false);
                }}
              >
                Potwierdź przekazanie ({preview.length})
              </button>
            )}
            <button onClick={() => P(null)}>Anuluj</button>
          </div>
        </div>
      )}
    </div>
  );
}
function Review({ ctx }) {
  const { all, users, get, me } = ctx;
  const open = [
    ...all("task").filter((x) => x.org === me.org && x.status !== 3),
    ...all("ticket").filter((x) => x.status < 4),
  ];
  const suspended = open.filter((x) => get(x.who)?.disabled);
  const quiet = users.filter(
    (x) =>
      !x.disabled && x.lastLogin && Date.now() - x.lastLogin > 30 * 86400000,
  );
  return (
    <div className="stack">
      <Metrics
        data={[
          ["Sprawy zawieszonych kont", suspended.length],
          ["Bez wykonawcy", open.filter((x) => !x.who).length],
          ["Ostatnie logowanie ponad 30 dni temu", quiet.length],
          [
            "Brak historii logowania",
            users.filter((u) => !u.lastLogin && !u.disabled).length,
          ],
        ]}
      />
      {quiet.map((x) => (
        <small key={x.id}>
          {x.name} · {x.role} · {stamp(x.lastLogin)}
        </small>
      ))}
      {!!suspended.length && (
        <div className="records">
          {suspended.map((x) => (
            <button
              key={x.id}
              className="workline"
              onClick={() => ctx.open(x.kind, x)}
            >
              {x.key} · {x.title} · {get(x.who)?.name}
              <ArrowUpRight />
            </button>
          ))}
        </div>
      )}
      <h3>Historia decyzji, kroków i przekazań</h3>
      <div className="records">
        {all("audit")
          .sort((a, b) => b.at - a.at)
          .map((x) => (
            <div className="workline" key={x.id}>
              <small>
                {stamp(x.at)} · {get(x.by)?.name}
              </small>
              <b>
                {x.action} · {x.title}
              </b>
              <span>{x.detail}</span>
            </div>
          ))}
        {!all("audit").length && (
          <div className="empty">Brak zarejestrowanych operacji.</div>
        )}
      </div>
    </div>
  );
}
export function Processes({ ctx }) {
  const { admin, all, open } = ctx;
  const [tab, V] = S(0);
  const list = all("ticket")
    .filter((t) => t.process && t.status < 4)
    .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  return (
    <div className="hub stack operations">
      <div className="pills">
        {[
          "Katalog usług",
          "W realizacji i do decyzji · " + list.length,
          ...(admin ? ["Przekazanie pracy", "Przegląd i audyt"] : []),
        ].map((x, i) => (
          <button key={i} onClick={() => V(i)} aria-pressed={i === tab}>
            {x}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          <small>
            Wybierz usługę i sprawdź plan. Po akceptacji administratora zespół
            IT wykonuje kroki i zapisuje wynik w Service Desk.
          </small>
          <div className="op-grid">
            {processTemplates.map((t, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={t.type}
                  onClick={() => open("ticket", { tag: t.type })}
                >
                  <Icon />
                  <b>{t.title}</b>
                  <span>{t.caption}</span>
                  <small>
                    <Clock3 />
                    {t.steps.length} kroków <ArrowRight />
                  </small>
                </button>
              );
            })}
          </div>
          <button className="outline" onClick={() => open("ticket")}>
            Zgłoś awarię lub inną sprawę <ArrowRight />
          </button>
        </>
      )}
      {tab === 1 && (
        <div className="records">
          {list.map((x) => (
            <button
              key={x.id}
              className="workline"
              onClick={() => open("ticket", x)}
            >
              <span className="work-desc">
                <small>
                  {x.key} · {x.process} · {ticketStates[x.status]}
                </small>
                {x.title}
              </span>
              <small>
                {dateLabel(x.date)} · {x.checks.filter((c) => c.done).length}/
                {x.checks.length} kroków
              </small>
              <ChevronRight />
            </button>
          ))}
          {!list.length && (
            <div className="empty">Brak otwartych procesów.</div>
          )}
        </div>
      )}
      {admin && tab === 2 && <Handover ctx={ctx} />}
      {admin && tab === 3 && <Review ctx={ctx} />}
    </div>
  );
}
