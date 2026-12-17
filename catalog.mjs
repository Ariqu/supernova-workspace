// The terminal, in-app reference and generated README use the same definitions.
const definitions = `#Zespół i grupa
adduser projekt użytkownik rola|Przypisz członka grupy do projektu z rolą projektową.
settheme default_black/default_white|Ustaw domyślny motyw grupy, także dla nowych kont.
alluser -list [filtry…]|Filtruj konta przez -new, -alphabet, -active, -disabled, -role rola lub -find tekst.
user użytkownik|Pokaż dane konta, status i datę dołączenia.
roles|Pokaż role grupy i liczbę osób w każdej z nich.
newrole nazwa|Utwórz rolę o uprawnieniach pracownika.
setrole użytkownik rola|Zmień rolę konta w grupie.
suspend użytkownik|Zawieś konto i zakończ jego sesje.
restore użytkownik|Przywróć dostęp zawieszonej osobie.
invite [rola]|Wystaw jednorazowy kod na 24 godziny. Domyślna rola to Pracownik.
invites|Pokaż aktywne zaproszenia i daty wygaśnięcia.
revoke kod|Unieważnij zaproszenie.
group|Pokaż nazwę, rodzaj grupy i motyw domyślny.
renamegroup nazwa|Zmień nazwę grupy.
whoami|Sprawdź swoją tożsamość i rolę.
admins|Pokaż osoby zarządzające grupą.
agents|Pokaż aktywnych operatorów Service Desk i liczbę spraw.
#Projekty
projects|Wyświetl kody, nazwy i postęp projektów grupy.
project projekt|Sprawdź dane projektu, repozytorium i liczbę partnerów.
newproject kod nazwa|Utwórz projekt z unikalnym kodem.
renameproject projekt nazwa|Zmień nazwę projektu.
setrepo projekt właściciel/repo|Połącz z publicznym repozytorium GitHub.
unlinkrepo projekt|Odłącz repozytorium od projektu.
members projekt|Wyświetl przypisania projektowe.
removeuser projekt użytkownik|Usuń przypisanie projektowe i przywróć uprawnienia grupowe.
userprojects użytkownik|Pokaż projekty z przypisaną rolą użytkownika.
progress projekt|Pokaż liczby kart w kolumnach i procent realizacji.
workload projekt|Policz otwarte zadania każdej osoby w projekcie.
activity projekt|Pokaż 20 ostatnich zmian na tablicy.
labels projekt|Policz użycia poszczególnych etykiet.
backlog projekt|Pokaż kolejkę do zrobienia według priorytetu.
#Zadania
tasks [projekt]|Lista zadań ze wszystkich lub jednego projektu.
task klucz|Pokaż szczegóły karty i listę kroków.
newtask projekt tytuł|Utwórz nieprzypisane zadanie.
renametask klucz tytuł|Zmień tytuł zadania.
describe klucz opis|Ustaw opis zadania.
assign klucz użytkownik|Przypisz zadanie do aktywnej osoby.
unassign klucz|Zwróć zadanie do puli bez wykonawcy.
move klucz status|Zmień kolumnę, podając jej nazwę lub numer 0–3.
priority klucz poziom|Zmień priorytet, podając nazwę lub numer 0–3.
due klucz data|Ustaw termin w formacie RRRR-MM-DD.
cleardue klucz|Usuń termin zadania.
tag klucz etykieta|Ustaw etykietę karty.
estimate klucz godziny|Ustaw szacowany czas pracy od 0 do 999 godzin.
duplicate klucz|Utwórz kopię z otwartymi krokami bez komentarzy.
comment klucz tekst|Dodaj komentarz do zadania.
comments klucz|Przeczytaj wątek zadania.
history klucz|Pokaż historię zmian statusu zadania.
step klucz tekst|Dodaj podzadanie.
check klucz numer|Oznacz krok jako wykonany, licząc od 1.
uncheck klucz numer|Przywróć krok do wykonania.
search tekst|Szukaj w kluczach, tytułach, etykietach i opisach zadań.
mine|Pokaż swoje otwarte karty.
today|Pokaż otwarte zadania z terminem dzisiaj.
overdue|Pokaż zaległe zadania według terminu.
upcoming [dni]|Pokaż terminy od jutra, domyślnie na 7 dni.
unassigned|Znajdź otwarte karty bez wykonawcy.
review|Pokaż karty do sprawdzenia.
stale [dni]|Znajdź otwarte karty bez zmian i komentarzy, domyślnie od 7 dni.
finished [dni]|Pokaż zadania zakończone w ostatnich dniach, domyślnie 7.
#Service Desk
tickets [status]|Pokaż zgłoszenia, opcjonalnie według statusu 0–6 lub jego nazwy.
ticket numer|Sprawdź opis sprawy, opiekuna i SLA.
newticket typ tytuł|Zgłoś awarię, sprzęt lub pytanie. Usługi wymagające planu otwórz w widoku Procesy.
services|Wyświetl katalog usług i wymagane akceptacje.
take numer|Przejmij zgłoszenie.
delegate numer użytkownik|Przekaż sprawę do innego operatora.
release numer|Usuń przypisanie operatora.
triage numer poziom|Nadaj priorytet sprawie.
approve numer|Zatwierdź oczekującą sprawę i skieruj ją do realizacji.
reject numer|Odrzuć wniosek oczekujący na decyzję.
wait numer|Wstrzymaj realizację do odpowiedzi zgłaszającego.
resolve numer|Oznacz otwarte zgłoszenie jako rozwiązane.
close numer|Zamknij rozwiązaną sprawę.
reopen numer|Wznów sprawę rozwiązaną lub zamkniętą.
reply numer tekst|Odpowiedz publicznie w zgłoszeniu.
note numer tekst|Dodaj wewnętrzną notatkę IT.
thread numer|Pokaż odpowiedzi i notatki w kolejności czasu.
queue|Pokaż otwartą kolejkę według priorytetu.
myqueue|Pokaż swoje otwarte zgłoszenia jako opiekuna.
unowned|Znajdź sprawy bez opiekuna.
approvals|Wyświetl zgłoszenia do akceptacji.
waiting|Pokaż sprawy czekające na odpowiedź klienta.
sla numer|Sprawdź czas odpowiedzi i rozwiązania.
breaches|Znajdź aktywne sprawy z przekroczonym terminem.
atrisk|Znajdź sprawy z maksymalnie godziną zapasu.
findticket tekst|Wyszukaj w numerach, kategoriach, opisach i tytułach.
#Organizacja pracy
inbox|Pokaż własne bieżące powiadomienia z identyfikatorami.
unread|Pokaż swoje nieprzeczytane powiadomienia.
read identyfikator|Oznacz wybrane powiadomienie jako przeczytane.
readall|Oznacz całą skrzynkę jako przeczytaną.
star identyfikator|Wyróżnij powiadomienie.
unstar identyfikator|Usuń oznaczenie gwiazdką.
archive identyfikator|Przenieś do archiwum i oznacz jako przeczytane.
archived|Pokaż archiwum powiadomień.
unarchive identyfikator|Przywróć powiadomienie do skrzynki.
todo tytuł|Utwórz prywatne zadanie na dziś.
todos|Pokaż własną prywatną listę z identyfikatorami.
complete identyfikator|Ukończ prywatne zadanie.
reschedule identyfikator data|Przełóż prywatne zadanie.
event data GG:MM tytuł|Dodaj wydarzenie do własnego kalendarza.
agenda [data]|Pokaż wydarzenia, otwarte zadania prywatne i przydziały danego dnia.
focus minuty|Uruchom odliczanie od 1 do 1439 minut.
timer|Sprawdź stan i czas stopera lub odliczania.
pause|Zatrzymaj pomiar bez zerowania.
resume|Wznów pomiar lub rozpocznij stoper.
resettime|Wyzeruj pomiar i wyłącz odliczanie.
sound on/off|Włącz lub wyłącz swoje dźwięki.
volume procent|Ustaw własną głośność od 0 do 100.
accent #RRGGBB|Zmień osobisty kolor akcentu.
density compact/normal|Zmień gęstość tablicy.
theme group/dark/light|Wybierz swój motyw albo wróć do ustawienia grupy.
#Raporty i pomoc
summary|Podsumuj stan grupy, zadań i zgłoszeń.
capacity|Porównaj liczbę i sumę godzin otwartych zadań zespołu.
throughput [dni]|Podaj dzienną liczbę ukończonych zadań, domyślnie dla 7 dni.
priorities|Policz otwarte zadania według priorytetów.
deskstats|Podsumuj statusy zgłoszeń i przekroczenia SLA.
help [komenda]|Pokaż katalog poleceń lub pomoc dla jednej komendy.
clear|Wyczyść wyjście i historię poleceń tego okna.`;
let group;
export const catalog = definitions.split("\n").flatMap((line) => {
  if (line.startsWith("#")) {
    group = line.slice(1);
    return [];
  }
  const [syntax, description] = line.split("|");
  const [name, ...args] = syntax.split(" ");
  return [{ name, usage: "/" + syntax, description, group, args }];
});
export const groups = [...new Set(catalog.map((c) => c.group))];
export function findCommands(query) {
  const term = query.trim().toLocaleLowerCase("pl").replace(/^\//, "");
  return catalog
    .filter((c) =>
      (c.usage + " " + c.description).toLocaleLowerCase("pl").includes(term),
    )
    .sort(
      (a, b) =>
        Number(b.name.startsWith(term)) - Number(a.name.startsWith(term)),
    );
}
