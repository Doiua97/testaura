# Aura Lab 0.15.0 — pomiar na komputerze gracza

**✦ Aury → Diagnostyka → Silnik → Pełny test silnika** uruchamia kolejno profil wszystkich wzorów, 15 scen tłumu i 90 s testu pamięci. Przy 57 FPS zajmuje to około 4 minut plus ładowanie. Po zakończeniu wybierz raz **Kopiuj raport**. Jeśli interesuje Cię sam tłum, wybierz **Tłum · 50 / 100 / 200**. Wystarczy około minuty na aktywnej karcie. Nie trzeba ustawiać symulacji ani szukać zatłoczonej mapy.

## Jak odczytać raport tłumu

Każdy wiersz odpowiada jednej liczbie postaci łącznie z własną. Dla 50, 100 i 200 postaci zawsze wykonywanych jest pięć prób w tej samej kolejności.

| Próba | Wzory | Wysokość |
|---|---:|---|
| Wspólna HD | 1 × Nocny Władca | 48 px |
| HD | 17 | 48 px |
| Pikselowe | 20 | 48 px |
| Mieszane | 37 | 48 px |
| Różny wzrost | 37, ten sam przydział co w mieszanej | 40, 48 i 56 px, własna 48 px |

Protokół 1 używa ustalonego zestawu identyfikatorów. Dodanie wzoru do katalogu obejmie go profilem bez zmiany wcześniejszej sceny tłumu. Zmiany w liczebności, przydziale, zegarze, ruchu, warstwach albo metodzie próbkowania wymagają nowego numeru protokołu, żeby program nie porównywał różnych zadań.

- Niewidoczny Canvas 1080 × 850 px jest osobny od płótna gry. Postacie testowe istnieją tylko wewnątrz próby. Program korzysta z tego samego kodu widoczności, odległości, wyboru reprezentanta grupy, harmonogramu oraz rysowania obu warstw co zwykły podgląd. Nie tworzy obiektów na mapie klienta.
- W każdym przebiegu postacie poruszają się po tych samych torach. Zegar animacji wykonuje 60 kroków na sekundę czasu symulacji. Rzeczywisty czas JS mierzy odrębny zegar przeglądarki. HD ma skalę 70%, pikselowe 100%, powiększenie mapy 100%. Tempo grup jest zrównoważone, a własna postać zachowuje priorytet. Zasady te obowiązują tylko w teście tłumu.
- Na każde wywołanie renderera gry przypada jeden krok testu. Trzy przebiegi każdej sceny zaczynają z czystymi buforami i przygotowanymi zasobami. Pierwsze 24 klatki rozgrzewają silnik, a następne 48 wchodzą do statystyk. To 144 mierzone klatki w scenie i 2160 w całości. Program sprawdza liczbę postaci, wzorów i warstw w każdym kroku. Błąd pobierania lub niepełne rysowanie przerywa serię i chroni poprzedni zapis.
- Czas obejmuje przygotowanie sceny i wywołania rysujące warstwy aur. Poza pomiarem pozostają ruch sztucznych postaci, czyszczenie celu, rysowanie postaci, obrysy sylwetek, ramki, pobieranie plików i odczyt liczników. Przeglądarka może wykonać część pracy później. Wynik nie określa FPS całej gry ani czasu GPU. Pozostałe aplikacje i gra mogą wpłynąć na czas JS. Wpływ na płynność mapy bada oddzielny **Test A/B**.
- Średnia i P95 są medianami z trzech przebiegów. Zakres w nawiasie to najmniejsza i największa średnia. Maksimum i liczba przekroczeń 16,67 ms obejmują 144 klatki. Pojedynczy skok warto zestawić z P95 i rozrzutem. Przekroczenia nie są liczbą zgubionych klatek gry.
- Kolumna warstw pokazuje liczbę nowo wygenerowanych, łączną liczbę narysowanych i P95 liczby nowych na klatkę. Przy 200 postaciach zawsze powstaje 57 600 wywołań rysowania. Jeśli zmieniła się liczba generowań, raport zaznaczy inny nakład pracy.
- Szczyt pamięci to największa suma aktywnych tekstur i zachowanych buforów podczas pomiaru. Nie dodawaj ponownie poświat. Dane geometrii są liczone osobno. Szczyty tych kategorii mogą wypadać w różnych klatkach. Szacunek nie uwzględnia pozostałej sterty JS, zasobów zapasowych, przejściowych kopii przeglądarki, GPU ani celu testu o rozmiarze około 3,50 MiB RGBA. Cel jest zwalniany po zakończeniu i przy przerwaniu.

