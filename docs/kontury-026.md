# Aura Lab 0.26.0 — koszt wejścia i ruchu w tłumie

## Wybór atlasu

W próbie 200 klasycznych obrysów z trzema pozami było 600 małych płócien. Strony po 32 pola zmniejszyły tę liczbę do 19. Każde pole ma 34 × 50 px, czyli klatkę 32 × 48 i po jednym pikselu z każdej strony. Strona ma 136 × 400 px. Silnik przydziela kolejną dopiero po zapełnieniu poprzednich, odzyskuje miejsca po usunięciu pozy i zwalnia puste strony. Gdy w całym atlasie zostaje mniej niż osiem zajętych pól, przy sprzątaniu przenosi je na małe płótna.

Próba lokalna w Chromium z wyłączoną akceleracją GPU. Mediana z trzech serii w rytmie requestAnimationFrame. W każdej serii ten sam ruch i 200 niezależnych arkuszy na płótnie 1280 × 720, dwa przebiegi w przeciwnych kolejnościach. Pierwsze dwie kolumny czasowe dotyczą wyłącznie przygotowania obrysów. Dwie następne obejmują też ich rysowanie oraz postacie po rozgrzewce, łącznie 60 klatek na wariant w serii.

| Pola na stronie | Płótna obrysów | Wejście, ms | Kolejne 17, śr. ms | JS śr., ms | JS P95, ms | Bufory, MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Osobne | 600 | 10,80 | 1,676 | 1,302 | 2,2 | 3,89 |
| 16 | 38 | 4,40 | 0,591 | 1,087 | 1,6 | 3,94 |
| **32** | **19** | **3,95** | **0,500** | **0,960** | **1,4** | **3,94** |
| 64 | 10 | 3,95 | 0,544 | 1,020 | 1,6 | 4,15 |
| 128 | 5 | 3,85 | 0,506 | 1,035 | 1,7 | 4,15 |

Przy 32 polach zostało 8 pustych miejsc, czyli 54 400 B. Wybraliśmy ten rozmiar ze względu na koszt po rozgrzewce i mały zapas. 128 pól dało o 0,10 ms krótsze wejście przy wyższym zużyciu pamięci. Liczymy powierzchnie RGBA łącznie z pustymi polami. Sterta JS i kopie sterownika pozostają poza tym szacunkiem.

## Jak powstaje obrys

