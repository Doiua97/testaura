# Aura Lab — Margonem NI

Wersja 0.2.0. Samodzielny prototyp graficzny: wszystkie efekty są renderowane lokalnie i wyłącznie na własnej postaci. Brak backendu, dodatkowych bibliotek i żądań modyfikujących stan gry.

## Instalacja

1. [Zainstaluj lub zaktualizuj Aura Lab w Tampermonkey](https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js).
2. Odśwież grę na Nowym Interfejsie.
3. Kliknij **✦ Aury**. Przeciągnij nagłówek otwartego panelu albo sam przycisk, aby zmienić jego położenie.
4. Wybierz efekt, wielkość (65–145%) oraz stylizację nicku. Zamknięcie panelu nie wyłącza efektu.

Położenie, otwarcie panelu, wybrana aura, wielkość i ustawienia nicku są zapamiętywane. W menu Tampermonkey dostępne są polecenia otwarcia, ukrycia przycisku i przywrócenia położenia. Panel jest zabezpieczony przed wyjściem poza obszar okna.

## Katalog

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

Każdy efekt ma własną paletę animowanego nicku. Stylizacja dymku i HUD-u oraz dodatkowy nick nad postacią są opcjonalne.

## Integracja

- `aura.user.js` — instalator, panel, konfiguracja, obsługa renderera i nicku.
- `aura.art.js` — niezależny moduł graficzny przypięty do konkretnego commita przez @require.
- Efekty korzystają ze zdarzenia CALL_DRAW_ADD_TO_RENDERER i dwóch warstw przed/za postacią. Bufory 144 × 144 są odświeżane maksymalnie 24 razy na sekundę. Brak osobnej pętli animacji.
- Stylizacja dymku korzysta z AFTER_CHARACTER_TIP_UPDATE.

## Weryfikacja

Składnia JS, podgląd dziesięciu efektów w rzeczywistym Chromium, test integracyjny z symulowanym klientem NI: wybór aury, kotwiczenie, renderowanie buforów, style nicku, przeciąganie panelu i przycisku, zamykanie i otwieranie, ukrywanie, przywracanie położenia, małe okno. Oba opublikowane pliki odpowiadają bajt w bajt wersjom testowanym lokalnie.

Nie przeprowadzono testu w zalogowanej sesji Margonem. To proceduralne efekty testowe, nie bezpośrednio użyte tekstury z makiet.
