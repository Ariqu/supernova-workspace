import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { unlinkSync, readFileSync } from "node:fs";
const file = "orbit-test-" + randomUUID() + ".json",
  port = 4463,
  url = "http://127.0.0.1:" + port;
let proc;
async function start() {
  proc = spawn(process.execPath, ["server.mjs"], {
    env: {
      ...process.env,
      MONGO_URL: "",
      ORBIT_FILE: file,
      ORBIT_EMPTY: "0",
      PORT: String(port),
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  await Promise.race([
    once(proc.stdout, "data"),
    once(proc, "exit").then(() => {
      throw Error("start");
    }),
  ]);
}
async function stop() {
  if (proc.exitCode === null) {
    proc.kill();
    await once(proc, "exit");
  }
}
function client() {
  let cookie = "";
  const request = async (op, data = {}, fail = false) => {
    const res = await fetch(url + "/api", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ ...data, op }),
    });
    const body = await res.json();
    assert.equal(res.ok, !fail, op + " " + (body?.error || "powinno odrzucić"));
    if (res.headers.get("set-cookie"))
      cookie = res.headers.get("set-cookie").split(";")[0];
    return body;
  };
  request.download = (id) =>
    fetch(url + "/api/file/" + id, { headers: { cookie } });
  return request;
}
const a = client(),
  u = client(),
  it = client(),
  o = client(),
  other = client();
const login = (c, name) =>
  c("login", { email: name + "@lumo.test", password: "Lumo!2026" });
