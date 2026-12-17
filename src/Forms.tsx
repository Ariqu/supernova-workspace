import { useState as S, useEffect as E, useRef as R } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Copy,
  FileText,
  GripVertical,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  History,
  Smartphone,
  Monitor,
  ArrowLeft,
  Save,
  Layers,
  Send,
} from "lucide-react";
import {
  kinds,
  operators,
  structural,
  refs,
  choices,
  layout,
  normalize,
  strVal,
  classic,
  changes,
} from "../schema.mjs";
import { services, levels, ticketStates, roles } from "../seed.mjs";
import { sla } from "../sla.mjs";
import { ProcessInfo } from "./Operations";
import "./studio.css";
export const newId = () => "f" + crypto.randomUUID().slice(0, 12);
export const when = (n) =>
  new Date(n).toLocaleString("pl", { dateStyle: "medium", timeStyle: "short" });
export const nameOf = (x) =>
  x?.name || (x?.key ? x.key + " · " : "") + (x?.title || "");
export function Picker({
  items,
  value,
  set,
  label,
  none = "Wybierz…",
  required = false,
  disabled = false,
}: any) {
  return (
    <label>
      {label}
      <select
        disabled={disabled}
        required={required}
        value={value || ""}
        onChange={(e) => set(e.target.value)}
      >
        <option value="">{none}</option>
        {items.map((x) => (
          <option key={x.id} value={x.id}>
            {nameOf(x)}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Condition({ value, set, fields, depth = 0 }) {
  const c = value;
  const op = () => ({ field: fields[0]?.id, op: "eq", value: "" });
  if (!fields.length && !c) return null;
  if (!c)
    return (
      <button type="button" className="subtle" onClick={() => set(op())}>
        <Plus />
        Dodaj warunek
      </button>
    );
  const edit = (k, v) => set({ ...c, [k]: v });
  const field = fields.find((f) => f.id === c.field);
  const list = field ? choices(field) : [];
  return (
    <div className="rule-box">
      <div className="row">
        <select
          aria-label="Logika"
          value={c.mode || "simple"}
          onChange={(e) =>
            set(
              e.target.value === "simple"
                ? op()
                : { mode: e.target.value, rules: [c.mode ? c.rules[0] : c] },
            )
          }
        >
          <option value="simple">Warunek</option>
          {depth < 4 && (
            <>
              <option value="all">Wszystkie · AND</option>
              <option value="any">Dowolny · OR</option>
              <option value="not">Negacja · NOT</option>
            </>
          )}
        </select>
        <button type="button" title="Usuń warunek" onClick={() => set(null)}>
          <X />
        </button>
      </div>
      {c.mode ? (
        <>
          {c.rules.map((r, i) => (
            <Condition
              key={i}
              fields={fields}
              depth={depth + 1}
              value={r}
              set={(v) => {
                const rules = c.rules
                  .map((item, k) => (k === i ? v : item))
                  .filter(Boolean);
                set(rules.length ? { ...c, rules } : null);
              }}
            />
          ))}
          {c.mode !== "not" && (
            <button
              type="button"
              onClick={() => edit("rules", [...c.rules, op()])}
            >
              <Plus />
              Warunek
            </button>
          )}
        </>
      ) : (
        <>
          <select
            aria-label="Pole warunku"
            value={c.field}
            onChange={(e) => edit("field", e.target.value)}
          >
            {!field && <option value="">Brak pola</option>}
            {fields.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Operator"
            value={c.op}
            onChange={(e) => edit("op", e.target.value)}
          >
            {Object.entries(operators).map(([v, n]) => (
              <option value={v} key={v}>
                {String(n)}
              </option>
            ))}
          </select>
          {!["empty", "filled"].includes(c.op) &&
            (list.length && c.op === "eq" ? (
              <select
                aria-label="Wartość warunku"
                value={c.value}
                onChange={(e) => edit("value", e.target.value)}
              >
                <option value="">Wybierz…</option>
                {list.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            ) : (
              <input
                aria-label="Wartość warunku"
                placeholder={
                  c.op === "in" ? "Wartości po przecinku" : "Porównaj z…"
                }
                value={c.value}
                onChange={(e) => edit("value", e.target.value)}
              />
            ))}
        </>
      )}
    </div>
  );
}
function Rich({ v, set }) {
  const ref = R<HTMLTextAreaElement>(null);
  return (
    <>
      <div className="row">
        {["**", "_"].map((mark) => (
          <button
            type="button"
            key={mark}
            onClick={() => {
              const e = ref.current,
                a = e.selectionStart,
                b = e.selectionEnd;
              set(v.slice(0, a) + mark + v.slice(a, b) + mark + v.slice(b));
              e.focus();
            }}
          >
            {mark === "**" ? <b>Pogrub</b> : <i>Kursywa</i>}
          </button>
        ))}
      </div>
      <textarea ref={ref} value={v} onChange={(e) => set(e.target.value)} />
      <RichView text={v} />
    </>
  );
}
function RichView({ text }) {
  return (
    <div>
      {text
        .split(/(\*\*.*?\*\*|_.*?_)/g)
        .map((part, i) =>
          part.startsWith("**") ? (
            <b key={i}>{part.slice(2, -2)}</b>
          ) : part.startsWith("_") ? (
            <i key={i}>{part.slice(1, -1)}</i>
          ) : (
            part
          ),
        )}
    </div>
  );
}
function FileInput({ ctx, f, v, set, files, remember, locked, preview }) {
  const [busy, B] = S(false);
  const add = async (e) => {
    const batch = Array.from<File>(e.target.files);
    e.target.value = "";
    if (batch.length + v.length > 5 || batch.some((z) => z.size > 3145728)) {
      ctx.err("Maksymalnie 5 plików po 3 MB.");
      return;
    }
    B(true);
    try {
      const ids = [...v];
      for (const file of batch) {
        const data = await new Promise<string>((ok, no) => {
          const reader = new FileReader();
          reader.onload = () => ok(String(reader.result).split(",")[1]);
          reader.onerror = no;
          reader.readAsDataURL(file);
        });
        const uploaded = await ctx.upload(file.name, data);
        if (!uploaded) break;
        remember(uploaded);
        ids.push(uploaded.id);
      }
      set(ids);
    } catch {
      ctx.err("Nie udało się odczytać pliku.");
    } finally {
      B(false);
    }
  };
  return (
    <div>
      {v.map((id) => (
        <div key={id} className="row">
          <a href={"/api/file/" + id} download>
            {files.find((x) => x.id === id)?.name || "Plik"}
          </a>
          {!locked && (
            <button
              type="button"
              onClick={() => set(v.filter((i) => i !== id))}
            >
              <X />
            </button>
          )}
        </div>
      ))}
      {!locked && (
        <>
          <input
            aria-label={f.label}
            type="file"
            multiple
            accept=".png,.jpeg,.jpg,.webp,.pdf,.txt,.csv,.docx,.xlsx,.zip"
            disabled={busy || preview}
            onChange={add}
          />
          <small>{busy ? "Przesyłanie…" : "Do 5 plików, każdy do 3 MB"}</small>
        </>
      )}
    </div>
  );
}
function Field({ ctx, f, value, set, files, remember, locked, preview }) {
  const t = f.type,
    v = value ?? "",
    arr = Array.isArray(v) ? v : [],
    options = choices(f);
  const props: any = {
    "aria-label": f.label,
    placeholder: f.hint,
    required: f.required,
    value: v,
    onChange: (e) => set(e.target.value),
  };
  if (t === "file")
    return (
      <FileInput
        {...{ ctx, f, v: arr, set, files, remember, locked, preview }}
      />
    );
  if (t === "textarea") return <textarea {...props} />;
  if (t === "rich") return <Rich v={v} set={set} />;
  if (t === "range")
    return (
      <div className="pair">
        {[0, 1].map((i) => (
          <input
            key={i}
            type="date"
            aria-label={f.label + (i ? " do" : " od")}
            value={arr[i] || ""}
            onChange={(e) =>
              set([0, 1].map((j) => (i === j ? e.target.value : arr[j] || "")))
            }
          />
        ))}
      </div>
    );
  if (t === "table" || t === "repeat")
    return (
      <div>
        {arr.map((row, i) => (
          <div className="repeater" key={i}>
            {(t === "table" ? options : [f.label]).map((col, j) => (
              <input
                key={j}
                aria-label={col + " " + (i + 1)}
                placeholder={col}
                value={t === "table" ? row[j] : row}
                onChange={(e) =>
                  set(
                    arr.map((old, k) =>
                      k !== i
                        ? old
                        : t === "table"
                          ? old.map((z, h) => (h === j ? e.target.value : z))
                          : e.target.value,
                    ),
                  )
                }
              />
            ))}
            <button
              type="button"
              title="Usuń wiersz"
              onClick={() => set(arr.filter((_, k) => k !== i))}
            >
              <X />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            set([...arr, t === "table" ? options.map(() => "") : ""])
          }
        >
          <Plus />
          Dodaj wiersz
        </button>
      </div>
    );
  if (Object.hasOwn(refs, t))
    return (
      <select {...props}>
        <option value="">Wybierz…</option>
        {refs[t].flatMap(ctx.all).map((x) => (
          <option key={x.id} value={x.id}>
            {nameOf(x)}
          </option>
        ))}
      </select>
    );
  if (["select", "priority", "status"].includes(t))
    return (
      <select {...props}>
        <option value="">Wybierz…</option>
        {options.map((z) => (
          <option key={z}>{z}</option>
        ))}
      </select>
    );
  if (["toggle", "checkbox"].includes(t))
    return (
      <input
        type="checkbox"
        role={t === "toggle" ? "switch" : undefined}
        aria-label={f.label}
        checked={!!v}
        onChange={(e) => set(e.target.checked)}
      />
    );
  if (["multi", "radio"].includes(t))
    return (
      <div className="row wrap">
        {options.map((z) => (
          <label key={z} className="row">
            <input
              type={t === "radio" ? "radio" : "checkbox"}
              name={f.id}
              checked={t === "radio" ? v === z : arr.includes(z)}
              onChange={() =>
                set(
                  t === "radio"
                    ? z
                    : arr.includes(z)
                      ? arr.filter((i) => i !== z)
                      : [...arr, z],
                )
              }
            />
            {z}
          </label>
        ))}
      </div>
    );
  if (t === "rating")
    return (
      <div className="pills">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            aria-pressed={v === n}
            onClick={() => set(n)}
          >
            {n}
          </button>
        ))}
      </div>
    );
  if (t === "slider")
    return (
      <div className="row">
        <input {...props} type="range" min={f.min ?? 0} max={f.max ?? 100} />
        {v === "" ? "—" : v}
      </div>
    );
  return (
    <input
      {...props}
      type={t === "location" ? "text" : t}
      step={t === "number" ? "any" : undefined}
      min={t === "number" ? f.min : undefined}
      max={t === "number" ? f.max : undefined}
      maxLength={f.max || 8000}
    />
  );
}
export function FormRenderer({
  ctx,
  def,
  values,
  set,
  files = [],
  remember = () => {},
  original = null,
  preview = false,
}: any) {
  const [part, P] = S(0),
    [hidden, H] = S({});
  const visible = layout(def, values),
    pages = visible.filter((f) => ["page", "tab"].includes(f.type));
  const idx = Math.min(part, pages.length);
  let at = 0,
    fold = "";
  return (
    <div className="form-grid" style={{ "--form-accent": def.accent } as any}>
      {!!pages.length && (
        <div className="pills">
          {["Początek", ...pages.map((p) => p.label)].map((s, i) => (
            <button
              type="button"
              key={i}
              aria-pressed={idx === i}
              onClick={() => P(i)}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {visible.map((f) => {
        if (["tab", "page"].includes(f.type)) at++;
        if (at !== idx) return null;
        if (
          [
            "section",
            "group",
            "columns",
            "container",
            "page",
            "tab",
            "accordion",
          ].includes(f.type)
        )
          fold = f.type === "accordion" ? f.id : "";
        if (fold && hidden[fold] && f.id !== fold) return null;
        if (structural.includes(f.type))
          return (
            <div key={f.id} className={"decor " + f.type}>
              {f.type === "divider" ? (
                <hr />
              ) : f.type === "image" ? (
                /^https:\/\//i.test(f.image) && (
                  <img
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    src={f.image}
                    alt={f.label}
                  />
                )
              ) : f.type === "accordion" ? (
                <button
                  type="button"
                  aria-expanded={!hidden[f.id]}
                  onClick={() => H({ ...hidden, [f.id]: !hidden[f.id] })}
                >
                  <ChevronRight />
                  {f.label}
                </button>
              ) : (
                <b>{f.label}</b>
              )}
              {f.help && <p>{f.help}</p>}
            </div>
          );
        return (
          <div
            role="group"
            aria-label={f.label}
            key={f.id}
            className={
              "field " +
              (f.half ? "half " : "") +
              (original &&
              JSON.stringify(original[f.id]) !== JSON.stringify(values[f.id])
                ? "changed"
                : "")
            }
          >
            <span>
              {f.label}
              {f.required && <b aria-label="wymagane"> *</b>}
            </span>
            {f.help && <small>{f.help}</small>}
            <Field
              ctx={ctx}
              f={f}
              value={values[f.id]}
              set={(v) => set(f.id, v)}
              files={files}
              remember={remember}
              locked={!!original}
              preview={preview}
            />
          </div>
        );
      })}
      {!!pages.length && (
        <div className="row">
          <button type="button" disabled={!idx} onClick={() => P(idx - 1)}>
            Wstecz
          </button>
          <button
            type="button"
            disabled={idx === pages.length}
            onClick={() => P(idx + 1)}
          >
            Dalej
          </button>
        </div>
      )}
    </div>
  );
}
export function Portal({ ctx }) {
  const [q, Q] = S(""),
    [category, C] = S("");
  const list = [
    ...ctx
      .all("form")
      .filter((f) => !f.archived && f.published)
      .map((f) => ({
        ...f,
        cat: f.published.definition.category,
        desc: f.published.definition.description,
      })),
    ...services.map((title, i) => ({
      title,
      cat:
        i === 0 ? "Incydenty" : i >= 3 && i <= 5 ? "Pracownicy" : "Usługi IT",
      id: "builtin" + i,
      desc: [
        "Przerwa w działaniu lub błąd usługi",
        "Poproś o uprawnienia do systemu",
        "Zaktualizuj bieżące uprawnienia",
        "Przygotuj stanowisko i konto",
        "Zaktualizuj rolę i obowiązki",
        "Rozlicz sprzęt i dostęp",
        "Zamów urządzenie",
        "Zleć wymianę urządzenia",
        "Poproś o oprogramowanie",
        "Uzyskaj pomoc od zespołu IT",
      ][i],
    })),
  ];
  const shown = list.filter(
    (x) =>
      (!category || x.cat === category) &&
      (x.title + " " + x.desc).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div className="hub stack portal">
      <div className="row wrap">
        <div className="find">
          <Search />
          <input
            placeholder="W czym możemy pomóc?"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </div>
        <select
          aria-label="Kategoria usługi"
          value={category}
          onChange={(e) => C(e.target.value)}
        >
          <option value="">Wszystkie kategorie</option>
          {[...new Set(list.map((x) => x.cat))].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <div className="spacer" />
        <button onClick={() => ctx.go("Moje zgłoszenia")}>
          Moje zgłoszenia
          <ChevronRight />
        </button>
      </div>
      <div className="catalog-grid">
        {shown.map((x) => (
          <button
            key={x.id}
            onKeyDown={(e) => {
              if (e.key === " " && x.published) {
                e.preventDefault();
                ctx.open("peek", x);
              }
            }}
            onClick={() =>
              x.published
                ? ctx.open("fill", x)
                : ctx.open("ticket", { tag: x.title })
            }
          >
            <small>
              {x.cat}
              {x.published && " · v" + x.published.number}
            </small>
            <b>{x.title}</b>
            <span>{x.desc}</span>
            <ChevronRight />
          </button>
        ))}
      </div>
      {!shown.length && <p>Brak pasujących usług.</p>}
    </div>
  );
}
export function Fill({ ctx, form }) {
  const { definition: def, number } = form.published,
    key = "draft." + ctx.me.id + "." + form.id + "." + number;
  const [draft, D] = S(() => {
      try {
        return (
          JSON.parse(localStorage.getItem(key)) || { values: {}, files: [] }
        );
      } catch {
        return { values: {}, files: [] };
      }
    }),
    [error, F] = S(""),
    [saving, B] = S(false);
  E(() => {
    try {
      localStorage.setItem(key, JSON.stringify(draft));
    } catch {
      F("Brak miejsca na szkic lokalny.");
    }
  }, [draft]);
  async function send() {
    try {
      const values = normalize(def, draft.values);
      B(true);
      const ok = await ctx.call(
        "submit",
        { id: form.id, number, values },
        "Utworzono zgłoszenie",
      );
      if (ok) {
        localStorage.removeItem(key);
        ctx.go("Moje zgłoszenia");
        ctx.open("ticket", { id: ok.saved });
      }
    } catch (e) {
      F(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <div className="stack">
      <small>
        {def.category} · v{number}
      </small>
      <p>{def.description}</p>
      <FormRenderer
        ctx={ctx}
        def={def}
        values={draft.values}
        set={(id, v) => {
          F("");
          D((d) => ({ ...d, values: { ...d.values, [id]: v } }));
        }}
        files={draft.files}
        remember={(file) => D((d) => ({ ...d, files: [...d.files, file] }))}
      />
      {error && (
        <p role="alert" className="urgent">
          {error}
        </p>
      )}
      <small>
        Po wysłaniu odpowiedzi będą tylko do odczytu. Szkic pozostaje na tym
        urządzeniu.
      </small>
      <div className="row">
        <button onClick={() => D({ values: {}, files: [] })}>
          Wyczyść szkic
        </button>
        <div className="spacer" />
        <button
          disabled={saving || !!ctx.transfer}
          className="primary"
          onClick={send}
        >
          <Send />
          Wyślij zgłoszenie
        </button>
      </div>
    </div>
  );
}

const createField = (type = "text") => ({
  id: newId(),
  type,
  label: kinds[type],
  options: type === "table" ? ["Nazwa", "Liczba"] : ["Opcja 1", "Opcja 2"],
});
export function Builder({ ctx }) {
  const forms = ctx.all("form"),
    [base, B] = S<any>(null),
    [def, D] = S<any>(null),
    [selected, A] = S(""),
    [mobile, M] = S(false),
    [values, V] = S({}),
    [q, Q] = S(""),
    [history, H] = S([]),
    [test, T] = S(""),
    [busy, P] = S(false);
  const key = "designer." + ctx.me.id;
  const backup = () => {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  };
  E(() => {
    if (def)
      try {
        localStorage.setItem(key, JSON.stringify({ base, def }));
      } catch {}
  }, [def, base]);
  const open = (x: any = null, d: any = null) => {
    B(x);
    D(
      d ||
        x?.draft || {
          title: "",
          description: "",
          category: "Ogólne",
          steps: [],
          fields: [
            { ...createField(), label: "Temat", required: true },
            { ...createField("textarea"), label: "Opis" },
          ],
        },
    );
    A("");
    V({});
    T("");
    H([]);
  };
  if (!ctx.admin) return null;
  if (!def)
    return (
      <div className="hub stack">
        <div className="row wrap">
          <p>
            Zapisz szkic, przetestuj warunki i opublikuj formularz w portalu.
          </p>
          <div className="spacer" />
          {backup()?.def && (
            <button onClick={() => open(backup().base, backup().def)}>
              Wznów szkic
            </button>
          )}
          <button className="primary" onClick={() => open()}>
            <Plus />
            Nowy formularz
          </button>
        </div>
        <div className="records">
          {!forms.length && (
            <div className="empty">Nie masz jeszcze własnych formularzy.</div>
          )}
          {forms.map((f) => (
            <div key={f.id} className="workline">
              <FileText />
              <button className="work-desc" onClick={() => open(f)}>
                <span>
                  <b>{f.draft.title}</b>
                  <small>
                    {!f.published
                      ? "Szkic"
                      : f.archived
                        ? "Wycofany"
                        : "W portalu · v" + f.published.number}{" "}
                    · {f.draft.fields.length} elementów
                  </small>
                </span>
              </button>
              {f.published && (
                <button
                  onClick={() =>
                    ctx.call(
                      "archiveForm",
                      { id: f.id, version: f.version },
                      "Zaktualizowano portal",
                    )
                  }
                >
                  {f.archived ? "Przywróć" : "Wycofaj"}
                </button>
              )}
              <button
                title="Utwórz kopię"
                onClick={() =>
                  open(null, { ...f.draft, title: f.draft.title + " · kopia" })
                }
              >
                <Copy />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  const f = def.fields.find((x) => x.id === selected),
    i = def.fields.indexOf(f);
  const update = (data) => {
    H((h) => [...h.slice(-29), def]);
    D({ ...def, ...data });
    T("");
  };
  const change = (k, v) =>
    update({ fields: def.fields.map((z) => (z === f ? { ...z, [k]: v } : z)) });
  const move = (from, to) => {
    if (to < 0 || to >= def.fields.length) return;
    const fields = [...def.fields];
    fields.splice(to, 0, fields.splice(from, 1)[0]);
    update({ fields });
  };
  const add = (type, index = def.fields.length, dup = false) => {
    const item = dup ? { ...f, id: newId() } : createField(type),
      fields = def.fields.slice();
    fields.splice(index, 0, item);
    update({ fields });
    A(item.id);
  };
  const save = async (publish) => {
    P(true);
    const ok = await ctx.call(
      publish ? "publishForm" : "saveForm",
      { id: base?.id, version: base?.version, definition: def },
      publish ? "Opublikowano formularz" : "Zapisano szkic",
    );
    if (ok) {
      D(null);
      localStorage.removeItem(key);
    }
    P(false);
  };
  const earlier = def.fields
    .slice(0, i)
    .filter((x) => !structural.includes(x.type));
  return (
    <div className="studio stack">
      <div className="row wrap studio-title">
        <button title="Wróć do formularzy" onClick={() => D(null)}>
          <ArrowLeft />
        </button>
        <input
          aria-label="Nazwa formularza"
          placeholder="Nazwa formularza"
          value={def.title}
          onChange={(e) => update({ title: e.target.value })}
        />
        <button
          disabled={!history.length}
          onClick={() => {
            D(history.at(-1));
            H(history.slice(0, -1));
          }}
        >
          Cofnij
        </button>
        <button onClick={() => A("")}>
          <Layers />
          Ustawienia formularza
        </button>
        <button disabled={busy} onClick={() => save(false)}>
          <Save />
          Zapisz szkic
        </button>
        <button disabled={busy} className="primary" onClick={() => save(true)}>
          <Upload />
          Opublikuj v{(base?.published?.number || 0) + 1}
        </button>
      </div>
      <div className="studio-layout">
        <div className="studio-side stack">
          <strong>Struktura</strong>
          <div className="field-tree">
            {def.fields.map((x, j) => (
              <button
                key={x.id}
                aria-pressed={x === f}
                draggable
                onDragStart={(e) => e.dataTransfer.setData("index", "" + j)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const type = e.dataTransfer.getData("component");
                  if (Object.hasOwn(kinds, type)) add(type, j);
                  else if (e.dataTransfer.getData("index"))
                    move(+e.dataTransfer.getData("index"), j);
                }}
                onClick={() => A(x.id)}
              >
                <GripVertical />
                {x.label || kinds[x.type]}
              </button>
            ))}
          </div>
          <strong>Komponenty</strong>
          <input
            placeholder="Szukaj pól…"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          <div className="library">
            {Object.entries(kinds)
              .filter(([k, label]) =>
                (label + " " + k).toLowerCase().includes(q.toLowerCase()),
              )
              .map(([type, label]) => (
                <button
                  key={type}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("component", type)}
                  onClick={() => add(type)}
                >
                  <Plus />
                  {String(label)}
                </button>
              ))}
          </div>
        </div>
        <div
          className="studio-preview"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const t = e.dataTransfer.getData("component");
            if (Object.hasOwn(kinds, t)) add(t);
          }}
        >
          <div className="row wrap">
            <button onClick={() => M(!mobile)}>
              {mobile ? <Monitor /> : <Smartphone />}
              {mobile ? "Desktop" : "Telefon"}
            </button>
            <div className="spacer" />
            <button
              onClick={() => {
                try {
                  normalize(def, values);
                  T("Pola i warunki poprawne");
                } catch (e) {
                  T(e.message);
                }
              }}
            >
              Testuj dane
            </button>
          </div>
          {test && <p role="status">{test}</p>}
          <div className={"preview-sheet " + (mobile ? "narrow" : "")}>
            <small>{def.category} · Podgląd na żywo</small>
            <h2>{def.title || "Nowy formularz"}</h2>
            <p>{def.description}</p>
            <FormRenderer
              ctx={ctx}
              def={def}
              values={values}
              set={(id, v) => {
                V({ ...values, [id]: v });
                T("");
              }}
              preview
            />
          </div>
        </div>
        <div className="studio-side stack">
          {f ? (
            <>
              <strong>{kinds[f.type]}</strong>
              <div className="row">
                <button
                  title="W górę"
                  disabled={!i}
                  onClick={() => move(i, i - 1)}
                >
                  <ArrowUp />
                </button>
                <button
                  title="W dół"
                  disabled={i === def.fields.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  <ArrowDown />
                </button>
                <button title="Powiel" onClick={() => add(f.type, i + 1, true)}>
                  <Copy />
                </button>
                <button
                  title="Usuń pole"
                  onClick={() => {
                    update({ fields: def.fields.filter((x) => x !== f) });
                    A("");
                  }}
                >
                  <Trash2 />
                </button>
              </div>
              <label>
                Nazwa pola
                <input
                  value={f.label}
                  onChange={(e) => change("label", e.target.value)}
                />
              </label>
              <label>
                Opis pola
                <textarea
                  value={f.help || ""}
                  onChange={(e) => change("help", e.target.value)}
                />
              </label>
              {f.type === "image" && (
                <label>
                  Obraz HTTPS
                  <input
                    value={f.image || ""}
                    onChange={(e) => change("image", e.target.value)}
                  />
                </label>
              )}
              {["radio", "select", "multi", "table"].includes(f.type) && (
                <label>
                  Opcje lub kolumny, po jednej w wierszu
                  <textarea
                    value={f.options.join("\n")}
                    onChange={(e) =>
                      change("options", e.target.value.split("\n"))
                    }
                  />
                </label>
              )}
              {!structural.includes(f.type) && (
                <>
                  <label>
                    Podpowiedź
                    <input
                      value={f.hint || ""}
                      onChange={(e) => change("hint", e.target.value)}
                    />
                  </label>
                  <label className="row">
                    <input
                      type="checkbox"
                      checked={!!f.required}
                      onChange={(e) => change("required", e.target.checked)}
                    />
                    Wymagane
                  </label>
                  <label className="row">
                    <input
                      type="checkbox"
                      checked={!!f.half}
                      onChange={(e) => change("half", e.target.checked)}
                    />
                    Połowa szerokości
                  </label>
                  <small>Zakres liczby, długości lub liczby pozycji</small>
                  <div className="pair">
                    {["min", "max"].map((k) => (
                      <label key={k}>
                        {k}
                        <input
                          type="number"
                          value={f[k] ?? ""}
                          onChange={(e) =>
                            change(
                              k,
                              e.target.value === "" ? null : +e.target.value,
                            )
                          }
                        />
                      </label>
                    ))}
                  </div>
                </>
              )}
              {!!(earlier.length || f.show || f.require) && (
                <>
                  <b>Widoczne jeżeli</b>
                  <Condition
                    value={f.show}
                    set={(v) => change("show", v)}
                    fields={earlier}
                  />
                  {!structural.includes(f.type) && (
                    <>
                      <b>Wymagane jeżeli</b>
                      <Condition
                        value={f.require}
                        set={(v) => change("require", v)}
                        fields={earlier}
                      />
                    </>
                  )}
                </>
              )}
              <small>Klucz dla reguł · {f.id}</small>
            </>
          ) : (
            <>
              <strong>Właściwości formularza</strong>
              <label>
                Kategoria
                <input
                  value={def.category}
                  onChange={(e) => update({ category: e.target.value })}
                />
              </label>
              <label>
                Opis w portalu
                <textarea
                  value={def.description}
                  onChange={(e) => update({ description: e.target.value })}
                />
              </label>
              <label>
                Akcent
                <input
                  type="color"
                  value={def.accent || "#007aff"}
                  onChange={(e) => update({ accent: e.target.value })}
                />
              </label>
              <Picker
                items={ctx.all("department")}
                value={def.department}
                set={(v) => update({ department: v })}
                none="Cała organizacja"
                label="Widoczność w portalu"
              />
              <Picker
                items={ctx.all("department")}
                value={def.route}
                set={(v) => update({ route: v })}
                none="Jak widoczność"
                label="Dział realizujący"
              />
              <label>
                Priorytet
                <select
                  value={def.priority ?? 1}
                  onChange={(e) => update({ priority: +e.target.value })}
                >
                  {levels.map((x, i) => (
                    <option key={i} value={i}>
                      {x}
                    </option>
                  ))}
                </select>
              </label>
              <label className="row">
                <input
                  type="checkbox"
                  checked={!!def.approval || def.steps.some(Boolean)}
                  disabled={def.steps.some(Boolean)}
                  onChange={(e) => update({ approval: e.target.checked })}
                />
                Wymagaj akceptacji
              </label>
              <label className="row">
                <input
                  type="checkbox"
                  checked={def.comments !== false}
                  onChange={(e) => update({ comments: e.target.checked })}
                />
                Komentarze autora
              </label>
              <label>
                Kroki procesu po akceptacji
                <textarea
                  placeholder="Jeden krok na wiersz"
                  value={def.steps.join("\n")}
                  onChange={(e) =>
                    update({ steps: e.target.value.split("\n") })
                  }
                />
              </label>
              {base?.versions?.map((v) => (
                <button key={v.number} onClick={() => update(v.definition)}>
                  <History />
                  Wczytaj v{v.number} · {when(v.at)}
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
function Answer({ ctx, field, v, files }) {
  if (field.type === "file")
    return (
      <>
        {(v || []).map((id) => {
          const file = files.find((f) => f.id === id);
          return file ? (
            <div className="row" key={id}>
              <button
                disabled={!!ctx.transfer}
                onClick={() => ctx.download(file)}
              >
                Pobierz · {file.name}
              </button>
              {/\.(jpe?g|png|webp)$/i.test(file.name) && (
                <details>
                  <summary>Podgląd</summary>
                  <img
                    loading="lazy"
                    alt={file.name}
                    style={{ maxWidth: "100%" }}
                    src={"/api/file/" + id}
                  />
                </details>
              )}
            </div>
          ) : null;
        })}
      </>
    );
  if (field.type === "table" && v)
    return (
      <table>
        <thead>
          <tr>
            {field.options.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {v.map((row, i) => (
            <tr key={i}>
              {row.map((a, j) => (
                <td key={j}>{a}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  if (field.type === "rich" && v) return <RichView text={v} />;
  return (
    <span>
      {Object.hasOwn(refs, field.type)
        ? nameOf(ctx.get(v)) || "—"
        : strVal(v) || "—"}
    </span>
  );
}
function Receipt({ ctx, sub, values }) {
  return (
    <dl className="receipt">
      {layout(sub.definition, values).map((f) =>
        structural.includes(f.type) ? (
          <div key={f.id}>
            <strong>{f.label}</strong>
          </div>
        ) : (
          <div key={f.id}>
            <dt>{f.label}</dt>
            <dd>
              <Answer ctx={ctx} field={f} v={values[f.id]} files={sub.files} />
            </dd>
          </div>
        ),
      )}
    </dl>
  );
}
function Fix({ ctx, x, sub, close }) {
  const [values, V] = S(sub.values),
    [reason, R] = S(""),
    [diff, D] = S(null),
    [error, F] = S(""),
    [busy, B] = S(false),
    [version] = S(x.version || 0);
  const review = () => {
    try {
      const fields = normalize(sub.definition, values),
        d = changes(sub.definition, sub.values, fields);
      if (!d.length) throw Error("Brak zmian.");
      D({ fields, d });
      F("");
    } catch (e) {
      F(e.message);
    }
  };
  return (
    <div className="stack correction">
      <b>Tryb korekty administratora</b>
      {version !== (x.version || 0) ? (
        <p>Treść zmieniła się. Zamknij korektę i zacznij ponownie.</p>
      ) : diff ? (
        <>
          <b>Podsumowanie zmian</b>
          {diff.d.map((c) => (
            <div key={c.field}>
              <small>{c.label}</small>
              {strVal(c.before) || "—"} → {strVal(c.after) || "—"}
            </div>
          ))}
          <p>{reason}</p>
          <button onClick={() => D(null)}>Wróć do korekty</button>
          <button
            className="primary"
            disabled={busy}
            onClick={async () => {
              B(true);
              if (
                await ctx.call(
                  "correct",
                  {
                    id: x.id,
                    version,
                    values: diff.fields,
                    reason,
                    correct: true,
                    confirm: true,
                  },
                  "Zapisano korektę",
                )
              )
                close();
              B(false);
            }}
          >
            Zapisz poprawki
          </button>
        </>
      ) : (
        <>
          <FormRenderer
            ctx={ctx}
            def={sub.definition}
            values={values}
            set={(id, v) => V({ ...values, [id]: v })}
            original={sub.values}
            files={sub.files}
          />
          <label>
            Powód korekty
            <textarea
              required
              maxLength={150}
              value={reason}
              onChange={(e) => R(e.target.value)}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button
            className="outline"
            disabled={!reason.trim()}
            onClick={review}
          >
            Podsumuj zmiany
          </button>
        </>
      )}
      <button onClick={close}>Anuluj</button>
    </div>
  );
}
export function TicketView({ ctx, x }) {
  const { me, get, all, agent, admin, users, open, call, M } = ctx;
  const [correct, C] = S(false),
    [comment, Y] = S(""),
    [note, N] = S(false),
    [edit, E] = S<any>(),
    [confirm, D] = S(false),
    [link, L] = S("");
  const sub = x.submission || classic(x),
    version = x.version || 0,
    base = { id: x.id, version };
  const triage = async (data) => {
    if (
      await call(
        "triage",
        {
          ...base,
          status: x.status,
          priority: x.priority,
          who: x.who,
          ...data,
        },
        "Zapisano zmiany",
      )
    )
      M(null);
  };
  const relations = ["task", "ticket", "form", "asset", "post", "project"]
    .flatMap<any>(all)
    .filter((z) => z.id !== x.id && z.org === me.org);
  return (
    <div className="stack ticket-post">
      <div className="row wrap">
        <span className="initials">{get(x.by)?.name?.[0]}</span>
        <div>
          <b>{get(x.by)?.name}</b>
          <small>{when(x.at)}</small>
        </div>
        <div className="spacer" />
        <span className="status-label">{ticketStates[x.status]}</span>
      </div>
      <div>
        <small>
          {x.tag} · v{sub.number} · {levels[x.priority]}
        </small>
        <h2>{x.title}</h2>
        <small>{sla(x)}</small>
        <p>
          Opiekun · {get(x.who)?.name || "Nieprzypisane"}{" "}
          {get(x.department)?.title}
        </p>
      </div>
      {admin && (
        <label className="row">
          <input
            type="checkbox"
            checked={correct}
            onChange={(e) => C(e.target.checked)}
          />
          Poprawić?
        </label>
      )}
      {correct ? (
        <Fix ctx={ctx} x={x} sub={sub} close={() => C(false)} />
      ) : (
        <>
          <Receipt ctx={ctx} sub={sub} values={sub.values} />
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  x.key +
                    " · " +
                    x.title +
                    "\n" +
                    document.querySelector(".ticket-post .receipt").textContent,
                );
                ctx.flash("Skopiowano wpis");
              } catch {
                ctx.err("Przeglądarka zablokowała schowek.");
              }
            }}
          >
            <Copy />
            Kopiuj wpis
          </button>
          {!!sub.corrections?.length && (
            <details>
              <summary>Historia korekt ({sub.corrections.length})</summary>
              <b>Oryginalny wpis</b>
              <Receipt ctx={ctx} sub={sub} values={sub.original} />
              {sub.corrections.map((c, i) => (
                <div className="comment" key={i}>
                  <b>{c.name}</b> · {when(c.at)}
                  <p>{c.reason}</p>
                  {c.changes.map((d) => (
                    <div key={d.field}>
                      {d.label} · {strVal(d.before) || "—"} →{" "}
                      {strVal(d.after) || "—"}
                    </div>
                  ))}
                </div>
              ))}
            </details>
          )}
          {admin && x.status === 2 && (
            <div className="row">
              <button className="primary" onClick={() => triage({ status: 1 })}>
                Akceptuj
              </button>
              <button onClick={() => triage({ status: 6 })}>Odrzuć</button>
            </div>
          )}
          {x.process && (
            <ProcessInfo
              ctx={ctx}
              x={{ ...x, answers: [] }}
              load={() => {}}
              dirty={!!edit}
            />
          )}
          {agent && (
            <details>
              <summary>Obsługa zgłoszenia</summary>
              <div className="stack">
                {edit ? (
                  <>
                    <label>
                      Status
                      <select
                        value={edit.status}
                        onChange={(e) =>
                          E({ ...edit, status: +e.target.value })
                        }
                      >
                        {ticketStates.map((n, i) => (
                          <option
                            key={i}
                            value={i}
                            disabled={
                              i !== x.status &&
                              ((x.status === 2 && !admin) ||
                                i === 6 ||
                                x.status === 6 ||
                                (x.process &&
                                  [4, 5].includes(i) &&
                                  x.checks.some((c) => !c.done)))
                            }
                          >
                            {n}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Priorytet
                      <select
                        value={edit.priority}
                        onChange={(e) =>
                          E({ ...edit, priority: +e.target.value })
                        }
                      >
                        {levels.map((n, i) => (
                          <option key={i} value={i}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Picker
                      items={users.filter(
                        (a) =>
                          !a.disabled &&
                          roles.slice(0, 3).includes(a.role) &&
                          (!x.department ||
                            a.role !== roles[2] ||
                            get(x.department)?.members.includes(a.id)),
                      )}
                      label="Opiekun"
                      value={edit.who}
                      none="Bez opiekuna"
                      set={(who) => E({ ...edit, who })}
                    />
                    {edit.checks?.map((t, i) => (
                      <label className="row" key={i}>
                        <input
                          type="checkbox"
                          checked={t.done}
                          onChange={() =>
                            E({
                              ...edit,
                              checks: edit.checks.map((z, j) =>
                                i === j ? { ...z, done: !z.done } : z,
                              ),
                            })
                          }
                        />
                        {t.text}
                      </label>
                    ))}
                    <div className="row">
                      <button onClick={() => E(null)}>Anuluj</button>
                      <button className="primary" onClick={() => triage(edit)}>
                        Zapisz obsługę
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    onClick={() =>
                      E({
                        status: x.status,
                        priority: x.priority,
                        version,
                        who: x.who,
                        checks: x.process ? undefined : x.checks,
                      })
                    }
                  >
                    Zmień status lub przydział
                  </button>
                )}
                {admin && (
                  <Picker
                    items={all("department")}
                    label="Przekaż do działu"
                    value={x.department}
                    none="Cały Service Desk"
                    set={(department) =>
                      call(
                        "routeTicket",
                        { ...base, department },
                        "Zmieniono kolejkę",
                      )
                    }
                  />
                )}
              </div>
            </details>
          )}
          <details>
            <summary>Powiązania · {x.links?.length || 0}</summary>
            {x.links?.map((id) => (
              <div className="row" key={id}>
                <button onClick={() => open(get(id).kind, get(id))}>
                  {nameOf(get(id))}
                </button>
                {agent && (
                  <button
                    onClick={() => call("relation", { ...base, link: id })}
                  >
                    <X />
                  </button>
                )}
              </div>
            ))}
            {agent && (
              <>
                <Picker
                  items={relations.filter((r) => !x.links?.includes(r.id))}
                  value={link}
                  set={L}
                  label="Dodaj powiązanie"
                />
                <button
                  disabled={!link}
                  onClick={() => {
                    call("relation", { ...base, link });
                    L("");
                  }}
                >
                  Połącz
                </button>
              </>
            )}
          </details>
          <details>
            <summary>Historia obsługi</summary>
            {(x.history || [])
              .slice()
              .reverse()
              .map((h, i) => (
                <div className="comment" key={i}>
                  <small>{when(h.at)}</small>
                  {h.name} · {ticketStates[h.status]} {h.detail}
                </div>
              ))}
          </details>
          <h3>Komentarze</h3>
          {[
            ...x.comments,
            ...(x.notes || []).map((z) => ({ ...z, internal: true })),
          ]
            .sort((a, b) => a.at - b.at)
            .map((z, i) => (
              <div key={i} className="comment">
                <small>
                  {z.name} · {when(z.at)} {z.internal && " · Wewnętrzna"}
                </small>
                {z.text}
              </div>
            ))}
          {(ctx.write || me.id === x.by) &&
            (agent || sub.definition.comments !== false) && (
              <details>
                <summary>Dodaj komentarz</summary>
                <textarea
                  value={comment}
                  aria-label="Komentarz"
                  onChange={(e) => Y(e.target.value)}
                />
                {agent && (
                  <label className="row">
                    <input
                      type="checkbox"
                      checked={note}
                      onChange={() => N(!note)}
                    />
                    Notatka wewnętrzna
                  </label>
                )}
                <button
                  className="primary"
                  disabled={!comment.trim()}
                  onClick={async () => {
                    if (
                      await call(
                        "comment",
                        { id: x.id, text: comment, internal: note },
                        "Dodano komentarz",
                      )
                    )
                      Y("");
                  }}
                >
                  Wyślij
                </button>
              </details>
            )}
          {(admin || x.by === me.id) &&
            (confirm ? (
              <div className="hint">
                <p>Usunąć wpis i wyłączyć dostęp do plików?</p>
                <button onClick={() => D(false)}>Anuluj</button>
                <button
                  className="danger-text"
                  onClick={async () => {
                    if (
                      await call(
                        "discardSubmission",
                        { ...base, confirm: true },
                        "Usunięto wpis",
                      )
                    )
                      M(null);
                  }}
                >
                  Potwierdź usunięcie
                </button>
              </div>
            ) : (
              <button className="danger-text" onClick={() => D(true)}>
                <Trash2 />
                Usuń wpis
              </button>
            ))}
        </>
      )}
    </div>
  );
}
