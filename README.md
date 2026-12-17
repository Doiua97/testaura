# Aura Lab 0.17.3 — Margonem NI

Lokalne laboratorium 37 animowanych aur. Repozytorium pozostaje niezależne od panelu Doiua Addons i Cloudflare. Wybór wzoru, symulacja i testy są przeznaczone dla laboratorium. Docelowy panel DA będzie dostarczać przypisania. Dostęp do katalogu zależy od decyzji po stronie panelu.

[Wydanie 0.17.0](docs/optymalizacja-017.md) dodaje obsługę kierunku postaci, usprawnienia pędzla oraz test obrotów, ładowania i WebGL 2. [Poprzednie wydanie](docs/optymalizacja-016.md) opisuje rozmiary warstw pikselowych, współdzielone obrysy i testy spotkań.

**W 0.17.3 zmienił się wyłącznie tylny widok Dziewięciu ogonów.** Gdy postać stoi lub idzie tyłem do gracza, wszystkie dziewięć ogonów tworzy jeden wachlarz na jej plecach. Środkowe ogony mogą zasłonić sylwetkę, w tym głowę. Widok od przodu, oba profile i pozostałe 36 aur zachowują wygląd z 0.17.2.

Od 0.17.2 wszystkie 17 aur HD zachowuje stałą orientację. Tak jak w 0.16.0 efekt podąża za postacią i animuje się niezależnie od kierunku marszu. Przy skręcie nie ma odbicia, przechyłu ani zwężenia. Dotyczy to również pozostałych postaci na mapie. Skala HD pozostaje na poziomie 70%.

Obroty dotyczą aur pikselowych. Dwa wzory korzystają z mocowania zależnego od wysokości postaci.

- **Dziewięć ogonów** wyrasta tuż nad stopami. Dla postaci o wysokości 48 px nasada znajduje się 6 px nad punktem oparcia stóp. Suwak skali zmienia rozmiar wachlarza przy stałym punkcie mocowania. Skrajne ogony unoszą się łukiem nad ziemią.
- **Skarabeusz słońca** rozkłada skrzydła ze wspólnego punktu na środku pleców. Z boku oba skrzydła składają się za sylwetką. Symbol słońca pozostaje nad głową.

## Instalacja i ustawienia

**Masz loader 0.6.0?** Odśwież grę. W oknie **✦ Aury** zobaczysz numer silnika 0.17.3. Wersja instalatora w Tampermonkey pozostaje 0.6.0. Przy pierwszej instalacji lub starszym skrypcie wykonaj poniższe kroki.

1. [Zaktualizuj Aura Lab w Tampermonkey](https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js). Wybierz aktualizację istniejącego skryptu. Przy przejściu z 0.5.0 Tampermonkey może poprosić o dostęp do `raw.githubusercontent.com`.
2. Odśwież grę i otwórz **✦ Aury**. Dodatek odczytuje poprzedni wybór, skalę, ustawienia nicku i pozycję panelu z klucza `aura-lab`. Przycisk i nagłówek okna można przeciągać. Menu Tampermonkey pozwala przywrócić przycisk.
3. W **Aurach** wybierz efekt i położenie ramki. Skala HD zawsze wynosi **70%** dla własnej postaci i pozostałych graczy. Suwak 65–145% dotyczy tylko podglądu aur pikselowych. Wcześniejsza wartość suwaka pozostaje zapisana dla tej grupy. Opcja **Brak aury** wyłącza efekt własnej postaci.
4. Włącz **Symulację**, aby podejrzeć aury innych graczy. Prawy koniec suwaka oznacza **Wszyscy widoczni gracze**. Pozostałe pozycje pozwalają ręcznie wybrać limit od 1 do 200 innych graczy. Dostępne są aury losowe, tylko HD, tylko pikselowe lub takie jak Twoja. Przypisania są lokalne i nie opisują ustawień tych osób. Po odświeżeniu symulacja jest wyłączona.
5. W **Diagnostyce** wybierz **Na żywo**, **Pamięć**, **Test A/B** lub **Silnik**. Przełączanie widoków nie zmienia zapisanej konfiguracji.

## Testy silnika

Otwórz **✦ Aury → Diagnostyka → Silnik** i wybierz **Pełny test silnika**. Przy 57 FPS test trwa około 4 minut i 25 sekund plus ładowanie. Po zakończeniu wybierz **Kopiuj raport**. Wystarczy jedna kopia całego raportu. Możesz chodzić. Nie trzeba wybierać wzorów, liczby graczy ani włączać symulacji. Test A/B na mapie pozostaje osobną serią.

Każdą z czterech części możesz też uruchomić oddzielnie.

