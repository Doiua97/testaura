# Aura Lab 0.8.0 — Margonem NI

Lokalne laboratorium 37 animowanych aur. Repozytorium pozostaje niezależne od panelu Doiua Addons i Cloudflare.

## Instalacja i ustawienia

**Masz loader 0.6.0?** Odśwież grę. W oknie **✦ Aury** zobaczysz numer silnika 0.8.0. Wersja instalatora w Tampermonkey pozostaje 0.6.0. Przy pierwszej instalacji lub starszym skrypcie wykonaj poniższe kroki.

1. [Zaktualizuj Aura Lab w Tampermonkey](https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js). Wybierz aktualizację istniejącego skryptu. Przy przejściu z 0.5.0 Tampermonkey może poprosić o dostęp do `raw.githubusercontent.com`.
2. Odśwież grę i otwórz **✦ Aury**. Dodatek odczytuje poprzedni wybór, skalę, ustawienia nicku i pozycję panelu z klucza `aura-lab`. Przycisk i nagłówek okna można przeciągać. Menu Tampermonkey pozwala przywrócić przycisk.
3. W **Aurach** wybierz efekt z grupy HD lub pikselowej, ustaw wielkość od 65 do 145% i położenie ramki. Opcja **Brak aury** wyłącza efekt własnej postaci.
4. Włącz **Symulację**, aby podejrzeć aury innych graczy. Prawy koniec suwaka oznacza **Wszyscy widoczni gracze**. Pozostałe pozycje pozwalają ręcznie wybrać limit od 1 do 200 innych graczy. Dostępne są aury losowe, tylko HD, tylko pikselowe lub takie jak Twoja. Przypisania są lokalne i nie opisują ustawień tych osób. Po odświeżeniu symulacja jest wyłączona.
5. W **Diagnostyce** wybierz **Na żywo**, **Pamięć** albo **Test A/B**. Przełączanie widoków nie zmienia zapisanej konfiguracji.

## Jak zmierzyć wpływ aur na płynność gry

1. Wybierz aurę i opcjonalnie włącz symulację. Poczekaj na załadowanie grafik. Do porównania HD i efektów pikselowych możesz wykonać osobne próby z różnymi grupami w zakładce **Symulacja**.
2. Zostań w jednym miejscu. Wybierz **Diagnostyka → Test A/B → Rozpocznij test**. Przez około 24 sekundy pozostaw ten widok otwarty. Unikaj zmiany powiększenia, rozmiaru okna i innych obciążających czynności.
3. Porównaj obie kolumny. Różnica FPS oznacza wynik z aurami pomniejszony o wynik bez nich. Przy limicie 60 FPS oba odczyty mogą być identyczne. Sprawdź również P95, najdłuższą klatkę i liczbę klatek trwających co najmniej 50 ms.
4. **Kopiuj wynik** kopiuje lokalny raport z warunkami i pomiarami bez nicków, pozycji i identyfikatorów graczy. Jeśli schowek jest niedostępny, użyj Ctrl+C na zaznaczonym tekście. Raport zostaje w pamięci karty do następnej próby lub odświeżenia gry.

Test ma cztery etapy po 6 sekund w kolejności bez aur, z aurami, z aurami, bez aur. Pierwszą sekundę każdego etapu pomija, co daje około 10 sekund pomiaru na wariant. Wariant bez aur pomija przygotowanie i rysowanie warstw aur oraz ramek nicków na mapie. Nie zmienia ustawień, przypisań symulacji, HUD-u ani czatu. Zachowuje załadowane zasoby i wstrzymuje automatyczną zmianę tempa na podstawie FPS do zakończenia próby. Po teście wraca normalne rysowanie.

Ruch własnej postaci, zmiana mapy lub powiększenia, walka, zamknięcie panelu, opuszczenie widoku testu i ukrycie karty przerywają próbę. Test można też przerwać ręcznie. Przy zbyt małej liczbie próbek lub brakujących aurach w trakcie pomiaru program nie wystawia wyniku. Jeśli podczas rysowania wykryje zmianę liczby lub zestawu efektów, oznaczy wynik jako orientacyjny. Na pomiar wpływają także inne elementy gry, pozostałe dodatki i obciążenie komputera. Warto powtórzyć test w tym samym miejscu.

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

Przy co najmniej 16 postaciach pamięć podręczna ramek pozwala odświeżać ozdobę i tekst innych graczy do 10 razy na sekundę. Limit 6 MiB lub 256 wpisów dotyczy tylko tej pamięci. Pozostałe nicki silnik rysuje bezpośrednio. Własny nick zachowuje pełne tempo.

## Jak ładowane są pliki

