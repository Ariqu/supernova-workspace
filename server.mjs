import { profiles } from "./spaces.mjs";
import { engine, endpoint } from "./rules.mjs";
import {
  studio,
  studioOps,
  isMember,
  nextKey,
  scope,
  redact,
  fileAccess,
} from "./studio.mjs";
const traffic = new Map();
import { operations, executeOperation, personalKinds } from "./operations.mjs";
import {
  templateFor,
  needsApproval,
  dateOK,
  validateDependencies,
} from "./workflow.mjs";
import { executeCommand } from "./commands.mjs";
import { measure } from "./sla.mjs";
import http from "node:http";
import { randomUUID as uid, scryptSync, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { seed, services, roles, day } from "./seed.mjs";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const port = Number(process.env.PORT || 4173),
  url = "http://127.0.0.1:" + port,
  file = process.env.ORBIT_FILE || "orbit-data.json";
const hash = (pass, salt = uid()) =>
  salt + ":" + scryptSync(pass, salt, 32).toString("hex");
const demo = () =>
  process.env.ORBIT_EMPTY === "1" ? [] : seed(hash("Lumo!2026"));
let rows, db;
if (process.env.MONGO_URL) {
  const { MongoClient } = await import("mongodb");
  db = (
    await new MongoClient(process.env.MONGO_URL, {
      serverSelectionTimeoutMS: 5000,
    }).connect()
  )
    .db()
    .collection("orbit");
  await db.createIndex({ id: 1 }, { unique: true });
  rows = await db.find({}, { projection: { _id: 0 } }).toArray();
  if (!rows.length) {
    rows = demo();
    if (rows.length) await db.insertMany(structuredClone(rows));
  }
} else
  rows = fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, "utf8"))
    : demo();
let backupTime = 0;
async function persist(next) {
  // On Windows a reader can briefly block replacement of the destination.
  // Never truncate the active database when this happens.
  const temp = file + ".new";
  try {
    if (
      !file.startsWith("check-") &&
      fs.existsSync(file) &&
      Date.now() - backupTime >= 3600000
    ) {
      const backup = file + ".bak";
      const last = await fs.promises.stat(backup).catch((e) => {
        if (e.code !== "ENOENT") throw e;
        return null;
      });
      if (!last || Date.now() - last.mtimeMs >= 3600000) {
        await fs.promises.copyFile(file, backup + ".new");
        await fs.promises.rename(backup + ".new", backup);
      }
      backupTime = Date.now();
    }
    await fs.promises.writeFile(temp, JSON.stringify(next), { mode: 0o600 });
    for (let i = 0; ; i++) {
      try {
        await fs.promises.rename(temp, file);
        return;
      } catch (e) {
        if (!["EPERM", "EBUSY", "EACCES"].includes(e.code) || i >= 7) throw e;
        await new Promise((resolve) => setTimeout(resolve, 15 * 2 ** i));
      }
    }
  } catch (e) {
    console.error("Zapis bazy:", e.code);
    throw Error(
      "Nie można zapisać bazy. Zamknij program blokujący plik i spróbuj ponownie.",
    );
  }
}
if (!db && !fs.existsSync(file)) await persist(rows);
let rev = uid(),
  sessions = new Map(),
  clients = new Set();
// Refresh lookup tables only after the new state has been persisted.
const byId = new Map(),
  byKind = new Map();
function indexRows() {
  byId.clear();
  byKind.clear();
  for (const x of rows) {
    byId.set(x.id, x);
    if (!byKind.has(x.kind)) byKind.set(x.kind, []);
    byKind.get(x.kind).push(x);
  }
}
indexRows();
const get = (id) => byId.get(id),
  all = (k) => byKind.get(k) || [];
const automationContext = () => ({
  all,
  get,
  uid,
  admin,
  agent,
  visible,
  validateDependencies,
});
async function put(...items) {
  return commit(engine(items, automationContext()));
}
async function commit(items) {
  const ids = new Set(items.map((x) => x.id));
  const previous = rows.filter((x) => ids.has(x.id));
  const next = rows
    .filter((r) => !ids.has(r.id))
    .concat(items.filter((i) => !i.deleted));
  if (db)
    await db.bulkWrite(
      items.map((r) =>
        r.deleted
          ? { deleteOne: { filter: { id: r.id } } }
          : {
              replaceOne: {
                filter: { id: r.id },
                replacement: { ...r },
                upsert: true,
              },
            },
      ),
    );
  else await persist(next);
  rows = next;
  indexRows();
  rev = uid();
  // Wake only sessions whose visible state could have changed, including lost access.
  const changed = [...previous, ...items.filter((x) => !x.deleted)];
  for (const c of clients) {
    const session = sessions.get(c.sessionToken);
    const user = session?.end > Date.now() ? get(session.id) : null;
    if (!user || user.disabled) {
      c.write("data: logout\n\n");
      c.end();
      clients.delete(c);
      continue;
    }
    if (changed.some((x) => visible(x, user))) c.write("data: " + rev + "\n\n");
  }
}
const check = (v, m = "Brak uprawnień") => {
  if (!v) throw new Error(m);
};
const str = (v, n = 150) => (typeof v === "string" ? v.trim().slice(0, n) : "");
function required(v) {
  const s = str(v);
  check(s, "Uzupełnij wymagane pola");
  return s;
}
const admin = (u) => roles.slice(0, 2).includes(u.role),
  agent = (u) => admin(u) || u.role === roles[2];
