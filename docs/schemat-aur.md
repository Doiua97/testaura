# Jak dodać aurę do Aura Lab

Każda aura ma jeden plik w `src/auras/pixel/` albo `src/auras/contour/`. Obie rodziny korzystają ze wspólnego zegara, obsługi widoczności i buforów. Silnik pobiera aktualną klatkę stroju, śledzi kierunek i rysuje obrys. Autor wybiera wygląd i opisuje ruch ozdób.

## Pierwszy wzór

Po `npm ci` uruchom jedno z poleceń, podstawiając wolne ID i nazwę.

```sh
npm run aura:new -- p21 "Gwiezdny pył"
npm run aura:new -- c13 "Jadeitowa zima"
```

Generator zapisze odpowiednio `src/auras/pixel/p21.js` lub `src/auras/contour/c13.js`. Chroni istniejący plik przed nadpisaniem. Podane identyfikatory są przykładami. Szablon daje działającą kompozycję startową. Dopasuj paletę, układ i animację przed wydaniem.

| Element | Gdzie go określić | Co robi silnik |
| --- | --- | --- |
| Tożsamość | `preset` | Rejestruje wzór, przekazuje paletę do HUD-u, dymku i autoryzowanych elementów czatu. |
| Sylwetka i ozdoby | `draw` i opcjonalne `preset.mount` albo `scenery.decoration` | Śledzi pozę, tworzy obrys i układa warstwy względem postaci. |
| Podłoże | `scenery.ground` | Rysuje je przy stopach każdego widocznego posiadacza. |
| Atmosfera | `scenery.motion` i `motif` albo `scenery.sky` | Wybiera tylko efekt własnej postaci. Przy braku własnej aury pozostawia mapę bez atmosfery. |

## Dane wspólne

Eksportuj `preset` i `scenery`. Nazwa pliku odpowiada `preset.id`. Stałe ID zachowaj przy zmianie nazwy, bo korzystają z niego zapisane ustawienia i przypisania. Pole `kind` to `pixel` dla p01, p02… lub `contour` dla c07, c08… Kolory zapisuj jako `#RRGGBB`. Silnik sam dodaje przezroczystość.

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
| `ground` | sun, pool, storm, fold, void, compass, mirror, crater, moon, grove, festival, rose, seal, chord, tide, deck, wake, forge, scarab, gate |
| `motif` | flame, fish, bolt, crane, eclipse, compass, shard, comet, moth, cap, lamp, rose, charm, prism, jelly, card, ship, hammer, wing, gate |
| `motion` | rise, shoal, strike, fly, orbit, chart, drift, shower, spore, lantern, petal, chime, deep, deal, fleet, spark, solar, dream |
| `count` | Dodatnia liczba całkowita. Obecne podłoża mają od 2 do 9 symboli. |
| `tint`, `accent` | Kolor tła i akcent wspólne dla podłoża i atmosfery. |

Eksportuj synchroniczną funkcję `draw(brush)`. Czas `t` otrzymujesz w sekundach. `front === false` rysuje za postacią, `true` przed postacią. Punkt (0, 0) jest przy stopach, wartości ujemne Y kierują się ku głowie. Używaj narzędzi [pędzla](../src/effects/pixel.js), np. `star`, `ring`, `path`, `poly`, `glow`. Kolory `C`, `H`, `D` pochodzą z palety. Warstwy mogą powstawać osobno, w zmiennej kolejności, a gotową klatkę może dostać wielu graczy. Pozycje wyznaczaj z czasu i stałych parametrów.

| Zastosowanie | Wzór odniesienia | Ustawienia |
| --- | --- | --- |
| Efekt wokół gracza | [Taniec karpi](../src/auras/pixel/p02.js) | Pomiń `mount`. Silnik dopasuje widok boczny i odbicie. |
| Osobny profil | [Ćma księżycowa](../src/auras/pixel/p09.js) | `mount: { profile: true }`. W `draw` obsłuż `profile`. |
| Ozdoba na biodrach | [Dziewięć ogonów](../src/auras/pixel/p01.js) | `back.nearOnly` pozwala zasłonić postać widzianą od tyłu. |
| Skrzydła z ozdobą nad głową | [Skarabeusz słońca](../src/auras/pixel/p19.js) | `back.overhead` rozdziela ozdobę nad głową i skrzydła. Obsłuż `backLayer` o wartości `far` lub `near`. |

`mount.back.pivot` jest odległością zaczepu od początku grafiki w pikselach w górę. `height` i opcjonalne `side` to ułamki wysokości postaci od 0 do 1. `nearOnly` i `overhead` wzajemnie się wykluczają. `mount.ground` określa promień lokalnej poświaty `under` w buforze 88 × 88. Dodatkowe podłoże mapy ma osobną warstwę 144 × 72.

## Aura konturowa

Wybierz po jednej wartości z każdej kolumny. Możesz łączyć elementy różnych wierszy. Każde podłoże zachowuje własne wymiary, a ozdoby i atmosfery zachowują własne barwy artystyczne. Zmiana palety nicku nie przebarwia automatycznie całej sceny.

| Przykład | Podłoże `ground` | Sylwetka `decoration` | Atmosfera `sky` |
| --- | --- | --- | --- |
| [Smok z jadeitu](../src/auras/contour/c07.js) | palace | dragon | jade |
| [Spojrzenie Otchłani](../src/auras/contour/c08.js) | rift | gaze | abyss |
| [Korona szronu](../src/auras/contour/c09.js) | winter | frost | ice |
| [Jedwabne sny](../src/auras/contour/c10.js) | garden | silk | garden |
| [Przysięga serafina](../src/auras/contour/c11.js) | holy | seraph | light |
| [Książę nocy](../src/auras/contour/c12.js) | blood | nocturne | night |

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
