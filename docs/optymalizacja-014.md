# Aura Lab 0.14.0 — wyniki względem 0.13.0

W pięciu lokalnych próbach czas generowania nowej pary warstw spadł o 7,4% w całym katalogu. Po doliczeniu rysowania spadek wyniósł około 3,7%. Najwięcej wywołań rysowania udało się usunąć w „Szepcie głębin”. Zysk zależy od wzoru i składu grupy. Ponowne użycie gotowej pary w obu wersjach zajmowało około 0,003 ms.

## Jak sprawdzić wynik w grze

Wybierz **✦ Aury → Diagnostyka → Silnik → Pełny test silnika**. Po zakończeniu obu etapów wystarczy raz wybrać **Kopiuj raport**. Przy 57 FPS całość trwa około 3 minut plus ładowanie zasobów. Możesz chodzić. Obecność innych graczy pomaga sprawdzić sprzątanie pamięci w drugiej części.

1. Każdy wzór przechodzi 10 klatek rozgrzewki i trzy powtórzenia tej samej sekwencji 120 chwil. Program rozkłada pomiar po trzy próbki na wywołanie renderera mapy. Raport pokazuje mediany średnich, zakres trzech średnich, medianę P95 generowania oraz maksimum z 360 próbek. Przy nakładających się zakresach małe różnice mogą wynikać z obciążenia komputera.
2. Po pomiarze czasu dodatek tworzy niezależny zestaw buforów i zlicza operacje przy starcie oraz w 12 chwilach animacji co 10 kroków. Liczniki dotyczą prywatnych powierzchni silnika. Pomijają końcowe kopiowanie na docelowy Canvas i nie zmieniają metod klienta ani prototypów przeglądarki. Liczniki pędzla obejmują bezpośrednie wywołania z definicji aury. Liczba nowych powierzchni w animacji to suma dla 12 chwil. Wysoka liczba wywołań sama w sobie nie przesądza o koszcie.
3. Pierwszy pełny profil zapisuje lokalnie punkt odniesienia. Wersja 0.13.0 go nie zapisywała. Następne przebiegi porównują wspólne identyfikatory wzorów, również po aktualizacji. Dodatnia różnica oznacza wzrost kosztu. Aktywny jest jeden zapis, bez identyfikatorów graczy. Po przerwaniu drugiego etapu ukończony profil nadal jest dostępny.
4. Przez 90 s silnik powtarza trzy cykle zmian i wyciszenia. Przy ocenie pamięci porównuj końcówki w tej samej scenie z tą samą własną aurą. Szczyt zależy od liczby aktywnych zestawów. Wynik obejmuje szacowane grafiki RGBA i bufory. Poświaty wchodzą w bufory HD, a tablice geometrii są podane oddzielnie. Pomiar pomija resztę sterty JS, tymczasowe kopie i GPU.
5. Oddzielny **Test A/B** bada właściwą mapę. W raporcie znajdziesz też średnią, P95 i maksimum liczby nowo wygenerowanych warstw na klatkę. Porównuj je przy zbliżonej liczbie różnych wzorów i tym samym tempie. Jeden odświeżony wzór może potrzebować więcej niż jednej warstwy.

## Co zmieniło się w silniku

