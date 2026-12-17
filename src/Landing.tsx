import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowDown,
  ArrowUpRight,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Plus,
  Minus,
  ZoomIn,
  ZoomOut,
  ChartGantt,
  Network,
  ListChecks,
  X,
  Menu,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Headphones,
  Bell,
  Maximize2,
} from "lucide-react";
import { Guide } from "./Guide";
import { LandingSky } from "./LandingSky";
import "./landing.css";

const shots = [
  [
    "island",
    "Dynamic Island",
    "Wybierz zadanie, uruchom sesję skupienia i sprawdź, co wymaga Twojej uwagi.",
    Bell,
  ],
  [
    "board",
    "Tablica",
    "Sprawdź, kto pracuje nad zadaniem i co blokuje jego realizację.",
    Columns3,
  ],
  [
    "plan",
    "Harmonogram",
    "Sprawdź zależności, zapas czasu i nakładające się zadania.",
    ChartGantt,
  ],
  [
    "desk",
    "Service Desk",
    "Przejmuj zgłoszenia i pilnuj czasu pierwszej odpowiedzi.",
    Headphones,
  ],
  [
    "form-builder",
    "Formularze",
    "Zbuduj formularz, sprawdź warunki i udostępnij usługę w portalu.",
    ListChecks,
  ],
  [
    "org-map",
    "Mapa struktur",
    "Powiąż projekty z działami, osobami i dokumentacją.",
    Network,
  ],
] as const;
const updates = [
  [
    "Formularze w portalu",
    "Ułóż pola i warunki, sprawdź podgląd telefonu i opublikuj formularz w „Zgłoś sprawę”.",
  ],
  [
    "Historia odpowiedzi",
    "Każdy wpis zachowuje wersję formularza z chwili wysłania. Korekty administratora zawierają powód oraz poprzednie i nowe wartości.",
  ],
  [
    "Mapa struktur",
    "Połącz osoby, dokumenty i sprawy. Uporządkuj gałęzie i zamieniaj pomysły w zadania.",
  ],
  [
    "Automatyzacje",
    "Zbuduj regułę, sprawdź warunek na wybranym zgłoszeniu i przejrzyj historię wykonań.",
  ],
  [
    "Twój pulpit",
    "Wybierz widżety i skróty. Przypnij najważniejsze widoki do lewego paska.",
  ],
] as const;
const links = [
  ["produkt", "Produkt"],
  ["flow", "Dynamic Island"],
  ["nowosci", "Nowości"],
  ["dokumentacja", "Dokumentacja"],
];
const dialogNames = {
  login: "Zaloguj się",
  register: "Zarejestruj się",
  join: "Dołącz do grupy",
};

