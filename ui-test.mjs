import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { rmSync } from "node:fs";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_PATH || "playwright",
);
const file = "check-" + randomUUID() + ".json";
const server = spawn(process.execPath, ["server.mjs"], {
  env: {
    ...process.env,
    PORT: "4573",
    ORBIT_FILE: file,
    MONGO_URL: "",
    ORBIT_EMPTY: "0",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
const capture = process.argv.includes("--capture");
let browser;
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Server failed");
    }),
  ]);
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
    headless: true,
  });
  const errors = [];
  const page = await browser.newPage({
    viewport: { width: 1440, height: 920 },
    locale: "pl-PL",
  });
  page.setDefaultTimeout(5800);
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  const click = async (selector) => page.locator(selector).first().click();
  const button = (name, root = page) =>
    root.getByRole("button", { name, exact: true });
  const snap = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);
    if (capture)
      await page.screenshot({ path: "public/" + name + ".jpg", quality: 94 });
  };
  const go = async () => {
    await page.goto("http://127.0.0.1:4573");
    await page.locator(".hero").waitFor();
  };
  await go();
  await button("Ustawienia", page.locator(".sign")).click();
  await click(".demo button");
  await page.locator(".board article").first().waitFor();
  await snap("board");
  await click(".mini");
  await page.locator(".island-grid").waitFor();
  await snap("island");
  await page.keyboard.press("Escape");
  await button("Harmonogram").click();
  await page.locator(".plan-row").first().waitFor();
  await snap("plan");
  const scenario = page.getByLabel("Symuluj pracę bez nakładania zadań");
  await scenario.check();
  await page.getByText(/Plan bazowy ·/).waitFor();
  assert.equal(await page.getByText(/Nakłada się z/).count(), 0);
  await scenario.uncheck();
  await button("Ścieżka krytyczna").click();
  await page.locator(".critical").first().waitFor();
  await page.locator(".plan-row").first().click();
  await page.locator(".dependencies").first().waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".editor").waitFor({ state: "detached" });
  await page.keyboard.press("Control+Backquote");
  const cmd = page.getByLabel("Polecenie", { exact: true });
  for (const line of ["/summary", "/projects", "/alluser -list -alphabet"]) {
    await cmd.fill(line);
    await cmd.press("Enter");
    await page
      .locator(".shell-log")
      .getByText(line, { exact: false })
      .first()
      .waitFor();
  }
  assert.equal(await page.locator(".failure").count(), 0);

  await page.keyboard.press("Escape");
  await button("Service Desk").click();
  await page.locator(".desk-line").first().waitFor();
  await snap("desk");
  await page.locator(".desk-tabs button").nth(2).click();
  assert.equal(await page.locator(".desk-line").count(), 2);
  await click(".desk-line .outline");
  await page
    .locator(".desk-record")
    .first()
    .getByText("Mila Solwen", { exact: true })
    .waitFor();
  await page.locator(".desk-record").first().click();
  await button("Akceptuj").click();
  await page.locator(".editor").waitFor({ state: "detached" });
  await page.keyboard.press("n");
  await button("Błąd").click();
  await page.getByPlaceholder("Nowe podzadanie").fill("Dodatkowy krok");
  await page.getByPlaceholder("Nowe podzadanie").press("Enter");
  assert.equal(
    await page
      .locator(".editor fieldset input[type=checkbox]:not(.dependencies input)")
      .count(),
    4,
  );
  await button("Utwórz").click();
  await page.locator(".editor").waitFor({ state: "detached" });
  if (!capture) {
    await button("Procesy").click();
    await page.locator(".op-grid button").first().click();
    await page
      .locator(".editor input[type=text]")
      .first()
      .fill("Wdrożenie zespołu");
    const inputs = page.locator(".intake input");
    for (let i = 0; i < 4; i++)
      await inputs.nth(i).fill(["Anna Test", "IT", "Jan", "Laptop"][i]);
    await page.locator(".editor input[type=date]").fill("2028-03-16");
    await page.screenshot({ path: "node_modules/onboarding.jpg", quality: 92 });
    await button("Utwórz").click();
    await page.locator(".editor").waitFor({ state: "detached" });
    await page.locator(".operations .pills button").nth(1).click();
    await page.locator(".operations .workline").first().click();
    await button("Akceptuj").click();
    await page.locator(".editor").waitFor({ state: "detached" });
    await page.locator(".operations .workline").first().click();
    await button("Potwierdź wykonanie").click();
    await page.locator(".proc-step.finished").waitFor();
    await page.keyboard.press("Escape");
    await page.locator(".editor").waitFor({ state: "detached" });
    await button("Przekazanie pracy").click();
    await page.locator(".operations select").first().selectOption("p1");
    await page.locator(".operations select").last().selectOption("p3");
    await page.getByRole("button", { name: /Pokaż plan/ }).click();
    await page.getByRole("button", { name: /Potwierdź przekazanie/ }).click();
    await page
      .getByRole("button", { name: /Potwierdź przekazanie/ })
      .waitFor({ state: "detached" });
    await button("Przegląd i audyt").click();
    await page
      .locator(".operations .records")
      .getByText(/Natan Orwin → Oskar Velin/)
      .waitFor();
    await page.keyboard.press("Control+Space");
    await page.locator(".live-start").click();
    await button("Pauza").click();
    await button("Wznów").click();
    await button("Zapisz czas").click();
    await button("Zacznij").waitFor();
    await page.keyboard.press("Escape");
    await button("Moja praca").click();
    await page.locator(".log").getByText("Moje sesje · 1").waitFor();
  }
  await page.keyboard.press("i");
  await click(".mail-row button[title=Archiwizuj]");
  await button("Archiwum").click();
  await click(".mail-row button[title=Przywróć]");
  await button("Ustawienia").click();
  await button("Jasny").click();
  await button("Zapisz ustawienia").click();
  await page.locator(".app:not(.dark)").waitFor();
  await page.reload();
  await page.locator(".app:not(.dark) .board").waitFor();
  assert(await page.getByText("Naprawa błędu", { exact: true }).isVisible());
  await click(".profile");
  await button("Wyloguj się").click();
  await page.locator(".hero").waitFor();
  if (!capture) {
    await page.waitForTimeout(1000);
    assert(
      await page
        .locator(".screen img")
        .evaluate((img) => img.naturalWidth === 1440),
    );
    await page.screenshot({ path: "node_modules/landing.jpg", quality: 92 });
    await button("Dokumentacja").click();
    await button("Zależności zadań").click();
    await page
      .locator(".manual")
      .getByText(/20 godzin roboczych/)
      .waitFor();
    await page.getByLabel("Szukaj w dokumentacji").fill("SLA");
    assert.equal(await page.locator(".directory details").count(), 1);
    await page.waitForTimeout(700);
    await page.screenshot({ path: "node_modules/guide.jpg", quality: 92 });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await page.locator(".hero").waitFor();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: "node_modules/mobile.jpg", quality: 92 });
    await button("Ustawienia", page.locator(".sign")).click();
    await button("Dołącz do grupy").click();
    await page.locator("input[name=code]").fill("invalid");
    await page.locator("input[name=name]").fill("Test");
    await page.locator("input[name=email]").fill("test@test.invalid");
    await page.locator("input[name=password]").fill("noaccount");
    await click(".auth-panel .primary");
    await page.getByRole("alert").waitFor();
    await page.keyboard.press("Escape");
    await button("Ustawienia", page.locator(".sign")).click();
    await click(".demo button");
    await page.locator(".board article").first().waitFor();
    await page.waitForTimeout(800);
    await page.screenshot({
      path: "node_modules/mobile-board.jpg",
      quality: 90,
    });
    await click(".mini");
    await page.locator(".live-start").waitFor();
    await page.waitForTimeout(600);
    assert(
      await page
        .locator(".live")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await page.screenshot({
      path: "node_modules/island-mobile.jpg",
      quality: 92,
    });
    await page.keyboard.press("Escape");
    await page.locator(".live").waitFor({ state: "detached" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await click(".profile");
    await button("Wyloguj się").click();
    await button("Ustawienia", page.locator(".sign")).click();
    await button("Zarejestruj się").click();
    await page.waitForTimeout(360);
    await page.screenshot({ path: "node_modules/signup.jpg", quality: 94 });
    for (const [k, v] of Object.entries({
      name: "Nila",
      email: "nila@group.test",
      password: "Fictional-123",
    }))
      await page.locator("input[name=" + k + "]").fill(v);
    await click(".auth-panel .primary");
    await page.locator(".setup-screen").waitFor();
    await page.reload();
    await button("Firma").waitFor();
    await page.screenshot({ path: "node_modules/profile.jpg", quality: 95 });
    await button("Firma").click();
    await page.locator("input[name=company]").fill("Atlas");
    await button("Przejdź do pulpitu").click();
    await page.locator(".dash-grid").waitFor();
    await page.waitForTimeout(650);
    await page.screenshot({ path: "node_modules/dash.jpg", quality: 94 });
    assert.match(await page.locator(".workspace").textContent(), /Atlas/);
    await click(".workspace");
    await page.locator(".invite-panel").waitFor();
    await button("Zespół").click();
    await button("Wygeneruj kod").click();
    const code = await page.locator(".invite-panel code").innerText();
    const guest = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    guest.setDefaultTimeout(5800);
    guest.on("pageerror", (err) => errors.push(err.message));
    await guest.goto("http://127.0.0.1:4573");
    await button("Ustawienia", guest.locator(".sign")).click();
    await button("Dołącz do grupy", guest).click();
    for (const [k, v] of Object.entries({
      name: "Oli",
      email: "oli@group.test",
      code,
      password: "Fictional-123",
    }))
      await guest.locator("input[name=" + k + "]").fill(v);
    await guest.locator(".auth-panel .primary").click();
    await guest.locator(".board").waitFor();
    assert.equal(await guest.locator(".console-link").count(), 0);
    await guest.keyboard.press("Control+Backquote");
    await guest.locator(".error").waitFor();
    await page.keyboard.press("Control+Backquote");
    await cmd.fill("/settheme default_black");
    await cmd.press("Enter");
    await guest.locator(".app.dark .board").waitFor();
    await page.keyboard.press("Escape");
    await guest.keyboard.press("n");
    await guest.locator(".editor input[type=text]").first().fill("Zadanie Oli");
    await guest
      .getByRole("combobox", { name: "Przypisano" })
      .selectOption({ label: "Nila" });
    await button("Utwórz", guest).click();
    await page.locator(".count").waitFor();
    await button("Ustawienia").click();
    await page.locator(".settings-card").waitFor();
    await page.screenshot({ path: "node_modules/settings.jpg", quality: 90 });
    await button("Struktura firmy").click();
    await button("Zarząd").click();
    await page.locator(".org-form").waitFor();
    await page
      .getByRole("combobox", { name: "Kierownik" })
      .selectOption({ label: "Nila" });
    await button("Zapisz dział").click();
    await page
      .locator(".org-name")
      .getByText("Zarząd", { exact: true })
      .waitFor();
    await button("IT").click();
    await page
      .getByRole("combobox", { name: "Dział nadrzędny" })
      .selectOption({ label: "Zarząd" });
    await page
      .getByRole("combobox", { name: "Kierownik" })
      .selectOption({ label: "Oli" });
    await page.getByRole("checkbox", { name: "Nila" }).check();
    await button("Zapisz dział").click();
    await page.locator(".org-children .org-name").click();
    await page.locator(".org-children .org-members").getByText("Oli").waitFor();
    await button("HR").click();
    await page
      .getByRole("combobox", { name: "Dział nadrzędny" })
      .selectOption({ label: "Zarząd" });
    await button("Zapisz dział").click();
    await page.locator(".org-name").getByText("HR", { exact: true }).waitFor();
    await page.screenshot({ path: "node_modules/org.jpg", quality: 92 });
    await button("Ustawienia", guest).click();
    await button("Struktura firmy", guest).click();
    await guest.locator(".org-name").getByText("IT", { exact: true }).waitFor();
    assert.equal(await guest.locator(".org-actions").count(), 0);
    await button("Zespół").click();
    await page.getByLabel("Filtr działu").selectOption({ label: "IT (2)" });
    assert.equal(await page.locator(".tableRow").count(), 2);
    await button("To Do", page.locator("aside")).click();
    const newTodo = page.getByLabel("Nowe zadanie To Do");
    await newTodo.fill("Przygotować prezentację dla zespołu");
    await button("Oznacz nowe zadanie jako ważne").click();
    await newTodo.press("Enter");
    await page.locator(".todo-line").first().waitFor();
    await newTodo.fill("Zaplanować spotkanie z HR");
    await newTodo.press("Enter");
    await page.getByText("Zaplanować spotkanie z HR").waitFor();
    await page.locator(".todo-line .completion").last().click();
    await page.locator(".todo-line").nth(1).waitFor({ state: "detached" });
    await page.locator(".todo-bar").getByText("Ukończone").click();
    await page.getByText("Zaplanować spotkanie z HR").waitFor();
    await page.locator(".todo-line .completion").click();
    await page.locator(".todo-line").waitFor({ state: "detached" });
    await page.reload();
    await button("To Do", page.locator("aside")).click();
    await page.getByText("Zaplanować spotkanie z HR").waitFor();
    await page.screenshot({ path: "node_modules/todo.jpg", quality: 92 });
    await page.locator(".todo-bar").getByText("Ważne").click();
    assert.equal(await page.locator(".todo-line").count(), 1);
    await button("To Do", guest).click();
    await guest.locator(".todo-page .empty").waitFor();
    await button("Wspólne").click();
    await page.getByLabel("Wspólne zadanie").fill("Zaprosić zespół IT");
    await button("Dodaj wspólne").click();
    await button("Wspólne", guest).click();
    await button("Przejmij", guest).click();
    await page
      .locator(".team-line")
      .getByText(/Oli · od/)
      .waitFor();
    await guest.getByLabel("Zakończ Zaprosić zespół IT").click();
    await guest.locator(".team-line s").waitFor();
    await page.locator(".team-line s").waitFor();
    await button("Prywatne").click();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator(".dock").waitFor();
    await page.locator(".closed").waitFor();
    await page.screenshot({
      path: "node_modules/todo-mobile.jpg",
      quality: 92,
    });
    assert(
      await page
        .locator(".scroll")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await guest.setViewportSize({ width: 390, height: 844 });
    await guest.locator(".closed").waitFor();
    await button("Nawigacja · Menu", guest).click();
    await button("Ustawienia", guest).click();
    await button("Struktura firmy", guest).click();
    await guest.locator(".org-name").first().waitFor();
    assert(
      await guest
        .locator(".scroll")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await guest.screenshot({
      path: "node_modules/org-mobile.jpg",
      quality: 92,
    });
    console.log(
      "OK · UI · To Do, struktura grupy, synchronizacja i uprawnienia",
    );
    await guest.close();
    for (const [type, project, width] of [
      ["Freelance", "Zlecenia klientów", 390],
      ["Projekt prywatny", "Mój projekt", 820],
    ]) {
      const member = await browser.newPage({
        viewport: { width, height: 844 },
        locale: "pl-PL",
      });
      member.setDefaultTimeout(7500);
      member.on("pageerror", (err) => errors.push(err.message));
      await member.goto("http://127.0.0.1:4573");
      assert.equal(
        await member
          .locator(".landing-bar,.hero")
          .getByRole("button", { name: /Zaloguj|Dołącz|Zarejestruj/ })
          .count(),
        0,
      );
      await button("Ustawienia", member.locator(".sign")).click();
      await button("Zarejestruj się", member).click();
      for (const [name, value] of Object.entries({
        name: "Ada",
        email: "ada" + width + "@studio.test",
        password: "Fictional-123",
      }))
        await member.locator("input[name=" + name + "]").fill(value);
      await member.locator(".auth-panel .primary").click();
      await button(type, member).click();
      assert(
        await member
          .locator(".setup-screen")
          .evaluate((x) => x.scrollWidth <= x.clientWidth + 1),
      );
      if (width === 390)
        await member.screenshot({
          path: "node_modules/profile-mobile.jpg",
          quality: 94,
        });
      await button("Przejdź do pulpitu", member).click();
      await member.locator(".dash-grid").waitFor();
      await member.reload();
      await member.locator(".dash-grid").waitFor();
      await button(project, member.locator("main")).click();
      await member.locator(".board").waitFor();
      await member.close();
    }
    console.log(
      "OK · UI · Firma, Freelance i Projekt prywatny, ustawienia po odświeżeniu",
    );
  }
  assert.deepEqual(errors, []);
  console.log("OK · UI · " + (capture ? "screenshots" : "desktop + mobile"));
} finally {
  await browser?.close();
  server.kill();
  if (server.exitCode === null && server.signalCode === null)
    await once(server, "exit");
  rmSync(file, { force: true });
}
