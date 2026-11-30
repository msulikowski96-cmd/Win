# Ubuntu z pulpitem w przeglądarce

Ten Codespace to prawdziwy komputer z Ubuntu 24.04 (64-bit) w chmurze GitHuba, z internetem.

## Jak otworzyć pulpit graficzny

1. Poczekaj, aż skończy się instalacja (na dole okna terminala pojawi się „Gotowe”). Trwa kilka minut.
2. W terminalu znajdziesz adres zaczynający się od `https://…-6080.app.github.dev/vnc.html…`. Otwórz go w nowej karcie.
   Możesz też otworzyć zakładkę **Porty**, znaleźć port **6080** i kliknąć ikonę globusa.
3. Zobaczysz pulpit. Kliknij prawym przyciskiem myszy (na telefonie: przytrzymaj palec) w tło, żeby otworzyć menu.

## Programy .exe

1. W menu pulpitu wybierz **Przeglądarka Firefox** i pobierz program z internetu (trafi do folderu `Downloads`).
2. W menu wybierz **Uruchom program .exe** i wskaż pobrany plik. Albo w terminalu: `uruchom-exe ~/Downloads/program.exe`.
3. Pierwsze uruchomienie Wine może trwać minutę.

Wine uruchamia wiele programów dla Windowsa, ale nie wszystkie. Gry z zabezpieczeniami antycheat i programy wymagające nowych sterowników zwykle nie działają. Sprawdź swój program na https://appdb.winehq.org.

## Instalowanie programów Linuxa

W terminalu: `sudo apt install nazwa-programu`.

## Koszty i limity

Konta bezpłatne mają miesięczny limit godzin Codespaces (w chwili pisania 120 godzin rdzeni, czyli 60 godzin na maszynie 2-rdzeniowej). Codespace wyłącza się po 30 minutach bez aktywności. Gdy skończysz, wejdź na https://github.com/codespaces i zatrzymaj lub usuń go, żeby nie zużywać limitu.
