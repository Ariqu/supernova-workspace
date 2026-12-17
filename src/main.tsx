import { Workspace } from "./Workspace";
import { profileName } from "../spaces.mjs";
import { sla } from "../sla.mjs";
import DOMPurify from "dompurify";
import {
  lazy,
  Suspense,
  useState as S,
  useEffect as E,
  useMemo,
  useRef as R,
  createContext,
  useContext,
} from "react";
import { createRoot } from "react-dom/client";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
import { Button } from "../node_modules/@openuidev/react-ui/dist/components/Button/Button";
import { Input } from "../node_modules/@openuidev/react-ui/dist/components/Input/Input";
import "@openuidev/react-ui/styles/button.css";
import "@fontsource-variable/inter";
import {
  stages,
  levels,
  people,
  roles,
  mail,
  day,
  services,
  ticketStates,
} from "../seed.mjs";
import {
  PanelLeft,
  Search,
  Bell,
  Plus,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Settings,
  CalendarDays,
  ChartNoAxesCombined,
  CheckCheck,
  Columns3,
  List,
  SlidersHorizontal,
  MoreHorizontal,
  X,
  LogOut,
  Check,
  ArrowUp,
  ArrowDown,
  Equal,
  ChevronsUp,
  MessageSquare,
  Calendar,
  Palette,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Activity,
  Inbox,
  Trash2,
  Send,
  GitCommitHorizontal,
  ArrowRight,
  Copy,
  Clock3,
  ListChecks,
  UserRound,
} from "lucide-react";
import "./style.css";
import {
  LivePanel,
  MyWork,
  TodoHub,
  FocusButton,
  blocked,
  elapsedFocus,
  duration,
} from "./Work";
import { Planner, Dependencies, Processes, Intake } from "./Operations";
import { templateFor } from "../workflow.mjs";
import { FolderTree, Table2, GanttChart, Sparkles } from "lucide-react";
import {
  AdminConsole,
  SettingsPage,
  Desk,
  Mailbox,
  Invitations,
} from "./Panels";
import "./workspace.css";
import {
  visit as openRecord,
  Sidebar,
  ToolActions,
  Boundary,
  Extra,
  extraViews,
  Dock,
  inspector,
  Inspector,
} from "./Shell";
import { risk } from "../workflow.mjs";
const TodoPage = lazy(() =>
  import("./Organization").then((m) => ({ default: m.TodoPage })),
);
const Landing = lazy(() =>
  import("./Landing").then((m) => ({ default: m.Landing })),
);
const C = createContext<any>(null),
  use = () => useContext(C);
