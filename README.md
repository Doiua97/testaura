# Aura Lab 0.10.0 — Margonem NI

Lokalne laboratorium 37 animowanych aur. Repozytorium pozostaje niezależne od panelu Doiua Addons i Cloudflare.

## Instalacja i ustawienia

**Masz loader 0.6.0?** Odśwież grę. W oknie **✦ Aury** zobaczysz numer silnika 0.10.0. Wersja instalatora w Tampermonkey pozostaje 0.6.0. Przy pierwszej instalacji lub starszym skrypcie wykonaj poniższe kroki.

1. [Zaktualizuj Aura Lab w Tampermonkey](https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js). Wybierz aktualizację istniejącego skryptu. Przy przejściu z 0.5.0 Tampermonkey może poprosić o dostęp do `raw.githubusercontent.com`.
2. Odśwież grę i otwórz **✦ Aury**. Dodatek odczytuje poprzedni wybór, skalę, ustawienia nicku i pozycję panelu z klucza `aura-lab`. Przycisk i nagłówek okna można przeciągać. Menu Tampermonkey pozwala przywrócić przycisk.
3. W **Aurach** wybierz efekt z grupy HD lub pikselowej, ustaw wielkość od 65 do 145% i położenie ramki. Opcja **Brak aury** wyłącza efekt własnej postaci.
4. Włącz **Symulację**, aby podejrzeć aury innych graczy. Prawy koniec suwaka oznacza **Wszyscy widoczni gracze**. Pozostałe pozycje pozwalają ręcznie wybrać limit od 1 do 200 innych graczy. Dostępne są aury losowe, tylko HD, tylko pikselowe lub takie jak Twoja. Przypisania są lokalne i nie opisują ustawień tych osób. Po odświeżeniu symulacja jest wyłączona.
5. W **Diagnostyce** wybierz **Na żywo**, **Pamięć** albo **Test A/B**. Przełączanie widoków nie zmienia zapisanej konfiguracji.

## Automatyczny test wydajności

1. Stań w miejscu, w którym widać innych graczy. Otwórz **✦ Aury → Diagnostyka → Test A/B** i kliknij **Rozpocznij test**. Nie musisz wybierać aury ani włączać symulacji.
2. Zostaw ten widok otwarty. Możesz chodzić po tej samej mapie i zatrzymywać się. Osiem prób trwa około 3 min 25 s plus czas ładowania i ewentualnych powtórek. Panel pokazuje numer próby, etap i ostatnią liczbę graczy z narysowaną aurą i liczbę różnych wzorów. Własną postać pokazuje osobno.
3. Po zakończeniu wybierz **Kopiuj raport**. Jeśli przeglądarka blokuje schowek, użyj Ctrl+C na zaznaczonym tekście. Raport zostaje w pamięci karty do nowego testu lub odświeżenia. Nie zawiera danych identyfikujących graczy. Dodatek nigdzie go nie wysyła.

| Próba | Postacie | Aury | Skala | Ramki nicków |
|---|---|---|---:|---|
| 1 | Własna | HD | 65% | Wył. |
| 2 | Własna | Ten sam wzór HD | 145% | Wył. |
| 3 | Własna | Pikselowa | 100% | Wył. |
| 4 | Wszyscy widoczni | HD | 100% | Wył. |
| 5 | Wszyscy widoczni | Pikselowe | 100% | Wył. |
| 6 | Wszyscy widoczni | HD i pikselowe | 100% | Wył. |
| 7 | Wszyscy widoczni | Wspólny wzór HD | 100% | Wył. |
| 8 | Wszyscy widoczni | Te same przypisania co w próbie 6 | 100% | Wł. |

