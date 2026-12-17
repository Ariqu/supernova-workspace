# Supernova 0.4 · Przewodnik techniczny

[Start i instalacja](../README.md) · [Test algorytmów mapy](wydajnosc-mapy.md) · [Test mapy w przeglądarce](mapa-chrome.md)

## Co zmieniło się w modelu

W wydaniu 0.3 formularze procesów IT były związane z kodem aplikacji. Obsługa sprawy i prezentacja odpowiedzi dzieliły ten sam edytor. Utrudniało to samodzielne dodawanie usług i ustalenie, jak wyglądała pierwotna odpowiedź. Katalog 0.4 łączy istniejące usługi z formularzami publikowanymi przez administratorów.

Wspólne funkcje w `schema.mjs` określają kolejność, warunki, walidację, dozwolone odwołania i różnice odpowiedzi. `FormRenderer` obsługuje podgląd, formularz portalu, pola starych procesów i korektę. Wysłany wpis ma osobny widok treści. Opiekun, status, priorytet operacyjny, terminy i komentarze należą do sprawy.

```mermaid
flowchart LR
   A[Szkic] --> B[Publikacja v1]
   B --> C[Zgłoś sprawę]
   B --> D[Szkic zmian]
   D --> E[Publikacja v2]
   C --> F[Walidacja i kontrola dostępu]
   F --> G[Migawka v1 i oryginał]
   F --> H[Kolejka i czas obsługi]
   G --> J[Prezentacja odpowiedzi]
   G --> I[Korekta administratora]
   I --> K[Powód, różnice, autor i czas]
   K --> J
   H --> L[Reguły i powiadomienia]
```

## Przykład wdrożenia usługi

1. W **Ustawienia → Struktura firmy** utwórz dział IT. Dodaj agenta do jego składu.
2. Jako administrator w **Kreator formularzy** wybierz **Nowy formularz**. Nazwij usługę „Zamów sprzęt”. Dodaj listę „Rodzaj” z opcjami „Laptop” i „Monitor” oraz pole tekstowe „Model”.
3. Właściwość widoczności pola „Model” uzależnij od wyboru laptopa. Pole wymagane jest sprawdzane tylko wtedy, gdy jest widoczne. Pola mogą odwoływać się do wcześniejszych pól. Grupy warunków obsługują AND, OR i NOT.
4. Wybierz dostępność usługi i dział realizujący. Udostępnienie formularza wszystkim pozwala pracownikom spoza działu IT złożyć sprawę do tego działu. Jeśli wpiszesz kroki realizacji, będą wymagać wcześniejszej decyzji administratora.
5. Przetestuj oba warianty, również z wąskim podglądem. Opublikuj wersję. W innym profilu przeglądarki otwórz **Zgłoś sprawę** i prześlij odpowiedzi. Odszukaj wpis w **Moje zgłoszenia**.
6. Zmień definicję i opublikuj kolejną wersję. Zgłoszenie powinno wciąż wskazywać v1. Wycofanie usługi ukrywa ją w portalu. Historia pozostaje przy istniejących sprawach.

## Dostęp i korekty

| Czynność | Autor | Agent IT | Administrator lub właściciel |
|---|---|---|---|
| Odczyt | Własne sprawy | Własne, ogólne i z obsługiwanych działów | Własna organizacja |
| Utworzenie sprawy | Z dostępnej usługi | Tak | Tak |
| Komentarze | Według ustawień usługi | Tak, również wewnętrzne | Tak, również wewnętrzne |
| Zmiana statusu i opiekuna | Wymaga roli obsługującej | W dostępnym zakresie | Tak |
| Decyzja o akceptacji | Wymaga uprawnień administratora | Nie | Tak |
| Korekta odpowiedzi | Nie | Nie | Wyłącznie z potwierdzeniem |
| Usunięcie | Własny wpis | Własny wpis | Każdy wpis organizacji |

W sprawie zaznacz **Poprawić?**, wprowadź poprawki, wpisz powód, wybierz **Podsumuj zmiany** i **Zapisz poprawki**. Serwer ponownie sprawdza rolę, wersję, potwierdzenie, powód, pola i powiązania. Samodzielnie wylicza różnice. `submission.original` zachowuje pierwotne wartości. Każda korekta przechowuje identyfikator i nazwę osoby, czas, uzasadnienie, identyfikatory oraz nazwy pól i wartości przed zmianą i po niej. Zmiana statusu nie nadpisuje treści. Usunięcie logiczne wyłącza widoczność sprawy i pobieranie plików. Fizyczna retencja danych wymaga osobnej polityki.