const fmt = (n: any) =>
    new Date(n).toLocaleDateString("pl", { day: "numeric", month: "short" }),
  dt = (n) =>
    new Date(n).toLocaleString("pl", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
const icon = [ArrowDown, Equal, ArrowUp, ChevronsUp];
const colors = ["#5f91fa", "#f4ac31", "#f57946", "#f14e67"];
const tags = {
  Design: 0,
  Backend: 1,
  "UX/UI": 2,
  QA: 3,
  Content: 4,
  Motion: 5,
  Frontend: 2,
};
const hues = [265, 211, 324, 32, 175, 15];
function Tag({ text }) {
  return (
    <span className="tag" style={{ "--h": hues[tags[text] ?? 0] } as any}>
      {text}
    </span>
  );
}
function Priority({ n }) {
  const I = icon[n] || Equal;
  return (
    <span title={levels[n]}>
      <I size={16} color={colors[n]} strokeWidth={2.8} />
    </span>
  );
}
function Avatar({ user, size = 28 }: any) {
  if (!user) return <UserRound size={size} />;
  const i = user.avatar % 6,
    skin = ["#ffcca5", "#d7936b", "#ffcfaf", "#c4865a", "#f7ba91", "#ffc599"][
      i
    ],
    hair = ["#392334", "#221a2b", "#a94d27", "#43261d", "#1b1b32", "#a26433"][
      i
    ];
  return (
    <svg
      className="avatar"
      style={{ width: size, height: size }}
      viewBox="0 0 48 48"
    >
      <title>{user.name}</title>
      <rect
        width="48"
        height="48"
        fill={
          ["#f5c2df", "#bedaff", "#ffe3a3", "#b2e3dc", "#c7bfff", "#cce4fa"][i]
        }
      />
      <rect
        x="9"
        y="5"
        width="30"
        height={i % 2 ? 24 : 38}
        rx="14"
        fill={hair}
      />
      <ellipse
        cx="24"
        cy="50"
        rx="19"
        ry="14"
        fill={
          ["#7c4dcc", "#264374", "#ff7e42", "#246859", "#212036", "#4a63be"][i]
        }
      />
      <path d="M20 30v9q4 4 8 0v-9" fill={skin} />
      <rect x="12" y="10" width="24" height="26" rx="12" fill={skin} />
      <path
        d={
          i % 2
            ? "M10 19 Q9 0 30 6Q40 7 37 21L31 14Q23 19 10 16"
            : "M10 24Q4 6 25 5Q42 6 37 24Q30 19 26 12Q20 21 10 24"
        }
        fill={hair}
      />
      <g fill="#321f2a">
        <circle cx="19" cy="23" r="1.45" />
        <circle cx="29" cy="23" r="1.45" />
      </g>
      <path
        d="M21 29q3 3 6 0"
        fill="none"
        stroke="#873d36"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {i === 3 && (
        <g stroke="black" fill="none">
          <circle cx="19" cy="23" r="4" />
          <circle cx="29" cy="23" r="4" />
        </g>
      )}
    </svg>
  );
}
function Art({ type = "wave" }) {
  return (
    <div className={"art " + type}>
      {type === "tiles" ? (
        <>
          <b>Aa</b>
          <div>
            {["#fff", "#e1d7ff", "#b4a1ff", "#8654fa", "#5035ac"].map((c) => (
              <i key={c} style={{ background: c }} />
            ))}
          </div>
        </>
      ) : type === "audio" ? (
        <>
          {Array.from({ length: 72 }, (_, i) => (
            <i
              key={i}
              style={{
                height:
                  6 +
                  Math.abs(Math.sin(i * 0.18) * Math.cos(i * 0.83) * 72) +
                  "%",
              }}
            />
          ))}
        </>
      ) : (
        <svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 130 }, (_, i) => (
            <path
              key={i}
              d={`M-12 ${40 + i * 0.63} C90 ${-155 + i * 2.7} 180 ${275 - i * 1.7} 340 ${-40 + i * 0.65}`}
              stroke={`hsl(${262 - i * 0.33} 95% ${44 + Math.sin(i * 0.065) * 25 + i * 0.23}%)`}
              strokeWidth="1.8"
              fill="none"
            />
          ))}
          {Array.from({ length: 80 }, (_, i) => (
            <path
              key={i}
              d={`M-20 ${109 + i} Q80 ${-48 + i * 1.42} 205 ${144 + i * 0.3} T350 34`}
              stroke={`hsl(${282 - i * 0.36} 100% ${84 - i * 0.82}%)`}
              strokeWidth="1.6"
              fill="none"
            />
          ))}
        </svg>
      )}
    </div>
  );
}
let audio: AudioContext;
function tone(kind = "ok", vol = 0.24) {
  try {
    audio ??= new AudioContext();
    audio.resume();
    (kind === "assign"
      ? [660, 988]
      : kind === "message"
        ? [880, 784]
        : kind === "ticket"
          ? [587, 740, 880]
          : kind === "error"
            ? [440, 330]
            : kind === "warning"
              ? [523, 494]
              : kind === "upload"
                ? [740, 988]
                : kind === "bell"
                  ? [587, 880, 1175]
                  : kind === "done"
                    ? [523, 659, 784]
                    : [660, 880]
    ).forEach((f, i) => {
      const osc = audio.createOscillator(),
        gain = audio.createGain(),
        t = audio.currentTime + i * 0.088;
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(
        Math.max(0.0001, vol * 0.34),
        t + 0.009,
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  } catch {}
}
const clock = (n: number) =>
  [3600, 60, 1]
    .map((s, i) =>
      String(Math.floor(Math.max(0, n) / (1000 * s)) % (i ? 60 : 1e6)).padStart(
        2,
        "0",
      ),
    )
    .join(":");
function App() {
  const [data, set] = S<any>(),
    [transfer, setTransfer] = S<any>(),
    [busy, Busy] = S(""),
    [presence, Presence] = S<any>({}),
    [route, Route] = S({ i: 0, items: [{ v: "Tablica", id: "" }] }),
    [terminal, showTerminal] = S(false),
    [todoTarget, setTodoTarget] = S(""),
    [view, V] = S("Tablica"),
    [pid, P] = S(""),
    [modal, M] = S<any>(),
    [error, err] = S(""),
    [toast, T] = S<any>(),
    [island, I] = S(-1),
    [groupTab, GroupTab] = S(false),
    [mapTarget, MapTarget] = S<any>(),
    [side, B] = S(innerWidth < 960),
    [query, Q] = S(""),
    [filter, F] = S(""),
    [priority, H] = S(""),
    [due, selectDue] = S(""),
    [order, sortBy] = S(""),
    [pop, D] = S(""),
    [commits, G] = S<any>([]);
  const timer = R<any>(0),
    old = R(""),
    latest = R<any>({}),
    seq = R(0),
    lastApplied = R(0),
    seenRevision = R(""),
    accountId = R("");
  const rows: any[] = data?.rows || [],
    all = (k: string) => rows.filter((r) => r.kind === k),
    index = useMemo(() => new Map(rows.map((r) => [r.id, r])), [rows]),
    get = (id: string) => index.get(id),
    me = get(data?.me),
    company = get(me?.org),
    projects = all("project").sort((a, b) => a.at - b.at),
    p = projects.find((x) => x.id === pid) || projects[0],
    users = all("user").sort((a, b) => a.avatar - b.avatar),
    saved = all("prefs")[0]?.data || {},
    theme =
      (saved.themeRevision || 0) === (company?.themeRevision || 0)
        ? (saved.theme ??
          (typeof saved.dark === "boolean"
            ? saved.dark
              ? "dark"
              : "light"
            : "group"))
        : "group",
    prefs = {
      ...saved,
      theme,
      dark:
        theme === "group"
          ? company?.defaultTheme === "default_black"
          : theme === "dark",
    },
    notices = all("notice").sort((a, b) => b.at - a.at),
    notes = notices.filter((n) => !n.archived),
    unread = notes.filter((x) => !x.read).length,
    admin = roles.slice(0, 2).includes(me?.role),
    agent = admin || me?.role === roles[2],
    write = me?.role !== roles[4],
    canWrite = (project) =>
      write && (admin || project?.members?.[me?.id] !== roles[4]);
  latest.current = prefs;
  function flash(title, body = "", kind = "ok", target: any = "") {
    if (
      ["bell", "warning", "assign", "message"].includes(kind) &&
      (latest.current.quiet ||
        latest.current.focusMode ||
        me?.availability === "Nie przeszkadzać")
    )
      return;
    T({
      title,
      body,
      target: typeof target === "string" ? target : "",
      undo: typeof target === "function" ? target : null,
      kind,
    });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => T(null), 3200);
    if (
      latest.current.sound !== false &&
      latest.current["sound_" + kind] !== false &&
      !latest.current.focusMode &&
      (["bell", "warning", "assign", "message"].includes(kind) ||
        latest.current.feedback !== false)
    )
      tone(kind, latest.current.vol);
  }
  function download(file) {
    if (transfer) return;
    const xhr = new XMLHttpRequest();
    xhr.open("GET", "/api/file/" + encodeURIComponent(file.id));
    xhr.responseType = "blob";
    const cancel = () => xhr.abort(),
      fail = () => {
        setTransfer(null);
        err("Nie udało się pobrać pliku.");
      };
    const update = (percent) =>
      setTransfer({ title: "Pobieranie " + file.name, percent, cancel });
    update(0);
    xhr.onabort = () => setTransfer(null);
    xhr.onerror = fail;
    xhr.onprogress = (e) => {
      if (e.lengthComputable) update(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status !== 200) return fail();
      setTransfer(null);
      const url = URL.createObjectURL(xhr.response),
        link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 20000);
      flash("Pobrano plik", file.name, "upload");
    };
    xhr.send();
  }
  function upload(name, content) {
    return new Promise((ok) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api");
      xhr.setRequestHeader("Content-Type", "application/json");
      const cancel = () => xhr.abort();
      const end = (result, message = "") => {
        setTransfer(null);
        if (message) err(message);
        ok(result);
      };
      setTransfer({ title: "Przesyłanie " + name, percent: 0, cancel });
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable)
          setTransfer({
            title: "Przesyłanie " + name,
            percent: Math.round((e.loaded / e.total) * 100),
            cancel,
          });
      };
      xhr.onabort = () => end(null);
      xhr.onerror = () => end(null, "Błąd połączenia");
      xhr.onload = () => {
        try {
          const d = JSON.parse(xhr.responseText);
          if (!d?.file) return end(null, d?.error || "Załącznik niedostępny");
          end(d.file);
          flash("Przesłano plik", name, "upload");
        } catch {
          end(null, "Błąd przesyłania");
        }
      };
      xhr.send(JSON.stringify({ op: "upload", name, content }));
    });
  }
  async function call(op: string, body: any = {}, msg = "") {
    const index = ++seq.current;
    const wait = setTimeout(
      () => Busy(op === "state" ? "Synchronizuję dane…" : "Zapisuję zmiany…"),
      380,
    );
    try {
      const res = await fetch("/api", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...body,
            op,
            ...(["state", "prefs"].includes(op)
              ? { rev: seenRevision.current, account: accountId.current }
              : {}),
          }),
        }),
        d = await res.json();
      if (d?.error) throw Error(d.error);
      if (op === "testAutomation") return d;
      if (d?.unchanged) return true;
      if (index >= lastApplied.current) {
        lastApplied.current = index;
        seenRevision.current = d?.rev || "";
        accountId.current = d?.me || "";
        if (d?.preference) {
          set((prev) =>
            prev?.me === d.me
              ? {
                  ...prev,
                  rev: d.rev,
                  rows: [
                    ...prev.rows.filter((r) => r.id !== d.preference.id),
                    d.preference,
                  ],
                }
              : prev,
          );
        } else set(d);
      } else if (!d) return false;
      if (op === "console") {
        if (!d) throw Error("Sesja wygasła");
        return { output: d.output };
      }
      if (!d) {
        showTerminal(false);
        old.current = "";
        M(null);
        I(-1);
        T(null);
        transfer?.cancel();
        setTransfer(null);
        P("");
        B(innerWidth < 960);
        GroupTab(false);
        Route({ i: 0, items: [{ v: "Tablica", id: "" }] });
        V("Tablica");
        F("");
        Q("");
        G([]);
        D("");
        H("");
        selectDue("");
        sortBy("");
      }
      if (msg)
        flash(
          msg,
          "",
          op === "submit" || op === "ticket"
            ? "ticket"
            : body.status === 3
              ? "done"
              : "ok",
          d?.saved || "",
        );
      if (op !== "state") err("");
      return d?.saved ? { saved: d.saved } : true;
    } catch (e) {
      if (me) flash("Nie udało się zapisać", e.message, "error");
      if (op === "console") return { error: e.message };
      err(
        e.message === "Failed to fetch"
          ? "Brak połączenia z serwerem"
          : e.message,
      );
      return false;
    } finally {
      clearTimeout(wait);
      Busy("");
    }
  }
  E(() => {
    call("state");
    const width = matchMedia("(max-width:959px)");
    const resize = () => B(width.matches);
    width.addEventListener("change", resize);
    return () => width.removeEventListener("change", resize);
  }, []);
  E(() => {
    if (!me) return;
    const es = new EventSource("/live");
    let pending;
    es.onmessage = (e) => {
      clearTimeout(pending);
      pending = setTimeout(() => {
        if (e.data !== seenRevision.current) call("state");
      }, 90);
    };
    es.onopen = () => Busy("");
    es.onerror = () => Busy("Ponawiam połączenie…");
    es.addEventListener("presence", (e: any) => {
      const entry = JSON.parse(e.data);
      Presence((prev) => ({
        ...prev,
        [entry.by]: { ...entry, seen: Date.now() },
      }));
    });
    const beat = () => {
      Presence((prev) =>
        Object.fromEntries(
          Object.entries<any>(prev).filter(
            ([_, p]) => Date.now() - p.seen < 45000,
          ),
        ),
      );
      fetch("/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op: "presence" }),
      }).catch(() => {});
    };
    beat();
    const loop = setInterval(beat, 18000);
    const refresh = () => call("state");
    window.addEventListener("focus", refresh);
    return () => {
      es.close();
      clearTimeout(pending);
      clearInterval(loop);
      Presence({});
      window.removeEventListener("focus", refresh);
    };
  }, [me?.id]);
  E(() => {
    let n = notices[0];
    if (me && old.current && n && !n.read && n.id !== old.current)
      flash(
        n.title,
        n.body,
        /SLA/.test(n.title)
          ? "warning"
          : /przydziel|przypis/i.test(n.title)
            ? "assign"
            : /komentarz|wiadomość/i.test(n.title)
              ? "message"
              : "bell",
        n.target,
      );
    old.current = me ? n?.id || "-" : "";
  }, [notices[0]?.id, me?.id]);
  E(() => {
    G([]);
    if (!p?.repo || !/^[-\w.]+\/[-\w.]+$/.test(p.repo)) return;
    const c = new AbortController();
    fetch("https://api.github.com/repos/" + p.repo + "/commits?per_page=30", {
      signal: c.signal,
    })
      .then((r) => r.json())
      .then((list) => G(Array.isArray(list) ? list : null))
      .catch(() => {
        if (!c.signal.aborted) G(null);
      });
    return () => c.abort();
  }, [p?.repo]);
  E(() => {
    if (
      me &&
      !company?.needsSetup &&
      [
        "Pulpit",
        "To Do",
        "Moja praca",
        "Zgłoś sprawę",
        "Mapa struktur",
        "Skrzynka",
      ].includes(prefs.startView)
    )
      go(prefs.startView);
  }, [me?.id]);
  function pref(k, v) {
    call("prefs", {
      data: {
        [k]: v,
        ...(k === "theme" ? { themeRevision: company.themeRevision || 0 } : {}),
      },
    });
  }
  function open(kind: string, row: any = {}) {
    if (row.id && get(row.id) && !["fill", "search"].includes(kind))
      pref(
        "recent",
        [row.id, ...(prefs.recent || []).filter((i) => i !== row.id)].slice(
          0,
          30,
        ),
      );
    if (kind === "teamTodo") {
      go("To Do");
      setTodoTarget(row.id);
      return;
    }
    if (innerWidth < 960) B(true);
    D("");
    I(-1);
    M({ kind, row });
    err("");
  }
  function go(v: string, id?: string, history = false) {
    if (!history && (view !== v || (id && id !== pid)))
      Route((prev) => {
        const items = [
          ...prev.items.slice(0, prev.i + 1),
          { v, id: id || p?.id || "" },
        ].slice(-50);
        return { items, i: items.length - 1 };
      });
    document.querySelector(".scroll")?.scrollTo(0, 0);
    if (id) P(id);
    setTodoTarget("");
    GroupTab(false);
    MapTarget(null);
    V(v);
    M(null);
    I(-1);
    D("");
    F("");
    H("");
    selectDue("");
    sortBy("");
    Q("");
    if (innerWidth < 960) B(true);
  }
  E(() => {
    if (!admin) showTerminal(false);
  }, [admin]);
  E(() => {
    const key = (e: KeyboardEvent) => {
      if (!me || company?.needsSetup) return;
      if (e.ctrlKey && (e.code === "Backquote" || e.key === "\x60")) {
        e.preventDefault();
        if (!admin) {
          err("Konsola jest dostępna dla administratorów i właściciela.");
          return;
        }
        if (!e.repeat) {
          I(-1);
          D("");
          showTerminal((v) => !v);
        }
        return;
      }
      if (terminal) {
        if (e.key === "Escape") showTerminal(false);
        return;
      }
      if (modal && e.key !== "Escape") return;
      if (
        !modal &&
        island < 0 &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(
          document.activeElement.tagName,
        )
      ) {
        if (e.key.toLowerCase() === "n" && view === "Procesy") {
          e.preventDefault();
          open("ticket");
        } else if (e.key.toLowerCase() === "n" && view === "To Do") {
          e.preventDefault();
          open("personal", { date: day() });
        } else if (e.key.toLowerCase() === "n" && canWrite(p)) {
          e.preventDefault();
          open("task");
        }
        if (e.key.toLowerCase() === "i") go("Skrzynka");
      }
      if (e.key === "Escape") {
        M(null);
        I(-1);
        D("");
        err("");
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open("search");
      }
      if (e.ctrlKey && e.code === "Space") {
        e.preventDefault();
        I((n) => (n < 0 ? (prefs.firstTab ?? 0) : -1));
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [terminal, admin, me, modal, island, p, prefs.firstTab, view]);
  const tasks = all("task")
      .filter((t) => t.project === p?.id)
      .sort((a, b) => b.key.localeCompare(a.key, undefined, { numeric: true })),
    list = tasks
      .filter(
        (t) =>
          (!filter || t.who === filter) &&
          (!priority || t.priority === +priority) &&
          (!due ||
            (t.status !== 3 &&
              (due === "late"
                ? t.date && t.date < day()
                : due === "today"
                  ? t.date === day()
                  : due === "week"
                    ? t.date >= day() && t.date <= day(7)
                    : !t.date))) &&
          (t.key + " " + t.title + " " + t.tag)
            .toLowerCase()
            .includes(query.toLowerCase()),
      )
      .sort((a, b) =>
        order === "priority"
          ? b.priority - a.priority
          : order === "due"
            ? (a.date || "9999").localeCompare(b.date || "9999")
            : order === "name"
              ? a.title.localeCompare(b.title, "pl")
              : 0,
      );
  const ctx = {
    transfer,
    upload,
    download,
    side,
    B,
    busy,
    presence,
    todoTarget,
    groupTab,
    mapTarget,
    MapTarget,
    setTodoTarget,
    call,
    open,
    go,
    me,
    company,
    all,
    get,
    users,
    admin,
    agent,
    write,
    p,
    prefs,
    pref,
    notes,
    notices,
    canWrite,
    error,
    err,
    showTerminal,
    unread,
    projects,
    view,
    tasks,
    list,
    I,
    island,
    toast,
    T,
    flash,
    M,
    commits,
    mode: data?.mode,
    integrations: data?.integrations,
  };
  const tabs = [
    ["Tablica", Columns3],
    ["Lista", List],
    ["Kalendarz", CalendarDays],
    ["Harmonogram", GanttChart],
    ["Raporty", ChartNoAxesCombined],
    ["Tabela", Table2],
    ["Struktura", FolderTree],
    ["Aktywność", Activity],
  ] as const;
  const project = tabs.some(([v]) => v === view);
  const nav = (name, Icon, n: any = null) => (
    <button className={view === name ? "active" : ""} onClick={() => go(name)}>
      <Icon />
      {name}
      {n}
    </button>
  );
  const add = () =>
    view === "To Do"
      ? open("personal", { date: day() })
      : view === "Service Desk"
        ? go("Zgłoś sprawę")
        : ["Strony", "WORLD"].includes(view)
          ? open("post", { world: view === "WORLD" })
          : view === "Zespół"
            ? open("user")
            : open("task", { status: 0 });
  const can =
    extraViews.includes(view) ||
    ["Incydenty", "Akceptacje", "SLA", "Moje zgłoszenia"].includes(view) ||
    view === "Ustawienia" ||
    view === "Skrzynka" ||
    view === "Procesy"
      ? false
      : view === "Zespół"
        ? admin
        : view === "To Do" ||
          view === "Service Desk" ||
          (["Strony", "WORLD"].includes(view) ? write : canWrite(p));
  return (
    <C.Provider value={ctx}>
      <MotionConfig reducedMotion={prefs.reduce ? "always" : "user"}>
        <div
          className={
            "app " +
            (prefs.solid ? "solid " : "") +
            (prefs.focusMode ? "focus-mode " : "") +
            (prefs.compact ? "compact " : "") +
            (prefs.reduce ? "reduce " : "") +
            (prefs.dark ? "dark " : "") +
            (side ? "closed" : "")
          }
          style={
            {
              "--bg": prefs.bg || "",
              "--accent": prefs.accent || "",
              "--limit": (prefs.limit || 1500) + "px",
              "--text-size": (prefs.textSize || 14) + "px",
              "--inspector-size": (prefs.inspectorWidth || 560) + "px",
              "--radius": (prefs.radius ?? 14) + "px",
            } as any
          }
          onClick={() => D("")}
          onPointerDown={() => {
            try {
              audio ??= new AudioContext();
              audio.resume();
            } catch {}
          }}
        >
          {data === undefined ? (
            <div className="center">Supernova…</div>
          ) : !me ? (
            <Suspense fallback={<div className="center">Supernova…</div>}>
              <Landing Auth={Login} />
            </Suspense>
          ) : company.needsSetup ? (
            <Workspace ctx={ctx} initial />
          ) : (
            <>
              {!side && (
                <div className="shade mobile" onClick={() => B(true)} />
              )}
              <aside style={{ width: prefs.sidebarWidth || 236 }}>
                <div className="brand">
                  <img src="/mark.svg" />
                  Supernova
                  <button
                    className="ico"
                    onClick={() => B(true)}
                    title="Zwiń menu"
                  >
                    <PanelLeft />
                  </button>
                </div>
                <button
                  className="workspace"
                  title={"Ustawienia grupy · " + company.title}
                  onClick={() => {
                    go("Ustawienia");
                    GroupTab(true);
                  }}
                >
                  <b className="logo">{company.title[0]}</b>
                  <span>
                    {company.title}
                    <small>
                      {profileName(company.groupType)} · {users.length} os.
                    </small>
                  </span>
                  <ChevronDown />
                </button>
                <Sidebar ctx={ctx} project={project} />
                {nav("Ustawienia", Settings)}
                <button className="account" onClick={() => open("account")}>
                  <Avatar user={me} size={34} />
                  <span>
                    {me.name}
                    <small>{me.role}</small>
                  </span>
                  <MoreHorizontal />
                </button>
              </aside>
              <main>
                <header>
                  <div>
                    {side && (
                      <button className="ico" onClick={() => B(false)}>
                        <PanelLeft />
                      </button>
                    )}
                    <div className="history-nav">
                      {[-1, 1].map((n) => (
                        <button
                          key={n}
                          className="ico"
                          aria-label={n === 1 ? "Dalej" : "Wstecz"}
                          disabled={!route.items[route.i + n]}
                          onClick={() => {
                            const i = route.i + n;
                            Route({ ...route, i });
                            go(route.items[i].v, route.items[i].id, true);
                          }}
                        >
                          {n === 1 ? <ChevronRight /> : <ChevronLeft />}
                        </button>
                      ))}
                    </div>
                    <button className="search" onClick={() => open("search")}>
                      <Search />
                      <span>Szukaj</span>
                      <kbd>Ctrl K</kbd>
                    </button>
                  </div>
                  <Island />
                  <div>
                    <button
                      className="ico"
                      title="Powiadomienia"
                      onClick={() => I(1)}
                    >
                      <Bell />
                      {unread > 0 && <em />}
                    </button>
                    <ToolActions ctx={ctx} />
                    <button className="profile" onClick={() => open("account")}>
                      <Avatar user={me} size={32} />
                    </button>
                  </div>
                </header>
                <section
                  className="work"
                  style={
                    prefs.bg
                      ? ({
                          "--bg":
                            "color-mix(in srgb," +
                            prefs.bg +
                            " 29%,var(--paper))",
                          "--lane":
                            "color-mix(in srgb," +
                            prefs.bg +
                            " 16%,var(--pale))",
                        } as any)
                      : {}
                  }
                >
                  {data?.apiVersion !== 4 && (
                    <div role="alert" className="version-alert">
                      Działa starszy serwer. Aby zapisywać nowe pola i korzystać
                      z procesów, zatrzymaj poprzednią Supernovę klawiszami
                      Ctrl+C w oknie serwera i otwórz START.cmd.
                    </div>
                  )}
                  <div className="crumb">
                    <span>{company.title}</span>
                    <ChevronRight />
                    {project ? p.title + " / " : ""}
                    {view}
                  </div>
                  <div className="heading">
                    {project && (
                      <b
                        className={
                          "projectIcon big i" + (projects.indexOf(p) % 4)
                        }
                      >
                        {p.title[0]}
                      </b>
                    )}
                    <h1>{project ? p.title : view}</h1>
                    {project && admin && p.org === me.org && (
                      <button
                        className="ico"
                        title="Edytuj projekt"
                        onClick={() => open("project", p)}
                      >
                        <ChevronDown />
                      </button>
                    )}
                    <div className="spacer" />
                    {can && (
                      <Button
                        aria-label="Dodaj"
                        className="primary"
                        onClick={add}
                      >
                        <Plus />
                        {{
                          Zespół: "Dodaj osobę",
                          "To Do": "Dodaj prywatne",
                          "Service Desk": "Nowe zgłoszenie",
                          Strony: "Nowa strona",
                          WORLD: "Nowy wpis",
                        }[view] || "Dodaj zadanie"}
                      </Button>
                    )}
                  </div>
                  {project && (
                    <div className="tabs">
                      {tabs.map(([v, A]) => (
                        <button
                          key={v}
                          className={v === view ? "sel" : ""}
                          onClick={() => go(v)}
                        >
                          <A />
                          {v}
                        </button>
                      ))}
                    </div>
                  )}
                  {["Tablica", "Lista"].includes(view) && (
                    <div className="toolbar">
                      <div className="find">
                        <Search />
                        <input
                          placeholder="Szukaj zadań…"
                          value={query}
                          onChange={(e) => Q(e.target.value)}
                        />
                      </div>
                      <div className="faces">
                        {users.slice(0, 4).map((u) => (
                          <button
                            className={filter === u.id ? "chosen" : ""}
                            title={u.name}
                            key={u.id}
                            onClick={() => F(filter === u.id ? "" : u.id)}
                          >
                            <Avatar user={u} size={30} />
                          </button>
                        ))}
                        {users.length > 4 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              D("filter");
                            }}
                          >
                            +{users.length - 4}
                          </button>
                        )}
                      </div>
                      <div className="spacer" />
                      <button
                        className={
                          "outline " +
                          (filter || priority || due || order ? "active" : "")
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          D(pop ? "" : "filter");
                        }}
                      >
                        <SlidersHorizontal />
                        Filtry{(filter || priority || due || order) && " •"}
                      </button>
                      <button
                        className="outline"
                        title="Wygląd"
                        onClick={() => go("Ustawienia")}
                      >
                        <Palette />
                        <span>Widok</span>
                      </button>
                      {pop && (
                        <div
                          className="popover stack"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <strong>Filtruj zadania</strong>
                          <select
                            value={filter}
                            onChange={(e) => F(e.target.value)}
                          >
                            <option value="">Wszystkie osoby</option>
                            {users.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={priority}
                            onChange={(e) => H(e.target.value)}
                          >
                            <option value="">Każdy priorytet</option>
                            {levels.map((x, i) => (
                              <option key={x} value={i}>
                                {x}
                              </option>
                            ))}
                          </select>
                          <select
                            aria-label="Termin zadania"
                            value={due}
                            onChange={(e) => selectDue(e.target.value)}
                          >
                            <option value="">Dowolny termin</option>
                            <option value="late">Zaległe</option>
                            <option value="today">Na dziś</option>
                            <option value="week">Do 7 dni</option>
                            <option value="none">Bez terminu</option>
                          </select>
                          <select
                            aria-label="Sortowanie kart"
                            value={order}
                            onChange={(e) => sortBy(e.target.value)}
                          >
                            <option value="">Według numeru</option>
                            <option value="due">Najbliższy termin</option>
                            <option value="priority">
                              Najwyższy priorytet
                            </option>
                            <option value="name">Alfabetycznie</option>
                          </select>
                          <div className="row">
                            <button onClick={() => F(me.id)}>Tylko moje</button>
                            <button onClick={() => D("")}>Gotowe</button>
                          </div>
                          <button
                            onClick={() => {
                              selectDue("");
                              sortBy("");
                              Q("");
                              F("");
                              H("");
                              D("");
                            }}
                          >
                            Wyczyść
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="scroll">
                    <Boundary key={view + pid}>
                      {view === "Tablica" ? (
                        <Board />
                      ) : (
                        <Page key={view + pid} />
                      )}
                    </Boundary>
                  </div>
                </section>
              </main>
              <Dock ctx={ctx} />
              {terminal && admin && (
                <AdminConsole ctx={ctx} close={() => showTerminal(false)} />
              )}
              <AnimatePresence mode="wait">
                {modal &&
                  (inspector(modal.kind, modal.row) ? (
                    <Inspector
                      key={modal.kind + modal.row.id}
                      ctx={ctx}
                      modal={modal}
                    />
                  ) : (
                    <Modal key={modal.kind + modal.row.id} {...modal} />
                  ))}
              </AnimatePresence>
            </>
          )}
          {error && (me || data === undefined) && (
            <button className="error" onClick={() => err("")}>
              {error}
              <X />
            </button>
          )}
        </div>
      </MotionConfig>
    </C.Provider>
  );
}
function Login({ mode, change, title }) {
  const { call, error, err } = use(),
    [demo, show] = S(false),
    [busy, B] = S(false);
  E(() => {
    err("");
    fetch("/mode")
      .then((r) => r.json())
      .then((d) => show(d.demo))
      .catch(() => {});
  }, []);
  return (
    <div className="auth-panel stack">
      <img src="/mark.svg" alt="" />
      <h2>{title}</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          B(true);
          await call(mode, {
            ...Object.fromEntries(new FormData(e.currentTarget)),
            setup: mode === "register",
          });
          B(false);
        }}
        className="stack"
      >
        {mode === "join" && (
          <label>
            Kod od administratora grupy
            <input
              name="code"
              required
              placeholder="Jednorazowy kod zaproszenia"
            />
          </label>
        )}
        {mode !== "login" && (
          <label>
            Imię i nazwisko
            <input name="name" autoComplete="name" required maxLength={150} />
          </label>
        )}
        <label>
          Adres e-mail
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          Hasło
          <input
            type="password"
            name="password"
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            minLength={8}
            required
            placeholder="Minimum 8 znaków"
          />
        </label>
        {error && (
          <p role="alert" className="auth-error">
            {error}
          </p>
        )}
        <button disabled={busy} className="primary">
          {title}
          <ArrowRight />
        </button>
      </form>
      <div className="row auth-options">
        {[
          ["login", "Zaloguj się"],
          ["register", "Zarejestruj się"],
          ["join", "Dołącz do grupy"],
        ]
          .filter(([k]) => k !== mode)
          .map(([k, t]) => (
            <button key={k} onClick={() => change(k)}>
              {t}
            </button>
          ))}
      </div>
      {mode === "login" && demo && (
        <>
          <small>KONTA DEMO · LUMO STUDIO</small>
          <div className="demo">
            {people.map((name, i) => (
              <button
                disabled={busy}
                key={i}
                onClick={() =>
                  call("login", { email: mail(i), password: "Lumo!2026" })
                }
              >
                <Avatar user={{ name, avatar: i }} />
                <span>
                  {name}
                  <small>{roles[[0, 2, 3, 1, 3, 4][i]]}</small>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
function Board() {
  const { list, open, canWrite, p, call, get } = use(),
    write = canWrite(p),
    [drag, A] = S(-1);
  return (
    <div className="board">
      {stages.map((s, i) => {
        const col = list.filter((t) => t.status === i);
        return (
          <div
            key={s}
            onDragOver={(e) => {
              e.preventDefault();
              A(i);
            }}
            onDrop={(e) => {
              e.preventDefault();
              A(-1);
              let t = get(e.dataTransfer.getData("text/plain"));
              if (
                write &&
                t?.kind === "task" &&
                t.project === p.id &&
                i !== t.status
              )
                call(
                  "task",
                  { ...t, status: i },
                  "Przeniesiono do „" + s + "”",
                );
            }}
            className={"lane " + (drag === i ? "over" : "")}
          >
            <div className="laneTitle">
              <i className={"dot d" + i} />
              {s}
              <small>{col.length}</small>
              <div className="spacer" />
              {write && (
                <button
                  className="ico"
                  title={"Dodaj do " + s}
                  onClick={() => open("task", { status: i })}
                >
                  <Plus />
                </button>
              )}
            </div>
            {col.map((t) => (
              <Card t={t} key={t.id} stop={() => A(-1)} />
            ))}
            {write && (
              <button
                className="more"
                onClick={() => open("task", { status: i })}
              >
                <Plus />
                Dodaj zadanie
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
function Card({ t, stop }) {
  const { get, open, canWrite, p, prefs } = use(),
    write = canWrite(p),
    done = t.checks.filter((c) => c.done).length;
  return (
    <article
      draggable={write}
      onDragEnd={stop}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", t.id);
      }}
      onClick={() => open("task", t)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter") open("task", t);
        if (e.key === " ") {
          e.preventDefault();
          open("peek", t);
        }
      }}
    >
      {prefs.covers !== false && t.cover && <Art type={t.cover} />}
      <div className="row">
        <Tag text={t.tag} />
        <div className="spacer" />
        <Priority n={t.priority} />
      </div>
      <h3>{t.title}</h3>
      {!!blocked(t, get).length && (
        <small className="lock-info">
          Czeka na{" "}
          {blocked(t, get)
            .map((id) => get(id)?.key)
            .join(", ")}
        </small>
      )}
      {!!t.checks.length && (
        <>
          <div className="row meta">
            <ListChecks />
            Podzadania
            <div className="spacer" />
            {done}/{t.checks.length}
          </div>
          <progress max={t.checks.length} value={done} />
        </>
      )}
      <div className="row meta">
        {!!t.estimate && (
          <span>
            <Clock3 />
            {t.estimate} h
          </span>
        )}
        {t.date && (
          <span className={t.date <= day() && t.status !== 3 ? "urgent" : ""}>
            <Calendar />
            {t.date === day() ? "Dzisiaj" : fmt(t.date)}
          </span>
        )}
        {!!t.comments.length && (
          <span>
            <MessageSquare />
            {t.comments.length}
          </span>
        )}
      </div>
      <footer>
        <span>{t.key}</span>
        <Avatar user={get(t.who)} size={25} />
      </footer>
    </article>
  );
}
const sections = [
  "Na żywo",
  "Skrzynka",
  "Stoper",
  "Prywatne",
  "Kalendarz",
  "Statystyki",
  "Commity",
  "Ustawienia",
];
function Island() {
  const ctx = use();
  const focus = ctx.all("focus")[0];
  const alerted = R("");
  const {
    island: i,
    company: group,
    I,
    toast: noticeToast,
    T,
    open,
    get,
    all,
    notes,
    call,
    unread,
    prefs: f,
    pref,
    me,
    tasks,
    commits,
    p,
    go,
  } = use();
  const warning =
    ctx.agent && all("ticket").find((t) => t.who === me.id && risk(t) <= 0.25);
  const toast = ctx.transfer
    ? {
        title: ctx.transfer.title,
        body: ctx.transfer.percent + "% · kliknij, aby anulować",
        cancel: ctx.transfer.cancel,
      }
    : noticeToast || (ctx.busy ? { title: ctx.busy } : null);
  const [now, N] = S(Date.now()),
    ref = R<HTMLDivElement>(null),
    wheel = R(0),
    start = R(0),
    [mins, U] = S(25);
  const timer = f.timer || {},
    elapsed =
      (timer.value || 0) + (timer.start ? Math.max(0, now - timer.start) : 0),
    time = timer.limit ? timer.limit - elapsed : elapsed;
  const personal = all("personal"),
    events = all("event").sort((a, b) => a.date.localeCompare(b.date));
  const live = all("task").filter((t) => t.status === 1 && t.who === me.id);
  function change(d) {
    I((n) => (n + d + 8) % 8);
  }
  E(() => {
    if (!timer.start && !focus?.start && i !== 0) return;
    N(Date.now());
    const handle = setInterval(
      () => N(Date.now()),
      timer.start || focus?.start ? 500 : 30000,
    );
    return () => clearInterval(handle);
  }, [timer.start, focus?.start, i]);
  const spent = elapsedFocus(focus, now);
  E(() => {
    if (focus?.limit && spent >= focus.limit && alerted.current !== focus.id) {
      alerted.current = focus.id;
      ctx.flash(
        "Cel sesji osiągnięty",
        "Zapisz czas lub kontynuuj pracę",
        "bell",
      );
    }
  }, [focus?.id, spent >= focus?.limit]);
  E(() => {
    if (timer.start && time <= 0 && timer.limit) {
      pref("timer", {});
      T({ title: "Koniec odliczania", body: "Czas na przerwę" });
      if (f.sound !== false) tone("bell", f.vol);
      setTimeout(() => T(null), 5000);
    }
  }, [timer.start, time <= 0]);
  E(() => {
    const listener = (e: WheelEvent) => {
      if (i >= 0 && e.ctrlKey) {
        e.preventDefault();
        if (Date.now() - wheel.current > 310) {
          change(Math.sign(e.deltaY || e.deltaX));
          wheel.current = Date.now();
        }
      }
    };
    const key = (e) => {
      if (
        i >= 0 &&
        !["INPUT", "SELECT"].includes(document.activeElement.tagName) &&
        ["ArrowLeft", "ArrowRight"].includes(e.key)
      )
        change(e.key === "ArrowRight" ? 1 : -1);
    };
    const el = ref.current;
    el.addEventListener("wheel", listener, { passive: false });
    window.addEventListener("keydown", key);
    return () => {
      el.removeEventListener("wheel", listener);
      window.removeEventListener("keydown", key);
    };
  }, [i]);
  const toggle = () => {
    N(Date.now());
    pref(
      "timer",
      timer.start
        ? { limit: timer.limit, value: elapsed }
        : { ...timer, start: Date.now() },
    );
  };
  const visit = () => {
    if (toast?.cancel) {
      toast.cancel();
      return;
    }
    const x = get(toast?.target);
    const notice = notes.find((n) => n.target === toast?.target && !n.read);
    if (notice) call("notice", { id: notice.id, read: true });
    T(null);
    if (toast?.undo) toast.undo();
    else if (x) openRecord(ctx, x);
    else if (toast?.target) go("Skrzynka");
  };
  return (
    <>
      {i >= 0 && <div className="veil" onClick={() => I(-1)} />}
      <motion.div
        ref={ref}
        className="island"
        aria-live="polite"
        style={{
          background: "rgba(14,14,18," + (f.opacity || 0.96) + ")",
          fontSize: (f.font || 14) + "px",
          fontFamily: f.family || "Inter Variable",
        }}
        animate={{
          width:
            i >= 0
              ? f.width || 402
              : toast
                ? 335
                : focus
                  ? 185
                  : timer.start || timer.value
                    ? 166
                    : f.mini === "minimal"
                      ? 96
                      : 162,
          borderRadius: i >= 0 ? 29 : 26,
        }}
        transition={
          f.reduce
            ? { duration: 0 }
            : { type: "spring", stiffness: 370, damping: 31 }
        }
        onTouchStart={(e) => (start.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          let d = e.changedTouches[0].clientX - start.current;
          if (i >= 0 && Math.abs(d) > 65) change(d > 0 ? -1 : 1);
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {i < 0 ? (
            <motion.button
              aria-label={toast?.title || "Otwórz Dynamic Island"}
              key={toast ? "toast" : "mini"}
              className={"mini " + (toast ? "notice" : "")}
              onClick={() =>
                toast
                  ? visit()
                  : I(focus ? 0 : timer.start ? 2 : (f.firstTab ?? 0))
              }
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {toast ? (
                <>
                  <Bell />
                  <span
                    className={toast.kind === "error" ? "island-error" : ""}
                  >
                    {toast.title}
                    {ctx.transfer && (
                      <progress value={ctx.transfer.percent} max="100" />
                    )}
                    <small>{toast.body}</small>
                  </span>
                </>
              ) : (
                <>
                  <img className="nova-symbol" src="/mark.svg" alt="" />
                  {focus ? (
                    <>
                      <b
                        className="mini-focus"
                        title={get(focus.target)?.title}
                      >
                        {focus.start
                          ? focus.limit && spent >= focus.limit
                            ? "Cel ✓"
                            : "Sesja"
                          : "Pauza"}{" "}
                        ·{" "}
                        {duration(
                          focus.limit && spent < focus.limit
                            ? focus.limit - spent
                            : spent,
                        )}
                      </b>
                      <span className="mini-badge">
                        {focus.start ? <Play /> : <Pause />}
                      </span>
                    </>
                  ) : timer.start || timer.value || f.mini === "timer" ? (
                    <>
                      <b>{clock(time)}</b>
                      {timer.start ? <Pause /> : <Play />}
                    </>
                  ) : (
                    <>
                      {f.mini !== "minimal" && (
                        <b>{f.quiet ? "Skupienie" : live.length + " w toku"}</b>
                      )}
                      <span className="mini-badge">
                        {unread > 0 ? unread : <ChevronDown />}
                      </span>
                    </>
                  )}
                </>
              )}
            </motion.button>
          ) : (
            <motion.div
              key="expanded"
              className="expanded"
              initial={{ height: 39, opacity: 0.2 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 39, opacity: 0 }}
              transition={{ type: "spring", stiffness: 360, damping: 31 }}
            >
              <div className="row">
                <button title="Poprzednia karta" onClick={() => change(-1)}>
                  <ChevronLeft />
                </button>
                <strong>{sections[i]}</strong>
                <button title="Następna karta" onClick={() => change(1)}>
                  <ChevronRight />
                </button>
                <div className="spacer" />
                <button onClick={() => I(-1)}>
                  <X />
                </button>
              </div>
              <motion.div
                className="stack inner"
                key={i}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
              >
                {toast && (
                  <button className="tile" onClick={visit}>
                    <Bell />
                    <span>
                      {toast.title}
                      <small>{toast.body}</small>
                    </span>
                  </button>
                )}
                {i === 0 && warning && (
                  <button
                    className="tile"
                    onClick={() => open("ticket", warning)}
                  >
                    {warning.key} ·{" "}
                    {risk(warning) < 0
                      ? "Przekroczono SLA"
                      : "SLA poniżej 15 min"}
                  </button>
                )}
                {i === 0 && <LivePanel ctx={ctx} now={now} />}
                {i === 1 && (
                  <>
                    <button className="tile" onClick={() => go("Skrzynka")}>
                      <Inbox />
                      Otwórz pełną skrzynkę
                      <ArrowRight />
                    </button>
                    {!!unread && (
                      <button onClick={() => call("read")}>
                        <CheckCheck />
                        Oznacz jako przeczytane
                      </button>
                    )}
                    {!notes.length && (
                      <p>Tu pojawią się komentarze i zmiany w zadaniach.</p>
                    )}
                    {notes.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          call("notice", { id: n.id, read: true });
                          let x = get(n.target);
                          if (x) open(x.kind, x);
                        }}
                      >
                        {!n.read && <i className="dot d1" />}
                        <span>
                          {n.title}
                          <small>
                            {n.body} · {dt(n.at)}
                          </small>
                        </span>
                      </button>
                    ))}
                  </>
                )}
                {i === 2 && (
                  <>
                    <h1>{clock(time)}</h1>
                    {!!timer.limit && (
                      <progress
                        value={Math.min(elapsed, timer.limit)}
                        max={timer.limit}
                      />
                    )}
                    <div className="row">
                      {[5, 15, 25, 50].map((m) => (
                        <button
                          className="tile"
                          key={m}
                          onClick={() => {
                            U(m);
                            N(Date.now());
                            pref("timer", {
                              start: Date.now(),
                              limit: m * 60000,
                            });
                          }}
                        >
                          {m} min
                        </button>
                      ))}
                    </div>
                    <div className="row">
                      <button className="primary" onClick={toggle}>
                        {timer.start ? <Pause /> : <Play />}
                        {timer.start ? "Pauza" : "Start"}
                      </button>
                      <button onClick={() => pref("timer", {})}>
                        <RotateCcw />
                        Reset
                      </button>
                    </div>
                    <small>Odliczanie w minutach</small>
                    <div className="row">
                      <input
                        type="number"
                        value={mins}
                        min={1}
                        max={1439}
                        onChange={(e) => U(+e.target.value)}
                      />
                      <button
                        onClick={() => {
                          N(Date.now());
                          pref("timer", {
                            start: Date.now(),
                            limit: Math.min(1439, Math.max(1, mins)) * 60000,
                          });
                        }}
                      >
                        Odliczaj
                      </button>
                    </div>
                  </>
                )}
                {(i === 3 || i === 4) && (
                  <>
                    {i === 3 && (
                      <button onClick={() => go("To Do")}>
                        <ListChecks />
                        Otwórz To Do
                        <ArrowRight />
                      </button>
                    )}
                    <button
                      className="tile"
                      onClick={() =>
                        open(i === 3 ? "personal" : "event", { date: day() })
                      }
                    >
                      <Plus />
                      {i === 3 ? "Prywatne zadanie" : "Nowe wydarzenie"}
                    </button>
                    {(i === 3
                      ? personal
                      : [
                          ...events,
                          ...personal.filter((t) => t.date && !t.done),
                          ...tasks.filter((t) => t.date && t.who === me.id),
                        ].sort((a, b) => a.date.localeCompare(b.date))
                    ).map((x) => (
                      <div key={x.id} className="row">
                        {x.kind === "personal" && (
                          <input
                            type="checkbox"
                            checked={x.done}
                            onChange={() =>
                              call("personal", { ...x, done: !x.done })
                            }
                          />
                        )}
                        <button onClick={() => open(x.kind, x)}>
                          <span
                            style={{
                              textDecoration: x.done ? "line-through" : "",
                            }}
                          >
                            {x.title}
                            <small>
                              {x.date && fmt(x.date)} {x.hour}
                            </small>
                          </span>
                        </button>
                      </div>
                    ))}
                    {i === 4 && (
                      <button onClick={() => go("Kalendarz")}>
                        <Calendar />
                        Pełny kalendarz
                      </button>
                    )}
                  </>
                )}
                {i === 5 && (
                  <Stats tasks={tasks.filter((x) => x.who === me.id)} />
                )}
                {i === 6 && (
                  <>
                    <small>
                      {p.repo ||
                        "Brak repozytorium. Administrator może dodać publiczne repozytorium w ustawieniach projektu."}
                    </small>
                    {commits?.map((c) => (
                      <a
                        target="_blank"
                        rel="noreferrer"
                        key={c.sha}
                        href={c.html_url}
                      >
                        <GitCommitHorizontal />
                        {c.commit.message.slice(0, 90)}
                      </a>
                    ))}
                    {!commits && <p>Nie można pobrać commitów.</p>}
                  </>
                )}
                {i === 7 && (
                  <>
                    <button className="tile" onClick={() => go("Ustawienia")}>
                      <Settings />
                      Wszystkie ustawienia
                      <ArrowRight />
                    </button>
                    <button
                      onClick={() =>
                        call("prefs", {
                          data: {
                            theme: f.dark ? "light" : "dark",
                            themeRevision: group.themeRevision || 0,
                          },
                        })
                      }
                    >
                      {f.dark ? <Sun /> : <Moon />}Motyw{" "}
                      {f.dark ? "jasny" : "ciemny"}
                    </button>
                    <button onClick={() => pref("sound", f.sound === false)}>
                      {f.sound === false ? <VolumeX /> : <Volume2 />}Dźwięki{" "}
                      {f.sound === false ? "wyłączone" : "włączone"}
                    </button>
                    <button onClick={() => pref("compact", !f.compact)}>
                      <Columns3 />
                      {f.compact ? "Wygodny układ" : "Kompaktowa tablica"}
                    </button>
                    <button
                      onClick={() =>
                        pref(
                          "mini",
                          f.mini === "minimal" ? "status" : "minimal",
                        )
                      }
                    >
                      <Sparkles />
                      {f.mini === "minimal"
                        ? "Pokaż status"
                        : "Minimalna wyspa"}
                    </button>
                  </>
                )}
              </motion.div>
              <div className="dots">
                {sections.map((s, j) => (
                  <button
                    title={s}
                    aria-label={s}
                    key={s}
                    onClick={() => I(j)}
                    className={j === i ? "on" : ""}
                  >
                    <i />
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </>
  );
}
function Stats({ tasks }) {
  const { commits, p } = use();
  const series = (commits || []).reduce((a, c) => {
    const date = c.commit.author.date.slice(0, 10);
    a[date] = (a[date] || 0) + 1;
    return a;
  }, {});

  return (
    <div className="stack">
      <strong>
        Ukończone · {tasks.filter((t) => t.status === 3).length} /{" "}
        {tasks.length}
      </strong>
      <div className="bars">
        {Array.from({ length: 7 }, (_, i) => {
          let n = tasks.filter(
            (t) =>
              t.doneAt &&
              new Date(t.doneAt).toLocaleDateString("sv-SE") === day(i - 6),
          ).length;
          return (
            <div key={i}>
              {n}
              <i style={{ height: 4 + Math.min(n * 22, 86) }} />
              {fmt(day(i - 6)).split(" ")[0]}
            </div>
          );
        })}
      </div>
      <small>Ukończone zadania · ostatnie 7 dni</small>
      {p.repo && commits?.length > 0 && (
        <>
          <div className="bars">
            {Array.from({ length: 7 }, (_, i) => {
              let n = series[day(i - 6)] || 0;
              return (
                <div key={i}>
                  {n}
                  <i style={{ height: 4 + Math.min(n * 12, 85) }} />
                  {fmt(day(i - 6)).split(" ")[0]}
                </div>
              );
            })}
          </div>
          <small>Commity projektu · ostatnie 7 dni z próbki 30</small>
        </>
      )}
      {stages.map((s, i) => (
        <div className="row" key={s}>
          <i className={"dot d" + i} />
          {s}
          <div className="spacer" />
          {tasks.filter((t) => t.status === i).length}
        </div>
      ))}
    </div>
  );
}
function Preview({ x }) {
  return (
    <iframe
      title="Podgląd"
      sandbox=""
      srcDoc={`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><style>body{font:15px system-ui;overflow-wrap:anywhere} ${(x.css || "").replaceAll("<", "")}</style>${DOMPurify.sanitize(x.body || "", { USE_PROFILES: { html: true }, FORBID_TAGS: ["meta", "base", "form", "link", "a", "iframe", "video", "audio", "object", "embed"] })}`}
    />
  );
}
function Page() {
  const ctx = use();
  const { view, list, all, me, get, open, users, admin, tasks, p, commits } =
      use(),
    [month, J] = S(new Date()),
    [division, filterDivision] = S("");
  const departments = all("department").sort((a, b) =>
    a.title.localeCompare(b.title, "pl"),
  );
  const memberOf = (id) => departments.filter((d) => d.members.includes(id));
  const first = new Date(month.getFullYear(), month.getMonth(), 1),
    items =
      view === "Lista"
        ? list
        : view === "Zespół"
          ? users.filter(
              (user) =>
                !division ||
                (division === "none"
                  ? !memberOf(user.id).length
                  : !get(division) || get(division).members.includes(user.id)),
            )
          : all("post").filter((t) =>
              view === "WORLD" ? t.world : t.org === me.org,
            );
  const entries = [...tasks, ...all("event"), ...all("personal")];
  if (view === "Moja praca") return <MyWork ctx={ctx} />;
  if (view === "Procesy") return <Processes ctx={ctx} />;
  if (view === "Harmonogram") return <Planner ctx={ctx} />;
  if (extraViews.includes(view)) return <Extra ctx={ctx} />;
  if (
    [
      "Service Desk",
      "Moje zgłoszenia",
      "SLA",
      "Akceptacje",
      "Incydenty",
    ].includes(view)
  )
    return <Desk ctx={ctx} />;
  if (view === "To Do")
    return (
      <Suspense fallback={<small>Wczytywanie listy…</small>}>
        <TodoHub ctx={ctx}>
          <TodoPage ctx={ctx} />
        </TodoHub>
      </Suspense>
    );
  if (view === "Skrzynka") return <Mailbox ctx={ctx} />;
  if (view === "Ustawienia")
    return (
      <SettingsPage
        key={String(ctx.groupTab)}
        ctx={ctx}
        preview={tone}
        sections={sections}
      />
    );
  if (view === "Kalendarz")
    return (
      <div className="page stack">
        <div className="row">
          <button
            onClick={() => J(new Date(first.setMonth(first.getMonth() - 1)))}
          >
            <ChevronLeft />
          </button>
          <h2>
            {month.toLocaleString("pl", { month: "long", year: "numeric" })}
          </h2>
          <button
            onClick={() => J(new Date(first.setMonth(first.getMonth() + 1)))}
          >
            <ChevronRight />
          </button>
          <div className="spacer" />
          <button onClick={() => open("event", { date: day() })}>
            <Plus />
            Wydarzenie
          </button>
        </div>
        <div className="grid">
          {"Pn Wt Śr Cz Pt Sb Nd".split(" ").map((s) => (
            <strong key={s}>{s}</strong>
          ))}
          {Array.from({ length: 42 }, (_, i) => {
            let d = new Date(+first);
            d.setDate(1 + i - ((first.getDay() + 6) % 7));
            const date = d.toLocaleDateString("sv-SE");
            return (
              <div
                className={date === day() ? "today" : ""}
                key={date}
                onClick={() => open("event", { date })}
              >
                <small>{d.getDate()}</small>
                {entries
                  .filter((x) => x.date === date)
                  .map((x) => (
                    <button
                      key={x.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        open(x.kind, x);
                      }}
                    >
                      {x.hour} {x.title}
                    </button>
                  ))}
              </div>
            );
          })}
        </div>
      </div>
    );
  if (view === "Raporty")
    return (
      <div className="page stack">
        <Stats tasks={tasks} />
        <h2>Obciążenie zespołu</h2>
        {users.map((u) => (
          <div className="row" key={u.id}>
            <Avatar user={u} />
            {u.name}
            <div className="spacer" />
            {tasks.filter((t) => t.who === u.id && t.status !== 3).length}{" "}
            otwartych
          </div>
        ))}
        <strong>
          Commity ·{" "}
          {p.repo ? (commits?.length ?? "Błąd połączenia") : "Brak integracji"}
        </strong>
      </div>
    );
  if (view === "Aktywność")
    return (
      <div className="page stack">
        <strong>Historia zmian</strong>
        {tasks
          .flatMap((t) =>
            (
              t.history || [
                {
                  name: get(t.by)?.name || "Partner",
                  status: t.status,
                  at: t.at,
                },
              ]
            ).map((h) => ({ ...h, t })),
          )
          .sort((a, b) => b.at - a.at)
          .map((h, j) => (
            <button key={j} onClick={() => open("task", h.t)}>
              <Activity />
              {h.name} · {h.t.key} · {stages[h.status]}
              <small>{dt(h.at)}</small>
            </button>
          ))}
      </div>
    );
  return (
    <div className="page stack">
      {view === "Zespół" && admin && <Invitations ctx={ctx} />}
      {view === "Zespół" && departments.length > 0 && (
        <label className="row">
          Dział
          <select
            aria-label="Filtr działu"
            value={division}
            onChange={(e) => filterDivision(e.target.value)}
          >
            <option value="">Wszystkie działy</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} ({d.members.length})
              </option>
            ))}
            <option value="none">Bez działu</option>
          </select>
        </label>
      )}
      {view === "Zespół" && admin && (
        <button onClick={() => open("role")}>
          <Plus />
          Dodaj rolę
        </button>
      )}
      {view === "WORLD" && (
        <p>
          <b className="beta">Beta</b> Wpisy wszystkich firm w tej instalacji
          Supernova
        </p>
      )}
      {!items.length && <p>Brak elementów do wyświetlenia.</p>}
      {items.map((t) => (
        <div
          className="tableRow"
          role="button"
          tabIndex={0}
          key={t.id}
          onKeyDown={(e) => {
            if (e.key === "Enter") open(t.kind, t);
            if (e.key === " ") {
              e.preventDefault();
              open("peek", t);
            }
          }}
          onClick={() => open(t.kind, t)}
        >
          {t.kind === "user" ? (
            <>
              <Avatar user={t} />
              <strong>{t.name}</strong>
              <small>{t.email}</small>
              {memberOf(t.id).map((d) => (
                <span className="beta" key={d.id}>
                  {d.title}
                  {d.lead === t.id ? " · kierownik" : ""}
                </span>
              ))}
              <div className="spacer" />
              {t.disabled ? "Zawieszone" : t.role}
            </>
          ) : t.kind === "post" ? (
            <div className="stack wide">
              <h2>{t.title}</h2>
              <small>
                {t.company} · {t.world ? "WORLD" : "Firma"} ·{" "}
                {t.comments.length} komentarzy
              </small>
              <Preview x={t} />
            </div>
          ) : (
            <>
              {t.key && (
                <>
                  <Priority n={t.priority} />
                  <small>{t.key}</small>
                </>
              )}
              <span>
                {t.title}
                <small>
                  {t.kind === "ticket"
                    ? sla(t)
                    : t.kind === "personal"
                      ? "Prywatne"
                      : get(t.project)?.title}
                </small>
              </span>
              <div className="spacer" />
              {t.date && <small>{fmt(t.date)}</small>}
              {t.kind !== "personal" ? (
                <>
                  <Tag
                    text={(t.kind === "task" ? stages : ticketStates)[t.status]}
                  />
                  <Avatar user={get(t.who)} />
                </>
              ) : t.done ? (
                "Gotowe"
              ) : (
                "Do zrobienia"
              )}
            </>
          )}
          <ChevronRight />
        </div>
      ))}
    </div>
  );
}
function Modal({ kind: k, row: r }) {
  const context = use();
  const { canWrite } = context;
  const {
    get,
    all,
    users,
    open,
    M,
    me,
    admin,
    agent,
    write,
    p,
    call,
    mode,
    company,
    projects,
    commits,
  } = use();
  const existing = get(r.id),
    [x, A] = S<any>({
      priority: 1,
      project: p.id,
      tag: k === "ticket" ? services[0] : "Zadanie",
      role: roles[3],
      who: me.id,
      status: 0,
      checks: [],
      scope: 0,
      urgency: 0,
      ...r,
    }),
    [comment, Y] = S(""),
    [note, Z] = S(false),
    [busy, B] = S(false),
    [sub, U] = S(""),
    [another, more] = S(false);
  const set = (key, v) =>
    A((old) => ({
      ...old,
      ...(key === "project"
        ? { depends: [] }
        : key === "tag" && k === "ticket"
          ? { answers: [] }
          : {}),
      [key]: v,
    }));
  const names = {
    task: "Nowe zadanie",
    event: "Wydarzenie",
    personal: "Prywatne zadanie",
    ticket: "Zgłoszenie",
    account: "Moje konto",
    search: "Szukaj w Supernova",
    post: "Wpis",
    project: "Projekt",
    role: "Nowa rola",
    user: "Pracownik",
  };
  const edit =
    k === "user"
      ? admin && x.role !== roles[0] && me.id !== r.id
      : k === "ticket"
        ? !existing || agent
        : k === "post"
          ? write &&
            (!existing || (x.org === me.org && (admin || x.by === me.id)))
          : k === "task"
            ? canWrite(get(x.project))
            : true;
  const input = (key, label, type = "text", required = false, hint = "") => (
    <label>
      {label}
      <Input
        autoFocus={key === "title" && !existing}
        maxLength={key === "tag" ? 28 : 150}
        required={required}
        placeholder={hint}
        type={type}
        value={x[key] ?? ""}
        onChange={(e) => set(key, e.target.value)}
      />
    </label>
  );
  const area = (key, label) => (
    <label>
      {label}
      <textarea
        value={x[key] || ""}
        onChange={(e) => set(key, e.target.value)}
      />
    </label>
  );
  const select = (key, label, options, number = false) => (
    <label>
      {label}
      <select
        value={x[key] ?? ""}
        onChange={(e) => set(key, number ? +e.target.value : e.target.value)}
      >
        {options.map((a, i) => (
          <option key={i} value={number ? i : (a.id ?? a)}>
            {a.name ?? a.title ?? a}
          </option>
        ))}
      </select>
    </label>
  );
  const box = (key, label) => (
    <label className="row">
      <input
        type="checkbox"
        checked={!!x[key]}
        onChange={(e) => set(key, e.target.checked)}
      />
      {label}
    </label>
  );
  const close = () => M(null);
  const addStep = () => {
    if (sub.trim() && x.checks.length < 80) {
      set("checks", [...x.checks, { text: sub.trim(), done: false }]);
      U("");
    }
  };
  const clone = () => {
    const {
      title,
      body,
      project,
      tag,
      estimate,
      cover,
      priority,
      who,
      checks,
    } = x;
    open("task", {
      title: "Kopia · " + title,
      body,
      project,
      tag,
      estimate,
      cover,
      priority,
      who,
      checks: checks.map((z) => ({ ...z, done: false })),
    });
  };
  const template = (name, tag, steps) => {
    if (
      (x.body || x.checks.length) &&
      !confirm("Zastąpić opis i podzadania szablonem?")
    )
      return;
    A({
      ...x,
      title: x.title || name,
      body:
        tag === "Błąd"
          ? "Kroki do odtworzenia\n\nOczekiwany rezultat\n\nRzeczywisty rezultat"
          : tag === "Design"
            ? "Cel widoku\n\nUrządzenia\n\nMateriały"
            : "Potrzeba użytkownika\n\nZakres\n\nKryteria akceptacji",
      tag,
      checks: steps.map((text) => ({ text, done: false })),
    });
  };
  async function save(op = k, data = x) {
    if (busy) return;
    if (op === "task" && sub.trim() && data.checks.length < 80)
      data = {
        ...data,
        checks: [...data.checks, { text: sub.trim(), done: false }],
      };
    B(true);
    if (
      await call(op, data, op === "remove" ? "Usunięto" : "Zapisano zmiany")
    ) {
      if (op === "task" && !existing && another) {
        A((old) => ({
          ...old,
          title: "",
          body: "",
          checks: [],
          estimate: "",
          cover: "",
        }));
        U("");
        const input = document.querySelector<HTMLInputElement>(
          ".editor.task input[type=text]",
        );
        input?.focus();
        input?.scrollIntoView({ block: "center" });
      } else close();
    }
    B(false);
  }
  return (
    <motion.div
      className="shade"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        className={"box stack editor " + k}
        initial={{ y: 25, scale: 0.97 }}
        animate={{ y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
      >
        <div className="row">
          <h2>{x.key && existing ? x.key : names[k]}</h2>
          <div className="spacer" />
          {existing && ["task", "personal", "ticket"].includes(k) && (
            <FocusButton ctx={context} item={existing} />
          )}
          {k === "task" && edit && existing && (
            <button onClick={clone} title="Duplikuj zadanie">
              <Copy />
              Duplikuj
            </button>
          )}
          <button aria-label="Zamknij" className="ico" onClick={close}>
            <X />
          </button>
        </div>
        {k === "account" ? (
          <>
            <div className="row">
              <Avatar user={me} size={44} />
              <span>
                {me.name} · {me.role}
                <small>
                  {company.title} · {me.email} · {mode}
                </small>
              </span>
            </div>
            {input("old", "Obecne hasło", "password")}
            {input("password", "Nowe hasło", "password")}
            <button className="outline" onClick={() => save("password")}>
              Zmień hasło
            </button>
            <button onClick={() => call("logout")}>
              <LogOut />
              Wyloguj się
            </button>
          </>
        ) : (
          <>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                save(k === "ticket" && existing ? "triage" : k);
              }}
            >
              <fieldset className="stack" disabled={!edit}>
                {k === "task" && !existing && (
                  <div className="quick row wrap">
                    <small>Szablon</small>
                    <button
                      type="button"
                      onClick={() =>
                        template("Naprawa błędu", "Błąd", [
                          "Odtworzyć problem",
                          "Wprowadzić poprawkę",
                          "Sprawdzić regresję",
                        ])
                      }
                    >
                      Błąd
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        template("Nowa funkcja", "Frontend", [
                          "Określić wymagania",
                          "Wdrożyć zmianę",
                          "Przetestować",
                        ])
                      }
                    >
                      Funkcja
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        template("Projekt widoku", "Design", [
                          "Przygotować makietę",
                          "Zebrać uwagi",
                          "Przekazać projekt",
                        ])
                      }
                    >
                      Design
                    </button>
                  </div>
                )}
                {k === "user" ? (
                  <>
                    {!existing ? (
                      <>
                        {input("name", "Imię i nazwisko", "text", true)}
                        {input("email", "E-mail", "email", true)}
                        {input(
                          "password",
                          "Hasło początkowe · minimum 8 znaków",
                          "password",
                          true,
                        )}
                      </>
                    ) : (
                      <strong>
                        {x.name} · {x.email}
                      </strong>
                    )}
                    {select("role", "Rola", [
                      ...(x.role === roles[0] ? roles : roles.slice(1)),
                      ...all("role").map((r) => r.title),
                    ])}
                    {existing && box("disabled", "Konto zawieszone")}
                  </>
                ) : (
                  input(
                    "title",
                    k === "role"
                      ? "Nazwa roli · uprawnienia pracownika"
                      : "Tytuł",
                    "text",
                    true,
                  )
                )}
                {k === "project" && (
                  <>
                    {existing && (
                      <div className="hint">
                        <b>Role w projekcie</b>
                        {Object.entries(existing.members || {}).map(
                          ([id, role]) => (
                            <small key={id}>
                              {get(id)?.name} · {String(role)}
                            </small>
                          ),
                        )}
                        <small>
                          Przypisz osoby w konsoli poleceniem /adduser.
                        </small>
                      </div>
                    )}
                    {input("key", "Kod projektu", "text", true, "np. AUR")}
                    {input(
                      "repo",
                      "Publiczne repozytorium GitHub",
                      "text",
                      false,
                      "organizacja/repozytorium",
                    )}
                  </>
                )}
                {k === "task" && (
                  <>
                    {!existing &&
                      select("project", "Projekt", projects.filter(canWrite))}
                    {area("body", "Opis")}
                    {all("folder").some(
                      (a) => a.project === x.project && a.level === "Lista",
                    ) &&
                      select("folder", "Lista projektu", [
                        { id: "", name: "Bez listy" },
                        ...all("folder").filter(
                          (a) => a.project === x.project && a.level === "Lista",
                        ),
                      ])}
                    <Dependencies ctx={context} x={x} set={set} />
                    <div className="pair">
                      {select("status", "Status", stages, true)}
                      {select("priority", "Priorytet", levels, true)}
                      {select("who", "Przypisano", [
                        { id: "", name: "Nieprzypisane" },
                        ...users.filter((a) => !a.disabled),
                      ])}
                      {input("startDate", "Najwcześniejszy start", "date")}
                      {input("date", "Termin", "date")}
                      {input("tag", "Etykieta")}
                      <label>
                        Szacowany czas (h)
                        <input
                          type="number"
                          min={0}
                          max={999}
                          step={0.25}
                          value={x.estimate ?? ""}
                          onChange={(e) => set("estimate", e.target.value)}
                          placeholder="np. 2"
                        />
                      </label>
                      {select("cover", "Okładka", [
                        { id: "", name: "Bez okładki" },
                        { id: "wave", name: "Fala" },
                        { id: "tiles", name: "Paleta" },
                        { id: "audio", name: "Dźwięk" },
                      ])}
                      <div className="row wrap quick">
                        {[
                          [0, "Dziś"],
                          [1, "Jutro"],
                          [7, "+7 dni"],
                        ].map(([n, t]) => (
                          <button
                            type="button"
                            key={t}
                            onClick={() => set("date", day(+n))}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
                {k === "ticket" && !existing && (
                  <>
                    {select("tag", "Typ zgłoszenia", services)}
                    <Intake x={x} set={set} />
                    {x.tag === "Awaria" ? (
                      <div className="pair">
                        {select(
                          "scope",
                          "Kogo dotyczy?",
                          ["Jedna osoba", "Zespół", "Cała firma"],
                          true,
                        )}
                        {select(
                          "urgency",
                          "Czy możesz pracować?",
                          ["Tak", "Z obejściem", "Nie"],
                          true,
                        )}
                      </div>
                    ) : (
                      input(
                        "date",
                        services.slice(3, 6).includes(x.tag)
                          ? "Data zmiany"
                          : "Preferowany termin",
                        "date",
                        services.slice(3, 6).includes(x.tag),
                      )
                    )}
                    <div className="hint">
                      {x.tag === "Awaria"
                        ? "Priorytet · " +
                          levels[
                            Math.max(0, Math.min(3, x.scope + x.urgency - 1))
                          ]
                        : templateFor(x.tag)
                          ? "Sprawa trafi do akceptacji administratora."
                          : "Sprawa trafi do kolejki Service Desk."}
                    </div>
                    {area("body", "Opis i uzasadnienie")}
                  </>
                )}
                {["task", "ticket"].includes(k) &&
                  !x.process &&
                  !!x.checks?.length &&
                  x.checks.map((t, i) => (
                    <label className="row" key={i}>
                      <input
                        type="checkbox"
                        checked={t.done}
                        onChange={() =>
                          set(
                            "checks",
                            x.checks.map((z, j) =>
                              i === j ? { ...z, done: !z.done } : z,
                            ),
                          )
                        }
                      />
                      {t.text}
                      {k === "task" && (
                        <button
                          type="button"
                          aria-label="Usuń krok"
                          onClick={() =>
                            set(
                              "checks",
                              x.checks.filter((_, j) => j !== i),
                            )
                          }
                        >
                          <X />
                        </button>
                      )}
                    </label>
                  ))}
                {k === "task" && (
                  <div className="row">
                    <input
                      maxLength={150}
                      disabled={x.checks.length >= 80}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addStep();
                        }
                      }}
                      value={sub}
                      placeholder="Nowe podzadanie"
                      onChange={(e) => U(e.target.value)}
                    />
                    <button
                      type="button"
                      aria-label="Dodaj krok"
                      onClick={addStep}
                    >
                      <Plus />
                    </button>
                  </div>
                )}
                {k === "post" && (
                  <>
                    {edit && (
                      <>
                        {area("body", "Treść HTML")}
                        {area("css", "Style CSS")}
                        {box("world", "Opublikuj w WORLD Beta")}
                      </>
                    )}
                    <Preview x={x} />
                  </>
                )}
                {["event", "personal"].includes(k) && (
                  <>
                    {input("date", "Data", "date", k === "event")}
                    {k === "event" ? (
                      input("hour", "Godzina", "time")
                    ) : (
                      <>
                        {box("star", "Ważne")}
                        {box("done", "Ukończone")}
                      </>
                    )}
                  </>
                )}
              </fieldset>
              {edit && (
                <div className="row">
                  {existing &&
                    (["event", "personal"].includes(k) ||
                      (["post", "task"].includes(k) &&
                        x.org === me.org &&
                        (admin || x.by === me.id))) && (
                      <button
                        type="button"
                        onClick={() =>
                          confirm("Usunąć ten element?") &&
                          save("remove", { id: r.id })
                        }
                      >
                        <Trash2 />
                        Usuń
                      </button>
                    )}
                  <div className="spacer" />
                  {k === "task" && !existing && (
                    <label className="row">
                      <input
                        type="checkbox"
                        checked={another}
                        onChange={(e) => more(e.target.checked)}
                      />
                      Dodaj kolejne
                    </label>
                  )}
                  <button disabled={busy} className="primary">
                    <Check />
                    {existing ? "Zapisz" : "Utwórz"}
                  </button>
                </div>
              )}
            </form>
            {existing &&
              ["ticket", "task"].includes(k) &&
              (existing.version || 0) !== (x.version || 0) && (
                <div className="hint">
                  Dostępna jest nowsza wersja.{" "}
                  <button onClick={() => A({ ...existing })}>
                    Wczytaj aktualne dane
                  </button>
                </div>
              )}
            {k === "post" && existing && x.org !== me.org && write && (
              <>
                {existing.applications?.length ? (
                  <small>Wysłano zgłoszenie współpracy</small>
                ) : (
                  <>
                    <input
                      placeholder="Co oferuje Twoja firma?"
                      onChange={(e) => set("text", e.target.value)}
                    />
                    <button className="primary" onClick={() => save("apply")}>
                      Zgłoś firmę
                    </button>
                  </>
                )}
              </>
            )}
            {k === "post" &&
              admin &&
              existing?.org === me.org &&
              existing.applications?.map((a) => (
                <div key={a.org} className="stack">
                  <b>{a.name}</b>
                  {a.text}
                  {select(
                    "project",
                    "Udostępnij wszystkie zadania projektu",
                    projects.filter((pr) => pr.org === me.org),
                  )}
                  <button
                    onClick={() =>
                      confirm(
                        "Udostępnić zadania i komentarze całej firmie " +
                          a.name +
                          "?",
                      ) &&
                      save("partner", {
                        id: x.id,
                        partner: a.org,
                        project: x.project,
                      })
                    }
                  >
                    Dodaj partnera
                  </button>
                </div>
              ))}
            {k === "task" &&
              existing &&
              commits
                ?.filter((c) => c.commit.message.includes(x.key))
                .map((c) => (
                  <a
                    target="_blank"
                    rel="noreferrer"
                    key={c.sha}
                    href={c.html_url}
                  >
                    <GitCommitHorizontal />
                    {c.commit.message.slice(0, 100)}
                  </a>
                ))}
            {existing?.comments && (
              <>
                <strong>Komentarze</strong>
                {[
                  ...existing.comments,
                  ...(existing.notes || []).map((c) => ({
                    ...c,
                    internal: true,
                  })),
                ]
                  .sort((a, b) => a.at - b.at)
                  .map((c, i) => (
                    <div className="comment" key={i}>
                      <small>
                        {c.name} · {dt(c.at)} {c.internal && "· Tylko IT"}
                      </small>
                      {c.text}
                    </div>
                  ))}
                {write && (k !== "task" || edit) && (
                  <>
                    <form
                      className="row"
                      onSubmit={async (e) => {
                        e.preventDefault();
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
                      <input
                        required
                        value={comment}
                        onChange={(e) => Y(e.target.value)}
                        placeholder="Napisz komentarz…"
                      />
                      <button className="primary">
                        <Send />
                      </button>
                    </form>
                    {agent && k === "ticket" && (
                      <label className="row">
                        <input
                          type="checkbox"
                          checked={note}
                          onChange={() => Z(!note)}
                        />
                        Notatka wewnętrzna IT
                      </label>
                    )}
                  </>
                )}
              </>
            )}
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
