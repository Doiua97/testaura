# Aura Lab 0.19.1 — Margonem NI

Laboratorium zawiera **20 klasycznych aur pikselowych i 6 konturowych**. Działa lokalnie i pozostaje niezależne od panelu DA i Cloudflare. Identyfikatory p01–p20 i ustawienia dotychczasowych aur zostają zachowane.

## Zmiany w 0.19.1

W 0.19.0 podłoże rysowało się przed terenem, więc klient zakrywał je podczas rysowania mapy. Kolejka NI wyświetla teraz najpierw teren, potem atmosferę i podłoże, a dalej znaczniki, ozdobę i postać. Test w `tests/map_effects.py` sprawdza widoczne piksele po posortowaniu kolejki z nieprzezroczystym terenem.

Wzory 07–12 korzystają z ośmiosekundowej animacji podłoża i trzech planów atmosfery z podglądu Thuzal. Ruchomy pas światła ma własny rytm dla każdego wzoru. Zewnętrzna animacja odpowiada bazowej klatce 32 × 48, a cienka wewnętrzna linia śledzi bieżącą klatkę stroju. Kolory nicku przesuwają się w cyklu czterosekundowym. Rozmiar widoku, strój, oświetlenie gry i interpolacja elementów atlasu mogą zmienić wygląd względem podglądu.

## Uruchomienie

Po odświeżeniu gry sprawdź wersję **0.19.1** w oknie **✦ Aury**. [Instalator 0.6.2 dla Tampermonkey](https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js) pobiera panel, a następnie tylko potrzebne moduły. Starszy instalator z obsługą dwóch plików nadal działa dzięki zbiorczemu modułowi zgodności. Każdy moduł pochodzi z wersji wskazanej w manifeście i podlega kontroli SHA-256. Efekty powstają lokalnie bez pobierania grafik.

- Dodatek zapisuje wybraną aurę, pozycję panelu, przełączniki warstw oraz skalę klasycznych aur 65–145%. Kontury są dopasowane do klatki postaci.
- **Sam obrys postaci** tworzy świetlistą otoczkę w trzech kolorach wybranej aury. Tuż przy ciele biegnie jasna linia, za nią pas koloru, a dalej dwie coraz rzadsze warstwy pikseli. Całość pulsuje w rytmie animacji. Działa też w symulacji. Suwak rozmiaru znika na czas podglądu i wraca z poprzednią wartością. Po odświeżeniu gry wraca normalna animacja.
- **Symulacja** przypisuje pozostałym graczom losowe wzory lub ten sam wzór co własnej postaci. Na prawym końcu suwaka uwzględnia wszystkich widocznych. Przypisania i podgląd obrysu są tymczasowe.
- Przycisk i nagłówek okna można przeciągać. Ukryty przycisk przywrócisz z menu Tampermonkey.

## Aury konturowe

Wybierz wzór w grupie **Aury konturowe**. W zakładce **Symulacja** możesz również przydzielić innym graczom losowe kontury albo wzory z obu grup.

| ID | Sylwetka | Efekt mapy |
| --- | --- | --- |
| c07 | Smok z jadeitu | Szlak smoka |
| c08 | Spojrzenie Otchłani | Szczeliny Otchłani |
| c09 | Korona szronu | Lodowy rozkwit |
| c10 | Jedwabne sny | Ogród na wietrze |
| c11 | Przysięga serafina | Katedra światła |
| c12 | Książę nocy | Karmazynowy przypływ |

Domyślnie wszystkie cztery elementy są aktywne. Zachowana preferencja nicku ma pierwszeństwo.

- **Sylwetka** łączy ruchomy ornament i obrys aktualnej klatki postaci. Podgląd „Sam obrys postaci” tymczasowo pomija ozdoby, podłoże i atmosferę.
- **Podłoże** porusza się ze stopami gracza. Każdy gracz ma własne położenie, a osoby z takim samym wzorem współdzielą animację.
- **Atmosfera** zajmuje widok mapy. Jedna warstwa obsługuje cały ekran gry. Priorytet ma własna widoczna aura konturowa. W pozostałych przypadkach silnik wybiera najbliższą widoczną postać z takim efektem. Przy remisie decyduje ID wzoru. Bez widocznego źródła atmosfera znika.
- **Tożsamość** korzysta z palety wybranej aury na czacie, w HUD-zie i w dymku własnej postaci. Symulacja innych graczy dotyczy tylko mapy.

