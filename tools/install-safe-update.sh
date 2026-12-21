#!/bin/sh
# Один раз: bash /opt/voiny/tools/install-safe-update.sh  — ставит безопасные voiny-update и voiny-rollback
set -eu
command -v sqlite3 >/dev/null || apt-get install -y sqlite3 >/dev/null
install -m 755 /opt/voiny/tools/voiny-safe-update.sh /usr/local/bin/voiny-update
install -m 755 /opt/voiny/tools/voiny-rollback.sh /usr/local/bin/voiny-rollback
[ -f /etc/voiny.env ] && . /etc/voiny.env; DB="${DB_PATH:-/var/lib/voiny/game.db}"; B=/var/backups/voiny/pre-update; mkdir -p "$B"
TS=$(date +%Y%m%d-%H%M%S); C=$(git -C /opt/voiny rev-parse --short HEAD)
sqlite3 "$DB" ".backup '$B/game-$TS-$C.db'" && gzip -f "$B/game-$TS-$C.db" && echo "$C $TS" > "$B/last"
echo "✅ Готово. Теперь voiny-update сам делает бэкап базы и откатывает код, если сервер не поднялся."
echo "   Первый бэкап: $B/game-$TS-$C.db.gz"
echo "   Команды: voiny-update · voiny-rollback · voiny-rollback list"
