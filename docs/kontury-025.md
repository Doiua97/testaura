# Koszt obrysów w 0.25.0

## Co zmierzyliśmy

W raporcie 0.24.0 test z 200 niezależnymi arkuszami wykazał 99,17% trafień obrysów i jednocześnie 325 ms JS w najdroższej klatce. Trafienie oznaczało dostęp do kształtu. Kolejne kolorowanie i przesłanie pikseli mogło być nadal potrzebne.

Porównanie lokalne wykonano w Chromium z wyłączoną akceleracją GPU. W teście 43 różnych strojów każdy ma jeden z sześciu wzorów konturowych. Tyle konturów występuje w mieszanej grupie 200 postaci w symulacji. Mierzymy wyłącznie warstwę sylwetek z ozdobami i przygotowaniem masek. Test przeplata wersje, odrzuca dwie serie rozgrzewkowe i liczy osiem serii po 90 klatek.

| Etap | Liczba próbek na wersję | Średnia 0.24.0 | Średnia 0.25.0 | P95 0.24.0 | P95 0.25.0 |
|---|---:|---:|---:|---:|---:|
| Pierwsza klatka | 8 | 13,81 ms | 13,19 ms | 21,20 ms | 17,00 ms |
| Kolejne 17 klatek | 136 | 3,06 ms | 2,00 ms | 6,00 ms | 5,30 ms |
| Po rozgrzewce | 576 | 2,82 ms | 1,62 ms | 5,70 ms | 5,10 ms |

Przy ośmiu wejściach P95 jest maksimum. Czasy zależą od sprzętu i obciążenia. Pomiar obejmuje wygładzenie obrysu. W oddzielnej kontroli 48 klatek z czterema kierunkami test potwierdził obecność wszystkich 43 obrysów w każdej klatce i identyczny obraz RGBA pozostałych ozdób po pominięciu samego pasa światła. Porównanie można powtórzyć po zbudowaniu obu wersji.

```sh
BASELINE=../testaura-0.24.0 python tests/contour_compare.py
python tests/contour_walk.py
```

W dodatkowej próbie mieszanej 200 osób, 200 strojów i 26 wzorów porównano 42 kolejne klatki z obu wersji. Liczba wywołań odczytu pikseli do przygotowania masek spadła ze 129 do 1. Przez ostatnie 24 klatki liczba kolorowań spadła z 1032 do 362. Po przesunięciu faz ruchu spadła z 1032 do 384. Porównano również 200 osób z ośmioma strojami. Po pominięciu samego pasa światła w obu wersjach wszystkie pozostałe warstwy w 126 klatkach były zgodne piksel po pikselu. Testowe arkusze mają trzy klatki w jednym rzędzie. Większe arkusze gry mogą wymagać kilku partii.

W oddzielnym pomiarze całej symulacji wyłączono porównywanie pikseli i zamieniono kolejność wersji w drugiej serii. Mierzono po 60 klatek po 8 klatkach rozgrzewki, bez pracy w tle w czasie bezczynności. Uwzględniono obsługę sceny i rysowanie warstw aur, bez rysowania postaci i sortowania. Dla 200 niezależnych arkuszy średni czas spadł z 45,17 do 43,03 ms, a przy przesuniętych fazach z 44,83 do 44,01 ms. W drugim scenariuszu P95 wzrósł w obu seriach, z 127,3 do 128,8 ms oraz z 131,4 do 132,2 ms. Szacowany szczyt buforów i geometrii wzrósł z 12,91 do 13,35 MiB. To pomiar lokalnego renderowania programowego. Wyniki w grze na innym sprzęcie nie są z nim bezpośrednio porównywalne.

## Koszty i ograniczenia

- Kolorowe płótno 52 × 68 zajmuje szacunkowo 14 144 B. Pełna pula 48 płócien to 663 KiB. Poprzedni limit wynosił 18. Dodatkowe płótna pojawiają się tylko przy zapotrzebowaniu i są usuwane po bezczynności.
- Dane jednej pozy obejmują 192 B na maskę 32 × 48 w arkuszu. Unikalny kształt przechowuje 3536 B pola odległości i 192 B wzorca używanego do porównania. Rezerwa kroków obciąża każdą dodatkową pozycję pełnym kosztem pola, nawet jeśli kształty współdzielą dane.
- Partia odczytu obejmuje do 262 144 pikseli. Płótno oraz wynik RGBA mogą chwilowo zajmować po 1 MiB. Po przetworzeniu pozostają maski. Próbki pamięci trwałych buforów nie mierzą tych krótkotrwałych przydziałów, sterty całej strony ani pamięci GPU.
- Przy niedostępnym odczycie grupowym silnik sprawdza źródła osobno. Przy blokadzie konkretnego stroju zostaje dotychczasowe rysowanie obrysu operacjami Canvas 2D. Nierozpoznane arkusze korzystają z odczytu aktualnej klatki.
- Test w grze podaje osobno koszt JS oraz odstępy między wywołaniami klienta. Do porównania z 0.24.0 służą sceny „Stroje 200 ×200” oraz „Różne fazy 200 ×200”. Istotne są wejście, maksymalny JS, P95 i P99, odczyty oraz kolorowania. Lokalna próba programowa nie potwierdza jeszcze usunięcia przycięcia na komputerze gracza.

## Materiały wykorzystane przy wyborze metody

- [Chrome Developers o koszcie odczytu pikseli](https://developer.chrome.com/blog/canvas2d)
- [MDN o powtarzalnych operacjach Canvas 2D](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas)
- [MDN o planowaniu pracy w czasie bezczynności](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestIdleCallback)
- [Felzenszwalb i Huttenlocher o transformacji odległości](https://www.theoryofcomputing.org/articles/v008a019/)

W lokalnej próbie porównano obliczanie obwiedni parabol, wcześniejszą transformację oraz ograniczoną propagację na masce bitowej. Dla małych pól i promienia 10 px wybrano ostatni wariant. Test porównuje wynik z bezpośrednim wyszukaniem najbliższego widocznego piksela.