Seria przejmuje wybrany wzór dla własnej postaci w próbach odpowiedniej rodziny. Dla drugiej rodziny lub wyłączonej aury korzysta z **Relikwiarza Otchłani** i **Dziewięciu ogonów**. W próbach 4 i 5 silnik losuje kolejność wzorów w każdej rodzinie. Gracze powtarzający dany wzór HD dostają wspólny wzór pikselowy. Przy tej samej grupie liczba wzorów i rozkład powtórzeń w obu próbach są takie same. Dla porównywalności silnik wykorzystuje do 17 wzorów na rodzinę. Po przekroczeniu tej liczby wzory się powtarzają, a wszyscy widoczni gracze zachowują aury. W próbach mieszanych postać własna nosi HD, a pozostali gracze dostają na przemian wzory pikselowe i HD. Przypisania mieszane są wspólne dla prób 6 i 8. Liczą się rzeczywiście widoczne postacie z mapy. Ręczny limit symulacji nie obowiązuje w trakcie testu.

Każda próba czeka na grafiki i przygotowuje bufory przez co najmniej 1,2 s. Jeżeli w grupie stale zmienia się liczba graczy lub zestaw wymaganych grafik, po 4,5 s program może zacząć rozgrzewkę z dostępnymi efektami. Sprawdza przy tym, czy widać własną aurę i efekty wymagane przez daną próbę. Potem rozpoczyna cztery etapy po 6 sekund w kolejności bez aur, z aurami, z aurami, bez aur. Pierwszą sekundę każdego etapu pomija, co daje około 10 sekund pomiaru na wariant. Wariant bez aur pomija przygotowanie i rysowanie warstw aur oraz ramek nicków na mapie. HUD i czat pozostają bez zmian. Silnik stosuje reguły odległości i liczebności grupy. Na czas serii wstrzymuje zmianę tempa na podstawie FPS.

Po zakończeniu lub przerwaniu wracają zwykłe ustawienia podglądu i symulacji. Seria korzysta z odrębnych ustawień tymczasowych. Zachowuje już zdekodowane grafiki między próbami, aby nie pobierać ich ponownie, a bufory rysowania przygotowuje od nowa. Pamięć w raporcie obejmuje grafiki aktualnie wymagane przez próbę oraz zachowane bufory tej próby po rozgrzaniu. Zakończenie serii przywraca zwykłe zasady zwalniania zasobów.

### Jak liczona jest grupa

Liczba graczy wynika z bieżącego rysowania mapy. Jedna postać liczy się raz po narysowaniu pierwszej warstwy jej aury. Druga warstwa i ramka nicku nie zwiększają licznika. Gracze korzystający z tego samego wzoru liczą się osobno. Postacie ukryte, poza obszarem rysowania i czekające na grafikę są pomijane.

W trakcie próby liczba graczy może rosnąć albo maleć. Samo wejście i wyjście innych graczy nie uruchamia pomiaru od początku. W etapach bez aur panel zachowuje ostatni odczyt. Kolumna **Osób** podaje liczbę lub zakres, a raport dodatkowo średnią na klatkę i liczbę innych graczy. Statystyki obejmują tylko mierzone klatki z włączonymi efektami, po rozgrzaniu. Próbę grupową bez innych graczy w całej mierzonej części program oznacza jako pominiętą.

W pełnym raporcie **Start** opisuje jedną klatkę przed próbą. **Różne wzory w pomiarze** podają minimum, maksimum i średnią na klatkę z okresów z aurami, po rozgrzewce. Przy stałej liczbie zamiast zakresu pojawia się jedna wartość. Pięć osób z tym samym efektem daje pięć postaci i jeden wzór.

Wiersze **Ruch** i **Bez zmiany pozycji** rozdzielają FPS i liczbę klatek dla obu wariantów. Czas JS dotyczy wariantu z aurami. Ruch oznacza zmianę odczytanej pozycji własnej postaci od poprzedniego wywołania renderera. Jeśli klient aktualizuje współrzędne skokowo, pomiar obejmie tylko klatki z wykrytą zmianą. Znak „–” oznacza brak próbek. Raport nie zawiera współrzędnych ani danych graczy. Przy porównywaniu FPS sprawdź, czy w obu wariantach zebrano wystarczająco dużo klatek w ruchu.

