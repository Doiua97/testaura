# Aura Lab 0.18.1 — Margonem NI

Laboratorium zawiera **20 aur pikselowych**. Działa lokalnie i pozostaje niezależne od panelu DA i Cloudflare. Wydanie usuwa 17 aur HD, ich grafiki, osobny moduł rysowania i ramki nicków na mapie. Nie zmienia nazw ani identyfikatorów wzorów p01–p20.

## Uruchomienie

Z instalatorem 0.6.0 wystarczy odświeżyć grę. Do pierwszej instalacji służy [Aura Lab 0.6.1 dla Tampermonkey](https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js). W oknie **✦ Aury** sprawdź numer 0.18.1. Instalator pobiera manifest i panel, a po wybraniu efektu wspólny moduł pikselowy. Oba moduły pochodzą z jednego commita i podlegają kontroli SHA-256. Zmiana wzoru nie wymaga pobierania grafik.

- Wybór pikselowy, pozycja panelu, skala 65–145% i przełącznik nicku pozostają zapisane. Po dawnej aurze HD zobaczysz **Dziewięć ogonów**. Jeśli wcześniej wybrano **Brak aury**, efekt pozostaje wyłączony.
- **Sam obrys postaci** tworzy świetlistą otoczkę w trzech kolorach wybranej aury. Tuż przy ciele biegnie jasna linia, za nią pas koloru, a dalej dwie coraz rzadsze warstwy pikseli. Całość pulsuje w rytmie animacji. Działa też w symulacji. Suwak rozmiaru znika na czas podglądu i wraca z poprzednią wartością. Po odświeżeniu gry wraca normalna animacja.
- **Symulacja** przypisuje pozostałym graczom losowe wzory lub ten sam wzór co własnej postaci. Na prawym końcu suwaka uwzględnia wszystkich widocznych. Przypisania i podgląd obrysu są tymczasowe.
- Przycisk i nagłówek okna można przeciągać. Ukryty przycisk przywrócisz z menu Tampermonkey.

## Aury pikselowe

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

**Diagnostyka → Test A/B** obejmuje własną aurę przy 65%, 100% i 145%, sam obrys, grupę z różnymi wzorami i grupę ze wspólnym wzorem. Każda próba porównuje po 10 sekund z aurami i bez nich. Można chodzić po tej samej mapie. Raport pokazuje ruch i postój, zmienną liczbę widocznych postaci i wzorów oraz użycie buforów. Bez innych graczy dwie próby grupowe są pomijane.

**Diagnostyka → Silnik → Pełny test silnika** wykonuje kolejno cztery pomiary. Każdy można również uruchomić oddzielnie.

1. **Start i obroty** mierzą pierwsze rysowanie oraz cztery kierunki ogonów i skrzydeł. Eksperyment WebGL 2 korzysta z osobnego płótna poza mapą.
2. **Profil** mierzy każdy z 20 wzorów po rozgrzewce w trzech przebiegach po 120 chwil animacji. Oddzielnie liczy operacje rysowania.
3. **Spotkania i tłum** obejmują 50, 100 i 200 syntetycznych postaci. Każdą grupę sprawdzamy z jednym wzorem, z 20 wzorami, z obrotami, z obrotami i obrysami oraz przy różnym wzroście. Cztery dodatkowe sceny odtwarzają krok jednej lub dwóch postaci. Protokół 2 rozdziela wyniki tłumu od wcześniejszych prób z innym zestawem efektów.
4. **Pamięć** obejmuje trzy cykle po 20 sekund zmian i 10 sekund z własną aurą. Raport mierzy powrót do jednego zestawu buforów i pokazuje osobno tablice geometrii.

Czas JS nie obejmuje pracy GPU. Rozmiary powierzchni są szacunkowe i nie obejmują całej pamięci przeglądarki. Dane porównawcze zostają lokalnie.

## Jak działa optymalizacja Canvas 2D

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

Dla klatki 32 × 48 gotowa otoczka ma 46 × 62 px. Dwa robocze płótna silnik współdzieli między postaciami. Gotową otoczkę przechowuje według źródła, wycinka i palety. Pulsowanie zmienia przezroczystość przy nakładaniu gotowej warstwy. Wzory z katalogu nadal używają dwóch warstw. Przed dodaniem samodzielnych wzorów obrysowych uwzględnij ich pojedynczą warstwę i klatkę postaci także w profilerze par warstw.

### Mocowanie z osobnymi warstwami