- Obie warstwy i różne wzory korzystają ze wspólnych współrzędnych często używanych łuków. Tablice Float64 zachowują kolejność działań i precyzję obliczeń sinusa i cosinusa. Nietypowe łuki są nadal liczone bezpośrednio.
- Elipsy korzystają z zapisanych szerokości wierszy, a powtarzalne pierścienie z gotowych odcinków. Wspólny bufor roboczy przechowuje m.in. punkty krzywych i błyskawic. Dane tablic pikselowych zajmują do 96 KiB na renderer, w tym 64 KiB na łuki, 16 KiB na pierścienie i po 8 KiB na szerokości oraz dane robocze. Po wyczerpaniu miejsca obliczenia są wykonywane bez zapisywania kolejnego szablonu. Reset lub opróżnienie puli zwalnia wpisy.
- Funkcja `orbs` łączy stykające się i zakryte fragmenty kół o tym samym nieprzezroczystym kolorze. Zachowuje przerwy. Dla przezroczystości i transformacji zachowuje dotychczasowe rysowanie. „Szept głębin” korzysta z tej funkcji, a wraz z „Dziewięcioma ogonami” korzysta z tych samych narzędzi do ponownego użycia współrzędnych. Silnik nie rozpoznaje tych wzorów po ID.
- HD przechowuje stałe parametry cząstek przy warstwie. Przy zgodnym rozmiarze i układzie osi może skopiować gotową warstwę bez kolejnego skalowania. Przy innych transformacjach zachowuje dotychczasowe przeliczenia. Nieużywane poświaty zwalniają powierzchnię Canvas po 1,6 s od wykrycia bezczynności lub po 0,8 s powyżej 512 KiB w puli. Aktywne kolory są współdzielone w obrębie stylu.
- Nowe grupy wzorów dostają najmniej zajęte terminy w cyklu 24 kroków. Stabilne grupy zachowują terminy. Priorytet postaci własnej i okresy odświeżania pozostały bez zmian. W próbie 37 wzorów przy 60 Hz z kolejnymi odległościami 2, 4 i 9 kratek zakres odświeżeń wzorów na klatkę zmienił się z 3–16 na 9–10. Łącznie obie wersje wykonały 1140 odświeżeń w 120 klatkach. Przy kolejności pogrupowanej odległościami obie już osiągały 9–10.

## Pomiary lokalne

Chromium 141.0.7390.0, symulowane API gry. W teście `profile.py` obie wersje korzystały z tej samej procedury pomiarowej. Kolejność wersji i wzorów zmieniała się między przebiegami. Każdy przebieg obejmował 10 chwil rozgrzewki i 120 próbek na wzór, HD 70%, pikselowe 100%, bez postaci i ramek. Tabela pokazuje medianę z pięciu średnich, przy równej wadze każdego wzoru. To czas JS z wywołaniami Canvas bez oczekiwania na pracę GPU.

| Rodzina | Generowanie 0.13 → 0.14 w ms | Zmiana | Z rysowaniem 0.13 → 0.14 w ms | Zmiana |
|---|---:|---:|---:|---:|
| 20 pikselowych | 0,14054 → 0,13117 | −6,7% | 0,42229 → 0,40463 | −4,2% |
| 17 HD | 0,09235 → 0,08476 | −8,2% | 0,26431 → 0,25025 | −5,3% |
| 37 łącznie | 0,11932 → 0,11054 | −7,4% | 0,34838 → 0,33532 | −3,7% |

W osobnym lokalnym zliczaniu przez 120 chwil „Szept głębin” wykonał średnio 1744 zamiast 2458 wywołań `fillRect` na nową parę warstw. Suma wywołań sinusa i cosinusa w „Horyzoncie zdarzeń” spadła z około 7561 do 3857, a w „Dziewięciu ogonach” z 2850 do 1446. Zliczanie trygonometrii wykonano wyłącznie w odizolowanym środowisku testowym.

### Symulacja tłumu

W `crowd.py` każda wersja przeszła cztery serie po 120 klatek po 36 klatkach rozgrzewki. Zegar animacji pracował w 60 Hz. Chromium rysowało programowo, z odczytem kontrolnym piksela. Dane obejmują całą uproszczoną scenę. Nie można z nich wyliczyć FPS klienta Margonem.

