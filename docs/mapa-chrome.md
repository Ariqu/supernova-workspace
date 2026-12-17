# Mapa w Chrome

Chrome 159.0.8154.59 w trybie headless. Widok 1440 × 920, skala ekranu 1. Syntetyczna siatka połączona wierszami, jedna niezależna mapa na rozmiar. Baza testowa JSON.

| Węzły | Otwieranie (ms) | Elementy HTML przy 100% | Przesuwanie p50 / p95 (ms) |
|---:|---:|---:|---:|
| 100 | 287 | 36 | 18.2 / 24.2 |
| 500 | 59 | 42 | 18.2 / 24.5 |
| 1000 | 54 | 35 | 20.8 / 36.3 |
| 5000 | 133 | 36 | 18.2 / 24.2 |

Czas otwarcia obejmuje wybór istniejącej mapy, zmianę preferencji na serwerze i oczekiwanie na dwie klatki po zamontowaniu obszaru. Wynik przesuwania obejmuje Playwright, ruch myszy oraz dwie klatki requestAnimationFrame na krok. Z 27 kroków odrzucono 2 rozgrzewkowe. To test interakcji całej aplikacji, z narzutem narzędzia pomiarowego. Wyników nie należy przeliczać na FPS.