Instalator ma około 4 KB. Przy uruchomieniu pobiera z GitHuba `main/manifest.json`, a następnie moduł panelu z określonego w nim commita. Każdy moduł i plik WebP przechodzi weryfikację SHA-256 przed użyciem. Manifest z gałęzi `main` jest źródłem zaufania dla wydania.

| Wybór na starcie bez symulacji | Pliki pobierane poza manifestem |
|---|---|
| Brak aury | `dist/lab.js` |
| Aura pikselowa | `dist/lab.js` i `dist/pixel.js` |
| Aura HD | `dist/lab.js`, `dist/hd.js` i dwa pliki WebP wybranej aury |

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

Punktem wejścia jest `createEngine({ loadModule, loadPair, notify })`. Funkcja `loadModule(kind)` dostarcza moduł eksportujący `createRenderer`, a `loadPair(preset, signal)` zwraca zdekodowane obrazy `{ art, name }`. Host może dostarczyć własny sposób ładowania. `createMapAdapter` przyjmuje funkcję `resolve(actor, self)`, która wybiera efekt dla konkretnej postaci. W laboratorium tę decyzję podejmuje lokalny symulator. Przy integracji panel dostarczy własną regułę wyboru, obsługę ustawień i cykl życia. Loader Tampermonkey i panel z katalogu `src/lab` należą do wersji testowej.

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

Skrypt budujący generuje `src/catalog.js`, rejestry `src/auras/hd.js` i `src/auras/pixel.js` oraz moduły w `dist`. Nową aurę dodaj w pliku o nazwie zgodnej z jej unikatowym ID i wybierz wolny numer `order` w grupie. Dla HD dodaj obraz 512 × 512 i ramkę 512 × 128 dla stylu `layers` lub 512 × 110 dla stylu `pieces`. Po zmianie liczby aur zaktualizuj testy katalogu i oczekiwaną listę w teście przeglądarkowym.

Testy korzystają z lokalnych plików wydania i symulacji API klienta oraz Tampermonkey. Zmienna `CHROMIUM` pozwala podać ścieżkę do własnego Chromium. Test diagnostyki sprawdza przebieg prób, przywracanie podglądu, pamięć i kopiowanie wyniku przy sterowanym zegarze. Porównanie czterech klatek każdej aury z wersją 0.7.0 oraz test obciążenia można uruchomić w powłoce Bash.

```sh
git worktree add --detach ../testaura-070 140e088597f111bea950bfa5a7000a9516542aa1
BASELINE=../testaura-070 python tests/browser.py
BASELINE=../testaura-070 CASES="mixed-100 mixed-200 same-200" python tests/crowd.py
BASELINE=../testaura-070 CASES="sizes-200" TRIALS=1 FRAMES=60 python tests/crowd.py
```

Test obciążenia działa w Chromium bez GPU przy symulowanym zegarze 60 Hz. Mierzy czas rysowania całej uproszczonej sceny po rozgrzaniu buforów. Stały zegar ułatwia porównanie przy takim samym przebiegu animacji. Reakcję na spadek FPS sprawdzają osobne testy jednostkowe. Przy porównaniu z wersją 0.6.0 test rozszerza jej suwak liczby postaci wyłącznie w przeglądarce testowej. Wyniki w grze zależą od sprzętu, skali oraz pozostałych elementów mapy.

### Wydanie

1. Zbuduj pliki i zapisz źródła, grafiki oraz `dist` w pierwszym commicie. Przy zmianie loadera zwiększ jego `@version`. Wersja modułów pochodzi z `package.json`.
2. Uruchom `npm run build -- "$(git rev-parse HEAD)"`. Plik `manifest.json` wskaże pierwszy commit i sumy SHA-256 jego plików. Sprawdź, czy ponowna budowa nie zmieniła `dist` ani źródeł.
3. Uruchom `npm test` oraz `python tests/browser.py` z nowym manifestem. Zapisz sam manifest w drugim commicie. Opublikuj oba razem. Przy kolejnych aktualizacjach modułów wystarczy odświeżenie gry po odświeżeniu pamięci podręcznej GitHuba.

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

Wszystkie 17 aur zachowuje grafikę, animacje i ramki z wersji 0.5.0.

Szept Otchłani • Korona Żywiołów • Widmowy Rycerz • Złoty Strażnik • Kryształowa Pustynia • Nocny Władca • Relikwiarz Otchłani • Astralna Korona • Krwawy Księżyc • Smocza Pieczęć • Lodowy Władca • Zegar Wieczności • Feniks Odrodzenia • Serce Burzy • Żniwiarz Cieni • Pradawny Gaj • Widmowy Jeździec