// A local preview. It never writes a session to a workspace.
function FocusDemo() {
  const [duration, setDuration] = useState(25);
  const [remaining, setRemaining] = useState(25 * 60);
  const [deadline, setDeadline] = useState(0);
  const playing = deadline > 0;
  const started = remaining !== duration * 60;
  const complete = remaining === 0;
  const minutes = Math.floor(remaining / 60)
    .toString()
    .padStart(2, "0");
  const seconds = String(remaining % 60).padStart(2, "0");
  function reset(value: number) {
    setDeadline(0);
    setDuration(value);
    setRemaining(value * 60);
  }
  useEffect(() => {
    if (!deadline) return;
    function tick() {
      const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(next);
      if (!next) setDeadline(0);
    }
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [deadline]);
  return (
    <div className="lp-orbit">
      <div className="lp-orbits" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="lp-timer">
        <div className="lp-timer-title">
          <img src="/mark.svg" alt="" />{" "}
          {complete
            ? "Sesja zakończona"
            : playing
              ? "W skupieniu"
              : started
                ? "Wstrzymano"
                : "Sesja skupienia"}
          <button
            aria-label="Wyzeruj sesję"
            title="Wyzeruj sesję"
            onClick={() => reset(duration)}
          >
            <RotateCcw />
          </button>
        </div>
        <div className="lp-session">
          <div className="lp-count" role="timer">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="46" />
              <circle
                cx="50"
                cy="50"
                r="46"
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset={1 - remaining / (duration * 60)}
              />
            </svg>
            {minutes}:{seconds}
          </div>
          <div>
            <small>AUR-125</small>
            <strong>Usprawnić proces onboardingu</strong>
          </div>
        </div>
        <div className="lp-timer-buttons">
          <div
            className="lp-duration"
            role="group"
            aria-label="Czas skupienia w minutach"
          >
            {[15, 25, 50].map((n) => (
              <button
                key={n}
                aria-pressed={n === duration}
                aria-label={n + " minut"}
                disabled={playing}
                onClick={() => reset(n)}
              >
                {n}
              </button>
            ))}
          </div>
          <button
            className="lp-play"
            onClick={() => {
              if (complete) setRemaining(duration * 60);
              setDeadline(
                playing ? 0 : Date.now() + (remaining || duration * 60) * 1000,
              );
            }}
          >
            {playing ? <Pause /> : <Play />}
            {playing ? "Pauza" : started && !complete ? "Wznów" : "Start"}
          </button>
        </div>
      </div>
      <div className="lp-sample">
        <Timer /> Sesja próbna bez zapisu
      </div>
    </div>
  );
}

type Mode = "" | "image" | keyof typeof dialogNames;
export function Landing({ Auth }) {
  const [mode, setMode] = useState<Mode>("");
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [shot, setShot] = useState(0);
  const [zoom, setZoom] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [image, label, desc] = shots[shot];
  const islandAction =
    image === "board" ? "Rozwiń Dynamic Island" : "Zwiń Dynamic Island";
  function show(next: Mode) {
    setMenu(false);
    setZoom(false);
    setMode(next);
  }
  function select(index: number) {
    setZoom(false);
    setShot((index + shots.length) % shots.length);
  }
  useEffect(() => {
    const dialog = dlg.current;
    if (!mode) {
      dialog.close();
      return;
    }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector("input")?.focus({ preventScroll: true });
  }, [mode]);
  useEffect(() => {
    if (menu && root.current.dataset.input === "keyboard")
      root.current
        .querySelector<HTMLButtonElement>(".landnav button")
        ?.focus({ preventScroll: true });
  }, [menu]);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const obs = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          if (root.current?.dataset.input !== "keyboard")
            e.target.classList.add("entered");
          obs.unobserve(e.target);
        }
      }),
    );
    root.current.querySelectorAll(".reveal").forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);
  const scroll = (id: string) => {
    setMenu(false);
    const target = root.current.querySelector<HTMLElement>("#" + id);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "start" });
  };
  function openIsland() {
    select(0);
    scroll("produkt");
  }
  const arrows = (
    <div className="lp-arrows">
      <button aria-label="Poprzedni widok" onClick={() => select(shot - 1)}>
        <ChevronLeft />
      </button>
      <button aria-label="Następny widok" onClick={() => select(shot + 1)}>
        <ChevronRight />
      </button>
    </div>
  );
  const galleryKeys = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      select(shot + (e.key === "ArrowRight" ? 1 : -1));
    }
  };
  const swipe = {
    onTouchStart(e: React.TouchEvent) {
      const first = e.touches[0];
      touch.current =
        e.touches.length === 1 ? { x: first.clientX, y: first.clientY } : null;
    },
    onTouchEnd(e: React.TouchEvent) {
      if (!touch.current) return;
      const dx = e.changedTouches[0].clientX - touch.current.x,
        dy = e.changedTouches[0].clientY - touch.current.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5)
        select(shot + (dx < 0 ? 1 : -1));
      touch.current = null;
    },
  };
  const brand = (
    <button
      className="wordmark"
      aria-label="Supernova – początek strony"
      onClick={() => scroll("start")}
    >
      <img alt="" src="/mark.svg" />
      <span>Supernova</span>
    </button>
  );
  return (
    <div
      className="landing"
      ref={root}
      lang="pl"
      onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 8)}
      onPointerDownCapture={(e) => {
        e.currentTarget.dataset.input = "pointer";
        if (menu && !(e.target as Element).closest(".landing-bar"))
          setMenu(false);
      }}
      onKeyDownCapture={(e) => {
        e.currentTarget.dataset.input = "keyboard";
        if (menu && e.key === "Escape") {
          setMenu(false);
          menuButton.current.focus();
        }
      }}
    >
      <div id="start" tabIndex={-1} />
      <div
        className={"landing-bar" + (scrolled || menu ? " lp-frost" : "")}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false);
        }}
      >
        <div className="lp-nav-inner">
          {brand}
          <nav
            id="lp-nav"
            aria-label="Na stronie"
            className={"landnav" + (menu ? " visible" : "")}
          >
            {links.map(([id, text]) => (
              <button key={id} onClick={() => scroll(id)}>
                {text}
              </button>
            ))}
          </nav>
          <div className="sign">
            <button onClick={() => show("login")}>Zaloguj się</button>
            <button className="lp-solid" onClick={() => show("register")}>
              Zarejestruj się
            </button>
            <button
              ref={menuButton}
              className="lp-menu"
              aria-label="Menu"
              aria-controls="lp-nav"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </div>
      <div role="main">
        <div className="hero">
          <LandingSky />
          <div className="lp-intro">
            <button className="lp-release" onClick={() => scroll("nowosci")}>
              <span />
              Wersja 0.4 <i /> Co nowego <ChevronRight />
            </button>
            <h1>Supernova</h1>
            <p>
              Planuj projekty, rozdzielaj zadania i obsługuj zgłoszenia IT
              w jednym miejscu.
            </p>
            <div className="lp-actions">
              <button className="lp-solid" onClick={() => show("register")}>
                Zacznij teraz <ArrowRight />
              </button>
              <button className="lp-glass" onClick={() => scroll("produkt")}>
                Zobacz aplikację <ArrowDown />
              </button>
            </div>
          </div>
        </div>
        <section
          className="showcase"
          id="produkt"
          tabIndex={-1}
          aria-label="Widoki aplikacji"
          onKeyDown={galleryKeys}
        >
          <div className="lp-frame" {...swipe}>
            <button
              className="screen"
              aria-label={"Powiększ widok · " + label}
              onClick={() => show("image")}
            >
              <img
                key={image}
                alt={label + " w aplikacji Supernova"}
                src={"/" + image + ".jpg"}
                width="1440"
                height="920"
                fetchPriority="high"
              />
              <span>
                <Maximize2 />
              </span>
            </button>
            {shot < 2 && (
              <button
                className={
                  "lp-hotspot" + (image === "island" ? " expanded" : "")
                }
                title={islandAction}
                aria-label={islandAction}
                onClick={() => select(1 - shot)}
              />
            )}
          </div>
          <div className="lp-gallery-controls">
            <div className="switcher" role="group" aria-label="Wybierz widok">
              {shots.map(([key, title, , Icon], i) => (
                <button
                  key={key}
                  aria-label={title}
                  title={title}
                  aria-pressed={shot === i}
                  onClick={() => select(i)}
                >
                  <Icon />
                  <span>{title}</span>
                </button>
              ))}
            </div>
            {arrows}
          </div>
          <p className="lp-legend" aria-live="polite">
            <b>{label}</b> {desc}
          </p>
        </section>
        <div className="below">
          <section
            id="flow"
            tabIndex={-1}
            className="lp-section lp-island reveal"
          >
            <div className="lp-story">
              <div className="lp-caption">
                <img src="/mark.svg" alt="" /> Dynamic Island
              </div>
              <h2>
                Skup się na
                <br />
                jednym zadaniu.
              </h2>
              <p>
                Wybierz zadanie i ustaw czas pracy. Dynamic Island pokazuje
                postęp, nawet gdy przechodzisz z tablicy do skrzynki. Po sesji
                zapisz czas w Mojej pracy.
              </p>
              <button className="lp-link" onClick={openIsland}>
                Zobacz na tablicy <ArrowUpRight />
              </button>
            </div>
            <FocusDemo />
          </section>
          <section
            id="nowosci"
            tabIndex={-1}
            className="lp-section lp-news reveal"
          >
            <div className="lp-story">
              <div className="lp-caption">Wersja 0.4</div>
              <h2>
                Co nowego
                <br />w aplikacji?
              </h2>
              <p>
                Od projektowania formularzy po śledzenie zmian w zgłoszeniach.
              </p>
            </div>
            <div className="lp-updates">
              {updates.map(([title, text], i) => (
                <details key={title} open={i === 0}>
                  <summary>
                    {title}
                    <Plus />
                    <Minus />
                  </summary>
                  <p>{text}</p>
                  {(i === 0 || i === 2) && (
                    <button
                      className="lp-link"
                      onClick={() => {
                        select(i === 0 ? 4 : 5);
                        scroll("produkt");
                      }}
                    >
                      Zobacz widok <ArrowUpRight />
                    </button>
                  )}
                </details>
              ))}
            </div>
          </section>
          <Guide />
          <section className="lp-end reveal">
            <img src="/mark.svg" alt="" />
            <h2>Twoja przestrzeń pracy.</h2>
            <p>Po rejestracji wybierz firmę, freelance lub projekt prywatny.</p>
            <div className="lp-actions">
              <button className="lp-solid" onClick={() => show("register")}>
                Utwórz konto <ArrowRight />
              </button>
              <button className="lp-glass" onClick={() => show("login")}>
                Mam już konto
              </button>
            </div>
          </section>
          <div className="lp-footer">
            {brand}
            <button onClick={() => scroll("dokumentacja")}>
              Centrum pomocy
            </button>
            <button onClick={() => scroll("start")}>Wróć na górę ↑</button>
          </div>
        </div>
      </div>
      <dialog
        ref={dlg}
        aria-label={
          mode === "image" ? label : mode ? dialogNames[mode] : undefined
        }
        className={mode === "image" ? "preview-dialog" : "auth-dialog"}
        onCancel={() => show("")}
        onClick={(e) => {
          if (e.target === dlg.current) show("");
        }}
        onKeyDown={mode === "image" ? galleryKeys : undefined}
      >
        <button
          className="lp-close"
          aria-label="Zamknij"
          onClick={() => show("")}
        >
          <X />
        </button>
        {mode === "image" ? (
          <div className="lp-lightbox">
            <div
              className={"lp-zoom" + (zoom ? " enlarged" : "")}
              {...(zoom ? {} : swipe)}
            >
              <button
                aria-label={zoom ? "Pomniejsz" : "Powiększ"}
                onClick={() => setZoom(!zoom)}
              >
                <img alt={label} src={"/" + image + ".jpg"} />
              </button>
            </div>
            <div className="lp-lightbox-controls">
              <small>
                {shot + 1} / {shots.length}
              </small>
              <strong aria-live="polite">{label}</strong>
              <button
                aria-label={zoom ? "Dopasuj do okna" : "Pełny rozmiar"}
                onClick={() => setZoom(!zoom)}
              >
                {zoom ? <ZoomOut /> : <ZoomIn />}
              </button>
              {arrows}
            </div>
          </div>
        ) : (
          mode && (
            <Auth
              key={mode}
              mode={mode}
              change={show}
              title={dialogNames[mode]}
            />
          )
        )}
      </dialog>
    </div>
  );
}