## Klasyczne aury pikselowe

Kolejność w panelu jest taka sama jak w galerii koncepcji.

| Nr | Aura | Nr | Aura |
|---:|---|---:|---|
| 01 | Dziewięć ogonów | 11 | Strażnicy lampionów |
| 02 | Taniec karpi | 12 | Różany urok |
| 03 | Jeleń Gromu | 13 | Osiem pieczęci |
| 04 | Papierowe żurawie | 14 | Chór kryształów |
| 05 | Horyzont zdarzeń | 15 | Szept głębin |
| 06 | Kartograf nieba | 16 | Rubinowa talia |
| 07 | Lustrzany rozłam | 17 | Widmowa flota |
| 08 | Deszcz komet | 18 | Kuźnia olbrzymów |
| 09 | Ćma księżycowa | 19 | Skarabeusz słońca |
| 10 | Grzybowy dwór | 20 | Brama snów |


Warstwy przed postacią i za nią powstają w Canvas 2D. Dziewięć ogonów ma niskie mocowanie i pełny wachlarz widoczny od tyłu. Skrzydła Skarabeusza słońca wychodzą ze wspólnego punktu na plecach.

## Nick w grze

- W dymku własnej postaci i górnym HUD-zie gradient obejmuje nick, poziom i profesję, np. **Damar (83w)**. Nazwa klanu, łup i ekwipunek zachowują kolory klienta. Silnik nie dodaje napisów ani ramek na mapie.
- Na czacie autor własnej zwykłej wiadomości otrzymuje kolor aktywnej aury. Rozpoznanie korzysta z natywnych danych autora (ID konta lub, gdy brak tego pola, zgodnego ID aktualnej postaci). Nie kolorujemy na podstawie samego nicku. Treść, odbiorca, kanał, czas i specjalne/systemowe wiadomości pozostają bez zmian. Wiadomości utworzone przed podłączeniem dodatku bez wiarygodnych danych autora zachowują natywny wygląd.
- Przełączenie aury zmienia kolor oznaczonych wiadomości, a wyłączenie animowanego nicku lub aury przywraca natywne kolory. Żadne dane czatu nie są przesyłane poza klienta gry.

## Pomiary

**Diagnostyka → Test A/B** po wybraniu wzoru konturowego sprawdza kolejno sylwetkę, sylwetkę z podłożem, komplet z atmosferą, sam obrys, grupę różnych konturów i wspólny wzór. Raport osobno pokazuje czas JS atmosfery.

Dla klasycznych wzorów seria obejmuje własną aurę przy 65%, 100% i 145%, sam obrys, grupę z różnymi wzorami i grupę ze wspólnym wzorem. Każda próba porównuje po 10 sekund z aurami i bez nich. Można chodzić po tej samej mapie. Raport pokazuje ruch i postój, zmienną liczbę widocznych postaci i wzorów oraz użycie buforów. Bez innych graczy dwie próby grupowe są pomijane.

**Diagnostyka → Silnik → Pełny test silnika** wykonuje kolejno cztery pomiary. Każdy można również uruchomić oddzielnie.

1. **Start i obroty** mierzą pierwsze rysowanie oraz cztery kierunki ogonów i skrzydeł. Eksperyment WebGL 2 korzysta z osobnego płótna poza mapą.
2. **Profil** mierzy każdy z 26 wzorów po rozgrzewce w trzech przebiegach po 120 chwil animacji. Oddzielnie liczy operacje rysowania.
3. **Spotkania i tłum** obejmują 50, 100 i 200 syntetycznych postaci. Każdą grupę sprawdzamy z jednym wzorem, z 20 wzorami, z obrotami, z obrotami i obrysami oraz przy różnym wzroście. Do każdego rozmiaru tłumu dochodzi próba sześciu konturów z jedną atmosferą. Łącznie daje to 18 prób. Cztery dodatkowe sceny odtwarzają krok jednej lub dwóch postaci. Protokół 2 rozdziela wyniki tłumu od wcześniejszych prób z innym zestawem efektów.
4. **Pamięć** obejmuje trzy cykle po 20 sekund zmian i 10 sekund z własną aurą. Raport mierzy powrót do jednego zestawu buforów i pokazuje osobno tablice geometrii.