- **Start, obroty i WebGL 2** zajmuje około 10 s przy 57 FPS plus ładowanie. Mierzy odczyt, kontrolę plików, dekodowanie i pierwsze rysowanie. Porównuje cztery postacie z jednym wzorem ustawione przodem i w czterech różnych kierunkach. Próba HD sprawdza ruch postaci ze stałą orientacją aury. Próba pikselowa obejmuje także obrót efektu. Na końcu porównuje prostokąty w Canvas 2D i WebGL 2. Próbę WebGL wykonuje tylko w tym teście na dodatkowym płótnie. Przy braku WebGL reszta testu działa dalej.
- **Profil wszystkich aur** działa także na pustej mapie. Zastępuje podgląd pomiarem poza mapą. Dla każdej aury pomija ładowanie i 10 rozgrzewkowych klatek, a potem trzy razy mierzy te same 120 chwil animacji i rysowanie gotowych warstw. Raport pokazuje mediany z trzech przebiegów, zakres średnich i najgorszy pojedynczy czas generowania. Panel pokazuje pięć najdroższych wzorów według czasu nowej pary warstw z rysowaniem. Po 10 s bez zasobu test oznacza brak pomiaru dla danego wzoru i przechodzi do następnego. Osobna próba zlicza operacje Canvas i funkcje rysujące. Całość zajmuje około 93 s przy 57 FPS plus ładowanie.
- **Spotkania i tłum** działa również na pustej mapie. Najpierw wykonuje 15 scen protokołu 1. Dla każdej liczby postaci (50, 100 i 200) sprawdza jedną współdzieloną aurę HD, 17 wzorów HD, 20 pikselowych, 37 mieszanych i 37 mieszanych przy różnych wysokościach postaci. Ta część obejmuje same aury bez postaci, obrysów i ramek. Potem na tym samym niewidocznym płótnie uruchamia cztery sceny z ramkami nicków i syntetycznym krokiem postaci dla obrysów pikselowych. Mierzy osobno pierwszą klatkę po przygotowaniu grafik i koszt podczas marszu. Przy dwóch graczach pierwsza klatka dotyczy dołączenia drugiej osoby do widocznej własnej aury. Łącznie około 72 s przy 57 FPS plus ładowanie. Dodatkowa praca testu może chwilowo spowolnić klienta.
- **Test pamięci · 90 s** wykonuje trzy cykle. Przez 20 s przydziela lokalnie zmienne aury i ramki wszystkim widocznym postaciom. Co 3 s przesuwa zestaw wzorów. Potem na 10 s zostawia tylko własną aurę z ramką. Przy wyłączonej aurze wybiera na ten czas pierwszy wzór z katalogu. Śledzi zasoby co około 200 ms. Między cyklami korzysta ze zwykłego sprzątania silnika. Można chodzić i zmieniać mapę. Przy zmianie mapy silnik zwalnia zasoby poprzedniej sceny, więc raport zaznacza wynik orientacyjny. W pustej lokacji test dotyczy tylko zmian własnej aury.
- **Kopiuj raport** zbiera ostatnie ukończone wyniki czterech prób z bieżącej karty. Nie zawiera danych postaci. Przejście do innego widoku, ukrycie karty, walka, rozłączenie i przerwa w rysowaniu dłuższa niż 5 s zatrzymują próbę. Powraca poprzednia konfiguracja. Rozpoczęcie pełnego testu czyści widok poprzedniej serii. Zapisane wcześniej wyniki do porównań pozostają dostępne.

Od wersji 0.14.0 pierwszy kompletny profil tworzy lokalny punkt odniesienia. Każdy kolejny porównuje wspólne wzory z poprzednim, również po odświeżeniu i aktualizacji. Pole `benchmark` w ustawieniach `aura-lab` przechowuje tylko wersję formatu i dodatku, identyfikatory wzorów oraz liczby dotyczące kosztu, buforów i operacji. Profil z błędem nie zastępuje pełnego. Od 0.15.0 dochodzi osobny zapis ostatniej kompletnej serii tłumu. Wzory i sceny z wyraźnym wzrostem czasu są oznaczone w raporcie. Profil z 0.14.0 pozwala porównać średnie. Pełne porównanie zakresów i tłumu wymaga dwóch przebiegów od 0.15.0. Cztery spotkania mają osobny punkt odniesienia od 0.16.0. Szczegóły i wyniki testów opisuje [porównanie z 0.14.0](docs/optymalizacja-015.md).

[Wyniki 37 aur, ograniczenia pomiaru i zasady tworzenia nowych wzorów](docs/profil-aur.md)

## Automatyczny test wydajności

Od 0.16.0 w próbach z aurami pikselowymi raport podaje liczbę nowych i ponownie użytych obrysów oraz liczbę rysowań bez obrysu. Ten ostatni wynik może oznaczać, że klient nie udostępnił bieżącej klatki postaci.

