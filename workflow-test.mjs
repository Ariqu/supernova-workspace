import assert from "node:assert/strict";
import {
  simulateCapacity,
  forecast,
  collisions,
  deskReport,
  risk,
  processTemplates,
} from "./workflow.mjs";
import { measure } from "./sla.mjs";
export async function workflows(a, b, browser, password) {
  const it = browser(),
    viewer = browser();
  await it("login", { email: "natan@lumo.test", password });
  await viewer("login", { email: "tymon@lumo.test", password });
  const get = (rows, id) => rows.find((t) => t.id === id);
  const by = (rows, title) =>
    rows.find((x) => x.title === title && x.kind !== "notice");
  let todo = by(await viewer("teamTodo", { title: "Shared" }), "Shared");
  assert.equal(get(await b("state"), todo.id).by, "p5");
  let owned = get(await b("teamTodo", { ...todo, who: "p2" }), todo.id);
  await b("teamTodo", { ...owned, title: "Oops" }, true);
  await it("teamTodo", { ...owned, done: true }, true);
  await viewer("teamTodo", { ...todo, done: true }, true);
  await b("discardTodo", owned, true);
  owned = get(await b("teamTodo", { ...owned, done: true }), todo.id);
  assert(owned.done);
  await viewer("discardTodo", owned);
  const personal = by(await b("personal", { title: "Private" }), "Private");
  await a("focusStart", { target: personal.id, minutes: 25 }, true);
  const session = (
    await b("focusStart", { target: personal.id, minutes: 25 })
  ).find((x) => x.kind === "focus");
  assert(!get(await a("state"), session.id));
  await b("focusStart", { target: "t3", minutes: 0 }, true);
  let pause = get(await b("focusPause", session), session.id);
  await b("focusSave", session, true);
  const running = get(await b("focusResume", pause), session.id);
  const logs = await b("focusSave", running);
  assert(
    logs.some(
      (l) =>
        l.kind === "worklog" &&
        l.target === personal.id &&
        l.elapsed >= pause.value,
    ),
  );
  assert(!get(logs, session.id));
  assert(!(await a("state")).some((x) => x.kind === "worklog"));
  const task = {
    project: "j0",
    status: 0,
    priority: 1,
    title: "Initial",
    who: "p2",
  };
  let t = by(await b("task", task), "Initial");
  assert(
    !(await it("state")).some((x) => x.kind === "notice" && x.target === t.id),
  );
  const child = by(
    await b("task", { ...task, title: "Dependent", depends: [t.id] }),
    "Dependent",
  );
  await b("task", { ...t, depends: [child.id] }, true);
  await b("task", { ...child, depends: ["t13"] }, true);
  await b("task", { ...child, status: 1 }, true);
  await b("remove", { id: t.id }, true);
  await b("focusStart", { target: child.id, minutes: 0 }, true);
  t = get(await a("task", { ...t, status: 3 }), t.id);
  assert(
    (await b("state")).some(
      (x) => x.target === child.id && x.title.startsWith("Odblokowano"),
    ),
  );
  await b("task", { ...child, status: 1 });
  await a("task", { ...t, status: 1 }, true);
  const process = {
    tag: "Odejście",
    title: "Exit",
    date: "2028-07-14",
    answers: ["Anna", "Marek", "QA"],
  };
  await b("ticket", { ...process, answers: [] }, true);
  await b("ticket", { ...process, answers: ["Anna", "ANNA", "HR"] }, true);
  await b("ticket", { ...process, date: "" }, true);
  let ticket = by(await b("ticket", process), "Exit");
  assert.equal(ticket.status, 2);
  assert.equal(ticket.checks.length, 5);
  const step = (index) => ({ id: ticket.id, index, version: ticket.version });
  await it("processStep", step(0), true);
  await it("triage", { ...ticket, status: 1 }, true);
  await a("triage", { ...ticket, status: 4 }, true);
  ticket = get(await a("triage", { ...ticket, status: 1 }), ticket.id);
  assert(ticket.decision.approved);
  await b("processStep", step(0), true);
  await it("processStep", step(1), true);
  await it(
    "triage",
    { ...ticket, status: 5, checks: ticket.checks.map(() => ({ done: true })) },
    true,
  );
  const stale = step(0);
  for (let i = 0; i < 5; i++) {
    ticket = get(await it("processStep", step(i)), ticket.id);
    assert(ticket.checks[i].done && ticket.checks[i].name === "Natan Orwin");
    if (!i) await it("processStep", { ...stale, index: 1 }, true);
  }
  ticket = get(await it("triage", { ...ticket, status: 4 }), ticket.id);
  assert(ticket.resolved);
  assert(!(await b("state")).some((t) => t.kind === "audit"));
  assert(!(await viewer("state")).some((t) => t.id === ticket.id));
  assert.equal(
    (await a("state")).filter(
      (t) => t.kind === "audit" && t.action === "Krok procesu",
    ).length,
    5,
  );
  for (const template of processTemplates) {
    const item = by(
      await b("ticket", {
        ...process,
        tag: template.type,
        title: template.title,
        answers: template.fields.map((_, i) => "test" + i),
      }),
      template.title,
    );
    assert.equal(item.checks.length, template.steps.length);
    const rejected = get(await a("triage", { ...item, status: 6 }), item.id);
    await a("triage", { ...rejected, status: 1 }, true);
  }
  const rows = await a("state");
  const preview = rows
    .filter(
      (x) =>
        x.who === "p1" &&
        (x.kind === "task"
          ? x.status !== 3
          : x.kind === "ticket" && x.status < 4),
    )
    .map((x) => ({ id: x.id, version: x.version || 0 }));
  const plan = { from: "p1", to: "p0", preview };
  await it("handover", plan, true);
  await a("handover", { ...plan, to: "p1" }, true);
  await a("handover", { ...plan, to: "p2" }, true);
  await a("handover", { ...plan, preview: preview.slice(1) }, true);
  const result = await a("handover", plan);
  assert(preview.every(({ id }) => get(result, id).who === "p0"));
  assert.equal(get(result, ticket.id).who, "p1");
  assert(
    result.some((t) => t.kind === "audit" && t.action === "Przekazanie pracy"),
  );
  await a("handover", plan, true);
  console.log(
    "OK · wspólne To Do, prywatne sesje, zależności, akceptacja i kroki IT, audyt, przekazanie",
  );
}
const graph = forecast(
  [
    { id: "a", estimate: 8 },
    { id: "b", estimate: 8, depends: ["a"], who: "1" },
    { id: "c", estimate: 4, depends: ["a"], who: "1" },
    { id: "d", estimate: 4, depends: ["b", "c"], date: "2026-01-12" },
  ],
  "2026-01-09",
);
assert.equal(graph.end, 20);
assert.equal(graph.finish, "2026-01-13");
assert.equal(graph.items.find((n) => n.task.id === "c").slack, 4);
assert(graph.items.find((n) => n.task.id === "d").late);
assert.equal(collisions(graph.items).size, 2);
assert.equal(
  forecast([{ id: "a", startDate: "2026-01-17" }], "2026-01-09").finish,
  "2026-01-19",
);
const at = (d, h) => +new Date(2026, 0, d, h);
const incident = {
  priority: 2,
  status: 4,
  at: at(9, 16),
  reply: at(12, 10),
  resolved: at(12, 15),
  pauses: [[at(12, 10), at(12, 12)]],
};
assert.equal(measure(incident).responseHours, 2);
assert.equal(measure(incident).resolutionHours, 5);
assert.equal(risk({ ...incident, status: 2, changed: at(12, 15) }), Infinity);
const report = deskReport([
  incident,
  { ...incident, status: 6 },
  { ...incident, resolved: at(12, 14) },
]);
assert.deepEqual(report.solution, { n: 2, met: 2, median: 4.5, p90: 5 });
assert.equal(report.first.n, 2);
const scenario = simulateCapacity(
  graph.items.map((n) => n.task),
  graph,
  "2026-01-09",
);
assert.equal(collisions(scenario.items).size, 0);
assert.equal(scenario.end, 24);
assert.equal(scenario.items.find((n) => n.task.id === "c").delay, 8);
assert.deepEqual(scenario.items.find((n) => n.task.id === "c").task.depends, [
  "a",
]);
assert.equal(graph.end, 20);
