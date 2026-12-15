# Aura Lab 0.13.0 — koszt rysowania i pamięć

W porównaniu z [wersją 0.12.0](https://github.com/Doiua97/testaura/tree/8f48846db9961523647cdda1455a6c6e8c61c128) największą pewną oszczędność dla aur pikselowych dały mniejsze bufory obu warstw. Czas ich generowania również spadł, choć przy rysowaniu całej sceny różnica jest mniejsza. Wszystkie wzory zachowują dotychczasowe definicje, skalę, priorytet własnej postaci i tempo animacji. Wspólny silnik Canvas 2D nie wybiera optymalizacji po ID aury.

## Jak wybraliśmy rozwiązanie

W pierwszej próbie porównaliśmy cztery warianty na tych samych chwilach animacji. Wariant bazowy korzystał z 0.12.0. Samo zmniejszenie buforów dało oszczędność pamięci i niewielką różnicę w czasie rysowania. Do mniejszych buforów dołączyliśmy prostsze obliczanie przecięć wielokątów i mniej operacji przy rysowaniu smug. Czwarty wariant dodawał dalsze optymalizacje elips, pierścieni i cząstek. Nie dał wyraźnej przewagi w czasie rysowania pary pikselowej, więc pominęliśmy dodatkowe struktury danych.

W trakcie prób wykryliśmy różnice pojedynczych pikseli po przesunięciu początku przedniej warstwy HD, skalowaniu wyciętego fragmentu i przycinaniu ramek nicków. Zachowaliśmy położenie początku warstw oraz rozmiary ramek. Przy nietypowym powiększeniu HD pełny obraz jest skalowany przed podziałem. Taki wariant może na czas przygotowania potrzebować dodatkowej tymczasowej powierzchni. Aury pikselowe wciąż powstają z kształtów i nie wymagają pobierania sekwencji obrazów.

## Zmiany we wspólnych operacjach

- **Piksele.** Przecięcia krawędzi trafiają do krótkiego uporządkowanego wiersza w trakcie obliczeń. Silnik wykorzystuje ponownie miejsce w tablicach i zachowuje kolejność nakładania kolorów. Odczyt klatki postaci dla obrysu korzysta z jednego obiektu roboczego i zwalnia odwołanie do obrazu po wywołaniu.
- **HD.** Oba układy korzystają ze wspólnego sposobu doboru skali, odświeżania i rysowania warstw. Smuga zachowuje dziewięć odcinków o dotychczasowej grubości i przezroczystości. Rysowanie pomija tworzenie tablic ze współrzędnymi końców odcinka. W układzie warstwowym pomija też wielokrotne zapisywanie i przywracanie stanu kontekstu w obrębie jednej smugi.
- **Mapa.** Adapter izoluje każdą warstwę przez `save` i `restore`, więc sam renderer może pominąć drugą taką parę. Samodzielne wywołania, w tym profilowanie poza mapą, nadal chronią stan kontekstu.
- **Pamięć podręczna.** Trafienie w puli buforów aktualizuje kolejność użycia licznikiem. Wyszukanie najstarszego wpisu wymaga przejścia po puli dopiero przy usuwaniu z powodu braku miejsca. Reguły wygaszania bezczynnych wpisów pozostają takie same. Ramki zachowują pomiar szerokości nicku do wymiany wpisu.

## Profil 37 wzorów

Chromium 141.0.7390.0, pięć przebiegów każdej wersji, zmienna kolejność wersji i wzorów. Każdy wzór miał 10 klatek rozgrzewki i 120 próbek. Liczby poniżej to mediany z pięciu średnich dla danej grupy. Każdy wzór waży tyle samo. Pomiar dotyczy pary warstw bez postaci i ramki. Pierwsze dwie kolumny czasowe opisują samo tworzenie warstw. Dwie kolejne obejmują również ich narysowanie na testowym Canvas.

| Rodzina | Generowanie 0.12 | Generowanie 0.13 | Z rysowaniem 0.12 | Z rysowaniem 0.13 |
|---|---:|---:|---:|---:|
| 20 pikselowych | 0,1638 ms | 0,1512 ms | 0,4691 ms | 0,4583 ms |
| 17 HD | 0,1438 ms | 0,0971 ms | 0,3353 ms | 0,2771 ms |
| Wszystkie 37 | 0,1590 ms | 0,1270 ms | 0,4074 ms | 0,3755 ms |

Generowanie pikseli zajęło o 7,7% mniej czasu, a nowa para z rysowaniem o 2,3% mniej. Dla HD nowa para z rysowaniem zajęła o 17,4% mniej czasu. Rozrzut między przebiegami jest widoczny, zwłaszcza w HD. Wykorzystanie gotowej pary w całym katalogu zajmowało około 0,003 ms w obu wydaniach.

Różnice między wzorami są większe niż średnia poprawa. Dla Dziewięciu ogonów mediana nowej pary z rysowaniem spadła z 1,008 do 0,905 ms. Lustrzany rozłam nadal jest najdroższy w tym środowisku (1,493 → 1,483 ms). Szept głębin pozostał blisko poprzedniego wyniku (0,814 → 0,810 ms). W Rubinowej talii wynik wzrósł z 0,222 do 0,257 ms. Warto przy kolejnych zmianach mierzyć także drobne efekty i obroty kształtów. W innym środowisku kolejność może się zmienić.

## Rysowanie całej sceny

W każdej próbie po 36 klatkach rozgrzewki wykonano 4 przebiegi po 120 klatek na wersję. Tabela pokazuje średnią i P95, czyli czas, w którym zmieściło się 95% mierzonych klatek. Test w Chromium bez GPU obejmuje uproszczone postacie, sortowanie, ramki, aury i odczyt jednego piksela na końcu. Stały zegar sceny 60 Hz zapewnia tę samą oś czasu. To wyniki symulacji, których nie należy przeliczać na FPS klienta Margonem.

| Scena | Średnia 0.12 | Średnia 0.13 | P95 0.12 | P95 0.13 |
|---|---:|---:|---:|---:|
| 17 pikselowych | 2,27 ms | 2,24 ms | 3,70 ms | 3,90 ms |
| 17 HD | 1,98 ms | 1,50 ms | 3,30 ms | 2,10 ms |
| 200 z tą samą HD | 4,60 ms | 4,31 ms | 8,00 ms | 6,30 ms |
| 100 mieszanych | 7,29 ms | 6,90 ms | 11,30 ms | 10,50 ms |
| 200 mieszanych | 10,52 ms | 9,82 ms | 14,40 ms | 12,90 ms |
| 200 mieszanych, różny wzrost | 14,72 ms | 14,49 ms | 18,90 ms | 19,70 ms |

P95 wzrosło w dwóch scenach, więc powtórzyliśmy je w sześciu przebiegach po 180 klatek na wersję. Przy 17 aurach pikselowych średnia wyniosła 2,42 → 2,23 ms i P95 3,90 → 3,80 ms. Przy 200 postaciach różnego wzrostu średnia wyniosła 14,98 → 13,99 ms i P95 19,50 → 17,60 ms. W obu seriach zmalała średnia, natomiast kierunek zmiany P95 zależał od przebiegu.

## Pamięć i pobieranie

- Para pikselowa przy tym samym punkcie (116, 120) ma wymiary 196 × 156 px z tyłu i 216 × 164 px z przodu. To **264 000 zamiast 290 304 bajtów** na wzór, o 9,1% mniej. Dla 20 różnych wzorów podstawowe pary zajmują 5,04 zamiast 5,54 MiB. Obrysy i ewentualny dodatkowy bufor dla postaci o innych proporcjach liczy się osobno.
- Przy 17 różnych HD bez ramek oszacowanie pamięci sceny spadło z **4,27 do 3,99 MiB**. Po odejściu pozostałych postaci z 0,21 do 0,18 MiB. Dotyczy to sceny z testu `memory.py`. Oba układy HD mają mniej pustego miejsca na przedniej warstwie. Układ `layers` dodatkowo pomija przezroczyste rzędy za granicami maski obu części obrazu.
- W rzeczywistej 90-sekundowej próbie na symulowanej mapie z 15 postaciami i ramkami szczyty trzech cykli wyniosły **5,05 / 4,43 / 4,27 MiB**. W [poprzednim teście](profil-aur.md) było 5,34 / 4,81 / 4,67 MiB. Po każdym wyciszeniu pozostał Nocny Władca z ramką, 0,40 MiB, jeden zestaw buforów, zero ładowań i błędów. Pomiar obejmuje zachowane powierzchnie Canvas i zdekodowane tekstury po 4 bajty na piksel. Nie obejmuje sterty JS, tymczasowych powierzchni, pracy ani pamięci GPU.
- Moduł startowy pomija inicjalizację niewykorzystywanych poświat i zawiera skrócone style. Suma trzech plików JS spadła ze **107 685 do 105 557 B**. Przy wyborze tylko aury pikselowej moduł startowy i pikselowy zajmują razem 87 253 zamiast 89 154 B. Sam moduł pikselowy urósł o 87 B. Dla wszystkich trzech plików kompresowanych oddzielnie gzip na poziomie 6 wynik wyniósł 45 899 → 45 623 B. Faktyczny transfer zależy od kompresji serwera i pamięci podręcznej przeglądarki. Wszystkie 34 pliki WebP są identyczne.

## Zabezpieczenia dla nowych aur

Test `visual.py` porównuje tył i przód niezależnie. Dla 37 wzorów po 120 chwil dało to **8880 porównań RGBA**. Dodatkowe **740 porównań ramek** obejmuje cztery długości tekstu i pięć powiększeń. Wszystkie obrazy testowe były identyczne w obu wersjach na tym samym Chromium. Próbki nie pokrywają wszystkich możliwych chwil animacji, czcionek i urządzeń.

Przy dodawaniu wzoru sprawdź zasięg obu warstw, także po obrocie i z poświatą. Test `envelope.test.mjs` sprawdza każdą warstwę pikselową osobno. Zachowaj margines na krawędzi i stały punkt zakotwiczenia. Nie łącz nakładających się półprzezroczystych próbek. Unikaj oddzielnych buforów dla każdego gracza, kluczy pamięci podręcznej zależnych od czasu i trwałych odwołań do postaci. Nową geometrię dodawaj w definicji aury. Nie wpisuj wyjątków dla wzorów do silnika.

[Instrukcja uruchomienia testów](../README.md) i [wcześniejszy profil 37 aur](profil-aur.md).