1. Stań w miejscu, w którym widać innych graczy. Otwórz **✦ Aury → Diagnostyka → Test A/B** i kliknij **Rozpocznij test**. Nie musisz wybierać aury ani włączać symulacji.
2. Zostaw ten widok otwarty. Możesz chodzić po tej samej mapie i zatrzymywać się. Osiem prób trwa około 3 min 25 s plus czas ładowania i ewentualnych powtórek. Panel pokazuje numer próby, etap i ostatnią liczbę graczy z narysowaną aurą i liczbę różnych wzorów. Własną postać pokazuje osobno.
3. Po zakończeniu wybierz **Kopiuj raport**. Jeśli przeglądarka blokuje schowek, użyj Ctrl+C na zaznaczonym tekście. Raport zostaje w pamięci karty do nowego testu lub odświeżenia. Nie zawiera danych identyfikujących graczy. Dodatek nigdzie go nie wysyła.

| Próba | Postacie | Aury | Skala | Ramki nicków |
|---|---|---|---:|---|
| 1 | Własna | HD | 70% | Wył. |
| 2 | Własna | Ten sam wzór HD | 70% | Wł. |
| 3 | Własna | Pikselowa | 100% | Wył. |
| 4 | Wszyscy widoczni | HD | 70% | Wył. |
| 5 | Wszyscy widoczni | Pikselowe | 100% | Wył. |
| 6 | Wszyscy widoczni | HD i pikselowe | 70% i 100% | Wył. |
| 7 | Wszyscy widoczni | Wspólny wzór HD | 70% | Wył. |
| 8 | Wszyscy widoczni | Te same przypisania co w próbie 6 | 70% i 100% | Wł. |

Seria przejmuje wybrany wzór dla własnej postaci w próbach odpowiedniej rodziny. Dla drugiej rodziny lub wyłączonej aury korzysta z **Relikwiarza Otchłani** i **Dziewięciu ogonów**. W próbach 4 i 5 silnik losuje kolejność wzorów w każdej rodzinie. Gracze powtarzający dany wzór HD dostają wspólny wzór pikselowy. Przy tej samej grupie liczba wzorów i rozkład powtórzeń w obu próbach są takie same. Dla porównywalności silnik wykorzystuje do 17 wzorów na rodzinę. Po przekroczeniu tej liczby wzory się powtarzają, a wszyscy widoczni gracze zachowują aury. W próbach mieszanych postać własna nosi HD, a pozostali gracze dostają na przemian wzory pikselowe i HD. Przypisania mieszane są wspólne dla prób 6 i 8. Liczą się rzeczywiście widoczne postacie z mapy. Ręczny limit symulacji nie obowiązuje w trakcie testu.

Każda próba czeka na grafiki i przygotowuje bufory przez co najmniej 1,2 s. Jeżeli w grupie stale zmienia się liczba graczy lub zestaw wymaganych grafik, po 4,5 s program może zacząć rozgrzewkę z dostępnymi efektami. Sprawdza przy tym, czy widać własną aurę i efekty wymagane przez daną próbę. Potem rozpoczyna cztery etapy po 6 sekund w kolejności bez aur, z aurami, z aurami, bez aur. Pierwszą sekundę każdego etapu pomija, co daje około 10 sekund pomiaru na wariant. Wariant bez aur pomija przygotowanie i rysowanie warstw aur oraz ramek nicków na mapie. HUD i czat pozostają bez zmian. Silnik stosuje reguły odległości i liczebności grupy. Na czas serii wstrzymuje zmianę tempa na podstawie FPS.

Po zakończeniu lub przerwaniu wracają zwykłe ustawienia podglądu i symulacji. Seria korzysta z odrębnych ustawień tymczasowych. Zachowuje już zdekodowane grafiki między próbami, aby nie pobierać ich ponownie, a bufory rysowania przygotowuje od nowa. Zakończenie serii przywraca zwykłe zasady zwalniania zasobów.

Raport pokazuje szacowaną pamięć na starcie po rozgrzewce. Średnia i maksimum obejmują aktywne tekstury i zachowane bufory w mierzonych klatkach z aurami. Ostatnie maksimum uwzględnia też grafiki pozostawione w zapasie po poprzednich próbach. Każde maksimum dotyczy całej sumy w danej klatce.

**Warstwy aur** zliczają rysowanie warstw przed postacią i za nią. Każde rysowanie korzysta z nowo wygenerowanej albo gotowej warstwy. Gotowa warstwa może pochodzić od innego gracza z tą samą aurą lub z wcześniejszej klatki gry. Ramki nicków i dodatkowe obrysy nie zwiększają licznika. Raport podaje też średnią, P95 i maksimum liczby nowo wygenerowanych warstw na klatkę. Te trzy wartości pokazują, czy praca rozkłada się równomiernie.

### Jak liczona jest grupa

