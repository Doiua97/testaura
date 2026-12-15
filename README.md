# Aura Lab 0.5.0 — Margonem NI

Dodatek zawiera 37 animowanych aur. Efekt widzisz lokalnie na swojej postaci.

## Instalacja i wybór

1. [Zaktualizuj Aura Lab w Tampermonkey](https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js). Wybierz aktualizację istniejącego wpisu.
2. Odśwież grę i otwórz **✦ Aury**. W polu **Aura** są dwie grupy. **Aury HD** zawierają 17 dotychczasowych efektów. Pod nimi znajdziesz **Aury pikselowe** z 20 nowymi animacjami.
3. Wybierz efekt lub **Brak aury**. Na początek ustaw wielkość 100%. Dodatek zapamięta wybór, wielkość, położenie panelu i ustawienia nicku pod dotychczasowym kluczem `aura-lab`.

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

Wszystkie 17 aur zachowuje grafikę, animacje i ramki z wersji 0.4.1.

Szept Otchłani • Korona Żywiołów • Widmowy Rycerz • Złoty Strażnik • Kryształowa Pustynia • Nocny Władca • Relikwiarz Otchłani • Astralna Korona • Krwawy Księżyc • Smocza Pieczęć • Lodowy Władca • Zegar Wieczności • Feniks Odrodzenia • Serce Burzy • Żniwiarz Cieni • Pradawny Gaj • Widmowy Jeździec

## Źródła i weryfikacja

- `source/installer-template.js` obsługuje panel, ustawienia, integrację z klientem i stylizację nicku.
- `source/pixel.js` zawiera 20 efektów pikselowych.
- `source/upgrade.js` i 22 pliki WebP w `source/art/` obsługują 11 aur HD. Pozostałe 6 nadal korzysta z modułu `aura.hd.js` i zasobów przypiętych do commita `5cb509f112cf0389cda23f4da8aaa9a46870a00e`.
- Uruchom `python source/build.py` w katalogu repozytorium, aby odtworzyć `aura.user.js`. Składnię sprawdzisz przez `node --check aura.user.js`.
- `python source/test.py` sprawdza panel i renderowanie w symulowanym NI. Wymaga Playwright, Pillow i Chromium. Test zastępuje interfejs sześciu zewnętrznych aur HD atrapą.

Aura Lab pozostaje niezależne od Doiua Addons i Cloudflare. [Starsza wersja 0.3.0](https://raw.githubusercontent.com/Doiua97/testaura/test-aury-hd/aura.user.js) jest dostępna na gałęzi `test-aury-hd`.
