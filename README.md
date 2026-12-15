# Aura Lab 0.6.0 — Margonem NI

Lokalne laboratorium 37 animowanych aur. Repozytorium pozostaje niezależne od panelu Doiua Addons i Cloudflare.

## Instalacja i ustawienia

1. [Zaktualizuj Aura Lab w Tampermonkey](https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js). Wybierz aktualizację istniejącego skryptu. Przy przejściu z 0.5.0 Tampermonkey może poprosić o dostęp do `raw.githubusercontent.com`.
2. Odśwież grę i otwórz **✦ Aury**. Dodatek odczytuje poprzedni wybór, skalę, ustawienia nicku i pozycję panelu z klucza `aura-lab`. Przycisk i nagłówek okna można przeciągać. Menu Tampermonkey pozwala przywrócić przycisk.
3. W **Aurach** wybierz efekt z grupy HD lub pikselowej, ustaw wielkość od 65 do 145% i położenie ramki. Opcja **Brak aury** wyłącza efekt własnej postaci.
4. W **Symulacji** możesz przypisać aury maksymalnie 32 innym graczom z listy rysowania klienta. Dostępne są aury losowe, tylko HD, tylko pikselowe lub takie jak Twoja. Przypisania są lokalne i nie opisują ustawień tych osób. Po odświeżeniu symulacja jest wyłączona.
5. **Diagnostyka** pokazuje częstotliwość klatek klienta, czas obsługi aur w JavaScript, liczbę rysowanych postaci, bufory, ładowanie i błędy. Wartość w MiB szacuje rozmiar zdekodowanych tekstur HD. Pomija dodatkowe bufory przeglądarki i GPU.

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

Jeden callback klienta obsługuje wszystkie postacie. Dla tej samej aury silnik współdzieli warstwy animacji przy zgodnych parametrach rysowania. Przelicza je do 30 razy na sekundę. Każdy renderer ma limit 24 zestawów buforów. Kolejka obsługuje do trzech kompletów grafik jednocześnie, anuluje zbędne pobrania i trzyma maksymalnie trzy nieaktywne komplety w zapasie. Po zmianie mapy zostaje komplet własnej aury, a poprzednie bufory i zasoby pozostałych postaci są zwalniane.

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
```

Skrypt budujący generuje `src/catalog.js`, rejestry `src/auras/hd.js` i `src/auras/pixel.js` oraz moduły w `dist`. Nową aurę dodaj w pliku o nazwie zgodnej z jej unikatowym ID i wybierz wolny numer `order` w grupie. Dla HD dodaj obraz 512 × 512 i ramkę 512 × 128 dla stylu `layers` lub 512 × 110 dla stylu `pieces`. Po zmianie liczby aur zaktualizuj testy katalogu i oczekiwaną listę w teście przeglądarkowym.

Testy korzystają z lokalnych plików wydania i symulacji API klienta oraz Tampermonkey. Zmienna `CHROMIUM` pozwala podać ścieżkę do własnego Chromium. Dodatkowe porównanie czterech klatek każdej aury z wersją 0.5.0 można uruchomić w powłoce Bash.

```sh
git worktree add --detach ../testaura-050 9c4e936dd79fcd9498870a084832812dbf004333
BASELINE=../testaura-050 python tests/browser.py
```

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

