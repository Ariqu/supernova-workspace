# Wydajność mapy struktur

Node v26.15.0 · win32 x64. Wyniki w milisekundach, mediana / percentyl 95. Uruchomienie przez `npm.cmd run benchmark` odświeża ten raport.

| Węzły | Walidacja | Rozmieszczenie | Wybór widocznych elementów | Maks. widocznych węzłów |
|---:|---:|---:|---:|---:|
| 100 | 0.217 / 0.718 | 0.190 / 0.326 | 0.015 / 0.049 | 13 |
| 500 | 1.112 / 1.709 | 0.764 / 1.455 | 0.063 / 0.114 | 12 |
| 1000 | 1.724 / 2.213 | 1.217 / 1.614 | 0.138 / 0.263 | 13 |
| 5000 | 7.736 / 15.573 | 9.313 / 12.134 | 0.672 / 0.995 | 12 |

Każdy rozmiar to drzewo, w którym rodzic ma do czterech dzieci. Walidacja i układ poziomy mają po 30 próbek, przesuwanie okna 1440 × 900 przy skali 100% ma 100 próbek. Każdy pomiar poprzedza pięć rozgrzewek. Okno widoczności uwzględnia margines 120 px. Pomiar obejmuje kod współdzielony z aplikacją. Koszt komunikacji z serwerem, Reacta, rysowania w przeglądarce i zapisu na dysk pozostaje poza tym testem.
