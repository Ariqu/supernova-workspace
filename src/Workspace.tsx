import { useState } from "react";
import {
  Building2,
  BriefcaseBusiness,
  Feather,
  ArrowRight,
  Check,
} from "lucide-react";
import { profiles, profileName } from "../spaces.mjs";
import "./workspace-setup.css";
const icons = [Building2, BriefcaseBusiness, Feather];
export function Workspace({ ctx, initial = false }) {
  const { company, call, me, admin } = ctx;
  const [type, T] = useState(initial ? "" : company.groupType || "company"),
    [title, N] = useState(initial ? "" : company.title),
    [saving, B] = useState(false);
  const placeholder =
    type === "private"
      ? "Moja przestrzeń"
      : type === "freelance"
        ? me.name
        : "np. Studio Atlas";
  return (
    <section className={initial ? "setup-screen" : "settings-card"}>
      <div className="setup-inner">
        {initial ? (
          <>
            <img src="/mark.svg" alt="Supernova" width="40" />
            <h1>Jak chcesz korzystać z Supernovy?</h1>
            <p>Wybierz układ na start. Później możesz go dostosować.</p>
          </>
        ) : (
          <>
            <small>Aktualna grupa</small>
            <h2>{company.title}</h2>
            <p>
              {profileName(company.groupType)} · {ctx.users.length} os. ·{" "}
              {me.role}
            </p>
          </>
        )}
        {admin && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (saving || !type) return;
              B(true);
              const ok = await call(
                "setupWorkspace",
                {
                  title: title.trim() || placeholder,
                  type,
                  version: company.version || 0,
                  previous: company.title,
                  initial,
                },
                initial ? "Przestrzeń gotowa" : "Zapisano grupę",
              );
              if (ok && initial) ctx.go("Pulpit");
              B(false);
            }}
          >
            {initial ? (
              <div
                className="setup-choices"
                role="group"
                aria-label="Rodzaj przestrzeni"
              >
                {Object.entries<any>(profiles).map(([id, item], i) => {
                  const Icon = icons[i];
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-label={item.name}
                      aria-pressed={type === id}
                      onClick={() => T(id)}
                    >
                      <Icon />
                      <strong>{item.name}</strong>
                      <span>{item.blurb}</span>
                      {type === id && <Check />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <label>
                Rodzaj przestrzeni
                <select value={type} onChange={(e) => T(e.target.value)}>
                  {company.groupType === "friends" && (
                    <option value="friends">Grupa znajomych</option>
                  )}
                  {Object.entries<any>(profiles).map(([id, item]) => (
                    <option key={id} value={id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div
              className="setup-fields"
              style={{ visibility: type ? "visible" : "hidden" }}
            >
              <label>
                Nazwa przestrzeni
                <input
                  name="company"
                  required={!initial || type === "company"}
                  value={title}
                  onChange={(e) => N(e.target.value)}
                  maxLength={80}
                  placeholder={placeholder}
                />
              </label>
              <button
                className="primary"
                disabled={
                  !type ||
                  saving ||
                  (!title.trim() && (!initial || type === "company"))
                }
              >
                {initial ? "Przejdź do pulpitu" : "Zapisz grupę"}
                <ArrowRight />
              </button>
            </div>
            {!initial && (
              <small>
                Zmiana dotyczy całej grupy. Zachowasz projekty, uprawnienia i
                układ pulpitu.
              </small>
            )}
          </form>
        )}
        {initial && (
          <button className="setup-back" onClick={() => call("logout")}>
            Wyloguj się
          </button>
        )}
      </div>
    </section>
  );
}