Liczba graczy wynika z bieżącego rysowania mapy. Jedna postać liczy się raz po narysowaniu pierwszej warstwy jej aury. Druga warstwa i ramka nicku nie zwiększają licznika. Raport podaje też średnią, P95 i maksimum liczby nowo wygenerowanych warstw na klatkę. Te trzy wartości pokazują, czy praca rozkłada się równomiernie. Gracze korzystający z tego samego wzoru liczą się osobno. Postacie ukryte, poza obszarem rysowania i czekające na grafikę są pomijane.

W trakcie próby liczba graczy może rosnąć albo maleć. Samo wejście i wyjście innych graczy nie uruchamia pomiaru od początku. W etapach bez aur panel zachowuje ostatni odczyt. Kolumna **Osób** podaje liczbę lub zakres, a raport dodatkowo średnią na klatkę i liczbę innych graczy. Statystyki obejmują tylko mierzone klatki z włączonymi efektami, po rozgrzaniu. Próbę grupową bez innych graczy w całej mierzonej części program oznacza jako pominiętą.

W pełnym raporcie **Start** opisuje jedną klatkę przed próbą. **Różne wzory w pomiarze** podają minimum, maksimum i średnią na klatkę z okresów z aurami, po rozgrzewce. Przy stałej liczbie zamiast zakresu pojawia się jedna wartość. Pięć osób z tym samym efektem daje pięć postaci i jeden wzór.

Wiersze **Ruch** i **Bez zmiany pozycji** rozdzielają FPS i liczbę klatek dla obu wariantów. Czas JS dotyczy wariantu z aurami. Ruch oznacza zmianę odczytanej pozycji własnej postaci od poprzedniego wywołania renderera. Jeśli klient aktualizuje współrzędne skokowo, pomiar obejmie tylko klatki z wykrytą zmianą. Znak „–” oznacza brak próbek. Raport nie zawiera współrzędnych ani danych graczy. Przy porównywaniu FPS sprawdź, czy w obu wariantach zebrano wystarczająco dużo klatek w ruchu.

### Kiedy wynik wymaga ostrożności

- Jeśli przez około 3 s nie ma innych widocznych graczy, program pomija daną próbę grupową i podaje przyczynę w raporcie. Przy chwilowym braku własnej postaci podczas pomiaru próba może powtórzyć się raz. Nieudana próba nie blokuje następnych.
- Zmiana postaci, mapy, powiększenia lub wymiarów widoku, walka, zamknięcie panelu, opuszczenie widoku testu i ukrycie karty przerywają serię. Można ją też zatrzymać przyciskiem **Przerwij test**. Ukończone wyniki pozostają dostępne do skopiowania.
- Różnica FPS oznacza wynik z aurami pomniejszony o wynik bez nich. Przy limicie klatek oba odczyty mogą być identyczne. Sprawdź również P95, najdłuższą klatkę i liczbę klatek trwających co najmniej 50 ms.
- Gwiazdka oznacza wykrytą zmianę składu lub tempa aur podczas pomiaru. Przed porównaniem dwóch prób sprawdź liczbę postaci i wzorów. Gracze mogą się przemieszczać. Na wynik wpływają także inne elementy gry, pozostałe dodatki i obciążenie komputera.

### Jak czytać diagnostykę

- Poza diagnostyką i testami silnik nadal śledzi odstępy między klatkami. Gdy rysuje też cudze aury, mierzy czas wszystkich warstw raz na pięć klatek na potrzeby adaptacji. Przy samej własnej aurze pomija ten pomiar. Po otwarciu diagnostyki odczekaj dwa okna pomiarowe, aby zobaczyć pełne próbki.
- **Na żywo** pokazuje ostatnie okno pomiarowe trwające około 0,8 s. FPS pochodzi z odstępów między kolejnymi wywołaniami renderera mapy. P95 to czas, w którym zmieściło się 95% odstępów. Im niższy P95, tym lepiej.
- Czas obsługi aur to średnia suma czasu JavaScript na klatkę. Oddzielnie mierzone są przygotowanie sceny, warstwy HD oraz warstwy pikselowe. Czas rysowania ramek przypada na odpowiednią rodzinę aur. Odczyty obejmują wywołania Canvas 2D i pomijają późniejszą pracę GPU. Liczby obok rodzin oznaczają liczbę postaci w aktualnej klatce.
- **Pamięć** szacuje rozmiar zdekodowanych tekstur, zachowanych powierzchni Canvas, obrysów, świateł i ramek. Przyjmuje 4 bajty na piksel. Profil osobno pokazuje rozmiar danych w tablicach geometrii. Poświaty są już wliczone w bufory HD. Nie obejmuje przejściowych masek, obiektów JS, dodatkowych kopii przeglądarki ani pamięci GPU. Zestaw buforów może zawierać wiele powierzchni. Zmiana skali może dodać wariant HD tego samego wzoru.

