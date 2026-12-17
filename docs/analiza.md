# Supernova 0.3 • analiza i decyzje projektowe

Przegląd obejmował kod aplikacji, publiczną dokumentację trzech produktów i pliki dwóch repozytoriów. Porównanie dotyczy konkretnych ścieżek użytkownika. Nie wykonano testów wydajnościowych konkurencyjnych usług ani integracji z firmowymi kontami Google.

## Gdzie użytkownik tracił czas

| Obserwacja w poprzedniej wersji | Zmiana | Jak sprawdzić |
|---|---|---|
| „Moja praca” omijała zgłoszenia i nie odróżniała zadań zablokowanych od gotowych do rozpoczęcia. | Widok grupuje pracę ze wszystkich widocznych projektów, To Do i kolejki IT. Pilne SLA wyprzedza zwykłe terminy. | Na koncie agenta otwórz „Moja praca” i filtr zgłoszeń. |
| Wyspa uruchamiała odliczanie bez powiązania z zadaniem. | Sesja ma jeden cel, pauzę i prywatną historię czasu po zapisie. | Rozpocznij sesję na karcie, odśwież stronę, wstrzymaj i zapisz. Sprawdź „Moje sesje”. |
| Prywatna lista była jedynym trybem To Do. | Wspólne zadania można przydzielać, przejmować i kończyć bez zakładania projektu. | Dodaj zadanie bez wykonawcy. Na drugim koncie wybierz „Przejmij”. |
| Ustawienie terminu nie mówiło, od czego zależy wykonanie. | Serwer odrzuca cykle, powiązania między projektami oraz przedwczesny start. Harmonogram pokazuje wpływ na koniec projektu. | Wprowadź sekwencję opisaną poniżej i spróbuj zacząć testy przed ukończeniem kodu. |
| Wnioski kadrowe można było rozwiązać z niewykonanymi krokami. | Nowe plany wymagają danych, decyzji i potwierdzania kroków po kolei. Niepełny plan nie zostaje automatycznie rozwiązany po pięciu dniach oczekiwania. | Jako agent spróbuj rozwiązać nowy wniosek przed akceptacją oraz po pierwszym kroku. |
| Zmiana przydziałów wymagała edycji wielu kart bez podglądu. | Administrator widzi zakres zmiany, a nieaktualny plan zostaje odrzucony. | Zmień kartę w drugiej sesji po wyświetleniu planu i odśwież podgląd. |
| Powiadomienia o zmianach kart trafiały do szerokiego grona. | Odbiorcy wynikają z przypisania, autorstwa, komentarzy i odpowiedzialności za nieprzydzielone sprawy. Po zmianie prywatnej listy pozostałe osoby nie pobierają jej stanu. | Utwórz kartę dla siebie. Sprawdź skrzynkę osoby nieuczestniczącej w zadaniu. |

## Z czego wynikają rozwiązania

### Jira i Jira Service Management

