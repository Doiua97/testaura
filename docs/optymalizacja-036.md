# Aura Lab 0.36.0 — koszt rysowania w ruchu

Porównanie z gałęzią 0.35.0 (`738cf96`). Poprzednim wydaniem na main było 0.34.0. Wyniki poniżej mierzą dodatkową zmianę od 0.35.0.

## Pomiary w Chromium

Lokalny Chromium bez GPU, 1920 × 792, jedna atmosfera, symulowany zegar 57,5 Hz, 30 klatek rozgrzewki i 120 próbek. Obie wersje rysują ten sam ruch naprzemiennie jako pierwsza i druga. Liczymy czas wywołań sceny, warstw i atmosfery. Po każdej próbie poza pomiarem odczytujemy piksel z odłączonego płótna. Zegar animacji nie oznacza osiągniętego FPS. W tej próbie układ grup jest stały. Warianty harmonogramu z historią kosztu porównano osobno.

| Scena | Średnio JS w ms | P95 w ms | Maks. w ms |
| --- | ---: | ---: | ---: |
| 1 wzór p22 | 2,59 → 2,30 | 6,9 → 6,1 | 19,1 → 13,4 |
| 10 różnych, wspólne skręty | 13,03 → 9,98 | 28,5 → 22,7 | 62,2 → 36,9 |
| 10 różnych, niezależne skręty | 11,92 → 9,39 | 20,2 → 15,7 | 38,4 → 20,7 |
| 10 jednakowych p22 | 5,55 → 4,87 | 12,6 → 11,3 | 34,2 → 33,4 |
| 20 różnych, niezależne skręty | 17,32 → 13,07 | 30,5 → 20,0 | 49,3 → 29,1 |

Wyniki czasowe zależą od obciążenia maszyny. Dla jednej aury P99 wzrosło z 9,3 do 10,9 ms. We wcześniejszej serii blokowej A/B/B/A średni czas dla jednej postaci był prawie identyczny (2,03 i 2,04 ms). Dla 10 skręcających wspólnie średnio było 12,78 i 12,46 ms, a średnia z dwóch P95 wzrosła z 29,3 do 29,7 ms. Dla 10 skręcających niezależnie średni koszt spadł z 13,03 do 10,61 ms, a dla 20 z 15,52 do 12,52 ms. To porównania laboratoryjne. Nie dowodzą gwarantowanego spadku maksymalnego czasu klatki w grze.

## Sześć sprawdzonych wariantów

1. **Łączenie operacji**. Zachowujemy tę samą kolejność i zaokrąglanie próbek. Nieprzezroczyste kwadraty stykające się na jednej osi można zastąpić prostokątem. W 60 klatkach z 10 różnymi aurami przy wspólnym skręcie średnia liczba wywołań fillRect spadła z 13 653 do 9076, maksimum z 40 478 do 26 386. Maksimum nowych warstw w obu wersjach wynosiło 27. W oddzielnej próbie generowania wszystkich trzech warstw 20 ruchomych wzorów sama zmiana operacji obniżyła średnią z 58,79 do 45,74 ms na komplet.
2. **Stałe podłoże**. Dla p25, p27, p30 i p38 przez 108 chwil postoju po rozgrzewce liczba nowych warstw podłoża spadła z 432 do 0. Recykling dotyczy istniejącego bufora. Kierunek, ruch i flaga podłoża uczestniczą w wyborze zgodnej warstwy.
3. **Rasteryzacja przez Uint32Array**. Przy 60 liniach jednego koloru koszt z nałożeniem na tło spadł w jednej próbie z 0,162 do 0,115 ms. Dla jednej linii wzrósł z 0,004 do 0,010 ms. W dodatkowym prototypie z osobną powierzchnią 160 × 160 dla gęstych łuków pełny komplet 20 wzorów kosztował średnio 63,49 ms wobec 61,38 ms dla Canvas. Odrzucono ze względu na koszt nakładania i dodatkowe bufory.
4. **Gradienty**. Przechowujemy do ośmiu gradientów w jednym kontekście. Porównujemy dokładne współrzędne, promień i kolor, pomijając ułamkowe parametry. Po dodaniu pamięci gradientów do łączenia operacji średnia w dwóch próbach pełnego kompletu 20 wzorów spadła z 45,74 do 43,99 ms i z 50,31 do 48,58 ms. Zysk był niewielki. Zasoby wygasają z warstwą. Licznik bajtów Canvas nie mierzy narzutu wewnętrznych obiektów gradientów ani całej sterty JS.
5. **Worker z OffscreenCanvas**. Rysowanie 10 kompletów warstw z przekazaniem wspólnego ImageBitmap i jego zamknięciem trwało w pierwszej próbie 44,40 ms wobec 33,97 lokalnie. Po optymalizacji kolejna próba dała 27,19 wobec 27,79 ms. Obrazy porównano po skopiowaniu. Wynik nie uzasadnił dodania asynchronicznego oczekiwania na aktualny kierunek w grze. To pomiar czasu do gotowego obrazu, nie obciążenia wątku głównego.
6. **Koszt grup**. Obliczamy średnią wykładniczą z dostępnych pomiarów świeżo rysowanych warstw. Przy układaniu nowych terminów droższe grupy mają pierwszeństwo, a przy równej liczbie aktualizacji wybieramy termin o mniejszej sumie kosztów. Nie przesuwamy już zaplanowanych grup. Dla 10 wzorów w trzech próbach przy 60 Hz P95 wzrosło, dlatego mechanizm korzysta z istniejącego progu 12 wzorów. Przy odtwarzaniu próbek 12, 16 i 20 odległych wzorów z własną postacią przy 57,5 Hz P95 spadło odpowiednio z 13,5 do 11,9, z 16,2 do 15,0 oraz z 19,1 do 18,4 ms. To model oparty na oddzielnych próbkach treningowych i sprawdzających. Średni koszt w tym odtworzeniu wzrósł o ok. 1,7–2,6%. Celem tego wariantu jest ograniczenie skoków.

## Powtarzanie pomiarów

Ustaw BASELINE na katalog wersji 0.35.0, a CHROMIUM na ścieżkę przeglądarki. Potrzebne są Node, Python i Playwright. Prototypy działają wyłącznie w katalogu tests. Skrypt candidates.py uruchamia tymczasowy serwer na lokalnym interfejsie zwrotnym. Zestawienie czasów każdego przebiegu zawiera średnią i P95, a w turns.py także P99 i maksimum.

```sh
npm test
python tests/outfit.py
python tests/crossing.py
python tests/candidates.py
PAIRED=1 CASES='1 10 10s 10u 20s' python tests/turns.py
PAIRED=1 COUNT_CALLS=1 FRAMES=60 python tests/turns.py
python tests/scenery_crowd.py
```

Punkty odniesienia do eksperymentów obejmują [optymalizację Canvas na MDN](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas), [łączenie operacji na web.dev](https://web.dev/articles/canvas-performance), [putImageData](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/putImageData), [transferToImageBitmap](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas/transferToImageBitmap) i [ImageBitmap.close](https://developer.mozilla.org/en-US/docs/Web/API/ImageBitmap/close). Wszystkie wyniki liczbowe pochodzą z lokalnych prób projektu.