## Jak działa optymalizacja Canvas 2D

- Twoja aura zachowuje priorytet i dotychczasowe tempo do 30 aktualizacji na sekundę. Twój nick na mapie trafia na koniec kolejki naszych ramek. Gdy ktoś stoi bezpośrednio na Tobie, jego efekt płynnie traci część intensywności.
- Dla jednego wzoru obowiązuje wspólny czas animacji. Wybiera go najbliższa postać z daną aurą. Własny wzór ma zawsze pierwszy priorytet. Zgodne warstwy są używane ponownie. Przy różnicach wzrostu silnik skaluje wspólny obraz HD, a własna postać zachowuje natywny rozmiar bufora.
- Pozycje postaci zmieniają się w każdej klatce gry. Silnik przypisuje nowym grupom wzorów najmniej obciążone terminy w cyklu 24 kroków. Wzory zachowują swój termin przy stałym tempie i priorytecie. Przy krawędzi okna silnik zachowuje margines na częściowo widoczne ozdoby.
- Silnik sprawdza tempo klienta i czas JS mniej więcej co 0,8 s. Przy spadku poniżej 48 klatek/s, przekroczeniu 6 ms na obsługę aur albo P95 powyżej 32 ms ogranicza tempo innych efektów. Po trzech dobrych pomiarach (od 55 klatek/s, poniżej 4 ms JS, P95 do 23 ms) stopniowo je przywraca. Ukrycie karty wstrzymuje rysowanie i anuluje zbędne pobrania.

| Tempo innych aur | Do 3 kratek | Do 6 kratek | Dalej |
|---|---:|---:|---:|
| Pełne | 30 | 20 | 15 |
| Zrównoważone | 20 | 15 | 10 |
| Oszczędne | 15 | 10 | 7,5 |

Wartości oznaczają docelową liczbę aktualizacji na sekundę. Przy maksymalnie czterech wzorach i pełnym tempie wszystkie dostają 30. Od 12 różnych wzorów lub 40 wybranych postaci silnik zaczyna od tempa zrównoważonego lub oszczędnego. Gdy pomiary potwierdzą zapas wydajności, może przywrócić pełne tempo także w tłumie. Niewielki margines przy progach ogranicza przełączanie trybu podczas chodzenia.

Przy 8 postaciach włącza się pamięć podręczna ramek, która pozostaje aktywna do spadku poniżej 6 postaci. Pozwala odświeżać ozdobę i tekst innych graczy do 10 razy na sekundę. Limit 6 MiB lub 256 wpisów dotyczy tylko tej pamięci. Pozostałe nicki silnik rysuje bezpośrednio. Własny nick zachowuje pełne tempo.

Obie rodziny korzystają z jednego silnika Canvas 2D. Scena, wybór widocznych postaci, zegar, priorytet, reguła odświeżenia warstwy w `src/engine/frame.js`, pula buforów i zasady jej sprzątania są wspólne. Moduły ładowane na żądanie różnią się sposobem tworzenia warstwy. HD animuje fragmenty gotowej grafiki WebP i dorysowuje efekty. Wariant pikselowy oblicza kształty i ruch w chwili tworzenia warstwy. Pozycja postaci na mapie może się zmienić bez przeliczania kształtów.

Pikselowy renderer przygotowuje raz na warstwę narzędzia rysowania i zachowuje szablony powtarzających się pierścieni, elips oraz gradientów. Łączy sąsiadujące punkty w linie, zachowując ponowne nakładanie półprzezroczystych pikseli. Wielokąty są rozkładane na przecięcia krawędzi z wierszami obrazu. Silnik łączy zgodne odcinki pierścieni i wypełnień, unika zbędnego ustawiania koloru i przezroczystości oraz ponownie korzysta z szablonów elips o ułamkowym promieniu. Ruch i cząstki pozostają dynamiczne. Pełne sekwencje klatek nie zajmują pamięci.

Podczas budowy skrypt analizuje geometrię każdego wzoru. Zapisuje rozmiary obu warstw w `src/auras/pixel-bounds.js`. Maksymalne wymiary wynoszą 214 × 164 px dla przodu i 192 × 154 px dla tyłu. Początek układu współrzędnych obu warstw pozostał w punkcie (116, 120). Rozmiary obejmują margines na ruch. Dodatkowy test sprawdza inne chwile animacji. Oba układy HD używają tej samej funkcji do wyznaczania skali i rysowania warstw.

## Jak ładowane są pliki

Instalator ma około 4 KB. Przy uruchomieniu pobiera z GitHuba `main/manifest.json`, a następnie moduł panelu z określonego w nim commita. Każdy moduł i plik WebP przechodzi weryfikację SHA-256 przed użyciem. Manifest z gałęzi `main` jest źródłem zaufania dla wydania.

