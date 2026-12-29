# Ruch, woda i koszt rysowania w 0.35.0

Punktem odniesienia jest 0.34.0 z rewizji `8699704`. Próba syntetyczna używa lokalnego Chromium bez GPU, 1920 × 792, z jedną atmosferą i zegarem 57,5 Hz. Każda próba ma 30 klatek rozgrzewki i 120 klatek mierzonych. Porządek serii czasowej to A, B, B, A. W tabeli podano średni czas obsługi JS oraz średnią z dwóch wartości P95 dla każdej wersji. Liczbę wywołań Canvas policzono w osobnym przebiegu. Odczyt piksela wymuszający opróżnienie kolejki następuje poza pomiarem. Test obejmuje również nakładanie obrysu, podłoże i atmosferę.

| 10 postaci | JS średnio w ms | P95 JS w ms | Maks. nowych warstw | Średnio fillRect na klatkę |
|---|---:|---:|---:|---:|
| p22–p31, wspólny skręt | 17,66 → 12,82 | 40,00 → 28,40 | 30 → 27 | 17 050 → 13 796 |
| p22–p31, przesunięte skręty | 15,33 → 12,18 | 25,85 → 20,85 | 18 → 15 | 17 314 → 13 946 |
| p22 u wszystkich, wspólny skręt | 10,59 → 5,72 | 23,60 → 14,05 | 12 → 9 | 9 986 → 4 912 |

Wyniki czasowe są orientacyjne. Przy niezależnych skrętach najwolniejsza klatka w dwóch próbach miała 47,5 ms w A i 54,5 ms w B. Pojedyncze skoki pozostają możliwe. Zegar symulacji steruje czasem animacji, a rzeczywisty czas wykonania zależy od maszyny. Te wyniki nie wyznaczają maksymalnej liczby graczy ani czasu GPU w Margonem.

## Zasada działania

Grupy zachowują dotychczasowe okresy odświeżania. Silnik rozdziela terminy w cyklu 24 kroków i wewnątrz każdego kroku wybiera najmniej zajętą z 16 faz. Przy remisie próbuje najpierw 0, 1/2, 1/4, 3/4 i kolejne podziały przedziału. Koszt planowania przypada na zmianę składu lub tempa. Własna postać zachowuje dokładny czas. W próbie 20 różnych wzorów przy 57,5 Hz, z jedną własną postacią oraz 19 odległymi, maksimum równocześnie należnych aktualizacji spadło z 7 do 4. Skręt może wymusić odświeżenie niezależnie od zegara.

Warstwa zaczyna z czterema możliwymi kierunkami. Każdy odczyt składowej ruchu ogranicza zbiór do kierunków o tym samym wyniku. Na przykład przy odczycie wyłącznie przesunięcia poziomego chód na północ i południe ma ten sam wynik. Warstwa wykorzystująca przesunięcie pionowe jest wtedy rozróżniana. Zegar, faza postoju, obecność podłoża i stan zanurzenia są sprawdzane osobno.

## Odtwarzanie

Ustaw `BASELINE` na katalog wydania 0.34.0 zawierający src, dist i manifest.json, a `CHROMIUM` na ścieżkę przeglądarki. Testy przeglądarkowe wymagają Playwright dla Pythona.

```sh
npm test
python tests/outfit.py
python tests/crossing.py
python tests/scenery_crowd.py
python tests/turns.py
COUNT_CALLS=1 python tests/turns.py
```

Wynik testu skrętów podaje średnią, P95, P99 oraz maksimum. Zmienna `CASES` przyjmuje listę liczebności oddzielonych spacjami. Sufiks `s` przesuwa skręty między graczami, a `u` wybiera jeden wzór. Domyślne przypadki to `10 10s 10u`. Większe grupy powtarzają wzory po wyczerpaniu dwudziestu dostępnych w tej próbie.
