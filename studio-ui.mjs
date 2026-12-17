import { writeFileSync } from "node:fs";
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
    PORT: "4575",
    ORBIT_FILE: file,
    MONGO_URL: "",
    ORBIT_EMPTY: "0",
  },
  stdio: ["ignore", "pipe", "inherit"],
});

let browser, page;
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
  page = await browser.newPage({
    viewport: { width: 1440, height: 920 },
    locale: "pl-PL",
  });
  page.setDefaultTimeout(8000);
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  const click = async (selector) => page.locator(selector).first().click();
  const button = (name, root = page) =>
    root.getByRole("button", { name, exact: true });
  const go = async () => {
    await page.goto("http://127.0.0.1:4575");
    await page.locator(".hero").waitFor();
  };
  await go();
  await button("Ustawienia", page.locator(".sign")).click();
  await click(".demo button");
  await page.locator(".board article").first().waitFor();

  if (process.argv.includes("--bench")) {
    const results = [
      "# Mapa w Chrome",
      "",
      "Chrome " +
        browser.version() +
        " w trybie headless. Widok 1440 × 920, skala ekranu 1. Syntetyczna siatka połączona wierszami, jedna niezależna mapa na rozmiar. Baza testowa JSON.",
      "",
      "| Węzły | Otwieranie (ms) | Elementy HTML przy 100% | Przesuwanie p50 / p95 (ms) |",
      "|---:|---:|---:|---:|",
    ];
    await button("Mapa struktur").click();
    await button("Pusta mapa").click();
    const picker = page.getByLabel("Wybierz mapę");
    await picker.waitFor();
    const ready = async () =>
      page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => r(performance.now())),
            ),
          ),
      );
    for (const count of [100, 500, 1000, 5000]) {
      const cols = Math.floor(Math.sqrt(count));
      const nodes = Array.from({ length: count }, (_, i) => ({
        id: "n" + i,
        title: "Osoba " + i,
        type: "Osoba",
        x: (i % cols) * 270,
        y: Math.floor(i / cols) * 155,
      }));
      const edges = nodes
        .slice(1)
        .map((n, i) => ({
          id: "e" + i,
          a: "n" + ((i + 1) % cols ? i : i + 1 - cols),
          b: n.id,
          type: "Podlega pod",
        }));
      const response = await page.request.post("http://127.0.0.1:4575/api", {
        data: { op: "canvas", title: String(count), nodes, edges },
      });
      assert(response.ok(), String(response.status()));
      const { saved } = await response.json();
      await page
        .locator("option[value='" + saved + "']")
        .first()
        .waitFor({ state: "attached" });
      const start = await ready();
      await picker.selectOption(saved);
      const stage = page.locator('.map-board[data-total="' + count + '"]');
      await stage.waitFor();
      const elapsed = (await ready()) - start;
      await page.getByTitle("Ustaw 100%").click();
      await ready();
      const k = await page.locator(".map-node").count();
      assert(k > 0 && k < count);
      await page.getByTitle("Przesuń", { exact: true }).click();
      const rect = await stage.boundingBox(),
        x = rect.x + 500,
        y = rect.y + 280;
      await page.mouse.move(x, y);
      await page.mouse.down();
      const times = [];
      let prev = await ready();
      for (let i = 1; i <= 27; i++) {
        await page.mouse.move(x - 9 * i, y + 3 * i);
        const now = await ready();
        if (i > 2) times.push(now - prev);
        prev = now;
      }
      await page.mouse.up();
      times.sort((a, b) => a - b);
      results.push(
        "| " +
          [
            count,
            Math.round(elapsed),
            k,
            times[12].toFixed(1) + " / " + times[23].toFixed(1),
          ].join(" | ") +
          " |",
      );
    }
    results.push(
      "",
      "Czas otwarcia obejmuje wybór istniejącej mapy, zmianę preferencji na serwerze i oczekiwanie na dwie klatki po zamontowaniu obszaru. Wynik przesuwania obejmuje Playwright, ruch myszy oraz dwie klatki requestAnimationFrame na krok. Z 27 kroków odrzucono 2 rozgrzewkowe. To test interakcji całej aplikacji, z narzutem narzędzia pomiarowego. Wyników nie należy przeliczać na FPS.",
      "",
    );
    writeFileSync("docs/mapa-chrome.md", results.join("\n"));
    console.log(results.join("\n"));
  } else {
    const snapshot = async (name) => {
      await page.waitForTimeout(500);
      await page.screenshot({
        path: "node_modules/" + name + ".jpg",
        quality: 93,
      });
    };
    await button("Kreator formularzy").click();
    await button("Nowy formularz").click();
    await page.getByLabel("Nazwa formularza").fill("Dostęp do repozytorium");
    await button("Załączniki", page.locator(".library")).click();
    await button("Ustawienia formularza").click();
    await snapshot("form-builder");
    await button("Opublikuj v1").click();
    await page.locator(".studio").waitFor({ state: "detached" });
    await button("Zgłoś sprawę").click();
    await page
      .locator(".catalog-grid button")
      .filter({ hasText: "Dostęp do repozytorium" })
      .click();
    const field = page.locator('.inspector input[aria-label="Temat"]');
    await field.fill("Read-only");
    await page
      .locator(".inspector input[type=file]")
      .setInputFiles({
        name: "opis.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("Wniosek o dostęp"),
      });
    await page
      .locator(".inspector a")
      .filter({ hasText: "opis.txt" })
      .waitFor();
    await button("Wyślij zgłoszenie").click();
    const post = page.locator(".ticket-post");
    await post.getByText("Read-only", { exact: true }).waitFor();
    assert.equal(
      await post
        .locator(".receipt input,.receipt textarea,.receipt select")
        .count(),
      0,
    );
    const download = page.waitForEvent("download");
    await button("Pobierz · opis.txt").click();
    assert.equal((await download).suggestedFilename(), "opis.txt");
    await page.getByLabel("Poprawić?").check();
    await post.getByRole("textbox", { name: "Temat" }).fill("Pull requests");
    await page.getByLabel("Powód korekty").fill("Potwierdzono z właścicielem");
    await button("Podsumuj zmiany").click();
    await button("Zapisz poprawki").click();
    await post.getByText("Historia korekt (1)").click();
    assert.match(await post.innerText(), /Read-only/);
    assert.match(await post.innerText(), /Pull requests/);
    await snapshot("receipt");
    await page.keyboard.press("Escape");
    await button("Mapa struktur").click();
    await button("Użyj struktury firmy").click();
    await page.locator(".map-node strong").first().click();
    await page.getByLabel("Nazwa elementu").fill("Lumo Studio · Zarząd");
    await page.locator(".map-top").getByText("Zapisano · v2").waitFor();
    await snapshot("org-map");
    await page.reload();
    await button("Mapa struktur").click();
    await page.locator(".map-node").getByText("Lumo Studio · Zarząd").waitFor();
    assert.equal(await page.getByText("Masz niezapisane zmiany.").count(), 0);
    await page.locator(".node-add").first().click();
    await page.locator(".map-top").getByText("Zapisano · v3").waitFor();
    await page.getByTitle("Ustawienia mapy").click();
    await page.getByText("Nowy typ elementu", { exact: true }).click();
    await page.getByLabel("Nazwa typu", { exact: true }).fill("Oddział");
    await page
      .getByLabel("Własne pola, po jednym w wierszu")
      .fill("Kod budynku");
    await button("Dodaj typ").click();
    await page.getByTitle("Zamknij właściwości").click();
    await button("Service Desk").click();
    await page.locator(".saved-filters summary").click();
    await page.getByLabel("Status", { exact: true }).selectOption("2");
    await page.getByLabel("Nazwa filtra").fill("Do decyzji");
    await button("Zapisz filtr").click();
    await button("Do decyzji").waitFor();
    await page.getByTitle("Wyczyść filtry").click();
    await button("Do decyzji").click();
    assert.equal(
      await page.getByLabel("Status", { exact: true }).inputValue(),
      "2",
    );
    await page.keyboard.press("Control+k");
    await page.locator(".spotlight input").fill("Zarząd");
    await page
      .locator(".spot-results button")
      .filter({ hasText: "Element ·" })
      .first()
      .click();
    await page.locator(".map-panel").waitFor();
    assert.equal(
      await page.getByLabel("Nazwa elementu").inputValue(),
      "Lumo Studio · Zarząd",
    );
    await page
      .getByRole("combobox", { name: "Rodzaj", exact: true })
      .selectOption({ label: "Oddział" });
    await page.getByLabel("Kod budynku").fill("KR-1");
    await page.locator(".map-top").getByText("Zapisano · v4").waitFor();
    await button("Automatyzacje").click();
    await button("Nowa reguła").click();
    await button("Ustaw priorytet").click();
    await page
      .getByPlaceholder("Nazwa reguły")
      .fill("Pilne zgłoszenia o dostęp");
    await page.getByLabel("Ustaw priorytet", { exact: true }).selectOption("3");
    await page.getByLabel("Dane testowe").selectOption({ index: 1 });
    await button("Testuj regułę").click();
    await page.getByText(/Plan wykonania/).waitFor();
    await snapshot("automations");
    await button("Zapisz regułę").click();
    await button("Włącz").waitFor();
    await page.keyboard.press("Control+k");
    await page.locator(".inspector input").first().fill("repozytorium");
    await page
      .locator(".inspector")
      .getByText(/Dostęp do repozytorium/)
      .first()
      .waitFor();
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 390, height: 844 });
    await button("Nawigacja · Zgłoś sprawę").click();
    await page
      .locator(".catalog-grid button")
      .filter({ hasText: "Dostęp do repozytorium" })
      .click();
    await field.waitFor();
    await snapshot("mobile-form");
    assert(
      await page
        .locator(".inspector-body")
        .evaluate((x) => x.scrollWidth <= x.clientWidth + 1),
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    process.argv.includes("--bench")
      ? "OK · benchmark"
      : "OK · UI · publikacja, wysłanie, historia korekty, mapa, zapis po odświeżeniu i portal mobilny",
  );
} catch (e) {
  if (page) {
    await page.screenshot({ path: "node_modules/studio-failure.jpg" });
    console.log((await page.locator("body").innerText()).slice(-900));
  }
  throw e;
} finally {
  await browser?.close();
  server.kill();
  if (server.exitCode === null && server.signalCode === null)
    await once(server, "exit");
  rmSync(file, { force: true });
}