### Kiedy wynik wymaga ostrożności

- Jeśli przez około 3 s nie ma innych widocznych graczy, program pomija daną próbę grupową i podaje przyczynę w raporcie. Przy chwilowym braku własnej postaci podczas pomiaru próba może powtórzyć się raz. Nieudana próba nie blokuje następnych.
- Zmiana postaci, mapy, powiększenia lub wymiarów widoku, walka, zamknięcie panelu, opuszczenie widoku testu i ukrycie karty przerywają serię. Można ją też zatrzymać przyciskiem **Przerwij test**. Ukończone wyniki pozostają dostępne do skopiowania.
- Różnica FPS oznacza wynik z aurami pomniejszony o wynik bez nich. Przy limicie klatek oba odczyty mogą być identyczne. Sprawdź również P95, najdłuższą klatkę i liczbę klatek trwających co najmniej 50 ms.
- Gwiazdka oznacza wykrytą zmianę składu lub tempa aur podczas pomiaru. Przed porównaniem dwóch prób sprawdź liczbę postaci i wzorów. Gracze mogą się przemieszczać. Na wynik wpływają także inne elementy gry, pozostałe dodatki i obciążenie komputera.

### Jak czytać diagnostykę

- **Na żywo** pokazuje ostatnie okno pomiarowe trwające około 0,8 s. FPS pochodzi z odstępów między kolejnymi wywołaniami renderera mapy. P95 to czas, w którym zmieściło się 95% odstępów. Im niższy P95, tym lepiej.
- Czas obsługi aur to średnia suma czasu JavaScript na klatkę. Oddzielnie mierzone są przygotowanie sceny, warstwy HD oraz warstwy pikselowe. Czas rysowania ramek przypada na odpowiednią rodzinę aur. Odczyty obejmują wywołania Canvas 2D i pomijają późniejszą pracę GPU. Liczby obok rodzin oznaczają liczbę postaci w aktualnej klatce.
- **Pamięć** szacuje rozmiar zdekodowanych tekstur, zachowanych powierzchni Canvas, obrysów, świateł i ramek. Przyjmuje 4 bajty na piksel. Nie obejmuje przejściowych masek, obiektów JS, dodatkowych kopii przeglądarki ani pamięci GPU. Zestaw buforów może zawierać wiele powierzchni. Zmiana skali może dodać wariant HD tego samego wzoru.

## Jak działa optymalizacja Canvas 2D

- Twoja aura zachowuje pełną szczegółowość i dotychczasowe tempo do 30 aktualizacji na sekundę. Twój nick na mapie trafia na koniec kolejki naszych ramek. Gdy ktoś stoi bezpośrednio na Tobie, jego efekt płynnie traci część intensywności.
- Dla jednego wzoru obowiązuje wspólny czas animacji. Wybiera go najbliższa postać z daną aurą. Własny wzór ma zawsze pierwszy priorytet. Zgodne warstwy są używane ponownie. Przy różnicach wzrostu silnik skaluje wspólny obraz HD, a własna postać zachowuje natywny rozmiar bufora.
- Pozycje postaci zmieniają się w każdej klatce gry. Efekty odświeżają się w różnych chwilach, więc kilka ciężkich animacji rzadziej obciąża tę samą klatkę. Przy krawędzi okna silnik zachowuje margines na częściowo widoczne ozdoby.
- Silnik sprawdza tempo klienta i czas JS mniej więcej co 0,8 s. Przy spadku poniżej 48 klatek/s, przekroczeniu 6 ms na obsługę aur albo P95 powyżej 32 ms ogranicza tempo innych efektów. Po trzech dobrych pomiarach (od 55 klatek/s, poniżej 4 ms JS, P95 do 23 ms) stopniowo je przywraca. Ukrycie karty wstrzymuje rysowanie i anuluje zbędne pobrania.