- Od 16 widocznych klasycznych aur nowe wpisy rozpoznanych, stabilnych arkuszy 32 × 48 mogą trafić do atlasu. Gotowe wpisy zachowują dotychczasowe miejsce. Sam obrys, inne rozmiary i niestabilne źródła zachowują oddzielną obsługę. Liczba wyświetlanych postaci pozostaje bez ograniczeń.
- Pierwszy kolor pozy powstaje z czterech przesunięć. Kolejne kolory tej samej klatki z tego samego arkusza kopiują już złożoną przezroczystość. Operacja source-in ma klip ograniczony do jednego pola. Przezroczyste krawędzie zostają zachowane. Przy skali 1:1 klip zapobiega również różnicom zaokrągleń przy rysowaniu wycinka.
- W mieszanej grupie 200 postaci z ośmioma arkuszami silnik wykorzystał istniejący kształt przy 216 z 240 zapisów klasycznych obrysów. Dla 200 niezależnych źródeł było 0 powtórzeń. Nie porównujemy całych grafik przy każdej zmianie stroju.
- Dla zbliżającej się postaci z już dostępnym modułem silnik może przygotować pozę do 96 px przed granicą widoczności efektu. Kolejka mieści 256 przewidywań. Podczas jednej przerwy silnik zaczyna najwyżej cztery pozy, dopóki pozostały co najmniej 2 ms i od rozpoczęcia pracy minęło mniej niż 1,2 ms. Pojedyncza operacja może przekroczyć ten czas. Przy nagłym wejściu lub zmianie kroku obowiązuje bieżący wycinek klienta.
- W tłumie zapisujemy nowe pola przed rysowaniem postaci, aby ograniczyć przeplatanie odczytów i zapisów na tym samym płótnie. Przy projektowaniu sprawdziliśmy [wskazówki MDN](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas), [obsługę kopii przy zapisie w Chromium](https://chromium.googlesource.com/chromium/src/%2B/fba1706eb1819925eaf9791a13b5cd04fa6a2134/third_party/blink/renderer/platform/graphics/canvas_resource_provider.cc) oraz [pakowanie prostokątów w shelf-pack](https://github.com/mapbox/shelf-pack). Stały rozmiar pól pozwala użyć prostej listy wolnych indeksów bez nowej zależności.

## Podłoże i atmosfera

Podłoże, ozdoby i atmosfera korzystają ze wspólnej sekwencji 931 liczb. Stałe środki pierścieni, kierunki odgałęzień kryształu i gradienty powstają na żądanie. Raster przechowuje do czterech tablic po 1 KiB dla powtarzanych mieszań kolorów. Trafienie wymaga zgodności całego wejściowego piksela, koloru i krycia. Dla nowego efektu warto wyznaczyć stałe osie raz, a na klatkę przeliczać długości i animowane współczynniki. Zachowujemy kolejność nakładania i sposób zaokrąglania na granicy pół piksela.

Izolowana próba obliczeń tylnej warstwy na płótnie 1 × 1, mediana pięciu serii po 72 wywołania. Spojrzenie Otchłani zmieniło się z 2,072 na 1,694 ms, Korona szronu z 0,946 na 0,778 ms. Dla Jedwabnych snów wynik wzrósł z 0,744 do 0,806 ms, dla Księcia nocy z 0,167 do 0,171 ms. To próba kodu generującego geometrię. Nie określa czasu prezentacji atmosfery na ekranie.

## Kontrola obrazu i czasu klatek

- `tests/atlas.py` sprawdza 12 póz, 20 palet i powiększenia 80%, 100%, 130% na stroju z półprzezroczystymi pikselami. Wszystkie 720 porównań zgodne.
- `BASELINE=../v25 python tests/atlas_compare.py` porównuje z 0.25.0 cztery sceny po 36 klatek, każda z 200 postaciami i atmosferą. W 144 pełnych klatkach nie zmienił się żaden piksel. Po zamknięciu sceny liczba zajętych pól spadła do zera.
- `tests/atmosphere.py` porównał po 480 warstw i 247 klatek atmosfery dla każdego z sześciu motywów. Wszystkie zgodne z 0.25.0.
- W grze wybierz **Diagnostyka → Silnik → Symulacja A/B i GPU**. Próba atlasów działa automatycznie, również w pełnej serii. Cztery dodatkowe klatki kontrolne na wariant są odczytywane po pomiarze. Różnice RGBA powinny wynosić zero. Jeżeli przeglądarka nie obsługuje potrzebnych arkuszy ImageBitmap, raport podaje przyczynę.
- Porównuj wyniki na tej samej maszynie przy podobnym obciążeniu. P95 i maksimum odstępów obejmują też pracę gry i przeglądarki. Różnica pomiędzy odstępem a czasem JS nie wyznacza czasu GPU. Próba WebGL 2 mierzy tylko własne polecenia, o ile działa rozszerzenie zegara.

## Pełna scena z 200 postaciami

Druga próba obejmowała 200 niezależnych arkuszy, mieszane aury, jedną atmosferę i ruch w 1280 × 720. W każdym wariancie porównaliśmy 0.25.0 i 0.26.0 czterokrotnie, zmieniając kolejność wersji. Po 8 klatkach rozgrzewki mierzyliśmy 60 klatek bez czekania na odświeżanie ekranu. Poniżej mediany czterech wyników JS. Chromium pracował bez GPU. Czasy zawierają koszt renderowania programowego i nie są prognozą FPS w grze.

| Ruch | Pierwsza klatka 0.25 → 0.26 | Średnia po rozgrzewce 0.25 → 0.26 | P95 po rozgrzewce 0.25 → 0.26 |
| --- | ---: | ---: | ---: |
| Wspólny krok | 179,15 → 143,35 ms | 58,49 → 47,04 ms | 174,20 → 153,30 ms |
| Różne fazy | 104,20 → 101,60 ms | 47,81 → 47,73 ms | 149,05 → 146,05 ms |

Przy różnych fazach średni czas praktycznie się nie zmienił. Rozrzut jest duży. W jednym z czterech przebiegów 0.26.0 przy różnych fazach P95 osiągnął 301,1 ms. Przy ocenie na sprzęcie gracza warto sprawdzić również najdłuższe odstępy. Nie ma gwarancji usunięcia wszystkich zacięć.
