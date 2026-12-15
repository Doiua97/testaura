# Profil wszystkich aur w wersji 0.12.0

## Co poprawiać w pierwszej kolejności

Najwięcej czasu zajęły trzy wzory pikselowe. Każdy z nich przekroczył dwukrotność mediany tej rodziny w pomiarze nowej pary warstw. To kolejność do sprawdzenia na komputerze gracza. Silnik nie rozpoznaje tych wzorów po ID i nie zmienia im jakości ani częstotliwości. W tej wersji pozostały wszystkie oryginalne animacje.

| Priorytet | Wzór | Co sprawdzić w definicji aury |
|---|---|---|
| 1 | Lustrzany rozłam | Dwanaście obracanych odłamków z własnymi wypełnieniami i krawędziami. To najdroższa nowa para warstw, choć sam czas wykonania funkcji tworzącej warstwy jest niższy niż w Dziewięciu ogonach. Przy obrotach łączenie pikseli potrafi zmienić przezroczystość krawędzi. Warto porównać koszt składania gotowych fragmentów i najpierw sprawdzić zgodność obrazu. |
| 2 | Dziewięć ogonów | Dziewięć wstęg po 26 próbek oraz wiele ścieżek i tablic tworzonych dla każdego ogona. To najdroższe samo generowanie. W pierwszej kolejności warto współdzielić wyniki trygonometrii i ponownie używać tablic roboczych. |
| 3 | Szept głębin | Cztery macki po 35 przekrojów, każdy z wieloma nakładającymi się elipsami. Szablony elips już pomogły. Przy kolejnych pracach warto zbadać koszt rysowania w pełni zasłoniętych części. |

**Druga kolejność** obejmuje Widmową flotę i Skarabeusza słońca. W pierwszej warto sprawdzić fale rysowane punkt po punkcie i obracane żagle, w drugiej wielokrotnie przeliczane segmenty skrzydeł. W HD żaden wzór nie przekroczył dwukrotności mediany rodziny. Przy pracy nad pamięcią warto zacząć od **Korony Żywiołów** (około 0,61 MiB w izolacji), zwłaszcza palety poświat. Wspólne poświaty różnych wzorów mogą zajmować pamięć tylko raz na scenie.

## Jak odczytać wyniki

Test lokalny w Chromium 141.0.7390.0, bez sesji gracza. Pięć przebiegów każdej wersji, z naprzemienną kolejnością wersji i wzorów. Skala HD 70%, pikselowa 100%, postać odniesienia 48 px, powiększenie 100%. Każdy wzór korzysta z 10 chwil rozgrzewki oraz 120 kolejnych chwil animacji przy kroku 1/30 s. To 4 s ruchu, które mogą nie obejmować całego cyklu efektu. W tabeli każda wartość jest medianą pięciu wyników dla danego wzoru.

- **Nowa** oznacza średni czas wykonania obu wywołań rysowania, łącznie z przygotowaniem dwóch nowych warstw. Jest podstawą rankingu. Obie wersje mierzy ten sam zewnętrzny zegar.
- **Generowanie** i **P95** opisują wyłącznie funkcje tworzące zawartość obu buforów w 0.12.0. P95 to czas, w którym zmieściło się 95% próbek. Osobny pomiar wewnątrz silnika działa tylko w profilu.
- **Gotowa** to koszt ponownego użycia już utworzonej pary, uśredniony z czterech powtórzeń dla każdej chwili. **MiB** obejmuje zdekodowaną grafikę i zachowane bufory danego wzoru po rozgrzaniu. Powierzchnia docelowa testu, obrys postaci i ramka nicku są pominięte.
- Czasy w ms dotyczą wywołań Canvas 2D z JS. Przeglądarka może wykonać część odłożonej pracy przy pierwszym kopiowaniu obrazu. Rozdzielczość zegara i obciążenie wpływają na wynik. Pomiar nie obejmuje pełnej pracy GPU, całej gry, sieci ani sterty JS. Małe różnice wymagają powtórzenia.