const shared = (r, u) => r?.kind === "project" && r.partners?.includes(u.org);
function visible(r, u) {
  if (!r || !u || u.disabled) return false;
  const policy = scope(r, u, { get, admin, agent });
  if (policy !== null) return policy;
  if (
    r.kind === "notice" &&
    r.target &&
    ["ticket", "task", "form", "canvas", "asset", "folder"].includes(
      get(r.target)?.kind,
    ) &&
    !visible(get(r.target), u)
  )
    return false;
  if (r.kind === "task" && r.department)
    return r.org === u.org && (admin(u) || isMember(r.department, u, get));
  if (r.kind === "invite")
    return admin(u) && r.org === u.org && r.expires > Date.now();
  if (r.kind === "audit") return admin(u) && u.org === r.org;
  if (personalKinds.includes(r.kind)) return r.by === u.id;
  if (r.kind === "post" && r.world) return true;
  if (r.kind === "ticket")
    return r.org === u.org && (r.by === u.id || agent(u));
  return r.org === u.org || shared(r, u) || shared(get(r.project), u);
}
function state(u) {
  return {
    rev,
    apiVersion: 4,
    integrations: admin(u)
      ? { api: !!endpoint("api"), email: !!endpoint("email") }
      : undefined,
    me: u.id,
    mode: db ? "MongoDB" : "Lokalnie",
    rows: rows
      .filter((r) => visible(r, u))
      .map((r) => {
        let { hash, ...x } = r;
        if (x.kind === "ticket" && !agent(u)) delete x.notes;
        if (x.kind === "post" && x.org !== u.org)
          x.applications = x.applications?.filter((a) => a.org === u.org);
        if (x.kind === "project" && x.org !== u.org) {
          delete x.partners;
          delete x.members;
        }
        if (x.kind === "user" && !admin(u) && x.id !== u.id) {
          delete x.email;
          delete x.lastLogin;
        }
        return redact(x, u, { get, admin, visible });
      }),
  };
}
const loginAttempts = [];
async function act(b, u, res, token) {
  const { op, id } = b,
    now = Date.now(),
    email = str(b.email).toLowerCase(),
    pass = str(b.password, 128);
  function login(x) {
    const t = uid();
    sessions.set(t, { id: x.id, end: now + 86400000 });
    res.setHeader(
      "Set-Cookie",
      "orbit" +
        port +
        "=" +
        t +
        "; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400",
    );
    return state(x);
  }
  function account(org, role) {
    check(
      /^\S+@\S+\.\S+$/.test(email) &&
        !all("user").some((r) => r.email === email),
      "Sprawdź e-mail. Adres może być zajęty.",
    );
    check(pass.length >= 8, "Hasło musi mieć minimum 8 znaków");
    return {
      id: uid(),
      kind: "user",
      org,
      name: required(b.name),
      email,
      hash: hash(pass),
      role,
      at: now,
      avatar: all("user").length % 6,
      ...(op === "join" || op === "register" ? { lastLogin: now } : {}),
    };
  }
  if (op === "login") {
    while (loginAttempts[0] < now - 60000) loginAttempts.shift();
    check(loginAttempts.length < 40, "Spróbuj ponownie za minutę");
    loginAttempts.push(now);
    const x = all("user").find((r) => r.email === email);
    check(
      x &&
        !x.disabled &&
        timingSafeEqual(
          Buffer.from(x.hash),
          Buffer.from(hash(pass, x.hash.split(":")[0])),
        ),
      "Sprawdź e-mail i hasło lub status konta",
    );
    await put({ ...x, lastLogin: now });
    return login(get(x.id));
  }
  if (op === "join") {
    const invitation = all("invite").find(
      (t) => t.code === str(b.code).toUpperCase() && t.expires > now,
    );
    check(
      invitation,
      "Kod zaproszenia jest niepoprawny, wygasł lub został już użyty",
    );
    const x = account(invitation.org, invitation.role);
    await put(x, { id: invitation.id, deleted: true });
    return login(x);
  }
  if (op === "register") {
    const org = uid(),
      x = account(org, roles[0]);
    await put(
      {
        id: org,
        org,
        kind: "org",
        title: b.setup === true ? x.name : required(b.company),
        ...(b.setup === true ? { needsSetup: true } : {}),
        groupType: b.groupType === "friends" ? "friends" : "company",
      },
      x,
      {
        id: uid(),
        org,
        kind: "project",
        title: "Pierwszy projekt",
        key: "PRJ",
        at: now,
      },
    );
    return login(x);
  }
  if (op === "logout") {
    sessions.delete(token);
    return null;
  }
  if (!u || u.disabled) {
    if (op !== "state") res.statusCode = 401;
    return null;
  }
  if (op === "state")
    return b.rev === rev && b.account === u.id ? { unchanged: true } : state(u);
  const workspace = get(u.org);
  if (op === "setupWorkspace") {
    check(
      admin(u) &&
        (Object.hasOwn(profiles, b.type) ||
          (b.type === "friends" &&
            workspace.groupType === "friends" &&
            !workspace.needsSetup)),
      "Wybierz rodzaj przestrzeni.",
    );
    const initial = !!workspace.needsSetup;
    check(
      initial === (b.initial === true) &&
        (workspace.version || 0) === (b.version || 0) &&
        (!b.previous || b.previous === workspace.title),
      "Sprawdź aktualną nazwę i rodzaj grupy.",
    );
    const title = required(b.title).replace(/\s+/g, " "),
      profile = profiles[b.type] || { name: "Grupa znajomych" };
    check(title.length <= 80, "Nazwa może mieć do 80 znaków.");
    const items = [
      {
        ...workspace,
        needsSetup: false,
        title,
        groupType: b.type,
        version: (workspace.version || 0) + 1,
      },
      {
        kind: "audit",
        org: u.org,
        by: u.id,
        at: now,
        id: uid(),
        title,
        action: initial
          ? "Skonfigurowano przestrzeń"
          : "Zmieniono ustawienia grupy",
        detail: profile.name,
      },
    ];
    if (initial) {
      const project = all("project").find((x) => x.org === u.org);
      if (project) items.push({ ...project, title: profile.project });
      const pref = all("prefs").find((x) => x.by === u.id) || {
        id: uid(),
        org: u.org,
        by: u.id,
        kind: "prefs",
        at: now,
      };
      items.push({
        ...pref,
        data: {
          ...pref.data,
          widgets: profile.widgets,
          navPins: profile.pins,
          startView: "Pulpit",
        },
      });
    }
    await put(...items);
    return state(u);
  }
  if (workspace?.needsSetup && op !== "presence")
    throw Error("Dokończ konfigurację przestrzeni.");
  const org = u.org,
    make = (kind) => ({ id: uid(), org, kind, by: u.id, at: now });
  const r = get(id);
  if (id) check(r && visible(r, u), "Element jest niedostępny");
  if (
    r &&
    ["task", "triage"].includes(op) &&
    (b.version ?? 0) !== (r.version ?? 0)
  )
    throw Error(
      "Ktoś zmienił ten element. Otwórz go ponownie, aby zobaczyć aktualne dane.",
    );
  const available = [
    ...roles.slice(1),
    ...all("role")
      .filter((t) => t.org === org)
      .map((t) => t.title),
  ];
  const notify = (x, msg) =>
    all("user")
      .filter(
        (a) =>
          a.id !== u.id &&
          !a.disabled &&
          visible(x, a) &&
          (x.kind !== "task" ||
            x.who === a.id ||
            x.by === a.id ||
            r?.who === a.id ||
            (admin(a) && !x.who) ||
            x.comments?.some((c) => c.by === a.id)) &&
          (x.kind !== "ticket" ||
            x.who === a.id ||
            x.by === a.id ||
            (admin(a) && (!x.who || x.status === 2 || x.priority === 3))) &&
          (x.org === a.org || (x.kind === "task" && shared(get(x.project), a))),
      )
      .map((a) => ({
        ...make("notice"),
        by: a.id,
        org: a.org,
        title: u.name + " " + msg,
        body: x.title,
        target: x.id,
      }));
  const context = {
    r,
    u,
    get,
    all,
    now,
    org,
    put,
    make,
    admin,
    agent,
    visible,
    notify,
    required,
    check,
  };
  if (studioOps.has(op)) {
    const meta = await studio(b, context);
    if (["upload", "testAutomation"].includes(op)) return meta;
    return { ...state(get(u.id)), ...meta };
  }
  if (op === "presence") {
    check(!id || r.kind === "canvas");
    const event = {
      id: id || "",
      by: u.id,
      x: Number(b.x) || 0,
      y: Number(b.y) || 0,
      editing: str(b.editing),
    };
    for (const c of clients) {
      const session = sessions.get(c.sessionToken),
        v = session?.end > now ? get(session.id) : null;
      if (
        v?.org === org &&
        !v.disabled &&
        v.id !== u.id &&
        (!r || visible(r, v))
      )
        c.write("event: presence\ndata: " + JSON.stringify(event) + "\n\n");
    }
    return { ok: true };
  }
  if (operations.has(op)) {
    await executeOperation(b, {
      now,
      u,
      r,
      org,
      all,
      get,
      put,
      make,
      admin,
      agent,
      check,
      required,
      notify,
      visible,
    });
    return state(get(u.id));
  }
  if (op === "console") {
    check(admin(u));
    const output = await executeCommand(b.line, {
      u,
      now,
      org: get(org),
      admin,
      agent,
      check,
      available,
      all: (k) => all(k).filter((x) => x.org === org && visible(x, u)),
      act: (op, data = {}) => act({ ...data, op }, u, res, token),
      put,
      make,
    });
    return { ...state(get(u.id)), output };
  }
  if (op === "invite") {
    check(admin(u) && available.includes(b.role));
    await put({
      ...make("invite"),
      role: b.role,
      code: uid().replaceAll("-", "").slice(0, 16).toUpperCase(),
      expires: now + 86400000,
    });
  } else if (op === "revoke") {
    check(admin(u) && r?.kind === "invite");
    await put({ id, deleted: true });
  } else if (op === "department" || op === "removeDepartment") {
    check(admin(u));
    const departments = all("department").filter((d) => d.org === org);
    check(!r || (r.kind === "department" && r.org === org));
    check(
      !r || r.version === b.version,
      "Struktura została zmieniona. Otwórz dział ponownie.",
    );
    if (op === "removeDepartment") {
      check(r);
      check(
        !departments.some((d) => d.parent === id),
        "Przenieś najpierw podległe działy.",
      );
      check(
        !rows.some(
          (t) => t.department === id || t.published?.definition.route === id,
        ),
        "Dział jest używany przez formularz lub inny rekord.",
      );
      await put({ id, deleted: true });
    } else {
      const title = required(b.title).replace(/\s+/g, " ");
      check(title.length <= 64, "Nazwa działu może mieć do 64 znaków.");
      check(
        !departments.some(
          (d) =>
            d.id !== id &&
            d.title.localeCompare(title, "pl", { sensitivity: "accent" }) === 0,
        ),
        "Taki dział już istnieje.",
      );
      const parent = str(b.parent),
        lead = str(b.lead);
      const visited = new Set([id]);
      for (let next = parent; next;) {
        const node = departments.find((d) => d.id === next);
        check(node, "Wybierz dział nadrzędny z tej grupy.");
        check(
          !visited.has(next),
          "Dział nie może podlegać sobie ani własnemu poddziałowi.",
        );
        visited.add(next);
        next = node.parent;
      }
      check(Array.isArray(b.members), "Wybierz członków działu.");
      const members = [...new Set(lead ? [lead, ...b.members] : b.members)];
      for (const member of members) {
        const person = get(member);
        check(
          person?.kind === "user" && person.org === org,
          "Wybierz osoby z tej grupy.",
        );
      }
      await put({
        ...(r || make("department")),
        title,
        parent,
        lead,
        members,
        version: (r?.version || 0) + 1,
      });
    }
  } else if (op === "user" || op === "role") {
    check(admin(u));
    if (op === "role") {
      let title = required(b.title);
      check(
        ![...available, roles[0]].some(
          (t) => t.toLocaleLowerCase("pl") === title.toLocaleLowerCase("pl"),
        ),
        "Rola już istnieje",
      );
      await put({ ...make("role"), title });
    } else {
      check(available.includes(b.role));
      if (!r) await put(account(org, b.role));
      else {
        check(r.kind === "user" && r.id !== u.id && r.role !== roles[0]);
        await put({ ...r, role: b.role, disabled: !!b.disabled });
        if (b.disabled)
          for (let [k, s] of sessions) if (s.id === id) sessions.delete(k);
      }
    }
  } else if (op === "password") {
    check(
      hash(str(b.old, 128), u.hash.split(":")[0]) === u.hash &&
        pass.length >= 8,
      "Sprawdź hasła",
    );
    await put({ ...u, hash: hash(pass) });
    for (let [k, s] of sessions)
      if (s.id === u.id && k !== token) sessions.delete(k);
  } else if (op === "prefs") {
    const x = all("prefs").find((r) => r.by === u.id) || make("prefs");
    check(
      b.data &&
        typeof b.data === "object" &&
        JSON.stringify({ ...x.data, ...b.data }).length < 42000,
    );
    const partial = b.rev === rev && b.account === u.id;
    await put({ ...x, data: { ...x.data, ...b.data } });
    if (partial) return { rev, preference: get(x.id), me: u.id };
  } else if (op === "notice") {
    check(r?.kind === "notice" && r.by === u.id);
    const next = { ...r };
    for (const field of ["read", "star", "archived"])
      if (typeof b[field] === "boolean") next[field] = b[field];
    if (next.archived) next.read = true;
    await put(next);
  } else if (op === "read") {
    const list = all("notice").filter((n) => n.by === u.id && !n.read);
    if (list.length) await put(...list.map((x) => ({ ...x, read: true })));
  } else if (op === "remove") {
    check(
      r &&
        (["personal", "event"].includes(r.kind) ||
          (["post", "task"].includes(r.kind) &&
            org === r.org &&
            (admin(u) ||
              (r.by === u.id &&
                u.role !== roles[4] &&
                get(r.project)?.members?.[u.id] !== roles[4])))),
    );
    if (r.kind === "task")
      check(
        !all("task").some((t) => t.depends?.includes(id)),
        "Najpierw usuń powiązania w zadaniach zależnych.",
      );
    await put({ id, deleted: true });
  } else if (["personal", "event"].includes(op)) {
    check(!r || r.kind === op);
    check(!b.date || dateOK(b.date), "Sprawdź termin.");
    await put({
      ...(r || make(op)),
      title: required(b.title),
      ...(op === "personal"
        ? { star: b.star === undefined ? !!r?.star : !!b.star }
        : {}),
      date: str(b.date),
      hour: str(b.hour),
      done: !!b.done,
    });
  } else if (op === "ticket") {
    check(services.includes(b.tag));
    if (b.tag === services[0])
      check(
        [b.scope ?? 0, b.urgency ?? 0].every((n) => [0, 1, 2].includes(n)),
        "Sprawdź wpływ awarii",
      );

    let pool = all("user").filter(
      (a) => a.org === org && !a.disabled && a.role === roles[2],
    );
    const counts = new Map();
    for (const t of all("ticket"))
      if (t.org === org && t.status < 4 && t.who)
        counts.set(t.who, (counts.get(t.who) || 0) + 1);
    const load = (a) => counts.get(a.id) || 0;
    check(!b.date || dateOK(b.date), "Sprawdź termin zgłoszenia.");
    const template = templateFor(b.tag);
    const status = needsApproval(b.tag) ? 2 : 0;
    const answers = template?.fields.map((label, i) => ({
      label,
      value: required(b.answers?.[i]),
    }));
    if (template && services.slice(3, 6).includes(b.tag))
      check(dateOK(b.date), "Podaj datę realizacji zmiany kadrowej.");
    if (b.tag === services[5])
      check(
        answers[0].value.toLowerCase() !== answers[1].value.toLowerCase(),
        "Wskaż inną osobę przejmującą obowiązki.",
      );
    const x = {
      ...make(op),
      title: required(b.title),
      tag: b.tag,
      ...(template ? { process: template.title, answers } : {}),
      scope: b.scope,
      urgency: b.urgency,
      body: str(b.body, 8000),
      status,
      changed: now,
      who: pool.sort((a, b) => load(a) - load(b))[0]?.id || "",
      comments: [],
      priority:
        b.tag === services[0]
          ? [
              [0, 0, 1],
              [0, 1, 2],
              [1, 2, 3],
            ][b.scope ?? 0][b.urgency ?? 0]
          : 1,
      date: str(b.date),
      key: nextKey(all, org),
      checks: (template?.steps || []).map((text) => ({ text, done: false })),
      history: [
        {
          name: u.name,
          status,
          at: now,
          detail: template
            ? "Przekazano plan do decyzji"
            : "Utworzono zgłoszenie",
        },
      ],
    };
    await put(x, ...notify(x, "dodaje zgłoszenie"));
  } else if (op === "triage") {
    check(
      agent(u) &&
        r.kind === "ticket" &&
        [0, 1, 2, 3, 4, 5, 6].includes(b.status),
    );
    check(
      r.status === b.status ||
        (r.status !== 2 && b.status !== 6 && r.status !== 6) ||
        admin(u),
      "Wymagana decyzja administratora",
    );
    check(
      !b.who ||
        all("user").some(
          (a) => a.id === b.who && a.org === org && !a.disabled && agent(a),
        ),
    );
    check(
      !b.who || visible(r, get(b.who)),
      "Wykonawca nie ma dostępu do tego zgłoszenia.",
    );
    if (r.submission?.definition.approval && r.status === 2)
      check([1, 2, 6].includes(b.status), "Wymagana akceptacja.");
    if (!r.process && r.checks?.length && [4, 5].includes(b.status))
      check(
        r.checks.every((t, i) => b.checks?.[i]?.done ?? t.done),
        "Potwierdź wszystkie kroki przed rozwiązaniem.",
      );
    if (r.process) {
      check(
        r.status !== 2 || [1, 2, 6].includes(b.status),
        "Najpierw zaakceptuj lub odrzuć plan.",
      );
      check(
        r.status !== 6 || b.status === 6,
        "Odrzucony plan wymaga nowego zgłoszenia.",
      );
      check(
        b.status !== 6 || [2, 6].includes(r.status),
        "Odrzucić można tylko oczekujący wniosek.",
      );
      check(
        ![4, 5].includes(b.status) || r.checks.every((c) => c.done),
        "Potwierdź wszystkie kroki przed rozwiązaniem.",
      );
    }
    const x = {
      ...r,
      version: (r.version || 0) + 1,
      who: b.who,
      ...(r.status === 2 && [1, 6].includes(b.status)
        ? { decision: { name: u.name, at: now, approved: b.status === 1 } }
        : {}),
      ...(b.status === 2 && r.status !== 2
        ? { decision: null, reminders: 0, lastReminder: 0 }
        : {}),
      ...(r.status >= 4 && b.status < 4
        ? { reopened: (r.reopened || 0) + 1 }
        : {}),
      ...(!r.reply && [3, 4, 5].includes(b.status) && r.by !== u.id
        ? { reply: now }
        : {}),
      status: b.status,
      changed: b.status === r.status ? r.changed : now,
      priority: [0, 1, 2, 3].includes(b.priority) ? b.priority : r.priority,
      checks: r.process
        ? r.checks
        : r.checks?.map((t, i) => ({
            ...t,
            done: b.checks?.[i]?.done ?? t.done,
          })),
      history: [
        ...(r.history || []),
        { name: u.name, status: b.status, at: now },
      ].slice(-50),
      resolved: b.status >= 4 ? r.resolved || now : null,
      pauses: [
        ...(r.pauses || []),
        ...(r.resolved && b.status < 4 ? [[r.resolved, now]] : []),
        ...([2, 3].includes(r.status) && r.status !== b.status
          ? [[r.changed, now]]
          : []),
      ],
    };
    await put(
      x,
      ...(r.status === 2 && r.status !== b.status
        ? [
            {
              ...make("audit"),
              action: b.status === 6 ? "Odrzucono" : "Zaakceptowano",
              title: r.key,
              detail: r.tag,
            },
          ]
        : []),
      ...notify(x, "aktualizuje zgłoszenie"),
    );
  } else if (op === "comment") {
    check(
      ["task", "ticket", "post"].includes(r.kind) &&
        (u.role !== roles[4] || (r.kind === "ticket" && r.by === u.id)),
    );
    if (r.kind === "task")
      check(get(r.project)?.members?.[u.id] !== roles[4] || admin(u));
    check(
      r.kind !== "ticket" ||
        r.submission?.definition.comments !== false ||
        agent(u),
      "Komentowanie zostało wyłączone.",
    );
    const internal = b.internal && r.kind === "ticket" && agent(u),
      field = internal ? "notes" : "comments";
    const x = {
      ...r,
      [field]: [
        ...(r[field] || []),
        { by: u.id, name: u.name, text: requiredLong(b.text), at: now },
      ],
    };
    if (r.kind === "ticket" && !internal) {
      if (r.by === u.id && [3, 4].includes(r.status)) {
        x.pauses = [...(r.pauses || []), [r.resolved || r.changed, now]];
        if (r.status === 4) x.reopened = (r.reopened || 0) + 1;
        x.history = [
          ...(r.history || []),
          {
            name: u.name,
            status: 1,
            at: now,
            detail: "Odpowiedź zgłaszającego",
          },
        ].slice(-100);
        x.version = (r.version || 0) + 1;
        x.status = 1;
        x.resolved = null;
        x.changed = now;
      } else if (agent(u) && r.by !== u.id && !x.reply) x.reply = now;
    }
    await put(x, ...(internal ? [] : notify(x, "dodaje komentarz")));
  } else {
    check(u.role !== roles[4]);
    if (op === "project") {
      check(admin(u) && (!r || (r.kind === "project" && r.org === org)));
      const key = required(b.key).toUpperCase();
      check(
        /^[A-Z0-9]{2,8}$/.test(key) &&
          !all("project").some(
            (p) => p.org === org && p.key === key && p.id !== id,
          ),
        "Podaj unikalny kod projektu (2–8 liter lub cyfr)",
      );
      await put({
        ...(r || make(op)),
        key,
        title: required(b.title),
        repo: str(b.repo),
      });
    } else if (op === "task") {
      const p = get(b.project);
      const folder = b.folder === undefined ? r?.folder || "" : str(b.folder);
      const list = get(folder);
      check(
        !folder ||
          (list?.kind === "folder" &&
            list.level === "Lista" &&
            list.project === b.project &&
            visible(list, u)),
        "Sprawdź listę docelową.",
      );
      const department = list?.department || "";
      check(
        !b.who ||
          !department ||
          admin(get(b.who) || {}) ||
          isMember(department, get(b.who) || {}, get),
        "Przypisz członka działu.",
      );
      check(
        !r ||
          r.department === undefined ||
          department === r.department ||
          admin(u),
        "Przeniesienie między działami wymaga administratora.",
      );
      check(
        p?.kind === "project" &&
          visible(p, u) &&
          (admin(u) || p.members?.[u.id] !== roles[4]) &&
          (!r || (r.kind === op && r.project === p.id)),
      );
      check(
        !b.who ||
          r?.who === b.who ||
          all("user").some(
            (a) => a.org === org && !a.disabled && a.id === b.who,
          ),
      );
      check(
        [0, 1, 2, 3].includes(b.status) && [0, 1, 2, 3].includes(b.priority),
      );
      check(
        !b.estimate ||
          (Number.isFinite(+b.estimate) &&
            b.estimate >= 0 &&
            b.estimate <= 999),
        "Oszacuj od 0 do 999 godzin",
      );
      check(
        !b.date ||
          (/^\d{4}-\d{2}-\d{2}$/.test(b.date) &&
            Number.isFinite(Date.parse(b.date)) &&
            new Date(b.date).toISOString().slice(0, 10) === b.date),
        "Podaj poprawną datę",
      );
      check(
        !b.startDate ||
          (dateOK(b.startDate) &&
            b.startDate <= "2100-12-31" &&
            (!b.date || b.startDate <= b.date)),
        "Sprawdź zakres dat zadania.",
      );
      const num =
        Math.max(
          0,
          ...all("task")
            .filter((t) => t.project === p.id)
            .map((t) => parseInt(t.key.split("-")[1]) || 0),
        ) + 1;
      const x = {
        ...(r || {
          ...make(op),
          org: p.org,
          project: p.id,
          key: p.key + "-" + num,
          comments: [],
        }),
        title: required(b.title),
        body: str(b.body, 10000),
        who: str(b.who),
        status: b.status,
        priority: b.priority,
        version: (r?.version || 0) + 1,
        folder,
        department,
        startDate: str(b.startDate),
        depends: [...new Set(b.depends ?? r?.depends ?? [])],
        estimate: Number(b.estimate || 0),
        cover: ["wave", "tiles", "audio"].includes(b.cover) ? b.cover : "",
        tag: str(b.tag, 28) || "Zadanie",
        date: str(b.date),
        doneAt: b.status === 3 ? r?.doneAt || now : 0,
        checks: (b.checks || [])
          .slice(0, 80)
          .map((t) => ({ text: required(t.text), done: !!t.done })),
        history: [
          ...(r?.history || []),
          { name: u.name, at: now, status: b.status },
        ].slice(-50),
      };
      const projectTasks = all("task").filter((t) => t.project === p.id);
      check(
        projectTasks
          .filter((t) => x.depends.includes(t.id) || t.depends?.includes(x.id))
          .every((t) => (t.department || "") === department),
        "Zależności wymagają tego samego zakresu dostępu.",
      );
      validateDependencies(x, projectTasks);
      if (r?.status === 3 && x.status !== 3)
        check(
          !projectTasks.some((y) => y.status > 0 && y.depends?.includes(r.id)),
          "Najpierw cofnij zależne karty do „Do zrobienia” lub usuń powiązania.",
        );
      const released =
        r?.status !== 3 && x.status === 3
          ? all("task")
              .filter(
                (t) =>
                  t.project === p.id &&
                  t.status !== 3 &&
                  t.who &&
                  t.who !== u.id &&
                  t.depends?.includes(x.id) &&
                  t.depends.every((id) => id === x.id || get(id)?.status === 3),
              )
              .map((t) => ({
                ...make("notice"),
                org: get(t.who)?.org || org,
                by: t.who,
                title: "Odblokowano " + t.key,
                body: t.title,
                target: t.id,
              }))
          : [];
      let mapChanges = [];
      if (!r && b.sourceNode) {
        const m = get(b.sourceNode.map);
        check(
          m?.kind === "canvas" &&
            m.version === b.sourceNode.version &&
            visible(m, u) &&
            (admin(u) || m.by === u.id || m.editors.includes(u.id)) &&
            m.nodes.some((n) => n.id === b.sourceNode.node),
          "Mapa jest niedostępna.",
        );
        mapChanges.push({
          ...m,
          version: m.version + 1,
          updated: now,
          log: [
            ...(m.log || []),
            {
              by: u.id,
              name: u.name,
              at: now,
              detail: "Utworzono zadanie z elementu",
              version: m.version + 1,
            },
          ].slice(-150),
          nodes: m.nodes.map((n) =>
            n.id === b.sourceNode.node
              ? { ...n, links: [...n.links, x.id] }
              : n,
          ),
        });
      }
      await put(
        x,
        ...mapChanges,
        ...released,
        ...notify(x, r ? "aktualizuje zadanie" : "tworzy zadanie"),
      );
    } else if (op === "post") {
      check(
        !r || (r.kind === op && r.org === org && (admin(u) || r.by === u.id)),
      );
      await put({
        ...(r || { ...make(op), comments: [], company: get(org).title }),
        title: required(b.title),
        body: str(b.body, 50000),
        css: str(b.css, 10000),
        world: !!b.world,
      });
    } else if (op === "apply") {
      check(
        r.kind === "post" &&
          r.world &&
          r.org !== org &&
          !r.applications?.some((a) => a.org === org),
      );
      await put(
        {
          ...r,
          applications: [
            ...(r.applications || []),
            { org, name: get(org).title, text: required(b.text) },
          ],
        },
        ...notify(r, "zgłasza firmę do współpracy"),
      );
    } else if (op === "partner") {
      const p = get(b.project);
      check(
        admin(u) &&
          r.kind === "post" &&
          r.org === org &&
          p?.kind === "project" &&
          p.org === org &&
          r.applications.some((a) => a.org === b.partner),
      );
      await put({
        ...p,
        partners: [...new Set([...(p.partners || []), b.partner])],
      });
    } else check(false);
  }
  return state(get(u.id));
}
function requiredLong(v) {
  const s = str(v, 4000);
  check(s, "Wpisz treść");
  return s;
}
let queue = Promise.resolve();
function run(fn) {
  let p = queue.then(fn);
  queue = p.catch(() => {});
  return p;
}
setInterval(() => {
  for (let c of clients) {
    if (!(sessions.get(c.sessionToken)?.end > Date.now())) {
      c.end("data: logout\n\n");
      clients.delete(c);
    } else c.write(": ping\n\n");
  }
  for (const [id, meter] of traffic)
    if (Date.now() - meter.start > 60000) traffic.delete(id);
  run(async () => {
    const now = Date.now();
    for (const [key, session] of sessions)
      if (session.end < now) sessions.delete(key);
    const discarded = all("blob")
      .filter((f) => !f.target && now - f.at > 86400000)
      .map((f) => ({ id: f.id, deleted: true }));
    if (discarded.length) await put(...discarded);
    for (const job of all("job").filter(
      (j) => j.claimed && now - j.claimed > 60000,
    )) {
      await put(
        { id: job.id, deleted: true },
        {
          id: uid(),
          kind: "run",
          by: job.by,
          org: job.org,
          at: now,
          rule: job.rule,
          target: job.target,
          title: get(job.rule)?.title || "Integracja",
          message:
            "Brak potwierdzenia po przerwaniu wysyłki. Sprawdź odbiorcę przed ponowieniem.",
        },
      );
    }
    for (const job of all("job").filter((j) => j.due <= now && !j.claimed)) {
      const rule = get(job.rule),
        item = get(job.target),
        owner = get(job.by);
      const done = { id: job.id, deleted: true };
      const log = (message) => ({
        id: uid(),
        kind: "run",
        by: job.by,
        org: job.org,
        at: Date.now(),
        title: rule?.title || "Proces",
        message,
        target: job.target,
        rule: job.rule,
      });
      if (
        !owner ||
        owner.disabled ||
        !admin(owner) ||
        !rule?.enabled ||
        rule.version !== job.version ||
        !item ||
        !visible(item, owner)
      ) {
        await put(done, log("Anulowano po zmianie wersji lub dostępu"));
        continue;
      }
      if (job.type === "delay") {
        await commit([...engine([item], automationContext(), job), done]);
        continue;
      }
      const url = endpoint(job.type),
        target = get(job.to);
      if (
        !url ||
        (job.type === "email" &&
          (!target || target.disabled || !visible(item, target)))
      ) {
        await put(done, log("Brak dostępnego połączenia lub odbiorcy"));
        continue;
      }
      await put({ ...job, claimed: now });
      const payload = {
        eventId: job.id,
        record: item.id,
        key: item.key,
        message: job.text,
        to: job.type === "email" ? target.email : undefined,
      };
      fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": job.id,
        },
        body: JSON.stringify(payload),
        redirect: "error",
        signal: AbortSignal.timeout(6000),
      })
        .then(
          (res) => {
            res.body?.cancel();
            return res.ok
              ? "Dostarczono do integracji"
              : "Błąd integracji HTTP " + res.status;
          },
          () => "Błąd połączenia z integracją",
        )
        .then((message) => run(() => put(done, log(message))))
        .catch(() => console.warn("Nie udało się potwierdzić wysyłki."));
    }
    for (const r of all("ticket")) {
      if (r.removedAt || r.status >= 5) continue;
      const alerts = [],
        x = { ...r },
        elapsed = now - r.changed;
      if (
        [3, 4].includes(r.status) &&
        elapsed >= 432000000 &&
        !r.checks?.some((c) => !c.done)
      ) {
        if (r.status === 3) x.pauses = [...(r.pauses || []), [r.changed, now]];
        x.version = (r.version || 0) + 1;
        x.status = r.status + 1;
        x.changed = now;
        x.resolved = r.resolved || now;
        alerts.push({
          by: r.by,
          title:
            x.status === 4 ? "Zgłoszenie rozwiązane" : "Zgłoszenie zamknięte",
        });
      }
      if (
        r.status === 2 &&
        elapsed > 86400000 &&
        now - (r.lastReminder || 0) > 86400000 &&
        (r.reminders || 0) < 3 &&
        new Date().getDay() % 6
      ) {
        x.reminders = (r.reminders || 0) + 1;
        x.lastReminder = now;
        for (const a of all("user").filter((a) => a.org === r.org && admin(a)))
          alerts.push({
            by: a.id,
            title: "Czeka na akceptację · " + x.reminders + "/3",
          });
      }
      if (x.status < 4) {
        const { first, left } = measure(r);
        if (
          (!r.reply && first <= 0.5 && !r.alertedFirst) ||
          (left <= 1 && ![2, 3].includes(r.status) && !r.alertedLast)
        ) {
          const response = !r.reply && first <= 0.5 && !r.alertedFirst;
          if (response) x.alertedFirst = true;
          else x.alertedLast = true;
          for (const a of all("user").filter(
            (a) =>
              a.org === r.org &&
              !a.disabled &&
              (a.id === r.who || admin(a) || (!r.who && agent(a))),
          ))
            alerts.push({
              by: a.id,
              title:
                "SLA · " +
                (response ? "pierwsza odpowiedź" : "rozwiązanie") +
                " · " +
                r.key,
            });
        }
      }
      if (r.status < 4) {
        const m = measure(x, now);
        if (
          !r.slaEvent &&
          ((!x.reply && m.first < 0) ||
            (![2, 3].includes(x.status) && m.left < 0))
        )
          x.slaEvent = now;
        if (r.date && !r.dateEvent && r.date <= day()) x.dateEvent = now;
      }
      if (
        alerts.length ||
        x.slaEvent !== r.slaEvent ||
        x.dateEvent !== r.dateEvent
      )
        await put(
          x,
          ...alerts.map((a) => ({
            ...a,
            id: uid(),
            kind: "notice",
            org: r.org,
            body: r.title,
            target: r.id,
            at: now,
          })),
        );
    }
  }).catch((e) => console.error("Automatyzacja:", e.message));
}, 15000);
http
  .createServer(async (req, res) => {
    try {
      check(
        ["127.0.0.1:" + port, "localhost:" + port].includes(req.headers.host),
      );
      const path = new URL(req.url, url).pathname;
      const token = req.headers.cookie?.match(
        new RegExp("(?:^|; )orbit" + port + "=([^;]+)"),
      )?.[1];
      const current = () => {
        let s = sessions.get(token);
        return s?.end > Date.now() ? get(s.id) : null;
      };
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-Frame-Options", "DENY");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Referrer-Policy", "no-referrer");
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; base-uri 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; frame-src 'self' about:; frame-ancestors 'none'; img-src 'self' blob: data: https:; object-src 'none'; connect-src 'self' https://api.github.com; form-action 'self'",
      );
      if (path === "/mode") {
        res.setHeader("Content-Type", "application/json");
        return res.end(JSON.stringify({ demo: !!get("p0"), apiVersion: 4 }));
      }
      if (path === "/live" && current() && !current().disabled) {
        res.writeHead(200, { "Content-Type": "text/event-stream" });
        res.sessionToken = token;
        clients.add(res);
        res.write("data: " + rev + "\n\n");
        req.on("close", () => clients.delete(res));
        return;
      }
      if (path.startsWith("/api/file/")) {
        const f = get(path.slice(10));
        check(
          fileAccess(f, current(), { get, visible }),
          "Brak dostępu do pliku.",
        );
        res.setHeader("Content-Type", "application/octet-stream");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader(
          "Content-Disposition",
          "attachment; filename*=UTF-8''" + encodeURIComponent(f.name),
        );
        return res.end(Buffer.from(f.content, "base64"));
      }
      if (path === "/api") {
        const source = current()?.id || req.socket.remoteAddress,
          now = Date.now();
        let meter = traffic.get(source);
        if (!meter || now - meter.start > 60000) {
          meter = { start: now, count: 0 };
          traffic.set(source, meter);
        }
        if (++meter.count > 1800) {
          res.statusCode = 429;
          return res.end(
            JSON.stringify({ error: "Zbyt wiele operacji. Odczekaj chwilę." }),
          );
        }
        check(
          req.method === "POST" &&
            req.headers["content-type"] === "application/json" &&
            (!req.headers.origin ||
              req.headers.origin === "http://" + req.headers.host),
        );
        let buf = "";
        req.setEncoding("utf8");
        for await (const s of req) {
          buf += s;
          check(buf.length < 11000000, "Zbyt dużo danych");
        }
        const b = JSON.parse(buf);
        check(
          ["upload", "canvas"].includes(b.op) || buf.length < 1500000,
          "Za duże żądanie.",
        );
        const result = await run(() => act(b, current(), res, token));
        res.setHeader("Content-Type", "application/json");
        return res.end(JSON.stringify(result));
      }
      const name = path === "/" ? "/index.html" : path;
      if (
        !/^\/(assets\/)?[\w.-]+\.(js|css|html|woff2|svg|png|jpg|webp)$/.test(
          name,
        ) ||
        !fs.existsSync("dist" + name)
      ) {
        res.statusCode = 404;
        return res.end();
      }
      res.setHeader(
        "Content-Type",
        {
          js: "text/javascript",
          html: "text/html",
          css: "text/css",
          woff2: "font/woff2",
          svg: "image/svg+xml",
          png: "image/png",
          jpg: "image/jpeg",
          webp: "image/webp",
        }[name.split(".").pop()],
      );
      res.end(fs.readFileSync("dist" + name));
    } catch (e) {
      res.statusCode = 400;
      res.end(
        JSON.stringify({
          error:
            e.constructor === Error
              ? e.message
              : "Nie udało się zapisać danych",
        }),
      );
    }
  })
  .listen(port, "127.0.0.1", () =>
    console.log(
      "Supernova · " + url + " · " + (db ? "MongoDB" : "plik lokalny"),
    ),
  );
