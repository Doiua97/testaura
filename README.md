# Aura Lab — Margonem NI

Wersja testowa 0.3.0 zawiera 6 aur HD i 10 klasycznych. Efekty widać tylko u siebie, na własnej postaci. Dodatek działa bez serwera i nie wysyła ustawień do gry ani do innych graczy.

## Instalacja i porównanie

1. [Zainstaluj wersję testową w Tampermonkey](https://raw.githubusercontent.com/Doiua97/testaura/test-aury-hd/aura.user.js). Skrypt ma ten sam identyfikator co Aura Lab 0.2.0. Instalacja aktualizuje lokalną kopię. Wersja testowa pobiera aktualizacje z gałęzi `test-aury-hd`.
2. Odśwież grę na Nowym Interfejsie i kliknij **✦ Aury**. Poprzedni wybór pozostaje zapisany.
3. W grupie **Aury HD** wybierz efekt. Zacznij od wielkości **100%**. Zmiana wielkości aury w zakresie 65–145% pozostawia postać w jej naturalnym rozmiarze.
4. Włącz **Animowany nick** i **Nick na mapie**. Domyślnie ramka HD jest pod aurą. Odznacz **Ramka pod aurą**, aby umieścić ją wyżej. Przy krawędzi obrazu ramka może automatycznie zmienić stronę.
5. Przeciągnij nagłówek panelu albo przycisk. Krzyżyk zwija panel i pozostawia efekt na mapie. Wybierz **Brak aury**, żeby wyłączyć efekt.

Menu Tampermonkey pozwala otworzyć lub ukryć panel, ukryć przycisk i zresetować jego położenie. Położenie, otwarcie panelu, wybrana aura, wielkość i ustawienia nicku są zapamiętywane.

[Powrót do wydania z main](https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js) wymaga ponownej instalacji tej wersji w Tampermonkey.

## Aury HD

| Aura | Ruch i światło | Ramka nicku |
| --- | --- | --- |
| Szept Otchłani | Czarne odłamki unoszą się wokół wirującej fioletowej korony | Fioletowe skrzydła |
| Korona Żywiołów | Unosząca się korona i cztery strumienie światła | Klejnoty żywiołów |
| Widmowy Rycerz | Błękitna mgła, blask wizjera i refleksy na ostrzach | Srebrne liście |
| Złoty Strażnik | Rozbłysk w oku lwa i iskry w grzywie | Złote lwy |
| Kryształowa Pustynia | Ruch kryształów i spirala złotego piasku | Ametysty |
| Nocny Władca | Nietoperze przelatujące przed księżycem, światła zamku | Czerwone róże |

## Aury klasyczne

| Aura | Animacja |
| --- | --- |
| Relikwiarz Otchłani | Srebrna gotycka obręcz, kryształy i runy |
| Astralna Korona | Złota korona, konstelacja i orbity |
| Krwawy Księżyc | Teksturowany księżyc i czerwone smugi |
| Smocza Pieczęć | Szmaragdowo-złoty smok owijający postać |
| Lodowy Władca | Fasetowane kryształy i lodowa gwiazda |
| Zegar Wieczności | Tarcza, wskazówki, koła zębate i klepsydra |
| Feniks Odrodzenia | Ogniste skrzydła, żar i iskry |
| Serce Burzy | Chmury, błyskawice i elektryczne orbity |
| Żniwiarz Cieni | Ciemne skrzydła i widmowa czaszka |
| Pradawny Gaj | Pnącza, liście, kwiaty i magiczne drobiny |

## Jak działa renderowanie

- `aura.user.js` obsługuje panel, ustawienia, palety nicków i zdarzenia klienta NI. Rozmiar efektu zależy od wysokości postaci i powiększenia mapy. Rysowanie jest wyłączone w czasie walki i po ukryciu postaci.
- `aura.hd.js` korzysta z przezroczystych tekstur `art/auras.webp` i `art/names.webp`. Tampermonkey pobiera je razem ze skryptem przez `@resource`. Zasoby i moduły mają przypięte rewizje. Podczas gry renderowanie korzysta z lokalnej kopii.
- Dla wybranej aury powstają dwie warstwy, za i przed postacią. Główna ilustracja jest statyczna. Ruchome części grafiki, cząstki, iskry, refleksy i smugi są rysowane osobno. Warstwy odświeżają się do 30 razy na sekundę. Ramka dopasowuje się do szerokości nicku. Strój i animacje gracza pochodzą z gry.
- `aura.art.js` zawiera poprzednie efekty. Dwa bufory 144 × 144 px aktualizują się do 24 razy na sekundę.
- Obie grupy korzystają z `CALL_DRAW_ADD_TO_RENDERER`. Stylizacja dymku korzysta z `AFTER_CHARACTER_TIP_UPDATE`. Dodatek nie uruchamia osobnej pętli animacji.

## Zakres weryfikacji

Sprawdzono moduły i skrypt na symulowanym kliencie NI z lokalnym Canvas 2D. Test objął 16 aur, trzy wielkości i trzy przybliżenia, ruch kamery, kolejność warstw, wyłączanie efektów, panel, ustawienia z 0.2.0 i błąd wczytywania tekstur. Do sprawdzenia w zalogowanej grze pozostają instalacja przez Tampermonkey i wygląd przy konkretnym stroju, tle oraz ustawieniach klienta.