## Porównania między wydaniami

Dodatek zapisuje lokalnie w Tampermonkey ostatni kompletny profil oraz oddzielnie ostatni kompletny wynik tłumu. Raport pozostaje na komputerze do czasu skopiowania przez użytkownika. Zapis nie zawiera danych postaci. Uruchomienie jednej części nie kasuje porównania drugiej. W pełnym teście zakończone części zapisują się niezależnie.

Profil zachowuje metodę 0.14.0, w tym trzy próbki na wywołanie mapy, trzy przebiegi po 120 chwil i oddzielne zliczenie operacji poza pomiarem czasu. Starszy zapis pozwala porównać średnie, bufory i liczbę wywołań `fillRect`. Od 0.15.0 zostają też zakresy i P95 generowania. Pierwsza seria tłumu tworzy osobny punkt odniesienia.

Oznaczenie „sprawdź spowolnienie” to sygnał do powtórzenia testu. Wymaga jednocześnie wzrostu o co najmniej 10%, wzrostu o co najmniej 0,020 ms dla wzoru lub 0,15 ms dla sceny oraz wszystkich trzech nowych średnich powyżej poprzedniego maksimum średnich. Są to progi pomocnicze diagnostyki. Nie zmieniają animacji. Sprawdź również różnicę P95, szczyty pamięci i liczbę nowych warstw.

## Zmiany wspólne dla wzorów

- Pikselowe poświaty używają klucza z dokładnym promieniem i kolorem. Tolerancja błędu liczbowego decyduje tylko o przyjęciu do pamięci podręcznej. Dla promieni płynnie zmieniających się pozostaje jedno dodatkowe miejsce na warstwę. Silnik nie zaokrągla rysowanej wielkości.
- Nieprzezroczyste łamane na siatce pikseli mogą łączyć zgodne odcinki sąsiednich segmentów. Przezroczystość, transformacje i ułamkowa szerokość zachowują osobne przejścia. Rysowanie pomija skalowanie jednostkowe i obrót o zero. Na mapie można złożyć przesunięcie i skalowanie w jedną operację.
- Ruchomy łuk korzysta z obrotu wektora jednostkowego. Silnik wylicza punkt bezpośrednio co 32 kroki i przy granicy zaokrąglenia do piksela. Dla małych lub nietypowych łuków pozostaje bezpośrednie obliczenie. Ślady komet ponownie wykorzystują wspólny początek krzywej.
- W sześciu wzorach HD typu `pieces` dwie nieruchome poświaty są pierwszymi elementami tylnej warstwy. Przy natywnym rozmiarze 77 px można złożyć je raz w tej samej siatce próbkowania. Wspólny bufor 96 × 94 px zastępuje dwa bufory 96 × 96 px. Oszczędność to 37 632 B na pulę. Różne rozmiary przełączają pulę na pierwotne dwa źródła i zwalniają wariant złożony. Przy kilku takich aurach na mapie oszczędność nie mnoży się przez liczbę postaci.

Przy dodawaniu wzorów korzystaj z narzędzi pędzla i wspólnych krzywych. Zachowuj stałe punkty poza pętlą. Nie zapisuj wszystkich promieni zmiennych i nie łącz półprzezroczystych warstw w sposób zmieniający kolejność mieszania. Przy zmianie sposobu próbkowania porównuj osobno obie warstwy, ich złożenie oraz różne powiększenia i wysokości.

## Praca poza diagnostyką

Adapter mapy czyta zegar na początku klatki. Odstępy między klatkami są potrzebne do pomiaru płynności i do sterowania tempem pozostałych postaci. Szczegółowe zegary i liczniki warstw działają przy otwartej diagnostyce i w testach. Zliczanie operacji pędzla i Canvas dotyczy tylko odrębnej fazy profilu.

Przy własnej aurze bez innych graczy wystarcza początkowy odczyt. W tłumie co piąta klatka mierzy pełny koszt JS. Liczba 5 jest względnie pierwsza z każdym okresem animacji 2, 3, 4, 6 i 8. Zmniejsza to ryzyko regularnego pomijania klatek odświeżenia. Średnia JS ma w mianowniku tylko zmierzone klatki. Pojedynczy skok JS może umknąć próbce, ale przerwa między klatkami nadal trafi do pomiaru FPS i P95.

Próba adaptera z atrapą renderera, bez ramek, 5 klatek

| Postacie | Pełny pomiar zegara | Zwykła gra | Rysowania w obu wariantach |
|---:|---:|---:|---:|
| 1 | 30 | 5 | 10 |
| 200 | 4010 | 806 | 2000 |