| Wybór na starcie bez symulacji | Pliki pobierane poza manifestem |
|---|---|
| Brak aury | `dist/lab.js` |
| Aura pikselowa | `dist/lab.js` i `dist/pixel.js` |
| Aura HD bez nicku na mapie | `dist/lab.js`, `dist/hd.js` i `aura.webp` |
| Aura HD z nickiem na mapie | Jak wyżej oraz `name.webp` |

Włączenie ramki dla wczytanej aury pobiera tylko brakującą ramkę. Wszystkie 17 obrazów aur HD zajmuje 242 226 bajtów na dysku i około 0,42 MiB po zdekodowaniu do RGBA. Razem z ramkami wszystkie 34 pliki WebP zajmują 357 998 bajtów i około 0,73 MiB w RGBA. Dodatek pobiera tylko potrzebne pliki.

| Styl | Liczba | Obraz HD | Ramka nicku |
|---|---:|---:|---:|
| `pieces` | 6 | 77 × 77 px | 160 × 26 px |
| `layers` | 11 | 83 × 83 px | 168 × 30 px |

Rozmiary wynikają ze skali 70% dla postaci o wysokości 48 px i powiększenia mapy 100%. Środkowy fragment ramki rozciąga się zależnie od długości nicku. Kotwice i maski animacji zachowują współrzędne projektowe. Canvas skaluje efekt dla innych wysokości postaci i powiększeń mapy. Przy powiększeniu detale mogą być nieco miększe. Przeglądarka nie pobiera większego wariantu. Po zmniejszeniu z oryginałów pliki są kompresowane bezstratnie.

Grafika i ramka leżą w `assets/<id>/aura.webp` oraz `assets/<id>/name.webp`. Skrypty nie zawierają obrazów Base64. GitHub otrzymuje żądania o pliki wydania, bez danych postaci, ustawień i treści czatu. Uruchomienie wymaga dostępu do GitHuba. Jeśli pobranie efektu się nie powiedzie, użyj **Spróbuj ponownie**. Gdy nie uruchomi się sam panel, sprawdź uprawnienia Tampermonkey i odśwież grę.

## Architektura

| Katalog | Odpowiedzialność |
|---|---|
| `src/auras/hd`, `src/auras/pixel` | Jeden plik na aurę. Eksporty `preset` oraz `draw` definiują parametry i animację. |
| `src/effects` | Funkcje rysowania, cząstki, światła i matematyka animacji. |
| `src/engine` | Ładowanie na żądanie, kolejka, pamięć podręczna i renderery Canvas 2D. |
| `src/integration/map.js` | Widoczność, pozycja i kolejność warstw w rendererze NI. |
| `src/integration/assigned.js` | Scena dla przyszłego panelu z przypisaniami według ID konta. |
| `src/names` | Nick w HUD-zie, dymku i na czacie. |
| `src/lab` | Panel testowy, symulacja, diagnostyka, podłączenie zdarzeń i ładowanie grafik z GitHuba. |
| `dist` | Trzy generowane moduły ES do pobrania przez loader. |

Jeden callback klienta obsługuje wszystkie postacie. Dla tej samej aury silnik współdzieli warstwy animacji przy zgodnych parametrach rysowania. Przelicza je do 30 razy na sekundę. Każda rodzina korzysta z tej samej implementacji puli. Pojemność wynosi co najmniej 24 zestawy. Przy większym katalogu rośnie do liczby potrzebnych wzorów danej rodziny z czterema dodatkowymi miejscami. Liczba wyświetlanych postaci pozostaje niezależna od pojemności puli. Podczas rysowania silnik okresowo zwalnia zestawy nieużywane od około 5 sekund i usuwa nieużywane poświaty po 1,6 s od wykrycia bezczynności. Gdy poświaty w danej puli przekroczą 512 KiB, ten czas skraca się do 0,8 s. Gdy wielkość puli przekroczy 3 MiB dla HD lub 4 MiB dla efektów pikselowych, może zwalniać nieużywane zestawy już po około 2 sekundach. Same progi pamięci nie usuwają aktywnych efektów. Kolejka obsługuje do trzech kompletów grafik jednocześnie, anuluje zbędne pobrania i trzyma maksymalnie trzy nieaktywne komplety w zapasie. Po 4,8 s od wykrycia bezczynności silnik usuwa także ostatnie zapasowe grafiki i nieużywaną teksturę ramki aktywnej aury. Dodatkowy wariant przedniej warstwy dla różnego wzrostu znika po 2,4 s bez użycia. Kontrola odbywa się co około 0,8 s. Po odejściu tłumu kurczy się też tablica wpisów sceny. Przy zmianie mapy lub ukryciu karty silnik zwalnia bufory oraz zasoby tłumu. Może zachować pobrane tekstury własnej postaci.