| Tempo innych aur | Do 3 kratek | Do 6 kratek | Dalej |
|---|---:|---:|---:|
| Pełne | 30 | 20 | 15 |
| Zrównoważone | 20 | 15 | 10 |
| Oszczędne | 15 | 10 | 7,5 |

Wartości oznaczają docelową liczbę aktualizacji na sekundę. Przy maksymalnie czterech wzorach i pełnym tempie wszystkie dostają 30. Od 12 różnych wzorów lub 40 wybranych postaci silnik zaczyna od tempa zrównoważonego lub oszczędnego. Gdy pomiary potwierdzą zapas wydajności, może przywrócić pełne tempo także w tłumie. Niewielki margines przy progach ogranicza przełączanie trybu podczas chodzenia.

Przy 8 postaciach włącza się pamięć podręczna ramek, która pozostaje aktywna do spadku poniżej 6 postaci. Pozwala odświeżać ozdobę i tekst innych graczy do 10 razy na sekundę. Limit 6 MiB lub 256 wpisów dotyczy tylko tej pamięci. Pozostałe nicki silnik rysuje bezpośrednio. Własny nick zachowuje pełne tempo.

Pikselowy renderer przygotowuje raz na warstwę narzędzia rysowania i zachowuje szablony powtarzających się pierścieni, elips oraz gradientów. Łączy sąsiadujące punkty w linie, zachowując ponowne nakładanie półprzezroczystych pikseli. Ruch i cząstki pozostają dynamiczne. Pełne sekwencje klatek nie zajmują pamięci.

## Jak ładowane są pliki

Instalator ma około 4 KB. Przy uruchomieniu pobiera z GitHuba `main/manifest.json`, a następnie moduł panelu z określonego w nim commita. Każdy moduł i plik WebP przechodzi weryfikację SHA-256 przed użyciem. Manifest z gałęzi `main` jest źródłem zaufania dla wydania.

| Wybór na starcie bez symulacji | Pliki pobierane poza manifestem |
|---|---|
| Brak aury | `dist/lab.js` |
| Aura pikselowa | `dist/lab.js` i `dist/pixel.js` |
| Aura HD bez nicku na mapie | `dist/lab.js`, `dist/hd.js` i `aura.webp` |
| Aura HD z nickiem na mapie | Jak wyżej oraz `name.webp` |

Włączenie ramki dla wczytanej aury pobiera tylko brakującą ramkę. Aktywna grafika HD zajmuje około 0,25 MiB po zdekodowaniu, bez ramki i buforów. Wszystkie 34 pliki WebP zajmują 984 092 bajty na dysku i około 5,26 MiB po zdekodowaniu do RGBA. Tylko używane grafiki są pobierane. Pliki źródłowe 512 px z wersji 0.9.0 pozostają w historii Git. Wydanie używa pochodnych 256 px w jakości 94. Największe powiększenia mogą ujawnić delikatne wygładzenie detali. Skala na mapie, maski i punkty zaczepienia zachowują dotychczasowe współrzędne.

Grafika i ramka leżą w `assets/<id>/aura.webp` oraz `assets/<id>/name.webp`. Skrypty nie zawierają obrazów Base64. GitHub otrzymuje żądania o pliki wydania, bez danych postaci, ustawień i treści czatu. Uruchomienie wymaga dostępu do GitHuba. Jeśli pobranie efektu się nie powiedzie, użyj **Spróbuj ponownie**. Gdy nie uruchomi się sam panel, sprawdź uprawnienia Tampermonkey i odśwież grę.

## Architektura