Czas JS nie obejmuje pracy GPU. Rozmiary powierzchni są szacunkowe i nie obejmują całej pamięci przeglądarki. Dane porównawcze zostają lokalnie.

## Jak działa optymalizacja Canvas 2D

Moduł `dist/map.js` zawiera efekty konturowe i atmosferę. `src/engine/map.js` współpracuje ze wspólnym zegarem i adapterem gry. `src/effects/map/sky.js` przygotowuje małe elementy w atlasie 320 × 256 i tło gradientowe 176 × 99. Pozycje cząstek trafiają do jednej wielokrotnie wykorzystywanej tablicy. Koszt przygotowania atmosfery nie zależy od liczby graczy. Silnik nie kopiuje pełnego ekranu ani nie odczytuje obrazu mapy.

`src/effects/map/art.js` rysuje lokalne motywy. Gęste grupy pikseli składa w buforze RGBA z `src/effects/map/raster.js`. Bufor roboczy podłoża jest wspólny i zwalniany po bezczynności. Przy dodawaniu wzoru sprawdź granice obu warstw w całym cyklu, przezroczystość przy nakładaniu i powrót pamięci po zmianie wzoru.

- Twoja aura zachowuje priorytet i dotychczasowe tempo do 30 aktualizacji na sekundę. Gdy ktoś stoi bezpośrednio na Tobie, jego efekt płynnie traci część intensywności.
- Dla jednego wzoru obowiązuje wspólny czas animacji. Wybiera go najbliższa postać z daną aurą. Własny wzór ma zawsze pierwszy priorytet. Zgodne warstwy są używane ponownie.
- Pozycje postaci zmieniają się w każdej klatce gry. Silnik przypisuje nowym grupom wzorów najmniej obciążone terminy w cyklu 24 kroków. Wzory zachowują swój termin przy stałym tempie i priorytecie. Przy krawędzi okna silnik zachowuje margines na częściowo widoczne ozdoby.
- Silnik sprawdza tempo klienta i czas JS mniej więcej co 0,8 s. Przy spadku poniżej 48 klatek/s, przekroczeniu 6 ms na obsługę aur albo P95 powyżej 32 ms ogranicza tempo innych efektów. Po trzech dobrych pomiarach (od 55 klatek/s, poniżej 4 ms JS, P95 do 23 ms) stopniowo je przywraca. Ukrycie karty wstrzymuje rysowanie i zwalnia bufory.

| Tempo innych aur | Do 3 kratek | Do 6 kratek | Dalej |
|---|---:|---:|---:|
| Pełne | 30 | 20 | 15 |
| Zrównoważone | 20 | 15 | 10 |
| Oszczędne | 15 | 10 | 7,5 |

Wartości oznaczają docelową liczbę aktualizacji na sekundę. Przy maksymalnie czterech wzorach i pełnym tempie wszystkie dostają 30. Od 12 różnych wzorów lub 40 wybranych postaci silnik zaczyna od tempa zrównoważonego lub oszczędnego. Gdy pomiary potwierdzą zapas wydajności, może przywrócić pełne tempo także w tłumie. Niewielki margines przy progach ogranicza przełączanie trybu podczas chodzenia.

