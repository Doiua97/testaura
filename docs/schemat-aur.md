# Jak dodać aurę do Aura Lab

Każda aura ma jeden plik w `src/auras/pixel/` albo `src/auras/contour/`. Obie rodziny korzystają ze wspólnego zegara, obsługi widoczności i buforów. Silnik pobiera aktualną klatkę stroju, śledzi kierunek i rysuje obrys. Autor wybiera wygląd i opisuje ruch ozdób.

## Pierwszy wzór

Po `npm ci` uruchom jedno z poleceń, podstawiając wolne ID i nazwę.

```sh
npm run aura:new -- p52 "Gwiezdny pył"
npm run aura:new -- c14 "Jadeitowa zima"
```

Generator zapisze odpowiednio `src/auras/pixel/p52.js` lub `src/auras/contour/c14.js`. Chroni istniejący plik przed nadpisaniem. Podane identyfikatory są przykładami. Szablon daje działającą kompozycję startową. Dopasuj paletę, układ i animację przed wydaniem.

| Element | Gdzie go określić | Co robi silnik |
| --- | --- | --- |
| Tożsamość | `preset` | Rejestruje wzór, przekazuje paletę do HUD-u, dymku i autoryzowanych elementów czatu. |
| Sylwetka i ozdoby | `draw` i opcjonalne `preset.mount` albo `scenery.decoration` | Śledzi pozę, tworzy obrys i układa warstwy względem postaci. |
| Podłoże | `scenery.ground` | Rysuje je przy stopach każdego widocznego posiadacza. |
| Atmosfera | `scenery.motion` i `motif` albo `scenery.sky` | Wybiera tylko efekt własnej postaci. Przy braku własnej aury pozostawia mapę bez atmosfery. |

## Efekty dynamiczne

Wybierz mechanizmy podczas tworzenia wzoru. Każde polecenie poniżej tworzy osobny przykład. Użyj wolnego ID.

```sh
npm run aura:new -- p52 "Gwiezdny pył" --effects=all
npm run aura:new -- c14 "Jadeitowa zima" --effects=trail,orbit,companion
```

Generator wpisuje domyślne wartości do `preset.effects`. W tym samym pliku możesz je zmienić, dodać kolejne efekty lub usunąć zbędne sekcje. Bez opcji `--effects` powstaje zwykły szablon. Jeżeli usuwasz ostatni efekt, usuń również pole `effects`.

| Mechanizm | Zachowanie | Ustawienia |
| --- | --- | --- |
| `trail` | Zanikający ślad na podłożu. Znaki pojawiają się co określony dystans, także przy zmianie prędkości. | `shape` spark, frost lub petal · `spacing` 4–32 px · `life` 0,12–2 s · `count` 1–24 |
| `inertia` | Dwie wstęgi odchylają się po skręcie i płynnie wracają po zatrzymaniu. | `length` 8–42 px · `response` 0,04–0,6 s |
| `stages` | Ruch, fala po zatrzymaniu, postój i dłuższy odpoczynek. W ruchu przyspiesza też orbita, jeśli występuje. | `idleAfter` 1–60 s · `stopDuration` 0,2–1 s, krócej niż `idleAfter` |
| `orbit` | Obiekty przechodzą za postacią i przed nią. Zmieniają rozmiar wraz z głębią. | `shape` crystal, blade lub star · `count` 1–8 · `radius` 16–56 px · `speed` 0,15–6 rad/s |
| `companion` | Ptak lub ognik podąża za graczem. Po bezruchu zbliża się do ramienia. | `shape` bird lub wisp · `distance` 20–48 px · `side` left lub right |
| `atmosphere` | Ruch właściciela wzmacnia podmuchy lub gwiazdy nad jego mapą. | `shape` wind lub stars · `strength` 0,1–1 |
| `transform` | Okresowe pojawienie się feniksa lub rozkwit lotosu. W trakcie przemiany orbita rozszerza się, jeśli występuje. | `shape` phoenix lub lotus · `period` 4–120 s · `duration` 1–6 s, krócej niż `period` |

Przykład pola w obiekcie `preset` dla obu rodzin aur

```js
effects: {
  trail: { shape: 'frost', spacing: 8, life: 0.7, count: 10 },
  orbit: { shape: 'crystal', count: 4, radius: 32, speed: 1.5 },
  companion: { shape: 'wisp', distance: 30, side: 'right' },
},
```

Wypełnij wszystkie ustawienia wybranego mechanizmu. Liczba obiektów musi być całkowita. Wartości dziesiętne w kodzie zapisuj z kropką. Generator i `npm run aura:check` korzystają z [tej samej specyfikacji](../tools/effects.mjs).

