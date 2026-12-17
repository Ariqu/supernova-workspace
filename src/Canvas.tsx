import {
  useEffect as E,
  useState as S,
  useMemo as M,
  useRef as R,
} from "react";
import {
  ArrowUpRight,
  Search,
  ChevronDown,
  ChevronRight,
  Copy,
  Expand,
  GitBranch,
  Hand,
  Link2,
  Lock,
  Maximize2,
  Minus,
  MousePointer2,
  Network,
  Plus,
  Redo2,
  Save,
  Settings2,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import {
  tree,
  branch,
  arrange,
  windowed,
  bounds,
  nodeTypes,
  shapes,
  layouts,
  relations,
  line,
} from "../graph.mjs";
import { Picker, nameOf, newId, when } from "./Forms";
import { visit } from "./Shell";
import { sla } from "../sla.mjs";
import "./canvas.css";
const make = (title, type, x, y, extra = {}) => ({
  id: newId(),
  title,
  type,
  x,
  y,
  w: 216,
  h: 106,
  radius: 16,
  font: 15,
  shape: 0,
  members: [],
  links: [],
  tabs: [],
  ...extra,
});
const connect = (a, b, type = "Podlega pod") => ({
  a,
  b,
  id: newId(),
  type,
  style: "Krzywa",
  arrow: 1,
});
function initial(ctx, example = false) {
  const root = make(ctx.company.title, "Organizacja", 60, 80);
  const nodes = [root],
    edges = [],
    map = new Map();
  if (example) {
    const deps = ctx.all("department");
    for (const d of deps) {
      const node = make(d.title, "Dział", 0, 0, {
        links: [d.id],
        members: d.members,
        lead: d.lead,
      });
      nodes.push(node);
      map.set(d.id, node.id);
    }
    for (const d of deps)
      edges.push(connect(map.get(d.parent) || root.id, map.get(d.id)));
    if (!deps.length)
      for (const p of ctx.projects.filter((p) => p.org === ctx.me.org)) {
        const node = make(p.title, "Projekt", 0, 0, { links: [p.id] });
        nodes.push(node);
        edges.push(connect(root.id, node.id));
      }
    const seen = new Set(deps.flatMap((d) => d.members));
    for (const user of ctx.users.filter((u) => !seen.has(u.id))) {
      const node = make(user.name, "Osoba", 0, 0, {
        links: [user.id],
        members: [user.id],
        status: user.role,
      });
      nodes.push(node);
      edges.push(connect(root.id, node.id, "Należy do"));
    }
  }
  return {
    title: example ? "Struktura · " + ctx.company.title : "Nowa mapa",
    nodes: arrange(nodes, edges, 0),
    edges,
    readers: [],
    editors: [],
    department: "",
  };
}
function exportMap(format, data, ctx) {
  const { nodes, edges } = data,
    graph = tree(nodes, edges),
    box = bounds(nodes),
    w = box.w + 120,
    h = box.h + 120;
  const xml = (v) =>
    String(v)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const content =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    w +
    '" height="' +
    h +
    '" viewBox="' +
    [box.l - 60, box.t - 60, w, h].join(" ") +
    '"><rect x="' +
    (box.l - 60) +
    '" y="' +
    (box.t - 60) +
    '" width="100%" height="100%" fill="#f5f5f7"/>' +
    edges
      .map(
        (e) =>
          '<path fill="none" stroke="' +
          xml(e.color || "#8292ae") +
          '" stroke-width="2" d="' +
          line(e, graph.index.get(e.a), graph.index.get(e.b)) +
          '"/>',
      )
      .join("") +
    nodes
      .map(
        (n) =>
          '<g transform="translate(' +
          n.x +
          " " +
          n.y +
          ')"><rect width="' +
          n.w +
          '" height="' +
          n.h +
          '" rx="' +
          n.radius +
          '" fill="' +
          xml(n.bg || "#fff") +
          '" stroke="' +
          xml(n.border || "#9daec2") +
          '"/><text x="15" y="28" fill="#1874ca" font-size="12" font-family="Arial">' +
          xml(n.type) +
          '</text><text x="15" y="53" font-size="15" font-weight="600" font-family="Arial" fill="' +
          xml(n.color || "#222") +
          '">' +
          xml(n.title.slice(0, Math.floor(n.w / 9))) +
          "</text></g>",
      )
      .join("") +
    "</svg>";
  const save = (blob, ext) => {
    if (!blob) return ctx.err("Nie udało się przygotować obrazu.");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = data.title + "." + ext;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    ctx.flash("Przygotowano eksport", ext.toUpperCase());
  };
  if (format === "JSON")
    return save(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      "json",
    );
  const blob = new Blob([content], { type: "image/svg+xml" });
  if (format === "SVG") return save(blob, "svg");
  const image = new Image();
  image.onload = () => {
    URL.revokeObjectURL(image.src);
    if (format === "PDF") {
      const frame = document.createElement("iframe");
      frame.style.cssText =
        "position:fixed;left:-2000px;width:1000px;height:720px";
      document.body.append(frame);
      const doc = frame.contentDocument;
      doc.body.innerHTML = content;
      doc.querySelector("svg").style.cssText =
        "width:100%;height:auto;max-height:92vh";
      frame.contentWindow.print();
      setTimeout(() => frame.remove(), 60000);
      return;
    }
    const c = document.createElement("canvas"),
      ratio = Math.min(2, 8192 / Math.max(w, h));
    c.width = Math.ceil(w * ratio);
    c.height = Math.ceil(h * ratio);
    c.getContext("2d").drawImage(image, 0, 0, c.width, c.height);
    c.toBlob((b) => save(b, "png"));
  };
  image.onerror = () => ctx.err("Nie udało się wygenerować obrazu.");
  image.src = URL.createObjectURL(blob);
}
export default function Canvas({ ctx }) {
  const maps = ctx.all("canvas").sort((a, b) => a.at - b.at),
    current = maps.find((m) => m.id === ctx.prefs.canvasId) || maps[0];
  const [busy, B] = S(false);
  const create = async (data) => {
    B(true);
    const ok = await ctx.call("canvas", data, "Utworzono mapę");
    if (ok) ctx.pref("canvasId", ok.saved);
    B(false);
  };
  if (!current)
    return (
      <div className="canvas-start stack">
        <Network />
        <h2>Jak chcesz zacząć?</h2>
        <p>Ułóż własną mapę lub zacznij od działów i osób z organizacji.</p>
        {ctx.write ? (
          <div className="row wrap">
            <button
              disabled={busy}
              className="primary"
              onClick={() => create(initial(ctx, true))}
            >
              Użyj struktury firmy
            </button>
            <button disabled={busy} onClick={() => create(initial(ctx))}>
              <Plus />
              Pusta mapa
            </button>
          </div>
        ) : (
          <small>Poproś zespół o udostępnienie mapy.</small>
        )}
      </div>
    );
  return <Board key={current.id} {...{ ctx, maps, current, create }} />;
}
function NewType({ ctx }) {
  const [title, T] = S(""),
    [fields, F] = S(""),
    [busy, B] = S(false);
  return (
    <details>
      <summary>Nowy typ elementu</summary>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          B(true);
          const ok = await ctx.call(
            "nodeTemplate",
            {
              title,
              fields: fields
                .split("\n")
                .map((v) => v.trim())
                .filter(Boolean),
            },
            "Dodano typ elementu",
          );
          if (ok) {
            F("");
            T("");
          }
          B(false);
        }}
      >
        <label>
          Nazwa typu
          <input
            required
            value={title}
            maxLength={55}
            placeholder="np. Biuro"
            onChange={(e) => T(e.target.value)}
          />
        </label>
        <label>
          Własne pola, po jednym w wierszu
          <textarea
            required
            placeholder={"Adres\\nLiczba stanowisk"}
            value={fields}
            onChange={(e) => F(e.target.value)}
          />
        </label>
        <small>Ten typ będzie dostępny na wszystkich mapach grupy.</small>
        <button className="outline" disabled={busy}>
          Dodaj typ
        </button>
      </form>
    </details>
  );
}
function Board({ ctx, current, maps, create }) {
  const { get, all, prefs, pref, users, me, admin } = ctx;
  const key = "map." + me.id + "." + current.id;
  const read = () => {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  };
  const [data, D] = S<any>(current),
    [dirty, Dirty] = S(0),
    [saving, B] = S(false),
    [failed, Fail] = S(false),
    [recover, Recover] = S(read),
    [view, V] = S({ x: 0, y: 0, z: 1 }),
    [size, Z] = S({ w: 900, h: 530 }),
    [selection, A] = S<string[]>([]),
    [edgeId, L] = S(""),
    [mode, U] = S("select"),
    [panel, P] = S(""),
    [layout, G] = S(-1),
    [snap, Snap] = S(true),
    [branchMove, W] = S(true),
    [fullscreen, Full] = S(false),
    [present, Play] = S(false),
    [area, Area] = S(null),
    [query, Q] = S(""),
    [link, Link] = S(""),
    [target, H] = S(""),
    [tip, Tip] = S(""),
    [guide, Guide] = S<any>(null);
  const stage = R<HTMLDivElement>(null),
    revision = R(current.version),
    count = R(0),
    undo = R<any[]>([]),
    redo = R<any[]>([]),
    buffer = R<any>(null),
    drag = R<any>(null),
    touch = R(new Map()),
    last = R(0),
    savingRef = R(false),
    savedEdit = R(0),
    latest = R(data);
  const writable =
      admin ||
      (ctx.write && (current.by === me.id || current.editors.includes(me.id))),
    access = admin || current.by === me.id;
  const graph = M(() => tree(data.nodes, data.edges), [data.nodes, data.edges]),
    box = M(() => bounds(data.nodes), [data.nodes]);
  const selected = graph.index.get(selection[0]),
    edge = data.edges.find((e) => e.id === edgeId),
    active = edge || selected;
  const focus = (id, details = true) => {
    L("");
    A(id ? [id] : []);
    if (details) P(id ? "Dane" : "");
  };
  const setView = (z, x = size.w / 2, y = size.h / 2) =>
    V((v) => {
      const zoom = Math.min(3, Math.max(0.00005, z));
      return {
        z: zoom,
        x: x - ((x - v.x) * zoom) / v.z,
        y: y - ((y - v.y) * zoom) / v.z,
      };
    });
  function fit(nodes = data.nodes) {
    const b = bounds(nodes),
      z = Math.min(
        1.15,
        Math.max(0.00005, Math.min((size.w - 100) / b.w, (size.h - 100) / b.h)),
      );
    V({
      x: (size.w - b.w * z) / 2 - b.l * z,
      y: (size.h - b.h * z) / 2 - b.t * z,
      z,
    });
  }
  E(() => {
    const el = stage.current;
    const observer = new ResizeObserver(() =>
      Z({ w: el.clientWidth, h: el.clientHeight }),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  E(() => {
    if (!ctx.mapTarget) fit();
  }, [size.w, size.h]);
  E(() => {
    const n =
      ctx.mapTarget?.map === current.id && graph.index.get(ctx.mapTarget.node);
    if (
      n &&
      stage.current.clientWidth === size.w &&
      stage.current.clientHeight === size.h
    ) {
      focus(n.id);
      fit([n]);
      ctx.MapTarget(null);
    }
  }, [ctx.mapTarget, size]);
  E(() => {
    if (!dirty && !savingRef.current && current.version !== revision.current) {
      revision.current = current.version;
      D(current);
      latest.current = current;
      undo.current = [];
      redo.current = [];
    }
  }, [current.version, dirty]);
  E(() => {
    const el = stage.current;
    const wheel = (e) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      setView(
        view.z * Math.exp(-e.deltaY * 0.0018),
        e.clientX - rect.x,
        e.clientY - rect.y,
      );
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [view.z]);
  function mutate(next, detail, saveHistory = true) {
    if (!writable) return;
    try {
      tree(next.nodes, next.edges);
    } catch (e) {
      ctx.err(e.message);
      return;
    }
    if (saveHistory) {
      undo.current = [...undo.current.slice(-29), latest.current];
      redo.current = [];
    }
    if (next.nodes.some((n) => n.tabs.length > 20)) {
      ctx.err("Możesz zapisać do 20 bloków i pól na elemencie.");
      return;
    }
    const copy = { ...next, detail };
    latest.current = copy;
    D(copy);
    Dirty(++count.current);
    Fail(false);
  }
  function replace(changes, desc = "Zmieniono właściwości") {
    mutate({ ...data, ...changes }, desc);
  }
  const patch = (n, changes) =>
    replace(
      {
        nodes: data.nodes.map((v) =>
          v.id === n.id ? { ...v, ...changes } : v,
        ),
      },
      "Zmieniono · " + n.title,
    );
  const change = (k, v) =>
    edge
      ? replace(
          {
            edges: data.edges.map((t) =>
              t.id === edge.id ? { ...t, [k]: v } : t,
            ),
          },
          "Zmieniono połączenie",
        )
      : patch(selected, { [k]: v });
  const restore = (forward) => {
    const stack = forward ? redo : undo;
    if (!stack.current.length) return;
    (forward ? undo : redo).current.push(latest.current);
    mutate(stack.current.pop(), forward ? "Ponowiono" : "Cofnięto", false);
  };
  const save = async () => {
    if (!dirty || savingRef.current) return;
    const serial = count.current;
    savingRef.current = true;
    B(true);
    const ok = await ctx.call("canvas", {
      ...latest.current,
      log: undefined,
      version: revision.current,
    });
    if (ok) {
      revision.current++;
      savedEdit.current = serial;
      if (serial === count.current) {
        Dirty(0);
        localStorage.removeItem(key);
        Recover(null);
      }
    } else Fail(true);
    savingRef.current = false;
    B(false);
  };
  E(() => {
    if (!dirty) return;
    const serial = dirty;
    const local = () => {
      try {
        localStorage.setItem(
          key,
          JSON.stringify({ ...latest.current, version: revision.current }),
        );
      } catch {}
    };
    const id = setTimeout(local, 100),
      persist = setTimeout(() => {
        if (!failed) save();
      }, 700);
    const leave = (e) => {
      local();
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", leave);
    return () => {
      clearTimeout(id);
      clearTimeout(persist);
      window.removeEventListener("beforeunload", leave);
      if (
        savedEdit.current !== serial &&
        serial === count.current &&
        !savingRef.current
      )
        local();
    };
  }, [dirty, saving, failed]);
  function add(parent = null) {
    const row = graph.index.get(parent),
      id = newId();
    const x = row ? row.x + row.w + 78 : (size.w / 2 - view.x) / view.z - 100;
    const y = row
      ? row.y + graph.children.get(parent).length * 146
      : (size.h / 2 - view.y) / view.z - 46;
    const n = make(row ? "Nowa gałąź" : "Nowy element", "Grupa", x, y, { id });
    replace(
      {
        nodes: [
          ...data.nodes.map((v) =>
            v === row ? { ...v, collapsed: false } : v,
          ),
          n,
        ],
        edges: row ? [...data.edges, connect(parent, id)] : data.edges,
      },
      "Dodano element",
    );
    focus(id);
  }
  function join(id) {
    if (!selected) return;
    const e = connect(selected.id, id, "Powiązanie");
    replace({ edges: [...data.edges, e] }, "Dodano połączenie");
    U("select");
    L(e.id);
    P("Relacja");
  }
  const copy = () =>
    (buffer.current = {
      nodes: data.nodes.filter((n) => selection.includes(n.id)),
      edges: data.edges.filter(
        (e) => selection.includes(e.a) && selection.includes(e.b),
      ),
    });
  const paste = () => {
    if (!buffer.current?.nodes.length) return;
    const ids = new Map(),
      nodes = buffer.current.nodes.map((n) => {
        const id = newId();
        ids.set(n.id, id);
        return { ...n, id, x: n.x + 45, y: n.y + 45, group: "" };
      });
    const edges = buffer.current.edges.map((e) => ({
      ...e,
      id: newId(),
      a: ids.get(e.a),
      b: ids.get(e.b),
    }));
    replace(
      { nodes: [...data.nodes, ...nodes], edges: [...data.edges, ...edges] },
      "Wklejono elementy",
    );
    A(nodes.map((n) => n.id));
    L("");
  };
  const remove = () => {
    if (edge) {
      replace(
        { edges: data.edges.filter((e) => e !== edge) },
        "Usunięto połączenie",
      );
      L("");
      P("");
      return;
    }
    if (
      !selection.length ||
      !confirm(
        "Usunąć zaznaczone elementy z mapy? Powiązane dane pozostaną w systemie.",
      )
    )
      return;
    replace(
      {
        nodes: data.nodes.filter((n) => !selection.includes(n.id)),
        edges: data.edges.filter(
          (e) => !selection.includes(e.a) && !selection.includes(e.b),
        ),
      },
      "Usunięto elementy",
    );
    focus("");
  };
  E(() => {
    const keydown = (e) => {
      if (
        document.querySelector(".shade:not(.mobile),.inspector") ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)
      )
        return;
      if (e.key === "Escape") {
        Full(false);
        Play(false);
        P("");
        U("select");
        return;
      }
      if (e.key === " " && selected) {
        e.preventDefault();
        ctx.open("canvasNode", selected);
        return;
      }
      if (!writable) return;
      if (e.ctrlKey || e.metaKey) {
        const k = e.key.toLowerCase();
        if (!["z", "y", "c", "v", "d", "s", "a"].includes(k)) return;
        e.preventDefault();
        if (k === "z" || k === "y") restore(k === "y" || e.shiftKey);
        if (k === "c" || k === "d") copy();
        if (k === "v" || k === "d") paste();
        if (k === "s") save();
        if (k === "a") A(data.nodes.map((n) => n.id));
      } else if (e.key === "Delete") remove();
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });
  const peers = Object.values<any>(ctx.presence).filter(
    (p) => p.id === current.id,
  );
  function point(e) {
    const rect = stage.current.getBoundingClientRect();
    return {
      x: (e.clientX - rect.x - view.x) / view.z,
      y: (e.clientY - rect.y - view.y) / view.z,
    };
  }
  function start(e, n = null) {
    if (
      e.button === 2 ||
      e.target.closest("button,input,select,textarea,.wire")
    )
      return;
    e.stopPropagation();
    stage.current.setPointerCapture(e.pointerId);
    const at = point(e);
    if (!n && compact && mode === "select") {
      const hit = visible.nodes
        .slice()
        .reverse()
        .find(
          (n) =>
            at.x >= n.x &&
            at.x <= n.x + n.w &&
            at.y >= n.y &&
            at.y <= n.y + n.h,
        );
      if (hit) {
        focus(hit.id);
        fit([hit]);
        return;
      }
    }
    touch.current.set(e.pointerId, at);
    if (touch.current.size === 2) {
      const [p, q] = [...touch.current.values()];
      drag.current = {
        pinch: true,
        distance: Math.hypot(p.x - q.x, p.y - q.y),
        view,
      };
      return;
    }
    const args = { at, x: e.clientX, y: e.clientY, view };
    if (!n || mode === "pan" || present) {
      if ((mode === "select" && e.shiftKey) || mode === "box")
        drag.current = { ...args, box: true };
      else drag.current = { ...args, pan: true };
      return;
    }
    if (mode === "link") {
      join(n.id);
      return;
    }
    const ids = e.shiftKey
      ? selection.includes(n.id)
        ? selection.filter((k) => k !== n.id)
        : [...selection, n.id]
      : selection.includes(n.id)
        ? selection
        : [n.id];
    L("");
    A(ids);
    const group = new Set(ids);
    if (n.group)
      for (const v of data.nodes) if (v.group === n.group) group.add(v.id);
    if (branchMove)
      for (const id of ids)
        for (const k of branch(id, graph.children)) group.add(k);
    drag.current = { ...args, n, ids: group, data };
  }
  function move(e) {
    const p = point(e);
    if (Date.now() - last.current > 240) {
      last.current = Date.now();
      fetch("/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "presence",
          id: current.id,
          ...p,
          editing: (panel && selected?.id) || "",
        }),
      }).catch(() => {});
    }
    const d = drag.current;
    if (!d) return;
    if (d.pinch) {
      const rect = stage.current.getBoundingClientRect();
      touch.current.set(e.pointerId, {
        x: (e.clientX - rect.x - d.view.x) / d.view.z,
        y: (e.clientY - rect.y - d.view.y) / d.view.z,
      });
      const [a, b] = [...touch.current.values()];
      if (a && b)
        setView(
          (d.view.z * Math.hypot(a.x - b.x, a.y - b.y)) /
            Math.max(d.distance, 1),
        );
      return;
    }
    let dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    if (Math.hypot(dx, dy) < 4 && !d.moved) return;
    d.moved = true;
    if (d.pan) {
      V({ ...d.view, x: d.view.x + dx, y: d.view.y + dy });
      return;
    }
    if (d.box) {
      const box = {
        x: Math.min(d.at.x, p.x),
        y: Math.min(d.at.y, p.y),
        w: Math.abs(p.x - d.at.x),
        h: Math.abs(p.y - d.at.y),
      };
      Area(box);
      A(
        data.nodes
          .filter(
            (n) =>
              n.x + n.w >= box.x &&
              n.x <= box.x + box.w &&
              n.y + n.h >= box.y &&
              n.y <= box.y + box.h,
          )
          .map((n) => n.id),
      );
      return;
    }
    if (!writable || d.n.locked) return;
    const snapTo = (n) => (snap ? Math.round(n / 12) * 12 : n);
    dx = snapTo(d.n.x + dx / view.z) - d.n.x;
    dy = snapTo(d.n.y + dy / view.z) - d.n.y;
    const nearby = d.data.nodes.find(
      (t) => !d.ids.has(t.id) && Math.abs(t.x - d.n.x - dx) < 5,
    );
    if (nearby) dx = nearby.x - d.n.x;
    Guide(nearby?.x ?? null);
    d.next = {
      ...d.data,
      nodes: d.data.nodes.map((n) =>
        d.ids.has(n.id) && !n.locked ? { ...n, x: n.x + dx, y: n.y + dy } : n,
      ),
    };
    D(d.next);
  }
  function end(e) {
    touch.current.delete(e.pointerId);
    const d = drag.current;
    drag.current = null;
    Area(null);
    Guide(null);
    if (!d) return;
    if (d.next) mutate(d.next, "Przesunięto elementy");
    else if (!d.moved && !d.pinch) {
      if (d.pan) focus("");
      else if (d.n) P("Dane");
    }
  }
  const visible = M(
    () => windowed(data, graph, view, size.w, size.h),
    [data.nodes, data.edges, graph, view, size],
  );
  const compact = visible.nodes.length > 180 && view.z < 0.45;
  const candidates = [
    "department",
    "user",
    "project",
    "task",
    "ticket",
    "form",
    "asset",
    "post",
    "canvas",
    "automation",
  ]
    .flatMap<any>(all)
    .filter((x) => x.org === me.org && x.id !== current.id);
  const multi = selection.length > 1;
  const templates = all("nodeTemplate");
  const custom = templates.find((t) => t.title === selected?.type);
  const pick = (key, label, options) => (
    <label>
      {label}
      <select
        aria-label={label}
        value={active[key] ?? options[0]}
        onChange={(e) => change(key, e.target.value)}
      >
        {options.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
    </label>
  );
  const input = (key, label, type = "text", fallback: any = "", opts = {}) => (
    <label key={key}>
      {label}
      <input
        type={type}
        {...opts}
        value={active[key] ?? fallback}
        onChange={(e) =>
          change(
            key,
            type === "number" || type === "range"
              ? Number(e.target.value)
              : e.target.value,
          )
        }
      />
    </label>
  );
  const flag = (key, label) => (
    <label className="row">
      <input
        type="checkbox"
        checked={!!active[key]}
        onChange={(e) => change(key, e.target.checked)}
      />
      {label}
    </label>
  );
  const people = (key, values, update) => (
    <div className="node-users">
      {users
        .filter((u) => key !== "editors" || u.role !== "Obserwator")
        .map((u) => (
          <label className="row" key={u.id}>
            <input
              type="checkbox"
              checked={values.includes(u.id)}
              onChange={() =>
                update(
                  key,
                  values.includes(u.id)
                    ? values.filter((id) => id !== u.id)
                    : [...values, u.id],
                )
              }
            />
            {u.name}
            <small>{u.role}</small>
          </label>
        ))}
    </div>
  );
  const linked = selected?.links.map(get).filter(Boolean) || [];
  const team = linked.find((n) => n.kind === "department");
  const stats = all("ticket").filter(
    (t) => selected?.members.includes(t.who) || selected?.links.includes(t.id),
  );
  const decorate = (n) => ({
    background: n.bg || undefined,
    color: n.color || undefined,
    borderColor: n.border || undefined,
    borderWidth: n.borderWidth,
    opacity: n.alpha,
    borderRadius: n.shape === 1 ? 0 : [3, 6].includes(n.shape) ? 500 : n.radius,
    fontSize: n.font,
    boxShadow: n.shadow === false ? "none" : undefined,
  });
  const changeMany = (fn, detail) =>
    replace(
      { nodes: data.nodes.map((n) => (selection.includes(n.id) ? fn(n) : n)) },
      detail,
    );
  const sharedStyle = () =>
    Object.fromEntries(
      [
        "bg",
        "color",
        "border",
        "borderWidth",
        "font",
        "alpha",
        "shadow",
        "radius",
        "shape",
        "w",
        "h",
        "icon",
      ].map((k) => [k, selected[k]]),
    );
  const mini = 180 / Math.max(box.w, box.h * 1.6);
  const overview = M(
    () =>
      data.nodes
        .map(
          (n) =>
            "M" +
            Math.round((n.x - box.l) * mini) +
            " " +
            Math.round((n.y - box.t) * mini) +
            "h" +
            Math.max(2, n.w * mini) +
            "v" +
            Math.max(2, n.h * mini) +
            "h-" +
            Math.max(2, n.w * mini) +
            "Z",
        )
        .join(""),
    [data.nodes, box],
  );

  return (
    <div
      className={
        "canvas-wrap " +
        (fullscreen || present ? "expanded-map " : "") +
        (present ? "presentation" : "")
      }
    >
      {!present && (
        <div className="map-top row wrap">
          <select
            aria-label="Wybierz mapę"
            value={current.id}
            disabled={!!dirty}
            onChange={(e) => pref("canvasId", e.target.value)}
          >
            {maps.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
          {ctx.write && (
            <button
              title="Utwórz mapę"
              disabled={!!dirty}
              onClick={() => create(initial(ctx))}
            >
              <Plus />
              Mapa
            </button>
          )}
          <button title="Ustawienia mapy" onClick={() => P("Mapa")}>
            <Settings2 />
          </button>
          <div className="spacer" />
          <small role="status">
            {failed
              ? "Konflikt lub błąd zapisu"
              : saving
                ? "Zapisuję…"
                : dirty
                  ? "Zmiany lokalne"
                  : writable
                    ? "Zapisano · v" + current.version
                    : "Tylko odczyt"}
          </small>
          {dirty > 0 && (
            <button disabled={saving} onClick={save}>
              <Save />
              Zapisz
            </button>
          )}
          <select
            aria-label="Eksportuj"
            value=""
            onChange={(e) => exportMap(e.target.value, data, ctx)}
          >
            <option value="" disabled>
              Eksport
            </option>
            {["SVG", "PNG", "PDF", "JSON"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <button
            title="Prezentacja"
            onClick={() => {
              Play(true);
              P("");
              fit();
            }}
          >
            Prezentuj
          </button>
          <button title="Pełny ekran" onClick={() => Full(!fullscreen)}>
            <Maximize2 />
          </button>
        </div>
      )}
      {(failed || recover) && (
        <div className="row wrap hint">
          <span>Masz niezapisane zmiany.</span>
          {recover && recover.version === current.version && !failed && (
            <button
              onClick={() => {
                mutate(recover, "Odzyskano szkic");
                Recover(null);
              }}
            >
              Wznów szkic
            </button>
          )}
          <button
            onClick={() => {
              const x = recover || data;
              create({
                ...x,
                id: undefined,
                log: undefined,
                title: x.title + " · kopia",
              });
            }}
          >
            Zapisz jako kopię
          </button>
          <button
            onClick={() => {
              D(current);
              latest.current = current;
              revision.current = current.version;
              savedEdit.current = count.current;
              Fail(false);
              Dirty(0);
              localStorage.removeItem(key);
              Recover(null);
              undo.current = [];
              redo.current = [];
            }}
          >
            Odrzuć i odśwież
          </button>
        </div>
      )}
      <div className="map-body">
        <div
          className={"map-board " + mode}
          data-total={data.nodes.length}
          tabIndex={0}
          role="application"
          aria-label="Obszar mapy"
          ref={stage}
          onPointerDown={(e) => start(e)}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          style={{
            backgroundPosition: view.x + "px " + view.y + "px",
            backgroundSize:
              Math.max(9, 24 * view.z) +
              "px " +
              Math.max(9, 24 * view.z) +
              "px",
          }}
        >
          <div
            className="map-world"
            style={{
              transform:
                "translate3d(" +
                view.x +
                "px," +
                view.y +
                "px,0) scale(" +
                view.z +
                ")",
            }}
          >
            <svg className="wires" width="1" height="1" overflow="visible">
              <defs>
                <marker
                  id="cap"
                  markerWidth="7"
                  markerHeight="7"
                  refX="6"
                  refY="3"
                  orient="auto-start-reverse"
                >
                  <path fill="#8e99b0" d="M0,0 L6,3 L0,6Z" />
                </marker>
              </defs>
              {compact ? (
                <g pointerEvents="none">
                  <path
                    fill="none"
                    stroke="#899ab5"
                    strokeWidth={Math.min(14, 1 / view.z)}
                    d={visible.edges
                      .map((e) =>
                        line(e, graph.index.get(e.a), graph.index.get(e.b)),
                      )
                      .join(" ")}
                  />
                  <path
                    fill="var(--accent)"
                    d={visible.nodes
                      .map(
                        (n) =>
                          "M" +
                          n.x +
                          " " +
                          n.y +
                          "h" +
                          n.w +
                          "v" +
                          n.h +
                          "h-" +
                          n.w +
                          "Z",
                      )
                      .join("")}
                  />
                </g>
              ) : (
                visible.edges.map((e) => {
                  const a = graph.index.get(e.a),
                    b = graph.index.get(e.b),
                    d = line(e, a, b);
                  return (
                    <g
                      className="wire"
                      key={e.id}
                      onClick={() => {
                        L(e.id);
                        A([]);
                        P("Relacja");
                      }}
                    >
                      <path className="hit" d={d} />
                      <path
                        className={e.flow ? "flow" : ""}
                        d={d}
                        strokeWidth={e === edge ? 3 : 1.75}
                        stroke={
                          e === edge ? "var(--accent)" : e.color || "#909db5"
                        }
                        strokeDasharray={e.dashed || e.flow ? "7 5" : ""}
                        markerStart={e.arrow === 2 ? "url(#cap)" : undefined}
                        markerEnd={e.arrow ? "url(#cap)" : undefined}
                      />
                      {e.label && (
                        <text
                          x={(a.x + b.x + (a.x > b.x ? b.w : a.w)) / 2}
                          y={(a.y + b.y + (a.h + b.h) / 2) / 2 - 8}
                          textAnchor="middle"
                        >
                          {e.label}
                        </text>
                      )}
                    </g>
                  );
                })
              )}
            </svg>
            {!compact &&
              visible.nodes.map((n) => (
                <div
                  key={n.id}
                  data-id={n.id}
                  onPointerDown={(e) => start(e, n)}
                  tabIndex={0}
                  role="group"
                  aria-label={n.title}
                  onKeyDown={(e) => {
                    if (e.target === e.currentTarget && e.key === "Enter")
                      focus(n.id);
                  }}
                  onFocus={(e) => {
                    if (e.target === e.currentTarget && !drag.current)
                      focus(n.id, false);
                  }}
                  className={
                    "map-node shape" +
                    n.shape +
                    (selection.includes(n.id) ? " picked" : "")
                  }
                  style={{
                    left: n.x,
                    top: n.y,
                    width: n.w,
                    height: n.h,
                    ...decorate(n),
                  }}
                >
                  <div className="row">
                    <small>
                      {n.icon || "◈"} {n.type}
                    </small>
                    <div className="spacer" />
                    {n.locked && <Lock />}
                    {!!graph.children.get(n.id).length && writable && (
                      <button
                        title="Zwiń lub rozwiń gałąź"
                        onClick={() => patch(n, { collapsed: !n.collapsed })}
                      >
                        {n.collapsed ? <ChevronRight /> : <ChevronDown />}
                      </button>
                    )}
                  </div>
                  <strong>{n.title}</strong>
                  <div className="map-meta">
                    {n.photo && (
                      <img src={n.photo} alt="" referrerPolicy="no-referrer" />
                    )}
                    {n.members.slice(0, 4).map((id) => (
                      <b key={id} title={get(id)?.name}>
                        {get(id)?.name?.[0]}
                      </b>
                    ))}
                    <small>
                      {n.status ||
                        n.tags ||
                        n.description ||
                        n.members.length + " osób"}{" "}
                      {n.links.length > 0 && " · " + n.links.length + " pow."}
                    </small>
                  </div>
                  {n.progress > 0 && <progress value={n.progress} max={100} />}
                  {writable && (
                    <button
                      className="node-add"
                      title="Dodaj gałąź"
                      onClick={() => add(n.id)}
                    >
                      <Plus />
                    </button>
                  )}
                </div>
              ))}
            {area && (
              <div
                className="map-area"
                style={{
                  left: area.x,
                  top: area.y,
                  width: area.w,
                  height: area.h,
                }}
              />
            )}
            {guide != null && (
              <div className="map-guide" style={{ left: guide }} />
            )}
            {peers.map((p) => (
              <span
                className="map-cursor"
                key={p.by}
                style={{ left: p.x, top: p.y }}
              >
                {get(p.by)?.name}
                {p.editing && " · edytuje"}
              </span>
            ))}
          </div>
        </div>
        {!present && (
          <div
            className="map-tools row"
            role="toolbar"
            aria-label="Narzędzia mapy"
          >
            <button
              aria-pressed={mode === "select"}
              title="Wybierz"
              onClick={() => U("select")}
            >
              <MousePointer2 />
            </button>
            <button
              title="Przesuń"
              aria-pressed={mode === "pan"}
              onClick={() => U("pan")}
            >
              <Hand />
            </button>
            <button
              title="Zaznacz prostokątem"
              aria-pressed={mode === "box"}
              onClick={() => U("box")}
            >
              <Expand />
            </button>
            {writable && (
              <>
                <button title="Dodaj element" onClick={() => add()}>
                  <Plus />
                </button>
                <button
                  title="Dodaj gałąź do zaznaczenia"
                  disabled={!selected}
                  onClick={() => add(selected.id)}
                >
                  <GitBranch />
                </button>
                <button
                  title="Połącz z innym elementem"
                  aria-pressed={mode === "link"}
                  disabled={!selected}
                  onClick={() => U(mode === "link" ? "select" : "link")}
                >
                  <Link2 />
                </button>
                <button
                  title="Cofnij"
                  disabled={!undo.current.length}
                  onClick={() => restore(false)}
                >
                  <Undo2 />
                </button>
                <button
                  title="Ponów"
                  disabled={!redo.current.length}
                  onClick={() => restore(true)}
                >
                  <Redo2 />
                </button>
                <select
                  aria-label="Układ mapy"
                  value={layout}
                  onChange={(e) => {
                    const n = +e.target.value;
                    G(n);
                    if (n >= 0) {
                      const nodes = arrange(data.nodes, data.edges, n).map(
                        (p, i) => (data.nodes[i].locked ? data.nodes[i] : p),
                      );
                      replace({ nodes }, "Zmieniono układ");
                      fit(nodes);
                    }
                  }}
                >
                  <option value={-1}>Swobodnie</option>
                  {layouts.map((x, i) => (
                    <option key={i} value={i}>
                      {x}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        )}
        <div className="map-tools map-zoom row">
          <button title="Oddal" onClick={() => setView(view.z / 1.2)}>
            <Minus />
          </button>
          <button title="Ustaw 100%" onClick={() => setView(1)}>
            {view.z < 0.01
              ? (view.z * 100).toFixed(2)
              : Math.round(view.z * 100)}
            %
          </button>
          <button title="Powiększ" onClick={() => setView(view.z * 1.2)}>
            <Plus />
          </button>
          <button title="Dopasuj do ekranu" onClick={() => fit()}>
            <Expand />
          </button>
          {present ? (
            <button onClick={() => Play(false)}>Zakończ</button>
          ) : (
            <button title="Lista i wyszukiwanie" onClick={() => P("Elementy")}>
              <Search />
            </button>
          )}
        </div>
        {compact && (
          <span className="map-tip">Przybliż, aby zobaczyć szczegóły</span>
        )}
        {mode === "link" && (
          <span className="map-tip">Wskaż drugi element</span>
        )}
        {!panel && !present && (
          <svg
            className="minimap"
            viewBox="0 0 180 112"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              V({
                ...view,
                x:
                  size.w / 2 -
                  (box.l + ((e.clientX - rect.x) * 180) / rect.width / mini) *
                    view.z,
                y:
                  size.h / 2 -
                  (box.t + ((e.clientY - rect.y) * 112) / rect.height / mini) *
                    view.z,
              });
            }}
          >
            <path fill="currentColor" d={overview} />
            <rect
              fill="#007aff19"
              stroke="var(--accent)"
              x={(-view.x / view.z - box.l) * mini}
              y={(-view.y / view.z - box.t) * mini}
              width={(size.w / view.z) * mini}
              height={(size.h / view.z) * mini}
            />
          </svg>
        )}
        {!!panel && !present && (
          <div className="map-panel stack">
            <div className="row">
              <b className="spacer">
                {panel === "Mapa"
                  ? "Ustawienia mapy"
                  : panel === "Elementy"
                    ? "Elementy"
                    : edge
                      ? "Połączenie"
                      : selected?.title}
              </b>
              <button title="Zamknij właściwości" onClick={() => P("")}>
                <X />
              </button>
            </div>
            {panel === "Mapa" ? (
              <>
                {admin && <NewType ctx={ctx} />}
                <label>
                  Nazwa mapy
                  <input
                    disabled={!writable}
                    value={data.title}
                    onChange={(e) => replace({ title: e.target.value })}
                  />
                </label>
                <label className="row">
                  <input
                    type="checkbox"
                    checked={snap}
                    onChange={() => Snap(!snap)}
                  />
                  Przyciągaj do siatki
                </label>
                <label className="row">
                  <input
                    type="checkbox"
                    checked={branchMove}
                    onChange={() => W(!branchMove)}
                  />
                  Przesuwaj całe gałęzie
                </label>
                {access && (
                  <>
                    <Picker
                      items={all("department")}
                      label="Dział"
                      value={data.department}
                      none="Cała firma"
                      set={(department) => replace({ department })}
                    />
                    <details>
                      <summary>
                        Widoczność ·{" "}
                        {data.readers.length || "wszyscy w zakresie"}
                      </summary>
                      {people("readers", data.readers, (k, v) =>
                        replace({ [k]: v }),
                      )}
                    </details>
                    <details>
                      <summary>Edytorzy</summary>
                      {people("editors", data.editors, (k, v) =>
                        replace({ [k]: v }),
                      )}
                    </details>
                  </>
                )}
                <small>
                  Położenie węzłów nie zmienia członkostwa. Dane wpisane na
                  mapie są widoczne dla wszystkich jej czytelników.
                </small>
                <details>
                  <summary>Historia zmian</summary>
                  {current.log
                    ?.slice()
                    .reverse()
                    .map((x) => (
                      <p key={x.version}>
                        {x.name} · {when(x.at)} · {x.detail}
                      </p>
                    ))}
                </details>
              </>
            ) : panel === "Elementy" ? (
              <>
                <input
                  placeholder="Szukaj węzła…"
                  value={query}
                  onChange={(e) => Q(e.target.value)}
                />
                {data.nodes
                  .filter((n) =>
                    n.title.toLowerCase().includes(query.toLowerCase()),
                  )
                  .slice(0, 120)
                  .map((n) => (
                    <button
                      key={n.id}
                      onClick={() => {
                        focus(n.id);
                        fit([n]);
                      }}
                    >
                      {n.title}
                    </button>
                  ))}
              </>
            ) : edge ? (
              <fieldset className="stack" disabled={!writable}>
                <small>
                  {graph.index.get(edge.a)?.title} →{" "}
                  {graph.index.get(edge.b)?.title}
                </small>
                {pick("type", "Relacja", relations)}
                {pick("style", "Linia", ["Krzywa", "Prosta", "Kątowa"])}
                {input("label", "Etykieta")}
                {input("condition", "Opis warunku")}
                {input("description", "Opis")}
                {input("color", "Kolor", "color", "#8292ae")}
                <label>
                  Strzałki
                  <select
                    value={edge.arrow}
                    onChange={(e) => change("arrow", +e.target.value)}
                  >
                    {["Brak", "W jedną stronę", "Obustronnie"].map((n, i) => (
                      <option value={i} key={i}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                {flag("flow", "Animowany przepływ")}
                {flag("dashed", "Linia przerywana")}
                <button onClick={remove}>Usuń połączenie</button>
              </fieldset>
            ) : selected ? (
              <>
                {multi && writable && (
                  <div className="row wrap">
                    <small>{selection.length} zaznaczonych</small>
                    <button
                      onClick={() => {
                        const g = newId();
                        changeMany((n) => ({ ...n, group: g }), "Grupowanie");
                      }}
                    >
                      Grupuj
                    </button>
                    <button
                      onClick={() =>
                        changeMany((n) => ({ ...n, group: "" }), "Rozgrupowano")
                      }
                    >
                      Rozgrupuj
                    </button>
                    {["x", "y"].map((k) => (
                      <button
                        key={k}
                        onClick={() =>
                          changeMany(
                            (n) => (n.locked ? n : { ...n, [k]: selected[k] }),
                            "Wyrównano",
                          )
                        }
                      >
                        Wyrównaj {k.toUpperCase()}
                      </button>
                    ))}
                  </div>
                )}
                <div className="pills">
                  {["Dane", "Osoby", "Relacje", "Bloki", "Styl"].map((n) => (
                    <button
                      key={n}
                      aria-pressed={panel === n}
                      onClick={() => P(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                {panel === "Dane" && (
                  <>
                    <fieldset className="stack" disabled={!writable}>
                      {input("title", "Nazwa elementu")}
                      {pick("type", "Rodzaj", [
                        ...nodeTypes,
                        ...templates.map((t) => t.title),
                      ])}
                      {custom?.fields.map((k) => (
                        <label key={k}>
                          {k}
                          <input
                            value={
                              selected.tabs.find(
                                (t) => t.type === "Pole" && t.title === k,
                              )?.content || ""
                            }
                            onChange={(e) =>
                              change("tabs", [
                                ...selected.tabs.filter(
                                  (t) => !(t.type === "Pole" && t.title === k),
                                ),
                                {
                                  type: "Pole",
                                  title: k,
                                  content: e.target.value,
                                },
                              ])
                            }
                          />
                        </label>
                      ))}
                      {selected.type === "Własny" &&
                        input("tags", "Nazwa typu i tagi")}
                      <label>
                        Opis
                        <textarea
                          value={selected.description || ""}
                          onChange={(e) =>
                            change("description", e.target.value)
                          }
                        />
                      </label>
                      {selected.type !== "Własny" && input("tags", "Tagi")}
                      {input("status", "Status")}
                      {input("location", "Lokalizacja")}
                      {input("hours", "Godziny pracy")}
                      {input("contact", "Kontakt")}
                      {input("progress", "Postęp", "range", 0)}
                      {flag("locked", "Zablokuj pozycję")}
                    </fieldset>
                    {writable && (
                      <div className="row wrap">
                        <button
                          onClick={() => {
                            copy();
                            paste();
                          }}
                        >
                          <Copy />
                          Powiel
                        </button>
                        <button onClick={remove}>
                          <Trash2 />
                          Usuń
                        </button>
                      </div>
                    )}
                    {writable && ctx.canWrite(ctx.p) && (
                      <button
                        className="outline"
                        disabled={!!dirty}
                        onClick={() =>
                          ctx.open("task", {
                            title: selected.title,
                            body: selected.description,
                            who: selected.lead || me.id,
                            sourceNode: {
                              map: data.id,
                              node: selected.id,
                              version: current.version,
                            },
                          })
                        }
                      >
                        Utwórz zadanie z elementu
                        <ArrowUpRight />
                      </button>
                    )}
                  </>
                )}
                {panel === "Osoby" && (
                  <>
                    <fieldset disabled={!writable} className="stack">
                      {people("members", selected.members, change)}
                      <Picker
                        label="Kierownik"
                        items={selected.members.map(get).filter(Boolean)}
                        value={selected.lead}
                        set={(v) => change("lead", v)}
                      />
                    </fieldset>
                    {selected.members
                      .map(get)
                      .filter(Boolean)
                      .map((u) => (
                        <button key={u.id} onClick={() => visit(ctx, u)}>
                          {u.name} · {u.availability || "Dostępny"} ·{" "}
                          {
                            all("task").filter(
                              (t) => t.who === u.id && t.status !== 3,
                            ).length
                          }{" "}
                          zadań
                        </button>
                      ))}
                    {admin && team && (
                      <button
                        className="outline"
                        disabled={!!dirty}
                        onClick={() => {
                          if (
                            confirm(
                              "Zastąpić skład działu " +
                                team.title +
                                " oraz kierownika danymi z mapy?",
                            )
                          )
                            ctx.call(
                              "department",
                              {
                                ...team,
                                members: selected.members,
                                lead: selected.lead || "",
                              },
                              "Zmieniono skład działu",
                            );
                        }}
                      >
                        Zastosuj skład w dziale {team.title}
                      </button>
                    )}
                  </>
                )}
                {panel === "Relacje" && (
                  <>
                    {writable && (
                      <>
                        <Picker
                          label="Połącz z elementem"
                          items={data.nodes}
                          value={target}
                          set={H}
                        />
                        <button
                          disabled={!target}
                          onClick={() => {
                            join(target);
                            H("");
                          }}
                        >
                          Dodaj relację
                        </button>
                        <Picker
                          label="Rekord w aplikacji"
                          items={candidates.filter(
                            (x) => !selected.links.includes(x.id),
                          )}
                          value={link}
                          set={Link}
                        />
                        <button
                          disabled={!link}
                          onClick={() => {
                            change("links", [...selected.links, link]);
                            Link("");
                          }}
                        >
                          Podepnij rekord
                        </button>
                      </>
                    )}
                    {linked.map((x) => (
                      <div className="row" key={x.id}>
                        <button
                          className="spacer"
                          onClick={() => visit(ctx, x)}
                        >
                          {nameOf(x)}
                        </button>
                        {writable && (
                          <button
                            onClick={() =>
                              change(
                                "links",
                                selected.links.filter((id) => id !== x.id),
                              )
                            }
                          >
                            <X />
                          </button>
                        )}
                      </div>
                    ))}
                    {data.edges
                      .filter((e) => [e.a, e.b].includes(selected.id))
                      .map((e) => (
                        <button
                          key={e.id}
                          onClick={() => {
                            L(e.id);
                            A([]);
                            P("Relacja");
                          }}
                        >
                          {e.type} ·{" "}
                          {
                            graph.index.get(e.a === selected.id ? e.b : e.a)
                              ?.title
                          }
                        </button>
                      ))}
                    <b>Zgłoszenia · {stats.length}</b>
                    {stats.map((t) => (
                      <button key={t.id} onClick={() => visit(ctx, t)}>
                        {t.key} · {sla(t)}
                      </button>
                    ))}
                  </>
                )}
                {panel === "Bloki" && (
                  <fieldset disabled={!writable} className="stack">
                    {selected.tabs.map((t, i) => {
                      const changeT = (patch) =>
                        change(
                          "tabs",
                          selected.tabs.map((x, j) =>
                            i === j ? { ...x, ...patch } : x,
                          ),
                        );
                      return (
                        <details key={i} open>
                          <summary>{t.title}</summary>
                          <input
                            aria-label="Nazwa zakładki"
                            value={t.title}
                            onChange={(e) => changeT({ title: e.target.value })}
                          />
                          <textarea
                            aria-label="Zawartość"
                            value={t.content}
                            onChange={(e) =>
                              changeT({ content: e.target.value })
                            }
                          />
                          {t.type === "Lista" &&
                            t.content.split("\n").map((line, j) => (
                              <label className="row" key={j}>
                                <input
                                  type="checkbox"
                                  checked={line.startsWith("[x] ")}
                                  onChange={() =>
                                    changeT({
                                      content: t.content
                                        .split("\n")
                                        .map((z, k) =>
                                          j !== k
                                            ? z
                                            : z.startsWith("[x] ")
                                              ? z.slice(4)
                                              : "[x] " + z,
                                        )
                                        .join("\n"),
                                    })
                                  }
                                />
                                {line.replace(/^\[x\] /, "")}
                              </label>
                            ))}
                          {t.type === "Tabela" && (
                            <table>
                              <tbody>
                                {t.content.split("\n").map((line, j) => (
                                  <tr key={j}>
                                    {line.split("|").map((z, k) => (
                                      <td key={k}>{z}</td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                          {t.type === "Link" &&
                            /^https?:\/\//.test(t.content) && (
                              <a
                                target="_blank"
                                rel="noreferrer"
                                href={t.content}
                              >
                                Otwórz
                              </a>
                            )}
                          <button
                            onClick={() =>
                              change(
                                "tabs",
                                selected.tabs.filter((_, k) => k !== i),
                              )
                            }
                          >
                            Usuń blok
                          </button>
                        </details>
                      );
                    })}
                    {["Notatka", "Lista", "Tabela", "Link", "Komentarz"].map(
                      (type) => (
                        <button
                          key={type}
                          onClick={() =>
                            change("tabs", [
                              ...selected.tabs,
                              {
                                title: type,
                                type,
                                content:
                                  type === "Tabela"
                                    ? "Klucz | Wartość"
                                    : type === "Komentarz"
                                      ? me.name + " · " + when(Date.now()) + " "
                                      : "",
                              },
                            ])
                          }
                        >
                          <Plus />
                          {type}
                        </button>
                      ),
                    )}
                  </fieldset>
                )}
                {panel === "Styl" && (
                  <fieldset disabled={!writable} className="stack">
                    <label>
                      Kształt
                      <select
                        value={selected.shape}
                        onChange={(e) => change("shape", +e.target.value)}
                      >
                        {shapes.map((s, i) => (
                          <option value={i} key={i}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="pair">
                      {input("bg", "Tło", "color", "#ffffff")}
                      {input("color", "Tekst", "color", "#1d1d1f")}
                      {input("border", "Obrys", "color", "#007aff")}
                      {input("borderWidth", "Grubość", "number", 1, {
                        min: 0,
                        max: 8,
                      })}
                      {input("w", "Szerokość", "number", 216, {
                        min: selected.min || 135,
                        max: selected.max || 680,
                      })}
                      {input("h", "Wysokość", "number", 106, {
                        min: 74,
                        max: 600,
                      })}
                      {input("min", "Minimum", "number", 135, {
                        min: 90,
                        max: 600,
                      })}
                      {input("max", "Maksimum", "number", 680, {
                        min: 135,
                        max: 1200,
                      })}
                      {input("font", "Tekst w px", "number", 15, {
                        min: 10,
                        max: 30,
                      })}
                      {input("radius", "Narożniki", "number", 16, {
                        min: 0,
                        max: 100,
                      })}
                    </div>
                    {input("alpha", "Krycie", "range", 1, {
                      min: 0.3,
                      max: 1,
                      step: 0.05,
                    })}
                    {input("icon", "Symbol")}
                    {input("photo", "Obraz HTTPS")}
                    {flag("shadow", "Cień")}
                    <input
                      placeholder="Nazwa szablonu"
                      value={tip}
                      onChange={(e) => Tip(e.target.value)}
                    />
                    <button
                      disabled={!tip.trim()}
                      onClick={() => {
                        pref(
                          "styles",
                          [
                            ...(prefs.styles || []),
                            { title: tip, style: sharedStyle() },
                          ].slice(-20),
                        );
                        Tip("");
                      }}
                    >
                      Zapisz styl
                    </button>
                    {(prefs.styles || []).map((s, i) => (
                      <button key={i} onClick={() => patch(selected, s.style)}>
                        {s.title}
                      </button>
                    ))}
                  </fieldset>
                )}
              </>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