### Mocowanie z osobnymi warstwami

Wzór pikselowy może rozdzielić elementy na całe części widoczne przed i za postacią zwróconą na północ. Przykład w `src/auras/pixel/p01.js` używa `mount.back = { pivot: 14, height: 0.125, side: 0.1, nearOnly: true }`. W ujęciu od tyłu i w obu profilach rysuj nasadę w lokalnym punkcie `(0, -pivot)`. Pole `height` określa wysokość nasady nad stopami. Opcjonalne pole `side` przesuwa ją w profilu w stronę pleców i domyślnie wynosi zero. Oba przesunięcia są ułamkami wysokości postaci. Silnik zaokrągla je do pikseli postaci, a następnie uwzględnia skalę efektu i odbicie. Podłoże i cząsteczki zachowują własne położenie.

W funkcji rysującej sprawdź `backLayer`. Dla `far` rysuj elementy zasłaniane przez postać, dla `near` pozostałe. Każdy element przypisz do jednej warstwy. W profilu i przy patrzeniu na południe `backLayer` jest puste. Cząsteczki na pierwszym planie nadal korzystają z `front`. Wzory bez `mount.back` zachowują dotychczasowe zasady z 0.17.0. Generator i silnik używają tej samej kolejności ujęć w `src/engine/poses.js`.

Włącz `mount.back.nearOnly`, gdy postać zwrócona na północ ma mieć cały efekt na pierwszym planie. Silnik wywoła `near` dla wszystkich elementów mocowania i pominie bufor `far`. Maska głowy wciąż obejmuje cząsteczki. Nie wycina fragmentów wachlarza, również przy współdzieleniu animacji przez postacie o różnym wzroście. Opcje `nearOnly` i `overhead` wykluczają się.

Gdy `mount.back.overhead` jest włączone, warstwa `far` służy wyłącznie ozdobie nad głową. Narysuj ją wokół pionowej osi postaci, przyjmując szczyt głowy na lokalnej wysokości 48 px. Widok od tyłu i oba profile współdzielą tę samą ozdobę. W `src/auras/pixel/p19.js` skrzydła korzystają z `near` oraz `profile`, a tarcza słoneczna pozostaje w `far`. Widok od przodu nadal rysuje wszystkie elementy w jednym przebiegu za sylwetką.

Przy czterech kierunkach jednocześnie bufory Dziewięciu ogonów zajmują 360 256 B w porównaniu z 396 096 B w 0.17.2. Po wygaśnięciu nieużywanych ujęć i powrocie do widoku przodem pozostaje 220 416 B. Pomiar dotyczy wspólnego zestawu bez obrysu postaci. Zmiana nie dodaje plików graficznych. Test mocowania sprawdza widok od tyłu i oba profile przez 120 chwil animacji przy trzech skalach aur i trzech wysokościach postaci. Łącznie to po 3240 ujęć dla ogonów i skrzydeł. Test HD sprawdza każdy wzór podczas ruchu w cztery strony oraz dalszy przebieg animacji po zatrzymaniu.

### Późniejsze przeniesienie do panelu DA

`createAssignedScene` tworzy scenę mapy bez panelu wyboru i symulatora. Parametr `assignments` to dostarczana przez hosta mapa z jednym obiektem wzoru pod tekstowym ID konta. Host przekazuje już rozpoznane definicje aur z danych PA i aktualizuje mapę poza pętlą renderowania. Zmiana wpisu zastępuje efekt przy kolejnym rysowaniu, usunięcie go wyłącza. Gdy ID konta lub wpisu brakuje, postać pozostaje bez aury. Domyślny odczyt `actor.d.account` można zastąpić przez `accountOf`. Nie ma dopasowania po nicku ani ID postaci.

