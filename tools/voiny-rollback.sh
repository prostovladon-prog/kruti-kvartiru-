#!/bin/sh
# Откат «Воины Эпох».  voiny-rollback          — вернуть КОД на версию до последнего обновления (база не трогается)
#                      voiny-rollback list     — список бэкапов базы
#                      voiny-rollback db ФАЙЛ  — вернуть БАЗУ из бэкапа (прогресс игроков после бэкапа пропадёт!)
set -eu
APP=${VOINY_APP:-/opt/voiny}; [ -f /etc/voiny.env ] && . /etc/voiny.env; DB="${DB_PATH:-/var/lib/voiny/game.db}"; B=${VOINY_BK:-/var/backups/voiny/pre-update}
case "${1:-code}" in
 list) ls -1t "$B"/game-*.db.gz 2>/dev/null | head -30; ls -1t /var/backups/voiny/game-*.db 2>/dev/null | head -5;;
 code) [ -f "$B/last" ] || { echo "Нет записи о прошлом обновлении"; exit 1; }; OLD=$(cut -d' ' -f1 "$B/last"); CUR=$(git -C "$APP" rev-parse --short HEAD)
   echo "Код сейчас: $CUR → вернуть на: $OLD (база НЕ меняется)"; git -C "$APP" reset --hard "$OLD"; systemctl restart voiny; sleep 4
   systemctl is-active --quiet voiny && echo "✅ Откатил код на $OLD. Напиши Claude, что откатил — он исправит и выпустит новую версию." || echo "‼️ Не запускается: journalctl -u voiny -n 50";;
 db) F="${2:-}"; [ -f "$F" ] || { echo "Укажи файл: voiny-rollback db /var/backups/voiny/pre-update/game-….db.gz  (список: voiny-rollback list)"; exit 1; }
   echo "⚠️  База будет заменена на $F. Всё, что игроки сделали после этого бэкапа, пропадёт."; printf "Напиши ДА, чтобы продолжить: "; read a; [ "$a" = "ДА" ] || { echo "Отменено"; exit 1; }
   T=$(date +%Y%m%d-%H%M%S); systemctl stop voiny; cp "$DB" "$DB.before-restore-$T"; rm -f "$DB-wal" "$DB-shm"
   case "$F" in *.gz) gunzip -c "$F" > "$DB";; *) cp "$F" "$DB";; esac; chown voiny:voiny "$DB"; systemctl start voiny; sleep 4
   systemctl is-active --quiet voiny && echo "✅ База восстановлена. Текущая база до восстановления сохранена: $DB.before-restore-$T" || echo "‼️ Не запускается: journalctl -u voiny -n 50";;
 *) echo "voiny-rollback | voiny-rollback list | voiny-rollback db ФАЙЛ";;
esac