Każde pole plikowe przyjmuje do 5 plików po 3 MiB. Dozwolone rozszerzenia to PNG, JPG, JPEG, WebP, PDF, TXT, CSV, DOCX, XLSX i ZIP. Serwer ogranicza liczbę i rozmiar, sprawdza własność i wyłącza podmianę załączników. Treść jest zapisana w rekordzie `blob`. Stan aplikacji zawiera tylko metadane. Niedołączone pliki wygasają po 24 godzinach pracy według czasu serwera. Brak skanera antywirusowego. Przyjmuj pliki ze sprawdzonych źródeł.

## Mapa struktur

- **Użyj struktury firmy** buduje punkt wyjścia z dostępnych działów, projektów i osób. To migawka układu z odwołaniami do rzeczywistych rekordów. Zmiana położenia działa wyłącznie na mapie.
- **Osoby** pozwalają wybrać skład węzła i kierownika. Administrator może osobno potwierdzić zastąpienie składu powiązanego działu. **Relacje** łączą węzeł z dokumentem, sprawą, formularzem, inną mapą lub zasobem. Dostęp do mapy nie przyznaje dostępu do podpiętej sprawy.
- W ustawieniach mapy administrator utworzy typ elementu z listą własnych pól tekstowych. Typy są wspólne dla grupy. W zakładce **Bloki** dodaj notatkę, listę kontrolną lub tabelę. W tabeli rozdzielaj kolumny znakiem `|`. W **Stylu** zapiszesz własny szablon wyglądu.
- Kliknięcie i przeciągnięcie tła przesuwa mapę. Kółko lub gest dwoma palcami zmieniają skalę. Shift dodaje elementy do zaznaczenia. Ctrl lub Cmd z C, V, D, Z, Y i S odpowiadają za kopiowanie, wklejanie, powielanie, cofanie, ponawianie i zapis. Spacja otwiera podgląd zaznaczenia.
- Pusta lista czytelników oznacza wszystkich w wybranym zakresie. Możesz ograniczyć widoczność do działu i wskazać konkretne osoby. Udostępnienie i edycja są osobnymi operacjami. Treść wpisana ręcznie w węźle jest widoczna dla każdego czytelnika mapy.
- Serwer sprawdza cykle hierarchii, unikalność identyfikatorów i dostępność odwołań. Relacje informacyjne mogą wracać do wcześniejszych węzłów. Limit to 6000 elementów i 18 000 relacji w ramach limitu rozmiaru żądania. W gęstych widokach przy małej skali szczegóły zastępuje zbiorczy rysunek wektorowy.
- Wybierz JSON, aby zachować dane diagramu. SVG i PNG przedstawiają uproszczony schemat. PDF korzysta z okna wydruku przeglądarki i opcji zapisu do pliku.

## Reguły i integracje

W **Automatyzacje** utwórz regułę, wybierz zdarzenie „Utworzono zgłoszenie” i dodaj warunek na polu „Typ sprawy”. Dla wartości „Awaria” wybierz akcję „Ustaw priorytet” i „Krytyczny”. Przycisk **Testuj regułę** ocenia warunek dla dostępnego rekordu i pokazuje plan akcji. Uruchomienie wymaga zaznaczenia „Aktywna” i zapisania reguły. **Historia wykonań** zawiera rezultaty i błędy.

Reguły wykonują kolejne kroki w jednej ścieżce. Akcje reguły nie uruchamiają rekurencyjnie kolejnych przebiegów. Dla akcji odroczonych serwer sprawdza ponownie wersję reguły, stan konta administratora i dostępność celu. Harmonogram działa podczas pracy serwera. Zaległe zadania są sprawdzane po ponownym uruchomieniu.

Połączenia zewnętrzne pozostają wyłączone bez konfiguracji. Operator może podać adresy zaufanych odbiorników HTTPS w `SUPERNOVA_EMAIL_URL` oraz `SUPERNOVA_API_URL`. Po aktywacji odpowiedniej reguły serwer wyśle POST z kluczem `Idempotency-Key` i danymi `eventId`, `record`, `key`, `message` oraz opcjonalnie `to` dla poczty. Odbiornik odpowiada za faktyczną wysyłkę wiadomości. Przekierowania są wyłączone. Po przerwaniu wysyłki sprawdź stan u odbiorcy przed ponowieniem. Próby lokalne nie wymagają podłączania zewnętrznych usług.

## Zapis, synchronizacja i aktualizacja

Interfejs używa `POST /api` z identyfikatorem operacji `op`. Pozostawiono dotychczasowy kontrakt aplikacji. Operacje obejmują `saveForm`, `publishForm`, `archiveForm`, `submit`, `correct`, `discardSubmission`, `upload`, `routeTicket`, `relation`, `canvas`, `nodeTemplate`, `automation` i `testAutomation`. Pobranie przez `GET /api/file/:id` wymaga sesji i dostępu do rekordu. Kanał `/live` przekazuje przez SSE zmianę rewizji, obecność i pozycje kursorów. Przy zgodnej rewizji część operacji, w tym aktualizacja ustawień, nie wymaga przesyłania całego stanu.