Szablon z kompletem efektów tworzy opcja `--effects=all`. Paleta pochodzi z `preset`. Podstawowy wygląd mapy nadal opisuje `scenery`. Reakcja na ruch uzupełnia tę atmosferę tylko u właściciela. Wyłączenie podłoża ukrywa ślad i falę przy stopach. Tryb samego obrysu pomija wszystkie siedem efektów.

Silnik śledzi pozycję na mapie, więc przesunięcie kamery nie rysuje śladu. Po teleportacji, utracie widoczności lub zmianie wzoru zaczyna nową historię. Korzystaj ze wspólnego zegara i atlasu. Unikaj osobnych pętli animacji, odczytu pikseli i tworzenia płócien przy każdym kroku. W diagnostyce wybierz symulację A/B, aby zobaczyć także koszt warstw zależnych od ruchu. Profil pary warstw mierzy tylko wzór podstawowy.

## Warstwy żywych aur

Wzory p42–p51 używają `preset.art = true` i `scenery.ground = "authored"`. Przykładem jest [Żar feniksa](../src/auras/pixel/p42.js). Zachowaj pięć kolorów palety. Pole `c` wyznacza kolor wiodący nicku i kolorowy pas ramki dymku. Pola `motif`, `motion`, `tint` i `accent` opisują atmosferę właściciela.

Funkcja `draw(z, pass, kit)` otrzymuje współrzędne względne. Początek leży 22 px nad stopami, w punkcie (56, 56) powierzchni 112 × 102 px. Warstwę `ground` rysuj pod postacią, `back` za nią, a `front` przed nią. Jeśli detal podłoża musi przechodzić przed innym elementem, uzależnij jego widoczność od `z.ground`. Silnik dodaje wspólny blask, ślad ruchu, falę po zatrzymaniu, cień, obrys i iskry.

Korzystaj z czasu `z.t`, wektora ruchu `z.dx` i `z.dy`, flag `z.m`, `z.side`, `z.back` i siły impulsu `z.v`. W spoczynku `z.p` rośnie do 1,8 s i pozostaje na tej wartości do kolejnego impulsu. Używaj narzędzi [pixel-kit](../src/effects/pixel-kit.js). Warstwy są współdzielone, więc unikaj losowości zależnej od kolejności rysowania i stanu przechowywanego w module wzoru.

W kolekcji 0.37.0 pole `live` wybiera jedną z dziesięciu zatwierdzonych kompozycji. Wspólny zegar udostępnia `z.act.run` (przejście między postojem i ruchem), `bend` (impuls po skręcie) i `q` (od −1 poza animacją do zakresu 0–1 w jej trakcie). Podczas zmiany kierunku zachowaj historię ruchu. Przy zmianie mapy, teleportacji lub zmianie wzoru rozpocznij nową.

Pięści Tytana, Widmo błyskawicy i Duch Pradawnej Bestii korzystają z bezpośredniego rysowania w [living.js](../src/effects/living.js). Punktem odniesienia są tam stopy. Pozostałe siedem wzorów łączy [wspólne warstwy](../src/effects/living-art.js) z efektami w układzie stóp. W [living.js](../src/engine/living.js) historia przechowuje tylko próbki współrzędnych mapy i odwołania do klatek potrzebnych dla powidoków. Własną atmosferę wybiera adapter mapy.

## Rozmiar bazowy

Każdy wzór pikselowy ma w `preset` dodatnią liczbę `baseScale` wyrażoną w procentach. Generator wpisuje `100`. Dla Dziewięciu ogonów wartość wynosi `85`. Rozmiar ustawiaj w definicji wzoru, a w funkcjach rysujących korzystaj z transformacji przekazanej przez silnik.

Przy standardowej klatce 32 × 48 suwak 100% daje rozmiar bazowy. Dla bazy 85 i suwaka 90 wynik wynosi 76,5%. Adapter mapy uwzględnia rozmiar postaci i stosuje ten sam mnożnik do ozdoby, podłoża oraz sprawdzania widoczności. Obrys zachowuje rozmiar klatki stroju, a atmosferę wyznacza obszar mapy. Adapter przydziałów z panelu używa neutralnej wartości suwaka 100%.

## Dane wspólne