| Scena | Średnia 0.13 → 0.14 w ms | P95 0.13 → 0.14 w ms |
|---|---:|---:|
| 17 pikselowych | 2,28 → 2,23 | 3,60 → 3,70 |
| 17 HD | 1,77 → 1,64 | 2,70 → 2,90 |
| 200 z jedną aurą | 3,89 → 3,71 | 5,80 → 5,60 |
| 100 mieszanych | 6,50 → 6,44 | 9,70 → 8,70 |
| 200 mieszanych | 9,99 → 9,84 | 14,30 → 13,20 |
| 200 o różnych wysokościach | 13,78 → 13,95 | 17,10 → 17,90 |

Powtórzyliśmy trzy przypadki z gorszym P95 w sześciu seriach po 180 klatek. Dla 17 pikselowych średnia wyniosła 2,23 → 2,21 ms, a P95 3,70 → 3,50 ms. Dla 17 HD było to 1,56 → 1,42 ms i 2,30 → 2,10 ms. Przy 200 różnych wysokościach wyniki wyniosły 14,07 → 13,60 ms oraz 17,80 → 17,20 ms. Kierunek zmiany P95 w tych trzech scenach nie był powtarzalny.

### Pamięć, rozmiar i zgodność

- Para pikselowych buforów RGBA zmalała z 264 000 do 258 656 B. Dla 20 różnych par to 5,035 → 4,933 MiB przed doliczeniem współdzielonych tablic. W symulacji 17 HD bez ramek łączny szacunek buforów i grafik zmienił się z 3,99 na 3,98 MiB. Po wyjściu pozostałych postaci obie wersje wróciły do 0,18 MiB.
- W teście z 15 symulowanymi postaciami przez rzeczywiste 90 s szczyty wyniosły 4,99, 4,38 i 4,07 MiB. Po każdym cyklu zostało 0,40 MiB z własną aurą „Nocny Władca” i ramką oraz 1,6 KiB osobno liczonych tablic. Ta próba sprawdza odzyskiwanie buforów podczas zmian sceny. Nie wyklucza wycieków poza zakresem liczników.
- Trzy moduły JS wzrosły ze 105 557 do 114 617 B przed kompresją HTTP, w tym moduł laboratorium o 5978 B. Pliki graficzne i loader są identyczne. Nowe próby diagnostyczne uruchamia się ręcznie.
- W porównaniu RGBA z 0.13.0 uzyskaliśmy 8880 zgodnych warstw, 888 zgodnych wyników na powierzchni mapy i 740 zgodnych ramek. Testy obejmują też inne wysokości, powiększenia i pozycje ułamkowe. Odrzuciliśmy wariant przesuwający początek układu współrzędnych, który dał 313 rozbieżności, oraz wolniejszy wariant rysowania krótkich linii.

### Zasady dla kolejnych wzorów