Jira umożliwia [powiązanie elementów na osi czasu](https://support.atlassian.com/jira-software-cloud/docs/create-or-remove-dependencies-on-your-timeline/). JSM opisuje [kolejki agentów](https://support.atlassian.com/jira-service-management-cloud/docs/check-out-your-queues/), [decyzje w toku obsługi](https://support.atlassian.com/jira-service-management-cloud/docs/what-are-approvals/) i [warunki startu, pauzy oraz zatrzymania SLA](https://support.atlassian.com/jira-service-management-cloud/docs/set-up-sla-conditions/).

W Supernovie blokada poprzednikiem działa również przy przeciąganiu i zmianie statusu przez API. Na ekranie Service Desk są osobne kolejki spraw bez opiekuna oraz procesów IT. Pierwsza odpowiedź i rozwiązanie mają oddzielne zegary. Wniosek oczekujący na zgodę nadal wymaga odpowiedzi. Zegar rozwiązania uwzględnia pauzy podczas oczekiwania na zgodę i klienta oraz czas od rozwiązania do wznowienia.

### Service Desk

Projekt architektury systemu obsługi zgłoszeń IT inspirowanego rozwiązaniem Jira Service Management (JSM). Określa strukturę aplikacji, przepływ danych oraz sposób zarządzania zgłoszeniami, użytkownikami i procesami wsparcia technicznego.

Główne założenia projektu obejmują:
- Rejestrowanie i obsługę zgłoszeń serwisowych.
- Zarządzanie incydentami i wnioskami użytkowników.
- Definiowanie priorytetów, statusów oraz kategorii zgłoszeń.
- Zarządzanie rolami i uprawnieniami użytkowników.
- Monitorowanie czasu realizacji zgłoszeń (SLA).
- Tworzenie raportów i statystyk pracy działu IT.

### IT Automation

Środowisko przeznaczone do automatyzacji procesów informatycznych oraz codziennych zadań administracyjnych działu IT. Jego celem jest usprawnienie pracy administratorów i zespołów Helpdesk poprzez ograniczenie powtarzalnych czynności oraz automatyczne wykonywanie zdefiniowanych operacji.

Główne założenia projektu obejmują:
- Automatyczne przypisywanie zgłoszeń do pracowników.
- Automatyzację procesów onboardingu i offboardingu.
- Zarządzanie kontami użytkowników oraz dostępami.
- Konfigurację reguł i przepływów pracy (Workflow).
- Automatyczne generowanie powiadomień.
- Integrację z usługami zewnętrznymi i systemami IT.
- Rejestrowanie historii wykonywanych operacji (Audit Log).

### ClickUp

[My Tasks](https://help.clickup.com/hc/en-us/articles/31007956275863-My-Tasks) i [rejestrowanie czasu na zadaniach](https://help.clickup.com/hc/en-us/articles/6304106812823-Track-time-on-tasks) wskazują dwa przydatne miejsca rozpoczęcia pracy. Użytkownik może przejść od zbiorczej listy do konkretnego zadania lub rozpocząć pracę z otwartej karty. Wyspa w Supernovie łączy oba wejścia. Limit sesji jest sygnałem, a czas do zapisu pozostaje rzeczywistym czasem aktywności licznika. Zapis należy do dnia zakończenia sesji.

### Microsoft Project

Dokumentacja opisuje [ścieżkę krytyczną](https://support.microsoft.com/en-us/project/show-the-critical-path-of-your-project-in-project) i [bilansowanie przydziałów](https://support.microsoft.com/en-us/project/distribute-project-work-evenly-level-resource-assignments). W Supernovie obliczenie działa na otwartych kartach. Pierwsze przejście wyznacza najwcześniejszy start po poprzednikach i dacie startu. Przejście wstecz od prognozowanego końca wyznacza zapas. Konflikt to nakładanie się przedziałów pracy tej samej osoby w jednym projekcie. Zmiana dat pozostaje decyzją zespołu.

| Zadanie | Poprzednik | Praca | Start od początku planu | Zapas |
|---|---|---|---|---|
| A. Projekt widoku | — | 8 h | 0 h | 0 h |
| B. Kod | A | 8 h | 8 h | 0 h |
| C. Teksty | A | 4 h | 8 h | 4 h |
| D. Testy | B i C | 4 h | 16 h | 0 h |

Przy osobnych wykonawcach B i C prace zajmują 20 godzin roboczych. Gdy zaczynają się w piątek, koniec wypada we wtorek. Przypisanie B i C jednej osobie pokaże konflikt. Gdy włączysz „Symuluj pracę bez nakładania zadań”, plan wydłuży się do 24 godzin. Algorytm ustawia zadania jednej osoby kolejno według bazowego startu, priorytetu, terminu i identyfikatora. Wykorzystuje dodatkowe zależności wyłącznie w podglądzie i nie gwarantuje najkrótszego możliwego planu. Wykres zakłada osiem godzin od poniedziałku do piątku. Dla każdej otwartej karty przyjmuje pełne oszacowanie, domyślnie osiem godzin. Nie odejmuje zapisanych sesji, nie przesuwa dat automatycznie i nie uwzględnia świąt, urlopów ani innych projektów.

## Kolejne etapy dla większej organizacji

1. **Dostęp i tożsamość.** Integracja SSO, cykl życia użytkowników, role projektowe o ograniczonej widoczności i zasada dwóch osób przy wrażliwych decyzjach. W obecnym modelu administrator może zaakceptować swój własny wniosek, a członkowie firmy widzą jej projekty. Działy mają funkcję organizacyjną.
2. **Trwałość.** Przed pracą na rzeczywistych danych wdrożyć transakcje dla wielu dokumentów, migracje, politykę retencji, kopie zapasowe i sprawdzone odtwarzanie. Dziennik operacji w tej wersji ma zwykłą trwałość bazy aplikacji.
3. **Skala.** Mierzyć opóźnienie kolejek i rozmiar odpowiedzi przy docelowej liczbie użytkowników. Obecnie proces trzyma dane w pamięci, filtruje widoczny stan i wysyła go w całości. Następne kroki to stronicowanie, przyrostowa synchronizacja i niezależny wykonawca harmonogramów.
4. **Obsługa firm.** Oddzielne kalendarze SLA, bezpieczne załączniki, kanał pocztowy, akceptacja przez wskazanego przełożonego, baza wiedzy i ograniczony pilotaż integracji kont z możliwością ponowienia pojedynczego kroku.
5. **Pomiar efektu.** W pilotażu porównać czas do pierwszej reakcji, P90 rozwiązania, liczbę wznowień, liczbę pominiętych kroków i liczbę powiadomień na użytkownika. Wyniki porównywać przy podobnej strukturze priorytetów i wielkości próby.
