#!/usr/bin/env bash
# Instaluje w Codespace: Firefoksa, Wine (uruchamianie programów .exe) i kilka narzędzi.
# Każdy krok jest osobny, więc błąd jednego nie blokuje reszty.
set -u
export DEBIAN_FRONTEND=noninteractive
SUDO=""; [ "$(id -u)" -ne 0 ] && SUDO="sudo"

step() { echo; echo "=== $1"; }
try() { "$@" || echo "UWAGA: nie udało się: $*"; }

step "Lista pakietów i architektura i386 (potrzebna dla Wine)"
try $SUDO dpkg --add-architecture i386
try $SUDO apt-get update -q

step "Firefox z repozytorium Mozilli (pakiet Ubuntu jest snapem, a snapy nie działają w kontenerze)"
$SUDO install -d -m 0755 /etc/apt/keyrings
if wget -q https://packages.mozilla.org/apt/repo-signing-key.gpg -O- | $SUDO tee /etc/apt/keyrings/packages.mozilla.org.asc >/dev/null; then
  echo "deb [signed-by=/etc/apt/keyrings/packages.mozilla.org.asc] https://packages.mozilla.org/apt mozilla main" | $SUDO tee /etc/apt/sources.list.d/mozilla.list >/dev/null
  printf 'Package: *\nPin: origin packages.mozilla.org\nPin-Priority: 1000\n' | $SUDO tee /etc/apt/preferences.d/mozilla >/dev/null
  try $SUDO apt-get update -q
  try $SUDO apt-get install -y -q firefox firefox-l10n-pl
  $SUDO mkdir -p /etc/firefox/policies
  echo '{"policies":{"RequestedLocales":["pl","en-US"],"DisableAppUpdate":true,"OverrideFirstRunPage":"","DontCheckDefaultBrowser":true}}' | $SUDO tee /etc/firefox/policies/policies.json >/dev/null
  [ -x /usr/bin/firefox ] && try $SUDO update-alternatives --install /usr/bin/x-www-browser x-www-browser /usr/bin/firefox 300
  [ -x /usr/bin/firefox ] && try $SUDO update-alternatives --set x-www-browser /usr/bin/firefox
else
  echo "UWAGA: nie udało się dodać repozytorium Mozilli, Firefox nie zostanie zainstalowany."
fi

step "Wine, narzędzia i czcionki"
try $SUDO apt-get install -y -q wine wine64 wine32:i386 winetricks zenity cabextract p7zip-full unzip \
  fonts-dejavu fonts-liberation fonts-noto-core nano htop python3-pip build-essential

step "Skrót do uruchamiania plików .exe"
$SUDO tee /usr/local/bin/uruchom-exe >/dev/null <<'SCRIPT'
#!/usr/bin/env bash
# Uruchom-exe [plik]: bez argumentu otwiera okno wyboru pliku .exe lub .msi i uruchamia go w Wine.
f="${1:-}"
if [ -z "$f" ]; then
  f="$(zenity --file-selection --title='Wybierz program .exe lub .msi' --filename="$HOME/Downloads/" 2>/dev/null)" || exit 0
fi
case "${f,,}" in
  *.msi) exec wine msiexec /i "$f" ;;
  *) exec wine start /unix "$f" ;;
esac
SCRIPT
$SUDO chmod +x /usr/local/bin/uruchom-exe

step "Menu pulpitu (prawy przycisk myszy na tle)"
mkdir -p "$HOME/.fluxbox" "$HOME/Downloads"
cat > "$HOME/.fluxbox/menu" <<'MENU'
[begin] (  Menu  )
    [exec] (Przeglądarka Firefox) { x-www-browser } <>
    [exec] (Uruchom program .exe) { uruchom-exe } <>
    [exec] (Terminal) { tilix -w ~ } <>
    [exec] (Pliki) { nautilus ~ } <>
    [exec] (Edytor tekstu) { mousepad } <>
    [submenu] (Wine) {}
        [exec] (Pulpit Windows (explorer)) { wine explorer } <>
        [exec] (Panel sterowania) { wine control } <>
        [exec] (Odinstaluj programy) { wine uninstaller } <>
        [exec] (Konfiguracja Wine) { winecfg } <>
    [end]
    [submenu] (System) {}
        [exec] (Zmień rozdzielczość) { tilix -t "Rozdzielczość" -e bash /usr/local/bin/set-resolution } <>
        [exec] (Procesy) { tilix -t "Procesy" -e htop } <>
    [end]
    [config] (Konfiguracja)
    [workspaces] (Pulpity)
[end]
MENU

step "Inicjalizacja Wine (pierwsze uruchomienie programu trwa wtedy krócej)"
WINEDLLOVERRIDES="mscoree,mshtml=" try wineboot --init

echo
echo "=== Gotowe. Pulpit Ubuntu jest na porcie 6080 (zobacz zakładkę Porty)."
