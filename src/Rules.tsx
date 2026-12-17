import { useState as S } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowLeft,
  Plus,
  Play,
  X,
  GripVertical,
  Workflow,
} from "lucide-react";
import { Condition, Picker, when } from "./Forms";
import { actions, traits, triggers } from "../rules.mjs";
import { levels, roles, ticketStates } from "../seed.mjs";
function Action({ ctx, action, set }) {
  const i = actions.indexOf(action.name),
    value = action.value;
  const patch = (change) => set({ ...action, ...change });
  const users = ctx.users.filter(
    (u) => !u.disabled && (i !== 0 || roles.slice(0, 3).includes(u.role)),
  );
  const items = [0, 5, 6].includes(i)
    ? users
    : i === 1
      ? ctx.all("department")
      : i === 4
        ? ctx.projects.filter((p) => p.org === ctx.me.org)
        : ctx.all("task").filter((t) => t.org === ctx.me.org);
  return (
    <div className="stack">
      {[0, 1, 4, 5, 6, 8].includes(i) && (
        <Picker
          label={
            [
              "Agent",
              "Dział",
              "",
              "",
              "Projekt",
              "Odbiorca",
              "Odbiorca",
              "",
              "Zadanie",
            ][i]
          }
          items={items}
          none={i === 5 ? "Autor rekordu" : "Wybierz…"}
          value={value}
          set={(v) => patch({ value: v })}
        />
      )}
      {i === 8 && (
        <Picker
          items={items.filter(
            (x) => x.project === ctx.get(value)?.project && x.id !== value,
          )}
          label="Poprzednik"
          value={action.extra}
          set={(extra) => patch({ extra })}
        />
      )}
      {[2, 3].includes(i) && (
        <select
          aria-label={action.name}
          value={value}
          onChange={(e) => patch({ value: e.target.value })}
        >
          <option value="">Wybierz…</option>
          {(i === 2 ? ticketStates : levels).map((s, k) =>
            i === 2 && ![0, 1, 3].includes(k) ? null : (
              <option key={k} value={k}>
                {s}
              </option>
            ),
          )}
        </select>
      )}
      {[4, 5, 6, 9].includes(i) && (
        <label>
          {i === 4 ? "Tytuł zadania" : "Wiadomość"}
          <input
            maxLength={250}
            value={action.extra || ""}
            onChange={(e) => patch({ extra: e.target.value })}
          />
        </label>
      )}
      {i === 10 && (
        <label>
          Minuty
          <input
            type="number"
            min={1}
            max={43200}
            value={value}
            onChange={(e) => patch({ value: e.target.value })}
          />
        </label>
      )}
      {[6, 9].includes(i) && (
        <small>
          {ctx.integrations?.[i === 6 ? "email" : "api"]
            ? "Połączenie skonfigurowane"
            : "Brak integracji. Ustaw endpoint HTTPS na serwerze przed aktywacją."}
        </small>
      )}
      {i === 7 && <small>Sprawa trafi do kolejki Akceptacje.</small>}
    </div>
  );
}
export default function Rules({ ctx }) {
  const [x, D] = S<any>(),
    [target, T] = S(""),
    [result, R] = S<any>(),
    [busy, B] = S(false),
    [tab, V] = S(0);
  if (!ctx.admin) return null;
  const rules = ctx.all("automation"),
    logs = ctx.all("run").sort((a, b) => b.at - a.at);
  const edit = (row) => {
    D(row);
    T("");
    R(null);
  };
  if (!x)
    return (
      <div className="stack hub">
        <div className="row wrap">
          <div className="pills">
            {["Reguły", "Historia wykonań", "Integracje"].map((n, i) => (
              <button key={i} aria-pressed={i === tab} onClick={() => V(i)}>
                {n}
              </button>
            ))}
          </div>
          <div className="spacer" />
          <button
            className="primary"
            onClick={() =>
              edit({
                title: "",
                trigger: triggers[0],
                actions: [],
                enabled: false,
              })
            }
          >
            <Plus />
            Nowa reguła
          </button>
        </div>
        {tab === 0 ? (
          <div className="records">
            {rules.map((r) => (
              <div key={r.id} className="workline">
                <Workflow />
                <button className="work-desc" onClick={() => edit(r)}>
                  <span>
                    <b>{r.title}</b>
                    <small>
                      {r.trigger} · {r.actions.length} akcji
                    </small>
                  </span>
                </button>
                <button
                  onClick={() =>
                    ctx.call(
                      "automation",
                      { ...r, enabled: !r.enabled },
                      "Zaktualizowano regułę",
                    )
                  }
                >
                  {r.enabled ? "Wstrzymaj" : "Włącz"}
                </button>
              </div>
            ))}
            {!rules.length && (
              <p className="empty">
                Dodaj regułę, aby automatycznie rozdzielać zgłoszenia i kierować
                je do akceptacji.
              </p>
            )}
          </div>
        ) : tab === 1 ? (
          <div className="records">
            {logs.slice(0, 200).map((l) => (
              <div className="workline" key={l.id}>
                <small>{when(l.at)}</small>
                <b>{l.title}</b>
                <span>
                  {l.message} · {l.count || 0} akcji
                </span>
                {ctx.get(l.target)?.kind === "ticket" && (
                  <button onClick={() => ctx.open("ticket", ctx.get(l.target))}>
                    {ctx.get(l.target).key}
                  </button>
                )}
              </div>
            ))}
            {!logs.length && <p className="empty">Brak wykonań</p>}
          </div>
        ) : (
          <div className="hint stack">
            {["api", "email"].map((k) => (
              <div key={k}>
                <b>
                  {k.toUpperCase()} ·{" "}
                  {ctx.integrations?.[k]
                    ? "Skonfigurowano"
                    : "Nie skonfigurowano"}
                </b>
                <p>
                  Adres określa zmienna SUPERNOVA_{k.toUpperCase()}_URL na
                  serwerze. Wysyłka działa tylko przez HTTPS.
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  const change = (patch) => {
    D({ ...x, ...patch });
    R(null);
  };
  const insert = (name, to = x.actions.length) => {
    const a = x.actions.slice();
    a.splice(to, 0, { name, value: "", extra: "" });
    change({ actions: a });
  };
  const move = (i, j) => {
    const a = x.actions.slice();
    a.splice(j, 0, a.splice(i, 1)[0]);
    change({ actions: a });
  };
  const fields = [
    ...traits,
    ...(ctx.get(x.form)?.published?.definition.fields || []).map((f) => ({
      ...f,
      id: "answer_" + f.id,
    })),
  ];
  const targets = ctx.all(
    x.trigger === triggers[2]
      ? "user"
      : x.trigger === triggers[3]
        ? "form"
        : x.trigger === triggers[7]
          ? "department"
          : "ticket",
  );
  const test = async () => {
    B(true);
    const result = await ctx.call("testAutomation", { ...x, target });
    if (result) R(result.simulation);
    B(false);
  };
  const valid =
    x.actions.every((a) => a.name !== actions[6] || ctx.integrations?.email) &&
    x.actions.every((a) => a.name !== actions[9] || ctx.integrations?.api);
  return (
    <div className="studio stack">
      <div className="row wrap studio-title">
        <button title="Wróć" onClick={() => edit(null)}>
          <ArrowLeft />
        </button>
        <input
          placeholder="Nazwa reguły"
          value={x.title}
          onChange={(e) => change({ title: e.target.value })}
        />
        <label className="row">
          <input
            type="checkbox"
            checked={x.enabled}
            onChange={(e) => change({ enabled: e.target.checked })}
          />
          Aktywna
        </label>
        <button
          className="primary"
          disabled={busy || (!valid && x.enabled)}
          onClick={async () => {
            B(true);
            if (await ctx.call("automation", x, "Zapisano regułę")) edit(null);
            B(false);
          }}
        >
          Zapisz regułę
        </button>
      </div>
      <div className="studio-layout">
        <div className="studio-side stack">
          <strong>Bloki akcji</strong>
          <small>Przeciągnij blok na ścieżkę lub dodaj go kliknięciem.</small>
          <div className="library">
            {actions.map((n) => (
              <button
                key={n}
                draggable
                onDragStart={(e) => e.dataTransfer.setData("action", n)}
                onClick={() => insert(n)}
              >
                <Plus />
                {n}
              </button>
            ))}
          </div>
        </div>
        <div
          className="studio-preview stack"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const name = e.dataTransfer.getData("action");
            if (actions.includes(name)) insert(name);
          }}
        >
          <div className="preview-sheet wide stack">
            <b>Gdy wystąpi zdarzenie</b>
            <select
              aria-label="Wyzwalacz"
              value={x.trigger}
              onChange={(e) => change({ trigger: e.target.value })}
            >
              {triggers.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
            <Picker
              items={ctx.all("form").filter((f) => f.published)}
              none="Dowolny"
              label="Zgłoszenie z formularza"
              value={x.form}
              set={(form) => change({ form, when: null })}
            />
            <strong>Jeżeli</strong>
            <Condition
              fields={fields}
              value={x.when}
              set={(when) => change({ when })}
            />
          </div>
          {x.actions.map((a, i) => (
            <div
              className="stack"
              key={i}
              draggable
              onDragStart={(e) => e.dataTransfer.setData("block", String(i))}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.stopPropagation();
                const name = e.dataTransfer.getData("action");
                if (actions.includes(name)) insert(name, i);
                else if (e.dataTransfer.getData("block"))
                  move(+e.dataTransfer.getData("block"), i);
              }}
            >
              <ArrowDown style={{ alignSelf: "center" }} />
              <div className="preview-sheet wide stack">
                <div className="row wrap">
                  <GripVertical />
                  <b className="spacer">
                    {i + 1}. {a.name}
                  </b>
                  <button
                    title="Wyżej"
                    disabled={!i}
                    onClick={() => move(i, i - 1)}
                  >
                    <ArrowUp />
                  </button>
                  <button
                    title="Niżej"
                    disabled={i === x.actions.length - 1}
                    onClick={() => move(i, i + 1)}
                  >
                    <ArrowDown />
                  </button>
                  <button
                    title="Usuń akcję"
                    onClick={() =>
                      change({ actions: x.actions.filter((_, k) => k !== i) })
                    }
                  >
                    <X />
                  </button>
                </div>
                <Action
                  ctx={ctx}
                  action={a}
                  set={(v) =>
                    change({
                      actions: x.actions.map((z, k) => (k === i ? v : z)),
                    })
                  }
                />
              </div>
            </div>
          ))}
          {!x.actions.length && (
            <div className="hint">Przeciągnij tutaj pierwszą akcję</div>
          )}
        </div>
        <div className="studio-side stack">
          <strong>Test warunków</strong>
          <p>
            Wybierz przykładowy rekord. Test sprawdzi warunki bez zapisywania
            lub wysyłania danych.
          </p>
          <Picker
            label="Dane testowe"
            items={targets}
            value={target}
            set={(v) => {
              T(v);
              R(null);
            }}
          />
          <button className="outline" disabled={!target || busy} onClick={test}>
            <Play />
            Testuj regułę
          </button>
          {result && (
            <div role="status">
              {result.length ? "Plan wykonania" : "Warunek niespełniony"}
              <ol>
                {result.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ol>
            </div>
          )}
          <small>
            Akcje wykonują się kolejno. Zmiany wprowadzone przez regułę nie
            wyzwalają kolejnego przebiegu.
          </small>
        </div>
      </div>
    </div>
  );
}
