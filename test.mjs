import { workflows } from "./workflow-test.mjs";
import { spawn } from "node:child_process";
import { strict as assert } from "node:assert";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { unlinkSync } from "node:fs";
const file = "check-" + randomUUID() + ".json",
  port = 4378;
const proc = spawn(process.execPath, ["server.mjs"], {
  env: {
    ...process.env,
    PORT: port,
    ORBIT_FILE: file,
    MONGO_URL: process.env.TEST_MONGO_URL || "",
    ORBIT_EMPTY: "0",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
function browser() {
  let cookie = "";
  return async (op, data = {}, fail = false) => {
    const res = await fetch("http://127.0.0.1:" + port + "/api", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ op, ...data }),
    });
    if (res.headers.get("set-cookie"))
      cookie = res.headers.get("set-cookie").split(";")[0];
    const body = await res.json();
    assert.equal(res.ok, !fail, op + " " + body?.error);
    return body?.rows || [];
  };
}
const a = browser(),
  b = browser(),
  c = browser(),
  password = "Lumo!2026";
try {
  await Promise.race([
    once(proc.stdout, "data"),
    once(proc, "exit").then(() => {
      throw Error("Start failed");
    }),
  ]);
  let rows = await a("login", { email: "mila@lumo.test", password });
  assert(!rows.some((t) => t.hash));
  await b("login", { email: "liwia@lumo.test", password });
  await b(
    "user",
    { email: "test@lumo.test", name: "Test", role: "Administrator", password },
    true,
  );
  await a("user", {
    email: "test@lumo.test",
    name: "Test",
    role: "Pracownik",
    password,
  });
  const priv = (await b("personal", { title: "Secret" })).find(
    (t) => t.title === "Secret",
  );
  assert(!(await a("state")).some((t) => t.id === priv.id));
  await a("remove", { id: priv.id }, true);
  const updated = (
    await b("personal", { ...priv, star: true, done: true })
  ).find((t) => t.id === priv.id);
  assert(updated.star && updated.done);
  await a("personal", { ...updated, done: false }, true);
  await b("remove", { id: priv.id });
  const board = (
    await a("department", { title: "Zarząd", lead: "p0", members: [] })
  ).find((d) => d.kind === "department" && d.title === "Zarząd");
  assert.deepEqual(board.members, ["p0"]);
  const it = (
    await a("department", {
      title: "IT",
      parent: board.id,
      members: ["p1", "p2", "p1"],
      lead: "p1",
    })
  ).find((d) => d.kind === "department" && d.title === "IT");
  assert.deepEqual(it.members, ["p1", "p2"]);
  assert((await b("state")).some((d) => d.id === it.id));
  await b("department", { title: "HR", members: [] }, true);
  await b("department", { ...it, title: "Pomoc" }, true);
  await b("removeDepartment", it, true);
  await a("department", { title: " it ", members: [] }, true);
  await a("department", { ...board, parent: it.id }, true);
  await a("removeDepartment", board, true);
  const edited = (await a("department", { ...it, title: "Dział IT" })).find(
    (d) => d.id === it.id,
  );
  await a("department", { ...it, title: "Oryginał" }, true);
  const ticket = (
    await b("ticket", {
      title: "Incident",
      tag: "Awaria",
      scope: 2,
      urgency: 2,
    })
  ).find((t) => t.title === "Incident");
  assert.equal(ticket.priority, 3);
  await a("comment", { id: ticket.id, text: "IT only", internal: true });
  assert(!(await b("state")).find((t) => t.id === ticket.id).notes);
  await a("triage", { id: ticket.id, status: 4, who: "p1" });
  assert.equal(
    (await b("comment", { id: ticket.id, text: "Again" })).find(
      (t) => t.id === ticket.id,
    ).status,
    1,
  );
  await workflows(a, b, browser, password);
  rows = await c("register", {
    name: "Test",
    company: "Test",
    email: "test2@lumo.test",
    password,
  });
  assert(!rows.some((t) => t.id === "p0" || t.id === "t1"));
  const foreign = rows.find((t) => t.kind === "user");
  assert(!rows.some((t) => t.kind === "department"));
  await c("department", { ...board, title: "Inny" }, true);
  await c("department", { parent: board.id, title: "Inny", members: [] }, true);
  await a("department", { ...edited, members: [foreign.id] }, true);
  await a("department", { ...edited, lead: foreign.id }, true);
  await c("comment", { id: "t1", text: "fail" }, true);
  await c("apply", { id: "w1", text: "Offer" });
  await a("partner", {
    id: "w1",
    partner: rows.find((t) => t.kind === "org").id,
    project: "j0",
  });
  const shared = await c("state");
  assert(!shared.some((t) => t.kind === "department"));
  await a("removeDepartment", edited);
  const after = await a("removeDepartment", board);
  assert(!after.some((t) => t.id === board.id || t.id === edited.id));
  assert(after.some((t) => t.id === "p1" && t.role === "Agent IT"));
  console.log(
    "OK · prywatne To Do, struktura firmy, kierownicy, ochrona hierarchii i izolacja grup",
  );
  assert(
    shared.some((t) => t.id === "t1") &&
      !shared.some((t) => t.id === "t13" || t.kind === "ticket"),
  );
  console.log("OK · konta, role, widoczność, IT, zmiana statusu, WORLD");
} finally {
  proc.kill();
  if (!process.env.TEST_MONGO_URL)
    try {
      unlinkSync(file);
    } catch {}
}