Eksportuj `preset` i `scenery`. Nazwa pliku odpowiada `preset.id`. Identyfikatory p02–p41 i c07–c13 są wycofane. Nowym wzorom klasycznym nadawaj ID od p52. Stałe ID zachowaj przy zmianie nazwy, bo korzystają z niego zapisane ustawienia i przypisania. Pole `kind` to `pixel` dla p01, p42… lub `contour` dla c07, c08… Kolory zapisuj jako `#RRGGBB`. Silnik sam dodaje przezroczystość.

- `name` to nazwa w panelu. Paleta zawiera `c` (główny), `light` (światło), `metal`, `alt` i `dark`.
- W klasycznych aurach `order` to unikalny numer od zera. Generator wybiera kolejny.
- W konturowych podaj też `accent` i unikalną nazwę sceny `scene`. Kolejność wynika z numeru ID. Pole `scene` opisuje efekt w panelu, a `sky` wybiera animację.

## Klasyczna aura pikselowa

Przykład z [Dziewięciu ogonów](../src/auras/pixel/p01.js). Jedna definicja łączy motyw ognia na mapie i dziewięć ogników na podłożu.

```js
export const scenery = {
  ground: 'sun', motif: 'flame', count: 9,
  tint: '#400e29', accent: '#ffae35', motion: 'rise',
};
```

| Pole | Dostępne elementy |
| --- | --- |
| `ground` | authored, sun, pool, storm, fold, void, compass, mirror, crater, moon, grove, festival, rose, seal, chord, tide, deck, wake, forge, scarab, gate |
| `motif` | oni, whale, palm, catlamp, cobra, note, wolf, quasar, sunburst, snow, sword, leaf, cog, iris, flame, fish, bolt, crane, eclipse, compass, shard, comet, moth, cap, lamp, rose, charm, prism, jelly, card, ship, hammer, wing, gate |
| `motion` | rise, shoal, strike, fly, orbit, chart, drift, shower, spore, lantern, petal, chime, deep, deal, fleet, spark, solar, dream, aurora |
| `count` | Dodatnia liczba całkowita dla gotowego podłoża. Pomiń przy `authored`. |
| `tint`, `accent` | Kolor tła i akcent wspólne dla podłoża i atmosfery. |

Eksportuj synchroniczną funkcję `draw(brush)`. Czas `t` otrzymujesz w sekundach. `front === false` rysuje za postacią, `true` przed postacią. Punkt (0, 0) jest przy stopach, wartości ujemne Y kierują się ku głowie. Używaj narzędzi [pędzla](../src/effects/pixel.js), np. `star`, `ring`, `path`, `poly`, `glow`. Kolory `C`, `H`, `D` pochodzą z palety. Warstwy mogą powstawać osobno, w zmiennej kolejności, a gotową klatkę może dostać wielu graczy. Pozycje wyznaczaj z czasu i stałych parametrów.

| Zastosowanie | Wzór odniesienia | Ustawienia |
| --- | --- | --- |
| Efekt wokół gracza | Szablon klasyczny | Pomiń `mount`. Silnik dopasuje widok boczny i odbicie. |
| Osobny profil | Szablon klasyczny | `mount: { profile: true }`. W `draw` obsłuż `profile`. |
| Ozdoba na biodrach | [Dziewięć ogonów](../src/auras/pixel/p01.js) | `back.nearOnly` pozwala zasłonić postać widzianą od tyłu. |
| Skrzydła z ozdobą nad głową | Szablon klasyczny | `back.overhead` rozdziela ozdobę nad głową i skrzydła. Obsłuż `backLayer` o wartości `far` lub `near`. |

`mount.back.pivot` jest odległością zaczepu od początku grafiki w pikselach w górę. `height` i opcjonalne `side` to ułamki wysokości postaci od 0 do 1. `nearOnly` i `overhead` wzajemnie się wykluczają. `mount.ground` określa promień lokalnej poświaty `under` w buforze 88 × 88. Dodatkowe podłoże mapy ma osobną warstwę 144 × 72.

## Aura konturowa

Wybierz po jednej wartości z każdej kolumny. Możesz łączyć elementy różnych wierszy. Każde podłoże zachowuje własne wymiary, a ozdoby i atmosfery zachowują własne barwy artystyczne. Zmiana palety nicku nie przebarwia automatycznie całej sceny.

| Przykład | Podłoże `ground` | Sylwetka `decoration` | Atmosfera `sky` |
| --- | --- | --- | --- |
| Smok z jadeitu (archiwalna) | palace | dragon | jade |
| Spojrzenie Otchłani (archiwalna) | rift | gaze | abyss |
| Korona szronu (archiwalna) | winter | frost | ice |
| Jedwabne sny (archiwalna) | garden | silk | garden |
| Przysięga serafina (archiwalna) | holy | seraph | light |
| Książę nocy (archiwalna) | blood | nocturne | night |
| Lotos zimowej zorzy (archiwalna) | winter | silk | ice |