const get = (d, id = d.saved) => d.rows.find((x) => x.id === id);
try {
  await start();
  const beforeLogin = readFileSync(file, "utf8");
  await login(a, "mila");
  assert.equal(readFileSync(file + ".bak", "utf8"), beforeLogin);
  await login(u, "liwia");
  await login(it, "natan");
  await login(o, "tymon");
  await other("register", {
    company: "Others",
    email: "outsider@test.xx",
    name: "Other",
    password: "Temp1234!",
  });
  const show = {
    mode: "all",
    rules: [{ op: "eq", field: "type", value: "Sprzęt" }],
  };
  const definition = {
    title: "Wniosek o sprzęt",
    fields: [
      {
        id: "type",
        label: "Kategoria",
        type: "select",
        options: ["Sprzęt", "Inne"],
        required: true,
      },
      { id: "serial", label: "Numer", type: "text", required: true, show },
      { id: "file", type: "file", label: "Plik" },
    ],
  };
  await it("publishForm", { definition }, true);
  const draft = get(await a("saveForm", { definition }));
  assert(!get(await u("state"), draft.id));
  const published = get(await a("publishForm", { ...draft, definition }));
  assert(!get(await other("state"), draft.id));
  const current = get(await u("state"), draft.id);
  assert(current.published && !current.versions && !current.draft);
  const id = draft.id;
  await u("submit", { id, number: 1, values: { type: "Sprzęt" } }, true);
  const { file: f } = await u("upload", {
    name: "plan.txt",
    content: Buffer.from("tekst").toString("base64"),
  });
  await o(
    "submit",
    { id, number: 1, values: { type: "Inne", file: [f.id] } },
    true,
  );
  const values = { type: "Sprzęt", serial: "123", file: [f.id] };
  const t = get(await u("submit", { id, number: 1, values }));
  assert.equal(await (await u.download(f.id)).text(), "tekst");
  assert(!(await o.download(f.id)).ok && !(await other.download(f.id)).ok);
  assert(!get(await o("state"), t.id));
  const v2 = get(
    await a("publishForm", {
      ...published,
      definition: {
        ...definition,
        fields: [
          ...definition.fields,
          { id: "new", type: "number", label: "Ile" },
        ],
      },
    }),
  );
  assert.equal(v2.published.number, 2);
  await u("submit", { id, number: 1, values }, true);
  assert.equal(
    get(await u("state"), t.id).submission.definition.fields.length,
    3,
  );
  const change = {
    id: t.id,
    version: 1,
    values: { ...values, serial: "456" },
    reason: "Literówka",
    correct: true,
    confirm: true,
  };
  for (const c of [u, o, it, other]) await c("correct", change, true);
  for (const invalid of [
    { correct: false },
    { reason: "" },
    { confirm: false },
    { version: 0 },
    { values: { ...change.values, file: [] } },
  ])
    await a("correct", { ...change, ...invalid }, true);
  const saved = get(await a("correct", change), t.id);
  assert.equal(saved.submission.original.serial, "123");
  assert.equal(saved.submission.corrections[0].changes[0].after, "456");
  await a("correct", change, true);
  const assigned = get(
    await it("triage", {
      ...saved,
      status: 1,
      who: "p1",
      submission: {},
      title: "override",
    }),
    t.id,
  );
  assert.equal(assigned.submission.values.serial, "456");
  const del = { id: t.id, version: assigned.version, confirm: true };
  await it("discardSubmission", del, true);
  await u("discardSubmission", del);
  assert(!get(await a("state"), t.id) && !(await u.download(f.id)).ok);
  const another = get(
    await o("submit", {
      id,
      number: 2,
      values: { type: "Inne", serial: "hidden" },
    }),
  );
  assert(!another.submission.values.serial && another.key !== t.key);
  const dep = (
    await a("department", { title: "HR", members: ["p2"] })
  ).rows.find((x) => x.kind === "department");
  const limited = get(
    await a("publishForm", {
      definition: { ...definition, department: dep.id, route: dep.id },
    }),
  );
  assert(!get(await o("state"), limited.id));
  const hidden = get(
    await u("submit", { id: limited.id, number: 1, values: { type: "Inne" } }),
  );
  assert(!get(await it("state"), hidden.id));
  await it("triage", { ...hidden, status: 1 }, true);
  console.log(
    "OK · wersje, pola warunkowe, pliki, uprawnienia, potwierdzona korekta, historia, usuwanie",
  );
  const custom = {
    title: "Lokalizacja biura",
    fields: ["Kod biura", "Liczba biurek"],
  };
  await u("nodeTemplate", custom, true);
  const kind = get(await a("nodeTemplate", custom));
  assert.deepEqual(get(await u("state"), kind.id).fields, custom.fields);
  assert(!get(await other("state"), kind.id));
  await a("nodeTemplate", custom, true);
  const map = get(
    await a("canvas", {
      title: "Schemat",
      nodes: [
        { id: "root", title: "Firma", bg: "#112233" },
        {
          id: "it",
          type: kind.title,
          title: "IT",
          x: 260,
          members: ["p2"],
          links: [hidden.id, limited.id],
        },
      ],
      edges: [{ id: "edge", a: "root", b: "it", type: "Podlega pod" }],
      editors: ["p2"],
    }),
  );
  assert.equal(map.version, 1);
  assert.equal(map.nodes[0].bg, "#112233");
  assert.deepEqual(get(await o("state"), map.id).nodes[1].links, []);
  assert(!get(await other("state"), map.id));
  await o("canvas", map, true);
  const join = { id: "back", a: "it", b: "root", type: "Należy do" };
  await a("canvas", { ...map, edges: [...map.edges, join] }, true);
  await u("canvas", { ...map, readers: ["p2"] }, true);
  const updated = get(
    await u("canvas", {
      ...map,
      edges: [...map.edges, { ...join, type: "Współpracuje z" }],
    }),
  );
  assert.equal(updated.version, 2);
  await a("canvas", map, true);
  const privateMap = get(await a("canvas", { ...updated, department: dep.id }));
  assert(!get(await it("state"), privateMap.id));
  await it("canvas", privateMap, true);
  const project = (await a("state")).rows.find((r) => r.kind === "project");
  const task = {
    title: "Przygotuj biuro",
    who: "p2",
    project: project.id,
    status: 0,
    priority: 1,
    sourceNode: { map: map.id, node: "it", version: privateMap.version },
  };
  const after = await a("task", task);
  assert(
    get(after, map.id).nodes[1].links.includes(
      after.rows.find((t) => t.title === task.title && t.kind === "task").id,
    ),
  );
  await a("task", task, true);
  console.log(
    "OK · mapa, cykle, uprawnienia, ukryte powiązania i konflikt dwóch edycji",
  );
  const rule = {
    title: "Krytyczne awarie",
    enabled: true,
    trigger: "Utworzono zgłoszenie",
    actions: [{ name: "Ustaw priorytet", value: "3" }],
    when: { field: "type", op: "eq", value: "Awaria" },
  };
  await it("automation", rule, true);
  const before = await a("state");
  const sim = await a("testAutomation", { ...rule, target: another.id });
  assert.deepEqual(sim.simulation, []);
  assert.equal((await a("state")).rows.length, before.rows.length);
  const auto = get(await a("automation", rule));
  const tested = await u("ticket", { title: "Bez sieci", tag: "Awaria" });
  const incident = tested.rows.find(
    (t) => t.kind === "ticket" && t.title === "Bez sieci",
  );
  assert.equal(incident.priority, 3);
  assert.equal(incident.history.at(-1).detail, rule.title);
  assert.deepEqual(
    (await a("testAutomation", { ...rule, target: incident.id })).simulation,
    ["Ustaw priorytet"],
  );
  assert.equal(
    (await a("state")).rows.filter(
      (x) => x.kind === "run" && x.rule === auto.id,
    ).length,
    1,
  );
  assert(!tested.rows.some((x) => x.kind === "run" || x.kind === "automation"));
  console.log(
    "OK · automatyzacja, symulacja bez skutków, jednorazowe wykonanie i historia",
  );
  for (const type of ["company", "freelance", "private"]) {
    const c = client(),
      start = await c("register", {
        setup: true,
        email: type + "@test.xx",
        name: "Nila",
        password: "Temp1234!",
      });
    assert(start.rows.find((x) => x.kind === "org").needsSetup);
    await c(
      "setupWorkspace",
      { initial: true, title: "Studio", type: "other" },
      true,
    );
    const data = await c("setupWorkspace", {
      initial: true,
      type,
      title: "Studio",
    });
    assert.equal(data.rows.find((x) => x.kind === "org").groupType, type);
    assert(data.rows.find((x) => x.kind === "prefs").data.widgets.length > 0);
    await c("setupWorkspace", { initial: true, type, title: "Zastąp" }, true);
  }
  await u("setupWorkspace", { type: "private", title: "Zmiana" }, true);
  console.log(
    "OK · rejestracja i konfiguracja firmy, zleceń i prywatnego projektu",
  );
  await stop();
  await start();
  await login(a, "mila");
  assert(get(await a("state"), limited.id).published);
  assert.equal(readFileSync(file + ".bak", "utf8"), beforeLogin);
  console.log("OK · kopia przed zapisem i odtworzenie stanu po restarcie");
} finally {
  await stop();
  for (const suffix of ["", ".bak"])
    try {
      unlinkSync(file + suffix);
    } catch {}
}