Liczba odczytów dotyczy samego adaptera. Zmiana liczby wywołań nie określa procentowej zmiany czasu klatki.

Jeżeli jedyny wzór należy do bohatera, także gdy nosi go wiele osób, harmonogram od razu ustawia jego czas i priorytet. Inne grupy zachowują poprzednie reguły. Pierwsze użycie bufora w danej klatce zapisuje referencję w grupie. Kolejne zgodne warstwy korzystają z niej do końca klatki. HD sprawdza jeszcze rozmiar i przesunięcie. Przy kolejnym przebiegu referencja jest zerowana.

## Dlaczego nie zapisujemy całych animacji

Jedna para warstw pikselowych zajmuje (214 × 164 + 192 × 154) × 4 = 258 656 B przy założeniu RGBA8. Dwadzieścia par to 4,933 MiB bez masek i obrysów. Atlas 1024 × 1024 ma 4 MiB i nie pomieści tego zestawu nawet przy idealnym ułożeniu. Jeden wzór potrzebuje teraz około 0,247 MiB. Wspólny, często nadpisywany atlas wymagałby również sprawdzenia kosztu utrzymywania poprzedniej zawartości podczas odczytu.

W próbce 120 chwil ręcznie zapętlony pasek o długości 12, 16 ani 24 klatek nie odtwarza żadnego z 20 wzorów piksel w piksel. Test porównuje skróty RGBA dla wszystkich dostępnych par chwil oddalonych o dany okres. Cztery stosowane kolejno skale są zgodne przy każdym przesunięciu. Zachowanie 24 par w obecnych rozmiarach dla 20 wzorów wymagałoby już około 118,4 MiB. Przód i tył zajmują dwa różne miejsca w kolejce rysowania, po obu stronach postaci.

Wariant HD pobiera WebP 77 × 77 lub 83 × 83 px. Po `img.decode()` silnik przygotowuje elementy do ponownego użycia. Rozmiar końcowy wynika z transformacji mapy i wzrostu. Ponowne zastosowanie skali ekranu mogłoby podwoić przeskalowanie. Wariant 1 do 1 korzysta z całkowitych współrzędnych płótna.

## Weryfikacja w Chromium 141