Dla 20 wzorów pikselowych mediana średnich z całych przebiegów zmieniła się z **0,542 do 0,461 ms** na nową parę (około 15% mniej). Dla 17 wzorów HD wynik to **0,303 i 0,306 ms**. Pojedyncze wzory miały dłuższe czasy. Ocena całej rodziny daje każdemu wzorowi tę samą wagę. W grze wynik zależy też od liczby wyświetlanych postaci, współdzielonych klatek i tempa odświeżania.

| Wzór | Rodzina | Nowa 0.11 | Nowa 0.12 | Generowanie | P95 | Gotowa | MiB |
|---|---|---:|---:|---:|---:|---:|---:|
| Lustrzany rozłam | Pikselowa | 1,427 | 1,432 | 0,292 | 0,400 | 0,003 | 0,28 |
| Dziewięć ogonów | Pikselowa | 1,062 | 0,903 | 0,425 | 0,700 | 0,002 | 0,28 |
| Szept głębin | Pikselowa | 1,150 | 0,802 | 0,288 | 0,500 | 0,002 | 0,28 |
| Widmowa flota | Pikselowa | 0,577 | 0,614 | 0,175 | 0,300 | 0,003 | 0,28 |
| Skarabeusz słońca | Pikselowa | 0,581 | 0,530 | 0,239 | 0,400 | 0,003 | 0,28 |
| Osiem pieczęci | Pikselowa | 0,507 | 0,453 | 0,109 | 0,300 | 0,002 | 0,28 |
| Ćma księżycowa | Pikselowa | 0,465 | 0,449 | 0,154 | 0,300 | 0,002 | 0,28 |
| Różany urok | Pikselowa | 0,445 | 0,437 | 0,165 | 0,300 | 0,002 | 0,28 |
| Horyzont zdarzeń | Pikselowa | 0,848 | 0,427 | 0,198 | 0,400 | 0,002 | 0,28 |
| Kryształowa Pustynia | HD | 0,355 | 0,388 | 0,148 | 0,300 | 0,003 | 0,35 |
| Feniks Odrodzenia | HD | 0,363 | 0,368 | 0,156 | 0,300 | 0,004 | 0,21 |
| Kuźnia olbrzymów | Pikselowa | 0,516 | 0,366 | 0,152 | 0,300 | 0,002 | 0,28 |
| Jeleń Gromu | Pikselowa | 0,433 | 0,355 | 0,138 | 0,300 | 0,002 | 0,28 |
| Szept Otchłani | HD | 0,354 | 0,350 | 0,125 | 0,300 | 0,004 | 0,32 |
| Kartograf nieba | Pikselowa | 0,493 | 0,344 | 0,135 | 0,300 | 0,002 | 0,28 |
| Widmowy Rycerz | HD | 0,318 | 0,332 | 0,111 | 0,300 | 0,006 | 0,32 |
| Smocza Pieczęć | HD | 0,453 | 0,313 | 0,141 | 0,300 | 0,004 | 0,21 |
| Astralna Korona | HD | 0,312 | 0,312 | 0,127 | 0,300 | 0,004 | 0,22 |
| Widmowy Jeździec | HD | 0,268 | 0,312 | 0,101 | 0,200 | 0,005 | 0,22 |
| Korona Żywiołów | HD | 0,302 | 0,307 | 0,113 | 0,300 | 0,004 | 0,61 |
| Chór kryształów | Pikselowa | 0,409 | 0,288 | 0,110 | 0,200 | 0,002 | 0,28 |
| Pradawny Gaj | HD | 0,287 | 0,288 | 0,107 | 0,200 | 0,003 | 0,22 |
| Złoty Strażnik | HD | 0,283 | 0,286 | 0,108 | 0,200 | 0,003 | 0,42 |
| Zegar Wieczności | HD | 0,279 | 0,284 | 0,107 | 0,300 | 0,004 | 0,22 |
| Żniwiarz Cieni | HD | 0,294 | 0,278 | 0,114 | 0,200 | 0,004 | 0,23 |
| Relikwiarz Otchłani | HD | 0,258 | 0,276 | 0,103 | 0,200 | 0,004 | 0,21 |
| Brama snów | Pikselowa | 0,294 | 0,273 | 0,076 | 0,200 | 0,002 | 0,28 |
| Nocny Władca | HD | 0,297 | 0,270 | 0,102 | 0,200 | 0,004 | 0,39 |
| Taniec karpi | Pikselowa | 0,407 | 0,270 | 0,106 | 0,200 | 0,002 | 0,28 |
| Krwawy Księżyc | HD | 0,256 | 0,256 | 0,094 | 0,200 | 0,004 | 0,21 |
| Lodowy Władca | HD | 0,233 | 0,244 | 0,094 | 0,200 | 0,003 | 0,21 |
| Serce Burzy | HD | 0,243 | 0,217 | 0,077 | 0,200 | 0,003 | 0,21 |
| Rubinowa talia | Pikselowa | 0,243 | 0,214 | 0,059 | 0,200 | 0,002 | 0,28 |
| Papierowe żurawie | Pikselowa | 0,213 | 0,208 | 0,062 | 0,200 | 0,003 | 0,28 |
| Deszcz komet | Pikselowa | 0,200 | 0,175 | 0,052 | 0,200 | 0,002 | 0,28 |
| Grzybowy dwór | Pikselowa | 0,199 | 0,164 | 0,067 | 0,200 | 0,002 | 0,28 |
| Strażnicy lampionów | Pikselowa | 0,148 | 0,153 | 0,050 | 0,100 | 0,001 | 0,28 |

