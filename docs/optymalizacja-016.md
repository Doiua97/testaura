# Aura Lab 0.16.0

## Co zmienia się w grze

Wersja zmniejsza pamięć warstw pikselowych i liczbę operacji potrzebnych do odtworzenia kroku z tego samego arkusza postaci. Zasady animacji, priorytet własnej postaci, zegar, skala i definicje 37 aur pozostają bez zmian. Najpewniejszy wynik dotyczy pamięci. Zmiany czasu całej klatki zależały od sceny i przebiegu.

## Co sprawdziliśmy

Punktem odniesienia były trzy elementy publicznego kodu Lootloga z rewizji `06c27dd3`.

- [Rysowanie fragmentu warstwy](https://github.com/lootlog/monorepo/blob/06c27dd35277f369407f41338f6f3e2b194c670d/apps/game-client/src/features/character-auras/engine/layers.ts#L107-L135) ogranicza obszar kopiowany z płótna.
- [Wyznaczanie granic](https://github.com/lootlog/monorepo/blob/06c27dd35277f369407f41338f6f3e2b194c670d/apps/game-client/src/features/character-auras/engine/pixel.ts#L117-L133) może pracować na dostępnych już danych pikseli. W przypadku naszego pędzla Canvas 2D dodatkowe odczytanie prywatnej warstwy przez `getImageData` i przegląd kanału alfa podniosło w prototypie średni koszt generowania pary z 0,140 do 0,632 ms. To koszt takiego przeniesienia techniki do Aura Lab. Nie mierzyliśmy czasu działania całego Lootloga.
- [Pamięć sylwetek](https://github.com/lootlog/monorepo/blob/06c27dd35277f369407f41338f6f3e2b194c670d/apps/game-client/src/features/character-auras/engine/silhouette.ts#L411-L480) wykorzystuje tożsamość grafiki i klatkę źródłową. W Aura Lab współdzielimy gotowy obrys o konkretnym kolorze. Zachowujemy aktualną pozę przy każdym rysowaniu.

### Rozmiary warstw

Przy budowaniu `tools/pixel-bounds.mjs` uruchamia pędzel z kontekstem zapisującym zasięg prostokątów. Uwzględnia obroty, skalę, przesunięcia, poświaty oraz tło. Dla każdej warstwy bada 2400 chwil animacji. Do prawej i dolnej krawędzi dodaje 8 px zapasu i zaokrągla w górę do wielokrotności 4 px w granicach poprzedniego bufora. Położenie początku pozostaje stałe. Mocniejsze przycięcie z przesunięciem początku zmieniało piksele przy skalowaniu i obrotach. Warianty ze zmianami obrazu zostały odrzucone.

Dodatkowy test obejmuje 2600 próbek na warstwę. Próbkowanie ma ograniczenia przy efektach z rzadkimi zdarzeniami. Dla nowego efektu z opóźnionym rozbłyskiem trzeba objąć próbą jego skrajne fazy. Wymiary generuje `npm run build`. Nie edytuj ich ręcznie. Przy zmianach w pędzlu uwzględnij nowe operacje także w pomiarze geometrii.

### Obrysy pikselowe

Obrys zależy od obrazu źródłowego, aktualnego adresu obrazu, prostokąta klatki i koloru. Arkusz z obrazka z `currentSrc` lub z `ImageBitmap` może obsłużyć wiele postaci. Zmienne płótna pozostają przypisane do pojedynczej postaci. Utrzymujemy jedną bieżącą pozę i do dwóch starszych na arkusz i kolor. Łączny budżet dodatkowych póz wynosi 256 KiB. Po wyczerpaniu zapasu silnik przerysowuje obrys do dostępnego bufora. Po zatrzymaniu postaci okresowe sprzątanie usuwa nadmiarowe pozy. Zmiana mapy czyści wszystkie obrysy.

W porównaniu 120 klatek dwóch postaci korzystających z tego samego wzoru, arkusza i trzech przesuniętych w czasie póz liczba kopiowań przy **budowie samych obrysów** spadła ze 160 do 12. Odpowiada to 40 i 3 budowom obrysu. Pamięć całego wzoru z obrysami spadła z 273 632 do 242 880 B. Oszczędność zależy od rzeczywistych materiałów klienta. Seria A/B pokazuje nowe obrysy, trafienia w pamięci oraz brak dostępnego obrysu na mapie.

## Porównanie lokalne z 0.15.0

Chromium 141 w trybie programowym. Punktem odniesienia jest [wydanie 0.15.0](https://github.com/Doiua97/testaura/commit/b49a27fb2250d8ca87763b11e2e2b447cce17d2f). Poniższe wyniki pochodzą z porównań podczas prac nad wydaniem. Czasy są orientacyjne. Pamięć jest szacunkiem dla aktywnych obrazów i płócien RGBA, bez sterty JS, pamięci sterownika i testowego płótna docelowego.

| Pomiar | 0.15.0 | 0.16.0 |
|---|---:|---:|
| 20 podstawowych par pikselowych | 4,933 MiB | 4,051 MiB |
| Średnia nowa para pikselowa z rysowaniem, mediana 5 przebiegów | 0,416 ms | 0,403 ms |
| Średni czas generowania tej pary | 0,131 ms | 0,130 ms |
| Liczba bajtów modułu pikselowego | 27 112 | 28 626 |
| Liczba bajtów laboratorium i diagnostyki | 76 897 | 80 003 |
| Liczba bajtów modułu HD | 19 688 | 19 688 |

Pomiary czasu w kolejnych seriach częściowo się pokrywały. Stały zysk z wymiarów warstw to **17,9%** dla 20 podstawowych par. Pliki graficzne HD pozostały identyczne.

### Jedna i dwie postacie

Test `tests/encounters.py` z 8 przebiegami w zmiennej kolejności, 24 klatkami rozgrzewki i 144 mierzonymi na przebieg. Wymusza zakończenie rysowania odczytem jednego piksela na odizolowanym płótnie. Porównuje ten sam adapter z dwiema wersjami modułów rysujących. Tabela zawiera mediany czasów średnich.

| Scena z ramkami | Czas 0.15.0 | Czas 0.16.0 | Bajty 0.15.0 | Bajty 0.16.0 |
|---|---:|---:|---:|---:|
| Własna HD | 0,199 ms | 0,200 ms | 383 068 | 383 068 |
| Własna pikselowa | 0,456 ms | 0,459 ms | 266 144 | 242 880 |
| HD i pikselowa | 0,657 ms | 0,666 ms | 649 212 | 625 948 |
| Dwie różne pikselowe | 0,812 ms | 0,827 ms | 532 288 | 470 784 |

W tej serii zaobserwowaliśmy wzrost średniego czasu o 0,001–0,015 ms na klatkę. Wynik nie potwierdza przyspieszenia całej sceny. Przy dwóch różnych wzorach pikselowych pamięć zmalała o 11,6%.

### Większe sceny

`tests/crowd.py` z `PLAY=1`, 6 przebiegów po 180 klatek, symulowane postacie, sortowanie, ramki i wymuszony odczyt z prywatnego płótna. Zestaw obciąża też programową rasteryzację. W pierwszej serii po 3 przebiegi znaki różnic w obu scenach 200 postaci były odwrotne.

| Scena | Średnia / P95 w 0.15.0 | Średnia / P95 w 0.16.0 |
|---|---:|---:|
| 17 pikselowych | 2,21 / 3,60 ms | 2,24 / 3,50 ms |
| 200 mieszanych | 10,08 / 13,30 ms | 10,39 / 14,30 ms |
| 200 o różnym wzroście | 13,88 / 17,80 ms | 13,47 / 17,40 ms |

W ostatniej próbie P95 obu wersji przekracza 16,67 ms na tym stanowisku. To dobry przypadek do śledzenia na słabszych urządzeniach. Czasy z wymuszonym odczytem i czasy JS w raporcie klienta mają różny zakres.

## Kontrola obrazu i pamięci

Porównanie z 0.15.0 w tym samym Chromium obejmowało 8880 pojedynczych warstw, 720 prób teł HD, 888 złożeń w różnych skalach i przekształceniach, 740 ramek i 120 klatek spaceru dwóch postaci. Oddzielny test 480 klatek każdego z 20 wzorów pikselowych porównał 9600 złożonych obrazów. Wszystkie próbki miały zgodne piksele. W teście 90 s z 15 symulowanymi postaciami po każdym z trzech cykli pozostało 0,37 MiB dla używanej w teście własnej aury z ramką.

## Diagnostyka w dodatku

Wybierz **Diagnostyka → Silnik → Spotkania i tłum** lub **Pełny test silnika**. Po 15 dotychczasowych scenach dochodzą cztery osobne sceny marszu. Każda ma trzy przebiegi z 24 klatkami rozgrzewki i 48 mierzonymi. Kolumna wejścia pokazuje medianę pierwszego rysowania po załadowaniu grafik. Podczas spotkania własna aura jest już na scenie. Obrysy korzystają z lokalnego arkusza z trzema pozami. Wyniki dla awaryjnego źródła Canvas i ImageBitmap są porównywane oddzielnie. Pierwszy pomiar tworzy lokalny punkt odniesienia dla spotkań. Starsze wyniki 15 scen pozostają porównywalne.

Test w grze mierzy zgłaszanie rysowania i pracę JS, pomija transfer, pierwsze dekodowanie zasobów, obciążenie GPU i pozostałe elementy gry. Pełny wpływ na płynność ocenia się dodatkowo w serii A/B na rzeczywistej mapie w ruchu.