Wzór pikselowy może rozdzielić elementy na całe części widoczne przed i za postacią zwróconą na północ. Przykład w `src/auras/pixel/p01.js` używa `mount.back = { pivot: 14, height: 0.125, side: 0.1, nearOnly: true }`. W ujęciu od tyłu i w obu profilach rysuj nasadę w lokalnym punkcie `(0, -pivot)`. Pole `height` określa wysokość nasady nad stopami. Opcjonalne pole `side` przesuwa ją w profilu w stronę pleców i domyślnie wynosi zero. Oba przesunięcia są ułamkami wysokości postaci. Silnik zaokrągla je do pikseli postaci, a następnie uwzględnia skalę efektu i odbicie. Podłoże i cząsteczki zachowują własne położenie.

W funkcji rysującej sprawdź `backLayer`. Dla `far` rysuj elementy zasłaniane przez postać, dla `near` pozostałe. Każdy element przypisz do jednej warstwy. W profilu i przy patrzeniu na południe `backLayer` jest puste. Cząsteczki na pierwszym planie nadal korzystają z `front`. Wzory bez `mount.back` zachowują dotychczasowe zasady z 0.17.0. Generator i silnik używają tej samej kolejności ujęć w `src/engine/poses.js`.

Włącz `mount.back.nearOnly`, gdy postać zwrócona na północ ma mieć cały efekt na pierwszym planie. Silnik wywoła `near` dla wszystkich elementów mocowania i pominie bufor `far`. Maska głowy wciąż obejmuje cząsteczki. Nie wycina fragmentów wachlarza, również przy współdzieleniu animacji przez postacie o różnym wzroście. Opcje `nearOnly` i `overhead` wykluczają się.

Gdy `mount.back.overhead` jest włączone, warstwa `far` służy wyłącznie ozdobie nad głową. Narysuj ją wokół pionowej osi postaci, przyjmując szczyt głowy na lokalnej wysokości 48 px. Widok od tyłu i oba profile współdzielą tę samą ozdobę. W `src/auras/pixel/p19.js` skrzydła korzystają z `near` oraz `profile`, a tarcza słoneczna pozostaje w `far`. Widok od przodu nadal rysuje wszystkie elementy w jednym przebiegu za sylwetką.


### Późniejsze przeniesienie do panelu DA

`createAssignedScene` tworzy scenę mapy bez panelu wyboru i symulatora. Parametr `assignments` to dostarczana przez hosta mapa z jednym obiektem wzoru pod tekstowym ID konta. Host przekazuje już rozpoznane definicje aur z danych PA i aktualizuje mapę poza pętlą renderowania. Zmiana wpisu zastępuje efekt przy kolejnym rysowaniu, usunięcie go wyłącza. Gdy ID konta lub wpisu brakuje, postać pozostaje bez aury. Domyślny odczyt `actor.d.account` można zastąpić przez `accountOf`. Nie ma dopasowania po nicku ani ID postaci.

Ten adapter jest testowany w repozytorium jako część do późniejszej integracji. Nie jest ładowany w instalatorze laboratoryjnym. Nie nawiązuje połączenia z PA ani nie zapisuje przydziałów.

Punktem wejścia jest `createEngine({ loadModule, notify })`. Host dostarcza moduł `pixel` z funkcją `createRenderer`. Adapter mapy otrzymuje `resolve(actor, self)`. Dane przypisań są odczytywane lokalnie poza żądaniami sieciowymi podczas rysowania.

## Budowa i testy

Wymagane są Node.js 22 lub nowszy, npm oraz Python z Playwright i Chromium. Zmienna `CHROMIUM` może wskazywać plik wykonywalny przeglądarki.

```sh
npm ci
npm run build
npm test
python tests/browser.py
python tests/edge.py
python tests/directions.py
python tests/diagnostics.py
python tests/suite.py
python tests/memory.py
python tests/crowd_bench.py
python tests/startup.py
```

Dla testów `tests/visual.py` i `tests/pixel_frames.py` ustaw `BASELINE` na katalog wydania 0.18.0. Testy porównują warstwy, kierunki i animację bez aktywnej sesji gracza.

### Wydanie

1. Zapisz źródła i zbudowane moduły w pierwszym commicie. Wersja pochodzi z `package.json`.
2. Uruchom `npm run build -- "$(git rev-parse HEAD)"`. Plik `manifest.json` wskaże pierwszy commit i sumy SHA-256 jego plików. Sprawdź, czy ponowna budowa nie zmieniła `dist` ani źródeł.
3. Uruchom `npm test` oraz testy przeglądarkowe z nowym manifestem. Zapisz sam manifest w drugim commicie. Opublikuj oba razem. Przy kolejnych aktualizacjach modułów wystarczy odświeżenie gry po odświeżeniu pamięci podręcznej GitHuba.

W katalogu `docs` pozostają historyczne pomiary poprzednich wydań.
