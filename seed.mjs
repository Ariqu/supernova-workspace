export const stages = ["Do zrobienia", "W toku", "Do sprawdzenia", "Gotowe"];
export const ticketStates = [
  "Nowe",
  "W realizacji",
  "Do akceptacji",
  "Czeka na klienta",
  "Rozwiązane",
  "Zamknięte",
  "Odrzucone",
];
export const services = [
  "Awaria",
  "Nowy dostęp",
  "Zmiana dostępu",
  "Nowy pracownik",
  "Zmiana stanowiska",
  "Odejście",
  "Nowy sprzęt",
  "Wymiana sprzętu",
  "Licencja",
  "Pytanie",
];
export const levels = ["Niski", "Średni", "Wysoki", "Krytyczny"];
export const roles = [
  "Właściciel",
  "Administrator",
  "Agent IT",
  "Pracownik",
  "Obserwator",
];
export const people = [
  "Mila Solwen",
  "Natan Orwin",
  "Liwia Merel",
  "Oskar Velin",
  "Ina Riven",
  "Tymon Darel",
];
export const mail = (i) => people[i].split(" ")[0].toLowerCase() + "@lumo.test";
export function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString("sv-SE");
}
export function seed(hash) {
  let time = Date.now(),
    rows = [];
  function add(kind, id, data) {
    rows.push({
      kind,
      id,
      org: "lumo",
      by: "p0",
      at: time - 86400000,
      ...data,
    });
  }
  add("org", "lumo", { title: "Lumo Studio", defaultTheme: "default_black" });
  people.forEach((name, i) =>
    add("user", "p" + i, {
      name,
      email: mail(i),
      role: roles[[0, 2, 3, 1, 3, 4][i]],
      hash,
      avatar: i,
    }),
  );
  ["Aurora Mobile", "Studio Web", "Kampania Nova"].forEach((title, i) =>
    add("project", "j" + i, { title, key: ["AUR", "WEB", "NOV"][i] }),
  );
  const tasks = [
    ["Zaprojektować ekran startowy", "Design", 0, 2, 2, 1, "wave", 2, ""],
    [
      "Integracja logowania przez Google",
      "Backend",
      0,
      1,
      3,
      3,
      "",
      1,
      "Konfiguracja OAuth|Obsługa błędów|Testy",
    ],
    ["Teksty do powiadomień push", "Content", 0, 4, 0, 5],
    [
      "Usprawnić proces onboardingu",
      "UX/UI",
      1,
      0,
      3,
      0,
      "",
      3,
      "Mapa ekranów|Prototyp|Test użyteczności|Animacje|Przegląd",
    ],
    ["Biblioteka komponentów UI", "Design", 1, 2, 1, 3, "tiles", 1],
    ["Synchronizacja danych offline", "Backend", 1, 3, 2, 4],
    [
      "Testy odtwarzacza audio",
      "QA",
      2,
      1,
      2,
      1,
      "",
      2,
      "Android|iOS|Tryb offline|Bluetooth",
    ],
    ["Animacja wizualizatora dźwięku", "Motion", 2, 4, 1, 2, "audio", 1],
    ["Widok profilu użytkownika", "Frontend", 2, 0, 1, 3],
    ["Konfiguracja środowiska CI/CD", "Backend", 3, 3, 2, -1, "", 1],
    ["Makiety nawigacji mobilnej", "UX/UI", 3, 0, 1, -2, "", 2],
    ["Audyt dostępności", "QA", 3, 1, 0, -4],
    ["Projekt strony głównej", "Design", 0, 2, 2, 3, "wave"],
    ["Optymalizacja obrazów", "Frontend", 1, 0, 1, 4],
    ["Formaty do social media", "Motion", 0, 4, 2, 2, "audio"],
    ["Harmonogram publikacji", "Content", 2, 0, 1, 3],
  ];
  tasks.forEach(
    ([title, tag, status, who, priority, n, cover, count = 0, list], i) => {
      const project = i < 12 ? "j0" : i < 14 ? "j1" : "j2";
      add("task", "t" + i, {
        title,
        tag,
        status,
        who: "p" + who,
        priority,
        date: day(n),
        project,
        depends: i === 0 ? ["t3"] : i === 2 ? ["t0"] : [],
        estimate: [6, 10, 3, 7, 5, 12, 4, 6, 3][i] || 0,
        cover: cover || "",
        key: ["AUR", "WEB", "NOV"][+project[1]] + "-" + (128 - i),
        body: "",
        doneAt: status === 3 ? time + n * 86400000 : 0,
        checks: list
          ? list
              .split("|")
              .map((text, j) => ({ text, done: j < (i === 3 ? 3 : 1) }))
          : [],
        comments: Array.from({ length: count }, (_, j) => ({
          name: people[(j + 1) % 6],
          at: time - (count - j) * 3300000,
          text: [
            "Dodałem materiały do przeglądu.",
            "Sprawdzę to na mniejszym ekranie.",
            "Uwzględnijmy też tryb ciemny.",
          ][j],
        })),
      });
    },
  );
  add("personal", "m1", {
    title: "Przejrzeć notatki ze spotkania",
    date: day(),
    done: false,
  });
  add("event", "e1", {
    title: "Przegląd projektu Aurora",
    date: day(),
    hour: "14:30",
  });
  add("ticket", "h1", {
    title: "Dostęp do środowiska testowego",
    key: "IT-1",
    tag: services[1],
    status: 2,
    priority: 1,
    who: "p1",
    comments: [],
    at: time - 1800000,
    changed: time - 1800000,
    body: "Potrzebuję dostępu do testów mobilnych.",
  });
  [
    ["Przerywane połączenie z VPN", 0, 1, 3, "p2", "p1"],
    ["Wymiana monitora w studiu", 7, 0, 1, "p4", ""],
    ["Konfiguracja stanowiska dla grafika", 3, 1, 2, "p3", "p0"],
    ["Licencja na edytor wideo", 8, 2, 1, "p4", "p1"],
    ["Jak udostępnić kalendarz projektu?", 9, 4, 0, "p2", "p1"],
  ].forEach(([title, tag, status, priority, by, who], i) =>
    add("ticket", "h" + (i + 2), {
      title,
      tag: services[tag],
      key: "IT-" + (i + 2),
      status,
      priority,
      by,
      who,
      at: time - 360000 * (i + 1),
      changed: time - 180000,
      resolved: status === 4 ? time - 60000 : null,
      comments: [],
      body: "Zgłoszenie zespołu Lumo Studio.",
    }),
  );
  ["t3", "t0", "h1"].forEach((target, i) =>
    add("notice", "n" + i, {
      target,
      at: time - 600000 * (i + 1),
      title: [
        "Natan Orwin dodaje komentarz",
        "Liwia Merel aktualizuje zadanie",
        "Sprawa oczekuje na akceptację",
      ][i],
      body: rows.find((x) => x.id === target).title,
      read: i === 2,
      star: i === 1,
    }),
  );
  add("post", "w1", {
    title: "Szukamy partnerów do projektu audio",
    body: "<h1>Aurora Mobile</h1><p>Poszukujemy dwóch grafików i trzech dźwiękowców do pracy nad interaktywnym odtwarzaczem.</p>",
    css: "body{background:#272046;color:white;padding:28px;font:16px system-ui}",
    world: true,
    comments: [],
  });
  return rows;
}
