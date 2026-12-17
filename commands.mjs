import { profileName } from "./spaces.mjs";
import { needsApproval } from "./workflow.mjs";
import { catalog } from "./catalog.mjs";
import { stages, levels, ticketStates, services, day, roles } from "./seed.mjs";
import { measure, sla } from "./sla.mjs";

const lower = (v) => String(v).toLocaleLowerCase("pl");
const eq = (a, b) => lower(a) === lower(b);
const date = (n) =>
  new Date(n).toLocaleString("pl-PL", {
    dateStyle: "short",
    timeStyle: "short",
  });
const byPriority = (a, b) => b.priority - a.priority || a.at - b.at;
const lines = (items, render = (x) => x) =>
  items.map(render).join("\n") || "Brak wyników.";
const format = (c) => c.usage + "  ·  " + c.description;
const dayMs = 86400000;
function parse(line, check) {
  check(
    typeof line === "string" && line.length <= 3000,
    "Wpisz maksymalnie 3000 znaków",
  );
  const tokens = line.trim().match(/"(?:\\.|[^"\\])*"|[^\s"]+|"/g) || [];
  check(!tokens.includes('"'), "Domknij cudzysłów.");
  const name = lower(tokens.shift());
  const d = catalog.find((c) => "/" + c.name === name);
  check(d, "Nieznane polecenie. Wpisz /help.");
  const args = tokens.map((t) =>
    t.startsWith('"')
      ? t
          .slice(1, -1)
          .replace(/\\(["\\])/g, "$1")
          .trim()
      : t,
  );
  const required = d.args.filter((s) => !s.startsWith("[")).length;
  check(
    args.length >= required &&
      (d.name === "alluser" || args.length <= d.args.length) &&
      args.every(Boolean),
    "Składnia: " + format(d) + "\nUjmij tekst ze spacjami w cudzysłów.",
  );
  return { name: d.name, args };
}

// Objects passed here are scoped by the server to the active group and viewer.
export async function executeCommand(
  line,
  { u, now, org, admin, agent, check, available, all, act, put },
) {
  check(admin(u));
  const { name: n, args } = parse(line, check),
    [a, b, c] = args;
  const users = all("user"),
    projects = all("project"),
    tasks = all("task"),
    tickets = all("ticket");
  const open = tasks.filter((t) => t.status < 3),
    queue = tickets.filter((t) => t.status < 4).sort(byPriority);
  function choose(list, key, fields = ["key", "title", "id"]) {
    const results = list.filter((x) =>
      fields.some((f) => x[f] && eq(x[f], key)),
    );
    check(
      results.length === 1,
      results.length
        ? "Niejednoznaczna nazwa. Użyj kodu lub adresu e-mail."
        : "Nie znaleziono: " + key,
    );
    return results[0];
  }
  const user = (k) => choose(users, k, ["email", "name", "id"]);
  const person = (id) =>
    users.find((x) => x.id === id)?.name || (id ? "Partner" : "—");
  const project = (k) => choose(projects, k);
  const role = (key, list = available) => {
    const item = list.find((x) => eq(x, key));
    check(item, "Dostępne role: " + list.join(", "));
    return item;
  };
  const num = (v, min, max) => {
    check(
      /^\d+$/.test(v) && +v >= min && +v <= max,
      "Wymagana liczba całkowita " + min + "–" + max,
    );
    return +v;
  };
  const index = (list, v) => {
    const i = list.findIndex((x, i) => eq(x, v) || String(i) === v);
    check(i >= 0, "Wybierz: " + list.join(", "));
    return i;
  };
  const validDate = (v) => {
    check(
      /^\d{4}-\d\d-\d\d$/.test(v) &&
        Number.isFinite(Date.parse(v)) &&
        new Date(v).toISOString().slice(0, 10) === v,
      "Data powinna mieć format RRRR-MM-DD",
    );
    return v;
  };
  const days = () => num(a ?? "7", 1, 365);
  const people = (list) =>
    lines(list, (x) =>
      [
        x.name,
        x.email,
        x.role,
        x.disabled ? "Zawieszone" : "Aktywne",
        date(x.at),
      ].join(" · "),
    );
  const taskList = (list) =>
    lines(list, (t) =>
      [
        t.key,
        t.title,
        stages[t.status],
        levels[t.priority],
        person(t.who),
        t.date,
      ]
        .filter(Boolean)
        .join(" · "),
    );
  const desk = (list) =>
    lines(list, (t) =>
      [
        t.key,
        t.title,
        ticketStates[t.status],
        levels[t.priority],
        person(t.who),
        sla(t),
      ].join(" · "),
    );
  const counts = (list, options, field) =>
    lines(
      options,
      (key, i) => key + " · " + list.filter((x) => x[field] === i).length,
    );
  const update = async (op, body, msg = "Zapisano.") => {
    await act(op, body);
    return msg;
  };
  const save = async (x, msg) => {
    await put(x);
    return msg;
  };
  const setPref = (data) => update("prefs", { data });
  const pref = all("prefs")[0]?.data || {};
  const invites = () => all("invite").filter((x) => x.expires > now);
  const load = (list) =>
    lines(users, (x) => {
      const items = list.filter((t) => t.who === x.id);
      return (
        x.name +
        " · " +
        items.length +
        " zadań · " +
        items.reduce((sum, t) => sum + (t.estimate || 0), 0) +
        " h"
      );
    });
  const progress = (list) =>
    list.filter((t) => t.status === 3).length +
    "/" +
    list.length +
    " · " +
    (list.length
      ? Math.round(
          (list.filter((t) => t.status === 3).length / list.length) * 100,
        )
      : 0) +
    "%";
  const log = (list) =>
    lines(
      list,
      (x) =>
        date(x.at) + " · " + x.name + " · " + x.key + " · " + stages[x.status],
    );
  const history = (t) =>
    (t.history || [{ at: t.at, name: person(t.by), status: t.status }]).map(
      (h) => ({ ...h, key: t.key }),
    );
  const remaining = (t) => {
    const { first, left } = measure(t);
    return Math.min(
      t.reply ? Infinity : first,
      ...([2, 3].includes(t.status) ? [Infinity] : [left]),
    );
  };
  switch (n) {
    case "clear":
      return "";
    case "help":
      if (a) return format(choose(catalog, a.replace(/^\//, ""), ["name"]));
      return lines(catalog, format);
    case "whoami":
      return people([u]);
    case "group":
      return [
        org.title,
        org.groupType === "friends" ? "Grupa" : profileName(org.groupType),
        org.defaultTheme || "default_white",
      ].join(" · ");
    case "renamegroup":
      check(a.length <= 150, "Maksymalnie 150 znaków");
      return save({ ...org, title: a }, "Nazwa grupy: " + a);
    case "settheme": {
      check(
        ["default_black", "default_white"].includes(a),
        "Użyj default_black lub default_white",
      );
      await put({
        ...org,
        defaultTheme: a,
        themeRevision: (org.themeRevision || 0) + 1,
      });
      return "Domyślny motyw wszystkich członków: " + a;
    }
    case "alluser": {
      check(a === "-list", "Użyj /alluser -list [filtry]");
      let list = [...users];
      for (let i = 1; i < args.length; i++) {
        const f = args[i];
        if (f === "-new") list = list.filter((x) => x.at >= now - 30 * dayMs);
        else if (f === "-alphabet")
          list.sort((x, y) => x.name.localeCompare(y.name, "pl"));
        else if (f === "-active" || f === "-disabled")
          list = list.filter((x) => !!x.disabled === (f === "-disabled"));
        else if (f === "-role") {
          const key = role(args[++i], [roles[0], ...available]);
          list = list.filter((x) => x.role === key);
        } else if (f === "-find") {
          const key = args[++i];
          check(key, "Podaj tekst po -find");
          list = list.filter((x) =>
            lower(x.name + " " + x.email).includes(lower(key)),
          );
        } else check(false, "Nieznany filtr: " + f + ". Wpisz /help alluser");
      }
      return list.length + " kont\n" + people(list);
    }
    case "admins":
      return people(users.filter((x) => admin(x) && !x.disabled));
    case "agents":
      return lines(
        users.filter((x) => agent(x) && !x.disabled),
        (x) =>
          x.name +
          " · " +
          queue.filter((t) => t.who === x.id).length +
          " spraw",
      );
    case "user":
      return people([user(a)]);
    case "roles":
      return lines(
        [roles[0], ...available],
        (s) => s + " · " + users.filter((x) => x.role === s).length,
      );
    case "newrole":
      return update("role", { title: a }, "Dodano rolę: " + a);
    case "setrole":
    case "suspend":
    case "restore": {
      const x = user(a);
      return update(
        "user",
        {
          id: x.id,
          role: n === "setrole" ? role(b) : x.role,
          disabled: n === "setrole" ? x.disabled : n === "suspend",
        },
        "Zaktualizowano konto: " + x.name,
      );
    }
    case "invite": {
      await act("invite", { role: role(a ?? roles[3]) });
      const x = invites().at(-1);
      return x.code + " · " + x.role + " · ważny do " + date(x.expires);
    }
    case "invites":
      return lines(
        invites(),
        (x) => x.code + " · " + x.role + " · " + date(x.expires),
      );
    case "revoke":
      return update(
        "revoke",
        { id: choose(invites(), a, ["code"]).id },
        "Zaproszenie cofnięte.",
      );
    case "projects":
      return lines(
        projects,
        (p) =>
          p.key +
          " · " +
          p.title +
          " · " +
          progress(tasks.filter((t) => t.project === p.id)),
      );
    case "newproject":
      return update("project", { key: a, title: b }, "Utworzono: " + b);
    case "userprojects": {
      const x = user(a);
      return lines(
        projects.filter((p) => p.members?.[x.id]),
        (p) => p.title + " · " + p.members[x.id],
      );
    }
    case "project":
    case "adduser":
    case "removeuser":
    case "members":
    case "renameproject":
    case "setrepo":
    case "unlinkrepo":
    case "workload":
    case "progress":
    case "activity":
    case "labels":
    case "backlog":
    case "newtask": {
      const p = project(a),
        list = tasks.filter((t) => t.project === p.id),
        members = { ...p.members };
      switch (n) {
        case "project":
          return [
            p.key,
            p.title,
            p.repo || "Brak repozytorium",
            "Partnerzy: " + (p.partners?.length || 0),
            progress(list),
          ].join(" · ");
        case "members":
          return lines(
            Object.entries(members),
            ([id, r]) => person(id) + " · " + r,
          );
        case "adduser":
        case "removeuser": {
          const x = user(b);
          if (n === "adduser") {
            check(!x.disabled, "Konto jest zawieszone");
            members[x.id] = role(c);
          } else {
            check(members[x.id], "Brak przypisania");
            delete members[x.id];
          }
          return save(
            { ...p, members },
            p.title +
              " · " +
              x.name +
              " · " +
              (members[x.id] || "Usunięto przypisanie"),
          );
        }
        case "renameproject":
          return update("project", { ...p, title: b });
        case "setrepo":
        case "unlinkrepo":
          check(!b || /^[-\w.]+\/[-\w.]+$/.test(b), "Format: właściciel/repo");
          return update("project", { ...p, repo: b || "" });
        case "workload":
          return load(list.filter((t) => t.status < 3));
        case "progress":
          return progress(list) + "\n" + counts(list, stages, "status");
        case "activity":
          return log(
            list
              .flatMap(history)
              .sort((a, b) => b.at - a.at)
              .slice(0, 20),
          );
        case "labels":
          return lines(
            [...new Set(list.map((t) => t.tag))],
            (s) => s + " · " + list.filter((t) => t.tag === s).length,
          );
        case "backlog":
          return taskList(list.filter((t) => t.status === 0).sort(byPriority));
        case "newtask":
          await act("task", {
            project: p.id,
            title: b,
            status: 0,
            priority: 1,
          });
          return taskList(all("task").slice(-1));
      }
    }
    case "tasks": {
      const id = a && project(a).id;
      return taskList(tasks.filter((t) => !id || t.project === id));
    }
    case "mine":
      return taskList(open.filter((t) => t.who === u.id));
    case "unassigned":
      return taskList(open.filter((t) => !t.who));
    case "review":
      return taskList(open.filter((t) => t.status === 2));
    case "today":
      return taskList(open.filter((t) => t.date === day()));
    case "overdue":
      return taskList(
        open
          .filter((t) => t.date && t.date < day())
          .sort((a, b) => a.date.localeCompare(b.date)),
      );
    case "upcoming": {
      const until = day(days());
      return taskList(open.filter((t) => t.date > day() && t.date <= until));
    }
    case "stale":
    case "finished": {
      const since = now - days() * dayMs;
      return taskList(
        n === "finished"
          ? tasks.filter((t) => t.doneAt >= since)
          : open.filter(
              (t) =>
                Math.max(
                  t.at,
                  t.history?.at(-1)?.at || 0,
                  t.comments?.at(-1)?.at || 0,
                ) < since,
            ),
      );
    }
    case "search":
    case "findticket": {
      const match = (t) =>
        lower([t.key, t.title, t.body, t.tag].join(" ")).includes(lower(a));
      return n === "search"
        ? taskList(tasks.filter(match))
        : desk(tickets.filter(match));
    }
    case "task":
    case "renametask":
    case "describe":
    case "assign":
    case "unassign":
    case "move":
    case "priority":
    case "due":
    case "cleardue":
    case "tag":
    case "estimate":
    case "duplicate":
    case "comment":
    case "comments":
    case "history":
    case "step":
    case "check":
    case "uncheck": {
      const t = choose(tasks, a, ["key", "id"]),
        x = structuredClone(t);
      switch (n) {
        case "task":
          return (
            taskList([t]) +
            "\n" +
            t.tag +
            " · " +
            (t.estimate || 0) +
            " h\n" +
            t.body +
            "\n" +
            lines(t.checks, (s, i) => i + 1 + (s.done ? " ✓ " : " ○ ") + s.text)
          );
        case "comments":
          return lines(
            t.comments,
            (x) => date(x.at) + " · " + x.name + " · " + x.text,
          );
        case "history":
          return log(history(t));
        case "comment":
          return update("comment", { id: t.id, text: b });
        case "assign":
          x.who = user(b).id;
          break;
        case "unassign":
          x.who = "";
          break;
        case "renametask":
          x.title = b;
          break;
        case "describe":
          x.body = b;
          break;
        case "move":
          x.status = index(stages, b);
          break;
        case "priority":
          x.priority = index(levels, b);
          break;
        case "due":
          x.date = validDate(b);
          break;
        case "cleardue":
          x.date = "";
          break;
        case "tag":
          check(b.length <= 28, "Etykieta może mieć maksymalnie 28 znaków");
          x.tag = b;
          break;
        case "estimate":
          x.estimate = num(b, 0, 999);
          break;
        case "duplicate":
          delete x.id;
          x.title = "Kopia · " + x.title;
          x.status = 0;
          x.checks.forEach((s) => (s.done = false));
          break;
        case "step":
          check(x.checks.length < 80, "Limit 80 kroków");
          x.checks.push({ text: b, done: false });
          break;
        case "check":
        case "uncheck":
          x.checks[num(b, 1, x.checks.length) - 1].done = n === "check";
          break;
      }
      await act("task", x);
      return taskList(all("task").slice(-1));
    }

    case "tickets": {
      const status = a && index(ticketStates, a);
      return desk(tickets.filter((t) => !a || t.status === status));
    }
    case "newticket":
      check(
        !needsApproval(services[index(services, a)]),
        "Ta usługa wymaga formularza. Wybierz ją w sekcji Procesy.",
      );
      await act("ticket", { tag: services[index(services, a)], title: b });
      return desk(all("ticket").slice(-1));
    case "services":
      return lines(
        services,
        (s) => s + (needsApproval(s) ? " · wymaga akceptacji" : ""),
      );
    case "queue":
      return desk(queue);
    case "myqueue":
      return desk(queue.filter((t) => t.who === u.id));
    case "unowned":
      return desk(queue.filter((t) => !t.who));
    case "approvals":
      return desk(queue.filter((t) => t.status === 2));
    case "waiting":
      return desk(queue.filter((t) => t.status === 3));
    case "breaches":
      return desk(queue.filter((t) => remaining(t) < 0));
    case "atrisk":
      return desk(queue.filter((t) => remaining(t) >= 0 && remaining(t) <= 1));
    case "ticket":
    case "sla":
    case "take":
    case "delegate":
    case "release":
    case "triage":
    case "approve":
    case "reject":
    case "wait":
    case "resolve":
    case "close":
    case "reopen":
    case "reply":
    case "note":
    case "thread": {
      const t = choose(tickets, a, ["key", "id"]),
        x = { ...t };
      switch (n) {
        case "ticket":
          return (
            desk([t]) + "\n" + person(t.by) + " · " + t.tag + "\n" + t.body
          );
        case "sla":
          return t.key + " · " + sla(t);
        case "thread":
          return lines(
            [
              ...t.comments,
              ...(t.notes || []).map((c) => ({ ...c, internal: true })),
            ].sort((a, b) => a.at - b.at),
            (x) =>
              date(x.at) +
              " · " +
              x.name +
              (x.internal ? " [IT] " : " ") +
              x.text,
          );
        case "reply":
        case "note":
          return update("comment", {
            id: t.id,
            text: b,
            internal: n === "note",
          });
        case "take":
          x.who = u.id;
          break;
        case "delegate":
          x.who = user(b).id;
          break;
        case "release":
          x.who = "";
          break;
        case "triage":
          x.priority = index(levels, b);
          break;
        default: {
          const [from, to] = {
            approve: [[2], 1],
            reject: [[2], 6],
            wait: [[0, 1], 3],
            resolve: [[0, 1, 3], 4],
            close: [[4], 5],
            reopen: [[4, 5], 1],
          }[n];
          check(
            from.includes(t.status),
            "Niewłaściwy status. Wymagany: " +
              from.map((i) => ticketStates[i]).join(", "),
          );
          x.status = to;
        }
      }
      await act("triage", x);
      return desk([x]);
    }
    case "inbox":
    case "unread":
    case "archived":
      return lines(
        all("notice")
          .filter((x) =>
            n === "archived"
              ? x.archived
              : !x.archived && (n !== "unread" || !x.read),
          )
          .sort((a, b) => b.at - a.at),
        (x) => x.id + " · " + (x.star ? "★ " : "") + x.title + " · " + x.body,
      );
    case "readall":
      return update("read", {});
    case "read":
    case "star":
    case "unstar":
    case "archive":
    case "unarchive": {
      const x = choose(all("notice"), a, ["id"]);
      return update("notice", {
        id: x.id,
        ...{
          read: { read: true },
          star: { star: true },
          unstar: { star: false },
          archive: { archived: true },
          unarchive: { archived: false },
        }[n],
      });
    }
    case "todo":
      return update("personal", { title: a, date: day() });
    case "todos":
      return lines(
        all("personal"),
        (x) => x.id + " · " + (x.done ? "✓ " : "○ ") + x.title + " · " + x.date,
      );
    case "complete":
    case "reschedule": {
      const x = choose(all("personal"), a, ["id"]);
      return update("personal", {
        ...x,
        ...(n === "complete" ? { done: true } : { date: validDate(b) }),
      });
    }
    case "event":
      check(/^([01]\d|2[0-3]):[0-5]\d$/.test(b), "Podaj godzinę GG:MM");
      return update("event", { date: validDate(a), hour: b, title: c });
    case "agenda": {
      const when = validDate(a || day());
      return lines(
        [
          ...all("event"),
          ...all("personal").filter((x) => !x.done),
          ...open.filter((t) => t.who === u.id),
        ]
          .filter((x) => x.date === when)
          .sort((a, b) => (a.hour || "").localeCompare(b.hour || "")),
        (x) => (x.hour || x.key || "Prywatne") + " · " + x.title,
      );
    }
    case "focus":
      return setPref({ timer: { start: now, limit: num(a, 1, 1439) * 60000 } });
    case "timer":
    case "pause":
    case "resume":
    case "resettime": {
      const t = pref.timer || {},
        value = (t.value || 0) + (t.start ? now - t.start : 0);
      if (n === "timer")
        return (
          (t.start ? "Aktywny" : "Zatrzymany") +
          " · " +
          (t.limit ? "pozostało " : "upłynęło ") +
          Math.floor((t.limit ? Math.max(0, t.limit - value) : value) / 1000) +
          " s"
        );
      if (n === "resettime") return setPref({ timer: {} });
      check(n === "pause" ? t.start : !t.start, "Stoper jest już w tym stanie");
      return setPref({
        timer: { value, start: n === "pause" ? 0 : now, limit: t.limit || 0 },
      });
    }
    case "sound":
      check(["on", "off"].includes(a), "Wybierz on lub off");
      return setPref({ sound: a === "on" });
    case "volume":
      return setPref({ vol: num(a, 0, 100) / 100 });
    case "accent":
      check(/^#[a-f0-9]{6}$/i.test(a), "Podaj kolor #RRGGBB");
      return setPref({ accent: a });
    case "density":
      check(["compact", "normal"].includes(a), "Wybierz compact lub normal");
      return setPref({ compact: a === "compact" });
    case "theme":
      check(
        ["group", "dark", "light"].includes(a),
        "Wybierz group, dark lub light",
      );
      return setPref({ theme: a, themeRevision: org.themeRevision || 0 });
    case "summary":
      return (
        org.title +
        " · " +
        users.length +
        " kont · " +
        projects.length +
        " projektów · " +
        open.length +
        " otwartych zadań · " +
        queue.length +
        " aktywnych spraw"
      );
    case "capacity":
      return load(open);
    case "throughput":
      return lines(
        Array.from({ length: days() }, (_, i) => day(-i)),
        (d) =>
          d +
          " · " +
          tasks.filter(
            (t) =>
              t.doneAt && new Date(t.doneAt).toLocaleDateString("sv-SE") === d,
          ).length,
      );
    case "priorities":
      return counts(open, levels, "priority");
    case "deskstats":
      return (
        counts(tickets, ticketStates, "status") +
        "\nPrzekroczenia w kolejce: " +
        queue.filter((t) => remaining(t) < 0).length
      );
    default:
      throw Error("Nieobsługiwane polecenie");
  }
}
