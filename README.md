# Aura Lab 0.38.1 — Margonem NI

W katalogu jest **11 aur pikselowych**. Z poprzedniej kolekcji pozostało Dziewięć ogonów. Laboratorium działa lokalnie i pozostaje niezależne od panelu DA i Cloudflare.

## Zmiany w 0.38.1

- Test tłumu uwzględnia obrysy Pięści Tytana, Widma błyskawicy i Ducha Pradawnej Bestii. Mierzy jeden obrys aktualnej postaci. Powidoki nie zwiększają liczby postaci.
- W razie niezgodności komunikat podaje scenariusz, sprawdzany licznik i stosunek wyniku do wartości oczekiwanej. Symulacja A/B pobiera nazwę aury z katalogu.

## Zmiany w 0.38.0

- Każda aura ma własny rozmiar bazowy. Przy suwaku **100%** Dziewięć ogonów ma rozmiar **85%** z wydania 0.37.0, a pozostałe dziesięć aur ma rozmiar **100%**. Gracze na tej samej mapie mogą mieć różne rozmiary bazowe.
- Wielkość ozdoby i podłoża zależy od wybranej aury. Obrys nadal pasuje do postaci, a atmosfera obejmuje widok właściciela.
- Po przejściu ze starszej wersji suwak startuje od 100%. Dodatek zapamiętuje kolejne ręczne zmiany. Przycisk 100% przywraca rozmiar bazowy każdej aury.
- Raport A/B podaje ustawienie suwaka, bazę i skalę własnej aury. Profil pomija porównania wzorów o zmienionej bazie. Próby tłumu mają protokół 6.

## Zmiany w 0.37.0

- Dziesięć nowych kompozycji z podglądu „Żywe aury” reaguje na ruch w czterech kierunkach i postój. Dziewięć z nich ma czterosekundową animację specjalną w cyklu 16 s. Tylko Widmo błyskawicy tworzy powidoki na trasie postaci.
- Przy pierwszym uruchomieniu tej kolekcji skala wynosi **85%**. Przycisk obok suwaka przywraca 85%. Poprzedni wybór wycofanej aury przechodzi na Dziewięć ogonów. Wyłączony podgląd pozostaje wyłączony.
- Kolory nicku w HUD-zie, na czacie i w dymku pochodzą z palety aury. Ramka dymku postaci korzysta z jej koloru wiodącego. Atmosfera jest widoczna wyłącznie u właściciela.
- Protokół 5 rozdziela wyniki symulacji tłumu od prób na wcześniejszej kolekcji. Profil mierzy także powtórne rysowanie warstw zależnych od pozycji postaci.

## Zmiany w 0.36.0

- Linie, ścieżki, łuki i dyski Arkana łączą zgodne fragmenty przed rysowaniem. Przy półprzezroczystych liniach i obrotach zachowujemy kolejność próbek.
- Cztery nieruchome podłoża ponownie wykorzystują gotową warstwę podczas postoju. Poruszenie postaci od razu przywraca ślad. Pamięć gradientów ma osiem miejsc na kontekst warstwy.
- Przy co najmniej 12 aktywnych wzorach harmonogram wykorzystuje dotychczasowe pomiary do przydzielania nowych terminów. Zegar własnej postaci i liczba widocznych aur pozostają bez zmian.
- [Wyniki sześciu eksperymentów i ograniczenia pomiarów](docs/optymalizacja-036.md). Worker i rasteryzator programowy pozostają w testach. Wydanie zawiera też zmiany z gałęzi 0.35.0, w tym zanurzenie podłoża.

## Zmiany w 0.35.0

- W wodzie podłoże przesuwa się wraz ze stopami postaci i zachowuje 25% swojej zwykłej widoczności. Podstawę Dziewięciu ogonów i pierścień można przygasić niezależnie od wachlarza. Głębokość pochodzi z mapy NI.
- Terminy odświeżania cudzych aur są rozłożone wewnątrz kroku 1/60 s. Własny zegar i częstotliwości pozostają bez zmian. Silnik rozpoznaje, kiedy inny kierunek może wykorzystać identyczną warstwę. Wspólne operacje pikselowe ograniczają liczbę wywołań Canvas.
- [Pomiary i odtwarzanie testu](docs/ruch-035.md) obejmują równoczesne i niezależne skręty oraz przechodzenie przez brzeg wody.

## Zmiany w 0.34.0

- Obrys Arkana przechowuje cztery klasy pikseli po dwa bity. Jedna mapa obrysu 36 × 52 zajmuje 468 B zamiast 1872 B. Wspólny bufor roboczy ma 1872 B. Statystyki oddzielają pamięć tablic od powierzchni Canvas.
- Dla animowanych strojów o szerokości 128 px i fazach po 192 px przechowujemy do 32 ostatnio używanych kształtów i jedną kolorowaną powierzchnię na strój i kolor. Dodatkowe kształty korzystają ze wspólnej rezerwy pamięci. Przy braku miejsca silnik zastępuje najdawniej używany kształt.
- W zwykłym stroju gracza NI silnik pobiera krok, kierunek i fazę bez dodatkowego wywołania `drawIcon`. Przy nierozpoznanym formacie pozostaje odczyt przez `drawIcon`. Sylwetka tymczasowa i niedoładowany obraz nie tworzą obrysu.
- W wodzie ozdoby podążają za przesunięciem ciała, obrys kończy się na linii zanurzenia, a podłoże pozostaje na pozycji mapy. Warstwy postaci dziedziczą jej przezroczystość. Prywatna atmosfera nie zależy od zanurzenia.
- Rejestr NI korzysta z `NEW_OTHER`, `UPDATE_OTHER` i `REMOVE_OTHER`. W trybie wszystkich graczy może wcześniej przygotować obrys. Kolejka renderera nadal decyduje o widoczności. Klient bez kompletu zdarzeń zachowuje dotychczasową weryfikację graczy.
- Stabilne tempo około 30 FPS przy niskim koszcie JS nie powoduje automatycznego spowolnienia cudzych aur. Wykrywanie opiera się na czasie klatek, P95 i odchyleniu. Nieregularne klatki i duży koszt nadal uruchamiają ochronę płynności.
- Test `BASELINE=/ścieżka/do/0.33.0 python tests/outfit.py` porównuje skomponowane warstwy wszystkich 21 aur na sztucznym stroju, sprawdza zanurzenie, odczyty i zwalnianie pamięci. Zmienna `CHROMIUM` wskazuje lokalną przeglądarkę.

