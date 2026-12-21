#!/bin/sh
# Безопасное обновление сервера «Воины Эпох» (ставится как /usr/local/bin/voiny-update).
# 1) снимок базы перед обновлением  2) git pull  3) перезапуск  4) проверка  5) при сбое — автооткат кода.
set -eu
APP=${VOINY_APP:-/opt/voiny}
[ -f /etc/voiny.env ] && . /etc/voiny.env
DB="${DB_PATH:-/var/lib/voiny/game.db}"; PORT="${PORT:-8787}"
B=${VOINY_BK:-/var/backups/voiny/pre-update}; mkdir -p "$B"
TS=$(date +%Y%m%d-%H%M%S); OLD=$(git -C "$APP" rev-parse --short HEAD)
echo "1/4 Бэкап базы перед обновлением…"
sqlite3 "$DB" ".backup '$B/game-$TS-$OLD.db'"
if [ "$(sqlite3 "$B/game-$TS-$OLD.db" 'PRAGMA quick_check;')" != "ok" ]; then echo "❌ Бэкап не прошёл проверку — обновление остановлено, игра не тронута"; exit 1; fi
gzip -f "$B/game-$TS-$OLD.db"; echo "$OLD $TS" > "$B/last"
ls -1t "$B"/game-*.db.gz 2>/dev/null | tail -n +31 | xargs -r rm -f      # храним 30 последних
echo "   ✅ $B/game-$TS-$OLD.db.gz"
echo "2/4 Скачиваю обновление…"
git -C "$APP" pull --ff-only
NEW=$(git -C "$APP" rev-parse --short HEAD)
if [ "$NEW" = "$OLD" ]; then echo "Обновлений нет (версия $OLD). Бэкап всё равно сделан."; exit 0; fi
git -C "$APP" log --oneline "$OLD..$NEW" | head -15
echo "3/4 Перезапуск…"
systemctl restart voiny
echo "4/4 Проверка…"
ok=0; for i in 1 2 3 4 5 6 7 8 9 10; do sleep 3; if curl -fsS --max-time 5 "http://127.0.0.1:$PORT/" >/dev/null 2>&1 && systemctl is-active --quiet voiny; then ok=1; break; fi; done
if [ "$ok" = 1 ]; then echo "✅ Сервер обновлён: $OLD → $NEW. Откатить код: voiny-rollback"; exit 0; fi
echo "❌ После обновления сервер не отвечает — откатываю код на $OLD…"
git -C "$APP" reset --hard "$OLD" && systemctl restart voiny && sleep 5
if systemctl is-active --quiet voiny; then echo "↩️  Откатил на $OLD, игра работает. Напиши Claude: «обновление $NEW не запустилось»"; else echo "‼️ Не запускается и после отката. Смотри: journalctl -u voiny -n 50"; fi
exit 1
