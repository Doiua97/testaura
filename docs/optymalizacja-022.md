# Aura Lab 0.22.0

## Pamięć obrysów

Obie rodziny aur współdzielą budżet dodatkowych póz. Podstawowy obrys jest dostępny niezależnie od limitu. Niezmienny arkusz i kolor mogą współdzielić do trzech wycinków. Dla źródła zmieniającego zawartość w miejscu zostaje bieżąca klatka danej postaci. Silnik rozpoznaje powrót do brakującego wycinka po współrzędnych w trzech ostatnich zmianach przy chybieniu. Dopiero wtedy dana grupa może przekroczyć wspólny próg 512 KiB. Zapas zajmuje faktyczny rozmiar dodatkowych płócien RGBA, maksymalnie 3 MiB dla obu rodzin razem.

W teście lokalnym odtworzono sekwencje ruchu z symulacji A/B przy 1280 × 720, z dwiema seriami po 8 klatek rozgrzewki i 60 mierzonych. Tabela pokazuje liczbę ponownych generowań na 24 000 rysowań obrysu przy zmianie górnego limitu. Wariant 512 KiB odpowiada stałemu budżetowi z 0.21.0.

| Arkusze dla 200 postaci | 512 KiB | 1 MiB | 1,5 MiB | 3 MiB |
|---|---:|---:|---:|---:|
| 1 | 0 | 0 | 0 | 0 |
| 8 | 9200 | 2258 | 102 | 102 |
| 200 | 4000 | 2861 | 2810 | 730 |

Przy ośmiu arkuszach dodatkowe pozy zajęły 1,49 MiB, a przy dwustu 2,86 MiB. Rozkład postaci między arkuszami, kolorami i fazami chodu ma znaczenie. Kilka osób może wymuszać zmianę pozy tego samego arkusza wielokrotnie w jednej klatce. Osobne arkusze w tym teście zmieniały pozę co sześć klatek. Liczba przebudów nie przekłada się wprost na FPS.

Po pełnym okresie postoju zostaje jedna poza. Rzadko używana trzecia poza jest usuwana po dwóch kontrolach bez ponownego użycia. Test w `tests/upgrade.test.mjs` sprawdza górny limit, brak rozszerzeń dla strumienia różnych wycinków i zwolnienie całego zapasu po dwóch kontrolach z nieruchomymi postaciami. Reset zwalnia wszystkie pozycje. Pomiary powierzchni nie obejmują całej sterty i kopii po stronie sterownika.

## Wspólne obliczenia

- Dla efektu oglądanego z kilku stron użyj `motion(liczbaElementów, funkcja)`. Przekaż stałą funkcję modułu wypełniającą tablicę na podstawie czasu. Kierunek, odsunięcie od postaci i skalę zastosuj później. Odczytanej tablicy nie modyfikuj i nie przechowuj jej między wywołaniami. Przykłady to krzywizny ogonów i przeguby skrzydeł. Tablice współdzielą budżet 8 KiB z buforami roboczymi.
- Atmosfera dostarcza definicję oraz funkcje torów. Stałe parametry cząstek oblicz raz, a zmienne wyznaczaj według zegara silnika. Zachowaj kolejność nakładania i używaj wspólnego atlasu. Na ekranie działa jedna atmosfera z pierwszeństwem własnej postaci.
- Raster rozpoznaje odcinki mieszczące się w całości w buforze i sprawdza ich granice raz. Dla odcinków przy krawędzi nadal sprawdza każdy punkt. Kolor nieprzezroczystej linii jest ponownie wykorzystywany jako słowo 32-bitowe. Warianty badane lokalnie obejmowały też pojedyncze piksele, wypełnienia i pamięć kolorów. Wyniki czasowe zależały od wzoru i obciążenia. Warunkiem była zgodność pikseli z wersją 0.21.0.
- Gdy dostępny jest czas bezczynności, atlas może powstać wcześniej w osobnym kroku. Przewidywanie dotyczy znanych przypisań i postaci zmniejszających odległość od granicy rysowania w pasie 96 px. Samo zbliżanie się poza ekranem nie pobiera modułu. Przy nagłym pojawieniu się grupy część pracy może nadal przypaść na pierwszą klatkę. Porównuj łącznie czas przygotowania, jego najdroższy krok i wejście na mapę.

## Pełne klatki WebGL 2

Diagnostyka uruchamia dwie niezależne instancje renderera na prywatnych płótnach. Po czterech klatkach rozgrzewki zamienia kolejność wariantów co klatkę i sprawdza 12 par obrazów 384 × 256 na próbę. Każda próba zawiera obie warstwy efektu, a sześć konturowych także atmosferę. Nie ma postaci, obrysu jej stroju ani mapy gry.

W pierwszej próbie zgodne prostokąty trafiają do rysowania instancjonowanego, a pozostałe operacje wykonuje Canvas 2D. Druga próba przesyła warstwy jako tekstury, składa je i kopiuje wynik do Canvas 2D. Czas JS obejmuje przygotowanie warstw i powrót obrazu. Odczyt i porównanie wszystkich pikseli RGBA odbywają się poza tym czasem. Osobny licznik GPU w symulacji mierzy wyłącznie swój test WebGL 2.

Lokalny Chromium z programowym WebGL 2 wykazał różnice w 24 z 24 klatek przy grupowaniu prostokątów. Przy składaniu tekstur różniły się 3 z 12 klatek Dziewięciu ogonów oraz 6 z 12 klatek Szeptu głębin. Sześć efektów z atmosferą dało 72 zgodne pary na 72. Brak stałej przewagi czasowej i różnice obrazu wykluczyły automatyczne przełączanie renderera w grze. Wynik sprzętowy można sprawdzić w **Diagnostyka → Silnik → Start, obroty i WebGL 2**. Brak WebGL 2 pomija tę część testu.
