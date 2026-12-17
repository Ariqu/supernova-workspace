import { catalog } from "./catalog.mjs";
import { strict as assert } from "node:assert";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { rmSync } from "node:fs";
const file = "check-" + randomUUID() + ".json";
const proc = spawn(process.execPath, ["server.mjs"], {
  env: {
    ...process.env,
    PORT: "4574",
    ORBIT_FILE: file,
    ORBIT_EMPTY: "0",
    MONGO_URL: "",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
function client() {
  let cookie = "";
  return async (op, data = {}, fail = false) => {
    const response = await fetch("http://127.0.0.1:4574/api", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie },
      body: JSON.stringify({ op, ...data }),
    });
    if (response.headers.get("set-cookie"))
      cookie = response.headers.get("set-cookie").split(";")[0];
    const body = await response.json();
    assert.equal(response.ok, !fail, (data.line || op) + " " + body?.error);
    if (op === "console" && !fail)
      assert.equal(typeof body.output, "string", data.line);
    return body;
  };
}
const a = client(),
  b = client(),
  c = client(),
  password = "Lumo!2026",
  seen = new Set();
const run = async (line) => {
  const res = await a("console", { line });
  seen.add(line.slice(1).split(" ")[0]);
  return res.output;
};
try {
  await Promise.race([
    once(proc.stdout, "data"),
    once(proc, "exit").then(() => {
      throw Error("Server failed");
    }),
  ]);
  await a("login", { email: "mila@lumo.test", password });
  await b("login", { email: "liwia@lumo.test", password });
  await c("register", {
    company: "Inna grupa",
    name: "B",
    email: "b@other.test",
    password,
    groupType: "friends",
  });
  await b("console", { line: "/summary" }, true);
  await c("console", { line: "/project AUR" }, true);
  await b("invite", { role: "Pracownik" }, true);
  const add = await run('/adduser "Aurora Mobile" liwia@lumo.test Obserwator');
  assert.match(add, /Liwia Merel/);
  await b("comment", { id: "t1", text: "nie" }, true);
  assert.match(await run("/members AUR"), /Obserwator/);
  assert.match(await run('/userprojects "Liwia Merel"'), /Aurora/);
  await run("/removeuser AUR liwia@lumo.test");
  await b("comment", { id: "t1", text: "tak" });
  await run("/settheme default_white");
  assert.equal(
    (await b("state")).rows.find((r) => r.kind === "org").defaultTheme,
    "default_white",
  );
  assert.equal(
    (await c("state")).rows.find((r) => r.kind === "org").defaultTheme,
    undefined,
  );
  await run("/settheme default_black");
  const people = await run("/alluser -list -new -alphabet -active");
  assert(
    people.indexOf("Ina Riven") >= 0 &&
      people.indexOf("Ina Riven") < people.indexOf("Mila Solwen"),
  );
  assert(!people.includes("b@other.test"));
  assert.match(
    await run('/alluser -list -role "Agent IT" -find natan'),
    /^1 kont/,
  );
  for (const line of [
    "/alluser -list -bad",
    "/settheme white",
    "/setrole mila@lumo.test Pracownik",
    "/assign AUR-128 b@other.test",
    "/move AUR-128 5",
    "/due AUR-128 2026-02-31",
    '/project "test',
    "/volume 140",
    "/xyz",
  ]) {
    await a("console", { line }, true);
  }
  const code = (await run("/invite Pracownik")).split(" ")[0];
  assert(!(await b("state")).rows.some((x) => x.kind === "invite"));
  const join = await client()("join", {
    code,
    email: "new@example.test",
    password,
    name: "Test",
    role: "Administrator",
  });
  assert.equal(join.rows.find((x) => x.id === join.me).role, "Pracownik");
  await client()(
    "join",
    { code, email: "again@example.test", password, name: "Test" },
    true,
  );
  const other = (await run("/invite")).split(" ")[0];
  assert.match(await run("/invites"), new RegExp(other));
  await run("/revoke " + other);
  assert(!(await run("/invites")).includes(other));
  const cmds = `user p4
roles
newrole Projektant
setrole p4 Projektant
suspend p4
restore p4
group
renamegroup Atlas
whoami
admins
agents
projects
project AUR
newproject DEM Test
renameproject DEM Demo
setrepo DEM org/name
unlinkrepo DEM
progress AUR
workload AUR
activity AUR
labels AUR
backlog AUR
tasks AUR
newtask DEM "Test zadania"
task DEM-1
renametask DEM-1 "Nowa nazwa"
describe DEM-1 "Opis testowy"
assign DEM-1 p2
unassign DEM-1
move DEM-1 "W toku"
priority DEM-1 Wysoki
due DEM-1 2027-01-11
cleardue DEM-1
tag DEM-1 Design
estimate DEM-1 5
duplicate DEM-1
comment DEM-1 "Próba"
comments DEM-1
history DEM-1
step DEM-1 "Krok 1"
check DEM-1 1
uncheck DEM-1 1
search design
mine
today
overdue
upcoming
unassigned
review
stale
finished
tickets
ticket IT-1
services
take IT-1
delegate IT-1 p1
release IT-1
triage IT-1 2
approve IT-1
reject IT-5
wait IT-1
resolve IT-1
close IT-1
reopen IT-1
reply IT-1 "Test odpowiedzi"
note IT-1 "Tylko IT"
thread IT-1
queue
myqueue
unowned
approvals
waiting
sla IT-1
breaches
atrisk
findticket Dostęp
newticket Awaria "Nowe zgłoszenie"
inbox
unread
read n0
readall
star n0
unstar n0
archive n0
archived
unarchive n0
todo Test
todos
complete m1
reschedule m1 2027-01-11
event 2027-02-01 09:00 Spotkanie
agenda 2027-02-01
focus 25
timer
pause
resume
resettime
sound off
volume 10
accent #aabbcc
density compact
theme group
summary
capacity
throughput
priorities
deskstats
help
clear`;
  for (const cmd of cmds.split("\n")) await run("/" + cmd);
  assert.equal(catalog.length, 118);
  assert.deepEqual([...seen].sort(), catalog.map((x) => x.name).sort());
  const { rows } = await a("state");
  const task = rows.find((x) => x.key === "DEM-1");
  assert.equal(task.estimate, 5);
  assert.equal(task.status, 1);
  await a("task", { ...task, title: "Bieżąca wersja" });
  await a("task", { ...task, title: "Nieaktualne nadpisanie" }, true);
  assert.equal(
    (await a("state")).rows.find((t) => t.key === "DEM-1").title,
    "Bieżąca wersja",
  );
  assert.equal(task.checks[0].done, false);
  assert.equal(task.comments[0].text, "Próba");
  assert.equal(rows.find((x) => x.key === "IT-1").status, 1);
  assert.equal(rows.find((x) => x.id === "n0").archived, false);
  assert.equal(rows.find((x) => x.kind === "prefs").data.accent, "#aabbcc");
  await b("notice", { id: "n0", read: true }, true);
  console.log(
    "OK · 118 komend, zaproszenia, izolacja grup, uprawnienia, błędne parametry",
  );
} finally {
  proc.kill();
  if (proc.exitCode === null && proc.signalCode === null)
    await once(proc, "exit");
  rmSync(file, { force: true });
}