## Symulacja tłumu i pamięć

W `tests/crowd.py` każda scena miała trzy przebiegi po 120 klatek po rozgrzewce. Kolumny podają średnią i P95 w ms. Test obejmuje syntetyczne postacie, aury, ramki, sortowanie i wymuszony odczyt jednego piksela na testowym Canvas 2D w Chromium z wyłączonym GPU. Nie przeliczaj go na FPS Margonem. W zwykłym podglądzie dodatek nie odczytuje pikseli z płótna gry.

| Scena | Średnia 0.11 | Średnia 0.12 | P95 0.11 | P95 0.12 |
|---|---:|---:|---:|---:|
| 17 postaci, pikselowe | 2,78 | 2,63 | 4,60 | 4,40 |
| 100 postaci, mieszane | 7,83 | 7,14 | 12,00 | 10,50 |
| 200 postaci, mieszane | 11,69 | 10,51 | 15,30 | 14,90 |
| 200 postaci różnej wysokości, mieszane | 16,60 | 15,28 | 21,10 | 19,20 |
| 200 postaci z tą samą HD | 4,12 | 4,29 | 5,80 | 6,50 |

Przy 200 identycznych HD średnia wzrosła o 0,17 ms. Ten przypadek wymaga powtórzenia na innych urządzeniach. Wariant z różnymi wysokościami nadal przekracza w P95 budżet 16,67 ms odpowiadający 60 FPS. Wąskim gardłem może tu być rysowanie gotowych warstw na wielu postaciach. Zmiana częstotliwości generowania nie zmniejszy liczby takich kopii.

Dwa podstawowe bufory wzoru pikselowego zmalały z 232 × 188 do 216 × 168 px. Przy 4 bajtach na piksel daje to **348 928 → 290 304 bajty**, czyli 16,8% mniej. Oryginalny punkt zakotwiczenia pozostał na (116, 120). Porównanie z wersją 0.11.0 wykazało zgodność RGBA w 2400 klatkach pikselowych i we wszystkich 148 dodatkowych obrazach z testu mapy.