| Katalog | Odpowiedzialność |
|---|---|
| `src/auras/hd`, `src/auras/pixel` | Jeden plik na aurę. Eksporty `preset` oraz `draw` definiują parametry i animację. |
| `src/effects` | Funkcje rysowania, cząstki, światła i matematyka animacji. |
| `src/engine` | Ładowanie na żądanie, kolejka, pamięć podręczna i renderery Canvas 2D. |
| `src/integration/map.js` | Widoczność, pozycja i kolejność warstw w rendererze NI. |
| `src/names` | Nick w HUD-zie, dymku i na czacie. |
| `src/lab` | Panel testowy, symulacja, diagnostyka, podłączenie zdarzeń i ładowanie grafik z GitHuba. |
| `dist` | Trzy generowane moduły ES do pobrania przez loader. |

Jeden callback klienta obsługuje wszystkie postacie. Dla tej samej aury silnik współdzieli warstwy animacji przy zgodnych parametrach rysowania. Przelicza je do 30 razy na sekundę. Każdy renderer ma limit 24 zestawów buforów. Podczas zwykłego rysowania silnik okresowo zwalnia zestawy nieużywane od około 10 sekund. Gdy wielkość puli przekroczy 12 MiB dla HD lub 4 MiB dla efektów pikselowych, może zwalniać nieużywane zestawy już po około 2 sekundach. Same progi pamięci nie usuwają aktywnych efektów. Kolejka obsługuje do trzech kompletów grafik jednocześnie, anuluje zbędne pobrania i trzyma maksymalnie trzy nieaktywne komplety w zapasie. Po zmianie mapy zostaje komplet własnej aury, a poprzednie bufory i zasoby pozostałych postaci są zwalniane.

### Późniejsze przeniesienie do panelu DA

Punktem wejścia jest `createEngine({ loadModule, loadPair, notify })`. Funkcja `loadModule(kind)` dostarcza moduł eksportujący `createRenderer`, a `loadPair(preset, signal, withNames, previous)` zwraca zdekodowane obrazy `{ art, name }`. Gdy `withNames` jest wyłączone, można zwrócić `name: null`. Przy doładowaniu ramki `previous.art` zawiera gotową grafikę. Host może dostarczyć własny sposób ładowania. `createMapAdapter` przyjmuje funkcję `resolve(actor, self)`, która wybiera efekt dla konkretnej postaci. W laboratorium tę decyzję podejmuje lokalny symulator. Przy integracji panel dostarczy własną regułę wyboru, obsługę ustawień i cykl życia. Loader Tampermonkey i panel z katalogu `src/lab` należą do wersji testowej.

## Rozwój i weryfikacja

Do budowy użyj Node.js 22 lub nowszego oraz npm. Test przeglądarkowy wymaga Pythona 3.10+, Playwright i Chromium.

```sh
npm ci
npm run build
npm test
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
python tests/diagnostics.py
```

Skrypt budujący generuje `src/catalog.js`, rejestry `src/auras/hd.js` i `src/auras/pixel.js` oraz moduły w `dist`. Nową aurę dodaj w pliku o nazwie zgodnej z jej unikatowym ID i wybierz wolny numer `order` w grupie. Dla HD dodaj do `assets` obraz 256 × 256 i ramkę 256 × 64 dla stylu `layers` lub 256 × 55 dla stylu `pieces`. Po zmianie liczby aur zaktualizuj testy katalogu i oczekiwaną listę w teście przeglądarkowym.

Testy korzystają z lokalnych plików wydania i symulacji API klienta oraz Tampermonkey. Zmienna `CHROMIUM` pozwala podać ścieżkę do własnego Chromium. Test diagnostyki sprawdza ruch, zmienne liczby graczy i wzorów, przebieg prób, przywracanie podglądu, pamięć i kopiowanie wyniku przy sterowanym zegarze. Porównanie czterech klatek każdej aury z wersją 0.9.0 i test obciążenia można uruchomić w powłoce Bash. Test sprawdza identyczność RGBA dla aur pikselowych. Dla HD porównuje błąd koloru po uwzględnieniu przezroczystości oraz sumę wartości alfa.

