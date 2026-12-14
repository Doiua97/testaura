# Aura Lab — Margonem NI

Wersja 0.1.0: samodzielny prototyp graficzny, niezwiązany z produkcyjnym systemem przyznawania aur. Wszystkie efekty są renderowane lokalnie i wyłącznie na własnej postaci. Brak backendu, dodatkowych bibliotek i żądań do serwera gry.

## Instalacja

1. Zainstaluj Tampermonkey.
2. [Zainstaluj Aura Lab](https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js).
3. Odśwież grę na Nowym Interfejsie.
4. Użyj przycisku **Aury** po lewej stronie, nad dolną belką. Wybierz efekt lub Brak aury i ustaw wielkość (65–145%). Wybór jest zapamiętywany lokalnie. Zamknięcie panelu nie wyłącza efektu.

## Efekty

| Aura | Animacja |
| --- | --- |
| Relikwiarz Otchłani | Srebrna obręcz, fioletowe kryształy i runy |
| Astralna Korona | Złota korona, gwiezdny krąg i orbity |
| Krwawy Księżyc | Czerwony księżyc, półksiężyce i smugi |
| Smocza Pieczęć | Szmaragdowo-złoty smok owijający postać |
| Lodowy Władca | Fasetowane kryształy i lodowa gwiazda |
| Zegar Wieczności | Tarcza, wskazówki, koła zębate i klepsydra |

## Integracja

Moduł korzysta z publicznie dostępnych obiektów klienta NI i zdarzenia CALL_DRAW_ADD_TO_RENDERER. Efekty mają dwie warstwy, sortowane przed i za postacią. Współrzędne pochodzą z getCharacterLeft/getCharacterTop. Animacja nie uruchamia własnej pętli requestAnimationFrame, nie wysyła żądań gry i nie zmienia protokołu. W walce i podczas braku widocznej postaci efekty nie są dodawane do renderera.

## Weryfikacja

Sprawdzono składnię i wszystkie sześć rendererów na obiekcie testowym Canvas 2D (różne czasy animacji, obie warstwy, skończone współrzędne), kolejność warstw, pozycję kotwiczenia, wyłączanie efektu oraz blokadę podczas walki. Wymaga oceny wizualnej i wydajności w prawdziwym kliencie Margonem. Makiety stanowią kierunek artystyczny, a nie użyte tekstury.
