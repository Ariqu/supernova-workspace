import { useState } from "react";
import { BookOpen, Search, Plus, Minus, ChevronDown } from "lucide-react";

const schematics = [
  {
    title: "Obsługa dostępu",
    caption: "Wniosek o dostęp",
    decision: "Decyzja administratora",
    left: "Agent IT",
    right: "Odrzucenie",
    tail: "Weryfikacja i wynik",
    path: "Wniosek → decyzja → realizacja lub odrzucenie",
    text: "W Procesach wybierz „Nowy dostęp”. Podaj system, zakres i uzasadnienie. Administrator decyduje, czy zespół IT może przystąpić do pracy.",
    note: "Agent potwierdza kolejne kroki w zgłoszeniu. Przy odrzuceniu plan się kończy. Supernova zapisuje decyzję i czas wykonania każdego kroku.",
  },
  {
    title: "Zależności zadań",
    caption: "A · Projekt widoku / 8 h",
    decision: "Po ukończeniu A",
    left: "B · Kod / 8 h",
    right: "C · Teksty / 4 h",
    tail: "D · Testy / 4 h",
    path: "Projekt → prace równoległe → testy",
    text: "W kartach B i C wskaż A jako poprzednika. W karcie D zaznacz B oraz C. Testy można rozpocząć, gdy oba zadania są gotowe.",
    note: "Przy dwóch wykonawcach ścieżka A → B → D zajmuje 20 godzin roboczych. Teksty mają 4 godziny zapasu. Zakładka Harmonogram pokazuje także konflikty przydziału.",
  },
  {
    title: "Architektura",
    caption: "Przeglądarka · React",
    decision: "Node.js · sesja i role",
    left: "Reguły pracy",
    right: "Widoczne zmiany",
    tail: "JSON lub MongoDB",
    path: "Interfejs → API → reguły → zapis i odświeżenie",
    text: "Przeglądarka wysyła żądanie do /api. Serwer sprawdza sesję, grupę i uprawnienia. Przy edycji zadań sprawdza też, czy ktoś zdążył zmienić kartę.",
    note: "Po zapisie /live powiadamia zainteresowane sesje o zmianie. Każda pobiera aktualny stan w zakresie swoich uprawnień. Domyślna instalacja działa lokalnie.",
  },
  {
    title: "Wersje formularza",
    caption: "Kreator · szkic",
    decision: "Publikacja w portalu",
    left: "Wysłany wpis v1",
    right: "Nowy szkic v2",
    tail: "Wpis i historia korekt",
    path: "Szkic → publikacja → niezależny wpis i kolejne wersje",
    text: "W Studio ułóż pola, sprawdź reguły i opublikuj formularz. „Zgłoś sprawę” korzysta z tej samej definicji co podgląd w kreatorze.",
    note: "Zmiany w kolejnej wersji nie wpływają na wysłane wpisy. Administrator może zaznaczyć „Poprawić?”, podać powód i zatwierdzić różnice. Oryginał pozostaje w historii.",
  },
];
function Drawing({ index }) {
  const s = schematics[index];
  const node = (x, y, w, label, highlight = false) => (
    <g transform={"translate(" + x + " " + y + ")"}>
      <rect
        x={-w / 2}
        y="-20"
        width={w}
        height="40"
        rx="8"
        fill={highlight ? "#30244e" : "#101325"}
        stroke={highlight ? "#bba0ff" : "#515578"}
      />
      <text
        textAnchor="middle"
        y="5"
        fill="#efeaff"
        fontSize="14"
        fontWeight="510"
      >
        {label}
      </text>
    </g>
  );
  const arrow = (d, accent = false) => (
    <path
      d={d}
      stroke={accent ? "#bca1ff" : "#9297c8"}
      strokeWidth={1.5}
      markerEnd="url(#wire)"
      fill="none"
    />
  );
  return (
    <svg viewBox="0 0 430 316" role="img" aria-label={s.path}>
      <defs>
        <marker
          id="wire"
          viewBox="0 0 8 8"
          refX="7"
          refY="4"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M0 0 L8 4 L0 8Z" fill="#bba0ff" />
        </marker>
      </defs>
      {node(215, 39, 226, s.caption, true)}
      {arrow("M215 59 V92", true)}
      {node(215, 114, 224, s.decision)}
      {arrow("M215 134 V158 H112 V185", true)}
      {arrow(
        index === 2 ? "M319 185 V160 H376 V39 H330" : "M215 134 V158 H319 V185",
      )}
      {node(112, 207, 172, s.left, true)}
      {node(319, 207, 172, s.right)}
      {index === 0 && (
        <g fontSize="11" fill="#c5b6ec">
          <text x="74" y="177">
            Tak
          </text>
          <text x="330" y="177">
            Nie
          </text>
        </g>
      )}
      {arrow("M112 227 V250 H215 V264", true)}
      {index === 1 && arrow("M319 227 V250 H215 V264")}
      {index === 2 && arrow("M320 284 H354 V229")}
      {node(215, 286, 215, s.tail, true)}
    </svg>
  );
}
const topics = [
  [
    "Gdzie znajdę logowanie i rejestrację?",
    "U góry strony wybierz „Zaloguj się” lub „Zarejestruj się”. Jeśli masz kod zaproszenia, wybierz „Dołącz do grupy” w oknie logowania. Po rejestracji wybierz Firmę, Freelance lub Projekt prywatny. Nazwa aktywnej grupy po lewej prowadzi do jej ustawień.",
  ],
  [
    "Jak zmienić pulpit?",
    "Kliknij Dostosuj pulpit. Wybierz widżety, przesuń je lub poszerz. W Ustawieniach na karcie Wygląd wskaż widok otwierany przy logowaniu.",
  ],
  [
    "Jak zbudować mapę struktur?",
    "W Organizacji otwórz Mapę struktur. Zacznij od istniejących działów lub własnego układu. Plus przy elemencie dodaje gałąź. Na karcie Relacje połącz sprawy i dokumenty. Zmiany położenia nie zmieniają członkostwa w zespole.",
  ],
  [
    "Jak działa automatyzacja?",
    "W Studio wybierz Automatyzacje i dodaj regułę. Wybierz zdarzenie, podaj warunki i dodaj akcje w kolejności ich wykonania. Przetestuj regułę na przykładowej sprawie, następnie zaznacz Aktywna i zapisz.",
  ],
  [
    "Jak wrócić do odpowiedzi w formularzu?",
    "Znajdziesz je w Moich zgłoszeniach. Możesz skopiować wpis, pobrać pliki lub usunąć zgłoszenie po potwierdzeniu. Korekty administratora są widoczne w historii.",
  ],
  [
    "Jak zacząć dzień w Dynamic Island?",
    "Kliknij kapsułę u góry lub użyj Ctrl + Spacja. Na karcie Na żywo wybierz zadanie i czas. Możesz zatrzymać sesję, wrócić po przerwie i zapisać wynik w Mojej pracy. Po osiągnięciu celu czas liczy się dalej do pauzy lub zapisu.",
  ],
  [
    "Kto widzi moje To Do?",
    "Wpisy prywatne i czas sesji widzisz tylko Ty. Lista Wspólne należy do całej grupy, także do obserwatorów. W widoku Przypisane do mnie znajdziesz swoje otwarte karty, zgłoszenia i wspólne zadania.",
  ],
  [
    "Jak dołączyć do firmy i utworzyć działy?",
    "Poproś o jednorazowy kod z zakładki Zespół. W ciągu 24 godzin wybierz „Zaloguj się”, a następnie „Dołącz do grupy” i wpisz kod. Administrator może utworzyć strukturę w Ustawieniach, wskazać dział nadrzędny, kierownika i członków. Funkcja kierownika nie nadaje uprawnień administratora.",
  ],
  [
    "Jak zgłosić awarię i sprawdzić SLA?",
    "W Service Desk dodaj zgłoszenie typu Awaria. Wskaż kogo dotyczy i czy nadal możesz pracować. Od tego zależy priorytet. Zegar rozwiązania zatrzymuje się na czas oczekiwania na decyzję lub klienta. Pierwsza odpowiedź ma osobny limit. Oba zegary liczą godziny 9–17 od poniedziałku do piątku.",
  ],
  [
    "Jak zaplanować projekt?",
    "Utwórz zadanie, podaj najwcześniejszy start, termin i szacowany czas. Zaznacz zadania poprzedzające. W Harmonogramie sprawdź, które karty nie mają zapasu i czy praca tej samej osoby nakłada się w czasie.",
  ],
  [
    "Co zrobić przy zmianie zespołu?",
    "W Procesach otwórz Zmianę stanowiska. Zapisz dotychczasowe i nowe dostępy. Administrator może przekazać otwarte sprawy wskazanej osobie po sprawdzeniu planu. Zmiany kont i licencji w systemach zewnętrznych wykonuje zespół IT.",
  ],
  [
    "Jak uruchomić instalację lokalną?",
    "W katalogu aplikacji uruchom START.cmd w Windows. Domyślny adres to 127.0.0.1 na porcie 4173. Przykładowe konta służą do testów. Konfigurację osobnej bazy i ograniczenia instalacji opisuje README w projekcie.",
  ],
];
function words(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("ł", "l")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}
export function Guide() {
  const [index, show] = useState(0);
  const [q, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const s = schematics[index];
  const terms = words(q);
  const matches = topics.filter((row) => {
    const tokens = words(row.join(" "));
    return terms.every((term) => tokens.some((word) => word.startsWith(term)));
  });
  const visible = terms.length || expanded ? matches : matches.slice(0, 5);
  return (
    <section
      id="dokumentacja"
      tabIndex={-1}
      aria-label="Dokumentacja"
      className="reveal guide"
    >
      <div className="lp-caption">
        <BookOpen />
        Dokumentacja
      </div>
      <h2>Jak działa Supernova</h2>
      <div className="guide-tabs" role="group" aria-label="Schematy">
        {schematics.map((s, i) => (
          <button key={i} aria-pressed={i === index} onClick={() => show(i)}>
            {s.title}
          </button>
        ))}
      </div>
      <div className="manual" aria-live="polite">
        <div className="diagram">
          <Drawing index={index} />
        </div>
        <div>
          <small>
            RYS. 0{index + 1} / 0{schematics.length}
          </small>
          <h3>{s.title}</h3>
          <p>{s.text}</p>
          <p>{s.note}</p>
        </div>
      </div>
      <div className="lp-help">
        <div>
          <h3>Pytania i odpowiedzi</h3>
          <div className="lookup">
            <Search />
            <input
              type="search"
              aria-label="Szukaj w dokumentacji"
              value={q}
              placeholder="Szukaj, np. SLA, To Do, dostęp…"
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
        <div className="directory">
          {visible.map(([title, text]) => (
            <details key={title}>
              <summary>
                {title}
                <Plus />
                <Minus />
              </summary>
              <p>{text}</p>
            </details>
          ))}
          {!matches.length && <p>Brak wyników. Spróbuj krótszego hasła.</p>}
          {!terms.length && (
            <button
              className="lp-link"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded
                ? "Pokaż mniej"
                : "Pokaż wszystkie pytania (" + topics.length + ")"}{" "}
              <ChevronDown />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