```sh
git worktree add --detach ../testaura-090 e65405866197a38225513eb6a74191a40e32fc1a
python -m pip install numpy pillow
BASELINE=../testaura-090 python tests/browser.py
BASELINE=../testaura-090 CASES="pixel-17 hd-17 mixed-100 mixed-200 same-200" python tests/crowd.py
BASELINE=../testaura-090 CASES="sizes-200" TRIALS=1 FRAMES=60 python tests/crowd.py
```

Opcjonalne odtworzenie grafik wymaga ImageMagick 7 z obsługą WebP. Uruchom `node tools/pack-assets.mjs ../testaura-090/assets` na oryginałach 512 px, potem ponownie zbuduj wydanie. Polecenie zastępuje pliki w `assets`. Wersje kodeka mogą wpływać na sumy kontrolne.

Test obciążenia działa w Chromium bez GPU przy symulowanym zegarze 60 Hz. Mierzy czas rysowania całej uproszczonej sceny po rozgrzaniu buforów. Stały zegar ułatwia porównanie przy takim samym przebiegu animacji. Reakcję na spadek FPS sprawdzają osobne testy jednostkowe. Przy porównaniu z wersją 0.6.0 test rozszerza jej suwak liczby postaci wyłącznie w przeglądarce testowej. Wyniki w grze zależą od sprzętu, skali oraz pozostałych elementów mapy.

### Wydanie

1. Zbuduj pliki i zapisz źródła, grafiki oraz `dist` w pierwszym commicie. Przy zmianie loadera zwiększ jego `@version`. Wersja modułów pochodzi z `package.json`.
2. Uruchom `npm run build -- "$(git rev-parse HEAD)"`. Plik `manifest.json` wskaże pierwszy commit i sumy SHA-256 jego plików. Sprawdź, czy ponowna budowa nie zmieniła `dist` ani źródeł.
3. Uruchom `npm test` oraz oba testy przeglądarkowe z nowym manifestem. Zapisz sam manifest w drugim commicie. Opublikuj oba razem. Przy kolejnych aktualizacjach modułów wystarczy odświeżenie gry po odświeżeniu pamięci podręcznej GitHuba.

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

Każda aura ma własną animację, kolor nicku i pikselową ramkę. Warstwy za postacią i przed nią powstają w Canvas 2D. Skrypt odświeża je do 30 razy na sekundę. Do działania tej grupy nie potrzeba żadnych dodatkowych grafik. Jeśli klient nie udostępnia bieżącej klatki postaci, animacja działa bez kolorowego obrysu.

## Nick w grze

- Animowany gradient obejmuje pełny nick i poziom/profesję w górnym HUD-zie, także w trybie uproszczonego interfejsu. Dymek i ramka na mapie zachowują dotychczasowe działanie.
- Na czacie autor własnej zwykłej wiadomości otrzymuje kolor aktywnej aury. Rozpoznanie korzysta z natywnych danych autora (ID konta lub, gdy brak tego pola, zgodnego ID aktualnej postaci). Nie kolorujemy na podstawie samego nicku. Treść, odbiorca, kanał, czas i specjalne/systemowe wiadomości pozostają bez zmian. Wiadomości utworzone przed podłączeniem dodatku bez wiarygodnych danych autora zachowują natywny wygląd.
- Przełączenie aury zmienia kolor oznaczonych wiadomości, a wyłączenie animowanego nicku lub aury przywraca natywne kolory. Żadne dane czatu nie są przesyłane poza klienta gry.

## Aury HD

Wszystkie 17 aur zachowuje motywy, animacje i ramki z wersji 0.5.0 przy mniejszej rozdzielczości plików.

Szept Otchłani • Korona Żywiołów • Widmowy Rycerz • Złoty Strażnik • Kryształowa Pustynia • Nocny Władca • Relikwiarz Otchłani • Astralna Korona • Krwawy Księżyc • Smocza Pieczęć • Lodowy Władca • Zegar Wieczności • Feniks Odrodzenia • Serce Burzy • Żniwiarz Cieni • Pradawny Gaj • Widmowy Jeździec