Pikselowy renderer przygotowuje raz na warstwę narzędzia rysowania i zachowuje szablony powtarzających się pierścieni, elips oraz gradientów. Łączy sąsiadujące punkty w linie, zachowując ponowne nakładanie półprzezroczystych pikseli. Wielokąty są rozkładane na przecięcia krawędzi z wierszami obrazu. Silnik łączy zgodne odcinki pierścieni i wypełnień, unika zbędnego ustawiania koloru i przezroczystości oraz ponownie korzysta z szablonów elips o ułamkowym promieniu. Ruch i cząstki pozostają dynamiczne. Pełne sekwencje klatek nie zajmują pamięci.

Podczas budowy skrypt analizuje geometrię każdego wzoru. Zapisuje rozmiary obu warstw w `src/auras/pixel-bounds.js`. Maksymalne wymiary wynoszą 214 × 164 px dla przodu i 192 × 154 px dla tyłu. Początek układu współrzędnych obu warstw pozostał w punkcie (116, 120). Rozmiary obejmują margines na ruch. Dodatkowy test sprawdza inne chwile animacji.

## Tworzenie kolejnych efektów

Dodaj plik w `src/auras/pixel` z unikatowym identyfikatorem i kolejnością, paletą oraz funkcją `draw`. Używaj wspólnych narzędzi z `src/effects/pixel.js`. Stałe punkty oblicz raz poza pętlą. Unikaj nowych płócien, pomiarów tekstu i odczytów pikseli w klatce. Nie łącz półprzezroczystych warstw, jeśli zmienia to ich krycie. Generator tworzy katalog, rejestr i granice warstw przy budowie.

### Sylwetka 32 × 48 px

`spriteCell` w `src/engine/layout.js` opisuje bazową klatkę. Jeśli klient udostępnia własne wymiary, adapter je respektuje. `src/engine/outlines.js` pobiera aktualny wycinek postaci z `drawIcon`, bez odczytywania pikseli mapy. Podgląd `outlineOnly` śledzi wycinek klatki także podczas kroku i obrotu. Jeśli klient nie udostępnia klatki, pomija obrys. Pełna aura może wtedy nadal się animować.

`src/engine/aura-edge.js` rozszerza maskę sylwetki do 1, 2, 4 i 7 px. Odejmowanie poprzedniej maski od następnej daje cztery pasma. Pierwsze korzysta z `preset.light`, drugie z `preset.c`, dwa ostatnie z `preset.dark`. Wzór rozproszenia pikseli jest zakotwiczony w klatce postaci. Przezroczysty środek pozostawia strój i twarz bez zmian. Rozwiązanie korzysta tylko z operacji Canvas 2D i działa również wtedy, gdy przeglądarka blokuje bezpośredni odczyt pikseli grafiki.

Dla klatki 32 × 48 gotowa otoczka ma 46 × 62 px. Dwa robocze płótna silnik współdzieli między postaciami. Gotową otoczkę przechowuje według źródła, wycinka i palety. Pulsowanie zmienia przezroczystość przy nakładaniu gotowej warstwy. Profil par warstw mierzy ozdobę i podłoże bez postaci. Koszt dopasowania obrysu do kroku widać w próbach tłumu oraz w serii A/B.

### Mocowanie z osobnymi warstwami

Wzór pikselowy może rozdzielić elementy na całe części widoczne przed i za postacią zwróconą na północ. Przykład w `src/auras/pixel/p01.js` używa `mount.back = { pivot: 14, height: 0.125, side: 0.1, nearOnly: true }`. W ujęciu od tyłu i w obu profilach rysuj nasadę w lokalnym punkcie `(0, -pivot)`. Pole `height` określa wysokość nasady nad stopami. Opcjonalne pole `side` przesuwa ją w profilu w stronę pleców i domyślnie wynosi zero. Oba przesunięcia są ułamkami wysokości postaci. Silnik zaokrągla je do pikseli postaci, a następnie uwzględnia skalę efektu i odbicie. Podłoże i cząsteczki zachowują własne położenie.

W funkcji rysującej sprawdź `backLayer`. Dla `far` rysuj elementy zasłaniane przez postać, dla `near` pozostałe. Każdy element przypisz do jednej warstwy. W profilu i przy patrzeniu na południe `backLayer` jest puste. Cząsteczki na pierwszym planie nadal korzystają z `front`. Wzory bez `mount.back` zachowują dotychczasowe zasady z 0.17.0. Generator i silnik używają tej samej kolejności ujęć w `src/engine/poses.js`.

