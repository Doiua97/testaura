# Aura Lab 0.4.0 — Margonem NI

17 aur HD. Dziesięć klasycznych efektów otrzymało tekstury HD, a Widmowy Jeździec jest nową, siedemnastą aurą. Sześć wcześniej zaakceptowanych aur HD nadal korzysta z niezmienionego modułu i zasobów przypiętych do commita 5cb509f112cf0389cda23f4da8aaa9a46870a00e w Doiua97/testaura.

## Instalacja

1. [Zainstaluj lub zaktualizuj Aura Lab 0.4.0 w Tampermonkey](https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js).
2. Zaktualizuj istniejący wpis Aura Lab, nie uruchamiaj dwóch kopii jednocześnie. Nazwa, namespace i klucz ustawień są zachowane. Instalator pobiera kolejne aktualizacje z gałęzi `main`.
3. Odśwież grę, otwórz panel „✦ Aury”. Wszystkie 17 efektów znajduje się w grupie Aury HD. Zacznij od wielkości 100%.

Plik instalatora zawiera 22 nowe tekstury WebP (11 aur i 11 ramek), zakodowane lokalnie. Dotychczasowe 6 aur pobiera oryginalne, niezmienione zasoby przez przypięte @require/@resource. Nowe efekty nie wymagają zewnętrznych plików ani backendu.

## Katalog

Zachowane bez zmian: Szept Otchłani, Korona Żywiołów, Widmowy Rycerz, Złoty Strażnik, Kryształowa Pustynia, Nocny Władca.

Przebudowane klasyczne: Relikwiarz Otchłani, Astralna Korona, Krwawy Księżyc, Smocza Pieczęć, Lodowy Władca, Zegar Wieczności, Feniks Odrodzenia, Serce Burzy, Żniwiarz Cieni, Pradawny Gaj.

Nowa aura: Widmowy Jeździec.

Nowe grafiki zostały przygotowane z przezroczystego atlasu i ilustracji koncepcyjnych, z usunięciem wrysowanych postaci, wygładzeniem masek i dostosowaniem zakotwiczenia. Główna ilustracja jest rastrowa, animacja korzysta z osobnych warstw, smug, drobin i rozbłysków. Część efektów ma tekstury wydzielone z makiet, więc ich ostateczna jakość na różnych tłach gry pozostaje do odbioru.

## Weryfikacja

- `node --check aura.user.js`: PASS.
- Rzeczywisty Chromium z symulowanym NI: 11 nowych rendererów i ramek, 99 kombinacji skali/zoomu; wybór i przekazywanie wywołań 6 zachowanych aur do interfejsu dotychczasowego modułu (stub w teście lokalnym; 54 kombinacje).
- Obsługa panelu, przeciąganie, ukrywanie, zamknięcie, zapamiętywanie ustawień, przełączanie nicku, warstwy renderowania, ruch kamery, wyłączenie efektu w czasie walki i po ukryciu postaci: PASS w modelu.
- Brak błędów przeglądarki w testach. Nie testowano zalogowanej gry, rzeczywistej instalacji Tampermonkey ani pobrania dotychczasowych zasobów GitHub w tym środowisku.

Wydanie 0.4.0 pozostaje niezależnym laboratorium aur, bez integracji z Doiua Addons i Cloudflare. Poprzednie wydanie 0.3.0 pozostaje dostępne z [gałęzi test-aury-hd](https://raw.githubusercontent.com/Doiua97/testaura/test-aury-hd/aura.user.js) (powrót może wymagać potwierdzenia starszej wersji).

## Źródła wydania

W `source/` znajdują się moduł renderujący, szablon instalatora i generator. Katalog `source/art/` zawiera 22 tekstury WebP. `python source/build.py` w katalogu repozytorium generuje instalator w jego głównym katalogu; do samego uruchomienia gry wystarcza gotowy `aura.user.js`.