## Zmiany w 0.33.0

- Wzory p32–p41 zachowują palety, ruch i efekty zatrzymania z podglądu Arkana III. Korzystają ze wspólnych warstw podłoża, tyłu i przodu postaci oraz maski bieżącej klatki stroju 32 × 48 px.
- Właściciel widzi atmosferę swojej aury. U pozostałych postaci widać ich własne podłoża, obrysy i ozdoby. Nowe motywy wykorzystują ten sam atlas co pozostałe efekty mapy. Ruch `aurora` dodaje pasma światła przy górnej krawędzi mapy.
- Własny nick ma wspólny animowany gradient na czacie, w HUD-zie i w dymku. W HUD-zie i dymku gradient obejmuje również poziom i profesję. Pas ramki dymku postaci ma główny kolor nicku. Przełącznik tożsamości przywraca domyślną ramkę i kolory gry.

## Zmiany w 0.32.0

- Wycofano c07–c13 z katalogu i symulacji. Zapisany wybór wycofanej aury wraca do p01. Wyłączona aura pozostaje wyłączona. Obrys dopasowany do klatki stroju pozostaje dostępny.
- Gdy katalog konturowy jest pusty, instalator i pakiet zgodności korzystają wyłącznie z modułu pikselowego. Receptury w narzędziach do tworzenia aur pozostają dostępne do dalszych prac.
- Próba mapy w teście tłumu używa sześciu wzorów Arkana II i zlicza osobno podłoże. Protokół 4 oddziela te wyniki od wcześniejszych prób.

## Zmiany w 0.31.0

- Każda kompozycja z podglądu Arkana II ma osobne podłoże i własną atmosferę mapy. Atmosfera zależy wyłącznie od aury właściciela. Inne postacie zachowują swoje efekty lokalne i podłoża.
- Ruch w czterech kierunkach, zatrzymanie i bieżąca klatka stroju sterują animacją. Gracze z takim samym wzorem i pozą korzystają ze wspólnych warstw. Kontur korzysta z maski stroju 32 × 48 px.
- W nowych wzorach własny nick ma wspólny animowany gradient w HUD-zie, dymku i na czacie. Kolorowy pas ramki dymku własnej postaci przyjmuje główny kolor nicku. Po wyłączeniu tożsamości klient odzyskuje oryginalną ramkę.
- Programy wzorów znajdują się w [katalogu klasycznym](src/auras/pixel). [Schemat tworzenia](docs/schemat-aur.md) opisuje warstwy i paletę. Test `python tests/arkana.py
BASELINE=/ścieżka/do/0.37.0 python tests/base_scale.py
python tests/retired.py` sprawdza integrację przez instalator.

## Zmiany w 0.30.0