Włącz `mount.back.nearOnly`, gdy postać zwrócona na północ ma mieć cały efekt na pierwszym planie. Silnik wywoła `near` dla wszystkich elementów mocowania i pominie bufor `far`. Maska głowy wciąż obejmuje cząsteczki. Nie wycina fragmentów wachlarza, również przy współdzieleniu animacji przez postacie o różnym wzroście. Opcje `nearOnly` i `overhead` wykluczają się.

Gdy `mount.back.overhead` jest włączone, warstwa `far` służy wyłącznie ozdobie nad głową. Narysuj ją wokół pionowej osi postaci, przyjmując szczyt głowy na lokalnej wysokości 48 px. Widok od tyłu i oba profile współdzielą tę samą ozdobę. W `src/auras/pixel/p19.js` skrzydła korzystają z `near` oraz `profile`, a tarcza słoneczna pozostaje w `far`. Widok od przodu nadal rysuje wszystkie elementy w jednym przebiegu za sylwetką.


### Późniejsze przeniesienie do panelu DA

`createAssignedScene` tworzy scenę mapy bez panelu wyboru i symulatora. Parametr `assignments` to dostarczana przez hosta mapa z jednym obiektem wzoru pod tekstowym ID konta. Host przekazuje już rozpoznane definicje aur z danych PA i aktualizuje mapę poza pętlą renderowania. Zmiana wpisu zastępuje efekt przy kolejnym rysowaniu, usunięcie go wyłącza. Gdy ID konta lub wpisu brakuje, postać pozostaje bez aury. Domyślny odczyt `actor.d.account` można zastąpić przez `accountOf`. Nie ma dopasowania po nicku ani ID postaci.

Ten adapter jest testowany w repozytorium jako część do późniejszej integracji. Nie jest ładowany w instalatorze laboratoryjnym. Nie nawiązuje połączenia z PA ani nie zapisuje przydziałów.

Punktem wejścia jest `createEngine({ loadModule, notify })`. Host mapuje klucz `pixel` na `dist/classic.js` z funkcją `createRenderer`, a klucz `map` na `dist/map.js` z funkcją `createMapRenderer`. Plik `dist/pixel.js` służy wyłącznie do zgodności ze starszymi instalatorami. Adapter mapy otrzymuje `resolve(actor, self)`. Dane przypisań są odczytywane lokalnie poza żądaniami sieciowymi podczas rysowania.

## Budowa i testy

Wymagane są Node.js 22 lub nowszy, npm oraz Python z Playwright i Chromium. Zmienna `CHROMIUM` może wskazywać plik wykonywalny przeglądarki.

```sh
npm ci
npm run build
npm test
python tests/browser.py
python tests/map_effects.py
python tests/edge.py
python tests/directions.py
python tests/diagnostics.py
python tests/suite.py
python tests/memory.py
python tests/crowd_bench.py
python tests/startup.py
```

Dla testów `tests/visual.py` i `tests/pixel_frames.py` ustaw `BASELINE` na katalog wydania 0.18.1. Testy porównują warstwy, kierunki i animację bez aktywnej sesji gracza.

### Wydanie

1. Zapisz źródła i zbudowane moduły w pierwszym commicie. Wersja pochodzi z `package.json`.
2. Uruchom `npm run build -- "$(git rev-parse HEAD)"`. Plik `manifest.json` wskaże pierwszy commit i sumy SHA-256 jego plików. Sprawdź, czy ponowna budowa nie zmieniła `dist` ani źródeł.
3. Uruchom `npm test` oraz testy przeglądarkowe z nowym manifestem. Zapisz sam manifest w drugim commicie. Opublikuj oba razem. Przy kolejnych aktualizacjach modułów wystarczy odświeżenie gry po odświeżeniu pamięci podręcznej GitHuba.

W katalogu `docs` pozostają historyczne pomiary poprzednich wydań.