Ten adapter jest testowany w repozytorium jako część do późniejszej integracji. Nie jest ładowany w instalatorze laboratoryjnym. Nie nawiązuje połączenia z PA ani nie zapisuje przydziałów.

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
python tests/directions.py
python tests/startup.py
python tests/diagnostics.py
python tests/memory.py
python tests/bench.py
python tests/crowd_bench.py
python tests/suite.py
```

Skrypt budujący generuje `src/catalog.js`, rejestry `src/auras/hd.js` i `src/auras/pixel.js`, wymiary warstw w `src/auras/pixel-bounds.js` oraz moduły w `dist`. Nową aurę dodaj w pliku o nazwie zgodnej z jej unikatowym ID i wybierz wolny numer `order` w grupie. Dla HD rozmiary obrazów i segmentów ramek określa `src/engine/layout.js` zgodnie z tabelą powyżej. Po zmianie liczby aur zaktualizuj testy katalogu i oczekiwaną listę w teście przeglądarkowym.

Testy korzystają z lokalnych plików wydania i symulacji API klienta oraz Tampermonkey. Zmienna `CHROMIUM` pozwala podać ścieżkę do własnego Chromium. Test diagnostyki sprawdza ruch, zmienne liczby graczy i wzorów, przebieg prób, przywracanie podglądu, pamięć i kopiowanie wyniku przy sterowanym zegarze. Porównanie z wersją 0.17.2 obejmuje cztery klatki każdej aury na mapie, obie warstwy każdego wzoru oddzielnie przez 120 chwil animacji, ramki, złożone klatki pikselowe, koszty pojedynczych wzorów i symulację tłumu. Test `visual.py` może niezależnie porównać HD z 0.16.0 przez `HD_BASELINE`. Test `directions.py` sprawdza mocowanie skrzydeł i ogonów, w tym pełne pokrycie środka pleców przy patrzeniu na północ. Polecenia w Bashu wykorzystują osobne katalogi wersji odniesienia.

```sh
git worktree add --detach ../testaura-0160 100a2ea8eb124b3979904858b5b78e44f6ed6297
git worktree add --detach ../testaura-0172 587a7e1ec773922ae12027f3570778d6ef03d313
python -m pip install numpy pillow
BASELINE=../testaura-0172 python tests/browser.py
BASELINE=../testaura-0172 HD_BASELINE=../testaura-0160 python tests/visual.py
BASELINE=../testaura-0172 TRIALS=8 python tests/encounters.py
BASELINE=../testaura-0172 python tests/pixel_frames.py
BASELINE=../testaura-0172 python tests/memory.py
BASELINE=../testaura-0172 TRIALS=7 python tests/profile.py
BASELINE=../testaura-0172 TRIALS=4 FRAMES=120 CASES="mixed-200 sizes-200 pixel-17 hd-17 mixed-100 same-200" python tests/crowd.py
BASELINE=../testaura-0172 PLAY=1 TRIALS=4 FRAMES=120 CASES="same-200 mixed-200" python tests/crowd.py
BASELINE=../testaura-0172 TRIALS=6 FRAMES=180 CASES="pixel-17 hd-17 sizes-200" python tests/crowd.py
REAL=1 python tests/suite.py
```

Test `memory.py` uruchamia 17 różnych aur HD przy 70% bez ramek i sprawdza sprzątanie po wyłączeniu symulacji, trzech zmianach mapy oraz ukryciu karty. Test `bench.py` sprawdza profil i pamięć oddzielnie. Test `crowd_bench.py` uruchamia serię syntetyczną na pustej i zmieniającej się mapie, porównuje nakład pracy i weryfikuje zachowanie przy przerwaniu lub błędzie pobierania. Test `suite.py` sprawdza pełną serię, zapis i porównanie po ponownym załadowaniu dodatku. Opcja `REAL=1` w `suite.py` wydłuża etap badania pamięci do rzeczywistych 90 sekund.

Opcjonalne odtworzenie grafik wymaga ImageMagick 7 z obsługą WebP. Pobierz oryginały przez `git worktree add --detach ../testaura-090 e65405866197a38225513eb6a74191a40e32fc1a`. Uruchom `node tools/pack-assets.mjs ../testaura-090/assets` na oryginałach 512 px, potem ponownie zbuduj wydanie. Polecenie zastępuje pliki w `assets`. Wersje kodeka mogą wpływać na sumy kontrolne.

Deweloperski test obciążenia `crowd.py` działa w Chromium bez GPU przy symulowanym zegarze 60 Hz. Mierzy czas rysowania całej uproszczonej sceny po rozgrzaniu buforów. Stały zegar ułatwia porównanie przy takim samym przebiegu animacji. Reakcję na spadek FPS sprawdzają osobne testy jednostkowe. Przy porównaniu z wersją 0.6.0 test rozszerza jej suwak liczby postaci wyłącznie w przeglądarce testowej. Wyniki w grze zależą od sprzętu, skali oraz pozostałych elementów mapy.

### Wydanie

1. Zbuduj pliki i zapisz źródła, grafiki oraz `dist` w pierwszym commicie. Przy zmianie loadera zwiększ jego `@version`. Wersja modułów pochodzi z `package.json`.
2. Uruchom `npm run build -- "$(git rev-parse HEAD)"`. Plik `manifest.json` wskaże pierwszy commit i sumy SHA-256 jego plików. Sprawdź, czy ponowna budowa nie zmieniła `dist` ani źródeł.
3. Uruchom `npm test` oraz testy przeglądarkowe z nowym manifestem. Zapisz sam manifest w drugim commicie. Opublikuj oba razem. Przy kolejnych aktualizacjach modułów wystarczy odświeżenie gry po odświeżeniu pamięci podręcznej GitHuba.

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
