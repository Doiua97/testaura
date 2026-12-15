# Aura Lab 0.17.0 — kierunek postaci i koszt obrotu

> Poniższe wyniki dotyczą wydania 0.17.0. Od 0.17.2 obracają się wyłącznie aury pikselowe. Aktualne zasady mocowania ogonów i skrzydeł opisuje [README](../README.md#mocowanie-z-osobnymi-warstwami).

## Jak sprawdzić ułożenie

Wybierz **Dziewięć ogonów** i obróć postać w cztery strony. Przy ruchu w górę postać jest zwrócona plecami do gracza. Nasady ogonów widać na plecach, a głowa zasłania wyższą część wachlarza. Gdy postać patrzy na gracza, sylwetka zasłania nasady. Przy ruchu w lewo wachlarz rozciąga się w prawo. Przy ruchu w prawo rozciąga się w lewo. Sprawdź również obrót bez zmiany pola i postój po skręcie.

Adapter mapy czyta `actor.dir`, czyli pole wybierające wiersz postaci w kliencie NI. Obsługuje S, W, E, N oraz odpowiadające im wiersze 0–3. Bez tego pola porównuje kolejne współrzędne świata `rx` i `ry`. Na postoju może skorzystać ze zmiany `d.dir`. Przesuwanie kamery nie steruje kierunkiem. Każda postać ma własny kierunek, także gdy inni korzystają z identycznej animacji. Za wybór wzoru nadal odpowiada host.

| Rodzaj efektu | Zasada rysowania |
|---|---|
| Dziewięć ogonów | Własna geometria profilu dla dziewięciu krzywych. Lewy i prawy widok korzystają z jednego bufora. |
| Ćma księżycowa i Skarabeusz słońca | Dwie strony skrzydeł składają się po jednej stronie sylwetki. Księżyc i słońce pozostają całe. |
| Pozostałe efekty pikselowe i HD | Wspólny rzut 2D osadzony przy stopach. Przy patrzeniu w górę obraz jest odbity w poziomie. Widok z boku zawęża efekt i przesuwa górną część za plecy. Przy symetrycznej grafice różnica przód–tył może być subtelna. |

Rzut 2D nie odtwarza niewidocznej strony płaskiej grafiki HD. Położenie nicku, obrys postaci, zegar animacji, priorytet własnej postaci oraz skale działają jak wcześniej. Wszystkie pliki WebP pozostają bez zmian.

## Dodawanie wzoru na plecach

1. W definicji pikselowej ustaw `mount: { profile: true }`. Jeśli wzór korzysta z pierścienia pod stopami, podaj też `ground` z promieniem i wywołuj `under(preset.mount.ground)` w tylnej warstwie. Pozostałe elementy tej warstwy silnik traktuje jako przymocowane do postaci. W przedniej zostaw niezależne cząsteczki. Wzory otaczające całą postać korzystają z domyślnego rzutu bez `mount`.
2. Gdy pędzel przekazuje `profile`, narysuj widok postaci patrzącej w lewo. Umieść końcówki za plecami po dodatniej stronie osi X. Silnik wykona odbicie na drugi bok. Zachowaj miejsce na głowę. Oddziel element nad głową od rozkładanych części wzoru. Przy patrzeniu na północ podział przechodzi na wysokości 55% postaci od stóp.
3. Nie umieszczaj identyfikatorów wzorów w silniku. Zostaw wyliczanie rozmiarów narzędziu budującemu. Dodatkowe bufory mają własny punkt zaczepienia i zapas. Dla efektu wystającego poza typowy obszar sprawdź również skrajne fazy animacji. Test obwiedni używa innych chwil niż generator.
4. Uruchom testy opisane w README. W `tests/directions.js` sprawdź pozycję mocowania, głowę i symetrię profilu również przy ponownym użyciu tego samego wzoru w jednej klatce. Kontrola obrazu względem poprzedniej wersji dotyczy oryginalnego ustawienia przodem.

## Co kosztuje obrót

Bufory powstają na żądanie dla wzoru i potrzebnego ujęcia. Postacie zwrócone w przeciwne strony mogą współdzielić animację. Kierunek nie zmienia klucza grafik HD. Przy różnych kierunkach mocowania mogą równocześnie pracować wariant podstawowy, tył, profil i podłoże. Po około 2,4 s od wykrycia bezczynności silnik usuwa nieużywane warianty podczas okresowego przeglądu.

W próbie z czterema postaciami zestaw lisich ogonów zajmował 220 416 B przodem, 370 176 B przy wszystkich kierunkach i ponownie 220 416 B po zwolnieniu wariantów. Pierwszy prototyp z pełnymi wymiarami każdego ujęcia potrzebował 484 864 B. Liczby dotyczą buforów RGBA bez obrysu, sterty JS i pamięci sterownika.

W Chromium z wymuszonym programowym SwiftShader cztery jednoczesne kierunki ujawniły skoki dostrzegalne dopiero w odstępach między klatkami. W dwóch próbach po 96 klatek przy `requestAnimationFrame` średni odstęp dla czterech kierunków wyniósł 43,7 i 49,1 ms. Po ustawieniu `willReadFrequently` wyłącznie na małych buforach mocowania i profilu wyniósł 18,2 i 24,0 ms. To wskazówka dla przeglądarki, która może zwiększyć koszt JS i kopiowania. Nie wymusza odczytu pikseli w grze. Wyniki pochodzą z emulacji i wymagają weryfikacji na sprzęcie gracza. Rozszerzenie tej wskazówki na całą rodzinę pikselową zmieniłoby także koszt dotychczasowych ujęć na urządzeniach ze sprzętową akceleracją.

## Próby wspólnego pędzla

Przy grubości jednego piksela pędzel może jednocześnie łączyć dwa ciągi sąsiednich pikseli tego samego koloru. Kolejne odwiedziny półprzezroczystego punktu nadal mają osobne pokrycie. Przesunięcia całkowite i odbicia zachowują siatkę. Przy obrotach i skalowaniu ułamkowym pozostaje rysowanie z zachowaniem kolejności operacji.

| Wariant badany w Chromium | Średnia liczba fillRect na parę, 20 wzorów | Dziewięć ogonów |
|---|---:|---:|
| 0.16.0 | 805,41 | 2183,75 |
| Jeden ciąg z osobnymi powtórzeniami | 806,65 | 2200,50 |
| Dwa ciągi i transformacje zachowujące siatkę, wybrany wariant | 793,73 | 2111,67 |
| Dwa ciągi i buforowane elipsy Path2D | 704,00 | 2111,67 |

Wariant z elipsami wymagał dodatkowych ścieżek i przełożył część pracy na `fill`. W osobnej serii dla 200 postaci mediana średnich wzrosła z 4,48 do 4,62 ms, a P95 z 6,3 do 6,7 ms. W sześciu przebiegach porównania wybranego pędzla średni koszt nowej pary po uśrednieniu po wzorach i wybraniu mediany przebiegów zmienił się z 0,454 do 0,438 ms. Przy 200 postaciach w tej serii wartości wyniosły 4,71 i 4,68 ms. To mała różnica. Oddzielny test chodu jednej postaci pikselowej z odczytem kontrolnym dał 0,452 i 0,465 ms. Dane nie uzasadniają obietnicy wzrostu FPS. Szept głębin pozostał przy 1745 wywołaniach na parę. Próby pędzla dotyczyły ustawienia przodem.

## Jak odczytać diagnostykę

W **Diagnostyka → Silnik** użyj **Start, obroty i WebGL 2** lub **Pełny test silnika**. Po zakończeniu wybierz **Kopiuj raport**.

- Pierwsze spotkanie mierzy dwa układy HD, wzór pikselowy i powrót do pierwszego wzoru. Odczyt pliku obejmuje kontrolę SHA-256. Dekodowanie obejmuje utworzenie obrazu i oczekiwanie na `decode()`. Import i grafiki mogą się ładować jednocześnie. Wartość „gotowy” dotyczy zasobów. Przeglądarka może wykorzystać plik zapisany wcześniej. Test nie czyści jej pamięci podręcznej.
- Obrót porównuje identyczny ruch czterech postaci przy jednym kierunku i przy czterech różnych kierunkach. Po 12 klatkach rozgrzewki mierzy 96 klatek, zmieniając ustawienie co 12. W raporcie zestaw czas JS z P95 odstępu między wywołaniami klienta. Stare 15 scen tłumu i cztery spotkania nadal mierzą ustawienie przodem, co pozwala porównać je z 0.16.0.
- Próba WebGL 2 zestawia rysowanie 256 i 2048 prostokątów w Canvas 2D z jednym wywołaniem instancjonowanym i kopiowaniem do Canvas 2D. Obie metody dostają te same współrzędne. Pomiar obejmuje przekazanie danych do WebGL. Kontrola pikseli ostatniej pary jest poza pomiarem. Program działa wyłącznie w diagnostyce, a po przerwaniu lub zakończeniu zwalnia prywatny kontekst. Utworzenie kontekstu może powodować przerwę na słabszym urządzeniu. Brak WebGL 2 nie blokuje pozostałych pomiarów.
- Test prostokątów używa jednego koloru z przezroczystością. Zgodność ostatniej pary nie dowodzi zgodności gradientów, obrysów ani całej animacji. Czas wysłania poleceń JS nie wyznacza czasu zakończenia pracy GPU.

Opis interfejsów zawierają [drawArraysInstanced](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext/drawArraysInstanced) i [drawImage](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/drawImage).