Korzystaj z funkcji pędzla dla łuków, elips i grup kół. Do chwilowych współrzędnych używaj `scratch(slot, length)` ze stałym rozmiarem i osobnym miejscem dla każdej jednocześnie używanej tablicy. Nie przechowuj tej tablicy po zakończeniu rysowania. Nie twórz Canvas dla poszczególnych cząstek ani kolejnych klatek. Unikaj generowania wielu niemal identycznych kolorów świateł. Przy zmianach geometrii sprawdzaj obie warstwy z przezroczystością i na mapie, szczególnie krawędzie po skalowaniu. Zanim dodasz skrót w silniku, zmierz powtarzalny koszt w kilku przebiegach i porównaj RGBA. Polecenia odtworzenia testów są w [README](../README.md#rozwój-i-weryfikacja).

### Wyniki pojedynczych wzorów

Mediany z pięciu pomiarów nowej pary warstw z rysowaniem oraz samego generowania. Kolejność według kosztu nowej pary w 0.14.0. Największy wzrost czasu nowej pary wystąpił w „Różanym uroku”. Zakresy pięciu średnich częściowo się pokrywały (0,362–0,417 ms i 0,364–0,460 ms). W raporcie z gry warto sprawdzić też „Koronę Żywiołów” i „Szept Otchłani”.

| Wzór | Z rysowaniem 0.13 → 0.14 w ms | Generowanie 0.13 → 0.14 w ms |
|---|---:|---:|
| Lustrzany rozłam | 1,3633 → 1,3208 | 0,2075 → 0,2067 |
| Dziewięć ogonów | 0,8450 → 0,7875 | 0,3417 → 0,3183 |
| Szept głębin | 0,7450 → 0,5908 | 0,2758 → 0,2358 |
| Widmowa flota | 0,5750 → 0,5450 | 0,1567 → 0,1492 |
| Skarabeusz słońca | 0,5175 → 0,5108 | 0,2250 → 0,2158 |
| Ćma księżycowa | 0,4175 → 0,4233 | 0,1375 → 0,1375 |
| Różany urok | 0,3817 → 0,4208 | 0,1458 → 0,1867 |
| Osiem pieczęci | 0,4208 → 0,4192 | 0,0917 → 0,0983 |
| Horyzont zdarzeń | 0,4058 → 0,3908 | 0,2167 → 0,1775 |
| Kryształowa Pustynia | 0,3508 → 0,3500 | 0,1392 → 0,1350 |
| Szept Otchłani | 0,3083 → 0,3258 | 0,1067 → 0,1142 |
| Kartograf nieba | 0,3383 → 0,3258 | 0,1358 → 0,1267 |
| Kuźnia olbrzymów | 0,3292 → 0,3158 | 0,1242 → 0,1217 |
| Jeleń Gromu | 0,3375 → 0,3150 | 0,1333 → 0,1142 |
| Widmowy Rycerz | 0,2975 → 0,2808 | 0,0958 → 0,1000 |
| Korona Żywiołów | 0,2583 → 0,2808 | 0,0900 → 0,0958 |
| Złoty Strażnik | 0,2958 → 0,2650 | 0,1058 → 0,1008 |
| Nocny Władca | 0,2567 → 0,2633 | 0,0925 → 0,0867 |
| Brama snów | 0,2717 → 0,2592 | 0,0767 → 0,0783 |
| Feniks Odrodzenia | 0,2992 → 0,2542 | 0,0933 → 0,0750 |
| Chór kryształów | 0,2442 → 0,2467 | 0,0850 → 0,0858 |
| Taniec karpi | 0,2483 → 0,2458 | 0,0833 → 0,0883 |
| Pradawny Gaj | 0,2542 → 0,2367 | 0,1000 → 0,0825 |
| Relikwiarz Otchłani | 0,2492 → 0,2367 | 0,0925 → 0,0758 |
| Smocza Pieczęć | 0,2442 → 0,2333 | 0,0883 → 0,0775 |
| Rubinowa talia | 0,2208 → 0,2217 | 0,0608 → 0,0558 |
| Astralna Korona | 0,2300 → 0,2208 | 0,0750 → 0,0683 |
| Zegar Wieczności | 0,2742 → 0,2175 | 0,0933 → 0,0708 |
| Żniwiarz Cieni | 0,2483 → 0,2133 | 0,0817 → 0,0708 |
| Widmowy Jeździec | 0,2300 → 0,2133 | 0,0717 → 0,0658 |
| Krwawy Księżyc | 0,2300 → 0,2125 | 0,0800 → 0,0667 |
| Lodowy Władca | 0,2200 → 0,2083 | 0,0833 → 0,0783 |
| Papierowe żurawie | 0,1900 → 0,1950 | 0,0492 → 0,0425 |
| Serce Burzy | 0,2150 → 0,1917 | 0,0767 → 0,0575 |
| Deszcz komet | 0,1767 → 0,1708 | 0,0592 → 0,0500 |
| Grzybowy dwór | 0,1625 → 0,1692 | 0,0675 → 0,0667 |
| Strażnicy lampionów | 0,1483 → 0,1558 | 0,0392 → 0,0467 |