W 90-sekundowej próbie z 15 symulowanymi postaciami i ramkami maksima wyniosły **5,34 / 4,81 / 4,67 MiB**. Po każdym cyklu pozostało **0,40 MiB**, jeden komplet HD i jeden zestaw buforów (Nocny Władca z ramką). Nie było oczekujących pobrań ani błędów. W oddzielnej próbie po wyjściu 16 z 17 postaci HD bez ramek pozostało 0,21 MiB zamiast 0,28 MiB. To pomiar zasobów pozostających pod kontrolą silnika. Nie dowodzi braku wycieków w wielogodzinnej sesji ani natychmiastowego odzyskania pamięci przez przeglądarkę.

## Zasady przygotowania nowej aury

1. **Dopasuj wzór do interfejsu silnika.** Dodaj `preset` oraz `draw` w jednym pliku właściwej rodziny i korzystaj ze wspólnych narzędzi. Wybór kodu rysowania odbywa się w rejestrze wzorów. Nie dodawaj warunków sprawdzających ID aury do zegara, pamięci, kolejki ani integracji z mapą.
2. **Oprzyj ruch na przekazanym czasie.** Wzór musi dać się narysować dla dowolnej chwili bez odtwarzania poprzednich kroków. Unikaj własnych pętli, timerów, `Date.now()`, `Math.random()` w każdej klatce i stanu zależnego od kolejności rysowania postaci. Używaj deterministycznych parametrów cząstek. Nie wiąż wspólnej warstwy z nickiem, pozycją ani identyfikatorem postaci.
3. **Rozdziel przód i tył.** Obliczaj tylko elementy widoczne na danej warstwie. Pozostaw silnikowi maskę twarzy, obrys i skalę. Wzór pikselowy wraz z poświatami i obrotami powinien zmieścić się w obszarze od −116 do +100 w poziomie oraz od −120 do +48 w pionie, liczonym od stóp. Zostaw margines. Test geometrii sprawdza próbki ruchu. Obejrzyj także skrajne fazy efektu.
4. **Przygotuj stałą geometrię raz.** Przenieś dane niezmienne poza funkcję rysującą. Unikaj tworzenia tablic w wewnętrznych pętlach, ponownego liczenia tych samych sinusów oraz gęstych wielokątów, których kolejne punkty po zaokrągleniu pokrywają ten sam piksel. Przy wielu obracanych fragmentach najpierw sprawdź koszt i jakość krawędzi. Przy półprzezroczystości zachowaj kolejność nakładania kolorów.
5. **Ogranicz pamięć i liczbę wywołań Canvas.** Korzystaj z pędzla i gotowych funkcji wspólnych. Unikaj osobnego płótna na postać, całych sekwencji klatek, nieograniczonych słowników po czasie, kącie lub kolorze, dużych filtrów i odczytów `getImageData` w trakcie gry. Własne zasoby wymagają limitu, wyceny w diagnostyce i zwolnienia wraz z warstwą. Nie przechowuj obiektów graczy w definicji aury.
6. **Przygotuj HD w rozmiarze docelowym.** Dla stylu `pieces` użyj 77 × 77 px, dla `layers` 83 × 83 px. Zapisz osobno przezroczysty WebP aury i ramkę według wymiarów w [README](../README.md). Pozostaw pobieranie, weryfikację, dekodowanie i anulowanie kolejce. Unikaj osadzania grafiki w JS i pobierania w `draw`.
7. **Porównaj z pozostałymi wzorami.** Uruchom testy i profil całego katalogu. Zbadaj powtarzalne odchylenia średniej i P95, koszt użycia gotowej pary i rozmiar buforów. Przy około dwukrotności mediany rodziny warto przejrzeć wzór. To wskazówka diagnostyczna bez wpływu na tempo w grze. Następnie sprawdź ruch, grupę z powtórzeniami, skrajne skale i trzy powroty do pojedynczej aury. Przed przyjęciem poprawki istniejącego wzoru porównaj RGBA w tej samej przeglądarce.

Polecenia odtwarzające testy znajdują się w [instrukcji rozwoju i weryfikacji](../README.md#rozwój-i-weryfikacja).