Kolekcja `orbit` w MongoDB oraz tablica JSON zawierają rekordy z `kind` i `id`. Nowe dokumenty formularzy zawierają szkic, publikację i historię wersji. Migawki odpowiedzi i historia korekt są osadzone w zgłoszeniach. Mapa zawiera węzły i połączenia, a jej wersja chroni cały dokument. Stare zgłoszenia są odczytywane przez adapter `classic`. Pierwsza potwierdzona korekta utrwala migawkę. Brak dawnych ustawień przestrzeni zachowuje dotychczasowy ekran startowy. Aktualizacja jest przyrostowa, bez masowego przepisywania bazy.

1. Przed aktualizacją zamknij serwer i zrób niezależną kopię pliku lub bazy. Zachowaj też poprzednią wersję aplikacji.
2. Zastąp kod i katalog `dist`. Zachowaj pliki danych. Uruchom jeden proces na bazę. W `/mode` sprawdź `apiVersion` równą 4.
3. Dla lokalnego pliku serwer zapisuje obok niego kopię `.bak` przed pierwszym zapisem, gdy brak kopii lub minęła godzina od poprzedniej. Nowe dane trafiają do pliku tymczasowego, który zastępuje oryginał. Kopia na tym samym dysku nie chroni przed utratą urządzenia.
4. Aby odtworzyć bazę, zatrzymaj serwer, zachowaj bieżący plik pod inną nazwą i skopiuj wybraną kopię pod właściwą nazwę, np. `orbit-firma.json`. Sprawdź zgodność wersji i zaloguj się ponownie. Dla MongoDB użyj kopii zarządzanej przez operatora bazy.

Przeglądarka zachowuje szkice kreatora, formularzy i mapy w pamięci lokalnej. Konflikt wersji wymaga ponownego odczytu, a dla mapy możesz zachować kopię. Równoległe edycje tej samej mapy nie są automatycznie scalane. Na współdzielonym komputerze używaj osobnych profili przeglądarki. Dane robocze mogą pozostać lokalnie po wylogowaniu.

## Zakres i źródła projektu

Supernova działa na pojedynczym serwerze lokalnym. Zewnętrzny dostęp, SSO, audyt bezpieczeństwa, transakcje MongoDB obejmujące wiele dokumentów, weryfikacja treści plików i polityka usuwania danych wymagają dalszych prac przed wdrożeniem produkcyjnym. Widoki projektowe pozostają wspólne dla grupy. Ograniczenia działowe dotyczą rekordów z przypisanym zakresem. WORLD i udostępnione projekty umożliwiają celową współpracę między grupami.

- Hierarchia i wygląd nawigacji korzystają z [Apple HIG](https://developer.apple.com/design/human-interface-guidelines), [materiałów](https://developer.apple.com/design/human-interface-guidelines/materials) i [paneli bocznych](https://developer.apple.com/design/human-interface-guidelines/sidebars). Zachowanie kapsuły nawiązuje do [Live Activities](https://developer.apple.com/design/human-interface-guidelines/live-activities) i [Centrum sterowania](https://support.apple.com/guide/mac-help/quickly-change-settings-with-control-center-mchlc9d0e1f2/mac).
- Podział na czytelników i edytorów nawiązuje do [uczestników udostępniania w CloudKit](https://developer.apple.com/documentation/cloudkit/ckshare/participant). Schematy odwołują się do [Freeform](https://support.apple.com/en-ie/guide/freeform/frfm1e6c3d3e/mac) i [map ClickUp](https://help.clickup.com/hc/en-us/articles/6310295262231-Create-and-share-a-Mind-Map).
- Model usług wykorzystuje [stany formularzy JSM](https://support.atlassian.com/jira-service-management-cloud/docs/what-are-form-states/), [ustawienia](https://support.atlassian.com/jira-service-management-cloud/docs/about-form-settings/) i [publikację w portalu](https://support.atlassian.com/jira-service-management-cloud/docs/add-a-form-to-the-portal-form-for-a-request-type/). Supernova wymaga potwierdzonej korekty po wysłaniu.
- Struktura edytorów nawiązuje do [FlutterFlow Builder](https://docs.flutterflow.io/flutterflow-ui/builder), [logiki warunkowej](https://docs.flutterflow.io/resources/functions/conditional-logic/) i [Action Flow Editor](https://docs.flutterflow.io/resources/functions/action-flow-editor).
- Materiały projektowe obejmują [Apple Design Skill](https://github.com/dickwu/apple-design-skill), [Liquid Glass Widgets](https://github.com/sdegenaar/liquid_glass_widgets) oraz [Emil Kowalski Skills](https://github.com/emilkowalski/skills). Efekty w aplikacji wykorzystują CSS, React i Motion.