- Wycofano p02–p21 z katalogu, źródeł i modułów pobieranych przez instalator. Zapisany wybór nieobecnego wzoru wraca do p01. Wyłączona aura pozostaje wyłączona.
- Silnik i [generator](docs/schemat-aur.md#efekty-dynamiczne) zachowują wszystkie mechanizmy ruchu, motywy podłoża i atmosfery.
- Seria A/B dla p01 porównuje grupę mieszaną z grupą wspólnych ogonów. Test tłumu używa protokołu 3, aby wyników po zmianie wzorów nie porównywać ze starszym obciążeniem.
- W teście WebGL 2 obie kopie renderera zachowują bufory wszystkich aktywnych podłoży w ramach danej próby.

## Zmiany w 0.29.0

- [Siedem efektów dynamicznych](docs/schemat-aur.md#efekty-dynamiczne) można dowolnie łączyć w obu rodzinach aur. Wybierz je poleceniem `npm run aura:new -- p52 "Nazwa aury" --effects=trail,orbit,companion` lub uzupełnij `preset.effects` w pliku wzoru.
- **Skrzydła przesilenia** wykorzystują wszystkie mechanizmy. Rusz postacią, zmień kierunek i zatrzymaj się na około cztery sekundy. Wstęgi podążą za ruchem, a ptak przysiądzie przy ramieniu. Co 14 sekund pojawia się feniks.
- **Lotos zimowej zorzy** łączy pięć mechanizmów z obrysem stroju. Płatki zaznaczają przebytą drogę, ognik towarzyszy postaci, a po zatrzymaniu rozchodzi się fala. Gwiazdy na mapie reagują wyłącznie na ruch właściciela. Lotos rozkwita co 12 sekund.
- Atlas drobnych grafik jest wspólny dla danego wzoru. Historia ruchu należy do konkretnej postaci. Wcześniejsze 26 aur zachowuje wygląd i nie wymaga tych buforów.

## Zmiany w 0.28.0

- [Schemat tworzenia aur](docs/schemat-aur.md) obejmuje wszystkie 20 aur klasycznych i 6 konturowych. Każdy wzór ma swój plik z paletą, opisem i doborem efektów.
- Polecenie `npm run aura:new -- p52 "Nazwa aury"` tworzy szablon klasyczny. Użyj identyfikatora `c14` dla konturowego. `npm run aura:check` weryfikuje zestaw bez zapisywania wyników.
- Budowa generuje oba katalogi i przypisania efektów. Zachowano dotychczasowe ID, wygląd i ustawienia. Instalator pozostaje bez zmian.

## Zmiany w 0.27.0

- Każda z 20 klasycznych aur pikselowych ma własne animowane podłoże i atmosferę mapy. Efekty pojawiają się automatycznie po wybraniu wzoru. Ustawienia zapisane we wcześniejszych wersjach zostają zachowane.
- **Podłoże pod postaciami** steruje dodatkową warstwą wszystkich postaci. **Atmosfera tylko mojej aury** steruje efektem na mapie. Wyłącz oba przełączniki, aby zachować klasyczny wygląd. **Sam obrys postaci** tymczasowo pomija oba dodatki.
- Arkusze postaci, identyfikatory aur, kierunki ruchu oraz wygląd oryginalnych warstw pozostają bez zmian. Dotychczasowy instalator wczytuje nowe efekty razem z modułem klasycznych aur.

## Zmiany w 0.26.1

- Atmosferę mapy określa wyłącznie aura lokalnej postaci. Zbliżenie się innego gracza, oddalenie i zmiana jego aury pozostawiają widok mapy bez zmian. Sylwetka i podłoże pozostają widoczne u każdego posiadacza aury.
- W 0.26.1 klasyczne aury nie miały jeszcze atmosfery. Po wyłączeniu własnej aury mapa zachowuje zwykły wygląd. Ustawienie „Atmosfera tylko mojej aury” nadal można wyłączyć.

## Zmiany w 0.26.0

- Od 16 widocznych klasycznych aur silnik zapisuje nowe obrysy rozpoznanych strojów 32 × 48 w atlasach po 32 pola. Różne kolory tej samej pozy korzystają ze wspólnej przezroczystości. Kierunek i krok nadal wskazuje klient.
- Silnik przygotowuje zbliżające się postacie w wolnym czasie. W razie nagłego wejścia na ekran od razu korzysta z aktualnej pozy.
- Podłoże i atmosfera współdzielą dane cząsteczek. Silnik ponownie wykorzystuje stałą geometrię, gradienty oraz wyniki mieszania kolorów.
- **Diagnostyka → Silnik → Symulacja A/B i GPU** automatycznie porównuje osobne płótna i cztery wielkości atlasów. Wystarczy jedna postać w grze. [Wyniki, koszty pamięci i ograniczenia pomiaru](docs/kontury-026.md).

## Zmiany w 0.25.0

- W sześciu aurach c07–c12 światło łagodnie zanika na zewnętrznej krawędzi. Pierwszy piksel przylega do aktualnej pozy stroju. W samym obrysie i wariancie awaryjnym jednolite pasma zastępują wzór z kropek.
- Silnik odczytuje rozpoznane arkusze strojów partiami. Po pierwszym odczycie komórka 32 × 48 zajmuje 192 B w masce widoczności. Zmiana kroku korzysta z przygotowanej maski. Odczyty dotyczą tylko grafik strojów na prywatnym płótnie.
- Identyczne sylwetki korzystają z jednego pola odległości po sprawdzeniu wszystkich 48 wierszy. Każdy wzór zachowuje własną paletę, fazę animacji i ozdoby. Silnik przerywa przeszukiwanie kolumny, gdy bliższy wiersz zapewnia co najmniej tak samo dobry wynik dla wszystkich dalszych pikseli.
- Pamięć kolorowych obrysów rośnie na żądanie o maksymalnie 12 płócien przy aktualizacji sceny, do 48. Po zapełnieniu silnik ponownie wykorzystuje najdawniej używane płótno. Każda widoczna postać nadal otrzymuje właściwy obrys.
- Po wykryciu ruchu w obrębie wiersza silnik w wolnym czasie przygotowuje następną klatkę zgodnie z kierunkiem kroku. W razie zmiany kierunku lub braku czasu obrys powstaje od razu z wycinka podanego przez klienta.
- W raporcie symulacji A/B wiersz „Kontury” podaje liczbę odczytów masek przy pierwszym wejściu i podczas pomiaru, liczbę ponownie wykorzystanych kształtów przy tworzeniu pozy oraz liczbę kolorowań. Raport nie wymaga dodatkowego testu. [Pomiary i ograniczenia](docs/kontury-025.md).

## Zmiany w 0.24.0

- W sześciu aurach konturowych c07–c12 ruchomy pas światła śledzi całą bieżącą klatkę stroju 32 × 48 px, w tym głowę, ręce i stopy. Pozycja pochodzi z tego samego wywołania klienta co klatka. Zmiana kroku lub kierunku działa również między kolejnymi klatkami ozdoby.
- Skrzydła Przysięgi serafina mają osobny widok z tyłu i lustrzane profile z nasadą przy plecach. Smok, miecze, cząstki, podłoże i atmosfera zachowują własny tor animacji.
- Dla rozpoznanego arkusza z czterema rzędami silnik w wolnym czasie przygotowuje neutralną pozę dla każdego kierunku w granicach wspólnego budżetu. Kolejne kroki trafiają do pamięci na żądanie. Po zatrzymaniu silnik zwalnia nieużywane kroki. Dla arkusza o innym układzie pobiera bieżący wycinek wskazany przez grę.
- Test `tests/contour_walk.py` sprawdza zmianę kierunku bez upływu czasu animacji, pozycję obrysu w ruchu i zwalnianie pamięci. Uruchom go po zbudowaniu modułów.

## Zmiany w 0.23.0

- Pełny test i **Start, obroty i WebGL 2** porównują w jednej sesji historyczny renderer 0.21.0 z bieżącym. Wersja odniesienia pochodzi sprzed wzrostu kosztu klasycznych aur w raporcie 0.22.0.
- Dwie nowe próby WebGL 2 sprawdzają próg przekazywania prostokątów do GPU oraz pozostawienie atlasu tekstur w WebGL 2. Próby są odłączone od rysowania gry. [Metoda i ograniczenia](docs/diagnostyka-023.md).
- W symulacji A/B grupy 200 postaci z 8 i 200 arkuszami przechodzą po trzy serie ze zgodnym momentem kroku i po trzy z przesunięciem faz. Raport łączy skoki czasu z liczbą nowych warstw, obrysów i rozszerzeń pamięci.
- Osobny pomiar rozdziela koszt warstw oraz sprawdza wejście kolejnych grup bez czyszczenia buforów między nimi.

## Zmiany w 0.22.0

- Aury klasyczne i konturowe korzystają ze wspólnej pamięci obrysów. Dodatkowe pozy chodu mieszczą się początkowo w 512 KiB. Gdy wracają niedawno usunięte pozy, silnik może wykorzystać do 3 MiB łącznie na dodatkowe pozy. Przydziela pamięć na żądanie. Bieżące obrysy i pozostałe warstwy są liczone osobno.
- Silnik przygotowuje atlas atmosfery i warstwy aury w osobnych chwilach bezczynności. Przy zbliżaniu się postaci do widoku może skorzystać z załadowanego już modułu. Widoczne postacie nigdy nie czekają na kolejkę przygotowań.
- Wspólny raster szybciej obsługuje odcinki leżące w całości w buforze. Atmosfery wykorzystują gotowe parametry torów cząstek. Aury kierunkowe mogą dzielić obliczenia dla tego samego czasu animacji. Tempo i kolejność warstw pozostają bez zmian.
- Próba WebGL 2 porównuje także pełne klatki efektów z Canvas 2D. Sprawdza prostokąty oraz składanie tekstur wraz z atmosferą. W grze działa Canvas 2D. [Wyniki lokalne i zasady tworzenia efektów](docs/optymalizacja-022.md).

**Diagnostyka → Silnik → Pełny test silnika** uruchamia całą serię w pojedynkę. Przy 57 FPS zarezerwuj około 8 minut i czas pobierania modułów. Pozostaw aktywną kartę z otwartym panelem. Po zakończeniu użyj **Kopiuj raport**. Zmiana zakładki w panelu, walka, ukrycie karty lub ręczne zatrzymanie przerywa serię i przywraca ustawienia. Samą symulację uruchamia **Symulacja A/B i GPU**.

## Zmiany w 0.19.1

W 0.19.0 podłoże rysowało się przed terenem, więc klient zakrywał je podczas rysowania mapy. Kolejka NI wyświetla teraz najpierw teren, potem atmosferę i podłoże, a dalej znaczniki, ozdobę i postać. Test w `tests/map_effects.py` sprawdza widoczne piksele po posortowaniu kolejki z nieprzezroczystym terenem.

Wzory 07–12 korzystają z ośmiosekundowej animacji podłoża i trzech planów atmosfery z podglądu Thuzal. Ruchomy pas światła ma własny rytm dla każdego wzoru. Do wersji 0.23.0 zewnętrzna animacja odpowiadała bazowej sylwetce, a cienka wewnętrzna linia śledziła bieżącą klatkę stroju. Kolory nicku przesuwają się w cyklu czterosekundowym. Rozmiar widoku, strój, oświetlenie gry i interpolacja elementów atlasu mogą zmienić wygląd względem podglądu.

## Uruchomienie

Po odświeżeniu gry porównaj wersję z manifestem z gałęzi `main` w oknie **✦ Aury**. [Instalator 0.6.2 dla Tampermonkey](https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js) pobiera panel, a następnie tylko potrzebne moduły. Starszy instalator z obsługą dwóch plików nadal działa dzięki zbiorczemu modułowi zgodności. Każdy moduł pochodzi z wersji wskazanej w manifeście i podlega kontroli SHA-256. Efekty powstają lokalnie bez pobierania grafik.

- Dodatek zapisuje wybraną aurę, pozycję panelu, przełączniki warstw oraz pozycję suwaka 65–145% względem rozmiaru bazowego. Kontury są dopasowane do klatki postaci.
- **Sam obrys postaci** tworzy świetlistą otoczkę w trzech kolorach wybranej aury. Tuż przy ciele biegnie jasna linia, za nią pas koloru, a dalej dwie coraz rzadsze warstwy pikseli. Całość pulsuje w rytmie animacji. Działa też w symulacji. Suwak rozmiaru znika na czas podglądu i wraca z poprzednią wartością. Po odświeżeniu gry wraca normalna animacja.
- **Symulacja** przypisuje pozostałym graczom losowe wzory lub ten sam wzór co własnej postaci. Na prawym końcu suwaka uwzględnia wszystkich widocznych. Przypisania i podgląd obrysu są tymczasowe.
- Przycisk i nagłówek okna można przeciągać. Ukryty przycisk przywrócisz z menu Tampermonkey.

## Warstwy aury

Domyślnie wszystkie cztery elementy są aktywne. Zachowana preferencja nicku ma pierwszeństwo.

- **Sylwetka** łączy ruchomy ornament i obrys aktualnej klatki postaci. Podgląd „Sam obrys postaci” tymczasowo pomija ozdoby, podłoże i atmosferę.
- **Podłoże** porusza się ze stopami gracza. Każdy gracz ma własne położenie, a osoby z takim samym wzorem współdzielą animację.
- **Atmosfera** jest przypisana do własnej aury pikselowej. Animacja trwa również podczas zmiany klatki stroju i przesuwania kamery. Tryb samego obrysu, ukrycie postaci przez klienta i walka nadal wyłączają tę warstwę. Silnik nie przygotowuje atmosfer mijanych graczy.
- **Tożsamość** korzysta z palety wybranej aury na czacie, w HUD-zie i w dymku własnej postaci. Symulacja innych graczy dotyczy tylko mapy.

## Klasyczne aury pikselowe

| ID | Aura | Animacja specjalna lub ruch |
| --- | --- | --- |
| p01 | Dziewięć ogonów | Wachlarz ogonów zgodny z kierunkiem postaci |
| p42 | Żar feniksa | Odrodzenie |
| p43 | Krew zmierzchu | Lot nietoperzy |
| p44 | Lodowe ostrza | Rozprysk lodu |
| p45 | Jad skorpiona | Uderzenie żądła |
| p46 | Pięści Tytana | Wstrząs |
| p47 | Smok przypływu | Wodny smok |
| p48 | Świt serafina | Blask serafina |
| p49 | Widmo błyskawicy | Dwa powidoki podczas ruchu |
| p50 | Pawi majestat | Fala barw |
| p51 | Duch Pradawnej Bestii | Wycie bestii |

Warstwy przed postacią i za nią powstają w Canvas 2D. Dziewięć ogonów ma niskie mocowanie i pełny wachlarz widoczny od tyłu.

### Tworzenie kolejnego motywu pikselowego

Definicje `scenery` w poszczególnych plikach `src/auras/pixel/` wiążą ID z kolorem nieba, akcentem, wzorem grawerunku, symbolem, ruchem i liczbą symboli pod stopami. Wspólny motyw w `symbols.js` rysuj w polu 28 × 28 w trzech fazach. W `ground.js` część nieruchoma powstaje raz na aktywny wzór. Warstwa 144 × 72 przechowuje tylko bieżącą klatkę. Przy 100% jest wyśrodkowana na stopach i zachowuje orientację względem mapy podczas obrotu. Gracze z tym samym wzorem współdzielą animację. Skala postaci jest nakładana przy rysowaniu.

`sky.js` korzysta ze wspólnego silnika `createAtmosphere` i przygotowuje atlas 132 × 96 dla własnej aury. Po zmianie motywu zwalnia poprzedni atlas. Dla każdej nowej ścieżki sprawdź liczbę poleceń w pełnym cyklu, marginesy ikon i czytelność środka ekranu. Nie dodawaj osobnych zegarów ani kopii atmosfery dla innych graczy.

## Nick w grze

- W dymku własnej postaci i górnym HUD-zie gradient obejmuje nick, poziom i profesję, np. **Damar (83w)**. Nazwa klanu, łup i ekwipunek zachowują kolory klienta. Silnik nie dodaje napisów ani ramek na mapie.
- Na czacie autor własnej zwykłej wiadomości otrzymuje kolor aktywnej aury. Rozpoznanie korzysta z natywnych danych autora (ID konta lub, gdy brak tego pola, zgodnego ID aktualnej postaci). Nie kolorujemy na podstawie samego nicku. Treść, odbiorca, kanał, czas i specjalne/systemowe wiadomości pozostają bez zmian. Wiadomości utworzone przed podłączeniem dodatku bez wiarygodnych danych autora zachowują natywny wygląd.
- Przełączenie aury zmienia kolor oznaczonych wiadomości, a wyłączenie animowanego nicku lub aury przywraca natywne kolory. Żadne dane czatu nie są przesyłane poza klienta gry.

## Pomiary

**Diagnostyka → Test A/B** obejmuje własną aurę z podłożem i atmosferą przy ustawieniach suwaka 65%, 100% i 145%, sam obrys, grupę z różnymi wzorami i grupę ze wspólnym wzorem. Każda próba porównuje po 10 sekund z aurami i bez nich. Można chodzić po tej samej mapie. Raport pokazuje ruch i postój, zmienną liczbę widocznych postaci i wzorów oraz użycie buforów. Gdy w trakcie przygotowania próby grupowej widoczna jest tylko własna postać, seria dodaje lokalnie dziewięć ruchomych aur i oznacza wynik jako „Symulacja +9”. Zastępstwo działa tylko w trakcie tego scenariusza. Klient nie otrzymuje fikcyjnych graczy. Ruch w tej serii dotyczy prawdziwej własnej postaci.

**Diagnostyka → Silnik → Pełny test silnika** wykonuje kolejno pięć etapów. Każdy można również uruchomić oddzielnie.

1. **Start i obroty** mierzą pierwsze rysowanie oraz cztery kierunki ogonów. Eksperyment WebGL 2 korzysta z osobnego płótna poza mapą.
2. **Profil** mierzy parę podstawowych warstw każdego wzoru w katalogu po rozgrzewce w trzech przebiegach po 120 chwil animacji. Oddzielnie liczy operacje rysowania. Pełny koszt ruchu i atmosfery sprawdzaj w symulacji A/B.
3. **Spotkania i tłum** obejmują 50, 100 i 200 syntetycznych postaci. Każdą grupę sprawdzamy z jednym wzorem, z samym obrysem wokół animowanej postaci bez obrotów, z obrotami, z obrotami i obrysami oraz przy różnym wzroście. Do każdego rozmiaru tłumu dochodzi próba sześciu wzorów p42–p47 z jedną atmosferą. Łącznie daje to 18 prób. Cztery dodatkowe sceny odtwarzają krok jednej lub dwóch postaci. Dla porównywalności protokół 6 zachowuje klasyczne próby bez dodatkowego podłoża i atmosfery. Pełne warstwy są uwzględnione w symulacji A/B.
4. **Symulacja A/B i GPU** rysuje w osobnym podglądzie te same postacie w układzie bez/z/z/bez. Okno gry pozostaje aktywne. Symulacja obejmuje brak przypisania, postój, krok, obrys, sylwetkę, podłoże, atmosferę Żaru feniksa, Dziewięć ogonów z własną atmosferą, mieszane grupy 2/5/10/11/20/50/100/200 i wspólny wzór u 10/200 osób. Próby pełnego efektu porównują 1280×720, 1920×1080 i 2560×1440. Dodatkowy rozmiar klienta jest uwzględniany od 320×200 do 4 194 304 pikseli i 4096 px na bok, o ile nie powtarza jednego z powyższych.
5. **Pamięć** obejmuje trzy cykle po 20 sekund zmian w grupie z jedną postacią na każdy wzór i 10 sekund z jedną aurą. Raport mierzy czas powrotu do jednego zestawu, pamięć powierzchni oraz osobno tablice geometrii. Jeśli przeglądarka udostępnia orientacyjny rozmiar sterty JS, dotyczy on całej strony. Próbki co około 200 ms mogą pominąć krótkie skoki.

### Jak czytać symulację

- Sekcja „Obrysy klasyczne” porównuje te same 200 postaci w dwóch kolejnościach. „Wejście” mierzy przygotowanie pierwszej pozy grupy, a „kolejne 17” to średnia z pozostałych klatek rozruchu. Po rozgrzewce porównuj średni czas JS, P95 odstępów między klatkami i pamięć. W ostatniej kolumnie oczekujemy zera różnic pikseli względem osobnych płócien. Test jest też częścią pełnej serii.

- Stały zegar 60 Hz steruje pozycjami i animacją. Pomiary FPS i odstępów pochodzą z rzeczywistych wywołań klienta. Każdy etap odrzuca 8 klatek rozgrzewki i mierzy 60 kolejnych. Standardowy test współdzieli jeden arkusz z trzema pozami 32×48. Próby strojów używają 4 arkuszy dla 50 osób, 8 dla 100 i 200 oraz 200 dla 200. Arkusze to syntetyczne sylwetki. Porównuj te same sceny i liczby arkuszy. Rozdzielczość dotyczy płótna podglądu. Pełny koszt strony zależy też od mapy, pozostałych dodatków i kompozytora.
- P95 i P99 są percentylami odstępów między wywołaniami. Odchylenie standardowe opisuje ich rozrzut. 1% low to 1000 podzielone przez średnią najwolniejszego 1% odstępów w ms. Przy 120 próbkach skrajne wyniki zależą od dwóch klatek. Mix 20, Mix 200, wszystkie cztery testy 200 osób z wieloma arkuszami i ruch w 1920×1080 łączą trzy serie, dając po 360 odstępów na wariant i cztery próbki w 1% low. Przy ostrzeżeniu powtórz test. Czas wejścia obejmuje pierwszą klatkę z pustymi buforami po załadowaniu modułów. Dla mieszanych grup 50, 100 i 200 raport zawiera również koszt pierwszego rysowania po rozłożeniu pracy na wcześniejsze wywołania, sumę czasu przygotowania i najdroższy krok. Porównaj oba koszty, bo przeniesienie pracy w czasie nie gwarantuje zmniejszenia jej sumy. Progi JS, spadki FPS i wzrost P95 służą ocenie wyników i nie sterują jakością gry.
- W wierszu obrysów „zastąpienia” oznaczają ponowne użycie bufora dla innej pozy, „powroty po wyparciu” to ponowne żądania brakującej pozy z krótkiej historii, „brak miejsca” oznacza brak budżetu na dodatkową pozycję, a „rozszerzenia” zliczają nowe bufory powyżej 512 KiB. Wartości dotyczą klatek mierzonych, pomijają rozgrzewkę. Liczniki mogą się pokrywać. Maksimum nowych obrysów w jednej klatce ujawnia nagłe spiętrzenie pracy.
- Canvas 2D nie udostępnia zegara wykonania poleceń GPU. Oddzielny test WebGL 2 używa EXT_disjoint_timer_query_webgl2. Mierzy czyszczenie i składanie dwóch gotowych warstw Księcia nocy z opcjonalnym tłem, z 20 odczytów na wariant. Tekstury są przesyłane przed pomiarem. Renderer może być programowy. Brak rozszerzenia, utrata kontekstu, niestabilny zegar lub przekroczenie czasu kończą tylko tę próbę. Wynik nie opisuje kosztu GPU gry ani Canvas 2D. Nie należy odejmować czasu JS od czasu klatki w celu wyliczenia GPU.

Czas JS nie obejmuje pracy GPU. Rozmiary powierzchni są szacunkowe i nie obejmują całej pamięci przeglądarki. Dane porównawcze zostają lokalnie.

## Jak działa optymalizacja Canvas 2D

Wydanie z samymi aurami pikselowymi zawiera atmosfery w `dist/classic.js`. Opcjonalny moduł `dist/map.js` powstaje przy dodaniu wzorów konturowych. `src/engine/map.js` współpracuje ze wspólnym zegarem i adapterem gry. `src/engine/atmosphere.js` tworzy atlas 320 × 256 i tło gradientowe 176 × 99 z definicji w `src/effects/map/sky.js`. Dynamiczny arkusz zawiera tylko potrzebne wiersze. Przy szybkiej zmianie motywu silnik używa go ponownie. Zwalnia arkusz po pełnym okresie bez użycia lub przy resecie. Dla lodu oznacza to 280 × 128 px i 70 KiB mniej łącznie dla płótna i roboczej tablicy RGBA. Pozycje cząstek trafiają do jednej wielokrotnie wykorzystywanej tablicy. Koszt przygotowania atmosfery nie zależy od liczby graczy. Silnik nie kopiuje pełnego ekranu ani nie odczytuje obrazu mapy.

`src/effects/map/art.js` rysuje lokalne motywy. Gęste grupy pikseli składa w buforze RGBA z `src/effects/map/raster.js`. Pełny kolor można zapisać jednym słowem 32-bitowym. Dla półprzezroczystego prostokąta wynik mieszania można wykorzystać ponownie tylko przy identycznym kolorze i kryciu pikseli docelowych w obrębie tego samego polecenia. Kolejność nakładania pozostaje stała. Bufor roboczy podłoża jest wspólny i zwalniany po bezczynności. Przy dodawaniu wzoru sprawdź granice obu warstw w całym cyklu, przezroczystość przy nakładaniu i powrót pamięci po zmianie wzoru.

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

Zacznij od [schematu tworzenia aur](docs/schemat-aur.md). Istniejące podłoża, ozdoby i atmosfery można zestawiać w pliku jednej aury. Poniższe wskazówki dotyczą rozszerzania biblioteki elementów konturowych.

### Nowe elementy konturowe

1. W `src/effects/map/art.js` dodaj nazwany element do `grounds` lub `ornaments`. Przy podłożu określ granice względem stóp. Wymiary samej postaci pozostają niezależne od obszaru ozdoby.
2. Nową atmosferę w `src/effects/map/sky.js` zarejestruj pod własną nazwą w `skies`. Funkcja `theme(tint, opacity, capacity, tracks, sheet)` opisuje kolor tła, krycie, pojemność listy, kolejność ruchu elementów i opcjonalny arkusz dynamiczny. Wzory 07–12 mają okres 240 kroków przy 30 Hz.
3. Korzystaj ze wspólnych funkcji `climate`, `sides`, `trails` i `distance`. Własna funkcja otrzymuje atlas, funkcję `add` i fazę cyklu od zera do jedności. Zgłasza kolejne elementy przez `add(indeks, x, y, krycie, szerokość, wysokość)`. Współrzędne są względne wobec punktu (702, 408) na planszy 1408 × 791. Zachowaj kolejność przezroczystych warstw. Pomiń własne zegary, płótna, odczyty z mapy i osobne pętle animacji.
4. Motywy wielokrotnego użytku rejestruj raz w `motifs` przez `tile`. Domyślnie mają ostre krawędzie. Tylko miękkie elementy, np. mgła, potrzebują interpolacji. Dla zmiennej geometrii przekaż `sheet` z wymiarami komórki, liczbami kolumn i wierszy oraz funkcją `paint(raster, t)`. Pierwsza komórka ma indeks −1, kolejna −2. Nie zapisuj całej animacji w atlasie.
5. Ustal pojemność z maksymalnej liczby zgłoszeń w jednym kroku. Sprawdź cały okres, zmianę wzoru, zmianę rozmiaru okna i zwolnienie buforów. Przepełnienie atlasu lub listy oznacza błąd definicji. Testy zgodności z poprzednią wersją obejmują jej wzory. Dla nowego efektu dodaj własną próbę pełnego cyklu.

### Sylwetka 32 × 48 px

`spriteCell` w `src/engine/layout.js` opisuje bazową klatkę. Jeśli klient udostępnia własne wymiary, adapter je respektuje. `src/engine/outlines.js` pobiera aktualny wycinek postaci z `drawIcon`, bez odczytywania pikseli mapy. Podgląd `outlineOnly` śledzi wycinek klatki także podczas kroku i obrotu. Jeśli klient nie udostępnia klatki, pomija obrys. Pełna aura może wtedy nadal się animować.

W pełnych aurach konturowych `src/engine/silhouette.js` oblicza kwadraty odległości od najbliższego widocznego piksela stroju. Pole 52 × 68 zajmuje 3536 B na pozę. Przy pierwszym użyciu pozy silnik wygładza odległości w poziomie i pionie z wagami 1, 2, 1. Zapisuje je z dokładnością do 1/16 px. Wartość 0 oznacza wnętrze stroju, 16 bezpośrednie sąsiedztwo, a 255 obszar poza zasięgiem. Tablica barw i przezroczystości zajmuje 1 KiB na aktywny wzór. Koszt obejmuje także wspólne bufory robocze i maksymalnie 48 kolorowych płócien przydzielanych w miarę potrzeb. Do tworzenia nowych konturów używaj `mantle.band` z paletą i falą szerokości. Pozostaw śledzenie krawędzi silnikowi. Sylwetka zastępcza służy wyłącznie do podglądów i pomiarów bez postaci.

W trybie samego obrysu, przy innym wymiarze klatki konturowej lub blokadzie odczytu pikseli `src/engine/aura-edge.js` rozszerza maskę sylwetki do 1, 2, 4 i 7 px. Odejmowanie poprzedniej maski od następnej daje cztery pasma. Pierwsze korzysta z `preset.light`, drugie z `preset.c`, dwa ostatnie z `preset.dark`. Krycie kolejnych pasm wynosi 100%, 82%, 38% i 12% przed uwzględnieniem pulsowania. Przezroczysty środek pozostawia strój i twarz bez zmian. Rozwiązanie korzysta tylko z operacji Canvas 2D i działa również wtedy, gdy przeglądarka blokuje bezpośredni odczyt pikseli grafiki.

Dla klatki 32 × 48 ta otoczka zajmuje do 46 × 62 px. Dwa robocze płótna silnik współdzieli między postaciami. Gotową otoczkę przechowuje według źródła, wycinka i palety. Pulsowanie zmienia przezroczystość przy nakładaniu gotowej warstwy. Profil par warstw mierzy ozdobę i podłoże bez postaci. Koszt dopasowania obrysu do kroku widać w próbach tłumu oraz w serii A/B.

### Mocowanie z osobnymi warstwami

Wzór pikselowy może rozdzielić elementy na całe części widoczne przed i za postacią zwróconą na północ. Przykład w `src/auras/pixel/p01.js` używa `mount.back = { pivot: 14, height: 0.125, side: 0.1, nearOnly: true }`. W ujęciu od tyłu i w obu profilach rysuj nasadę w lokalnym punkcie `(0, -pivot)`. Pole `height` określa wysokość nasady nad stopami. Opcjonalne pole `side` przesuwa ją w profilu w stronę pleców i domyślnie wynosi zero. Oba przesunięcia są ułamkami wysokości postaci. Silnik zaokrągla je do pikseli postaci, a następnie uwzględnia skalę efektu i odbicie. Podłoże i cząsteczki zachowują własne położenie.

W funkcji rysującej sprawdź `backLayer`. Dla `far` rysuj elementy zasłaniane przez postać, dla `near` pozostałe. Każdy element przypisz do jednej warstwy. W profilu i przy patrzeniu na południe `backLayer` jest puste. Cząsteczki na pierwszym planie nadal korzystają z `front`. Wzory bez `mount.back` zachowują dotychczasowe zasady z 0.17.0. Generator i silnik używają tej samej kolejności ujęć w `src/engine/poses.js`.

Włącz `mount.back.nearOnly`, gdy postać zwrócona na północ ma mieć cały efekt na pierwszym planie. Silnik wywoła `near` dla wszystkich elementów mocowania i pominie bufor `far`. Maska głowy wciąż obejmuje cząsteczki. Nie wycina fragmentów wachlarza, również przy współdzieleniu animacji przez postacie o różnym wzroście. Opcje `nearOnly` i `overhead` wykluczają się.

Gdy `mount.back.overhead` jest włączone, warstwa `far` służy wyłącznie ozdobie nad głową. Narysuj ją wokół pionowej osi postaci, przyjmując szczyt głowy na lokalnej wysokości 48 px. Widok od tyłu i oba profile współdzielą tę samą ozdobę. W `src/auras/pixel/p19.js` skrzydła korzystają z `near` oraz `profile`, a tarcza słoneczna pozostaje w `far`. Widok od przodu nadal rysuje wszystkie elementy w jednym przebiegu za sylwetką.


### Późniejsze przeniesienie do panelu DA

`createAssignedScene` tworzy scenę mapy bez panelu wyboru i symulatora. Parametr `assignments` to dostarczana przez hosta mapa z jednym obiektem wzoru pod tekstowym ID konta. Host przekazuje już rozpoznane definicje aur z danych PA i aktualizuje mapę poza pętlą renderowania. Zmiana wpisu zastępuje efekt przy kolejnym rysowaniu, usunięcie go wyłącza. Gdy ID konta lub wpisu brakuje, postać pozostaje bez aury. Domyślny odczyt `actor.d.account` można zastąpić przez `accountOf`. Nie ma dopasowania po nicku ani ID postaci.

Ten adapter jest testowany w repozytorium jako część do późniejszej integracji. Nie jest ładowany w instalatorze laboratoryjnym. Nie nawiązuje połączenia z PA ani nie zapisuje przydziałów.

Punktem wejścia jest `createEngine({ loadModule, notify, requestIdle, cancelIdle, clock })`. Opcjonalne funkcje bezczynności odpowiadają metodom przeglądarki, a zegar zwraca milisekundy. Jeśli lista nadchodzących postaci jest znana wcześniej, host może wywołać `scene.prepare(actors, hero)`. Drugi argument wskazuje lokalną postać, dla której można przygotować atmosferę. Bez niego `scene.prepare(actors)` przygotowuje tylko warstwy postaci i ich pozy. Silnik ustala aktywną atmosferę z bieżącego przypisania lokalnej postaci podczas rysowania. Przy zmianie sceny wywołaj `scene.reset()`, aby anulować przygotowanie. Host mapuje klucz `pixel` na `dist/classic.js` z funkcją `createRenderer`. Przy aktywnych wzorach konturowych klucz `map` wskazuje `dist/map.js` z funkcją `createMapRenderer`. Plik `dist/pixel.js` służy wyłącznie do zgodności ze starszymi instalatorami. Adapter mapy otrzymuje `resolve(actor, self)`. Dane przypisań są odczytywane lokalnie poza żądaniami sieciowymi podczas rysowania.

## Budowa i testy

Wymagane są Node.js 22 lub nowszy, npm oraz Python z Playwright i Chromium. Zmienna `CHROMIUM` może wskazywać plik wykonywalny przeglądarki.

```sh
npm ci
npm run build
npm test
python tests/browser.py
python tests/dynamics.py
python tests/arkana.py
BASELINE=/ścieżka/do/0.37.0 python tests/base_scale.py
python tests/retired.py
python tests/scenery.py
python tests/scenery_crowd.py
python tests/edge.py
python tests/atlas.py
BASELINE=../v261 python tests/atlas_compare.py
python tests/directions.py
python tests/diagnostics.py
python tests/suite.py
python tests/memory.py
python tests/crowd_bench.py
python tests/startup.py
# Opcjonalnie z lokalną kopią 0.21.0
REFERENCE21=../v21 python tests/startup.py
python tests/gpu.py
python tests/bench.py
```

Dla testów `tests/visual.py`, `tests/foreground.py`, `tests/atmosphere.py` oraz `tests/atlas_compare.py` ustaw `BASELINE` na osobny katalog wydania 0.26.1. Historyczny test `tests/contour_compare.py` porównuje zmiany obrysu względem 0.24.0. Dla `tests/pixel_frames.py` punktem odniesienia pozostaje 0.18.1. Testy porównują warstwy, kierunki i animację bez aktywnej sesji gracza.

### Wydanie

1. Zapisz źródła i zbudowane moduły w pierwszym commicie. Wersja pochodzi z `package.json`.
2. Uruchom `npm run build -- "$(git rev-parse HEAD)"`. Plik `manifest.json` wskaże pierwszy commit i sumy SHA-256 jego plików. Sprawdź, czy ponowna budowa nie zmieniła `dist` ani źródeł.
3. Uruchom `npm test` oraz testy przeglądarkowe z nowym manifestem. Zapisz sam manifest w drugim commicie. Opublikuj oba razem. Przy kolejnych aktualizacjach modułów wystarczy odświeżenie gry po odświeżeniu pamięci podręcznej GitHuba.

W katalogu `docs` pozostają historyczne pomiary poprzednich wydań.
