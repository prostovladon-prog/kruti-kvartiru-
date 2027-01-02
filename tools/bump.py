"""Ставит метку версии на style.css, rules.js и game.js в index.html, чтобы Telegram не показывал старую игру из памяти."""
import hashlib, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
idx = root / "index.html"; s = idx.read_text(encoding="utf-8")
for f in ["style.css", "rules.js", "game.js", "event.js", "epoch-rift.js", "wow.js", "tavern.js", "menu.js", "province-war.js", "avagen.js", "ded.js", "snow.js", "nut.js", "patron.js", "wboss.js", "chest15.js", "cq15.js", "cw.js", "wthief.js", "tp5.js", "ally.js", "squad.js", "compact.js", "epchest.js", "dragon.js", "dgarena.js", "xmas.js", "snowfight.js", "banners.js", "fun25.js", "fun29.js", "prikol.js", "prizyv.js", "hours.js", "fights.js", "teach.js", "turnir.js", "zvezda.js", "enc.js", "ref.js", "tutor.js", "admin.js", "gems.js", "community.js", "tower-rules.js", "tower.js", "knight.js","race.js", "contests18.js", "pos18.js", "newbie.js", "ascend.js", "eow.js", "xpd.js", "inv.js", "league.js", "dyn.js", "secret.js", "newheroes.js", "adminnote.js", "rules2m.js", "frag.js", "menu2.js", "home2.js","nav2.js","siege.js","art.js","support.js","bingo.js","pair.js","wb.js", "b3.js", "inv.js", "hall.js","vault.js", "dq.js", "pc3.js", "diac.js", "copy.js", "dungeon.js", "citadel.js", "today.js", "kncat.js", "extras.js"]:
    # Normalize line endings so cache hashes are identical on Windows and Linux.
    data = (root / f).read_bytes().replace(b"\r\n", b"\n").replace(b"\r", b"\n")
    h = hashlib.md5(data).hexdigest()[:8]
    s = re.sub(re.escape(f) + r'(\?v=[0-9a-f]+)?"', f + "?v=" + h + '"', s)
ver = hashlib.md5("".join(re.findall(r'\?v=[0-9a-f]+', s)).encode()).hexdigest()[:10]
s = re.sub(r'<meta name="app-ver" content="[^"]*">', '', s)
s = s.replace("<head>", '<head><meta name="app-ver" content="' + ver + '">', 1)
idx.write_text(s, encoding="utf-8"); (root / "version.json").write_text('{"v":"' + ver + '"}', encoding="utf-8"); print("версии обновлены", ver)
