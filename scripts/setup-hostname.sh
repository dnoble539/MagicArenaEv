#!/bin/sh
# Macht die App unter http://magic-arena-ev.test erreichbar (Zeile in /etc/hosts), für Linux und macOS.
#   sudo sh scripts/setup-hostname.sh            eintragen, beliebig oft wiederholbar
#   sudo sh scripts/setup-hostname.sh --remove   nur die eigene Zeile wieder entfernen
# Als letztes Argument ist zum Ausprobieren eine andere Datei möglich.
set -eu
export LC_ALL=C

address=127.0.0.1
host_name=magic-arena-ev.test
own_line="$address $host_name # magic-arena-ev"

remove=false
if [ "${1:-}" = --remove ]; then
  remove=true
  shift
fi
hosts=${1:-/etc/hosts}

fail() {
  printf '%s\n' "$1" >&2
  exit 1
}

require_write_access() {
  [ -w "$hosts" ] || fail "Keine Schreibrechte: $hosts
Bitte mit sudo starten."
}

[ -f "$hosts" ] || fail "Datei nicht gefunden: $hosts"

if $remove; then
  if ! grep -qxF "$own_line" "$hosts"; then
    echo "Nichts zu entfernen in $hosts"
    exit 0
  fi
  require_write_access
  backup=$hosts.magic-arena-ev.bak
  cp -p "$hosts" "$backup"
  # grep meldet 1, wenn keine andere Zeile übrig bleibt.
  grep -vxF "$own_line" "$backup" >"$hosts" || [ $? -eq 1 ]
  echo "Entfernt: $own_line (vorheriger Stand: $backup)"
  exit 0
fi

found=$(awk -v name="$host_name" '
  { sub(/#.*/, ""); for (i = 2; i <= NF; i++) if (tolower($i) == name) print $1 }' "$hosts")
foreign=$(printf '%s\n' "$found" | grep -vxF "$address" | tr '\n' ' ' || true)
[ -z "${foreign% }" ] || fail "$host_name zeigt in $hosts schon auf $foreign- bitte diese Zeile zuerst selbst entfernen."
if [ -n "$found" ]; then
  echo "Schon eingetragen: $address $host_name"
  exit 0
fi

require_write_access
# Nur anhängen: Was schon in der Datei steht, wird nicht neu geschrieben.
if [ -s "$hosts" ] && [ -n "$(tail -c 1 "$hosts")" ]; then
  printf '\n' >>"$hosts"
fi
printf '%s\n' "$own_line" >>"$hosts"
echo "Eingetragen: $own_line"