Przykładowe połączenie lodowego podłoża, motyli i jadeitowej atmosfery

```js
export const scenery = { ground: 'winter', decoration: 'silk', sky: 'jade' };
```

## Wspólne zasady wydajności

- Zostaw silnikowi odczyt klatki 32 × 48, kierunek, przesunięcie obrysu, rytm animacji, nakładanie atmosfery i zwalnianie pamięci. Nie kopiuj postaci ani całej mapy.
- Raz przygotuj stałe punkty i tabele. Do buforów roboczych używaj `scratch`, do wspólnego ruchu `motion`. Nie przechowuj parametrów konkretnego gracza w module aury.
- Unikaj `Math.random()`, osobnych zegarów, pobrań i tworzenia płócien w klatce. Zachowuj kolejność półprzezroczystych warstw. Przed połączeniem rysowań porównaj obraz.
- Zupełnie nowy kształt dodaj raz jako nazwany element w [scenery](../src/effects/scenery/) lub [map](../src/effects/map/). Dla nowego elementu klasycznego rozszerz też listę `parts` w [walidatorze](../tools/aura-schema.mjs). Kolejne aury mogą wybierać go po nazwie. [Szczegóły atlasu i animacji](../README.md#tworzenie-kolejnych-efektów).

## Kontrola przed wydaniem

1. `npm run aura:check` sprawdza definicje, dostępność części konturowych i próbki geometrii klasycznych warstw oraz póz bez zapisu plików. Przy błędzie popraw wskazane pole lub geometrię.
2. `npm run build` wykonuje tę samą kontrolę i generuje katalog, rejestry, powiązania motywów, wymiary i moduły. Pliki z nagłówkiem `Generated by npm run build` są odtwarzane przy każdej budowie.
3. Po przygotowaniu manifestu według [procedury wydania](../README.md#wydanie) uruchom `npm test`. Testy przeglądarkowe `browser.py`, `directions.py`, `map_effects.py`, `scenery.py` i `scenery_crowd.py` w katalogu `tests` sprawdzają panel, warstwy, kierunki i atmosferę właściciela.
4. Sprawdź ruch i zatrzymanie we wszystkich kierunkach, czytelność postaci, scenę z kilkoma kopiami tej samej aury oraz przełączenie na brak aury. Walidacja wykrywa błędy konstrukcji, lecz nie ocenia estetyki ani wszystkich możliwych chwil animacji.

## Kierunek i woda w warstwach Arkana od 0.35.0

- Czytaj `z.dx`, `z.dy`, `z.face`, `z.side`, `z.back` i `z.dir` tam, gdzie zmieniają rysunek. Odczyt wszystkich składowych na początku funkcji niepotrzebnie ogranicza współdzielenie. Silnik sam sprawdza, dla których kierunków odczytane wartości są identyczne. Używaj publicznych właściwości obiektu pozy bez kopiowania go operatorem spread.
- Główne podłoże rysuj w przebiegu `ground`. Adapter mapy stosuje zanurzenie i przezroczystość przy nakładaniu tego bufora. W przebiegach `back` i `front` fragmenty przy stopach zapisuj jako `if (z.ground) kit.floor(z, () => { /* rysowanie */ });`. Nie stosuj tego drugi raz w przebiegu `ground`.
- Łączenie nieprzezroczystych próbek łuku wymaga siatki pikseli. Korzystaj z `at` i `mirror` do zmiany położenia. Pod obrotem o dowolny kąt użyj ścieżki z dokładną kolejnością próbek.

## Ponowne użycie warstw od 0.36.0

- Wzór Arkana może deklarować `staticGround: true`, gdy obraz całego przebiegu `ground` podczas postoju jest stały. Nie używaj tej flagi dla animacji, pulsowania, reakcji po zatrzymaniu lub zmian palety w czasie. Zmiany kierunku są sprawdzane oddzielnie. Wspólny ślad w ruchu nadal jest animowany. Test w `tests/pixel-operations.test.mjs` porównuje polecenia w czterech kierunkach i różnych chwilach.
- Używaj `kit.rotate(kąt)` wewnątrz `kit.at`, aby silnik wyłączył łączenie próbek na czas obrotu. Używaj kolorów w formacie `#rrggbb` dla nieprzezroczystych linii. Nie zaokrąglaj ruchomych poświat w celu dopasowania do pamięci gradientów.
