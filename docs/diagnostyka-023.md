# Diagnostyka 0.23.0

W panelu **Diagnostyka → Silnik** pełna seria uruchamia wszystkie poniższe próby. Do wykonania testów wystarczy jedna postać. Warto zachować ten sam rozmiar okna oraz obciążenie komputera. Karta powinna pozostać widoczna. Dwa krótsze testy pozwalają powtórzyć wybrany etap.

## Start, obroty i WebGL 2

**Porównanie wersji.** Wzrost kosztu klasycznych efektów w pomiarze 0.22.0 wystąpił w porównaniu z 0.21.0, dlatego wzorcem jest 0.21.0. Test pobiera z GitHuba wyłącznie moduł renderujący z [konkretnej rewizji](https://github.com/Doiua97/testaura/tree/dffab2adcb971a57086da56148f573fbf518d551), bez ciasteczek i danych postaci. Przed importem weryfikuje zapisany w kodzie skrót SHA-256. Brak pliku, blokada pobrania, niezgodność sumy, błąd lub przekroczenie limitu pobierania pomijają porównanie. Reszta diagnostyki może działać oddzielnie. W zwykłej grze wzorzec nie jest pobierany.

Oba renderery pracują na oddzielnych płótnach i otrzymują identyczny czas oraz wzór. Po sześciu parach rozgrzewki test odwraca kolejność wersji w co drugiej parze. Dla każdego z 26 wzorów podaje medianę trzech średnich po 24 pary. Dodatnia różnica oznacza większy koszt bieżącej wersji. Pomiar obejmuje rysowanie z przodu i z tyłu przy ustawieniu twarzą do obserwatora. Pomija postać, atmosferę i koszt ładowania modułu. Kontrola obrazu dotyczy ostatniej pary w każdym wzorze. Rozbieżności warto sprawdzić ponownie na tym samym sprzęcie. Przeglądarka, kolejność rozgrzewania kodu oraz inne dodatki wpływają na wynik.

**Długie serie.** Dla dwóch klasycznych wzorów test porównuje przesyłanie zgodnych prostokątów do WebGL 2 przy każdym przerwaniu serii oraz próg 256. Krótsze serie drugiego wariantu rysuje Canvas 2D. Liczniki przejść i prostokątów obejmują także cztery klatki rozgrzewki. Czas i kontrola RGBA obejmują 12 kolejnych klatek, wraz z pracą potrzebną do rozpoznania serii.

**Atlas.** Prywatna tekstura 1024 × 1024 RGBA8 zajmuje 4 MiB na czas próby, poza płótnami i buforami pomocniczymi. Stałe grafiki trafiają do niej raz na scenę. Arkusz dynamiczny jest przesyłany przy zmianie kroku animacji. Dla sześciu atmosfer silnik przekazuje położenie, wycinek, skalę i intensywność elementów we wspólnej tablicy. Jedno wywołanie instancjonowane składa je z zachowaniem kolejności. Wynik wraca na docelowe płótno raz na klatkę. Obie warstwy postaci nadal rysuje Canvas 2D. Dla prób 50 i 200 postaci WebGL 2 składa tylko podłoże z sześciu wzorów. Pozwala to zachować kolejność tła, podłoża i ozdób. Test nie rysuje samych postaci ani ich obrysów.

Po czterech klatkach rozgrzewki porównywane jest 16 par 768 × 432 na scenę. Czas animacji zmienia się co drugą klatkę. Obie ścieżki przechodzą przez te same fazy. Co dwie klatki zmienia się kolejność pomiaru. Raport obejmuje średni koszt JS, P95, szacowany rozmiar przekazanych danych, liczbę zmienionych klatek, sumę różniących się pikseli i największą różnicę jednego kanału RGBA. Porównanie obrazu odbywa się poza mierzonym czasem, może jednak wpłynąć na kolejne próbki. Rozmiar danych liczy przesyłane prostokąty tekstur i tablicę poleceń, bez kosztu powrotnej kopii obrazu. Czas JS nie obejmuje oczekiwania na zakończenie pracy GPU. Oddzielny licznik GPU nadal mierzy tylko składanie przygotowanych tekstur.

W lokalnych próbach z programowym WebGL 2 próg zmniejszył liczbę powrotów dla Dziewięciu ogonów z 304 do 15, ale nie dał pełnej zgodności obrazu. Przy atlasie część atmosfer miała niższy czas JS, lecz w każdej scenie wystąpiły różnice RGBA. Warianty eksperymentalne nie przełączają renderera gry.

## Symulacja A/B i GPU

Próby ze strojami zachowują dotychczasowe sceny zsynchronizowane. Dodatkowe sceny przesuwają fazę kroku o 0–5 klatek i fazę obrotu o 0–14. Rozkład jest deterministyczny. Każda postać wykonuje tyle samo zmian w pełnym cyklu. Przy 200 osobach szczyt zmian kroku spada z 200 do 34 na klatkę. Są to zmiany pozy, a liczba faktycznie wyliczonych obrysów zależy od trafień w pamięć.

W dużych grupach i scenach z długimi klatkami raport wyróżnia najdroższe wywołanie JS oraz wywołanie poprzedzające najdłuższy odstęp. Ten sam rekord pojawia się tylko raz. Liczniki dotyczą tej konkretnej klatki po rozgrzewce. Korelacja nie przesądza o przyczynie przerwy w całej grze.

**Podział kosztów** działa oddzielnie od głównych pomiarów. Dodatkowy zegar obejmuje pobieranie wycinka, sprawdzenie pamięci i w razie potrzeby generowanie obrysu. Samo nałożenie gotowego obrysu pozostaje w czasie warstwy. Dla sześciu konturów i jednego wzoru klasycznego test liczy średnie z 48 klatek po rozgrzewce.

**Fale wejść** zwiększają liczbę widocznych osób do 1, 20, 50, 100 i 200 co 12 kroków symulacji. Wcześniejsze postacie pozostają w tej samej scenie. Raport pokazuje koszt JS każdej klatki wejściowej, nowo wygenerowane warstwy i obrysy. Ostatnie 12 klatek obejmuje wejście ostatniej grupy.