Wyniki poniżej pochodzą z jednego środowiska testowego, z lokalnym odpowiednikiem API mapy. Odniesienie to [0.14.0](https://github.com/Doiua97/testaura/tree/00d54f6da72579791108156c59bd05d120664c3a). Ten sam komputer i identyczny scenariusz pomagają porównać wersje. Różnice rzędu kilku procent mogą zniknąć lub zmienić znak po powtórzeniu.

### Koszt obliczeń i rysowania

Średnia liczba operacji na komplet nowych par warstw dla 20 wzorów pikselowych po rozgrzewce, przez 120 chwil. Zliczanie operacji odbywało się oddzielnie od pomiaru czasu.

| Operacje | 0.14.0 | 0.15.0 |
|---|---:|---:|
| sinus i cosinus | 15 057 | 6 149 |
| skalowanie | 274 | 37 |
| tworzenie gradientu kołowego | 20 | 1 |
| wypełnienie prostokąta | 16 488 | 16 195 |
| wklejenie warstw | 40 | 40 |

Porównaliśmy trzy warianty na tych samych wzorach i chwilach. Mediana średnich z sześciu przebiegów, dwa razy po 120 chwil na wzór. Kolejność wariantów zmieniała się w każdym przebiegu.

| Wariant | Generowanie pary w ms | Z rysowaniem w ms |
|---|---:|---:|
| Obrót wektora, łączenie nieprzezroczystych odcinków | 0,1230 | 0,3939 |
| Dodatkowe łączenie półprzezroczystych linii o szerokości 1 px | 0,1224 | 0,3939 |
| Jak wyżej i wyliczanie kolejnego punktu łuku z dwóch poprzednich | 0,1223 | 0,3963 |

Wybraliśmy pierwszy wariant. Dwa kolejne komplikowały kod bez powtarzalnej korzyści dla całej pary. Dla „Dziewięciu ogonów” czas z rysowaniem wzrósł z 0,794 do 0,827 i 0,824 ms. Zmiany dotyczą wspólnych operacji. Żaden wzór nie dostaje osobnej ścieżki.

### Porównanie mapy z ramkami

Skrypt `tests/crowd.py` mierzy także sortowanie, postacie zastępcze, ramki i odczyt jednego piksela na końcu. Ten pomiar wykorzystuje programowy Canvas i 4 serie po 120 klatek w każdej wersji. Różni się zakresem od nowego testu dostępnego w grze. Pierwsze sześć scen działa w widoku diagnostyki z podstawionym zegarem. Tryb `PLAY=1` wychodzi z diagnostyki i uwzględnia koszt wywołań rzeczywistego zegara, zachowując te same znaczniki animacji.

| Scena | Średnia 0.14.0 w ms | Średnia 0.15.0 w ms | P95 0.14.0 w ms | P95 0.15.0 w ms |
|---|---:|---:|---:|---:|
| 17 HD | 1,40 | 1,38 | 1,90 | 1,90 |
| 17 pikselowych | 2,21 | 2,07 | 3,60 | 3,30 |
| 100 mieszanych | 6,54 | 6,43 | 9,20 | 9,40 |
| 200 mieszanych | 11,75 | 10,70 | 16,90 | 15,30 |
| 200 o różnym wzroście | 14,06 | 13,77 | 16,50 | 17,00 |
| 200 z jedną HD | 4,30 | 4,68 | 6,60 | 7,50 |
| 200 z jedną HD, poza diagnostyką | 4,03 | 3,55 | 6,40 | 5,40 |
| 200 mieszanych, poza diagnostyką | 10,48 | 9,83 | 14,50 | 13,70 |

W próbie z jedną HD przy otwartej diagnostyce wzrosła średnia i P95. Także P95 przy różnym wzroście przekroczyło 16,67 ms. Nie ma podstaw, aby obiecać 60 FPS w każdej scenie. Test w grze na danym urządzeniu jest potrzebny do oceny tego ryzyka.

### Profil izolowany

Siedem przebiegów po 120 chwil na wzór z `tests/profile.py`, naprzemienna kolejność wersji i wzorów. Tabela pokazuje mediany z siedmiu średnich, w ms na parę przód i tył. Każdy wzór ma równą wagę. Koszt generowania jest częścią czasu z rysowaniem.

| Wzory | Generowanie 0.14.0 | Generowanie 0.15.0 | Z rysowaniem 0.14.0 | Z rysowaniem 0.15.0 |
|---|---:|---:|---:|---:|
| 20 pikselowych | 0,1368 | 0,1320 | 0,4094 | 0,4112 |
| 17 HD | 0,0853 | 0,0848 | 0,2534 | 0,2470 |
| Wszystkie | 0,1125 | 0,1102 | 0,3351 | 0,3337 |

W poprzedniej serii rozwojowej z tym samym algorytmem łuków, przed skróceniem ścieżki grup i zmianami pomiaru, samo generowanie pikselowych spadło o 12,7%. Powtórzenie na wersji końcowej dało 3,5% i praktycznie taki sam czas z rysowaniem. Wyniki nie uzasadniają przyjmowania stałego procentowego przyspieszenia.

<details>
<summary>Wyniki 37 wzorów według czasu rysowania w 0.15.0</summary>

| Wzór | Z rysowaniem 0.14.0 | Z rysowaniem 0.15.0 | Generowanie 0.14.0 | Generowanie 0.15.0 |
|---|---:|---:|---:|---:|
| Lustrzany rozłam | 1,3333 | 1,2917 | 0,2092 | 0,2142 |
| Dziewięć ogonów | 0,8083 | 0,7950 | 0,3350 | 0,3225 |
| Szept głębin | 0,6042 | 0,6033 | 0,2317 | 0,2442 |
| Widmowa flota | 0,5708 | 0,5533 | 0,1500 | 0,1533 |
| Skarabeusz słońca | 0,5275 | 0,4983 | 0,2233 | 0,1950 |
| Ćma księżycowa | 0,4375 | 0,4167 | 0,1483 | 0,1367 |
| Osiem pieczęci | 0,4050 | 0,4033 | 0,0942 | 0,0933 |
| Różany urok | 0,3850 | 0,3800 | 0,1467 | 0,1600 |
| Horyzont zdarzeń | 0,3892 | 0,3800 | 0,1792 | 0,1575 |
| Kartograf nieba | 0,3000 | 0,3267 | 0,1067 | 0,1208 |
| Kryształowa Pustynia | 0,3492 | 0,3183 | 0,1375 | 0,1350 |
| Kuźnia olbrzymów | 0,3275 | 0,3125 | 0,1283 | 0,1100 |
| Szept Otchłani | 0,3042 | 0,2875 | 0,1042 | 0,0967 |
| Jeleń Gromu | 0,3150 | 0,2817 | 0,1217 | 0,1042 |
| Widmowy Rycerz | 0,2942 | 0,2700 | 0,0942 | 0,0975 |
| Feniks Odrodzenia | 0,2692 | 0,2683 | 0,0817 | 0,0833 |
| Brama snów | 0,2650 | 0,2675 | 0,0808 | 0,0733 |
| Chór kryształów | 0,2767 | 0,2583 | 0,1000 | 0,0867 |
| Złoty Strażnik | 0,2750 | 0,2567 | 0,0983 | 0,1033 |
| Korona Żywiołów | 0,2633 | 0,2467 | 0,0908 | 0,0950 |
| Nocny Władca | 0,2492 | 0,2450 | 0,0917 | 0,0883 |
| Smocza Pieczęć | 0,2442 | 0,2400 | 0,0767 | 0,0758 |
| Pradawny Gaj | 0,2400 | 0,2383 | 0,0950 | 0,0900 |
| Widmowy Jeździec | 0,2200 | 0,2358 | 0,0667 | 0,0758 |
| Taniec karpi | 0,2483 | 0,2325 | 0,0900 | 0,0817 |
| Astralna Korona | 0,2175 | 0,2233 | 0,0700 | 0,0650 |
| Relikwiarz Otchłani | 0,2150 | 0,2233 | 0,0650 | 0,0750 |
| Zegar Wieczności | 0,2242 | 0,2208 | 0,0750 | 0,0692 |
| Rubinowa talia | 0,1992 | 0,2158 | 0,0475 | 0,0658 |
| Żniwiarz Cieni | 0,2183 | 0,2150 | 0,0708 | 0,0717 |
| Lodowy Władca | 0,2183 | 0,2117 | 0,0767 | 0,0708 |
| Krwawy Księżyc | 0,2083 | 0,2033 | 0,0642 | 0,0675 |
| Papierowe żurawie | 0,1892 | 0,1967 | 0,0492 | 0,0592 |
| Serce Burzy | 0,2025 | 0,1925 | 0,0650 | 0,0567 |
| Grzybowy dwór | 0,1725 | 0,1850 | 0,0692 | 0,0700 |
| Deszcz komet | 0,1783 | 0,1642 | 0,0550 | 0,0517 |
| Strażnicy lampionów | 0,1450 | 0,1575 | 0,0442 | 0,0525 |

</details>

Najwięcej czasu z rysowaniem w tym środowisku wymagają „Lustrzany rozłam”, „Dziewięć ogonów” i „Szept głębin”. Dla „Lustrzanego rozłamu” szczególnie duża część kosztu przypada poza samym generowaniem. Kolejne pomiary warto rozdzielić na budowanie geometrii, wypełnienia i przekazanie gotowego obrazu.

### Zgodność i pamięć

- Porównanie z 0.14.0 obejmuje 8 880 oddzielnych warstw, 720 próbek poświat HD w natywnym rozmiarze, 888 złożeń dla różnych skal, wzrostów i transformacji, 740 ramek i 2 400 klatek pikselowych. W sprawdzonych próbkach nie znaleźliśmy różnic RGBA.
- Przy 200 symulowanych postaciach w teście wbudowanym wspólna HD wymaga 144 nowych warstw na 57 600 wywołań, a wszystkie 37 wzorów 2 832 na 57 600. Oszczędność dotyczy generowania. Każda postać nadal dostaje obie warstwy.
- Dla 37 różnych wzorów w scenie mieszanej przy 200 postaciach oszacowanie aktywnych grafik i buforów wynosi 8,87 MiB. Różny wzrost podnosi je do 9,49 MiB. Po trzech cyklach w 90-sekundowej próbie z 15 postaciami wartość po wyciszeniu wracała do 0,37 MiB dla Nocnego Władcy z ramką. Pomiary wykluczają pamięć sterownika, pozostałą stertę JS oraz płótno testowe.
- Trzy moduły po minifikacji wzrosły ze 114 617 do 123 697 B przed kompresją HTTP. Z tego 7 328 B przybyło w module laboratorium. Loader i WebP pozostają bez zmian.

### Materiały techniczne

- [MDN o wielokrotnym użyciu gotowych elementów i skalowaniu Canvas](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas)
- [Kod Chromium dotyczący odczytu i ponownego zapisu płótna](https://chromium.googlesource.com/chromium/src/+/fba1706eb1819925eaf9791a13b5cd04fa6a2134/third_party/blink/renderer/platform/graphics/canvas_resource_provider.cc)
- [Numerical Recipes, rozdział 5.5 o obliczaniu funkcji trygonometrycznych dla równych odstępów](https://iate.oac.uncor.edu/~mario/materia/nr/numrec/f5-5.pdf)
