#!/usr/bin/env bash
# Wypisuje adres pulpitu Ubuntu w przeglądarce.
if [ -n "${CODESPACE_NAME:-}" ]; then
  d="${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
  echo
  echo "Pulpit Ubuntu (otwórz w nowej karcie przeglądarki):"
  echo "  https://${CODESPACE_NAME}-6080.${d}/vnc.html?autoconnect=true&resize=scale"
  echo
fi
