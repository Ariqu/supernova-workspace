# Supernova 0.2

Lokalna aplikacja dla firm i grup znajomych. Łączy tablice projektów, zadania prywatne, kalendarz, skrzynkę, strony i obsługę zgłoszeń IT. To kolejna wersja aplikacji Orbit. Nazwy plików danych i zmiennych środowiskowych pozostały zgodne ze starszą wersją.

![Dynamic Island na tablicy projektu](public/island.jpg)

[Porównanie z Jirą, ClickUp, Microsoft Project i dwoma projektami IT](docs/analiza.md) · [Instrukcja uruchomienia](#uruchomienie-na-windows-10-i-11) · [Ekran startowy](docs/supernova.jpg) · [Schematy](docs/dokumentacja.jpg)

## Co nowego w 0.2

- **Dynamic Island** pozwala rozpocząć pracę nad konkretnym zadaniem. Wybierz 15, 25, 50 minut albo ∞. Pauza zatrzymuje licznik. Po osiągnięciu celu czas nadal się nalicza. „Zapisz czas” kończy sesję i dodaje prywatny wpis w „Mojej pracy”. Sesję można wznowić po ponownym otwarciu strony. Stoper w trzeciej zakładce działa niezależnie.
- **Moja praca** łączy prywatne zadania, przydziały ze wszystkich projektów, wspólne To Do i własną kolejkę IT. Administrator widzi też oczekujące decyzje. Filtry pokazują sprawy na dziś, zaległe, zablokowane i zgłoszenia. Zapisany czas trafia do dnia zakończenia sesji.
- **To Do → Wspólne** jest dostępne dla całej grupy, także obserwatorów. Autor lub administrator edytuje treść i przydział. Każdy może dodać wpis lub przejąć wolne zadanie. Zakładka „Przypisane do mnie” pokazuje otwarte przydziały. Dawne listy prywatne pozostają prywatne.
- **Harmonogram** w projekcie pokazuje przewidywany koniec, ścieżkę krytyczną i nakładające się zadania. Na karcie wybierz poprzedników, najwcześniejszą datę rozpoczęcia, termin i oszacowanie. Serwer odrzuca pętle i blokuje przedwczesny start. Plan przyjmuje pełne oszacowanie dla otwartej karty, domyślnie 8 h, i dni robocze od poniedziałku do piątku. Zaznacz „Symuluj pracę bez nakładania zadań”, aby zobaczyć, jak zmieni się koniec projektu przy jednym zadaniu naraz na wykonawcę. Podgląd nie zapisuje zmian. [Zobacz harmonogram](public/plan.jpg).
- **Procesy** zawierają wdrożenie, zmianę stanowiska, odejście, dostęp, zmianę dostępu i licencję. Wypełnij formularz i sprawdź plan. Po zgodzie administratora agent wykonuje ręczne czynności, potwierdza je po kolei i rozwiązuje sprawę. Kroki w zewnętrznych usługach wykonuje człowiek. Starsze sprawy nie dostają automatycznie nowego planu.
- **Procesy → Przekazanie pracy** umożliwia administratorowi przekazanie otwartych kart i zgłoszeń własnej grupy. Wybierz osoby, wyświetl zakres i potwierdź. Po zmianie zakresu potrzebny jest aktualny podgląd. Operacja nie przenosi To Do, nie zawiesza kont i nie zmienia usług Google. „Przegląd i audyt” pokazuje m.in. przydziały zawieszonych osób, znane daty ostatniego logowania starsze niż 30 dni i historię potwierdzeń.
- **Service Desk** pokazuje zgłoszenia bez opiekuna oraz procesy. Rozwiń „Raport SLA”, aby zobaczyć oddzielne statystyki odpowiedzi i rozwiązania. Raport obejmuje całą widoczną kolejkę. Eksport CSV respektuje filtry.
- **Skrzynka** ogranicza powiadomienia o kartach do zainteresowanych osób. Po zakończeniu ostatniego poprzednika wykonawca otrzymuje informację o odblokowaniu karty, chyba że sam zakończył poprzednika.

## Pozostałe funkcje

- **To Do** w pasku bocznym łączy prywatne zadania z wyspą, widokiem „Moja praca” i kalendarzem. Wpisz tytuł, wybierz termin lub wyczyść datę, a następnie naciśnij Enter. Gwiazdka oznacza ważne zadanie. Kliknięcie tytułu pozwala edytować lub usunąć wpis. Zadania ukończone można przywrócić. W tym widoku skrót **N** otwiera formularz prywatnego zadania.
- **Ustawienia → Struktura firmy** umożliwiają tworzenie działów i poddziałów. Wybierz np. Zarząd, HR lub IT albo użyj „Dodaj dział”. Wskaż dział nadrzędny, kierownika oraz członków i kliknij „Zapisz dział”. Kierownik jest automatycznie członkiem działu. Jedna osoba może należeć do kilku działów. Tylko właściciel i administrator edytują strukturę. Pozostałe osoby mogą ją przeglądać i filtrować listę w „Zespole”. Usuwanie działu wymaga wcześniejszego przeniesienia jego poddziałów. Nie usuwa kont ani zadań i nie zmienia ról.

- Ekran „Welcome to Supernova” z galerią prawdziwych widoków, opisem działania, zmianami, wyszukiwarką instrukcji i schematami technicznymi i animacjami podczas przewijania.
- Wybór między firmą a grupą znajomych. Administrator może wystawić jednorazowe zaproszenie z wybraną rolą.
- Dynamic Island ze statycznym symbolem, liczbą zadań w toku, wyciszeniem alertów, skrótami do wydarzenia i zadania prywatnego oraz odliczaniem 5, 15, 25 i 50 minut.
- Osobny panel ustawień z podglądem, motywem grupowym i osobistym, gęstością kart, szerokością przestrzeni roboczej, kontrolą okładek, dźwięków i animacji. Domyślna maksymalna szerokość części roboczej wynosi 1500 px.
- Szablony zadań dla błędu, funkcji i projektu graficznego. Kopiowanie bez komentarzy, szybkie terminy, szacowanie godzin, okładki i dodawanie kroków przez Enter.
- Pełna skrzynka z wyszukiwarką, filtrem źródła, gwiazdkami, archiwum i oznaczaniem pojedynczych wiadomości.
- Kolejki Service Desk, zagrożone SLA, przejmowanie spraw, szybka akceptacja wniosku i eksport przefiltrowanych wyników.
- Ponawianie podmiany chwilowo zablokowanego pliku w Windows oraz wykrywanie równoczesnej zmiany pól zadania i zgłoszenia.

## Jak działa aplikacja

Zobacz [prywatną listę To Do](docs/to-do.jpg) i [widok struktury firmy](docs/struktura-firmy.jpg) na przykładowych danych.

```mermaid
flowchart TD
    Start[Welcome to Supernova] --> Rejestracja[Rejestracja grupy lub firmy]
    Start --> Kod[Jednorazowy kod grupy]
    Start --> Login[Logowanie]
    Rejestracja --> Konto[Przestrzeń grupy]
    Kod --> Konto
    Login --> Konto
    Konto --> Zespol[Zespół i role]
    Zespol --> Dzialy[Struktura firmy, działy i kierownicy]
    Konto --> Projekt[Projekt]
    Projekt --> Tablica[Tablica, lista, kalendarz]
    Tablica --> Zadanie[Karta, wykonawca, termin, kroki]
    Zadanie --> Raporty[Aktywność i raporty]
    Konto --> IT[Service Desk]
    IT --> Decyzja{Wymagana zgoda?}
    Decyzja -->|Tak| Admin[Akceptacja lub odrzucenie]
    Decyzja -->|Nie| Kolejka[Kolejka IT i SLA]
    Admin -->|Zgoda| Kolejka
    Kolejka --> Koniec[Rozwiązanie i zamknięcie]
    Konto --> Ja[Moja praca i Dynamic Island]
    Ja --> Todo[To Do i kalendarz prywatny]
    Konto --> Strony[Strony i WORLD Beta]
    Zadanie --> Skrzynka[Powiadomienia]
    IT --> Skrzynka
```

| Warstwa | Pliki | Odpowiedzialność |
|---|---|---|
| Interfejs | `src/main.tsx`, `src/Landing.tsx`, `src/Panels.tsx`, `src/Organization.tsx`, `src/Work.tsx`, `src/Operations.tsx`, `src/Guide.tsx` | React i TypeScript, wyspa, formularze i widoki |
| Wygląd | `src/*.css`, `public/` | Motywy, responsywność, ikona i zrzuty z wersji demo |
| Serwer | `server.mjs` | Sesje, widoczność danych, operacje, zdarzenia na żywo i zapisy |
| Reguły | `sla.mjs`, `seed.mjs`, `workflow.mjs`, `operations.mjs` | Czasy obsługi, statusy, usługi i dane fikcyjne |
| Konsola | `catalog.mjs`, `commands.mjs`, `docs.mjs` | Składnia i pomoc, wykonanie na serwerze, tabela w README |
| Uruchomienie | `launch.mjs`, `dist/` | Lokalny serwer i zbudowany frontend |

Przeglądarka wysyła operacje do `POST /api`. Serwer sprawdza sesję i rolę, kolejkuje zmiany, zapisuje stan, a przez `/live` informuje klientów o nowej wersji. Każdy klient pobiera tylko dostępne dla siebie elementy. Prywatne zadania, wydarzenia i skrzynka są przypisane do konta.

## Uruchomienie na Windows 10 i 11

Po aktualizacji zakończ poprzedni proces aplikacji skrótem Ctrl+C w oknie serwera. START.cmd wykrywa zajęty port i w takim przypadku otworzy nadal działającą wersję.

1. Rozpakuj całe archiwum do folderu z prawem zapisu, np. Dokumenty/Supernova.
2. Jeśli masz już Node.js 22 lub 24, przejdź dalej. W przeciwnym razie zainstaluj Node.js LTS z https://nodejs.org/ i otwórz folder ponownie.
3. Kliknij dwukrotnie START.cmd. Pozostaw okno konsoli otwarte. Jeśli przeglądarka nie otworzy się automatycznie, wejdź na http://127.0.0.1:4173.
4. Kliknij „Zaloguj się” i wybierz profil Mili Solwen. Zakończ pracę za pomocą Ctrl+C w konsoli.

Nie uruchamiaj index.html bezpośrednio. W paczce jest gotowy frontend w dist. Do zwykłego startu nie potrzebujesz npm, Dockera, WSL, dostępu do internetu ani zewnętrznego konta.

| Plik | Adres | Dane |
|---|---|---|
| START.cmd | http://127.0.0.1:4173 | Demo, zapis w orbit-data.json |
| START-CZYSTY.cmd | http://127.0.0.1:4175 | Własna firma od zera, zapis w orbit-firma.json |
| MONGODB.cmd | http://127.0.0.1:4174 | Oddzielna baza orbit_local, kolekcja orbit |

Te tryby mają niezależne dane. Przejście na MongoDB nie przenosi pliku JSON. Przed aktualizacją zatrzymaj aplikację i skopiuj pliki z danymi poza katalog projektu. Zmiana nazwy pliku orbit-data.json po zatrzymaniu serwera pozwala zacząć demo od nowa. Pliki zawierają treści całej instalacji. Chroń je przed dostępem osób trzecich. Wylogowanie następuje również przy restarcie serwera.

## Konta demonstracyjne

Wszystkie osoby, firma, awatary i materiały projektowe są fikcyjne. Wspólne hasło demonstracyjne to `Lumo!2026`. Przyciski logowania korzystają z tego hasła. Po jego zmianie użyj formularza.

| Osoba | E-mail | Rola |
|---|---|---|
| Mila Solwen | mila@lumo.test | Właściciel |
| Natan Orwin | natan@lumo.test | Agent IT |
| Liwia Merel | liwia@lumo.test | Pracownik |
| Oskar Velin | oskar@lumo.test | Administrator |
| Ina Riven | ina@lumo.test | Pracownik |
| Tymon Darel | tymon@lumo.test | Obserwator |

Otwórz drugie okno w trybie incognito i zaloguj się jako Liwia. Dodaj komentarz do zadania. Na koncie Mili sprawdź wyspę i skrzynkę. Dźwięki mogą wymagać pierwszego kliknięcia w danym oknie. Dwie zwykłe karty tej samej przeglądarki dzielą sesję.

## Obsługa

- **Zarejestruj się** tworzy nową firmę lub grupę znajomych i konto właściciela. Aby zaprosić inne osoby, wybierz **Zespół → Wygeneruj kod** albo wpisz `/invite` i przekaż kod prywatnie. Nowa osoba wybiera **Dołącz do grupy**, podaje kod, nazwę, nowy e-mail i hasło. Kod wystarcza na jedno użycie przez 24 godziny. Jedno konto należy do jednej grupy na tej instalacji.
- Skrót **N** otwiera tworzenie zadania, **I** otwiera skrzynkę. Działają poza polami tekstowymi i otwartymi oknami. Zmiany osobiste zapisz przez **Ustawienia → Zapisz ustawienia**. Wyciszenie alertów na wyspie nie wyłącza alarmu odliczania.


- Kliknij czarną kapsułę. Użyj kropek, strzałek lub Ctrl i kółka myszy nad rozwiniętą wyspą. Na telefonie przesuń palcem. Ctrl+Spacja otwiera i zamyka wyspę. Esc zamyka okno. Ctrl+K uruchamia wyszukiwanie.
- Stoper zaczynasz przyciskiem Start. W trzeciej zakładce ustawiasz odliczanie. Dźwięk alarmu wymaga aktywnej strony. Zakładki prywatne i wydarzenia należą do zalogowanej osoby. Kalendarz projektu łączy prywatne wpisy z terminami zadań.
- W ustawieniach wyspy zmienisz głośność, font, szerokość, krycie i motyw. Kolor tła jest mieszany z tłem motywu dla czytelności.
- Przeciągnij kartę pomiędzy kolumnami lub otwórz ją i wybierz status. W filtrach wybierzesz zadania na dziś, zaległe, bez terminu lub z najbliższego tygodnia i posortujesz je według terminu, priorytetu lub nazwy. W formularzu zaznacz „Dodaj kolejne”, aby zachować projekt, wykonawcę i termin dla następnego zadania. Komentarze zapisują się niezależnie.
- Zespół → Dodaj osobę tworzy pracownika z hasłem początkowym. Pracownik zmienia je po kliknięciu awatara. Własne role mają uprawnienia pracownika. Uprawnienia specjalne mają role wbudowane. Administrator może zmieniać role i zawieszać konta.
- W Service Desk pracownik widzi własne zgłoszenia. Agent i administrator widzą kolejkę i notatki wewnętrzne. Administrator decyduje o akceptacji. Czas SLA liczony jest od poniedziałku do piątku w godzinach 9–17 według lokalnego zegara, bez wyłączenia świąt. W oczekiwaniu na klienta lub decyzję zegar rozwiązania jest wstrzymany. Reguły harmonogramu działają podczas pracy serwera. Dostępny eksport CSV.
- Strony obsługują HTML i CSS w izolowanym podglądzie. Skrypty i zasoby zewnętrzne są ograniczone. WORLD Beta oznacza widoczność dla zalogowanych firm w tej samej instalacji. Utwórz drugą firmę, zgłoś udział, następnie z konta administratora autora wpisu otwórz zgłoszenie współpracy i wskaż projekt. Partner otrzyma dostęp do całej tablicy z komentarzami. W tej wersji nie ma jeszcze panelu cofania współpracy. Testuj na fikcyjnych danych.
- Strzałka przy nazwie projektu otwiera ustawienia administratora. Opcjonalnie wpisz publiczne repozytorium GitHub w formacie właściciel/nazwa. Przeglądarka pobiera do 30 ostatnich commitów przy otwarciu lub zmianie projektu. Wymaga internetu i podlega limitom API. Dla powiązania z kartą wpisz klucz zadania w opisie commitu.

![Tablica projektu](public/board.jpg)

![Kolejka Service Desk](public/desk.jpg)

## MongoDB i rozwój

Uruchom własny serwer MongoDB na 127.0.0.1:27017. MONGODB.cmd używa domyślnie mongodb://127.0.0.1:27017/orbit_local. Przy pierwszym uruchomieniu pobiera zależności npm. Można wskazać inną bazę zmienną MONGO_URL. Użyj dedykowanej pustej bazy. ORBIT_EMPTY=1 wyłącza dane przykładowe przy inicjalizacji. Serwer wczytuje kolekcję do pamięci i zapisuje zmiany pojedynczych dokumentów. Używaj jednego procesu na bazę. Nie edytuj kolekcji równolegle.

Kod aplikacji korzysta z React, TypeScript, Motion, OpenUI (przycisk i pola formularza) i Node.js. Do synchronizacji używa Server-Sent Events. Pliki źródłowe znajdują się w src, server.mjs, sla.mjs i seed.mjs. Licencje bibliotek użytych w interfejsie są w licenses.

Polecenia w PowerShell po zmianach w kodzie

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd test
npm.cmd start
```

Polecenie `npm.cmd test` sprawdza scenariusze aplikacji oraz wszystkie 118 komend na tymczasowych bazach lokalnych, na portach 4378 i 4574. `npm.cmd run docs` odświeża tabelę z katalogu komend.

Opcjonalny test interfejsu `npm.cmd run test:ui` używa portu 4573, osobnej bazy demo, zainstalowanego Chrome i Playwrighta. Zainstaluj Playwright lokalnie przez `npm.cmd install --no-save playwright` lub ustaw `PLAYWRIGHT_PATH` na katalog modułu. Po kompilacji polecenie `node ui-test.mjs --capture` odświeża cztery zdjęcia demonstracyjne w `public`. Następna kompilacja przenosi je do `dist`.

Dla pierwszego zestawu testów TEST_MONGO_URL kieruje zapis do oddzielnej bazy testowej i zostawia w niej dane. Nigdy nie wskazuj tam bazy roboczej.

## Zakres wersji

Program jest przeznaczony do prób na jednym komputerze. Nasłuchuje tylko na 127.0.0.1. Nie udostępniaj portów publicznie. Demo pozwala na logowanie jednym kliknięciem. Tryb czysty służy do prób bez kont demo. Nie ma produkcyjnej obsługi SSO, weryfikacji pocztowej, załączników, kanałów Slack/e-mail, webhooków, sprintów, edytora reguł ani rozbudowanej macierzy uprawnień. Dla dużego zespołu potrzebne będą m.in. paginacja, transakcje obejmujące wiele dokumentów, audyt bezpieczeństwa i kopie zapasowe. Gdy inna osoba zapisze zmiany w otwartej karcie, skopiuj swój wpis i otwórz kartę ponownie przed zapisem. Nie ma automatycznego scalania zmian.

## Konsola administratora

Właściciel i administrator otwierają konsolę w ustawieniach lub kombinacją **Ctrl + &#96;**. Klawisz z grawisem zwykle znajduje się pod Esc. Konsola wykonuje wyłącznie opisane operacje w aplikacji. Polecenia systemowe nie są obsługiwane. Zmiany dotyczą aktualnej grupy, a operacje osobiste wyłącznie zalogowanej osoby.

- **Enter** wykonuje polecenie od razu. **Tab** uzupełnia nazwę, a **↑** i **↓** wybierają podpowiedź lub poprzednie polecenie. **Esc** zamyka okno. Historia jest przechowywana w pamięci otwartej konsoli do 100 poleceń.
- Wpisz `/help` lub `/help adduser`. Argumenty w nawiasach kwadratowych są opcjonalne. Wartości rozdzielone ukośnikiem oznaczają wybór. W repozytorium podaj rzeczywistą ścieżkę typu `właściciel/repo`. Nazwy i treści zawierające spacje obejmij podwójnym cudzysłowem.
- Projekt można wskazać kodem lub pełną nazwą. Użytkownika wskaż adresem e-mail, pełnym imieniem i nazwiskiem lub identyfikatorem. Zadania i zgłoszenia mają klucze w rodzaju `AUR-128` oraz `IT-1`. Identyfikatory prywatnych wpisów odczytasz z `/todos`, `/inbox` i `/archived`.
- `/adduser` przypisuje istniejącą osobę z grupy do projektu. Role pochodzą z `/roles` z wyłączeniem właściciela. Projekt pozostaje widoczny dla grupy. Projektowa rola Obserwator ogranicza edycję i komentowanie dla zwykłego członka. Pozostałe oznaczają funkcję w projekcie. Uprawnienia administratora i agenta IT wynikają z roli grupowej. Zmienia ją `/setrole`.
- `/settheme` przełącza bieżący domyślny motyw wszystkich kont grupy, również z wcześniejszym wyborem osobistym. Nowi członkowie dziedziczą ten sam motyw. Każdy może potem ponownie wybrać własny w ustawieniach.
- `/alluser -list -new` obejmuje ostatnie 30 dni. Filtry można łączyć. `-active` oznacza konta niezawieszone. `-find` dopasowuje fragment nazwy lub adresu e-mail.
- Priorytety 0–3 to Niski, Średni, Wysoki, Krytyczny. Statusy tablicy 0–3 to Do zrobienia, W toku, Do sprawdzenia, Gotowe. Statusy IT 0–6 to Nowe, W realizacji, Do akceptacji, Czeka na klienta, Rozwiązane, Zamknięte, Odrzucone.

Przykłady na kontach demonstracyjnych

```text
/adduser "Aurora Mobile" liwia@lumo.test Pracownik
/adduser AUR "Natan Orwin" "Agent IT"
/settheme default_black
/settheme default_white
/alluser -list -new -alphabet
/alluser -list -active -role "Agent IT"
/alluser -list -find lumo
/newtask AUR "Poprawić ekran ustawień"
/move AUR-128 "W toku"
/help delegate
```

<!-- commands -->

### Zespół i grupa

| Polecenie | Działanie |
|---|---|
| `/adduser projekt użytkownik rola` | Przypisz członka grupy do projektu z rolą projektową. |
| `/settheme default_black/default_white` | Ustaw domyślny motyw grupy, także dla nowych kont. |
| `/alluser -list [filtry…]` | Filtruj konta przez -new, -alphabet, -active, -disabled, -role rola lub -find tekst. |
| `/user użytkownik` | Pokaż dane konta, status i datę dołączenia. |
| `/roles` | Pokaż role grupy i liczbę osób w każdej z nich. |
| `/newrole nazwa` | Utwórz rolę o uprawnieniach pracownika. |
| `/setrole użytkownik rola` | Zmień rolę konta w grupie. |
| `/suspend użytkownik` | Zawieś konto i zakończ jego sesje. |
| `/restore użytkownik` | Przywróć dostęp zawieszonej osobie. |
| `/invite [rola]` | Wystaw jednorazowy kod na 24 godziny. Domyślna rola to Pracownik. |
| `/invites` | Pokaż aktywne zaproszenia i daty wygaśnięcia. |
| `/revoke kod` | Unieważnij zaproszenie. |
| `/group` | Pokaż nazwę, rodzaj grupy i motyw domyślny. |
| `/renamegroup nazwa` | Zmień nazwę grupy. |
| `/whoami` | Sprawdź swoją tożsamość i rolę. |
| `/admins` | Pokaż osoby zarządzające grupą. |
| `/agents` | Pokaż aktywnych operatorów Service Desk i liczbę spraw. |

### Projekty

| Polecenie | Działanie |
|---|---|
| `/projects` | Wyświetl kody, nazwy i postęp projektów grupy. |
| `/project projekt` | Sprawdź dane projektu, repozytorium i liczbę partnerów. |
| `/newproject kod nazwa` | Utwórz projekt z unikalnym kodem. |
| `/renameproject projekt nazwa` | Zmień nazwę projektu. |
| `/setrepo projekt właściciel/repo` | Połącz z publicznym repozytorium GitHub. |
| `/unlinkrepo projekt` | Odłącz repozytorium od projektu. |
| `/members projekt` | Wyświetl przypisania projektowe. |
| `/removeuser projekt użytkownik` | Usuń przypisanie projektowe i przywróć uprawnienia grupowe. |
| `/userprojects użytkownik` | Pokaż projekty z przypisaną rolą użytkownika. |
| `/progress projekt` | Pokaż liczby kart w kolumnach i procent realizacji. |
| `/workload projekt` | Policz otwarte zadania każdej osoby w projekcie. |
| `/activity projekt` | Pokaż 20 ostatnich zmian na tablicy. |
| `/labels projekt` | Policz użycia poszczególnych etykiet. |
| `/backlog projekt` | Pokaż kolejkę do zrobienia według priorytetu. |

### Zadania

| Polecenie | Działanie |
|---|---|
| `/tasks [projekt]` | Lista zadań ze wszystkich lub jednego projektu. |
| `/task klucz` | Pokaż szczegóły karty i listę kroków. |
| `/newtask projekt tytuł` | Utwórz nieprzypisane zadanie. |
| `/renametask klucz tytuł` | Zmień tytuł zadania. |
| `/describe klucz opis` | Ustaw opis zadania. |
| `/assign klucz użytkownik` | Przypisz zadanie do aktywnej osoby. |
| `/unassign klucz` | Zwróć zadanie do puli bez wykonawcy. |
| `/move klucz status` | Zmień kolumnę, podając jej nazwę lub numer 0–3. |
| `/priority klucz poziom` | Zmień priorytet, podając nazwę lub numer 0–3. |
| `/due klucz data` | Ustaw termin w formacie RRRR-MM-DD. |
| `/cleardue klucz` | Usuń termin zadania. |
| `/tag klucz etykieta` | Ustaw etykietę karty. |
| `/estimate klucz godziny` | Ustaw szacowany czas pracy od 0 do 999 godzin. |
| `/duplicate klucz` | Utwórz kopię z otwartymi krokami bez komentarzy. |
| `/comment klucz tekst` | Dodaj komentarz do zadania. |
| `/comments klucz` | Przeczytaj wątek zadania. |
| `/history klucz` | Pokaż historię zmian statusu zadania. |
| `/step klucz tekst` | Dodaj podzadanie. |
| `/check klucz numer` | Oznacz krok jako wykonany, licząc od 1. |
| `/uncheck klucz numer` | Przywróć krok do wykonania. |
| `/search tekst` | Szukaj w kluczach, tytułach, etykietach i opisach zadań. |
| `/mine` | Pokaż swoje otwarte karty. |
| `/today` | Pokaż otwarte zadania z terminem dzisiaj. |
| `/overdue` | Pokaż zaległe zadania według terminu. |
| `/upcoming [dni]` | Pokaż terminy od jutra, domyślnie na 7 dni. |
| `/unassigned` | Znajdź otwarte karty bez wykonawcy. |
| `/review` | Pokaż karty do sprawdzenia. |
| `/stale [dni]` | Znajdź otwarte karty bez zmian i komentarzy, domyślnie od 7 dni. |
| `/finished [dni]` | Pokaż zadania zakończone w ostatnich dniach, domyślnie 7. |

### Service Desk

| Polecenie | Działanie |
|---|---|
| `/tickets [status]` | Pokaż zgłoszenia, opcjonalnie według statusu 0–6 lub jego nazwy. |
| `/ticket numer` | Sprawdź opis sprawy, opiekuna i SLA. |
| `/newticket typ tytuł` | Zgłoś awarię, sprzęt lub pytanie. Usługi wymagające planu otwórz w widoku Procesy. |
| `/services` | Wyświetl katalog usług i wymagane akceptacje. |
| `/take numer` | Przejmij zgłoszenie. |
| `/delegate numer użytkownik` | Przekaż sprawę do innego operatora. |
| `/release numer` | Usuń przypisanie operatora. |
| `/triage numer poziom` | Nadaj priorytet sprawie. |
| `/approve numer` | Zatwierdź oczekującą sprawę i skieruj ją do realizacji. |
| `/reject numer` | Odrzuć wniosek oczekujący na decyzję. |
| `/wait numer` | Wstrzymaj realizację do odpowiedzi zgłaszającego. |
| `/resolve numer` | Oznacz otwarte zgłoszenie jako rozwiązane. |
| `/close numer` | Zamknij rozwiązaną sprawę. |
| `/reopen numer` | Wznów sprawę rozwiązaną lub zamkniętą. |
| `/reply numer tekst` | Odpowiedz publicznie w zgłoszeniu. |
| `/note numer tekst` | Dodaj wewnętrzną notatkę IT. |
| `/thread numer` | Pokaż odpowiedzi i notatki w kolejności czasu. |
| `/queue` | Pokaż otwartą kolejkę według priorytetu. |
| `/myqueue` | Pokaż swoje otwarte zgłoszenia jako opiekuna. |
| `/unowned` | Znajdź sprawy bez opiekuna. |
| `/approvals` | Wyświetl zgłoszenia do akceptacji. |
| `/waiting` | Pokaż sprawy czekające na odpowiedź klienta. |
| `/sla numer` | Sprawdź czas odpowiedzi i rozwiązania. |
| `/breaches` | Znajdź aktywne sprawy z przekroczonym terminem. |
| `/atrisk` | Znajdź sprawy z maksymalnie godziną zapasu. |
| `/findticket tekst` | Wyszukaj w numerach, kategoriach, opisach i tytułach. |

### Organizacja pracy

| Polecenie | Działanie |
|---|---|
| `/inbox` | Pokaż własne bieżące powiadomienia z identyfikatorami. |
| `/unread` | Pokaż swoje nieprzeczytane powiadomienia. |
| `/read identyfikator` | Oznacz wybrane powiadomienie jako przeczytane. |
| `/readall` | Oznacz całą skrzynkę jako przeczytaną. |
| `/star identyfikator` | Wyróżnij powiadomienie. |
| `/unstar identyfikator` | Usuń oznaczenie gwiazdką. |
| `/archive identyfikator` | Przenieś do archiwum i oznacz jako przeczytane. |
| `/archived` | Pokaż archiwum powiadomień. |
| `/unarchive identyfikator` | Przywróć powiadomienie do skrzynki. |
| `/todo tytuł` | Utwórz prywatne zadanie na dziś. |
| `/todos` | Pokaż własną prywatną listę z identyfikatorami. |
| `/complete identyfikator` | Ukończ prywatne zadanie. |
| `/reschedule identyfikator data` | Przełóż prywatne zadanie. |
| `/event data GG:MM tytuł` | Dodaj wydarzenie do własnego kalendarza. |
| `/agenda [data]` | Pokaż wydarzenia, otwarte zadania prywatne i przydziały danego dnia. |
| `/focus minuty` | Uruchom odliczanie od 1 do 1439 minut. |
| `/timer` | Sprawdź stan i czas stopera lub odliczania. |
| `/pause` | Zatrzymaj pomiar bez zerowania. |
| `/resume` | Wznów pomiar lub rozpocznij stoper. |
| `/resettime` | Wyzeruj pomiar i wyłącz odliczanie. |
| `/sound on/off` | Włącz lub wyłącz swoje dźwięki. |
| `/volume procent` | Ustaw własną głośność od 0 do 100. |
| `/accent #RRGGBB` | Zmień osobisty kolor akcentu. |
| `/density compact/normal` | Zmień gęstość tablicy. |
| `/theme group/dark/light` | Wybierz swój motyw albo wróć do ustawienia grupy. |

### Raporty i pomoc

| Polecenie | Działanie |
|---|---|
| `/summary` | Podsumuj stan grupy, zadań i zgłoszeń. |
| `/capacity` | Porównaj liczbę i sumę godzin otwartych zadań zespołu. |
| `/throughput [dni]` | Podaj dzienną liczbę ukończonych zadań, domyślnie dla 7 dni. |
| `/priorities` | Policz otwarte zadania według priorytetów. |
| `/deskstats` | Podsumuj statusy zgłoszeń i przekroczenia SLA. |
| `/help [komenda]` | Pokaż katalog poleceń lub pomoc dla jednej komendy. |
| `/clear` | Wyczyść wyjście i historię poleceń tego okna. |
