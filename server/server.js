/* server.js — сервер «Воинов Эпох» для Cloudflare Workers.
   Правила игры берутся из rules.js (при сборке файлы склеиваются в один worker.js).

   Настройки воркера:
     DB         — привязка базы D1 (Bindings → D1 database, имя переменной DB)
     BOT_TOKEN  — секрет: токен бота из @BotFather, нужен для проверки, что игрок пришёл из Telegram
     TEST       — "1" включает тестовые кнопки (+3 прокрутки, ускорение походов). Перед запуском убери.
     DEV        — "1" разрешает вход без Telegram через ?dev=123 (только для проверки, перед запуском убери) */

const CORS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":"Content-Type, X-Init-Data, X-Dev-User, X-Dev-Start","Access-Control-Max-Age":"86400"};
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...CORS,"Content-Type":"application/json; charset=utf-8"}});

/* ---------- проверка, что запрос пришёл из Telegram ---------- */
async function hmac(key,msg){const k=await crypto.subtle.importKey("raw",typeof key==="string"?new TextEncoder().encode(key):key,{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC",k,new TextEncoder().encode(msg)))}
const hex=b=>[...b].map(x=>x.toString(16).padStart(2,"0")).join("");
async function checkInit(initData,token){
  if(!initData||!token)return null;
  const q=new URLSearchParams(initData),hash=q.get("hash");if(!hash)return null;q.delete("hash");
  const dcs=[...q.entries()].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0).map(([k,v])=>k+"="+v).join("\n");
  const sig=hex(await hmac(await hmac("WebAppData",token),dcs));if(sig!==hash)return null;
  if(Date.now()/1000-(+q.get("auth_date")||0)>7*86400)return null;
  try{const u=JSON.parse(q.get("user")||"{}");if(!u.id)return null;return {id:u.id,name:String(u.first_name||"Игрок").slice(0,32),start:q.get("start_param")||"",username:String(u.username||""),pm:!!u.allows_write_to_pm}}catch(e){return null}
}

/* ---------- база ---------- */
/* новые колонки добавляются сами при первом запросе, вручную в консоли ничего делать не нужно */
let schemaOk=false;
/* Миграции базы. На бесплатном тарифе Cloudflare одно обращение может сделать не больше 50 запросов к базе,
   поэтому сначала смотрим, что уже есть (2 запроса), и выполняем только недостающее. Номер версии хранится в kv. */
const SCHEMA_V=91;const NEWB_MS=3*864e5;
const MIGRATIONS=[
 "UPDATE cards SET nick='Хранитель Башни' WHERE how='tower_keeper' AND nick IS NULL",
 "CREATE TABLE IF NOT EXISTS recruit_entries (event TEXT NOT NULL,uid INTEGER NOT NULL,inviter INTEGER NOT NULL,opened_at INTEGER NOT NULL,checked_at INTEGER NOT NULL DEFAULT 0,qualified_at INTEGER NOT NULL DEFAULT 0,qualified INTEGER NOT NULL DEFAULT 0,reason TEXT NOT NULL DEFAULT 'pending',retry_at INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(event,uid))",
 "CREATE TABLE IF NOT EXISTS recruit_awards (event TEXT NOT NULL,place INTEGER NOT NULL,uid INTEGER NOT NULL,n INTEGER NOT NULL,spins INTEGER NOT NULL,paid INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(event,place),UNIQUE(event,uid))",
"CREATE TABLE IF NOT EXISTS birthday_quiz (event TEXT NOT NULL,uid INTEGER NOT NULL,started INTEGER NOT NULL,deadline INTEGER NOT NULL,items TEXT NOT NULL,answers TEXT NOT NULL DEFAULT '[]',score INTEGER NOT NULL DEFAULT 0,done INTEGER NOT NULL DEFAULT 0,paid INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(event,uid))","ALTER TABLE users ADD COLUMN ref INTEGER","ALTER TABLE users ADD COLUMN refs INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN gift_spins INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE cards ADD COLUMN stars INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN nick TEXT","ALTER TABLE users ADD COLUMN nick_key TEXT",
    "CREATE UNIQUE INDEX IF NOT EXISTS users_nick ON users(nick_key)",
    "ALTER TABLE users ADD COLUMN worth REAL NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN album INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN wins INTEGER NOT NULL DEFAULT 0",
    "CREATE INDEX IF NOT EXISTS users_worth ON users(worth)","CREATE INDEX IF NOT EXISTS users_album ON users(album)","CREATE INDEX IF NOT EXISTS users_wins ON users(wins)",
    "CREATE INDEX IF NOT EXISTS cards_v ON cards(v) WHERE owner>0",
    "DELETE FROM cards WHERE owner=0",
    "ALTER TABLE users ADD COLUMN seen INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN back INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN d1 INTEGER NOT NULL DEFAULT 0",
    "CREATE INDEX IF NOT EXISTS users_created ON users(created)","CREATE INDEX IF NOT EXISTS users_seen ON users(seen)",
    "CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, name TEXT, h INTEGER NOT NULL, f INTEGER NOT NULL, price REAL NOT NULL, t INTEGER, done INTEGER NOT NULL DEFAULT 0, seller INTEGER, card INTEGER)",
    "CREATE INDEX IF NOT EXISTS orders_open ON orders(done,price)",
    "CREATE TABLE IF NOT EXISTS stats (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,k))",
    "CREATE TABLE IF NOT EXISTS fights (id INTEGER PRIMARY KEY AUTOINCREMENT, att INTEGER, att_name TEXT, att_card INTEGER, att_h INTEGER, def INTEGER, def_card INTEGER, def_h INTEGER, w INTEGER, l INTEGER, t INTEGER, seen INTEGER NOT NULL DEFAULT 0)",
    "CREATE INDEX IF NOT EXISTS fights_def ON fights(def, t)",
    "CREATE TABLE IF NOT EXISTS chat (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER, name TEXT, text TEXT, t INTEGER)",
    "CREATE INDEX IF NOT EXISTS chat_uid ON chat(uid, id)",
    "ALTER TABLE users ADD COLUMN muted INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN stake INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE fights ADD COLUMN stake INTEGER NOT NULL DEFAULT 0","ALTER TABLE fights ADD COLUMN took INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN pioneer INTEGER NOT NULL DEFAULT 0",
    "CREATE UNIQUE INDEX IF NOT EXISTS users_pioneer ON users(pioneer) WHERE pioneer>0",
    "ALTER TABLE users ADD COLUMN founder INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN founder_seen INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN pm INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN refill_at INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN refill_note INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN att_note INTEGER NOT NULL DEFAULT 0",
    "CREATE INDEX IF NOT EXISTS users_refill ON users(refill_at) WHERE pm=1 AND refill_at>0",
    "ALTER TABLE users ADD COLUMN vip_until INTEGER NOT NULL DEFAULT 0",
    "CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)",
    "CREATE INDEX IF NOT EXISTS users_ref ON users(ref, created)",
    "CREATE INDEX IF NOT EXISTS cards_fhn ON cards(f, h, no)",
    "ALTER TABLE cards ADD COLUMN room_id INTEGER",
    "CREATE TABLE IF NOT EXISTS rooms (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, priv INTEGER NOT NULL DEFAULT 0, mode INTEGER NOT NULL DEFAULT 0, host INTEGER, host_name TEXT, hc TEXT, guest INTEGER, guest_name TEXT, gc TEXT, phase TEXT NOT NULL DEFAULT 'open', until INTEGER NOT NULL DEFAULT 0, picks TEXT NOT NULL DEFAULT '[]', rounds TEXT NOT NULL DEFAULT '[]', applied INTEGER NOT NULL DEFAULT 0, ver INTEGER NOT NULL DEFAULT 0, created INTEGER, updated INTEGER)",
    "CREATE INDEX IF NOT EXISTS rooms_phase ON rooms(phase, created)",
    "ALTER TABLE rooms ADD COLUMN tour INTEGER",
    "CREATE TABLE IF NOT EXISTS tours (id INTEGER PRIMARY KEY AUTOINCREMENT, start INTEGER, phase TEXT NOT NULL DEFAULT 'reg', round INTEGER NOT NULL DEFAULT 0, reminded INTEGER NOT NULL DEFAULT 0, champion INTEGER, champion_name TEXT, created INTEGER)",
    "CREATE TABLE IF NOT EXISTS tour_players (tour INTEGER NOT NULL, uid INTEGER NOT NULL, name TEXT, card INTEGER, PRIMARY KEY(tour, uid))",
    "CREATE TABLE IF NOT EXISTS tour_matches (id INTEGER PRIMARY KEY AUTOINCREMENT, tour INTEGER, round INTEGER, slot INTEGER, a INTEGER, b INTEGER, room INTEGER, winner INTEGER)",
    "CREATE INDEX IF NOT EXISTS tour_matches_t ON tour_matches(tour, round)",
    "ALTER TABLE users ADD COLUMN src TEXT","CREATE TABLE IF NOT EXISTS src_visits (code TEXT NOT NULL, uid INTEGER NOT NULL, t INTEGER, PRIMARY KEY(code, uid))",
    "ALTER TABLE users ADD COLUMN camp_at INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN camp_note INTEGER NOT NULL DEFAULT 0",
    "CREATE INDEX IF NOT EXISTS users_camp ON users(camp_at) WHERE pm=1 AND camp_at>0",
    "ALTER TABLE users ADD COLUMN camp_dk TEXT","ALTER TABLE users ADD COLUMN camp_dr INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN camp_wk TEXT","ALTER TABLE users ADD COLUMN camp_wr INTEGER NOT NULL DEFAULT 0",
    "CREATE INDEX IF NOT EXISTS users_camp_d ON users(camp_dk, camp_dr)","CREATE INDEX IF NOT EXISTS users_camp_w ON users(camp_wk, camp_wr)",
    "ALTER TABLE cards ADD COLUMN part INTEGER NOT NULL DEFAULT 0",
    "CREATE TABLE IF NOT EXISTS payments (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, item TEXT, p TEXT, stars INTEGER, status TEXT NOT NULL DEFAULT 'new', charge TEXT, res TEXT, month TEXT, created INTEGER, paid INTEGER)",
    "CREATE INDEX IF NOT EXISTS payments_st ON payments(status, paid)","CREATE INDEX IF NOT EXISTS payments_m ON payments(month, status, uid)",
    "ALTER TABLE users ADD COLUMN fx TEXT","ALTER TABLE users ADD COLUMN fx_until INTEGER NOT NULL DEFAULT 0",
    "CREATE INDEX IF NOT EXISTS users_fx ON users(fx_until) WHERE fx_until>0",
    "ALTER TABLE cards ADD COLUMN how TEXT",
    "CREATE TABLE IF NOT EXISTS dtop (day TEXT NOT NULL, k TEXT NOT NULL, uid INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,k,uid))",
    "CREATE INDEX IF NOT EXISTS dtop_n ON dtop(day,k,n)",
    "ALTER TABLE users ADD COLUMN rating INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN rk_streak INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN rk_best INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN rk_day TEXT","ALTER TABLE users ADD COLUMN rk_dayn INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN rk_season TEXT",
    "CREATE INDEX IF NOT EXISTS users_rk ON users(rk_season, rating)",
    "CREATE TABLE IF NOT EXISTS rq (uid INTEGER PRIMARY KEY, card INTEGER, wc INTEGER, rating INTEGER, t INTEGER)",
    "CREATE TABLE IF NOT EXISTS rm (id INTEGER PRIMARY KEY AUTOINCREMENT, a INTEGER, b INTEGER, an TEXT, bn TEXT, ac TEXT, bc TEXT, wa INTEGER, wb INTEGER, ghost INTEGER NOT NULL DEFAULT 0, st TEXT, pa TEXT, pb TEXT, phase TEXT, until INTEGER, ver INTEGER NOT NULL DEFAULT 0, applied INTEGER NOT NULL DEFAULT 0, res TEXT, created INTEGER)",
    "ALTER TABLE users ADD COLUMN title TEXT",
    "CREATE TABLE IF NOT EXISTS auc (id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT UNIQUE, h INTEGER, f INTEGER, stats TEXT, hue INTEGER, v REAL, min REAL, start INTEGER, until INTEGER, top INTEGER, top_name TEXT, bid REAL NOT NULL DEFAULT 0, n INTEGER NOT NULL DEFAULT 0, ver INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0, card INTEGER)",
    "CREATE TABLE IF NOT EXISTS trader_sold (slot INTEGER NOT NULL, i INTEGER NOT NULL, uid INTEGER, name TEXT, t INTEGER, PRIMARY KEY(slot,i))",
    "CREATE TABLE IF NOT EXISTS trader_buy (slot INTEGER NOT NULL, h INTEGER NOT NULL, uid INTEGER NOT NULL, PRIMARY KEY(slot,h,uid))",
    "CREATE INDEX IF NOT EXISTS rm_a ON rm(a, phase)",
    "CREATE TABLE IF NOT EXISTS gifts (id INTEGER PRIMARY KEY AUTOINCREMENT, owner INTEGER NOT NULL, k TEXT NOT NULL, no INTEGER NOT NULL, how TEXT, shelf INTEGER NOT NULL DEFAULT 0, from_uid INTEGER, created INTEGER)",
    "CREATE UNIQUE INDEX IF NOT EXISTS gifts_kn ON gifts(k,no)","CREATE INDEX IF NOT EXISTS gifts_o ON gifts(owner,shelf)",
    "ALTER TABLE users ADD COLUMN golem_until INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN terms_v INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN pm_bonus INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN vip_t INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN clan INTEGER NOT NULL DEFAULT 0",
    "CREATE TABLE IF NOT EXISTS clans (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, name_key TEXT NOT NULL, owner INTEGER NOT NULL, h INTEGER NOT NULL DEFAULT 0, created INTEGER)","CREATE UNIQUE INDEX IF NOT EXISTS clans_nk ON clans(name_key)",
    "CREATE TABLE IF NOT EXISTS clan_boss (clan INTEGER NOT NULL, week TEXT NOT NULL, lvl INTEGER NOT NULL DEFAULT 1, hp INTEGER NOT NULL, dmg INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL DEFAULT 0, kills INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(clan,week))",
    "CREATE TABLE IF NOT EXISTS ally (uid INTEGER PRIMARY KEY, mate INTEGER NOT NULL, t INTEGER NOT NULL)","CREATE TABLE IF NOT EXISTS ally_q (uid INTEGER PRIMARY KEY, t INTEGER NOT NULL, pw INTEGER NOT NULL DEFAULT 0)",
    "CREATE TABLE IF NOT EXISTS roc_round (id INTEGER PRIMARY KEY, fs INTEGER NOT NULL, cr REAL NOT NULL, ct INTEGER NOT NULL)","CREATE TABLE IF NOT EXISTS roc_bet (rid INTEGER NOT NULL, uid INTEGER NOT NULL, name TEXT, b INTEGER NOT NULL, auto REAL NOT NULL DEFAULT 0, out_m REAL, win INTEGER NOT NULL DEFAULT 0, t INTEGER NOT NULL, PRIMARY KEY(rid,uid))",
    "CREATE TABLE IF NOT EXISTS rs_user (uid INTEGER PRIMARY KEY, used INTEGER NOT NULL DEFAULT 0, last TEXT, n INTEGER NOT NULL DEFAULT 0)","CREATE TABLE IF NOT EXISTS rs_code (code TEXT PRIMARY KEY, owner INTEGER NOT NULL, k TEXT NOT NULL, v INTEGER NOT NULL, t INTEGER NOT NULL, used_by INTEGER, used_t INTEGER)","CREATE INDEX IF NOT EXISTS rs_code_o ON rs_code(owner,t)",
    "ALTER TABLE users ADD COLUMN banned INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN d2n INTEGER NOT NULL DEFAULT 0","ALTER TABLE trades ADD COLUMN cash INTEGER NOT NULL DEFAULT 0","CREATE TABLE IF NOT EXISTS cw_map (cell INTEGER PRIMARY KEY, owner INTEGER NOT NULL DEFAULT 0, since INTEGER)","CREATE TABLE IF NOT EXISTS cw_dmg (day TEXT NOT NULL, cell INTEGER NOT NULL, clan INTEGER NOT NULL, dmg INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,cell,clan))","CREATE INDEX IF NOT EXISTS users_clan ON users(clan) WHERE clan>0","CREATE INDEX IF NOT EXISTS users_nickkey ON users(nick_key)","CREATE INDEX IF NOT EXISTS users_nicklow ON users(lower(nick))","CREATE INDEX IF NOT EXISTS users_dgr ON users(dgr_wk,dgr)","CREATE INDEX IF NOT EXISTS users_emp ON users(emp)","CREATE INDEX IF NOT EXISTS users_refs ON users(refs) WHERE refs>0","CREATE INDEX IF NOT EXISTS clan_hits_w ON clan_hits(week)","CREATE INDEX IF NOT EXISTS clan_hits_d ON clan_hits(day)","CREATE INDEX IF NOT EXISTS user_days_d ON user_days(d)","CREATE INDEX IF NOT EXISTS cards_room ON cards(room_id) WHERE room_id IS NOT NULL","CREATE INDEX IF NOT EXISTS trades_done ON trades(status,done)","CREATE INDEX IF NOT EXISTS trades_ac ON trades(ac)","CREATE INDEX IF NOT EXISTS trades_bc ON trades(bc)","CREATE INDEX IF NOT EXISTS sales_t ON sales(t)","CREATE INDEX IF NOT EXISTS payments_item ON payments(item,created)","CREATE TABLE IF NOT EXISTS polls (id INTEGER PRIMARY KEY AUTOINCREMENT, q TEXT NOT NULL, opts TEXT NOT NULL, t INTEGER, closed INTEGER NOT NULL DEFAULT 0)","CREATE TABLE IF NOT EXISTS poll_votes (poll INTEGER NOT NULL, uid INTEGER NOT NULL, opt INTEGER NOT NULL, t INTEGER, PRIMARY KEY(poll,uid))","CREATE TABLE IF NOT EXISTS cw_hits (day TEXT NOT NULL, uid INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,uid))","CREATE TABLE IF NOT EXISTS sd_drop (code TEXT PRIMARY KEY, stars INTEGER NOT NULL, t INTEGER, by_uid INTEGER, name TEXT, got_t INTEGER)","CREATE TABLE IF NOT EXISTS rf_box (uid INTEGER NOT NULL, n INTEGER NOT NULL, t INTEGER, PRIMARY KEY(uid,n))","CREATE TABLE IF NOT EXISTS rf_spin (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, g TEXT, k TEXT, code TEXT, t INTEGER)","CREATE INDEX IF NOT EXISTS rf_spin_u ON rf_spin(uid)","ALTER TABLE promo ADD COLUMN st INTEGER NOT NULL DEFAULT 0","ALTER TABLE promo ADD COLUMN gift INTEGER NOT NULL DEFAULT 0","ALTER TABLE promo ADD COLUMN chest TEXT",
    "CREATE TABLE IF NOT EXISTS vc_part (uid INTEGER PRIMARY KEY, acc TEXT NOT NULL, vids TEXT, t INTEGER NOT NULL, upd INTEGER)",
    "CREATE TABLE IF NOT EXISTS ft_vote (tid TEXT NOT NULL, fid INTEGER NOT NULL, uid INTEGER NOT NULL, ch TEXT NOT NULL, t INTEGER NOT NULL, hit INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(tid,fid,uid))","CREATE TABLE IF NOT EXISTS ft_soc (tid TEXT NOT NULL, fid INTEGER NOT NULL, uid INTEGER NOT NULL, open_t INTEGER, got_t INTEGER, PRIMARY KEY(tid,fid,uid))",
    "CREATE TABLE IF NOT EXISTS tk (cid TEXT NOT NULL, uid INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, lp INTEGER NOT NULL DEFAULT 0, t INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(cid,uid))",
    "CREATE TABLE IF NOT EXISTS tk_events(cid TEXT NOT NULL,uid INTEGER NOT NULL,ev TEXT NOT NULL,g TEXT NOT NULL,n INTEGER NOT NULL,t INTEGER NOT NULL,token TEXT NOT NULL,opponent INTEGER,PRIMARY KEY(cid,uid,ev))",
    "CREATE INDEX IF NOT EXISTS tk_events_group ON tk_events(cid,uid,g,t)",
    "CREATE UNIQUE INDEX IF NOT EXISTS tk_events_friend ON tk_events(cid,ev) WHERE g='ref'",
    "CREATE TABLE IF NOT EXISTS tk_inputs(cid TEXT NOT NULL,match INTEGER NOT NULL,uid INTEGER NOT NULL,PRIMARY KEY(cid,match,uid))",
    "CREATE TABLE IF NOT EXISTS tk_awards(cid TEXT NOT NULL,place INTEGER NOT NULL,uid INTEGER NOT NULL,n INTEGER NOT NULL,stars INTEGER NOT NULL,chest TEXT NOT NULL,stars_paid INTEGER NOT NULL DEFAULT 0,chest_paid INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(cid,place),UNIQUE(cid,uid))",

    "CREATE TABLE IF NOT EXISTS hype (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER NOT NULL, uid INTEGER NOT NULL, txt TEXT NOT NULL)",
    "CREATE TABLE IF NOT EXISTS clan_hits (clan INTEGER NOT NULL, week TEXT NOT NULL, uid INTEGER NOT NULL, dmg INTEGER NOT NULL DEFAULT 0, day TEXT, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(clan,week,uid))","ALTER TABLE users ADD COLUMN cb_claim INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN cb_note INTEGER NOT NULL DEFAULT 0","CREATE TABLE IF NOT EXISTS cas_log (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, g TEXT NOT NULL, bet INTEGER NOT NULL DEFAULT 0, win INTEGER NOT NULL DEFAULT 0, gift TEXT, gno INTEGER, m REAL, at INTEGER NOT NULL)","CREATE INDEX IF NOT EXISTS cas_log_at ON cas_log(at)","ALTER TABLE users ADD COLUMN terms_at INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN gv INTEGER NOT NULL DEFAULT 0","CREATE INDEX IF NOT EXISTS rm_b ON rm(b, phase)","CREATE INDEX IF NOT EXISTS rm_ph ON rm(phase, until)","CREATE TABLE IF NOT EXISTS user_days (uid INTEGER NOT NULL, d INTEGER NOT NULL, PRIMARY KEY(uid,d)) WITHOUT ROWID","INSERT OR IGNORE INTO user_days(uid,d) SELECT id,CAST((created+10800000)/86400000 AS INTEGER) FROM users WHERE created>0","INSERT OR IGNORE INTO user_days(uid,d) SELECT id,CAST((created+10800000)/86400000 AS INTEGER)+1 FROM users WHERE created>0 AND d1=1","INSERT OR IGNORE INTO user_days(uid,d) SELECT id,CAST((seen+10800000)/86400000 AS INTEGER) FROM users WHERE seen>0","ALTER TABLE users ADD COLUMN star_bal INTEGER NOT NULL DEFAULT 0","ALTER TABLE clans ADD COLUMN deputy INTEGER NOT NULL DEFAULT 0","CREATE TABLE IF NOT EXISTS clan_inv (clan INTEGER NOT NULL, uid INTEGER NOT NULL, from_uid INTEGER, t INTEGER, PRIMARY KEY(clan,uid))","CREATE TABLE IF NOT EXISTS trades (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, a INTEGER NOT NULL, b INTEGER NOT NULL, ac INTEGER NOT NULL, bc INTEGER, status TEXT NOT NULL DEFAULT 'new', t INTEGER, done INTEGER)","CREATE INDEX IF NOT EXISTS trades_b ON trades(b,status)","CREATE INDEX IF NOT EXISTS trades_a ON trades(a,status)","ALTER TABLE trades ADD COLUMN av REAL","ALTER TABLE trades ADD COLUMN bv REAL","CREATE TABLE IF NOT EXISTS story_entries (contest TEXT NOT NULL, uid INTEGER NOT NULL, tg TEXT, ig TEXT, t INTEGER, PRIMARY KEY(contest,uid))","ALTER TABLE users ADD COLUMN dg_pow INTEGER NOT NULL DEFAULT 0","CREATE INDEX IF NOT EXISTS users_dgpow ON users(dg_pow)","CREATE INDEX IF NOT EXISTS users_ref ON users(ref)",
 "CREATE TABLE IF NOT EXISTS ad_links (code TEXT PRIMARY KEY, name TEXT, created INTEGER, hidden INTEGER NOT NULL DEFAULT 0)","CREATE TABLE IF NOT EXISTS ad_clicks (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, t INTEGER, ip TEXT)","CREATE INDEX IF NOT EXISTS ad_clicks_c ON ad_clicks(code,t)",
 "CREATE TABLE IF NOT EXISTS ad_starts (code TEXT NOT NULL, uid INTEGER NOT NULL, t INTEGER, new INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(code,uid))","CREATE INDEX IF NOT EXISTS ad_starts_u ON ad_starts(uid)",   // откуда карточка: craft, merge, chest, build (для ленты «Прямо сейчас»)   // тиражи считаются только по ограниченным отделкам
 "CREATE TABLE IF NOT EXISTS dm (id INTEGER PRIMARY KEY AUTOINCREMENT, a INTEGER NOT NULL, b INTEGER NOT NULL, text TEXT, t INTEGER, rd INTEGER NOT NULL DEFAULT 0, adm INTEGER NOT NULL DEFAULT 0)","CREATE INDEX IF NOT EXISTS dm_b ON dm(b,rd)","CREATE INDEX IF NOT EXISTS dm_ab ON dm(a,b,id)",
 "CREATE TABLE IF NOT EXISTS dm_block (uid INTEGER NOT NULL, who INTEGER NOT NULL, PRIMARY KEY(uid,who))",
 "ALTER TABLE users ADD COLUMN wb INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN nb_note INTEGER NOT NULL DEFAULT 0",
 "ALTER TABLE users ADD COLUMN dgr INTEGER NOT NULL DEFAULT 1000","ALTER TABLE users ADD COLUMN dgr_wk TEXT","ALTER TABLE users ADD COLUMN dgr_w INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN dgr_l INTEGER NOT NULL DEFAULT 0",
 "CREATE TABLE IF NOT EXISTS dg_fights (id INTEGER PRIMARY KEY AUTOINCREMENT, a INTEGER NOT NULL, b INTEGER NOT NULL, win INTEGER NOT NULL, ra INTEGER, rb INTEGER, t INTEGER, log TEXT)","CREATE INDEX IF NOT EXISTS dg_fights_b ON dg_fights(b,id)","CREATE INDEX IF NOT EXISTS dg_fights_a ON dg_fights(a,id)",
 "ALTER TABLE users ADD COLUMN dg_exp INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN dg_exp_note INTEGER NOT NULL DEFAULT 0",
 "CREATE TABLE IF NOT EXISTS star_grants (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, amt INTEGER NOT NULL, note TEXT, t INTEGER, by INTEGER)",
 "ALTER TABLE users ADD COLUMN hh_note INTEGER NOT NULL DEFAULT 0",
 "CREATE TABLE IF NOT EXISTS sday (d TEXT PRIMARY KEY, uid INTEGER NOT NULL, pid INTEGER, t INTEGER)",
 "CREATE TABLE IF NOT EXISTS promo (code TEXT PRIMARY KEY, sp INTEGER NOT NULL DEFAULT 0, cash INTEGER NOT NULL DEFAULT 0, mx INTEGER NOT NULL DEFAULT 0, until INTEGER NOT NULL DEFAULT 0, created INTEGER, off INTEGER NOT NULL DEFAULT 0, x2 INTEGER NOT NULL DEFAULT 0, st INTEGER NOT NULL DEFAULT 0, gift INTEGER NOT NULL DEFAULT 0, chest TEXT)","CREATE TABLE IF NOT EXISTS promo_uses (code TEXT NOT NULL, uid INTEGER NOT NULL, t INTEGER, x2 INTEGER NOT NULL DEFAULT 0, x2d INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(code,uid))",
 "CREATE TABLE IF NOT EXISTS map_reg (id INTEGER PRIMARY KEY, owner INTEGER, card INTEGER, since INTEGER, claim_at INTEGER, shield INTEGER NOT NULL DEFAULT 0, def_n INTEGER NOT NULL DEFAULT 0, statue INTEGER NOT NULL DEFAULT 0)","CREATE TABLE IF NOT EXISTS map_photo (uid INTEGER PRIMARY KEY, img TEXT, st INTEGER NOT NULL DEFAULT 0, t INTEGER)","CREATE TABLE IF NOT EXISTS map_log (id INTEGER PRIMARY KEY AUTOINCREMENT, rid INTEGER, att INTEGER, def INTEGER, win INTEGER, t INTEGER)",
 "CREATE TABLE IF NOT EXISTS clan_msg (id INTEGER PRIMARY KEY AUTOINCREMENT, clan INTEGER NOT NULL, uid INTEGER NOT NULL, name TEXT, text TEXT, t INTEGER)","CREATE INDEX IF NOT EXISTS clan_msg_c ON clan_msg(clan,id)","CREATE TABLE IF NOT EXISTS king (wk TEXT PRIMARY KEY, uid INTEGER, name TEXT, votes INTEGER DEFAULT 0, tre INTEGER DEFAULT 0, got INTEGER DEFAULT 0, since INTEGER, dec_day TEXT)","CREATE TABLE IF NOT EXISTS king_vote (wk TEXT NOT NULL, uid INTEGER NOT NULL, cand INTEGER NOT NULL, t INTEGER, PRIMARY KEY(wk,uid))","CREATE TABLE IF NOT EXISTS tt_sub (contest TEXT NOT NULL, uid INTEGER NOT NULL, url TEXT, st INTEGER DEFAULT 0, t INTEGER, PRIMARY KEY(contest,uid))","CREATE TABLE IF NOT EXISTS live_drop (code TEXT PRIMARY KEY, card INTEGER NOT NULL, name TEXT, t INTEGER, by_uid INTEGER, got_t INTEGER, sp INTEGER DEFAULT 0)","CREATE TABLE IF NOT EXISTS live_chat (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT, nick TEXT, text TEXT, pic TEXT, kind TEXT, t INTEGER)","CREATE TABLE IF NOT EXISTS ref3_got (camp TEXT NOT NULL, uid INTEGER NOT NULL, t INTEGER, PRIMARY KEY(camp,uid))","CREATE TABLE IF NOT EXISTS riddle_ans (rid TEXT NOT NULL, uid INTEGER NOT NULL, name TEXT, tries INTEGER DEFAULT 0, ok_t INTEGER, last TEXT, PRIMARY KEY(rid,uid))","CREATE INDEX IF NOT EXISTS riddle_ok ON riddle_ans(rid,ok_t)","CREATE TABLE IF NOT EXISTS ep_vote (vid TEXT NOT NULL, uid INTEGER NOT NULL, ch TEXT NOT NULL, t INTEGER, PRIMARY KEY(vid,uid))","CREATE TABLE IF NOT EXISTS ep_vote_soc (vid TEXT NOT NULL, uid INTEGER NOT NULL, open_t INTEGER, got_t INTEGER, PRIMARY KEY(vid,uid))","ALTER TABLE promo ADD COLUMN bon INTEGER NOT NULL DEFAULT 0","ALTER TABLE promo_uses ADD COLUMN bon INTEGER NOT NULL DEFAULT 0","ALTER TABLE promo_uses ADD COLUMN bon_until INTEGER NOT NULL DEFAULT 0","ALTER TABLE promo ADD COLUMN bmin INTEGER NOT NULL DEFAULT 0","ALTER TABLE map_reg ADD COLUMN owner2 INTEGER","ALTER TABLE hype ADD COLUMN big INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN hof_note INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN emp INTEGER NOT NULL DEFAULT 0","ALTER TABLE users ADD COLUMN glory INTEGER NOT NULL DEFAULT 0","CREATE TABLE IF NOT EXISTS emp_war (id INTEGER PRIMARY KEY AUTOINCREMENT, att INTEGER NOT NULL, def INTEGER NOT NULL, win INTEGER NOT NULL, gl INTEGER NOT NULL DEFAULT 0, t INTEGER NOT NULL)","ALTER TABLE map_reg ADD COLUMN claim2_at INTEGER","ALTER TABLE promo_uses ADD COLUMN bmin INTEGER NOT NULL DEFAULT 0","ALTER TABLE promo ADD COLUMN xmul INTEGER NOT NULL DEFAULT 2","ALTER TABLE promo_uses ADD COLUMN xmul INTEGER NOT NULL DEFAULT 2","CREATE TABLE IF NOT EXISTS tk_k (cid TEXT NOT NULL, uid INTEGER NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(cid,uid,k))",
 "CREATE TABLE IF NOT EXISTS crash_log (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER, t INTEGER, kind TEXT, data TEXT)",
 "CREATE TABLE IF NOT EXISTS birthday_code_claims (code TEXT NOT NULL, uid INTEGER NOT NULL, token TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY(code,uid))",
 "CREATE TABLE IF NOT EXISTS birthday_print_entries (event TEXT NOT NULL, slot INTEGER NOT NULL, uid INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(event,slot,uid))",
 "CREATE TABLE IF NOT EXISTS birthday_print_awards (event TEXT NOT NULL, slot INTEGER NOT NULL, uid INTEGER NOT NULL, sn TEXT, t INTEGER NOT NULL, PRIMARY KEY(event,slot))",
 "CREATE TABLE IF NOT EXISTS clan_wk (clan INTEGER NOT NULL, wk TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(clan,wk))",
 "CREATE TABLE IF NOT EXISTS clan_wk_got (clan INTEGER NOT NULL, wk TEXT NOT NULL, uid INTEGER NOT NULL, tier INTEGER NOT NULL, PRIMARY KEY(clan,wk,uid,tier))",
 "CREATE TABLE IF NOT EXISTS friends (uid INTEGER NOT NULL, fid INTEGER NOT NULL, t INTEGER, PRIMARY KEY(uid,fid))",
 "CREATE TABLE IF NOT EXISTS trophies (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, k TEXT NOT NULL, ic TEXT, txt TEXT, t INTEGER, UNIQUE(uid,k))","CREATE INDEX IF NOT EXISTS trophies_u ON trophies(uid,t)",
 "CREATE TABLE IF NOT EXISTS pair_got (uid INTEGER NOT NULL, other INTEGER NOT NULL, card INTEGER, t INTEGER, PRIMARY KEY(uid,other))",
 "CREATE TABLE IF NOT EXISTS clan_ww (clan INTEGER NOT NULL, wk TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(clan,wk))",
 "CREATE INDEX IF NOT EXISTS friends_f ON friends(fid)","CREATE TABLE IF NOT EXISTS fol_got (uid INTEGER NOT NULL, tier INTEGER NOT NULL, t INTEGER, PRIMARY KEY(uid,tier))",
 "CREATE TABLE IF NOT EXISTS kn_users (uid INTEGER PRIMARY KEY, keys INTEGER NOT NULL DEFAULT 0, kt INTEGER NOT NULL DEFAULT 0, steel INTEGER NOT NULL DEFAULT 0, pe INTEGER NOT NULL DEFAULT 0, pm INTEGER NOT NULL DEFAULT 0, sp INTEGER NOT NULL DEFAULT 0, eq TEXT NOT NULL DEFAULT '{}', look TEXT, pow INTEGER NOT NULL DEFAULT 0, forged INTEGER NOT NULL DEFAULT 0, gd TEXT, gn INTEGER NOT NULL DEFAULT 0, engr TEXT, created INTEGER)","CREATE INDEX IF NOT EXISTS kn_users_pow ON kn_users(pow)","CREATE TABLE IF NOT EXISTS kn_items (id INTEGER PRIMARY KEY AUTOINCREMENT, owner INTEGER NOT NULL, set_id TEXT NOT NULL, slot INTEGER NOT NULL, forge INTEGER NOT NULL DEFAULT 0, no INTEGER NOT NULL, q INTEGER NOT NULL, v REAL NOT NULL DEFAULT 0, sh INTEGER NOT NULL DEFAULT 0, list_price REAL, listed_at INTEGER, created INTEGER, UNIQUE(set_id,slot,forge,no))","CREATE INDEX IF NOT EXISTS kn_items_mkt ON kn_items(listed_at) WHERE list_price IS NOT NULL","CREATE TABLE IF NOT EXISTS kn_orders (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, set_id TEXT NOT NULL, slot INTEGER NOT NULL, forge INTEGER NOT NULL, price REAL NOT NULL, created INTEGER)","CREATE TABLE IF NOT EXISTS kn_trades (id INTEGER PRIMARY KEY AUTOINCREMENT, a INTEGER NOT NULL, b INTEGER NOT NULL, ai INTEGER, bi INTEGER, extra REAL NOT NULL DEFAULT 0, st INTEGER NOT NULL DEFAULT 0, t INTEGER)","CREATE INDEX IF NOT EXISTS kn_trades_b ON kn_trades(b,st)","CREATE TABLE IF NOT EXISTS kn_sales (id INTEGER PRIMARY KEY AUTOINCREMENT, item INTEGER, set_id TEXT, slot INTEGER, forge INTEGER, no INTEGER, seller INTEGER, buyer INTEGER, price REAL, how TEXT, t INTEGER)","ALTER TABLE kn_items ADD COLUMN list_price REAL","ALTER TABLE kn_items ADD COLUMN listed_at INTEGER","ALTER TABLE kn_users ADD COLUMN gd TEXT","ALTER TABLE kn_users ADD COLUMN gn INTEGER NOT NULL DEFAULT 0","ALTER TABLE kn_users ADD COLUMN engr TEXT","CREATE TABLE IF NOT EXISTS kn_cos (uid INTEGER NOT NULL, k TEXT NOT NULL, from_uid INTEGER, t INTEGER, PRIMARY KEY(uid,k))","CREATE TABLE IF NOT EXISTS kn_show (uid INTEGER PRIMARY KEY, cards TEXT, bg TEXT, fx TEXT, ga TEXT, gw TEXT, plate TEXT, ent INTEGER NOT NULL DEFAULT 0, resp INTEGER NOT NULL DEFAULT 0)","CREATE INDEX IF NOT EXISTS kn_show_resp ON kn_show(resp)","CREATE TABLE IF NOT EXISTS kn_resp (day TEXT NOT NULL, a INTEGER NOT NULL, b INTEGER NOT NULL, PRIMARY KEY(day,a,b))","CREATE TABLE IF NOT EXISTS kn_statues (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, until INTEGER NOT NULL)","ALTER TABLE kn_users ADD COLUMN hon INTEGER NOT NULL DEFAULT 0","ALTER TABLE kn_users ADD COLUMN hw INTEGER NOT NULL DEFAULT 0","ALTER TABLE kn_users ADD COLUMN hwk INTEGER NOT NULL DEFAULT 0","ALTER TABLE kn_users ADD COLUMN dd TEXT","ALTER TABLE kn_users ADD COLUMN dn INTEGER NOT NULL DEFAULT 0","ALTER TABLE kn_users ADD COLUMN dx INTEGER NOT NULL DEFAULT 0","ALTER TABLE kn_users ADD COLUMN fd TEXT","ALTER TABLE kn_users ADD COLUMN fs INTEGER NOT NULL DEFAULT 0","ALTER TABLE kn_users ADD COLUMN tac TEXT","ALTER TABLE kn_users ADD COLUMN bro INTEGER NOT NULL DEFAULT 0","ALTER TABLE kn_users ADD COLUMN brq INTEGER NOT NULL DEFAULT 0","CREATE TABLE IF NOT EXISTS kn_duels (id INTEGER PRIMARY KEY AUTOINCREMENT, a INTEGER NOT NULL, b INTEGER NOT NULL, win INTEGER NOT NULL, ha INTEGER NOT NULL, hb INTEGER NOT NULL, combo INTEGER NOT NULL DEFAULT 0, day TEXT NOT NULL, t INTEGER NOT NULL, r TEXT)","CREATE INDEX IF NOT EXISTS kn_duels_a ON kn_duels(a,day)","CREATE INDEX IF NOT EXISTS kn_duels_b ON kn_duels(b,t)","CREATE TABLE IF NOT EXISTS kn_ak (uid INTEGER NOT NULL, set_id TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(uid,set_id))","CREATE TABLE IF NOT EXISTS kn_feat (uid INTEGER NOT NULL, id TEXT NOT NULL, per TEXT NOT NULL, tier INTEGER NOT NULL, PRIMARY KEY(uid,id,per,tier))","CREATE TABLE IF NOT EXISTS kn_raid (clan INTEGER NOT NULL, wk INTEGER NOT NULL, hp INTEGER NOT NULL, dmg INTEGER NOT NULL DEFAULT 0, killed INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(clan,wk))","CREATE TABLE IF NOT EXISTS kn_raid_hit (clan INTEGER NOT NULL, wk INTEGER NOT NULL, uid INTEGER NOT NULL, day TEXT NOT NULL, dmg INTEGER NOT NULL, PRIMARY KEY(clan,wk,uid,day))","CREATE TABLE IF NOT EXISTS kn_board (clan INTEGER PRIMARY KEY, min INTEGER NOT NULL DEFAULT 0, txt TEXT, t INTEGER NOT NULL)","CREATE TABLE IF NOT EXISTS kn_food (day TEXT NOT NULL, a INTEGER NOT NULL, b INTEGER NOT NULL, PRIMARY KEY(day,a,b))","CREATE INDEX IF NOT EXISTS kn_users_hw ON kn_users(hwk,hw)","ALTER TABLE cards ADD COLUMN nick TEXT","CREATE INDEX IF NOT EXISTS kn_items_owner ON kn_items(owner)","CREATE INDEX IF NOT EXISTS kn_items_rare ON kn_items(forge,id)","CREATE TABLE IF NOT EXISTS ded_wish (uid INTEGER PRIMARY KEY,text TEXT NOT NULL,t INTEGER NOT NULL)","CREATE TABLE IF NOT EXISTS ded_gift (day TEXT NOT NULL,uid INTEGER NOT NULL,by INTEGER NOT NULL,cash INTEGER NOT NULL DEFAULT 0,t INTEGER NOT NULL,PRIMARY KEY(day,uid))","CREATE TABLE IF NOT EXISTS b3_users (uid INTEGER PRIMARY KEY, setup TEXT, day TEXT NOT NULL DEFAULT '', att INTEGER NOT NULL DEFAULT 0, cra INTEGER NOT NULL DEFAULT 0, dl INTEGER NOT NULL DEFAULT 0, sp INTEGER NOT NULL DEFAULT 0, wd INTEGER NOT NULL DEFAULT 0, sl INTEGER NOT NULL DEFAULT 0, w INTEGER NOT NULL DEFAULT 0, l INTEGER NOT NULL DEFAULT 0, dw INTEGER NOT NULL DEFAULT 0, dlt INTEGER NOT NULL DEFAULT 0, rs INTEGER NOT NULL DEFAULT 0, opp TEXT, ft INTEGER NOT NULL DEFAULT 0, cms INTEGER NOT NULL DEFAULT 0, cst INTEGER NOT NULL DEFAULT 0)","CREATE INDEX IF NOT EXISTS b3_users_sl ON b3_users(sl)","CREATE TABLE IF NOT EXISTS b3_log (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER NOT NULL, a INTEGER NOT NULL, d INTEGER NOT NULL, win INTEGER NOT NULL, crown INTEGER NOT NULL DEFAULT 0, rv INTEGER NOT NULL DEFAULT 0, n INTEGER NOT NULL DEFAULT 0, dr INTEGER NOT NULL DEFAULT 0, data TEXT)","CREATE INDEX IF NOT EXISTS b3_log_d ON b3_log(d,t)","CREATE INDEX IF NOT EXISTS b3_log_a ON b3_log(a,t)"];
async function ensureSchema(env){if(schemaOk)return;
  try{const r=await env.DB.prepare("SELECT v FROM kv WHERE k='schema_v'").first();if(r&&+r.v>=SCHEMA_V){schemaOk=true;return}}catch(e){}
  const have=new Set();
  try{for(const r of (await env.DB.prepare("SELECT name FROM sqlite_master").all()).results)have.add(r.name)}catch(e){}
  for(const t of ["users","cards","fights"])if(have.has(t))try{for(const r of (await env.DB.prepare("PRAGMA table_info("+t+")").all()).results)have.add(t+"."+r.name)}catch(e){}
  for(const q of MIGRATIONS){
    let m=/^ALTER TABLE (\w+) ADD COLUMN (\w+)/.exec(q);if(m&&have.has(m[1]+"."+m[2]))continue;
    m=/IF NOT EXISTS (\w+)/.exec(q);if(m&&have.has(m[1]))continue;
    if(/^DELETE FROM cards WHERE owner=0/.test(q)&&have.has("kv"))continue;   // разовая чистка, уже была
    try{await env.DB.prepare(q).run()}catch(e){}}
  // Do not mark the migration complete if either promo column is still missing.
  await env.DB.prepare("SELECT xmul FROM promo LIMIT 0").all();
  await env.DB.prepare("SELECT xmul FROM promo_uses LIMIT 0").all();
  // три карточки «Основатель» в казне игры (владелец -1). Если номер уже занят, берём запасной
  for(const F of FOUNDERS){const have=await env.DB.prepare("SELECT 1 FROM cards WHERE f=5 AND h=?").bind(F.h).first();if(have)continue;
    for(const sn of [F.sn,F.sn.slice(0,5)+"0","00000"+(FOUNDERS.indexOf(F)+3)]){
      try{const r=await env.DB.prepare("INSERT INTO cards(owner,h,f,no,sn,nice,hue,v,stats,xp,wins,stars,created) VALUES(-1,?,5,1,?,1,?,?,?,2500,0,5,?)")
        .bind(F.h,sn,HEROES[F.h][4].hue,250000,JSON.stringify(F.stats),Date.now()).run();if(r.meta.changes)break}catch(e){}}}
  try{await env.DB.prepare("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)").run();
    await env.DB.prepare("INSERT INTO kv(k,v) VALUES('schema_v',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(String(SCHEMA_V)).run()}catch(e){}
  schemaOk=true}
/* 💎 гемы лежат в state.gsock владельца — подкладываем их в карточку для любых боёв */
async function gsockOf(env,uid){try{const u=await env.DB.prepare("SELECT json_extract(state,'$.gsock') AS g FROM users WHERE id=?").bind(uid).first();return u&&u.g?JSON.parse(u.g):{}}catch(e){return {}}}
async function withGems(env,uid,c){try{if(c&&uid){const u=await env.DB.prepare("SELECT json_extract(state,'$.gsock') AS g FROM users WHERE id=?").bind(uid).first();const g=u&&u.g?(JSON.parse(u.g)[c.id]||[]):[];if(g.length)c.gm=g}}catch(e){}return c}
function rowToCard(r){return {nick:r.nick||undefined,id:r.id,h:r.h,f:r.f,no:r.no,sn:r.sn,hue:r.hue,v:r.v,stats:JSON.parse(r.stats),xp:r.xp,wins:r.wins,stars:r.stars||0,frame:r.frame,part:r.part||0,cust:r.nice===2?1:0,
  away:r.away,dest:r.dest,listed:r.list_price!=null?1:0,listPrice:r.list_price||0,lock:r.room_id?1:0}}
const pub=c=>({nick:c.nick||undefined,id:c.id,h:c.h,f:c.f,no:c.no,sn:c.sn,hue:c.hue,v:c.v,stats:c.stats,xp:c.xp,wins:c.wins,stars:c.stars||0,frame:c.frame,part:c.part||0,cust:c.cust?1:0});
/* ---------- акция: пригласи N друзей за время акции → VIP на неделю ---------- */
const VIP_DAYS=7;
async function kvGet(env,k){const r=await env.DB.prepare("SELECT v FROM kv WHERE k=?").bind(k).first();try{return r?JSON.parse(r.v):null}catch(e){return null}}
async function kvSet(env,k,v){await env.DB.prepare("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)").run();await env.DB.prepare("INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(k,JSON.stringify(v)).run()}
async function promo(env){try{return await cached("promo",5e3,()=>kvGet(env,"promo"))}catch(e){return null}}
async function promoCount(env,uid,P){return ((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE ref=? AND created>=? AND created<=?").bind(uid,P.start,P.end).first())||{}).n||0}
async function promoCheck(env,uid){const P=await kvGet(env,"promo"),now=Date.now();if(!P||now<P.start||now>P.end)return;
  if(await promoCount(env,uid,P)<P.need)return;
  const r=await env.DB.prepare("UPDATE users SET vip_until=MAX(vip_until,?) WHERE id=? AND vip_until<?").bind(now+VIP_DAYS*864e5,uid,P.start).run();
  if(r.meta.changes===1)topCache={};
  if(r.meta.changes===1)await notify(env,uid,"👑 Ты получил VIP на 7 дней!\n\n5 прокруток каждые 4 часа вместо 3, значок 👑 в топе и чате и золотое оформление. Спасибо, что зовёшь друзей!","👑 Открыть игру")}

/* ---------- ссылки с меткой для рекламы: t.me/VoinyEpohBot?startapp=s_<метка> ---------- */
const srcCode=start=>{const m=/^s_([A-Za-z0-9_-]{1,32})$/.exec(start||"");return m?m[1].toLowerCase():null};
const srcSeen=new Set();
async function trackSrc(env,me){const code=srcCode(me.start);if(!code)return;const k=code+":"+me.id;if(srcSeen.has(k))return;srcSeen.add(k);
  try{await env.DB.prepare("INSERT OR IGNORE INTO src_visits(code,uid,t) VALUES(?,?,?)").bind(code,me.id,Date.now()).run()}catch(e){}}
/* ---------- рекламные ссылки со счётчиком: <сервер>/go/<метка> → считаем переход → бот с ?start=a_<метка> → считаем «Старт» ---------- */
const adCode=c=>{c=String(c||"").toLowerCase().replace(/[^a-z0-9_-]/g,"").slice(0,32);return c||null};
const adHash=t=>{let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)};
async function adGo(env,req,code){code=adCode(code);const bot="https://t.me/"+(env.BOT_USERNAME||"VoinyEpohBot");
  if(!code)return new Response(null,{status:302,headers:{Location:bot}});
  const ua=req.headers.get("user-agent")||"",robot=/bot|crawl|spider|preview|facebookexternalhit|whatsapp|vkshare|skype|slack|discord/i.test(ua);
  try{const L=await env.DB.prepare("SELECT code FROM ad_links WHERE code=?").bind(code).first();
    if(L&&!robot){const ip=(req.headers.get("cf-connecting-ip")||(req.headers.get("x-forwarded-for")||"").split(",")[0]||req.headers.get("x-real-ip")||"").trim();
      await env.DB.prepare("INSERT INTO ad_clicks(code,t,ip) VALUES(?,?,?)").bind(code,Date.now(),adHash(ip+"|"+(ip?"":ua+(req.headers.get("accept-language")||"")))).run()}}catch(e){console.error("adGo",e)}
  return new Response(null,{status:302,headers:{Location:bot+"?start=a_"+code,"Cache-Control":"no-store"}})}
async function adStart(env,uid,code){code=adCode(code);if(!code)return;try{
  const L=await env.DB.prepare("SELECT code FROM ad_links WHERE code=?").bind(code).first();if(!L)return;
  const was=await env.DB.prepare("SELECT 1 FROM users WHERE id=?").bind(uid).first(),seen=await env.DB.prepare("SELECT 1 FROM ad_starts WHERE uid=?").bind(uid).first();
  await env.DB.prepare("INSERT OR IGNORE INTO ad_starts(code,uid,t,new) VALUES(?,?,?,?)").bind(code,uid,Date.now(),(!was&&!seen)?1:0).run()}catch(e){console.error("adStart",e)}}
/* ---------- личные сообщения: игрок ↔ игрок и администрация → игрок ---------- */
const DM_MAX=500;
async function dmPeer(env,uid){const u=await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,vip_until,fx,fx_until FROM users WHERE id=?").bind(uid).first();if(!u)fail("Игрок не найден");
  const now=Date.now();return {uid:u.id,name:u.name||"Игрок",vip:(u.vip_until||0)>now?1:0,fx:(u.fx_until||0)>now?u.fx:null,adm:isAdmin(env,u.id)?1:0}}
async function dmApi(env,me,a,p){const now=Date.now(),adm=isAdmin(env,me.id);
  if(a==="dm_list"){
    const R=(await env.DB.prepare("SELECT CASE WHEN a=? THEN b ELSE a END AS peer,MAX(id) AS last FROM dm WHERE a=? OR b=? GROUP BY peer ORDER BY last DESC LIMIT 50").bind(me.id,me.id,me.id).all()).results;
    if(!R.length)return {list:[]};
    const ids=R.map(r=>r.last),peers=R.map(r=>r.peer);
    const M=(await env.DB.prepare("SELECT id,a,text,t FROM dm WHERE id IN ("+ids.map(()=>"?").join(",")+")").bind(...ids).all()).results;
    const U=(await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,vip_until FROM users WHERE id IN ("+peers.map(()=>"?").join(",")+")").bind(...peers).all()).results;
    const N=(await env.DB.prepare("SELECT a,COUNT(*) AS n FROM dm WHERE b=? AND rd=0 GROUP BY a").bind(me.id).all()).results;
    const list=R.map(r=>{const m=M.find(x=>x.id===r.last)||{},u=U.find(x=>x.id===r.peer)||{},n=N.find(x=>x.a===r.peer);
      return {uid:r.peer,name:u.name||"Игрок",vip:(u.vip_until||0)>now?1:0,adm:isAdmin(env,r.peer)?1:0,text:m.text||"",t:m.t||0,mine:m.a===me.id?1:0,un:n?n.n:0}});
    return {list}}
  const peer=Math.floor(+p.uid||0);if(!peer||peer===me.id)fail("Нельзя писать самому себе");
  if(a==="dm_get"){const P=await dmPeer(env,peer),after=Math.floor(+p.after||0);
    const items=(await env.DB.prepare("SELECT id,a,text,t,adm FROM dm WHERE ((a=? AND b=?) OR (a=? AND b=?)) AND id>? ORDER BY id DESC LIMIT 80").bind(me.id,peer,peer,me.id,after).all()).results.reverse();
    await env.DB.prepare("UPDATE dm SET rd=1 WHERE a=? AND b=? AND rd=0").bind(peer,me.id).run();
    const bl=await env.DB.prepare("SELECT (SELECT 1 FROM dm_block WHERE uid=? AND who=?) AS mine,(SELECT 1 FROM dm_block WHERE uid=? AND who=?) AS his").bind(me.id,peer,peer,me.id).first()||{};
    const un=((await env.DB.prepare("SELECT COUNT(*) AS n FROM dm WHERE b=? AND rd=0").bind(me.id).first())||{}).n||0;
    return {peer:P,items,blocked:bl.mine?1:0,blockedMe:bl.his?1:0,un}}
  if(a==="dm_send"){const P=await dmPeer(env,peer),{u}=await loadUser(env,me);
    let t=String(p.text||"").replace(/[ \t]+/g," ").replace(/\n{3,}/g,"\n\n").trim();if(!t)fail("Пустое сообщение");if(t.length>DM_MAX)fail("Не длиннее "+DM_MAX+" символов");
    if(!adm){if(!u.nick)fail("Чтобы писать игрокам, выбери ник во вкладке «Топ»");
      if((u.muted||0)>now)fail("Тебе запрещено писать ещё "+Math.ceil((u.muted-now)/36e5)+" ч");
      if(CHAT_LINK.test(t))fail("Ссылки в сообщениях запрещены");t=t.replace(CHAT_BAD,m=>"*".repeat(m.length));
      if(await env.DB.prepare("SELECT 1 FROM dm_block WHERE uid=? AND who=?").bind(peer,me.id).first())fail("Игрок ограничил тебе сообщения");
      if(await env.DB.prepare("SELECT 1 FROM dm_block WHERE uid=? AND who=?").bind(me.id,peer).first())fail("Ты заблокировал этого игрока. Разблокируй, чтобы написать");
      const last=await env.DB.prepare("SELECT t FROM dm WHERE a=? ORDER BY id DESC LIMIT 1").bind(me.id).first();if(last&&now-last.t<1500)fail("Не так быстро");
      const day=((await env.DB.prepare("SELECT COUNT(*) AS n FROM dm WHERE a=? AND t>?").bind(me.id,now-864e5).first())||{}).n||0;if(day>=300)fail("На сегодня лимит сообщений исчерпан")}
    const r=await env.DB.prepare("INSERT INTO dm(a,b,text,t,adm) VALUES(?,?,?,?,?) RETURNING id").bind(me.id,peer,t,now,adm?1:0).first();
    const un=((await env.DB.prepare("SELECT COUNT(*) AS n FROM dm WHERE a=? AND b=? AND rd=0").bind(me.id,peer).first())||{}).n||0;
    const from=adm?"👑 Администрация «Воинов Эпох»":(u.nick||"Игрок");
    if(adm)await notify(env,peer,"✉️ Сообщение от администрации «Воинов Эпох»:\n\n"+t,"✉️ Ответить",PAGE+"?dm="+me.id);
    else if(un===1)await notify(env,peer,"✉️ "+from+" написал тебе в игре:\n\n«"+t.slice(0,200)+(t.length>200?"…":"")+"»","✉️ Ответить",PAGE+"?dm="+me.id);
    return {id:r.id,t:now,text:t}}
  if(a==="dm_block"){await dmPeer(env,peer);
    if(p.on)await env.DB.prepare("INSERT OR IGNORE INTO dm_block(uid,who) VALUES(?,?)").bind(me.id,peer).run();
    else await env.DB.prepare("DELETE FROM dm_block WHERE uid=? AND who=?").bind(me.id,peer).run();return {blocked:p.on?1:0}}
  if(a==="dm_report"){const P=await dmPeer(env,peer);
    const L=(await env.DB.prepare("SELECT text FROM dm WHERE a=? AND b=? ORDER BY id DESC LIMIT 5").bind(peer,me.id).all()).results.reverse().map(x=>"— "+x.text.slice(0,200)).join("\n");
    const who=await nameOf(env,me.id);
    for(const x of ADMINS)await notify(env,x,"🚩 Жалоба на сообщения\nОт: "+who+" (id "+me.id+")\nНа: "+P.name+" (id "+P.uid+")\n\nПоследние сообщения:\n"+(L||"(нет)"),"⚔️ Открыть",PAGE+"?dm="+P.uid);
    await env.DB.prepare("INSERT OR IGNORE INTO dm_block(uid,who) VALUES(?,?)").bind(me.id,peer).run();return {ok:1}}
  fail("Неизвестное действие")}
/* ---------- ⚔️ арена драконов: асинхронные бои с драконами других игроков, рейтинг на неделю ---------- */
async function dgLooks(env,uids){uids=[...new Set((uids||[]).map(x=>Math.floor(+x)).filter(x=>x>0))].slice(0,120);if(!uids.length)return {};
  const R=(await env.DB.prepare("SELECT id,json_extract(state,'$.dg.b') AS b,json_extract(state,'$.dg.lv') AS lv,json_extract(state,'$.dg.skin') AS sk,json_extract(state,'$.dg.evo') AS ev FROM users WHERE dg_pow>0 AND id IN ("+uids.map(()=>"?").join(",")+")").bind(...uids).all()).results;
  const o={};for(const r of R)o[r.id]=[r.b|0,r.lv|0,r.sk||null,r.ev||null];return o}
const dgaR=(u,wk)=>u&&u.dgr_wk===wk?u.dgr:DGA.start;
function dgaDragon(state){let D=null;try{D=JSON.parse(state||"{}").dg}catch(e){}return D}
function dgaSim(A,B,ta){const pa=Math.round(dgPower(A)*(1+dgGemB(A,"ameth"))),pb=B.__pow||Math.round(dgPower(B)*(1+dgGemB(B,"ameth"))),ea=dgEl(A),eb=dgEl(B),tl=Object.keys(DGA_TAC);ta=DGA_TAC[ta]?ta:"rush";const tb=tl[Math.floor(Math.random()*3)];
  const ka=(ea&&DGA_BEAT[ea]===eb?DGA.adv:1)*(DGA_TBEAT[ta]===tb?DGA_TK:1),kb=(eb&&DGA_BEAT[eb]===ea?DGA.adv:1)*(DGA_TBEAT[tb]===ta?DGA_TK:1);const rounds=[];let wa=0,wb=0;
  for(let i=0;i<3&&wa<2&&wb<2;i++){const x=Math.round(pa*ka*(.8+Math.random()*.4)),y=Math.round(pb*kb*(.8+Math.random()*.4));if(x>=y)wa++;else wb++;rounds.push([x,y])}
  return {win:wa>wb?1:0,rounds,ka,kb,ea,eb,ta,tb,ela:ea&&DGA_BEAT[ea]===eb?1:0,elb:eb&&DGA_BEAT[eb]===ea?1:0,tw:DGA_TBEAT[ta]===tb?1:DGA_TBEAT[tb]===ta?-1:0}}
/* дикие драконы: если живых соперников близкой силы мало, арена подбирает дикого дракона под твою мощь */
const DGA_WILD=["Дикий","Горный","Пещерный","Лесной","Морской","Пустынный","Северный","Древний"];
function dgaWild(seed,myPow,myLv){const r=k=>((seed*9301+49297*k)%233280)/233280,b=Math.floor(r(1)*5),evo=r(2)<.5?["fire","ice","storm"][Math.floor(r(3)*3)]:null,lv=Math.max(1,Math.round(myLv*(.8+r(4)*.4)));
  return {uid:-seed,name:DGA_WILD[Math.floor(r(5)*DGA_WILD.length)]+" дракон",dn:"",pow:Math.max(50,Math.round(myPow*(.75+r(6)*.4))),r:DGA.start,b,lv,skin:null,evo,wild:1,D:{b,lv,evo,inv:[],eq:{}}}}
async function dgaApi(env,me,a,p){const now=Date.now(),wk=mskWeek(now);
  const meU=await env.DB.prepare("SELECT id,state,dgr,dgr_wk,dgr_w,dgr_l,COALESCE(nick,name) AS name FROM users WHERE id=?").bind(me.id).first();const myD=dgaDragon(meU&&meU.state);if(!myD)fail("Сначала нужен дракон");
  const myR=dgaR(meU,wk);
  if(a==="dga_info"){const lo=myR-250,hi=myR+250;
    const mp=dgPower(myD);let opp=(await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,dg_pow AS pow,dgr,dgr_wk,state FROM users WHERE dg_pow>0 AND id<>? AND dg_pow BETWEEN ? AND ? ORDER BY ABS(dg_pow-?) LIMIT 30").bind(me.id,Math.floor(mp*.6),Math.ceil(mp*1.6),mp).all()).results;
    opp=opp.sort(()=>Math.random()-.5).slice(0,3).map(u=>{const D=dgaDragon(u.state)||{};return {uid:u.id,name:u.name||"Игрок",pow:u.pow,r:dgaR(u,wk),b:D.b|0,lv:D.lv|0,skin:D.skin||null,evo:D.evo||null,dn:D.name||"",el:dgEl(D)}});
    while(opp.length<3){const sd=1+Math.floor(Math.random()*2e9),W=dgaWild(sd,mp,myD.lv);delete W.D;W.el=W.evo||null;opp.push(W)}
    const top=(await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,dgr,dgr_w,dgr_l,json_extract(state,'$.dg.b') AS b,json_extract(state,'$.dg.lv') AS lv,json_extract(state,'$.dg.skin') AS sk,json_extract(state,'$.dg.evo') AS ev FROM users WHERE dgr_wk=? ORDER BY dgr DESC LIMIT 20").bind(wk).all()).results.map(r=>({uid:r.id,name:r.name,r:r.dgr,w:r.dgr_w,l:r.dgr_l,look:[r.b|0,r.lv|0,r.sk,r.ev]}));
    const place=meU.dgr_wk===wk?1+(((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE dgr_wk=? AND dgr>?").bind(wk,myR).first())||{}).n||0):0;
    const hist=(await env.DB.prepare("SELECT f.a,f.b,f.win,f.ra,f.rb,f.t,COALESCE(ua.nick,ua.name) AS na,COALESCE(ub.nick,ub.name) AS nb FROM dg_fights f LEFT JOIN users ua ON ua.id=f.a LEFT JOIN users ub ON ub.id=f.b WHERE f.a=? OR f.b=? ORDER BY f.id DESC LIMIT 10").bind(me.id,me.id).all()).results
      .map(f=>({att:f.a===me.id?1:0,who:f.a===me.id?f.nb:f.na,win:f.a===me.id?f.win:1-f.win,d:f.a===me.id?f.ra:f.rb,t:f.t}));
    let left=0;try{left=(await doAction(env,me,"dga_apply",{},{dga:{check:1}})).res.left}catch(e){left=0}
    const end=Date.parse(wk+"T00:00:00Z")-TZ+7*864e5;
    return {r:myR,w:meU.dgr_wk===wk?meU.dgr_w:0,l:meU.dgr_wk===wk?meU.dgr_l:0,place,opp,top,hist,left,day:DGA.day,prize:DGA.prize,wkLeft:Math.max(0,end-now),el:dgEl(myD),pow:dgPower(myD)}}
  if(a==="dga_fight"){const oid=Math.floor(+p.uid||0);if(!oid||oid===me.id)fail("Выбери соперника");
    if(oid<0){const W=dgaWild(-oid,dgPower(myD),myD.lv),oD=Object.assign({},W.D,{__pow:W.pow});await doAction(env,me,"dga_apply",{},{dga:{check:1}});
      const F=dgaSim(myD,oD,String(p.tac||"")),exp=1/(1+Math.pow(10,0)),dA=Math.round(DGA.k*.5*((F.win?1:0)-exp));const R=(await doAction(env,me,"dga_apply",{},{dga:{win:F.win,sealWild:-oid}})).res;
      await env.DB.prepare("UPDATE users SET dgr=?,dgr_wk=?,dgr_w=CASE WHEN dgr_wk=? THEN dgr_w ELSE 0 END+?,dgr_l=CASE WHEN dgr_wk=? THEN dgr_l ELSE 0 END+? WHERE id=?").bind(Math.max(0,myR+dA),wk,wk,F.win,wk,1-F.win,me.id).run();
      return {...F,dA,r:Math.max(0,myR+dA),sh:R.sh,xp:R.xp,left:R.left,opp:{uid:oid,name:W.name,b:W.b,lv:W.lv,skin:null,evo:W.evo,dn:""},pa:dgPower(myD),pb:W.pow}}
    const o=await env.DB.prepare("SELECT id,state,dgr,dgr_wk,COALESCE(nick,name) AS name FROM users WHERE id=? AND dg_pow>0").bind(oid).first();if(!o)fail("У этого игрока нет дракона");
    const oD=dgaDragon(o.state);if(!oD)fail("У этого игрока нет дракона");
    await doAction(env,me,"dga_apply",{},{dga:{check:1}});   // проверка лимита до боя
    const F=dgaSim(myD,oD,String(p.tac||"")),rB=dgaR(o,wk),exp=1/(1+Math.pow(10,(rB-myR)/400)),dA=Math.round(DGA.k*((F.win?1:0)-exp)),dB=-dA;
    const R=(await doAction(env,me,"dga_apply",{},{dga:{win:F.win}})).res;
    await env.DB.batch([
      env.DB.prepare("UPDATE users SET dgr=?,dgr_wk=?,dgr_w=CASE WHEN dgr_wk=? THEN dgr_w ELSE 0 END+?,dgr_l=CASE WHEN dgr_wk=? THEN dgr_l ELSE 0 END+? WHERE id=?").bind(Math.max(0,myR+dA),wk,wk,F.win,wk,1-F.win,me.id),
      env.DB.prepare("UPDATE users SET dgr=?,dgr_wk=?,dgr_w=CASE WHEN dgr_wk=? THEN dgr_w ELSE 0 END+?,dgr_l=CASE WHEN dgr_wk=? THEN dgr_l ELSE 0 END+? WHERE id=?").bind(Math.max(0,rB+dB),wk,wk,1-F.win,wk,F.win,oid),
      env.DB.prepare("INSERT INTO dg_fights(a,b,win,ra,rb,t,log) VALUES(?,?,?,?,?,?,?)").bind(me.id,oid,F.win,dA,dB,now,JSON.stringify(F.rounds)),...(F.win?[...sealMarks(env,me.id,now,"dg",{opp:oid}),...gateWinSql(env,me.id,now,"dg",oid)]:[])]);
    return {...F,dA,r:Math.max(0,myR+dA),sh:R.sh,xp:R.xp,left:R.left,opp:{uid:oid,name:o.name||"Игрок",b:oD.b|0,lv:oD.lv|0,skin:oD.skin||null,evo:oD.evo||null,dn:oD.name||""},pa:dgPower(myD),pb:dgPower(oD)}}
  fail("Неизвестное действие")}
/* недельные призы арены: в понедельник топ-3 прошлой недели получают звёзды на игровой баланс */
async function dgaWeekTick(env){const now=Date.now(),wk=mskWeek(now),prev=mskWeek(now-7*864e5);if(await cached("dgaw"+prev,300e3,()=>kvGet(env,"dga_prize:"+prev)))return;
  const T=(await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,dgr FROM users WHERE dgr_wk=? ORDER BY dgr DESC LIMIT 3").bind(prev).all()).results;
  await kvSet(env,"dga_prize:"+prev,{t:now,top:T});delete topCache["dgaw"+prev];
  for(let i=0;i<T.length;i++){const amt=DGA.prize[i];await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(amt,T[i].id).run();
    await notify(env,T[i].id,MEDAL[i]+" Твой дракон занял "+(i+1)+" место на арене за неделю (рейтинг "+T[i].dgr+")!\n\n⭐ "+amt+" звёзд уже на игровом балансе. Новая неделя — новая битва за трон 🐉","🐉 На арену",PAGE+"?dragon=1")}
  if(T.length)await chanSend(env,{chan:CHANNEL},{text:"🐉 ИТОГИ НЕДЕЛИ НА АРЕНЕ ДРАКОНОВ\n\n"+T.map((r,i)=>MEDAL[i]+" "+r.name+" — рейтинг "+r.dgr+" → "+DGA.prize[i]+" ⭐").join("\n")+"\n\nНовая неделя уже началась — рейтинг у всех снова "+DGA.start+"!\n\n👉 @VoinyEpohBot"})}
/* ---------- админ: начислить звёзды на игровой баланс ---------- */
async function starApi(env,me,a,p){if(!isAdmin(env,me.id))fail("Нет доступа");const now=Date.now();
  if(a==="st_find"){const q=String(p.q||"").trim().replace(/^@/,"").slice(0,40);if(!q)return {users:[]};
    const n=/^\d{3,}$/.test(q)?+q:-1,lo=q.toLowerCase(),cap=lo.charAt(0).toUpperCase()+lo.slice(1),P=[q,lo,cap,q.toUpperCase()].map(x=>"%"+x+"%");
    const users=(await env.DB.prepare("SELECT id,name,nick,star_bal,vip_until,seen FROM users WHERE id=? OR COALESCE(nick_key,'') LIKE ? OR COALESCE(nick,'') LIKE ? OR COALESCE(nick,'') LIKE ? OR COALESCE(name,'') LIKE ? OR COALESCE(name,'') LIKE ? OR COALESCE(name,'') LIKE ? OR COALESCE(name,'') LIKE ? ORDER BY (id=?) DESC,seen DESC LIMIT 12").bind(n,P[1],P[0],P[2],P[0],P[1],P[2],P[3],n).all()).results;
    return {users:users.map(u=>({uid:u.id,name:u.nick||u.name||"Игрок",tg:u.name||"",bal:u.star_bal||0,vip:(u.vip_until||0)>now?1:0,seen:u.seen||0}))}}
  if(a==="st_give"){const uid=Math.floor(+p.uid||0),amt=Math.round(+p.amt||0),note=String(p.note||"").trim().slice(0,200);
    if(!amt||Math.abs(amt)>100000)fail("Сумма от 1 до 100 000 ⭐");const P=await dmPeer(env,uid);
    if(amt<0){const r=await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=? AND star_bal>=?").bind(amt,uid,-amt).run();if(r.meta.changes!==1)fail("У игрока меньше звёзд на балансе")}
    else await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(amt,uid).run();
    await env.DB.prepare("INSERT INTO star_grants(uid,amt,note,t,by) VALUES(?,?,?,?,?)").bind(uid,amt,note,now,me.id).run();
    const bal=((await env.DB.prepare("SELECT star_bal FROM users WHERE id=?").bind(uid).first())||{}).star_bal||0;
    if(amt>0){const txt="⭐ Тебе начислено "+amt+" звёзд на игровой баланс!"+(note?"\n\n"+note:"")+"\n\nТеперь у тебя "+bal+" ⭐. Трать их в Сокровищнице: сундуки, VIP, место для карточек и многое другое.";
      await notify(env,uid,txt,"🏪 В Сокровищницу",PAGE+"?shop=1");
      await env.DB.prepare("INSERT INTO dm(a,b,text,t,adm) VALUES(?,?,?,?,1)").bind(me.id,uid,txt,now).run()}
    return {uid,name:P.name,amt,bal}}
  if(a==="st_log"){const L=(await env.DB.prepare("SELECT g.uid,g.amt,g.note,g.t,COALESCE(u.nick,u.name) AS name FROM star_grants g LEFT JOIN users u ON u.id=g.uid ORDER BY g.id DESC LIMIT 30").all()).results;
    const tot=await env.DB.prepare("SELECT COALESCE(SUM(amt),0) AS s,COUNT(*) AS n FROM star_grants").first();return {log:L,sum:tot.s,n:tot.n}}
  fail("Неизвестное действие")}
/* обнулить аккаунт (и забанить): карточки, монеты, звёзды, прокрутки, VIP, приглашённые */
async function wipeUser(env,id,ban){const st=freshState();delete st.cash;
  await env.DB.batch([env.DB.prepare("DELETE FROM cards WHERE owner=?").bind(id),env.DB.prepare("UPDATE users SET cash=0,star_bal=0,gift_spins=0,refs=0,vip_until=0,vip_t=0,state=?,ver=ver+1,banned=? WHERE id=?").bind(JSON.stringify(st),ban?1:0,id),env.DB.prepare("UPDATE users SET ref=NULL WHERE ref=? AND seen=0").bind(id)])}
/* 13.11: накрутчик 100 фейков (Самурай_Ночи4) — обнулить и забанить, один раз */
async function banOnce(env){if(await kvGet(env,"wipeban:9174860047"))return;await kvSet(env,"wipeban:9174860047",1);await wipeUser(env,9174860047,true);for(const a of ADMINS)await notify(env,a,"⛔ Самурай_Ночи4 (id 9174860047) обнулён и забанен за накрутку 100 приглашений","⚔️ Открыть")}
async function adApi(env,me,a,p,origin){if(!isAdmin(env,me.id))fail("Нет доступа");const now=Date.now(),t0=dayNum(now)*864e5-TZ;
  if(a==="ad_create"){const name=String(p.name||"").trim().slice(0,40);if(!name)fail("Напиши название рекламы");
    let base=adCode(p.code)||adCode(name.replace(/[а-яё]/gi,ch=>({а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ё:"e",ж:"zh",з:"z",и:"i",й:"y",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"h",ц:"c",ч:"ch",ш:"sh",щ:"sh",ъ:"",ы:"y",ь:"",э:"e",ю:"yu",я:"ya"}[ch.toLowerCase()]||"")).replace(/\s+/g,"_"))||"ad";
    let code=base;for(let i=2;await env.DB.prepare("SELECT 1 FROM ad_links WHERE code=?").bind(code).first();i++)code=(base.slice(0,28)+"_"+i);
    await env.DB.prepare("INSERT INTO ad_links(code,name,created) VALUES(?,?,?)").bind(code,name,now).run();return {code}}
  if(a==="ad_who"){const r=await tgApi(env,"getChat",{chat_id:+p.uid});if(!r.ok)fail("Telegram не отдал профиль: "+(r.description||"ошибка"));const c=r.result||{};return {username:c.username||null,name:[c.first_name,c.last_name].filter(Boolean).join(" "),bio:c.bio||""}}
  if(a==="ad_wipe"){const id=+p.uid;if(!id||isAdmin(env,id))fail("Нельзя");await wipeUser(env,id,!!p.ban);return {ok:1}}
  if(a==="ad_wipe_old"){const id=+p.uid;if(!id||isAdmin(env,id))fail("Нельзя");const st=freshState();delete st.cash;st.banned=1;
    await env.DB.batch([env.DB.prepare("DELETE FROM cards WHERE owner=?").bind(id),env.DB.prepare("UPDATE users SET cash=0,star_bal=0,gift_spins=0,refs=0,vip_until=0,vip_t=0,state=?,ver=ver+1 WHERE id=?").bind(JSON.stringify(st),id),env.DB.prepare("UPDATE users SET ref=NULL WHERE ref=? AND seen=0").bind(id)]);
    return {ok:1}}
  if(a==="ad_refs"){const d0=(dayNum(Date.now()))*864e5-TZ,q=async(t)=>(await env.DB.prepare("SELECT r.ref AS uid,COALESCE(NULLIF(i.nick,''),i.name) AS name,COUNT(*) AS n,SUM(r.seen>0) AS op,SUM(COALESCE(json_extract(r.state,'$.nOp'),0)>=5) AS pl FROM users r LEFT JOIN users i ON i.id=r.ref WHERE r.ref IS NOT NULL AND r.created>=? GROUP BY r.ref ORDER BY n DESC LIMIT 15").bind(t).all()).results;
    return {today:await q(d0),day:await q(Date.now()-864e5)}}
  if(a==="ad_hide"){await env.DB.prepare("UPDATE ad_links SET hidden=? WHERE code=?").bind(p.hidden?1:0,adCode(p.code)).run();return {}}
  const one=async(q,...x)=>(await env.DB.prepare(q).bind(...x).first())||{};
  const links=(await env.DB.prepare("SELECT * FROM ad_links ORDER BY created DESC LIMIT 60").all()).results,out=[];
  for(const L of links){const c=L.code;
    const cl=await one("SELECT COUNT(*) AS n,COUNT(DISTINCT ip) AS u,SUM(t>=?) AS d FROM ad_clicks WHERE code=?",t0,c);
    const s0=await one("SELECT COUNT(*) AS n,SUM(new) AS nw,SUM(t>=?) AS d,SUM(t>=? AND new=1) AS dn FROM ad_starts WHERE code=?",t0,t0,c);
    const pl=await one("SELECT COUNT(*) AS op,SUM(COALESCE(json_extract(u.state,'$.nOp'),0)>=5) AS sp5,SUM(COALESCE(json_extract(u.state,'$.nOp'),0)>=30) AS sp30,SUM((SELECT COUNT(*) FROM user_days d WHERE d.uid=u.id)>=2) AS back,SUM(u.seen>=?) AS today,SUM(u.ref IS NOT NULL) AS byref FROM ad_starts a JOIN users u ON u.id=a.uid WHERE a.code=? AND a.new=1",t0,c);
    const st=await one("SELECT COALESCE(SUM(p.stars),0) AS s,COUNT(DISTINCT p.uid) AS u FROM payments p JOIN ad_starts a ON a.uid=p.uid AND a.code=? AND a.new=1 WHERE p.status IN ('paid','done') AND COALESCE(p.charge,'')<>'bal'",c);
    const days=[];for(let i=6;i>=0;i--){const a1=t0-i*864e5,b1=a1+864e5;days.push({d:mskDay(a1+864e5/2),c:(await one("SELECT COUNT(*) AS n FROM ad_clicks WHERE code=? AND t>=? AND t<?",c,a1,b1)).n||0,s:(await one("SELECT COUNT(*) AS n FROM ad_starts WHERE code=? AND t>=? AND t<?",c,a1,b1)).n||0})}
    out.push({code:c,name:L.name,created:L.created,hidden:L.hidden,link:origin+"/go/"+c,direct:"https://t.me/"+(env.BOT_USERNAME||"VoinyEpohBot")+"?start=a_"+c,
      clicks:cl.n||0,uniq:cl.u||0,clicksToday:cl.d||0,starts:s0.n||0,startsNew:s0.nw||0,startsToday:s0.d||0,newToday:s0.dn||0,opened:pl.op||0,sp5:pl.sp5||0,sp30:pl.sp30||0,back:pl.back||0,seenToday:pl.today||0,stars:st.s||0,payers:st.u||0,days})}
  return {links:out}}
/* новый игрок. Приглашение (r_<id друга>) засчитывается только новому игроку и не самому себе */
/* ---------- статистика для администратора. Дни считаются по минскому времени (UTC+3) ---------- */
const TZ=3*3600e3,dayOf=t=>new Date(t+TZ).toISOString().slice(0,10),dayNum=t=>Math.floor((t+TZ)/864e5);
const bump=(env,k,day)=>env.DB.prepare("INSERT INTO stats(day,k,n) VALUES(?,?,1) ON CONFLICT(day,k) DO UPDATE SET n=n+1").bind(day||dayOf(Date.now()),k);
async function createUser(env,me){const st=freshState(),cash=st.cash,now=Date.now();delete st.cash;
  const promo=REF20.start<=now&&now<REF20.end&&/^r20_(\d+)$/.exec(me.start||"");
  const m=promo||/^r_(\d+)$/.exec(me.start||""),inviter=m&&+m[1]!==me.id?+m[1]:null;
  // во время челленджа: пригласившему ×2 прокрутки, новичку — гарантированная эпическая
  let x2=false;if(inviter)try{const C=await chalCfg(env);x2=!!C&&now>=C.start&&now<C.end}catch(e){}
  if(x2)st.guar=(st.guar||0)+1;
  const src=inviter&&(promo?REF20.id:refCampaignAt(now)===REF30?REF30.id:null)||srcCode(me.start);
  const ins=await env.DB.prepare("INSERT OR IGNORE INTO users(id,name,cash,state,ver,created,updated,ref,src) VALUES(?,?,?,?,0,?,?,?,?)").bind(me.id,me.name,cash,JSON.stringify(st),now,now,inviter,src).run();
  /* «Старт» в боте без входа в игру — награду пригласившему отложить до первого входа (защита от накрутки) */
  if(inviter&&ins.meta.changes===1&&me.bot){await kvSet(env,"refpend:"+me.id,{inv:inviter,x2:x2?1:0});}
  else if(inviter&&ins.meta.changes===1)await refReward(env,inviter,x2);
  if(ins.meta.changes===1)try{await env.DB.batch([bump(env,"new"),...(inviter?[bump(env,"new_ref")]:[])])}catch(e){}
  return ins.meta.changes===1}
async function refReward(env,inviter,x2){{await env.DB.prepare("UPDATE users SET refs=refs+1,gift_spins=gift_spins+? WHERE id=?").bind(x2?20:10,inviter).run();
    await promoCheck(env,inviter);
    // 15 друзей: первые трое получают по карточке «Основатель» из казны
    const iv=await env.DB.prepare("SELECT refs,founder FROM users WHERE id=?").bind(inviter).first();
    if(iv&&iv.refs>=FOUNDER_REFS&&!iv.founder){const c=await env.DB.prepare("SELECT id FROM cards WHERE owner=-1 AND f=5 ORDER BY id LIMIT 1").first();
      if(c){const t=await env.DB.prepare("UPDATE cards SET owner=? WHERE id=? AND owner=-1").bind(inviter,c.id).run();
        if(t.meta.changes===1)await env.DB.prepare("UPDATE users SET founder=? WHERE id=? AND founder=0").bind(c.id,inviter).run()}}}}
/* сколько карточек влезает в коллекцию игрока (база + купленное место + VIP) */
async function capUid(env,id){const u=await env.DB.prepare("SELECT state,vip_until,vip_t FROM users WHERE id=?").bind(id).first();if(!u)return CAP;
  let st={};try{st=JSON.parse(u.state||"{}")}catch(e){}st.vipUntil=u.vip_until||0;st.vipT=u.vip_t||0;return capOf(st)}
async function loadUser(env,me){
  let u=await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(me.id).first();
  if(!u){await createUser(env,me);u=await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(me.id).first()}
  if(u&&u.banned)fail("⛔ Аккаунт заблокирован за накрутку приглашений");
  /* рефка не теряется: друг сначала нажал «Старт» в боте без ссылки, а потом открыл игру по ссылке друга — привязываем, пока он ещё не играл */
  else if(u&&!u.ref){const m=/^r_(\d+)$/.exec(me.start||""),inv=m?+m[1]:0;
    if(inv&&inv!==me.id){let n=0;try{n=JSON.parse(u.state||"{}").nOp||0}catch(e){}
      if(n<3&&(!u.seen||Date.now()-u.created<30*60e3)&&await env.DB.prepare("SELECT 1 FROM users WHERE id=?").bind(inv).first()){
        const r=await env.DB.prepare("UPDATE users SET ref=? WHERE id=? AND ref IS NULL").bind(inv,me.id).run();
        if(r.meta.changes===1){u.ref=inv;let x2=false;try{const C=await chalCfg(env),now=Date.now();x2=!!C&&now>=C.start&&now<C.end}catch(e){}try{await refReward(env,inv,x2);await bump(env,"new_ref_late").run()}catch(e){console.error("lateref",e&&e.message)}}}}}
  else if(u.ref&&!u.seen)try{const pd=await kvGet(env,"refpend:"+me.id);if(pd&&pd.inv){await kvSet(env,"refpend:"+me.id,{done:1});await refReward(env,pd.inv,!!pd.x2)}}catch(e){console.error("refpend",e&&e.message)}
  const cards=(await env.DB.prepare("SELECT * FROM cards WHERE owner=?").bind(me.id).all()).results.map(rowToCard);
  return {u,cards};
}
/* Тираж считается по картам, которые сейчас в игре. Проданные системе карточки удаляются,
   поэтому их номер и место в тираже (например, золотая 3/10) снова могут выпасть. */
async function makeCtx(env,test){
  const cnt={},max={},gaps={},taken=new Set();let seq=0;
  // только ограниченные отделки (f>0): индекс cards_fhn читает лишь их, а не все карточки игры
  const cerr=new Set();
  for(const r of (await env.DB.prepare("SELECT h,f,part,COUNT(*) AS n,MAX(no) AS m FROM cards WHERE f>0 AND NOT(h BETWEEN ? AND ?) GROUP BY f,h,part").bind(GOLD_COMP_FIRST,GOLD_COMP_FIRST+GOLD_COMP.length-1).all()).results){
    if(isComp(r.h)&&r.f===4){cerr.add(r.h+"-"+(r.part||0));continue}   // «ошибки» составных воинов: по одной на часть
    const k=r.h+"-"+r.f;cnt[k]=(cnt[k]||0)+r.n;max[k]=Math.max(max[k]||0,r.m);
    if(r.f>0&&r.m>=FIN[r.f].run&&r.n<FIN[r.f].run){   // тираж был выпущен целиком, но часть вернулась: ищем свободные места
      const used=new Set((await env.DB.prepare("SELECT no FROM cards WHERE h=? AND f=?").bind(r.h,r.f).all()).results.map(x=>x.no));
      gaps[k]=[];for(let i=1;i<=FIN[r.f].run;i++)if(!used.has(i))gaps[k].push(i)}}
  const nice=new Set((await env.DB.prepare("SELECT sn FROM cards WHERE nice>=1").all()).results.map(r=>r.sn));
  const zeusNumbers=[...ZEUS_DAY.snBuy,...ZEUS_DAY.snSpin,...HADES_DAY.snBuy,...HADES_DAY.snSpin];
  for(const {sn} of (await env.DB.prepare("SELECT sn FROM cards WHERE sn IN ("+zeusNumbers.map(()=>"?").join(",")+")").bind(...zeusNumbers).all()).results)nice.add(sn);
  // места тиража составных воинов (1..300): их занимают правые половинки и собранные карточки
  const usedS={}, slotNext={};
  for(const h of COMP)usedS[h]=new Set();
  for(const r of (await env.DB.prepare(
    "SELECT h,f,no FROM cards WHERE f=0 AND h>=? AND no BETWEEN 1 AND ? UNION ALL " +
    "SELECT h,f,no FROM cards WHERE f=? AND h BETWEEN ? AND ? AND no BETWEEN 1 AND ?"
  ).bind(NBASE,HALF_RUN,GOLD_COMP_F,GOLD_COMP_FIRST,GOLD_COMP_FIRST+GOLD_COMP.length-1,HALF_RUN).all()).results){
    if(usedS[r.h]&&r.f===compFinish(r.h)&&r.no<=compRun(r.h))usedS[r.h].add(r.no);
  }
  return {now:Date.now(),test,events:[],
    compLeft:h=>compRun(h)-usedS[h].size,
    compSlot:h=>{
      let n=slotNext[h]||1;
      while(n<=compRun(h)&&usedS[h].has(n))n++;
      if(n>compRun(h))return 0;
      usedS[h].add(n);slotNext[h]=n+1;return n
    },
    compErr:(h,part)=>cerr.has(h+"-"+part),compErrTake:(h,part)=>cerr.add(h+"-"+part),
    issuedOf:(h,f)=>FIN[f].run===Infinity?(max[h+"-"+f]||0):(cnt[h+"-"+f]||0),
    issuedFin:f=>{let n=0;const e="-"+f;for(const k in cnt)if(k.endsWith(e))n+=cnt[k];return n},
    nextNo:(h,f)=>{if(FIN[f].run===Infinity)return 1e6+Math.floor(Math.random()*2e9);   // у обычных номер в тираже не показывается: случайный, повтор отсечёт UNIQUE
      const k=h+"-"+f;cnt[k]=(cnt[k]||0)+1;if(gaps[k]&&gaps[k].length)return gaps[k].shift();return max[k]=(max[k]||0)+1},
    snFree:s=>!nice.has(s)&&!taken.has(s),takeSn:s=>taken.add(s),newId:()=>"n"+(++seq)};
}
/* администраторы игры (id в Telegram). Можно задать и переменной ADMINS="id1,id2" в настройках воркера */
const ADMINS=[6724818967];
const isAdmin=(env,id)=>ADMINS.includes(id)||String(env.ADMINS||"").split(",").map(Number).includes(id);
/* первопроходцы: первые 100 игроков, открывших игру, получают номер, +20 прокруток и рамку «Первопроходец» */
let pioneersFull=false;   // когда все 100 мест заняты, базу больше не спрашиваем
async function pioneersCount(env){if(pioneersFull)return PIONEERS;const n=((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE pioneer>0").first())||{}).n||0;if(n>=PIONEERS)pioneersFull=true;return n}
/* дракон: «живые» друзья — пришли по моей ссылке ПОСЛЕ выхода дракона и сделали хотя бы 5 прокруток. Старые приглашения не считаются */
async function dgFriends(env,uid){return ((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE ref=? AND created>=? AND COALESCE(json_extract(state,'$.nOp'),0)>=?").bind(uid,DG.since,DG.frSpins).first())||{}).n||0}
async function dgTop(env,me){const rows=(await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,dg_pow AS pow,state FROM users WHERE dg_pow>0 ORDER BY dg_pow DESC LIMIT 50").all()).results;
  const list=rows.map((r,i)=>{let D=null;try{D=JSON.parse(r.state||"{}").dg}catch(e){}return {uid:r.id,name:r.name||"Игрок",pow:r.pow,lv:D?D.lv:1,b:D?D.b:0,dn:D?D.name||"":"",skin:D&&D.skin||null,evo:D&&D.evo||null,me:r.id===me.id?1:0,eq:D?dgEq(D).map(it=>({s:it.s,r:it.r,t:it.t})):[]}});
  const mine=await env.DB.prepare("SELECT dg_pow AS pow FROM users WHERE id=?").bind(me.id).first();let place=0;
  if(mine&&mine.pow>0)place=1+(((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE dg_pow>?").bind(mine.pow).first())||{}).n||0);
  const total=((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE dg_pow>0").first())||{}).n||0;return {list,place,total}}
async function dgViewOf(env,uid){const u=await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,state FROM users WHERE id=?").bind(uid).first();if(!u)fail("Игрок не найден");
  let D=null;try{D=JSON.parse(u.state||"{}").dg}catch(e){}if(!D)fail("У этого игрока ещё нет дракона");return {uid:u.id,name:u.name||"Игрок",dg:dgView(D,Date.now())}}
async function stateFor(env,me){
  let {u,cards}=await loadUser(env,me),pioneerNew=false;
  if(!u.pioneer&&await pioneersCount(env)<PIONEERS){
    try{const r=await env.DB.prepare("UPDATE users SET pioneer=(SELECT COALESCE(MAX(pioneer),0)+1 FROM users),gift_spins=gift_spins+? WHERE id=? AND pioneer=0 AND (SELECT COUNT(*) FROM users WHERE pioneer>0)<?").bind(PIONEER_SPINS,me.id,PIONEERS).run();
      if(r.meta.changes===1){pioneerNew=true;u=await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(me.id).first()}}catch(e){}   // одновременно с кем-то: получит номер при следующем запросе
  }
  const prints=await cached("prints",30e3,async()=>{const o={};for(const r of (await env.DB.prepare("SELECT h,f,COUNT(*) AS m FROM cards WHERE (f>0 OR h>=26) AND owner<>-1 GROUP BY f,h").all()).results)o[r.h+"-"+r.f]=r.m;return o});
  const news=(await env.DB.prepare("SELECT h,buyer_name AS buyer,price,got FROM sales WHERE seller=? AND seen=0").bind(me.id).all()).results;
  if(news.length)await env.DB.prepare("UPDATE sales SET seen=1 WHERE seller=? AND seen=0").bind(me.id).run();
  const S=Object.assign(JSON.parse(u.state||"{}"),{hunt:await huntNow(env).catch(()=>null),cash:u.cash,cards,prints,news,hype:await hypeList(env),uid:me.id,name:u.nick||u.name,nick:u.nick||null,test:env.TEST==="1",refs:u.refs||0,admin:isAdmin(env,me.id),stake:u.stake?1:0,champion:await cached("champ",30e3,async()=>{const c=await kvGet(env,"champion");return c&&c.until>Date.now()?c:null}),vipUntil:u.vip_until||0,pm:(u.pm||me.pm)?1:0,pioneer:u.pioneer||0,pioneerNew,founder:u.founder||0,founderNew:!!(u.founder&&!u.founder_seen),foundersLeft:await cached("founders",10e3,async()=>((await env.DB.prepare("SELECT COUNT(*) AS n FROM cards WHERE owner=-1 AND f=5").first())||{}).n||0),pioneersLeft:Math.max(0,PIONEERS-await pioneersCount(env))});
  if(!S.dg)S.dgFr=await cached("dgfr:"+me.id,15e3,()=>dgFriends(env,me.id));
  try{S.rd=await rdState(env,me)}catch(e){}
  try{const P=await cached("poll",15e3,async()=>await env.DB.prepare("SELECT id,q FROM polls WHERE closed=0 ORDER BY id DESC LIMIT 1").first());if(P){const v=await env.DB.prepare("SELECT 1 FROM poll_votes WHERE poll=? AND uid=?").bind(P.id,me.id).first();S.poll={id:P.id,q:P.q,v:v?1:0}}}catch(e){}
  try{const now=Date.now();if((u.created||0)>=N2.start&&now<N2.until){const got=!!(await kvGet(env,"n2:"+me.id));S.n2={need:N2.need,have:got?N2.need:await n2Count(env,me.id),end:N2.until,got:got?1:0,vipD:N2.vipD,stars:N2.stars}}}catch(e){}
  try{S.diaU=await cached("diaU",60e3,async()=>{let L=(await kvGet(env,"dia_ids"))||[];const n=(await env.DB.prepare("SELECT id FROM users WHERE nick IN ("+DIA_NICKS.map(()=>"?").join(",")+")").bind(...DIA_NICKS).all()).results.map(r=>r.id);
    if(!L.length&&n.length){L=n.slice(0,1);await kvSet(env,"dia_ids",L)}const T=(await kvGet(env,"dia_tmp"))||{},nw=Date.now();for(const k in T)if(T[k]>nw)L.push(+k);return [...new Set(L)]})}catch(e){}
  try{S.goldProfiles=await cached("ref-gold-profiles",15000,async()=>{
    const rows=(await env.DB.prepare("SELECT k,v FROM kv WHERE k LIKE 'ref-gold:%' AND CAST(v AS INTEGER)>?").bind(Date.now()).all()).results;
    return Object.fromEntries(rows.map(row=>[row.k.slice("ref-gold:".length),Number(row.v)]));
  })}catch(e){}
  try{const T=(await kvGet(env,"dia_tmp"))||{};if(T[me.id]>Date.now())S.diaT=T[me.id]}catch(e){}
  S.shN=S.shelfX?15:SHELF_N;   // id запоминается навсегда — смена ника не отнимет алмаз
  try{await xhLoad(env);S.xh=dcPublicHeroes();const L=[];for(const X of DCS)if(Date.now()<X.until+36e5)L.push({...X,left:await dcLeft(env,0,X.h),ch:(dayEdition(X.h)===ZEUS_DAY||repeatDaySpin(dayEdition(X.h)))?undefined:dcChance(X)});if(L.length){S.dcs=L;S.dc=L[0]}}catch(e){}
  try{const L=await vtState(env,me);S.vts=L;S.vt=L.find(x=>!x.ch)||L[0]||null}catch(e){}
  try{S.ft=await ftState(env,me)}catch(e){}
  try{const R=await rsCount(env,me.id);S.rs={sp:R.sp,act:R.act,pend:R.pend}}catch(e){}
  try{const now=Date.now();if(!VC.off&&now>=VC.start&&now<VC.end){const r=await env.DB.prepare("SELECT uid FROM vc_part WHERE uid=?").bind(me.id).first();S.vc={end:VC.end,j:r?1:0}}}catch(e){}
  try{const C3=await ref3Cur(env);S.ref3=C3&&Date.now()<C3.end?{end:C3.end,need:C3.need||3,open:C3.gold?REF3.open:CHAL_OPEN,gold:!!C3.gold,n:await ref3Count(env,C3,me.id),got:(await env.DB.prepare("SELECT 1 FROM ref3_got WHERE camp=? AND uid=?").bind(C3.id,me.id).first())?1:0}:null}catch(e){}
  try{const K=await kingCur(env);S.wking=K?{uid:K.uid,name:K.name}:null;S.kingHH=await kingDec(env)}catch(e){}
  S.spins=(S.spins??0)+(u.gift_spins||0);S.created=u.created||0;S.starBal=u.star_bal||0;try{S.dmUn=((await env.DB.prepare("SELECT COUNT(*) AS n FROM dm WHERE b=? AND rd=0").bind(me.id).first())||{}).n||0}catch(e){S.dmUn=0}try{S.trIn=((await env.DB.prepare("SELECT COUNT(*) AS n FROM trades WHERE b=? AND kind='swap' AND status='new' AND t>?").bind(me.id,Date.now()-TR.ttl).first())||{}).n||0}catch(e){S.trIn=0}S.vipUntil=u.vip_until||0;S.vipT=u.vip_t||0;S.pmBonus=u.pm_bonus||0;S.cb={c:u.cb_claim?1:0,at:(dayNum(u.created||Date.now())+1)*864e5-TZ};S.golemUntil=u.golem_until||0;S.gv=u.gv||0;S.termsV=u.terms_v||0;
  S.gifts=(await env.DB.prepare("SELECT id,k,no,shelf,how,from_uid FROM gifts WHERE owner=? ORDER BY id DESC LIMIT 300").bind(me.id).all()).results;
  Object.assign(S,await nickFx(env));S.shopOn=1;S.gameGiftOn=0;try{S.sday=await sdayNow(env)}catch(e){S.sday=null}   // переливающиеся ники и «Король Эпох» месяца
  if(u.founder&&!u.founder_seen){await env.DB.prepare("UPDATE users SET founder_seen=1 WHERE id=?").bind(me.id).run();delete topCache.founders}
  // кто нападал на мои карточки за 3 дня: для уведомлений и реванша
  S.fights=(await env.DB.prepare("SELECT id,att_name,att_card,att_h,def_h,w,l,t,seen,stake,took FROM fights WHERE def=? AND t>? ORDER BY id DESC LIMIT 6").bind(me.id,Date.now()-3*864e5).all()).results;
  if(S.fights.some(f=>!f.seen))await env.DB.prepare("UPDATE fights SET seen=1 WHERE def=? AND seen=0").bind(me.id).run();
  S.chatLast=await cached("chatlast",5e3,async()=>((await env.DB.prepare("SELECT MAX(id) AS m FROM chat").first())||{}).m||0);
  S.chatTop=await cached("chattop",5e3,async()=>{const r=await env.DB.prepare("SELECT id,name,text,t FROM chat ORDER BY id DESC LIMIT 1").first();return r?{id:r.id,name:r.name,text:String(r.text||"").slice(0,90),t:r.t}:null});
  S.chatOn=await cached("chaton",30e3,async()=>((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE seen>?").bind(Date.now()-5*60e3).first())||{}).n||0);
  const P=await promo(env);if(P&&Date.now()<=P.end&&Date.now()>=P.start)S.promo={end:P.end,need:P.need,have:await promoCount(env,me.id,P)};
  touch(S,Date.now());
  // бот может писать игроку: Telegram сообщает это в данных входа
  if(me.pm&&!u.pm)try{await env.DB.prepare("UPDATE users SET pm=1 WHERE id=?").bind(me.id).run()}catch(e){}
  // когда игрок заходил: активные за день, возврат на второй день
  const now=Date.now();
  if(dayNum(u.seen||0)!==dayNum(now)||now-(u.seen||0)>5*60e3){const nd=dayNum(u.seen||0)!==dayNum(now),cd=dayNum(u.created||now),td=dayNum(now);
    const q=[env.DB.prepare("UPDATE users SET seen=?,back=MAX(back,?),d1=MAX(d1,?),wb=0 WHERE id=?").bind(now,td>cd?1:0,td===cd+1?1:0,me.id)];
    if(nd)q.push(bump(env,"dau"),env.DB.prepare("INSERT OR IGNORE INTO user_days(uid,d) VALUES(?,?)").bind(me.id,td));try{await env.DB.batch(q)}catch(e){}}
  // числа для мирового топа: обновляем, только если изменились
  const worth=Math.round(cards.reduce((a,c)=>a+c.v,0)*100)/100,album=new Set(cards.filter(c=>inAlbum(c.h)).map(c=>c.h)).size,wins=S.totalWins||0;
  const emp=empPower(S,cards);S.emp=emp;
  if(Math.abs((u.worth||0)-worth)>.004||(u.album||0)!==album||(u.wins||0)!==wins||(u.emp||0)!==emp){
    await env.DB.prepare("UPDATE users SET worth=?,album=?,wins=?,emp=? WHERE id=?").bind(worth,album,wins,emp,me.id).run();
    const r0=empRank(u.emp||0),r1=empRank(emp);if(r1>r0&&r1>=3&&(u.emp||0)>0)try{await hypeAdd(env,me.id,EMP.R[r1].ic+" поднял Империю до ранга «"+EMP.R[r1].n+"»!",r1>=4)}catch(e){}}
  S.quiz=null;
  S.community={required:!(S.subGot2&&S.chatGot),channel:!!S.subGot2,chat:!!S.chatGot};
  S.recruit=await recruitSummary(env,me.id);
  try{S.tower=towerView(S,Date.now())}catch(e){S.tower=null}
  return S;
}
/* ---------- 🏰 Башня: недельный топ и фиксация топ-6 ---------- */
async function towerTopRows(env,wk,limit){
  const rows=(await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,json_extract(state,'$.tower.wBest') AS best,json_extract(state,'$.tower.wSig') AS sig,json_extract(state,'$.tower.wRuns') AS runs,json_extract(state,'$.tower.wAt') AS at,json_extract(state,'$.tower.lastSquad') AS squad FROM users WHERE json_extract(state,'$.tower.wk')=? AND json_extract(state,'$.tower.wBest')>0 ORDER BY best DESC,sig DESC,runs ASC,at ASC LIMIT ?").bind(wk,limit|0).all()).results;
  return rows.map((r,i)=>{let sq=null;try{sq=r.squad?JSON.parse(r.squad):null}catch(e){}return {place:i+1,uid:r.id,name:r.name||"Игрок",best:r.best|0,sig:r.sig|0,runs:r.runs|0,at:r.at|0,squad:sq}});
}
async function towerTop(env,me){
  const wk=mskWeek(Date.now());
  const all=await cached("tower_top:"+wk,20e3,()=>towerTopRows(env,wk,50));
  const pubTop=all.slice(0,10).map(({squad,...p})=>p);
  const row=all.find(x=>x.uid===me.id);
  const mine=row?(({squad,...p})=>p)(row):null;
  return {wk,top:pubTop,me:mine,total:all.length};
}
let towerBusy=0;
const TOWER_TOUR={gap:15*60e3,ready:10*60e3,grace:60e3};
function towerTourT0(wk){return Date.parse(wk+"T00:00:00Z")-TZ+6*864e5+21*36e5}
function towerTourPlayer(T,uid){return T&&Array.isArray(T.top)?T.top.find(x=>x.uid===uid)||null:null}
function towerTourSeed(T,uid){const p=towerTourPlayer(T,uid);return p?p.place:99}
function towerTourRnd(seed){let s=(seed>>>0)||1;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function towerTourStats(c){if(!c||!Array.isArray(c.stats))return 0;return c.stats.reduce((a,x)=>a+(+x||0),0)}
function towerTourPow(sq){return towerSquadPow(sq||[])}
function towerTourDuel(A,B,seed){
  const rnd=towerTourRnd(seed),rounds=[];let wa=0,wb=0;
  for(let i=0;i<3;i++){
    const ca=A.squad&&A.squad[i]||null,cb=B.squad&&B.squad[i]||null;
    const pa=ca?towerCardPow(ca)*(1+gemVs(ca,cb)):0,pb=cb?towerCardPow(cb)*(1+gemVs(cb,ca)):0;
    const ra=pa*(.92+.16*rnd()),rb=pb*(.92+.16*rnd());
    const w=ra>rb?"a":rb>ra?"b":"d";if(w==="a")wa++;else if(w==="b")wb++;
    rounds.push({n:i+1,a:ca?{id:ca.id,h:ca.h,f:ca.f,no:ca.no,sn:ca.sn,stats:ca.stats,stars:ca.stars,gm:ca.gm,hue:ca.hue,v:ca.v,cust:ca.cust}:null,b:cb?{id:cb.id,h:cb.h,f:cb.f,no:cb.no,sn:cb.sn,stats:cb.stats,stars:cb.stars,gm:cb.gm,hue:cb.hue,v:cb.v,cust:cb.cust}:null,pa:Math.round(ra),pb:Math.round(rb),w});
  }
  let winner;
  if(wa>wb)winner=A.uid;else if(wb>wa)winner=B.uid;else{
    const pa=towerTourPow(A.squad),pb=towerTourPow(B.squad);
    if(pa!==pb)winner=pa>pb?A.uid:B.uid;else{
      const sa=(A.squad||[]).reduce((s,c)=>s+towerTourStats(c),0),sb=(B.squad||[]).reduce((s,c)=>s+towerTourStats(c),0);
      if(sa!==sb)winner=sa>sb?A.uid:B.uid;else winner=rnd()<.5?A.uid:B.uid;
    }
  }
  return {winner,score:[wa,wb],rounds};
}
function towerTourMatch(id,a,b,start){
  return {id,a:a?a.uid:null,b:b?b.uid:null,start,deadline:start+TOWER_TOUR.grace,ready:{},done:0,winner:null,rounds:null,auto:0};
}
async function towerTourCreate(env,wk,top){
  const T={wk,phase:"fixed",top:top.slice(0,6),matches:{},champion:null,card:null,granted:0,note10:{},t:Date.now(),T0:towerTourT0(wk)};
  const P=i=>T.top[i]||null;
  if(!T.top.length){T.phase="empty";return T}
  if(T.top.length===1){T.phase="done";T.champion=T.top[0].uid;return T}
  T.matches.p1=towerTourMatch("p1",P(2),P(5),T.T0);
  T.matches.p2=towerTourMatch("p2",P(3),P(4),T.T0);
  T.matches.s1=towerTourMatch("s1",P(0),null,T.T0+TOWER_TOUR.gap);
  T.matches.s2=towerTourMatch("s2",P(1),null,T.T0+TOWER_TOUR.gap);
  T.matches.f=towerTourMatch("f",null,null,T.T0+2*TOWER_TOUR.gap);
  return T;
}
async function towerTourChampion(env,T){
  if(!T||!T.champion||T.granted)return;
  const p=towerTourPlayer(T,T.champion);
  if(!p)return;
  let c=null;
  try{
    const sn=T.wk==="2026-11-23"?"900001":T.wk==="2026-11-30"?"900002":null;
    const existing=sn
      ?await env.DB.prepare("SELECT * FROM cards WHERE owner=? AND sn=?").bind(p.uid,sn).first()
      :await env.DB.prepare("SELECT * FROM cards WHERE owner=? AND how='tower_champ' ORDER BY created DESC LIMIT 1").bind(p.uid).first();
    if(existing)c=rowToCard(existing);
    else{
      const r=await doAction(env,{id:p.uid,name:p.name},"tower_champ_grant",{wk:T.wk},{grant:true});
      c=r.res&&r.res.card||null;
    }
  }catch(e){
    console.error("tower champion card",e&&e.message);
    for(const a of ADMINS)try{await notify(env,a,"⚠️ Не удалось выдать карту чемпиону Башни "+p.name+" (id "+p.uid+"): "+(e.message||e),"🏰 Проверить")}catch(x){}
    return;
  }
  if(!c){for(const a of ADMINS)try{await notify(env,a,"⚠️ Карта чемпиону Башни не найдена/не создана: "+p.name+" (id "+p.uid+"). Проверь тираж и свободное место.","🏰 Проверить")}catch(e){}return}
  T.card=c;T.granted=1;T.t=Date.now();
  try{await notify(env,p.uid,"👑 Ты чемпион Башни недели!\n\nКарта «Ошибка печати» уже в коллекции.\n\n🏆 Титул и рамка — в профиле.","🏰 Башня",PAGE+"?tower=1")}catch(e){}
  if(T.card)try{await tgApi(env,"sendMessage",{chat_id:CHANNEL,text:"🏆 ЧЕМПИОН БАШНИ НЕДЕЛИ — "+p.name+"!\n\nПобедитель турнира топ-6 забирает карту «Ошибка печати» 1 из 1. Поздравляем!",reply_markup:{inline_keyboard:[[{text:"🏰 Башня",url:PAGE+"?tower=1"}]]}})}catch(e){}
}
async function towerTourAdvance(env,T,now){
  let changed=0;
  const M=T.matches||{};
  for(const id of ["p1","p2","s1","s2","f"]){
    const m=M[id];if(!m||m.done)continue;
    if(id==="s1"&&!(M.p2&&M.p2.done))continue;
    if(id==="s2"&&!(M.p1&&M.p1.done))continue;
    if(id==="f"&&!(M.s1&&M.s1.done&&M.s2&&M.s2.done))continue;
    if(m.a==null&&m.b==null){m.done=1;m.winner=null;changed=1;continue}
    if(m.a==null||m.b==null){m.done=1;m.winner=m.a||m.b;m.auto=4;changed=1;continue}
    if(now<m.start)continue;
    const ra=!!m.ready[m.a],rb=!!m.ready[m.b];
    if(!(ra&&rb)&&now<m.deadline)continue;
    let winner=null,rounds=null,score=null,auto=0;
    if(ra&&rb){
      const A=towerTourPlayer(T,m.a),B=towerTourPlayer(T,m.b);
      if(A&&B){const d=towerTourDuel(A,B,m.start);winner=d.winner;rounds=d.rounds;score=d.score}
      else winner=ra?m.a:m.b;
    }else if(ra&&!rb){winner=m.a;auto=1}
    else if(rb&&!ra){winner=m.b;auto=2}
    else{winner=towerTourSeed(T,m.a)<towerTourSeed(T,m.b)?m.a:m.b;auto=3}
    m.winner=winner;m.done=1;m.rounds=rounds;m.score=score;m.auto=auto;changed=1;
    if(id==="p1")M.s2.b=winner;
    if(id==="p2")M.s1.b=winner;
    if(id==="s1")M.f.a=winner;
    if(id==="s2")M.f.b=winner;
    for(const uid of [m.a,m.b])if(uid)try{
      const win=uid===winner;
      await notify(env,uid,(win?"✅ Ты прошёл дальше в турнире Башни!":"❌ Ты выбыл из турнира Башни.")+(auto===1||auto===2?"\n\nСоперник не пришёл — авто-поражение.":auto===3?"\n\nОба не пришли — прошёл игрок с лучшим сидом.":""),"🏰 Турнир",PAGE+"?tower=1");
    }catch(e){}
  }
  if(T.champion)T.phase="done";
  else if(M.f&&M.f.done){T.phase="done";if(!T.champion)T.champion=M.f.winner}
  else if(M.s1&&M.s1.done&&M.s2&&M.s2.done)T.phase="final";
  else if(M.p1&&M.p1.done&&M.p2&&M.p2.done)T.phase="semi";
  else if(T.top&&T.top.length)T.phase="playin";
  if(changed)T.t=now;
  if(T.phase==="done")await towerTourChampion(env,T);
  return changed;
}
async function towerTourRemind(env,T,now){
  for(const id of ["p1","p2","s1","s2","f"]){
    const m=(T.matches||{})[id];if(!m||m.done||!m.a||!m.b)continue;
    if(!T.note10[id]&&now>=m.start-TOWER_TOUR.ready&&now<m.start){
      T.note10[id]=1;T.t=now;
      for(const uid of [m.a,m.b])try{await notify(env,uid,"🏰 Турнир Башни начнётся через 10 минут!\n\nЗайди в «Башню → Турнир» и нажми «Я готов». Нет готовности к старту +60 секунд — авто-поражение.","🏰 Турнир",PAGE+"?tower=1")}catch(e){}
    }
  }
}
async function towerTourGet(env,me){
  const now=Date.now(),wk=mskWeek(now);
  let T=await kvGet(env,"tower_tour:"+wk);
  if(!T)return {phase:"none",wk,top:[],T0:towerTourT0(wk)};
  let ch=0;try{ch=await towerTourAdvance(env,T,now)}catch(e){console.error("tower advance",e&&e.message)}
  try{await towerTourRemind(env,T,now)}catch(e){}
  if(ch||T.t!==T._savedT)try{T._savedT=T.t;await kvSet(env,"tower_tour:"+wk,T)}catch(e){}
  let mine=null;
  for(const id of ["f","s1","s2","p1","p2"]){
    const m=(T.matches||{})[id];if(!m||m.done)continue;
    if(m.a===me.id||m.b===me.id){mine={id,start:m.start,deadline:m.deadline,a:m.a,b:m.b,ready:!!m.ready[me.id]};break}
  }
  return {phase:T.phase,wk,T0:T.T0,top:T.top,matches:T.matches,champion:T.champion,card:T.card,mine,now};
}
async function towerTourReady(env,me){
  const now=Date.now(),wk=mskWeek(now);
  const T=await kvGet(env,"tower_tour:"+wk);
  if(!T)fail("Турнир ещё не начался. Топ-6 фиксируется в воскресенье в 20:00");
  let m=null,id=null;
  for(const k of ["p1","p2","s1","s2","f"]){
    const x=(T.matches||{})[k];if(!x||x.done)continue;
    if(x.a===me.id||x.b===me.id){m=x;id=k;break}
  }
  if(!m)fail("У тебя нет активного матча");
  if(now<m.start-TOWER_TOUR.ready)fail("Готовность откроется за 10 минут до матча");
  if(now>m.deadline)fail("Время готовности вышло");
  m.ready[me.id]=1;
  await towerTourAdvance(env,T,now);
  await kvSet(env,"tower_tour:"+wk,T);
  return {ok:1,id,ready:1};
}
/* ===================== ⚔️ АРЕНА 20:30 =====================
   Вечерний турнир на 30 мест (минимум 20): play-in, сетка на вылет, 3 раунда в бою.
   В каждом бою игрок выбирает стойку и отвечает на загадку — это даёт бонус к силе. */
const ARN={
  id:"arena-20261202",
  regOpen:Date.UTC(2026,11,2,3,0),      // 02.12 06:00 Minsk — запись открыта сразу
  open:Date.UTC(2026,11,2,17,30),       // 02.12 20:30 Minsk — старт турнира
  regClose:Date.UTC(2026,11,2,17,45),   // 02.12 20:45 Minsk
  max:30,min:1,gap:45e3,len:7*60e3,
  prizes:[
    {p:1,st:200,vip:7,keys:3,txt:"200 ⭐ + VIP 7 дней + 3 ключа + титул и рамка «Чемпион Арены» + 30 🎴"},
    {p:2,st:100,vip:3,keys:2,txt:"100 ⭐ + VIP 3 дня + 2 ключа + 25 🎴"},
    {p:3,st:50,vip:0,keys:1,txt:"50 ⭐ + 1 ключ + 25 🎴"},
    {p:4,st:0,vip:0,keys:1,txt:"1 ключ + 25 🎴"},
    {p:0,st:0,vip:0,keys:0,txt:"5–8 место: 25 🎴 · 9+ место: 15 🎴 и осколки"}
  ]
};
const ARN_PUZZLES=[
  {q:"В отряде 3 карты с силой 10, 20 и 30. Какая средняя сила отряда?",o:["15","20","25","60"],a:1},
  {q:"Продолжи ряд: 1, 1, 2, 3, 5, 8, …",o:["10","11","13","15"],a:2},
  {q:"Сколько матчей нужно провести в турнире на 16 игроков на вылет?",o:["8","12","15","16"],a:2},
  {q:"Сколько печатей Башни стоит Хранитель?",o:["4","6","8","10"],a:1},
  {q:"Сколько этажей в Башне испытаний?",o:["3","4","5","6"],a:2},
  {q:"Что нельзя делать с картой чемпиона Башни?",o:["Играть ею","Продавать её","Ставить в отряд","Показывать в профиле"],a:1},
  {q:"Что даёт Пропуск Башни на 7 дней?",o:["+1 бесплатный забег в день","+100% силы карт","Бесконечные ключи","Второй отряд"],a:0},
  {q:"Сколько стоит Ключ Башни?",o:["99 ⭐","149 ⭐","199 ⭐","299 ⭐"],a:2},
  {q:"Какая карта существует в единственном экземпляре?",o:["Золотая","Ошибка печати","Алмазная","Мифическая"],a:1},
  {q:"Если сейчас 20:30, сколько минут до 22:00?",o:["60","75","90","120"],a:2},
  {q:"Продолжи ряд: 2, 4, 8, 16, …",o:["24","30","32","36"],a:2},
  {q:"Сколько карт входит в отряд для забега по Башне?",o:["1","2","3","5"],a:2},
  {q:"Что больше: 2¹⁰ или 1000?",o:["2¹⁰","1000","Равны","Нельзя сравнить"],a:0},
  {q:"Сколько сторон у шестиугольника?",o:["5","6","7","8"],a:1},
  {q:"В турнире 30 игроков. Двое сразу проходят дальше, остальные играют play-in парами. Сколько матчей в play-in?",o:["12","13","14","15"],a:2}
];
const ARN_STANCES=["Натиск","Стена","Обман"];
function arnKey(){return "tower_arena:"+ARN.id}
function arnRnd(seed){let s=(seed>>>0)||1;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function arnHash(s){let h=2166136261;for(let i=0;i<String(s).length;i++){h^=String(s).charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function arnName(A,uid){const p=(A.players||[]).find(x=>x.uid===uid);return p?p.name:"—"}
function arnPlayer(A,uid){return (A.players||[]).find(x=>x.uid===uid)||null}
function arnPow(p){return p?towerSquadPow(p.squad||[]):0}
function arnSnap(c){return c?JSON.parse(JSON.stringify(c)):null}
function arnPuzzle(A){const i=(A.puz||0)%ARN_PUZZLES.length;A.puz=(A.puz||0)+1;return i}
function arnStanceWin(a,b){
  if(a===0&&b===2)return 1;if(a===1&&b===0)return 1;if(a===2&&b===1)return 1;
  if(b===0&&a===2)return -1;if(b===1&&a===0)return -1;if(b===2&&a===1)return -1;
  return 0;
}
function arnEvent(rnd){const r=rnd();if(r<.10)return{t:"crit",mul:1.5};if(r<.20)return{t:"block",mul:.75};if(r<.28)return{t:"combo",mul:1.2};return{t:"",mul:1}}
function arnMatch(id,round,a,b,start,puzzle){
  return {id,round,a:a?a.uid:null,b:b?b.uid:null,start,deadline:start+ARN.len,picks:{},done:0,winner:null,score:null,dmg:null,log:null,auto:0,puzzle,notified:0};
}
function arnShuffle(a){const x=a.slice();for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x}
function arnCreateRound(A,players,now){
  const size=players.length,key=size===2?"f":"r"+size;
  for(let i=0;i<size/2;i++){
    const id=(size===2?"f0":key+"_"+i);
    A.matches[id]=arnMatch(id,size===2?"final":key,players[i*2],players[i*2+1],now+ARN.gap,arnPuzzle(A));
  }
  A.round=size===2?"final":key;A.t=now;
}
function arnBracket(A,now){
  const ps=arnShuffle(A.players.slice(0,ARN.max));
  A.size=2;while(A.size<ps.length)A.size*=2;
  A.byes=[];A.matches={};A.puz=A.puz||0;
  const playin=ps.length-A.size/2,byes=A.size-ps.length;
  if(playin>0){
    for(let i=0;i<playin;i++){
      const id="p"+i;
      A.matches[id]=arnMatch(id,"playin",ps[byes+i],ps[ps.length-1-i],now+30e3,arnPuzzle(A));
    }
    A.byes=ps.slice(0,byes);
    A.round="playin";
  }else{
    arnCreateRound(A,ps,now);
  }
  A.phase="run";A.t=now;
}
function arnRoundMatches(A){
  return Object.values(A.matches).filter(m=>m.round===A.round||(A.round==="final"&&m.round==="bronze"));
}
function arnRoundDone(A){
  const ms=arnRoundMatches(A);return ms.length>0&&ms.every(m=>m.done);
}
async function arnNextRound(env,A,now){
  const cur=A.round;
  if(cur==="playin"){
    const ws=Object.values(A.matches).filter(m=>m.round==="playin").map(m=>arnPlayer(A,m.winner)).filter(Boolean);
    arnCreateRound(A,arnShuffle(A.byes.concat(ws)),now);
    A.byes=[];
  }else if(cur==="final"){
    A.phase="done";A.t=now;
    await arnFinish(env,A);
  }else if(cur==="r4"){
    const ms=Object.values(A.matches).filter(m=>m.round==="r4");
    const ws=ms.map(m=>arnPlayer(A,m.winner)).filter(Boolean);
    const ls=ms.map(m=>arnPlayer(A,m.winner===m.a?m.b:m.a)).filter(Boolean);
    if(ws.length<2){A.phase="done";A.champion=ws[0]?{uid:ws[0].uid,name:ws[0].name}:null;A.t=now;await arnFinish(env,A);return}
    if(ls.length>=2)A.matches["b0"]=arnMatch("b0","bronze",ls[0],ls[1],now+ARN.gap,arnPuzzle(A));
    A.matches["f0"]=arnMatch("f0","final",ws[0],ws[1],now+ARN.gap,arnPuzzle(A));
    A.round="final";A.t=now;
  }else{
    const ws=arnRoundMatches(A).map(m=>arnPlayer(A,m.winner)).filter(Boolean);
    arnCreateRound(A,arnShuffle(ws),now);
  }
}
function arnResolve(A,m,now){
  const AP=arnPlayer(A,m.a),BP=arnPlayer(A,m.b);
  if(!AP||!BP){
    m.done=1;m.winner=AP?m.a:BP?m.b:null;m.auto=1;m.resolved=now;
    m.score=[0,0];m.dmg=[0,0];m.log=[];return 1;
  }
  const puz=ARN_PUZZLES[m.puzzle]||ARN_PUZZLES[0];
  const pa=m.picks[m.a]||{},pb=m.picks[m.b]||{};
  const ca=pa.q===puz.a,cb=pb.q===puz.a;
  const sw=arnStanceWin(pa.s,pb.s);
  let modA=1,modB=1;
  if(ca)modA*=1.25;if(cb)modB*=1.25;
  if(sw===1)modA*=1.15;else if(sw===-1)modB*=1.15;
  const rnd=arnRnd(arnHash(ARN.id+":"+m.id+":"+m.a+":"+m.b));
  const log=[];let wa=0,wb=0,dmgA=0,dmgB=0;
  for(let i=0;i<3;i++){
    const cA=AP.squad[i]||null,cB=BP.squad[i]||null;
    const evA=arnEvent(rnd),evB=arnEvent(rnd);
    const da=Math.round(Math.pow(towerCardPow(cA),.7)*100*modA*(.92+.16*rnd())*evA.mul);
    const db=Math.round(Math.pow(towerCardPow(cB),.7)*100*modB*(.92+.16*rnd())*evB.mul);
    dmgA+=da;dmgB+=db;
    const w=da>db?"a":db>da?"b":"d";
    if(w==="a")wa++;else if(w==="b")wb++;
    log.push({i:i+1,a:arnSnap(cA),b:arnSnap(cB),da,db,w,evA:evA.t,evB:evB.t});
  }
  let winner;
  if(wa!==wb)winner=wa>wb?m.a:m.b;
  else if(dmgA!==dmgB)winner=dmgA>dmgB?m.a:m.b;
  else if(sw!==0)winner=sw>0?m.a:m.b;
  else if(ca!==cb)winner=ca?m.a:m.b;
  else winner=rnd()<.5?m.a:m.b;
  m.done=1;m.winner=winner;m.score=[wa,wb];m.dmg=[dmgA,dmgB];m.log=log;m.resolved=now;
  m.correct=puz.a;m.mods=[Math.round(modA*100)/100,Math.round(modB*100)/100];
  const loser=winner===m.a?m.b:m.a;
  if(loser&&m.round!=="r4"&&m.round!=="final"&&m.round!=="bronze")(A.out||(A.out={}))[loser]=1;
  m.pickPub={};
  m.pickPub[m.a]={s:pa.s==null?null:pa.s,q:pa.q==null?null:pa.q,ok:ca};
  m.pickPub[m.b]={s:pb.s==null?null:pb.s,q:pb.q==null?null:pb.q,ok:cb};
  return 1;
}
async function arnNotify(env,A,now){
  let changed=0;
  for(const m of Object.values(A.matches)){
    if(m.done||m.notified)continue;
    if(now<m.start-2*60e3)continue;
    m.notified=1;changed=1;
    for(const uid of [m.a,m.b])if(uid)try{
      await notify(env,uid,"⚔️ Твой бой в Арене начался!\n\nСоперник: "+arnName(A,uid===m.a?m.b:m.a)+".\n\nЗайди в «Башню → Арена», выбери стойку и ответь на загадку. На всё 7 минут.","⚔️ В Арену",PAGE+"?tower=1&arena=1");
    }catch(e){}
  }
  return changed;
}
async function arnAdvance(env,A,now){
  let changed=0;
  A.players=A.players||[];A.matches=A.matches||{};
  if(A.phase==="wait"&&now>=ARN.regOpen){A.phase="reg";A.t=now;changed=1}
  if(A.phase==="reg"&&(now>=ARN.regClose||(A.players.length>=ARN.max&&now>=ARN.open))){
    if(A.players.length===0){A.phase="failed";A.t=now;changed=1;return changed}
    if(A.players.length===1){
      const p=A.players[0];
      A.matches["f0"]={id:"f0",round:"final",a:p.uid,b:null,start:now,deadline:now,done:1,winner:p.uid,score:[0,0],dmg:[0,0],log:[],auto:4,puzzle:0,picks:{},notified:1,correct:null,pickPub:{}};
      A.phase="done";A.t=now;A.champion={uid:p.uid,name:p.name};changed=1;
      await arnFinish(env,A);return changed;
    }
    arnBracket(A,now);changed=1
  }
  if(A.phase==="run"){
    for(const m of Object.values(A.matches)){
      if(m.done||now<m.start)continue;
      const pa=m.picks[m.a],pb=m.picks[m.b];
      if((pa&&pb)||now>=m.deadline){arnResolve(A,m,now);changed=1}
    }
    if(arnRoundDone(A)){await arnNextRound(env,A,now);changed=1}
    changed|=await arnNotify(env,A,now);
  }
  return changed;
}
async function arnGet(env,me){
  const now=Date.now();
  let A=await kvGet(env,arnKey());
  if(!A)A={phase:now<ARN.regOpen?"wait":"reg",players:[],matches:{},t:now,puz:0};
  const changed=await arnAdvance(env,A,now);
  if(changed)try{await kvSet(env,arnKey(),A)}catch(e){}
  let mine=null;
  for(const m of Object.values(A.matches||{}))if(!m.done&&(m.a===me.id||m.b===me.id)){mine=m;break}
  const pubM=Object.values(A.matches||{}).map(m=>{
    const my=m.a===me.id||m.b===me.id,puz=ARN_PUZZLES[m.puzzle]||ARN_PUZZLES[0],showLog=my||m.round==="final";
    return {id:m.id,round:m.round,a:m.a,b:m.b,an:arnName(A,m.a),bn:arnName(A,m.b),start:m.start,deadline:m.deadline,done:m.done,winner:m.winner,score:m.score,dmg:m.dmg,auto:m.auto,log:showLog?m.log:null,correct:showLog?m.correct:null,correctText:showLog&&m.correct!=null?puz.o[m.correct]:null,picks:showLog?m.pickPub:null,myPicked:!!m.picks[me.id],myPick:m.picks[me.id]?{s:m.picks[me.id].s,q:m.picks[me.id].q}:null,puzzle:my&&!m.done?{q:puz.q,o:puz.o}:null};
  });
  const online=await cached("arn_online",20e3,async()=>((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE seen>?").bind(Date.now()-5*60e3).first())||{}).n||0);
  const joined=(A.players||[]).some(p=>p.uid===me.id);
  const myPlayer=(A.players||[]).find(p=>p.uid===me.id)||null;
  return {phase:A.phase,now,open:ARN.open,regOpen:ARN.regOpen,regClose:ARN.regClose,max:ARN.max,min:ARN.min,count:(A.players||[]).length,online,
    players:(A.players||[]).map(p=>({uid:p.uid,name:p.name,pow:arnPow(p),joined:p.joined})),
    matches:pubM,round:A.round||"",champion:A.champion||null,places:A.places||null,paid:!!A.paid,
    me:{joined,uid:me.id,pow:myPlayer?arnPow(myPlayer):0,squad:myPlayer?myPlayer.squad.map(c=>({id:c.id,h:c.h,sn:c.sn,pow:towerCardPow(c)})):[],out:!!((A.out||{})[me.id]),place:(A.places||{})[me.id]||0,active:mine?mine.id:null,puzzle:mine?{q:(ARN_PUZZLES[mine.puzzle]||{}).q,o:(ARN_PUZZLES[mine.puzzle]||{}).o}:null,
      pick:mine&&mine.picks[me.id]?{s:mine.picks[me.id].s,q:mine.picks[me.id].q}:null,deadline:mine?mine.deadline:0},
    stances:ARN_STANCES,prizes:ARN.prizes,started:!!A.round};
}
async function arnCards(env,me){
  const rows=(await env.DB.prepare("SELECT * FROM cards WHERE owner=? AND list_price IS NULL AND away=0 AND room_id IS NULL AND part=0").bind(me.id).all()).results;
  return rows.map(rowToCard).map(card=>({card,pow:towerCardPow(card)}))
    .sort((a,b)=>b.pow-a.pow||a.card.id-b.card.id);
}
async function arnRoster(env,me){
  if(Date.now()<ARN.regOpen||Date.now()>=ARN.regClose)fail("Регистрация закрыта");
  const cards=await arnCards(env,me);
  return {cards:cards.map(({card,pow})=>({id:card.id,h:card.h,sn:card.sn,pow}))};
}
async function arnJoin(env,me,p){
  const now=Date.now();
  if(now<ARN.regOpen)fail("Регистрация в Арену ещё не открыта");
  if(now>=ARN.regClose)fail("Набор в Арену уже закрыт");
  const cards=await arnCards(env,me);
  if(cards.length<3)fail("Для Арены нужно минимум 3 доступные карты");
  let squad=cards.slice(0,3).map(x=>x.card);
  if(p.cards!==undefined){
    if(!Array.isArray(p.cards)||p.cards.length!==3||new Set(p.cards).size!==3||
        p.cards.some(id=>!Number.isSafeInteger(id)))fail("Выбери три разные карты");
    const byId=new Map(cards.map(x=>[x.card.id,x.card]));
    squad=p.cards.map(id=>byId.get(id));
    if(squad.some(card=>!card))fail("Одна из карт больше недоступна для Арены");
  }
  const name=await nameOf(env,me.id);
  const key=arnKey();
  for(let attempt=0;attempt<5;attempt++){
    const t=Date.now();
    const row=await env.DB.prepare("SELECT v FROM kv WHERE k=?").bind(key).first();
    const A=row?JSON.parse(row.v):{phase:"reg",players:[],matches:{},t,puz:0};
    if(A.phase==="wait")A.phase="reg";
    A.players=A.players||[];
    if(A.phase!=="reg"||t>=ARN.regClose||
        (A.players.length>=ARN.max&&t>=ARN.open))fail("Набор в Арену уже закрыт");
    const player=arnPlayer(A,me.id);
    if(player&&p.cards===undefined)return {ok:1,already:1,count:A.players.length,phase:A.phase};
    if(!player&&A.players.length>=ARN.max)fail("Все 30 мест заняты");
    if(player) player.squad=squad;
    else A.players.push({uid:me.id,name,squad,joined:t});
    A.t=t;
    const next=JSON.stringify(A);
    const saved=row
      ? await env.DB.prepare("UPDATE kv SET v=? WHERE k=? AND v=?").bind(next,key,row.v).run()
      : await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(key,next).run();
    if(saved.meta.changes!==1)continue;
    if(!player)try{
      await notify(env,me.id,"⚔️ Ты в Арене! Состав можно изменить до закрытия набора. Сетка соберётся в 20:45 по Минску или раньше, если после 20:30 заполнятся все 30 мест.","⚔️ В Арену",PAGE+"?tower=1&arena=1");
    }catch(e){}
    return {ok:1,updated:!!player,count:A.players.length,phase:A.phase};
  }
  fail("Не удалось сохранить состав из-за одновременных заявок. Попробуй ещё раз");
}
async function arnPick(env,me,p){
  const now=Date.now();
  const A=await kvGet(env,arnKey());
  if(!A)fail("Арена ещё не началась");
  await arnAdvance(env,A,now);
  let m=null;
  for(const x of Object.values(A.matches||{}))if(!x.done&&(x.a===me.id||x.b===me.id)){m=x;break}
  if(!m)fail("У тебя нет активного боя");
  if(now>m.deadline)fail("Время боя вышло");
  const st=Math.max(0,Math.min(2,+p.st|0));
  const q=Math.max(0,Math.min(3,+p.ans|0));
  m.picks[me.id]={s:st,q,t:now};
  await arnAdvance(env,A,now);
  await kvSet(env,arnKey(),A);
  return {ok:1,id:m.id,done:!!m.done};
}
async function arnFinish(env,A){
  if(A.paid)return;
  A.paid=1;
  const now=Date.now();
  const fm=A.matches["f0"],bm=A.matches["b0"];
  const champ=fm&&fm.winner;
  const second=fm&&(fm.winner===fm.a?fm.b:fm.a);
  const third=bm&&bm.winner;
  const fourth=bm&&(bm.winner===bm.a?bm.b:bm.a);
  const places={};
  if(champ)places[champ]=1;if(second)places[second]=2;if(third)places[third]=3;if(fourth)places[fourth]=4;
  for(const m of Object.values(A.matches||{}))if(m.round==="r8"&&m.done){const l=m.winner===m.a?m.b:m.a;if(l&&!places[l])places[l]=5}
  for(const p of A.players||[])if(!places[p.uid])places[p.uid]=9;
  A.places=places;
  A.champion=champ?{uid:champ,name:arnName(A,champ)}:null;
  await kvSet(env,arnKey(),A);
  for(const p of A.players||[]){
    const place=places[p.uid]||9,rewardPlace=place<=8?place:0;
    const stars=place===1?200:place===2?100:place===3?50:0;
    const vip=place===1?7:place===2?3:0;
    try{if(stars)await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(stars,p.uid).run()}catch(e){console.error("arn stars",p.uid,e&&e.message)}
    try{if(vip)await env.DB.prepare("UPDATE users SET vip_until=MAX(vip_until,?)+?,vip_t=MAX(vip_t,1) WHERE id=?").bind(now,vip*864e5,p.uid).run()}catch(e){console.error("arn vip",p.uid,e&&e.message)}
    try{await doAction(env,{id:p.uid,name:p.name},"tower_arena_prize",{place:rewardPlace},{grant:true})}catch(e){console.error("arn prize",p.uid,e&&e.message)}
    const msg=place===1?"👑 ТЫ ЧЕМПИОН АРЕНЫ!\n\n200 ⭐ · VIP на 7 дней · 3 ключа Башни · титул и рамка «Чемпион Арены» · 30 прокруток · 30 осколков.\n\nПоздравляем! Награды уже в профиле."
      :place===2?"🥈 2 место в Арене!\n\n100 ⭐ · VIP на 3 дня · 2 ключа Башни · 25 прокруток · 20 осколков.\n\nОтличный бой!"
      :place===3?"🥉 3 место в Арене!\n\n50 ⭐ · 1 ключ Башни · 25 прокруток · 20 осколков.\n\nТы в тройке лучших!"
      :place===4?"⚔️ 4 место в Арене!\n\n1 ключ Башни · 25 прокруток · 20 осколков.\n\nСовсем рядом с пьедесталом!"
      :place<=8?"⚔️ Ты в топ-8 Арены!\n\n25 прокруток · 20 осколков.\n\nСильный результат!"
      :"⚔️ Спасибо за участие в Арене!\n\n15 прокруток · 10 осколков уже начислены.\n\nЖдём тебя в следующем турнире!";
    try{await notify(env,p.uid,msg,"⚔️ Башня",PAGE+"?tower=1&arena=1")}catch(e){}
  }
  try{
    const lines=(A.players||[]).map(p=>({p,place:places[p.uid]||9})).filter(x=>x.place<=3).sort((a,b)=>a.place-b.place);
    if(lines.length)await tgApi(env,"sendMessage",{chat_id:CHANNEL,text:"⚔️ АРЕНА ЗАВЕРШЕНА!\n\n"+lines.map(x=>(x.place===1?"🥇":x.place===2?"🥈":"🥉")+" "+x.p.name+" — "+(x.place===1?"200 ⭐ + VIP 7 дней":x.place===2?"100 ⭐ + VIP 3 дня":"50 ⭐ + 1 ключ")).join("\n")+"\n\nСпасибо всем участникам! Следующая Арена — скоро.",reply_markup:{inline_keyboard:[[{text:"⚔️ Башня",url:PAGE+"?tower=1&arena=1"}]]}});
  }catch(e){}
  for(const a of ADMINS)try{await notify(env,a,"⚔️ Арена завершена. Чемпион: "+(A.champion?A.champion.name:"—")+". Награды выданы "+(A.players||[]).length+" участникам.","⚔️ Арена",PAGE+"?tower=1&arena=1")}catch(e){}
}
let arnBusy=0;
async function arnTick(env){
  if(arnBusy)return;arnBusy=1;
  try{
    const now=Date.now();
    if(now<ARN.open-36e5)return;
    let A=await kvGet(env,arnKey());
    if(!A){if(now<ARN.open)return;A={phase:"reg",players:[],matches:{},t:now,puz:0}}
    const changed=await arnAdvance(env,A,now);
    if(changed)await kvSet(env,arnKey(),A);
  }finally{arnBusy=0}
}
function arnPosts(){
  const url="https://t.me/VoinyEpohBot?startapp=arena",btn="⚔️ Участвовать";
  return [
    {id:"arena-20261202-1000",at:Date.UTC(2026,11,2,7),window:45*60e3,photo:"event-assets/arena-2026-12-02.jpg",btn,url,
     chan:"⚔️ ЗАПИСЬ НА АРЕНУ ОТКРЫТА!\n\nСегодня в 20:30 по Минску — турнир на 30 мест. Записывайся прямо сейчас, пока есть места.\n\nЖми «Участвовать», выбери 3 карты (или доверь подбор игре) и подтверди отряд. До старта состав можно менять.\n\n🥇 200 ⭐ + VIP 7 дней + 3 ключа + титул «Чемпион Арены»\n🥈 100 ⭐ + VIP 3 дня · 🥉 50 ⭐\n\n👉 @VoinyEpohBot",
     dm:"⚔️ Запись на Арену открыта!\n\nСегодня в 20:30 по Минску — турнир на 30 мест. Победителю 200 ⭐ + VIP 7 дней + 3 ключа.\n\nЗаймёшь место заранее? 👇"},
    {id:"arena-20261202-1600",at:Date.UTC(2026,11,2,13),window:45*60e3,photo:"event-assets/arena-2026-12-02-day.jpg",btn,url,
     chan:"🏟 МЕСТА НА АРЕНУ РАЗБИРАЮТ!\n\nДо старта 4,5 часа. В бою решают три вещи: порядок карт, стойка (Натиск, Стена или Обман) и загадка — верный ответ даёт +25% к урону.\n\nЕщё не записался? Жми «Участвовать» 👇\n\n⏰ Старт в 20:30 по Минску."},
    {id:"arena-20261202-2020",at:Date.UTC(2026,11,2,17,20),window:10*60e3,photo:"event-assets/arena-2026-12-02-reminder.jpg",btn,url,
     chan:"⏰ ДО АРЕНЫ 10 МИНУТ!\n\nПроверь отряд: какие три карты и в каком порядке пойдут в бой. Есть свободное место? Жми «Участвовать» и подтверждай!\n\nВ 20:30 по Минску соберём сетку, если все 30 мест заняты. Иначе запись продлится до 20:45.\n\n🥇 Победителю — 200 ⭐, VIP на 7 дней и 3 ключа.",
     dm:"⏰ До Арены 10 минут!\n\nПроверь отряд и подтверди участие — в 20:30 по Минску собираем сетку. Победителю 200 ⭐ 👇"}
  ];
}
let arnPostBusy=0;
async function arnPostsTick(env){
  if(arnPostBusy)return;
  const now=Date.now();
  for(const P of arnPosts()){
    if(P.on===false)continue;
    if(now<P.at||now>=P.at+P.window)continue;
    const st=await kvGet(env,"blast:"+P.id);
    if(st&&st.done&&st.ch)continue;
    arnPostBusy=1;
    try{await blastRun(env,P)}finally{arnPostBusy=0}
    return;
  }
}
async function towerWeekRewards(env,wk){
  const key="tower_week_reward:"+wk;
  if(await kvGet(env,key))return;
  await kvSet(env,key,{t:Date.now()});
  const top=await towerTopRows(env,wk,10);
  for(let i=0;i<top.length;i++){
    const p=top[i],place=i+1;
    try{await doAction(env,{id:p.uid,name:p.name},"tower_week_reward",{place},{grant:true})}catch(e){console.error("tower week reward",p.uid,e&&e.message)}
    try{await notify(env,p.uid,"🏅 Башня: "+place+" место недели!\n\n"+((place===1?"+3 🏅":place===2?"+2 🏅":place===3?"+1 🏅":"")+" · +12 🎴 · гарантированный эпик"+(place<=6?" · рамка «Башня»":"")+(place===1?" · титул и рамка «Чемпион»":"")),"🏰 Башня",PAGE+"?tower=1")}catch(e){}
  }
}
const TOWER_CARD_REMINDER=Date.UTC(2026,11,9,6);   // 09.12.2026 09:00 Minsk
async function towerReminderTick(env){
  const now=Date.now();
  if(now<TOWER_CARD_REMINDER||now>TOWER_CARD_REMINDER+2*864e5)return;
  if(await kvGet(env,"tower_card_reminder"))return;
  await kvSet(env,"tower_card_reminder",{t:now});
  for(const a of ADMINS)try{await notify(env,a,"🏰 Башня: прошли две недели. Пора нарисовать новую карту для турнира (неделя 3, 13.12). Две карты на 29.11 и 06.12 уже в игре.","🏰 Башня",PAGE+"?tower=1")}catch(e){}
}
async function towerTick(env,force){  if(towerBusy)return;
  const now=Date.now(),d=new Date(now+TZ),dow=d.getUTCDay();
  if(!force&&dow!==0)return;   // воскресенье
  const wk=mskWeek(now),T0=towerTourT0(wk);
  if(!force&&now<T0-36e5)return;   // до 20:00 Minsk
  towerBusy=1;
  try{
    let T=await kvGet(env,"tower_tour:"+wk);
    if(!T){
      const top=await towerTopRows(env,wk,6);
      T=await towerTourCreate(env,wk,top);
      await kvSet(env,"tower_tour:"+wk,T);
      for(const p of T.top)try{await notify(env,p.uid,"🏰 Ты в топ-6 Башни!\n\nТурнир сегодня в 21:00 (Minsk). Зайди в «Башню → Турнир» и нажми «Я готов». Если не готов к старту +60 секунд — авто-поражение.","🏰 Турнир",PAGE+"?tower=1")}catch(e){}
      if(T.top.length)for(const a of ADMINS)try{await notify(env,a,"🏰 Башня: топ-6 недели зафиксирован.\n\n"+T.top.map((p,i)=>(i+1)+". "+p.name+" — этаж "+p.best+", 🏅 "+p.sig).join("\n"),"🏰 Турнир",PAGE+"?tower=1")}catch(e){}
    }
    try{await towerWeekRewards(env,wk)}catch(e){console.error("tower week",e&&e.message)}
    const ch=await towerTourAdvance(env,T,now);
    await towerTourRemind(env,T,now);
    if(ch||T.t!==T._savedT){T._savedT=T.t;await kvSet(env,"tower_tour:"+wk,T)}
  }finally{towerBusy=0}
}
/* новые карточки получают номер в базе только при записи: подставляем его в ответ */
function fixIds(o,cards,seen=new Set()){if(!o||typeof o!=="object"||seen.has(o))return;seen.add(o);
  if(typeof o.id==="string"&&o.id[0]==="n"&&o.sn){const c=cards.find(x=>x.sn===o.sn);if(c)o.id=c.id}
  for(const k in o)fixIds(o[k],cards,seen)}

/* ---------- день рождения игры, время Минска ---------- */
const BIRTHDAY={id:"birthday-2026-11-20",day:"2026-11-20",start:Date.UTC(2026,10,20,5),
  evening:Date.UTC(2026,10,20,17),end:Date.UTC(2026,10,20,21),goal:5000,
  entrySpins:15,finalSpins:15,attempts:2,minStars:5,maxStars:10};
const birthdayLive=now=>now>=BIRTHDAY.start&&now<BIRTHDAY.end;
const birthdayUnlocked=(now,total)=>now>=BIRTHDAY.evening&&total>=BIRTHDAY.goal;
const birthdayActions=new Set(["birthday_claim","birthday_final","birthday_spin"]);
const birthdayTime=(h,m=0)=>BIRTHDAY.start+(h-8)*36e5+m*60e3;
const BIRTHDAY_REACTIONS=[
  {id:"spins",prefix:"PIR25-",at:birthdayTime(12,30),until:birthdayTime(14,30),goal:60,sp:25,st:0,max:15,
    text:"🎂 ПЕРВЫЙ СЮРПРИЗ НА ДЕНЬ РОЖДЕНИЯ\n\nСоберём 60 обычных реакций под этим постом? Бот откроет промокод на 25 прокруток. Его получат первые 15 игроков, которые введут код в игре."},
  {id:"stars",prefix:"PIR50-",at:birthdayTime(18,10),until:birthdayTime(19,45),goal:60,sp:0,st:50,max:3,
    text:"⭐ ВЕЧЕРНИЙ СЮРПРИЗ\n\nСтавьте обычные реакции под этим постом. Как только их будет 60, бот опубликует промокод на 50 звёзд на игровой баланс. Код сработает у первых трёх игроков."}
];
const BIRTHDAY_POSTS=[
  {id:"launch",channel:true,at:BIRTHDAY.start,until:birthdayTime(8,20),
    text:"🎂 ВОИНАМ ЭПОХ 1 МЕСЯЦ!\n\nСегодня с 08:00 до 23:59 по Минску празднуем «Общий пир». В игре уже ждут 15 прокруток за вход.\n\n🎴 С 08:00 до 22:00 раздаём 14 карт «Праздничный брак», каждая 1 из 1. Открывай обычные карты: в конце каждого часа бот выберет одно из открытий этого часа и выдаст его владельцу праздничную карту.\n\nОткрываем карты вместе: цель — 5 000 за день. Если достигнем её, с 20:00 можно забрать ещё 15 прокруток, титул «С нами с первого месяца» и две бесплатные попытки в казино. Каждая даёт 5–10 ⭐ на игровой баланс.\n\nВ 12:30 и 18:10 ищи здесь посты с двумя реакционными сюрпризами. Спасибо, что вы с нами!"},
  {id:"chat-start",at:birthdayTime(8,20),until:birthdayTime(9,5),
    text:"🎂 Нам сегодня 1 месяц! Забирай 15 прокруток за вход и помогай набрать общие 5 000 открытий. До 22:00 ещё и по одной праздничной карте за каждый час: открывай обычные карты, чтобы участвовать. Расписание — в @voinyepoh."},
  {id:"chat-evening",at:birthdayTime(19,50),until:birthdayTime(20,10),
    text:"🎂 Проверь общий счёт в игре. Если наберём 5 000 открытий, с 20:00 можно забрать общий сундук: ещё 15 прокруток, титул и две бесплатные попытки со звёздами."}
];
const BIRTHDAY_DM="🎂 Нам 1 месяц! Забери 15 прокруток до 23:59 по Минску. До 22:00 каждое обычное открытие также участвует в розыгрыше праздничной карты своего часа.\n\nПоможешь открыть общий сундук? Нужно 5 000 открытий на всех. С 20:00, если цель достигнута, в нём ещё 15 прокруток, титул и две бесплатные попытки со звёздами.";
const birthdayKey=id=>"birthday-media:"+BIRTHDAY.id+":"+id;
const birthdayButton={inline_keyboard:[[{text:"⚔️ Открыть игру",url:"https://t.me/VoinyEpohBot"}]]};
const birthdayRetry=new Map();
const birthdayPhoto=id=>({launch:"launch","chat-start":"chat",spins:"spins",stars:"stars","chat-evening":"evening","poll-cover":"poll"}[id]||(id.startsWith("dm:")?"dm":null));
async function birthdaySend(env,id,chat,text,reply,options){
  const key=birthdayKey(id),now=Date.now();
  if(now<(birthdayRetry.get(id)||0))return;
  const pending=JSON.stringify({pending:true,at:now});
  const lock=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(key,pending).run();
  if(lock.meta.changes!==1)return;
  const photo=options?null:birthdayPhoto(id);
  const p=options?{chat_id:chat,question:text,options:options.map(text=>({text})),is_anonymous:true}:
    photo?{chat_id:chat,photo:"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/assets/birthday-posts/"+photo+".jpg",caption:text,reply_markup:birthdayButton}:
    {chat_id:chat,text,reply_markup:birthdayButton};
  if(reply)p.reply_parameters={message_id:reply,allow_sending_without_reply:true};
  const r=await tgApi(env,options?"sendPoll":photo?"sendPhoto":"sendMessage",p);
  if(r.ok&&r.result?.message_id){
    await kvSet(env,key,{mid:r.result.message_id,chat:r.result.chat?.id,at:now});
  }else{
    console.error("birthday send",id,r.description||"unknown");
    // После неизвестного результата не отправляем тот же пост повторно.
    if(r.error_code>=400&&r.error_code<500){
      birthdayRetry.set(id,now+Math.max(30,r.parameters?.retry_after||0)*1000);
      await env.DB.prepare("DELETE FROM kv WHERE k=? AND v=?").bind(key,pending).run();
    }
  }
}
async function birthdayReaction(env,R){
  if(!birthdayLive(Date.now())||String(R?.chat?.username||"").toLowerCase()!==CHANNEL.slice(1).toLowerCase())return;
  for(const C of BIRTHDAY_REACTIONS){
    const key=birthdayKey(C.id),state=await kvGet(env,key);
    if(!state||state.mid!==R.message_id||state.chat!==R.chat.id||state.code)continue;
    const n=(R.reactions||[]).reduce((sum,x)=>sum+(x.type?.type==="paid"?0:x.total_count||0),0);
    if(n<C.goal)return;
    const code=C.prefix+crypto.randomUUID().slice(0,8).toUpperCase();
    await env.DB.prepare("UPDATE kv SET v=json_set(v,'$.code',?,'$.reached',?) WHERE k=? AND json_extract(v,'$.code') IS NULL")
      .bind(code,Date.now(),key).run();
    return;
  }
}
async function birthdayCodeClaim(env,me,P,now){
  if(!birthdayLive(now)||P.until<now)fail("Срок промокода закончился");
  const token=crypto.randomUUID(),guard="EXISTS(SELECT 1 FROM birthday_code_claims WHERE code=? AND uid=? AND token=?)";
  const q=[
    env.DB.prepare(`INSERT OR IGNORE INTO birthday_code_claims(code,uid,token,t)
      SELECT p.code,?,?,? FROM promo p WHERE p.code=? AND p.off=0 AND p.until>=?
      AND EXISTS(SELECT 1 FROM users WHERE id=?)
      AND (SELECT COUNT(*) FROM birthday_code_claims WHERE code=p.code)<p.mx`).bind(me.id,token,now,P.code,now,me.id),
    env.DB.prepare(`UPDATE users SET gift_spins=gift_spins+?,star_bal=star_bal+? WHERE id=? AND ${guard}`)
      .bind(P.sp,P.st,me.id,P.code,me.id,token),
    env.DB.prepare(`INSERT OR IGNORE INTO promo_uses(code,uid,t) SELECT ?,?,? WHERE ${guard}`)
      .bind(P.code,me.id,now,P.code,me.id,token)
  ];
  if(P.st)q.push(env.DB.prepare(`INSERT INTO star_grants(uid,amt,note,t,by) SELECT ?,?,'Промокод дня рождения',?,0 WHERE ${guard}`)
    .bind(me.id,P.st,now,P.code,me.id,token));
  const [claim]=await env.DB.batch(q);
  if(claim.meta.changes!==1){
    if(await env.DB.prepare("SELECT 1 FROM birthday_code_claims WHERE code=? AND uid=?").bind(P.code,me.id).first())fail("Ты уже активировал этот промокод");
    fail("Промокод закончился или уже исчерпан");
  }
  return {code:P.code,sp:P.sp,st:P.st};
}
let birthdayMediaBusy=false;
async function birthdayMediaTick(env){
  const now=Date.now();
  if(birthdayMediaBusy||!birthdayLive(now)||!env.BOT_TOKEN||env.DEV==="1")return;
  birthdayMediaBusy=true;
  try{
    for(const C of BIRTHDAY_POSTS)if(now>=C.at&&now<C.until)await birthdaySend(env,C.id,C.channel?CHANNEL:CHAT,C.text);
    if(now>=birthdayTime(22,10)&&now<birthdayTime(22,40)){
      await birthdaySend(env,"poll-cover",CHANNEL,"🎴 Выбираем любимый праздничный брак! Голосование ниже.");
      await birthdaySend(env,"print-poll",CHANNEL,"🎂 Какая праздничная ошибка печати тебе понравилась больше?",null,
      [0,3,10,13].map(i=>BIRTHDAY_PRINTS[i].name));
    }
    for(const C of BIRTHDAY_REACTIONS){
      if(now>=C.at&&now<C.until)await birthdaySend(env,C.id,CHANNEL,C.text);
      const state=await kvGet(env,birthdayKey(C.id));
      if(!state?.code||await kvGet(env,birthdayKey(C.id+":code")))continue;
      await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off,x2,st) VALUES(?,?,0,?,?,?,0,0,?)")
        .bind(state.code,C.sp,C.max,BIRTHDAY.end,state.reached,C.st).run();
      const reward=C.sp?C.sp+" прокруток":C.st+" ⭐ на игровой баланс";
      await birthdaySend(env,C.id+":code",CHANNEL,"🎉 60 реакций есть!\n\n🎟 Промокод: "+state.code+"\nНаграда: "+reward+". Первых получателей: "+C.max+".\n\nВ игре: ☰ Ещё → Промокод. Действует сегодня до 23:59 по Минску.",state.mid);
    }
    if(now>=birthdayTime(9,5)&&now<birthdayTime(11)){
      const key=birthdayKey("dm"),st=(await kvGet(env,key))||{after:0,done:false};
      if(!st.done){
        const {results}=await env.DB.prepare("SELECT id FROM users WHERE pm=1 AND id>? ORDER BY id LIMIT 15").bind(st.after).all();
        for(const u of results){
          await birthdaySend(env,"dm:"+u.id,u.id,BIRTHDAY_DM);
          st.after=u.id;await kvSet(env,key,st);
        }
        if(results.length<15){st.done=true;await kvSet(env,key,st)}
      }
    }
  }finally{birthdayMediaBusy=false;}
}
function birthdayPlayer(st){
  return st.birthday?.id===BIRTHDAY.id?st.birthday:{id:BIRTHDAY.id,opened:0,claimed:false,finalClaimed:false,rolls:[]};
}
async function birthdayTotal(env){
  const row=await env.DB.prepare("SELECT n FROM stats WHERE day=? AND k=?").bind(BIRTHDAY.day,BIRTHDAY.id).first();
  return row?.n||0;
}
const birthdayPrintSlot=now=>{
  const slot=Math.floor((now-BIRTHDAY.start)/36e5);
  return slot>=0&&slot<BIRTHDAY_PRINTS.length?slot:-1;
};
async function birthdayPrintView(env,now){
  const slot=birthdayPrintSlot(now),next=slot<0?null:BIRTHDAY_PRINTS[slot];
  const {results}=await env.DB.prepare("SELECT a.slot,a.sn,COALESCE(u.nick,'Воин') AS nick FROM birthday_print_awards a LEFT JOIN users u ON u.id=a.uid WHERE a.event=? AND a.uid>0 ORDER BY a.slot DESC")
    .bind(BIRTHDAY.id).all();
  return {next:next?{h:next.h,name:next.name,end:BIRTHDAY.start+(slot+1)*36e5}:null,winners:results.map(r=>({...r,h:BIRTHDAY_PRINTS[r.slot].h,name:BIRTHDAY_PRINTS[r.slot].name}))};
}
function birthdayWeightedPick(rows){
  const total=rows.reduce((n,r)=>n+r.n,0);
  if(!total)return null;
  const word=new Uint32Array(1),max=0x100000000,limit=max-max%total;
  if(!Number.isSafeInteger(total)||total>=max)throw new Error("Invalid birthday entries count");
  do{crypto.getRandomValues(word)}while(word[0]>=limit);
  let at=word[0]%total;
  for(const r of rows){at-=r.n;if(at<0)return r}
  return null;
}
async function birthdayMintPrint(env,slot,winner){
  const spec=BIRTHDAY_PRINTS[slot],now=Date.now();
  for(let attempt=0;attempt<4;attempt++){
    const ctx=await makeCtx(env,false),card=makeCard(ctx,spec.h,BIRTHDAY_PRINT_F);
    try{
      await env.DB.batch([
        env.DB.prepare("INSERT INTO birthday_print_awards(event,slot,uid,sn,t) VALUES(?,?,?,?,?)")
          .bind(BIRTHDAY.id,slot,winner.uid,card.sn,now),
        env.DB.prepare("INSERT INTO cards(owner,h,f,no,sn,nice,hue,v,stats,xp,wins,stars,created,part,how) VALUES(?,?,?,1,?,0,?,?,?,0,0,0,?,0,'birthday')")
          .bind(winner.uid,card.h,card.f,card.sn,card.hue,spec.v,JSON.stringify(card.stats),now)
      ]);
      delete topCache.prints;delete topCache.feed;delete topCache.cards;
      if(winner.pm)await notify(env,winner.uid,"🎂 Твоё открытие выиграло «Праздничный брак»! "+HEROES[spec.h][0]+" · "+spec.name+" · № "+fmtSn(card.sn)+". Карта уже в коллекции.","🎴 Открыть игру");
      return;
    }catch(e){
      if(!/UNIQUE/i.test(String(e?.message||e)))throw e;
      if(await env.DB.prepare("SELECT 1 FROM birthday_print_awards WHERE event=? AND slot=?").bind(BIRTHDAY.id,slot).first())return;
    }
  }
  throw new Error("Birthday print mint retries exhausted");
}
let birthdayPrintBusy=false;
async function birthdayPrintTick(env){
  const now=Date.now(),closed=Math.min(BIRTHDAY_PRINTS.length,Math.floor((now-BIRTHDAY.start-15000)/36e5));
  if(env.DEV==="1"||birthdayPrintBusy||closed<=0||now>=BIRTHDAY.end+36e5)return;
  birthdayPrintBusy=true;
  try{
    const {results:done}=await env.DB.prepare("SELECT slot FROM birthday_print_awards WHERE event=?").bind(BIRTHDAY.id).all();
    const seen=new Set(done.map(r=>r.slot));
    for(let slot=0;slot<closed;slot++){
      if(seen.has(slot))continue;
      const {results}=await env.DB.prepare("SELECT e.uid,e.n,u.pm FROM birthday_print_entries e JOIN users u ON u.id=e.uid WHERE e.event=? AND e.slot=? AND u.banned=0 ORDER BY e.uid")
        .bind(BIRTHDAY.id,slot).all();
      const winner=birthdayWeightedPick(results);
      if(winner)await birthdayMintPrint(env,slot,winner);
      else await env.DB.prepare("INSERT OR IGNORE INTO birthday_print_awards(event,slot,uid,sn,t) VALUES(?,?,0,NULL,?)")
        .bind(BIRTHDAY.id,slot,Date.now()).run();
    }
  }finally{birthdayPrintBusy=false;}
}
async function birthdayView(env,me,now){
  if(!birthdayLive(now))return null;
  const row=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(me.id).first();
  const m=birthdayPlayer(JSON.parse(row?.state||"{}")),total=await birthdayTotal(env);
  return {...BIRTHDAY,birthday:true,phase:"on",left:BIRTHDAY.end-now,total,
    opened:m.opened,claimed:m.claimed,finalClaimed:!!m.finalClaimed,rolls:m.rolls,unlocked:birthdayUnlocked(now,total),prints:await birthdayPrintView(env,now)};
}
function birthdayStars(){
  const count=BIRTHDAY.maxStars-BIRTHDAY.minStars+1,limit=256-256%count,bytes=new Uint8Array(1);
  do{crypto.getRandomValues(bytes)}while(bytes[0]>=limit);
  return BIRTHDAY.minStars+bytes[0]%count;
}
async function birthdayReward(env,name,st,p,now){
  if(!birthdayLive(now))fail("Праздник сейчас не идёт");
  const m=st.birthday=birthdayPlayer(st);
  if(name==="birthday_claim"){
    if(m.claimed)return {spins:0};
    m.claimed=true;
    st.spins+=BIRTHDAY.entrySpins;
    return {spins:BIRTHDAY.entrySpins};
  }
  if(name==="birthday_final"){
    if(m.finalClaimed)return {spins:0};
    if(!birthdayUnlocked(now,await birthdayTotal(env)))fail("Общий сундук ещё закрыт");
    m.finalClaimed=true;
    st.spins+=BIRTHDAY.finalSpins;
    st.titles=st.titles||[];
    if(!st.titles.includes("firstmonth"))st.titles.push("firstmonth");
    return {spins:BIRTHDAY.finalSpins,final:true};
  }
  if(!m.finalClaimed)fail("Сначала забери общий сундук");
  if(!Number.isInteger(p.roll)||p.roll<1||p.roll>BIRTHDAY.attempts)fail("Нет такой попытки");
  if(p.roll<=m.rolls.length)return {stars:m.rolls[p.roll-1]};
  if(p.roll!==m.rolls.length+1)fail("Сначала используй предыдущую попытку");
  const stars=birthdayStars();
  m.rolls.push(stars);
  return {stars,credited:stars};
}

/* ---------- обычное действие: правила считают, сервер записывает всё одной пачкой ---------- */
async function doAction(env,me,name,p,extra){const __r=await doAction0(env,me,name,p,extra);if(__r&&(name==="tower_shop"||name==="tower_grant")){try{const n=(await env.DB.prepare("UPDATE cards SET nick='Хранитель Башни' WHERE owner=? AND how='tower_keeper' AND nick IS NULL").bind(me.id).run());if(n&&n.meta&&n.meta.changes&&__r.S&&Array.isArray(__r.S.cards))for(const c of __r.S.cards)if(!c.nick&&c.cust&&__r.res&&__r.res.card&&c.sn===__r.res.card.sn)c.nick="Хранитель Башни"}catch(e){}}return __r}
async function doAction0(env,me,name,p,extra){try{await xhLoad(env)}catch(e){}let recruitProof;
  for(let attempt=0;attempt<8;attempt++){
    if(attempt)await new Promise(r=>setTimeout(r,Math.random()*40*attempt));  // кто-то менял игрока одновременно: ждём и пробуем снова
    const {u,cards}=await loadUser(env,me),ctx=await makeCtx(env,env.TEST==="1");try{hhKingSet(await kingDec(env))}catch(e){}
    const st=JSON.parse(u.state||"{}");st.cash=u.cash;try{ctx.dcLive=DCS.some(X=>dcOn(X.h))}catch(e){}if(extra)Object.assign(ctx,extra);
    st.vipUntil=u.vip_until||0;st.vipT=u.vip_t||0;st.golemUntil=u.golem_until||0;ctx.admin=isAdmin(env,me.id);ctx.noRare=env.NO_RARE==="1";ctx.luck=ctx.admin&&(st.luckUntil||0)>ctx.now;ctx.pioneer=!!u.pioneer;ctx.nick=!!u.nick;ctx.created=u.created||Date.now();
    const gift=u.gift_spins||0;st.spins=(st.spins??0)+gift;   // прокрутки за приглашённых друзей
    if(name==="open"||name==="open_multi")ctx.dmCh=dmChance(ctx.now);if(name==="dg_hatch")ctx.dgFr=await dgFriends(env,me.id);if(name==="dsp_roll"){await xhLoad(env,1);const C=[];for(const X of DCS)if(dcOn(X.h)&&!(X.lk&&Date.now()<X.lk)&&(await dcLeft(env,0,X.h)).spin>0)C.push(X);if(!C.length)fail("Карту дня уже забрали или её время закончилось — Особый прокрут сохранён");const X=C[Math.floor(Math.random()*C.length)];ctx.dayH=X.h;ctx.dayCh=dcChance(X);if(ctx.dayCh===1&&X.gAt){const g=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind("dc:g:"+X.h+":"+X.at,JSON.stringify({uid:me.id,t:Date.now()})).run();if(!(g.meta&&g.meta.changes))ctx.dayCh=repeatDaySpin(dayEdition(X.h))?.000001:(X.ch||DSP.ch)}if(C.every(D=>repeatDaySpin(dayEdition(D.h))))ctx.dayCh*=C.length}
    const before=new Map(cards.map(c=>[c.id,JSON.stringify(c)]));
    const birthdayAction=birthdayActions.has(name),comebackAction=comebackActions.has(name);
    const out=comebackAction?{cards,res:comebackReward(name,st,p,ctx)}:birthdayAction?{cards,res:await birthdayReward(env,name,st,p,ctx.now)}:
      runAction(name,st,cards.map(c=>JSON.parse(JSON.stringify(c))),ctx,p);
    let birthdayOpened=0;
    if(birthdayLive(ctx.now)){
      birthdayOpened=name==="open"?1:name==="open_multi"?out.res.cards.length:0;
      if(birthdayOpened){
        const m=st.birthday=birthdayPlayer(st);
        m.opened+=birthdayOpened;
      }
    }
    const delta=Math.round((st.cash-u.cash)*100)/100;delete st.cash;
    // новая версия случайная: проверка ниже пропустит записи, только если именно этот запрос обновил игрока
    const nv=Math.floor(Math.random()*9e15)+1,guard="(SELECT ver FROM users WHERE id=?)=?",keep=new Set();
    // бой на карточку с игроком: сначала карточка соперника переходит ко мне, и только если это удалось, записывается всё остальное
    const stakeGuard=name==="duel"&&p.mode&&ctx.oppUid!=null?
      " AND (SELECT COUNT(*) FROM users WHERE id IN ("+Number(me.id)+","+Number(ctx.oppUid)+") AND stake=1)=2":"";
    const recoveryGuard=ctx.recovery?" AND NOT EXISTS (SELECT 1 FROM kv WHERE k=?)":"";
    const take=ctx.takeCard?env.DB.prepare("UPDATE cards SET owner=? WHERE id=? AND owner=? AND list_price IS NULL AND away=0 AND room_id IS NULL"+stakeGuard+recoveryGuard+" AND (SELECT ver FROM users WHERE id=?)=?")
      .bind(me.id,ctx.takeCard,ctx.oppUid,...(ctx.recovery?[ctx.recovery]:[]),me.id,u.ver):null;
    const own=take?" AND changes()=1 AND (SELECT owner FROM cards WHERE id="+Math.floor(+ctx.takeCard)+")="+Math.floor(+me.id):"";   // id в Telegram больше 32 бит: без |0
    const stm=[env.DB.prepare("UPDATE users SET state=?,cash=cash+?,gift_spins=gift_spins-?,ver=?,name=?,updated=?,refill_at=?,camp_at=?,camp_dk=?,camp_dr=?,camp_wk=?,camp_wr=?,dg_pow=?,dg_exp=? WHERE id=? AND ver=?"+own+stakeGuard).bind(JSON.stringify(st),delta,gift,nv,me.name,ctx.now,st.refillAt||0,(st.camp&&st.camp.fullAt)||0,(st.camp&&st.camp.dK)||null,(st.camp&&st.camp.dR)||0,(st.camp&&st.camp.wK)||null,(st.camp&&st.camp.wR)||0,st.dg?dgPower(st.dg):0,st.dg&&st.dg.exp?st.dg.exp.end:0,me.id,u.ver)];
    if((name==="duel"||name==="fduel")&&!ctx.recovery&&!p.mode&&out.res.w>out.res.l)
      stm.push(...gateWinSql(env,me.id,ctx.now,"duel",ctx.oppUid,nv));
    if(huntLive(ctx.now)){
      if((name==="duel"||name==="fduel")&&!ctx.recovery&&!p.mode&&ctx.oppUid>0&&ctx.oppUid!==me.id&&out.res.w>out.res.l)
        stm.push(...huntMark(env,me.id,ctx.now,"duel:"+ctx.oppUid,nv));
      if(name==="conq_fight"&&st.dg&&out.res.win)stm.push(...huntMark(env,me.id,ctx.now,"dragon:map:"+out.res.n,nv));
      if(name==="dga_apply"&&ctx.dga?.win&&ctx.dga.sealWild)stm.push(...huntMark(env,me.id,ctx.now,"dragon:wild:"+ctx.dga.sealWild,nv));
      if(name==="tower_fight"&&out.res.win&&out.res.n>=4)stm.push(...huntMark(env,me.id,ctx.now,"tower",nv));
    }
    if(sealLive(ctx.now)){
      if(name==="open"||name==="open_multi")stm.push(...sealMarks(env,me.id,ctx.now,"open",{n:out.res.cards?.length||(out.res.card?1:0)},nv));
      if(name==="dga_apply"&&ctx.dga?.win&&ctx.dga.sealWild)stm.push(...sealMarks(env,me.id,ctx.now,"dg",{wild:ctx.dga.sealWild},nv));
      if(name==="conq_fight"&&st.dg&&out.res.win)stm.push(...sealMarks(env,me.id,ctx.now,"dg",{region:out.res.n},nv));
      if(name==="camp_tap")stm.push(...sealMarks(env,me.id,ctx.now,"tap",{n:out.res.n},nv));
      if((name==="duel"||name==="fduel")&&!ctx.recovery&&!p.mode&&out.res.w>out.res.l)
        stm.push(...sealMarks(env,me.id,ctx.now,"duel",{opp:ctx.oppUid,card:out.res.me?.id,stat:out.res.picks?.[0]},nv));
    }
    for(const event of tkEvents(ctx.now)){const tk=tkProof(name,p,out.res,st,ctx,event);if(tk)stm.push(...tkAwardSql(env,me.id,tk.a,tk.n,"state:"+nv,ctx.now,nv,null,event));}
    if((name==="open"||name==="open_multi")&&st.nOp>=15&&u.ref&&u.ref!==me.id){
      const C=await recruitCfg(env);if(ctx.now>=C.start&&ctx.now<C.end&&u.created>=C.start&&u.created<C.end){
        const exists=await env.DB.prepare("SELECT 1 FROM recruit_entries WHERE event=? AND uid=?").bind(RECRUIT.id,me.id).first();
        if(!exists){if(!recruitProof)recruitProof=await communityMembership(env,me.id);const q=recruitProof.known&&recruitProof.channel&&recruitProof.chat?1:0,at=Date.now();
          const reason=!recruitProof.known?"error":q?"ok":!recruitProof.channel&&!recruitProof.chat?"both":!recruitProof.channel?"channel":"chat";
          stm.push(env.DB.prepare(`INSERT OR IGNORE INTO recruit_entries(event,uid,inviter,opened_at,checked_at,qualified_at,qualified,reason) SELECT ?,?,?,?,?,?,?,? WHERE ${guard} AND ?<?`)
            .bind(RECRUIT.id,me.id,u.ref,ctx.now,recruitProof.known?at:0,q?at:0,q,reason,me.id,nv,at,C.end));
        }
      }
    }
    const ins=[];   // новые карточки пишутся после удалений: собранный воин забирает номер и место тиража правой половинки
    for(const c of out.cards){
      if(typeof c.id==="string"){ins.push(env.DB.prepare(`INSERT INTO cards(owner,h,f,no,sn,nice,hue,v,stats,xp,wins,stars,frame,away,dest,created,part,how) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE ${guard}`)
        .bind(me.id,c.h,c.f,c.no,c.sn,c.cust?2:(classify(c.sn)||dayEdition(c.h))?1:0,c.hue,c.v,JSON.stringify(c.stats),c.xp|0,c.wins|0,c.stars|0,c.frame||null,c.away||0,c.dest??null,ctx.now,c.part|0,c.how||null,me.id,nv));continue}
      keep.add(c.id);
      if(before.get(c.id)!==JSON.stringify(c))stm.push(env.DB.prepare(`UPDATE cards SET xp=?,wins=?,stars=?,v=?,frame=?,away=?,dest=? WHERE id=? AND owner=? AND ${guard}`)
        .bind(c.xp|0,c.wins|0,c.stars|0,c.v,c.frame||null,c.away||0,c.dest??null,c.id,me.id,me.id,nv));
    }
    stm.push(env.DB.prepare(`INSERT INTO stats(day,k,n) SELECT ?,?,1 WHERE ${guard} ON CONFLICT(day,k) DO UPDATE SET n=n+1`).bind(dayOf(ctx.now),"a_"+name,me.id,nv));
    if(name==="dsp_roll"&&dayEdition(ctx.dayH)===ZEUS_DAY&&ctx.now>=ZEUS_DAY.start&&ctx.now<ZEUS_DAY.end)
      stm.push(env.DB.prepare(`INSERT INTO kv(k,v) SELECT ?,'1' WHERE ${guard} ON CONFLICT(k) DO UPDATE SET v=CAST(v AS INTEGER)+1`)
        .bind(ZEUS_ENTRY_PREFIX+me.id,me.id,nv));
    if(birthdayOpened)stm.push(env.DB.prepare(`INSERT INTO stats(day,k,n) SELECT ?,?,? WHERE ${guard} ON CONFLICT(day,k) DO UPDATE SET n=n+excluded.n`)
      .bind(BIRTHDAY.day,BIRTHDAY.id,birthdayOpened,me.id,nv));
    const printSlot=birthdayPrintSlot(Date.now());
    if(birthdayOpened&&printSlot>=0)stm.push(env.DB.prepare(`INSERT INTO birthday_print_entries(event,slot,uid,n)
      SELECT ?,?,?,? WHERE ${guard} AND NOT EXISTS(SELECT 1 FROM birthday_print_awards WHERE event=? AND slot=?)
      ON CONFLICT(event,slot,uid) DO UPDATE SET n=n+excluded.n`)
      .bind(BIRTHDAY.id,printSlot,me.id,birthdayOpened,me.id,nv,BIRTHDAY.id,printSlot));
    if(name==="comeback_claim"&&out.res.claimed)stm.push(env.DB.prepare(`INSERT OR IGNORE INTO promo_uses(code,uid,t) SELECT ?,?,? WHERE ${guard}`).bind(COMEBACK.code,me.id,ctx.now,me.id,nv));
    if((birthdayAction||comebackAction)&&out.res.credited){
      stm.push(env.DB.prepare(`UPDATE users SET star_bal=star_bal+? WHERE id=? AND ver=?`).bind(out.res.credited,me.id,nv));
      stm.push(env.DB.prepare(`INSERT INTO star_grants(uid,amt,note,t,by) SELECT ?,?,?,?,0 WHERE ${guard}`)
        .bind(me.id,out.res.credited,(comebackAction?"Возвращение в игру · бонусная попытка ":"День рождения · бесплатная попытка ")+p.roll,ctx.now,me.id,nv));
    }
    for(const id of before.keys())if(!keep.has(id)){
      if(id===ctx.giveAway)stm.push(env.DB.prepare(`UPDATE cards SET owner=? WHERE id=? AND owner=? AND list_price IS NULL AND ${guard}`).bind(ctx.oppUid,id,me.id,me.id,nv));   // проиграл игроку: карточка уходит к нему
      else stm.push(env.DB.prepare(`DELETE FROM cards WHERE id=? AND owner=? AND list_price IS NULL AND room_id IS NULL AND ${guard}`).bind(id,me.id,me.id,nv))}
    stm.push(...ins);
    for(const c of out.cards)if(typeof c.id==="string"&&c.how==="relicc")stm.push(env.DB.prepare(`INSERT OR IGNORE INTO kv(k,v) SELECT ?,? WHERE ${guard}`).bind("relicc:"+c.h,JSON.stringify({uid:me.id,t:ctx.now}),me.id,nv));
    for(const c of out.cards)if(typeof c.id==="string"&&c.how==="whole")stm.push(env.DB.prepare(`INSERT OR IGNORE INTO kv(k,v) SELECT ?,? WHERE ${guard}`).bind("whole:"+c.h,JSON.stringify({uid:me.id,t:ctx.now}),me.id,nv));
    for(const c of out.cards)if(typeof c.id==="string"&&(c.how==="dspin"||c.how==="dbuy")&&(dcOf(c.h)?.one||dayEdition(c.h)))
      stm.push(env.DB.prepare(`INSERT ${c.how==="dspin"&&repeatDaySpin(dayEdition(c.h))&&!ctx.zeusRaffle?"OR IGNORE ":""}INTO kv(k,v) SELECT ?,? WHERE ${guard}`).bind("dc:claimed:"+c.h+(dayEdition(c.h)?":"+c.how:""),JSON.stringify({how:c.how,uid:me.id,t:ctx.now,raffle:ctx.zeusRaffle?1:undefined,sn:ctx.zeusRaffle?c.sn:undefined}),me.id,nv));
    if(ctx.hadesRaffle&&out.res?.card)stm.push(env.DB.prepare(`INSERT INTO kv(k,v) SELECT ?,? WHERE ${guard}`)
      .bind(HADES_RAFFLE.award,JSON.stringify({uid:me.id,nick:me.name,sn:out.res.card.sn}),me.id,nv));
    if(ctx.recovery&&take)stm.push(env.DB.prepare(`INSERT INTO kv(k,v) SELECT ?,? WHERE ${guard}`).bind(ctx.recovery,JSON.stringify({t:ctx.now}),me.id,nv));
    if(take)stm.unshift(take);
    let rs;try{rs=await env.DB.batch(stm)}catch(e){if(/UNIQUE/i.test(String(e&&e.message||e)))continue;throw e}
    if(take&&rs[0].meta.changes!==1)fail("Карта или настройки соперника изменились. Бой отменён");
    if(stakeGuard&&!take&&rs[0].meta.changes!==1)fail("Настройки ставок изменились. Бой отменён");
    if(rs[take?1:0].meta.changes!==1){if(take)await env.DB.prepare("UPDATE cards SET owner=? WHERE id=? AND owner=?").bind(ctx.oppUid,ctx.takeCard,me.id).run();continue}
    if(out.cards.some(c=>typeof c.id==="string"&&(c.f>0||HEROES[c.h][2]>=3))||before.size!==keep.size)delete topCache.prints;   // тираж изменился
    if(tk)delete TKC.v;
    if((name==="open"||name==="open_multi")&&st.nOp>=15)try{await tkFriend(env,me.id,me.dev?{known:true,channel:true,chat:true}:null)}catch(e){console.error("tk friend",e&&e.message)}
    const S=await stateFor(env,me);fixIds(out.res,S.cards);out.res.events=ctx.events;return {S,res:out.res};
  }
  throw new GameError("Сервер занят, попробуй ещё раз");
}

/* ---------- рынок: настоящие игроки ---------- */
async function market(env,me){
  const rows=(await env.DB.prepare("SELECT c.*,COALESCE(u.nick,u.name) AS seller_name FROM cards c JOIN users u ON u.id=c.owner WHERE c.list_price IS NOT NULL AND c.owner<>? AND c.h NOT IN ("+TOWER_CHAMP_IDS.join(",")+") ORDER BY c.listed_at DESC LIMIT 60").bind(me.id).all()).results;
  {const dh=HEROES.map((H,i)=>i).filter(i=>HEROES[i][4].dgc),seen=new Set(rows.map(r=>r.id));if(dh.length){const more=(await env.DB.prepare("SELECT c.*,COALESCE(u.nick,u.name) AS seller_name FROM cards c JOIN users u ON u.id=c.owner WHERE c.list_price IS NOT NULL AND c.owner<>? AND c.h IN ("+dh.join(",")+") AND c.h NOT IN ("+TOWER_CHAMP_IDS.join(",")+") ORDER BY c.listed_at DESC LIMIT 40").bind(me.id).all()).results;for(const r of more)if(!seen.has(r.id))rows.push(r)}}
  return {items:rows.map(r=>({id:r.id,card:pub(rowToCard(r)),price:r.list_price,seller:r.seller_name||"Игрок"}))};
}
/* Общие правила цены и комиссии используются рынком, заказами и обменами. */
const priceCap=c=>c?mktCap(c):1000;
const feeOf=price=>mktFee(price);
async function list(env,me,p){
  const price=Math.round(+p.price||0);if(!(price>=1&&price<=1e11))fail("Цена от 1 до 100 000 000 000 🪙");
  {const c=await env.DB.prepare("SELECT v,f,h FROM cards WHERE id=? AND owner=?").bind(p.id|0,me.id).first();if(c&&HEROES[c.h]?.[4]?.towerChamp)fail("Карта чемпиона — несгораемый трофей: рынок закрыт");const mx=priceCap(c);if(c&&price>mx)fail("Слишком дорого. Максимум для этой карточки — "+fmtD(mx)+" 🪙")}
  const r=await env.DB.prepare("UPDATE cards SET list_price=?,listed_at=? WHERE id=? AND owner=? AND list_price IS NULL AND away=0 AND room_id IS NULL AND h NOT IN ("+TOWER_CHAMP_IDS.join(",")+") AND NOT (f=4 AND sn='000010') AND (SELECT COUNT(*) FROM cards WHERE owner=? AND list_price IS NOT NULL)<?")
    .bind(price,Date.now(),p.id|0,me.id,me.id,MAX_LOTS).run();
  if(r.meta.changes!==1)fail("Карточку нельзя выставить: она в походе, уже на рынке, подарена (подарочные не продаются) или у тебя уже "+MAX_LOTS+" лотов");
  return {price};
}
async function unlist(env,me,p){
  const r=await env.DB.prepare("UPDATE cards SET list_price=NULL,listed_at=NULL WHERE id=? AND owner=? AND list_price IS NOT NULL").bind(p.id|0,me.id).run();
  if(r.meta.changes!==1)fail("Лот не найден");return {};
}
/* 📋 Заказы: игрок замораживает монеты и пишет «куплю такого воина»; любой, у кого он есть, продаёт в один клик. Монеты богатых уходят к обычным игрокам */
const ORD_MAX=5,ORD_MIN=1000,ordCap=c=>Math.max(20000,priceCap(c));   /* для заказов потолок мягче: минимум 20 000, чтобы за обычных воинов платили больше */
const ordOk=h=>h>=0&&h<HEROES.length&&isBase(h)&&!HEROES[h][4].hid&&!HEROES[h][4].sale&&!HEROES[h][4].collab;
async function ordList(env,me){const rows=(await env.DB.prepare("SELECT * FROM orders WHERE done=0 ORDER BY price DESC LIMIT 60").all()).results;
  const mineAll=(await env.DB.prepare("SELECT * FROM orders WHERE uid=? AND done=0 ORDER BY id DESC").bind(me.id).all()).results;
  const hs=[...new Set(rows.map(o=>o.h))];let my=[];if(hs.length)my=(await env.DB.prepare("SELECT id,h,f,v FROM cards WHERE owner=? AND list_price IS NULL AND away=0 AND room_id IS NULL AND part=0 AND h IN ("+hs.join(",")+")").bind(me.id).all()).results;
  const fit=o=>my.filter(c=>c.h===o.h&&(o.f<0||c.f===o.f)&&o.price<=ordCap({v:c.v,f:c.f,h:c.h})).map(c=>c.id);
  const view=o=>({id:o.id,h:o.h,f:o.f,price:o.price,name:o.name,mine:o.uid===me.id,can:o.uid===me.id?[]:fit(o)});
  const seen=new Set(rows.map(o=>o.id));return {items:rows.map(view),mine:mineAll.filter(o=>!seen.has(o.id)).map(view),max:ORD_MAX}}
async function ordAdd(env,me,p){const h=p.h|0,f=p.f==null||+p.f<0?-1:p.f|0,price=Math.round(+p.price||0);
  if(!ordOk(h))fail("Этого воина нельзя заказать");if(f>=0&&(!FIN[f]||FIN[f].excl||FIN[f].collab))fail("Такую отделку заказать нельзя");if(!(price>=ORD_MIN&&price<=1e10))fail("Цена от "+fmtD(ORD_MIN)+" 🪙");
  const n=((await env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE uid=? AND done=0").bind(me.id).first())||{}).n||0;if(n>=ORD_MAX)fail("Не больше "+ORD_MAX+" заказов одновременно");
  const pay=await env.DB.prepare("UPDATE users SET cash=cash-? WHERE id=? AND cash>=?").bind(price,me.id,price).run();if(pay.meta.changes!==1)fail("Не хватает монет: нужно "+fmtD(price)+" 🪙");
  await env.DB.prepare("INSERT INTO orders(uid,name,h,f,price,t) VALUES(?,?,?,?,?,?)").bind(me.id,await nameOf(env,me.id),h,f,price,Date.now()).run();return ordList(env,me)}
async function ordCancel(env,me,p){const o=await env.DB.prepare("SELECT * FROM orders WHERE id=? AND uid=? AND done=0").bind(p.id|0,me.id).first();if(!o)fail("Заказ не найден");
  const u=await env.DB.prepare("UPDATE orders SET done=2 WHERE id=? AND done=0").bind(o.id).run();if(u.meta.changes!==1)fail("Заказ уже выполнен");
  await env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=?").bind(o.price,me.id).run();return ordList(env,me)}
async function ordFill(env,me,p){const o=await env.DB.prepare("SELECT * FROM orders WHERE id=? AND done=0").bind(p.id|0).first();if(!o)fail("Этот заказ уже выполнили или отменили");if(o.uid===me.id)fail("Это твой заказ");
  const c=await env.DB.prepare("SELECT * FROM cards WHERE id=? AND owner=? AND list_price IS NULL AND away=0 AND room_id IS NULL AND part=0").bind(p.card|0,me.id).first();if(!c)fail("Эта карточка сейчас занята (рынок, поход или бой)");
  if(c.h!==o.h||(o.f>=0&&c.f!==o.f))fail("Карточка не подходит под заказ");if(c.f===4&&c.sn==="000010")fail("Подарочные карточки не продаются");if(FIN[c.f].excl)fail("Эту карточку продать нельзя");
  if(o.price>ordCap({v:c.v,f:c.f,h:c.h}))fail("Заказ дороже, чем можно продать эту карточку");
  {const st=JSON.parse(((await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(me.id).first())||{}).state||"{}");if(st.gsock&&st.gsock[c.id]&&st.gsock[c.id].length)fail("Сначала вынь гемы из этой карты")}
  const have=await env.DB.prepare("SELECT COUNT(*) AS n FROM cards WHERE owner=?").bind(o.uid).first();if(have.n>=await capUid(env,o.uid))fail("У заказчика заполнена коллекция — попробуй позже");
  const lock=await env.DB.prepare("UPDATE orders SET done=1,seller=?,card=? WHERE id=? AND done=0").bind(me.id,c.id,o.id).run();if(lock.meta.changes!==1)fail("Заказ уже выполнили");
  const mv=await env.DB.prepare("UPDATE cards SET owner=? WHERE id=? AND owner=? AND list_price IS NULL AND away=0 AND room_id IS NULL").bind(o.uid,c.id,me.id).run();
  if(mv.meta.changes!==1){await env.DB.prepare("UPDATE orders SET done=0,seller=NULL,card=NULL WHERE id=?").bind(o.id).run();fail("Карточка сейчас занята")}
  const fee=feeOf(o.price),got=Math.round(o.price*(1-fee)*100)/100;
  await env.DB.batch([env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=?").bind(got,me.id),env.DB.prepare("INSERT INTO sales(card,h,seller,buyer,buyer_name,price,got,t) VALUES(?,?,?,?,?,?,?,?)").bind(c.id,c.h,me.id,o.uid,o.name,o.price,got,Date.now())]);
  try{await notify(env,o.uid,"📋 Твой заказ выполнен! «"+HEROES[c.h][0]+"», "+FIN[c.f].k.toLowerCase()+" — уже в коллекции. Заплачено "+fmtD(o.price)+" 🪙","🎴 Смотреть")}catch(e){}
  delete topCache.feed;return {got,list:await ordList(env,me)}}
async function buy(env,me,p){
  const c=await env.DB.prepare("SELECT * FROM cards WHERE id=? AND list_price IS NOT NULL").bind(p.id|0).first();
  if(!c)fail("Этот лот уже купили или сняли");if(c.owner===me.id)fail("Это твой лот");
  if(HEROES[c.h]?.[4]?.towerChamp)fail("Карту чемпиона нельзя покупать или продавать");
  if(Math.abs(c.list_price-(+p.price||0))>.001)fail("Продавец изменил цену, обнови рынок");
  const have=await env.DB.prepare("SELECT COUNT(*) AS n FROM cards WHERE owner=?").bind(me.id).first();if(have.n>=await capUid(env,me.id))fail("Коллекция заполнена. Расширь место во вкладке «Карты»");
  const {u:bu}=await loadUser(env,me);
  const price=c.list_price,seller=c.owner;
  const take=await env.DB.prepare("UPDATE cards SET owner=?,list_price=NULL,listed_at=NULL WHERE id=? AND owner=? AND list_price=?").bind(me.id,c.id,seller,price).run();
  if(take.meta.changes!==1)fail("Этот лот уже купили");
  const payR=await env.DB.prepare("UPDATE users SET cash=cash-? WHERE id=? AND cash>=?").bind(price,me.id,price).run();
  if(payR.meta.changes!==1){await env.DB.prepare("UPDATE cards SET owner=?,list_price=?,listed_at=? WHERE id=? AND owner=?").bind(seller,price,Date.now(),c.id,me.id).run();fail("Не хватает денег")}
  const fee=feeOf(price),got=Math.round(price*(1-fee)*100)/100;
  if(price>=DTOP_MIN_PRICE){await dtopAdd(env,"trade",me.id,1);await dtopAdd(env,"trade",seller,1)}
  await env.DB.batch([env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=?").bind(got,seller),
    env.DB.prepare("INSERT INTO sales(card,h,seller,buyer,buyer_name,price,got,t) VALUES(?,?,?,?,?,?,?,?)").bind(c.id,c.h,seller,me.id,bu.nick||me.name,price,got,Date.now())]);
  await notify(env,seller,"💰 "+(bu.nick||me.name)+" купил твою карточку «"+HEROES[c.h][0]+"» за "+fmtD(price)+" 🪙"+". Тебе зачислено "+fmtD(got)+" 🪙"+" (минус "+Math.round(fee*100)+"% рынка)","Открыть игру");
  return {card:pub(rowToCard(Object.assign(c,{owner:me.id,list_price:null})))};
}

/* ---------- друзья ---------- */
/* 🏆 трофеи: победы в розыгрышах, турнирах, лотерее, войне кланов. k — уникальный ключ события */
async function trophyAdd(env,uid,k,ic,txt){try{await env.DB.prepare("INSERT OR IGNORE INTO trophies(uid,k,ic,txt,t) VALUES(?,?,?,?,?)").bind(uid,k,ic,txt,Date.now()).run()}catch(e){console.error("trophy",e&&e.message)}}
/* 🤝 «Братья по оружию»: карточка на двоих — пригласивший и приглашённый, когда оба открыли PAIR_N карточек */
const PAIR_N=20,PAIR_H=HEROES.findIndex(H=>H[4].bro);
async function pairList(env,me){const u=await env.DB.prepare("SELECT ref,COALESCE(json_extract(state,'$.nOp'),0) AS n FROM users WHERE id=?").bind(me.id).first()||{};
  const rows=(await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,COALESCE(json_extract(state,'$.nOp'),0) AS n FROM users WHERE ref=? ORDER BY created DESC LIMIT 60").bind(me.id).all()).results;
  if(u.ref){const r=await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,COALESCE(json_extract(state,'$.nOp'),0) AS n FROM users WHERE id=?").bind(u.ref).first();if(r){r.inv=1;rows.unshift(r)}}
  const got=new Set((await env.DB.prepare("SELECT other FROM pair_got WHERE uid=?").bind(me.id).all()).results.map(r=>r.other));
  return {need:PAIR_N,me:u.n|0,list:rows.map(r=>({uid:r.id,name:r.name||"Игрок",n:r.n|0,inv:r.inv?1:0,got:got.has(r.id)?1:0,ok:(u.n|0)>=PAIR_N&&(r.n|0)>=PAIR_N?1:0}))}}
async function pairGive(env,uid,other){const r=await env.DB.prepare("INSERT OR IGNORE INTO pair_got(uid,other,t) VALUES(?,?,?)").bind(uid,other,Date.now()).run();if(r.meta.changes!==1)return 0;
  for(let i=0;i<5;i++){const no=(((await env.DB.prepare("SELECT COUNT(*) AS n FROM cards WHERE h=?").bind(PAIR_H).first())||{}).n|0)+1+i;
    try{const c=await env.DB.prepare("INSERT INTO cards(owner,h,f,no,sn,nice,hue,v,stats,xp,wins,stars,created,how) VALUES(?,?,0,?,?,1,200,?,?,0,0,3,?,'pair') RETURNING id").bind(uid,PAIR_H,no,"ДР"+String(no).padStart(4,"0"),250000,JSON.stringify([450,450,450,450,450]),Date.now()).first();
      await env.DB.prepare("UPDATE pair_got SET card=? WHERE uid=? AND other=?").bind(c.id,uid,other).run();return c.id}catch(e){}}
  await env.DB.prepare("DELETE FROM pair_got WHERE uid=? AND other=?").bind(uid,other).run();fail("Не получилось выдать карточку — попробуй ещё раз")}
async function pairClaim(env,me,p){const o=Math.floor(+p.uid||0),L=await pairList(env,me),x=L.list.find(r=>r.uid===o);if(!x)fail("Это не твой друг по приглашению");if(x.got)fail("Карточка за этого друга уже получена");
  if(!x.ok)fail("Нужно, чтобы вы оба открыли по "+PAIR_N+" карточек");const id=await pairGive(env,me.id,o);const nm=await nameOf(env,me.id),on=await nameOf(env,o);
  await trophyAdd(env,me.id,"pair:"+o,"🤝","Братья по оружию с "+on);
  const back=await env.DB.prepare("SELECT 1 FROM pair_got WHERE uid=? AND other=?").bind(o,me.id).first();if(!back)try{await notify(env,o,"🤝 "+nm+" забрал карточку «Братья по оружию»! Твоя такая же ждёт тебя: Меню → 👥 Друзья.","🤝 Забрать")}catch(e){}
  try{await hypeAdd(env,me.id,"🤝 получил «Братья по оружию» вместе с "+on,1)}catch(e){}return {id}}
/* ⚔️ война кланов на выходных: суббота 00:00 — воскресенье 22:00 (Минск). Очки = открытые карточки участников. Топ-3 клана — сундуки каждому */
const CWW={prize:[["legend","⭐ Легендарный сундук"],["royal","👑 Королевский сундук"],["warrior","⚔️ Сундук воина"]]};
function cwWin(now){const d=new Date(now+TZ),dow=d.getUTCDay(),mon=(dow+6)%7,d0=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-mon)-TZ,start=d0+5*864e5,end=d0+6*864e5+22*36e5;return {wk:new Date(d0+TZ).toISOString().slice(0,10),start,end,on:now>=start&&now<end}}
async function cwGet(env,me){const now=Date.now(),W=cwWin(now),u=await env.DB.prepare("SELECT clan FROM users WHERE id=?").bind(me.id).first()||{};
  const top=(await env.DB.prepare("SELECT w.clan AS id,w.n,c.name FROM clan_ww w JOIN clans c ON c.id=w.clan WHERE w.wk=? ORDER BY w.n DESC LIMIT 10").bind(W.wk).all()).results;
  let my=null;if(u.clan){const r=await env.DB.prepare("SELECT n FROM clan_ww WHERE clan=? AND wk=?").bind(u.clan,W.wk).first();const n=r?r.n:0;const pl=((await env.DB.prepare("SELECT COUNT(*) AS c FROM clan_ww WHERE wk=? AND n>?").bind(W.wk,n).first())||{}).c+1;my={n,place:pl}}
  return {on:W.on?1:0,start:W.start,end:W.end,top,my,prize:CWW.prize.map(x=>x[1]),res:await kvGet(env,"cw_res:"+W.wk)}}
let cwwBusy=0;async function cwwTick(env){const now=Date.now(),W=cwWin(now);if(now<W.end||now>W.end+20*36e5||cwwBusy)return;const k="cw_res:"+W.wk;cwwBusy=1;try{
  const previous=await kvGet(env,k);
  if(previous){await cwwRecoverNovember22(env,W,previous);return}
  const top=(await env.DB.prepare("SELECT w.clan AS id,w.n,c.name FROM clan_ww w JOIN clans c ON c.id=w.clan WHERE w.wk=? AND w.n>0 ORDER BY w.n DESC LIMIT 3").bind(W.wk).all()).results;
  await kvSet(env,k,{top,t:now});
  for(let i=0;i<top.length;i++){const C=top[i],P=CWW.prize[i];const mem=await clanMembers(env,C.id);
    for(const m of mem){let details=null;try{const g=await doAction(env,{id:m.id,name:m.name},"grant",{item:P[0],pid:"cw:"+W.wk+":"+m.id},{grant:true});details=lootDetails(g.res)}catch(e){console.error("cw grant",e&&e.message)}
      await trophyAdd(env,m.id,"cw:"+W.wk,["🥇","🥈","🥉"][i],(i+1)+" место в войне кланов ("+C.name+")");
      if(details)try{await notify(env,m.id,["🥇","🥈","🥉"][i]+" Твой клан «"+C.name+"» занял "+(i+1)+" место в войне кланов выходных!\n\n🎁 "+P[1]+"\n\nЧто выпало:\n"+details,"🎁 Открыть игру")}catch(e){}}}
  if(top.length)try{await tgApi(env,"sendMessage",{chat_id:CHANNEL,text:"⚔️ ИТОГИ ВОЙНЫ КЛАНОВ ВЫХОДНЫХ!\n\n"+top.map((c,i)=>["🥇","🥈","🥉"][i]+" «"+c.name+"» — "+c.n+" карточек").join("\n")+"\n\nКаждый участник кланов-призёров уже получил сундук 🎁 В следующие выходные — новая война!\n\n👉 @VoinyEpohBot"})}catch(e){}
 }finally{cwwBusy=0}}
// The original run recorded trophies even if an individual chest grant failed.
async function cwwRecoverNovember22(env,W,result){
  if(W.wk!=="2026-11-16"||result.top?.length!==3||
    result.top.map(c=>c.n).join(",")!=="5479,2354,1667")return;
  const key="cw_recovered:"+W.wk;
  if(await kvGet(env,key))return;
  let granted=0;
  for(let i=0;i<result.top.length;i++){
    const clan=result.top[i];
    const label=(i+1)+" место в войне кланов ("+clan.name+")";
    const players=(await env.DB.prepare(
      "SELECT u.id,COALESCE(u.nick,u.name,'Игрок') AS name FROM trophies t JOIN users u ON u.id=t.uid WHERE t.k=? AND t.txt=?"
    ).bind("cw:"+W.wk,label).all()).results;
    if(!players.length)throw new Error("No recorded recipients for clan "+clan.id);
    for(const player of players){
      const {res}=await doAction(env,player,"grant",{item:CWW.prize[i][0],pid:"cw:"+W.wk+":"+player.id},{grant:true});
      if(!res.dup){
        granted++;
        try{await notify(env,player.id,"🎁 Восстановлена награда за войну кланов!\n\n"+CWW.prize[i][1]+"\nЧто выпало:\n"+lootDetails(res),"🎁 Открыть игру")}catch(e){}
      }
    }
  }
  await kvSet(env,key,{t:Date.now(),granted});
}
/* 👥 подписчики = кто добавил игрока в друзья. Живой подписчик — открыл от FOL.live карточек (против твинков) */
const FOL={live:10,tiers:[{n:10,ic:"📣",t:"Значок 📣 у ника + 10 прокруток",sp:10},{n:50,ic:"⭐",t:"Рамка «Звезда эпохи» + Королевский сундук",chest:"royal",frame:1},{n:100,ic:"🏅",t:"Титул «Легенда сообщества» + Легендарный сундук",chest:"legend",title:"Легенда сообщества"},{n:500,ic:"👑",t:"Титул «Икона эпох» + VIP Золото на 30 дней",vip:30,title:"Икона эпох"}]};
async function folCount(env,uid){return ((await env.DB.prepare("SELECT COUNT(*) AS n FROM friends f JOIN users u ON u.id=f.uid WHERE f.fid=? AND COALESCE(json_extract(u.state,'$.nOp'),0)>=?").bind(uid,FOL.live).first())||{}).n|0}
async function folTitle(env,uid){const g=(await env.DB.prepare("SELECT MAX(tier) AS m FROM fol_got WHERE uid=?").bind(uid).first()||{}).m;return g==null?null:{tier:g,ic:FOL.tiers[g].ic,title:FOL.tiers[g].title||"",frame:g>=1?1:0}}
async function folApi(env,me,a,p){
  if(a==="fol_info"){const n=await folCount(env,me.id),got=(await env.DB.prepare("SELECT tier FROM fol_got WHERE uid=?").bind(me.id).all()).results.map(r=>r.tier);return {n,live:FOL.live,tiers:FOL.tiers.map((T,i)=>({n:T.n,ic:T.ic,t:T.t,got:got.includes(i)?1:0,ok:n>=T.n?1:0}))}}
  if(a==="fol_claim"){const i=p.tier|0,T=FOL.tiers[i];if(!T)fail("Нет такой награды");const n=await folCount(env,me.id);if(n<T.n)fail("Нужно "+T.n+" живых подписчиков — у тебя "+n);
    const r=await env.DB.prepare("INSERT OR IGNORE INTO fol_got(uid,tier,t) VALUES(?,?,?)").bind(me.id,i,Date.now()).run();if(r.meta.changes!==1)fail("Награда уже получена");
    if(T.sp)await env.DB.prepare("UPDATE users SET gift_spins=gift_spins+? WHERE id=?").bind(T.sp,me.id).run();
    if(T.chest)try{await doAction(env,me,"grant",{item:T.chest,pid:"fol:"+me.id+":"+i},{grant:true})}catch(e){console.error("fol chest",e&&e.message)}
    if(T.vip){const u=await env.DB.prepare("SELECT vip_until,vip_t FROM users WHERE id=?").bind(me.id).first()||{},now=Date.now();await env.DB.prepare("UPDATE users SET vip_until=?,vip_t=? WHERE id=?").bind(Math.max(now,u.vip_until||0)+T.vip*864e5,Math.max(u.vip_t||0,2),me.id).run()}
    await trophyAdd(env,me.id,"fol:"+i,T.ic,T.n+" подписчиков");try{await hypeAdd(env,me.id,T.ic+" набрал "+T.n+" подписчиков!",1)}catch(e){}return {tier:i,t:T.t}}
  if(a==="fol_feed"){const rows=(await env.DB.prepare("SELECT h.t,h.uid,h.txt,COALESCE(u.nick,u.name) AS name FROM hype h JOIN friends f ON f.fid=h.uid AND f.uid=? JOIN users u ON u.id=h.uid WHERE h.uid>0 ORDER BY h.id DESC LIMIT 40").bind(me.id).all()).results;return {list:rows,now:Date.now()}}
  if(a==="fol_top")return await cached("foltop",120e3,async()=>({list:(await env.DB.prepare("SELECT f.fid AS uid,COUNT(*) AS n,COALESCE(x.nick,x.name) AS name FROM friends f JOIN users u ON u.id=f.uid JOIN users x ON x.id=f.fid WHERE COALESCE(json_extract(u.state,'$.nOp'),0)>=? GROUP BY f.fid ORDER BY n DESC LIMIT 30").bind(FOL.live).all()).results}));
  fail("Неизвестное действие")}
/* 📈 приз недели: больше всех новых живых подписчиков за неделю (пн–вс) — Легендарный сундук + пост в канале */
async function folWeekTick(env){const now=Date.now(),wk=mskWeek(now),prev=mskWeek(now-7*864e5),k="folwk:"+prev;if(new Date(now+TZ).getUTCDay()!==1||await kvGet(env,k))return;await kvSet(env,k,{t:now});
  const a=Date.parse(prev+"T00:00:00Z")-TZ,b=a+7*864e5;const w=await env.DB.prepare("SELECT f.fid AS uid,COUNT(*) AS n FROM friends f JOIN users u ON u.id=f.uid WHERE f.t>=? AND f.t<? AND COALESCE(json_extract(u.state,'$.nOp'),0)>=? GROUP BY f.fid ORDER BY n DESC LIMIT 1").bind(a,b,FOL.live).first();
  if(!w||w.n<3)return;const nm=await nameOf(env,w.uid);await kvSet(env,k,{t:now,uid:w.uid,n:w.n});
  try{await doAction(env,{id:w.uid,name:nm},"grant",{item:"legend",pid:"folwk:"+prev},{grant:true})}catch(e){}
  await trophyAdd(env,w.uid,"folwk:"+prev,"📈","Звезда недели: +"+w.n+" подписчиков");
  try{await notify(env,w.uid,"📈 Ты — звезда недели! +"+w.n+" новых подписчиков. Легендарный сундук уже открыт у тебя в игре 🎁","🎁 Открыть игру")}catch(e){}
  try{await tgApi(env,"sendMessage",{chat_id:CHANNEL,text:"📈 ЗВЕЗДА НЕДЕЛИ — "+nm+"!\n\n+"+w.n+" новых подписчиков за неделю. Награда: ⭐ Легендарный сундук.\n\nХочешь так же? Подписывайся на сильных игроков, зови друзей подписаться на тебя — и в следующий понедельник звездой станешь ты 🔥\n\n👉 @VoinyEpohBot"})}catch(e){}}
async function profile(env,p,me){
  const u=await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,state,pioneer,vip_until FROM users WHERE id=?").bind(Math.floor(+p.uid||0)).first();if(!u)fail("Игрок не найден");
  const cards=(await env.DB.prepare("SELECT * FROM cards WHERE owner=? ORDER BY v DESC LIMIT 3").bind(u.id).all()).results.map(r=>pub(rowToCard(r)));
  const have=await env.DB.prepare("SELECT COUNT(DISTINCT h) AS n FROM cards WHERE owner=? AND h IN ("+ALBUM.join(",")+")").bind(u.id).first();
  const gs=(await env.DB.prepare("SELECT id,k,no,shelf FROM gifts WHERE owner=?").bind(u.id).all()).results;
  if(me&&me.id!==u.id)await env.DB.prepare("UPDATE users SET gv=gv+1 WHERE id=?").bind(u.id).run();
  const gv=((await env.DB.prepare("SELECT gv FROM users WHERE id=?").bind(u.id).first())||{}).gv||0;
  const _st=JSON.parse(u.state||"{}");
  const tro=(await env.DB.prepare("SELECT ic,txt,t FROM trophies WHERE uid=? ORDER BY t DESC LIMIT 40").bind(u.id).all()).results;
  {const F=_st.fire||{};const b=F.best|0;[[100,"🔥","100 дней подряд в игре"],[30,"🔥","30 дней подряд в игре"],[7,"🔥","7 дней подряд в игре"]].some(([n,ic,x])=>{if(b>=n){tro.push({ic,txt:x});return true}});
   if(_st.eraAll)tro.push({ic:"🏛",txt:"Хранитель эпох — собрал все эпохи"});
   const dc=(await env.DB.prepare("SELECT h,f FROM cards WHERE owner=? AND (f=9 OR h IN ("+(DAY_SLOTS.concat([-1]).join(","))+")) LIMIT 30").bind(u.id).all()).results;
   try{await xhLoad(env)}catch(e){}const seen=new Set();for(const c of dc){const x=c.f===9?{ic:"👑",txt:"Набор фаната «Все Воины Эпох»"}:{ic:"🃏",txt:"Карта дня: "+HEROES[c.h][0]};if(!seen.has(x.txt)){seen.add(x.txt);tro.push(x)}}}
  const fol={n:await folCount(env,u.id),me:me&&me.id!==u.id?!!(await env.DB.prepare("SELECT 1 FROM friends WHERE uid=? AND fid=?").bind(me.id,u.id).first()):false,sub:((await env.DB.prepare("SELECT COUNT(*) AS n FROM friends WHERE uid=?").bind(u.id).first())||{}).n|0,t:await folTitle(env,u.id)};
  return {fol,fire:{n:(_st.fire||{}).last&&(_st.fire.last===today(Date.now())||_st.fire.last===yday(Date.now()))?(_st.fire.n|0):0,best:(_st.fire||{}).best|0,frame:_st.fireFrame?1:0,title:_st.fireTitle?1:0},tro,shN:_st.shelfX?15:SHELF_N,motto:_st.motto||"",pbg:_st.pbgOn||"",dfx:_st.dfxOn||"",name:u.name||"Игрок",pi:u.pioneer||0,vip:(u.vip_until||0)>Date.now()?1:0,wins:(JSON.parse(u.state||"{}").totalWins)||0,have:have.n,cards,uid:u.id,
    shelf:gs.filter(g=>g.shelf>0),gn:gs.length,gval:gs.reduce((a,g)=>a+giftVal(g.k),0),gv,grank:await giftRank(env,u.id)};
}
async function cardInfo(env,p){
  const r=await env.DB.prepare("SELECT c.*,COALESCE(u.nick,u.name) AS owner_name FROM cards c JOIN users u ON u.id=c.owner WHERE c.id=? AND c.owner>0").bind(p.id|0).first();
  if(!r)fail("Этой карточки больше нет в игре");return {card:pub(rowToCard(r)),name:r.owner_name||"Игрок",owner:r.owner};
}

/* ---------- мировой топ и лента выпадений ----------
   Списки общие для всех, поэтому держим их в памяти воркера 60 секунд, чтобы не нагружать базу. */
const BOARDS={worth:"worth",album:"album",wins:"wins",emp:"emp",glory:"glory"};
let topCache={};
async function cached(key,ms,fn){const c=topCache[key];if(c&&Date.now()-c.t<ms)return c.v;const v=await fn();topCache[key]={t:Date.now(),v};return v}
async function top(env,me,p){
  const S=await stateFor(env,me);   // заодно обновляет мои числа
  const kind=p.kind;
  if(kind==="cards"){
    const items=await cached("cards",60e3,async()=>(await env.DB.prepare("SELECT c.*,COALESCE(u.nick,u.name) AS owner_name,u.pioneer AS pi,u.vip_until AS vu FROM cards c JOIN users u ON u.id=c.owner WHERE c.owner>0 ORDER BY c.v DESC LIMIT 30").all()).results
      .map(r=>({uid:r.owner,name:r.owner_name||"Игрок",pi:r.pi||0,vip:(r.vu||0)>Date.now()?1:0,card:pub(rowToCard(r)),score:r.v})));
    return {res:{kind,items},S};
  }
  if(kind==="feed"){
    const big=HEROES.map((H,i)=>H[2]>=3?i:-1).filter(i=>i>=0).join(",");
    const items=await cached("feed",20e3,async()=>(await env.DB.prepare(`SELECT c.*,COALESCE(u.nick,u.name) AS owner_name FROM cards c JOIN users u ON u.id=c.owner WHERE c.owner>0 AND (c.f>=2 OR c.nice=1 OR c.h IN (${big})) ORDER BY c.id DESC LIMIT 20`).all()).results
      .map(r=>({uid:r.owner,name:r.owner_name||"Игрок",card:pub(rowToCard(r)),t:r.created,how:r.how||null})));
    return {res:{kind,items},S};
  }
  const col=BOARDS[kind];if(!col)fail("Нет такого рейтинга");
  const items=await cached(kind,60e3,async()=>{
    const rows=(await env.DB.prepare(`SELECT id,COALESCE(nick,name) AS name,pioneer AS pi,vip_until AS vu,${col} AS score,json_extract(state,'$.ava') AS ava,json_extract(state,'$.avfOn') AS avf,json_extract(state,'$.crest') AS crest FROM users WHERE ${col}>0 ORDER BY ${col} DESC LIMIT 50`).all()).results;
    const out=[];for(const r of rows){const b=await env.DB.prepare("SELECT * FROM cards WHERE owner=? ORDER BY v DESC LIMIT 1").bind(r.id).first();
      out.push({uid:r.id,name:r.name||"Игрок",pi:r.pi||0,vip:(r.vu||0)>Date.now()?1:0,score:r.score,ava:r.ava==null?null:+r.ava,avf:r.avf||null,crest:r.crest||null,card:b?pub(rowToCard(b)):null})}return out});
  const mine=await env.DB.prepare(`SELECT ${col} AS score FROM users WHERE id=?`).bind(me.id).first();
  const score=mine?mine.score:0;
  const rank=score>0?(await env.DB.prepare(`SELECT COUNT(*)+1 AS n FROM users WHERE ${col}>?`).bind(score).first()).n:null;
  return {res:{kind,items,me:{rank,score}},S};
}

/* ---------- ник: уникальный на всю игру. Большие и маленькие буквы, ё и е считаются одинаковыми ---------- */
const nickKey=n=>n.toLowerCase().replace(/ё/g,"е");
async function setNick(env,me,p){
  const n=checkNick(p.nick),{u}=await loadUser(env,me);
  if(u.nick===n)fail("Это уже твой ник");
  const cost=u.nick?NICK_COST:0;
  let r;try{r=await env.DB.prepare("UPDATE users SET nick=?,nick_key=?,cash=cash-? WHERE id=? AND cash>=?").bind(n,nickKey(n),cost,me.id,cost).run()}
  catch(e){if(/UNIQUE/i.test(String(e&&e.message||e)))fail("Ник «"+n+"» уже занят. Придумай другой");throw e}
  if(r.meta.changes!==1)fail("Смена ника стоит "+cost+" 🪙, не хватает монет");
  topCache={};let gift=0;if(!u.nick){try{await doAction(env,me,"tour_prize",{sp:3,cash:0},{tour:1});gift=3}catch(e){}}return {nick:n,cost,gift};
}

/* серии дней подряд: острова последовательных дней (d − номер строки одинаковый), mx — лучшая серия, cur — серия, которая длится до сегодня */
const STREAK_SQL="WITH dd AS (SELECT uid,d,d-ROW_NUMBER() OVER (PARTITION BY uid ORDER BY d) AS g FROM user_days), isl AS (SELECT uid,COUNT(*) AS len,MAX(d) AS last FROM dd GROUP BY uid,g), best AS (SELECT uid,MAX(len) AS mx,MAX(CASE WHEN last>=?1-1 THEN len ELSE 0 END) AS cur,COUNT(*) AS isl FROM isl GROUP BY uid)";
async function adminStats(env){
  const now=Date.now(),t0=(dayNum(now))*864e5-TZ,D=864e5,one=async(q,...a)=>(await env.DB.prepare(q).bind(...a).first())||{};
  const tot=await one("SELECT COUNT(*) AS n,SUM(ref IS NOT NULL) AS r,SUM(nick IS NOT NULL) AS nk FROM users");
  const nw=await one("SELECT SUM(created>=?) AS d0,SUM(created>=? AND created<?) AS d1,SUM(created>=?) AS w,SUM(created>=? AND ref IS NOT NULL) AS r0 FROM users WHERE seen>0 AND created>=?",t0,t0-D,t0,t0-6*D,t0,t0-6*D);
  const act=await one("SELECT SUM(seen>=?) AS d0,SUM(seen>=?) AS w FROM users WHERE seen>=?",t0,t0-6*D,t0-6*D);
  // возврат на второй день: игроки, пришедшие с 8 по 1 день назад (у них второй день уже прошёл)
  const ret=await one("SELECT COUNT(*) AS n,SUM(d1) AS d1,SUM(back) AS b FROM users WHERE seen>0 AND created>=? AND created<?",t0-8*D,t0-D);
  const days=[];for(let i=13;i>=0;i--)days.push(dayOf(now-i*D));
  const rows=(await env.DB.prepare(`SELECT day,k,n FROM stats WHERE day>=?`).bind(days[0]).all()).results;
  const by={};rows.forEach(r=>{(by[r.day]=by[r.day]||{})[r.k]=r.n});
  const sales=await one("SELECT COUNT(*) AS n,SUM(price) AS v FROM sales WHERE t>=?",t0);
  const cards=await one("SELECT COUNT(*) AS n FROM cards");
  const inv=(await env.DB.prepare("SELECT COALESCE(nick,name) AS name,refs FROM users WHERE refs>0 ORDER BY refs DESC LIMIT 5").all()).results;
  const T=by[days[13]]||{};
  let srcs=[];try{srcs=(await env.DB.prepare("SELECT v.code,COUNT(*) AS visits,SUM(u.src=v.code) AS fresh,SUM(u.src=v.code AND u.album>=1) AS c1,SUM(u.src=v.code AND u.nick IS NOT NULL) AS nk,SUM(u.src=v.code AND u.album>=3) AS act,SUM(u.src=v.code AND u.back=1) AS back FROM src_visits v LEFT JOIN users u ON u.id=v.uid GROUP BY v.code ORDER BY visits DESC LIMIT 40").all()).results}catch(e){}
  let x={};try{x=await adminStatsX(env,now,t0,D,days,by)}catch(e){console.error("statsX",e);x={err:String(e&&e.message||e)}}
  let streaks=[];try{streaks=(await env.DB.prepare(STREAK_SQL+" SELECT u.src AS code,COUNT(*) AS n,SUM(r.mx>=2) AS s2,SUM(r.mx>=3) AS s3,SUM(r.mx>=5) AS s5,SUM(r.mx>=7) AS s7,SUM(r.cur>=2) AS now2 FROM users u LEFT JOIN best r ON r.uid=u.id WHERE u.src IS NOT NULL GROUP BY u.src").bind(dayNum(now)).all()).results}catch(e){console.error("streaks",e)}
  let retC=[],nbF={},pathF={};try{const t14=(dayNum(Date.now())-14)*864e5-TZ;
    retC=(await env.DB.prepare("SELECT cd,COUNT(*) AS n,SUM(EXISTS(SELECT 1 FROM user_days x WHERE x.uid=u.id AND x.d=u.cd+1)) AS d1,SUM(EXISTS(SELECT 1 FROM user_days x WHERE x.uid=u.id AND x.d=u.cd+3)) AS d3,SUM(EXISTS(SELECT 1 FROM user_days x WHERE x.uid=u.id AND x.d=u.cd+7)) AS d7,SUM(COALESCE(json_extract(u.state,'$.nOp'),0)>=5) AS s5 FROM (SELECT id,state,CAST((created+?)/86400000 AS INTEGER) AS cd FROM users WHERE created>=?) u GROUP BY cd ORDER BY cd DESC").bind(TZ,t14).all()).results.map(r=>({...r,day:new Date(r.cd*864e5).toISOString().slice(5,10).split("-").reverse().join(".")}));
    for(const r of (await env.DB.prepare("SELECT COALESCE(json_extract(state,'$.nb.n'),0) AS k,COUNT(*) AS n FROM users WHERE seen>0 AND created>=? GROUP BY k").bind(t14).all()).results)nbF[r.k]=r.n;
    for(const r of (await env.DB.prepare("SELECT COALESCE(json_array_length(json_extract(state,'$.path.got')),0)+COALESCE(json_extract(state,'$.path.fin'),0) AS k,COUNT(*) AS n FROM users WHERE seen>0 AND created>=? GROUP BY k").bind(t14).all()).results)pathF[r.k]=r.n}catch(e){console.error("ret",e)}
  return {retC,nbF,pathF,x,streaks,srcs,players:tot.n||0,fromRef:tot.r||0,withNick:tot.nk||0,newToday:nw.d0||0,newYesterday:nw.d1||0,newWeek:nw.w||0,newRefToday:nw.r0||0,
    activeToday:act.d0||0,activeWeek:act.w||0,cohort:ret.n||0,d1:ret.d1||0,back:ret.b||0,
    today:{open:T.a_open||0,craft:T.a_craft||0,duel:(T.a_duel||0)+(T.a_fduel||0),boss:T.a_boss_hit||0,forge:T.a_forge||0,story:T.a_story||0,sales:sales.n||0,salesV:Math.round(sales.v||0)},
    cardsInGame:cards.n||0,inviters:inv,days:days.map(d=>({d,n:(by[d]||{}).new||0,a:(by[d]||{}).dau||0,o:(by[d]||{}).a_open||0}))};
}

/* расширенная статистика: звёзды, пропуск, Покорение, слияние, кланы, подарки, VIP */
async function adminStatsX(env,now,t0,D,days,by){const one=async(q,...a)=>(await env.DB.prepare(q).bind(...a).first())||{},all=async(q,...a)=>(await env.DB.prepare(q).bind(...a).all()).results;
  const PD="status IN ('paid','done') AND COALESCE(charge,'')<>'bal'";
  const st={all:await one(`SELECT COALESCE(SUM(stars),0) AS s,COUNT(*) AS n,COUNT(DISTINCT uid) AS u FROM payments WHERE ${PD}`),
    today:await one(`SELECT COALESCE(SUM(stars),0) AS s,COUNT(*) AS n,COUNT(DISTINCT uid) AS u FROM payments WHERE ${PD} AND COALESCE(paid,created)>=?`,t0),
    week:await one(`SELECT COALESCE(SUM(stars),0) AS s,COUNT(*) AS n,COUNT(DISTINCT uid) AS u FROM payments WHERE ${PD} AND COALESCE(paid,created)>=?`,t0-6*D),
    refund:await one("SELECT COALESCE(SUM(stars),0) AS s,COUNT(*) AS n FROM payments WHERE status='refund'"),
    items:await all(`SELECT item,COALESCE(SUM(stars),0) AS s,COUNT(*) AS n,SUM(COALESCE(paid,created)>=?) AS t FROM payments WHERE ${PD} GROUP BY item ORDER BY s DESC`,t0),
    top:await all(`SELECT p.uid,COALESCE(u.nick,u.name) AS name,SUM(p.stars) AS s,COUNT(*) AS n,MAX(COALESCE(p.paid,p.created)) AS last FROM payments p LEFT JOIN users u ON u.id=p.uid WHERE ${PD} GROUP BY p.uid ORDER BY s DESC LIMIT 15`),
    last:await all(`SELECT p.item,p.stars,COALESCE(p.paid,p.created) AS t,COALESCE(u.nick,u.name) AS name FROM payments p LEFT JOIN users u ON u.id=p.uid WHERE ${PD} ORDER BY p.id DESC LIMIT 12`)};
  const stD=[];for(const d of days.slice(-14)){const a=Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10))-TZ;stD.push({d,s:(await one(`SELECT COALESCE(SUM(stars),0) AS s FROM payments WHERE ${PD} AND COALESCE(paid,created)>=? AND COALESCE(paid,created)<?`,a,a+D)).s||0})}
  const sn=passSeason(now),J="json_extract(state,",T=by[days[days.length-1]]||{};
  const pass=await one(`SELECT COUNT(*) AS n,SUM(${J}'$.pass.prem')=?) AS prem,AVG(MIN(30,${J}'$.pass.xp')/${PASS.xp})) AS lv,SUM(${J}'$.pass.xp')>=${PASS.xp*10}) AS l10,SUM(${J}'$.pass.xp')>=${PASS.xp*20}) AS l20,SUM(${J}'$.pass.xp')>=${PASS.xp*30}) AS l30,SUM(${J}'$.pass.xp')>0) AS act FROM users WHERE ${J}'$.pass.s')=?`,sn,sn);
  const passQ=await one(`SELECT SUM(json_array_length(${J}'$.pass.q'))) AS q,SUM(${J}'$.pass.d')=?) AS dn FROM users WHERE ${J}'$.pass.s')=?`,mskDay(now),sn);
  const conq=await one(`SELECT SUM(${J}'$.conq.c')>0) AS n,MAX(${J}'$.conq.c')) AS mx,AVG(${J}'$.conq.c')) AS av,SUM(${J}'$.conq.c')>=8) AS ch1,SUM(${J}'$.conq.c')>=16) AS ch2,SUM(${J}'$.conq.c')>=24) AS ch3,SUM(${J}'$.conq.c')>=32) AS ch4,SUM(${J}'$.conq.c')>=40) AS ch5 FROM users WHERE ${J}'$.conq.c') IS NOT NULL`);
  const conqTop=await all(`SELECT COALESCE(nick,name) AS name,${J}'$.conq.c') AS c FROM users WHERE ${J}'$.conq.c')>0 ORDER BY c DESC LIMIT 5`);
  const wel=await one(`SELECT SUM(${J}'$.wel')=1) AS got,SUM(${J}'$.wel')=0) AS wait FROM users`);
  const stars=await one("SELECT SUM(stars>0) AS n,SUM(stars) AS s FROM cards WHERE owner>0");
  const clans=await one("SELECT COUNT(*) AS n FROM clans"),inClan=await one("SELECT COUNT(*) AS n FROM users WHERE clan>0"),
    clanHits=await one("SELECT COALESCE(SUM(dmg),0) AS d,COUNT(*) AS u FROM clan_hits WHERE week=?",mskWeek(now)),clanToday=await one("SELECT COALESCE(SUM(n),0) AS n FROM clan_hits WHERE day=?",mskDay(now));
  const gifts=await all("SELECT how,COUNT(*) AS n FROM gifts GROUP BY how"),giftSent=await one("SELECT COUNT(*) AS n FROM gifts WHERE from_uid IS NOT NULL AND from_uid>0");
  const vip=await one("SELECT SUM(vip_until>?) AS n,SUM(vip_until>? AND vip_t=3) AS d,SUM(vip_until>? AND vip_t=2) AS g FROM users",now,now,now),golem=await one("SELECT SUM(golem_until>?) AS n FROM users",now);
  const cnt=k=>T["a_"+k]||0,wk=k=>days.slice(-7).reduce((a,d)=>a+((by[d]||{})["a_"+k]||0),0);
  /* дракон: яйца, вылупившиеся, породы, стадии, снаряжение, казино, звёзды */
  const dg={n:0,today:0,week:0,br:DG_BREED.map(()=>0),stg:DG_STAGE.map(()=>0),lv:0,maxLv:0,pow:0,maxPow:0,items:DG_R.map(()=>0),eq:0,set5:0,set3:0,named:0,hungry:0,sh:0,ap:0,casG:0,casA:0,casItems:0,up:0};
  for(const r of await all("SELECT state FROM users WHERE dg_pow>0")){let D=null;try{D=JSON.parse(r.state||"{}").dg}catch(e){}if(!D)continue;
    dg.n++;if((D.t||0)>=t0)dg.today++;if((D.t||0)>=t0-6*864e5)dg.week++;dg.br[D.b]=(dg.br[D.b]||0)+1;dg.stg[dgStage(D.lv)]++;dg.lv+=D.lv;dg.maxLv=Math.max(dg.maxLv,D.lv);
    const p=dgPower(D);dg.pow+=p;dg.maxPow=Math.max(dg.maxPow,p);(D.inv||[]).forEach(it=>{dg.items[it.r]++;if(it.c==="cas")dg.casItems++;dg.up+=it.lv||0});dg.eq+=dgEq(D).length;
    const sb=dgSetBonus(dgEq(D));if(sb.n>=5)dg.set5++;else if(sb.n>=3)dg.set3++;if(D.name)dg.named++;if(dgSat(D,now)<DG.hungry)dg.hungry++;dg.sh+=D.sh||0;dg.ap+=D.ap||0;dg.casG+=D.cg||0;dg.casA+=D.ca||0}
  const fr=await all("SELECT ref,COUNT(*) AS n FROM users WHERE ref IS NOT NULL AND ref>0 AND created>=? AND COALESCE(json_extract(state,'$.nOp'),0)>=? GROUP BY ref",DG.since,DG.frSpins);
  const hatchedIds=new Set((await all("SELECT id FROM users WHERE dg_pow>0")).map(x=>x.id));
  const egg={f1:fr.filter(x=>x.n===1).length,f2:fr.filter(x=>x.n===2).length,f3:fr.filter(x=>x.n>=3).length,ready:fr.filter(x=>x.n>=3&&!hatchedIds.has(x.ref)).length};
  const dgPay=await all(`SELECT json_extract(p,'$.k') AS k,COALESCE(SUM(stars),0) AS s,COUNT(*) AS n,SUM(COALESCE(paid,created)>=?) AS t FROM payments WHERE item='dg' AND status IN ('paid','done') GROUP BY k`,t0);
  const dgTop=(await all("SELECT COALESCE(nick,name) AS name,dg_pow AS pow,json_extract(state,'$.dg.lv') AS lv,json_extract(state,'$.dg.b') AS b,json_extract(state,'$.dg.name') AS dn FROM users WHERE dg_pow>0 ORDER BY dg_pow DESC LIMIT 7"));
  const dgAct=Object.fromEntries(["dg_hatch","dg_tap","dg_feed","dg_nest","dg_gift","dg_open","dg_equip","dg_up","dg_dis","dg_name"].map(k=>[k,{t:cnt(k),w:wk(k)}]));
  const bal=await one("SELECT COALESCE(SUM(star_bal),0) AS s,SUM(star_bal>0) AS n FROM users"),balSpent=await one("SELECT COALESCE(SUM(stars),0) AS s,COUNT(*) AS n FROM payments WHERE charge='bal' AND status IN ('paid','done')");
  return {bal:{left:bal.s||0,users:bal.n||0,spent:balSpent.s||0,buys:balSpent.n||0},stars:st,starsDays:stD,season:{...pass,no:sn+1,name:passTheme(sn).n,end:passEnd(sn),quests:passQ.q||0,questDay:passQ.dn||0},
    conq:{...conq,top:conqTop,today:cnt("conq_fight"),week:wk("conq_fight")},fuse:{today:cnt("fuse"),week:wk("fuse"),starred:stars.n||0,stars:stars.s||0,forge:cnt("forge")},
    wel:{got:wel.got||0,wait:wel.wait||0},clans:{n:clans.n||0,members:inClan.n||0,dmg:clanHits.d||0,hitters:clanHits.u||0,hitsToday:clanToday.n||0},
    gifts:Object.fromEntries(gifts.map(g=>[g.how||"?",g.n])),giftSent:giftSent.n||0,vip:{n:vip.n||0,diamond:vip.d||0,gold:vip.g||0,golem:golem.n||0},
    today:{case:cnt("cas_case"),slot:cnt("cas_slot"),hl:cnt("cas_hl_go"),ex:cnt("ex_runes"),passClaim:cnt("pass_claim"),era:cnt("era_claim")},
    dg:{...dg,egg,pay:dgPay,top:dgTop,act:dgAct,twins:(await one("SELECT COUNT(*) AS n FROM cards WHERE f=?",DUO_F)).n||0,newCards:(await one("SELECT COUNT(*) AS n FROM cards WHERE h>=46 AND h<66")).n||0,caps:await one(`SELECT SUM(${J}'$.capC')=1) AS c,SUM(COALESCE(${J}'$.capS'),0)) AS s FROM users`)}};
}

/* ---------- бои с настоящими игроками ---------- */
/* «на интерес»: любая карточка похожей редкости.
   «на карточку»: ищем включившего ставки игрока с картой 0,25×–4× моей; если его нет, rules.js создаёт бота-карточку близкой редкости. */
async function recoveryOpponent(env,me,id){
  const f=await env.DB.prepare("SELECT * FROM fights WHERE def=? AND id=? AND stake=1 AND took=1 AND w>l AND t>?").bind(me.id,Number(id),Date.now()-3*864e5).first();
  if(!f)fail("Нет проигранной карты для этого реванша");
  const recovery="fight:recovery:"+f.id;
  if(await kvGet(env,recovery))fail("Карта по этому бою уже возвращена");
  const c=await env.DB.prepare("SELECT c.*,COALESCE(u.nick,u.name) AS owner_name FROM cards c JOIN users u ON u.id=c.owner WHERE c.id=? AND c.owner=? AND c.list_price IS NULL AND c.away=0 AND c.room_id IS NULL").bind(f.def_card,f.att).first();
  if(!c||stakeProtected(rowToCard(c)))fail("У соперника нет этой карты или она недоступна для боя");
  return {card:pub(rowToCard(c)),name:c.owner_name||"Игрок",owner:c.owner,recovery};
}
async function pickOpponent(env,me,p,stake){
  const row=async(sql,...a)=>env.DB.prepare(sql).bind(...a).first();
  const mine=await row("SELECT h,v FROM cards WHERE id=? AND owner=?",p.id|0,me.id);if(!mine)return null;
  let SEL="SELECT c.*,COALESCE(u.nick,u.name) AS owner_name FROM cards c JOIN users u ON u.id=c.owner WHERE c.owner>0 AND c.owner<>? AND c.list_price IS NULL AND c.away=0 AND c.room_id IS NULL AND c.f<>5 AND NOT (c.f=4 AND c.sn='000010') AND c.part=0";   // «Основатель» в боях не участвует
  const args=[me.id];
  if(stake){SEL+=" AND c.f<>? AND u.stake=1 AND c.v BETWEEN ? AND ? AND (SELECT COUNT(*) FROM cards x WHERE x.owner=c.owner)<COALESCE(json_extract(u.state,'$.capOld'),?)+(CASE COALESCE(json_extract(u.state,'$.castle'),0) "+CASTLE.map((x,i)=>"WHEN "+(i+1)+" THEN "+castleSlots(i+1)).join(" ")+" ELSE 0 END)+"+SLOT_STEP+"*MIN(1,COALESCE(json_extract(u.state,'$.capC'),0))+"+SLOT_STAR.n+"*MIN("+SLOT_STAR.max+",COALESCE(json_extract(u.state,'$.capS'),0))";args.push(BIRTHDAY_PRINT_F,mine.v*.25,mine.v*4,CAP)}
  let r=null;
  if(p.rematch)r=await row(SEL+" AND c.id=?",...args,p.rematch|0);
   if(!r){if(!stake&&Math.random()<.2)return null;   // для «на интерес» иногда отдаём выбор бота rules.js
    const t=HEROES[mine.h][2],hs=stake?HEROES.map((H,i)=>H[4].fan?-1:i).filter(i=>i>=0).join(","):HEROES.map((H,i)=>Math.abs(H[2]-t)<=1?i:-1).filter(i=>i>=0).join(",");
    const mm=await cached("cardids",60e3,async()=>(await env.DB.prepare("SELECT MIN(id) AS a,MAX(id) AS b FROM cards").first())||{});
    const start=Math.floor((mm.a||0)+Math.random()*((mm.b||0)-(mm.a||0)+1));
    r=await row(SEL+` AND c.h IN (${hs}) AND c.id>=? ORDER BY c.id LIMIT 1`,...args,start)||await row(SEL+` AND c.h IN (${hs}) AND c.id<? ORDER BY c.id DESC LIMIT 1`,...args,start)}
  if(!r)return null;
  return {card:pub(rowToCard(r)),name:r.owner_name||"Игрок",owner:r.owner};
}
async function logFight(env,me,myCardId,opp,res,stake){
  try{const u=await env.DB.prepare("SELECT COALESCE(nick,name) AS n FROM users WHERE id=?").bind(me.id).first();
    const fight=await env.DB.prepare("INSERT INTO fights(att,att_name,att_card,att_h,def,def_card,def_h,w,l,t,stake,took) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id")
      .bind(me.id,(u&&u.n)||me.name,myCardId|0,res.me.h,opp.owner,opp.card.id,opp.card.h,res.w,res.l,Date.now(),stake?1:0,(res.gotCard||res.lostCard)?1:0).first();
    // защитнику: не чаще раза в 30 минут, чтобы не заспамить
    const d=await env.DB.prepare("UPDATE users SET att_note=? WHERE id=? AND pm=1 AND att_note<?").bind(Date.now(),opp.owner,Date.now()-30*60e3).run();
    if(d.meta.changes===1){const H=HEROES[opp.card.h][0],att=(u&&u.n)||me.name,took=stake&&(res.gotCard||res.lostCard);
      const txt=res.w>res.l?(took?"⚔️ "+att+" победил твоего воина «"+H+"» в бою на карточку и забрал его!":"⚔️ "+att+" напал на твоего воина «"+H+"» и победил "+res.w+":"+res.l+"!")
        :res.w<res.l?(took?"🛡 Твой «"+H+"» отбился от "+att+" и забрал его карточку!":"🛡 Твой «"+H+"» отбился от "+att+" "+res.l+":"+res.w+"!"):"⚔️ Ничья с "+att+": твой «"+H+"» устоял";
      await notify(env,opp.owner,txt+"\n\nОтветь реваншем 👇","⚔️ Реванш",PAGE+"?startapp="+(stake&&res.gotCard&&fight?.id?"rv_"+fight.id:"c_"+(myCardId|0)))}
  }catch(e){console.error("fight",e)}
}

/* ---------- общий чат ----------
   Писать можно только с ником. Ссылки запрещены, мат закрывается звёздочками, не чаще раза в 3 секунды. */
const CHAT_BAD=/(?<![а-яёa-z])(х[уy][йеёяию]\S*|п[иi]зд\S*|[её]б[аеуы]\S*|бля\S*|сук[аи]\S*|муд[ао]\S*|пид[оа]р\S*|гандон\S*|шлюх\S*|залуп\S*|fuck\S*|shit\S*|bitch\S*)/gi;
const CHAT_LINK=/(https?:\/\/|www\.|t\.me\/|telegram\.(me|dog)|\.(ru|com|net|org|me|io|gg|xyz|su|by|ua|info|site|online)\b)/i;
async function chatGet(env,p){
  const rows=(await env.DB.prepare("SELECT c.id,c.uid,c.name,c.text,c.t,COALESCE(u.pioneer,0) AS pi,CASE WHEN u.vip_until>? THEN 1 ELSE 0 END AS vip,(SELECT MAX(tier) FROM fol_got g WHERE g.uid=c.uid) AS ft FROM chat c LEFT JOIN users u ON u.id=c.uid WHERE c.id>? ORDER BY c.id DESC LIMIT 60").bind(Date.now(),p.after|0).all()).results.reverse();
  const K=await kingCur(env);let pin=await cached("chatpin",15e3,()=>kvGet(env,"chat_pin"));if(pin&&pin.until&&pin.until<Date.now())pin=null;return {items:rows.map(r=>Object.assign(r,{a:isAdmin(env,r.uid)?1:0,k:K&&K.uid===r.uid?1:0})),pin:pin&&pin.text?pin:null};
}
/* 💬 чат клана и 🔍 поиск игроков */
async function socApi(env,me,a,p){const now=Date.now();
  if(a==="pl_find"){const q=String(p.q||"").trim().replace(/^@/,"").slice(0,30);if(q.length<2)fail("Напиши хотя бы 2 буквы ника");const k=nickKey(q.replace(/\s+/g,"_"))||q.toLowerCase();
    const L=(await env.DB.prepare("SELECT id,nick,vip_until,(SELECT COUNT(*) FROM cards c WHERE c.owner=u.id) AS n FROM users u WHERE nick_key LIKE ? ORDER BY (nick_key=?) DESC,seen DESC LIMIT 12").bind(k+"%",k).all()).results;
    return {list:L.map(u=>({uid:u.id,name:u.nick,vip:(u.vip_until||0)>now?1:0,n:u.n||0}))}}
  const u=await env.DB.prepare("SELECT clan,nick,muted FROM users WHERE id=?").bind(me.id).first();if(!u||!u.clan)fail("Ты не в клане");
  if(a==="cm_get"){const after=Math.max(0,p.after|0);const L=(await env.DB.prepare("SELECT id,uid,name,text,t FROM clan_msg WHERE clan=? AND id>? ORDER BY id DESC LIMIT 60").bind(u.clan,after).all()).results.reverse();return {list:L,me:me.id}}
  if(a==="cm_send"){if(!u.nick)fail("Чтобы писать, выбери ник во вкладке «Топ»");if((u.muted||0)>now)fail("Тебе запрещено писать в чат ещё "+Math.ceil((u.muted-now)/36e5)+" ч");
    let t=String(p.text||"").replace(/\s+/g," ").trim();if(!t)fail("Пустое сообщение");if(t.length>200)fail("Не длиннее 200 символов");if(CHAT_LINK.test(t))fail("Ссылки в чате запрещены");t=t.replace(CHAT_BAD,m=>"*".repeat(m.length));
    const last=await env.DB.prepare("SELECT t FROM clan_msg WHERE uid=? ORDER BY id DESC LIMIT 1").bind(me.id).first();if(last&&now-last.t<2000)fail("Не так быстро");
    await env.DB.prepare("INSERT INTO clan_msg(clan,uid,name,text,t) VALUES(?,?,?,?,?)").bind(u.clan,me.id,u.nick,t,now).run();return {ok:1}}
  fail("Неизвестное действие")}
async function chatSend(env,me,p){
  const {u}=await loadUser(env,me);
  if(!u.nick)fail("Чтобы писать в чат, выбери ник во вкладке «Топ»");
  if((u.muted||0)>Date.now())fail("Тебе запрещено писать в чат ещё "+Math.ceil((u.muted-Date.now())/36e5)+" ч");
  let t=String(p.text||"").replace(/\s+/g," ").trim();
  if(!t)fail("Пустое сообщение");if(t.length>200)fail("Не длиннее 200 символов");
  if(CHAT_LINK.test(t))fail("Ссылки в чате запрещены");
  t=t.replace(CHAT_BAD,m=>"*".repeat(m.length));
  const last=await env.DB.prepare("SELECT t FROM chat WHERE uid=? ORDER BY id DESC LIMIT 1").bind(me.id).first();
  if(last&&Date.now()-last.t<3000)fail("Не так быстро");
  await env.DB.prepare("INSERT INTO chat(uid,name,text,t) VALUES(?,?,?,?)").bind(me.id,u.nick,t,Date.now()).run();
  delete topCache.chatlast;
  if(Math.random()<.05)await env.DB.prepare("DELETE FROM chat WHERE id<(SELECT MAX(id)-500 FROM chat)").run();
  return chatGet(env,p);
}
async function chatAdmin(env,me,a,p){
  if(!isAdmin(env,me.id))fail("Нет доступа");
  if(a==="chat_del"){await env.DB.prepare("DELETE FROM chat WHERE id=?").bind(p.id|0).run();return {}}
  if(a==="chat_pin"){let P;if(p.id){const m=await env.DB.prepare("SELECT id,name,text,t FROM chat WHERE id=?").bind(p.id|0).first();if(!m)fail("Сообщение не найдено");P={id:m.id,name:m.name,text:m.text,t:m.t}}else{const t=String(p.text||"").replace(/\s+/g," ").trim().slice(0,300);if(!t)fail("Пустое сообщение");P={id:0,name:"Администрация",text:t,t:Date.now()}}
    await kvSet(env,"chat_pin",P);delete topCache.chatpin;return {pin:P}}
  if(a==="chat_unpin"){await kvSet(env,"chat_pin",{});delete topCache.chatpin;return {pin:null}}
  const h=Math.max(0,Math.min(24*30,+p.hours||24));
  await env.DB.prepare("UPDATE users SET muted=? WHERE id=?").bind(h?Date.now()+h*36e5:0,Math.floor(+p.uid||0)).run();
  if(h)await env.DB.prepare("DELETE FROM chat WHERE uid=?").bind(Math.floor(+p.uid||0)).run();
  return {};
}

/* ---------- арена: живые бои игрок против игрока ----------
   Оба игрока (и зрители) раз в секунду спрашивают состояние комнаты. Сервер сам двигает фазы по времени:
   open → p0 (выбирает создатель) → s0 (показ раунда 1) → p1 (выбирает соперник) → s1 → s2 (случайный раунд) → done.
   Не выбрал за 20 секунд — выбор делается автоматически, поэтому бой всегда доходит до конца. */
const PICK_MS=20e3, FIRST_PICK_MS=30e3, SHOW_MS=4200, OPEN_MS=15*60e3, LIVE=["p0","s0","p1","s1","s2"];
const rj=(s,d)=>{try{return JSON.parse(s)}catch(e){return d}};
async function nameOf(env,uid){const u=await env.DB.prepare("SELECT COALESCE(nick,name) AS n FROM users WHERE id=?").bind(uid).first();return (u&&u.n)||"Игрок"}
async function roomSave(env,r,patch){const keys=Object.keys(patch);
  const q=await env.DB.prepare(`UPDATE rooms SET ${keys.map(k=>k+"=?").join(",")},ver=ver+1,updated=? WHERE id=? AND ver=?`).bind(...keys.map(k=>patch[k]),Date.now(),r.id,r.ver).run();
  return q.meta.changes===1}
const roundOf=(r,s)=>{const hc=rj(r.hc),gc=rj(r.gc);return {s,h:eff(hc,s),g:eff(gc,s)}};
async function roomAdvance(env,r){
  for(let i=0;i<8&&r;i++){const now=Date.now(),picks=rj(r.picks,[]),rounds=rj(r.rounds,[]);let patch=null;
    if(r.phase==="open"&&now-r.created>OPEN_MS)patch={phase:"cancel"};
    else if(r.phase==="p0"&&now>r.until){const s=aiPick(rj(r.hc),[]);patch={picks:JSON.stringify([s]),rounds:JSON.stringify([roundOf(r,s)]),phase:"s0",until:now+SHOW_MS}}
    else if(r.phase==="s0"&&now>r.until)patch={phase:"p1",until:now+PICK_MS};
    else if(r.phase==="p1"&&now>r.until){const s=aiPick(rj(r.gc),picks);patch={picks:JSON.stringify([...picks,s]),rounds:JSON.stringify([...rounds,roundOf(r,s)]),phase:"s1",until:now+SHOW_MS}}
    else if(r.phase==="s1"&&now>r.until){const s=rndPick(picks);patch={picks:JSON.stringify([...picks,s]),rounds:JSON.stringify([...rounds,roundOf(r,s)]),phase:"s2",until:now+SHOW_MS+800}}
    else if(r.phase==="s2"&&now>r.until)patch={phase:"done"};
    if(!patch)break;
    await roomSave(env,r,patch);r=await env.DB.prepare("SELECT * FROM rooms WHERE id=?").bind(r.id).first()}
  if(r&&(r.phase==="done"||r.phase==="cancel")&&!r.applied)await roomFinish(env,r);
  return r}
/* итог применяется ровно один раз */
async function roomFinish(env,r){
  const t=await env.DB.prepare("UPDATE rooms SET applied=1 WHERE id=? AND applied=0").bind(r.id).run();if(t.meta.changes!==1)return;
  await env.DB.prepare("UPDATE cards SET room_id=NULL WHERE room_id=?").bind(r.id).run();
  if(r.phase!=="done")return;
  const rounds=rj(r.rounds,[]),w=rounds.filter(x=>x.h>x.g).length,l=rounds.filter(x=>x.g>x.h).length;
  const hc=rj(r.hc),gc=rj(r.gc);let hres="d",gres="d";if(w>l){hres="w";gres="l"}else if(l>w){hres="l";gres="w"}
  if(r.mode&&w!==l){const win=w>l?r.host:r.guest,lose=w>l?r.guest:r.host,card=w>l?gc.id:hc.id;
    await env.DB.prepare("UPDATE cards SET owner=? WHERE id=? AND owner=? AND list_price IS NULL").bind(win,card,lose).run()}
  for(const [uid,id,res] of [[r.host,hc.id,hres],[r.guest,gc.id,gres]])
    {try{await doAction(env,{id:uid,name:await nameOf(env,uid)},"pvp_result",{id,res},{pvp:true});dtopLast.delete(uid);await dtopAdd(env,"fight",uid,1)}catch(e){console.error("pvp_result",e)}
     try{await tkAct(env,uid,"duel",r.mode?3:2)}catch(e){}}
  topCache={};
}
function roomView(r,uid){
  const role=uid===r.host?"host":uid===r.guest?"guest":null,hc=rj(r.hc),gc=r.gc?rj(r.gc):null;
  const card=(c,mine)=>{if(!c)return null;const p=pub(c);if(!mine){p.stats=null;p.v=Math.round(p.v)}return p};
  const rounds=rj(r.rounds,[]),w=rounds.filter(x=>x.h>x.g).length,l=rounds.filter(x=>x.g>x.h).length;
  return {id:r.id,mode:r.mode,priv:r.priv,code:role==="host"?r.code:undefined,phase:r.phase,left:Math.max(0,r.until-Date.now()),role,
    host:{uid:r.host,name:r.host_name,card:card(hc,role==="host")},guest:r.guest?{uid:r.guest,name:r.guest_name,card:card(gc,role==="guest")}:null,
    picks:rj(r.picks,[]),rounds,result:r.phase==="done"?{w,l}:null}}
async function myRoom(env,uid){return env.DB.prepare("SELECT * FROM rooms WHERE (host=? OR guest=?) AND phase IN ('open','p0','s0','p1','s1','s2') ORDER BY id DESC LIMIT 1").bind(uid,uid).first()}
async function arenaCard(env,me,id){
  const c=await env.DB.prepare("SELECT * FROM cards WHERE id=? AND owner=? AND list_price IS NULL AND away=0 AND room_id IS NULL").bind(id|0,me.id).first();
  if(!c)fail("Эту карточку нельзя взять в бой: она на рынке, в походе или уже в бою");if(FIN[c.f]&&FIN[c.f].excl)fail("«Основатель» — трофей, в боях не участвует");if(c.part)fail("Половинка не воюет. Собери целого воина");return withGems(env,me.id,rowToCard(c))}
async function arena(env,me,a,p){
  const now=Date.now();
  if(a==="arena_list"){
    // чистим брошенные и доигрываем зависшие комнаты
    for(const r of (await env.DB.prepare("SELECT * FROM rooms WHERE (phase='open' AND created<?) OR (phase IN ('p0','s0','p1','s1','s2') AND until<?) OR (phase IN ('done','cancel') AND applied=0) LIMIT 10").bind(now-OPEN_MS,now-1000).all()).results)await roomAdvance(env,r);
    const open=(await env.DB.prepare("SELECT * FROM rooms WHERE phase='open' AND priv=0 AND created>? ORDER BY id DESC LIMIT 30").bind(now-OPEN_MS).all()).results;
    const live=(await env.DB.prepare("SELECT * FROM rooms WHERE phase IN ('p0','s0','p1','s1','s2') ORDER BY id DESC LIMIT 15").all()).results;
    const mine=await myRoom(env,me.id);
    return {open:open.map(r=>roomView(r,me.id)),live:live.map(r=>roomView(r,me.id)),mine:mine?mine.id:null}}
  if(a==="room_create"){
    const cur=await myRoom(env,me.id);if(cur)fail("У тебя уже есть бой на арене");
    const c=await arenaCard(env,me,p.id),mode=p.mode?1:0,priv=p.priv?1:0;
    if(mode&&stakeProtected(c))fail("Эту карточку нельзя поставить в бою на карту");
    const code=Math.random().toString(36).slice(2,8);
    const ins=await env.DB.prepare("INSERT INTO rooms(code,priv,mode,host,host_name,hc,phase,until,created,updated) VALUES(?,?,?,?,?,?,'open',0,?,?)").bind(code,priv,mode,me.id,await nameOf(env,me.id),JSON.stringify(c),now,now).run();
    const r=await env.DB.prepare("SELECT * FROM rooms WHERE host=? ORDER BY id DESC LIMIT 1").bind(me.id).first();
    const lock=await env.DB.prepare("UPDATE cards SET room_id=? WHERE id=? AND owner=? AND room_id IS NULL AND list_price IS NULL AND away=0").bind(r.id,c.id,me.id).run();
    if(lock.meta.changes!==1){await env.DB.prepare("UPDATE rooms SET phase='cancel',applied=1 WHERE id=?").bind(r.id).run();fail("Карточка уже занята")}
    return roomView(r,me.id)}
  const r0=await env.DB.prepare("SELECT * FROM rooms WHERE id=?").bind(p.room|0).first();if(!r0)fail("Бой не найден");
  if(a==="room_get"){const r=await roomAdvance(env,r0);return roomView(r,me.id)}
  if(a==="room_cancel"){if(r0.host!==me.id||r0.phase!=="open")fail("Отменить можно только свой бой, пока никто не принял");
    if(!(await roomSave(env,r0,{phase:"cancel"})))fail("Соперник уже принял бой");await roomFinish(env,{...r0,phase:"cancel"});return {}}
  if(a==="room_join"){
    if(r0.phase!=="open")fail("Этот бой уже начался или закрыт");if(r0.host===me.id)fail("Это твой бой");
    if(r0.priv&&String(p.code||"")!==r0.code)fail("Это закрытый бой: нужна ссылка от друга");
    if(await myRoom(env,me.id))fail("У тебя уже есть бой на арене");
    const c=await arenaCard(env,me,p.id),hc=rj(r0.hc);if(r0.mode&&(stakeProtected(c)||stakeProtected(hc)))fail("Эту карточку нельзя поставить в бою на карту");
    if(r0.mode){if(c.v<hc.v*.5||c.v>hc.v*2)fail("В бою на карточку цены должны быть похожи: от "+fmtD(hc.v*.5)+" до "+fmtD(hc.v*2)+" 🪙");
      for(const u of [me.id,r0.host]){const n=await env.DB.prepare("SELECT COUNT(*) AS n FROM cards WHERE owner=?").bind(u).first();if(n.n>=await capUid(env,u))fail(u===me.id?"У тебя полная коллекция":"У соперника полная коллекция")}}
    const lock=await env.DB.prepare("UPDATE cards SET room_id=? WHERE id=? AND owner=? AND room_id IS NULL AND list_price IS NULL AND away=0").bind(r0.id,c.id,me.id).run();
    if(lock.meta.changes!==1)fail("Карточка уже занята");
    const ok=await env.DB.prepare("UPDATE rooms SET guest=?,guest_name=?,gc=?,phase='p0',until=?,ver=ver+1,updated=? WHERE id=? AND phase='open'").bind(me.id,await nameOf(env,me.id),JSON.stringify(c),now+FIRST_PICK_MS,now,r0.id).run();
    if(ok.meta.changes!==1){await env.DB.prepare("UPDATE cards SET room_id=NULL WHERE id=?").bind(c.id).run();fail("Кто-то успел принять бой раньше")}
    const r=await env.DB.prepare("SELECT * FROM rooms WHERE id=?").bind(r0.id).first();
    await notify(env,r.host,"⚔️ "+r.guest_name+" принял твой вызов на арене"+(r.mode?" (на карточку)":"")+"! Бой уже идёт, у тебя 30 секунд на выбор 👇","⚔️ В бой",PAGE+"?startapp=b_"+r.id);
    return roomView(r,me.id)}
  if(a==="room_pick"){
    let r=await roomAdvance(env,r0);const picks=rj(r.picks,[]),rounds=rj(r.rounds,[]),s=p.stat|0;
    if(!(r.phase==="p0"&&me.id===r.host)&&!(r.phase==="p1"&&me.id===r.guest))fail("Сейчас не твой ход");
    if(s<0||s>4||picks.includes(s))fail("Эту характеристику выбрать нельзя");
    if(!(await roomSave(env,r,{picks:JSON.stringify([...picks,s]),rounds:JSON.stringify([...rounds,roundOf(r,s)]),phase:r.phase==="p0"?"s0":"s1",until:now+SHOW_MS})))fail("Время вышло");
    r=await env.DB.prepare("SELECT * FROM rooms WHERE id=?").bind(r.id).first();return roomView(r,me.id)}
  fail("Неизвестное действие")}

/* ---------- рейтинговый бой: поиск соперника по весовой категории, бой до конца здоровья, рейтинг и сезоны ----------
   Очередь rq: игрок с картой ждёт соперника своей категории. Через 20 секунд ищем и в соседней (у слабой карты +10%),
   через 30 секунд — «тень»: карточка настоящего игрока, которой управляет бот. Ход — 12 секунд, не выбрал — выбор случайный. */
const RK_PICK=12e3,RK_SHOW=2600,RK_WIDE=20e3,RK_GHOST=30e3,RK_LIVE_Q=60e3;
const seasonOf=t=>new Date(t+TZ).toISOString().slice(0,7);
async function rkUser(env,uid){const u=await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,rating,rk_streak,rk_best,rk_day,rk_dayn,rk_season,state FROM users WHERE id=?").bind(uid).first();
  if(!u)fail("Игрок не найден");const day=dayOf(Date.now());u.dayn=u.rk_day===day?u.rk_dayn:0;u.rating=u.rating||0;return u}
const rkTired=(st,id,now)=>{const f=((st||{}).fat||{})[id];return !!(f&&f.n>=FAT_N&&now-f.t<FAT_MS)};
async function rkActive(env,uid){return env.DB.prepare("SELECT * FROM rm WHERE (a=? OR (b=? AND ghost=0)) AND phase<>'done' ORDER BY id DESC LIMIT 1").bind(uid,uid).first()}
async function rkCardOf(env,uid,id){const c=await env.DB.prepare("SELECT * FROM cards WHERE id=? AND owner=? AND list_price IS NULL AND away=0 AND room_id IS NULL").bind(id|0,uid).first();
  if(!c)fail("Эту карточку нельзя взять в бой: она на рынке, в походе или уже в бою");if(FIN[c.f]&&FIN[c.f].excl)fail("«Основатель» — трофей, в боях не участвует");if(c.part)fail("Половинка не воюет. Собери целого воина");return withGems(env,uid,rowToCard(c))}
/* создать бой; карточки блокируются (room_id = −id боя) */
async function rkCreate(env,A,B,ghost){const now=Date.now(),wa=wclass(A.card.h),wb=wclass(B.card.h),under={a:wa<wb?1:0,b:wb<wa?1:0};
  const S=rkInit(A.card,B.card,{a:{tired:A.tired,under:under.a},b:{tired:B.tired,under:under.b}});
  const row=await env.DB.prepare("INSERT INTO rm(a,b,an,bn,ac,bc,wa,wb,ghost,st,pa,pb,phase,until,ver,applied,created) VALUES(?,?,?,?,?,?,?,?,?,?,NULL,NULL,'pick',?,0,0,?) RETURNING id")
    .bind(A.uid,B.uid,A.name,B.name,JSON.stringify(A.card),JSON.stringify(B.card),wa,wb,ghost?1:0,JSON.stringify(S),now+RK_PICK+2500,now).first();
  const id=row.id;await env.DB.prepare("UPDATE cards SET room_id=? WHERE id=? AND owner=?").bind(-id,A.card.id,A.uid).run();
  if(!ghost)await env.DB.prepare("UPDATE cards SET room_id=? WHERE id=? AND owner=?").bind(-id,B.card.id,B.uid).run();
  const day=dayOf(now);for(const u of ghost?[A.uid]:[A.uid,B.uid])await env.DB.prepare("UPDATE users SET rk_dayn=CASE WHEN rk_day=? THEN rk_dayn+1 ELSE 1 END,rk_day=? WHERE id=?").bind(day,day,u).run();
  await env.DB.prepare("DELETE FROM rq WHERE uid IN (?,?)").bind(A.uid,B.uid).run();
  if(ghost)await rkGhostPick(env,id);return id}
async function rkGhostPick(env,id){const m=await env.DB.prepare("SELECT * FROM rm WHERE id=?").bind(id).first();if(!m||!m.ghost||m.phase!=="pick"||m.pb)return;
  await env.DB.prepare("UPDATE rm SET pb=?,ver=ver+1 WHERE id=? AND pb IS NULL").bind(rkAI(rj(m.st,{}),"b"),id).run()}
async function rkSave(env,m,patch){const keys=Object.keys(patch);
  return (await env.DB.prepare(`UPDATE rm SET ${keys.map(k=>k+"=?").join(",")},ver=ver+1 WHERE id=? AND ver=?`).bind(...keys.map(k=>patch[k]),m.id,m.ver).run()).meta.changes===1}
/* двигаем бой по времени: оба выбрали или время вышло → ход; показ → следующий выбор; конец → итог */
async function rkAdvance(env,m){
  for(let i=0;i<6&&m;i++){const now=Date.now();let patch=null;
    if(m.phase==="pick"&&((m.pa&&m.pb)||now>m.until)){const S=rj(m.st,{});const x=m.pa||rkAI(S,"a"),y=m.pb||rkAI(S,"b");rkTurn(S,x,y);
      patch={st:JSON.stringify(S),pa:null,pb:null,phase:S.done?"end":"show",until:now+RK_SHOW+(S.done?600:0)}}
    else if(m.phase==="show"&&now>m.until)patch={phase:"pick",until:now+RK_PICK};
    else if(m.phase==="end"&&now>m.until)patch={phase:"done"};
    if(!patch)break;if(await rkSave(env,m,patch)&&patch.phase==="pick"&&m.ghost)await rkGhostPick(env,m.id);m=await env.DB.prepare("SELECT * FROM rm WHERE id=?").bind(m.id).first()}
  if(m&&(m.phase==="end"||m.phase==="done")&&!m.applied)await rkFinish(env,m);
  return m}
async function rkFinish(env,m){await tkRankAwards(env,m);const t=await env.DB.prepare("UPDATE rm SET applied=1 WHERE id=? AND applied=0").bind(m.id).run();if(t.meta.changes!==1)return;
  await env.DB.prepare("UPDATE cards SET room_id=NULL WHERE room_id=?").bind(-m.id).run();
  const S=rj(m.st,{}),ac=rj(m.ac,{}),bc=rj(m.bc,{}),res={};
  for(const side of m.ghost?["a"]:["a","b"])await rkRoll(env,m[side]);
  for(const side of m.ghost?["a"]:["a","b"]){const uid=m[side],u=await rkUser(env,uid),won=S.win===side,draw=S.win==="d",wc=side==="a"?m.wa:m.wb,under=S[side].under;
    const d=draw?0:rkGain(won,wc,u.rk_streak||0,under,u.rating),nr=Math.max(0,u.rating+d),streak=won?(u.rk_streak||0)+1:draw?(u.rk_streak||0):0;
    await env.DB.prepare("UPDATE users SET rating=?,rk_streak=?,rk_best=MAX(rk_best,?),rk_season=? WHERE id=?").bind(nr,streak,nr,seasonOf(Date.now()),uid).run();
    res[side]={d,r:nr,from:u.rating,streak,lg:league(nr),up:league(nr)>league(u.rating)};
    try{await doAction(env,{id:uid,name:u.name},"pvp_result",{id:(side==="a"?ac:bc).id,res:won?"w":draw?"d":"l",rk:1},{pvp:true});dtopLast.delete(uid);await dtopAdd(env,"fight",uid,1)}catch(e){console.error("rk pvp_result",e)}}
  await env.DB.prepare("UPDATE rm SET res=? WHERE id=?").bind(JSON.stringify(res),m.id).run();delete topCache.rktop}
function rkView(m,uid){const side=m.a===uid?"a":(!m.ghost&&m.b===uid)?"b":null,op=side==="b"?"a":"b",me=side||"a",S=rj(m.st,{}),res=rj(m.res,null);
  const card=s=>pub(rj(m[s+"c"],{})),F=s=>({name:m[s+"n"],card:card(s),hp:S[s].hp,mx:S[s].mx,wc:m["w"+s],tired:S[s].tired,under:S[s].under,picked:!!m["p"+s],uid:s==="b"&&m.ghost?null:m[s]});
  const A=abil(S[me].h)[3],peek=side&&A.peek&&S.turn===0&&m["p"+op]?m["p"+op]:null;
  return {id:m.id,phase:m.phase==="end"?"show":m.phase,left:Math.max(0,m.until-Date.now()),turn:S.turn,side,ghost:m.ghost,me:F(me),op:F(op),myPick:side?m["p"+me]:null,peek,
    last:S.log.length?S.log[S.log.length-1]:null,win:m.phase==="done"||m.phase==="end"?S.win:null,res:res&&side?res[side]:null}}
async function rkMatchSearch(env,me,q,wide){const now=Date.now();
  const rows=(await env.DB.prepare("SELECT * FROM rq WHERE uid<>? AND t>? AND wc BETWEEN ? AND ? ORDER BY ABS(wc-?),ABS(rating-?),t LIMIT 5").bind(me.id,now-RK_LIVE_Q,wide?q.wc-1:q.wc,wide?q.wc+1:q.wc,q.wc,q.rating).all()).results;
  for(const o of rows){
    const del=await env.DB.prepare("DELETE FROM rq WHERE uid=? AND t=?").bind(o.uid,o.t).run();if(del.meta.changes!==1)continue;
    let oc;try{oc=await rkCardOf(env,o.uid,o.card)}catch(e){continue}
    const ou=await rkUser(env,o.uid),mu=await rkUser(env,me.id),mc=await rkCardOf(env,me.id,q.card);
    return rkCreate(env,{uid:o.uid,name:ou.name,card:oc,tired:rkTired(rj(ou.state,{}),oc.id,now)},{uid:me.id,name:mu.name,card:mc,tired:rkTired(rj(mu.state,{}),mc.id,now)},false)}
  return null}
async function rkGhost(env,me,q){const now=Date.now(),hs=HEROES.map((H,i)=>i).filter(i=>wclass(i)===q.wc&&!HEROES[i][4].collab);
  const r=await env.DB.prepare(`SELECT c.*,COALESCE(u.nick,u.name) AS owner_name,u.rating AS orating FROM cards c JOIN users u ON u.id=c.owner WHERE c.owner>0 AND c.owner<>? AND c.part=0 AND c.f<>5 AND NOT (c.f=4 AND c.sn='000010') AND c.h IN (${hs.join(",")}) ORDER BY ABS(COALESCE(u.rating,0)-?)+ABS(RANDOM()%400) LIMIT 1`).bind(me.id,q.rating).first();
  const mu=await rkUser(env,me.id),mc=await rkCardOf(env,me.id,q.card);
  const oc=r?await withGems(env,r.owner,rowToCard(r)):phantom(hs[Math.floor(Math.random()*hs.length)],0);
  return rkCreate(env,{uid:me.id,name:mu.name,card:mc,tired:rkTired(rj(mu.state,{}),mc.id,now)},{uid:r?r.owner:0,name:r?(r.owner_name||"Игрок"):"Тень воина",card:oc,tired:false},true)}
async function rkTop(env){return cached("rktop",15e3,async()=>(await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,rating FROM users WHERE rating>0 AND rk_season=? ORDER BY rating DESC LIMIT 20").bind(seasonOf(Date.now())).all()).results.filter(r=>!isAdmin(env,r.id)))}
async function rkApi(env,me,a,p){const now=Date.now();if(a==="rk_info"||a==="rk_find")await rkRoll(env,me.id);
  if(a==="rk_info"){const u=await rkUser(env,me.id),top=await rkTop(env),st=rj(u.state,{});const rating=u.rating;
    const rank=rating>0?(((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE rating>? AND rk_season=?").bind(rating,seasonOf(now)).first())||{}).n||0)+1:0;
    const act=await rkActive(env,me.id),q=await env.DB.prepare("SELECT * FROM rq WHERE uid=?").bind(me.id).first();
    const d=new Date(now+TZ),next=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)-TZ;
    return {rating,lg:league(rating),streak:u.rk_streak||0,dayn:u.dayn,dayMax:null,rank,seasonLeft:next-now,season:seasonOf(now),top:top.map(r=>({uid:r.id,name:r.name,rating:r.rating,lg:league(r.rating)})),
      active:act?act.id:null,queued:q?{card:q.card,wc:q.wc,since:q.t}:null,fat:st.fat||{}}}
  if(a==="rk_find"){if(await rkActive(env,me.id))fail("У тебя уже идёт рейтинговый бой");const u=await rkUser(env,me.id);
    const c=await rkCardOf(env,me.id,p.id),q={uid:me.id,card:c.id,wc:wclass(c.h),rating:u.rating,t:now};
    await env.DB.prepare("INSERT INTO rq(uid,card,wc,rating,t) VALUES(?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET card=excluded.card,wc=excluded.wc,rating=excluded.rating,t=excluded.t").bind(q.uid,q.card,q.wc,q.rating,q.t).run();
    const id=await rkMatchSearch(env,me,q,false);return {match:id||null,queued:id?null:{card:c.id,wc:q.wc,since:now}}}
  if(a==="rk_poll"){const act=await rkActive(env,me.id);if(act)return {match:act.id};const q=await env.DB.prepare("SELECT * FROM rq WHERE uid=?").bind(me.id).first();if(!q)return {match:null,queued:null};
    const el=now-q.t;let id=await rkMatchSearch(env,me,q,el>RK_WIDE);if(!id&&el>RK_GHOST)id=await rkGhost(env,me,q);
    return {match:id||null,queued:id?null:{card:q.card,wc:q.wc,since:q.t}}}
  if(a==="rk_cancel"){await env.DB.prepare("DELETE FROM rq WHERE uid=?").bind(me.id).run();return {}}
  const m0=await env.DB.prepare("SELECT * FROM rm WHERE id=?").bind(p.id|0).first();if(!m0)fail("Бой не найден");
  if(a==="rk_get"){const m=await rkAdvance(env,m0);return rkView(m,me.id)}
  if(a==="rk_act"){const act=String(p.act||"");if(!RK_ACTS[act])fail("Неверное действие");let m=await rkAdvance(env,m0);const side=m.a===me.id?"a":(!m.ghost&&m.b===me.id)?"b":null;
    if(!side)fail("Это не твой бой");if(m.phase!=="pick")fail("Подожди следующего хода");if(m["p"+side])fail("Ты уже выбрал");
    const chosen=await env.DB.prepare(`UPDATE rm SET p${side}=?,ver=ver+1 WHERE id=? AND p${side} IS NULL AND phase='pick'`).bind(act,m.id).run();
    if(chosen.meta.changes===1)for(const event of tkEvents(now))if(m.created>=event.start)await env.DB.prepare("INSERT OR IGNORE INTO tk_inputs(cid,match,uid) VALUES(?,?,?)").bind(event.id,m.id,me.id).run();
    m=await rkAdvance(env,await env.DB.prepare("SELECT * FROM rm WHERE id=?").bind(m.id).first());return rkView(m,me.id)}
  fail("Неизвестное действие")}
/* 🎟 03.12 «СОБЕРИ ВОЙСКО»: билеты за приглашения. Свой друг = 2 билета, друг друга = 1 билет.
   Друг засчитывается: новый аккаунт за время конкурса, открыл 10 карт, подписан на канал и чат.
   Итоги в 22:15 Минск: топ-3 по билетам + 20 прокруток всем, у кого 5+ билетов. Время по Минску. */
const SQ={id:"sq1203",start:Date.UTC(2026,11,2,21,1),end:Date.UTC(2026,11,3,19,0),pay:Date.UTC(2026,11,3,19,15),show:Date.UTC(2026,11,5,21,0),
 prizes:[{st:1500,ch:2},{st:1000,ch:1},{st:500,ch:1}],bonus:{min:5,sp:20},op:10,img:"event-assets/"};
const SQ_Q="SELECT id,ref,created FROM users WHERE created>=? AND created<? AND ref IS NOT NULL AND ref<>id AND COALESCE(json_extract(state,'$.nOp'),0)>=? AND COALESCE(json_extract(state,'$.subGot2'),0)=1 AND COALESCE(json_extract(state,'$.chatGot'),0)=1";
async function sqTable(env,lim){return cached("sq_top"+lim,env.TEST==="1"?0:15e3,async()=>(await env.DB.prepare(
 "WITH q AS ("+SQ_Q+"), t AS (SELECT ref AS uid,2 AS n,created FROM q UNION ALL SELECT p.ref AS uid,1 AS n,q.created FROM q JOIN users p ON p.id=q.ref WHERE p.ref IS NOT NULL AND p.ref<>p.id AND p.ref<>q.id) "+
 "SELECT t.uid,SUM(t.n) AS tk,MAX(t.created) AS last,COALESCE(u.nick,u.name) AS name FROM t JOIN users u ON u.id=t.uid GROUP BY t.uid ORDER BY tk DESC,last ASC LIMIT ?").bind(SQ.start,SQ.end,SQ.op,lim).all()).results)}
async function sqTotal(env){return cached("sq_tot",env.TEST==="1"?0:15e3,async()=>(((await env.DB.prepare("SELECT COUNT(*) AS n FROM ("+SQ_Q+")").bind(SQ.start,SQ.end,SQ.op).first())||{}).n||0))}
async function sqApi(env,me){const now=Date.now();if(now<SQ.start-12*36e5||now>=SQ.show)fail("Конкурс сейчас не идёт");
 const one=async(q,...a)=>((await env.DB.prepare(q).bind(...a).first())||{}).n||0;
 const d1=await one("SELECT COUNT(*) AS n FROM ("+SQ_Q+") WHERE ref=?",SQ.start,SQ.end,SQ.op,me.id);
 const pend=await one("SELECT COUNT(*) AS n FROM users WHERE ref=? AND id<>ref AND created>=? AND created<?",me.id,SQ.start,SQ.end)-d1;
 const d2=await one("SELECT COUNT(*) AS n FROM ("+SQ_Q+") q JOIN users p ON p.id=q.ref WHERE p.ref=? AND q.id<>?",SQ.start,SQ.end,SQ.op,me.id,me.id);
 const top=await sqTable(env,10),res=await kvGet(env,SQ.id+":res");
 return {start:SQ.start,end:SQ.end,op:SQ.op,prizes:SQ.prizes,bonus:SQ.bonus,d1,d2,pend:Math.max(0,pend),tk:d1*2+d2,total:await sqTotal(env),
  top:top.map((r,i)=>({i:i+1,name:r.name||"Игрок",tk:r.tk,me:r.uid===me.id?1:0})),res:res?res.W:null,uid:me.id}}
const SQ_POSTS=[{id:"0800",at:Date.UTC(2026,11,3,5,0),img:"sq-2026-12-03-start.jpg"},{id:"1200",at:Date.UTC(2026,11,3,9,0),img:"sq-2026-12-03-noon.jpg"},
 {id:"1700",at:Date.UTC(2026,11,3,14,0),img:"sq-2026-12-03-evening.jpg"},{id:"2100",at:Date.UTC(2026,11,3,18,0),img:"sq-2026-12-03-last.jpg"}];
const SQ_RULES="🎟 Как получить билеты:\n• твой друг зашёл по твоей ссылке → 2 билета\n• друг твоего друга зашёл по его ссылке → +1 билет тебе\nДруг засчитывается, когда откроет 10 карт и подпишется на канал и чат игры.\n\n🏆 Призы:\n🥇 1500 ⭐ + 2 Королевских сундука\n🥈 1000 ⭐ + Королевский сундук\n🥉 500 ⭐ + Королевский сундук\n🎁 У кого 5+ билетов — 20 прокруток каждому";
function sqLeaders(top){return top.length?top.slice(0,3).map((r,i)=>["🥇","🥈","🥉"][i]+" "+(r.name||"Игрок")+" — "+r.tk+" 🎟").join("\n"):"Пока никто не набрал билетов — стань первым!"}
let sqBusy=0;
async function sqTick(env){const now=Date.now();if(sqBusy||now<SQ_POSTS[0].at||now>=SQ.show)return;sqBusy=1;
 try{
  if(env.BOT_TOKEN&&(env.DEV!=="1"||env.NOTIFY_TEST))for(const X of SQ_POSTS){if(now<X.at||now>=X.at+2*36e5)continue;
   let T=await kvGet(env,SQ.id+":txt:"+X.id);
   if(!T){const top=await sqTable(env,3),tot=await sqTotal(env);let body;
    if(X.id==="0800")body="⚔️ СОБЕРИ ВОЙСКО — ТОЛЬКО СЕГОДНЯ ДО 22:00 ПО МИНСКУ!\n\nЗови друзей в «Воины Эпох» и собирай билеты. А если твой друг позовёт своего друга — билет тоже твой!\n\n"+SQ_RULES+"\n\nТвоя личная ссылка — в игре: «⚔️ Собери войско» 👇";
    else if(X.id==="1200")body="⚔️ СОБЕРИ ВОЙСКО: ПОЛДЕНЬ\n\nУже вступило: "+tot+" новых воинов 🔥\n\n"+sqLeaders(top)+"\n\nДо конца — 10 часов. Зови друзей: друг = 2 билета, друг друга = +1.\n🥇 1500 ⭐ + 2 Королевских сундука ждут победителя!";
    else if(X.id==="1700")body="⚔️ СОБЕРИ ВОЙСКО: ДО КОНЦА 5 ЧАСОВ\n\nВ войске уже "+tot+" новых воинов!\n\n"+sqLeaders(top)+"\n\nЕщё не поздно ворваться в топ — один активный друг с друзьями может перевернуть всё 💪\n🎁 5+ билетов — 20 прокруток каждому!";
    else body="⏰ СОБЕРИ ВОЙСКО: ОСТАЛСЯ 1 ЧАС!\n\nДо 22:00 по Минску — последний шанс!\n\n"+sqLeaders(top)+"\n\nДрузья, которых ты позовёшь сейчас, должны успеть открыть 10 карт и подписаться на канал и чат.\n🥇 1500 ⭐ + 2 Королевских сундука · 🥈 1000 ⭐ + сундук · 🥉 500 ⭐ + сундук";
    T={t:body};await kvSet(env,SQ.id+":txt:"+X.id,T)}
   await blastRun(env,{id:SQ.id+"-"+X.id,at:X.at,window:2*36e5,photo:SQ.img+X.img,btn:"⚔️ Собрать войско",url:"https://t.me/VoinyEpohBot?startapp=squad",chan:T.t+"\n\n👉 @VoinyEpohBot",dm:T.t})}
  if(now>=SQ.pay)await sqPay(env);
 }finally{sqBusy=0}}
async function sqPay(env){let R=await kvGet(env,SQ.id+":res");
 if(!R){const lock=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(SQ.id+":paylock",String(Date.now())).run();if(!lock.meta.changes)return;
  delete topCache.sq_top500;delete topCache.sq_top10;delete topCache.sq_tot;
  const all=await sqTable(env,500),W=[];
  for(let i=0;i<all.length;i++){const r=all[i],P=SQ.prizes[i],g={uid:r.uid,name:r.name,tk:r.tk,place:i+1};
   if(P){await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(P.st,r.uid).run();
    for(let c=0;c<P.ch;c++)try{await doAction(env,{id:r.uid,name:r.name},"grant",{item:"royal",pid:SQ.id+":"+r.uid+":"+c},{grant:true})}catch(e){console.error("sq chest",e&&e.message)}
    try{await notify(env,r.uid,["🥇","🥈","🥉"][i]+" Ты на "+(i+1)+" месте в конкурсе «Собери войско»! ("+r.tk+" 🎟)\n\n+"+P.st+" ⭐ на игровой баланс и "+(P.ch>1?P.ch+" Королевских сундука":"Королевский сундук")+" — уже у тебя! Открывай 🎁","⚔️ Открыть игру")}catch(e){}
    W.push(g)}
   if(r.tk>=SQ.bonus.min){try{await doAction(env,{id:r.uid,name:r.name},"tour_prize",{sp:SQ.bonus.sp,cash:0},{tour:1})}catch(e){console.error("sq bonus",e&&e.message)}
    if(!P)try{await notify(env,r.uid,"🎁 Конкурс «Собери войско» завершён! У тебя "+r.tk+" 🎟 — держи +"+SQ.bonus.sp+" прокруток. Спасибо, что собрал войско!","⚔️ Крутить")}catch(e){}}}
  R={W,n5:all.filter(r=>r.tk>=SQ.bonus.min).length,tot:await sqTotal(env),t:Date.now()};await kvSet(env,SQ.id+":res",R);
  for(const a of ADMINS)try{await notify(env,a,"🎟 «Собери войско» итоги выданы:\n"+W.map(w=>w.place+". "+w.name+" (id "+w.uid+") — "+w.tk+" 🎟").join("\n")+"\n5+ билетов: "+R.n5+" игроков. Новых воинов: "+R.tot)}catch(e){}}
 if(!env.BOT_TOKEN||env.DEV==="1"&&!env.NOTIFY_TEST)return;
 const t="🏆 ИТОГИ «СОБЕРИ ВОЙСКО»!\n\nЗа день в «Воины Эпох» пришло "+R.tot+" новых воинов — спасибо каждому! ❤️\n\n"+(R.W.length?R.W.map((w,i)=>["🥇","🥈","🥉"][i]+" "+w.name+" — "+w.tk+" 🎟 · "+SQ.prizes[i].st+" ⭐ + "+(SQ.prizes[i].ch>1?SQ.prizes[i].ch+" Королевских сундука":"Королевский сундук")).join("\n"):"В этот раз никто не набрал билетов.")+
  "\n\n🎁 "+R.n5+" игроков с 5+ билетами получили по 20 прокруток.\n\nПризы уже начислены. До новых конкурсов!";
 await blastRun(env,{id:SQ.id+"-res",photo:SQ.img+"sq-2026-12-03-results.jpg",btn:"⚔️ Открыть игру",url:"https://t.me/VoinyEpohBot",chan:t+"\n\n👉 @VoinyEpohBot",dm:t});
 await recruitSend(env,SQ.id+"-res:chat",env.CHAT||CHAT,t,"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+SQ.img+"sq-2026-12-03-results.jpg")}
/* ---------- ⚔️ БИТВА ТРЁХ (с 03.12.2026): карты → рыцарь → дракон, Застава и Корона ----------
   Бой из трёх актов. Акт 1 — три пары карт (Сила бьёт Ловкость, Ловкость — Стойкость, Стойкость — Силу).
   Акт 2 — рыцари, три хода (Удар/Защита/Хитрость). Акт 3 — драконы (стихия + тактика). Кто выиграл 2 акта из 3 — победил.
   Победитель акта получает «натиск» +10% на следующий акт. Застава — твой отряд, который защищается, пока тебя нет.
   Корона одна на всю игру: владелец получает 1 ⭐ каждые 15 минут (4 ⭐ в час). Если 5 часов никто её не забрал —
   нападает Страж Короны, и с каждой отбитой волной он сильнее (×1.25). */
const B3={start:Date.UTC(2026,11,3,8,0),att:8,cra:4,perOpp:2,shield:3,newb:3*864e5,active:14*864e5,
 win:{cash:60,sl:10},lose:{cash:10,sl:-3},def:{cash:30,sl:5},defLose:{sl:-5},crownWin:{sl:20},spinMax:4,triumph:1.5,
 cls:1.3,kn:1.5,mom:1.1,per:15*6e4,guardAfter:5*36e5,guardGrow:1.25,chatGap:15*6e4,
 posts:{launch:Date.UTC(2026,11,3,8,0),dayH:17,lastDay:Date.UTC(2026,11,10,21,0)},img:"event-assets/"};
const B3_CL=["💪 Сила","🛡 Стойкость","🌀 Ловкость"],B3_BEAT={0:2,2:1,1:0};
const B3_LINK="https://t.me/VoinyEpohBot?startapp=b3";
const b3Cl=c=>{const s=c&&c.stats||[0,0,0,0,0],v=[s[0]||0,((s[1]||0)+(s[3]||0))/2,((s[2]||0)+(s[4]||0))/2];return v[0]>=v[1]&&v[0]>=v[2]?0:v[1]>=v[2]?1:2};
const b3Rng=seed=>{let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}};
const b3Moves=m=>Array.isArray(m)&&m.length===3&&m.every(x=>KN_MOVES[x])?m.slice():null;
const b3RandMoves=r=>[0,1,2].map(()=>["s","d","c"][Math.floor(r()*3)]);
const b3RandTac=r=>["rush","trick","guard"][Math.floor(r()*3)];
let B3_KN0=0;const b3Kn0=()=>B3_KN0||(B3_KN0=knPower(KN_SLOTS.map((_,sl)=>({set:"bronze",slot:sl,forge:0,q:80}))).pow||100);
let b3Chain=Promise.resolve();const b3Mx=fn=>{const r=b3Chain.then(fn,fn);b3Chain=r.catch(()=>{});return r};   // корона меняется только по очереди
const b3UBusy=new Set();
async function b3Row(env,uid,day){let u=await env.DB.prepare("SELECT * FROM b3_users WHERE uid=?").bind(uid).first();
 if(!u){await env.DB.prepare("INSERT OR IGNORE INTO b3_users(uid,day) VALUES(?,?)").bind(uid,day||"").run();u=await env.DB.prepare("SELECT * FROM b3_users WHERE uid=?").bind(uid).first()}
 if(day&&u.day!==day){await env.DB.prepare("UPDATE b3_users SET day=?,att=0,cra=0,dl=0,sp=0,wd=0 WHERE uid=?").bind(day,uid).run();Object.assign(u,{day,att:0,cra:0,dl:0,sp:0,wd:0})}
 return u}
const b3Setup=u=>{try{return JSON.parse(u&&u.setup||"{}")||{}}catch(e){return {}}};
/* отряд игрока: 3 карты (из Заставы, недостающие — сильнейшие свободные), рыцарь, дракон, ходы и тактика */
async function b3Squad(env,uid,setup,rnd){setup=setup||{};const r=rnd||Math.random;
 const all=await arnCards(env,{id:uid}),byId=new Map(all.map(x=>[x.card.id,x])),pick=[];
 for(const id of (Array.isArray(setup.c)?setup.c:[])){const x=byId.get(+id);if(x&&!pick.includes(x))pick.push(x)}
 for(const x of all){if(pick.length>=3)break;if(!pick.includes(x))pick.push(x)}
 const c=pick.slice(0,3).map(({card,pow})=>({id:card.id,h:card.h,f:card.f,sn:card.sn,pow,cl:b3Cl(card)}));
 const k=await env.DB.prepare("SELECT pow,look FROM kn_users WHERE uid=?").bind(uid).first();
 const u=await env.DB.prepare("SELECT COALESCE(nick,name) AS name,json_extract(state,'$.dg') AS dg FROM users WHERE id=?").bind(uid).first();
 let D=null;try{D=u&&u.dg?JSON.parse(u.dg):null}catch(e){}
 const dp=D?Math.round(dgPower(D)*(1+dgGemB(D,"ameth"))):0;
 let look=null;try{look=k&&k.look?JSON.parse(k.look):null}catch(e){}
 return {uid,name:(u&&u.name)||"Воин",c,n:all.length,kp:(k&&k.pow)||b3Kn0(),look,dp,de:D?dgEl(D):null,db:D?D.b|0:null,dlv:D?D.lv|0:0,
  m:b3Moves(setup.m)||b3RandMoves(r),t:DGA_TAC[setup.t]?setup.t:b3RandTac(r)}}
/* Страж Короны: копия отряда, усиленная в mul раз, ходы и стихия — случайные */
function b3Guard(S,mul,r){const els=["fire","ice","storm"];
 return {uid:0,name:"Страж Короны",guard:1,c:[0,1,2].map(i=>{const x=S.c[i]||S.c[0]||{pow:300};return {id:0,h:-1,f:0,pow:Math.max(50,Math.round(x.pow*mul)),cl:Math.floor(r()*3)}}),
  kp:Math.round(S.kp*mul),dp:Math.max(80,Math.round((S.dp||300)*mul)),de:els[Math.floor(r()*3)],m:b3RandMoves(r),t:b3RandTac(r)}}
function b3Sim(A,D,seed){const r=b3Rng(seed),sc=(p,k)=>Math.round((p||0)*k*(.8+.4*r()));const acts=[];
 let w=0;const r1=[];for(let i=0;i<3;i++){const a=A.c[i]||{pow:0,cl:-1},d=D.c[i]||{pow:0,cl:-1},ka=B3_BEAT[a.cl]===d.cl?B3.cls:1,kd=B3_BEAT[d.cl]===a.cl?B3.cls:1,x=sc(a.pow,ka),y=sc(d.pow,kd),aw=x>y?1:0;w+=aw;r1.push([x,y,aw,ka>1?1:kd>1?-1:0])}
 const w1=w>=2?1:0;acts.push({w:w1,r:r1});
 w=0;const r2=[],ma=w1?B3.mom:1,md=w1?1:B3.mom;for(let i=0;i<3;i++){const ka=knBeats(A.m[i],D.m[i])?B3.kn:1,kd=knBeats(D.m[i],A.m[i])?B3.kn:1,x=sc(A.kp*ma,ka),y=sc(D.kp*md,kd),aw=x>y?1:0;w+=aw;r2.push([x,y,aw,A.m[i],D.m[i]])}
 const w2=w>=2?1:0;acts.push({w:w2,r:r2});
 const ea=A.de&&DGA_BEAT[A.de]===D.de,ed=D.de&&DGA_BEAT[D.de]===A.de,ta=DGA_TBEAT[A.t]===D.t,td=DGA_TBEAT[D.t]===A.t;
 const ka=(ea?DGA.adv:1)*(ta?DGA_TK:1)*(w2?B3.mom:1),kd=(ed?DGA.adv:1)*(td?DGA_TK:1)*(w2?1:B3.mom);
 w=0;const r3=[];for(let i=0;i<3;i++){const x=sc(A.dp,ka),y=sc(D.dp,kd),aw=x>y?1:0;w+=aw;r3.push([x,y,aw])}
 const w3=w>=2?1:0;acts.push({w:w3,r:r3,ea:A.de,ed:D.de,ta:A.t,td:D.t,el:ea?1:ed?-1:0,tw:ta?1:td?-1:0});
 const n=w1+w2+w3;return {win:n>=2?1:0,n,tri:n===3||n===0?1:0,acts}}
const b3Pub=S=>S&&{uid:S.uid,name:S.name,guard:S.guard||0,c:S.c.map(x=>({h:x.h,f:x.f,pow:x.pow,cl:x.cl})),kp:S.kp,dp:S.dp,de:S.de,db:S.db,dlv:S.dlv,look:S.look};
async function b3Crown(env){let C=await kvGet(env,"b3_crown");if(!C){C={uid:0,name:"Страж Короны",since:B3.start,paid:B3.start,gs:B3.start,wave:0,earn:0};await kvSet(env,"b3_crown",C)}return C}
/* начислить владельцу звёзды за прошедшее время (1 ⭐ за каждые полные 15 минут) */
async function b3Pay(env,C,now){if(!(C.uid>0))return C;const n=Math.floor((now-C.paid)/B3.per);if(n<=0)return C;
 await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(n,C.uid).run();
 await env.DB.prepare("UPDATE b3_users SET cst=cst+? WHERE uid=?").bind(n,C.uid).run();
 C.paid+=n*B3.per;C.earn=(C.earn||0)+n;await kvSet(env,"b3_crown",C);return C}
async function b3EndReign(env,C,now){if(!(C.uid>0))return;await b3Pay(env,C,now);const ms=now-C.since;
 await env.DB.prepare("UPDATE b3_users SET cms=cms+? WHERE uid=?").bind(ms,C.uid).run();
 const k="b3_best:"+mskDay(now),B=(await kvGet(env,k))||{};if(ms>(B.ms||0))await kvSet(env,k,{uid:C.uid,name:C.name,ms,earn:C.earn||0})}
const b3Dur=ms=>{const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?h+" ч "+m+" мин":m+" мин"};
async function b3Chat(env,text,force){if(!env.BOT_TOKEN||env.DEV==="1"&&!env.NOTIFY_TEST)return;const now=Date.now(),h=new Date(now+3*36e5).getUTCHours();if(!force&&h<9)return;
 const last=(await kvGet(env,"b3_chat_t"))||0;if(!force&&now-last<B3.chatGap)return;await kvSet(env,"b3_chat_t",now);
 try{await tgApi(env,"sendMessage",{chat_id:CHAT,text,reply_markup:{inline_keyboard:[[{text:"👑 Забрать Корону",url:B3_LINK}]]}})}catch(e){}}
async function b3Top(env,n){return cached("b3_top"+n,60e3,async()=>(await env.DB.prepare("SELECT b.uid,b.sl,b.w,b.dw,b.cms,COALESCE(u.nick,u.name) AS name FROM b3_users b JOIN users u ON u.id=b.uid WHERE b.sl>0 ORDER BY b.sl DESC,b.uid LIMIT ?").bind(n).all()).results)}
async function b3Api(env,me,a,p){const now=Date.now(),day=mskDay(now);
 if(a==="b3_cr"){const C=await cached("b3_cr",5e3,()=>b3Crown(env));return {crown:{uid:C.uid,name:C.name,since:C.since,gs:C.gs,wave:C.wave|0,earn:C.uid>0?(C.earn||0)+Math.floor((now-C.paid)/B3.per):0,me:C.uid===me.id?1:0}}}
 if(a==="b3_get"){const u=await b3Row(env,me.id,day),C=await b3Crown(env),st=b3Setup(u);
  const all=await arnCards(env,me),cards=all.slice(0,80).map(({card,pow})=>({id:card.id,h:card.h,f:card.f,sn:card.sn,pow,cl:b3Cl(card)}));
  const sq=await b3Squad(env,me.id,st);const unread=(await env.DB.prepare("SELECT COUNT(*) AS n FROM b3_log WHERE d=? AND t>?").bind(me.id,u.rs||0).first()).n|0;
  const top=(await b3Top(env,10)).map((x,i)=>({i:i+1,name:x.name,sl:x.sl,me:x.uid===me.id?1:0}));
  return {now,start:B3.start,open:now>=B3.start?1:0,me:{att:Math.max(0,B3.att-u.att),cra:Math.max(0,B3.cra-u.cra),sl:u.sl|0,w:u.w|0,l:u.l|0,dw:u.dw|0,dlt:u.dlt|0,sp:u.sp|0,cst:u.cst|0,cms:u.cms|0,unread,saved:st.c?1:0},
   sq:b3Pub(sq),m:sq.m,t:sq.t,sel:sq.c.map(x=>x.id),cards,top,cfg:{att:B3.att,cra:B3.cra,win:B3.win,def:B3.def,spinMax:B3.spinMax,per:B3.per,guardAfter:B3.guardAfter},
   crown:{uid:C.uid,name:C.name,since:C.since,gs:C.gs,wave:C.wave|0,earn:C.uid>0?(C.earn||0)+Math.floor((now-C.paid)/B3.per):0,me:C.uid===me.id?1:0}}}
 if(a==="b3_setup"){const ids=(Array.isArray(p.c)?p.c:[]).map(x=>Math.floor(+x)).filter(x=>x>0);if(ids.length!==3||new Set(ids).size!==3)fail("Выбери 3 разные карты");
  const all=await arnCards(env,me),have=new Set(all.map(x=>x.card.id));if(!ids.every(id=>have.has(id)))fail("Карта занята (на рынке, в комнате или в походе) — выбери другую");
  const m=b3Moves(p.m);if(!m)fail("Выбери 3 хода рыцаря");if(!DGA_TAC[p.t])fail("Выбери тактику дракона");
  await b3Row(env,me.id,day);await env.DB.prepare("UPDATE b3_users SET setup=? WHERE uid=?").bind(JSON.stringify({c:ids,m,t:p.t}),me.id).run();return {ok:1}}
 if(a==="b3_rep"){const u=await b3Row(env,me.id,day);
  const R=(await env.DB.prepare("SELECT l.id,l.t,l.a,l.d,l.win,l.crown,l.rv,l.dr,l.n,COALESCE(ua.nick,ua.name) AS an,COALESCE(ud.nick,ud.name) AS dn FROM b3_log l LEFT JOIN users ua ON ua.id=l.a LEFT JOIN users ud ON ud.id=l.d WHERE (l.d=? OR l.a=?) AND l.t>? ORDER BY l.id DESC LIMIT 30").bind(me.id,me.id,now-3*864e5).all()).results;
  await env.DB.prepare("UPDATE b3_users SET rs=? WHERE uid=?").bind(now,me.id).run();
  return {list:R.map(x=>({id:x.id,t:x.t,def:x.d===me.id?1:0,who:x.d===me.id?(x.an||"Воин"):x.d?(x.dn||"Воин"):"Страж Короны",won:x.d===me.id?(x.win?0:1):x.win,crown:x.crown,n:x.n,dr:x.dr,
   rv:x.d===me.id&&x.win&&!x.rv&&x.a>0&&now-x.t<864e5?1:0,isNew:x.d===me.id&&x.t>(u.rs||0)?1:0}))}}
 if(now<B3.start)fail("Битва Трёх откроется 3 декабря в 11:00 по Минску. Пока собери Заставу!");
 if(a==="b3_find"){const u=await b3Row(env,me.id,day);if(u.ft&&now-u.ft<15e3&&!p.keep)fail("Подожди пару секунд");
  if(p.keep&&u.opp){try{const O=JSON.parse(u.opp);if(O.t>now-30*6e4)return {list:O.list}}catch(e){}}
  const mine=await b3Squad(env,me.id,b3Setup(u));if(mine.c.length<3)fail("Нужно минимум 3 свободные карты");
  const sh=new Set((await env.DB.prepare("SELECT uid FROM b3_users WHERE day=? AND dl>=?").bind(day,B3.shield).all()).results.map(x=>x.uid));
  const hit=new Map((await env.DB.prepare("SELECT d,COUNT(*) AS n FROM b3_log WHERE a=? AND t>? AND crown=0 GROUP BY d").bind(me.id,now-864e5).all()).results.map(x=>[x.d,x.n]));
  const C=await b3Crown(env);
  const cand=(await env.DB.prepare("SELECT id FROM users WHERE seen>? AND COALESCE(created,0)<? AND id<>? AND (dg_pow>0 OR worth>0) ORDER BY RANDOM() LIMIT 24").bind(now-B3.active,now-B3.newb,me.id).all()).results.map(x=>x.id).filter(id=>!sh.has(id)&&(hit.get(id)||0)<B3.perOpp&&id!==C.uid).slice(0,10);
  const L=[];const ms=mine.c.reduce((s,x)=>s+x.pow,0)||1;
  for(const id of cand){const st=b3Setup(await env.DB.prepare("SELECT setup FROM b3_users WHERE uid=?").bind(id).first());const S=await b3Squad(env,id,st);if(S.c.length<3)continue;
   const cs=S.c.reduce((s,x)=>s+x.pow,0),rr=(cs/ms+S.kp/(mine.kp||1)+(S.dp+50)/(mine.dp+50))/3;L.push({S,rr})}
  L.sort((x,y)=>Math.abs(Math.log(x.rr))-Math.abs(Math.log(y.rr)));const out=L.slice(0,3).sort((x,y)=>x.rr-y.rr).map(({S,rr})=>{const P=b3Pub(S);P.c=P.c.slice().sort(()=>Math.random()-.5);P.rr=Math.round(rr*100)/100;return P});
  await env.DB.prepare("UPDATE b3_users SET opp=?,ft=? WHERE uid=?").bind(JSON.stringify({t:now,list:out}),now,me.id).run();return {list:out}}
 if(a==="b3_attack"){if(b3UBusy.has(me.id))fail("Бой уже идёт");b3UBusy.add(me.id);try{return await b3Attack(env,me,p,now,day)}finally{b3UBusy.delete(me.id)}}
 fail("Неизвестное действие")}
async function b3Attack(env,me,p,now,day){const u=await b3Row(env,me.id,day),crown=p.to==="crown";
 const A0=await b3Squad(env,me.id,b3Setup(u));if(A0.c.length<3)fail("Нужно минимум 3 свободные карты");
 const ord=Array.isArray(p.ord)&&p.ord.length===3&&new Set(p.ord).size===3&&p.ord.every(i=>i===0||i===1||i===2)?p.ord:[0,1,2];
 const m=b3Moves(p.m);if(!m)fail("Выбери 3 хода рыцаря");if(!DGA_TAC[p.t])fail("Выбери тактику дракона");
 const A={...A0,c:ord.map(i=>A0.c[i]),m,t:p.t},seed=(now^(me.id*2654435761))>>>0,rnd=b3Rng(seed+7);
 if(crown){if(u.cra>=B3.cra)fail("Попытки на Корону на сегодня закончились — завтра новые");
  return await b3Mx(async()=>{const C=await b3Crown(env);if(C.uid===me.id)fail("Корона и так твоя 👑");
   const D=C.uid>0?await b3Squad(env,C.uid,b3Setup(await env.DB.prepare("SELECT setup FROM b3_users WHERE uid=?").bind(C.uid).first()),rnd):b3Guard(A0,1,rnd);
   const R=b3Sim(A,D,seed);await env.DB.prepare("UPDATE b3_users SET cra=cra+1,"+(R.win?"w=w+1,sl=sl+?":"l=l+1,sl=MAX(0,sl+?)")+" WHERE uid=?").bind(R.win?B3.crownWin.sl:B3.lose.sl,me.id).run();
   const ins=await env.DB.prepare("INSERT INTO b3_log(t,a,d,win,crown,n,dr,data) VALUES(?,?,?,?,1,?,0,?)").bind(now,me.id,C.uid,R.win,R.n,JSON.stringify(R)).run();
   if(R.win){const old={...C};await b3EndReign(env,C,now);const N={uid:me.id,name:A0.name,since:now,paid:now,gs:now,wave:0,earn:0};await kvSet(env,"b3_crown",N);delete topCache.b3_top10;
    if(old.uid>0){await env.DB.prepare("UPDATE b3_users SET dlt=dlt+1 WHERE uid=?").bind(old.uid).run();
     try{await notify(env,old.uid,"👑 Тебя свергли! "+A0.name+" забрал Корону.\n\nТы был королём "+b3Dur(now-old.since)+" и заработал "+((old.earn||0)+Math.floor((now-old.paid)/B3.per))+" ⭐.\nВерни её — бросай вызов!","⚔️ Вернуть Корону",B3_LINK)}catch(e){}}
    await b3Chat(env,"👑 "+A0.name+(old.uid>0?" сверг короля "+old.name:" победил Стража Короны")+" и забрал Корону!\n\nТеперь ему капает +4 ⭐ в час. Кто следующий? ⚔️")}
   else if(C.uid>0)await env.DB.prepare("UPDATE b3_users SET dw=dw+1,sl=sl+? WHERE uid=?").bind(B3.def.sl,C.uid).run();
   return {R,me:b3Pub(A),op:b3Pub(D),crown:1,id:ins.meta.last_row_id,rw:R.win?{sl:B3.crownWin.sl,crown:1}:{sl:B3.lose.sl}}})}
 let to=Math.floor(+p.to),rv=0;
 if(p.rv){const L=await env.DB.prepare("SELECT * FROM b3_log WHERE id=? AND d=? AND win=1 AND rv=0 AND crown=0").bind(Math.floor(+p.rv),me.id).first();if(!L||now-L.t>864e5)fail("Месть уже недоступна");
  const r=await env.DB.prepare("UPDATE b3_log SET rv=1 WHERE id=? AND rv=0").bind(L.id).run();if(r.meta.changes!==1)fail("Месть уже использована");to=L.a;rv=1}
 else{if(u.att>=B3.att)fail("Набеги на сегодня закончились — завтра новые. Заставу держи наготове!");
  let O=null;try{O=JSON.parse(u.opp||"null")}catch(e){}if(!O||O.t<now-30*6e4||!O.list.some(x=>x.uid===to))fail("Соперник устарел — найди новых");
  const n=(await env.DB.prepare("SELECT COUNT(*) AS n FROM b3_log WHERE a=? AND d=? AND t>? AND crown=0").bind(me.id,to,now-864e5).first()).n|0;if(n>=B3.perOpp)fail("На этого воина сегодня уже хватит набегов");
  const dr=await env.DB.prepare("SELECT dl,day FROM b3_users WHERE uid=?").bind(to).first();if(dr&&dr.day===day&&dr.dl>=B3.shield)fail("🛡 У этой Заставы щит до завтра — она уже пала 3 раза")}
 if(!(to>0)||to===me.id)fail("Соперник не найден");
 const D=await b3Squad(env,to,b3Setup(await b3Row(env,to,day)),rnd);if(D.c.length<1)fail("У соперника нет свободных карт");
 const R=b3Sim(A,D,seed),W=R.win?B3.win:B3.lose,cash=Math.round(W.cash*(R.win&&R.tri?B3.triumph:1));
 let sp=0;if(R.win&&!rv&&(u.wd+1)%2===0&&u.sp<B3.spinMax)sp=1;
 await env.DB.prepare("UPDATE b3_users SET att=att+?,wd=wd+?,sp=sp+?,"+(R.win?"w=w+1,sl=sl+?":"l=l+1,sl=MAX(0,sl+?)")+" WHERE uid=?").bind(rv?0:1,R.win&&!rv?1:0,sp,W.sl,me.id).run();
 const DW=R.win?B3.defLose:B3.def,dcash=R.win?0:B3.def.cash;
 await env.DB.prepare("UPDATE b3_users SET "+(R.win?"dlt=dlt+1,dl=dl+1,sl=MAX(0,sl+?)":"dw=dw+1,sl=sl+?")+" WHERE uid=?").bind(DW.sl,to).run();
 const ins=await env.DB.prepare("INSERT INTO b3_log(t,a,d,win,crown,n,dr,data) VALUES(?,?,?,?,0,?,?,?)").bind(now,me.id,to,R.win,R.n,dcash,JSON.stringify(R)).run();
 try{await doAction(env,me,"tour_prize",{sp,cash},{tour:1})}catch(e){console.error("b3 prize",e&&e.message)}
 if(dcash)try{await doAction(env,{id:to,name:D.name},"tour_prize",{sp:0,cash:dcash},{tour:1})}catch(e){}
 delete topCache.b3_top10;
 return {R,me:b3Pub(A),op:b3Pub(D),id:ins.meta.last_row_id,rv,rw:{cash,sl:W.sl,sp,tri:R.tri&&R.win?1:0}}}
/* тик: звёзды владельцу, Страж через 5 часов без смены короля, посты в канал */
let b3Busy=false;async function b3Tick(env){const now=Date.now();if(b3Busy||now<B3.start-36e5)return;b3Busy=true;
 try{if(now>=B3.start)await b3Mx(async()=>{let C=await b3Crown(env);if(C.uid>0)C=await b3Pay(env,C,now);
   if(C.uid>0&&now-C.gs>=B3.guardAfter){const rnd=b3Rng((now^0x5bd1e995)>>>0),H=await b3Squad(env,C.uid,b3Setup(await env.DB.prepare("SELECT setup FROM b3_users WHERE uid=?").bind(C.uid).first()),rnd);
    const G=b3Guard(H,Math.pow(B3.guardGrow,C.wave|0),rnd),R=b3Sim(G,H,(now*7)>>>0);
    await env.DB.prepare("INSERT INTO b3_log(t,a,d,win,crown,n,dr,data) VALUES(?,0,?,?,2,?,0,?)").bind(now,C.uid,R.win,R.n,JSON.stringify(R)).run();
    if(R.win){const old={...C};await b3EndReign(env,C,now);await kvSet(env,"b3_crown",{uid:0,name:"Страж Короны",since:now,paid:now,gs:now,wave:0,earn:0});delete topCache.b3_top10;
     await env.DB.prepare("UPDATE b3_users SET dlt=dlt+1 WHERE uid=?").bind(old.uid).run();
     try{await notify(env,old.uid,"🗿 Страж Короны пришёл за троном и победил!\n\nТы правил "+b3Dur(now-old.since)+" и заработал "+(old.earn||0)+" ⭐. Корона снова свободна — забери её первым!","👑 Вернуть Корону",B3_LINK)}catch(e){}
     await b3Chat(env,"🗿 Страж Короны сверг короля "+old.name+"!\n\nКорона снова свободна — победи Стража и забирай +4 ⭐ в час 👑",true)}
    else{C.gs=now;C.wave=(C.wave|0)+1;await kvSet(env,"b3_crown",C);await env.DB.prepare("UPDATE b3_users SET dw=dw+1 WHERE uid=?").bind(C.uid).run();
     try{await notify(env,C.uid,"🛡 Твоя Застава отбила Стража Короны! Корона остаётся у тебя.\n\nЧерез 5 часов Страж вернётся — и станет сильнее. Усиль отряд!","⚔️ Застава",B3_LINK)}catch(e){}
     await b3Chat(env,"🛡 Король "+C.name+" отбил Стража Короны (волна "+C.wave+")! Корона держится уже "+b3Dur(now-C.since)+". Кто сможет его свергнуть?")}}});
  await b3Posts(env,now)}finally{b3Busy=false}}
async function b3Posts(env,now){if(!env.BOT_TOKEN||env.DEV==="1"&&!env.NOTIFY_TEST)return;
 const L="⚔️ БИТВА ТРЁХ — НОВЫЙ РЕЖИМ В «ВОИНАХ ЭПОХ»!\n\nТвои карты, твой рыцарь и твой дракон теперь сражаются вместе. Один бой — три акта:\n🃏 Акт 1 — карты: Сила бьёт Ловкость, Ловкость — Стойкость, Стойкость — Силу\n🛡 Акт 2 — рыцари: Удар, Защита или Хитрость\n🐉 Акт 3 — драконы: стихия и тактика\nВыиграл 2 акта из 3 — победа!\n\n🏰 ЗАСТАВА — твой отряд защищается, даже когда тебя нет в игре. Отбил набег — монеты капают тебе.\n\n👑 КОРОНА — одна на всю игру. Пока она у тебя — +4 ⭐ каждый час на игровой баланс! Её можно отнять в бою. А если 5 часов никто не смог — за ней приходит Страж Короны.\n\n🐉 И бонус: у драконов новые доспехи и фоны логова — загляни во вкладку «Рыцарь».\n\nКто станет первым королём? Вкладка «Бой» 👇";
 if(now>=B3.posts.launch&&now<B3.posts.launch+3*36e5)await blastRun(env,{id:"b3-launch",at:B3.posts.launch,window:3*36e5,photo:B3.img+"b3-launch.jpg",btn:"👑 Забрать Корону",url:B3_LINK,chan:L+"\n\n👉 @VoinyEpohBot",dm:L});
 const H=new Date(now+3*36e5),hh=H.getUTCHours();if(hh!==20||now>B3.posts.lastDay)return;const day=mskDay(now),k="b3_eve:"+day;if(await kvGet(env,k))return;
 const lock=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(k+":lock",String(now)).run();if(!lock.meta.changes)return;
 const C=await b3Crown(env),B=(await kvGet(env,"b3_best:"+day))||{},top=await b3Top(env,3),cur=C.uid>0?now-C.since:0;
 let best=B.uid?B:null;if(C.uid>0&&cur>((best&&best.ms)||0))best={name:C.name,ms:cur};
 const t="👑 БИТВА ТРЁХ — ИТОГИ ДНЯ\n\n"+(C.uid>0?"Сейчас на троне: "+C.name+" — правит "+b3Dur(cur)+" и уже забрал "+((C.earn||0)+Math.floor((now-C.paid)/B3.per))+" ⭐":"Сейчас Корона у Стража — трон свободен! Победи Стража и стань королём")+
  (best?"\n🏆 Самое долгое правление сегодня: "+best.name+" — "+b3Dur(best.ms):"")+
  (top.length?"\n\n⚔️ Топ славы:\n"+top.map((x,i)=>["🥇","🥈","🥉"][i]+" "+x.name+" — "+x.sl+" славы").join("\n"):"")+
  "\n\nКорона приносит +4 ⭐ в час. Через 5 часов без смены короля приходит Страж. Забери её этой ночью? 👇\n\n👉 @VoinyEpohBot";
 await kvSet(env,k,{t:now});
 const kb={inline_keyboard:[[{text:"👑 Забрать Корону",url:B3_LINK}]]};let r=await tgApi(env,"sendPhoto",{chat_id:env.CHANNEL||CHANNEL,photo:"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+B3.img+"b3-crown-day.jpg",caption:t,reply_markup:kb});
 if(!r.ok)r=await tgApi(env,"sendMessage",{chat_id:env.CHANNEL||CHANNEL,text:t,reply_markup:kb});if(!r.ok)console.error("b3 eve",r.description)}
/* конец сезона (1-го числа): награда по лиге, рейтинг сжимается до 40%.
   02.12: раньше rkSeasonTick нигде не вызывался — сезон не закрывался, награды не приходили. Теперь:
   • tick закрывает сезон порциями по 25 игроков;
   • перед боем игрок со старым сезоном закрывается сразу (rkRoll), чтобы бой в новом месяце не «съел» награду;
   • одна награда на игрока за сезон — ключ rk_prize:<сезон>:<uid> в kv. */
async function rkPrize(env,uid,name,season,rating){const lg=league(rating),P=SEASON_PRIZE[lg];if(!P||isAdmin(env,uid))return 0;
  const g=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind("rk_prize:"+season+":"+uid,JSON.stringify({r:rating,lg,t:Date.now()})).run();if(!g.meta.changes)return 0;
  try{await doAction(env,{id:uid,name},"season_prize",P,{season:true})}catch(e){console.error("season",e)}
  try{await notify(env,uid,"🏆 Сезон рейтинга завершён! Твоя лига: "+LEAGUES[lg].ic+" "+LEAGUES[lg].n+" ("+rating+").\n\nНаграда: "+[P.sp?"+"+P.sp+" прокруток":"",P.guar?"гарантированный эпик":"",P.tier===3?"легендарная карточка":P.tier===4?"мифическая карточка":""].filter(Boolean).join(", ")+" 🎁\n\nНовый сезон уже начался — рейтинг сжат до 40%. Вперёд!","⚔️ В бой")}catch(e){}
  return 1}
async function rkRoll(env,uid){const cur=seasonOf(Date.now());const u=await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,rating,rk_season FROM users WHERE id=?").bind(uid).first();
  if(!u||!u.rk_season||u.rk_season>=cur)return;
  const r=await env.DB.prepare("UPDATE users SET rating=?,rk_streak=0,rk_season=? WHERE id=? AND rk_season=?").bind(Math.floor((u.rating||0)*.4),cur,u.id,u.rk_season).run();
  if(r.meta.changes===1)await rkPrize(env,u.id,u.name,u.rk_season,u.rating||0)}
async function rkSeasonTick(env){const cur=seasonOf(Date.now()),k=(await kvGet(env,"rk_season_done"))||{};if(k.s===cur&&k.fin)return;
  if(k.s!==cur){k.s=cur;k.after=0;k.fin=0}
  const rows=(await env.DB.prepare("SELECT id FROM users WHERE rk_season IS NOT NULL AND rk_season<? AND id>? ORDER BY id LIMIT 25").bind(cur,k.after).all()).results;
  for(const u of rows){k.after=u.id;await rkRoll(env,u.id)}
  if(rows.length<25)k.fin=1;await kvSet(env,"rk_season_done",k)}
/* разовая починка 02.12: кто успел сыграть в декабре до закрытия сезона, тому сезон «2026-11» не закрылся.
   Рейтинг на 1 декабря берём из первого декабрьского боя (res.from): награда по нему, затем рейтинг = 40% от него + всё, что набрано в декабре. */
async function rkFix202612(env){if(Date.now()>=Date.UTC(2026,11,31,21,0)||await kvGet(env,"rk_fix_202612"))return;
  const lock=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES('rk_fix_202612_lock',?)").bind(String(Date.now())).run();if(!lock.meta.changes)return;
  const d0=Date.UTC(2026,11,1)-TZ,first=new Map();
  const ms=(await env.DB.prepare("SELECT a,b,ghost,res FROM rm WHERE created>=? AND res IS NOT NULL ORDER BY id").bind(d0).all()).results;
  for(const m of ms){let R={};try{R=JSON.parse(m.res||"{}")}catch(e){}for(const side of m.ghost?["a"]:["a","b"]){const uid=m[side];if(uid&&R[side]&&!first.has(uid))first.set(uid,R[side].from||0)}}
  let n=0,paid=0;
  for(const [uid,from] of first){const u=await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,rating,rk_season FROM users WHERE id=?").bind(uid).first();if(!u||u.rk_season!=="2026-12")continue;
    if(await kvGet(env,"rk_prize:2026-11:"+uid))continue;
    const nr=Math.max(0,Math.floor(from*.4)+((u.rating||0)-from));
    await env.DB.prepare("UPDATE users SET rating=? WHERE id=?").bind(nr,uid).run();n++;
    if(await rkPrize(env,uid,u.name,"2026-11",from))paid++}
  delete topCache.rktop;await kvSet(env,"rk_fix_202612",{t:Date.now(),fixed:n,paid});
  for(const a of ADMINS)try{await notify(env,a,"🛠 Рейтинг: сезон ноября закрыт задним числом для "+n+" игроков, сыгравших в декабре (награды: "+paid+"). Остальным сезон закрывается автоматически.")}catch(e){}}
/* брошенные бои доигрываются сами (раз в 5 секунд), чтобы карточки не зависали */
async function rkTick(env){for(const m of (await env.DB.prepare("SELECT * FROM rm WHERE phase<>'done' AND until<? LIMIT 5").bind(Date.now()-1000).all()).results)await rkAdvance(env,m);
  await env.DB.prepare("DELETE FROM rq WHERE t<?").bind(Date.now()-10*60e3).run()}
/* ---------- странствующий торговец на рынке ----------
   Каждые 3 часа новый товар: 4 обычных/редких, 1 эпическая и «звезда витрины» (легендарная, иногда мифическая).
   Каждая карточка в одном экземпляре на всех, цена на 50–60% выше оценки. «Ошибку печати», богатырей, легенды 1 из 1 и половинки не продаёт.
   Ещё торговец ищет двух воинов и платит за них на 30% больше оценки (до 5 карточек каждого за смену, одну от игрока). */
const traderSlot=t=>Math.floor((t+TZ)/TRADER_MS);
function traderGen(slot,ctx){const R=rng(slot*7919+13),pickIn=a=>a[Math.floor(R()*a.length)],base=t=>HEROES.map((H,i)=>i).filter(i=>i<NBASE&&HEROES[i][2]===t);
  const finPick=w=>{let x=R()*w.reduce((a,b)=>a+b,0);for(let i=0;i<w.length;i++){x-=w[i];if(x<0)return i}return 0};
  const plan=[[R()<.6?0:1,[70,22,8]],[R()<.6?0:1,[70,22,8]],[R()<.5?0:1,[70,22,8]],[1,[60,30,10]],[2,[60,30,10]],R()<.1?[4,[80,20]]:[3,[70,25,5]]];
  const items=plan.map(([t,w],i)=>{const h=pickIn(base(t));let f=finPick(w);while(f>0&&ctx.issuedOf(h,f)>=FIN[f].run)f--;
    const B=cardBody(h,f),v=priceOf(h,f,2,"123457",B.top),k=TRADER_MARKUP[0]+R()*(TRADER_MARKUP[1]-TRADER_MARKUP[0]);return {i,h,f,stats:B.stats,hue:B.hue,v,price:Math.round(v*k*100)/100,star:i===5?1:0}});
  const wantPool=HEROES.map((H,i)=>i).filter(i=>i<NBASE&&HEROES[i][2]<=3),wants=[];while(wants.length<2){const h=pickIn(wantPool);if(!wants.includes(h))wants.push(h)}
  return {slot,items,wants}}
function rng(seed){return ()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
async function traderStock(env){const slot=traderSlot(Date.now());return cached("trader"+slot,TRADER_MS,async()=>{
  let T=await kvGet(env,"trader");if(!T||T.slot!==slot){T=traderGen(slot,await makeCtx(env,false));await kvSet(env,"trader",T)}return T})}
async function traderInfo(env,me){const T=await traderStock(env),now=Date.now();
  const sold={};for(const r of (await env.DB.prepare("SELECT i,uid,name FROM trader_sold WHERE slot=?").bind(T.slot).all()).results)sold[r.i]={uid:r.uid,name:r.name};
  const wants=[];for(const h of T.wants){const n=((await env.DB.prepare("SELECT COUNT(*) AS n FROM trader_buy WHERE slot=? AND h=?").bind(T.slot,h).first())||{}).n||0;
    const mine=!!(await env.DB.prepare("SELECT 1 FROM trader_buy WHERE slot=? AND h=? AND uid=?").bind(T.slot,h,me.id).first());wants.push({h,left:Math.max(0,TRADER_WANT_N-n),mine})}
  return {left:(T.slot+1)*TRADER_MS-TZ-now,items:T.items.map(x=>({i:x.i,star:x.star,price:x.price,card:{id:"t"+x.i,h:x.h,f:x.f,no:0,sn:"??????",hue:x.hue,v:x.v,stats:x.stats,xp:0,wins:0,stars:0},sold:sold[x.i]||null})),wants,k:TRADER_WANT_K}}
async function traderBuy(env,me,p){const T=await traderStock(env),it=T.items[p.i|0];if(!it)fail("Нет такого товара");
  const u=await env.DB.prepare("SELECT cash,COALESCE(nick,name) AS n FROM users WHERE id=?").bind(me.id).first();if(!u||u.cash<it.price)fail("Не хватает "+fmtD(Math.max(0,it.price-((u&&u.cash)||0)))+" 🪙");
  const ins=await env.DB.prepare("INSERT OR IGNORE INTO trader_sold(slot,i,uid,name,t) VALUES(?,?,?,?,?)").bind(T.slot,it.i,me.id,u.n,Date.now()).run();if(ins.meta.changes!==1)fail("Эту карточку уже купили");
  try{return await doAction(env,me,"trader_take",{},{trader:it})}catch(e){await env.DB.prepare("DELETE FROM trader_sold WHERE slot=? AND i=? AND uid=?").bind(T.slot,it.i,me.id).run();throw e}}
async function traderSell(env,me,p){const T=await traderStock(env),h=p.h|0;if(!T.wants.includes(h))fail("Торговец сейчас не ищет этого воина");
  const n=((await env.DB.prepare("SELECT COUNT(*) AS n FROM trader_buy WHERE slot=? AND h=?").bind(T.slot,h).first())||{}).n||0;if(n>=TRADER_WANT_N)fail("Торговец уже набрал таких воинов. Жди новую смену");
  const ins=await env.DB.prepare("INSERT OR IGNORE INTO trader_buy(slot,h,uid) VALUES(?,?,?)").bind(T.slot,h,me.id).run();if(ins.meta.changes!==1)fail("Ты уже продал ему такого воина в эту смену");
  try{return await doAction(env,me,"trader_give",{id:p.id},{trader:{h,k:TRADER_WANT_K}})}catch(e){await env.DB.prepare("DELETE FROM trader_buy WHERE slot=? AND h=? AND uid=?").bind(T.slot,h,me.id).run();throw e}}
/* ---------- аукцион дня ----------
   В 20:00 по Минску одна редкая карточка: «Ошибка печати» обычного/редкого воина (если свободна) или золотой легендарный/мифический.
   Деньги ставки сразу списываются; перебили — возвращаются. Деньги победителя сгорают: это главный сток лишних денег. */
async function aucCur(env){const now=Date.now(),day=dayOf(now),d=new Date(now+TZ),start=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),AUC_HOUR)-TZ;
  let A=await env.DB.prepare("SELECT * FROM auc WHERE day=?").bind(day).first();
  if(!A&&now>=start-6*3600e3){const ctx=await makeCtx(env,false),R=Math.random;let h,f;
    const errFree=HEROES.map((H,i)=>i).filter(i=>i<NBASE&&HEROES[i][2]<=2&&ctx.issuedOf(i,4)<1);
    const gold=HEROES.map((H,i)=>i).filter(i=>i<NBASE&&HEROES[i][2]>=3&&ctx.issuedOf(i,3)<FIN[3].run);
    /* тиражи кончаются: если золотых легенд/мифов не осталось — голограмма легенды/мифа или золото эпика */
    const holo=HEROES.map((H,i)=>i).filter(i=>i<NBASE&&HEROES[i][2]>=3&&ctx.issuedOf(i,2)<FIN[2].run),gEp=HEROES.map((H,i)=>i).filter(i=>i<NBASE&&HEROES[i][2]===2&&ctx.issuedOf(i,3)<FIN[3].run);
    const pick=L=>L[Math.floor(R()*L.length)];
    if(errFree.length&&(R()<.5||!gold.length)){h=pick(errFree);f=4}else if(gold.length){h=pick(gold);f=3}else if(gEp.length){h=pick(gEp);f=3}else if(holo.length){h=pick(holo);f=2}
    if(h==null)return await env.DB.prepare("SELECT * FROM auc ORDER BY id DESC LIMIT 1").first();
    const B=cardBody(h,f),v=priceOf(h,f,2,"123457",B.top);
    try{await env.DB.prepare("INSERT INTO auc(day,h,f,stats,hue,v,min,start,until) VALUES(?,?,?,?,?,?,?,?,?)").bind(day,h,f,JSON.stringify(B.stats),B.hue,v,Math.round(v*.5),start,start+AUC_MS).run()}catch(e){}
    A=await env.DB.prepare("SELECT * FROM auc WHERE day=?").bind(day).first()}
  if(!A){A=await env.DB.prepare("SELECT * FROM auc ORDER BY id DESC LIMIT 1").first()}
  return A}
function aucView(A,me){if(!A)return null;const now=Date.now();
  return {id:A.id,phase:A.done||now>=A.until?"done":now>=A.start?"on":"soon",left:Math.max(0,(now<A.start?A.start:A.until)-now),start:A.start,
    card:{id:"a"+A.id,h:A.h,f:A.f,no:0,sn:"??????",hue:A.hue,v:A.v,stats:rj(A.stats,[]),xp:0,wins:0,stars:0},min:A.min,bid:A.bid,next:A.bid?Math.ceil(A.bid*(1+AUC_STEP)):A.min,top:A.top,top_name:A.top_name,n:A.n,mine:A.top===me.id}}
async function aucBid(env,me,p){const A=await aucCur(env),now=Date.now();if(!A||A.done||now<A.start||now>=A.until)fail("Сейчас торгов нет. Аукцион каждый день с "+AUC_HOUR+":00 до 20:00");
  if(A.top===me.id)fail("Твоя ставка и так первая");
  const next=A.bid?Math.ceil(A.bid*(1+AUC_STEP)):A.min,amt=Math.max(next,Math.ceil(+p.amt||0));
  const pay=await env.DB.prepare("UPDATE users SET cash=cash-? WHERE id=? AND cash>=?").bind(amt,me.id,amt).run();if(pay.meta.changes!==1)fail("Не хватает монет: нужно "+fmtD(amt)+" 🪙");
  const nm=await nameOf(env,me.id),until=Math.max(A.until,now+AUC_EXT);
  const up=await env.DB.prepare("UPDATE auc SET top=?,top_name=?,bid=?,n=n+1,until=?,ver=ver+1 WHERE id=? AND ver=? AND bid<? AND done=0").bind(me.id,nm,amt,until,A.id,A.ver,amt).run();
  if(up.meta.changes!==1){await env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=?").bind(amt,me.id).run();fail("Кто-то успел перебить ставку. Попробуй ещё раз")}
  if(A.top){await env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=?").bind(A.bid,A.top).run();
    await notify(env,A.top,"🔨 Твою ставку на аукционе перебил "+nm+": "+fmtD(amt)+" 🪙"+". Деньги вернулись. Успей перебить!","🔨 К аукциону",PAGE+"?shop=1")}
  delete topCache.feed;return aucView(await env.DB.prepare("SELECT * FROM auc WHERE id=?").bind(A.id).first(),me)}
/* разовая починка: победителям прошлых аукционов, кому карточка не выдалась (тираж «ошибки печати» успели занять) — выдаём */
let aucFixOk=0;async function aucFix(env){if(aucFixOk)return;aucFixOk=1;if(await kvGet(env,"aucfix1"))return;await kvSet(env,"aucfix1",{t:Date.now()});
  const L=(await env.DB.prepare("SELECT * FROM auc WHERE done=1 AND top IS NOT NULL AND top>0 ORDER BY id DESC LIMIT 14").all()).results;const out=[];
  for(const A of L){const has=await env.DB.prepare("SELECT id FROM cards WHERE h=? AND f=? AND (owner=? OR (how='auction' AND created>=?)) LIMIT 1").bind(A.h,A.f,A.top,A.until-36e5).first();if(has)continue;
    try{const u=await env.DB.prepare("SELECT name FROM users WHERE id=?").bind(A.top).first();await doAction(env,{id:A.top,name:(u&&u.name)||"Игрок"},"auc_win",{},{auc:{h:A.h,f:A.f,stats:rj(A.stats,[]),hue:A.hue,v:A.v}});
      await notify(env,A.top,"🏆 Извини за задержку! Карточка с аукциона «"+HEROES[A.h][0]+"», "+FIN[A.f].k.toLowerCase()+" — уже в твоей коллекции.","🎴 Смотреть");out.push(A.top+":"+HEROES[A.h][0])}catch(e){console.error("aucfix",e)}}
  for(const a of ADMINS)if(out.length)await notify(env,a,"🔧 Починка аукциона: выдал карточки — "+out.join(", "),"⚔️ Открыть")}
async function aucTick(env){try{await aucFix(env)}catch(e){console.error("aucfix",e)}const now=Date.now(),A=await aucCur(env);if(!A)return;
  if(!A.done&&now>=A.until&&now>=A.start){const t=await env.DB.prepare("UPDATE auc SET done=1 WHERE id=? AND done=0").bind(A.id).run();if(t.meta.changes!==1)return;
    if(A.top){try{const u=await env.DB.prepare("SELECT name FROM users WHERE id=?").bind(A.top).first();
      await doAction(env,{id:A.top,name:(u&&u.name)||"Игрок"},"auc_win",{},{auc:{h:A.h,f:A.f,stats:rj(A.stats,[]),hue:A.hue,v:A.v}});
      await notify(env,A.top,"🏆 Ты выиграл аукцион дня! «"+HEROES[A.h][0]+"», "+FIN[A.f].k.toLowerCase()+" — за "+fmtD(A.bid)+" 🪙"+". Карточка уже в коллекции.","🎴 Смотреть")}catch(e){console.error("auc win",e);
      /* не смогли выдать — возвращаем ставку, чтобы монеты не сгорели впустую */
      try{await env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=?").bind(A.bid,A.top).run();await notify(env,A.top,"⚠️ Не получилось выдать карточку аукциона — ставка "+fmtD(A.bid)+" 🪙 вернулась тебе. Напиши в поддержку, разберёмся!","🎴 Открыть игру")}catch(e2){}}}
    return}
  // за минуту до старта: рассылка «аукцион начинается»
  const k=await kvGet(env,"auc_note");if(!A.done&&now>=A.start-60e3&&now<A.start+AUC_MS&&(!k||k.id!==A.id||!k.done)){const st=k&&k.id===A.id?k:{id:A.id,after:0,done:0};
    const us=(await env.DB.prepare("SELECT id FROM users WHERE pm=1 AND id>? ORDER BY id LIMIT 25").bind(st.after).all()).results;
    for(const u of us){await notify(env,u.id,"🔨 Аукцион дня начинается! Сегодня на кону: «"+HEROES[A.h][0]+"», "+FIN[A.f].k.toLowerCase()+" — "+(A.f===4?"единственная в мире":"золотая")+". Стартовая ставка "+fmtD(A.min)+" 🪙"+", торги до 20:00.","🔨 Участвовать",PAGE+"?shop=1");st.after=u.id}
    if(us.length<25)st.done=1;await kvSet(env,"auc_note",st);return}
  // за полчаса до конца: «последние 30 минут»
  const end=A.until-30*60e3,k2=await kvGet(env,"auc_note2");if(!A.done&&now>=end&&now<A.until&&(!k2||k2.id!==A.id||!k2.done)){const st=k2&&k2.id===A.id?k2:{id:A.id,after:0,done:0};
    const us=(await env.DB.prepare("SELECT id FROM users WHERE pm=1 AND id>? ORDER BY id LIMIT 25").bind(st.after).all()).results;
    for(const u of us){await notify(env,u.id,"⏰ Аукцион закрывается через 30 минут! «"+HEROES[A.h][0]+"», "+FIN[A.f].k.toLowerCase()+": "+(A.bid?"ставка "+fmtD(A.bid)+" 🪙"+" от "+A.top_name+". Перебьёшь?":"ставок ещё нет — забирай за стартовую "+fmtD(A.min)+" 🪙"+"!"),"🔨 К аукциону",PAGE+"?shop=1");st.after=u.id}
    if(us.length<25)st.done=1;await kvSet(env,"auc_note2",st)}}
/* ---------- турнир выходных: каждую субботу в 20:00 по Минску ----------
   Регистрация всю неделю (до 64 игроков). В 20:00 сетка на выбывание, каждый матч — живой бой на арене.
   Сервер сам создаёт бои, двигает раунды (раз в 5 секунд) и раздаёт призы. */
const TOUR_MAX=64, TOUR_PRIZE=[{cash:10000,sp:10,guar:1},{cash:3000,sp:5},{cash:1000,sp:3}];
function nextStart(after){const loc=new Date(after+TZ),dow=loc.getUTCDay(),mid=Date.UTC(loc.getUTCFullYear(),loc.getUTCMonth(),loc.getUTCDate())-TZ;
  let t=mid+((6-dow+7)%7)*864e5+20*3600e3;if(t<=after)t+=7*864e5;return t}
async function curTour(env){let T=await env.DB.prepare("SELECT * FROM tours WHERE phase IN ('reg','run') ORDER BY id DESC LIMIT 1").first();
  if(!T){const now=Date.now();await env.DB.prepare("INSERT INTO tours(start,phase,round,created) VALUES(?,'reg',0,?)").bind(nextStart(now),now).run();
    T=await env.DB.prepare("SELECT * FROM tours WHERE phase='reg' ORDER BY id DESC LIMIT 1").first()}return T}
async function tourCard(env,uid,pref){const q="SELECT * FROM cards WHERE owner=? AND list_price IS NULL AND away=0 AND room_id IS NULL AND f<>5 AND part=0";
  return (pref&&await env.DB.prepare(q+" AND id=?").bind(uid,pref).first())||await env.DB.prepare(q+" ORDER BY v DESC LIMIT 1").bind(uid).first()}
async function tourMatchRoom(env,T,m){const now=Date.now(),P=async u=>env.DB.prepare("SELECT * FROM tour_players WHERE tour=? AND uid=?").bind(T.id,u).first();
  const pa=await P(m.a),pb=await P(m.b),ca=await tourCard(env,m.a,pa&&pa.card),cb=await tourCard(env,m.b,pb&&pb.card);
  if(!ca||!cb){await env.DB.prepare("UPDATE tour_matches SET winner=? WHERE id=?").bind(ca||!cb?m.a:m.b,m.id).run();return}   // нет карточки — техническое поражение
  const code=Math.random().toString(36).slice(2,8);
  await env.DB.prepare("INSERT INTO rooms(code,priv,mode,host,host_name,hc,guest,guest_name,gc,phase,until,created,updated,tour) VALUES(?,1,0,?,?,?,?,?,?,'p0',?,?,?,?)")
    .bind(code,m.a,pa.name,JSON.stringify(await withGems(env,m.a,rowToCard(ca))),m.b,pb.name,JSON.stringify(await withGems(env,m.b,rowToCard(cb))),now+FIRST_PICK_MS,now,now,T.id).run();
  const r=await env.DB.prepare("SELECT id FROM rooms WHERE tour=? AND host=? AND guest=? ORDER BY id DESC LIMIT 1").bind(T.id,m.a,m.b).first();
  await env.DB.batch([env.DB.prepare("UPDATE cards SET room_id=? WHERE id IN (?,?)").bind(r.id,ca.id,cb.id),env.DB.prepare("UPDATE tour_matches SET room=? WHERE id=?").bind(r.id,m.id)]);
  const rn=["","1/32","1/16","1/8","1/4","полуфинал","финал"],left=await env.DB.prepare("SELECT COUNT(*) AS n FROM tour_matches WHERE tour=? AND round=?").bind(T.id,m.round).first();
  const stage=left.n===1?"ФИНАЛ":left.n===2?"полуфинал":"раунд "+m.round;
  for(const [u,o] of [[m.a,pb.name],[m.b,pa.name]])await notify(env,u,"🏆 Турнир, "+stage+": твой бой против "+o+" начался! 30 секунд на первый ход 👇","⚔️ В бой",PAGE+"?startapp=b_"+r.id+"_"+code)}
function roomWinner(r){const R=rj(r.rounds,[]);let w=R.filter(x=>x.h>x.g).length,l=R.filter(x=>x.g>x.h).length;
  if(w===l){w=R.reduce((a,x)=>a+x.h,0);l=R.reduce((a,x)=>a+x.g,0)}if(w===l)return Math.random()<.5?r.host:r.guest;return w>l?r.host:r.guest}
async function tourPrize(env,uid,P,txt){try{await doAction(env,{id:uid,name:await nameOf(env,uid)},"tour_prize",P,{tour:true})}catch(e){console.error("tour_prize",e)}if(txt)await notify(env,uid,txt,"🏆 Открыть игру")}
let tourBusy=null;
async function tourTick(env){if(tourBusy)return tourBusy;tourBusy=(async()=>{const now=Date.now();let T=await curTour(env);
  if(T.phase==="reg"){
    if(!T.reminded&&now>=T.start-15*60e3){await env.DB.prepare("UPDATE tours SET reminded=1 WHERE id=?").bind(T.id).run();
      for(const p of (await env.DB.prepare("SELECT uid FROM tour_players WHERE tour=?").bind(T.id).all()).results)await notify(env,p.uid,"🏆 Турнир начинается через 15 минут! Будь в игре, бои пойдут вживую","⚔️ Открыть игру")}
    if(now<T.start)return;
    const ps=(await env.DB.prepare("SELECT * FROM tour_players WHERE tour=? ORDER BY rowid LIMIT ?").bind(T.id,TOUR_MAX).all()).results.sort(()=>Math.random()-.5);
    if(ps.length<2){await env.DB.prepare("UPDATE tours SET phase='done' WHERE id=?").bind(T.id).run();for(const p of ps)await notify(env,p.uid,"🏆 Турнир не состоялся: мало участников. Регистрация на следующий уже открыта!","Открыть игру");return}
    let size=2;while(size<ps.length)size*=2;const byes=size-ps.length;let i=0;
    for(let k=0;k<size/2;k++){const a=ps[i++].uid,b=k<byes?null:ps[i++].uid;
      await env.DB.prepare("INSERT INTO tour_matches(tour,round,slot,a,b,winner) VALUES(?,1,?,?,?,?)").bind(T.id,k,a,b,b?null:a).run()}
    await env.DB.prepare("UPDATE tours SET phase='run',round=1 WHERE id=?").bind(T.id).run();T=await curTour(env);
    for(const m of (await env.DB.prepare("SELECT * FROM tour_matches WHERE tour=? AND round=1 AND winner IS NULL").bind(T.id).all()).results)await tourMatchRoom(env,T,m);
    topCache.tour=null;return}
  if(T.phase!=="run")return;
  const ms=(await env.DB.prepare("SELECT * FROM tour_matches WHERE tour=? AND round=? ORDER BY slot").bind(T.id,T.round).all()).results;
  for(const m of ms){if(m.winner)continue;if(!m.room){await tourMatchRoom(env,T,m);continue}
    let r=await env.DB.prepare("SELECT * FROM rooms WHERE id=?").bind(m.room).first();r=r&&await roomAdvance(env,r);
    if(!r||r.phase==="cancel")await env.DB.prepare("UPDATE tour_matches SET winner=? WHERE id=?").bind(m.a,m.id).run();
    else if(r.phase==="done")await env.DB.prepare("UPDATE tour_matches SET winner=? WHERE id=?").bind(roomWinner(r),m.id).run()}
  const done=(await env.DB.prepare("SELECT * FROM tour_matches WHERE tour=? AND round=? ORDER BY slot").bind(T.id,T.round).all()).results;
  if(done.some(m=>!m.winner))return;
  const loser=m=>m.b==null?null:(m.winner===m.a?m.b:m.a);
  if(done.length===1){const m=done[0],champ=m.winner,fin=loser(m);
    const semis=T.round>1?(await env.DB.prepare("SELECT * FROM tour_matches WHERE tour=? AND round=?").bind(T.id,T.round-1).all()).results.map(loser).filter(Boolean):[];
    const cn=await nameOf(env,champ);
    await env.DB.prepare("UPDATE tours SET phase='done',champion=?,champion_name=? WHERE id=?").bind(champ,cn,T.id).run();
    await kvSet(env,"champion",{uid:champ,name:cn,until:now+7*864e5});topCache={};
    await env.DB.prepare("UPDATE users SET vip_until=MAX(vip_until,?) WHERE id=?").bind(now+7*864e5,champ).run();
    const SP=await kvGet(env,"tsp:"+T.id);if(SP&&SP.uid){const addS=async(u,n)=>{if(!u)return;await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(n,u).run();await notify(env,u,"⭐ Бонус Турнира имени "+SP.name+": +"+n+" ⭐ на баланс!","⚔️ Открыть игру")};
      try{await addS(champ,300);if(fin)await addS(fin,150);for(const u of semis)await addS(u,50)}catch(e){console.error("tsp prize",e)}}
    await tourPrize(env,champ,TOUR_PRIZE[0],"🏆 ТЫ ЧЕМПИОН ТУРНИРА! +10 000 🪙, +10 прокруток, гарантированная эпическая карточка, VIP на 7 дней и кубок 🏆 у ника на неделю!");
    if(fin)await tourPrize(env,fin,TOUR_PRIZE[1],"🥈 Второе место в турнире! +3 000 🪙 и +5 прокруток. В следующую субботу — за кубком!");
    for(const u of semis)await tourPrize(env,u,TOUR_PRIZE[2],"🥉 Полуфинал турнира! +1 000 🪙 и +3 прокрутки");
    await trophyAdd(env,champ,"tour:"+T.id,"🏆","Чемпион турнира "+dayOf(T.start||now));
    try{const cn=await nameOf(env,champ),fans=(await env.DB.prepare("SELECT f.uid,COALESCE(u.nick,u.name) AS name FROM friends f JOIN users u ON u.id=f.uid WHERE f.fid=? AND f.t<? AND COALESCE(json_extract(u.state,'$.nOp'),0)>=? LIMIT 300").bind(champ,T.start||now,FOL.live).all()).results;
      for(const f of fans){try{await doAction(env,{id:f.uid,name:f.name},"grant",{item:"small",pid:"fan:"+T.id+":"+f.uid},{grant:true});await notify(env,f.uid,"🏆 "+cn+", на которого ты подписан, выиграл турнир! Тебе как болельщику — 🧩 Малый сундук, уже открыт в игре 🎁","🎁 Открыть игру")}catch(e){}}}catch(e){console.error("fans",e)}if(fin)await trophyAdd(env,fin,"tour:"+T.id,"🥈","Финалист турнира "+dayOf(T.start||now));for(const u of semis)await trophyAdd(env,u,"tour:"+T.id,"🥉","Полуфинал турнира "+dayOf(T.start||now));
    return}
  const ws=done.map(m=>m.winner);
  for(let k=0;k<ws.length/2;k++)await env.DB.prepare("INSERT INTO tour_matches(tour,round,slot,a,b) VALUES(?,?,?,?,?)").bind(T.id,T.round+1,k,ws[2*k],ws[2*k+1]).run();
  await env.DB.prepare("UPDATE tours SET round=round+1 WHERE id=?").bind(T.id).run();T=await curTour(env);
  for(const m of (await env.DB.prepare("SELECT * FROM tour_matches WHERE tour=? AND round=?").bind(T.id,T.round).all()).results)await tourMatchRoom(env,T,m);
  })().catch(e=>console.error("tour",e)).finally(()=>{tourBusy=null});return tourBusy}
async function tourApi(env,me,a,p){const now=Date.now();
  if(a==="tour_get"){await tourTick(env);const T=await curTour(env),last=await env.DB.prepare("SELECT * FROM tours WHERE phase='done' AND champion IS NOT NULL ORDER BY id DESC LIMIT 1").first();
    const players=(await env.DB.prepare("SELECT uid,name,card FROM tour_players WHERE tour=?").bind(T.id).all()).results,nm={};players.forEach(x=>nm[x.uid]=x.name);
    const mine=players.find(x=>x.uid===me.id);
    const mt=T.phase==="run"?(await env.DB.prepare("SELECT m.*,r.phase AS rphase,r.code AS rcode FROM tour_matches m LEFT JOIN rooms r ON r.id=m.room WHERE m.tour=? ORDER BY m.round,m.slot").bind(T.id).all()).results:[];
    const SPN=await kvGet(env,"tsp:"+T.id);
    return {sp:SPN&&SPN.uid?{name:SPN.name,uid:SPN.uid}:null,id:T.id,phase:T.phase,start:T.start,left:Math.max(0,T.start-now),round:T.round,count:players.length,max:TOUR_MAX,me:mine?{card:mine.card}:null,
      matches:mt.map(m=>({round:m.round,a:m.a,b:m.b,an:nm[m.a]||"?",bn:m.b?nm[m.b]||"?":null,winner:m.winner,room:m.room,live:LIVE.includes(m.rphase),code:(m.a===me.id||m.b===me.id)?m.rcode:undefined})),
      last:last?{name:last.champion_name,uid:last.champion}:null,prize:"🏆 10 000 🪙 + 10 прокруток + эпик + VIP на неделю + кубок у ника"}}
  const T=await curTour(env);
  if(a==="tour_join"){if(T.phase!=="reg")fail("Турнир уже идёт, регистрация закрыта");
    const c=await env.DB.prepare("SELECT * FROM cards WHERE id=? AND owner=? AND f<>5 AND part=0").bind(p.id|0,me.id).first();if(!c)fail("Выбери свою карточку (не «Основателя»)");
    const n=await env.DB.prepare("SELECT COUNT(*) AS n FROM tour_players WHERE tour=?").bind(T.id).first();const was=await env.DB.prepare("SELECT 1 FROM tour_players WHERE tour=? AND uid=?").bind(T.id,me.id).first();
    if(!was&&n.n>=TOUR_MAX)fail("Все "+TOUR_MAX+" мест заняты");
    await env.DB.prepare("INSERT INTO tour_players(tour,uid,name,card) VALUES(?,?,?,?) ON CONFLICT(tour,uid) DO UPDATE SET card=excluded.card,name=excluded.name").bind(T.id,me.id,await nameOf(env,me.id),c.id).run();return {}}
  if(a==="tour_leave"){if(T.phase!=="reg")fail("Турнир уже идёт");await env.DB.prepare("DELETE FROM tour_players WHERE tour=? AND uid=?").bind(T.id,me.id).run();return {}}
  if(a==="tour_admin"){if(!isAdmin(env,me.id))fail("Нет доступа");if(T.phase!=="reg")fail("Турнир уже идёт");
    await env.DB.prepare("UPDATE tours SET start=?,reminded=1 WHERE id=?").bind(now+Math.max(0,+p.min||0)*60e3,T.id).run();return {}}
  fail("Неизвестное действие")}

/* x2 к пополнению: сколько ещё бонусных звёзд даст активированный промокод (берём самый щедрый неиспользованный) */
/* +N ⭐ сверху к следующему пополнению (промокод с bon), действует до bon_until */
async function bonLeft(env,uid,n){const r=await env.DB.prepare("SELECT bon FROM promo_uses WHERE uid=? AND bon>0 AND bon_until>? AND bmin<=? ORDER BY bon DESC LIMIT 1").bind(uid,Date.now(),n==null?1e9:n).first();return r?r.bon:0}
/* все действующие «+⭐ к пополнению» игрока: [{bon,bmin}] — клиент подсвечивает суммы, с которых бонус сработает */
async function bonList(env,uid){return (await env.DB.prepare("SELECT bon,bmin,bon_until AS until FROM promo_uses WHERE uid=? AND bon>0 AND bon_until>? ORDER BY bon DESC LIMIT 5").bind(uid,Date.now()).all()).results}
const TOPUP_PROMOS="FROM promo_uses WHERE uid=? AND x2>0 AND x2d=0";
const topupBonusSql="MIN(x2,?*(xmul-1))";
async function topupPromos(env,uid){
  return (await env.DB.prepare("SELECT MAX(x2) AS cap,xmul AS mul "+TOPUP_PROMOS+" GROUP BY xmul ORDER BY xmul DESC")
    .bind(uid).all()).results;
}
async function topupBonus(env,uid,n){
  return env.DB.prepare("SELECT "+topupBonusSql+" AS bonus,xmul "+TOPUP_PROMOS+" ORDER BY bonus DESC,xmul DESC,t,code LIMIT 1").bind(n,uid).first();
}
/* ---------- 🎟 промокоды: админ создаёт, игрок вводит один раз. По кодам видно, из какого видео и с какой площадки пришли люди ---------- */
const promoKey=c=>String(c||"").toUpperCase().replace(/Ё/g,"Е").replace(/[^A-ZА-Я0-9_-]/g,"").slice(0,24);
/* ---------- 🎥 эфир: «открываю за тебя» — карточка зрителю по одноразовому коду (48 ч) ---------- */
const LIVE_OWNER=-5,LIVE_TTL=48*36e5,LIVE_SP=[[3,22],[5,22],[7,16],[10,16],[15,10],[20,7],[30,5],[50,2]];
const liveSp=()=>{let r=Math.random()*LIVE_SP.reduce((a,x)=>a+x[1],0);for(const [n,w] of LIVE_SP){r-=w;if(r<0)return n}return 3};
async function liveApi(env,me,a,p){if(!isAdmin(env,me.id))fail("Нет доступа");const now=Date.now();
  if(a==="live_sd_bank"){const B=(await kvGet(env,"sd_bank"))||{lim:300,used:0};if(p.lim!=null){B.lim=Math.max(0,Math.min(100000,Math.floor(+p.lim||0)))}if(p.reset)B.used=0;await kvSet(env,"sd_bank",B);return B}
  if(a==="live_sd_new"){const B=(await kvGet(env,"sd_bank"))||{lim:300,used:0},left=B.lim-B.used;let n=Math.floor(+p.stars||0);
    if(!n){const ok=SD_PR.filter(x=>x<=left);if(!ok.length)fail("Банк закончился — увеличь лимит");n=ok[Math.floor(Math.random()*ok.length)]}
    if(n<1||n>1000)fail("Приз — от 1 до 1000 ⭐");if(n>left)fail("В банке осталось только "+left+" ⭐");
    let code="";for(let i=0;i<20;i++){const c=String(100000+Math.floor(Math.random()*900000));if(!(await env.DB.prepare("SELECT 1 FROM sd_drop WHERE code=?").bind(c).first())&&!(await env.DB.prepare("SELECT 1 FROM live_drop WHERE code=?").bind(c).first())){code=c;break}}if(!code)fail("Попробуй ещё раз");
    await env.DB.prepare("INSERT INTO sd_drop(code,stars,t) VALUES(?,?,?)").bind(code,n,now).run();B.used+=n;await kvSet(env,"sd_bank",B);return {code,stars:n,bank:B}}
  if(a==="live_sd_get"){const D=await env.DB.prepare("SELECT code,stars,by_uid,name,got_t,t FROM sd_drop WHERE code=?").bind(String(p.code||"")).first();if(!D)fail("Нет такого кода");
    if(!D.by_uid&&now>D.t+SD_TTL){const B=(await kvGet(env,"sd_bank"))||{lim:300,used:0};const del=await env.DB.prepare("DELETE FROM sd_drop WHERE code=? AND by_uid IS NULL").bind(D.code).run();if(del.meta.changes===1){B.used=Math.max(0,B.used-D.stars);await kvSet(env,"sd_bank",B)}return {...D,gone:1}}
    return {...D,name:D.by_uid?D.name:null}}
  if(a==="live_open"){const name=String(p.name||"").trim().replace(/^@/,"").slice(0,32);if(!name)fail("Напиши ник зрителя");
    const r=(await doAction(env,me,"live_roll",{},{grant:true})).res,c=r&&r.card;if(!c||!c.id)fail("Не получилось открыть");
    const mv=await env.DB.prepare("UPDATE cards SET owner=?,away=0,dest=NULL WHERE id=? AND owner=?").bind(LIVE_OWNER,c.id,me.id).run();if(mv.meta.changes!==1)fail("Карточка не отложилась");
    let code="";for(let i=0;i<20;i++){const b=new Uint32Array(1);crypto.getRandomValues(b);code=String(100000+b[0]%900000);if(!(await env.DB.prepare("SELECT 1 FROM live_drop WHERE code=?").bind(code).first()))break}
    const sp=liveSp();await env.DB.prepare("INSERT INTO live_drop(code,card,name,t,sp) VALUES(?,?,?,?,?)").bind(code,c.id,name,now,sp).run();
    const row=await env.DB.prepare("SELECT * FROM cards WHERE id=?").bind(c.id).first();return {code,name,sp,card:pub(rowToCard(row)),until:now+LIVE_TTL}}
  if(a==="live_tt"){if(!env.TT)fail("Чтение чата TikTok работает только на сервере игры");const op=String(p.op||"status");
    if(op==="start"){await env.DB.prepare("DELETE FROM live_chat WHERE t<?").bind(now-864e5).run();return await env.TT.start(p.user)}if(op==="stop")return await env.TT.stop();return env.TT.status()}
  if(a==="live_feed"){const after=Math.max(0,p.after|0);const rows=(await env.DB.prepare("SELECT id,uid,nick,text,pic,kind,t FROM live_chat WHERE id>? ORDER BY id DESC LIMIT 80").bind(after).all()).results.reverse();
    const last=after?null:((await env.DB.prepare("SELECT MAX(id) AS m FROM live_chat").first())||{}).m||0;return {rows:after?rows:rows.slice(-15),last:after?undefined:last,tt:env.TT?env.TT.status():null}}
  if(a==="live_list"){const L=(await env.DB.prepare("SELECT d.*,c.h,c.f,c.v,COALESCE(u.nick,u.name) AS who FROM live_drop d LEFT JOIN cards c ON c.id=d.card LEFT JOIN users u ON u.id=d.by_uid ORDER BY d.t DESC LIMIT 60").all()).results;
    return {list:L.map(x=>({code:x.code,name:x.name,sp:x.sp||0,t:x.t,h:x.h,f:x.f,v:x.v,who:x.who||null,got:x.got_t||0,exp:!x.got_t&&now>x.t+LIVE_TTL?1:0}))}}
  fail("Неизвестное действие")}
/* ⭐ «Сундук в эфире»: админ создаёт код на N звёзд, кто первый ввёл — забрал. Банк на стрим: kv sd_bank {lim,used} */
const SD_TTL=30*60e3,SD_PR=[5,10,10,10,25,25,50,100];
async function sdClaim(env,me,code){const D=await env.DB.prepare("SELECT * FROM sd_drop WHERE code=?").bind(code).first();if(!D)return null;const now=Date.now();
  if(D.by_uid)fail(D.by_uid===me.id?"Ты уже забрал эти звёзды 😉":"Не успел — эти звёзды уже забрали! Жди следующий сундук");if(now>D.t+SD_TTL)fail("Код из сундука действовал 30 минут — срок закончился");
  const g=await env.DB.prepare("UPDATE sd_drop SET by_uid=?,name=?,got_t=? WHERE code=? AND by_uid IS NULL").bind(me.id,String(me.name||"Игрок").slice(0,40),now,code).run();if(g.meta.changes!==1)fail("Не успел — эти звёзды уже забрали!");
  await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(D.stars,me.id).run();return {code,st:D.stars,sp:0,cash:0}}
async function liveClaim(env,me,code){const D=await env.DB.prepare("SELECT * FROM live_drop WHERE code=?").bind(code).first();if(!D)return null;const now=Date.now();
  if(D.by_uid)fail(D.by_uid===me.id?"Эта карточка уже твоя 😉":"Эту карточку уже забрали");if(now>D.t+LIVE_TTL)fail("Код с эфира действовал 48 часов — срок закончился");
  const g=await env.DB.prepare("UPDATE live_drop SET by_uid=?,got_t=? WHERE code=? AND by_uid IS NULL").bind(me.id,now,code).run();if(g.meta.changes!==1)fail("Эту карточку уже забрали");
  await env.DB.prepare("UPDATE cards SET owner=? WHERE id=? AND owner=?").bind(me.id,D.card,LIVE_OWNER).run();
  if(D.sp)try{await doAction(env,me,"tour_prize",{sp:D.sp},{tour:1})}catch(e){console.error("livesp",e)}
  const row=await env.DB.prepare("SELECT * FROM cards WHERE id=?").bind(D.card).first();
  for(const ad of ADMINS)try{await notify(env,ad,"🎥 Карточку с эфира забрали: код "+code+" («"+D.name+"») → "+(me.nick||me.name||me.id)+" (id "+me.id+"), "+(row?HEROES[row.h][0]:"?"),"⚔️ Открыть")}catch(e){}
  return {live:1,card:row?pub(rowToCard(row)):null,name:D.name,sp:D.sp||0}}
/* ---------- 🔥 акция «пригласи 3 друзей → VIP на 7 дней + x2 к пополнению звёзд» (включает админ на N часов) ---------- */
const REF3={need:5,open:30,vip:2,days:7,x2:500,late:6*36e5};
async function ref3Cur(env){return cached("ref3",env.TEST==="1"?0:5e3,async()=>{const C=await kvGet(env,"ref3");return C&&C.end?C:null})}
async function ref3Count(env,C,uid){return ((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE ref=? AND banned=0 AND created>=? AND created<? AND COALESCE(json_extract(state,'$.nOp'),0)>=?").bind(uid,C.start,C.end,(C.gold?REF3.open:CHAL_OPEN)).first())||{}).n||0}
const REF_GOLD_TEXT="👑 ПРИГЛАСИ 5 ДРУЗЕЙ — ПОЛУЧИ ЗОЛОТО!\n\nПригласи 5 новых игроков по своей ссылке до полуночи по Минску. Друг засчитывается после первых 30 открытых карточек.\n\n🎁 Награда на 7 дней: VIP Золото, золотая плашка у ника и золотое оформление профиля. Выдача автоматическая.\n\nЖми на плашку акции в игре, чтобы поделиться приглашением.";
let refGoldBroadcastBusy=false;
async function refGoldBroadcast(env,C){
  if(!C.gold||Date.now()>=C.end||refGoldBroadcastBusy)return;
  refGoldBroadcastBusy=true;
  try{await blastRun(env,{id:"ref-gold-"+C.id,dm:REF_GOLD_TEXT,photo:"assets/ref-gold-20261123.jpg",btn:"👥 Открыть игру",link:""})}
  finally{refGoldBroadcastBusy=false}
}
async function ref3Tick(env){
  const C=await ref3Cur(env),now=Date.now();
  if(!C||now>C.end+REF3.late)return;
  const rows=(await env.DB.prepare("SELECT ref AS uid,COUNT(*) AS n FROM users WHERE ref IS NOT NULL AND banned=0 AND created>=? AND created<? AND COALESCE(json_extract(state,'$.nOp'),0)>=? GROUP BY ref HAVING COUNT(*)>=?").bind(C.start,C.end,(C.gold?REF3.open:CHAL_OPEN),C.need||3).all()).results;
  for(const r of rows){
    if(isAdmin(env,r.uid))continue;
    const duration=REF3.days*864e5;
    const batch=[
      env.DB.prepare("INSERT OR IGNORE INTO ref3_got(camp,uid,t) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND banned=0)").bind(C.id,r.uid,now,r.uid),
      env.DB.prepare("UPDATE users SET vip_t=CASE WHEN vip_until>? THEN MAX(vip_t,?) ELSE ? END,vip_until=MAX(vip_until,?)+? WHERE id=? AND changes()=1").bind(now,REF3.vip,REF3.vip,now,duration,r.uid)
    ];
    if(C.gold)batch.push(env.DB.prepare("INSERT INTO kv(k,v) SELECT ?,? WHERE changes()=1 ON CONFLICT(k) DO UPDATE SET v=MAX(CAST(kv.v AS INTEGER),?)+?").bind("ref-gold:"+r.uid,now+duration,now,duration));
    const result=await env.DB.batch(batch);
    if(!result[0].meta.changes)continue;
    delete topCache.nfx;delete topCache["ref-gold-profiles"];
    try{await notify(env,r.uid,C.gold?"👑 Награда за 5 друзей: VIP Золото, золотая плашка и золотой профиль на 7 дней уже в игре!":"🎉 Акция выполнена! VIP уже включён на 7 дней.","👑 Открыть игру")}catch(e){}
  }
  await refGoldBroadcast(env,C);
}
async function ref3Api(env,me,a,p){const now=Date.now();
  if(a==="ref3_get"){const C=await ref3Cur(env);if(!C)return {on:0};const got=!!(await env.DB.prepare("SELECT 1 FROM ref3_got WHERE camp=? AND uid=?").bind(C.id,me.id).first());
    return {on:now<C.end?1:0,start:C.start,end:C.end,n:await ref3Count(env,C,me.id),need:C.need||3,open:C.gold?REF3.open:CHAL_OPEN,gold:!!C.gold,got:got?1:0,days:REF3.days,x2:REF3.x2,
      adm:isAdmin(env,me.id)?{done:((await env.DB.prepare("SELECT COUNT(*) AS n FROM ref3_got WHERE camp=?").bind(C.id).first())||{}).n||0,fresh:((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE ref IS NOT NULL AND created>=? AND created<?").bind(C.start,Math.min(now,C.end)).first())||{}).n||0}:undefined}}
  if(!isAdmin(env,me.id))fail("Нет доступа");
  if(a==="ref3_start"){
    const C=await ref3Cur(env);if(C&&now<C.end)fail("Акция уже идёт");
    const end=(Math.floor((now+TZ)/864e5)+1)*864e5-TZ;
    const id="gold-"+now;
    await kvSet(env,"ref3",{id,start:now,end,need:REF3.need,gold:true});
    delete topCache.ref3;return {id,end};
  }
  if(a==="ref3_stop"){const C=await ref3Cur(env);if(!C||now>=C.end)fail("Акция не идёт");C.end=now;await kvSet(env,"ref3",C);delete topCache.ref3;return {end:now}}
  fail("Неизвестное действие")}
/* ---------- ⚔️ «Выбор серии»: зрители решают, что будет в следующей серии ---------- */
/* 🗳 несколько голосований за серии одновременно */
const VOTES=[
 {id:"sn5",ep:5,gate:0,vid:"assets/ep/sn5.mp4?v=1",poster:"assets/ep/sn5.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · 200 снайперов · серия 5",q:"Снайперы отбили сержанта Волкова — все двести снова вместе. Но король Генрих приказал казнить всех пленных французов. Снайперы могут его остановить, но тогда Генрих станет врагом. Как поступить?",
  opts:[{k:"s",ic:"✋",n:"Остановить казнь",d:"спасти пленных французов"},{k:"n",ic:"🤐",n:"Не вмешиваться",d:"война есть война"}],sp:3,url:"",urlIg:"",socSp:3,socWait:20,start:Date.UTC(2026,11,1,18,0),end:Date.UTC(2026,11,31,21,0)},
 {id:"we1k",ep:11,gate:0,vid:"assets/ep/we1k.mp4?v=1",poster:"assets/ep/we1k.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · 200 солдат · серия 11",q:"Солдаты остались с Леонидом и разбили колесницы Ксеркса, но патронов — на один бой. Ночью Наполеон показывает золотой шатёр: там спит Ксеркс, охраны мало. Но если уйти — проход останется без защиты. Что выберут солдаты?",
  opts:[{k:"x",ic:"🌙",n:"Вылазка за Ксерксом",d:"один удар — и конец войне"},{k:"p",ic:"🛡️",n:"Держать проход",d:"стоять до конца"}],sp:3,url:"",urlIg:"",socSp:3,socWait:20,start:Date.UTC(2026,11,1,18,0),end:Date.UTC(2026,11,31,21,0)},
 {id:"sh5",ep:5,gate:0,vid:"assets/ep/sh5.mp4?v=1",poster:"assets/ep/sh5.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · Шерлок у викингов · серия 5",q:"Бьёрн во всём признался и помог поймать корабельщика. На его карте — путь к деревне: нападение назначено на праздник Йоль, через три дня. Что сделает Холмс?",
  opts:[{k:"j",ic:"👑",n:"Рассказать ярлу всё",d:"даже про сына"},{k:"b",ic:"⚔️",n:"Бьёрн ведёт засаду",d:"и сам станет героем"}],sp:3,url:"",urlIg:"",socSp:3,socWait:20,start:Date.UTC(2026,11,1,18,0),end:Date.UTC(2026,11,31,21,0)},
 {id:"sn4",off:true,ep:4,gate:0,vid:"",poster:"assets/ep/sn4.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · 200 снайперов · серия 4",q:"Снайперы ночью взорвали французские бомбарды, но сержант Волков попал в плен. Герольд предлагает обмен: все винтовки — за сержанта. Как поступить?",
  opts:[{k:"g",ic:"🔫",n:"Отдать винтовки",d:"и спасти своего сержанта"},{k:"f",ic:"⚔️",n:"Отбить силой",d:"вернуть Волкова в бою"}],sp:3,url:"",urlIg:"",socSp:3,socWait:20,start:Date.UTC(2026,10,30,12,0),end:Date.UTC(2026,11,31,21,0)},
 {id:"we1j",off:true,ep:10,gate:0,vid:"",poster:"assets/ep/we1j.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · 200 солдат · серия 10",q:"Солдаты обрушили скалу на тропу и остановили Бессмертных. Маги Ксеркса предлагают зеркало домой — только сейчас. Что выберут солдаты?",
  opts:[{k:"h",ic:"🏠",n:"Вернуться домой",d:"через зеркало магов"},{k:"l",ic:"🛡️",n:"Остаться с Леонидом",d:"до самого конца"}],sp:3,url:"",urlIg:"",socSp:3,socWait:20,start:Date.UTC(2026,10,30,12,0),end:Date.UTC(2026,11,31,21,0)},
 {id:"sh4",off:true,ep:4,gate:0,vid:"",poster:"assets/ep/sh4.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · Шерлок у викингов · серия 4",q:"Холмс выследил тайную кузню: настоящий молот ярла плавят в слитки, а продаёт его Бьёрн — родной сын ярла. Что сделает Холмс?",
  opts:[{k:"j",ic:"👑",n:"Рассказать ярлу",d:"всю правду о сыне"},{k:"b",ic:"🤝",n:"Дать шанс Бьёрну",d:"пусть признается сам"}],sp:3,url:"",urlIg:"",socSp:3,socWait:20,start:Date.UTC(2026,10,30,12,0),end:Date.UTC(2026,11,31,21,0)},
 {id:"sn3",off:true,ep:3,gate:2,vid:"assets/ep/sn3.mp4?v=1",poster:"assets/ep/sn3.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · 200 снайперов · серия 3",q:"Снайперы сломали первую волну рыцарей при Азенкуре, но у каждого осталось 5 патронов, а французы выкатили 20 бомбард. Что сделают снайперы?",
  opts:[{k:"n",ic:"🌙",n:"Ночная вылазка",d:"подкрасться и взорвать пушки"},{k:"c",ic:"🏰",n:"Отступить к Кале",d:"к морю, вместе с англичанами"}],sp:3,url:"",urlIg:"",socSp:3,socWait:20,start:Date.UTC(2026,10,29,9,0),end:Date.UTC(2026,11,31,21,0)},
 {id:"we1i",off:true,ep:9,gate:2,vid:"assets/ep/we1i.mp4?v=1",poster:"assets/ep/we1i.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · 200 солдат · серия 9",q:"Солдаты и Наполеон отбили Ксеркса у Фермопил, но по горной тропе им в спину идут 10 000 Бессмертных. Что сделают солдаты?",
  opts:[{k:"h",ic:"🛡️",n:"Держать проход",d:"плечом к плечу с Наполеоном"},{k:"p",ic:"🗡️",n:"Удар на тропе",d:"встретить Бессмертных первыми"}],sp:3,url:"",urlIg:"",socSp:3,socWait:20,start:Date.UTC(2026,10,29,9,0),end:Date.UTC(2026,11,31,21,0)},
 {id:"sh3",off:true,ep:3,gate:2,vid:"assets/ep/sh3.mp4?v=1",poster:"assets/ep/sh3.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · Шерлок у викингов · серия 3",q:"Викинги разбили врага во фьорде, но золотой молот оказался подделкой — а кто-то из своих тихо уходит в лес. Что сделает Холмс?",
  opts:[{k:"s",ic:"✋",n:"Остановить сейчас",d:"при всех, прямо на празднике"},{k:"f",ic:"🕵️",n:"Тайно проследить",d:"и найти настоящий молот"}],sp:3,url:"",urlIg:"",socSp:3,socWait:20,start:Date.UTC(2026,10,29,9,0),end:Date.UTC(2026,11,31,21,0)},
 {id:"sn2",off:true,ep:2,gate:2,vid:"assets/ep/sn2.mp4?v=1",poster:"assets/ep/sn2.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · 200 снайперов · серия 2",q:"Снайперы победили лучников, но на горизонте 20 000 французских рыцарей — день битвы при Азенкуре. На чьей стороне снайперы?",
  opts:[{k:"e",ic:"🏴",n:"С англичанами",d:"против 20 000 рыцарей"},{k:"f",ic:"⚜️",n:"К французам",d:"за золото и замки"}],sp:3,url:"",urlIg:"",socSp:3,socWait:20,start:Date.UTC(2026,10,28,9,0),end:Date.UTC(2026,11,31,21,0)},
 {id:"we1h",off:true,ep:8,gate:2,vid:"assets/ep/we1h.mp4?v=1",poster:"assets/ep/we1h.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · 200 солдат · серия 8",q:"Наполеон стал императором Персии, но вернулся Ксеркс с армией в 10 раз больше. С кем пойдут солдаты?",
  opts:[{k:"n",ic:"🎩",n:"С Наполеоном",d:"биться против Ксеркса"},{k:"x",ic:"🤝",n:"Отдать Ксерксу",d:"и вернуться домой"}],sp:3,url:"",urlIg:"",socSp:3,socWait:20,start:Date.UTC(2026,10,28,9,0),end:Date.UTC(2026,11,31,21,0)},
 {id:"sh2",off:true,ep:2,gate:2,vid:"assets/ep/sh2.mp4?v=1",poster:"assets/ep/sh2.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · Шерлок у викингов · серия 2",q:"Скальд продал золотой молот врагам — 40 чёрных драккаров уже в фьорде. До полудня час. Как поступит Холмс?",
  opts:[{k:"j",ic:"📯",n:"Сказать ярлу",d:"и поднять викингов в бой"},{k:"d",ic:"⛵",n:"Отбить втроём",d:"тайно, на драккаре"}],sp:3,url:"",urlIg:"",socSp:3,socWait:20,start:Date.UTC(2026,10,28,9,0),end:Date.UTC(2026,11,31,21,0)},
 {id:"sh1",off:true,ep:1,gate:0,vid:"assets/ep/sh1.mp4?v=1",poster:"assets/ep/sh1.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · Шерлок Холмс у викингов · серия 1",q:"Холмс знает: молот украла дочь ярла Сигрид, чтобы остановить войну. Рассвет, ярл ждёт ответа. Что делать Холмсу?",
  opts:[{k:"t",ic:"🔍",n:"Сказать правду",d:"назвать вора — начнётся война"},{k:"s",ic:"🤫",n:"Сохранить тайну",d:"спасти мир, но рискнуть собой"}],sp:3,url:"",urlIg:"",socSp:3,socWait:20,start:Date.UTC(2026,10,28,0,0),end:Date.UTC(2026,11,31,21,0)},
 {id:"sn1",off:true,ep:1,gate:0,vid:"assets/ep/sn1.mp4?v=1",poster:"assets/ep/sn1.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · 200 снайперов против 500 лучников · серия 1",q:"Англия, 1415 год. У снайперов по 8 патронов, холм в дыму, а 500 лучников идут сквозь дым. Кто победит?",
  opts:[{k:"s",ic:"🎯",n:"Снайперы",d:"техника и точность"},{k:"a",ic:"🏹",n:"Лучники",d:"число и мастерство"}],sp:3,url:"",urlIg:"",socSp:3,socWait:20,start:Date.UTC(2026,10,28,0,0),end:Date.UTC(2026,11,31,21,0)},
 {id:"we1g",off:true,ep:7,gate:0,vid:"assets/ep/we1g.mp4?v=1",poster:"assets/ep/we1g.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · 200 солдат · серия 7",q:"Флот Ксеркса сгорел, но Наполеон уплыл на трофейном корабле в Персию — стать императором. Что делать солдатам?",
  opts:[{k:"c",ic:"🚤",n:"Догнать Наполеона",d:"на трофейных лодках"},{k:"l",ic:"👑",n:"Отпустить",d:"пусть захватит Персию"}],sp:3,url:"",urlIg:"",socSp:3,socWait:20,start:Date.UTC(2026,10,27,0,0),end:Date.UTC(2026,11,31,21,0)},
 {id:"hr1-chain",off:true,ep:1,gate:0,vid:"assets/ep/hr1.mp4?v=1",poster:"assets/ep/hr1.jpg",ser:"ХРАНИТЕЛЬ ЭПОХ",title:"Хранитель эпох · Серия 1 · Корабли, которые шли по земле",q:"1453 год. Турецкий флот обошёл цепь по суше и стоит в заливе. Что приказать императору?",opts:[{k:"fire",ic:"🔥",n:"Сжечь флот",d:"ночная вылазка"},{k:"wall",ic:"🛡️",n:"Закрыть берег",d:"снять бойцов со стен"},{k:"time",ic:"⏳",n:"Тянуть время",d:"ждать флот с запада"}],sp:3,url:"",urlIg:"",socSp:0,socWait:0,start:Date.UTC(2026,10,26,0),end:Date.UTC(2026,11,31,21)},
 {"id":"samurai2","off":true,"ep":2,"gate":0,"vid":"assets/ep/samurai2.mp4?v=1","poster":"assets/ep/samurai2.jpg","ser":"100 НА 100","title":"Рыцари против самураев · Продолжение","q":"Смотри продолжение битвы. У ворот появился учитель, которого считали погибшим, а за ним — страж крепости. Что прикажешь двум армиям?","opts":[{"k":"alliance","ic":"⚔️","n":"Сражаться вместе","d":"Объединить рыцарей и самураев против стража"},{"k":"retreat","ic":"🛡️","n":"Отступить","d":"Спасти отряды и раскрыть тайну учителя"}],"sp":3,"url":"","urlIg":"","socSp":0,"socWait":0,"start":1795294800000,"end":1798750800000},
 {id:"tk4-duel",off:true,ep:4,gate:0,vid:"assets/ep/tk4.mp4?v=1",poster:"assets/ep/tk4.jpg",ser:"ЧТО ЕСЛИ?",title:"«Что если?» · Танк против дракона · серия 4",q:"Вы выбрали остаться у короля. Теперь экипаж защищает замок: три снаряда против огненного дракона. Кто победит?",opts:[{k:"tank",ic:"🛡️",n:"Танк",d:"экипаж спасёт королевство"},{k:"dragon",ic:"🐉",n:"Дракон",d:"древняя сила окажется сильнее брони"}],sp:3,url:"",urlIg:"",socSp:0,socWait:0,start:Date.UTC(2026,10,20,0),end:Date.UTC(2026,11,31,21)}];
const VOTE_DEFAULT=VOTES[0];
/* gate: голосование открывается для игроков, только когда админ добавил ссылку на серию */
const vtOpenFor=(env,me,C)=>!C.gate||(C.gate===2?!!C.on:!!(C.url||C.urlIg))||isAdmin(env,me.id);
const vtKey=V=>V.id==="ep4"?"ep_vote":"ep_vote:"+V.id;
async function vtCfg(env,vid){const V=vid?VOTES.find(x=>x.id===vid):VOTES[0];if(!V||V.off)fail("Это голосование больше недоступно");const k=await kvGet(env,vtKey(V));return k&&k.id===V.id?{...V,...k}:V}
async function vtState(env,me){const now=Date.now(),out=[];for(const V of VOTES){if(V.off)continue;const C=await vtCfg(env,V.id);if(now<C.start||now>=C.end||!vtOpenFor(env,me,C))continue;
  const r=await env.DB.prepare("SELECT ch FROM ep_vote WHERE vid=? AND uid=?").bind(C.id,me.id).first();out.push({id:C.id,ep:C.ep,ser:C.ser||"",title:C.title,ch:r?r.ch:"",hid:C.gate===2&&!C.on?1:0})}return out}
async function voteApi(env,me,a,p){const C=await vtCfg(env,p&&p.vid),now=Date.now();
  const pub=async()=>{const R=(await env.DB.prepare("SELECT ch,COUNT(*) AS n FROM ep_vote WHERE vid=? GROUP BY ch").bind(C.id).all()).results;const cnt={};R.forEach(r=>cnt[r.ch]=r.n);const tot=R.reduce((x,r)=>x+r.n,0);
    const my=await env.DB.prepare("SELECT ch FROM ep_vote WHERE vid=? AND uid=?").bind(C.id,me.id).first();
    const so=await env.DB.prepare("SELECT open_t,got_t FROM ep_vote_soc WHERE vid=? AND uid=?").bind(C.id,me.id).first();const adm=isAdmin(env,me.id);
    const OWN=C.own?((await kvGet(env,"vtown:"+C.id))||[]):[],myOwn=OWN.find(x=>x.u===me.id);
    const admx=adm?{own:C.own?OWN.slice(-40).reverse():undefined,ownN:OWN.length,cnt,soc:((await env.DB.prepare("SELECT COUNT(*) AS n FROM ep_vote_soc WHERE vid=? AND got_t IS NOT NULL").bind(C.id).first())||{}).n||0,opened:((await env.DB.prepare("SELECT COUNT(*) AS n FROM ep_vote_soc WHERE vid=?").bind(C.id).first())||{}).n||0}:undefined;
    return {vid:C.vid||"",poster:C.poster||"",own:C.own?1:0,myOwn:myOwn?myOwn.t:"",on:now>=C.start&&now<C.end&&vtOpenFor(env,me,C)?1:0,id:C.id,ep:C.ep,ser:C.ser||"",gate:C.gate||0,pon:C.on?1:0,title:C.title,q:C.q,sp:C.sp,end:C.end,url:C.url||"",urlIg:C.urlIg||"",socSp:C.socSp,socWait:C.socWait,soc:{open:so&&so.open_t?so.open_t:0,got:so&&so.got_t?1:0,left:so&&so.open_t&&!so.got_t?Math.max(0,Math.ceil((so.open_t+C.socWait*1e3-now)/1e3)):null},adm:admx,my:my?my.ch:"",tot,opts:C.opts.map(o=>({...o,c:my||now>=C.end?(cnt[o.k]||0):undefined,pc:my||now>=C.end?(tot?Math.round((cnt[o.k]||0)*100/tot):0):undefined}))}};
  if(a==="vt_get")return pub();
  if(a==="vt_vote"){if(now<C.start||!vtOpenFor(env,me,C))fail("Голосование откроется с выходом новой серии");if(now>=C.end)fail("Голосование закончено — смотри следующую серию");const ch=String(p.ch||"");if(!C.opts.some(o=>o.k===ch))fail("Выбери вариант");
    const r=await env.DB.prepare("INSERT OR IGNORE INTO ep_vote(vid,uid,ch,t) VALUES(?,?,?,?)").bind(C.id,me.id,ch,now).run();if(!r.meta||r.meta.changes!==1)fail("Ты уже проголосовал");
    if(C.sp)await doAction(env,me,"tour_prize",{sp:C.sp,cash:0},{tour:1});try{await tkAct(env,me.id,"vote",WBE.act.vote,"vote:"+C.id,now)}catch(e){}const res=await pub();res.hit=1;return res}
  /* ссылка на видео: открыл → через socWait секунд можно забрать награду за лайк и комментарий (проверить лайки TikTok нельзя — честное слово + таймер) */
  if(a==="vt_open"){if(!C.url&&!C.urlIg)fail("Видео ещё не добавлено");if(now>=C.end)fail("Голосование закончено");await env.DB.prepare("INSERT OR IGNORE INTO ep_vote_soc(vid,uid,open_t) VALUES(?,?,?)").bind(C.id,me.id,now).run();return pub()}
  if(a==="vt_soc"){if(!C.url&&!C.urlIg)fail("Видео ещё не добавлено");if(now>=C.end)fail("Голосование закончено");const so=await env.DB.prepare("SELECT open_t,got_t FROM ep_vote_soc WHERE vid=? AND uid=?").bind(C.id,me.id).first();
    if(!so||!so.open_t)fail("Сначала открой видео по кнопке");if(so.got_t)fail("Награда за лайк уже у тебя");if(now-so.open_t<C.socWait*1e3)fail("Посмотри видео до конца и поставь лайк — кнопка откроется через "+Math.ceil((so.open_t+C.socWait*1e3-now)/1e3)+" сек");
    const u=await env.DB.prepare("UPDATE ep_vote_soc SET got_t=? WHERE vid=? AND uid=? AND got_t IS NULL").bind(now,C.id,me.id).run();if(!u.meta||u.meta.changes!==1)fail("Награда за лайк уже у тебя");
    if(C.socSp)await doAction(env,me,"tour_prize",{sp:C.socSp,cash:0},{tour:1});const res=await pub();res.hit=1;return res}
  if(a==="vt_own"){if(!C.own)fail("Тут нельзя предложить свой вариант");if(!vtOpenFor(env,me,C)||now>=C.end)fail("Голосование закрыто");const t=String(p.t||"").replace(/\s+/g," ").trim().slice(0,200);if(t.length<3)fail("Напиши хотя бы пару слов");
    const L=(await kvGet(env,"vtown:"+C.id))||[];const i=L.findIndex(x=>x.u===me.id);const row={u:me.id,n:String(me.name||"Игрок").slice(0,40),t,at:now};if(i>=0)L[i]=row;else{L.push(row);if(L.length>1000)L.shift()}await kvSet(env,"vtown:"+C.id,L);return await pub()}
  if(!isAdmin(env,me.id))fail("Нет доступа");
  if(a==="vt_on"){if(!isAdmin(env,me.id))fail("Только для админа");let k=(await kvGet(env,vtKey(C)))||{id:C.id};if(k.id!==C.id)k={id:C.id};k.on=p.on?1:0;await kvSet(env,vtKey(C),k);return voteApi(env,me,"vt_get",{vid:C.id})}
  if(a==="vt_set"){const url=String(p.url||"").trim(),ig=String(p.urlIg||"").trim();for(const u of [url,ig])if(u&&!/^https:\/\/[^\s]{6,300}$/.test(u))fail("Ссылка должна начинаться с https://");let k=(await kvGet(env,vtKey(C)))||{id:C.id};if(k.id!==C.id)k={id:C.id};k.url=url;if(p.urlIg!=null)k.urlIg=ig;
    if(p.socSp!=null)k.socSp=Math.max(0,Math.min(20,p.socSp|0));await kvSet(env,vtKey(C),k);return voteApi(env,me,"vt_get",{vid:C.id})}
  fail("Неизвестное действие")}



/* 🎰 «Слот друзей»: 1 приглашённый друг, который сыграл 10 прокруток = 1 прокрутка слота. Приз — промокод (звёзды / сундук / NFT) или «пусто».
   Ожидание ≈ 8 ⭐ номинала на друга: 70% — 1–15 ⭐, 20% — пусто, 500 ⭐ — 0,2%. Двух «пусто» подряд не бывает, каждая 10-я прокрутка — минимум 10 ⭐ */
const RS={start:Date.UTC(2026,10,9,5,0),need:10,
  P:[{k:"none",v:0,w:200},{k:"st",v:1,w:211},{k:"st",v:2,w:170},{k:"st",v:3,w:130},{k:"st",v:5,w:100},{k:"st",v:10,w:55},{k:"st",v:15,w:35},
     {k:"chest",v:50,w:50},{k:"st",v:25,w:25},{k:"st",v:50,w:12},{k:"st",v:100,w:5},{k:"nft",v:100,w:6},{k:"st",v:500,w:1}],
  gifts:["feather","ring","hourglass","wheel","trident","mask"]};
async function rsCount(env,uid){const r=await env.DB.prepare("SELECT SUM(COALESCE(json_extract(state,'$.nOp'),0)>=?) AS a,COUNT(*) AS n FROM users WHERE ref=? AND created>=?").bind(RS.need,uid,RS.start).first()||{};
  const u=await env.DB.prepare("SELECT used,last,n FROM rs_user WHERE uid=?").bind(uid).first()||{used:0,n:0};const act=r.a||0;return {act,pend:(r.n||0)-act,used:u.used||0,n:u.n||0,last:u.last||"",sp:Math.max(0,act-(u.used||0))}}
function rsName(k,v){return k==="st"?v+" ⭐":k==="chest"?"Малый сундук":k==="nft"?"NFT-подарок":"Пусто"}
async function rsGrant(env,me,C){if(C.k==="st"){await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(C.v,me.id).run();return "+"+C.v+" ⭐ на игровой баланс"}
  if(C.k==="chest"){await doAction(env,me,"grant",{item:"small",pid:"rs:"+C.code},{grant:true});return "🎁 Малый сундук"}
  if(C.k==="nft"){for(const k of RS.gifts){let g=null;try{g=await giftMint(env,me.id,k,"prize")}catch(e){}if(g)return "🎁 NFT-подарок «"+GIFTS[k].n+"»"}await env.DB.prepare("UPDATE users SET star_bal=star_bal+100 WHERE id=?").bind(me.id).run();return "+100 ⭐ (подарки закончились — выдали звёздами)"}
  fail("Пустой код")}
async function rsUse(env,me,code){const C=await env.DB.prepare("SELECT * FROM rs_code WHERE code=?").bind(code).first();if(!C)return null;if(C.used_by)fail("Этот промокод уже активирован");
  const u=await env.DB.prepare("UPDATE rs_code SET used_by=?,used_t=? WHERE code=? AND used_by IS NULL").bind(me.id,Date.now(),code).run();if(!u.meta||u.meta.changes!==1)fail("Этот промокод уже активирован");
  const msg=await rsGrant(env,me,C);if(C.owner!==me.id)try{await notify(env,C.owner,"🎟 Твой подарочный промокод "+code+" активировал друг — "+rsName(C.k,C.v)+"!","🎰 Слот друзей")}catch(e){}
  return {code,rs:1,msg,k:C.k,v:C.v}}
async function rsApi(env,me,a,p){const now=Date.now();
  const pub=async()=>{const R=await rsCount(env,me.id);const codes=(await env.DB.prepare("SELECT code,k,v,t,used_by FROM rs_code WHERE owner=? ORDER BY t DESC LIMIT 20").bind(me.id).all()).results.map(c=>({code:c.code,k:c.k,v:c.v,t:c.t,used:c.used_by?1:0,self:c.used_by===me.id?1:0}));
    const tot=RS.P.reduce((x,y)=>x+y.w,0);return Object.assign(R,{need:RS.need,codes,odds:RS.P.map(x=>({k:x.k,v:x.v,p:x.w/tot*100}))})};
  if(a==="rs_get")return pub();
  if(a==="rs_spin"){const R=await rsCount(env,me.id);if(R.sp<1)fail("Нет прокрутов — пригласи друга: когда он сыграет "+RS.need+" прокруток, ты получишь прокрутку слота");
    await env.DB.prepare("INSERT OR IGNORE INTO rs_user(uid) VALUES(?)").bind(me.id).run();
    const u=await env.DB.prepare("UPDATE rs_user SET used=used+1,n=n+1 WHERE uid=? AND used=?").bind(me.id,R.used).run();if(!u.meta||u.meta.changes!==1)fail("Подожди секунду и крути снова");
    let L=RS.P.slice();if(R.last==="none")L=L.filter(x=>x.k!=="none");if((R.n+1)%10===0)L=L.filter(x=>x.k!=="none"&&!(x.k==="st"&&x.v<10));
    const tot=L.reduce((x,y)=>x+y.w,0);let r=Math.random()*tot,P=L[0];for(const x of L){r-=x.w;if(r<0){P=x;break}}
    await env.DB.prepare("UPDATE rs_user SET last=? WHERE uid=?").bind(P.k,me.id).run();let code=null;
    if(P.k!=="none"){for(let i=0;i<5&&!code;i++){const c="СЛОТ"+Math.random().toString(36).slice(2,8).toUpperCase();const r2=await env.DB.prepare("INSERT OR IGNORE INTO rs_code(code,owner,k,v,t) VALUES(?,?,?,?,?)").bind(c,me.id,P.k,P.v,now).run();if(r2.meta&&r2.meta.changes===1)code=c}}
    if(P.k==="st"&&P.v>=100||P.k==="nft")try{await hypeAdd(env,me.id,"🎰 "+me.name+" выбил в Слоте друзей "+rsName(P.k,P.v)+"!",P.v>=500?1:0)}catch(e){}
    const res=await pub();res.win={k:P.k,v:P.v,code};return res}
  if(a==="rs_use"){const r=await rsUse(env,me,promoKey(p.code));if(!r)fail("Код не найден");const res=await pub();res.use=r;return res}
  fail("Неизвестное действие")}
/* 📚 Энциклопедия карт: сколько каждой ограниченной отделки уже выбито и кто держит «Ошибку печати» */
async function catInfo(env){return cached("catinfo",60e3,async()=>{const c={};
  for(const r of (await env.DB.prepare("SELECT h,f,COUNT(*) AS n FROM cards WHERE f>0 AND COALESCE(part,0)=0 GROUP BY h,f").all()).results)c[r.h+"-"+r.f]=r.n;
  const err={};for(const r of (await env.DB.prepare("SELECT c.h,COALESCE(u.nick,u.name) AS name FROM cards c LEFT JOIN users u ON u.id=c.owner WHERE c.f=4 AND COALESCE(c.part,0)=0").all()).results)err[r.h]=r.name||"Игрок";
  return {c,err,t:Date.now()}})}

/* ---------- 🎁 Реф-кейс и 🪙 Плинко: 1 прокрутка = 1 приглашённый друг, который начал играть (≥10 открытий), только новые приглашения ---------- */
const RF={start:Date.UTC(2026,10,9,4,30),giftCut:Date.UTC(2026,10,9,5,0),gift2Cut:Date.UTC(2026,10,10,21,0),op:10,gifts:Object.keys(GIFTS).sort((a,b)=>(GIFTS[a].stars||1e9)-(GIFTS[b].stars||1e9)),
  P:[{k:"0",n:"Пусто",w:12.05},{k:"x2",n:"x2 к пополнению (до 400 ⭐)",x2:400,w:3},{k:"b50",n:"+50 ⭐ к любому пополнению",bon:50,w:4},{k:"b60",n:"+60 ⭐ к любому пополнению",bon:60,w:3},{k:"s1",n:"1 ⭐",st:1,w:20},{k:"s2",n:"2 ⭐",st:2,w:17},{k:"s3",n:"3 ⭐",st:3,w:13},{k:"s5",n:"5 ⭐",st:5,w:10},{k:"s10",n:"10 ⭐",st:10,w:6},{k:"s15",n:"15 ⭐",st:15,w:4},
     {k:"ch",n:"Сундук промокодов",chest:"promo",w:4},{k:"s25",n:"25 ⭐",st:25,w:2},{k:"s50",n:"50 ⭐",st:50,w:1},{k:"nft",n:"NFT-подарок",gift:1,w:.6},{k:"s100",n:"100 ⭐",st:100,w:.3},{k:"s500",n:"500 ⭐",st:500,w:.05}]};
async function rfInfo(env,uid){const e=await env.DB.prepare("SELECT SUM(CASE WHEN (COALESCE(json_extract(state,'$.nOp'),0)>=? AND COALESCE(json_extract(state,'$.subGot2'),0)=1 AND COALESCE(nick,'')<>'') THEN 1 ELSE 0 END) AS ok,COUNT(*) AS all_ FROM users WHERE ref=? AND created>=?").bind(RF.op,uid,RF.start).first()||{};
  const u=await env.DB.prepare("SELECT (SELECT COUNT(*) FROM rf_spin WHERE uid=? AND g NOT LIKE '%*') AS used,(SELECT COUNT(*) FROM rf_spin WHERE uid=? AND g IN ('rc*','pl*')) AS gu,(SELECT COUNT(*) FROM rf_spin WHERE uid=? AND g LIKE '%2*') AS gu2,(SELECT created FROM users WHERE id=?) AS cr").bind(uid,uid,uid,uid).first()||{};
  /* подарочные прокрутки: №1 (5 ⭐) и №2 «2000 игроков» (10 ⭐) — вне статистики и шансов */
  const g1=(u.cr||0)<RF.giftCut&&!u.gu?1:0,g2=(u.cr||0)<RF.gift2Cut&&!u.gu2?1:0,used=u.used||0,gift=g1+g2,x=(await kvGet(env,"rfx:"+uid))||0;const cap=(await kvGet(env,"rfcap:"+uid))||{n:0,b:0},cu=(await env.DB.prepare("SELECT k FROM rf_spin WHERE uid=? AND g IN ('rc~*','pl~*')").bind(uid).all()).results,
    cw=cu.reduce((a,r)=>a+((RF.P.find(x=>x.k===r.k)||{}).st||0),0),cl=Math.max(0,cap.n-cu.length),nl=Math.max(0,(e.ok||0)+x-used);
  return {ok:e.ok||0,x,pend:(e.all_||0)-(e.ok||0),used,gift,g1,g2,nl,cl,cb:Math.max(0,cap.b-cw),capN:cap.n,left:nl+gift+cl}}
async function rfApi(env,me,a,p){const now=Date.now();
  if(a==="rf_get"){const I=await rfInfo(env,me.id);
    const fr=(await env.DB.prepare("SELECT COALESCE(nick,name) AS name,COALESCE(json_extract(state,'$.nOp'),0) AS op,COALESCE(json_extract(state,'$.subGot2'),0) AS sub,CASE WHEN COALESCE(nick,'')<>'' THEN 1 ELSE 0 END AS nk FROM users WHERE ref=? AND created>=? ORDER BY created DESC LIMIT 30").bind(me.id,RF.start).all()).results;
    const my=(await env.DB.prepare("SELECT s.k,s.code,s.t,s.g,(SELECT COUNT(*) FROM promo_uses u WHERE u.code=s.code) AS used FROM rf_spin s WHERE s.uid=? ORDER BY s.id DESC LIMIT 20").bind(me.id).all()).results;
    const big=(await env.DB.prepare("SELECT s.k,COALESCE(u.nick,u.name) AS name FROM rf_spin s JOIN users u ON u.id=s.uid WHERE s.k IN ('s50','s100','s500','nft','s25') ORDER BY s.id DESC LIMIT 8").all()).results;
    const o=Object.assign(I,{op:RF.op,fr,my,big,P:RF.P.map(x=>({k:x.k,n:x.n,w:x.w}))});
    {const b=((await env.DB.prepare("SELECT COUNT(*) AS n FROM rf_box WHERE uid=?").bind(me.id).first())||{}).n||0;o.box=Math.max(0,(I.ok||0)-b);o.boxGot=b}
    if(Date.now()<F3.until){o.f3={n:await f3Count(env,me.id),need:F3.need,until:F3.until,got:(await kvGet(env,"f3:"+me.id))?1:0}}
    if(isAdmin(env,me.id)){const T=await env.DB.prepare("SELECT COUNT(*) AS reg,SUM(CASE WHEN (COALESCE(json_extract(state,'$.nOp'),0)>=? AND COALESCE(json_extract(state,'$.subGot2'),0)=1 AND COALESCE(nick,'')<>'') THEN 1 ELSE 0 END) AS ok,COUNT(DISTINCT ref) AS inv FROM users WHERE ref IS NOT NULL AND created>=?").bind(RF.op,RF.start).first()||{};
      const G=(await env.DB.prepare("SELECT g,k,COUNT(*) AS n FROM rf_spin WHERE g NOT LIKE '%*' GROUP BY g,k").all()).results;o.giftN=((await env.DB.prepare("SELECT COUNT(*) AS n FROM rf_spin WHERE g LIKE '%*'").first())||{}).n||0;
      const act=(await env.DB.prepare("SELECT p.st,p.gift,p.chest,COUNT(u.uid) AS n FROM rf_spin s JOIN promo p ON p.code=s.code JOIN promo_uses u ON u.code=s.code WHERE s.g NOT LIKE '%*' GROUP BY s.code").all()).results;
      const top=(await env.DB.prepare("SELECT u.ref AS uid,COALESCE(i.nick,i.name) AS name,COUNT(*) AS reg,SUM(CASE WHEN (COALESCE(json_extract(u.state,'$.nOp'),0)>=? AND COALESCE(json_extract(u.state,'$.subGot2'),0)=1 AND COALESCE(u.nick,'')<>'') THEN 1 ELSE 0 END) AS ok FROM users u JOIN users i ON i.id=u.ref WHERE u.ref IS NOT NULL AND u.created>=? GROUP BY u.ref ORDER BY ok DESC,reg DESC LIMIT 15").bind(RF.op,RF.start).all()).results;
      o.adm={reg:T.reg||0,ok:T.ok||0,inv:T.inv||0,G,stAct:act.reduce((x,r)=>x+(r.st||0),0),giftAct:act.filter(r=>r.gift).length,chestAct:act.filter(r=>r.chest).length,top}}
    return o}
  /* 🎁 Сундук друга: 1 сундук с карточками за каждого засчитанного друга */
  if(a==="rf_box"){const I=await rfInfo(env,me.id),b=((await env.DB.prepare("SELECT COUNT(*) AS n FROM rf_box WHERE uid=?").bind(me.id).first())||{}).n||0;
    if(b>=(I.ok||0))fail("Сундуков нет — позови друга: когда он сделает "+RF.op+" открытий, подпишется на канал и поставит ник, тебе придёт сундук");
    const ins=await env.DB.prepare("INSERT OR IGNORE INTO rf_box(uid,n,t) VALUES(?,?,?)").bind(me.id,b+1,now).run();if(ins.meta.changes!==1)fail("Подожди секунду и попробуй ещё раз");
    const r=(await doAction(env,me,"grant",{item:"refbox",pid:"rfb_"+me.id+"_"+(b+1)},{grant:true})).res;return {cards:(r.cards||[]).map(pub),left:(I.ok||0)-b-1}}
  if(a==="rf_spin"){const g=p.g==="pl"?"pl":"rc";const I=await rfInfo(env,me.id);if(I.left<1)fail("Нет прокруток — пригласи друга: когда он сделает "+RF.op+" открытий, подпишется на канал и поставит ник, у тебя появится прокрутка");
    const last=(await env.DB.prepare("SELECT k FROM rf_spin WHERE uid=? AND g NOT LIKE '%*' ORDER BY id DESC LIMIT 2").bind(me.id).all()).results;const pity=last.length===2&&last.every(x=>x.k==="0");
    const L=RF.P.filter(x=>!(pity&&x.k==="0"));let r=Math.random()*L.reduce((a,x)=>a+x.w,0),P=L[0];for(const x of L){if(r<x.w){P=x;break}r-=x.w}
    /* подарочная первая прокрутка для всех игроков: всегда 5 ⭐, на шансы и счётчики не влияет */
    const gs=I.gift&&I.nl<1,gm=I.g1?g+"*":g+"2*";if(gs)P=RF.P.find(x=>x.k===(I.g1?"s5":"s10"));
    /* подарочные крутки Казны эпох — идут после обычных */
    const cs=!gs&&I.nl<1&&I.cl>0;if(cs){const L2=RF.P.filter(x=>x.k==="0"||(x.st&&!x.x2&&!x.bon&&!x.gift&&!x.chest&&x.st<=I.cb));let r2=Math.random()*L2.reduce((a,x)=>a+x.w,0);P=L2[0];for(const x of L2){if(r2<x.w){P=x;break}r2-=x.w}}
    const ins=gs?await env.DB.prepare("INSERT INTO rf_spin(uid,g,k,code,t) SELECT ?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM rf_spin WHERE uid=? AND g IN (?,?)) RETURNING id").bind(me.id,gm,P.k,null,now,me.id,I.g1?"rc*":"rc2*",I.g1?"pl*":"pl2*").first()
      :cs?await env.DB.prepare("INSERT INTO rf_spin(uid,g,k,code,t) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM rf_spin WHERE uid=? AND g IN ('rc~*','pl~*'))<? RETURNING id").bind(me.id,g+"~*",P.k,null,now,me.id,I.capN).first()
      :await env.DB.prepare("INSERT INTO rf_spin(uid,g,k,code,t) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM rf_spin WHERE uid=? AND g NOT LIKE '%*')<? RETURNING id").bind(me.id,g,P.k,null,now,me.id,I.ok+(I.x||0)).first();if(!ins||!ins.id)fail("Нет прокруток");
    let code=null;if(P.k!=="0"){for(let i=0;i<5&&!code;i++){const c="РЕФ"+Math.random().toString(36).slice(2,8).toUpperCase();const q=await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin,st,gift,chest) VALUES(?,0,0,1,?,?,0,?,?,0,?,?,?)").bind(c,P.x2||P.bon?now+3*864e5:0,now,P.x2||0,P.bon||0,P.st||0,P.gift?1:0,P.chest||null).run();if(q.meta&&q.meta.changes===1)code=c}}
    if(code)await env.DB.prepare("UPDATE rf_spin SET code=? WHERE id=?").bind(code,ins.id).run();
    if(["s100","s500","nft","s50"].includes(P.k))try{await hypeAdd(env,me.id,(me.name||"Игрок")+" выбил "+P.n+" в "+(g==="pl"?"🪙 Плинко":"🎁 Реф-кейсе")+"!",P.k==="s500")}catch(e){}
    const res=await rfApi(env,me,"rf_get",{});res.win={k:P.k,n:P.n,code};return res}
  fail("Неизвестное действие")}

/* 👑 Админка: короткая сводка + воронка нового обучения */
const TUT_T=Date.UTC(2026,10,9,18,20);
async function admDash(env){const PD="status IN ('paid','done') AND COALESCE(charge,'')<>'bal'",now=Date.now(),d0=(dayNum(now))*864e5-TZ,one=async(q,...a)=>(await env.DB.prepare(q).bind(...a).first())||{};
  const U=await one("SELECT SUM(seen>0) AS n,SUM(pm=1) AS pm,SUM(created>=?1 AND seen>0) AS t,SUM(created>=?1 AND seen=0) AS to_,SUM(created>=? AND created<? AND seen>0) AS y,SUM(created>=? AND seen>0) AS w,SUM(updated>=?) AS on5 FROM users",d0,d0-864e5,d0,d0-6*864e5,now-5*6e4);U.a1=(await one("SELECT COUNT(*) AS n FROM users WHERE seen>=?",d0)).n||0;U.y=(await one("SELECT COUNT(*) AS n FROM users WHERE created>=? AND created<? AND seen>0",d0-864e5,d0)).n||0;U.w=(await one("SELECT COUNT(*) AS n FROM users WHERE created>=? AND seen>0",d0-6*864e5)).n||0;
  const A7=await one("SELECT COUNT(DISTINCT uid) AS n FROM user_days WHERE d>=?",dayNum(now)-6);
  const st=async(a,b)=>(await one(`SELECT COALESCE(SUM(stars),0) AS s,COUNT(DISTINCT uid) AS u FROM payments WHERE ${PD} AND COALESCE(paid,created)>=? AND COALESCE(paid,created)<?`,a,b));
  const sT=await st(d0,now+1),sY=await st(d0-864e5,d0),sW=await st(d0-6*864e5,now+1);
  const days=[];for(let i=6;i>=0;i--){const a=d0-i*864e5;days.push({d:new Date(a+TZ).toISOString().slice(5,10),n:(await one("SELECT COUNT(*) AS n FROM users WHERE created>=? AND created<?",a,a+864e5)).n||0,a:(await one("SELECT COUNT(*) AS n FROM user_days WHERE d=?",dayNum(a))).n||0,s:(await st(a,a+864e5)).s||0})}
  const F=await one("SELECT COUNT(*) AS n,SUM(COALESCE(nick,'')<>'') AS nk,SUM(COALESCE(json_extract(state,'$.nOp'),0)>=15) AS o15,SUM(COALESCE(json_extract(state,'$.subGot2'),0)=1) AS sub,SUM(EXISTS(SELECT 1 FROM user_days x WHERE x.uid=users.id AND x.d>CAST((users.created+?)/86400000 AS INTEGER))) AS back FROM users WHERE seen>0 AND created>=?",TZ,TUT_T);
  const R=await one("SELECT COUNT(*) AS reg FROM users WHERE ref IS NOT NULL AND created>=?",RF.start);
  return {U:{n:U.n||0,pm:U.pm||0,t:U.t||0,to_:U.to_||0,y:U.y||0,w:U.w||0,on:U.on5||0,a1:U.a1||0,a7:A7.n||0},S:{t:sT.s||0,tu:sT.u||0,y:sY.s||0,w:sW.s||0},days,F:{since:TUT_T,n:F.n||0,nk:F.nk||0,o15:F.o15||0,sub:F.sub||0,back:F.back||0},ref:R.reg||0,recruitDelivery:await recruitDelivery(env)}}
/* ---------- 🏆 «Турнир Эпох»: видео-турнир 10 воинов, зрители угадывают победителя каждого боя ---------- */
const FT={id:"ft1",auto:Date.UTC(2026,10,8,20,50),sp:2,hit:3,socSp:2,socWait:20,
  /* бои: числа — индекс героя, "W3" — победитель боя №3 (с нуля) */
  plan:[[20,11],[21,26],[19,"W0"],[22,28],[14,"W1"],[27,23],["W2","W3"],["W4","W5"],["W6","W7"]],
  stage:["Отбор","Отбор","Четвертьфинал","Четвертьфинал","Четвертьфинал","Четвертьфинал","Полуфинал","Полуфинал","ФИНАЛ"]};
const ftW=h=>[1,1.2,1.45,1.75,2.1][HEROES[h][2]]||1;
async function ftCfg(env){const k=await kvGet(env,"ft");return k&&k.id===FT.id?k:{id:FT.id,cur:-1,f:[],fin:0}}
function ftSide(K,x){return typeof x==="number"?x:(K.f[+x.slice(1)]||{}).wh??null}
function ftPair(K,i){return [ftSide(K,FT.plan[i][0]),ftSide(K,FT.plan[i][1])]}
/* серия 1 уже вышла — турнир стартует сам (жребий боя №1), админу приходит исход */
async function ftAuto(env){if(Date.now()<FT.auto)return;const K=await ftCfg(env);if(K.cur>=0)return;const [x,y]=ftPair(K,0);const pa=ftW(x)/(ftW(x)+ftW(y));K.f[0]={w:Math.random()<pa?"a":"b",start:Date.now()};K.cur=0;await kvSet(env,"ft",K);
  for(const a of ADMINS)try{await notify(env,a,"🏆 Турнир Эпох запущен: голосование за бой №1 открыто.\n🤫 Исход по жребию: побеждает "+HEROES[K.f[0].w==="a"?x:y][0]+". Никому не говори — под этот итог делаем серию 2.\nСсылки на видео добавь в игре: Ещё → Голосование → Кто победит в бою.","🏆 Открыть")}catch(e){}}
async function ftState(env,me){const K=await ftCfg(env);if(K.cur<0||K.fin)return null;const F=K.f[K.cur];if(!F||F.done)return null;
  const r=await env.DB.prepare("SELECT ch FROM ft_vote WHERE tid=? AND fid=? AND uid=?").bind(K.id,K.cur,me.id).first();const [a,b]=ftPair(K,K.cur);return {n:K.cur+1,a,b,ch:r?r.ch:""}}
async function ftTop(env,K,lim){return (await env.DB.prepare("SELECT v.uid,SUM(v.hit) AS n,COUNT(*) AS c,MIN(v.t) AS t0,COALESCE(u.nick,u.name) AS name FROM ft_vote v JOIN users u ON u.id=v.uid WHERE v.tid=? GROUP BY v.uid HAVING n>0 ORDER BY n DESC,c DESC,t0 ASC LIMIT ?").bind(K.id,lim).all()).results}
async function ftApi(env,me,a,p){let K=await ftCfg(env);const now=Date.now(),adm=isAdmin(env,me.id);
  const pub=async()=>{K=await ftCfg(env);const out={id:K.id,cur:K.cur,fin:K.fin||0,sp:FT.sp,hit:FT.hit,socSp:FT.socSp,stage:FT.stage,fights:[]};
    const mine={};for(const r of (await env.DB.prepare("SELECT fid,ch,hit FROM ft_vote WHERE tid=? AND uid=?").bind(K.id,me.id).all()).results)mine[r.fid]=r;
    for(let i=0;i<FT.plan.length;i++){const [x,y]=ftPair(K,i),F=K.f[i]||{};const o={a:x,b:y,st:F.done?2:i===K.cur?1:0,my:mine[i]?mine[i].ch:""};
      if(F.done){o.w=F.w}
      if(F.done||(i===K.cur&&(o.my||adm))){const R=(await env.DB.prepare("SELECT ch,COUNT(*) AS n FROM ft_vote WHERE tid=? AND fid=? GROUP BY ch").bind(K.id,i).all()).results;const c={a:0,b:0};R.forEach(r=>c[r.ch]=r.n);const t=c.a+c.b;o.tot=t;o.pa=t?Math.round(c.a*100/t):0;o.pb=t?100-o.pa:0}
      out.fights.push(o)}
    const F=K.f[K.cur];if(F&&!F.done){out.url=F.url||"";out.urlIg=F.urlIg||"";const so=await env.DB.prepare("SELECT open_t,got_t FROM ft_soc WHERE tid=? AND fid=? AND uid=?").bind(K.id,K.cur,me.id).first();
      out.soc={open:so&&so.open_t?so.open_t:0,got:so&&so.got_t?1:0,left:so&&so.open_t&&!so.got_t?Math.max(0,Math.ceil((so.open_t+FT.socWait*1e3-now)/1e3)):null}}
    out.myHit=Object.values(mine).reduce((x,r)=>x+(r.hit||0),0);out.myDone=Object.keys(mine).filter(i=>K.f[i]&&K.f[i].done).length;
    out.top=(await ftTop(env,K,10)).map(r=>({uid:r.uid,name:r.name,n:r.n}));
    if(adm)out.adm={w:F&&!F.done?F.w:null,url:F?F.url||"":"",urlIg:F?F.urlIg||"":"",soc:F?((await env.DB.prepare("SELECT COUNT(*) AS n FROM ft_soc WHERE tid=? AND fid=? AND got_t IS NOT NULL").bind(K.id,K.cur).first())||{}).n||0:0,prz:K.prz||null};
    return out};
  const open=i=>{const [x,y]=ftPair(K,i);const pa=ftW(x)/(ftW(x)+ftW(y));K.f[i]={w:Math.random()<pa?"a":"b",start:now};K.cur=i};
  if(a==="ft_get")return pub();
  const cur=()=>{const F=K.f[K.cur];if(K.cur<0||!F||F.done||K.fin)fail("Сейчас голосования нет — жди новую серию");return F};
  if(a==="ft_vote"){cur();const ch=p.ch==="a"||p.ch==="b"?p.ch:fail("Выбери воина");
    const r=await env.DB.prepare("INSERT OR IGNORE INTO ft_vote(tid,fid,uid,ch,t) VALUES(?,?,?,?,?)").bind(K.id,K.cur,me.id,ch,now).run();if(!r.meta||r.meta.changes!==1)fail("Ты уже голосовал в этом бою");
    if(FT.sp)await doAction(env,me,"tour_prize",{sp:FT.sp,cash:0},{tour:1});const res=await pub();res.hit=1;return res}
  if(a==="ft_open"){const F=cur();if(!F.url&&!F.urlIg)fail("Видео ещё не добавлено");await env.DB.prepare("INSERT OR IGNORE INTO ft_soc(tid,fid,uid,open_t) VALUES(?,?,?,?)").bind(K.id,K.cur,me.id,now).run();return pub()}
  if(a==="ft_soc"){const F=cur();if(!F.url&&!F.urlIg)fail("Видео ещё не добавлено");const so=await env.DB.prepare("SELECT open_t,got_t FROM ft_soc WHERE tid=? AND fid=? AND uid=?").bind(K.id,K.cur,me.id).first();
    if(!so||!so.open_t)fail("Сначала открой видео по кнопке");if(so.got_t)fail("Награда за лайк уже у тебя");if(now-so.open_t<FT.socWait*1e3)fail("Посмотри видео и поставь лайк — кнопка откроется через "+Math.ceil((so.open_t+FT.socWait*1e3-now)/1e3)+" сек");
    const u=await env.DB.prepare("UPDATE ft_soc SET got_t=? WHERE tid=? AND fid=? AND uid=? AND got_t IS NULL").bind(now,K.id,K.cur,me.id).run();if(!u.meta||u.meta.changes!==1)fail("Награда за лайк уже у тебя");
    if(FT.socSp)await doAction(env,me,"tour_prize",{sp:FT.socSp,cash:0},{tour:1});const res=await pub();res.hit=1;return res}
  if(!adm)fail("Нет доступа");
  if(a==="ft_start"){if(K.cur>=0)fail("Турнир уже идёт");open(0);await kvSet(env,"ft",K);return pub()}
  if(a==="ft_set"){const F=cur();for(const u of [p.url,p.urlIg])if(u&&!/^https:\/\/[^\s]{6,300}$/.test(String(u).trim()))fail("Ссылка должна начинаться с https://");F.url=String(p.url||"").trim();F.urlIg=String(p.urlIg||"").trim();await kvSet(env,"ft",K);return pub()}
  /* итог текущего боя (угадавшим +hit прокруток) и сразу открыть следующий */
  if(a==="ft_next"){const F=cur(),i=K.cur;const [x,y]=ftPair(K,i);F.done=1;F.end=now;F.wh=F.w==="a"?x:y;
    await env.DB.prepare("UPDATE ft_vote SET hit=CASE WHEN ch=? THEN 1 ELSE 0 END WHERE tid=? AND fid=?").bind(F.w,K.id,i).run();
    if(FT.hit)await env.DB.prepare("UPDATE users SET gift_spins=gift_spins+? WHERE id IN (SELECT uid FROM ft_vote WHERE tid=? AND fid=? AND ch=?)").bind(FT.hit,K.id,i,F.w).run();
    if(i+1<FT.plan.length)open(i+1);await kvSet(env,"ft",K);
    try{await hypeAdd(env,0,"🏆 Турнир Эпох: "+HEROES[F.wh][0]+" побеждает в бою №"+(i+1)+"!",1)}catch(e){}return pub()}
  /* награды за весь турнир: 1 место — VIP (+NFT-подарок Telegram вручную), 2–3 — звёзды на игровой баланс */
  if(a==="ft_fin"){if(K.fin)fail("Награды уже выданы");if(!K.f[FT.plan.length-1]||!K.f[FT.plan.length-1].done)fail("Сначала подведи итог финала");
    const T=await ftTop(env,K,3);const vd=Math.max(1,Math.min(90,p.vd|0||30)),vt=Math.max(1,Math.min(3,p.vt|0||3)),s2=Math.max(0,Math.min(5000,p.s2|0)),s3=Math.max(0,Math.min(5000,p.s3|0));
    const prz=[];for(let k=0;k<T.length;k++){const r=T[k];
      if(k===0){const u=await env.DB.prepare("SELECT vip_until,vip_t FROM users WHERE id=?").bind(r.uid).first()||{};await env.DB.prepare("UPDATE users SET vip_until=?,vip_t=? WHERE id=?").bind(Math.max(now,u.vip_until||0)+vd*864e5,Math.max(u.vip_t||0,vt),r.uid).run();
        await notify(env,r.uid,"🥇 Ты лучший предсказатель Турнира Эпох — угадал "+r.n+" боёв! VIP уже твой, а NFT-подарок в Telegram пришлём лично 🎁","🏆 Открыть игру")}
      else{const s=k===1?s2:s3;if(s)await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(s,r.uid).run();await notify(env,r.uid,(k===1?"🥈":"🥉")+" "+(k+1)+" место в Турнире Эпох — угадано "+r.n+" боёв! +"+s+" ⭐ на игровой баланс","🏆 Открыть игру")}
      prz.push({uid:r.uid,name:r.name,n:r.n})}
    K.fin=1;K.prz=prz;await kvSet(env,"ft",K);return pub()}
  fail("Неизвестное действие")}
/* ---------- 🧩 «Загадка серии»: мультики «Хроники Эпох» заканчиваются вопросом, ответ ищут в игре ----------
   Подсказка 1 видна сразу, подсказка 2 — после 3 неверных попыток. Всего 10 попыток. За верный ответ — прокрутки, первые 10 попадают в следующую серию. */
const RIDDLE_DEFAULT={id:"ep1",ep:1,title:"«Триста»",q:"Персидский царь Ксеркс потребовал: «Сложите оружие!» Что ответил ему царь Спарты Леонид?",
  hints:["Ответ — 3 слова. Это и приглашение, и вызов одновременно","П _ _ _ _   И   В _ _ _ _ И"],ans:["Приди и возьми","приходи и возьми","придите и возьмите","приди возьми","приходите и возьмите","молон лабе","molon labe"],
  sp:5,top:10,max:10,start:Date.UTC(2026,10,5,21,0),end:Date.UTC(2026,10,6,3,0)};   // загадку убрали из игры 06.11 — осталось только голосование
const rdNorm=x=>String(x||"").toLowerCase().replace(/ё/g,"е").replace(/[^a-zа-я0-9 ]+/g," ").replace(/\s+/g," ").trim();
async function rdCfg(env){const k=await kvGet(env,"riddle");return k&&k.id?k:RIDDLE_DEFAULT}
async function rdTop(env,C,n){return (await env.DB.prepare("SELECT r.uid,COALESCE(u.nick,r.name) AS name,r.ok_t FROM riddle_ans r LEFT JOIN users u ON u.id=r.uid WHERE r.rid=? AND r.ok_t IS NOT NULL ORDER BY r.ok_t LIMIT ?").bind(C.id,n).all()).results}
async function rdState(env,me){const C=await rdCfg(env),now=Date.now();if(now<C.start||now>=C.end)return null;const r=await env.DB.prepare("SELECT ok_t FROM riddle_ans WHERE rid=? AND uid=?").bind(C.id,me.id).first();return {id:C.id,ep:C.ep,ok:r&&r.ok_t?1:0}}
async function riddleApi(env,me,a,p){const C=await rdCfg(env),now=Date.now();
  const pub=async()=>{const r=await env.DB.prepare("SELECT * FROM riddle_ans WHERE rid=? AND uid=?").bind(C.id,me.id).first()||{tries:0};const wrong=r.ok_t?0:r.tries;
    const place=r.ok_t?(((await env.DB.prepare("SELECT COUNT(*) AS n FROM riddle_ans WHERE rid=? AND ok_t IS NOT NULL AND ok_t<=?").bind(C.id,r.ok_t).first())||{}).n||1):0;
    const n=((await env.DB.prepare("SELECT COUNT(*) AS n FROM riddle_ans WHERE rid=? AND ok_t IS NOT NULL").bind(C.id).first())||{}).n||0;
    return {on:now>=C.start&&now<C.end?1:0,id:C.id,ep:C.ep,title:C.title,q:C.q,hints:C.hints.slice(0,r.ok_t||wrong>=3?2:1),next:r.ok_t||wrong>=3?0:3-wrong,tries:r.tries||0,max:C.max,left:r.ok_t?0:Math.max(0,C.max-(r.tries||0)),
      ok:r.ok_t?1:0,place,sp:C.sp,topN:C.top,n,end:C.end,ans:r.ok_t||(r.tries||0)>=C.max?C.ans[0]:undefined,last:r.ok_t?undefined:r.last,top:(await rdTop(env,C,C.top)).map(x=>x.name||"Воин")}};
  if(a==="rd_get")return pub();
  if(a==="rd_try"){if(now<C.start)fail("Загадка ещё не открылась");if(now>=C.end)fail("Эта загадка закрыта — жди следующую серию");const g=rdNorm(p.a);if(g.length<2)fail("Напиши ответ");if(g.length>60)fail("Слишком длинный ответ");
    await env.DB.prepare("INSERT OR IGNORE INTO riddle_ans(rid,uid,name,tries) VALUES(?,?,?,0)").bind(C.id,me.id,me.name||"").run();
    const r=await env.DB.prepare("SELECT * FROM riddle_ans WHERE rid=? AND uid=?").bind(C.id,me.id).first();if(r.ok_t)fail("Ты уже разгадал 🎉");if(r.tries>=C.max)fail("Попытки закончились — жди следующую серию");
    const ok=C.ans.map(rdNorm).includes(g);
    const u=await env.DB.prepare("UPDATE riddle_ans SET tries=tries+1,last=?,ok_t=? WHERE rid=? AND uid=? AND ok_t IS NULL AND tries<?").bind(g,ok?now:null,C.id,me.id,C.max).run();if(!u.meta||u.meta.changes!==1)fail("Попробуй ещё раз");
    if(ok&&C.sp)await doAction(env,me,"tour_prize",{sp:C.sp,cash:0},{tour:1});
    const res=await pub();res.hit=ok?1:0;return res}
  if(!isAdmin(env,me.id))fail("Нет доступа");
  if(a==="rd_list"){const L=(await env.DB.prepare("SELECT r.uid,COALESCE(u.nick,r.name) AS name,r.tries,r.ok_t FROM riddle_ans r LEFT JOIN users u ON u.id=r.uid WHERE r.rid=? ORDER BY r.ok_t IS NULL,r.ok_t LIMIT 300").bind(C.id).all()).results;
    return {id:C.id,title:C.title,ok:L.filter(x=>x.ok_t).length,all:L.length,list:L.filter(x=>x.ok_t).slice(0,100)}}
  fail("Неизвестное действие")}
/* Компенсация после недоступности дата-центра. */
const COMEBACK={id:"comeback-20261121",code:"СНОВАВБОЮ40",sp:40,attempts:2,days:7};
const comebackActions=new Set(["comeback_claim","comeback_spin"]);
async function comebackSeed(env){
 const now=Date.now();
 await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off,x2,st) VALUES(?,?,0,0,?,?,0,0,0)")
  .bind(COMEBACK.code,COMEBACK.sp,now+COMEBACK.days*864e5,now).run();
 return env.DB.prepare("SELECT * FROM promo WHERE code=?").bind(COMEBACK.code).first();
}
function comebackReward(name,st,p,ctx){
 if(name==="comeback_claim"){
  if(!ctx.comebackClaim)fail("Введи промокод в окне промокодов");
  if(p.until&&ctx.now>p.until)fail("Срок промокода закончился");
  if(st.comeback?.id===COMEBACK.id)fail("Ты уже активировал этот промокод");
  st.comeback={id:COMEBACK.id,claimedAt:ctx.now,rolls:[]};
  st.spins=(st.spins||0)+COMEBACK.sp;
  return {code:COMEBACK.code,sp:COMEBACK.sp,cash:0,casino:COMEBACK.attempts,claimed:true};
 }
 const m=st.comeback;
 if(!m||m.id!==COMEBACK.id)fail("Сначала активируй компенсационный промокод");
 if(!Number.isInteger(p.roll)||p.roll<1||p.roll>COMEBACK.attempts)fail("Нет такой бонусной попытки");
 if(p.roll<=m.rolls.length)return {stars:m.rolls[p.roll-1],left:COMEBACK.attempts-m.rolls.length};
 if(p.roll!==m.rolls.length+1)fail("Сначала используй предыдущую попытку");
 const bytes=new Uint8Array(1);do{crypto.getRandomValues(bytes)}while(bytes[0]>=252);
 const stars=5+bytes[0]%6;
 m.rolls.push(stars);
 return {stars,credited:stars,left:COMEBACK.attempts-m.rolls.length};
}
async function comebackClaim(env,me,P,now){
 if(P.until&&now>P.until)fail("Срок промокода закончился");
 if(await env.DB.prepare("SELECT 1 FROM promo_uses WHERE code=? AND uid=?").bind(COMEBACK.code,me.id).first())fail("Ты уже активировал этот промокод");
 const r=await doAction(env,me,"comeback_claim",{until:P.until},{comebackClaim:true});
 return r.res;
}
function comebackMessage(P){
 const d=new Date(P.until+3*36e5).toISOString(),until=d.slice(0,10).split('-').reverse().join('.')+" "+d.slice(11,16);
 return "⚔️ ВОИНЫ ЭПОХ СНОВА В СТРОЮ!\n\nСпасибо, что дождались нас после вынужденного перерыва ❤️\n\n🎟 Промокод: "+COMEBACK.code+"\n\n🎴 40 прокруток карточек\n🎰 2 бесплатные бонусные попытки со звёздами в казино\n\nОткрой «Ещё → Промокод», введи код и забери подарок. Бонусные попытки будут ждать в разделе «Казино». Пополнение для них не требуется.\n\nОдин раз на аккаунт. Активировать можно до "+until+" по Минску.\n\nВозвращайся в игру — твоя коллекция ждёт!";
}
let comebackNextCheck=0;
async function comebackTick(env){
 if(!env.BOT_TOKEN||env.DEV==="1")return;
 const now=Date.now();if(now<comebackNextCheck)return;comebackNextCheck=now+30000;
 if(await kvGet(env,COMEBACK.id+":announced"))return;
 let healthy=false;
 try{const r=await fetch(env.PUBLIC_URL||"https://77-221-147-102.sslip.io/",{signal:AbortSignal.timeout(6000)});const body=await r.json();healthy=r.ok&&body.ok===true&&body.game==="Воины Эпох"}catch(e){}
 if(!healthy)return;
 const P=await comebackSeed(env);if(P.off||P.until<now)return;
 const text=comebackMessage(P);
 const channel=await recruitSend(env,COMEBACK.id+":channel",env.CHANNEL||CHANNEL,text);
 const chat=await recruitSend(env,COMEBACK.id+":chat",env.CHAT||CHAT,text);
 if(channel&&chat)await kvSet(env,COMEBACK.id+":announced",{at:Date.now()});
}

async function promoApi(env,me,a,p){const now=Date.now();
  if(a==="promo_use"&&/^\d{6}$/.test(promoKey(p.code))){const Z=await sdClaim(env,me,promoKey(p.code));if(Z)return Z;const L=await liveClaim(env,me,promoKey(p.code));if(L)return L}
  if(a==="promo_use"&&/^СЛОТ/.test(promoKey(p.code))){const R=await rsUse(env,me,promoKey(p.code));if(R)return R}
  if(a==="promo_use"){const code=promoKey(p.code);if(!code)fail("Введи промокод");
    if(code===RETURN30.code)return return30Claim(env,me,now);
    if(code===RETURN2.code)return return2Claim(env,me,now);
    if(code===ADERR.code)return adErrClaim(env,me,now);
    await d1201Code(env,code,now);await d1202Code(env,me,code,now);
    const reaction=R30_REACTIONS.find(R=>R.code===code);
    if(reaction&&!(await kvGet(env,"react_release:"+reaction.id)))fail("Промокод ещё не опубликован — дождись "+reaction.goal+" реакций в канале");
    if(code===promoKey(REACT4.code)&&!(await kvGet(env,"react_release:"+REACT4.id)))fail("Промокод ещё не опубликован — дождись 40 реакций в канале");
    if(code===COMEBACK.code)await comebackSeed(env);const P=await env.DB.prepare("SELECT * FROM promo WHERE code=?").bind(code).first();
    if(!P||P.off)fail("Такого промокода нет. Проверь, как он написан");
    if(code===COMEBACK.code)return comebackClaim(env,me,P,now);
    if(BIRTHDAY_REACTIONS.some(C=>P.code.startsWith(C.prefix)))return birthdayCodeClaim(env,me,P,now);
    /* призы реф-слотов — личные: активировать может только тот, кто выиграл */
    if(/^РЕФ/.test(code)){const w=await env.DB.prepare("SELECT uid FROM rf_spin WHERE code=?").bind(code).first();if(!w||w.uid!==me.id)fail("Это личный промокод из реф-слота — активировать его может только тот, кто выиграл")}if(P.until&&now>P.until)fail("Срок промокода закончился");
    if(code===SUN.code){const uu=await env.DB.prepare("SELECT COALESCE(json_extract(state,'$.nOp'),0) AS n FROM users WHERE id=?").bind(me.id).first();if(!uu||uu.n<10)fail("Промокод ВОСКРЕСЕНЬЕ сработает, когда откроешь 10 карточек — у тебя "+((uu&&uu.n)||0))}
    if(code===EVE.code){const uu=await env.DB.prepare("SELECT COALESCE(json_extract(state,'$.nOp'),0) AS n FROM users WHERE id=?").bind(me.id).first();if(!uu||uu.n<10)fail("Промокод ВЕЧЕРНИЙ сработает, когда откроешь 10 карточек — у тебя "+((uu&&uu.n)||0))}
    if(code===UPV.code){const uu=await env.DB.prepare("SELECT COALESCE(json_extract(state,'$.nOp'),0) AS n FROM users WHERE id=?").bind(me.id).first();if(!uu||uu.n<10)fail("Промокод ОБНОВА сработает, когда откроешь 10 карточек — у тебя "+((uu&&uu.n)||0))}
    const r=await env.DB.prepare("INSERT OR IGNORE INTO promo_uses(code,uid,t) SELECT ?,?,? WHERE ?=0 OR (SELECT COUNT(*) FROM promo_uses WHERE code=?)<?")
      .bind(code,me.id,now,P.mx,code,P.mx).run();
    if(!r.meta.changes){
      if(await env.DB.prepare("SELECT 1 FROM promo_uses WHERE code=? AND uid=?").bind(code,me.id).first())fail("Ты уже активировал этот промокод");
      fail("Промокод уже активировали максимальное число раз");
    }
    if(P.x2)await env.DB.prepare("UPDATE promo_uses SET x2=?,xmul=? WHERE code=? AND uid=?").bind(P.x2,P.xmul,code,me.id).run();
    if(P.bon)await env.DB.prepare("UPDATE promo_uses SET bon=?,bon_until=?,bmin=? WHERE code=? AND uid=?").bind(P.bon,P.until||9e15,P.bmin||0,code,me.id).run();
    if(P.sp||P.cash)await doAction(env,me,"tour_prize",{sp:P.sp,cash:P.cash},{tour:1});
    if(code===promoKey(KN_REACT.code)){await knUser(env,me.id);await env.DB.prepare("UPDATE kn_users SET keys=keys+1 WHERE uid=?").bind(me.id).run()}
    let st=0,gift=null,chest=null;if(P.st){st=P.st;await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(st,me.id).run()}
    if(P.gift){for(const k of RF.gifts){try{const g=await giftMint(env,me.id,k,"prize");if(g){gift=GIFTS[k].n;break}}catch(e){}}if(!gift){st+=50;await env.DB.prepare("UPDATE users SET star_bal=star_bal+50 WHERE id=?").bind(me.id).run()}}
    if(P.chest){try{await doAction(env,me,"grant",{item:P.chest,pid:"pc:"+code},{grant:true});chest=SHOP[P.chest].n}catch(e){}}
    if(code===EVE.code)try{st+=await eveBonus(env,me)}catch(e){console.error("eve",e&&e.message)}
    return {code,sp:P.sp,cash:P.cash,x2:P.x2||0,xmul:P.xmul||2,bon:P.bon||0,bmin:P.bmin||0,until:P.until||0,st,gift,chest}}
  if(a==="promo_x2"){const L=await bonList(env,me.id);const multipliers=await topupPromos(env,me.id);return {x2:multipliers.find(x=>x.mul===2)?.cap||0,multipliers,bon:L.length?L[0].bon:0,bons:L}}
  if(!isAdmin(env,me.id))fail("Нет доступа");
  if(a==="pcode_set"){const code=promoKey(p.code);if(code.length<2)fail("Код — от 2 символов: буквы, цифры, _ и -");const sp=Math.max(0,Math.min(100,p.sp|0)),cash=Math.max(0,Math.min(1e6,p.cash|0)),x2=Math.max(0,Math.min(5000,p.x2|0)),bon=Math.max(0,Math.min(5000,p.bon|0)),bmin=bon?Math.max(0,Math.min(2500,p.bmin|0)):0;if(!sp&&!cash&&!x2&&!bon)fail("Укажи награду");
    const xmul=p.xmul===3?3:2;
    const mx=Math.max(0,p.mx|0),until=(+p.days||0)>0?now+(+p.days)*864e5:0;
    await env.DB.prepare("INSERT INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin,xmul) VALUES(?,?,?,?,?,?,0,?,?,?,?) ON CONFLICT(code) DO UPDATE SET sp=excluded.sp,cash=excluded.cash,mx=excluded.mx,until=excluded.until,off=0,x2=excluded.x2,bon=excluded.bon,bmin=excluded.bmin,xmul=excluded.xmul").bind(code,sp,cash,mx,until,now,x2,bon,bmin,xmul).run();return {code}}
  if(a==="pcode_del"){await env.DB.prepare("DELETE FROM promo WHERE code=?").bind(promoKey(p.code)).run();return {}}
  if(a==="pcode_off"){await env.DB.prepare("UPDATE promo SET off=1-off WHERE code=?").bind(promoKey(p.code)).run();return {}}
  if(a==="pcode_list"){const L=(await env.DB.prepare("SELECT * FROM promo ORDER BY created DESC LIMIT 100").all()).results;
    const S=(await env.DB.prepare("SELECT u.code,COUNT(*) AS n,SUM(CASE WHEN us.created>=u.t-864e5 THEN 1 ELSE 0 END) AS nw,SUM(CASE WHEN COALESCE(json_extract(us.state,'$.nOp'),0)>=3 THEN 1 ELSE 0 END) AS a3,SUM(CASE WHEN EXISTS(SELECT 1 FROM user_days d WHERE d.uid=u.uid AND d.d>CAST((u.t+10800000)/86400000 AS INTEGER)) THEN 1 ELSE 0 END) AS back,MAX(u.t) AS last FROM promo_uses u JOIN users us ON us.id=u.uid GROUP BY u.code").all()).results;
    const m=new Map(S.map(r=>[r.code,r]));return {return30:await return30Stats(env),list:L.map(P=>({...P,...(m.get(P.code)||{n:0,nw:0,a3:0,back:0})}))}}
  fail("Неизвестное действие")}
/* ---------- подписка на канал (бот должен быть администратором канала) ---------- */
const CHANNEL="@voinyepoh";
async function subCheck(env,me){
  if(me.dev)return doAction(env,me,"sub_reward",{},{subOk:true});   // тестовый вход без Telegram
  const r=await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/getChatMember?chat_id="+encodeURIComponent(env.CHANNEL||CHANNEL)+"&user_id="+me.id,{signal:AbortSignal.timeout(8000)});
  const j=await r.json().catch(()=>({}));
  if(!j.ok){console.error("getChatMember",j);fail("Не получилось проверить подписку. Попробуй через минуту")}
  const R=j.result||{};if(!(["member","administrator","creator"].includes(R.status)||R.status==="restricted"&&R.is_member))fail("Подписки пока не видно. Подпишись на канал и нажми «Проверить» ещё раз");
  return doAction(env,me,"sub_reward",{},{subOk:true});
}

/* 🎁 бонус за приход по рекламной ссылке (только новым игрокам): t.me/VoinyEpohBot?start=a_<метка> */
const AD_BONUS={kartochki:{code:"kartochki",name:"Чат коллекционеров футбольных карточек",from:"от чата коллекционеров",sp:30},
 strike:{code:"strike",name:"Компьютерный клуб Strike Arena — QR на экранах",from:"от компьютерного клуба Strike Arena",sp:30},
 oshibka:{code:"oshibka",name:"Реклама «Ошибка печати» (гифка с Тором, 02.12)",from:"по рекламе «Ошибка печати»",sp:10}};
async function adEnsure(env){if(adEnsure.ok)return;for(const B of Object.values(AD_BONUS))await env.DB.prepare("INSERT OR IGNORE INTO ad_links(code,name,created) VALUES(?,?,?)").bind(B.code,B.name,Date.now()).run();adEnsure.ok=1}
/* статистика рекламы с подарком — простыми словами */
async function adNow(env){await adEnsure(env);const out=[],d0=dayNum(Date.now())*864e5-TZ;
  for(const B of Object.values(AD_BONUS)){const one=async(q,...x)=>(await env.DB.prepare(q).bind(...x).first())||{};
    const st=await one("SELECT COUNT(*) AS all1,SUM(a.new) AS nw,SUM(a.t>=?) AS today,SUM(a.t>=? AND a.new=1) AS nwToday FROM ad_starts a WHERE a.code=?",d0,d0,B.code);
    const pl=await one("SELECT SUM(json_extract(u.state,'$.adb')=?) AS gift,SUM(COALESCE(json_extract(u.state,'$.nOp'),0)>=3) AS p3,SUM(COALESCE(json_extract(u.state,'$.nOp'),0)>=30) AS p30,SUM((SELECT COUNT(*) FROM user_days d WHERE d.uid=u.id)>=2) AS back,SUM(u.seen>=?) AS now1 FROM ad_starts a JOIN users u ON u.id=a.uid WHERE a.code=? AND a.new=1",B.code,Date.now()-36e5,B.code);
    const pay=await one("SELECT COALESCE(SUM(p.stars),0) AS s,COUNT(DISTINCT p.uid) AS u FROM payments p JOIN ad_starts a ON a.uid=p.uid AND a.code=? AND a.new=1 WHERE p.status IN ('paid','done') AND COALESCE(p.charge,'')<>'bal'",B.code);
    out.push({code:B.code,name:B.name,link:"t.me/"+(env.BOT_USERNAME||"VoinyEpohBot")+"?start=a_"+B.code,all:st.all1||0,nw:st.nw||0,today:st.today||0,nwToday:st.nwToday||0,gift:pl.gift||0,p3:pl.p3||0,p30:pl.p30||0,back:pl.back||0,now:pl.now1||0,stars:pay.s||0,payers:pay.u||0})}
  return out}
async function adBonus(env,me){await adEnsure(env);const codes=Object.keys(AD_BONUS);
  const r=me.dev&&me.start&&AD_BONUS[me.start]?{code:me.start}:await env.DB.prepare("SELECT code FROM ad_starts WHERE uid=? AND new=1 AND code IN ("+codes.map(()=>"?").join(",")+") LIMIT 1").bind(me.id,...codes).first();
  if(!r)return {none:1};return doAction(env,me,"ad_bonus",{},{adBon:AD_BONUS[r.code]})}

/* чат игроков: бот должен быть участником (лучше админом) группы */
const CHAT="@voinyepohchat";
async function chatCheck(env,me){
  if(me.dev)return doAction(env,me,"chat_reward",{},{chatOk:true});
  const j=await tgApi(env,"getChatMember",{chat_id:env.CHAT||CHAT,user_id:me.id}).catch(()=>({}));
  if(!j||!j.ok){console.error("getChatMember chat",j);fail("Не получилось проверить. Попробуй через минуту")}
  const R=j.result||{};if(!(["member","administrator","creator"].includes(R.status)||R.status==="restricted"&&R.is_member))fail("Пока не видно тебя в чате. Вступи и нажми «Проверить» ещё раз");
  return doAction(env,me,"chat_reward",{},{chatOk:true});
}

/* ---------- напоминания от бота ----------
   Бот пишет только тем, кто разрешил (написал боту или нажал «Разрешить» в игре).
   Прокрутки: раз в 10 минут Cloudflare будит воркер (Cron Trigger), ночью с 23:00 до 9:00 по Минску не пишем. */
const fmtD=n=>(Math.round(n*100)/100).toLocaleString("ru-RU").replace(/[\u00a0\u202f]/g," ");
async function notify(env,uid,text,btn,url,photo){
  if(!env.BOT_TOKEN||env.DEV==="1"&&!env.NOTIFY_TEST)return false;
  try{const kb={inline_keyboard:[[url&&/^https:\/\/t\.me\//.test(url)?{text:btn||"Открыть",url}:{text:btn||"Играть",web_app:{url:url||PAGE}}]]};
    let r=photo?await tgApi(env,"sendPhoto",{chat_id:uid,photo,caption:text.slice(0,1024),reply_markup:kb}):await tgApi(env,"sendMessage",{chat_id:uid,text,reply_markup:kb});
    if(!r.ok&&photo&&r.error_code===400&&!/chat not found|user is deactivated/i.test(r.description||""))r=await tgApi(env,"sendMessage",{chat_id:uid,text,reply_markup:kb});   // фото не скачалось (только что запушили) — шлём текстом
    /* pm=0 только если игрок реально недоступен: заблокировал бота / не начинал чат / удалён. Раньше любая 400 (например, битая ссылка на фото) снимала pm у всех */
    if(!r.ok&&(r.error_code===403||/chat not found|user is deactivated|bot was blocked|bot can't initiate/i.test(r.description||"")))await env.DB.prepare("UPDATE users SET pm=0 WHERE id=?").bind(uid).run();
    return !!r.ok}catch(e){return false}}
const lootCardText=c=>{
  const h=HEROES[c.h],f=FIN[c.f],name=h?h[0]:"Воин";
  const kind=c.part?(c.part===1?"левая половина":"правая половина"):(f&&f.k)||"обычная";
  return name+" — "+kind+(c.sn?" · № "+fmtSn(c.sn):"");
};
const lootCardNames=cards=>(cards||[]).map(lootCardText).join("\n");
function lootDetails(res){
  if(!res)return "Награда уже в игре.";
  const out=[];
  if(res.cards&&res.cards.length)out.push("Карты ("+res.cards.length+"):\n"+lootCardNames(res.cards));
  if(res.sp)out.push("+"+res.sp+" прокруток");
  if(res.cash)out.push("+"+Math.round(res.cash).toLocaleString("ru-RU")+" 🪙");
  if(res.gems&&res.gems.length)out.push("Гемы: "+res.gems.join(", "));
  if(res.note)out.push(res.note);
  return out.join("\n")||"Награда уже в игре.";
}
async function reminders(env){await ensureSchema(env);if(await maintenance(env))return {sent:0,maintenance:true};
  try{for(const r of (await env.DB.prepare("SELECT * FROM rooms WHERE (phase='open' AND created<?) OR (phase IN ('p0','s0','p1','s1','s2') AND until<?) OR (phase IN ('done','cancel') AND applied=0) LIMIT 50").bind(Date.now()-OPEN_MS,Date.now()-1000).all()).results)await roomAdvance(env,r)}catch(e){console.error("rooms",e)}const now=Date.now(),h=new Date(now+TZ).getUTCHours();
  if((h>=23||h<9)&&!env.NOTIFY_TEST)return {sent:0,quiet:true};
  const due=(await env.DB.prepare("SELECT id,refill_at FROM users WHERE pm=1 AND refill_at>0 AND refill_at<=? AND refill_note<refill_at LIMIT 60").bind(now).all()).results;
  let sent=0;for(const u of due){await env.DB.prepare("UPDATE users SET refill_note=? WHERE id=?").bind(u.refill_at,u.id).run();
    if(await notify(env,u.id,"⚡ Твои бесплатные прокрутки готовы! Вдруг сейчас выпадет легенда?","🎴 Крутить"))sent++}
  try{const cd=(await env.DB.prepare("SELECT id,camp_at FROM users WHERE pm=1 AND camp_at>0 AND camp_at<=? AND camp_note<camp_at LIMIT 60").bind(now).all()).results;
    for(const u of cd){await env.DB.prepare("UPDATE users SET camp_note=? WHERE id=?").bind(u.camp_at,u.id).run();
      if(await notify(env,u.id,"🎯 Энергия в лагере снова полная! Манекен ждёт — каждый удар приносит руны 💠","🎯 Тренироваться",PAGE+"?camp=1"))sent++}}catch(e){console.error("camp",e)}
  try{const ex=(await env.DB.prepare("SELECT id,dg_exp,json_extract(state,'$.dg.name') AS dn,json_extract(state,'$.dg.exp.k') AS k FROM users WHERE pm=1 AND dg_exp>0 AND dg_exp<=? AND dg_exp_note<dg_exp LIMIT 60").bind(now).all()).results;
    for(const u of ex){await env.DB.prepare("UPDATE users SET dg_exp_note=? WHERE id=?").bind(u.dg_exp,u.id).run();const E=DG_EXP.find(x=>x.k===u.k)||DG_EXP[0];
      if(await notify(env,u.id,"🐉 "+(u.dn||"Твой дракон")+" вернулся из похода «"+E.n+"» "+E.ic+" с добычей!\n\nЧешуя, опыт, а может и гем 💎 — заходи забрать, пока он не уснул от усталости.","🎒 Забрать добычу",PAGE+"?dragon=1"))sent++}}catch(e){console.error("dgexp",e)}
  try{const hf=(await env.DB.prepare("SELECT id,json_extract(state,'$.hofAt') AS at FROM users WHERE pm=1 AND json_array_length(json_extract(state,'$.hof'))>0 AND json_extract(state,'$.hofAt')<=? AND hof_note<json_extract(state,'$.hofAt') LIMIT 60").bind(now-HOF.cap).all()).results;
    for(const u of hf){await env.DB.prepare("UPDATE users SET hof_note=? WHERE id=?").bind(u.at,u.id).run();if(await notify(env,u.id,"🏛 Зал славы полон монет! Твои карты 12 часов работали на тебя — забери доход, пока копилка не простаивает 💰","🏛 Забрать",PAGE+"?hof=1"))sent++}}catch(e){console.error("hof",e)}
  try{sent+=await hhPush(env,now)}catch(e){console.error("hh",e)}
  try{if(h>=12&&h<21)sent+=await donBlast(env)}catch(e){console.error("donb",e)}
  try{sent+=await winBack(env,now,h)}catch(e){console.error("winback",e)}
  return {sent,due:due.length}}
/* 🍀 счастливый час: пуш один раз за событие и не больше одного в день — только тем, кто играл последние 3 дня и сейчас не в игре */
async function hhPush(env,now){const e=hhNow(now);if(!e||now>e.end-10*60e3)return 0;const T=HH_T[e.k],D=864e5,day0=Math.floor((now+TZ)/D)*D-TZ;
  const L=(await env.DB.prepare("SELECT id FROM users WHERE pm=1 AND seen>? AND seen<? AND hh_note<? LIMIT 150").bind(now-3*D,now-5*60e3,day0).all()).results;let sent=0;
  const left=Math.max(1,Math.round((e.end-now)/60e3));
  for(const u of L){await env.DB.prepare("UPDATE users SET hh_note=? WHERE id=?").bind(e.at,u.id).run();
    if(await notify(env,u.id,"🍀 Счастливый час! "+T.ic+" "+T.n+": "+T.d+".\n\nДействует ещё "+left+" мин — потом обычные правила.","🍀 Успеть"))sent++}
  return sent}
/* разовые выдачи карточек (компенсации за баги): выполняются один раз, игрок получает сообщение */
/* 💎 алмазный профиль навсегда (обещано топ-1) */
const DIA_NICKS=["Zz_ruslan4ik_zZ"];
const ADM_GRANTS=[{id:"g-cat-ruslan",nick:"Zz_ruslan4ik_zZ",h:HEROES.findIndex(H=>H[0]==="Кот в сапогах"),f:4,stats:[668,652,690,660,675],v:1000000,vip:3,why:"Спасибо, что помог игре! ❤️ Твоя именная карточка готова: Кот в сапогах, «Ошибка печати» и редкость «Сказочный» — второй такой в игре нет 🐈👢\n\n💎 А ещё тебе VIP Алмаз — НАВСЕГДА."},{id:"g1-vanya",uid:1025352541,h:15,f:4,sn:"200000",stats:[213,242,184,238,222],v:57529,why:"Карточка, которую ты выбил, пропала из-за сбоя с VPN — мы её вернули 🙏"},
  {id:"g2-vanya",uid:1025352541,rare:1,f:4,sn:"200000",v:57529,why:"Карточка, которую ты выбил, пропала из-за сбоя с VPN. Того же Гоплита вернуть нельзя — «ошибка печати» у него уже есть у другого игрока, поэтому дарим тебе другую редкую «ошибку печати» такой же цены 🙏"}];   // приз за 10 друзей (№ 000010) уже выдан вручную — авто-выдачу убрали
/* 10.11: Коту в сапогах игрока Zz_ruslan4ik_zZ — номер 000001 (разово). Если номер у карточки, ушедшей из игры, — ей даём другой; если у живого игрока — не трогаем и пишем админу */
async function catSnFix(env){if(await kvGet(env,"fix-cat-sn2"))return;const CAT=HEROES.findIndex(H=>H[0]==="Кот в сапогах");
  const u=await env.DB.prepare("SELECT id FROM users WHERE lower(nick)=lower(?)").bind("Zz_ruslan4ik_zZ").first();if(!u)return;
  const c=await env.DB.prepare("SELECT id,sn FROM cards WHERE owner=? AND h=?").bind(u.id,CAT).first();if(!c)return;await kvSet(env,"fix-cat-sn2",{t:Date.now()});
  if(c.sn==="000001")return;const o=await env.DB.prepare("SELECT id,owner FROM cards WHERE sn='000001'").first();
  const was=o?o.owner:0;
  if(o){let n;for(let i=0;i<50;i++){n=String(100000+Math.floor(Math.random()*899999));if(!(await env.DB.prepare("SELECT 1 FROM cards WHERE sn=?").bind(n).first()))break}await env.DB.prepare("UPDATE cards SET sn=?,nice=0 WHERE id=?").bind(n,o.id).run()}
  await env.DB.prepare("UPDATE cards SET sn='000001',nice=2 WHERE id=?").bind(c.id).run();
  delete topCache["u"+u.id];for(const a of ADMINS)await notify(env,a,"✅ Коту в сапогах поставлен номер 000001"+(was>0?" (номер забран у карточки игрока "+was+" — ей дан другой)":""),"⚔️ Открыть")}
async function admGrants(env){for(const G of ADM_GRANTS){const k="grant:"+G.id;if(await kvGet(env,k))continue;
  if(!G.uid&&G.nick){const r=await env.DB.prepare("SELECT id FROM users WHERE lower(nick)=lower(?)").bind(G.nick).first();if(!r)continue;G.uid=r.id}   // выдача по нику; пока игрока с таким ником нет, ждём
  const u=await env.DB.prepare("SELECT name FROM users WHERE id=?").bind(G.uid).first();if(!u)continue;await kvSet(env,k,{t:Date.now()});
  try{let r=null,err=null;const hs=G.rare?HEROES.map((H,i)=>i).filter(i=>isBase(i)&&HEROES[i][2]===G.rare).sort(()=>Math.random()-.5):[G.h];
    for(const h of hs){try{r=(await doAction(env,{id:G.uid,name:u.name||"Игрок"},"adm_card",Object.assign({},G,{h}),{grant:true})).res;G.h=h;break}catch(e){err=e;if(!/Тираж/.test(e.message||""))break}}
    if(!r&&G.sn&&err&&/Номер/.test(err.message||""))for(const h of hs){try{r=(await doAction(env,{id:G.uid,name:u.name||"Игрок"},"adm_card",Object.assign({},G,{h,sn:null}),{grant:true})).res;G.h=h;break}catch(e){err=e}}
    if(!r)throw err||new Error("нет свободных карточек");
    if(G.vip)await env.DB.prepare("UPDATE users SET vip_until=?,vip_t=? WHERE id=?").bind(Date.UTC(2099,0,1),G.vip,G.uid).run();   // VIP навсегда
    await notify(env,G.uid,"🎁 "+G.why+"\n\n"+HEROES[G.h][0]+" · «"+FIN[G.f].k+"» № "+fmtSn(r.card.sn)+" уже в твоей коллекции!","🎴 Открыть игру");
    for(const a of ADMINS)await notify(env,a,"✅ Выдача "+G.id+": "+HEROES[G.h][0]+" ("+FIN[G.f].k+") выдана игроку "+G.uid,"⚔️ Открыть")}
  catch(e){console.error("grant",G.id,e&&e.message);for(const a of ADMINS)await notify(env,a,"⚠️ Выдача "+G.id+" не удалась: "+(e.message||e),"⚔️ Открыть")}}}
/* ===================== 🗺 карта мира ===================== */
async function mapSeason(env,now){const m=mapMon(now),k=await cached("mapseason",60e3,()=>kvGet(env,"map_season"));if(k&&k.m===m)return;
  if(k&&k.m!==m){await env.DB.prepare("UPDATE cards SET away=0,dest=NULL WHERE dest LIKE 'map:%'").run();await env.DB.prepare("DELETE FROM map_reg").run()}
  await kvSet(env,"map_season",{m});delete topCache.mapseason}
async function mapRegions(env){return (await env.DB.prepare("SELECT r.*,COALESCE(u.nick,u.name) AS oname,json_extract(u.state,'$.mflagOn') AS flag,(SELECT st FROM map_photo p WHERE p.uid=r.owner) AS ph,CASE WHEN (r.id BETWEEN 50 AND 59 OR r.id BETWEEN 88 AND 96) THEN json_extract(u.state,'$.dg') END AS dgj,COALESCE(u2.nick,u2.name) AS oname2 FROM map_reg r LEFT JOIN users u ON u.id=r.owner LEFT JOIN users u2 ON u2.id=r.owner2").all()).results}
/* ---------- 👑 Король мира: кандидаты недели (топ-5 завоевателей) → голосование в воскресенье → корона на неделю ---------- */
const KING={cand:5,minSpins:20,cut:.05,cutThrone:.10,throne:0,pts:{occ:3,cap:5,def:2,hold:3}};
const mskDow=now=>(new Date(now+3*3600e3).getUTCDay()+6)%7;   // 0 — понедельник, 6 — воскресенье
const weekStart=wk=>Date.parse(wk+"T00:00:00Z")-3*3600e3;
async function kingCur(env){return cached("king",env.TEST==="1"?0:5e3,async()=>{const r=await env.DB.prepare("SELECT * FROM king WHERE wk=?").bind(mskWeek(Date.now())).first();return r&&r.uid?r:null})}
async function kingDec(env){return cached("kdec",env.TEST==="1"?0:5e3,async()=>{const d=await kvGet(env,"king:dec");return d&&d.end>Date.now()?d:null})}
async function kingRace(env,wk,upto){const t0=weekStart(wk),sc={};const add=(u,v)=>{if(u>0)sc[u]=(sc[u]||0)+v};
  for(const r of (await env.DB.prepare("SELECT att,def,win FROM map_log WHERE t>=? AND t<=?").bind(t0,upto).all()).results){if(r.win===2)add(r.att,KING.pts.occ);else if(r.win===1)add(r.att,KING.pts.cap);else add(r.def,KING.pts.def)}
  for(const r of (await env.DB.prepare("SELECT owner,COUNT(*) AS n FROM map_reg WHERE owner>0 GROUP BY owner").all()).results)add(r.owner,KING.pts.hold*r.n);
  const top=Object.entries(sc).map(([u,v])=>({uid:+u,score:v})).sort((a,b)=>b.score-a.score).slice(0,KING.cand);
  for(const c of top)c.name=(await nameOf(env,c.uid))||"Игрок";return top}
async function kingTick(env){const now=Date.now(),wk=mskWeek(now),dow=mskDow(now);
  /* разовая починка 10.11: тот, кто уже держит Рим, получает корону (раньше она переходила только при захвате у самого Короля) */
  if(!(await kvGet(env,"kingfix1"))){await kvSet(env,"kingfix1",{t:now});try{const R=await env.DB.prepare("SELECT owner FROM map_reg WHERE id=?").bind(KING.throne).first(),K=await kingCur(env);
    if(R&&R.owner&&K&&K.uid!==R.owner){const u=await env.DB.prepare("SELECT id,nick,name FROM users WHERE id=?").bind(R.owner).first();if(u)await kingThrone(env,u,KING.throne,K.uid)}}catch(e){console.error("kingfix",e)}}
  if(dow===6){const k="king:cand:"+wk;if(!(await kvGet(env,k))){const list=await kingRace(env,wk,now);await kvSet(env,k,{list,t:now});delete topCache["kc"+wk];
    for(const c of list)try{await notify(env,c.uid,"👑 Ты в пятёрке кандидатов в Короли мира!\n\nСегодня весь день идёт голосование. Позови друзей проголосовать за тебя — у Короля корона, казна с доходов всей карты и королевские указы.","👑 К выборам",PAGE+"?map=1")}catch(e){}}}
  if(!(await env.DB.prepare("SELECT 1 FROM king WHERE wk=?").bind(wk).first())){const pw=mskWeek(now-7*864e5),C=(await kvGet(env,"king:cand:"+pw))||{list:[]};
    const votes={};for(const r of (await env.DB.prepare("SELECT cand,COUNT(*) AS n FROM king_vote WHERE wk=? GROUP BY cand").bind(pw).all()).results)votes[r.cand]=r.n;
    const w=C.list.slice().sort((a,b)=>(votes[b.uid]||0)-(votes[a.uid]||0)||b.score-a.score)[0];
    const ins=await env.DB.prepare("INSERT OR IGNORE INTO king(wk,uid,name,votes,tre,got,since) VALUES(?,?,?,?,0,0,?)").bind(wk,w?w.uid:0,w?w.name:"",w?votes[w.uid]||0:0,now).run();delete topCache.king;
    if(ins.meta.changes===1&&w){try{await notify(env,w.uid,"👑 ТЫ — КОРОЛЬ МИРА на эту неделю! Голосов: "+(votes[w.uid]||0)+"\n\n• корона у ника\n• "+Math.round(KING.cut*100)+"% с дохода всех земель капает в твою казну ("+Math.round(KING.cutThrone*100)+"%, если держишь Тронный зал — Рим)\n• раз в день — королевский указ: выбери счастливый час для всех\n\nНо берегись: кто отобьёт у тебя Рим — заберёт корону 🔥","👑 На трон",PAGE+"?map=1")}catch(e){}
      for(const c of C.list)if(c.uid!==w.uid)try{await notify(env,c.uid,"👑 Выборы окончены: Королём мира стал "+w.name+". Отбей у него Тронный зал (Рим) — и корона твоя!","🗺 На карту",PAGE+"?map=1")}catch(e){}}}}
async function kingCut(env,cash){const K=await kingCur(env);if(!K||cash<=0)return;const th=await env.DB.prepare("SELECT 1 FROM map_reg WHERE id=? AND owner=?").bind(KING.throne,K.uid).first();
  const c=Math.floor(cash*(th?KING.cutThrone:KING.cut));if(c>0)await env.DB.prepare("UPDATE king SET tre=tre+? WHERE wk=?").bind(c,K.wk).run()}
async function kingPay(env,K){const left=(K.tre||0)-(K.got||0);if(left<=0)return 0;const u=await env.DB.prepare("UPDATE king SET got=? WHERE wk=? AND got=?").bind(K.tre,K.wk,K.got||0).run();if(u.meta.changes!==1)return 0;
  await doAction(env,{id:K.uid,name:K.name},"map_grant",{cash:left},{grant:true});return left}
async function kingThrone(env,me,rid,oldOwner){if(rid!==KING.throne)return;try{await hypeAdd(env,me.id,"👑 захватил ТРОН МИРА — новый Король!",1)}catch(e){}const K=await kingCur(env);if(!K||K.uid===me.id)return;   /* 10.11: кто взял Тронный зал (у Короля или у кого угодно, даже пустой) — тот и Король */
  try{await kingPay(env,K)}catch(e){}const nm=me.nick||me.name||"Игрок",u=await env.DB.prepare("UPDATE king SET uid=?,name=?,since=?,tre=0,got=0 WHERE wk=? AND uid=?").bind(me.id,nm,Date.now(),K.wk,K.uid).run();delete topCache.king;
  if(u.meta.changes===1){try{await notify(env,K.uid,"💔 "+nm+" отбил Тронный зал и забрал твою корону! Казна уже выплачена тебе. Верни трон — захвати Рим обратно!","🗺 На карту",PAGE+"?map=1")}catch(e){}return true}}
async function kingApi(env,me,a,p){const now=Date.now(),wk=mskWeek(now),dow=env.TEST==="1"&&p.dow!=null?+p.dow:mskDow(now);
  if(a==="king_get"){const K=await kingCur(env),dec=await kingDec(env),vote=dow===6;let list,my=null;
    if(vote){const C=(await kvGet(env,"king:cand:"+wk))||{list:[]},votes={};for(const r of (await env.DB.prepare("SELECT cand,COUNT(*) AS n FROM king_vote WHERE wk=? GROUP BY cand").bind(wk).all()).results)votes[r.cand]=r.n;
      list=C.list.map(c=>Object.assign({},c,{votes:votes[c.uid]||0}));const v=await env.DB.prepare("SELECT cand FROM king_vote WHERE wk=? AND uid=?").bind(wk,me.id).first();my=v?v.cand:null}
    else list=await cached("kc"+wk,env.TEST==="1"?0:60e3,()=>kingRace(env,wk,now));
    const throne=await env.DB.prepare("SELECT owner FROM map_reg WHERE id=?").bind(KING.throne).first();
    const st=JSON.parse(((await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(me.id).first())||{}).state||"{}");
    return {now,phase:vote?"vote":"race",ends:weekStart(wk)+(vote?7:6)*864e5,list,my,canVote:(st.nOp||0)>=KING.minSpins,
      king:K?{uid:K.uid,name:K.name,votes:K.votes,since:K.since,throne:!!(throne&&throne.owner===K.uid),tre:K.uid===me.id?(K.tre||0)-(K.got||0):undefined,decDone:K.dec_day===mskDay(now)}:null,dec}}
  if(a==="king_vote"){if(dow!==6)fail("Голосование идёт по воскресеньям");const C=(await kvGet(env,"king:cand:"+wk))||{list:[]},c=+p.uid;if(!C.list.some(x=>x.uid===c))fail("Такого кандидата нет");
    const st=JSON.parse(((await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(me.id).first())||{}).state||"{}");if((st.nOp||0)<KING.minSpins)fail("Голосовать можно после "+KING.minSpins+" прокруток");
    const r=await env.DB.prepare("INSERT OR IGNORE INTO king_vote(wk,uid,cand,t) VALUES(?,?,?,?)").bind(wk,me.id,c,now).run();if(r.meta.changes!==1)fail("Ты уже проголосовал на этой неделе");return {cand:c}}
  const K=await kingCur(env);if(!K||K.uid!==me.id)fail("Это может только Король");
  if(a==="king_claim"){const got=await kingPay(env,K);delete topCache.king;if(!got)fail("Казна пока пуста");return {cash:got}}
  if(a==="king_decree"){const k=String(p.k||"");if(!HH_T[k])fail("Нет такого указа");const day=mskDay(now);if(K.dec_day===day)fail("Указ сегодня уже был — новый завтра");
    if(await kingDec(env))fail("Сейчас уже идёт счастливый час по указу");const u=await env.DB.prepare("UPDATE king SET dec_day=? WHERE wk=? AND uid=? AND (dec_day IS NULL OR dec_day<>?)").bind(day,K.wk,me.id,day).run();if(u.meta.changes!==1)fail("Указ сегодня уже был");
    const d={k,at:now,end:now+HH_LEN,king:1,by:K.name};await kvSet(env,"king:dec",d);delete topCache.kdec;delete topCache.king;
    try{const T=HH_T[k];await env.DB.prepare("INSERT INTO chat(uid,name,text,t) VALUES(?,?,?,?)").bind(0,"📜 Указ","👑 Король "+K.name+" объявил: "+T.ic+" "+T.n+" на 30 минут! "+T.d,now).run()}catch(e){}
    return d}
  fail("Неизвестное действие")}
/* 🐉 Земля драконов: в логове стоит не карточка, а дракон хозяина (его текущая сила). Бой — как на арене: мощь, стихия, тактика */
const mapDgPow=D=>Math.round(dgPower(D)*(1+dgGemB(D,"ameth")));
function mapDgLook(j){let D=null;try{D=j?JSON.parse(j):null}catch(e){}if(!D)return null;return {b:D.b|0,lv:D.lv|0,skin:D.skin||null,evo:D.evo||null,dn:D.name||"",pow:mapDgPow(D),el:dgEl(D)}}
async function mapDgAttack(env,me,rid,st,p,now){const myD=st.dg;if(!myD||!(dgPower(myD)>0))fail("В Землю драконов пускают только с драконом — сначала выведи своего 🐉");
  const R=await env.DB.prepare("SELECT * FROM map_reg WHERE id=?").bind(rid).first();if(R&&R.owner===me.id)fail("Это уже твоё логово");
  const myN=((await env.DB.prepare("SELECT COUNT(*) AS n FROM map_reg WHERE owner=? AND (id BETWEEN 50 AND 59 OR id BETWEEN 88 AND 96)").bind(me.id).first())||{}).n||0;if(myN>=MAP.dmax)fail("Твой дракон уже охраняет логово — один дракон держит одно логово. Покинь его, чтобы занять новое");
  if(R&&R.owner&&R.shield>now)fail("Логово под щитом ещё "+Math.ceil((R.shield-now)/60e3)+" мин");
  const tac=String(p.tac||""),mp=mapDgPow(myD),look=D=>({b:D.b|0,lv:D.lv|0,skin:D.skin||null,evo:D.evo||null,dn:D.name||""});
  const occupy=async old=>{const q=old?env.DB.prepare("UPDATE map_reg SET owner=?,card=NULL,since=?,claim_at=?,shield=?,def_n=0,statue=0 WHERE id=? AND owner=?").bind(me.id,now,now,now+MAP.dshield,rid,old)
      :env.DB.prepare("INSERT INTO map_reg(id,owner,card,since,claim_at,shield,def_n,statue) VALUES(?,?,NULL,?,?,?,0,0) ON CONFLICT(id) DO UPDATE SET owner=excluded.owner,card=NULL,since=excluded.since,claim_at=excluded.claim_at,shield=excluded.shield,def_n=0,statue=0 WHERE map_reg.owner IS NULL").bind(rid,me.id,now,now,now+MAP.dshield);
    const u=await q.run();if(u.meta.changes!==1)fail("Логово только что заняли — обнови карту")};
  if(!R||!R.owner){/* свободное логово сторожит дикий дракон — бой не тратит атаку */
    const W=dgaWild((rid*7919+Math.floor(now/36e5))%100000+1,mp,myD.lv),oD=Object.assign({},W.D,{__pow:Math.max(40,Math.round(mp*(.72+Math.random()*.3)))});
    const F=dgaSim(myD,oD,tac);if(F.win){await occupy(0);await env.DB.prepare("INSERT INTO map_log(rid,att,def,win,t) VALUES(?,?,0,2,?)").bind(rid,me.id,now).run();await doAction(env,me,"map_grant",{pts:MPASS.pts.cap},{grant:true})}
    return {dragon:1,wild:1,won:F.win,rid,rounds:F.rounds,ta:F.ta,tb:F.tb,tw:F.tw,ela:F.ela,elb:F.elb,pa:mp,pb:oD.__pow,opp:{name:W.name,b:W.b,lv:W.lv,evo:W.evo,skin:null,dn:""}}}
  await doAction(env,me,"map_use",{},{grant:true});
  const du=await env.DB.prepare("SELECT state,COALESCE(nick,name) AS name FROM users WHERE id=?").bind(R.owner).first(),oD=dgaDragon(du&&du.state);
  if(!oD){await env.DB.prepare("DELETE FROM map_reg WHERE id=? AND owner=?").bind(rid,R.owner).run();fail("Дракон-хранитель улетел — логово свободно, попробуй ещё раз")}
  const fat=Math.min(MAP.dfatMax,MAP.dfat*(R.def_n||0)),pb=Math.max(1,Math.round(mapDgPow(oD)*(1-fat))),F=dgaSim(myD,Object.assign({},oD,{__pow:pb}),tac);
  await env.DB.prepare("INSERT INTO map_log(rid,att,def,win,t) VALUES(?,?,?,?,?)").bind(rid,me.id,R.owner,F.win,now).run();
  if(F.win){await occupy(R.owner);await doAction(env,me,"map_grant",{pts:MPASS.pts.cap},{grant:true});
    try{await notify(env,R.owner,"🐉 "+(me.nick||me.name||"Игрок")+" выгнал твоего дракона из логова «"+MAP_R[rid][0]+"»!\n\nВерни своё логово — Земля драконов ждёт 🔥","🗺 На карту",PAGE+"?map=1")}catch(e){}}
  else{await env.DB.prepare("UPDATE map_reg SET def_n=def_n+1 WHERE id=?").bind(rid).run();try{await doAction(env,{id:R.owner,name:(du&&du.name)||"Игрок"},"map_grant",{pts:MPASS.pts.def},{grant:true})}catch(e){}}
  return {dragon:1,won:F.win,rid,rounds:F.rounds,ta:F.ta,tb:F.tb,tw:F.tw,ela:F.ela,elb:F.elb,pa:mp,pb,fat,opp:Object.assign(look(oD),{name:(du&&du.name)||"Игрок"})}}
/* 🤝 Земли союзов: крепости берут и держат только вдвоём. Сила пары = лучшая боевая карта каждого (сумма 5 характеристик). Доход — пополам */
/* ID в Telegram бывают больше 2^31 — «|0» их обрезает. Только так: */
const uidOf=x=>{const n=Math.floor(Number(x));return Number.isSafeInteger(n)&&n>0?n:0};
/* 🎟 Воскресная гонка активности: покупки не начисляют билеты. */
const TK_OLD={id:"tk20261128",start:Date.UTC(2026,10,28,5),end:Date.UTC(2026,10,29,19),min:0,
 /* 28–29.11: два дня, без жёстких лимитов — убывающая отдача внутри каждого дня (счётчики обнуляются в 00:00 по Минску) */
 act:{duel:2,rk:3,conq_fight:2,dga_fight:2,streak:5,camp_tap:1,dg_tap:1,dg_play:5,dg_morning:3,dg_nest:5,dg_exp_end:5,exp_claim:3,ref:10,tower_fight:2,kn_duel:3,min:1},
 grp:{duel:"fight",rk:"rk",conq_fight:"conq",dga_fight:"dga",streak:"login",camp_tap:"camp",dg_tap:"pet",dg_play:"play",dg_morning:"morning",dg_nest:"nest",dg_exp_end:"dgexp",exp_claim:"exp",ref:"ref",tower_fight:"tower",kn_duel:"kn",min:"time"},
 /* сырые очки за день: до t1 — полная цена, t1..t2 — ½, дальше — ¼ (в купонах = сырые/unit) */
 tier:{fight:[120,300],rk:[60,150],conq:[1e9,1e9],dga:[1e9,1e9],login:[1e9,1e9],camp:[3000,9000],pet:[200,600],play:[25,75],morning:[1e9,1e9],nest:[1e9,1e9],dgexp:[1e9,1e9],exp:[1e9,1e9],ref:[1e9,1e9],tower:[1e9,1e9],kn:[1e9,1e9],time:[60,120]},
 cap:{fight:1e9,rk:1e9,conq:10,dga:14,login:5,camp:1e9,pet:1e9,play:1e9,morning:3,nest:5,dgexp:15,exp:9,ref:1e9,tower:20,kn:30,time:1e9},
 unit:{camp:100,pet:20},cooldown:{fight:20000,time:170000},sameOpponent:5,daily:1,
 capN:{fight:"⚔️ Обычные бои",rk:"🏆 Рейтинговые бои",conq:"🔥 Покорение",dga:"🐉 Арена драконов",login:"📅 Ежедневный подарок",camp:"🏕 Тапы в лагере",pet:"🖐 Погладить дракона",play:"🎾 Игры с драконом",morning:"☀️ Доброе утро",nest:"🪺 Гнездо",dgexp:"🐉 Походы дракона",exp:"🧭 Походы воинов",ref:"👥 Подтверждённые друзья",tower:"🏰 Башня (бесплатные забеги)",kn:"🛡 Поединки рыцаря (бесплатные)",time:"⏱ Время в игре"},
 how:[["⏱","Время в игре","+1 за каждые 3 минуты, когда ты реально играешь (не в фоне). 3 часа в день — полная цена, дальше ½, после 6 часов ¼"],["⚔️","Обычный бой без ставки","+2 за бой, не чаще раза в 20 сек. 60 боёв в день — полная цена, 61–150 — +1, дальше +1 за 2 боя"],["🏆","Доигранный рейтинговый бой","+3 за победу или поражение, нужен хотя бы один ход. С одним соперником — до 5 боёв в день. 20 боёв — полная цена, 21–50 — ½, дальше ¼"],["🏰","Башня","+2 за каждый пройденный этаж в 2 бесплатных забегах дня (до 20 в день). Забеги по ключам за звёзды, VIP и пропуск не считаются"],["🛡","Поединки рыцаря","+3 за каждый из 10 бесплатных поединков дня (до 30 в день)"],["🔥","Покорение","+2 за каждую из первых 5 попыток дня"],["🐉","Арена драконов","+2 за каждый из первых 7 боёв дня"],["🏕","Лагерь и дракон","Лагерь: +1 за 100 тапов · Погладить дракона: +1 за 20 · Игры с драконом: +5. Первые 30/10/5 в день — полная цена, дальше ½ и ¼"],["📅","Ежедневные дела","Подарок дня +5 · Доброе утро +3 · Гнездо +5 · Походы дракона +5 · Походы воинов +3"],["👥","Подтверждённый новый друг","+10 за каждого, без лимита. Друг пришёл по твоей ссылке за время гонки, открыл 15 карт и подписан на канал и чат"]],
 prizes:[{stars:300,chest:"mythic",n:"Мифический сундук + 300 ⭐"},{stars:200,chest:"empire",n:"Сундук Империи + 200 ⭐"},{stars:100,chest:"legend",n:"Легендарный сундук + 100 ⭐"}]};

/* ❄️ ЗИМНЯЯ БИТВА ЭПОХ (29.11 18:00 → 31.12 23:59 Минск). Работает на движке гонки купонов: ❄️ снежинки за всё, что делаешь в игре.
   Личный путь из 31 ступени (одна открывается каждый день), мировая цель, недели с ×2, топ месяца. Снежинки не покупаются. */
const WB_START=Date.UTC(2026,10,29,15);
const WB_WEEKS=[
 {from:WB_START,n:"Неделя рыцарей",ic:"🛡",g:["kn","tower"],d:"×2 снежинки за поединки рыцаря и Башню"},
 {from:Date.UTC(2026,11,7,21),n:"Неделя кланов",ic:"⚔️",g:["rift","fight"],d:"×2 за задания «Раскола эпох» и обычные бои"},
 {from:Date.UTC(2026,11,14,21),n:"Неделя драконов",ic:"🐉",g:["pet","play","morning","nest","dgexp","dga"],d:"×2 за всё с драконом"},
 {from:Date.UTC(2026,11,21,21),n:"Новогодняя неделя",ic:"🎄",g:["spin","rk","arena","time"],d:"×2 за прокрутки, рейтинг, Арену и время в игре"}];
const wbWeek=t=>{let w=null;for(const x of WB_WEEKS)if(t>=x.from)w=x;return w};
const WB_R=[ // награды личного пути: sp — прокрутки, cash — монеты, item — сундук в призы
 {sp:5,cash:5000},{cash:10000},{sp:5},{cash:15000},{item:"small"},{sp:8},{cash:25000},{sp:10},{cash:30000},{item:"warrior"},
 {sp:10},{cash:40000},{sp:12},{cash:50000},{item:"royal"},{sp:12},{cash:60000},{sp:15},{cash:75000},{item:"warrior"},
 {sp:15},{cash:100000},{sp:20},{cash:120000},{item:"royal"},{sp:20},{cash:150000},{sp:25},{cash:200000},{item:"legend"},{sp:50,sneg:1}];
const WB_TH=WB_R.map((_,i)=>Math.round(40*Math.pow(i+1,1.15)/10)*10);          // 40 … ~2090 снежинок
const WB_OPEN=WB_R.map((_,i)=>i<30?Date.UTC(2026,10,29,21)+i*864e5:Date.UTC(2026,11,30,21)); // ступень k — с (30.11 + k-1) 00:00 Минск, 31-я — 31.12
const WB_WORLD=[{n:100000,sp:10,t:"+10 прокруток всем"},{n:300000,sp:20,t:"+20 прокруток всем"},{n:600000,item:"royal",t:"Королевский сундук всем"},{n:1000000,sp:50,t:"+50 прокруток и Повелитель Зимы 31.12"}];
const WBE={id:"wb2026",wb:1,start:WB_START,end:Date.UTC(2026,11,31,21),min:0,
 act:{...TK_OLD.act,open:1,er_work:3,vote:5,arena:10},
 grp:{...TK_OLD.grp,open:"spin",er_work:"rift",vote:"vote",arena:"arena"},
 tier:{...TK_OLD.tier,spin:[60,200],rift:[1e9,1e9],vote:[1e9,1e9],arena:[1e9,1e9]},
 cap:{...TK_OLD.cap,spin:1e9,rift:30,vote:15,arena:10},
 unit:TK_OLD.unit,cooldown:TK_OLD.cooldown,sameOpponent:TK_OLD.sameOpponent,daily:1,
 capN:{...TK_OLD.capN,spin:"🎴 Прокрутки",rift:"⚔️ Задания «Раскола эпох»",vote:"🗳 Голосование за серию",arena:"🏟 Запись на Арену"},
 how:[["🎴","Прокрутки","+1 за каждую прокрутку. 60 в день — полная цена, дальше ½, после 200 — ¼"],["⚔️","Задания «Раскола эпох»","+3 за каждое действие рыцаря в клановом походе (до 30 в день)"],["🗳","Голосование за серию","+5 за голос за продолжение мультика"],["🏟","Арена","+10 за запись на вечернюю Арену"],...TK_OLD.how],
 prizes:[{stars:500,chest:"mythic",n:"Мифический сундук + 500 ⭐"},{stars:300,chest:"empire",n:"Сундук Империи + 300 ⭐"},{stars:200,chest:"legend",n:"Легендарный сундук + 200 ⭐"}],
 mul:(g,t)=>{const w=wbWeek(t);return w&&w.g.includes(g)?2:1}};

const tkEvents=t=>[TK_OLD,WBE].filter(e=>t>=e.start&&t<e.end);
/* 🎅 Дед Мороз — «Ошибка печати» 1 из 1: шанс 1 на миллион в каждой прокрутке, пока идёт ивент. До Нового года обязательно кому-то выпадет. */
const DM_G=Date.UTC(2026,11,31,15,0)+((Date.UTC(2026,11,31)/6e4*7919)%300)*6e4;
const dmChance=t=>t>=WBE.start&&t<WBE.end+36e5?(t>=DM_G?1:.000001):0;
async function wbState(env,me){
 const now=Date.now(),my=(await env.DB.prepare("SELECT n FROM tk WHERE cid=? AND uid=?").bind(WBE.id,me.id).first())?.n||0;
 const got=(await env.DB.prepare("SELECT k FROM kv WHERE k>=? AND k<?").bind("wb:"+me.id+":","wb:"+me.id+";").all()).results.map(r=>r.k.split(":").pop());
 const world=(await env.DB.prepare("SELECT COALESCE(SUM(n),0) AS s FROM tk WHERE cid=?").bind(WBE.id).first())?.s||0;
 const u=await env.DB.prepare("SELECT clan FROM users WHERE id=?").bind(me.id).first();
 let clan=null;if(u?.clan){const c=await env.DB.prepare("SELECT c.name,COALESCE(SUM(t.n),0) AS s,COUNT(t.uid) AS k FROM clans c LEFT JOIN users x ON x.clan=c.id LEFT JOIN tk t ON t.uid=x.id AND t.cid=? WHERE c.id=? GROUP BY c.id").bind(WBE.id,u.clan).first();if(c)clan={name:c.name,n:c.s,k:c.k}}
 const dm=await env.DB.prepare("SELECT c.owner,COALESCE(u.nick,u.name) AS name FROM cards c JOIN users u ON u.id=c.owner WHERE c.h=? AND c.f=4 LIMIT 1").bind(DEDM).first();
 const w=wbWeek(now);
 return {n:my,world,worldGoals:WB_WORLD.map((x,i)=>({n:x.n,t:x.t,done:world>=x.n,got:got.includes("w"+i)})),
  path:WB_R.map((r,i)=>({k:i+1,need:WB_TH[i],open:WB_OPEN[i],r:{sp:r.sp||0,cash:r.cash||0,item:r.item?SHOP[r.item].n:"",sneg:!!r.sneg},got:got.includes("p"+(i+1))})),
  week:w?{n:w.n,ic:w.ic,d:w.d,until:(WB_WEEKS[WB_WEEKS.indexOf(w)+1]||{from:WBE.end}).from}:null,weeks:WB_WEEKS.map(x=>({n:x.n,ic:x.ic,d:x.d,from:x.from})),
  clan,dm:dm?{name:dm.name||"Игрок"}:null,start:WBE.start,end:WBE.end};
}
async function wbClaim(env,me,p){
 const now=Date.now();if(now<WBE.start)fail("Ивент ещё не начался");
 const my=(await env.DB.prepare("SELECT n FROM tk WHERE cid=? AND uid=?").bind(WBE.id,me.id).first())?.n||0;
 let R,key;
 if(p.w!=null){const i=p.w|0,W=WB_WORLD[i];if(!W)fail("Нет такой цели");
  const world=(await env.DB.prepare("SELECT COALESCE(SUM(n),0) AS s FROM tk WHERE cid=?").bind(WBE.id).first())?.s||0;
  if(world<W.n)fail("Мир ещё не собрал "+W.n.toLocaleString("ru-RU")+" ❄️");if(my<1)fail("Собери хотя бы одну снежинку, чтобы получить мировой подарок");R=W;key="w"+i}
 else{const k=p.k|0,i=k-1,r=WB_R[i];if(!r)fail("Нет такой ступени");if(now<WB_OPEN[i])fail("Эта ступень откроется позже");if(my<WB_TH[i])fail("Нужно "+WB_TH[i]+" ❄️ — у тебя "+my);if(now>WBE.end+7*864e5)fail("Ивент завершён");R=r;key="p"+k}
 const lock=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind("wb:"+me.id+":"+key,JSON.stringify({t:now})).run();
 if(lock.meta.changes!==1)fail("Награда уже получена");
 try{
  if(R.sp||R.cash||R.sneg)await doAction(env,me,"wb_grant",{sp:R.sp||0,cash:R.cash||0,sneg:R.sneg?1:0},{grant:true});
  if(R.item)await doAction(env,me,"prize_add",{item:R.item,pid:"wb:"+key+":"+me.id,src:"Зимняя Битва Эпох"},{grant:true});
 }catch(e){await env.DB.prepare("DELETE FROM kv WHERE k=?").bind("wb:"+me.id+":"+key).run();throw e}
 return {ok:1,r:{sp:R.sp||0,cash:R.cash||0,item:R.item?SHOP[R.item].n:"",sneg:!!R.sneg}};
}
const tkLive=(t,event)=>t>=event.start&&t<event.end,TKC={};
function tkProof(a,p,r,st,ctx,TK){
 if(!tkLive(ctx.now,TK)||ctx.test||!r||r.dup)return null;
 if(a==="duel"&&p.mode)return null;
 if(a==="conq_fight"&&(!(st.conq?.t>0)||st.conq.t>CONQ.torch))return null;
 if(a==="dga_apply"){if(!ctx.dga||ctx.dga.check||!(st.dgA?.n>0)||st.dgA.n>DGA.day)return null;a="dga_fight";}
 if(a==="open_multi")a="open";
 if(!TK.act[a]||a==="rk"||a==="ref"||a==="dga_fight"&&!ctx.dga)return null;
 if(a==="dg_play"&&!(r.hits>0))return null;
 if(a==="tower_fight"&&!(r.win&&r.tkFree))return null;
 let n=a==="camp_tap"||a==="dg_tap"?Math.max(0,Math.floor(+r.n||0)):a==="open"?(r.cards?r.cards.length:r.card?1:0):TK.act[a];
 return n>0?{a,n}:null;
}
const tkKey=(g,at,TK)=>TK.daily&&g!=="ref"?g+"@"+mskDay(at):g;
/* купоны из сырых очков за день: до t1 — ×1, t1..t2 — ×½, дальше — ×¼ */
const tkF=(x,g,TK)=>{const [a,b]=TK.tier[g]||[1e9,1e9],u=TK.unit[g]||1;return `((MIN(${x},${a})+MAX(0,MIN(${x},${b})-${a})*0.5+MAX(0,(${x})-${b})*0.25)/${u}.0)`};
function tkAwardSql(env,uid,a,n,ev,at=Date.now(),version=null,opponent=null,TK){
 const g0=TK.grp[a],cap=TK.cap[g0],unit=TK.unit[g0]||1,g=g0?tkKey(g0,at,TK):g0;
 if(!tkLive(at,TK)||!g||!(n>0)||!ev)return [];if(TK.mul)n*=TK.mul(g0,at);n=Math.floor(Math.min(n,cap));
 const token=crypto.randomUUID(),key="tkfreeze:"+TK.id,guard=version==null?"":" AND u.ver="+Math.floor(version);
 const allowed=Math.floor(TK.cooldown[g0]||0),pair=g0==="rk"&&opponent!=null?TK.sameOpponent:1000000;
 const from=`FROM tk_events e LEFT JOIN tk_k k ON k.cid=e.cid AND k.uid=e.uid AND k.k=e.g WHERE e.cid=? AND e.uid=? AND e.ev=? AND e.token=?`;
 return [env.DB.prepare(`INSERT OR IGNORE INTO tk_events(cid,uid,ev,g,n,t,token,opponent)
  SELECT ?,?,?,?,MIN(?,MAX(0,?-COALESCE((SELECT n FROM tk_k WHERE cid=? AND uid=? AND k=?),0))),?,?,?
  WHERE EXISTS(SELECT 1 FROM users u WHERE u.id=? AND u.banned=0${guard})
  AND NOT EXISTS(SELECT 1 FROM kv WHERE k=?)
  AND COALESCE((SELECT n FROM tk_k WHERE cid=? AND uid=? AND k=?),0)<?
  AND NOT EXISTS(SELECT 1 FROM tk_events WHERE cid=? AND uid=? AND g=? AND t>?)
  AND (SELECT COUNT(*) FROM tk_events WHERE cid=? AND uid=? AND g=? AND opponent=?)<?`)
  .bind(TK.id,uid,ev,g,n,cap,TK.id,uid,g,at,token,opponent,uid,key,TK.id,uid,g,cap,TK.id,uid,g,at-allowed,TK.id,uid,g,opponent,pair),
 env.DB.prepare(`INSERT INTO tk(cid,uid,n,lp,t)
  SELECT e.cid,e.uid,CAST(${tkF("COALESCE(k.n,0)+e.n",g0,TK)} AS INTEGER)-CAST(${tkF("COALESCE(k.n,0)",g0,TK)} AS INTEGER),0,e.t ${from}
  AND CAST(${tkF("COALESCE(k.n,0)+e.n",g0,TK)} AS INTEGER)>CAST(${tkF("COALESCE(k.n,0)",g0,TK)} AS INTEGER)
  ON CONFLICT(cid,uid) DO UPDATE SET n=n+excluded.n,t=excluded.t`)
  .bind(TK.id,uid,ev,token),
 env.DB.prepare(`INSERT INTO tk_k(cid,uid,k,n) SELECT cid,uid,g,n FROM tk_events WHERE cid=? AND uid=? AND ev=? AND token=?
  ON CONFLICT(cid,uid,k) DO UPDATE SET n=n+excluded.n`).bind(TK.id,uid,ev,token)];
}
async function tkAct(env,uid,a,n,ev,at=Date.now(),opponent=null,events=tkEvents(at)){const q=events.flatMap(event=>tkAwardSql(env,uid,a,n,ev,at,null,opponent,event));if(q.length){await env.DB.batch(q);for(const event of events)delete TKC[event.id];}}
async function tkRankAwards(env,m){
 if(!rj(m.st,{}).done)return;
 for(const TK of tkEvents(Date.now())){
 if(m.created<TK.start||m.created>=TK.end)continue;
 for(const uid of m.ghost?[m.a]:[m.a,m.b]){
  if(!await env.DB.prepare("SELECT 1 FROM tk_inputs WHERE cid=? AND match=? AND uid=?").bind(TK.id,m.id,uid).first())continue;
  await tkAct(env,uid,"rk",TK.act.rk,"rk:"+m.id,Date.now(),uid===m.a?m.b:m.a,[TK]);
 }}
}
async function tkFriend(env,uid,known=null){
 const now=Date.now();
 const campaign=refCampaignAt(now);
 if(campaign)try{await ref20Award(env,uid,known,campaign)}catch(e){console.error("ref20 award",e)}
 const events=tkEvents(now);if(!events.length)return;
 const u=await env.DB.prepare("SELECT id,ref,created,state,banned FROM users WHERE id=?").bind(uid).first();
 if(!u||u.banned||!u.ref||u.ref===uid||(rj(u.state,{}).nOp||0)<15)return;
 for(const TK of events){
 if(u.created<TK.start||u.created>=TK.end)continue;
 if(await env.DB.prepare("SELECT 1 FROM tk_events WHERE cid=? AND ev=?").bind(TK.id,"ref:"+uid).first())continue;
 const count=await env.DB.prepare("SELECT n FROM tk_k WHERE cid=? AND uid=? AND k='ref'").bind(TK.id,u.ref).first();if((count?.n||0)>=TK.cap.ref)continue;
 const proof=known||await communityMembership(env,uid);if(!proof.known||!proof.channel||!proof.chat)return;
 await tkAct(env,u.ref,"ref",TK.act.ref,"ref:"+uid,Date.now(),uid,[TK]);
 }}
const CLREQ=new WeakMap();
async function tkAfter(req,env,resp){const c=CLREQ.get(req);if(!c||resp.status!==200)return;const j=await resp.clone().json();if(!j?.ok)return;
 const u=await env.DB.prepare("SELECT clan FROM users WHERE id=?").bind(c.uid).first();if(u?.clan){await env.DB.prepare("INSERT INTO clan_wk(clan,wk,n) VALUES(?,?,?) ON CONFLICT(clan,wk) DO UPDATE SET n=n+excluded.n").bind(u.clan,mskWeek(Date.now()),c.n).run();
 const W=cwWin(Date.now());if(W.on)await env.DB.prepare("INSERT INTO clan_ww(clan,wk,n) VALUES(?,?,?) ON CONFLICT(clan,wk) DO UPDATE SET n=n+excluded.n").bind(u.clan,W.wk,c.n).run();}}
async function tkTop(env,TK){const now=Date.now(),cache=TKC[TK.id];if(cache&&now-cache.t<5000)return cache.v;const v=(await env.DB.prepare("SELECT t.uid,t.n,COALESCE(u.nick,u.name) AS name,json_extract(u.state,'$.ava') AS ava FROM tk t JOIN users u ON u.id=t.uid WHERE t.cid=? AND t.n>0 AND u.banned=0 ORDER BY t.n DESC,t.t ASC,t.uid ASC LIMIT 20").bind(TK.id).all()).results;TKC[TK.id]={t:now,v};return v;}
async function tkPing(env,me,p){
 const t=Date.now();
 if(p?.act)try{await tkAct(env,me.id,"min",1,"min:"+Math.floor(t/18e4),t)}catch(e){}
 if(t>=TK_OLD.end)return tkState(env,me,WBE);
 const state=await tkState(env,me,TK_OLD);
 if(t>=WBE.start)state.winter=await tkState(env,me,WBE);
 return state;
}
async function tkState(env,me,TK){
 const now=Date.now(),my=await env.DB.prepare("SELECT n,t FROM tk WHERE cid=? AND uid=?").bind(TK.id,me.id).first(),n=my?.n||0;
 const rank=n?1+((await env.DB.prepare("SELECT COUNT(*) AS c FROM tk t JOIN users u ON u.id=t.uid WHERE t.cid=? AND u.banned=0 AND (t.n>? OR (t.n=? AND (t.t<? OR (t.t=? AND t.uid<?))))").bind(TK.id,n,n,my.t,my.t,me.id).first())?.c||0):0;
 const cnt=(await env.DB.prepare("SELECT COUNT(*) AS c FROM tk t JOIN users u ON u.id=t.uid WHERE t.cid=? AND t.n>0 AND u.banned=0").bind(TK.id).first())?.c||0;
 const rows=(await env.DB.prepare("SELECT k,n FROM tk_k WHERE cid=? AND uid=?").bind(TK.id,me.id).all()).results,M=Object.fromEntries(rows.map(x=>[x.k,x.n]));
 return {id:TK.id,start:TK.start,end:TK.end,now,n,rank,cnt,got:0,top:(await tkTop(env,TK)).map(x=>({...x,name:x.name||"Игрок",me:x.uid===me.id?1:0})),prizes:TK.prizes.map(x=>x.n),act:TK.act,how:TK.how,
  wb:TK.wb?await wbState(env,me):null,
  fin:await kvGet(env,"tkfin:"+TK.id)||null,caps:Object.keys(TK.capN).map(k=>{const raw=M[tkKey(k,now,TK)]||0,[a,b]=TK.tier[k]||[1e9,1e9],u=TK.unit[k]||1,cap=TK.cap[k]<1e8?TK.cap[k]/u:0,F=x=>Math.min(x,a)+Math.max(0,Math.min(x,b)-a)*.5+Math.max(0,x-b)*.25;
   return {k,n:TK.capN[k],have:Math.floor(F(raw)/u),cap,rate:cap&&raw>=TK.cap[k]?0:raw<a?1:raw<b?.5:.25,next:a<1e8&&raw<a?Math.ceil((a-raw)/u):a<1e8&&raw<b?Math.ceil((b-raw)/u):0}})};}
const SEAL={
 id:"seal-20261204",start:Date.UTC(2026,11,4,5),final:Date.UTC(2026,11,4,17,30),end:Date.UTC(2026,11,4,21),
 url:"https://t.me/VoinyEpohBot?startapp=seal",
 need:{open:30,duel:5,kn:4,dg:3,rune:3,final:3,tap:700,last:1},
 prizes:[{stars:500,chest:"legend",label:"Легендарный сундук"},{stars:300,chest:"royal",label:"Королевский сундук"},{stars:200,chest:"warrior",label:"Сундук воина"}],
 riddles:[
  {at:Date.UTC(2026,11,4,7),img:"riddle-1",q:"У меня молот, но я не кузнец. В мифах я управляю громом, а в коллекции «Воинов Эпох» моё имя состоит из трёх букв. Кто я?",answers:["тор"]},
  {at:Date.UTC(2026,11,4,10),img:"riddle-2",q:"Меня одевают по частям. Шлем, сапоги и меч дают мне силу, но в коллекции карт меня искать бесполезно. Кто я?",answers:["рыцарь"]},
  {at:Date.UTC(2026,11,4,13),img:"riddle-3",q:"Мы бываем левыми и правыми. Поодиночке герой неполный. Если нас две, мы одного героя и одной серии, из нас можно собрать целую карту. Как нас зовут?",answers:["половинки","половины","половинки карт"]},
  {at:Date.UTC(2026,11,4,17,30),img:"final",q:"У дракона пять мест для снаряжения. Я не закрываю голову, грудь, крылья или лапы, но без меня полный комплект не собрать. Что я?",answers:["амулет"]}
 ]
};
const sealLive=t=>t>=SEAL.start&&t<SEAL.end;
const sealPrefix=uid=>SEAL.id+":"+uid+":";
const sealPhoto=id=>"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/event-assets/seal-2026-12-04-"+id+".jpg";
const sealGameButton={inline_keyboard:[[{text:"⚔️ Открыть конкурс",url:SEAL.url}]]};
const SEAL_STATS="SELECT "+Object.keys(SEAL.need).map(k=>"COALESCE(SUM(CASE WHEN json_extract(v,'$.k')='"+k+"' THEN json_extract(v,'$.n') ELSE 0 END),0) AS "+k).join(",")+" FROM kv WHERE k>=? AND k<?";
const sealRange=uid=>[sealPrefix(uid),sealPrefix(uid)+"~"];
function sealPlace(env,uid,now){
 const [lo,hi]=sealRange(uid);
 return env.DB.prepare(`INSERT OR IGNORE INTO tk_awards(cid,place,uid,n,stars,chest)
  WITH p AS (${SEAL_STATS}), rank AS (SELECT COUNT(*)+1 AS pos FROM tk_awards WHERE cid=?)
  SELECT ?,pos,?,?,CASE pos WHEN 1 THEN ? WHEN 2 THEN ? ELSE ? END,CASE pos WHEN 1 THEN ? WHEN 2 THEN ? ELSE ? END
  FROM p,rank WHERE pos<=3 AND ${Object.entries(SEAL.need).map(([k,n])=>k+">="+n).join(" AND ")}
  AND EXISTS(SELECT 1 FROM users WHERE id=? AND banned=0)`)
  .bind(lo,hi,SEAL.id,SEAL.id,uid,now,...SEAL.prizes.map(x=>x.stars),...SEAL.prizes.map(x=>x.chest),uid);
}
function sealMarks(env,uid,now,kind,data={},ver=null){
 if(!sealLive(now)||isAdmin(env,uid))return [];
 const prefix=sealPrefix(uid),[lo,hi]=sealRange(uid);
 const guard=ver===null?"1=1":"EXISTS(SELECT 1 FROM users WHERE id=? AND ver=?)";
 const proof=ver===null?[]:[uid,ver];
 const result=[];
 if(kind==="open"||kind==="tap"){
  if(!(data.n>0)||(kind==="tap"&&now<SEAL.final))return [];
  result.push(env.DB.prepare(`INSERT INTO kv(k,v) SELECT ?,? WHERE ${guard}
   ON CONFLICT(k) DO UPDATE SET v=json_set(kv.v,'$.n',MIN(?,json_extract(kv.v,'$.n')+json_extract(excluded.v,'$.n')))`)
   .bind(prefix+kind,JSON.stringify({k:kind,n:Math.min(data.n,SEAL.need[kind])}),...proof,SEAL.need[kind]));
 }else{
  const {opp,card,stat,region,wild}=data;
  const mapWin=kind==="dg"&&Number.isInteger(region)&&region>=0;
  const wildWin=kind==="dg"&&Number.isSafeInteger(wild)&&wild>0;
  if(!mapWin&&!wildWin&&(!(opp>0)||opp===uid))return [];
  result.push(env.DB.prepare(`INSERT OR IGNORE INTO kv(k,v) SELECT ?,? WHERE ${guard}`)
   .bind(prefix+kind+":"+(mapWin?"map:"+region:wildWin?"wild:"+wild:opp),JSON.stringify({k:kind,n:1}),...proof));
  if(kind==="duel"&&now>=SEAL.final&&card>0&&Number.isInteger(stat)&&stat>=0&&stat<5)
   result.push(env.DB.prepare(`INSERT OR IGNORE INTO kv(k,v) SELECT ?,? WHERE ${guard}
    AND NOT EXISTS(SELECT 1 FROM kv WHERE k>=? AND k<? AND (json_extract(v,'$.card')=? OR json_extract(v,'$.stat')=?))`)
    .bind(prefix+"final:"+opp,JSON.stringify({k:"final",n:1,card,stat}),...proof,prefix+"final:",prefix+"final:~",card,stat));
 }
 result.push(sealPlace(env,uid,now));
 return result;
}
async function sealState(env,uid){
 const now=Date.now();
 if(sealLive(now)&&!isAdmin(env,uid)){
  const from=SEAL.start-8*3600e3;
  const history=[
   ["kn","SELECT DISTINCT b FROM kn_duels WHERE a=? AND day=? AND b>0 AND b<>a AND win=1 AND t>=? AND t<? LIMIT 4",[uid,mskDay(SEAL.start),from,now+1]],
   ["dg","SELECT DISTINCT b FROM dg_fights WHERE a=? AND b>0 AND b<>a AND win=1 AND t>=? AND t<? LIMIT 3",[uid,from,now+1]]
  ];
  await env.DB.batch(history.map(([kind,sql,args])=>env.DB.prepare(
   "INSERT OR IGNORE INTO kv(k,v) SELECT ?||b,? FROM ("+sql+")"
  ).bind(sealPrefix(uid)+kind+":",JSON.stringify({k:kind,n:1}),...args)));
 }
 const p=await env.DB.prepare(SEAL_STATS).bind(...sealRange(uid)).first();
 const top=(await env.DB.prepare("SELECT a.place,a.uid,COALESCE(u.nick,u.name,'Игрок') AS name,a.stars_paid AND a.chest_paid AS paid FROM tk_awards a JOIN users u ON u.id=a.uid WHERE a.cid=? ORDER BY a.place").bind(SEAL.id).all()).results;
 const known=(await env.DB.prepare("SELECT k FROM kv WHERE k>=? AND k<?").bind(sealPrefix(uid)+"answer:",sealPrefix(uid)+"answer:~").all()).results;
 return {now,start:SEAL.start,end:SEAL.end,final:now>=SEAL.final,ended:now>=SEAL.end||top.length>=3,p,need:SEAL.need,prizes:SEAL.prizes,
  fields:SEAL.riddles.map((r,i)=>({open:now>=r.at,done:known.some(x=>x.k===sealPrefix(uid)+"answer:"+i)})),
  top:top.map(x=>({place:x.place,name:x.name,me:x.uid===uid,paid:x.paid}))};
}
const sealNormalize=s=>String(s||"").trim().toLowerCase().replaceAll("ё","е").replace(/[.!?]+$/,"").replace(/s+/g," ");
async function sealAnswer(env,uid,p){
 const now=Date.now(),i=p.i;
 if(!sealLive(now)||isAdmin(env,uid))fail("Конкурс недоступен");
 if(!Number.isInteger(i)||!SEAL.riddles[i]||now<SEAL.riddles[i].at)fail("Эта загадка ещё закрыта");
 if((await env.DB.prepare("SELECT COUNT(*) AS n FROM tk_awards WHERE cid=?").bind(SEAL.id).first()).n>=3)fail("Все призовые места заняты");
 const r=SEAL.riddles[i],prefix=sealPrefix(uid),gate=await env.DB.prepare(`INSERT INTO kv(k,v) VALUES(?,?)
  ON CONFLICT(k) DO UPDATE SET v=excluded.v WHERE CAST(kv.v AS INTEGER)<=?`)
  .bind(prefix+"try:"+i,now,now-30000).run();
 if(!gate.meta.changes)fail("Следующая попытка через 30 секунд после предыдущей");
 if(!r.answers.includes(sealNormalize(String(p.answer||"").slice(0,80))))fail("Неверный ответ");
 await env.DB.batch([
  env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(prefix+"answer:"+i,JSON.stringify({k:i===3?"last":"rune",n:1})),
  sealPlace(env,uid,now)
 ]);
 return sealState(env,uid);
}
const SEAL_LAUNCH="⚔️ ГОНКА ЗА ПЕЧАТЬЮ ТРЁХ!\n\nПервые трое, кто выполнит все задания, заберут призы:\n🥇 500 ⭐ + Легендарный сундук\n🥈 300 ⭐ + Королевский сундук\n🥉 200 ⭐ + Сундук воина\n\nОткрой 30 карт, выиграй 5 карточных дуэлей, 4 поединка рыцаря и 3 боя драконов против разных игроков. Разгадай три загадки из канала, а когда откроется замок — выполни финальное задание.\n\nОчки считаются с 08:00 по Минску. Конкурс до полуночи или пока не заняты все места.";
let sealPayBusy=false,sealPayClosed=false,sealPostBusy=false,sealPostClosed=false;
async function sealPay(env){
 if(sealPayBusy||sealPayClosed||Date.now()<SEAL.start)return;sealPayBusy=true;
 try{
  const rows=(await env.DB.prepare("SELECT a.*,COALESCE(u.nick,u.name,'Игрок') AS name FROM tk_awards a JOIN users u ON u.id=a.uid WHERE a.cid=? ORDER BY a.place").bind(SEAL.id).all()).results;
  if(!rows.length){if(Date.now()>=SEAL.end)sealPayClosed=true;return}
  let notified=true;
  if(rows.some(x=>!x.stars_paid))await env.DB.batch([
   env.DB.prepare("UPDATE users SET star_bal=star_bal+(SELECT stars FROM tk_awards WHERE cid=? AND uid=users.id AND stars_paid=0) WHERE id IN(SELECT uid FROM tk_awards WHERE cid=? AND stars_paid=0)").bind(SEAL.id,SEAL.id),
   env.DB.prepare("INSERT INTO star_grants(uid,amt,note,t,by) SELECT uid,stars,?,?,0 FROM tk_awards WHERE cid=? AND stars_paid=0").bind("Печать Трёх",Date.now(),SEAL.id),
   env.DB.prepare("UPDATE tk_awards SET stars_paid=1 WHERE cid=?").bind(SEAL.id)
  ]);
  for(const x of rows){
   const P=SEAL.prizes[x.place-1];
   if(!x.chest_paid){
    await doAction(env,{id:x.uid,name:x.name},"prize_add",{item:x.chest,pid:SEAL.id+":"+x.place,src:"Печать Трёх · "+x.place+" место"},{grant:true});
    await env.DB.prepare("UPDATE tk_awards SET chest_paid=1 WHERE cid=? AND place=?").bind(SEAL.id,x.place).run();
   }
   if(env.BOT_TOKEN&&env.DEV!=="1"&&!await kvGet(env,SEAL.id+":notified:"+x.uid)){
    const sent=await recruitSend(env,SEAL.id+":winner:"+x.place,x.uid,"🏆 Ты занял "+x.place+" место в «Печати Трёх»!\n\n"+P.stars+" ⭐ уже на игровом балансе. "+P.label+" ждёт в призах.",sealPhoto("results"),sealGameButton);
    if(sent)await kvSet(env,SEAL.id+":notified:"+x.uid,1);else notified=false;
   }
  }
  if(notified&&Date.now()>=SEAL.end)sealPayClosed=true;
 }finally{sealPayBusy=false}
}
async function sealPosts(env){
 const now=Date.now();
 if(sealPostBusy||sealPostClosed||!env.BOT_TOKEN||env.DEV==="1"||now<SEAL.start||now>=SEAL.end+864e5)return;
 sealPostBusy=true;
 try{
  const chan=env.CHANNEL||CHANNEL;
  const top=(await env.DB.prepare("SELECT a.place,a.chest_paid,a.stars_paid,COALESCE(u.nick,u.name,'Игрок') AS name FROM tk_awards a JOIN users u ON u.id=a.uid WHERE a.cid=? ORDER BY a.place").bind(SEAL.id).all()).results;
  if(now>=SEAL.end||top.length===3){
   if(top.every(x=>x.chest_paid&&x.stars_paid)){
    const result=top.map(x=>x.place+". "+x.name+" — "+SEAL.prizes[x.place-1].stars+" ⭐ + "+SEAL.prizes[x.place-1].label).join("\n");
    sealPostClosed=await recruitSend(env,SEAL.id+":results",chan,"🏆 ПЕЧАТЬ ТРЁХ — ИТОГИ\n\n"+(result||"Никто не успел собрать печать целиком.")+(top.length?"\n\nЗвёзды начислены, сундуки в разделе призов.":""),sealPhoto("results"),sealGameButton);
   }
   return;
  }
  if(!await recruitSend(env,SEAL.id+":launch",chan,SEAL_LAUNCH,sealPhoto("launch"),sealGameButton))return;
  for(const [i,r] of SEAL.riddles.entries())if(now>=r.at){
   const text=i===3?"🔓 ПОСЛЕДНЯЯ ПЕЧАТЬ ОТКРЫТА!\n\n"+r.q+"\n\nВведи ответ, сделай 700 тапов в лагере и выиграй 3 дуэли разными картами, характеристиками и против разных соперников.":"🧩 ПЕЧАТЬ ТРЁХ · ЗАГАДКА "+(i+1)+"\n\n"+r.q+"\n\nВведи ответ в поле № "+(i+1)+" в конкурсе.";
   await recruitSend(env,SEAL.id+":"+r.img,chan,text,sealPhoto(r.img),sealGameButton);
  }
 }finally{sealPostBusy=false}
}

const ICE_HUNT={
 id:"ice-hunt-20261205",day:"2026-12-05",from:Date.UTC(2026,11,4,21),final:Date.UTC(2026,11,5,17,30),end:Date.UTC(2026,11,5,19),
 url:"https://t.me/VoinyEpohBot?startapp=icehunt",
 need:{open:35,duel:6,kn:6,dg:3,tap:800,tower:4,rune:2,profile:1},
 prizes:[{stars:300,chest:"legend",label:"Легендарный сундук"},{stars:200,chest:"royal",label:"Королевский сундук"},{stars:100,chest:"warrior",label:"Сундук воина"}],
 riddles:[
  {at:Date.UTC(2026,11,5,12),image:"guard",text:"🛡 Допрос караульного\n\nСтражник винит дракона. Дракон требует адвоката и две курицы. У нас пока одна зацепка.\n\nЗагадка № 1. Чем больше из неё берёшь, тем больше она становится. Что это?\n\nОтвет введи в конкурсе. А в комментариях напиши, кого допросить следующим.",answers:["яма","ямка"]},
  {at:Date.UTC(2026,11,5,15,30),image:"tracks",text:"👣 Следы Ледяного Вора\n\nСтража нашла следы на снегу. По ним ясно одно: вор бежал быстро, а сундук тащился медленно.\n\nЗагадка № 2. Идёт с тобой на свету, а в темноте исчезает. Что это?\n\nВведи ответ в конкурсе. Финал в 20:30 по Минску.",answers:["тень"]}
 ]
};
const huntLive=now=>now>=ICE_HUNT.from&&now<ICE_HUNT.end;
const huntKey=(uid,key)=>ICE_HUNT.id+":"+uid+":"+key;
const huntPhoto=id=>"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/event-assets/ice-hunt-"+id+".jpg";
const huntButton={inline_keyboard:[[{text:"❄️ Открыть охоту",url:ICE_HUNT.url}]]};
function huntMark(env,uid,now,key,ver){
 if(!huntLive(now))return [];
 return [env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) SELECT ?,1 WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND ver=?)").bind(huntKey(uid,key),uid,ver)];
}
async function huntState(env,uid,now=Date.now()){
 const prefix=huntKey(uid,"");
 const [marks,raw,kn,dg,top]=await Promise.all([
  env.DB.prepare("SELECT substr(k,?) AS k FROM kv WHERE k>=? AND k<?").bind(prefix.length+1,prefix,prefix+"~").all(),
  env.DB.prepare("SELECT k,n FROM tk_k WHERE cid=? AND uid=? AND k IN(?,?)").bind(WBE.id,uid,"spin@"+ICE_HUNT.day,"camp@"+ICE_HUNT.day).all(),
  env.DB.prepare("SELECT COUNT(DISTINCT b) AS n, COUNT(DISTINCT CASE WHEN win=1 THEN b END) AS wins FROM kn_duels WHERE a=? AND day=? AND t>=? AND t<? AND b>0 AND b<>a").bind(uid,ICE_HUNT.day,ICE_HUNT.from,ICE_HUNT.end).first(),
  env.DB.prepare("SELECT COUNT(DISTINCT b) AS n FROM dg_fights WHERE a=? AND t>=? AND t<? AND win=1 AND b>0 AND b<>a").bind(uid,ICE_HUNT.from,ICE_HUNT.end).first(),
  env.DB.prepare("SELECT a.place,COALESCE(u.nick,u.name,'Игрок') AS name FROM tk_awards a JOIN users u ON u.id=a.uid WHERE a.cid=? ORDER BY a.place").bind(ICE_HUNT.id).all()
 ]);
 const keys=marks.results.map(x=>x.k), count=p=>keys.filter(k=>k.startsWith(p)).length;
 const daily=Object.fromEntries(raw.results.map(x=>[x.k.split("@")[0],x.n]));
 const progress={open:daily.spin||0,duel:count("duel:"),kn:kn.n,dg:dg.n+count("dragon:"),tap:daily.camp||0,tower:keys.includes("tower")?4:0,rune:count("rune:"),profile:keys.includes("profile")?1:0};
 const done=Object.keys(ICE_HUNT.need).filter(k=>progress[k]>=ICE_HUNT.need[k]&&(k!=="kn"||kn.wins>=3));
 const extra=done.some(k=>["tap","tower","rune","profile"].includes(k));
 return {progress,need:ICE_HUNT.need,done,extra,ready:done.length>=4&&extra,knWins:kn.wins,
  bonus:keys.includes("bonus"),entered:keys.includes("entry"),final:now>=ICE_HUNT.final,live:huntLive(now),
  riddles:ICE_HUNT.riddles.map((r,i)=>({open:now>=r.at,done:keys.includes("rune:"+i)})),prizes:ICE_HUNT.prizes,top:top.results};
}
async function huntAction(env,me,a,p){
 const now=Date.now(),uid=me.id;
 if(a==="hunt_get")return huntState(env,uid,now);
 if(!huntLive(now))fail("Охота закрыта");
 const mark=key=>env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,1)").bind(huntKey(uid,key)).run();
 if(a==="hunt_profile"){
  const lease=await env.DB.prepare("INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v WHERE CAST(kv.v AS INTEGER)<?")
   .bind(huntKey(uid,"profile-at"),now,now-10000).run();
  if(!lease.meta.changes)fail("Повтори проверку через 10 секунд");
  const result=await tgApi(env,"getChat",{chat_id:uid});
  if(!result.ok||result.result?.type!=="private"||result.result.id!==uid)fail("Telegram не показал профиль. Открой чат с ботом, нажми «Старт» и повтори.");
  const chat=result.result;
  if(![chat.bio,chat.first_name,chat.last_name].some(s=>/(^|[^\w@])@VoinyEpohBot(?!\w)/i.test(s||"")))fail("Добавь @VoinyEpohBot в описание или отображаемое имя Telegram и проверь ещё раз.");
  if(!huntLive(Date.now()))fail("Охота закрыта");
  await mark("profile");
 }else if(a==="hunt_rune"){
  const i=p.i,r=ICE_HUNT.riddles[i];
  if(!Number.isInteger(i)||!r||now<r.at)fail("Загадка пока закрыта");
  const answer=String(p.answer||"").trim().toLowerCase().replace(/ё/g,"е").replace(/[.!?]+$/,"");
  if(!r.answers.includes(answer))fail("Ответ не подошёл");
  await mark("rune:"+i);
 }else{
  const R=await huntState(env,uid,now);
  if(!R.ready)fail("Собери 4 улики, включая хотя бы одну из лагеря, Башни, загадок или профиля");
  if(a==="hunt_claim"){
   await doAction(env,me,"hunt_bonus",{},{grant:true});
   await mark("bonus");
  }else if(a==="hunt_enter"){
   if(now<ICE_HUNT.final||!huntLive(Date.now()))fail("Финал открыт с 20:30 до 22:00");
   if(!Number.isInteger(p.choice)||p.choice<0||p.choice>2)fail("Выбери тайник");
   const insert=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(huntKey(uid,"entry"),p.choice).run();
   if(!insert.meta.changes)fail("Ответ уже принят");
  }
 }
 return huntState(env,uid);
}
let huntBusy=false,huntFinished=false;
async function huntTick(env){
 const now=Date.now();
 if(huntBusy||huntFinished||now<ICE_HUNT.from||now>=ICE_HUNT.end+864e5)return;
 huntBusy=true;
 try{
  const live=huntLive(now),canPost=env.BOT_TOKEN&&env.DEV!=="1",chan=env.CHANNEL||CHANNEL;
  const send=(id,caption,image)=>recruitSend(env,ICE_HUNT.id+":"+id,chan,caption,huntPhoto(image),huntButton);
  if(live){
   if(!canPost)return;
   if(!await send("launch","❄️ ОХОТА НА ЛЕДЯНОГО ВОРА\n\nИз замка пропал сундук. Стража ничего не видела. Один стражник при этом сидит на крышке от сундука.\n\nСобери 4 из 8 улик и забери 10 прокруток и 10 000 монет. В 20:30 открываем финал, ответы до 22:00 по Минску. Среди участников с верным ответом разыграем 300, 200 и 100 ⭐ на игровой баланс и сундуки.\n\nУже играл утром? Подтверждённая активность за сегодня засчитывается по правилам в игре.","launch"))return;
   for(const [i,r] of ICE_HUNT.riddles.entries())if(now>=r.at)await send("rune-"+i,r.text,r.image);
   if(now>=ICE_HUNT.final)await send("final","🔓 ТРИ ТАЙНИКА. ОДНА ПОПЫТКА.\n\nВор оставил записку: «Я спрятал сундук там, где у воды есть берег, но сегодня нет волн. Даже стражник прошёл бы прямо над ним и не заметил».\n\nА — печь в кузнице\nБ — подо льдом пруда\nВ — чердак сторожевой башни\n\nВыбери тайник в игре до 22:00 по Минску. Для участия нужны 4 улики. Ответы в комментариях придержите до конца охоты 🤫","final");
   return;
  }
  const lock=ICE_HUNT.id+":draw";
  await env.DB.batch([
   env.DB.prepare(`WITH picked AS (
    SELECT u.id,ROW_NUMBER() OVER(ORDER BY random()) AS place
    FROM kv JOIN users u ON u.id=CAST(substr(kv.k,?) AS INTEGER) WHERE kv.k LIKE ? AND CAST(kv.v AS INTEGER)=1 AND u.banned=0
    AND kv.k>=? AND kv.k<? AND NOT EXISTS(SELECT 1 FROM kv WHERE k=?) ORDER BY place LIMIT 3
   ) INSERT OR IGNORE INTO tk_awards(cid,place,uid,n,stars,chest)
    SELECT ?,place,id,1,CASE place WHEN 1 THEN 300 WHEN 2 THEN 200 ELSE 100 END,
    CASE place WHEN 1 THEN 'legend' WHEN 2 THEN 'royal' ELSE 'warrior' END FROM picked`).bind(ICE_HUNT.id.length+2,ICE_HUNT.id+":%:entry",ICE_HUNT.id+":",ICE_HUNT.id+":~",lock,ICE_HUNT.id),
   env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,1)").bind(lock),
   env.DB.prepare("UPDATE users SET star_bal=star_bal+(SELECT stars FROM tk_awards WHERE cid=? AND uid=users.id AND stars_paid=0) WHERE id IN(SELECT uid FROM tk_awards WHERE cid=? AND stars_paid=0)").bind(ICE_HUNT.id,ICE_HUNT.id),
   env.DB.prepare("INSERT INTO star_grants(uid,amt,note,t,by) SELECT uid,stars,?,?,0 FROM tk_awards WHERE cid=? AND stars_paid=0").bind("Охота на Ледяного Вора",now,ICE_HUNT.id),
   env.DB.prepare("UPDATE tk_awards SET stars_paid=1 WHERE cid=? AND stars_paid=0").bind(ICE_HUNT.id)
  ]);
  const winners=(await env.DB.prepare("SELECT a.*,COALESCE(u.nick,u.name,'Игрок') AS name FROM tk_awards a JOIN users u ON u.id=a.uid WHERE a.cid=? ORDER BY a.place").bind(ICE_HUNT.id).all()).results;
  let notified=true;
  for(const w of winners){
   if(!w.chest_paid){
    await doAction(env,{id:w.uid,name:w.name},"prize_add",{item:w.chest,pid:ICE_HUNT.id+":"+w.place,src:"Охота на Ледяного Вора"},{grant:true});
    await env.DB.prepare("UPDATE tk_awards SET chest_paid=1 WHERE cid=? AND place=?").bind(ICE_HUNT.id,w.place).run();
   }
   if(canPost&&!await recruitSend(env,ICE_HUNT.id+":winner:"+w.place,w.uid,"🏆 Ты на "+w.place+" месте в «Охоте на Ледяного Вора»! "+w.stars+" ⭐ на балансе, сундук в призах.",false,huntButton))notified=false;
  }
  const result=winners.map(w=>w.place+". "+w.name+" — "+w.stars+" ⭐ + "+ICE_HUNT.prizes[w.place-1].label).join("\n");
  huntFinished=(!canPost||await send("results","🏆 Ледяной Вор пойман\n\nТайник был подо льдом пруда.\n\n"+(result||"Подходящих ответов для розыгрыша не оказалось."),"results"))&&notified;
 }finally{huntBusy=false}
}

const tkFinBusy=new Set();
async function tkFinish(env,TK){if(Date.now()<TK.end||tkFinBusy.has(TK.id))return;tkFinBusy.add(TK.id);
 try{
  const key="tkfin:"+TK.id;if(await kvGet(env,key))return;
  let frozen=await kvGet(env,"tkfreeze:"+TK.id);
  if(!frozen){const top=(await env.DB.prepare("SELECT t.uid,t.n,COALESCE(u.nick,u.name,'Игрок') AS name FROM tk t JOIN users u ON u.id=t.uid WHERE t.cid=? AND t.n>0 AND u.banned=0 ORDER BY t.n DESC,t.t ASC,t.uid ASC LIMIT 3").bind(TK.id).all()).results;
   await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind("tkfreeze:"+TK.id,JSON.stringify({top,t:Date.now()})).run();frozen=await kvGet(env,"tkfreeze:"+TK.id);}
  const top=frozen.top;
  for(let i=0;i<top.length;i++){const x=top[i],P=TK.prizes[i];await env.DB.prepare("INSERT OR IGNORE INTO tk_awards(cid,place,uid,n,stars,chest) VALUES(?,?,?,?,?,?)").bind(TK.id,i+1,x.uid,x.n,P.stars,P.chest).run();}
  // Stars, their audit entry and the receipt commit in the same transaction.
  await env.DB.batch([
   env.DB.prepare("UPDATE users SET star_bal=star_bal+(SELECT SUM(a.stars) FROM tk_awards a WHERE a.cid=? AND a.uid=users.id AND a.stars_paid=0) WHERE id IN(SELECT uid FROM tk_awards WHERE cid=? AND stars_paid=0)").bind(TK.id,TK.id),
   env.DB.prepare("INSERT INTO star_grants(uid,amt,note,t,by) SELECT uid,stars,?, ?,0 FROM tk_awards WHERE cid=? AND stars_paid=0").bind((TK.wb?"Зимняя Битва Эпох ":"Билетная гонка ")+TK.id,Date.now(),TK.id),
   env.DB.prepare("UPDATE tk_awards SET stars_paid=1 WHERE cid=? AND stars_paid=0").bind(TK.id)]);
  for(const x of (await env.DB.prepare("SELECT * FROM tk_awards WHERE cid=? AND chest_paid=0 ORDER BY place").bind(TK.id).all()).results){
   await doAction(env,{id:x.uid,name:top.find(w=>w.uid===x.uid)?.name||"Игрок"},"prize_add",{item:x.chest,pid:"tk:"+TK.id+":"+x.place,src:"Билетная гонка · "+x.place+" место"},{grant:true});
   await env.DB.prepare("UPDATE tk_awards SET chest_paid=1 WHERE cid=? AND place=?").bind(TK.id,x.place).run();
  }
  const pending=(await env.DB.prepare("SELECT COUNT(*) AS n FROM tk_awards WHERE cid=? AND (stars_paid=0 OR chest_paid=0)").bind(TK.id).first())?.n||0;
  if(pending)return;
  await kvSet(env,key,{w:top.map((x,i)=>({name:x.name,n:x.n,prize:TK.prizes[i].n})),t:Date.now()});
  try{const M=["🥇","🥈","🥉"];await blastRun(env,TK.wb?{id:TK.id+"_results",at:TK.end,photo:"event-assets/wb-results.jpg",btn:"❄️ Смотреть итоги",link:"?tk=1",
   chan:"🏁 ЗИМНЯЯ БИТВА ЭПОХ ЗАВЕРШЕНА!\n\n"+top.map((x,i)=>M[i]+" "+x.name+" — "+x.n+" ❄️ → "+TK.prizes[i].n).join("\n")+"\n\nЗвёзды уже на игровом балансе победителей, сундуки — в призах. С Новым годом, воины! 🎄"}:{id:TK.id+"_results",at:TK.end,photo:"event-assets/tk-2026-11-29-results.jpg",btn:"🎟 Смотреть итоги",link:"?tk=1",
   chan:"🏁 ГОНКА КУПОНОВ ЗАВЕРШЕНА!\n\n"+top.map((x,i)=>M[i]+" "+x.name+" — "+x.n+" 🎟 → "+TK.prizes[i].n).join("\n")+"\n\nЗвёзды уже на игровом балансе победителей, сундуки — в призах. Спасибо всем, кто играл два дня! ⚔️"})}catch(e){console.error("tk results post",e)}
 }finally{tkFinBusy.delete(TK.id);}}

/* 🎰 БЕСПРОИГРЫШНАЯ ЛОТЕРЕЯ (каждый день 08:00–22:00 по Минску): билет 29 ⭐, до 15 на игрока в день.
   Банк = все звёзды за билеты дня — целиком одному случайному билету (шанс = доля твоих билетов). Всем остальным — сундуки на сумму их билетов */
const FAN_SIZES=["XS","S","M","L","XL","XXL","3XL"];
const LOT={price:29,max:15,h0:5,h1:19,chest:[["royal",300],["general",149],["warrior",75],["small",50]],first:Date.UTC(2026,10,15,5,0)};
function lotDay(t){const d=new Date(t+3*36e5),y=d.getUTCFullYear(),m=d.getUTCMonth(),dd=d.getUTCDate();return {key:y+"-"+String(m+1).padStart(2,"0")+"-"+String(dd).padStart(2,"0"),start:Date.UTC(y,m,dd,LOT.h0,0),end:Date.UTC(y,m,dd,LOT.h1,0)}}
const lotOn=t=>{const D=lotDay(t);return t>=LOT.first&&t>=D.start&&t<D.end};
async function lotRows(env,D){return (await env.DB.prepare("SELECT p.uid,SUM(COALESCE(json_extract(p.p,'$.n'),1)) AS n,MIN(p.paid) AS t,COALESCE(u.nick,u.name) AS name FROM payments p LEFT JOIN users u ON u.id=p.uid WHERE p.item='lott' AND p.status IN ('paid','done') AND p.created>=? AND p.created<? GROUP BY p.uid").bind(D.start-3*36e5,D.end).all()).results}
async function lotMine(env,uid,D,except){return ((await env.DB.prepare("SELECT SUM(COALESCE(json_extract(p,'$.n'),1)) AS n FROM payments WHERE uid=? AND item='lott' AND status IN ('paid','done') AND created>=? AND created<? AND id<>?").bind(uid,D.start-3*36e5,D.end,except||0).first())||{}).n||0}
function lotChests(stars){const out=[];let left=stars;for(const [k,v] of LOT.chest)while(left>=v){out.push(k);left-=v}return {out,sp:Math.round(left/25*10)}}   // остаток — прокрутками (25 ⭐ = 10 прокруток)
async function lotGet(env,me){const now=Date.now(),D=lotDay(now),R=await lotRows(env,D),tot=R.reduce((a,r)=>a+r.n,0),my=(R.find(r=>r.uid===me.id)||{}).n||0;
  const yd=lotDay(now-864e5),fin=await kvGet(env,"lotfin:"+(now>=D.end?D.key:yd.key));
  return {on:lotOn(now)?1:0,start:D.start,end:D.end,now,price:LOT.price,max:LOT.max,tot,bank:tot*LOT.price,players:R.length,my,left:Math.max(0,LOT.max-my),fin:fin||null}}
let lotBusy=false;
async function lotTick(env){if(lotBusy)return;const now=Date.now();let D=lotDay(now);if(now<D.end+3*6e4)D=lotDay(now-864e5);if(now<D.end+3*6e4)return;   // 3 минуты на оплаты, начатые до 22:00
if(now>D.end+864e5||D.end<LOT.first)return;
  const k="lotfin:"+D.key;if(await kvGet(env,k))return;lotBusy=true;
  try{const R=await lotRows(env,D);const tot=R.reduce((a,r)=>a+r.n,0);if(!tot){await kvSet(env,k,{none:1,t:now});return}
    let x=Math.floor(Math.random()*tot),win=R[0];for(const r of R){if(x<r.n){win=r;break}x-=r.n}
    const bank=tot*LOT.price;await kvSet(env,k,{day:D.key,uid:win.uid,name:win.name||"Игрок",n:win.n,tot,bank,players:R.length,t:now});
    await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(bank,win.uid).run();
    try{await notify(env,win.uid,"🎰 ТЫ ВЫИГРАЛ ЛОТЕРЕЮ!\n\nБанк дня — "+bank+" ⭐ — уже на твоём игровом балансе. Всего было "+tot+" билетов, у тебя "+win.n+". Поздравляем! 🎉","🎁 Открыть",PAGE)}catch(e){}
    try{await hypeAdd(env,win.uid,"🎰 выиграл лотерею дня: "+bank+" ⭐",1)}catch(e){}
    await trophyAdd(env,win.uid,"lot:"+D.key,"🎰","Выиграл лотерею дня: "+bank+" ⭐");
    for(const r of R){if(r.uid===win.uid)continue;const C=lotChests(r.n*LOT.price),u={id:r.uid,name:r.name||"Игрок"};
      for(let i=0;i<C.out.length;i++)try{await doAction(env,u,"grant",{item:C.out[i],pid:"lot"+D.key+"_"+i},{grant:true})}catch(e){console.error("lot chest",e)}
      if(C.sp)try{await doAction(env,u,"tour_prize",{sp:C.sp,cash:0},{tour:1})}catch(e){}
      try{await notify(env,r.uid,"🎰 Лотерея дня разыграна: банк "+bank+" ⭐ забрал "+(win.name||"Игрок")+".\n\nА твой утешительный приз — сундуки на "+(r.n*LOT.price)+" ⭐ — уже в игре 🎁 Лотерея беспроигрышная: завтра с 08:00 снова!","🎁 Открыть",PAGE)}catch(e){}}
    try{await tgApi(env,"sendMessage",{chat_id:CHANNEL,text:"🎰 ЛОТЕРЕЯ ДНЯ РАЗЫГРАНА!\n\n🏆 Банк "+bank+" ⭐ забирает "+(win.name||"Игрок")+" (билетов: "+win.n+" из "+tot+")\n🎁 Все остальные участники получили сундуки на сумму своих билетов — лотерея беспроигрышная!\n\nЗавтра с 08:00 — новый банк 👉 @VoinyEpohBot",reply_markup:{inline_keyboard:[[{text:"🎰 Играть",url:"https://t.me/VoinyEpohBot"}]]}})}catch(e){console.error("lot chan",e)}
    for(const a of ADMINS)try{await notify(env,a,"🎰 Лотерея "+D.key+": билетов "+tot+" от "+R.length+" игроков, банк "+bank+" ⭐ → "+(win.name||"?")+" (id "+win.uid+"). Утешительные сундуки выданы.","⚔️ Открыть")}catch(e){}}
  finally{lotBusy=false}}
async function alMate(env,uid){const r=await env.DB.prepare("SELECT mate FROM ally WHERE uid=?").bind(uid).first();return r?r.mate:0}
async function alBest(env,uid){const R=(await env.DB.prepare("SELECT * FROM cards WHERE owner=? AND COALESCE(away,0)=0 ORDER BY v DESC LIMIT 60").bind(uid).all()).results;let best=null,bp=0;
  const GS=await gsockOf(env,uid);for(const row of R){const c=rowToCard(row);if(GS[c.id]&&GS[c.id].length)c.gm=GS[c.id];if(FIN[c.f]&&FIN[c.f].excl)continue;if(c.part)continue;let s=0;for(let i=0;i<5;i++)s+=eff(c,i)||0;if(s>bp){bp=s;best=c}}return {c:best?pub(best):null,pw:bp}}
async function alPair(env,a,b,now){await env.DB.prepare("DELETE FROM ally_q WHERE uid IN (?,?)").bind(a,b).run();await env.DB.prepare("INSERT OR REPLACE INTO ally(uid,mate,t) VALUES(?,?,?),(?,?,?)").bind(a,b,now,b,a,now).run()}
async function alApi(env,me,a,p){const now=Date.now();
  if(a==="al_get"){const m=await alMate(env,me.id);const q=m?null:await env.DB.prepare("SELECT t FROM ally_q WHERE uid=?").bind(me.id).first();const my=await alBest(env,me.id);
    let mate=null;if(m){const u=await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name FROM users WHERE id=?").bind(m).first();const b=await alBest(env,m);mate={id:m,name:(u&&u.name)||"Игрок",pw:b.pw,c:b.c}}
    return {mate,wait:q?q.t:0,my:{pw:my.pw,c:my.c}}}
  if(a==="al_find"){if(await alMate(env,me.id))fail("У тебя уже есть напарник");const my=(await alBest(env,me.id)).pw;if(!my)fail("Нужна хотя бы одна боевая карточка");
    const o=await env.DB.prepare("SELECT uid FROM ally_q WHERE uid<>? AND t>? AND uid NOT IN (SELECT uid FROM ally) ORDER BY ABS(pw-?) LIMIT 1").bind(me.id,now-20*6e4,my).first();
    if(o){await alPair(env,me.id,o.uid,now);try{await notify(env,o.uid,"🤝 Напарник найден: "+(me.nick||me.name||"Игрок")+"!\n\nВместе захватывайте крепости в Землях союзов 🏰","🗺 На карту",PAGE+"?map=1")}catch(e){}return alApi(env,me,"al_get",{})}
    await env.DB.prepare("INSERT OR REPLACE INTO ally_q(uid,t,pw) VALUES(?,?,?)").bind(me.id,now,my).run();return alApi(env,me,"al_get",{})}
  if(a==="al_cancel"){await env.DB.prepare("DELETE FROM ally_q WHERE uid=?").bind(me.id).run();return alApi(env,me,"al_get",{})}
  if(a==="al_join"){const t=uidOf(p.uid);if(!t||t===me.id)fail("Нельзя позвать самого себя");if(await alMate(env,me.id))fail("У тебя уже есть напарник");if(await alMate(env,t))fail("У этого игрока уже есть напарник");
    if(!(await env.DB.prepare("SELECT 1 FROM users WHERE id=?").bind(t).first()))fail("Игрок не найден");await alPair(env,me.id,t,now);
    try{await notify(env,t,"🤝 "+(me.nick||me.name||"Игрок")+" принял твоё приглашение — теперь вы союзники!","🗺 На карту",PAGE+"?map=1")}catch(e){}return alApi(env,me,"al_get",{})}
  if(a==="al_leave"){const m=await alMate(env,me.id);if(!m)fail("Напарника нет");await env.DB.prepare("DELETE FROM ally WHERE uid IN (?,?)").bind(me.id,m).run();
    try{await notify(env,m,"💔 "+(me.nick||me.name||"Игрок")+" покинул союз. Найди нового напарника в Землях союзов","🗺 На карту",PAGE+"?map=1")}catch(e){}return alApi(env,me,"al_get",{})}
  fail("Неизвестное действие")}
async function mapAlAttack(env,me,rid,now){const m=await alMate(env,me.id);if(!m)fail("Земли союзов берут только вдвоём — сначала найди напарника");
  const R=await env.DB.prepare("SELECT * FROM map_reg WHERE id=?").bind(rid).first();if(R&&R.owner&&(R.owner===me.id||R.owner2===me.id))fail("Это уже ваша крепость");
  const myN=((await env.DB.prepare("SELECT COUNT(*) AS n FROM map_reg WHERE (id BETWEEN 60 AND 67 OR id BETWEEN 97 AND 104) AND (owner IN (?,?) OR owner2 IN (?,?))").bind(me.id,m,me.id,m).first())||{}).n||0;if(myN>=MAP.amax)fail("Ваш союз уже держит крепость. Одна пара — одна крепость");
  if(R&&R.owner&&R.shield>now)fail("Крепость под щитом ещё "+Math.ceil((R.shield-now)/60e3)+" мин");
  const A1=await alBest(env,me.id),A2=await alBest(env,m),pa=A1.pw+A2.pw;if(!A1.pw||!A2.pw)fail("У обоих союзников должна быть боевая карточка");
  let pb,opp;if(R&&R.owner){await doAction(env,me,"map_use",{},{grant:true});const B1=await alBest(env,R.owner),B2=R.owner2?await alBest(env,R.owner2):{pw:0,c:null},fat=Math.min(MAP.afatMax,MAP.afat*(R.def_n||0));
    pb=Math.max(1,Math.round((B1.pw+B2.pw)*(1-fat)));opp={c1:B1.c,c2:B2.c,fat}}else{pb=Math.round(pa*(.7+Math.random()*.3));opp={garrison:1}}
  const ch=pa*pa/(pa*pa+pb*pb),win=Math.random()<ch?1:0,rounds=[0,1,2].map(()=>{const x=pa*(.8+Math.random()*.4),y=pb*(.8+Math.random()*.4);return [Math.round(x),Math.round(y)]});
  rounds.sort((u,v)=>(win?1:-1)*((u[0]-u[1])-(v[0]-v[1])));if(win){if(rounds.filter(r=>r[0]>r[1]).length<2){rounds[1]=[Math.max(rounds[1][0],rounds[1][1]+1),rounds[1][1]];rounds[2]=[Math.max(rounds[2][0],rounds[2][1]+1),rounds[2][1]]}}else if(rounds.filter(r=>r[0]<r[1]).length<2){rounds[1]=[rounds[1][0],Math.max(rounds[1][1],rounds[1][0]+1)];rounds[2]=[rounds[2][0],Math.max(rounds[2][1],rounds[2][0]+1)]}
  if(R&&R.owner)await env.DB.prepare("INSERT INTO map_log(rid,att,def,win,t) VALUES(?,?,?,?,?)").bind(rid,me.id,R.owner,win,now).run();
  if(win){const q=R&&R.owner?env.DB.prepare("UPDATE map_reg SET owner=?,owner2=?,card=NULL,since=?,claim_at=?,claim2_at=?,shield=?,def_n=0,statue=0 WHERE id=? AND owner=?").bind(me.id,m,now,now,now,now+MAP.ashield,rid,R.owner)
      :env.DB.prepare("INSERT INTO map_reg(id,owner,owner2,card,since,claim_at,claim2_at,shield,def_n,statue) VALUES(?,?,?,NULL,?,?,?,?,0,0) ON CONFLICT(id) DO UPDATE SET owner=excluded.owner,owner2=excluded.owner2,card=NULL,since=excluded.since,claim_at=excluded.claim_at,claim2_at=excluded.claim2_at,shield=excluded.shield,def_n=0 WHERE map_reg.owner IS NULL").bind(rid,me.id,m,now,now,now,now+MAP.ashield);
    if((await q.run()).meta.changes!==1)fail("Крепость только что заняли — обнови карту");await doAction(env,me,"map_grant",{pts:MPASS.pts.cap},{grant:true});
    try{await notify(env,m,"🏰 Твой союзник "+(me.nick||me.name||"Игрок")+" взял крепость «"+MAP_R[rid][0]+"» — она ваша! Доход делится пополам","🗺 На карту",PAGE+"?map=1")}catch(e){}
    if(R&&R.owner)for(const u of [R.owner,R.owner2])if(u)try{await notify(env,u,"⚔️ Ваш союз потерял крепость «"+MAP_R[rid][0]+"»! Отбейте её вместе с напарником","🗺 На карту",PAGE+"?map=1")}catch(e){}}
  else if(R&&R.owner)await env.DB.prepare("UPDATE map_reg SET def_n=def_n+1 WHERE id=?").bind(rid).run();
  return {ally:1,won:win,rid,pa,pb,ch:Math.round(ch*100),rounds,me:{c:A1.c,pw:A1.pw},mate:{c:A2.c,pw:A2.pw},opp}}
/* ⚔️ Война армий */
async function warArmy(env,uid){const R=(await env.DB.prepare("SELECT * FROM cards WHERE owner=? ORDER BY v DESC LIMIT 120").bind(uid).all()).results;const A=[];
  const GS=await gsockOf(env,uid);for(const r of R){const c=rowToCard(r);if(GS[c.id]&&GS[c.id].length)c.gm=GS[c.id];if(!FIN[c.f]||FIN[c.f].excl||c.part)continue;A.push({c,p:cardPow(c)})}A.sort((a,b)=>b.p-a.p);return A.slice(0,WAR.army)}
async function warInfo(env,uid,full){const u=await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,emp,glory,json_extract(state,'$.ava') AS ava,json_extract(state,'$.avfOn') AS avf,json_extract(state,'$.crest') AS crest,json_extract(state,'$.warSh') AS sh FROM users WHERE id=?").bind(uid).first();if(!u)return null;
  const A=full?await warArmy(env,uid):null;return {uid:u.id,name:u.name||"Игрок",emp:u.emp||0,glory:u.glory||0,ava:u.ava==null?null:+u.ava,avf:u.avf||null,crest:u.crest||null,sh:(u.sh||0)>Date.now()?1:0,army:A?A.map(x=>({c:pub(x.c),p:x.p})):undefined,ap:A?A.reduce((s,x)=>s+x.p,0):undefined}}
async function warApi(env,me,a,p){const now=Date.now();const st=JSON.parse(((await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(me.id).first())||{}).state||"{}");const lim=WAR.day+(st.warXD===today(now)?3:0),left=st.warD===today(now)?lim-(st.warN||0):lim;
  if(a==="war_get"){const mine=await warInfo(env,me.id,true);const mp=mine.emp||1;
    let L=(await env.DB.prepare("SELECT id FROM users WHERE id<>? AND emp BETWEEN ? AND ? AND seen>? ORDER BY RANDOM() LIMIT 3").bind(me.id,Math.floor(mp*.6),Math.ceil(mp*1.6),now-14*864e5).all()).results;
    if(L.length<3)L=L.concat((await env.DB.prepare("SELECT id FROM users WHERE id<>? AND emp>0 ORDER BY ABS(emp-?) LIMIT 6").bind(me.id,mp).all()).results.filter(x=>!L.some(y=>y.id===x.id))).slice(0,3);
    const opp=[];for(const x of L){const i=await warInfo(env,x.id,true);if(i&&i.army.length)opp.push(i)}
    const log=(await env.DB.prepare("SELECT w.*,COALESCE(a.nick,a.name) AS an,COALESCE(d.nick,d.name) AS dn FROM emp_war w LEFT JOIN users a ON a.id=w.att LEFT JOIN users d ON d.id=w.def WHERE w.att=? OR w.def=? ORDER BY w.id DESC LIMIT 12").bind(me.id,me.id).all()).results
      .map(w=>({t:w.t,att:w.att===me.id,name:w.att===me.id?w.dn:w.an,win:w.att===me.id?!!w.win:!w.win,gl:w.gl}));
    return {me:mine,opp,left,log}}
  if(a==="war_attack"){const tid=uidOf(p.uid);if(!tid||tid===me.id)fail("Выбери соперника");
    const tst=JSON.parse(((await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(tid).first())||{}).state||"{}");if((tst.warSh||0)>now)fail("🛡 Эта Империя под щитом ещё "+Math.ceil((tst.warSh-now)/36e5)+" ч");
    const recent=await env.DB.prepare("SELECT 1 FROM emp_war WHERE att=? AND def=? AND t>?").bind(me.id,tid,now-WAR.cool).first();if(recent)fail("Эту Империю ты уже атаковал недавно — дай ей 2 часа");
    const A=await warArmy(env,me.id),B=await warArmy(env,tid);if(!A.length)fail("Нужна хотя бы одна боевая карточка");if(!B.length)fail("У этой Империи нет армии");
    const me2=await warInfo(env,me.id),op=await warInfo(env,tid);
    const duels=[];let w=0;for(let i=0;i<WAR.army;i++){const x=A[i],y=B[i],a1=x?Math.round(x.p*(.8+Math.random()*.4)):0,b1=y?Math.round(y.p*(.8+Math.random()*.4)):0,ok=a1>b1;if(ok)w++;duels.push({a:x?pub(x.c):null,b:y?pub(y.c):null,ap:a1,bp:b1,win:ok?1:0})}
    const win=w>=3?1:0,ratio=Math.max(.2,Math.min(3,(op.emp||1)/Math.max(1,me2.emp||1))),gain=Math.max(WAR.win[0],Math.min(WAR.win[1],Math.round(18*Math.pow(ratio,.8))));
    const cash=win?Math.round(EMP.trib[empRank(me2.emp||0)]*.15):0;await doAction(env,me,"war_use",{cash},{grant:true});
    const gl=win?gain:-WAR.lose;await env.DB.prepare("UPDATE users SET glory=MAX(0,glory+?) WHERE id=?").bind(gl,me.id).run();
    await env.DB.prepare("UPDATE users SET glory=MAX(0,glory+?) WHERE id=?").bind(win?-Math.round(gain/2):WAR.def,tid).run();
    const hot=await env.DB.prepare("SELECT 1 FROM emp_war WHERE def=? AND t>?").bind(tid,now-36e5).first();
    await env.DB.prepare("INSERT INTO emp_war(att,def,win,gl,t) VALUES(?,?,?,?,?)").bind(me.id,tid,win,gl,now).run();delete topCache.glory;
    if(win&&!hot)try{await notify(env,tid,"⚔️ Империя «"+(me.nick||me.name||"Игрок")+"» разбила твою армию в "+w+" из 5 боёв!\n\nУсиль армию и отомсти — в «Войне армий» 👑","⚔️ Отомстить",PAGE+"?war=1")}catch(e){}
    if(win&&gain>=30)try{await hypeAdd(env,me.id,"⚔️ разбил армию сильной Империи «"+op.name+"» · +"+gain+" славы")}catch(e){}
    return {win,w,duels,gl,cash,opp:{name:op.name,ava:op.ava,emp:op.emp},left:left-1}}
  fail("Неизвестное действие")}
async function empR(env,uid){return empRank(((await env.DB.prepare("SELECT emp FROM users WHERE id=?").bind(uid).first())||{}).emp||0)}
async function mapApi(env,me,a,p){const now=Date.now();await mapSeason(env,now);
  const U=async()=>{const u=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(me.id).first();return JSON.parse((u&&u.state)||"{}")};
  if(a==="map_get"){const R=await mapRegions(env),ids=R.filter(r=>r.card).map(r=>r.card),cards={};
    for(let i=0;i<ids.length;i+=90){const part=ids.slice(i,i+90);for(const c of (await env.DB.prepare("SELECT * FROM cards WHERE id IN ("+part.map(()=>"?").join(",")+")").bind(...part).all()).results)cards[c.id]=pub(rowToCard(c))}
    try{const OW={};R.forEach(r=>{if(r.card&&r.owner)OW[r.card]=r.owner});const own=[...new Set(Object.values(OW))];for(let i=0;i<own.length;i+=90){const part=own.slice(i,i+90);for(const u of (await env.DB.prepare("SELECT id,json_extract(state,'$.gsock') AS g FROM users WHERE id IN ("+part.map(()=>"?").join(",")+")").bind(...part).all()).results){if(!u.g)continue;const G=JSON.parse(u.g);for(const c of Object.values(cards))if(OW[c.id]===u.id&&G[c.id]&&G[c.id].length)c.gm=G[c.id]}}}catch(e){console.error("map gems",e)}
    const st=await U(),A=mapAtt(st,now),mine=R.filter(r=>r.owner===me.id);let cash=0,runes=0;
    for(const r of mine){const h=Math.min(MAP.capH,(now-(r.claim_at||r.since))/36e5),I=mapInc(r.id);cash+=Math.floor(I.c*h);runes+=Math.floor(I.r*h)}
    const ph=await env.DB.prepare("SELECT st FROM map_photo WHERE uid=?").bind(me.id).first();
    return {now,dgp:st.dg?{pow:mapDgPow(st.dg),el:dgEl(st.dg)}:null,regs:R.map(r=>({id:r.id,owner:r.owner,oname:r.oname,owner2:r.owner2||0,oname2:r.oname2||"",flag:r.flag||"",ph:r.ph===1?1:0,card:cards[r.card]||null,dg:mapDgLook(r.dgj),shield:r.shield>now?r.shield:0,def_n:r.def_n,statue:r.statue?1:0,since:r.since})),
      att:{left:MAP.att+A.extra+EMP.att[await empR(env,me.id)]-A.used,packs:A.packs},regMax:EMP.reg[await empR(env,me.id)],inc:{cash,runes},z1:(st.nOp||0)>=MAP.z1Spins,z2:!!(st.dg&&dgStage(st.dg.lv)>=MAP.z2Stage),ph:ph?ph.st:-1}}
  if(a==="map_claim"){const mine=(await env.DB.prepare("SELECT * FROM map_reg WHERE owner=? OR owner2=?").bind(me.id,me.id).all()).results;let cash=0,runes=0,n=0;
    for(const r of mine){const two=r.owner!==me.id,ca=two?(r.claim2_at||r.since):(r.claim_at||r.since),h=Math.min(MAP.capH,(now-ca)/36e5),I=mapInc(r.id),half=MAP_Z(r.id)===4?.5:1;const c=Math.floor(I.c*h*half),q=Math.floor(I.r*h*half);if(c<=0)continue;
      const u=await env.DB.prepare(two?"UPDATE map_reg SET claim2_at=? WHERE id=? AND owner2=? AND COALESCE(claim2_at,since)=?":"UPDATE map_reg SET claim_at=? WHERE id=? AND owner=? AND COALESCE(claim_at,since)=?").bind(now,r.id,me.id,ca).run();if(u.meta.changes===1){cash+=c;runes+=q;if(h>=1)n++}}
    if(!cash&&!runes)fail("Доход ещё не накопился");{const k=1+EMP.inc*(await empR(env,me.id));cash=Math.floor(cash*k);runes=Math.floor(runes*k)}await doAction(env,me,"map_grant",{cash,runes,pts:n*MPASS.pts.claim},{grant:true});try{await kingCut(env,cash)}catch(e){}return {cash,runes}}
  if(a==="map_leave"){const rid=p.rid|0,r=await env.DB.prepare("SELECT * FROM map_reg WHERE id=? AND (owner=? OR owner2=?)").bind(rid,me.id,me.id).first();if(!r)fail("Это не твой регион");
    await env.DB.prepare("DELETE FROM map_reg WHERE id=?").bind(rid).run();await env.DB.prepare("UPDATE cards SET away=0,dest=NULL WHERE id=? AND owner=?").bind(r.card,me.id).run();return {rid}}
  if(a==="map_attack"){const rid=p.rid|0;if(rid<0||rid>=MAP_R.length)fail("Нет такого региона");const z=MAP_Z(rid),st=await U();if(z===3)return mapDgAttack(env,me,rid,st,p,now);if(z===4)return mapAlAttack(env,me,rid,now);
    if(z===1&&(st.nOp||0)<MAP.z1Spins)fail("«Земли эпох» откроются после "+MAP.z1Spins+" прокруток");if(z===2&&!(st.dg&&dgStage(st.dg.lv)>=MAP.z2Stage))fail("«Сердце мира» откроется, когда дракон дорастёт до 3-й стадии");
    const c=await env.DB.prepare("SELECT * FROM cards WHERE id=? AND owner=?").bind(p.id|0,me.id).first();if(!c)fail("Выбери свою карточку");
    if(c.away||c.list_price!=null||c.room_id||c.part||FIN[c.f].excl)fail("Эта карточка сейчас недоступна для боя");if(z===0&&HEROES[c.h][2]>1)fail("На «Окраины» можно только обычных и редких воинов — дай шанс новичкам");
    const R=await env.DB.prepare("SELECT * FROM map_reg WHERE id=?").bind(rid).first();if(R&&R.owner===me.id)fail("Это уже твой регион");
    const myN=((await env.DB.prepare("SELECT COUNT(*) AS n FROM map_reg WHERE owner=? AND (id<50 OR id BETWEEN 68 AND 87)").bind(me.id).first())||{}).n||0;const er=await empR(env,me.id),mx=EMP.reg[er];if(myN>=mx)fail("У тебя уже "+mx+" рег. — максимум для ранга «"+EMP.R[er].n+"». Подними Империю, чтобы держать больше"+(er<EMP.R.length-1?"":""));
    if(R&&R.shield>now)fail("Регион под щитом ещё "+Math.ceil((R.shield-now)/60e3)+" мин");
    if(R&&R.owner&&rid!==KING.throne){const ou=await env.DB.prepare("SELECT created FROM users WHERE id=?").bind(R.owner).first();if(ou&&ou.created>now-NEWB_MS)fail("🌱 Хозяин — новичок: первые 3 дня его регионы под защитой. Выбери другой регион")}
    const occupy=async()=>{const ok=await env.DB.prepare("UPDATE cards SET away=1,dest=? WHERE id=? AND owner=? AND away=0 AND list_price IS NULL AND room_id IS NULL").bind("map:"+rid,c.id,me.id).run();if(ok.meta.changes!==1)fail("Карточка занята");
      await env.DB.prepare("INSERT INTO map_reg(id,owner,card,since,claim_at,shield,def_n,statue) VALUES(?,?,?,?,?,?,0,0) ON CONFLICT(id) DO UPDATE SET owner=excluded.owner,card=excluded.card,since=excluded.since,claim_at=excluded.claim_at,shield=excluded.shield,def_n=0,statue=0").bind(rid,me.id,c.id,now,now,now+MAP.shield).run()};
    if(!R||!R.owner){await occupy();await env.DB.prepare("INSERT INTO map_log(rid,att,def,win,t) VALUES(?,?,0,2,?)").bind(rid,me.id,now).run();await doAction(env,me,"map_grant",{pts:MPASS.pts.cap},{grant:true});let crown=false;try{crown=await kingThrone(env,me,rid,0)}catch(e){}return {won:1,empty:1,rid,crown:crown?1:0}}
    await doAction(env,me,"map_use",{},{grant:true});
    const D=await env.DB.prepare("SELECT * FROM cards WHERE id=?").bind(R.card).first();if(!D){await env.DB.prepare("DELETE FROM map_reg WHERE id=?").bind(rid).run();fail("Защитник исчез — регион свободен, попробуй ещё раз")}
    const du=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(R.owner).first(),dst=JSON.parse((du&&du.state)||"{}");
    const me_=rowToCard(c),op=rowToCard(D);try{gemAnn(st,[me_]);gemAnn(dst,[op])}catch(e){}const dk=dgBonus(st,now)*1.5+(st.dg?.05:0),home=MAP_R[rid][2]===ERA_OF[op.h]?MAP.home:0,fat=Math.min(MAP.fatMax,MAP.fat*(R.def_n||0)),ddk=dgBonus(dst,now);
    const k=(1+dk)/(1+home+ddk-fat)-1,stat=Math.max(0,Math.min(4,p.stat|0)),p2=aiPick(op,[stat]),p3=rndPick([stat,p2]),F=fight3(me_,op,[stat,p2,p3],k),won=F.w>F.l;
    await env.DB.prepare("INSERT INTO map_log(rid,att,def,win,t) VALUES(?,?,?,?,?)").bind(rid,me.id,R.owner,won?1:0,now).run();
    let crown=false;
    if(won){const g=await env.DB.prepare("UPDATE map_reg SET owner=NULL WHERE id=? AND owner=? AND card=?").bind(rid,R.owner,R.card).run();if(g.meta.changes!==1)fail("Регион только что сменил хозяина — обнови карту");
      await env.DB.prepare("UPDATE cards SET away=0,dest=NULL WHERE id=?").bind(R.card).run();await occupy();await doAction(env,me,"map_grant",{pts:MPASS.pts.cap},{grant:true});try{crown=await kingThrone(env,me,rid,R.owner)}catch(e){}
      try{await notify(env,R.owner,"⚔️ "+(me.nick||me.name||"Игрок")+" захватил твой регион «"+MAP_R[rid][0]+"»! Твой "+HEROES[op.h][0]+" вернулся в коллекцию.\n\nОтбей регион обратно, пока не поздно 🔥","🗺 На карту",PAGE+"?map=1")}catch(e){}}
    else{await env.DB.prepare("UPDATE map_reg SET def_n=def_n+1 WHERE id=?").bind(rid).run();try{await doAction(env,{id:R.owner,name:R.oname||"Игрок"},"map_grant",{pts:MPASS.pts.def},{grant:true})}catch(e){}}
    return {won:won?1:0,rid,rounds:F.rounds,w:F.w,l:F.l,picks:[stat,p2,p3],me:pub(me_),opp:pub(op),bon:{dk,home,fat,ddk},crown:crown?1:0}}
  if(a==="map_photo"){const st=await U();if(!(st.mflags||[]).includes("photo"))fail("Сначала купи «Флаг со своим фото»");const img=String(p.img||"");
    if(!/^data:image\/(jpeg|png|webp);base64,/.test(img)||img.length>90000)fail("Картинка слишком большая");
    await env.DB.prepare("INSERT INTO map_photo(uid,img,st,t) VALUES(?,?,0,?) ON CONFLICT(uid) DO UPDATE SET img=excluded.img,st=0,t=excluded.t").bind(me.id,img,now).run();
    for(const ad of ADMINS)await notify(env,ad,"📸 Новое фото для флага на модерации (игрок "+me.id+"). Проверь: Статистика → «Фото флагов».","⚔️ Открыть");return {st:0}}
  if(!isAdmin(env,me.id))fail("Нет доступа");
  if(a==="map_stats"){const D=864e5,d0=Math.floor((now+TZ)/D)*D-TZ,w0=now-7*D,m0=Date.parse(mapMon(now)+"-01T00:00:00Z")-TZ,one=async(q,...x)=>(await env.DB.prepare(q).bind(...x).first())||{};
    const per=async t=>one("SELECT SUM(win=2) AS occ,SUM(win IN (0,1)) AS fights,SUM(win=1) AS caps,SUM(win=0) AS held,COUNT(DISTINCT att) AS players FROM map_log WHERE t>=?",t);
    const R=(await env.DB.prepare("SELECT r.id,r.owner,r.statue,r.def_n,r.since,COALESCE(u.nick,u.name) AS name FROM map_reg r LEFT JOIN users u ON u.id=r.owner WHERE r.owner IS NOT NULL").all()).results;
    const z=[0,0,0,0];R.forEach(r=>z[MAP_Z(r.id)]++);const rul={};R.forEach(r=>{const k=r.owner;rul[k]=rul[k]||{name:r.name,n:0,reg:[]};rul[k].n++;rul[k].reg.push(MAP_R[r.id][0])});
    const topA=(await env.DB.prepare("SELECT l.att AS uid,COALESCE(u.nick,u.name) AS name,SUM(l.win=1) AS caps,SUM(l.win IN (0,1)) AS fights FROM map_log l LEFT JOIN users u ON u.id=l.att WHERE l.t>=? GROUP BY l.att ORDER BY caps DESC,fights DESC LIMIT 7").bind(m0).all()).results;
    const hot=(await env.DB.prepare("SELECT rid,COUNT(*) AS n,SUM(win=1) AS caps FROM map_log WHERE t>=? AND win IN (0,1) GROUP BY rid ORDER BY n DESC LIMIT 5").bind(m0).all()).results.map(r=>({...r,name:MAP_R[r.rid][0]}));
    const pay=(await env.DB.prepare("SELECT item,COUNT(*) AS n,SUM(stars) AS s FROM payments WHERE item IN ('mflag','mpack','mpass','mstatue') AND status='done' AND created>=? GROUP BY item").bind(m0).all()).results;
    const ph=await one("SELECT SUM(st=0) AS wait,SUM(st=1) AS ok FROM map_photo");
    return {today:await per(d0),week:await per(w0),season:await per(m0),occupied:R.length,zones:z,statues:R.filter(r=>r.statue).length,rulers:Object.values(rul).sort((a,b)=>b.n-a.n).slice(0,7),topA,hot,pay,ph}}
  if(a==="mph_list")return {list:(await env.DB.prepare("SELECT p.uid,p.img,p.st,p.t,COALESCE(u.nick,u.name) AS name FROM map_photo p LEFT JOIN users u ON u.id=p.uid WHERE p.st=0 ORDER BY p.t LIMIT 20").all()).results};
  if(a==="mph_ok"||a==="mph_no"){const ok=a==="mph_ok";await env.DB.prepare("UPDATE map_photo SET st=? WHERE uid=?").bind(ok?1:2,uidOf(p.uid)).run();
    await notify(env,uidOf(p.uid),ok?"✅ Твоё фото одобрено — теперь оно на флаге над твоими регионами!":"❌ Фото для флага не прошло проверку. Загрузи другое — без чужих лиц, рекламы и неприличного.","🗺 На карту",PAGE+"?map=1");return {}}
  fail("Неизвестное действие")}
/* возвращаем пропавших: через 1, 3 и 7 дней тишины — сообщение с подарком (прокрутки ждут в игре). Новичкам — напоминание о подарке дня */
const WB={1:{sp:3,t:"⚔️ Твои воины заскучали! Мы оставили тебе подарок: +3 прокрутки уже в игре. Вдруг сегодня выпадет легенда?"},3:{sp:5,t:"🎁 Тебя не было 3 дня — держи +5 прокруток! Пока тебя не было, игроки выбили новые редкие карточки. Твоя очередь?"},7:{sp:10,t:"👑 Неделя без тебя! Возвращайся — в игре ждут +10 прокруток в подарок, новые воины и розыгрыши каждый день."}};
async function winBack(env,now,h){if((h<11||h>=21)&&!env.NOTIFY_TEST)return 0;let sent=0;const D=864e5;
  const R=(await env.DB.prepare("SELECT id,seen,wb,dg_pow,json_extract(state,'$.dg.name') AS dn FROM users WHERE pm=1 AND seen>? AND seen<? AND ((wb<1) OR (wb<3 AND seen<?) OR (wb<7 AND seen<?)) LIMIT 30").bind(now-30*D,now-D,now-3*D,now-7*D).all()).results;
  for(const u of R){const g=now-u.seen,st=g>=7*D?7:g>=3*D?3:1;if(st<=u.wb)continue;const W=WB[st];
    const r=await env.DB.prepare("UPDATE users SET wb=?,gift_spins=gift_spins+? WHERE id=? AND wb<?").bind(st,W.sp,u.id,st).run();if(r.meta.changes!==1)continue;
    const dn=u.dn||"Твой дракон",txt=u.dg_pow>0?(st===1?"🥺 "+dn+" скучает и ждёт тебя у входа… Он не ел со вчерашнего дня. Загляни — и забери +"+W.sp+" прокрутки в подарок.":st===3?"😢 "+dn+" грустит уже 3 дня и почти не поднимает голову. Вернись к нему — он обрадуется, а тебя ждут +"+W.sp+" прокруток.":"💔 "+dn+" ждёт тебя целую неделю… Каждый вечер смотрит на дверь. Вернись — +"+W.sp+" прокруток уже в игре."):W.t;
    if(await notify(env,u.id,txt,u.dg_pow>0?"🐉 Навестить дракона":"🎴 Забрать подарок",u.dg_pow>0?PAGE+"?dragon=1":undefined))sent++}
  if(h>=12){const td=dayNum(now);
    const N=(await env.DB.prepare("SELECT id,created,COALESCE(json_extract(state,'$.nb.n'),0) AS n,COALESCE(json_extract(state,'$.nb.last'),'') AS last FROM users WHERE pm=1 AND created>? AND nb_note<? AND seen<? LIMIT 30").bind(Math.max(now-8*D,Date.UTC(2026,9,30,21)),td,(td*864e5)-TZ).all()).results;
    for(const u of N){await env.DB.prepare("UPDATE users SET nb_note=? WHERE id=?").bind(td,u.id).run();if(u.n>=NB.length)continue;
      const k=u.n,R2=NB[k],what=R2.leg?"легендарный воин":R2.guar?"гарантированная эпическая карточка":R2.runes?fmtR(R2.runes)+" рун":R2.cash?R2.cash+" монет":(R2.sp||0)+" прокруток";
      if(await notify(env,u.id,"🎁 Подарок новичка, день "+(k+1)+" из "+NB.length+": "+what+(R2.sp&&!/прокрут/.test(what)?" + "+R2.sp+" прокруток":"")+"!\n\nОн ждёт тебя в игре — заходи и забирай. Не забудешь каждый день — на 7-й день легендарный воин и 15 прокруток 👑","🎁 Забрать подарок"))sent++}}
  return sent}

/* ---------- бот: ответ на /start и настройка ----------
   Один раз открой в браузере https://<адрес воркера>/setup — сервер сам подключит бота
   и заполнит название, описание и команды. */
const PAGE="https://prostovladon-prog.github.io/kruti-kvartiru-/";
const BOT_TEXT={
  name:"Воины Эпох",
  short:"Крути карточки воинов всех эпох: редкие номера, золото и ошибки печати. Бои, рынок и топ мира ⚔️",
  desc:"⚔️ ВОИНЫ ЭПОХ: коллекционная игра с карточками воинов\n\n🎴 Бесплатные прокрутки каждые 4 часа: от ополченца до Сёгуна и Мерлина\n💎 Каждая карточка одна в своём роде: свой номер, тираж и отделка. Ошибка печати одна на всю игру\n🔥 Закаляй воинов до ★5\n⚔️ Бои с друзьями, босс недели, рынок между игроками\n🏆 Поднимайся в топ мира\n\nЖми «Начать» 👇",
  cmds:[{command:"start",description:"Играть"},{command:"help",description:"Как играть"},{command:"invite",description:"Пригласить друга (+10 прокруток)"},{command:"paysupport",description:"Поддержка платежей и возвраты"},{command:"terms",description:"Условия игры и покупок"}]};
/* ---------- Сокровищница: оплата звёздами Telegram (XTR) ----------
   1) игра просит счёт (invoice) → строка в payments со статусом new; 2) Telegram спрашивает pre_checkout_query — проверяем ещё раз;
   3) приходит successful_payment → статус paid → выдаём покупку (done). Выдача идемпотентна: номер платежа запоминается у игрока.
   Если выдать нельзя (номер заняли, мифические сундуки кончились) — звёзды возвращаются автоматически (refund). */
/* ---------- подарки и витрины ---------- */
async function giftLeft(env){return cached("gleft",3e3,async()=>{const o={};for(const k in GIFTS)o[k]=GIFTS[k].run;
  for(const r of (await env.DB.prepare("SELECT k,COUNT(*) AS n FROM gifts GROUP BY k").all()).results)if(o[r.k]!=null)o[r.k]=Math.max(0,GIFTS[r.k].run-r.n);return o})}
/* новый подарок со следующим номером тиража. null — тираж закончился */
async function giftMint(env,uid,k,how){const G=GIFTS[k];if(!G)return null;
  for(let i=0;i<8;i++){let r;try{r=await env.DB.prepare("INSERT INTO gifts(owner,k,no,how,created) SELECT ?,?,COALESCE(MAX(no),0)+1,?,? FROM gifts WHERE k=? HAVING COALESCE(MAX(no),0)<? RETURNING id,no").bind(uid,k,how,Date.now(),k,G.run).first()}
    catch(e){if(/UNIQUE/i.test(String(e&&e.message||e))){await new Promise(z=>setTimeout(z,Math.random()*30));continue}throw e}
    delete topCache.gleft;delete topCache.gtop;return r?{id:r.id,k,no:r.no}:null}
  return null}
const GVAL_SQL="CASE k "+Object.keys(GIFTS).map(k=>"WHEN '"+k+"' THEN "+giftVal(k)).join(" ")+" ELSE 0 END";
async function giftTop(env){return cached("gtop",30e3,async()=>(await env.DB.prepare("SELECT g.owner AS uid,SUM("+GVAL_SQL+") AS s,COUNT(*) AS n,COALESCE(u.nick,u.name) AS name FROM gifts g JOIN users u ON u.id=g.owner GROUP BY g.owner ORDER BY s DESC LIMIT 20").all()).results)}
async function giftRank(env,uid){const T=await giftTop(env),i=T.findIndex(r=>r.uid===uid);return i<0?0:i+1}
async function giftApi(env,me,a,p){
  if(a==="gift_top")return {top:await giftTop(env),left:await giftLeft(env)};
  if(a==="gift_shelf"){const _x=await env.DB.prepare("SELECT json_extract(state,'$.shelfX') AS x FROM users WHERE id=?").bind(me.id).first(),id=Math.floor(+p.id||0),slot=Math.max(0,Math.min(_x&&_x.x?15:SHELF_N,p.slot|0));
    const g=await env.DB.prepare("SELECT id FROM gifts WHERE id=? AND owner=?").bind(id,me.id).first();if(!g)fail("Этого подарка у тебя нет");
    const q=[];if(slot)q.push(env.DB.prepare("UPDATE gifts SET shelf=0 WHERE owner=? AND shelf=?").bind(me.id,slot));q.push(env.DB.prepare("UPDATE gifts SET shelf=? WHERE id=? AND owner=?").bind(slot,id,me.id));
    await env.DB.batch(q);return {id,slot}}
  if(a==="gift_send"){const id=Math.floor(+p.id||0),to=Math.floor(+p.to||0);if(to===me.id)fail("Себе подарить нельзя");
    const u=await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name FROM users WHERE id=?").bind(to).first();if(!u)fail("Игрок не найден");
    const g=await env.DB.prepare("SELECT id,k,no FROM gifts WHERE id=? AND owner=?").bind(id,me.id).first();if(!g)fail("Этого подарка у тебя нет");
    const r=await env.DB.prepare("UPDATE gifts SET owner=?,shelf=0,from_uid=? WHERE id=? AND owner=?").bind(to,me.id,id,me.id).run();if(r.meta.changes!==1)fail("Этого подарка у тебя нет");
    delete topCache.gtop;const G=GIFTS[g.k],from=await nameOf(env,me.id);
    await notify(env,to,"🎁 "+from+" подарил тебе «"+G.n+"» № "+g.no+" из "+G.run+"!\n\nПоставь его на витрину — пусть все видят.","🏛 Моя витрина",PAGE+"?shelf=1");
    return {id,to,name:u.name}}
  fail("Неизвестное действие")}
const monthOf=t=>new Date(t+TZ).toISOString().slice(0,7),PAY_HOLD=15*60e3;
async function mythLeft(env,except){const I=SHOP.mythic,now=Date.now();
  const n=((await env.DB.prepare("SELECT COUNT(*) AS n FROM payments WHERE item='mythic' AND month=? AND id<>? AND (status IN ('paid','done') OR (status='new' AND created>?))").bind(monthOf(now),except||0,now-PAY_HOLD).first())||{}).n||0;
  return Math.max(0,I.month-n)}
/* ===== Карта дня: kv xh — вид слотов, kv dc — текущая {h,at,until} ===== */
let XH={},DC=null,XHT=0;
/* карты дня задаются здесь (вместе с Claude), по дате Минска: {"2026-11-15":{n,e,d,o}} — слоты берутся по порядку */
const DC_PLAN={"2026-11-14":[{n:"Кощей",e:"Сказки Руси",d:"Бессмертный царь. Смерть его на конце иглы — а иглу он подкидывает прямо у тебя на глазах.",o:{p:[7,7,7,7,7],sn:"999999",sn2:"888888"},from:18,to:23,stars:2000,noSpin:1},
  {n:"Баба Яга в ступе",e:"Сказки Руси",d:"Ступа гремит, метла заметает след. Облетает лес за одну ночь — и никто не видел, куда она свернула.",o:{p:[7,7,7,7,7],sn2:"777777"},from:18,to:23,stars:0,spinOnly:1},
  {n:"Дракула",e:"Трансильвания",d:"Князь ночи. Днём спит в гробу, ночью выходит на охоту — и после его улыбки на карточке остаются капли крови.",o:{p:[8,6,6,4,5],sn:"666666",sn2:"131313"},from:18,to:23,stars:3000,ramp:1}],
  /* 15.11 21:00–01:00 (Минск): шанс в Особом прокруте ПОСТОЯННЫЙ (ch), от времени не зависит — чтобы не было «дождаться конца и выбить» */
  "2026-11-15":[{n:"Наполеон",e:"Франция",d:"Император Франции. Ростом невелик, зато его пушки били дальше всех — смотри, ядро уже летит!",o:{p:[7,7,7,7,7],sn:"515151",sn2:"252525"},from:18,to:22,stars:2500,ch:.002},
  {n:"Банда",e:"Сказки и легенды",d:"Баба Яга, Кощей и Дракула собрались вместе. Яга кружит в ступе, Кощей крутит свою иглу, а Дракула так и норовит кого-нибудь укусить.",o:{p:[7,7,7,7,7],sn:"353535",sn2:"717171"},from:18,to:22,stars:3500,ch:.001}],
  /* 17.11 никто не выбил — переносим на 18.11 18:00–23:59 (Минск) = 15–20.98 UTC, те же слоты (107/108). Первые 3 часа (до 21:00) выбить в прокруте нельзя (lock). Первые 3 часа (до 21:30) выбить нельзя (lock), потом шанс мизерный. Один — один экземпляр на всю игру (one) */
  "2026-11-18":[{n:"Один",e:"Асгард",d:"Всеотец богов. Отдал глаз за мудрость, а вороны Хугин и Мунин каждое утро приносят ему вести со всего мира. Копьё Гунгнир никогда не промахивается.",o:{p:[9,8,8,8,9],sn:"171117",sn2:"111000"},from:15,to:20.5,stars:3200,ch:.0004,lock:3,one:1},
  {n:"Банда",e:"Сказки и легенды",d:"Баба Яга, Кощей и Дракула снова вместе. Яга кружит в ступе, Кощей крутит свою иглу, а Дракула так и норовит кого-нибудь укусить.",o:{p:[7,7,7,7,7],sn:"373737",sn2:"474747"},from:15,to:20.5,stars:2500,ch:.0006,lock:3},
  {n:"Локи",e:"Асгард",d:"Бог обмана. Огонь вместо волос, змей Ёрмунганд на плечах и маска лиса в руке. Моргнёшь — и рядом уже двое Локи. Какой из них настоящий?",o:{p:[8,8,8,8,8],sn:"181118",sn2:"666000"},from:15,to:20.5,stars:2500,ch:.0004,lock:3,one:1}],
  "2026-11-22":[{n:"Сын сёгуна",e:"Япония",d:"Наследник сёгуна. Его первый взмах катаны решает судьбу поединка.",o:{p:[8,7,10,7,9],sn:"111112",sn2:"111113"},from:18,to:22,stars:3311,ch:DSP.ch,guarantee:1}],
  "2026-11-23":[{n:"Зевс",e:"Мифы Греции",d:"Громовержец Олимпа. Молния раскалывает небо рядом с ним.",o:{sn:"555555",sn2:"555565",hue:270},from:14.5,to:20.5,stars:3999,ch:DSP.ch,disabled:1},
  {n:"Аид",e:"Подземное царство",d:"Владыка подземного царства. Тёмное пламя сопровождает его.",o:{hair:"long",hairc:"#14101c",helm:"crownhell",weapon:"bident",armor:"plate",cape:"#1a0a24",beard:"#14101c",x:["flames"],glow:"#9f6bff",fierce:1,hue:270,skinc:"#b9b2c9",sn:"666667",sn2:"666676"},from:14.75,to:20.5,stars:4111,ch:.000001}],
  /* 24.11: Домовой — с момента обновления сервера до 00:00 Минска (21:00 UTC), 2 экземпляра, 4999⭐ */
  "2026-11-24":[{n:"Домовой",e:"Сказки Руси",d:"Хозяин за печью. Дом бережёт.",o:{p:[8,8,7,8,9],sn:"777787",sn2:"777788",hue:20},from:18.55,to:21,stars:4999,ch:DSP.ch}],
  /* 28.11: Аид снова — 18:00–23:59 (Минск) = 15–20.98 UTC; в 23.11 его никто не выбил (шанс был почти нулевой) — теперь обычный шанс Особого прокрута */
  "2026-11-28":[{n:"Аид",e:"Подземное царство",d:"Владыка подземного царства. Тёмное пламя сопровождает его.",o:{hair:"long",hairc:"#14101c",helm:"crownhell",weapon:"bident",armor:"plate",cape:"#1a0a24",beard:"#14101c",x:["flames"],glow:"#9f6bff",fierce:1,hue:270,skinc:"#b9b2c9",sn:"666667",sn2:"666676"},from:15,to:20.98,stars:4111,ch:DSP.ch,more:[["2026-11-29",15,20.98,1]]}]};
let DCS=[];
async function xhLoad(env,force){if(!force&&Date.now()-XHT<15e3)return;XHT=Date.now();try{XH=(await kvGet(env,"xh"))||{}}catch(e){XH={}}try{DC=await kvGet(env,"dc")}catch(e){DC=null}
  DCS=[];let k=0;Object.keys(DC_PLAN).sort().forEach(d0=>{for(const P0 of [].concat(DC_PLAN[d0])){const h=DAY_SLOTS[k++];if(h==null)return;XH[h]={...P0,on:1};let d=d0,P=P0;
    if(P0.more){const W=[[d0,P0.from,P0.to,P0.guarantee]].concat(P0.more),nt=Date.now(),wu=w=>{const [y,m,dd]=w[0].split("-").map(Number);return Date.UTC(y,m-1,dd)+w[2]*36e5};const w=W.find(x=>nt<wu(x)+36e5)||W[W.length-1];d=w[0];P={...P0,from:w[1],to:w[2],guarantee:w[3]}}
    const [y,m,dd]=d.split("-").map(Number),at=Date.UTC(y,m-1,dd)+(P.from!=null?P.from:16)*36e5,until=Date.UTC(y,m-1,dd)+(P.to!=null?P.to:20)*36e5;
    if(!P.disabled&&Date.now()>=at-20*36e5&&Date.now()<until+36e5)DCS.push({h,at,until,stars:P.stars||SHOP.daycard.stars,so:P.spinOnly?1:0,ns:P.noSpin?1:0,rp:0,ch:P.ch||DSP.ch,lk:P.lock?at+P.lock*36e5:0,one:P.one?1:0,guarantee:P.guarantee?1:0,gAt:P.guarantee?until-36e5+(5+(Math.floor(until/6e4)*7919)%41)*6e4:0})}});if(Date.now()>=DED_DC.at-20*36e5&&Date.now()<DED_DC.until+36e5){XH[DEDM]={n:"Дед Мороз",e:"Новогодние легенды",d:DED_D,on:1};DCS.push({h:DEDM,at:DED_DC.at,until:DED_DC.until,stars:DED_DC.stars,so:0,ns:0,rp:0,ch:DED_DC.ch,lk:0,one:1,guarantee:0,gAt:0,dm:1})}
  XH[SMITH_H]={n:SMITH_DAY.name,e:"Зимняя битва",d:"«Удар двенадцати»",o:{hue:213},on:1};
  if(Date.now()>=SMITH_DAY.start-20*36e5&&Date.now()<SMITH_DAY.end+36e5)
    DCS.unshift({h:SMITH_H,at:SMITH_DAY.start,until:SMITH_DAY.end,stars:SMITH_DAY.stars,ch:DSP.ch});
  XH[GATE_H]={n:GATE_DAY.name,e:"Зимние легенды",d:"«Три печати»",o:{hue:205},on:1};
  if(Date.now()>=GATE_DAY.start-20*36e5&&Date.now()<GATE_DAY.end+36e5)
    DCS.unshift({h:GATE_H,at:GATE_DAY.start,until:GATE_DAY.end,stars:GATE_DAY.stars,ch:DSP.ch});
  if(DCS.length)DC=DCS[0];else if(DC&&!XH[DC.h]?.disabled)DCS=[DC];else DC=null;
  xhApply(XH)}
const dcOf=h=>DCS.find(x=>x.h===h)||null,dcOn=h=>{const X=h!=null?dcOf(h):DC;return !!(X&&Date.now()>=X.at&&Date.now()<X.until)};
async function dcLeft(env,except,h){const X=h!=null?dcOf(h):DC;if(!X)return {buy:0,spin:0};const sold=((await env.DB.prepare("SELECT COUNT(*) AS n FROM payments WHERE item='daycard' AND created>=? AND id<>? AND COALESCE(json_extract(p,'$.h'),?)=? AND (status IN ('paid','done') OR (status='new' AND created>?))").bind(X.at-36e5,except||0,DCS[0]?DCS[0].h:X.h,X.h,Date.now()-PAY_HOLD).first())||{}).n||0;
  const edition=dayEdition(X.h);
  if(X.h===GATE_H)return {buy:+!(sold||await kvGet(env,"dc:claimed:"+GATE_H+":dbuy")),spin:+!await kvGet(env,"dc:claimed:"+GATE_H+":dspin")};
  if(X.h===SMITH_H)return {buy:+!(sold||await kvGet(env,smithClaim("dbuy"))),spin:+!await kvGet(env,smithClaim("dspin"))};
  if(X.h===DEDM){if(await env.DB.prepare("SELECT 1 FROM cards WHERE h=? LIMIT 1").bind(DEDM).first())return {buy:0,spin:0};return {buy:sold?0:1,spin:sold?0:1}}
  if(edition){const claimed=async key=>{const row=await env.DB.prepare("SELECT v FROM kv WHERE k=?").bind(key).first();try{const v=JSON.parse(row?.v||"{}");return v.t>=X.at&&v.t<X.until?v.how||"":""}catch(e){return ""}};
    const oldHow=await claimed("dc:claimed:"+X.h);
    const buy=oldHow==="dbuy"||await claimed("dc:claimed:"+X.h+":dbuy")==="dbuy";
    if(repeatDaySpin(edition)){
      const nums=edition.snSpin;
      const used=(await env.DB.prepare("SELECT COUNT(DISTINCT sn) AS n FROM cards WHERE sn IN ("+nums.map(()=>"?").join(",")+")").bind(...nums).first())?.n||0;
      return {buy:X.so?0:+!(sold||buy),spin:X.ns?0:+(used<nums.length)};
    }
    const spin=oldHow==="dspin"||await claimed("dc:claimed:"+X.h+":dspin")==="dspin";
    const sn=edition.snSpin;
    const spun=!!(await env.DB.prepare("SELECT 1 FROM cards WHERE h=? AND how='dspin' AND created>=? AND created<? AND sn IN ("+sn.map(()=>"?").join(",")+") LIMIT 1").bind(X.h,X.at,X.until,...sn).first());
    return {buy:X.so?0:+!(sold||buy),spin:X.ns?0:+!(spun||spin)}}
  if(X.one&&await env.DB.prepare("SELECT 1 FROM kv WHERE k=?").bind("dc:claimed:"+X.h).first())return {buy:0,spin:0};
  const sp=((await env.DB.prepare("SELECT COUNT(*) AS n FROM cards WHERE h=? AND how='dspin'").bind(X.h).first())||{}).n||0;if(X.one){const t=sold+sp;return {buy:X.so?0:Math.max(0,1-t),spin:X.ns?0:Math.max(0,1-t)}}return {buy:X.so?0:Math.max(0,1-sold),spin:X.ns?0:Math.max(0,1-sp)}}
/* шанс Особого прокрута: у карты «только из прокрута» он растёт к концу, чтобы до полуночи её точно кто-то выбил */
/* шанс Особого прокрута — постоянный весь вечер (раньше рос к концу, и карту забирали те, кто просто ждал) */
function dcChance(X){
  const now=Date.now();
  if(X.gAt&&now>=X.gAt&&now<X.until)return 1;
  if(repeatDaySpin(dayEdition(X.h)))return .000001;
  if(dayEdition(X.h)===ZEUS_DAY&&now>=X.until-36e5&&now<X.until)return .006;
  return X.guarantee&&now>=X.until-36e5?1:X.ch||DSP.ch;
}
function dcPublicHeroes(){
  return Object.fromEntries(Object.entries(XH).map(([id,hero])=>{
    if(!repeatDaySpin(dayEdition(Number(id))))return [id,hero];
    const {ch,...visible}=hero;return [id,visible];
  }));
}
const GATE_POST={
 title:"🛡 ХРАНИТЕЛЬ СЕВЕРНЫХ ВРАТ — КАРТА ДНЯ",
 photo:"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/event-assets/north-gate-2026-12-04.jpg",
 button:{inline_keyboard:[[{text:"🌙 Открыть карту дня",url:"https://t.me/VoinyEpohBot?startapp=dayzeus"}]]}
};
const GATE_MODES={duel:"Врата воинов",kn:"Врата рыцаря",dg:"Врата дракона"};
const gateKey=day=>"northgate:challenge:"+day;
const gateStage=now=>dayNum(now)-dayNum(GATE_DAY.start);
const gateDayActive=now=>gateStage(now)>=1&&gateStage(now)<=7;
const gateSelectOpen=now=>gateDayActive(now)&&(now+TZ)%864e5>=18*36e5&&(now+TZ)%864e5<22*36e5;
const gateChestKey=(id,day)=>"northgate:chest:"+id+":"+day;
async function gateCards(env){
 return (await env.DB.prepare("SELECT c.id,c.no,c.owner,c.created,COALESCE(u.nick,u.name,'Игрок') AS name FROM cards c JOIN users u ON u.id=c.owner WHERE c.h=? AND c.f=4 AND c.created>=? AND u.banned=0 ORDER BY c.no").bind(GATE_H,GATE_DAY.start).all()).results;
}
function gateTurn(cards,now){
 return cards.find(c=>c.no===1+(gateStage(now)-1)%2)||cards[0]||null;
}
async function gateState(env,uid,now=Date.now()){
 const day=dayNum(now),cards=await gateCards(env),turn=gateTurn(cards,now),course=await kvGet(env,gateKey(day));
 const tally=course?await env.DB.prepare("SELECT COUNT(*) AS n,SUM(k=?) AS me FROM kv WHERE k>=? AND k<?")
  .bind(gateKey(day)+":paid:"+uid,gateKey(day)+":paid:",gateKey(day)+":paid:~").first():null;
 const n=course?(await env.DB.prepare("SELECT COUNT(*) AS n FROM kv WHERE k>=? AND k<?")
  .bind(gateKey(day)+":win:"+uid+":",gateKey(day)+":win:"+uid+":~").first()).n:0;
 const mine=[];
 for(const c of cards.filter(x=>x.owner===uid)){
  const root="northgate:chest:"+c.id+":";
  const total=await env.DB.prepare("SELECT COUNT(*) AS n FROM kv WHERE k>=? AND k<?").bind(root,root+"~").first();
  mine.push({no:c.no,n:total.n});
 }
 return {mine,choose:!course&&gateSelectOpen(now)&&turn?.owner===uid,modes:GATE_MODES,turn:gateDayActive(now)?turn?.name||null:null,
  course:course?{...course,label:GATE_MODES[course.mode],n,done:!!tally?.me,players:tally?.n||0}:null,
  held:gateDayActive(now)&&!!(await kvGet(env,gateKey(day-1)+":held"))};
}
async function gateChoose(env,uid,mode,now=Date.now()){
 if(!Object.hasOwn(GATE_MODES,mode)||!gateSelectOpen(now))fail("Выбор врат недоступен");
 const turn=gateTurn(await gateCards(env),now);
 if(turn?.owner!==uid)fail("Сегодня врата открывает другой Хранитель");
 const r=await env.DB.prepare(`INSERT OR IGNORE INTO kv(k,v) SELECT ?,? WHERE EXISTS(
  SELECT 1 FROM cards c JOIN users u ON u.id=c.owner WHERE c.id=? AND c.owner=? AND u.banned=0)`)
  .bind(gateKey(dayNum(now)),JSON.stringify({mode,uid,name:turn.name,at:now,end:now+2*36e5}),turn.id,uid).run();
 if(!r.meta.changes)fail("Врата уже открыты или карта сменила владельца");
 return gateState(env,uid,now);
}
function gateWinSql(env,uid,now,mode,opp,ver=null){
 if(!gateDayActive(now)||(now+TZ)%864e5<18*36e5||!(opp>0)||uid===opp)return [];
 const K=gateKey(dayNum(now)),prefix=K+":win:"+uid+":",paid=K+":paid:";
 const guard=ver===null?"1=1":"EXISTS(SELECT 1 FROM users WHERE id=? AND ver=?)", proof=ver===null?[]:[uid,ver];
 return [
  env.DB.prepare(`INSERT OR IGNORE INTO kv(k,v) SELECT ?,? WHERE ${guard} AND EXISTS(
   SELECT 1 FROM kv WHERE k=? AND json_extract(v,'$.mode')=? AND json_extract(v,'$.at')<=? AND json_extract(v,'$.end')>?)
   AND EXISTS(SELECT 1 FROM users WHERE id=? AND banned=0)`)
   .bind(prefix+opp,now,...proof,K,mode,now,now,opp),
  env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) SELECT ?,? WHERE changes()=1 AND (SELECT COUNT(*) FROM kv WHERE k>=? AND k<?)>=2")
   .bind(paid+uid,now,prefix,prefix+"~"),
  env.DB.prepare("UPDATE users SET gift_spins=gift_spins+5 WHERE id=? AND changes()=1").bind(uid),
  env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) SELECT ?,? WHERE changes()=1 AND (SELECT COUNT(*) FROM kv WHERE k>=? AND k<?)>=20")
   .bind(K+":held",now,paid,paid+"~")
 ];
}
async function gateGiveChest(env,c,now){
 const day=dayNum(now),offset=day-dayNum(c.created);
 if(offset<0||offset>=3)return false;
 const id=gateChestKey(c.id,day),prize={k:"small",pid:id,src:"Тайник Хранителя",at:now};
 const rows=await env.DB.batch([
  env.DB.prepare(`INSERT OR IGNORE INTO kv(k,v) SELECT ?,? WHERE EXISTS(
   SELECT 1 FROM cards c JOIN users u ON u.id=c.owner WHERE c.id=? AND c.owner=? AND c.h=? AND u.banned=0)`)
   .bind(id,JSON.stringify({uid:c.owner,t:now}),c.id,c.owner,GATE_H),
  env.DB.prepare(`UPDATE users SET state=json_insert(
    CASE WHEN json_type(state,'$.prz')='array' THEN state ELSE json_set(state,'$.prz',json('[]')) END,
    '$.prz[#]',json(?)),ver=ver+1 WHERE id=? AND changes()=1`).bind(JSON.stringify(prize),c.owner)
 ]);
 return rows[1].meta.changes===1;
}
let gateTickBusy=false,gateNext=0,gatePosted=false;
async function gateTick(env){
 const now=Date.now(),day=gateStage(now);
 if(gateTickBusy||now<GATE_DAY.start||day>3||now<gateNext)return;
 gateTickBusy=true;gateNext=now+15000;
 try{
  for(const c of await gateCards(env))await gateGiveChest(env,c,now);
  if(env.BOT_TOKEN&&env.DEV!=="1"&&!gatePosted&&now<GATE_DAY.end){
   gatePosted=await recruitSend(env,"northgate:launch",env.CHANNEL||CHANNEL,
    GATE_POST.title+"\n\nМифическая «Ошибка печати», 2 экземпляра на всю игру. Один за 3 999 ⭐, второй — в Особом прокруте.\n\n🎁 Каждый экземпляр три дня подряд приносит по Малому сундуку с половинкой. Он приходит в «Призы», открыть можно самому.\n\n🛡 С завтрашнего дня в течение недели владельцы выбирают общее испытание: бои карт, рыцаря или дракона. За две победы над разными игроками — 5 прокрутов.\n\nКарта дня открыта до полуночи по Минску. Заходи!",
    GATE_POST.photo,GATE_POST.button);
  }
 }finally{gateTickBusy=false}
}

const smithClaim=how=>"dc:claimed:"+SMITH_H+":"+how;
async function smithCanGift(env,uid){
 if(Date.now()<SMITH_DAY.end)return false;
 const buyer=await kvGet(env,smithClaim("dbuy"));
 return buyer?.uid===uid&&!await kvGet(env,smithClaim("dspin"));
}
async function smithGift(env,uid,nick){
 if(!await smithCanGift(env,uid))fail("Второй экземпляр уже выдан или ещё доступен в прокрутах");
 const to=await env.DB.prepare("SELECT id FROM users WHERE nick_key=? AND banned=0")
  .bind(nickKey(String(nick||"").trim().replace(/^@/,""))).first();
 if(!to||to.id===uid)fail("Укажи ник другого игрока");
 const nums=SMITH_DAY.snSpin,now=Date.now();
 const used=(await env.DB.prepare("SELECT sn FROM cards WHERE sn IN ("+nums.map(()=>"?").join(",")+")").bind(...nums).all()).results;
 const sn=nums.find(n=>!used.some(r=>r.sn===n));
 if(!sn)fail("Все номера второго экземпляра заняты");
 const res=await env.DB.batch([
   env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) SELECT ?,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND banned=0)")
    .bind(smithClaim("dspin"),JSON.stringify({how:"dspin",uid:to.id,t:now,gift:1}),to.id),
   env.DB.prepare("INSERT INTO cards(owner,h,f,no,sn,nice,hue,v,stats,created,how) SELECT ?,?,4,2,?,1,213,?,?,?,'dspin' WHERE changes()=1")
    .bind(to.id,SMITH_H,sn,SMITH_DAY.value,JSON.stringify(SMITH_DAY.stats),now)
 ]);
 if(res[1].meta.changes!==1)fail("Второй экземпляр уже выдан");
 await notify(env,to.id,"🎁 Тебе подарили второго «Кузнеца Полуночи». Карта уже в коллекции!","Открыть игру");
 return {uid:to.id};
}
const SMITH_POST={
 id:"smith-20261203",at:SMITH_DAY.start,photo:"event-assets/midnight-smith-2026-12-03.jpg",btn:"🌙 Открыть карту дня",url:"https://t.me/VoinyEpohBot?startapp=dayzeus",
 chan:"⚒ КУЗНЕЦ ПОЛУНОЧИ — КАРТА ДНЯ!\n\nМифическая «Ошибка печати». Всего 2 экземпляра: один за 3 999 ⭐, второй можно выбить в Особом прокруте.\n\nКаждый экземпляр приносит владельцу 40 ⭐ и 5 прокрутов в день в течение 30 дней. Оценка карты — 1 888 888 монет.\n\nВ 23:59 по Минску, если экземпляр из прокрутов никто не выбил, покупатель первого сможет подарить второго игроку на свой выбор.\n\nЗаходи до 23:59. Оба экземпляра уже доступны!",
};
SMITH_POST.dm=SMITH_POST.chan;
let smithBusy=false,smithNext=0;
async function smithTick(env){
 const now=Date.now(),D=SMITH_DAY;
 if(smithBusy||now<D.start||now>=D.end+31*864e5)return;
 smithBusy=true;
 try{
  if(now<D.end)await blastRun(env,SMITH_POST);
  if(now<smithNext)return;
  smithNext=now+30000;
  const rows=(await env.DB.prepare("SELECT id,owner,created FROM cards WHERE h=? AND owner>0 AND created>=?").bind(SMITH_H,D.start).all()).results;
  const day=dayNum(now);
  for(const c of rows){
   if(day-dayNum(c.created)>=D.days)continue;
   await env.DB.batch([
    env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) SELECT ?,? WHERE EXISTS(SELECT 1 FROM cards c JOIN users u ON u.id=c.owner WHERE c.id=? AND c.owner=? AND u.banned=0)")
     .bind("smith:daily:"+c.id+":"+day,JSON.stringify({uid:c.owner,at:now}),c.id,c.owner),
    env.DB.prepare("UPDATE users SET star_bal=star_bal+?,gift_spins=gift_spins+? WHERE id=? AND changes()=1").bind(D.dailyStars,D.dailySpins,c.owner)
   ]);
  }
  if(env.BOT_TOKEN&&env.DEV!=="1"&&now>=D.end&&now<D.end+864e5){
   const buyer=await kvGet(env,smithClaim("dbuy"));
   if(buyer?.uid&&await smithCanGift(env,buyer.uid))await recruitSend(env,"smith:choose",buyer.uid,"🎁 Второго «Кузнеца Полуночи» не выбили. Открой «Ещё → Карта дня» и выбери игрока, которому подаришь карту.");
  }
 }finally{smithBusy=false}
}
async function dcApi(env,me,a,p){await xhLoad(env,1);
  if(a==="dc_smith_state")return {gift:await smithCanGift(env,me.id)};
  if(a==="dc_smith_gift")return smithGift(env,me.id,p.nick);
  if(a==="dc_state")return {dc:DC&&repeatDaySpin(dayEdition(DC.h))?{...DC,ch:undefined}:DC,xh:dcPublicHeroes(),on:dcOn(),left:await dcLeft(env)};
  if(!isAdmin(env,me.id))fail("Только для админа");
  if(a==="dc_set"){const used=new Set(Object.keys(XH).map(Number));let h=p.h!=null&&+p.h!==SMITH_H&&+p.h!==GATE_H&&HEROES[p.h]&&HEROES[p.h][4].day?+p.h:DAY_SLOTS.find(i=>!used.has(i));if(h==null)fail("Слоты карты дня закончились — попроси добавить ещё");
    const o={};for(const q of ["helm","weapon","armor","shield","cape","hair","hairc","glow","hue","skin","female","gold","fierce"])if(p.o&&p.o[q]!=null&&p.o[q]!=="")o[q]=p.o[q];
    XH[h]={n:String(p.n||"").slice(0,40)||"Карта дня",e:String(p.e||"").slice(0,40),d:String(p.d||"").slice(0,200),o,on:1};await kvSet(env,"xh",XH);
    const now=Date.now(),msk=new Date(now+3*36e5);let at=Date.UTC(msk.getUTCFullYear(),msk.getUTCMonth(),msk.getUTCDate(),16,0);if(p.now)at=now;else if(now>at+4*36e5)at+=864e5;
    DC={h,at,until:p.now?now+4*36e5:at+4*36e5};await kvSet(env,"dc",DC);await xhLoad(env,1);return {dc:DC,h}}
  if(a==="dc_stop"){if(DC){DC.until=Date.now();await kvSet(env,"dc",DC)}return {ok:1}}
  fail("Неизвестное действие")}
/* 🎅 ДЕД МОРОЗ — один на всю игру (карта дня 01.12, подарки до 31.12.2026) */
const DED_DC={at:Date.UTC(2026,11,1,11,30),until:Date.UTC(2026,11,1,21,0),stars:5999,ch:.000001};
const DED_END=Date.UTC(2026,11,31,21,0);
const DED_D="ОДИН НА ВСЮ ИГРУ — второго не будет никогда. Кто получит Деда Мороза, до Нового года каждый день дарит подарки трём игрокам, а сам получает 100 ⭐ и 25 прокруток в день.";
const dedDay=t=>new Date(t+3*36e5).toISOString().slice(0,10);
const dedPrev=d=>new Date(Date.parse(d+"T00:00:00Z")-864e5).toISOString().slice(0,10);
async function dedOwner(env){return env.DB.prepare("SELECT c.owner AS uid,COALESCE(u.nick,u.name) AS name,c.how,c.created FROM cards c JOIN users u ON u.id=c.owner WHERE c.h=? ORDER BY c.created LIMIT 1").bind(DEDM).first()}
async function dedApi(env,me,a,p){const now=Date.now(),day=dedDay(now),O=await dedOwner(env),isO=!!O&&O.uid===me.id;
 if(a==="ded_wish"){if(now>=DED_END)fail("Дед Мороз уже раздал все подарки — до следующей зимы!");if(isO)fail("Ты сам Дед Мороз — твоё дело дарить 🎅");
  const t=String(p.text||"").replace(/\s+/g," ").trim().slice(0,200);if(t.length<10)fail("Напиши хотя бы пару слов — почему именно тебе нужен подарок");
  const last=await env.DB.prepare("SELECT t FROM ded_wish WHERE uid=?").bind(me.id).first();if(last&&now-last.t<60e3)fail("Подожди минуту и попробуй снова");
  await env.DB.prepare("INSERT INTO ded_wish(uid,text,t) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET text=excluded.text,t=excluded.t").bind(me.id,t,now).run()}
 else if(a==="ded_gift"){if(!isO)fail("Дарить может только Дед Мороз");if(now>=DED_END)fail("Новый год наступил — подарки закончились");
  let uid=+p.uid;const cash=Math.max(0,Math.min(1e6,Math.floor(+p.cash||0)));
  if(!uid&&p.nick){const q=String(p.nick).trim().replace(/^@/,"").slice(0,30);if(q.length<2)fail("Напиши ник игрока");
   const U0=await env.DB.prepare("SELECT id FROM users WHERE banned=0 AND (nick_key=? OR lower(nick)=lower(?) OR lower(name)=lower(?)) ORDER BY seen DESC LIMIT 1").bind(nickKey(q.replace(/\s+/g,"_"))||q.toLowerCase(),q,q).first();
   if(!U0)fail("Игрок с таким ником не найден — проверь, как он написан");uid=U0.id}
  if(!uid||uid===me.id)fail("Выбери игрока из списка или впиши ник");
  if(await env.DB.prepare("SELECT 1 FROM ded_gift WHERE uid=? AND day IN (?,?)").bind(uid,day,dedPrev(day)).first())fail("Этот игрок недавно получил подарок — одному человеку можно дарить не чаще раза в 2 дня");
  const n=(await env.DB.prepare("SELECT COUNT(*) AS n FROM ded_gift WHERE day=? AND by=?").bind(day,me.id).first()).n;if(n>=3)fail("Сегодня ты уже подарил 3 подарка — завтра новые!");
  const ins=await env.DB.prepare("INSERT OR IGNORE INTO ded_gift(day,uid,by,cash,t) VALUES(?,?,?,?,?)").bind(day,uid,me.id,cash,now).run();if(!ins.meta.changes)fail("Этот игрок уже получил подарок сегодня");
  if((await env.DB.prepare("SELECT COUNT(*) AS n FROM ded_gift WHERE day=? AND by=?").bind(day,me.id).first()).n>3){await env.DB.prepare("DELETE FROM ded_gift WHERE day=? AND uid=?").bind(day,uid).run();fail("Сегодня ты уже подарил 3 подарка")}
  if(cash){try{await doAction(env,me,"ded_pay",{cash},{dm:1})}catch(e){await env.DB.prepare("DELETE FROM ded_gift WHERE day=? AND uid=?").bind(day,uid).run();throw e}}
  const U=await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name FROM users WHERE id=?").bind(uid).first();
  await doAction(env,{id:uid,name:U&&U.name},"tour_prize",{sp:DED_GIFT.sp,cash},{tour:1});
  await env.DB.batch([env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(DED_GIFT.st,uid),env.DB.prepare("DELETE FROM ded_wish WHERE uid=?").bind(uid)]);
  await notify(env,uid,"🎅 Дед Мороз "+O.name+" выбрал тебя!\n\nТвой подарок уже в игре: "+DED_GIFT.sp+" прокруток и "+DED_GIFT.st+" ⭐ на баланс"+(cash?" + "+cash.toLocaleString("ru-RU")+" 🪙 лично от Деда Мороза":"")+" 🎁","🎁 Открыть игру")}
 const L=(await env.DB.prepare("SELECT g.day,g.uid,g.cash,g.t,COALESCE(u.nick,u.name) AS name FROM ded_gift g JOIN users u ON u.id=g.uid ORDER BY g.t DESC LIMIT 30").all()).results;
 const mine=await env.DB.prepare("SELECT text,t FROM ded_wish WHERE uid=?").bind(me.id).first(),myLast=await env.DB.prepare("SELECT day FROM ded_gift WHERE uid=? ORDER BY t DESC LIMIT 1").bind(me.id).first();
 const out={day,end:DED_END,owner:O?{uid:O.uid,name:O.name}:null,isOwner:isO?1:0,feed:L,wish:mine||null,lastGift:myLast?myLast.day:null,gift:DED_GIFT,daily:DED_DAILY,price:DED_PRICE,
   wishes:(await env.DB.prepare("SELECT COUNT(*) AS n FROM ded_wish").first()).n,dc:{at:DED_DC.at,until:DED_DC.until,stars:DED_DC.stars}};
 if(isO){out.today=(await env.DB.prepare("SELECT COUNT(*) AS n FROM ded_gift WHERE day=? AND by=?").bind(day,me.id).first()).n;
  out.list=(await env.DB.prepare("SELECT w.uid,w.text,w.t,COALESCE(u.nick,u.name) AS name FROM ded_wish w JOIN users u ON u.id=w.uid WHERE u.banned=0 AND w.uid<>? AND NOT EXISTS(SELECT 1 FROM ded_gift g WHERE g.uid=w.uid AND g.day IN (?,?)) ORDER BY w.t DESC LIMIT 80").bind(me.id,day,dedPrev(day)).all()).results}
 return out}
/* 📣 посты про Деда Мороза: 01.12 — серия к карте дня, со 02.12 до 31.12 — каждый день утро и вечер (Минск) */
const DED_IMG=n=>"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/event-assets/"+n;
async function dedPost(env,id,text,img){for(const d of ["ch","chat"])await recruitSend(env,"ded-post:"+id+":"+d,d==="ch"?(env.CHANNEL||CHANNEL):(env.CHAT||CHAT),text,DED_IMG(img))}
async function dedPosts(env,O,now){const day=dedDay(now),h=(now+3*36e5)%864e5/36e5,inW=(a,b)=>h>=a&&h<b;
 if(day==="2026-12-01"){
  if(inW(17,19.5))await dedPost(env,"0112-17",O?"🎅 ДЕД МОРОЗ УЖЕ ЕСТЬ — "+O.name+"!\n\nЗавтра он начнёт выбирать троих счастливчиков. Пиши письмо во вкладке «🎅 Дед Мороз» прямо сейчас — первые письма он прочитает первыми 📜\n\n👉 @VoinyEpohBot":
   "🎅 КАК СТАТЬ ДЕДОМ МОРОЗОМ\n\nКарта дня идёт до 00:00 по Минску. Дед Мороз № 1 — один на всю игру, цена на карте — 9 999 999 🪙:\n🎰 выбить в Особом прокруте — 1 шанс на миллион\n⭐ купить за 5999 звёзд в окне «Карта дня»\n\nХозяин до Нового года получает 100 ⭐ и 25 прокруток каждый день и дарит подарки трём игрокам в день.\n\nА все остальные — пишите письма Деду Морозу, подарки получат именно вы 🎁\n\n👉 @VoinyEpohBot","dm-daycard-2026-12-01.jpg");
  if(!O&&inW(23,24))await dedPost(env,"0112-23","⏰ ПОСЛЕДНИЙ ЧАС КАРТЫ ДНЯ!\n\nДед Мороз всё ещё ничей. До 00:00 его можно выбить в Особом прокруте или купить за 5999 ⭐.\n\nПосле полуночи купить его будет уже нельзя!\n\n👉 @VoinyEpohBot","dm-daycard-2026-12-01.jpg");
  return}
 if(day<"2026-12-02"||day>"2026-12-31")return;
 const wishes=(await env.DB.prepare("SELECT COUNT(*) AS n FROM ded_wish").first()).n;
 if(inW(11,14))await dedPost(env,day+"-11",O?"🎅 ДОБРОЕ УТРО ОТ ДЕДА МОРОЗА!\n\nСегодня "+O.name+" снова выберет троих игроков и подарит каждому 30 прокруток и 20 ⭐.\n\n📜 Писем уже: "+wishes+". Напиши своё во вкладке «🎅 Дед Мороз» — расскажи, почему подарок нужен именно тебе!\n\n👉 @VoinyEpohBot":
  "🎅 ДЕД МОРОЗ ВСЁ ЕЩЁ НИЧЕЙ!\n\nОн один на всю игру — № 1, «Ошибка печати». Теперь он может выпасть только при открытии карточек — шанс 1 на миллион. Открывай карточки — вдруг повезёт именно тебе!\n\nХозяин получает 100 ⭐ и 25 прокруток каждый день до Нового года и сам решает, кому дарить подарки 🎁\n\n👉 @VoinyEpohBot","dm-daily.jpg");
 if(O&&inW(20.5,23.5)){const G=(await env.DB.prepare("SELECT COALESCE(u.nick,u.name) AS name,g.cash FROM ded_gift g JOIN users u ON u.id=g.uid WHERE g.day=? ORDER BY g.t").bind(day).all()).results;
  await dedPost(env,day+"-20",G.length?"🎁 ПОДАРКИ ДЕДА МОРОЗА СЕГОДНЯ\n\n"+O.name+" выбрал:\n"+G.map((g,i)=>(i+1)+". "+g.name+(g.cash?" (+"+g.cash.toLocaleString("ru-RU")+" 🪙 лично от Деда Мороза)":"")).join("\n")+"\n\nКаждый получил 30 прокруток и 20 ⭐. Завтра — новые трое! Пиши письмо во вкладке «🎅 Дед Мороз» 📜\n\n👉 @VoinyEpohBot":
   "🎅 Дед Мороз ещё выбирает, кому подарить сегодняшние подарки…\n\nДо полуночи есть время написать письмо — может, именно оно попадётся ему на глаза 📜\n\n👉 @VoinyEpohBot","dm-results.jpg")}
}
let dedBusy=false,dedNext=0;
async function dedTick(env){const now=Date.now();if(dedBusy||now<dedNext||now>=DED_END+864e5)return;dedNext=now+60e3;dedBusy=true;
 try{const O=await dedOwner(env);
  if(env.BOT_TOKEN&&env.DEV!=="1"&&now<DED_END){
   if(now>=DED_DC.at&&now<DED_DC.at+3*36e5)await blastRun(env,DED_LAUNCH);
   if(now>=DED_DC.at&&now<DED_DC.at+3*36e5)await recruitSend(env,"ded-launch:chat",env.CHAT||CHAT,DED_LAUNCH.chan,"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+DED_LAUNCH.photo);
   if(!O&&now>=DED_DC.at+5.5*36e5&&now<DED_DC.until)for(const d of ["ch","chat"])await recruitSend(env,"ded-remind:"+d,d==="ch"?(env.CHANNEL||CHANNEL):(env.CHAT||CHAT),DED_REMIND,"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/event-assets/dm-daycard-2026-12-01.jpg");
  }
  if(env.BOT_TOKEN&&env.DEV!=="1"&&now<DED_END)await dedPosts(env,O,now);
  if(!O)return;
  if(!await kvGet(env,"blast:dm_drop_2026")&&env.BOT_TOKEN&&env.DEV!=="1"&&O.how!=="open"){const how=O.how==="dbuy"?"купил за 5999 ⭐":"выбил в Особом прокруте — шанс был 1 на миллион";
   await blastRun(env,{id:"dm_drop_2026",at:now,photo:"event-assets/dm-found-2026.jpg",btn:"🎅 К Деду Морозу",url:"https://t.me/VoinyEpohBot?startapp=dedm",
    chan:"🎅 ДЕД МОРОЗ НАЙДЕН!\n\n"+O.name+" "+how+" ДЕДА МОРОЗА — «Ошибку печати», единственную карточку на всю игру.\n\nТеперь до Нового года он каждый день дарит подарки трём игрокам 🎁\n\nХочешь подарок? Открой вкладку «🎅 Дед Мороз» и напиши, почему именно ты его заслужил!\n\n👉 @VoinyEpohBot"});
   for(const ad of ADMINS)await notify(env,ad,"🎅 Дед Мороз у игрока "+O.name+" (id "+O.uid+"), способ: "+O.how,"⚔️ Открыть")}
  if(now>=DED_END)return;const day=dedDay(now);
  const k=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind("ded_daily:"+day,JSON.stringify({uid:O.uid,t:now})).run();
  if(k.meta.changes){await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(DED_DAILY.st,O.uid).run();
   try{await doAction(env,{id:O.uid,name:O.name},"tour_prize",{sp:DED_DAILY.sp,cash:0},{tour:1})}catch(e){console.error("dm daily",e&&e.message)}
   await notify(env,O.uid,"🎅 Дедушка, доброе утро! Твоя ежедневная награда: +"+DED_DAILY.st+" ⭐ и +"+DED_DAILY.sp+" прокруток.\n\nНе забудь сегодня выбрать трёх игроков и подарить им подарки — вкладка «🎅 Дед Мороз».","🎅 Выбрать подарки")}
  const msk=(now+3*36e5)%864e5/36e5;
  if(msk>=18&&(await env.DB.prepare("SELECT COUNT(*) AS n FROM ded_gift WHERE day=? AND by=?").bind(day,O.uid).first()).n<3){const r=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind("ded_rem:"+day,"1").run();
   if(r.meta.changes)await notify(env,O.uid,"🎅 Дедушка, сегодня ещё не все подарки вручены! Игроки ждут — открой вкладку «🎅 Дед Мороз» и выбери, кого порадовать.","🎁 Выбрать")}
 }finally{dedBusy=false}}
const DED_LAUNCH={id:"dm_dc_0112",at:DED_DC.at,photo:"event-assets/dm-daycard-2026-12-01.jpg",btn:"🎅 Забрать Деда Мороза",url:"https://t.me/VoinyEpohBot?startapp=dedm",link:"?dedm=1",
 chan:"🎅 КАРТА ДНЯ: ДЕД МОРОЗ\n\nСегодня с 14:30 до 00:00 по Минску.\n\n❗ Он ОДИН НА ВСЮ ИГРУ. «Ошибка печати» 1 из 1 — второго не будет никогда.\n\nКак получить:\n🎰 выбить в Особом прокруте — шанс 1 на миллион\n⭐ купить в окне «Карта дня» за 5999 звёзд\n💰 цена на карте — 9 999 999 🪙\n\nЧто получит Дед Мороз:\n🎁 до Нового года каждый день дарит подарки трём игрокам — по 30 прокруток и 20 ⭐\n⭐ сам получает 100 звёзд и 25 прокруток каждый день\n\nА все остальные — открывайте вкладку «🎅 Дед Мороз» и пишите, почему подарок нужен именно вам!\n\n👉 @VoinyEpohBot",
 dm:"🎅 Сегодня с 14:30 до 00:00 — КАРТА ДНЯ: ДЕД МОРОЗ!\n\nОн один на всю игру. Кто его получит — до Нового года каждый день дарит подарки трём игрокам.\n\nОткрой вкладку «🎅 Дед Мороз» и напиши, почему подарок должен достаться тебе 🎁"};
const DED_REMIND="⏳ ДЕД МОРОЗ ВСЁ ЕЩЁ НИЧЕЙ!\n\nКарта дня идёт до 00:00 по Минску. Он один на всю игру — выбей в Особом прокруте или купи за 5999 ⭐.\n\nИ не забудь оставить желание во вкладке «🎅 Дед Мороз» — подарки начнутся, как только у него появится хозяин 🎁";
/* 🧩 Сундук Целого Воина: каждого Золотого составного — только 1 раз на всю игру */
async function wholeTaken(env,h,except=0){if(await kvGet(env,"whole:"+h))return true;
 if(await env.DB.prepare("SELECT 1 FROM cards WHERE h=? AND f=4 AND part=0 LIMIT 1").bind(h).first())return true;
 return !!(await env.DB.prepare("SELECT 1 FROM payments WHERE item='whole' AND json_extract(p,'$.h')=? AND id<>? AND (status IN ('paid','done') OR (status='new' AND created>?)) LIMIT 1").bind(h,except|0,Date.now()-PAY_HOLD).first())}
async function relicTaken(env,h,except=0){if(await kvGet(env,"relicc:"+h))return true;
 return !!(await env.DB.prepare("SELECT 1 FROM payments WHERE item='relicc' AND json_extract(p,'$.h')=? AND id<>? AND (status IN ('paid','done') OR (status='new' AND created>?)) LIMIT 1").bind(h,except|0,Date.now()-PAY_HOLD).first())}
async function relicLeft(env){const out=[];for(const h of RELICS)if(await relicTaken(env,h))out.push(h);return {taken:out,pool:RELICS}}
async function wholeLeft(env){const out=[];for(const h of WHOLE_POOL())if(await wholeTaken(env,h))out.push(h);return {taken:out,pool:WHOLE_POOL()}}
/* 👑 Сундуки Эпох: занятые «браки» 1 из 1 (уже у игроков или в оплате прямо сейчас) */
async function epPending(env,except=0){const rows=(await env.DB.prepare("SELECT item,p FROM payments WHERE item IN ('ep1','ep2','ep3','ep4','ep5','ep7','ep8') AND id<>? AND (status='paid' OR (status='new' AND created>?))").bind(except|0,Date.now()-PAY_HOLD).all()).results,out=[];
 for(const r of rows){try{const P=JSON.parse(r.p||"{}"),I=SHOP[r.item];(P.picks||[]).forEach((h,k)=>out.push(h+":"+I.mp[k]))}catch(e){}}return out}
async function epFree(env,item){const I=SHOP[item];if(!I||!I.epb)fail("Нет такого сундука");const pool=epPool(I.pool),fs=[...new Set(I.mp)],taken={};
 for(const f of fs){taken[f]=(await env.DB.prepare("SELECT DISTINCT h FROM cards WHERE f=?").bind(f).all()).results.map(r=>r.h).filter(h=>pool.includes(h))}
 for(const x of await epPending(env)){const [h,f]=x.split(":").map(Number);if(taken[f]&&!taken[f].includes(h))taken[f].push(h)}
 return {pool,mp:I.mp,taken}}
const GAME_GIFT={min:1};
async function payItem(env,uid,p,except){const item=String(p.item||""),I=SHOP[item];
  if(fpProduct(item))return fpQuote(env,uid,item,except);
  if(I&&I.off)fail("Этот сундук больше не продаётся");
  if(I&&I.nyb&&Date.now()>Date.UTC(2026,11,31,20,59))fail("Новогодние наборы закончились — до следующей зимы!");
  if(item==="er_sponsor")return epochRiftSponsorItem(env,uid,p,except);
  if(item==="kncos"){const k=String(p.k||""),C=KN_COS[k];if(!C)fail("Нет такого товара");let to=Math.floor(+p.to||0)||uid;
   if(!+p.to&&p.nick){const r=await env.DB.prepare("SELECT id FROM users WHERE nick_key=?").bind(nickKey(String(p.nick).trim().replace(/^@/,""))).first();if(!r)fail("Игрок с таким ником не найден");to=r.id}
   if(to!==uid&&!(await env.DB.prepare("SELECT 1 FROM users WHERE id=?").bind(to).first()))fail("Игрок не найден");
   if(!C.once){const keys=C.kind==="bundle"?C.items:[k];const have=(await env.DB.prepare("SELECT k FROM kn_cos WHERE uid=? AND k IN ("+keys.map(()=>"?").join(",")+")").bind(to,...keys).all()).results;if(have.length===keys.length)fail(to===uid?"У тебя это уже есть":"У игрока это уже есть")}
   if(C.kind==="statue"){const n=(await env.DB.prepare("SELECT COUNT(*) AS n FROM kn_statues WHERE until>?").bind(Date.now()).first()).n;if(n>=KN_STATUES&&!except)fail("На Аллее героев сейчас "+KN_STATUES+" статуи — место освободится позже")}
   return {item,stars:C.stars,title:C.n,desc:(to===uid?"":"Подарок другу · ")+"Внешний вид рыцаря и витрины. Силы не даёт.",data:{k,to}}}
  if(item==="tower_key")return {item,stars:199,title:"Ключ Башни",desc:"+1 забег в Башне испытаний",data:{}};
  if(item==="tower_set")return {item,stars:499,title:"Набор Стража",desc:"+2 забега в Башне и карточка",data:{}};
  if(item==="tower_pass")return {item,stars:899,title:"Пропуск Башни · 7 дней",desc:"+1 бесплатный забег в день и +20% осколков",data:{}};
  if(I){if(I.noBuy)fail("Это не продаётся — сундук даётся за приглашённых друзей");if(I.night){const hh=new Date(Date.now()+TZ).getUTCHours();if(hh>=2&&hh<22)fail("Ночной сундук продаётся только с 22:00 до 02:00");}if(I.until&&Date.now()>I.until)fail("Продажа закончилась");
    if(I.once){const u=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(uid).first();let st={};try{st=JSON.parse((u&&u.state)||"{}")}catch(e){}
      if(st.newbie||await env.DB.prepare("SELECT 1 FROM payments WHERE uid=? AND item=? AND status IN ('paid','done') AND id<>?").bind(uid,item,except||0).first())fail("Подарок новичку уже получен")}
    if(I.month&&await mythLeft(env,except)<=0)fail("Мифические сундуки этого месяца раскуплены. Новые появятся 1-го числа");
    if(I.riftChest&&!except){const n=((await env.DB.prepare(`SELECT COUNT(*) AS n FROM cards WHERE f=0 AND h IN (${RIFT.map(()=>"?").join(",")}) AND no BETWEEN 1 AND ?`).bind(...RIFT,RIFT_P.run).first())||{}).n||0;if(n>=RIFT.length*RIFT_P.run)fail("Обычные правые половинки Стражей Разлома уже выпущены. Сундук распродан")}
    let dcH=null,dcSt=0;if(I.dayc){await xhLoad(env,1);dcH=p.h!=null&&dcOf(+p.h)?+p.h:(DC?DC.h:null);const X=dcOf(dcH)||DC;if(!X||!dcOn(dcH))fail("Карта дня сейчас не продаётся — смотри время в окне «Карта дня»");if(X.so)fail("Эту карту нельзя купить — только выбить в Особом прокруте!");dcSt=X.stars||I.stars;if((await dcLeft(env,except,dcH)).buy<=0)fail("Экземпляр за звёзды уже купили. Остался шанс в Особом прокруте!");}
    let epPicks=null;if(I.epb){const pool=epPool(I.pool);epPicks=Array.isArray(p.picks)?p.picks.map(x=>x|0):[];if(epPicks.length!==I.mp.length)fail("Выбери героев для всех карт сундука");
      const pend=await epPending(env,except);for(let k=0;k<I.mp.length;k++){const h=epPicks[k],f=I.mp[k];if(!pool.includes(h))fail("Этого героя нет в сундуке");
        if(await env.DB.prepare("SELECT 1 FROM cards WHERE h=? AND f=? LIMIT 1").bind(h,f).first()||pend.includes(h+":"+f))fail("«"+FIN[f].k+"» героя «"+HEROES[h][0]+"» уже занята — выбери другого героя")}}
    let relH=null;if(I.relicPick){relH=p.h|0;if(!RELICS.includes(relH))fail("Выбери героя Забытых Эпох");if(await relicTaken(env,relH,except))fail("«"+HEROES[relH][0]+"» из сундука уже куплен — выбери другого героя");}
    let wholeH=null;if(I.whole){wholeH=p.h|0;if(!WHOLE_POOL().includes(wholeH))fail("Выбери составного воина");if(await wholeTaken(env,wholeH,except))fail("Целого «"+HEROES[wholeH][0]+"» уже купили — выбери другого воина");}
    if(I.twins&&((await env.DB.prepare("SELECT COUNT(*) AS n FROM cards WHERE f=?").bind(DUO_F).first())||{}).n>=DUO.length*DUO_RUN)fail("Все Близнецы уже разобраны игроками");
    let data={},title=I.n;
    if(I.any){const h=p.h|0,f=p.f|0,H=HEROES[h];if(!H||!FIN[f]||FIN[f].excl||FIN[f].dia||H[4].collab)fail("Такой карточки нет");if([ZEUS_DAY.name,HADES_DAY.name].includes(H[0])||H[4].day||H[4].goldComp||H[4].ny||H[4].fp)fail("Этот воин недоступен в «Понте»");if(H[4].relic)fail("Конкретного героя Забытых Эпох нельзя купить: только случайное выпадение");if(H[4].rift)fail("Стражей Разлома собирают из половинок, купить целиком нельзя");if(h===THOR)fail("Тора нельзя купить — его можно только выбить в прокрутке");
      if(H[4].one&&f!==4)fail("Легенды 1 из 1 бывают только «Ошибкой печати»");if(H[4].comp&&f!==0)fail("Составного воина можно взять только обычной отделки");
      const f2=H[4].comp?0:f,n=((await env.DB.prepare(H[4].comp?"SELECT COUNT(*) AS n FROM cards WHERE h=? AND f=0 AND no<=?":"SELECT COUNT(*) AS n FROM cards WHERE h=? AND f=?").bind(h,H[4].comp?HALF_RUN:f2).first())||{}).n||0;
      const run=H[4].one?1:H[4].comp?HALF_RUN:FIN[f2].run;if(n>=run)fail("Тираж «"+H[0]+"» ("+FIN[f2].k.toLowerCase()+") уже закончился. Выбери другую");
      data={h,f:f2};title=(H[0]+", "+FIN[f2].k.toLowerCase()).slice(0,32)}
    if(I.fixh){const h=p.h|0;if(!isComp(h)||HEROES[h][4].rift)fail("Выбери своего составного воина");
      const rows=(await env.DB.prepare("SELECT part FROM cards WHERE owner=? AND h=? AND part IN (1,2) AND list_price IS NULL").bind(uid,h).all()).results,hasL=rows.some(r=>r.part===1),hasR=rows.some(r=>r.part===2);
      if(hasL&&hasR)fail("У тебя уже есть обе половинки — собери воина бесплатно в коллекции");if(!hasL&&!hasR)fail("У тебя нет половинки этого воина");
      data={h};title=("Вторая половинка: "+HEROES[h][0]).slice(0,32)}
    if(I.epb){data={picks:epPicks};title=I.n.slice(0,32)}
    if(I.relicPick){data={h:relH};title=("Забытый: "+HEROES[relH][0]).slice(0,32)}
    if(I.nyc){const h=p.h|0,c=p.c|0;if(!NY26_BASE.includes(h))fail("Выбери воина Новогодней серии");if(!NY26_COMP.includes(c))fail("Выбери новогоднего составного воина");data={h,c};title=("Новогодний: "+HEROES[h][0]).slice(0,32)}
    if(I.whole){data={h:wholeH};title=("Целый воин: "+HEROES[wholeH][0]).slice(0,32)}
    if(I.dayc){data={h:dcH};title=("Карта дня: "+HEROES[dcH][0]).slice(0,32)}
    if(I.chpin){const {u}=await loadUser(env,{id:uid});if(!u.nick)fail("Сначала выбери ник во вкладке «Топ»");if((u.muted||0)>Date.now())fail("У тебя мут в чате");
      let t=String(p.text||"").replace(/\s+/g," ").trim();if(t.length<3)fail("Напиши текст объявления");if(t.length>120)fail("Не длиннее 120 символов");if(CHAT_LINK.test(t))fail("Ссылки в чате запрещены");t=t.replace(CHAT_BAD,m=>"*".repeat(m.length));
      const cur=await kvGet(env,"chat_pin");if(cur&&cur.until&&cur.until>Date.now()&&cur.uid!==uid)fail("Закреп сейчас занят — освободится через "+Math.ceil((cur.until-Date.now())/6e4)+" мин");
      data={text:t};title="Закреп в чате на 1 час"}
    if(I.fan){data={};title="Набор фаната «Воины Эпох»"}
    if(I.dia30){const L=(await kvGet(env,"dia_ids"))||[];if(L.includes(uid))fail("У тебя уже вечный алмазный профиль 💎");data={};title="Алмазный профиль · 30 дней"}
    if(I.shelfx){const u0=await env.DB.prepare("SELECT json_extract(state,'$.shelfX') AS x FROM users WHERE id=?").bind(uid).first();if(u0&&u0.x)fail("Витрина уже расширена");data={};title="Расширенная витрина"}
    if(I.clad){const u0=await env.DB.prepare("SELECT clan FROM users WHERE id=?").bind(uid).first();if(!u0||!u0.clan)fail("Сначала вступи в клан или создай свой");const cur=await kvGet(env,"hype_ad");if(cur&&cur.until>Date.now()&&cur.clan!==u0.clan)fail("Реклама сейчас занята — освободится через "+Math.ceil((cur.until-Date.now())/6e4)+" мин");data={clan:u0.clan};title="Реклама клана в LIVE"}
    if(I.myst){const D=lotDay(Date.now()),n=((await env.DB.prepare("SELECT COUNT(*) AS n FROM payments WHERE uid=? AND item='myst' AND status IN ('paid','done') AND created>=? AND id<>?").bind(uid,D.start-8*36e5,except||0).first())||{}).n||0;if(n>=1)fail("Сундук-загадка — 1 в день. Загляни завтра 🎁");
      const u0=await env.DB.prepare("SELECT json_extract(state,'$.myst') AS m FROM users WHERE id=?").bind(uid).first();if(u0&&u0.m)fail("Сначала открой прошлый сундук-загадку");data={};title="Сундук-загадка дня"}
    if(I.motto){let t=String(p.text||"").replace(/\s+/g," ").trim();if(t.length<2)fail("Напиши фразу");if(t.length>60)fail("Не длиннее 60 символов");if(CHAT_LINK.test(t))fail("Ссылки нельзя");t=t.replace(CHAT_BAD,m=>"*".repeat(m.length));data={text:t};title="Фраза в профиле"}
    if(I.tsp){const T=await curTour(env);if(T.phase!=="reg")fail("Турнир уже идёт — назвать можно следующий");const cur=await kvGet(env,"tsp:"+T.id);if(cur&&cur.uid)fail("Этот турнир уже назван в честь "+cur.name);data={tid:T.id};title="Именной турнир"}
    if(I.dia){const L=(await kvGet(env,"dia_ids"))||[];if(L.includes(uid))fail("У тебя уже алмазный профиль 💎");data={};title="Алмазный профиль"}
    if(I.lott){const now=Date.now(),D=lotDay(now);if(!lotOn(now))fail("Лотерея идёт каждый день с 08:00 до 22:00");const n=Math.max(1,Math.min(LOT.max,Math.floor(+p.n||1))),have=await lotMine(env,uid,D,except);
      if(have+n>LOT.max)fail(have>=LOT.max?"Сегодня у тебя уже "+LOT.max+" билетов — это максимум":"Можно купить ещё "+(LOT.max-have)+" (максимум "+LOT.max+" в день)");
      return {item,stars:LOT.price*n,title:("Лотерея: "+n+" бил.").slice(0,32),desc:"Беспроигрышная лотерея дня: "+n+" билет(ов). Банк дня — одному случайному билету, остальным — сундуки на сумму билетов",data:{n}}}
    if(I.gbox){const el=String(p.el||"");if(!GEM.el[el])fail("Выбери стихию гема");const B=GBOX[item];
      if(B.day){const n=((await env.DB.prepare("SELECT COUNT(*) AS n FROM payments WHERE uid=? AND item=? AND status IN ('paid','done') AND created>?").bind(uid,item,Date.now()-864e5).first())||{}).n||0;if(n>=B.day)fail("Королевский сундук гемов — не больше "+B.day+" в сутки. Загляни завтра")}
      data={el};title=(I.n+" · "+GEM.el[el].n).slice(0,32)}
    return {item,stars:I.dayc?dcSt:I.stars,title,desc:(I.any?"Любая карточка в игре: "+title:I.d.map(x=>x.replace(/<[^>]+>/g,"")).join(", ")),data}}
  if(item==="num"){const sn=checkSn(p.sn),c=await env.DB.prepare("SELECT id,h,sn FROM cards WHERE id=? AND owner=?").bind(Math.floor(+p.card||0),uid).first();if(!c)fail("Карточка не найдена");if(HEROES[c.h]?.[4]?.fp)fail("Серийный номер Запретного тиража закреплён за картой");if(HEROES[c.h]?.[4]?.towerChamp)fail("Номер чемпионской карты нельзя менять");
    if(c.sn===sn)fail("У этой карточки уже такой номер");
    if(await env.DB.prepare("SELECT 1 FROM cards WHERE sn=?").bind(sn).first())fail("Номер "+fmtSn(sn)+" уже занят. Выбери другой");
    return {item,stars:numPrice(sn),title:"Номер "+fmtSn(sn),desc:"Свой номер "+fmtSn(sn)+" на карточке «"+HEROES[c.h][0]+"»",data:{card:c.id,sn}}}
  if(item==="gift"){const k=String(p.k||""),G=GIFTS[k];if(!G||!G.stars)fail("Этот подарок не продаётся за звёзды");
    if(((await giftLeft(env))[k]||0)<=0)fail("Тираж «"+G.n+"» закончился");
    return {item,stars:G.stars,title:"Подарок «"+G.n+"»",desc:"Подарок «"+G.n+"» ("+GR[G.r].toLowerCase()+", тираж "+G.run+"). Поставь на витрину или подари другу",data:{k}}}
  if(item==="vip"){const t=Math.max(1,Math.min(3,p.t|0)),V=VIP_T[t];return {item,stars:V.stars,title:V.n+" · "+V.days+" дн.",desc:V.ic+" "+V.n+" на "+V.days+" дней: "+V.sp+" прокруток каждые 4 часа вместо "+SPINS_MAX+", +"+V.ex+" пакетов обмена рун в день, "+VIP_CAP+" мест в коллекции, корона у ника",data:{t}}}
  if(item==="pass"){const now=Date.now(),sn=passSeason(now),u=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(uid).first();let st={};try{st=JSON.parse((u&&u.state)||"{}")}catch(e){}
    if(st.pass&&st.pass.s===sn&&st.pass.prem===sn)fail("Пропуск этого сезона уже твой");if(passEnd(sn)-now<36e5)fail("Сезон вот-вот закончится — купи пропуск следующего");
    const T=passTheme(sn);return {item,stars:PASS.stars,title:"Пропуск: "+T.n,desc:T.ic+" Боевой пропуск «"+T.n+"»: награды всех 30 уровней — прокрутки, руны, монеты, эпическая и 2 легендарные карточки, титул и рамка сезона",data:{s:sn}}}
  if(item==="slots"){const u=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(uid).first();let st={};try{st=JSON.parse((u&&u.state)||"{}")}catch(e){}
    if((st.capS||0)>=SLOT_STAR.max)fail("Больше расширять нельзя: у тебя уже максимум места");
    return {item,stars:SLOT_STAR.stars,title:"+"+SLOT_STAR.n+" мест в коллекции",desc:"📦 +"+SLOT_STAR.n+" мест для карточек в коллекции «Воинов Эпох» навсегда. Покупать можно сколько угодно раз",data:{}}}
  if(item==="dg"){const k=String(p.k||""),K=DG_CHEST[k],X=DG_SHOP[k];if(!(K&&K.stars)&&!X)fail("Нет такого товара");
    const u=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(uid).first();let st={};try{st=JSON.parse((u&&u.state)||"{}")}catch(e){}if(!st.dg)fail("Сначала нужен дракон");
    if(K&&(st.dg.inv||[]).length>=DG.invMax)fail("Сумка дракона полная. Разбери лишнее на чешую");
    const t=K?K.n:X.n;return {item,stars:K?K.stars:X.stars,title:("🐉 "+t).slice(0,32),desc:K?"Снаряжение для дракона: "+DG_R[K.p.findIndex(x=>x>0)].n.toLowerCase()+" и выше"+(k==="div"?", шанс 10% на божественное":"")+" + "+K.bonus+" чешуи":k==="apple"?"3 золотых яблока: +2 500 опыта дракону каждое":"Ритуал перерождения: новая порода дракона — редкая или выше",data:{k}}}
  if(item==="dgskin"){const k=String(p.k||""),K=DG_SKIN[k];if(!K)fail("Нет такого облика");if(K.until&&Date.now()>K.until)fail("Облик «"+K.n+"» больше не продаётся");
    const u=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(uid).first();let st={};try{st=JSON.parse((u&&u.state)||"{}")}catch(e){}if(!st.dg)fail("Сначала нужен дракон");if((st.dg.skins||[]).includes(k))fail("Этот облик уже твой");
    return {item,stars:K.stars,title:("🐉 Облик «"+K.n+"»").slice(0,32),desc:K.ic+" Облик дракона «"+K.n+"» навсегда: "+K.d,data:{k}}}
  if(item==="title"){const k=String(p.k||""),T=TITLES[k];if(!T||!T.stars)fail("Нет такого титула");
    const u=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(uid).first();let own=[];try{own=JSON.parse(u&&u.state||"{}").titles||[]}catch(e){}if(own.includes(k))fail("Этот титул уже твой");
    if(T.month&&await titleLeft(env,k,except)<=0)fail("Места «"+T.n+"» на этот месяц закончились. Новые — 1-го числа");
    return {item,stars:T.stars,title:"Титул «"+T.n+"»",desc:k==="author"?"✍️ Соавтор игры: титул навсегда + твою идею добавим в «Воинов Эпох» (в пределах разумного). Не получится реализовать — вернём звёзды":T.ic+" Титул «"+T.n+"» рядом с ником навсегда: в топах, чате, лагере и на арене",data:{k}}}
  if(item==="cos"){const t=p.t==="pbg"?"pbg":"dfx",L=t==="pbg"?PBG:DFX,k=String(p.k||""),K=L[k];if(!K)fail("Нет такого");
    const u=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(uid).first();let st={};try{st=JSON.parse((u&&u.state)||"{}")}catch(e){}if((st[t]||[]).includes(k))fail("Уже твоё");
    return {item,stars:K.stars,title:(K.ic+" "+(t==="pbg"?"Фон":"Анимация")+" «"+K.n+"»").slice(0,32),desc:t==="pbg"?"Анимированный фон «"+K.n+"» твоего профиля и витрины навсегда — его видят все, кто к тебе заходит":"Своя анимация выпадения карточки «"+K.n+"» навсегда: каждый раз, когда ты открываешь карточку",data:{t,k}}}
  if(item==="present"){const w=String(p.w||""),W=PRESENT[w];if(!W)fail("Такое подарить нельзя");const to=await trUser(env,p);if(!to)fail("Игрок с таким ником не найден");if(to.id===uid)fail("Себе подарить нельзя — купи обычным способом");
    const u=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(to.id).first();let st={};try{st=JSON.parse((u&&u.state)||"{}")}catch(e){}
    let stars;if(w==="vip")stars=VIP_T[1].stars;else if(SHOP[w])stars=SHOP[w].stars;else{const [c,k]=w.split(":"),L=c==="t"?TITLES:c==="d"?DFX:PBG,own=c==="t"?st.titles:c==="d"?st.dfx:st.pbg;if((own||[]).includes(k))fail("У "+to.name+" это уже есть — выбери другой подарок");stars=L[k].stars}
    return {item,stars,title:("🎁 "+W.n+" для "+to.name).slice(0,32),desc:"Подарок игроку "+to.name+": "+W.ic+" "+W.n+". Он получит его сразу и узнает, что это от тебя",data:{to:to.id,w,tn:to.name}}}
  if(item==="mflag"){const k=String(p.k||""),F=MFLAG[k];if(!F||!F.stars)fail("Нет такого флага");const u=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(uid).first();let st={};try{st=JSON.parse((u&&u.state)||"{}")}catch(e){}
    if((st.mflags||[]).includes(k))fail("Этот флаг уже твой");return {item,stars:F.stars,title:F.ic+" "+F.n,desc:F.n+" над твоими регионами на карте мира — навсегда"+(k==="photo"?". Фото проходит проверку модератором":""),data:{k}}}
  if(item==="eshop"){const u=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(uid).first();let st={};try{st=JSON.parse((u&&u.state)||"{}")}catch(e){}const k=String(p.k||""),v=String(p.v||"");eshopCheck(st,k,v,Date.now());const I=ESHOP[k];
    return {item,stars:I.stars,title:I.ic+" "+I.n,desc:I.d.replace(/<[^>]+>/g,""),data:{k,v}}}
  if(item==="mpack"){const u=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(uid).first();let st={};try{st=JSON.parse((u&&u.state)||"{}")}catch(e){}const A=mapAtt(st,Date.now());
    if(A.packs>=MAP.packMax)fail("Сегодня больше нельзя — максимум "+MAP.packMax+" пакета в день");return {item,stars:MAP.packStars,title:"⚔️ +"+MAP.pack+" атаки",desc:"+"+MAP.pack+" атаки на карте мира сегодня",data:{}}}
  if(item==="mpass"){const u=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(uid).first();let st={};try{st=JSON.parse((u&&u.state)||"{}")}catch(e){}if(mapPass(st,Date.now()).prem)fail("Пропуск этого месяца уже твой");
    return {item,stars:MPASS.stars,title:"🎖 Пропуск завоевателя",desc:"Премиум-награды карты мира на весь месяц: прокрутки, руны, гарантированный эпик, легендарная карточка и «Флаг завоевателя»",data:{m:mapMon(Date.now())}}}
  if(item==="mstatue"){const rid=p.rid|0,r=await env.DB.prepare("SELECT statue FROM map_reg WHERE id=? AND owner=?").bind(rid,uid).first();if(!r)fail("Статую можно поставить только в своём регионе");if(r.statue)fail("Статуя здесь уже стоит");
    return {item,stars:MAP.statue,title:"🗿 Статуя: "+MAP_R[rid][0],desc:"Статуя твоего воина в регионе «"+MAP_R[rid][0]+"» — её видят все на карте, пока ты держишь регион",data:{rid}}}
  if(item==="bal"){const n=Math.floor(+p.n||0);if(!(n>=1&&n<=10000))fail("Сумма — от 1 до 10 000 ⭐");const promo=await topupBonus(env,uid,n),b=promo?.bonus||0,bn=await bonLeft(env,uid,n);
    return {item,stars:n,title:"⭐ Пополнение баланса",desc:"+"+n+" ⭐ на игровой баланс «Воинов Эпох»"+(b?" и ещё +"+b+" ⭐ бонусом по промокоду (×"+promo.xmul+")":"")+(bn?" и +"+bn+" ⭐ в подарок по промокоду":"")+". Тратятся на любые покупки в игре",data:{n}}}
  if(item==="support"){const n=Math.floor(+p.n||0);if(!(n>=SUP.min&&n<=SUP.max))fail("Сумма — от "+SUP.min+" до "+SUP.max+" ⭐");
    return {item,stars:n,title:"❤️ Поддержка проекта",desc:"Спасибо, что поддерживаешь «Воинов Эпох»! Звёзды идут на развитие игры: новых воинов, события и сервер. От "+SUP.title+" ⭐ — титул «Меценат» ❤️",data:{n}}}   /* n обязателен: при pre_checkout сумма проверяется ещё раз */
  if(item==="game_gift"){
    if(!except)fail("Копилка подарков закрыта");
    const n=Number(p.n);
    if(!Number.isSafeInteger(n)||n<GAME_GIFT.min)fail("Введи целую сумму от "+GAME_GIFT.min+" ⭐");
    return {item,stars:n,title:"🎁 Подарок игре",desc:"Добровольная поддержка «Воинов Эпох» без игровых наград. Спасибо, что помогаешь игре развиваться!",data:{n}};
  }
  if(item==="sday"){const d=await sdayFree(env,Date.now());if(!d)fail("Все дни на 2 месяца вперёд заняты");return {item,stars:SDAY.stars,title:"🌟 Звезда дня",desc:"Твой ник и самая дорогая карточка весь день на главной у всех игроков. Ближайший свободный день: "+d.split("-").reverse().join("."),data:{}}}
  if(item==="golem"){const f=p.forever?1:0;return {item,stars:f?GOLEM.f:GOLEM.w,title:"Каменный голем",desc:"Голем в лагере "+(f?"навсегда":"на "+GOLEM.days+" дней")+": энергии в 2 раза больше и она восстанавливается в 2 раза быстрее",data:{forever:f}}}
  if(item==="fx"){const k=String(p.fx||"");if(!NFX[k])fail("Нет такого эффекта");const f=p.forever?1:0;
    return {item,stars:f?NFX_PRICE.f:NFX_PRICE.m,title:"Ник «"+NFX[k]+"»",desc:"Переливающийся ник «"+NFX[k]+"» "+(f?"навсегда":"на "+NFX_DAYS+" дней")+": в топах, чате, лагере и на арене",data:{fx:k,forever:f}}}
  fail("Нет такого товара")}
/* титулы за ⭐ с лимитом в месяц (Соавтор) и очередь «Звезды дня» */
async function titleLeft(env,k,except){const T=TITLES[k],now=Date.now();if(!T.month)return 1e9;
  const n=((await env.DB.prepare("SELECT COUNT(*) AS n FROM payments WHERE item='title' AND json_extract(p,'$.k')=? AND month=? AND id<>? AND (status IN ('paid','done') OR (status='new' AND created>?))").bind(k,monthOf(now),except||0,now-PAY_HOLD).first())||{}).n||0;return Math.max(0,T.month-n)}
async function sdayFree(env,now){const L=new Set((await env.DB.prepare("SELECT d FROM sday WHERE d>=?").bind(dayOf(now)).all()).results.map(r=>r.d));
  for(let i=0;i<SDAY.ahead;i++){const d=dayOf(now+i*864e5);if(!L.has(d))return d}return null}
async function sdayNow(env){return cached("sday",60e3,async()=>{const r=await env.DB.prepare("SELECT s.uid,COALESCE(u.nick,u.name) AS name FROM sday s JOIN users u ON u.id=s.uid WHERE s.d=?").bind(dayOf(Date.now())).first();if(!r)return null;
  const c=await env.DB.prepare("SELECT * FROM cards WHERE owner=? ORDER BY v DESC LIMIT 1").bind(r.uid).first();return {uid:r.uid,name:r.name||"Игрок",card:c?pub(rowToCard(c)):null}})}
const fpProduct=item=>Object.hasOwn(FP_PRODUCTS,item)?FP_PRODUCTS[item]:null;
const FP_HOLD="(status IN ('paid','done','fp_refund') OR (status='new' AND created>?))";
async function fpLeft(env,item,except=0,now=Date.now()){
 const P=fpProduct(item);if(!P)return 0;
 const row=await env.DB.prepare("SELECT COUNT(*) AS n FROM payments WHERE item=? AND id<>? AND "+FP_HOLD)
  .bind(item,except,now-PAY_HOLD).first();
 return Math.max(0,P.run-(row?.n||0));
}
async function fpQuote(env,uid,item,except,now=Date.now()){
 const I=fpProduct(item);if(!I||!fpLive(now))fail("Витрина «Запретный тираж» закрыта");
 if(except){
  const P=await env.DB.prepare("SELECT created FROM payments WHERE id=? AND uid=? AND item=?").bind(except,uid,item).first();
  if(!P||P.created<=now-PAY_HOLD)fail("Резерв истёк. Открой витрину и создай новый счёт");
 }
 if(!await fpLeft(env,item,except,now))fail("Тираж разобран или зарезервирован. Проверь витрину позже");
 const buyer=I.signed?(await env.DB.prepare("SELECT nick FROM users WHERE id=?").bind(uid).first())?.nick:null;
 if(I.signed&&!buyer)fail("Выбери игровой ник перед покупкой именной карты");
 return {item,stars:I.stars,title:I.n,desc:"Гарантировано: "+I.heroes.map(h=>HEROES[h][0]+" — Ошибка печати").join(", ")+(I.frame?". Рамка «Сожжённая печать».":"."),data:{name:buyer||null}};
}
async function fpReserve(env,uid,I,now){
 if(!fpLive(now))fail("Продажа закончилась");
 const pack=fpProduct(I.item);
 const row=await env.DB.prepare(`INSERT INTO payments(uid,item,p,stars,status,month,created)
  SELECT ?,?,?,?,'new',?,? WHERE (SELECT COUNT(*) FROM payments WHERE item=? AND ${FP_HOLD})<? RETURNING id`)
  .bind(uid,I.item,JSON.stringify(I.data),I.stars,monthOf(now),now,I.item,now-PAY_HOLD,pack.run).first();
 if(!row)fail("Другие игроки только что зарезервировали тираж");
 return row;
}
async function fpRefund(env,P){
 const reason="Тираж разобран. Звёзды возвращены";
 if(P.charge==="bal"){
  await env.DB.batch([
   env.DB.prepare("UPDATE payments SET status='refund',res=? WHERE id=? AND status='paid'").bind(JSON.stringify({err:reason}),P.id),
   env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=? AND changes()=1").bind(P.stars,P.uid)
  ]);
  return;
 }
 if(P.status==="paid"){
  const stat=await env.DB.prepare("UPDATE payments SET status='fp_refund' WHERE id=? AND status='paid'").bind(P.id).run();
  if(!stat.meta.changes)return;
 }
 if(!/^sim/.test(P.charge||"")){
  const r=await tgApi(env,"refundStarPayment",{user_id:P.uid,telegram_payment_charge_id:P.charge});
  if(!r.ok&&!/already.refund|charge_already_refunded/i.test(r.description||""))return;
 }
 await env.DB.prepare("UPDATE payments SET status='refund',res=? WHERE id=? AND status='fp_refund'").bind(JSON.stringify({err:reason}),P.id).run();
}
const fpApplying=new Set();
async function fpApply(env,P){
 const I=fpProduct(P.item);if(!I||fpApplying.has(P.id))return;
 fpApplying.add(P.id);
 try{
  if(P.status==="fp_refund")return await fpRefund(env,P);
  const data=JSON.parse(P.p||"{}"),how="fp:"+P.id;
  const lock="EXISTS(SELECT 1 FROM payments WHERE id=? AND status='done' AND res IS NULL)";
  const rows=[
   env.DB.prepare(`UPDATE payments SET status='done' WHERE id=? AND status='paid'
    AND (SELECT COUNT(*) FROM payments WHERE item=? AND status='done')<?`).bind(P.id,P.item,I.run)
  ];
  for(const h of I.heroes){
   const H=HEROES[h],serial="ЗТ-"+String(h-FP_FIRST+1).padStart(2,"0")+"-";
   rows.push(env.DB.prepare(`INSERT INTO cards(owner,h,f,no,sn,nice,hue,v,stats,created,how,nick)
    SELECT ?,?,4,n,?||printf('%03d',n),1,?,?,?,?,?,?
    FROM (SELECT COUNT(*) AS n FROM payments WHERE item=? AND status='done') WHERE ${lock}`)
    .bind(P.uid,h,serial,H[4].hue,1800000+I.stars*400,JSON.stringify(H[4].fpStats),P.paid||Date.now(),how,I.signed?data.name:null,P.item,P.id));
  }
  if(I.frame)rows.push(env.DB.prepare(`UPDATE users SET state=json_insert(
   CASE WHEN json_type(state,'$.frames')='array' THEN state ELSE json_set(state,'$.frames',json('[]')) END,
   '$.frames[#]',?),ver=ver+1 WHERE id=? AND ${lock}
   AND NOT EXISTS(SELECT 1 FROM json_each(state,'$.frames') WHERE value=?)`).bind(I.frame,P.uid,P.id,I.frame));
  rows.push(env.DB.prepare(`UPDATE payments SET res=(SELECT json_object('cards',json_group_array(json_object(
   'id',id,'h',h,'f',f,'no',no,'sn',sn,'hue',hue,'v',v,'stats',json(stats),'xp',xp,'wins',wins,'stars',stars,'nick',nick))) FROM cards WHERE how=? AND owner=?)
   WHERE id=? AND status='done' AND res IS NULL`).bind(how,P.uid,P.id));
  const rs=await env.DB.batch(rows);
  if(!rs[0].meta.changes){
   const current=await env.DB.prepare("SELECT status FROM payments WHERE id=?").bind(P.id).first();
   if(current?.status==="paid")await fpRefund(env,P);
   return;
  }
  delete topCache.prints;delete topCache.donors;
  try{await trackDon(env,P)}catch(e){console.error("fp donation",e)}
  await notify(env,P.uid,"🎴 "+I.n+" — покупка получена. Карты уже в коллекции!","Открыть игру");
 }finally{fpApplying.delete(P.id)}
}
async function fpState(env,now=Date.now()){
 const left={};
 for(const id of Object.keys(FP_PRODUCTS))left[id]=fpLive(now)?await fpLeft(env,id,0,now):0;
 return {now,start:FP_START,end:FP_END,left};
}
const FP_BLAST={
 id:"forbidden-print-20261204",photo:"event-assets/forbidden-print-2026-12-04.jpg",btn:"🖨 Открыть витрину",url:"https://t.me/VoinyEpohBot?startapp=forbidden",
 chan:"🖨 ЗАПРЕТНЫЙ ТИРАЖ ОТКРЫТ!\n\nТолько до полуночи по Минску. Все карты — «Ошибки печати».\n\n❄️ Морозный Инквизитор — 1 999 ⭐ · 10 карт\n🌘 Палач Затмения — 3 499 ⭐ · 5 карт\n🔑 Именной Последний Ключник — 5 999 ⭐ · 1 карта\n\n🎁 Сундук двойного оттиска — 4 499 ⭐ · 3 штуки\n🔥 Сундук сожжённой печати — 7 999 ⭐ · 1 штука\n\nВ каждом сундуке две заранее известные карты. На витрине можно посмотреть их характеристики. После полуночи новые экземпляры больше не выпускаются.",
};
FP_BLAST.dm=FP_BLAST.chan;
let fpBlastBusy=false;
async function fpBlast(env){
 if(fpBlastBusy||!fpLive(Date.now()))return;
 fpBlastBusy=true;try{await blastRun(env,FP_BLAST)}finally{fpBlastBusy=false}
}

async function invoice(env,me,p){const I=await payItem(env,me.id,p),now=Date.now();
  const row=fpProduct(I.item)?await fpReserve(env,me.id,I,now):await env.DB.prepare("INSERT INTO payments(uid,item,p,stars,status,month,created) VALUES(?,?,?,?,'new',?,?) RETURNING id").bind(me.id,I.item,JSON.stringify(I.data),I.stars,monthOf(now),now).first();
  const pid=row.id;if(env.PAY_SIM==="1")return {pid,sim:1,stars:I.stars};
  const r=await tgApi(env,"createInvoiceLink",{title:I.title.slice(0,32),description:I.desc.slice(0,255),payload:"p"+pid,currency:"XTR",prices:[{label:I.title.slice(0,32),amount:I.stars}]});
  if(!r||!r.ok){console.error("invoice",r);
    if(I.item==="game_gift"&&/CURRENCY_TOTAL_AMOUNT_INVALID|STARS_INVOICE_INVALID|price.*(?:too big|invalid)|amount.*(?:too big|invalid)/i.test(r?.description||""))fail("Telegram не принял эту сумму. Попробуй ввести меньшую");
    fail("Telegram не создал счёт. Попробуй через минуту")}
  return {pid,link:r.result,stars:I.stars}}
async function preCheckout(env,q){let err="";
  try{const m=/^p(\d+)$/.exec(q.invoice_payload||""),P=m?await env.DB.prepare("SELECT * FROM payments WHERE id=?").bind(+m[1]).first():null;
    if(!P||P.uid!==q.from.id||P.status!=="new"||q.currency!=="XTR"||q.total_amount!==P.stars)fail("Счёт устарел. Открой Сокровищницу и попробуй заново");
    await payItem(env,P.uid,Object.assign({item:P.item},JSON.parse(P.p||"{}")),P.id)}
  catch(e){err=e instanceof GameError?e.message:"Не получилось, попробуй ещё раз"}
  return tgApi(env,"answerPreCheckoutQuery",err?{pre_checkout_query_id:q.id,ok:false,error_message:err}:{pre_checkout_query_id:q.id,ok:true})}
async function paidUpdate(env,uid,sp){const m=/^p(\d+)$/.exec(sp.invoice_payload||"");if(!m)return;
  const P=await env.DB.prepare("SELECT * FROM payments WHERE id=?").bind(+m[1]).first();if(!P)return;
  const r=await env.DB.prepare("UPDATE payments SET status='paid',charge=?,paid=? WHERE id=? AND status='new'").bind(String(sp.telegram_payment_charge_id||""),Date.now(),P.id).run();
  if(r.meta.changes!==1)return;   // уже обработан
  if(P.uid!==uid||sp.currency!=="XTR"||sp.total_amount!==P.stars)return payRefund(env,Object.assign(P,{charge:sp.telegram_payment_charge_id,uid}),"Сумма не совпала со счётом");
  await payApply(env,P.id)}
async function payRefund(env,P,msg){
  const bal=String(P.charge||"")==="bal";
  if(bal)await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(P.stars,P.uid).run();
  else if(!/^sim/.test(String(P.charge||"")))await tgApi(env,"refundStarPayment",{user_id:P.uid,telegram_payment_charge_id:P.charge});
  await env.DB.prepare("UPDATE payments SET status='refund',res=? WHERE id=?").bind(JSON.stringify({err:msg}),P.id).run();
  await notify(env,P.uid,"↩️ "+msg+"\n\nЗвёзды ("+P.stars+" ⭐) вернулись "+(bal?"на игровой баланс.":"на твой счёт."),"🏪 Сокровищница",PAGE+"?shop=1")}
async function payApply(env,pid){const P=await env.DB.prepare("SELECT * FROM payments WHERE id=?").bind(pid).first();if(!P||!["paid","er_refund","fp_refund"].includes(P.status))return;
  if(fpProduct(P.item))return fpApply(env,P);
  if(P.item==="er_sponsor")return epochRiftPayApply(env,P);
  if(P.item==="game_gift"){
    const res={n:P.stars};
    const done=await env.DB.prepare("UPDATE payments SET status='done',res=? WHERE id=? AND status='paid'").bind(JSON.stringify(res),P.id).run();
    if(done.meta.changes===1){
      delete topCache.gameGift;
      await notify(env,P.uid,"🎁 Спасибо за подарок игре — "+P.stars+" ⭐!","🎴 Открыть игру");
    }
    return;
  }
  if(P.item==="kncos"){const d=JSON.parse(P.p||"{}"),C=KN_COS[d.k];const to=d.to||P.uid,now=Date.now();
   const done=await env.DB.prepare("UPDATE payments SET status='done',res=? WHERE id=? AND status='paid'").bind(JSON.stringify({k:d.k,to}),P.id).run();if(done.meta.changes!==1)return;
   if(C.kind==="fw"){const nm=await nameOf(env,P.uid);await kvSet(env,"kn_fw",{id:P.id,name:nm,until:now+15*6e4});delete topCache.knalley}
   else if(C.kind==="statue"){await knUser(env,to);await env.DB.prepare("INSERT INTO kn_statues(uid,until) VALUES(?,?)").bind(to,now+7*864e5).run();delete topCache.knalley}
   else for(const k of (C.kind==="bundle"?C.items:[d.k]))await env.DB.prepare("INSERT OR IGNORE INTO kn_cos(uid,k,from_uid,t) VALUES(?,?,?,?)").bind(to,k,P.uid===to?null:P.uid,now).run();
   if(to!==P.uid)await notify(env,to,"🎁 "+(await nameOf(env,P.uid))+" подарил тебе «"+C.n+"» для рыцаря! Открой «Рыцарь» → «Витрина»").catch(()=>{});
   return}
  const d=JSON.parse(P.p||"{}"),I=SHOP[P.item];let res,msg="";
  if(String(P.item).startsWith("tower_")){
    const u=await env.DB.prepare("SELECT COALESCE(nick,name) AS n FROM users WHERE id=?").bind(P.uid).first();
    const r=await doAction(env,{id:P.uid,name:(u&&u.n)||"Игрок"},"tower_grant",{kind:P.item},{grant:true});
    const done=await env.DB.prepare("UPDATE payments SET status='done',res=? WHERE id=? AND status='paid'").bind(JSON.stringify(r.res||{}),P.id).run();
    if(done.meta.changes===1){
      const txt=P.item==="tower_key"?"🔑 Ключ Башни куплен: +1 забег.":P.item==="tower_set"?"🛡 Набор Стража куплен: +2 забега и карта.":"👑 Пропуск Башни на 7 дней активирован.";
      try{await notify(env,P.uid,txt,"🏰 Башня",PAGE+"?tower=1")}catch(e){}
    }
    return;
  }
  try{
    if(I&&I.manual){res={manual:1};msg="👑 Ты купил «Карточку твоей мечты»! Это была шутка… но мы держим слово. Напиши @voinyepohbotadmn: какого героя нарисовать и какой номер поставить. Карточка будет только у тебя.";
      const u=await env.DB.prepare("SELECT COALESCE(nick,name) AS n FROM users WHERE id=?").bind(P.uid).first();
      for(const a of ADMINS)await notify(env,a,"💰 КУПИЛИ «Карточку мечты» за 5000 ⭐! Игрок "+((u&&u.n)||"?")+" (id "+P.uid+"). Ему сказано написать в @voinyepohbotadmn.","⚔️ Открыть")}
    else if(I){if(I.month){const n=((await env.DB.prepare("SELECT COUNT(*) AS n FROM payments WHERE item=? AND month=? AND status IN ('paid','done') AND id<?").bind(P.item,P.month,P.id).first())||{}).n||0;
        if(n>=I.month)fail("Мифические сундуки этого месяца раскупили на секунду раньше")}
      if(I.tsp){const T=await curTour(env),cur=await kvGet(env,"tsp:"+T.id);if(T.id!==d.tid||T.phase!=="reg")fail("Турнир уже начался");if(cur&&cur.uid)fail("Турнир уже назван в честь другого игрока");
        const u0=await env.DB.prepare("SELECT COALESCE(nick,name) AS n FROM users WHERE id=?").bind(P.uid).first(),nm=(u0&&u0.n)||"Игрок";await kvSet(env,"tsp:"+T.id,{uid:P.uid,name:nm,t:Date.now()});msg="🏆 Субботний турнир пройдёт в твою честь! Призы увеличены за счёт игры. Удачи в сетке!";
        try{const when=new Date(T.start).toLocaleString("ru-RU",{weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit",timeZone:"Europe/Minsk"});await tgApi(env,"sendMessage",{chat_id:CHANNEL,text:"🏆 ТУРНИР ИМЕНИ "+nm.toUpperCase()+"!\n\nСубботний турнир ("+when+") пройдёт в честь игрока "+nm+" 👑\nК обычным призам игра добавляет: 🥇 +300 ⭐ · 🥈 +150 ⭐ · 🥉 +50 ⭐\n\nРегистрация открыта 👉 @VoinyEpohBot",reply_markup:{inline_keyboard:[[{text:"🏆 Участвовать",url:"https://t.me/VoinyEpohBot"}]]}})}catch(e){}
        try{for(const x of (await env.DB.prepare("SELECT uid FROM tour_players WHERE tour=?").bind(T.id).all()).results)if(x.uid!==P.uid)await notify(env,x.uid,"🏆 Турнир, в котором ты участвуешь, теперь — Турнир имени "+nm+"! Игра увеличила призы: 🥇 +300 ⭐ · 🥈 +150 ⭐ · 🥉 +50 ⭐","⚔️ Открыть игру")}catch(e){}
        try{await hypeAdd(env,P.uid,"🏆 назвал субботний турнир своим именем",1)}catch(e){}}
      if(I.motto)msg="💬 Фраза в профиле обновлена!";
      if(I.dia30){const T=(await kvGet(env,"dia_tmp"))||{},nw=Date.now();T[P.uid]=Math.max(nw,T[P.uid]||0)+30*864e5;await kvSet(env,"dia_tmp",T);delete topCache.diaU;msg="💎 Алмазный профиль включён на 30 дней!"}
      if(I.shelfx)msg="🏛 Витрина расширена: теперь 15 мест!";
      if(I.clad){const C=await env.DB.prepare("SELECT id,name,(SELECT COUNT(*) FROM users WHERE clan=clans.id) AS n FROM clans WHERE id=?").bind(d.clan).first();if(!C)fail("Клан не найден");
        const cur=await kvGet(env,"hype_ad"),st0=cur&&cur.clan===C.id&&cur.until>Date.now()?cur.until:Date.now();await kvSet(env,"hype_ad",{clan:C.id,name:C.name,n:C.n,until:st0+36e5,uid:P.uid});delete CACHE_HYPE.v;msg="📣 Клан «"+C.name+"» закреплён в ленте LIVE на 1 час!"}
      if(I.myst)msg="🎁 Сундук-загадка открыт — выбери один из трёх призов в игре!";
      if(I.fan){const H=HEROES.findIndex(x=>x[4].fan),u0=await env.DB.prepare("SELECT COALESCE(nick,name) AS n FROM users WHERE id=?").bind(P.uid).first(),nm=(u0&&u0.n)||"Игрок";
        const no=(((await env.DB.prepare("SELECT COUNT(*) AS n FROM cards WHERE h=?").bind(H).first())||{}).n||0)+1;
        await env.DB.prepare("INSERT INTO cards(owner,h,f,no,sn,nice,hue,v,stats,xp,wins,stars,created,how) VALUES(?,?,9,?,?,1,45,?,?,0,0,5,?,'fan')").bind(P.uid,H,no,"ФАН"+String(no).padStart(3,"0"),5000000,JSON.stringify([1000,1000,1000,1000,1000]),Date.now()).run();
        msg="👑 Ты — Фанат №"+no+" «Воинов Эпох»! Карта «Все Воины Эпох» с подписью создателя уже в твоей коллекции.\n\n🎁 А ещё тебя ждёт СЕКРЕТНЫЙ ПОДАРОК лично от создателя игры — администратор @voinyepohbotadmn напишет тебе в Telegram в течение 24 часов.";
        for(const a of ADMINS)try{await notify(env,a,"👑 НАБОР ФАНАТА №"+no+" куплен!\n\nИгрок: "+nm+" (id "+P.uid+")\n\n🎁 Напиши ему насчёт секретного подарка: tg://user?id="+P.uid,"⚔️ Открыть")}catch(e){}
        try{await hypeAdd(env,P.uid,"👑 стал ФАНАТОМ №"+no+" «Воинов Эпох»",1)}catch(e){}
        try{await tgApi(env,"sendMessage",{chat_id:CHANNEL,text:"👑 У «Воинов Эпох» новый ФАНАТ №"+no+" — "+nm+"!\n\nОн получает именную карту «Все Воины Эпох» с подписью создателя — у каждого фаната свой номер, навсегда 🔥\n🎁 А ещё — секретный подарок лично от создателя игры\n\nСпасибо за поддержку! 🙏\n👉 @VoinyEpohBot"})}catch(e){}}
      if(I.chpin){const u0=await env.DB.prepare("SELECT nick FROM users WHERE id=?").bind(P.uid).first(),cur=await kvGet(env,"chat_pin");const st0=cur&&cur.until&&cur.until>Date.now()&&cur.uid===P.uid?cur.until:Date.now();
        await kvSet(env,"chat_pin",{id:0,uid:P.uid,name:(u0&&u0.nick)||"Игрок",text:String(d.text||""),t:Date.now(),until:st0+36e5,paid:1});delete topCache.chatpin;msg="📌 Твоё объявление закреплено в чате на 1 час!"}
      if(I.dia){const L=(await kvGet(env,"dia_ids"))||[];if(!L.includes(P.uid)){L.push(P.uid);await kvSet(env,"dia_ids",L)}delete topCache.diaU;msg="💎 Алмазный профиль твой — навсегда! Ник сияет в топе, чате и профиле.";
        try{const u0=await env.DB.prepare("SELECT COALESCE(nick,name) AS n FROM users WHERE id=?").bind(P.uid).first();await hypeAdd(env,P.uid,"💎 получил АЛМАЗНЫЙ профиль",1)}catch(e){}}
      if(I.lott){const D=lotDay(P.created||Date.now());if(Date.now()>D.end+2*6e4)fail("Лотерея уже разыграна");if((await lotMine(env,P.uid,D,P.id))+(d.n||1)>LOT.max)fail("Больше "+LOT.max+" билетов в день нельзя");msg="🎟 Билеты лотереи куплены: "+(d.n||1)+" шт. Розыгрыш банка сегодня в 22:00 — удачи! Если не выиграешь, получишь сундуки на сумму билетов 🎁"}
      const u=await env.DB.prepare("SELECT name FROM users WHERE id=?").bind(P.uid).first();if(!u)fail("Игрок не найден");
      res=(await doAction(env,{id:P.uid,name:u.name||"Игрок"},"grant",Object.assign({},d,{item:P.item,pid:P.id}),{grant:true})).res;delete res.events;
      if(I.promo){const B=PROMO_BOX[pick(PROMO_BOX.map(x=>x.w))];let code="";for(let i=0;i<20;i++){const b=new Uint32Array(1);crypto.getRandomValues(b);code="ЭПОХ"+String(b[0]%1e6).padStart(6,"0");if(!(await env.DB.prepare("SELECT 1 FROM promo WHERE code=?").bind(code).first()))break}
        await env.DB.prepare("INSERT INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin) VALUES(?,?,0,1,?,?,0,0,?,?)").bind(code,B.sp||0,Date.now()+14*864e5,Date.now(),B.bon||0,B.bmin||0).run();
        const what=B.sp?"+"+B.sp+" прокруток":"+"+B.bon+" ⭐ к пополнению от "+B.bmin+" ⭐";res.promo={code,what,big:B.bon>=300||B.sp>=20?1:0};
        if(B.bon>=1000)try{await hypeAdd(env,P.uid,"🎟 выбил промокод на +1000 ⭐ из сундука!",1)}catch(e){}
        try{await notify(env,P.uid,"🎟 Твой промокод из сундука: "+code+"\n\nВнутри: "+what+". Действует 14 дней, активировать может 1 человек — себе или другу 🎁","🎟 Ввести код",PAGE+"?promo=1")}catch(e){}}
      msg="🎁 «"+I.n+"» открыт! "+(res.promo?"🎟 Промокод "+res.promo.code+" ("+res.promo.what+") — он же пришёл тебе в бот. ":"")+(res.cards&&res.cards.length?"Внутри "+res.cards.length+" "+(res.cards.some(c=>c.part)?"карточек и половинок":"карточек")+", ":"")+(res.sp?"+"+res.sp+" прокруток. ":"")+(res.cash?"+"+Number(res.cash).toLocaleString("ru")+" 🪙. ":"")+(res.note?res.note+" ":"")+"Всё уже в игре."+
        (res.cards&&res.cards.length?"\n\n🎴 Выпали:\n"+lootCardNames(res.cards):"");
      if(I.clanb)try{const cu=await env.DB.prepare("SELECT clan,COALESCE(nick,name) AS n FROM users WHERE id=?").bind(P.uid).first();if(cu&&cu.clan){const mem=(await clanMembers(env,cu.clan)).filter(m=>m.id!==P.uid);
        for(const m of mem){try{await doAction(env,{id:m.id,name:m.name},"grant",{item:"clsp",pid:"cl:"+P.id+":"+m.id},{grant:true});await notify(env,m.id,"🛡 "+cu.n+" открыл Сундук клана — тебе +5 прокруток!","🎴 Крутить")}catch(e){}}msg+=" 🛡 Соклановцы получили по +5 прокруток ("+mem.length+")."}else msg+=" (Ты не в клане — бонус соклановцам некому отдать.)"}catch(e){console.error("clanb",e&&e.message)}}
    else if(P.item==="num"){const c=await env.DB.prepare("SELECT id,h,sn FROM cards WHERE id=? AND owner=?").bind(d.card,P.uid).first();if(!c)fail("Карточка больше не у тебя, номер не поставлен");if(HEROES[c.h]?.[4]?.fp)fail("Серийный номер Запретного тиража закреплён за картой");if(HEROES[c.h]?.[4]?.towerChamp)fail("Номер чемпионской карты нельзя менять");
      let r;try{r=await env.DB.prepare("UPDATE cards SET sn=?,nice=2 WHERE id=? AND owner=?").bind(d.sn,c.id,P.uid).run()}catch(e){if(/UNIQUE/i.test(String(e&&e.message||e)))fail("Номер "+fmtSn(d.sn)+" успели занять");throw e}
      if(r.meta.changes!==1)fail("Карточка больше не у тебя, номер не поставлен");res={card:c.id,sn:d.sn,old:c.sn};msg="✍️ Готово! Теперь у твоей карточки номер "+fmtSn(d.sn)+"."}
    else if(P.item==="gift"){const g=await giftMint(env,P.uid,d.k,"star");if(!g)fail("Тираж «"+GIFTS[d.k].n+"» закончился на секунду раньше");
      res={gift:g};msg="🎁 Подарок «"+GIFTS[d.k].n+"» № "+g.no+" из "+GIFTS[d.k].run+" твой! Поставь его на витрину или подари другу."}
    else if(P.item==="vip"){const now=Date.now(),V=VIP_T[d.t],u=await env.DB.prepare("SELECT vip_until,vip_t FROM users WHERE id=?").bind(P.uid).first()||{};
      const act=(u.vip_until||0)>now,until=Math.max(now,u.vip_until||0)+V.days*864e5,t=act?Math.max(u.vip_t||1,d.t):d.t;
      await env.DB.prepare("UPDATE users SET vip_until=?,vip_t=? WHERE id=?").bind(until,t,P.uid).run();
      res={until,t};msg=VIP_T[t].ic+" "+VIP_T[t].n+" до "+new Date(until+TZ).toISOString().slice(0,10).split("-").reverse().join(".")+"! Теперь "+VIP_T[t].sp+" прокруток каждые 4 часа."}
    else if(P.item==="pass"){const u=await env.DB.prepare("SELECT name FROM users WHERE id=?").bind(P.uid).first();if(!u)fail("Игрок не найден");
      res=(await doAction(env,{id:P.uid,name:u.name||"Игрок"},"pass_grant",{s:d.s},{grant:true})).res;delete res.events;msg="🎖 Боевой пропуск «"+passTheme(d.s).n+"» открыт! Забирай награды всех пройденных уровней во вкладке «Пропуск»."}
    else if(P.item==="dg"){const u=await env.DB.prepare("SELECT name FROM users WHERE id=?").bind(P.uid).first();if(!u)fail("Игрок не найден");
      res=(await doAction(env,{id:P.uid,name:u.name||"Игрок"},"dg_grant",{k:d.k,pid:P.id},{grant:true})).res;delete res.events;
      msg=res.item?"🐉 "+DG_CHEST[d.k].n+": "+DG_R[res.item.r].n.toLowerCase()+" «"+dgItemName(res.item)+"» + "+res.sh+" чешуи!":d.k==="apple"?"🍏 Золотые яблоки уже у дракона!":"🔮 Ритуал совершён: твой дракон переродился — "+DG_BREED[res.b].n.toLowerCase()+"!"}
    else if(P.item==="slots"){const u=await env.DB.prepare("SELECT name FROM users WHERE id=?").bind(P.uid).first();if(!u)fail("Игрок не найден");
      res=(await doAction(env,{id:P.uid,name:u.name||"Игрок"},"slots_grant",{pid:P.id},{grant:true})).res;delete res.events;msg="📦 +"+SLOT_STAR.n+" мест в коллекции! Теперь влезает "+res.cap+" карточек."}
    else if(P.item==="dgskin"){const u=await env.DB.prepare("SELECT name FROM users WHERE id=?").bind(P.uid).first();if(!u)fail("Игрок не найден");
      res=(await doAction(env,{id:P.uid,name:u.name||"Игрок"},"dg_skin_grant",{k:d.k},{grant:true})).res;delete res.events;msg=DG_SKIN[d.k].ic+" Облик «"+DG_SKIN[d.k].n+"» надет на твоего дракона! Им можно похвастаться в топе драконов и на арене."}
    else if(P.item==="title"){const T=TITLES[d.k],u=await env.DB.prepare("SELECT name,COALESCE(nick,name) AS n FROM users WHERE id=?").bind(P.uid).first();if(!u)fail("Игрок не найден");
      res=(await doAction(env,{id:P.uid,name:u.name||"Игрок"},"title_grant",{k:d.k},{grant:true})).res;delete res.events;
      await env.DB.prepare("UPDATE users SET title=? WHERE id=?").bind(d.k,P.uid).run();delete topCache.nfx;
      if(d.k==="author"){msg="✍️ Ты — Соавтор «Воинов Эпох»! Титул уже рядом с ником.\n\nТеперь напиши @voinyepohbotadmn свою идею: новый воин, событие, режим, предмет — что угодно в пределах разумного. Если реализовать не получится, вернём звёзды.";
        for(const a of ADMINS)await notify(env,a,"✍️ КУПИЛИ «Соавтора» за "+T.stars+" ⭐! Игрок "+(u.n||"?")+" (id "+P.uid+"). Ему сказано написать идею в @voinyepohbotadmn.","⚔️ Открыть")}
      else msg=T.ic+" Титул «"+T.n+"» твой навсегда! Его видят все рядом с твоим ником."}
    else if(P.item==="cos"){const u=await env.DB.prepare("SELECT name FROM users WHERE id=?").bind(P.uid).first();if(!u)fail("Игрок не найден");
      res=(await doAction(env,{id:P.uid,name:u.name||"Игрок"},"cos_grant",{t:d.t,k:d.k},{grant:true})).res;delete res.events;const K=(d.t==="pbg"?PBG:DFX)[d.k];
      msg=K.ic+" "+(d.t==="pbg"?"Фон «"+K.n+"» уже на твоём профиле!":"Анимация «"+K.n+"» включена — открой карточку и посмотри!")}
    else if(P.item==="present"){const u=await env.DB.prepare("SELECT name FROM users WHERE id=?").bind(d.to).first(),me=await env.DB.prepare("SELECT COALESCE(nick,name) AS n FROM users WHERE id=?").bind(P.uid).first();if(!u)fail("Игрок не найден");
      const to={id:d.to,name:u.name||"Игрок"},w=d.w;
      if(w==="vip"){const now=Date.now(),V=VIP_T[1],x=await env.DB.prepare("SELECT vip_until,vip_t FROM users WHERE id=?").bind(d.to).first()||{};const until=Math.max(now,x.vip_until||0)+V.days*864e5;
        await env.DB.prepare("UPDATE users SET vip_until=?,vip_t=MAX(COALESCE(vip_t,1),1) WHERE id=?").bind(until,d.to).run()}
      else if(SHOP[w]){const r=(await doAction(env,to,"grant",{item:w,pid:P.id},{grant:true})).res}
      else{const [c,k]=w.split(":");if(c==="t"){await doAction(env,to,"title_grant",{k,keep:1},{grant:true});await env.DB.prepare("UPDATE users SET title=? WHERE id=? AND (title IS NULL OR title='')").bind(k,d.to).run();delete topCache.nfx}
        else await doAction(env,to,"cos_grant",{t:c==="d"?"dfx":"pbg",k},{grant:true})}
      const fn=(me&&me.n)||"Друг";await doAction(env,to,"present_note",{f:fn,w},{grant:true});const W=PRESENT[w];res={to:d.to,tn:d.tn,w};
      msg="🎁 Подарок отправлен! "+d.tn+" получил "+W.ic+" "+W.n+" и узнает, что это от тебя.";
      await notify(env,d.to,"🎁 "+fn+" подарил тебе "+W.ic+" "+W.n+"!\n\nПодарок уже в игре — заходи посмотреть.","🎁 Открыть подарок")}
    else if(P.item==="eshop"){const u=await env.DB.prepare("SELECT name,COALESCE(nick,name) AS n FROM users WHERE id=?").bind(P.uid).first();if(!u)fail("Игрок не найден");
      res=(await doAction(env,{id:P.uid,name:u.name||"Игрок"},"eshop_grant",{k:d.k,v:d.v},{grant:true})).res;delete res.events;const I=ESHOP[d.k];
      if(d.k==="fw")await hypeAdd(env,P.uid,"🎆 запустил салют в честь своей Империи!",1);
      if(d.k==="regsh")await env.DB.prepare("UPDATE map_reg SET shield=MAX(shield,?)+? WHERE owner=? OR owner2=?").bind(Date.now(),4*36e5,P.uid,P.uid).run();
      msg=I.ic+" «"+I.n+"» — готово!"+(d.k==="trib2"&&res.extra?" Дань уже была собрана — доплатили ещё +"+res.extra+" 🪙":"")}
    else if(P.item==="mflag"||P.item==="mpack"||P.item==="mpass"){const u=await env.DB.prepare("SELECT name FROM users WHERE id=?").bind(P.uid).first();if(!u)fail("Игрок не найден");
      res=(await doAction(env,{id:P.uid,name:u.name||"Игрок"},P.item==="mflag"?"mflag_grant":P.item==="mpack"?"mpack_grant":"mpass_grant",d,{grant:true})).res;delete res.events;
      msg=P.item==="mflag"?MFLAG[d.k].ic+" «"+MFLAG[d.k].n+"» поднят над твоими регионами!"+(d.k==="photo"?" Загрузи фото на карте мира — после проверки оно появится на флаге.":""):P.item==="mpack"?"⚔️ +"+MAP.pack+" атаки на карте мира — вперёд!":"🎖 Пропуск завоевателя активирован! Забирай премиум-награды на карте мира."}
    else if(P.item==="mstatue"){const r=await env.DB.prepare("UPDATE map_reg SET statue=1 WHERE id=? AND owner=?").bind(d.rid,P.uid).run();if(r.meta.changes!==1)fail("Регион уже не твой — статую поставить нельзя");res={rid:d.rid};msg="🗿 Статуя твоего воина стоит в регионе «"+MAP_R[d.rid][0]+"» — её видят все!"}
    else if(P.item==="bal"){const n=d.n|0;let b=0;
      /* +N ⭐ сверху по промокоду: один раз, если пополнил до конца срока (оплата пришла чуть позже — всё равно засчитываем, срок проверяем по времени счёта) */
      const rb=await env.DB.prepare("SELECT code,bon FROM promo_uses WHERE uid=? AND bon>0 AND bon_until>? AND bmin<=? ORDER BY bon DESC LIMIT 1").bind(P.uid,Math.min(Date.now(),(P.t||P.created||Date.now())+36e5),n).first();
      let pg=null,pg2=0;if(rb){const u=await env.DB.prepare("UPDATE promo_uses SET bon=0 WHERE code=? AND uid=? AND bon>0").bind(rb.code,P.uid).run();let capOk=true;if(u.meta&&u.meta.changes===1&&BCAP[rb.code]){const k="bcap:"+rb.code,c=(await kvGet(env,k))||0;if(c>=BCAP[rb.code])capOk=false;else{await kvSet(env,k,c+1);if(c+1>=BCAP[rb.code])await env.DB.prepare("UPDATE promo SET off=1 WHERE code=?").bind(rb.code).run()}}if(u.meta&&u.meta.changes===1&&capOk){b+=rb.bon;if(rb.code===P150.code){try{await doAction(env,{id:P.uid,name:"Игрок"},"tour_prize",{sp:P150.sp},{tour:1});pg2=P150.sp}catch(e){}}if(rb.code===P300.code){for(const k of P300.gifts){try{pg=await giftMint(env,P.uid,k,"prize")}catch(e){}if(pg){pg=GIFTS[k].n;break}}}}}
      // Choose and consume one multiplier in the same transaction as the balance credit.
      const pick=TOPUP_PROMOS+" ORDER BY "+topupBonusSql+" DESC,xmul DESC,t,code LIMIT 1";
      const [done]=await env.DB.batch([
        env.DB.prepare("UPDATE payments SET status='done',res=json_object('n',?,'b',?+COALESCE((SELECT "+topupBonusSql+" "+pick+"),0),'promo',(SELECT code "+pick+")) WHERE id=? AND status='paid'")
          .bind(n,b,n,P.uid,n,P.uid,n,P.id),
        env.DB.prepare("UPDATE users SET star_bal=star_bal+?+(SELECT json_extract(res,'$.b') FROM payments WHERE id=?) WHERE id=? AND changes()=1").bind(n,P.id,P.uid),
        env.DB.prepare("UPDATE promo_uses SET x2d=1 WHERE uid=? AND code=(SELECT json_extract(res,'$.promo') FROM payments WHERE id=?) AND changes()=1").bind(P.uid,P.id)
      ]);
      if(!done.meta.changes)return;
      res=JSON.parse((await env.DB.prepare("SELECT res FROM payments WHERE id=?").bind(P.id).first()).res);
      b=res.b;
      msg="⭐ Баланс пополнен: +"+n+" ⭐"+(b?" и +"+b+" ⭐ в подарок по промокоду — итого "+(n+b)+" ⭐!":"!")+(pg2?"\n\n🎴 И +"+pg2+" прокруток карточек в подарок!":"")+(pg?"\n\n🎁 И NFT-подарок «"+pg+"» — уже в твоей коллекции подарков!":"")+"\n\nТрать на любые покупки в игре — при оплате выбирай «Оплатить с баланса».";
      try{await trackDon(env,P)}catch(e){console.error("trk",e&&e.message)}
      delete topCache.donors;
      await notify(env,P.uid,msg,"🎴 Открыть игру");return}
    else if(P.item==="support"){const u=await env.DB.prepare("SELECT name,COALESCE(nick,name) AS n FROM users WHERE id=?").bind(P.uid).first();if(!u)fail("Игрок не найден");
      const tot=(((await env.DB.prepare("SELECT SUM(stars) AS s FROM payments WHERE uid=? AND item='support' AND (status='done' OR id=?)").bind(P.uid,P.id).first())||{}).s)||0;let ttl=0;
      if(tot>=SUP.title){const g=(await doAction(env,{id:P.uid,name:u.name||"Игрок"},"title_grant",{k:"patron",keep:1},{grant:true})).res;ttl=g.newT?1:0;
        await env.DB.prepare("UPDATE users SET title=? WHERE id=? AND (title IS NULL OR title='')").bind("patron",P.uid).run();delete topCache.nfx}
      res={n:P.stars,tot,ttl};msg="❤️ Спасибо за поддержку — "+P.stars+" ⭐! Это правда помогает игре расти."+(ttl?"\n\nТеперь у тебя титул «Меценат» ❤️ — надеть его можно в «Титулах».":"");
      for(const a of ADMINS)await notify(env,a,"❤️ Поддержка проекта: "+P.stars+" ⭐ от "+(u.n||"?")+" (id "+P.uid+")","⚔️ Открыть")}
    else if(P.item==="sday"){let day=null;for(let i=0;i<3&&!day;i++){const f=await sdayFree(env,Date.now());if(!f)break;try{await env.DB.prepare("INSERT INTO sday(d,uid,pid,t) VALUES(?,?,?,?)").bind(f,P.uid,P.id,Date.now()).run();day=f}catch(e){}}
      if(!day)fail("Все дни на 2 месяца вперёд заняты");delete topCache.sday;res={d:day};const today=day===dayOf(Date.now());
      msg="🌟 Ты — Звезда дня "+(today?"прямо сейчас":day.split("-").reverse().join("."))+"! Весь день твой ник и самая дорогая карточка будут на главной у всех игроков."}
    else if(P.item==="golem"){const now=Date.now(),u=await env.DB.prepare("SELECT golem_until FROM users WHERE id=?").bind(P.uid).first()||{};
      const until=d.forever?9e15:Math.max(now,u.golem_until||0)+GOLEM.days*864e5;await env.DB.prepare("UPDATE users SET golem_until=MAX(golem_until,?) WHERE id=?").bind(until,P.uid).run();
      res={until};msg="🗿 Каменный голем в лагере "+(d.forever?"навсегда":"до "+new Date(until+TZ).toISOString().slice(0,10).split("-").reverse().join("."))+"! Энергии ×2 и восстанавливается в 2 раза быстрее."}
    else if(P.item==="fx"){const now=Date.now(),u=await env.DB.prepare("SELECT fx,fx_until FROM users WHERE id=?").bind(P.uid).first()||{};
      const until=d.forever?9e15:Math.max(now,u.fx===d.fx&&u.fx_until<9e15?u.fx_until:0)+NFX_DAYS*864e5;
      await env.DB.prepare("UPDATE users SET fx=?,fx_until=MAX(?,CASE WHEN fx=? THEN fx_until ELSE 0 END) WHERE id=?").bind(d.fx,until,d.fx,P.uid).run();delete topCache.nfx;
      res={fx:d.fx,until};msg="✨ Ник «"+NFX[d.fx]+"» включён "+(d.forever?"навсегда":"на "+NFX_DAYS+" дней")+"! Его видят все в топах, чате и на арене."}
    else fail("Нет такого товара")}
  catch(e){if(e instanceof GameError)return payRefund(env,P,e.message);throw e}   // другая ошибка: попробуем ещё раз в payTick
  const dn=await env.DB.prepare("UPDATE payments SET status='done',res=? WHERE id=? AND status='paid'").bind(JSON.stringify(res),P.id).run();
  if(dn.meta&&dn.meta.changes===1)try{await trackDon(env,P)}catch(e){console.error("trk",e&&e.message)}
  delete topCache.donors;delete topCache.nfx;delete topCache.shopcomp;delete topCache.shopones;
  await notify(env,P.uid,msg,"🎴 Открыть игру")}
/* оплата прошла, а выдача упала (сервер перезапускался): добиваем раз в 5 секунд. И один раз включаем платежи в вебхуке бота */
async function payTick(env){
  for(const r of (await env.DB.prepare("SELECT id FROM payments WHERE status IN ('paid','er_refund','fp_refund') AND paid<? LIMIT 3").bind(Date.now()-20e3).all()).results){try{await payApply(env,r.id)}catch(e){console.error("payment retry",r.id,e.message)}}
  if(!env.BOT_TOKEN||env.DEV==="1"||await cached("hookpay",600e3,()=>kvGet(env,"hook_pay_v4")))return;
  const w=await tgApi(env,"getWebhookInfo",{});if(!w.ok||!w.result||!w.result.url)return;
  const r=await tgApi(env,"setWebhook",{url:w.result.url,secret_token:await hookSecret(env),allowed_updates:["message","pre_checkout_query","message_reaction_count","poll_answer"]});
  if(r.ok){await kvSet(env,"hook_pay_v4",{t:Date.now()});delete topCache.hookpay}}
async function payStatus(env,me,p){const P=await env.DB.prepare("SELECT id,item,status,res FROM payments WHERE id=? AND uid=?").bind(p.pid|0,me.id).first();if(!P)fail("Нет такого счёта");
  return {pid:P.id,item:P.item,status:P.status,res:P.res?JSON.parse(P.res):null}}
/* топ донатеров месяца (без администраторов) и «Король Эпох» — первое место */
async function donors(env){return cached("donors",30e3,async()=>(await env.DB.prepare("SELECT p.uid,SUM(p.stars) AS s,COALESCE(u.nick,u.name) AS name FROM payments p JOIN users u ON u.id=p.uid WHERE p.month=? AND p.status='done' AND p.item<>'game_gift' AND COALESCE(p.charge,'')<>'bal' GROUP BY p.uid ORDER BY s DESC LIMIT 13").bind(monthOf(Date.now())).all()).results.filter(r=>!isAdmin(env,r.uid)).slice(0,10))}
async function nickFx(env){return cached("nfx",30e3,async()=>{const fx={};
  for(const r of (await env.DB.prepare("SELECT id,fx FROM users WHERE fx_until>? AND fx IS NOT NULL").bind(Date.now()).all()).results)fx[r.id]=r.fx;
  const ttl={};for(const r of (await env.DB.prepare("SELECT id,title FROM users WHERE title IS NOT NULL AND title<>'' LIMIT 1000").all()).results)ttl[r.id]=r.title;
  const d=await donors(env);return {nfx:fx,king:d.length?d[0].uid:0,ttl}})}
async function shopInfo(env,me){
  const comp=await cached("shopcomp",10e3,async()=>{const o={};for(const h of COMP)o[h]={l:0,r:0,full:0,e:[0,0,0]};
    for(const r of (await env.DB.prepare("SELECT h,f,part,COUNT(*) AS n FROM cards WHERE h>=? GROUP BY h,f,part").bind(NBASE).all()).results){const x=o[r.h];if(!x)continue;
      if(r.f===4)x.e[r.part|0]=1;else if(r.part===1)x.l+=r.n;else if(r.part===2)x.r+=r.n;else x.full+=r.n}return o});
  const mine=((await env.DB.prepare("SELECT SUM(stars) AS s FROM payments WHERE uid=? AND month=? AND status='done' AND COALESCE(charge,'')<>'bal'").bind(me.id,monthOf(Date.now())).first())||{}).s||0;
  const u=await env.DB.prepare("SELECT fx,fx_until FROM users WHERE id=?").bind(me.id).first()||{};
  const ones=await cached("shopones",10e3,async()=>{const o={};for(const h of ONE)o[h]=null;
    for(const r of (await env.DB.prepare("SELECT c.h,COALESCE(u.nick,u.name) AS name,c.owner FROM cards c LEFT JOIN users u ON u.id=c.owner WHERE c.f=4 AND c.h>=?").bind(NBASE).all()).results)if(ONE.includes(r.h))o[r.h]={name:r.name||"Игрок",uid:r.owner};return o});
  const duos=await cached("shopduos",10e3,async()=>{const o={};for(const h of DUO)o[h]=0;for(const r of (await env.DB.prepare("SELECT h,COUNT(*) AS n FROM cards WHERE f=? GROUP BY h").bind(DUO_F).all()).results)if(o[r.h]!=null)o[r.h]=r.n;return o});
  const dia=await cached("shopdia",8e3,async()=>{const o={};for(const h in DIA)o[h]=DIA[h].run;
    for(const r of (await env.DB.prepare("SELECT h,COUNT(*) AS n FROM cards WHERE f=? GROUP BY h").bind(DIA_F).all()).results)if(o[r.h]!=null)o[r.h]=Math.max(0,DIA[r.h].run-r.n);return o});
  const gameGift=null;
  return {comp,ones,duos,dia,gleft:await giftLeft(env),mythLeft:await mythLeft(env),donors:[],mine:0,authLeft:await titleLeft(env,"author"),sdayNext:await sdayFree(env,Date.now()),fx:u.fx_until>Date.now()?u.fx:null,fxUntil:u.fx_until||0,gameGift}}
async function tgApi(env,method,body){let r;try{r=await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)})}catch(e){return {ok:false,description:"network"}}return r.json().catch(()=>({ok:false}))}
/* ---------- переезд на свой сервер: выгрузка базы и режим «технические работы» ----------
   Ключ выгрузки считается из токена бота, поэтому его знает только тот, у кого есть токен. */
async function exportKey(env){return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("export:"+env.BOT_TOKEN)))).slice(0,40)}
const EXPORT_TABLES=["users","cards","sales","stats","fights","chat","kv"];
async function exportChunk(env,url){
  const t=url.searchParams.get("table"),after=+url.searchParams.get("after")||0;
  if(url.searchParams.get("freeze")==="1"){await kvSet(env,"maintenance",{on:1,t:Date.now()});delete topCache.maint}
  if(url.searchParams.get("freeze")==="0"){await kvSet(env,"maintenance",{on:0});delete topCache.maint}
  if(!t)return J({ok:true,tables:EXPORT_TABLES});
  if(!EXPORT_TABLES.includes(t))return J({ok:false,err:"нет такой таблицы"},400);
  const key=t==="stats"||t==="kv"?"rowid":(t==="users"?"id":"id");
  const rows=(await env.DB.prepare(`SELECT ${key} AS _k,* FROM ${t} WHERE ${key}>? ORDER BY ${key} LIMIT 500`).bind(after).all()).results;
  return J({ok:true,table:t,rows,last:rows.length?rows[rows.length-1]._k:null,done:rows.length<500});
}
async function maintenance(env){return cached("maint",5e3,async()=>{try{const m=await kvGet(env,"maintenance");return !!(m&&m.on)}catch(e){return false}})}
async function hookSecret(env){return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("hook:"+env.BOT_TOKEN)))).slice(0,48)}
async function setup(env,origin){const out={};
  out.webhook=await tgApi(env,"setWebhook",{url:origin+"/tg",secret_token:await hookSecret(env),allowed_updates:["message","pre_checkout_query","message_reaction_count","poll_answer"]});
  out.name=await tgApi(env,"setMyName",{name:BOT_TEXT.name});
  out.short=await tgApi(env,"setMyShortDescription",{short_description:BOT_TEXT.short});
  out.desc=await tgApi(env,"setMyDescription",{description:BOT_TEXT.desc});
  out.cmds=await tgApi(env,"setMyCommands",{commands:BOT_TEXT.cmds});
  out.menu=await tgApi(env,"setChatMenuButton",{menu_button:{type:"web_app",text:"Играть",web_app:{url:PAGE}}});
  const ok=Object.values(out).every(r=>r&&r.ok);
  return new Response((ok?"✅ Готово! Бот настроен: приветствие, описание, команды и кнопка «Играть».":"⚠️ Не всё получилось, подробности ниже. Если ошибка про токен, проверь секрет BOT_TOKEN.")+"\n\n"+Object.entries(out).map(([k,v])=>k+": "+(v&&v.ok?"ok":JSON.stringify(v))).join("\n"),{headers:{"Content-Type":"text/plain; charset=utf-8"}});
}
/* 🛡 модерация @voinyepohchat нашим ботом: мат, чужие ссылки и пересылки — удалить + предупреждение; 3 за сутки — мут 24 ч; флуд — мут 10 мин */
const MOD_BAD=/(^|[^а-яёa-z])(на|по|за|от|вы|при|про|у|о|до|раз|пере|съ|въ|долбо|хит(ро)?|недо)?(ху[йяеёию]|пизд|бля[дт ь]|бля$|[её]б[аеиуо]?[нлтшрк]|[её]бну|[её]б$|сук[аио]|суч[кь]|муда[кч]|мудил|пид[оае]р|залуп|гандон|шлюх|дроч)/i,
  MOD_OK=/(t\.me|telegram\.me)\/(voinyepoh(bot|chat)?|VoinyEpohBot)\b|77-221-147-102\.sslip\.io|prostovladon-prog\.github\.io/i;
const modW=new Map(),modF=new Map(),modSeen=new Map();let modAd=null,modAdT=0;
async function modAdmins(env,chat){if(modAd&&Date.now()-modAdT<6e5)return modAd;const r=await tgApi(env,"getChatAdministrators",{chat_id:chat});modAd=new Set((r.result||[]).map(x=>x.user&&x.user.id));modAdT=Date.now();return modAd}
async function modChat(env,m){const chat=m.chat.id,u=m.from;if(!u||u.is_bot&&u.username!=="GroupAnonymousBot"||m.sender_chat||m.is_automatic_forward||ADMINS.includes(u.id))return;
  // Telegram redelivers queued updates after outages: never punish old messages.
  const now=Date.now(),sent=Number(m.date)*1000;
  if(!Number.isFinite(sent)||sent<=0||now-sent>120000||sent-now>30000)return;
  const msgKey=chat+":"+m.message_id,key=chat+":"+u.id;
  for(const [k,t] of modSeen)if(now-t>120000)modSeen.delete(k);
  if(modSeen.has(msgKey))return;
  modSeen.set(msgKey,now);
  if(modSeen.size>10000)modSeen.delete(modSeen.keys().next().value);
  if((await modAdmins(env,chat)).has(u.id))return;
  const nm=(u.first_name||"игрок").slice(0,24),mute=async(sec,why)=>{await tgApi(env,"restrictChatMember",{chat_id:chat,user_id:u.id,permissions:{can_send_messages:false},until_date:Math.floor(now/1e3)+sec});
    const r=await tgApi(env,"sendMessage",{chat_id:chat,text:"🔇 "+nm+" — мут на "+(sec>=86400?"сутки":Math.round(sec/60)+" мин")+": "+why});if(r.ok)setTimeout(()=>tgApi(env,"deleteMessage",{chat_id:chat,message_id:r.result.message_id}).catch(()=>{}),60e3)};
  // флуд: больше 6 сообщений за 8 секунд
  const F=(modF.get(key)||[]).filter(t=>Math.abs(sent-t)<8e3);F.push(sent);modF.set(key,F);if(F.length>6){modF.delete(key);return mute(600,"флуд")}
  const text=String(m.text||m.caption||""),ents=[...(m.entities||[]),...(m.caption_entities||[])];
  const links=ents.filter(e=>e.type==="url"||e.type==="text_link").map(e=>e.type==="text_link"?e.url:text.substr(e.offset,e.length));
  const fwd=m.forward_origin&&(m.forward_origin.type==="channel"||m.forward_origin.type==="chat")&&!/^voinyepoh/i.test((m.forward_origin.chat||m.forward_origin.sender_chat||{}).username||"");
  const why=MOD_BAD.test(text.replace(/ё/gi,"е").toLowerCase().replace(/[^а-яa-z0-9\s]/g," "))||MOD_BAD.test(text.toLowerCase())?"мат":links.some(l=>!MOD_OK.test(l))||/(^|\s)@\w{4,}bot\b/i.test(text)&&!/@VoinyEpohBot/i.test(text)?"чужие ссылки и реклама":fwd?"пересылка из чужих каналов":"";
  if(!why)return;await tgApi(env,"deleteMessage",{chat_id:chat,message_id:m.message_id});
  const W=(modW.get(key)||[]).filter(t=>now-t<864e5);W.push(sent);modW.set(key,W);
  if(W.length>=3){modW.delete(key);return mute(86400,"3 предупреждения")}
  const r=await tgApi(env,"sendMessage",{chat_id:chat,text:"⚠️ "+nm+", тут нельзя: "+why+". Предупреждение "+W.length+"/3 — на третьем мут на сутки"});
  if(r.ok)setTimeout(()=>tgApi(env,"deleteMessage",{chat_id:chat,message_id:r.result.message_id}).catch(()=>{}),30e3)}
async function onUpdate(env,upd){
  if(upd.pre_checkout_query)return preCheckout(env,upd.pre_checkout_query);
  if(upd.poll_answer){try{await d1202PollAnswer(env,upd.poll_answer)}catch(e){console.error("d1202 poll",e)}return}
  if(upd.message_reaction_count){
    try{await birthdayReaction(env,upd.message_reaction_count)}catch(e){console.error("birthday reaction",e)}
    try{await fire30React(env,upd.message_reaction_count)}catch(e){console.error("f30r",e)}
    return;
  }
  if(upd.message&&upd.message.successful_payment&&upd.message.from)return paidUpdate(env,upd.message.from.id,upd.message.successful_payment);
  {const g=upd.message;if(g&&g.chat&&(g.chat.type==="supergroup"||g.chat.type==="group")&&String(g.chat.username||"").toLowerCase()===CHAT.slice(1).toLowerCase()){try{await modChat(env,g)}catch(e){console.error("mod",e&&e.message)}return}}
  const m=upd.message;if(!m||!m.chat||m.chat.type!=="private"||!m.from)return;
  const text=String(m.text||""),[cmd,arg]=text.split(/\s+/),name=String(m.from.first_name||"воин").slice(0,32);
  const play=(t,url)=>({inline_keyboard:[[{text:t,web_app:{url:url||PAGE}}],[{text:"📣 Канал игры",url:"https://t.me/"+CHANNEL.slice(1)}]]});
  if(cmd==="/start"&&arg&&/^a_[A-Za-z0-9_-]{1,32}$/.test(arg))await adStart(env,m.from.id,arg.slice(2));   // сначала считаем рекламу — пока игрок ещё «новый»
  if(cmd==="/start"&&arg&&/^(r_\d+|s_[A-Za-z0-9_-]{1,32})$/.test(arg)){await createUser(env,{id:m.from.id,name,start:arg,bot:1});await trackSrc(env,{id:m.from.id,start:arg})}
  else if(cmd==="/start")try{await createUser(env,{id:m.from.id,name,start:"",bot:1})}catch(e){console.error("start-create",e&&e.message)}   // голый «Старт» тоже сохраняем — чтобы попал в рассылку
  if(cmd==="/stop"){try{await env.DB.prepare("UPDATE users SET pm=0 WHERE id=?").bind(m.from.id).run()}catch(e){}
    return tgApi(env,"sendMessage",{chat_id:m.chat.id,text:"🔕 Уведомления выключены. Чтобы включить их снова, напиши /start"})}
  if(cmd==="/terms")return tgApi(env,"sendMessage",{chat_id:m.chat.id,text:"📜 Пользовательское соглашение и политика конфиденциальности: "+PAGE+"terms.html"});
  if(/^\/paysupport(?:@[A-Za-z0-9_]+)?$/i.test(cmd))return tgApi(env,"sendMessage",{chat_id:m.chat.id,text:"⭐ Поддержка платежей и возвраты\n\nЕсли покупка не выдана или возникла другая проблема с оплатой, напиши @voinyepohbotadmn. Укажи свой игровой ID: "+m.from.id+", дату, название покупки и идентификатор операции из Telegram → Настройки → Мои звёзды. Не присылай пароли, коды входа и данные банковской карты.\n\nМы проверим оплату и выдачу; при обоснованном возврате Telegram Stars возвращаются через Telegram. Игровой баланс — внутренняя валюта игры, он не является личным балансом Telegram Stars.\n\nУсловия: "+PAGE+"terms.html",reply_markup:{inline_keyboard:[[{text:"Поддержка платежей",url:"https://t.me/voinyepohbotadmn"}]]}});
  try{await env.DB.prepare("UPDATE users SET pm=1 WHERE id=?").bind(m.from.id).run()}catch(e){}   // написал боту: можно присылать напоминания
  if(cmd==="/invite"){
    const link="https://t.me/"+(env.BOT_USERNAME||"VoinyEpohBot")+"?startapp=r_"+m.from.id;
    return tgApi(env,"sendMessage",{chat_id:m.chat.id,text:"Твоя ссылка для друзей:\n"+link+"\n\nЗа каждого нового игрока, который зайдёт по ней, ты получишь +10 прокруток 🎁",
      reply_markup:{inline_keyboard:[[{text:"📤 Отправить другу",url:"https://t.me/share/url?url="+encodeURIComponent(link)+"&text="+encodeURIComponent("Залетай в «Воины Эпох»: крути карточки воинов и собирай легенды!")}]]}})}
  if(cmd==="/help")return tgApi(env,"sendMessage",{chat_id:m.chat.id,text:"Как играть:\n\n🎴 Жми «Играть» и открывай карточки. 10 бесплатных прокруток каждые 4 часа\n💎 Редкость, отделка и номер решают цену. Красивые номера (777 777, 000 001) стоят дороже\n🔥 Закаляй воинов до ★5 и качай уровень в боях и походах\n🛒 Продавай и покупай карточки на рынке у других игроков\n🏆 Смотри своё место в топе мира\n\n🎁 +10 прокруток за подписку на "+CHANNEL+" и за каждого друга (/invite)\n\n🐞 Нашёл баг или есть вопрос? Пиши @voinyepohbotadmn",reply_markup:play("⚔️ Играть")});
  return tgApi(env,"sendPhoto",{chat_id:m.chat.id,photo:PAGE+"assets/welcome.png",
    caption:"Привет, "+name+"! Добро пожаловать в «Воины Эпох» ⚔️\n\nТебя ждут 5 бесплатных прокруток. Открой первую карточку, вдруг выпадет легенда?\n\n🎁 +10 прокруток за подписку на "+CHANNEL+" и за каждого друга",
    reply_markup:play("⚔️ Играть")});
}

/* ---------- челлендж «Кто пригласит больше друзей» ----------
   Считаются новые игроки, пришедшие по ссылке в окно челленджа и открывшие хотя бы CHAL_OPEN карточек
   (чтобы «пустые» аккаунты не засчитывались). Друг друга (2-й уровень) засчитывается и пригласившему, и его пригласившему.
   Рассылка ботом в слоты (минское время), итоги — в конце. Настройки можно переопределить в kv "chal". */
const CHAL_OPEN=3,CHAL_LATE=50*60e3;
/* розыгрыш (lot): от C.min друзей — участник, каждый друг = билет, победитель один, выбирается случайно по билетам */
const CHAL_PREV={id:"2026-10-31",story:1,fr:2,gift:"dragon_x",start:Date.UTC(2026,9,31,9,0),end:Date.UTC(2026,10,1,19,0),resAt:Date.UTC(2026,10,1,19,0),prizes:["NFT-подарок «Дракончик» · ошибка печати","200 ⭐","100 ⭐"],bal:[0,200,100],img:"assets/post-nft.jpg?v=1",storyImg:"assets/story-contest.jpg?v=2",slots:[12,15,18,20,21],chanSlots:[12,16,20.5],chan:"@voinyepoh"};
/* розыгрыш 02–03.11 (прошёл): каждый друг = билет, $15/$8/100 ⭐ */
const CHAL_BIG={id:"2026-11-02",lot:1,big:1,noL2:1,min:1,start:Date.UTC(2026,10,1,21,1),end:Date.UTC(2026,10,3,19,0),prizes:["$15","$8","100 ⭐"],
  pnote:["на баланс в игре + карточка, которую сделаем специально для тебя, с твоей подписью ✍️","на баланс в игре + 10 прокруток","на баланс в игре + 5 прокруток"],usd:[750,400,100],sp:[0,10,5],
  img:"assets/post-big.jpg?v=1",slots:[8,10,13,17,20,21],chanSlots:[8,10,13,17,20,21],lastOnly:21,chan:"@voinyepoh"};
/* 💎 розыгрыш сундуков 04–05.11: каждый друг = билет, видео в TikTok с игрой = +1 билет (после проверки). Три победителя получают сундуки */
const LCH=[{k:"emperor",n:"Сундук Императора",ic:"💎",usd:"$40",items:[{shop:"mythic"},{shop:"legend"},{shop:"royal"},{vip:2,days:30},{mpass:1}],
    d:["🐉 Мифический сундук — гарантированный мифический воин + легенда","⭐ Легендарный сундук — 10 карточек, легенда внутри","👑 Королевский сундук — 60 прокруток и 6 половинок","👑 VIP Золото на 30 дней","🎖 Премиум-пропуск завоевателя"]},
  {k:"general",n:"Сундук Полководца",ic:"🏆",usd:"$20",items:[{shop:"legend"},{shop:"royal"},{vip:2,days:30},{shop:"warrior"},{shop:"small"}],
    d:["⭐ Легендарный сундук — 10 карточек, легенда внутри","👑 Королевский сундук — 60 прокруток и 6 половинок","👑 VIP Золото на 30 дней","⚔️ Сундук воина — 5 карточек, эпик внутри","🧩 Малый сундук — 10 прокруток + половинка"]},
  {k:"warrior",n:"Сундук Воина",ic:"🎁",usd:"$10",items:[{shop:"legend"},{shop:"warrior"},{shop:"small"},{vip:1,days:7}],
    d:["⭐ Легендарный сундук — 10 карточек, легенда внутри","⚔️ Сундук воина — 5 карточек, эпик внутри","🧩 Малый сундук — 10 прокруток + половинка","🥈 VIP Серебро на 7 дней"]}];
const CHAL_CH1={id:"2026-11-04",lot:1,chest:1,tt:1,noL2:1,min:1,start:Date.UTC(2026,10,3,22,30),end:Date.UTC(2026,10,5,19,0),prizes:LCH.map(c=>c.n),
  img:"assets/post-chest.jpg?v=1",slots:[8,10,13,17,20,21],chanSlots:[8,10,13,17,20,21],lastOnly:21,chan:"@voinyepoh"};
/* 💎 розыгрыш сундуков №2, 06–07.11: 5 мест — три сундука + 4 и 5 место по 100 ⭐ на баланс в игре */
const CHAL_DEFAULT={id:"2026-11-06",lot:1,chest:1,tt:1,noL2:1,min:1,start:Date.UTC(2026,10,5,21,1),end:Date.UTC(2026,10,7,19,0),prizes:LCH.map(c=>c.n).concat(["100 ⭐","100 ⭐"]),xbal:[0,0,0,100,100],
  img:"assets/post-chest2.jpg?v=1",slots:[8,10,13,17,20,21],chanSlots:[8,10,13,17,20,21],lastOnly:21,chan:"@voinyepoh"};
async function chestGive(env,uid,name,k,C){const X=(C.lch||LCH)[k],me={id:uid,name:name||"Игрок"},got=[];let n=0;
  for(const it of X.items){n++;try{
    if(it.shop){await doAction(env,me,"prize_add",{item:it.shop,pid:"chest:"+C.id+":"+k+":"+n,src:C.ttl||"Розыгрыш"},{grant:true});got.push(SHOP[it.shop].n+" (ждёт в игре — откроет сам)")}
    else if(it.vip){const now=Date.now(),u=await env.DB.prepare("SELECT vip_until,vip_t FROM users WHERE id=?").bind(uid).first()||{},act=(u.vip_until||0)>now,until=Math.max(now,u.vip_until||0)+it.days*864e5,t=act?Math.max(u.vip_t||1,it.vip):it.vip;
      await env.DB.prepare("UPDATE users SET vip_until=?,vip_t=? WHERE id=?").bind(until,t,uid).run();got.push(VIP_T[it.vip].n+" "+it.days+" дн.")}
    else if(it.mpass){await doAction(env,me,"mpass_grant",{},{grant:true});got.push("Премиум-пропуск завоевателя")}}catch(e){console.error("chest",k,it,e);got.push("⚠️ не выдано: "+JSON.stringify(it))}}
  return got}
/* розыгрыш 3 VIP 29–30.10: 2 друга — участник, каждый друг — билет, три победителя получают VIP Золото на 30 дней автоматически */
const VIPL="👑 3 победителя — каждому VIP на целый месяц:\n🎴 16 прокруток каждые 4 часа вместо 10\n💱 +3 обмена рун в день, 📦 360 мест для карточек\n👑 корона у ника в топах и чате";
const dmy=t=>{const d=new Date(t+TZ);return String(d.getUTCDate()).padStart(2,"0")+"."+String(d.getUTCMonth()+1).padStart(2,"0")};
const vDay=(C,now)=>mskDay(now)===mskDay(C.end)?"сегодня":"завтра";
function vipText(C,slot,rows,now){const last=slot===C.slots.length-1,lastDay=mskDay(now)===mskDay(C.end),hook=lotHook(C,rows),how="👥 Пригласи "+frA(C.min)+" — и ты в розыгрыше\n🎟 Каждый друг = 1 билет: больше друзей — больше шанс\n✅ Считаются живые друзья: пришли по твоей ссылке и открыли "+CHAL_OPEN+" карточки";
  if(slot===0&&!lastDay)return "👑 СТАРТ! РАЗЫГРЫВАЕМ 3 VIP НА МЕСЯЦ\n\n"+VIPL+"\n\nРозыгрыш идёт 2 дня — до "+dmy(C.end)+" в "+hmM(C.end)+":\n"+how+"\n\n🎁 VIP выдаётся победителям автоматически, сразу после итогов.\n\n"+LOT_PAID+"\n\nЖми «Пригласить» и отправляй ссылку 👇";
  if(slot===0)return "🔥 ПОСЛЕДНИЙ ДЕНЬ РОЗЫГРЫША 3 VIP!\n\nСегодня в "+hmM(C.end)+" бот выберет трёх победителей — каждому VIP на месяц 👑\n\n"+hook+"\n\n"+how+"\n\nЖми «Пригласить» 👇";
  if(last&&lastDay)return "⏰ ПОСЛЕДНИЙ ЧАС! В "+hmM(C.end)+" разыгрываем 3 VIP на месяц\n\n"+hook+"\n\nЕщё можно успеть позвать друзей — каждый друг = +1 билет 🔥";
  return "👑 Розыгрыш 3 VIP идёт — итоги "+vDay(C,now)+" в "+hmM(C.end)+" ("+fmtLeft(C.end-now)+")\n\n"+hook+"\n\n"+how+"\n\n"+VIPL}
function vipChan(C,k,now,rows){const bot="\n\n👉 @VoinyEpohBot",lastDay=mskDay(now)===mskDay(C.end),h=lotHook(C,rows||[]),last=k===C.chanSlots.length-1;
  if(k===0)return {photo:1,text:(lastDay?"🔥 ПОСЛЕДНИЙ ДЕНЬ! РОЗЫГРЫШ 3 VIP НА МЕСЯЦ":"👑 РОЗЫГРЫШ 3 VIP НА МЕСЯЦ — СТАРТ!")+"\n\n"+VIPL+"\n\n👥 Пригласи "+frA(C.min)+" в «Воины Эпох» — и ты в розыгрыше\n🎟 Каждый друг = 1 билет: больше друзей — больше шанс\n⏳ Итоги "+dmy(C.end)+" в "+hmM(C.end)+", VIP выдаётся автоматически\n\n"+h+"\n\n"+LOT_PAID+bot};
  if(last&&lastDay)return {text:"⏰ До розыгрыша 3 VIP осталось "+fmtLeft(C.end-now)+"!\n\n"+h+"\n\nВ "+hmM(C.end)+" бот случайно выберет трёх победителей по билетам. Успей позвать друзей 🔥"+bot};
  return {text:"👑 Розыгрыш 3 VIP на месяц идёт — итоги "+vDay(C,now)+" в "+hmM(C.end)+"\n\n"+h+"\n\n👥 "+frA(C.min)+" — и ты участник, каждый друг = +1 билет"+bot}}
/* секретный приз 25.10: бесценная карточка-коллаборация «Воины Эпох × Номерок» А777МР 77. До финала не раскрываем */
const SEC_LINE="🎁 Главный приз — СЕКРЕТ 🤫\n💰 Суммарно он стоит больше, чем все наши прошлые конкурсы — в районе $100\n🤝 Это подарок лично от игры «Номерок»";
const PZ=C=>C.secret?"СЕКРЕТНОГО ПРИЗА":C.multi?"600 ⭐":C.prizes[0], PZl=C=>C.secret?"секретного приза":C.multi?"600 ⭐":C.prizes[0];
/* розыгрыш с тремя победителями (звёзды на игровой баланс) */
const W1=C=>C.multi?"трёх победителей":"победителя";
const ML=C=>"🥇 "+C.prizes[0]+"   🥈 "+C.prizes[1]+"   🥉 "+C.prizes[2]+"\n🏆 Три победителя — выиграть может любой!";
const MNOTE="⭐ Звёзды зачисляются на игровой баланс — ими можно оплатить любые покупки в игре (VIP, пропуск, сундуки, подарки)";
/* 📸 конкурс историй «Сундуки» 11.11 17:00 – 13.11 22:00: история с нашим фото + @VoinyEpohBot в нике или описании. Победители случайно, призы — сундуки */
const CHAL_ST2={id:"2026-11-11",story:1,nk:1,chests:["mythic","legend","royal"],start:Date.UTC(2026,10,11,14,0),end:Date.UTC(2026,10,13,19,0),resAt:Date.UTC(2026,10,13,19,0),
  prizes:["🐉 Мифический сундук (1000 ⭐)","⭐ Легендарный сундук (300 ⭐)","👑 Королевский сундук (250 ⭐)"],bal:[0,0,0],img:"assets/post-st2.jpg?v=2",storyImg:"assets/story-st2.jpg?v=1",ex:"assets/nick-example.jpg?v=1",slots:[17,21],chan:"@voinyepoh"};
/* 📸 18.11 00:10–22:00 (Минск): конкурс историй + @VoinyEpohBot в нике/«о себе». 1 место — мифический сундук + большой сундук гемов (ждут в игре), 2–3 — звёзды на баланс. Победителей подтверждает админ */
const CHAL_ST3={id:"2026-11-18",story:1,nk:1,nb:1,chests:[["mythic","gbox2"],null,null],bal:[0,250,150],start:Date.UTC(2026,10,17,21,10),end:Date.UTC(2026,10,19,19,0),resAt:Date.UTC(2026,10,19,19,0),
  prizes:["🐉 Мифический сундук + Большой сундук гемов (≈ $20)","⭐ 250 звёзд (на игровой баланс)","⭐ 150 звёзд (на игровой баланс)"],img:"assets/post-st3.jpg?v=1",storyImg:"assets/story-st3.jpg?v=1",ex:"assets/nick-example.jpg?v=1",slots:[10,15,20],chan:"@voinyepoh"};
/* 🎟 16.11 08:00–22:30 (Минск): розыгрыш за приглашения. Каждый друг = билет, 3 победителя случайно по билетам, призы — сундуки (открываются у победителя автоматически) */
const LFR=[{k:"m",n:"Мифический сундук + Королевский сундук гемов",ic:"🐉",usd:"$25",items:[{shop:"mythic"},{shop:"gbox3"}],
    d:["🐉 Мифический сундук — 10 карточек, гарантированный мифический воин + легендарная","💎 Королевский сундук гемов — гем 4 ур. + ещё гем + 150 осколков"]},
  {k:"l",n:"Легендарный + Королевский сундук",ic:"⭐",usd:"$10",items:[{shop:"legend"},{shop:"royal"}],d:["⭐ Легендарный сундук — 10 карточек, легенда внутри","👑 Королевский сундук — 60 прокруток и 6 половинок"]},
  {k:"r",n:"Королевский сундук + Сундук воина",ic:"👑",usd:"$6",items:[{shop:"royal"},{shop:"warrior"}],d:["👑 Королевский сундук — 60 прокруток и 6 половинок","⚔️ Сундук воина — 5 карточек, эпик внутри"]}];
const CHAL_FR={id:"2026-11-16",lot:1,chest:1,fr:1,ttl:"🎟 РОЗЫГРЫШ СУНДУКОВ ЗА ДРУЗЕЙ · $41",fine:"* $ — стоимость призов по цене звёзд Telegram. Призы выдаются внутри игры.",noL2:1,min:1,lch:LFR,start:Date.UTC(2026,10,16,5,0),end:Date.UTC(2026,10,16,19,30),prizes:LFR.map(c=>c.n),
  img:"assets/post-fr1.jpg?v=1",imgs:["assets/post-fr1.jpg?v=1","assets/post-fr3.jpg?v=1","assets/post-fr4.jpg?v=1"],
  slots:[8,15,20.5],chanSlots:[8,15,20.5],chan:"@voinyepoh"};   // 3 рассылки: утро, после учёбы, вечер за 2 часа до итогов
/* 🎟 17.11 08:30–22:00 (Минск): розыгрыш за друзей №2 — новый вид (тайная «Ошибка печати» ❓ у 1 места), призы ждут победителя в игре, открывает сам */
const LFR2=[{k:"q",n:"Тайная «Ошибка печати» ❓ + 2 королевских сундука",ic:"❓",usd:"$40",items:[{shop:"errq"},{shop:"royal"},{shop:"gbox3"}],
    d:["❓ Карточка «Ошибка печати» — какой воин, узнаешь только когда откроешь. Тираж 1 штука","👑 Королевский сундук — 60 прокруток и 6 половинок","💎 Королевский сундук гемов — гем 4 ур. + ещё гем + 150 осколков"]},
  {k:"g",n:"Королевский сундук + Большой сундук гемов",ic:"💎",usd:"$8",items:[{shop:"royal"},{shop:"gbox2"}],d:["👑 Королевский сундук — 60 прокруток и 6 половинок","💎 Большой сундук гемов — гем 3 ур. + ещё гем + 100 осколков"]},
  {k:"r",n:"Королевский сундук + Сундук гемов",ic:"👑",usd:"$6",items:[{shop:"royal"},{shop:"gbox1"}],d:["👑 Королевский сундук — 60 прокруток и 6 половинок","💎 Сундук гемов — гем 2–3 ур. + 40 осколков"]}];
const CHAL_FR2={id:"2026-11-17",lot:1,chest:1,fr:1,sk:"myst",tot:"$54",ttl:"❓ ТАЙНЫЙ РОЗЫГРЫШ ЗА ДРУЗЕЙ · $54",fine:"* $ — стоимость призов по цене звёзд Telegram. Призы ждут победителей в игре — откроют сами.",noL2:1,min:1,lch:LFR2,start:Date.UTC(2026,10,17,5,30),end:Date.UTC(2026,10,17,19,0),prizes:LFR2.map(c=>c.n),
  img:"assets/post-fq1.jpg?v=1",imgs:["assets/post-fq1.jpg?v=1","assets/post-fq2.jpg?v=1","assets/post-fq3.jpg?v=1"],slots:[8.5,15,20],chanSlots:[8.5,15,20],chan:"@voinyepoh"};
const CHAL_INVITE={id:"2026-11-25-invite",lot:1,multi:1,invite:1,needOpen:20,requireCommunity:1,noL2:1,min:1,
  start:Date.UTC(2026,10,25,5),end:Date.UTC(2026,10,26,19),resAt:Date.UTC(2026,10,26,19),
  prizes:["700 ⭐ + VIP на 7 дней","500 ⭐ + VIP на 7 дней","300 ⭐ + VIP на 7 дней"],
  bal:[700,500,300],vipTier:1,vipDays:7,slots:[],chanSlots:[],chan:"@voinyepoh",
  img:"event-assets/friend-ticket-2026-11-25.png"};
const FRIEND_POST_PRIZES="🥇 700 ⭐ + VIP на 7 дней\n🥈 500 ⭐ + VIP на 7 дней\n🥉 300 ⭐ + VIP на 7 дней";
const FRIEND_POST_HOW="Каждый новый друг по твоей ссылке = 1 билет. Друг должен открыть 20 карт и подписаться на канал @voinyepoh и чат @voinyepohchat. Накрутка и пустые аккаунты не засчитываются.";
const FRIEND_CONTEST_POSTS=[
  {id:"friend-ticket-20261126-09",at:Date.UTC(2026,10,26,6),window:2*36e5,photo:"event-assets/friend-ticket-2026-11-25.png",btn:"🎟 Участвовать",url:PAGE,
    chan:"🎟 ПОСЛЕДНИЙ ДЕНЬ РОЗЫГРЫША ЗА ДРУЗЕЙ!\n\nДо 22:00 сегодня. "+FRIEND_POST_HOW+"\n\n"+FRIEND_POST_PRIZES+"\n\nУспей пригласить друга — каждый даёт билет!",
    dm:"🎟 Последний день розыгрыша за друзей — до 22:00!\n\nКаждый новый друг = 1 билет (20 карт + подписка на канал и чат).\n\n"+FRIEND_POST_PRIZES+"\n\nОткрой игру и проверь свои билеты."},
  {id:"friend-ticket-20261126-14",at:Date.UTC(2026,10,26,11),window:2*36e5,photo:"event-assets/friend-ticket-2026-11-25.png",btn:"🎟 Мои билеты",url:PAGE,
    chan:"🎟 ДО ФИНИША РОЗЫГРЫША ЗА ДРУЗЕЙ — 8 ЧАСОВ!\n\n"+FRIEND_POST_HOW+"\n\n"+FRIEND_POST_PRIZES+"\n\nКаждый друг = билет. Успей до 22:00!",
    dm:"🎟 До финиша розыгрыша за друзей — 8 часов!\n\nКаждый новый друг = 1 билет (20 карт + подписка на канал и чат).\n\n"+FRIEND_POST_PRIZES+"\n\nПроверь билеты в игре."},
  {id:"friend-ticket-20261126-20",at:Date.UTC(2026,10,26,17),window:2*36e5,photo:"event-assets/friend-ticket-2026-11-25.png",btn:"🎟 Успеть",url:PAGE,
    chan:"⏰ ПОСЛЕДНИЕ 2 ЧАСА РОЗЫГРЫША ЗА ДРУЗЕЙ!\n\n"+FRIEND_POST_HOW+"\n\n"+FRIEND_POST_PRIZES+"\n\nФиниш в 22:00. Последний шанс добавить билет!",
    dm:"⏰ Последние 2 часа розыгрыша за друзей!\n\nКаждый новый друг = 1 билет (20 карт + подписка на канал и чат).\n\n"+FRIEND_POST_PRIZES+"\n\nУспей до 22:00!"}
];
let friendContestPostBusy=false;
async function friendContestPostsTick(env){
  if(friendContestPostBusy)return;
  const now=Date.now();
  for(const P of FRIEND_CONTEST_POSTS){
    if(now<P.at||now>P.at+P.window)continue;
    const st=await kvGet(env,"blast:"+P.id);
    if(st&&st.done&&st.ch)continue;
    friendContestPostBusy=true;
    try{await blastRun(env,P)}finally{friendContestPostBusy=false}
    return;
  }
}
const FRP=C=>(C.lch||LFR).map((x,k)=>MEDAL[k]+" "+x.usd+" — "+x.n).join("\n"),FRS="\n\n* $ — стоимость призов по цене звёзд Telegram. Призы выдаются внутри игры.",
  FRHOW="👥 Пригласи друга по своей ссылке — получи билет\n🎟 Каждый друг = +1 билет: 5 друзей — 5 билетов, 20 друзей — 20 билетов\n📈 Больше билетов — больше шанс\n✅ Друг считается, когда откроет "+CHAL_OPEN+" карточки";
function frText(C,slot,rows,now){const h=lotHook(C,rows),last=C.slots[slot]===C.lastOnly;
  if(slot===0)return (C.sk?"❓ СТАРТ! ТАЙНЫЙ РОЗЫГРЫШ НА "+C.tot+" ЗА ДРУЗЕЙ\n\n🥇 Главный приз — карточка «Ошибка печати», но какой воин — секрет. Узнает только победитель, когда откроет 🤫\n\n":"🎟 СТАРТ! РОЗЫГРЫШ СУНДУКОВ НА $41 ЗА ДРУЗЕЙ\n\n")+FRP(C)+"\n\n"+FRHOW+"\n\n⏳ Сегодня в "+hmM(C.end)+" бот случайно выберет 3 победителей по билетам\n\n"+LOT_PAID+FRS+"\n\nЖми «Мои билеты» и отправляй ссылку друзьям 👇";
  if(last)return "⏰ ПОСЛЕДНИЙ ЧАС! В "+hmM(C.end)+" разыгрываем призы на "+(C.lch||LFR).map(x=>x.usd).join(", ")+"\n\n"+h+"\n\nОдин друг прямо сейчас = ещё один билет 🔥"+FRS;
  const T=["","☀️ Розыгрыш сундуков за друзей в разгаре!","🔥 До розыгрыша "+fmtLeft(C.end-now)+" — зови друзей!","🌙 Вечер — все онлайн, лучшее время звать друзей!"][slot]||"🎟 Розыгрыш идёт!";
  return T+"\n\n"+h+"\n\n"+FRP(C)+"\n\n🎟 Каждый друг = +1 билет · итоги сегодня в "+hmM(C.end)+FRS}
function frChan(C,k,now,rows){const bot="\n\n👉 @VoinyEpohBot",h=lotHook(C,rows||[]),last=C.chanSlots[k]===C.lastOnly;
  if(k===0)return {photo:1,text:(C.sk?"❓ ТАЙНЫЙ РОЗЫГРЫШ НА "+C.tot+" — СТАРТ!\n\n🥇 Главный приз — «Ошибка печати» с секретным воином. Кто внутри — узнает только победитель 🤫\n\n":"🎟 РОЗЫГРЫШ СУНДУКОВ НА $41 — СТАРТ!\n\n")+FRP(C)+"\n\n"+FRHOW+"\n\n⏳ Итоги сегодня в "+hmM(C.end)+" — 3 победителя, призы будут ждать их в игре — откроют сами\n\n"+LOT_PAID+FRS+bot};
  if(last)return {text:"⏰ До розыгрыша сундуков остался час!\n\n"+h+"\n\nВ "+hmM(C.end)+" бот случайно выберет трёх победителей по билетам. Позови ещё друга — это ещё один шанс 🔥"+FRS+bot};
  const T=["","☀️ Розыгрыш сундуков за друзей идёт","🔥 До розыгрыша — "+fmtLeft(C.end-now),"🌙 Вечер — зови друзей, пока все онлайн"][k]||"🎟 Розыгрыш идёт";
  return {text:T+"\n\n"+h+"\n\n"+FRP(C)+"\n\n"+FRHOW+"\n⏳ Итоги сегодня в "+hmM(C.end)+FRS+bot}}
async function chalCfg(env){return await cached("chalcfg",30e3,async()=>{const k=await kvGet(env,"chal");return k&&k.id>=CHAL_INVITE.id?k:CHAL_INVITE})}   // по умолчанию — розыгрыш билетов за друзей 25–26.11
const tk=n=>n+" "+(n%10===1&&n%100!==11?"билет":n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?"билета":"билетов");
const lotIn=(C,rows)=>rows.filter(r=>r.n>=C.min);
/* честный выбор победителя: случайное число по сумме билетов */
function lotDraw(C,rows){const P=lotIn(C,rows),T=P.reduce((a,r)=>a+r.n,0);if(!T)return null;const b=new Uint32Array(1);crypto.getRandomValues(b);let x=b[0]%T;for(const r of P){x-=r.n;if(x<0)return r}return P[P.length-1]}
/* несколько победителей: по очереди, без повторов, шанс по билетам */
function lotDrawN(C,rows,k){let P=lotIn(C,rows).slice();const out=[];for(let i=0;i<k&&P.length;i++){const W=lotDraw({min:0},P);if(!W)break;out.push(W);P=P.filter(r=>r.uid!==W.uid)}return out}
async function chalBoard(env,C){return await cached("chalb",20e3,async()=>{
  const need=C.needOpen||CHAL_OPEN,field=(C.vip||C.big||C.chest||C.needOpen?"COALESCE(json_extract(c.state,'$.nOp'),0)":"json_extract(c.state,'$.day.opened')");
  const q=field+">=? AND c.created>=? AND c.created<?";
  const community=C.requireCommunity?" AND COALESCE(json_extract(c.state,'$.subGot2'),0)=1 AND COALESCE(json_extract(c.state,'$.chatGot'),0)=1":"";
  const d=(await env.DB.prepare("SELECT c.ref AS uid,COUNT(*) AS n FROM users c WHERE c.ref IS NOT NULL AND "+q+community+" GROUP BY c.ref").bind(need,C.start,C.end).all()).results;
  const l2=C.noL2?[]:(await env.DB.prepare("SELECT p.ref AS uid,COUNT(*) AS n FROM users c JOIN users p ON c.ref=p.id WHERE p.ref IS NOT NULL AND p.ref<>c.id AND "+q+community+" GROUP BY p.ref").bind(need,C.start,C.end).all()).results;
  const m=new Map();for(const r of d)m.set(r.uid,{uid:r.uid,d:r.n,l2:0,tt:0});for(const r of l2){const o=m.get(r.uid)||{uid:r.uid,d:0,l2:0,tt:0};o.l2=r.n;m.set(r.uid,o)}
  if(C.tt)for(const r of (await env.DB.prepare("SELECT uid FROM tt_sub WHERE contest=? AND st=1").bind(C.id).all()).results){const o=m.get(r.uid)||{uid:r.uid,d:0,l2:0,tt:0};o.tt=1;m.set(r.uid,o)}
  let rows=[...m.values()].filter(r=>!isAdmin(env,r.uid)).map(r=>(r.n=r.d+r.l2+(r.tt||0),r));
  // при равенстве выше тот, кто раньше набрал счёт: по времени регистрации последнего засчитанного друга
  if(rows.length){const ids=rows.map(r=>r.uid);const nm=new Map();
    for(let i=0;i<ids.length;i+=90){const part=ids.slice(i,i+90);
      for(const u of (await env.DB.prepare("SELECT u.id,COALESCE(u.nick,u.name) AS name,u.vip_until,(SELECT MAX(c.created) FROM users c LEFT JOIN users p ON c.ref=p.id WHERE (c.ref=u.id OR p.ref=u.id) AND c.created>=? AND c.created<?) AS last FROM users u WHERE u.id IN ("+part.map(()=>"?").join(",")+")").bind(C.start,C.end,...part).all()).results)nm.set(u.id,u)}
    rows=rows.map(r=>{const u=nm.get(r.uid)||{};return {...r,name:u.name||"Игрок",vip:(u.vip_until||0)>Date.now()?1:0,last:u.last||0}})}
  rows.sort((a,b)=>b.n-a.n||b.d-a.d||a.last-b.last);return rows})}
const chalPhase=(C,now)=>now<C.start?"soon":now<C.end?"on":"done";
async function chalGet(env,me){const C=await chalCfg(env),now=Date.now();if(C&&C.story)return storyGet(env,me,C,now);if(!C||now>=C.end)return null;   // конкурс закончился — блок с таблицей убираем
  const fin=now>=C.end?await kvGet(env,"chal_res:"+C.id):null,rows=fin?fin.rows:(now<C.start?[]:await chalBoard(env,C));
  const i=rows.findIndex(r=>r.uid===me.id),mine=i>=0?{...rows[i],place:i+1}:{d:0,l2:0,n:0,place:0};
  return {id:C.id,start:C.start,end:C.end,left:Math.max(0,(now<C.start?C.start:C.end)-now),phase:chalPhase(C,now),prizes:C.prizes,need:C.needOpen||CHAL_OPEN,x2:now>=C.start&&now<C.end?1:0,
    top:rows.slice(0,10).map((r,k)=>({place:k+1,name:r.name,n:r.n,d:r.d,l2:r.l2,vip:r.vip,me:r.uid===me.id?1:0})),me:{n:mine.n,d:mine.d,l2:mine.l2,place:mine.place},total:rows.length,
    lot:C.lot?1:0,secret:C.secret?1:0,multi:C.multi?1:0,invite:C.invite?1:0,requireCommunity:C.requireCommunity?1:0,vip:C.vip?1:0,vipDays:C.vipDays||0,noL2:C.noL2?1:0,min:C.min||0,tickets:C.lot?lotIn(C,rows).reduce((a,r)=>a+r.n,0):0,players:C.lot?lotIn(C,rows).length:0,big:C.big||C.chest?1:0,pnote:C.pnote||null,chest:C.chest?1:0,ttl:C.ttl||null,ttOn:C.tt?1:0,fine:C.fine||null,sk:C.sk||null,chests:C.chest?(C.lch||LCH).map(x=>({n:x.n,ic:x.ic,usd:x.usd,d:x.d})):null,xbal:C.xbal||null,
    tt:C.tt?await ttMine(env,C,me.id):null,
     pend:now>=C.start?(((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE ref=? AND created>=? AND created<? AND COALESCE(json_extract(state,'$.nOp'),0)<?").bind(me.id,C.start,C.end,C.needOpen||CHAL_OPEN).first())||{}).n||0):0}}
async function ttMine(env,C,uid){const r=await env.DB.prepare("SELECT url,st FROM tt_sub WHERE contest=? AND uid=?").bind(C.id,uid).first();return r?{url:r.url,st:r.st}:{st:-1}}
async function ttApi(env,me,a,p){const C=await chalCfg(env),now=Date.now();if(!C||!C.tt)fail("Сейчас нет конкурса с TikTok");
  if(a==="tt_send"){if(now<C.start||now>=C.end)fail("Конкурс сейчас не идёт");let url=String(p.url||"").trim().slice(0,300);
    if(!/^https?:\/\/([a-z0-9-]+\.)*tiktok\.com\/\S+$/i.test(url))fail("Нужна ссылка на видео в TikTok (tiktok.com/…)");
    const old=await env.DB.prepare("SELECT st FROM tt_sub WHERE contest=? AND uid=?").bind(C.id,me.id).first();if(old&&old.st===1)fail("Твоё видео уже засчитано — билет у тебя");if(old&&old.st===0)fail("Видео уже на проверке — подожди немного");
    await env.DB.prepare("INSERT INTO tt_sub(contest,uid,url,st,t) VALUES(?,?,?,0,?) ON CONFLICT(contest,uid) DO UPDATE SET url=excluded.url,st=0,t=excluded.t").bind(C.id,me.id,url,now).run();
    for(const ad of ADMINS)try{await notify(env,ad,"🎬 Новое видео в TikTok на проверку (игрок "+(me.nick||me.name||me.id)+", id "+me.id+"):\n"+url+"\n\nПроверь: Статистика → «TikTok-заявки».","⚔️ Открыть")}catch(e){}
    return {st:0,url}}
  if(!isAdmin(env,me.id))fail("Нет доступа");
  if(a==="tt_list")return {list:(await env.DB.prepare("SELECT s.uid,s.url,s.st,s.t,COALESCE(u.nick,u.name) AS name FROM tt_sub s LEFT JOIN users u ON u.id=s.uid WHERE s.contest=? ORDER BY s.st=0 DESC,s.t DESC LIMIT 100").bind(C.id).all()).results};
  const uid=+p.uid,r=await env.DB.prepare("SELECT st FROM tt_sub WHERE contest=? AND uid=?").bind(C.id,uid).first();if(!r)fail("Нет такой заявки");
  if(a==="tt_ok"){await env.DB.prepare("UPDATE tt_sub SET st=1 WHERE contest=? AND uid=?").bind(C.id,uid).run();delete topCache.chalb;
    try{await notify(env,uid,"🎬 Твоё видео в TikTok засчитано! +1 билет в розыгрыше сундуков 🎟\n\nА каждый друг, который придёт по твоей ссылке, — ещё +1 билет 🔥","🎟 Мои билеты")}catch(e){}return {ok:1}}
  if(a==="tt_no"){await env.DB.prepare("UPDATE tt_sub SET st=2 WHERE contest=? AND uid=?").bind(C.id,uid).run();
    try{await notify(env,uid,"🎬 Видео не засчитали: в нём должно быть видно игру «Воины Эпох», и оно должно быть открыто для всех. Сними новое и пришли ссылку ещё раз — билет будет твоим!","🎬 Прислать снова")}catch(e){}return {ok:1}}
  fail("Неизвестное действие")}
const fmtLeft=ms=>{const m=Math.max(0,Math.round(ms/60e3));return ((m>=60?Math.floor(m/60)+" ч ":"")+(m%60?(m%60)+" мин":"")).trim()||"0 мин"};
const hmM=t=>{const d=new Date(t+TZ);return d.getUTCHours()+":"+String(d.getUTCMinutes()).padStart(2,"0")};
const MEDAL=["🥇","🥈","🥉"],frN=n=>n+" "+(n%10===1&&n%100!==11?"друг":n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?"друга":"друзей");
function chalPrizes(C){return MEDAL.map((m,k)=>m+" подарок Telegram на "+C.prizes[k]).join("\n")+"\nПриз можно забрать подарком или звёздами ⭐"}
const LOT_PAID="✅ Все призы прошлого конкурса мы выплатили — отзывы победителей можно посмотреть в чате.";
function lotHook(C,rows){const P=lotIn(C,rows),T=P.reduce((a,r)=>a+r.n,0);
  return P.length?"🎟 В розыгрыше уже "+P.length+" "+(P.length%10===1&&P.length%100!==11?"участник":P.length%10>=2&&P.length%10<=4&&(P.length%100<12||P.length%100>14)?"участника":"участников")+" и "+tk(T)+". Пригласи "+frA(C.min)+" — и ты в игре!":"🎟 В розыгрыше пока никого! Пригласи "+frA(C.min)+" — и шанс забрать "+(C.secret?"секретный приз":C.multi?"300 ⭐":C.prizes[0])+" почти 100%!"}
function lotText(C,slot,rows,now){const last=slot===C.slots.length-1,hook=lotHook(C,rows);
  if(slot===0&&C.secret)return "🔥 СТАРТ! САМЫЙ КРУПНЫЙ РОЗЫГРЫШ В ИСТОРИИ ИГРЫ\n\n"+SEC_LINE+"\n\nСегодня до "+hmM(C.end)+" зови друзей в «Воины Эпох»:\n👥 "+frA(C.min)+" — и ты участник\n🎟 Каждый друг = 1 билет. Больше друзей — больше шанс\n🏆 Победитель один — выиграть может любой!\n\n"+LOT_PAID+"\n\n"+CHAL_X2+"\n\nЖми «Пригласить» и отправляй ссылку 👇";
  if(slot===0&&C.multi)return "⭐ СТАРТ! РОЗЫГРЫШ 600 ЗВЁЗД — ТРИ ПОБЕДИТЕЛЯ\n\n"+ML(C)+"\n\nСегодня до "+hmM(C.end)+" зови друзей в «Воины Эпох»:\n👥 "+frA(C.min)+" — и ты участник\n🎟 Каждый друг = 1 билет. Чем больше друзей — тем больше шанс\n✅ Считаются только живые друзья, которые играют\n\n"+MNOTE+"\n\n"+LOT_PAID+"\n\n"+CHAL_X2+"\n\nЖми «Пригласить» и отправляй ссылку 👇";
  if(slot===0)return "🎟 СТАРТ! РОЗЫГРЫШ "+C.prizes[0]+" — ВЫИГРАТЬ МОЖЕТ ЛЮБОЙ\n\nСегодня до "+hmM(C.end)+" зови друзей в «Воины Эпох»:\n\n👥 "+frA(C.min)+" — и ты участник розыгрыша\n🎟 Каждый друг = 1 билет. Больше друзей — больше шанс\n🏆 Победитель один: подарок Telegram на "+C.prizes[0]+" или звёзды\n\nМы учли ваши пожелания: теперь не нужно обгонять лидера — повезти может каждому!\n\n"+LOT_PAID+"\n\n"+CHAL_X2+"\n\nЖми «Пригласить» и отправляй ссылку 👇";
  return (last?"⏰ ПОСЛЕДНИЙ ЧАС! До розыгрыша "+fmtLeft(C.end-now):"🎟 РОЗЫГРЫШ "+PZ(C)+" ИДЁТ — до конца "+fmtLeft(C.end-now))+"\n\n"+(C.secret?SEC_LINE+"\n\n":"")+hook+"\n\n🎟 Каждый друг = +1 билет. Друг твоего друга тоже считается!\n\n"+CHAL_X2+(C.multi?"\n\n"+ML(C):"")+"\n\nВ "+hmM(C.end)+" бот выберет "+W1(C)+" случайно по билетам 👇"}
/* ---------- большой розыгрыш: тексты для бота и канала ---------- */
const BIGP=C=>"🥇 "+C.prizes[0]+" на баланс в игре + карточка с твоей подписью ✍️\n🥈 "+C.prizes[1]+" на баланс + 10 прокруток\n🥉 "+C.prizes[2]+" на баланс + 5 прокруток";
const BIGHOW="👥 Пригласи друга в «Воины Эпох» — получи билет\n🎟 Каждый друг = +1 билет. 5 друзей — 5 билетов, 20 друзей — 20 билетов!\n📈 Больше билетов — больше шанс забрать $15\n✅ Друг считается, когда откроет "+CHAL_OPEN+" карточки";
const bigEnd=(C,now)=>(mskDay(now)===mskDay(C.end)?"сегодня в ":"завтра в ")+hmM(C.end);
function bigText(C,slot,rows,now){const last=C.slots[slot]===C.lastOnly,lastDay=mskDay(now)===mskDay(C.end),h=lotHook(C,rows);
  if(slot===0&&!lastDay)return "🔥 СТАРТ! РАЗЫГРЫВАЕМ $15, $8 И 100 ⭐\n\n"+BIGP(C)+"\n\n"+BIGHOW+"\n\n⏳ Итоги "+dmy(C.end)+" в "+hmM(C.end)+" — бот сам выберет 3 победителей по билетам\n\n"+LOT_PAID+"\n\nЖми «Мои билеты» и отправляй ссылку друзьям 👇";
  if(slot===0)return "⚡ ПОСЛЕДНИЙ ДЕНЬ РОЗЫГРЫША $15!\n\nСегодня в "+hmM(C.end)+" бот выберет трёх победителей:\n"+BIGP(C)+"\n\n"+h+"\n\n🎟 Каждый друг = +1 билет. Успей набрать побольше 👇";
  if(last)return "⏰ ПОСЛЕДНИЙ ЧАС! В "+hmM(C.end)+" разыгрываем $15, $8 и 100 ⭐\n\n"+h+"\n\nОдин друг прямо сейчас = ещё один билет. Последний шанс 🔥";
  const T=["","☀️ Розыгрыш $15 в разгаре!","🍀 Каждый друг — ещё один шанс на $15","🔥 До розыгрыша "+fmtLeft(C.end-now)+"!","🌙 Вечер — лучшее время звать друзей!"][slot]||"🎟 Розыгрыш $15 идёт!";
  return T+"\n\n"+h+"\n\n"+BIGP(C)+"\n\n🎟 Каждый друг = +1 билет · итоги "+bigEnd(C,now)}
function bigChan(C,k,now,rows){const bot="\n\n👉 @VoinyEpohBot",lastDay=mskDay(now)===mskDay(C.end),h=lotHook(C,rows||[]),last=C.chanSlots[k]===C.lastOnly;
  if(k===0)return {photo:1,text:(lastDay?"⚡ ПОСЛЕДНИЙ ДЕНЬ! РОЗЫГРЫШ $15, $8 И 100 ⭐":"🔥 РОЗЫГРЫШ $15, $8 И 100 ⭐ — СТАРТ!")+"\n\n"+BIGP(C)+"\n\n"+BIGHOW+"\n\n⏳ Итоги "+dmy(C.end)+" в "+hmM(C.end)+". Призы зачисляются автоматически\n\n"+h+"\n\n"+LOT_PAID+bot};
  if(last)return {text:"⏰ До розыгрыша $15 остался час!\n\n"+h+"\n\nВ "+hmM(C.end)+" бот случайно выберет трёх победителей по билетам. Позови ещё друга — это ещё один шанс 🔥"+bot};
  const T=["","☕ Доброе утро! Розыгрыш $15 идёт","⚡ Розыгрыш $15 в самом разгаре","🔥 До розыгрыша $15 — "+fmtLeft(C.end-now),"🌙 Вечер — зови друзей, пока все онлайн"][k]||"🎟 Розыгрыш $15 идёт";
  return {text:T+"\n\n"+h+"\n\n"+BIGP(C)+"\n\n🎟 Каждый приглашённый друг = 1 билет. Чем больше друзей — тем больше шанс\n⏳ Итоги "+bigEnd(C,now)+bot}}
/* ---------- конкурс историй: выложи историю с игрой в Telegram/Instagram, она должна провисеть 24 часа ---------- */
const STP=C=>C.chests?"🥇 "+C.prizes[0]+"\n🥈 "+C.prizes[1]+"\n🥉 "+C.prizes[2]+"\n\nПризы приходят прямо в игру 🎁":"🥇 "+C.prizes[0]+(C.gift?" (подарок внутри игры, встаёт на витрину)":"")+"\n🥈 "+C.prizes[1]+" на игровой баланс\n🥉 "+C.prizes[2]+" на игровой баланс";
const stDay=(C,now)=>mskDay(now)===mskDay(C.end)?"сегодня":"завтра", stEnd=(C,now)=>(mskDay(now)===mskDay(C.end)?"сегодня до ":"до завтра, ")+hmM(C.end);
const ST_HOW=(C,now)=>C.nb?"1️⃣ Впиши @VoinyEpohBot в свой ник или в «О себе» в Telegram (Настройки → Изменить профиль)\n2️⃣ Открой игру → блок «📸 Конкурс» на главной → «Я участвую» и укажи свой ник\n\nИсторию выкладывать НЕ нужно, Instagram не нужен — только Telegram.\n⏳ Можно до "+hmM(C.end)+" "+mskDay(C.end).slice(8,10)+"."+mskDay(C.end).slice(5,7)+". Не убирай @VoinyEpohBot до итогов. Победителей выберем случайно":C.nk?"1️⃣ Открой игру → блок «📸 Конкурс» на главной, возьми фото\n2️⃣ Выложи его в историю Telegram или Instagram (добавь ссылку на бота)\n3️⃣ Впиши @VoinyEpohBot в свой ник или в описание профиля\n4️⃣ Нажми «Я выложил» и укажи свой ник\n\n⏳ Можно до "+hmM(C.end)+" "+mskDay(C.end).slice(8,10)+"."+mskDay(C.end).slice(5,7)+". Не удаляй историю 24 часа и не убирай @VoinyEpohBot до итогов. Победителей выберем случайно":(C.fr?"1️⃣ Пригласи "+C.fr+" друзей по своей ссылке (каждый должен открыть 3 карточки)\n2️⃣ В игре открой блок «📸 Конкурс» на главной — там фото и твоя ссылка\n3️⃣ Выложи историю в Telegram или Instagram со ссылкой на бота\n4️⃣ Нажми «Я выложил» и укажи свой ник":"1️⃣ Открой игру → блок «📸 Конкурс историй» на главной\n2️⃣ Возьми фото и свою ссылку на бота\n3️⃣ Выложи историю в Telegram или Instagram со ссылкой\n4️⃣ Нажми «Я выложил» и укажи свой ник")+"\n\n⏳ Выложить можно "+stEnd(C,now||Date.now())+". Не удаляй историю 24 часа — победителя попросим показать её в архиве историй. Итоги "+stDay(C,now||Date.now())+" в "+hmM(C.resAt)+", победителей выберем случайно";
function storyText(C,slot,now){if(C.nk){const first=mskDay(now)===mskDay(C.start),lastDay=mskDay(now)===mskDay(C.end);
    if(slot===0&&first)return "📸 НОВЫЙ КОНКУРС! РАЗЫГРЫВАЕМ 3 ПРИЗА\n\n"+STP(C)+"\n\nКак участвовать:\n"+ST_HOW(C,now);
    return (lastDay&&slot===C.slots.length-1?"⏰ ПОСЛЕДНИЕ ЧАСЫ КОНКУРСА! Итоги в "+hmM(C.end):lastDay?"📸 Идёт конкурс историй — итоги сегодня в "+hmM(C.end)+"!":"📸 Идёт конкурс историй — разыгрываем 3 приза!")+"\n\n"+STP(C)+"\n\n"+ST_HOW(C,now)}const last=slot===C.slots.length-1,d2=C.ext&&mskDay(now)!==mskDay(C.start),lastDay=mskDay(now)===mskDay(C.end);
  if(slot===0&&d2)return "🔥 ВЫ ПРОСИЛИ — МЫ ПРОДЛИЛИ! КОНКУРС ИСТОРИЙ ИДЁТ 2 ДНЯ\n\nМногие не успели выложить историю вчера — поэтому даём ещё целый день! Сегодня последний шанс забрать призы:\n\n"+STP(C)+"\n\nЧто нужно сделать:\n"+ST_HOW(C,now)+"\n\nУже участвуешь? Ничего делать не нужно — ты в розыгрыше 🍀 Зови друзей, пусть тоже успеют!";
  if(C.gift&&slot===0&&mskDay(now)!==mskDay(C.start))return "🔥 ВТОРОЙ, ПОСЛЕДНИЙ ДЕНЬ РОЗЫГРЫША NFT-ПОДАРКА!\n\nСегодня в "+hmM(C.end)+" итоги. Ещё не участвуешь? Успеешь за 5 минут:\n\n"+ST_HOW(C,now)+"\n\nПризы:\n"+STP(C);
  if(C.gift&&slot===0)return "🐉 СТАРТ! РОЗЫГРЫШ NFT-ПОДАРКА «ДРАКОНЧИК» С ОШИБКОЙ ПЕЧАТИ\n\nТаких всего 50 на всю игру, стоит 300 ⭐ — и один достанется тебе бесплатно.\n\n"+STP(C)+"\n\nЧто нужно сделать:\n"+ST_HOW(C,now);
  if(slot===0)return "📸 СТАРТ! КОНКУРС ИСТОРИЙ — ПРИЗЫ ТРЁМ ПОБЕДИТЕЛЯМ\n\n"+STP(C)+"\n\nЧто нужно сделать:\n"+ST_HOW(C,now)+"\n\nЧем раньше выложишь — тем больше друзей придёт по твоей ссылке, а за каждого ты ещё и получаешь прокрутки 🔥";
  return (last&&lastDay?"⏰ ПОСЛЕДНИЙ ЧАС КОНКУРСА! До итогов "+fmtLeft(C.end-now):d2?"🔥 Последний день конкурса историй — успей выложить "+stEnd(C,now):C.ext?"📸 Конкурс историй продлён на 2 дня — выложить можно "+stEnd(C,now):"📸 Конкурс историй идёт — выложить можно "+stEnd(C,now))+"\n\n"+STP(C)+"\n\n"+ST_HOW(C,now)}
function storyChan(C,k,now){if(C.nk)return {photo:1,text:(mskDay(now)===mskDay(C.start)?"📸 НОВЫЙ КОНКУРС В «ВОИНАХ ЭПОХ»! 3 ПРИЗА":"📸 Конкурс историй идёт — успей до "+hmM(C.end)+" "+mskDay(C.end).slice(8,10)+"."+mskDay(C.end).slice(5,7)+"!")+"\n\n"+STP(C)+"\n\nКак участвовать:\n"+ST_HOW(C,now)+"\n\n👉 @VoinyEpohBot"};const bot="\n\n👉 @VoinyEpohBot",d2=C.ext&&mskDay(now)!==mskDay(C.start),lastDay=mskDay(now)===mskDay(C.end);
  if(C.gift){const two=mskDay(now)!==mskDay(C.start);
    if(k===0)return {photo:1,text:(two?"🔥 ПОСЛЕДНИЙ ДЕНЬ! РОЗЫГРЫШ NFT-ПОДАРКА":"🐉 РОЗЫГРЫШ NFT-ПОДАРКА В «ВОИНАХ ЭПОХ»!")+"\n\nГлавный приз — «Дракончик» с ошибкой печати: таких всего 50, стоит 300 ⭐\n\n"+STP(C)+"\n\nКак участвовать:\n"+ST_HOW(C,now)+"\n\n"+LOT_PAID+bot};
    return {text:(k===C.chanSlots.length-1&&lastDay?"⏰ Последние часы розыгрыша NFT-подарка — итоги в "+hmM(C.end)+"!":"🐉 Розыгрыш NFT-подарка идёт "+stEnd(C,now)+"!")+"\n\n"+STP(C)+"\n\nНужно: пригласить "+C.fr+" друзей и выложить историю с игрой. Фото и ссылка — в игре, блок «📸 Конкурс». Итоги "+stDay(C,now)+" в "+hmM(C.resAt)+" 🍀"+bot}}
  if(k===0&&d2)return {photo:1,text:"🔥 КОНКУРС ИСТОРИЙ ПРОДЛЁН — ЕЩЁ ОДИН ДЕНЬ!\n\nВы просили — мы продлили: сегодня последний шанс выложить историю и забрать призы.\n\n"+STP(C)+"\n\nКак участвовать:\n"+ST_HOW(C,now)+"\n\n"+LOT_PAID+bot};
  if(k===0)return {photo:1,text:"📸 КОНКУРС ИСТОРИЙ «ВОИНОВ ЭПОХ»!\n\n"+STP(C)+"\n\nКак участвовать:\n"+ST_HOW(C,now)+"\n\n"+LOT_PAID+bot};
  return {text:(k===C.chanSlots.length-1&&lastDay?"⏰ Последний час конкурса историй — итоги в "+hmM(C.end)+"!":"📸 Конкурс историй идёт "+stEnd(C,now)+"!")+"\n\n"+STP(C)+"\n\nФото и ссылка для истории — в игре, блок «📸 Конкурс историй». Итоги "+stDay(C,now)+" в "+hmM(C.resAt)+" 🍀"+bot}}
/* ---------- 💎 розыгрыш сундуков: тексты для бота и канала ---------- */
let CHC=null;const CHP=()=>(CHC&&CHC.lch||LCH).map((x,k)=>MEDAL[k]+" "+x.ic+" "+x.n+" — на "+x.usd).join("\n")+(CHC&&CHC.xbal?CHC.xbal.map((v,k)=>v?"\n"+(k+1)+" место — "+v+" ⭐ на баланс в игре":"").join(""):"");
const CHHOW="👥 Каждый приглашённый друг = 1 билет\n🎬 Нет друзей? Сними видео с игрой в TikTok и пришли ссылку в игре — +1 билет\n📈 Больше билетов — больше шанс\n✅ Друг считается, когда откроет "+CHAL_OPEN+" карточки";
const CHIN="💎 В Сундуке Императора: мифический воин, легенда, 60 прокруток, 6 половинок, VIP Золото на месяц и премиум-пропуск";
function chestText(C,slot,rows,now){CHC=C;const last=C.slots[slot]===C.lastOnly,lastDay=mskDay(now)===mskDay(C.end),h=lotHook(C,rows);
  if(slot===0&&!lastDay)return "💎 СТАРТ! РАЗЫГРЫВАЕМ СУНДУКИ НА $70"+(C.xbal?" + ЗВЁЗДЫ":"")+"\n\n"+CHP()+"\n\n"+CHIN+"\n\n"+CHHOW+"\n\n⏳ Итоги "+dmy(C.end)+" в "+hmM(C.end)+" — бот сам выберет 3 победителей по билетам, сундуки откроются у них в игре автоматически\n\n"+LOT_PAID+"\n\nЖми «Мои билеты» 👇";
  if(slot===0)return "⚡ ПОСЛЕДНИЙ ДЕНЬ РОЗЫГРЫША СУНДУКОВ!\n\nСегодня в "+hmM(C.end)+" бот выберет "+(C.prizes.length>3?C.prizes.length+" победителей":"трёх победителей")+":\n"+CHP()+"\n\n"+h+"\n\n"+CHHOW;
  if(last)return "⏰ ПОСЛЕДНИЙ ЧАС! В "+hmM(C.end)+" разыгрываем Сундук Императора на $40\n\n"+h+"\n\nОдин друг прямо сейчас = ещё один билет. Или сними TikTok — тоже билет 🔥";
  const T=["","☀️ Розыгрыш сундуков в разгаре!","🍀 Каждый друг — ещё один шанс на Сундук Императора","🔥 До розыгрыша "+fmtLeft(C.end-now)+"!","🌙 Вечер — лучшее время звать друзей!"][slot]||"💎 Розыгрыш сундуков идёт!";
  return T+"\n\n"+h+"\n\n"+CHP()+"\n\n"+CHHOW+"\n\n⏳ Итоги "+bigEnd(C,now)}
function chestChan(C,k,now,rows){CHC=C;const bot="\n\n👉 @VoinyEpohBot",lastDay=mskDay(now)===mskDay(C.end),h=lotHook(C,rows||[]),last=C.chanSlots[k]===C.lastOnly;
  if(k===0)return {photo:1,text:(lastDay?"⚡ ПОСЛЕДНИЙ ДЕНЬ! РОЗЫГРЫШ 3 СУНДУКОВ НА $70":"💎 РОЗЫГРЫШ 3 СУНДУКОВ НА $70 — СТАРТ!")+"\n\n"+CHP()+"\n\n"+CHIN+"\n\n"+CHHOW+"\n\n⏳ Итоги "+dmy(C.end)+" в "+hmM(C.end)+". Сундуки откроются у победителей автоматически\n\n"+h+"\n\n"+LOT_PAID+bot};
  if(last)return {text:"⏰ До розыгрыша сундуков остался час!\n\n"+h+"\n\nВ "+hmM(C.end)+" бот случайно выберет трёх победителей по билетам. Позови ещё друга или сними TikTok — это ещё один шанс 🔥"+bot};
  const T=["","☕ Доброе утро! Розыгрыш сундуков идёт","⚡ Розыгрыш Сундука Императора в самом разгаре","🔥 До розыгрыша — "+fmtLeft(C.end-now),"🌙 Вечер — зови друзей, пока все онлайн"][k]||"💎 Розыгрыш сундуков идёт";
  return {text:T+"\n\n"+h+"\n\n"+CHP()+"\n\n"+CHHOW+"\n⏳ Итоги "+bigEnd(C,now)+bot}}
function chalText(C,slot,rows,now){if(C.fr)return frText(C,slot,rows,now);if(C.chest)return chestText(C,slot,rows,now);if(C.big)return bigText(C,slot,rows,now);if(C.story)return storyText(C,slot,now);if(C.vip)return vipText(C,slot,rows,now);if(C.lot)return lotText(C,slot,rows,now);const last=slot===C.slots.length-1,pr=chalPrizes(C);
  const top=rows.slice(0,3).map((r,k)=>MEDAL[k]+" "+r.name+" — "+r.n).join("\n");
  if(C.ext&&C.slots[slot]===C.ext)return "⏰ ВЫ ПРОСИЛИ — МЫ ПРОДЛИЛИ!\n\nМногие были на работе, в школе и по делам и не успели позвать друзей. Поэтому челлендж продлён до "+hmM(C.end)+"! 🔥\n\n"+chalHook(C,rows)+"\n\n"+(top?"Сейчас в топе:\n"+top+"\n\n":"")+"Призы:\n"+pr+"\n\n"+CHAL_X2+"\n\nЖми «Пригласить» и отправляй ссылку 👇";
  if(slot===0)return "🔥 СТАРТ! ЧЕЛЛЕНДЖ ДНЯ: КТО ПРИГЛАСИТ БОЛЬШЕ ДРУЗЕЙ\n\nПрямо сейчас и до "+hmM(C.end)+" зови друзей в «Воины Эпох». Топ-3 получают призы:\n"+pr+"\n\n👥 Считаются только друзья, пришедшие сегодня по твоей ссылке. Позовёт твой друг своего друга — он засчитается и тебе!\n✅ Друг засчитывается, когда откроет "+CHAL_OPEN+" карточки.\n\n📊 Таблица лидеров — в игре на вкладке «Крутить». Жми «Пригласить» и отправляй ссылку!";
  return (last?"⏰ ФИНАЛЬНЫЙ РЫВОК — до конца челленджа "+fmtLeft(C.end-now)+"!":"⚡ ЧЕЛЛЕНДЖ ИДЁТ — до конца "+fmtLeft(C.end-now))+"\n\n"+chalHook(C,rows)+"\n\n"+(top?"Сейчас в топе:\n"+top+"\n\n":"")+CHAL_X2+"\n\nПризы:\n"+pr+"\n\nЗовёшь друга — +1. Он зовёт своего — тебе тоже +1. Итоги в "+hmM(C.end)+" 👇"}
const CHAL_X2="🔥 До 22:00 награда ×2: +"+20+" прокруток за каждого друга, а другу — гарантированная эпическая карточка!";
const frA=n=>n+" "+(n%10===1&&n%100!==11?"друга":"друзей");
function chalHook(C,rows){const L=rows[0];if(!L)return "🤯 В таблице пока пусто! Пригласи 1 друга — и ты сразу на 1 месте с подарком на "+C.prizes[0]+"!";
  if(L.n<=5)return "🤯 ШАНС ОГРОМНЫЙ! У лидера всего "+frN(L.n)+". Пригласи "+frA(L.n+1)+" — и ты на 1 месте с подарком на "+C.prizes[0]+"!";
  return "🏆 У лидера "+frN(L.n)+". Обгони его — и подарок на "+C.prizes[0]+" твой!"}
/* посты в канал: бот должен быть админом канала с правом публикации */
/* посты в канал по своему расписанию (C.chanSlots), если оно задано */
function lotChan(C,k,now,rows){if(C.fr)return frChan(C,k,now,rows);if(C.chest)return chestChan(C,k,now,rows);if(C.big)return bigChan(C,k,now,rows);if(C.story)return storyChan(C,k,now);if(C.vip)return vipChan(C,k,now,rows);const bot="\n\n👉 @VoinyEpohBot",S=C.chanSlots,h=lotHook(C,rows||[]);
  if(k===0)return chanPost(C,0,now,rows);
  if(k===S.length-1)return {text:"⏰ ПОСЛЕДНИЙ ЧАС! До розыгрыша "+PZl(C)+" — "+fmtLeft(C.end-now)+"\n\n"+(C.secret?SEC_LINE+"\n\n":"")+h+(C.multi?"\n\n"+ML(C):"")+"\n\nВ "+hmM(C.end)+" бот случайно выберет "+W1(C)+" по билетам. Ещё можно успеть 🔥"+bot};
  const T=[null,"☕ Доброе утро, воины! Розыгрыш "+PZl(C)+" уже идёт","⚡ Розыгрыш "+PZl(C)+" в самом разгаре","🔥 До розыгрыша "+PZl(C)+" осталось "+fmtLeft(C.end-now)][k]||"🎟 Розыгрыш "+PZl(C)+" идёт";
  return {text:T+"\n\n"+(C.secret?SEC_LINE+"\n\n":"")+h+"\n\n👥 Пригласи "+frA(C.min)+" — и ты участник\n🎟 Каждый друг = +1 билет, друг твоего друга тоже считается\n"+(C.multi?"🏆 Три победителя: "+C.prizes.join(", ")+" — выбираем в ":"🏆 Победитель один — выбираем в ")+hmM(C.end)+"\n\n"+CHAL_X2+bot}}
function chanPost(C,slot,now,rows){rows=rows||[];if(C.story)return slot===0?storyChan(C,0,now):null;if(C.lot){const bot="\n\n👉 @VoinyEpohBot";
  if(slot===0&&C.secret)return {photo:1,text:"🔥 САМЫЙ КРУПНЫЙ РОЗЫГРЫШ В ИСТОРИИ «ВОИНОВ ЭПОХ»!\n\n"+SEC_LINE+"\n\nСегодня с "+hmM(C.start)+" до "+hmM(C.end)+":\n👥 Пригласи "+frA(C.min)+" — и ты в розыгрыше\n🎟 Каждый друг = 1 билет: больше друзей — больше шанс\n🏆 Победитель один — повезти может каждому 🍀\n\n"+LOT_PAID+"\n\n"+CHAL_X2+bot};
  if(slot===0&&C.multi)return {photo:1,text:"⭐ РОЗЫГРЫШ 600 ЗВЁЗД — ТРИ ПОБЕДИТЕЛЯ!\n\n"+ML(C)+"\n\nСегодня с "+hmM(C.start)+" до "+hmM(C.end)+":\n👥 Пригласи "+frA(C.min)+" в «Воины Эпох» — и ты в розыгрыше\n🎟 Каждый друг = 1 билет: чем больше друзей — тем больше шанс\n✅ Считаются только живые друзья, которые играют\n\n"+MNOTE+"\n\n"+LOT_PAID+"\n\n"+CHAL_X2+bot};
  if(slot===0)return {photo:1,text:"🎟 РОЗЫГРЫШ "+C.prizes[0]+" — ВЫИГРАТЬ МОЖЕТ ЛЮБОЙ!\n\nСегодня с "+hmM(C.start)+" до "+hmM(C.end)+":\n👥 Пригласи "+frA(C.min)+" в «Воины Эпох» — и ты в розыгрыше\n🎟 Каждый друг = 1 билет: больше друзей — больше шанс\n🏆 Победитель один — подарок Telegram на "+C.prizes[0]+" или звёзды\n\nВы просили — мы сделали: теперь не нужно быть первым, повезти может каждому 🍀\n\n"+LOT_PAID+"\n\n"+CHAL_X2+bot};
  if(slot===C.slots.length-1)return {text:"⏰ До розыгрыша "+PZl(C)+" остался "+fmtLeft(C.end-now)+"!\n\n"+lotHook(C,rows)+"\n\nВ "+hmM(C.end)+" бот случайно выберет "+W1(C)+" по билетам. Успей позвать друзей 🔥"+bot};
  if(C.slots[slot]===14.5)return {text:"⚡ Половина дня позади — розыгрыш "+PZl(C)+" в "+hmM(C.end)+"!\n\n"+lotHook(C,rows)+"\n\n🎟 Каждый друг = +1 билет"+bot};
  return null}const pr=chalPrizes(C),bot="\n\n👉 @VoinyEpohBot",hook=chalHook(C,rows)+"\n\n"+CHAL_X2+"\n\n";
  if(slot===0)return {photo:1,text:"🔥 ЧЕЛЛЕНДЖ ДНЯ — разыгрываем подарки Telegram!\n\nСегодня с "+hmM(C.start)+" до "+hmM(C.end)+": кто пригласит больше друзей в «Воины Эпох», тот забирает приз 👇\n"+pr+"\n\n💡 Фишка: если твой друг позовёт своего друга, он засчитается и тебе. Чем длиннее цепочка, тем выше ты в таблице!\n\n📊 Таблица лидеров онлайн — вкладка «Крутить»"+bot};
  const H=C.slots[slot];if(H===C.ext)return null;
  if(slot===C.slots.length-1)return {text:"⏰ До конца челленджа "+fmtLeft(C.end-now)+"!\n\n"+hook+"В "+hmM(C.end)+" таблица замирает, и топ-3 получают подарки Telegram. Успей позвать ещё пару друзей 🔥"+bot};
  if(H===14.5)return {text:"⚡ Половина челленджа позади!\n\n"+hook+"Открой игру, глянь таблицу на вкладке «Крутить» и кинь ссылку в пару чатов.\n\nДо "+hmM(C.end)+bot};
  return null}
async function chanSend(env,C,P,img){if(!C.chan||!env.BOT_TOKEN||env.DEV==="1"&&!env.NOTIFY_TEST)return false;
  const kb={inline_keyboard:[[{text:"⚔️ Играть",url:"https://t.me/VoinyEpohBot"}]]};
  try{const r=P.photo?await tgApi(env,"sendPhoto",{chat_id:C.chan,photo:PAGE+(img||C.img||(C.lot?"assets/post-lottery.jpg?v=1":"assets/post-challenge.jpg?v=2")),caption:P.text,reply_markup:kb}):await tgApi(env,"sendMessage",{chat_id:C.chan,text:P.text,reply_markup:kb});return !!r.ok}catch(e){return false}}
async function chanCheck(env,C){if(!C.chan||!env.BOT_TOKEN||env.DEV==="1"&&!env.NOTIFY_TEST)return;const now=Date.now();
  const k=(await kvGet(env,"chan_chk:"+C.id))||{ok:0,at:0,warned:0,fail:0};if(k.ok||now-k.at<10*60e3)return;k.at=now;
  let ok=false,why="";try{const r=await tgApi(env,"getChatMember",{chat_id:C.chan,user_id:+String(env.BOT_TOKEN).split(":")[0]});
    if(!r||!r.ok)why="Telegram ответил: "+((r&&r.description)||"нет ответа");else{const R=r.result||{};ok=R.status==="creator"||R.status==="administrator"&&R.can_post_messages!==false;if(!ok)why=R.status==="administrator"?"у бота нет права «Публикация сообщений»":"бот не администратор канала (статус: "+R.status+")"}}catch(e){why="ошибка связи с Telegram"}
  if(ok){k.ok=1;if(k.warned)for(const a of ADMINS)await notify(env,a,"✅ Всё в порядке: бот снова может публиковать в канал "+C.chan+". Посты выйдут по расписанию.","⚔️ Открыть")}
  else{k.fail=(k.fail||0)+1;console.error("chancheck",why);   // разовый сбой связи — не повод пугать: предупреждаем только после двух неудач подряд
    if(k.fail>=2&&!k.warned){k.warned=1;for(const a of ADMINS)await notify(env,a,"⚠️ Бот не может публиковать в канал "+C.chan+".\n\nПричина: "+why+".\n\nПроверю снова через 10 минут.","⚔️ Открыть")}}
  await kvSet(env,"chan_chk:"+C.id,k)}
/* ---------- казино: журнал игр, лента крупных выигрышей для всех и статистика для админа ---------- */
/* 🔥 бегущая строка: крутые выпадения всех игроков */
async function hypeAdd(env,uid,txt,big){try{await env.DB.prepare("INSERT INTO hype(t,uid,txt,big) VALUES(?,?,?,?)").bind(Date.now(),uid,txt,big?1:0).run();delete CACHE_HYPE.v}catch(e){}}
const CACHE_HYPE={};async function hypeList(env){const now=Date.now();if(CACHE_HYPE.v&&now-CACHE_HYPE.t<8e3)return CACHE_HYPE.v;
  const L=(await env.DB.prepare("SELECT h.id,h.t,h.txt,h.big,COALESCE(u.nick,u.name) AS name FROM hype h LEFT JOIN users u ON u.id=h.uid WHERE h.t>? ORDER BY h.id DESC LIMIT 20").bind(now-24*36e5).all()).results;try{const A=await kvGet(env,"hype_ad");if(A&&A.until>now)L.unshift({id:-1,t:now,txt:"📣 набирает воинов — вступай! 👥 "+A.n+"/"+CLAN.max,big:1,name:"🛡 Клан «"+A.name+"»",ad:A.clan})}catch(e){}
  CACHE_HYPE.v=L;CACHE_HYPE.t=now;return L}
function hypeCards(res){const out=[],seen=new Set(),add=c=>{if(c&&typeof c==="object"&&c.h!=null&&c.f!=null&&!seen.has(c)){seen.add(c);out.push(c)}};
  if(res&&typeof res==="object")for(const k of Object.keys(res)){const v=res[k];if(Array.isArray(v))v.forEach(add);else add(v)}return out}
async function jpGet(env){const v=await kvGet(env,"jp");return v&&v.v>0?v:{v:JP.seed,w:null}}
async function jpAdd(env,bet){if(!(bet>0))return;try{const J0=await jpGet(env);J0.v=Math.round(J0.v+bet*JP.cut);await kvSet(env,"jp",J0)}catch(e){}}
const mskDayOf=t=>new Date(t+3*36e5).toISOString().slice(0,10);
async function cbInfo(env,uid,st){const now=Date.now(),d0=Date.parse(mskDayOf(now)+"T00:00:00Z")-3*36e5,r=await env.DB.prepare("SELECT COALESCE(SUM(bet),0) AS b,COALESCE(SUM(win),0) AS w FROM cas_log WHERE uid=? AND at>=? AND at<?").bind(uid,d0-864e5,d0).first();
  const loss=Math.max(0,(r.b||0)-(r.w||0)),amt=Math.min(CSB.max,Math.floor(loss*CSB.pct));return {amt,taken:(st&&st.cbDay)===mskDayOf(now)}}
/* 🚀 Онлайн-ракетка: общие раунды для всех. 8 с ставки → взлёт → взрыв в точке, которую сервер выбрал заранее (её никто не видит до взрыва) → 4 с пауза */
const rocT=m=>Math.log(m)/RKT.k*1e3;
async function rocCur(env,now){let R=await env.DB.prepare("SELECT * FROM roc_round ORDER BY id DESC LIMIT 1").first();
  if(!R||now>=R.ct+RKT.pause){const id=(R?R.id:0)+1,fs=now+RKT.bet,cr=rkCr(),ct=fs+Math.ceil(rocT(cr));await env.DB.prepare("INSERT OR IGNORE INTO roc_round(id,fs,cr,ct) VALUES(?,?,?,?)").bind(id,fs,cr,ct).run();
    try{await env.DB.prepare("DELETE FROM roc_round WHERE id<?").bind(id-200).run();await env.DB.prepare("DELETE FROM roc_bet WHERE rid<?").bind(id-200).run()}catch(e){}
    R=await env.DB.prepare("SELECT * FROM roc_round WHERE id=?").bind(id).first()}return R}
async function rocPay(env,uid,rid,m,b,now){const w=Math.floor(b*m),u=await env.DB.prepare("UPDATE roc_bet SET out_m=?,win=? WHERE rid=? AND uid=? AND out_m IS NULL").bind(m,w,rid,uid).run();if(u.meta.changes!==1)return 0;
  await doAction(env,{id:uid,name:"Игрок"},"map_grant",{runes:w},{grant:true});await casLog(env,uid,"rk",0,w,null,m);if(m>=5&&w>=5000)await hypeAdd(env,uid,"🚀 забрал ракетку на ×"+m+" · +"+w.toLocaleString("ru")+" 💠",m>=20);return w}
async function rocSettle(env,R,now){const L=(await env.DB.prepare("SELECT b.uid,b.b,b.auto,b.rid,r.fs FROM roc_bet b JOIN roc_round r ON r.id=b.rid WHERE b.out_m IS NULL AND b.auto>0 AND b.auto<r.cr AND r.fs<? AND b.rid>=? LIMIT 200").bind(now,R.id-3).all()).results;
  for(const x of L)if(now-x.fs>=rocT(x.auto))await rocPay(env,x.uid,x.rid,x.auto,x.b,now)}
const ROCS={};
async function rocApi(env,me,a,p){const now=Date.now();const R=await rocCur(env,now);await rocSettle(env,R,now);
  if(a==="roc_bet"){if(now>=R.fs)fail("Ракета уже в полёте — ставь на следующий раунд");if(await env.DB.prepare("SELECT 1 FROM roc_bet WHERE rid=? AND uid=?").bind(R.id,me.id).first())fail("Ставка уже сделана");
    const b=Math.floor(+p.bet||0),au=+p.auto||0,auto=au>=1.1&&au<=RKT.cap?Math.round(au*100)/100:0;const r=await doAction(env,me,"cas_rk_bet",{bet:b},{grant:true});
    await env.DB.prepare("INSERT INTO roc_bet(rid,uid,name,b,auto,t) VALUES(?,?,?,?,?,?)").bind(R.id,me.id,me.nick||me.name||"Игрок",b,auto,now).run();await casLog(env,me.id,"rk",b,0);await jpAdd(env,b);delete ROCS.v}
  if(a==="roc_out"){const B=await env.DB.prepare("SELECT * FROM roc_bet WHERE rid=? AND uid=?").bind(R.id,me.id).first();if(!B)fail("Ставки в этом раунде нет");if(B.out_m!=null)fail("Уже забрал");
    if(now<R.fs)fail("Ракета ещё не взлетела");if(now>=R.ct)fail("💥 Ракета уже взорвалась");const m=Math.min(rkM(now-R.fs),R.cr);if(m>=R.cr)fail("💥 Ракета уже взорвалась");await rocPay(env,me.id,R.id,m,B.b,now);delete ROCS.v}
  if(!ROCS.v||now-ROCS.t>600||ROCS.id!==R.id){const bets=(await env.DB.prepare("SELECT uid,name,b,auto,out_m,win FROM roc_bet WHERE rid=? ORDER BY b DESC LIMIT 40").bind(R.id).all()).results,n=((await env.DB.prepare("SELECT COUNT(*) AS n,COALESCE(SUM(b),0) AS s FROM roc_bet WHERE rid=?").bind(R.id).first())||{});
    const hist=(await env.DB.prepare("SELECT cr FROM roc_round WHERE ct<? ORDER BY id DESC LIMIT 14").bind(now).all()).results.map(x=>x.cr);ROCS.v={bets,n:n.n||0,sum:n.s||0,hist};ROCS.t=now;ROCS.id=R.id}
  const crashed=now>=R.ct,ph=now<R.fs?"bet":crashed?"crash":"fly",my=await env.DB.prepare("SELECT b,auto,out_m,win FROM roc_bet WHERE rid=? AND uid=?").bind(R.id,me.id).first();
  return {id:R.id,ph,now,fs:R.fs,cr:crashed?R.cr:null,next:crashed?R.ct+RKT.pause:null,k:RKT.k,bets:ROCS.v.bets.map(x=>({name:x.name,b:x.b,out:x.out_m,win:x.win,me:x.uid===me.id?1:0,lost:crashed&&x.out_m==null?1:0})),n:ROCS.v.n,sum:ROCS.v.sum,hist:ROCS.v.hist,my:my||null}}
async function casLog(env,uid,g,bet,win,gift,m){try{await env.DB.prepare("INSERT INTO cas_log(uid,g,bet,win,gift,gno,m,at) VALUES(?,?,?,?,?,?,?,?)").bind(uid,g,bet|0,win|0,gift?gift.k:null,gift?gift.no:null,m||null,Date.now()).run()}catch(e){console.error("caslog",e)}}
async function casFeed(env){return cached("casfeed",5e3,async()=>(await env.DB.prepare("SELECT l.g,l.bet,l.win,l.gift,l.gno,l.m,l.at,COALESCE(u.nick,u.name) AS name FROM cas_log l LEFT JOIN users u ON u.id=l.uid WHERE l.gift IS NOT NULL OR l.win>=50000 OR (l.g='slot' AND l.m>=8) ORDER BY l.id DESC LIMIT 20").all()).results)}
async function casStats(env){const now=Date.now(),d0=dayNum(now)*864e5-TZ;
  const agg=async from=>(await env.DB.prepare("SELECT g,COUNT(*) AS n,SUM(bet) AS bet,SUM(win) AS win,COUNT(DISTINCT uid) AS players,SUM(gift IS NOT NULL) AS gifts FROM cas_log WHERE at>=? GROUP BY g").bind(from).all()).results;
  const tot=async from=>await env.DB.prepare("SELECT COUNT(*) AS n,COALESCE(SUM(bet),0) AS bet,COALESCE(SUM(win),0) AS win,COUNT(DISTINCT uid) AS players FROM cas_log WHERE at>=?").bind(from).first();
  const top=(await env.DB.prepare("SELECT l.uid,COALESCE(u.nick,u.name) AS name,SUM(l.win)-SUM(l.bet) AS net,COUNT(*) AS n FROM cas_log l LEFT JOIN users u ON u.id=l.uid WHERE l.at>=? GROUP BY l.uid ORDER BY net DESC LIMIT 5").bind(d0).all()).results;
  const lose=(await env.DB.prepare("SELECT l.uid,COALESCE(u.nick,u.name) AS name,SUM(l.win)-SUM(l.bet) AS net,COUNT(*) AS n FROM cas_log l LEFT JOIN users u ON u.id=l.uid WHERE l.at>=? GROUP BY l.uid ORDER BY net ASC LIMIT 5").bind(d0).all()).results;
  const gifts=(await env.DB.prepare("SELECT l.gift,l.gno,l.at,COALESCE(u.nick,u.name) AS name FROM cas_log l LEFT JOIN users u ON u.id=l.uid WHERE l.gift IS NOT NULL ORDER BY l.id DESC LIMIT 15").all()).results;
  return {today:{...(await tot(d0)),by:await agg(d0)},week:{...(await tot(now-7*864e5)),by:await agg(now-7*864e5)},top,lose,gifts}}
/* выдача бесценной карточки-коллаборации. Она одна на весь мир: если уже выдана — не создаём вторую */
async function collabGrant(env,uid){if(await env.DB.prepare("SELECT 1 FROM cards WHERE f=6").first())return null;
  const r=await env.DB.prepare("INSERT INTO cards(owner,h,f,no,sn,nice,hue,v,stats,xp,wins,stars,created,how) VALUES(?,?,6,1,'А777МР77',0,190,0,?,0,0,0,?,'prize') RETURNING id").bind(uid,COLLAB,JSON.stringify([700,700,700,700,700]),Date.now()).first();
  return r?r.id:null}
let chalBusy=null;
async function chalTick(env){if(chalBusy)return chalBusy;chalBusy=(async()=>{const C=await chalCfg(env),now=Date.now();if(!C||now>(C.resAt||C.end)+36e5)return;
  if(C.story&&now>=C.end){const st0=(await kvGet(env,"chal_st:"+C.id))||{};if(now>=C.resAt&&!st0.sfin){st0.sfin=1;await kvSet(env,"chal_st:"+C.id,st0);await storyDraw(env,C)}if(now>=C.end+36e5)return}
  if(now<C.end)await chanCheck(env,C);
  if(now<C.start-3600e3)return;
  const st=(await kvGet(env,"chal_st:"+C.id))||{slot:-1,after:0,fin:0,ch:{}};st.ch=st.ch||{};
  {const dk=mskDay(now);if(!st.day)st.day=dk;else if(st.day!==dk){st.day=dk;st.slot=-1;st.after=0;st.done=0;st.n=0;st.cs={};st.ch={}}}   // многодневный конкурс: расписание рассылок заново каждый день
  // итоги: фиксируем таблицу и пишем победителям, админу и в канал
  if(now>=C.end&&!st.fin&&!C.story){delete topCache.chalb;const rows=(await chalBoard(env,C)).slice(0,50);await kvSet(env,"chal_res:"+C.id,{rows,at:now});st.fin=1;st.res=0;await kvSet(env,"chal_st:"+C.id,st)}
  if(st.fin===1&&!st.res&&C.lot){st.res=1;await kvSet(env,"chal_st:"+C.id,st);const R=(await kvGet(env,"chal_res:"+C.id))||{},rows=R.rows||[];
    const all=await chalBoard(env,C),P=lotIn(C,all),T=P.reduce((a,r)=>a+r.n,0),W=lotDraw(C,all);R.winner=W||null;R.players=P.length;R.tickets=T;await kvSet(env,"chal_res:"+C.id,R);
    if(C.vip){const Ws=lotDrawN(C,all,3),V=VIP_T[C.vip],ms=(C.vipDays||30)*864e5;R.winners=Ws;await kvSet(env,"chal_res:"+C.id,R);for(let k=0;k<Ws.length;k++)await trophyAdd(env,Ws[k].uid,"chal:"+C.id,MEDAL[k]||"🎖",(k+1)+" место в розыгрыше: "+String(C.prizes[k]||"приз").replace(/<[^>]*>/g,""));
      for(let k=0;k<Ws.length;k++){const w=Ws[k];await env.DB.prepare("UPDATE users SET vip_until=MAX(COALESCE(vip_until,0),?)+?,vip_t=MAX(COALESCE(vip_t,0),?) WHERE id=?").bind(now,ms,C.vip,w.uid).run();
        await notify(env,w.uid,MEDAL[k]+" ТЫ ВЫИГРАЛ VIP НА МЕСЯЦ!\n\nУ тебя было "+tk(w.n)+" из "+T+" — и удача выбрала тебя 🍀\n\n"+V.ic+" "+V.n+" уже включён на "+(C.vipDays||30)+" дней: "+V.sp+" прокруток каждые 4 часа, +"+V.ex+" обмена рун в день, 360 мест для карточек и корона у ника. Заходи и пользуйся!","👑 Открыть игру")}
      for(const a of ADMINS)await notify(env,a,"👑 Розыгрыш 3 VIP ("+C.id+"): участников "+P.length+", билетов "+T+".\n\nПобедители (VIP уже выдан автоматически):\n"+(Ws.map((w,k)=>MEDAL[k]+" "+w.name+" (id "+w.uid+") — "+tk(w.n)).join("\n")||"никто не набрал "+C.min+" друзей")+"\n\nВсе участники:\n"+(P.slice(0,30).map(r=>r.name+" (id "+r.uid+") — "+tk(r.n)).join("\n")||"—"),"⚔️ Открыть");
      await chanSend(env,C,{photo:Ws.length?1:0,text:Ws.length?"🎉 ИТОГИ РОЗЫГРЫША 3 VIP НА МЕСЯЦ!\n\nУчастников: "+P.length+", билетов: "+T+"\n\n"+Ws.map((w,k)=>MEDAL[k]+" "+w.name+" — "+tk(w.n)).join("\n")+"\n\n👑 Поздравляем! VIP уже включён у победителей на 30 дней — бот написал им в личку.\n\nСпасибо всем, кто звал друзей — следующий розыгрыш скоро 🔥\n\n👉 @VoinyEpohBot":"👑 Розыгрыш 3 VIP завершён: никто не набрал "+frA(C.min)+". VIP переносятся на следующий розыгрыш 🔥\n\n👉 @VoinyEpohBot"},Ws.length?"assets/post-vip-win.jpg?v=1":null);
      return}
    if(C.chest){CHC=C;const LL=C.lch||LCH,Ws=lotDrawN(C,all,C.prizes.length||3);R.winners=Ws;await kvSet(env,"chal_res:"+C.id,R);for(let k=0;k<Ws.length;k++)await trophyAdd(env,Ws[k].uid,"chal:"+C.id,MEDAL[k]||"🎖",(k+1)+" место в розыгрыше: "+String(C.prizes[k]||"приз").replace(/<[^>]*>/g,""));const log=[];
      for(let k=0;k<Ws.length;k++){const w=Ws[k],X=LL[k];if(!X){const amt=(C.xbal||[])[k]||0;if(amt)await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(amt,w.uid).run();log.push([amt+" ⭐ на баланс"]);
          await notify(env,w.uid,(k+1)+" МЕСТО В РОЗЫГРЫШЕ СУНДУКОВ! 🎉\n\nУ тебя было "+tk(w.n)+" из "+T+" — и удача тебя заметила 🍀\n\n⭐ "+amt+" звёзд уже на твоём балансе в игре — трать в Сокровищнице на что захочешь!","⭐ Открыть игру");continue}
        const got=await chestGive(env,w.uid,w.name,k,C);log.push(got);
        await notify(env,w.uid,(MEDAL[k]||"🎖")+" ТЫ ВЫИГРАЛ "+X.ic+" "+X.n.toUpperCase()+"!\n\nУ тебя было "+tk(w.n)+" из "+T+" — и удача выбрала тебя 🍀\n\nСундуки уже ждут тебя в игре — заходи и открой их сам:\n"+X.d.map(x=>"• "+x).join("\n")+"\n\n🎁 Открыть сундуки 🔥","🎁 Открыть игру")}
      for(const a of ADMINS)await notify(env,a,"💎 Розыгрыш сундуков "+C.id+": участников "+P.length+", билетов "+T+".\n\nПобедители (сундуки выданы автоматически):\n"+(Ws.map((w,k)=>(MEDAL[k]||"🎖")+" "+w.name+" (id "+w.uid+") — "+tk(w.n)+(w.tt?" (вкл. TikTok)":"")+" → "+C.prizes[k]+"\n   "+log[k].join(", ")).join("\n")||"никто не набрал билетов")+"\n\nВсе участники:\n"+(P.slice(0,30).map(r=>r.name+" (id "+r.uid+") — "+tk(r.n)).join("\n")||"—"),"⚔️ Открыть");
      await chanSend(env,C,{text:Ws.length?"🎉 ИТОГИ РОЗЫГРЫША СУНДУКОВ!\n\nУчастников: "+P.length+", билетов: "+T+"\n\n"+Ws.map((w,k)=>(MEDAL[k]||"🎖")+" "+w.name+" — "+(LL[k]?LL[k].ic+" "+LL[k].n:"⭐ "+C.prizes[k]+" на баланс")+" ("+tk(w.n)+")").join("\n")+"\n\nПоздравляем! Сундуки уже ждут победителей в игре — откроют сами 🎁 Спасибо всем, кто звал друзей"+(C.tt?" и снимал видео":"")+" — следующий розыгрыш скоро 🔥\n\n👉 @VoinyEpohBot":"💎 Розыгрыш завершён — в этот раз никто не набрал билетов. Сундуки переносятся на следующий розыгрыш 🔥\n\n👉 @VoinyEpohBot"});
      return}
    if(C.big){const Ws=lotDrawN(C,all,3);R.winners=Ws;await kvSet(env,"chal_res:"+C.id,R);for(let k=0;k<Ws.length;k++)await trophyAdd(env,Ws[k].uid,"chal:"+C.id,MEDAL[k]||"🎖",(k+1)+" место в розыгрыше: "+String(C.prizes[k]||"приз").replace(/<[^>]*>/g,""));
      for(let k=0;k<Ws.length;k++){const w=Ws[k];await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(C.usd[k],w.uid).run();
        if(C.sp[k])try{await doAction(env,{id:w.uid,name:w.name},"tour_prize",{sp:C.sp[k]},{tour:1})}catch(e){console.error("bigsp",e)}
        await notify(env,w.uid,MEDAL[k]+" ТЫ ЗАНЯЛ "+(k+1)+" МЕСТО В РОЗЫГРЫШЕ!\n\nУ тебя было "+tk(w.n)+" из "+T+" — и удача выбрала тебя 🍀\n\n🎁 Твой приз: "+C.prizes[k]+" ("+C.usd[k]+" ⭐ уже на игровом балансе)"+(C.sp[k]?" + "+C.sp[k]+" прокруток":"")+"."+(k===0?"\n\n✍️ А ещё мы сделаем карточку специально для тебя — с твоей подписью! Напиши @voinyepohbotadmn: какого героя хочешь и какую подпись поставить.":"")+"\n\nЗвёздами с баланса можно оплатить любую покупку в игре.","⭐ Открыть игру")}
      for(const a of ADMINS)await notify(env,a,"🎟 Розыгрыш "+C.id+": участников "+P.length+", билетов "+T+".\n\nПобедители (баланс и прокрутки уже выданы):\n"+(Ws.map((w,k)=>MEDAL[k]+" "+w.name+" (id "+w.uid+") — "+tk(w.n)+" → "+C.prizes[k]+" = "+C.usd[k]+" ⭐"+(C.sp[k]?" + "+C.sp[k]+" 🎴":"")).join("\n")||"никто не пригласил друзей")+(Ws[0]?"\n\n✍️ 1 месту нужно сделать именную карточку с подписью — ему сказано написать в @voinyepohbotadmn.":"")+"\n\nВсе участники:\n"+(P.slice(0,30).map(r=>r.name+" (id "+r.uid+") — "+tk(r.n)).join("\n")||"—"),"⚔️ Открыть");
      await chanSend(env,C,{text:Ws.length?"🎉 ИТОГИ РОЗЫГРЫША!\n\nУчастников: "+P.length+", билетов: "+T+"\n\n"+Ws.map((w,k)=>MEDAL[k]+" "+w.name+" — "+C.prizes[k]+(C.sp[k]?" + "+C.sp[k]+" прокруток":"")+(k===0?" + именная карточка ✍️":"")+" ("+tk(w.n)+")").join("\n")+"\n\nПоздравляем! Призы уже на игровом балансе победителей ⭐ Спасибо всем, кто звал друзей — следующий розыгрыш скоро 🔥\n\n👉 @VoinyEpohBot":"🎟 Розыгрыш завершён — в этот раз никто не пригласил друзей. Следующий скоро!\n\n👉 @VoinyEpohBot"});
      return}
    if(C.multi){const Ws=lotDrawN(C,all,3);R.winners=Ws;await kvSet(env,"chal_res:"+C.id,R);for(let k=0;k<Ws.length;k++)await trophyAdd(env,Ws[k].uid,"chal:"+C.id,MEDAL[k]||"🎖",(k+1)+" место в розыгрыше: "+String(C.prizes[k]||"приз").replace(/<[^>]*>/g,""));
       for(let k=0;k<Ws.length;k++){const w=Ws[k],amt=C.bal[k];await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(amt,w.uid).run();
         let vipText="";if(C.vipDays){const V=C.vipTier||1,u=await env.DB.prepare("SELECT vip_until,vip_t FROM users WHERE id=?").bind(w.uid).first()||{},vipNow=Date.now(),until=Math.max(vipNow,u.vip_until||0)+C.vipDays*864e5,t=(u.vip_until||0)>vipNow?Math.max(u.vip_t||1,V):V;
           await env.DB.prepare("UPDATE users SET vip_until=?,vip_t=? WHERE id=?").bind(until,t,w.uid).run();vipText="\n\n👑 VIP включён на "+C.vipDays+" дней."}
         await trophyAdd(env,w.uid,"chal:"+C.id,MEDAL[k],"Место "+(k+1)+" в розыгрыше друзей");
         await notify(env,w.uid,MEDAL[k]+" ТЫ ВЫИГРАЛ "+(k+1)+" МЕСТО В РОЗЫГРЫШЕ!\n\nУ тебя было "+tk(w.n)+" из "+T+" — и удача выбрала тебя 🍀\n\n⭐ "+amt+" звёзд уже на твоём игровом балансе!"+vipText+"\n\nЗвёздами можно оплатить покупки в игре.","⭐ Открыть игру",PAGE)}
       for(const a of ADMINS)await notify(env,a,"🎟 Розыгрыш "+C.id+": участников "+P.length+", билетов "+T+".\n\nПобедители:\n"+(Ws.map((w,k)=>MEDAL[k]+" "+w.name+" (id "+w.uid+") — "+tk(w.n)+" → "+C.bal[k]+" ⭐"+(C.vipDays?" + VIP "+C.vipDays+" дн.":"")).join("\n")||"никто не набрал "+C.min+" друзей")+"\n\nВсе участники:\n"+(P.slice(0,30).map(r=>r.name+" (id "+r.uid+") — "+tk(r.n)).join("\n")||"—"),"⚔️ Открыть");
       await chanSend(env,C,{text:Ws.length?"🎉 ИТОГИ РОЗЫГРЫША ЗА ДРУЗЕЙ!\n\nУчастников: "+P.length+", билетов: "+T+"\n\n"+Ws.map((w,k)=>MEDAL[k]+" "+w.name+" — "+C.prizes[k]+" ("+tk(w.n)+")").join("\n")+"\n\nПризы отправлены победителям автоматически. Спасибо всем, кто звал друзей!":"🎟 Розыгрыш завершён: квалифицированных билетов не набрано."});
      return}
    let card=null;if(W&&C.secret)card=await collabGrant(env,W.uid);
    if(W&&C.secret)await notify(env,W.uid,"🎉 ТЫ ВЫИГРАЛ САМЫЙ КРУПНЫЙ РОЗЫГРЫШ!\n\nУ тебя было "+tk(W.n)+" из "+T+" — и удача выбрала тебя 🍀\n\n🤝 Твой секретный приз — бесценная карточка-коллаборация «Воины Эпох × Номерок» с номером А777МР 77! Она одна во всём мире"+(card?" и уже лежит в твоей коллекции":"")+".\n\n💎 У неё нет оценки: продать её можно только на рынке, и цену назначаешь ты сам. Подарок лично от «Номерка».","💎 Открыть карточку");
    else if(W)await notify(env,W.uid,"🎉 ТЫ ВЫИГРАЛ РОЗЫГРЫШ "+C.prizes[0]+"!\n\nУ тебя было "+tk(W.n)+" из "+T+" — и удача выбрала тебя 🍀\n\nТвой приз: подарок Telegram на "+C.prizes[0]+" или звёзды на ту же сумму. Напиши @voinyepohbotadmn, что выбираешь, и пришли свой ID: "+W.uid,"⚔️ Играть");
    for(const a of ADMINS)await notify(env,a,"🎟 Розыгрыш "+C.id+": участников "+P.length+", билетов "+T+".\n\nПобедитель: "+(W?W.name+" (id "+W.uid+") — "+tk(W.n)+" (сам "+W.d+" + друзья "+W.l2+")":"никто не набрал "+C.min+" друзей")+"\n\nВсе участники:\n"+(P.slice(0,30).map(r=>r.name+" (id "+r.uid+") — "+tk(r.n)).join("\n")||"—")+"\n\nПеред выдачей проверь, что друзья живые.","⚔️ Открыть");
    if(C.secret){await chanSend(env,C,{text:W?"🎉 ИТОГИ САМОГО КРУПНОГО РОЗЫГРЫША!\n\nУчастников: "+P.length+", билетов: "+T+"\n🍀 Победитель: "+W.name+" ("+tk(W.n)+")!\n\n🤫 А теперь секрет: главный приз — БЕСЦЕННАЯ карточка-коллаборация «Воины Эпох × Номерок» с номером А777МР 77. Одна на весь мир. Продать её можно только на рынке — и цену назначает сам владелец 💎\n\nПодарок лично от «Номерка» 🤝 Поздравляем!\n\n👉 @VoinyEpohBot":"🎟 Розыгрыш завершён: никто не набрал "+frA(C.min)+". Секретный приз остаётся у нас — разыграем его в следующий раз 🔥\n\n👉 @VoinyEpohBot"});return}
    await chanSend(env,C,{text:W?"🎉 ИТОГИ РОЗЫГРЫША "+C.prizes[0]+"\n\nУчастников: "+P.length+", билетов: "+T+"\n🍀 Победитель: "+W.name+" ("+tk(W.n)+")!\n\nПоздравляем! Бот уже написал победителю в личку 🎁 Спасибо всем, кто звал друзей — следующий розыгрыш скоро 🔥\n\n👉 @VoinyEpohBot":"🎟 Розыгрыш завершён: никто не набрал "+frA(C.min)+". Приз переносится на следующий розыгрыш — он будет ещё больше 🔥\n\n👉 @VoinyEpohBot"});
    return}
  if(st.fin===1&&!st.res){const rows=((await kvGet(env,"chal_res:"+C.id))||{}).rows||[];st.res=1;await kvSet(env,"chal_st:"+C.id,st);
    for(let k=0;k<3&&k<rows.length;k++)await notify(env,rows[k].uid,MEDAL[k]+" Поздравляем! Ты занял "+(k+1)+" место в челлендже: "+frN(rows[k].n)+".\n\nТвой приз: подарок Telegram на "+C.prizes[k]+" или звёзды на ту же сумму. Напиши @voinyepohbotadmn, что выбираешь, и пришли свой ID: "+rows[k].uid,"⚔️ Играть");
    const list=rows.slice(0,10).map((r,k)=>(k+1)+". "+r.name+" (id "+r.uid+") — "+r.n+" (сам "+r.d+" + друзья "+r.l2+")").join("\n")||"никого";
    for(const a of ADMINS)await notify(env,a,"🏁 Итоги челленджа "+C.id+":\n\n"+list+"\n\nПеред выдачей проверь, что друзья живые (не пустые аккаунты).","⚔️ Открыть");
    if(rows.length)await chanSend(env,C,{text:"🏁 ИТОГИ ЧЕЛЛЕНДЖА\n\n"+rows.slice(0,3).map((r,k)=>MEDAL[k]+" "+r.name+" — "+frN(r.n)+" → подарок на "+C.prizes[k]).join("\n")+"\n\nПобедителям бот уже написал в личку 🎁 Спасибо всем, кто звал друзей — нас стало больше 🔥\n\n👉 @VoinyEpohBot"});
    return}
  // рассылка по слотам (часы по Минску, можно дробные: 8.5 = 8:30)
  const h=new Date(now+TZ),day0=Date.UTC(h.getUTCFullYear(),h.getUTCMonth(),h.getUTCDate())-TZ,slotAt=k=>day0+C.slots[k]*36e5;
  if(C.chanSlots){st.cs=st.cs||{};for(let k=0;k<C.chanSlots.length;k++){const at=day0+C.chanSlots[k]*36e5;
    if(now>=at&&now<at+CHAL_LATE&&at>=C.start-3600e3&&at<C.end&&!st.cs[k]&&!(C.lastOnly===C.chanSlots[k]&&mskDay(now)!==mskDay(C.end))){st.cs[k]=1;await kvSet(env,"chal_st:"+C.id,st);const P=lotChan(C,k,now,now>=C.start?await chalBoard(env,C):[]);if(P&&C.imgs&&C.imgs[k])P.photo=1;if(P)await chanSend(env,C,P,C.imgs&&C.imgs[k])}}}
  let s=-1;for(let k=0;k<C.slots.length;k++)if(now>=slotAt(k)&&now<slotAt(k)+CHAL_LATE&&slotAt(k)>=C.start-3600e3&&slotAt(k)<C.end&&!(C.lastOnly===C.slots[k]&&mskDay(now)!==mskDay(C.end)))s=k;
  if(s<0)return;
  if(!C.chanSlots&&!st.ch[s]){st.ch[s]=1;await kvSet(env,"chal_st:"+C.id,st);const P=chanPost(C,s,now,now>=C.start?await chalBoard(env,C):[]);if(P)await chanSend(env,C,P)}
  if(st.slot>s||st.slot===s&&st.done)return;
  if(st.slot!==s){st.slot=s;st.after=0;st.done=0;st.n=0}
  const rows=now>=C.start?await chalBoard(env,C):[],text=chalText(C,s,rows,now);
  const us=(await env.DB.prepare("SELECT id FROM users WHERE pm=1 AND id>? ORDER BY id LIMIT 25").bind(st.after).all()).results;
  for(const u of us){if(await notify(env,u.id,text,C.story?"📸 Участвовать":C.lot?"🎟 Мои билеты":"👥 Открыть таблицу",null,C.imgs&&C.imgs[s]?PAGE+C.imgs[s]:s===0?PAGE+(C.img||(C.lot?"assets/post-lottery.jpg?v=1":"assets/post-challenge.jpg?v=2")):C.ext&&C.slots[s]===C.ext?PAGE+"assets/post-extend.jpg?v=1":null))st.n++;st.after=u.id}
  if(us.length<25)st.done=1;await kvSet(env,"chal_st:"+C.id,st)})().finally(()=>{chalBusy=null});return chalBusy}

async function storyGet(env,me,C,now){if(now>=C.resAt+864e5)return null;const E=await env.DB.prepare("SELECT tg,ig,t FROM story_entries WHERE contest=? AND uid=?").bind(C.id,me.id).first();
  const n=((await env.DB.prepare("SELECT COUNT(*) AS n FROM story_entries WHERE contest=?").bind(C.id).first())||{}).n||0;
  const came=((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE ref=? AND created>=?").bind(me.id,C.start).first())||{}).n||0;
  const frOk=C.fr?((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE ref=? AND created>=? AND COALESCE(json_extract(state,'$.nOp'),0)>=?").bind(me.id,C.start,CHAL_OPEN).first())||{}).n||0:0;
  const res=now>=C.resAt?await kvGet(env,"story_res:"+C.id):null;
  return {id:C.id,story:1,nb:C.nb?1:0,start:C.start,end:C.end,resAt:C.resAt,phase:now<C.start?"soon":now<C.end?"on":now<C.resAt?"wait":"done",left:Math.max(0,(now<C.start?C.start:now<C.end?C.end:C.resAt)-now),prizes:C.prizes,fr:C.fr||0,frOk,gift:C.gift||null,post:C.img,nk:C.nk||0,ch:C.chests?1:0,ex:C.ex||null,
    img:C.storyImg,link:"https://t.me/"+(env.BOT_USERNAME||"VoinyEpohBot")+"?startapp=r_"+me.id,me:E?{tg:E.tg||"",ig:E.ig||"",t:E.t}:null,players:n,came,
    winners:res&&res.conf?res.win.filter(w=>w.ok).map(w=>({place:w.place,name:w.name})):null,top:[],me2:{}}}
const stHandle=v=>{v=String(v||"").trim().replace(/^https?:\/\/(www\.)?(instagram\.com|t\.me)\//i,"").replace(/^@/,"").replace(/[/?#].*$/,"");return /^[A-Za-z0-9_.]{3,40}$/.test(v)?v:""};
async function storyJoin(env,me,p){const C=await chalCfg(env),now=Date.now();if(!C||!C.story)fail("Сейчас нет конкурса историй");if(now<C.start)fail("Конкурс ещё не начался");if(now>=C.end)fail("Участвовать можно было до "+hmM(C.end));
  const tg=stHandle(p.tg),ig=stHandle(p.ig);if(!tg&&!ig)fail(C.nb?"Укажи свой ник в Telegram — по нему проверим @VoinyEpohBot в профиле":"Укажи свой ник в Telegram или Instagram — по нему мы проверим историю");
  await env.DB.prepare("INSERT INTO story_entries(contest,uid,tg,ig,t) VALUES(?,?,?,?,?) ON CONFLICT(contest,uid) DO UPDATE SET tg=excluded.tg,ig=excluded.ig").bind(C.id,me.id,tg,ig,now).run();return {tg,ig}}
/* итоги: 3 победителя + 3 запасных случайно. Админ проверяет, что история висела сутки, и подтверждает (или заменяет запасным) */
async function storyDraw(env,C){let E=(await env.DB.prepare("SELECT s.uid,s.tg,s.ig,COALESCE(u.nick,u.name) AS name FROM story_entries s JOIN users u ON u.id=s.uid WHERE s.contest=?").bind(C.id).all()).results;
  if(C.fr){const F=(await env.DB.prepare("SELECT ref,COUNT(*) AS n FROM users WHERE ref IS NOT NULL AND created>=? AND COALESCE(json_extract(state,'$.nOp'),0)>=? GROUP BY ref").bind(C.start,CHAL_OPEN).all()).results,m=new Map(F.map(r=>[r.ref,r.n]));
    const all=E.length;E=E.filter(e=>(m.get(e.uid)||0)>=C.fr);for(const a of ADMINS)await notify(env,a,"📸 Конкурс "+C.id+": выложили историю "+all+", из них пригласили "+C.fr+"+ друзей: "+E.length+". Победители выбираются только из них.","⚔️ Открыть")}
  const pick=[];const P=E.slice();while(pick.length<6&&P.length){const b=new Uint32Array(1);crypto.getRandomValues(b);pick.push(P.splice(b[0]%P.length,1)[0])}
  const R={win:pick.slice(0,3).map((w,k)=>({...w,place:k+1,ok:0})),res:pick.slice(3),total:E.length,conf:0};await kvSet(env,"story_res:"+C.id,R);
  for(const a of ADMINS)await notify(env,a,"📸 Итоги конкурса историй: участников "+E.length+".\n\nПобедители (проверь, что история висела сутки):\n"+(R.win.map(w=>MEDAL[w.place-1]+" "+w.name+" (id "+w.uid+")"+(w.tg?" · TG @"+w.tg:"")+(w.ig?" · IG @"+w.ig:"")).join("\n")||"никого")+(R.res.length?"\n\nЗапасные:\n"+R.res.map(w=>w.name+" (id "+w.uid+")"+(w.tg?" · TG @"+w.tg:"")+(w.ig?" · IG @"+w.ig:"")).join("\n"):"")+"\n\nИстории могли уже пропасть (живут 24 часа), поэтому попроси у победителя скрин из архива историй с датой и просмотрами. Подтверди или замени в игре: Профиль → Топ → статистика → «📸 Итоги конкурса историй».","⚔️ Открыть")}
async function storyAdmin(env,me,a,p){if(!isAdmin(env,me.id))fail("Нет доступа");let C=await chalCfg(env);if(!C||!C.story)C=CHAL_ST2;if(!C||!C.story)fail("Нет конкурса историй");const R=await kvGet(env,"story_res:"+C.id);
  if(a==="story_res")return {id:C.id,resAt:C.resAt,prizes:C.prizes,R};if(!R)fail("Итогов ещё нет");const w=R.win.find(x=>x.place===(p.place|0));if(!w)fail("Нет такого места");if(w.ok)fail("Уже подтверждён");
  if(a==="story_no"){const nx=R.res.shift();if(!nx){R.win=R.win.filter(x=>x!==w)}else Object.assign(w,{uid:nx.uid,tg:nx.tg,ig:nx.ig,name:nx.name,ok:0});await kvSet(env,"story_res:"+C.id,R);return {R}}
  if(a==="story_ok"&&w.place===1&&C.gift){const g=await giftMint(env,w.uid,C.gift,"contest");if(!g)fail("Тираж подарка закончился — выдай приз вручную");w.ok=1;w.gift=g;
    await notify(env,w.uid,"🥇 ТЫ ПОБЕДИЛ В РОЗЫГРЫШЕ — 1 МЕСТО!\n\n🐉 NFT-подарок «"+GIFTS[C.gift].n+"» с ошибкой печати № "+g.no+" из "+GIFTS[C.gift].run+" уже у тебя в игре! Поставь его на витрину — пусть все видят.","🏛 Моя витрина",PAGE+"?shelf=1");
    if(R.win.every(x=>x.ok)&&!R.conf){R.conf=1;await chanSend(env,C,{text:"🎉 ИТОГИ РОЗЫГРЫША NFT-ПОДАРКА\n\nУчастников: "+R.total+"\n\n"+R.win.map(x=>MEDAL[x.place-1]+" "+x.name+" — "+C.prizes[x.place-1]).join("\n")+"\n\nПоздравляем! Призы уже в игре у победителей 🎁 Спасибо всем, кто рассказал о нас!\n\n👉 @VoinyEpohBot"})}
    await kvSet(env,"story_res:"+C.id,R);return {R}}
  if(a==="story_ok"&&C.chests&&C.chests[w.place-1]){const k=w.place-1,u=await env.DB.prepare("SELECT name FROM users WHERE id=?").bind(w.uid).first(),L=[].concat(C.chests[k]);
    if(Array.isArray(C.chests[k])){for(let i=0;i<L.length;i++)await doAction(env,{id:w.uid,name:(u&&u.name)||"Игрок"},"prize_add",{item:L[i],pid:"st_"+C.id+"_"+w.place+"_"+i,src:"📸 Конкурс историй — "+(k+1)+" место"},{grant:true});w.ok=1;
      await notify(env,w.uid,MEDAL[k]+" ТЫ ПОБЕДИЛ В КОНКУРСЕ ИСТОРИЙ — "+(k+1)+" МЕСТО!\n\n🎁 "+C.prizes[k]+" уже ждут тебя в игре — заходи и открой сам! Спасибо, что рассказал о нас 🔥","🎁 Открыть сундуки")}
    else{const r=(await doAction(env,{id:w.uid,name:(u&&u.name)||"Игрок"},"grant",{item:C.chests[k],pid:"st2_"+C.id+"_"+w.place},{grant:true})).res;w.ok=1;
    await notify(env,w.uid,MEDAL[k]+" ТЫ ПОБЕДИЛ В КОНКУРСЕ ИСТОРИЙ — "+(k+1)+" МЕСТО!\n\n🎁 "+C.prizes[k]+" уже открыт: "+((r&&r.cards)||[]).length+" карточек в твоей коллекции. Спасибо, что рассказал о нас!","🎴 Открыть игру")}
    if(R.win.every(x=>x.ok)&&!R.conf){R.conf=1;await chanSend(env,C,{text:"🎉 ИТОГИ КОНКУРСА СУНДУКОВ\n\nУчастников: "+R.total+"\n\n"+R.win.map(x=>MEDAL[x.place-1]+" "+x.name+" — "+C.prizes[x.place-1]).join("\n")+"\n\nПоздравляем! Призы уже в игре у победителей 🎁\n\n👉 @VoinyEpohBot"})}
    await kvSet(env,"story_res:"+C.id,R);return {R}}
  if(a==="story_ok"){w.ok=1;const k=w.place-1,amt=C.bal[k]||0;if(amt)await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(amt,w.uid).run();
    await notify(env,w.uid,MEDAL[k]+" ТЫ ПОБЕДИЛ В КОНКУРСЕ ИСТОРИЙ — "+(k+1)+" МЕСТО!\n\n"+(amt?"⭐ "+amt+" звёзд уже на твоём игровом балансе — трать на любые покупки в игре.":"🎁 Твой приз — "+C.prizes[0]+". Напиши @voinyepohbotadmn, чтобы получить подарок, и пришли свой ID: "+w.uid),amt?"⭐ Потратить":"⚔️ Играть",amt?PAGE+"?shop=1":null);
    if(R.win.every(x=>x.ok)&&!R.conf){R.conf=1;await chanSend(env,C,{text:(C.gift?"🎉 ИТОГИ РОЗЫГРЫША NFT-ПОДАРКА":"🎉 ИТОГИ КОНКУРСА ИСТОРИЙ")+"\n\nУчастников: "+R.total+"\n\n"+R.win.map(x=>MEDAL[x.place-1]+" "+x.name+" — "+C.prizes[x.place-1]).join("\n")+"\n\nСпасибо всем, кто рассказал о нас! Победителям уже написал бот 🎁\n\n👉 @VoinyEpohBot"})}
    await kvSet(env,"story_res:"+C.id,R);return {R}}
  fail("Неизвестное действие")}
/* ---------- топ лагеря: кто больше всех заработал рун за день и за неделю ---------- */
async function campTop(env,me,per){const w=per==="w",now=Date.now(),key=w?mskWeek(now):mskDay(now),kc=w?"camp_wk":"camp_dk",sc=w?"camp_wr":"camp_dr";
  const items=await cached("ctop"+per+key,6e3,async()=>(await env.DB.prepare(`SELECT id,COALESCE(nick,name) AS name,pioneer AS pi,vip_until AS vu,${sc} AS score FROM users WHERE ${kc}=? AND ${sc}>0 ORDER BY ${sc} DESC LIMIT 30`).bind(key).all()).results
    .map(r=>({uid:r.id,name:r.name||"Игрок",pi:r.pi||0,vip:(r.vu||0)>Date.now()?1:0,score:r.score})));
  const m=await env.DB.prepare(`SELECT ${kc} AS k,${sc} AS s FROM users WHERE id=?`).bind(me.id).first();const score=m&&m.k===key?m.s:0;
  const rank=score>0?((await env.DB.prepare(`SELECT COUNT(*)+1 AS n FROM users WHERE ${kc}=? AND ${sc}>?`).bind(key,score).first())||{}).n:null;
  const end=w?Date.parse(key+"T00:00:00Z")-3*3600e3+7*864e5:Date.parse(key+"T00:00:00Z")-3*3600e3+864e5;
  return {per:w?"w":"d",items,me:{rank,score},left:Math.max(0,end-now)}}
/* ---------- разовый пересчёт лагеря Царь_Татарстана после смены баланса (22.10) ----------
   Прогресс считается так, будто он играл столько же по новым правилам: ~15 000 рун за день, прокачка, которую на них можно купить.
   Остаётся первым в топе дня, получает 5 прокруток и личное сообщение. Выполняется один раз (флаг в kv). */
const fmtR=n=>String(Math.round(n||0)).replace(/\B(?=(\d{3})+(?!\d))/g," "),FIX_NICK="царь_татарстана",FIX_RUNES=15000;
async function fixTsar(env){if(await cached("fixT",60e3,()=>kvGet(env,"fix_tsar_v1")))return;
  const u=await env.DB.prepare("SELECT id,state,ver FROM users WHERE nick_key=? OR lower(nick)=?").bind(FIX_NICK,FIX_NICK).first();
  if(!u){await kvSet(env,"fix_tsar_v1",{t:Date.now(),res:"нет такого ника"});delete topCache.fixT;return}
  const st=JSON.parse(u.state||"{}"),now=Date.now(),C=camp(st,now),day=mskDay(now),week=mskWeek(now);
  const second=((await env.DB.prepare("SELECT MAX(camp_dr) AS m FROM users WHERE camp_dk=? AND id<>?").bind(day,u.id).first())||{}).m||0;
  const dR=Math.max(FIX_RUNES,second+1),before={runes:Math.floor(C.runes),lv:{...C.lv},t:C.t,dR:C.dR};
  C.lv={pw:3,en:2,rg:2,cr:1,sq:1};C.t=0;C.hp=TARGETS[0].hp;C.runes=2150;C.total=dR;C.en=campMax(C);C.at=now;C.fullAt=0;C.sqAt=now;
  C.dK=day;C.dR=dR;C.wK=week;C.wR=Math.max(dR,Math.min(C.wR||0,dR));
  st.notice="⚙️ Мы обновили баланс Тренировочного лагеря: прокачка была слишком дешёвой, и прогресс разгонялся за минуты.\n\nТвой результат пересчитан по новым правилам — так, будто ты тренировался столько же времени: "+fmtR(dR)+" рун за сегодня, часть прокачки сохранена, энергия полная.\n\n🏆 Ты остаёшься первым в топе лагеря за день!\n\nИзвини за неудобство — в подарок тебе 5 прокруток 🎁";
  const r=await env.DB.prepare("UPDATE users SET state=?,ver=?,gift_spins=gift_spins+5,camp_dk=?,camp_dr=?,camp_wk=?,camp_wr=?,camp_at=0 WHERE id=? AND ver=?")
    .bind(JSON.stringify(st),Math.floor(Math.random()*9e15)+1,day,dR,week,C.wR,u.id,u.ver).run();
  if(r.meta.changes!==1)return;   // игрок как раз что-то делает — попробуем через 5 секунд
  await kvSet(env,"fix_tsar_v1",{t:now,uid:u.id,before,after:{dR,lv:C.lv}});delete topCache.fixT;topCache={};
  await notify(env,u.id,st.notice,"🎯 Открыть лагерь",PAGE+"?camp=1");
  for(const a of ADMINS)await notify(env,a,"✅ Лагерь Царь_Татарстана пересчитан: было "+fmtR(before.dR||0)+" рун за день и прокачка "+JSON.stringify(before.lv)+", стало "+fmtR(dR)+" и "+JSON.stringify(C.lv)+". +5 прокруток выдано, сообщение отправлено.","⚔️ Открыть")}
/* ---------- разовая повторная отправка победителям челленджа 22.10 с правильным ником поддержки ---------- */
/* ---------- разовая «дерзкая» рассылка о розыгрыше: 23.10 в 17:00 (Минск), в канал и всем в бота ---------- */
const BLAST={id:"lot1700",chal:"2026-10-23",at:Date.UTC(2026,9,23,14,0)};
function blastText(C,rows){const P=lotIn(C,rows),T=P.reduce((a,r)=>a+r.n,0),left=fmtLeft(C.end-Date.now()),end=hmM(C.end);
  const tail="\n\n👥 Пригласи "+frA(C.min)+" — и ты в розыгрыше\n🎟 Каждый друг = +1 билет\n🏆 Победитель один — "+C.prizes[0]+" подарком Telegram или звёздами\n⏰ Розыгрыш в "+end+", осталось "+left;
  if(P.length===1)return "😳 ВЫ СЕРЬЁЗНО?\n\nВ розыгрыше "+C.prizes[0]+" участвует ВСЕГО ОДИН человек — "+P[0].name+".\n\nЕсли так и останется, в "+end+" он заберёт "+C.prizes[0]+" со стопроцентным шансом. Просто потому что позвал друзей, а вы — нет.\n\nВы реально дадите ему победить без боя? 🤨"+tail+"\n\nЗабери шанс себе 👇";
  if(!P.length)return "😳 ВЫ СЕРЬЁЗНО?\n\nДо розыгрыша "+C.prizes[0]+" — "+left+", а в нём НИ ОДНОГО участника.\n\nПервый, кто позовёт "+frA(C.min)+", заберёт приз со стопроцентным шансом. Это можешь быть ты 🤨"+tail+"\n\nЗабери приз себе 👇";
  return "😳 ВЫ СЕРЬЁЗНО?\n\nВ розыгрыше "+C.prizes[0]+" всего "+P.length+" "+(P.length%10>=2&&P.length%10<=4&&(P.length%100<12||P.length%100>14)?"участника":"участников")+" и "+tk(T)+". Шанс выиграть сейчас — как никогда!\n\nВы реально отдадите им приз без боя? 🤨"+tail+"\n\nЗабери шанс себе 👇"}
let blastBusy=false;
/* ---------- кланы ---------- */
const clanBossOf=week=>CLAN.boss[Math.abs(Math.floor(Date.parse(week)/6048e5))%CLAN.boss.length];
/* ---------- подарить карточку и обмен карточками между игроками ---------- */
const TR={giftDay:5,offerDay:20,ttl:24*3600e3,age:5};   // age: дарить и меняться можно, только если обоим аккаунтам не меньше 5 дней
const TR_OK="list_price IS NULL AND away=0 AND room_id IS NULL AND f<>5 AND f<>6 AND h NOT IN ("+TOWER_CHAMP_IDS.join(",")+") AND NOT (f=4 AND sn='000010')";   // трофеи Башни, «Основатель» и «Бесценная» не передаются
async function trUser(env,p){if(p.uid)return await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name FROM users WHERE id=?").bind(Math.floor(+p.uid)).first();
  const key=nickKey(String(p.nick||"").trim().replace(/^@/,"").replace(/\s+/g,"_"));if(!key)fail("Напиши ник игрока");return await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name FROM users WHERE nick_key=?").bind(key).first()}
async function tradeApi(env,me,a,p){const now=Date.now(),d0=(dayNum(now))*864e5-TZ,one=async(q,...x)=>(await env.DB.prepare(q).bind(...x).first())||{};
  const ageOk=async(uid,who)=>{const c=(await one("SELECT created FROM users WHERE id=?",uid)).created||now,d=Math.floor((now-c)/864e5);if(d<TR.age)fail((who?who+" играет":"Ты играешь")+" "+d+" "+(d===1?"день":d>=2&&d<=4?"дня":"дней")+". Дарить и меняться карточками можно, когда обоим аккаунтам "+TR.age+"+ дней"+(who?"":" — осталось "+(TR.age-d)+" "+(TR.age-d===1?"день":"дня")))};
  if(a==="tr_stats"){if(!isAdmin(env,me.id))fail("Нет доступа");return await trStats(env,now)}
  if(a==="tr_pair"){if(!isAdmin(env,me.id))fail("Нет доступа");const x=Math.floor(+p.a),y=Math.floor(+p.b);
    const rows=(await env.DB.prepare("SELECT t.kind,t.a,t.b,t.av,t.bv,t.done,ca.h AS ah,ca.f AS af,cb.h AS bh,cb.f AS bf FROM trades t LEFT JOIN cards ca ON ca.id=t.ac LEFT JOIN cards cb ON cb.id=t.bc WHERE t.status='done' AND ((t.a=? AND t.b=?) OR (t.a=? AND t.b=?)) ORDER BY t.id DESC LIMIT 60").bind(x,y,y,x).all()).results;
    return {rows:rows.map(r=>({kind:r.kind,dir:r.a===x?1:0,t:r.done,av:r.av||0,bv:r.bv||0,a:r.ah!=null?HEROES[r.ah][0]+" ("+FIN[r.af].k.toLowerCase()+")":"?",b:r.bh!=null?HEROES[r.bh][0]+" ("+FIN[r.bf].k.toLowerCase()+")":null}))}}
  const card=async(id,owner)=>await env.DB.prepare("SELECT * FROM cards WHERE id=? AND owner=? AND "+TR_OK).bind(Math.floor(+id||0),owner).first();
  const cnt=async uid=>(await one("SELECT COUNT(*) AS n FROM cards WHERE owner=?",uid)).n||0;
  const myName=await nameOf(env,me.id),cname=c=>HEROES[c.h][0]+" ("+FIN[c.f].k.toLowerCase()+(c.stars?" ★"+c.stars:"")+")";
  if(a==="tr_cards"){const T=await trUser(env,p);if(!T)fail("Игрока с таким ником нет");if(T.id===me.id)fail("Это ты 🙂");
    const cs=(await env.DB.prepare("SELECT * FROM cards WHERE owner=? AND "+TR_OK+" ORDER BY v DESC LIMIT 60").bind(T.id).all()).results.map(rowToCard);return {uid:T.id,name:T.name,cards:cs.map(pub)}}
  if(a==="tr_gift"){const T=await trUser(env,p);if(!T)fail("Игрока с таким ником нет");if(T.id===me.id)fail("Себе подарить нельзя 🙂");await ageOk(me.id);await ageOk(T.id,T.name);
    if((await one("SELECT COUNT(*) AS n FROM trades WHERE a=? AND kind='gift' AND t>=?",me.id,d0)).n>=TR.giftDay)fail("Дарить можно до "+TR.giftDay+" карточек в день");
    const c=await card(p.id,me.id);if(!c)fail("Эту карточку сейчас нельзя подарить: она на рынке, в походе или бою");{const tc=await capUid(env,T.id);if(await cnt(T.id)>=tc)fail("У "+T.name+" коллекция заполнена ("+tc+")")}
    const r=await env.DB.prepare("UPDATE cards SET owner=? WHERE id=? AND owner=? AND "+TR_OK).bind(T.id,c.id,me.id).run();if(r.meta.changes!==1)fail("Не получилось, попробуй ещё раз");
    await env.DB.prepare("INSERT INTO trades(kind,a,b,ac,status,t,done,av) VALUES('gift',?,?,?,'done',?,?,?)").bind(me.id,T.id,c.id,now,now,c.v).run();
    await env.DB.prepare("UPDATE trades SET status='gone' WHERE status='new' AND (ac=? OR bc=?)").bind(c.id,c.id).run();
    await notify(env,T.id,"🎁 "+myName+" подарил тебе карточку: "+cname(c)+"! Она уже в твоей коллекции.","🗂 Открыть",PAGE+"?cards=1");return {to:T.name}}
  if(a==="tr_offer"){const T=await trUser(env,p);if(!T)fail("Игрока с таким ником нет");if(T.id===me.id)fail("Это ты 🙂");await ageOk(me.id);await ageOk(T.id,T.name);
    if((await one("SELECT COUNT(*) AS n FROM trades WHERE a=? AND kind='swap' AND t>=?",me.id,d0)).n>=TR.offerDay)fail("Не больше "+TR.offerDay+" предложений обмена в день");
    const cash=Math.max(0,Math.min(1e10,Math.floor(+p.cash||0)));const mc=p.my?await card(p.my,me.id):{id:0,v:0},tc=await card(p.their,T.id);if(!mc)fail("Твою карточку сейчас нельзя обменять");if(!tc)fail("Эту карточку игрока сейчас нельзя обменять");{const mx=priceCap(tc);if(cash>mx)fail("Слишком много монет за эту карточку. Максимум — "+fmtD(mx)+" 🪙")}
    if(!mc.id&&cash<1000)fail("Предложи хотя бы 1 000 🪙");{const mu=await one("SELECT cash FROM users WHERE id=?",me.id);if((mu.cash||0)<cash)fail("Не хватает монет для такого предложения")}
    if(await one("SELECT id FROM trades WHERE status='new' AND a=? AND ac=? AND bc=?",me.id,mc.id,tc.id).id)fail("Такое предложение уже отправлено");
    const r=await env.DB.prepare("INSERT INTO trades(kind,a,b,ac,bc,status,t,cash) VALUES('swap',?,?,?,?,'new',?,?) RETURNING id").bind(me.id,T.id,mc.id,tc.id,now,cash).first();
    await notify(env,T.id,"🔄 "+myName+" предлагает обмен:\n\nОтдаёт: "+(mc.id?cname(mc):"")+(cash?(mc.id?" + ":"")+cash.toLocaleString("ru")+" 🪙":"")+"\nХочет: твою "+cname(tc)+"\n\nОткрой игру, чтобы принять или отказаться. Предложение действует 24 часа.","🔄 Посмотреть обмен",PAGE+"?trades=1");return {id:r.id,to:T.name}}
  if(a==="tr_list"){const rows=(await env.DB.prepare("SELECT t.*,COALESCE(ua.nick,ua.name) AS an,COALESCE(ub.nick,ub.name) AS bn FROM trades t LEFT JOIN users ua ON ua.id=t.a LEFT JOIN users ub ON ub.id=t.b WHERE t.kind='swap' AND t.status='new' AND t.t>? AND (t.a=? OR t.b=?) ORDER BY t.id DESC LIMIT 30").bind(now-TR.ttl,me.id,me.id).all()).results;
    const ids=[...new Set(rows.flatMap(r=>[r.ac,r.bc]))],cs=ids.length?(await env.DB.prepare("SELECT * FROM cards WHERE id IN ("+ids.map(()=>"?").join(",")+")").bind(...ids).all()).results:[],cm=new Map(cs.map(c=>[c.id,pub(rowToCard(c))]));
    return {items:rows.map(r=>({id:r.id,mine:r.a===me.id?1:0,who:r.a===me.id?r.bn:r.an,give:cm.get(r.a===me.id?r.ac:r.bc)||null,get:cm.get(r.a===me.id?r.bc:r.ac)||null,t:r.t,cash:r.cash||0}))}}
  if(a==="tr_accept"||a==="tr_decline"){const T=await env.DB.prepare("SELECT * FROM trades WHERE id=? AND kind='swap' AND status='new'").bind(p.id|0).first();if(!T)fail("Предложение уже неактуально");
    if(a==="tr_decline"){if(T.a!==me.id&&T.b!==me.id)fail("Это не твой обмен");await env.DB.prepare("UPDATE trades SET status=? WHERE id=?").bind(T.a===me.id?"cancel":"no",T.id).run();
      if(T.b===me.id)await notify(env,T.a,"🔄 "+myName+" отказался от обмена.","🗂 Карточки",PAGE+"?cards=1");return {}}
    if(T.b!==me.id)fail("Принять может только тот, кому предложили");await ageOk(T.b);await ageOk(T.a,"Отправитель");if(now-T.t>TR.ttl){await env.DB.prepare("UPDATE trades SET status='old' WHERE id=?").bind(T.id).run();fail("Предложение истекло")}
    if(T.cash){const pd=await env.DB.prepare("UPDATE users SET cash=cash-? WHERE id=? AND cash>=?").bind(T.cash,T.a,T.cash).run();if(pd.meta.changes!==1){await env.DB.prepare("UPDATE trades SET status='gone' WHERE id=?").bind(T.id).run();fail("У отправителя уже не хватает монет. Обмен отменён")}}
    const need=T.ac?2:1,r=T.ac?await env.DB.prepare("UPDATE cards SET owner=CASE id WHEN ? THEN ? ELSE ? END WHERE id IN (?,?) AND (SELECT COUNT(*) FROM cards WHERE ((id=? AND owner=?) OR (id=? AND owner=?)) AND "+TR_OK+")=2").bind(T.ac,T.b,T.a,T.ac,T.bc,T.ac,T.a,T.bc,T.b).run()
      :await env.DB.prepare("UPDATE cards SET owner=? WHERE id=? AND owner=? AND "+TR_OK).bind(T.a,T.bc,T.b).run();
    if(r.meta.changes!==need&&T.cash)await env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=?").bind(T.cash,T.a).run();
    if(r.meta.changes===need&&T.cash)await env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=?").bind(T.cash,T.b).run();
    if(r.meta.changes!==need){await env.DB.prepare("UPDATE trades SET status='gone' WHERE id=?").bind(T.id).run();fail("Одна из карточек уже недоступна (продана, на рынке или в бою). Обмен отменён")}
    {const va=T.ac?await one("SELECT v FROM cards WHERE id=?",T.ac):{v:0},vb=await one("SELECT v FROM cards WHERE id=?",T.bc);await env.DB.prepare("UPDATE trades SET status='done',done=?,av=?,bv=? WHERE id=?").bind(now,va.v||0,vb.v||0,T.id).run()}
    await env.DB.prepare("UPDATE trades SET status='gone' WHERE status='new' AND id<>? AND (ac IN (?,?) OR bc IN (?,?))").bind(T.id,T.ac,T.bc,T.ac,T.bc).run();
    const c=await env.DB.prepare("SELECT * FROM cards WHERE id=?").bind(T.bc).first();await notify(env,T.a,"✅ "+myName+" принял обмен! Теперь у тебя "+(c?cname(c):"новая карточка")+".","🗂 Открыть",PAGE+"?cards=1");return {}}
  fail("Неизвестное действие")}
/* статистика передач: кто кому отдаёт ценность. Перевес = сколько монет «перетекло» от a к b (подарок целиком, в обмене — разница цен) */
async function trStats(env,now){const all=async(q,...x)=>(await env.DB.prepare(q).bind(...x).all()).results;
  const rows=await all("SELECT a,b,kind,COALESCE(av,0) AS av,COALESCE(bv,0) AS bv,done FROM trades WHERE status='done' AND done>?",now-30*864e5);
  const P=new Map();for(const r of rows){const k=r.a+">"+r.b,x=P.get(k)||{a:r.a,b:r.b,gifts:0,swaps:0,value:0,last:0};if(r.kind==="gift"){x.gifts++;x.value+=r.av}else{x.swaps++;x.value+=r.av-r.bv}x.last=Math.max(x.last,r.done||0);P.set(k,x)}
  // если перевес отрицательный — на самом деле течёт в обратную сторону
  const pairs=[];for(const x of P.values()){const y=x.value>=0?x:{...x,a:x.b,b:x.a,value:-x.value};const back=P.get(y.b+">"+y.a);pairs.push({...y,oneway:!back||back===x?1:0})}
  pairs.sort((p,q)=>q.value-p.value);const top=pairs.slice(0,25),ids=[...new Set(top.flatMap(p=>[p.a,p.b]))];
  const U=new Map();if(ids.length)for(const u of await all("SELECT id,COALESCE(nick,name) AS name,created,ref,seen,(SELECT COUNT(*) FROM user_days d WHERE d.uid=users.id) AS days,(SELECT COALESCE(SUM(stars),0) FROM payments p WHERE p.uid=users.id AND p.status='done') AS paid FROM users WHERE id IN ("+ids.map(()=>"?").join(",")+")",...ids))U.set(u.id,u);
  const fl=p=>{const A=U.get(p.a)||{},B=U.get(p.b)||{},f=[];if(A.ref===p.b||B.ref===p.a)f.push("🔗 приглашение");if(Math.abs((A.created||0)-(B.created||0))<2*3600e3)f.push("⏱ созданы рядом");
    if((A.days||0)<=6&&(A.paid||0)===0)f.push("🆕 отдающий почти не играет");if(p.oneway&&p.gifts>=3)f.push("↪️ только в одну сторону");return f};
  const tot=await env.DB.prepare("SELECT SUM(kind='gift') AS g,SUM(kind='swap') AS s,COUNT(DISTINCT a) AS ua FROM trades WHERE status='done' AND done>?").bind(now-7*864e5).first()||{};
  return {week:{gifts:tot.g||0,swaps:tot.s||0,senders:tot.ua||0},pairs:top.map(p=>{const A=U.get(p.a)||{},B=U.get(p.b)||{};return {...p,an:A.name||"?",bn:B.name||"?",adays:A.days||0,bdays:B.days||0,apaid:A.paid||0,flags:fl(p),risk:fl(p).length}})}}
async function clanMembers(env,cid){return (await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name,vip_until FROM users WHERE clan=? ORDER BY id").bind(cid).all()).results}
async function clanBoss(env,cid,week,n){let B=await env.DB.prepare("SELECT * FROM clan_boss WHERE clan=? AND week=?").bind(cid,week).first();
  if(!B){await env.DB.prepare("INSERT OR IGNORE INTO clan_boss(clan,week,lvl,hp) VALUES(?,?,1,?)").bind(cid,week,clanHp(n,1)).run();B=await env.DB.prepare("SELECT * FROM clan_boss WHERE clan=? AND week=?").bind(cid,week).first()}return B}
async function clanTop(env,week){return cached("clantop"+week,10e3,async()=>(await env.DB.prepare("SELECT c.id,c.name,c.h,COALESCE(b.total,0) AS total,COALESCE(b.kills,0) AS kills,(SELECT COUNT(*) FROM users u WHERE u.clan=c.id) AS n FROM clans c LEFT JOIN clan_boss b ON b.clan=c.id AND b.week=? ORDER BY total DESC,c.id LIMIT 30").bind(week).all()).results)}
async function clanApi(env,me,a,p){if(a==="clan_cw"||a==="clan_cw_hit")return await cwApi(env,me,a,p);const now=Date.now(),week=mskWeek(now),day=mskDay(now);
  const u=await env.DB.prepare("SELECT clan,cash,state,ref,created FROM users WHERE id=?").bind(me.id).first()||{clan:0,cash:0,ref:0,created:0};
  if(a==="clan_info"){const top=await clanTop(env,week);if(!u.clan){const inv=(await env.DB.prepare("SELECT i.clan AS id,c.name,COALESCE(f.nick,f.name) AS from_name FROM clan_inv i JOIN clans c ON c.id=i.clan LEFT JOIN users f ON f.id=i.from_uid WHERE i.uid=? AND i.t>? ORDER BY i.t DESC LIMIT 5").bind(me.id,now-3*864e5).all()).results;return {clan:null,top,week,inv}}
    const C=await env.DB.prepare("SELECT * FROM clans WHERE id=?").bind(u.clan).first();if(!C){await env.DB.prepare("UPDATE users SET clan=0 WHERE id=?").bind(me.id).run();return {clan:null,top,week}}
    const mem=await clanMembers(env,C.id),B=await clanBoss(env,C.id,week,mem.length);
    const hits=(await env.DB.prepare("SELECT uid,dmg,day,n FROM clan_hits WHERE clan=? AND week=?").bind(C.id,week).all()).results,hm=new Map(hits.map(h=>[h.uid,h]));
    const mine=hm.get(me.id),left=CLAN.hits-(mine&&mine.day===day?mine.n:0);const [bn,bh]=clanBossOf(week);
    return {clan:{id:C.id,name:C.name,h:C.h,owner:C.owner,deputy:C.deputy||0,place:top.findIndex(r=>r.id===C.id)+1,members:mem.map(m=>({uid:m.id,name:m.name,vip:(m.vip_until||0)>now?1:0,dmg:(hm.get(m.id)||{}).dmg||0})).sort((x,y)=>y.dmg-x.dmg)},
      goal:await (async()=>{const g=await env.DB.prepare("SELECT n FROM clan_wk WHERE clan=? AND wk=?").bind(C.id,week).first(),got=(await env.DB.prepare("SELECT tier FROM clan_wk_got WHERE wk=? AND uid=?").bind(week,me.id).all()).results.map(r=>r.tier);return {n:g?g.n:0,got}})(),
      boss:{name:bn,h:bh,lvl:B.lvl,hp:B.hp,dmg:B.dmg,total:B.total,kills:B.kills},left,top,week,weekEnd:Date.parse(week+"T00:00:00Z")-TZ+7*864e5}}
  if(a==="clan_goal"){if(!u.clan)fail("Ты не в клане");const i=p.tier|0,G=CLAN_GOAL[i];if(!G)fail("Нет такого этапа");const g=await env.DB.prepare("SELECT n FROM clan_wk WHERE clan=? AND wk=?").bind(u.clan,week).first();if(!g||g.n<G.n)fail("Клан ещё не открыл "+G.n+" карт");
    const r=await env.DB.prepare("INSERT OR IGNORE INTO clan_wk_got(clan,wk,uid,tier) SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM clan_wk_got WHERE wk=? AND uid=? AND tier=?)").bind(u.clan,week,me.id,i,week,me.id,i).run();if(r.meta.changes!==1)fail("Эту награду на этой неделе ты уже забрал");
    await doAction(env,me,"tour_prize",{sp:G.sp,cash:G.cash,guar:G.guar||0},{tour:true});return {tier:i,sp:G.sp,cash:G.cash,guar:G.guar||0}}
  if(a==="clan_create"){if(u.clan)fail("Ты уже в клане");const name=checkNick(p.name).replace(/_/g," ");const key=name.toLowerCase().replace(/ё/g,"е");
    if((u.cash||0)<CLAN.cost)fail("Создание клана стоит "+CLAN.cost.toLocaleString("ru")+" 🪙");
    const best=(await env.DB.prepare("SELECT h FROM cards WHERE owner=? ORDER BY v DESC LIMIT 1").bind(me.id).first())||{h:0};
    let id;try{const r=await env.DB.prepare("INSERT INTO clans(name,name_key,owner,h,created) VALUES(?,?,?,?,?) RETURNING id").bind(name,key,me.id,best.h<NBASE?best.h:0,now).first();id=r.id}catch(e){fail("Клан с таким названием уже есть")}
    const pay=await env.DB.prepare("UPDATE users SET cash=cash-?,clan=? WHERE id=? AND cash>=? AND clan=0").bind(CLAN.cost,id,me.id,CLAN.cost).run();
    if(pay.meta.changes!==1){await env.DB.prepare("DELETE FROM clans WHERE id=?").bind(id).run();fail("Не получилось создать клан")}delete topCache["clantop"+week];return {id}}
  if(a==="clan_join"){if(u.clan)fail("Сначала выйди из своего клана");const cid=p.id|0,C=await env.DB.prepare("SELECT id,name FROM clans WHERE id=?").bind(cid).first();if(!C)fail("Клан не найден");
    const r=await env.DB.prepare("UPDATE users SET clan=? WHERE id=? AND clan=0 AND (SELECT COUNT(*) FROM users WHERE clan=?)<?").bind(cid,me.id,cid,CLAN.max).run();if(r.meta.changes!==1)fail("В клане уже "+CLAN.max+" человек");
    const inviter=Number(p.inviter)||0;
    if(inviter>0&&inviter!==me.id&&!u.ref&&(u.created||0)>=EV.start&&(u.created||0)<EV.end){
      const I=await env.DB.prepare("SELECT clan FROM users WHERE id=?").bind(inviter).first();
      if(I&&I.clan===cid)await env.DB.prepare("UPDATE users SET ref=? WHERE id=? AND (ref IS NULL OR ref=0)").bind(inviter,me.id).run();
    }
    const nm=await nameOf(env,me.id);for(const m of await clanMembers(env,cid))if(m.id!==me.id)await notify(env,m.id,"⚔️ В клан «"+C.name+"» вступил "+nm+"! Вместе босса бить веселее.","⚔️ Клан",PAGE+"?clan=1");
    await env.DB.prepare("DELETE FROM clan_inv WHERE uid=?").bind(me.id).run();delete topCache["clantop"+week];return {id:cid}}
  if(a==="clan_transfer"){
    const uid=Number(p.uid),leave=p.leave===true;if(!Number.isSafeInteger(uid)||uid<=0||uid===me.id)fail("Выбери другого участника клана");
    if(p.leave!=null&&typeof p.leave!=="boolean")fail("Неверный параметр выхода");if(!u.clan)fail("Ты не в клане");
    const token="clan-transfer:"+crypto.randomUUID(),guard="EXISTS(SELECT 1 FROM kv WHERE k=?)";
    const [proof]=await env.DB.batch([
      env.DB.prepare(`INSERT INTO kv(k,v) SELECT ?,'1' WHERE EXISTS(SELECT 1 FROM clans c JOIN users leader ON leader.id=c.owner JOIN users successor ON successor.id=? WHERE c.id=? AND c.owner=? AND leader.clan=c.id AND successor.clan=c.id AND successor.banned=0 AND leader.banned=0)`)
        .bind(token,uid,u.clan,me.id),
      env.DB.prepare(`UPDATE clans SET owner=?,deputy=CASE WHEN deputy=? OR deputy=? THEN 0 ELSE deputy END WHERE id=? AND ${guard}`).bind(uid,uid,me.id,u.clan,token),
      env.DB.prepare(`UPDATE users SET clan=0 WHERE id=? AND clan=? AND ?=1 AND ${guard}`).bind(me.id,u.clan,leave?1:0,token),
      env.DB.prepare("DELETE FROM kv WHERE k=?").bind(token)
    ]);
    if(proof.meta.changes!==1)fail("Передать клан может только текущий глава действующему участнику. Обнови состав клана");
    delete topCache["clantop"+week];try{await notify(env,uid,"👑 Ты стал главой клана! "+(me.name||"Предыдущий глава")+" передал тебе управление.","⚔️ Клан",PAGE+"?clan=1")}catch(e){console.error("clan transfer notify",e)}
    return {owner:uid,left:leave};
  }
  if(a==="clan_leave"){if(!u.clan)fail("Ты не в клане");await env.DB.prepare("UPDATE users SET clan=0 WHERE id=?").bind(me.id).run();
    const C=await env.DB.prepare("SELECT * FROM clans WHERE id=?").bind(u.clan).first();const rest=await clanMembers(env,u.clan);
    if(!rest.length)await env.DB.prepare("DELETE FROM clans WHERE id=?").bind(u.clan).run();else if(C&&C.owner===me.id){const nx=rest.find(m=>m.id===C.deputy)||rest[0];await env.DB.prepare("UPDATE clans SET owner=?,deputy=0 WHERE id=?").bind(nx.id,u.clan).run();await notify(env,nx.id,"👑 Ты теперь глава клана «"+C.name+"»! Прежний глава вышел.","⚔️ Клан",PAGE+"?clan=1")}
    else if(C&&C.deputy===me.id)await env.DB.prepare("UPDATE clans SET deputy=0 WHERE id=?").bind(u.clan).run();
    delete topCache["clantop"+week];return {}}
  /* управление кланом: глава и правая рука зовут и выгоняют, глава назначает правую руку и награждает монетами */
  if(a==="clan_kick"||a==="clan_invite"||a==="clan_deputy"||a==="clan_reward"){if(!u.clan)fail("Ты не в клане");const C=await env.DB.prepare("SELECT * FROM clans WHERE id=?").bind(u.clan).first();if(!C)fail("Клан не найден");
    const boss=C.owner===me.id,dep=C.deputy===me.id;if(!boss&&!(dep&&(a==="clan_kick"||a==="clan_invite")))fail(a==="clan_reward"||a==="clan_deputy"?"Это может только глава клана":"Это могут глава и правая рука");
    const myName=await nameOf(env,me.id);
    if(a==="clan_invite"){const key=nickKey(String(p.nick||"").trim().replace(/^@/,"").replace(/\s+/g,"_"));if(!key)fail("Напиши ник игрока");const t=await env.DB.prepare("SELECT id,clan,COALESCE(nick,name) AS name FROM users WHERE nick_key=?").bind(key).first();
      if(!t)fail("Игрока с таким ником нет");if(t.id===me.id)fail("Это ты 🙂");if(t.clan===C.id)fail(t.name+" уже в твоём клане");
      if(((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE clan=?").bind(C.id).first())||{}).n>=CLAN.max)fail("В клане уже "+CLAN.max+" человек");
      await env.DB.prepare("INSERT INTO clan_inv(clan,uid,from_uid,t) VALUES(?,?,?,?) ON CONFLICT(clan,uid) DO UPDATE SET from_uid=excluded.from_uid,t=excluded.t").bind(C.id,t.id,me.id,now).run();
      await notify(env,t.id,"🛡 "+myName+" зовёт тебя в клан «"+C.name+"»!\n\nВместе бейте общего босса недели: за победу каждому сундук с прокрутками и монетами, а топ-3 клана недели получают ещё больше."+(t.clan?"\n\nЧтобы вступить, сначала выйди из своего клана.":""),"🛡 Открыть приглашение",PAGE+"?clan=1");
      return {name:t.name}}
    const uid=Math.floor(+p.uid||0),T=uid?await env.DB.prepare("SELECT id,clan,COALESCE(nick,name) AS name FROM users WHERE id=?").bind(uid).first():null;
    if(a==="clan_deputy"){if(uid&&(!T||T.clan!==C.id))fail("Этого игрока нет в клане");if(uid===me.id)fail("Глава и так главный 🙂");
      const changed=await env.DB.prepare("UPDATE clans SET deputy=? WHERE id=? AND owner=? AND (?=0 OR EXISTS(SELECT 1 FROM users WHERE id=? AND clan=?))").bind(uid||0,C.id,me.id,uid||0,uid||0,C.id).run();if(changed.meta.changes!==1)fail("Права главы или состав клана изменились. Обнови клан");if(uid)await notify(env,uid,"⭐ "+myName+" назначил тебя правой рукой клана «"+C.name+"»! Теперь ты можешь звать и выгонять участников.","⚔️ Клан",PAGE+"?clan=1");return {deputy:uid||0}}
    if(!T||T.clan!==C.id)fail("Этого игрока нет в клане");if(uid===me.id)fail("Это ты 🙂");
    if(a==="clan_kick"){if(uid===C.owner)fail("Главу выгнать нельзя");if(dep&&uid===C.deputy)fail("Правую руку может убрать только глава");
      const kicked=await env.DB.prepare("UPDATE users SET clan=0 WHERE id=? AND clan=? AND EXISTS(SELECT 1 FROM clans c WHERE c.id=? AND c.owner<>? AND (c.owner=? OR (c.deputy=? AND c.deputy<>?)))").bind(uid,C.id,C.id,uid,me.id,me.id,uid).run();if(kicked.meta.changes!==1)fail("Права или состав клана изменились. Обнови клан");if(C.deputy===uid)await env.DB.prepare("UPDATE clans SET deputy=0 WHERE id=?").bind(C.id).run();
      await notify(env,uid,"🛡 Тебя исключили из клана «"+C.name+"». Можно вступить в другой клан или создать свой.","⚔️ Кланы",PAGE+"?clan=1");delete topCache["clantop"+week];return {}}
    if(a==="clan_reward"){const amt=Math.floor(+p.amount||0);if(amt<CLAN.rewardMin)fail("Минимум "+CLAN.rewardMin+" 🪙");
      const k="crw:"+day+":"+me.id,given=(await kvGet(env,k))||0;if(given+amt>CLAN.rewardDay)fail("За день можно раздать не больше "+CLAN.rewardDay.toLocaleString("ru")+" 🪙. Осталось "+(CLAN.rewardDay-given).toLocaleString("ru"));
      const pay=await env.DB.prepare("UPDATE users SET cash=cash-? WHERE id=? AND cash>=?").bind(amt,me.id,amt).run();if(pay.meta.changes!==1)fail("Не хватает монет");
      const got=await env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=? AND clan=?").bind(amt,uid,C.id).run();if(got.meta.changes!==1){await env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=?").bind(amt,me.id).run();fail("Игрок только что вышел из клана")}
      await kvSet(env,k,given+amt);
      await notify(env,uid,"🎖 Глава клана «"+C.name+"» "+myName+" наградил тебя: +"+amt.toLocaleString("ru")+" 🪙! Спасибо за вклад в клан.","⚔️ Клан",PAGE+"?clan=1");return {amount:amt}}}
  if(a==="clan_decline"){await env.DB.prepare("DELETE FROM clan_inv WHERE uid=? AND clan=?").bind(me.id,p.id|0).run();return {}}
  if(a==="clan_hit"){if(!u.clan)fail("Сначала вступи в клан");const cid=u.clan,mem=await clanMembers(env,cid),B=await clanBoss(env,cid,week,mem.length);
    await env.DB.prepare("INSERT OR IGNORE INTO clan_hits(clan,week,uid,dmg,day,n) VALUES(?,?,?,0,?,0)").bind(cid,week,me.id,day).run();
    const H=await env.DB.prepare("SELECT * FROM clan_hits WHERE clan=? AND week=? AND uid=?").bind(cid,week,me.id).first();const n=H.day===day?H.n:0;if(n>=CLAN.hits)fail("Удары на сегодня закончились. Завтра снова "+CLAN.hits);
    {const all=await env.DB.prepare("SELECT COALESCE(SUM(n),0) AS t FROM clan_hits WHERE uid=? AND week=? AND day=?").bind(me.id,week,day).first();if((all&&all.t||0)>=CLAN.hits)fail("Удары на сегодня закончились (даже если сменить клан). Завтра снова "+CLAN.hits)}   // фикс: бегать по кланам и бить боссов
    const cards=(await env.DB.prepare("SELECT * FROM cards WHERE owner=?").bind(me.id).all()).results.map(rowToCard);if(!cards.length)fail("Сначала открой карточки — бьют твои воины");
    try{gemAnn(JSON.parse(u.state||"{}"),cards)}catch(e){}let {dmg,crit}=clanDmg(cards),dgd=0;try{const D=JSON.parse(u.state||"{}").dg;if(D){dgd=Math.round(dgPower(D)*.4*(dgSat(D,now)<DG.hungry?.5:1));dmg+=dgd}}catch(e){}const up=await env.DB.prepare("UPDATE clan_hits SET dmg=dmg+?,day=?,n=? WHERE clan=? AND week=? AND uid=? AND (day IS NOT ? OR n=?)").bind(dmg,day,n+1,cid,week,me.id,day,n).run();
    if(up.meta.changes!==1)fail("Слишком быстро, попробуй ещё раз");
    await env.DB.prepare("UPDATE clan_boss SET dmg=dmg+?,total=total+? WHERE clan=? AND week=?").bind(dmg,dmg,cid,week).run();
    let kill=null;const B2=await env.DB.prepare("SELECT * FROM clan_boss WHERE clan=? AND week=?").bind(cid,week).first();
    if(B2.dmg>=B2.hp){const r=await env.DB.prepare("UPDATE clan_boss SET lvl=lvl+1,dmg=0,hp=?,kills=kills+1 WHERE clan=? AND week=? AND lvl=? AND dmg>=hp").bind(clanHp(mem.length,B2.lvl+1),cid,week,B2.lvl).run();
      if(r.meta.changes===1){const ids=(await env.DB.prepare("SELECT uid FROM clan_hits WHERE clan=? AND week=? AND dmg>0").bind(cid,week).all()).results.map(x=>x.uid);const [bn]=clanBossOf(week);
        for(const id of ids){await env.DB.prepare("UPDATE users SET gift_spins=gift_spins+?,cash=cash+? WHERE id=? AND clan=?").bind(CLAN.chest.sp,CLAN.chest.cash,id,cid).run();
          if(id!==me.id)await notify(env,id,"🏆 Клан победил босса «"+bn+"» (ур. "+B2.lvl+")! Сундук клана: +"+CLAN.chest.sp+" прокруток и +"+CLAN.chest.cash+" 🪙 уже у тебя. Дальше босс сильнее — бейте!","⚔️ Клан",PAGE+"?clan=1")}
        kill={lvl:B2.lvl,sp:CLAN.chest.sp,cash:CLAN.chest.cash}}}
    delete topCache["clantop"+week];try{await doAction(env,me,"pass_note",{k:"clan",n:1},{grant:true})}catch(e){}return {dmg,crit,kill,left:CLAN.hits-n-1,dgd}}
  fail("Неизвестное действие")}

/* ===== Война кланов за земли: гекс-карта 37 клеток, бои 20:00–22:00 МСК(Минск), итоги в 22:00 ===== */
const CW={hits:3,from:17,to:19,def:[0,20000,45000,90000]};   // часы UTC: 20:00–22:00 Минск; защита владельца по уровню клетки
const CW_CELLS=(()=>{const L=[];for(let q=-3;q<=3;q++)for(let r=-3;r<=3;r++){const s=-q-r;if(Math.abs(s)<=3){const d=Math.max(Math.abs(q),Math.abs(r),Math.abs(s));L.push({q,r,lv:d===0?3:d===1?2:1,edge:d===3})}}return L})();
const cwAdj=(a,b)=>{const A=CW_CELLS[a],B=CW_CELLS[b];const dq=A.q-B.q,dr=A.r-B.r;return Math.max(Math.abs(dq),Math.abs(dr),Math.abs(dq+dr))===1};
const cwOpen=now=>{const h=new Date(now).getUTCHours();return h>=CW.from&&h<CW.to};
async function cwApi(env,me,a,p){const now=Date.now(),day=mskDay(now),all=async(q,...x)=>(await env.DB.prepare(q).bind(...x).all()).results;
  const u=await env.DB.prepare("SELECT clan,state FROM users WHERE id=?").bind(me.id).first()||{};
  const own=new Map((await all("SELECT cell,owner FROM cw_map")).map(r=>[r.cell,r.owner]));
  if(a==="clan_cw"){const ids=[...new Set([...own.values()].filter(Boolean))],names=new Map(ids.length?(await all("SELECT id,name,h FROM clans WHERE id IN ("+ids.map(()=>"?").join(",")+")",...ids)).map(c=>[c.id,c.name]):[]);
    const dm=await all("SELECT cell,clan,dmg FROM cw_dmg WHERE day=?",day),lead={};for(const d of dm)if(!lead[d.cell]||lead[d.cell].dmg<d.dmg)lead[d.cell]={clan:d.clan,dmg:d.dmg};
    const lids=[...new Set(Object.values(lead).map(x=>x.clan))].filter(x=>!names.has(x));if(lids.length)for(const c of await all("SELECT id,name FROM clans WHERE id IN ("+lids.map(()=>"?").join(",")+")",...lids))names.set(c.id,c.name);
    const my=dm.filter(d=>d.clan===u.clan),h=await env.DB.prepare("SELECT n FROM cw_hits WHERE day=? AND uid=?").bind(day,me.id).first();
    const top=await all("SELECT owner AS id,COUNT(*) AS n FROM cw_map WHERE owner>0 GROUP BY owner ORDER BY n DESC LIMIT 10");
    return {cells:CW_CELLS.map((c,i)=>({...c,i,o:own.get(i)||0,on:names.get(own.get(i))||null,ld:lead[i]?{c:lead[i].clan,n:names.get(lead[i].clan)||"?",d:lead[i].dmg}:null,my:(my.find(x=>x.cell===i)||{}).dmg||0,def:CW.def[c.lv]})),
      clan:u.clan||0,left:CW.hits-((h&&h.n)||0),open:cwOpen(now),from:CW.from,to:CW.to,top:top.map(t=>({...t,name:names.get(t.id)||"?"}))}}
  if(a==="clan_cw_hit"){if(!u.clan)fail("Сначала вступи в клан");if(!cwOpen(now))fail("Бои за земли идут с 20:00 до 22:00");const i=p.cell|0;if(!CW_CELLS[i])fail("Нет такой клетки");
    if(own.get(i)===u.clan)fail("Это уже ваша земля");const mine=[...own.entries()].filter(([c,o])=>o===u.clan).map(([c])=>c);
    if(mine.length?!mine.some(c=>cwAdj(c,i)):!CW_CELLS[i].edge)fail(mine.length?"Атаковать можно только соседние с вашими землями клетки":"Первую землю захватывают с края карты");
    await env.DB.prepare("INSERT OR IGNORE INTO cw_hits(day,uid,n) VALUES(?,?,0)").bind(day,me.id).run();
    const up=await env.DB.prepare("UPDATE cw_hits SET n=n+1 WHERE day=? AND uid=? AND n<?").bind(day,me.id,CW.hits).run();if(up.meta.changes!==1)fail("Атаки на сегодня закончились. Завтра снова "+CW.hits);
    const cards=(await env.DB.prepare("SELECT * FROM cards WHERE owner=?").bind(me.id).all()).results.map(rowToCard);if(!cards.length)fail("Сначала открой карточки");
    try{gemAnn(JSON.parse(u.state||"{}"),cards)}catch(e){}const {dmg,crit}=clanDmg(cards);
    await env.DB.prepare("INSERT INTO cw_dmg(day,cell,clan,dmg) VALUES(?,?,?,?) ON CONFLICT(day,cell,clan) DO UPDATE SET dmg=dmg+excluded.dmg").bind(day,i,u.clan,dmg).run();
    let sh=0;try{sh=(await doAction(env,me,"gem_grant",{k:"f",n:5},{grant:true})).res.n}catch(e){}
    return {dmg,crit,sh,left:CW.hits-((await env.DB.prepare("SELECT n FROM cw_hits WHERE day=? AND uid=?").bind(day,me.id).first()).n)}}
  fail("Неизвестное действие")}
/* итоги дня: клетку берёт клан с наибольшим уроном, если он больше защиты владельца; владельцы получают осколки 🔥 и монеты */
async function cwTick(env){const now=Date.now(),hh=new Date(now).getUTCHours();if(hh<CW.to||hh>=CW.to+2)return;const day=mskDay(now);if(await kvGet(env,"cw:"+day))return;await kvSet(env,"cw:"+day,1);
  const all=async(q,...x)=>(await env.DB.prepare(q).bind(...x).all()).results,own=new Map((await all("SELECT cell,owner FROM cw_map")).map(r=>[r.cell,r.owner]));
  const dm=await all("SELECT cell,clan,dmg FROM cw_dmg WHERE day=? ORDER BY dmg DESC",day),done=new Set();
  for(const d of dm){if(done.has(d.cell))continue;done.add(d.cell);const o=own.get(d.cell)||0;if(o===d.clan)continue;
    const defd=(dm.find(x=>x.cell===d.cell&&x.clan===o)||{}).dmg||0,need=(o?CW.def[CW_CELLS[d.cell].lv]:0)+defd;
    if(d.dmg>need){await env.DB.prepare("INSERT INTO cw_map(cell,owner,since) VALUES(?,?,?) ON CONFLICT(cell) DO UPDATE SET owner=excluded.owner,since=excluded.since").bind(d.cell,d.clan,now).run();own.set(d.cell,d.clan)}}
  const inc={};for(const [c,o] of own)if(o)inc[o]=(inc[o]||0)+CW_CELLS[c].lv;
  for(const cid in inc){const L=inc[cid],mem=await clanMembers(env,+cid);await env.DB.prepare("UPDATE users SET cash=cash+? WHERE clan=?").bind(L*5000,+cid).run();
    for(const m of mem){try{await doAction(env,{id:m.id,name:m.name},"gem_grant",{k:"f",n:Math.min(15,L*2)},{grant:true})}catch(e){}}
    for(const m of mem)try{await notify(env,m.id,"🗺 Итоги войны за земли: у клана "+L+" ур. территорий. Тебе +"+(L*5000).toLocaleString("ru")+" 🪙 и осколки 🔥. Завтра в 20:00 — новые бои!","🛡 Клан",PAGE+"?clan=1")}catch(e){}}}
/* 14.11: Кот в сапогах слишком силён — один раз ослабляем его характеристики на 12% */
async function kotNerf(env){if(await kvGet(env,"kotnerf1"))return;await kvSet(env,"kotnerf1",1);const h=HEROES.findIndex(H=>H[0]==="Кот в сапогах");if(h<0)return;
  for(const c of (await env.DB.prepare("SELECT id,stats FROM cards WHERE h=?").bind(h).all()).results){try{const S=JSON.parse(c.stats).map(x=>Math.round(x*.88));await env.DB.prepare("UPDATE cards SET stats=? WHERE id=?").bind(JSON.stringify(S),c.id).run()}catch(e){}}}

/* ===== Опросы в чате: создаёт админ, видят и голосуют все ===== */
/* 14.11: опрос «Как вам обновление?» — создаётся один раз сам */
async function pollSeed(env){if(await cached("pollseed",60e3,()=>kvGet(env,"pollseed_1411")))return;await kvSet(env,"pollseed_1411",1);delete topCache.pollseed;
  await env.DB.prepare("INSERT INTO polls(q,opts,t) VALUES(?,?,?)").bind("Как вам обновление?",JSON.stringify(["🔥 Зашло, круто!","🙂 Ну пойдёт","❤️ Очень круто — поддержал проект!"]),Date.now()).run();delete topCache.poll}
async function pollApi(env,me,a,p){const now=Date.now(),all=async(q,...x)=>(await env.DB.prepare(q).bind(...x).all()).results;
  const view=async P=>{const c=await all("SELECT opt,COUNT(*) AS n FROM poll_votes WHERE poll=? GROUP BY opt",P.id),my=await env.DB.prepare("SELECT opt FROM poll_votes WHERE poll=? AND uid=?").bind(P.id,me.id).first();
    const n=JSON.parse(P.opts).map((_,i)=>(c.find(x=>x.opt===i)||{}).n||0);return {id:P.id,q:P.q,opts:JSON.parse(P.opts),n,tot:n.reduce((s,x)=>s+x,0),my:my?my.opt:null,closed:P.closed,t:P.t}};
  if(a==="poll_list"){const L=await all("SELECT * FROM polls ORDER BY id DESC LIMIT 5");const out=[];for(const P of L)out.push(await view(P));return {polls:out}}
  if(a==="poll_vote"){const P=await env.DB.prepare("SELECT * FROM polls WHERE id=?").bind(p.id|0).first();if(!P)fail("Опрос не найден");if(P.closed)fail("Опрос уже закрыт");
    const i=p.opt|0;if(i<0||i>=JSON.parse(P.opts).length)fail("Нет такого варианта");
    await env.DB.prepare("INSERT INTO poll_votes(poll,uid,opt,t) VALUES(?,?,?,?) ON CONFLICT(poll,uid) DO UPDATE SET opt=excluded.opt,t=excluded.t").bind(P.id,me.id,i,now).run();delete topCache.poll;return await view(P)}
  if(!isAdmin(env,me.id))fail("Только для админа");
  if(a==="poll_create"){const q=String(p.q||"").trim().slice(0,200),o=(p.opts||[]).map(x=>String(x||"").trim().slice(0,60)).filter(Boolean).slice(0,6);if(!q)fail("Впиши вопрос");if(o.length<2)fail("Нужно минимум 2 варианта");
    const r=await env.DB.prepare("INSERT INTO polls(q,opts,t) VALUES(?,?,?) RETURNING id").bind(q,JSON.stringify(o),now).first();delete topCache.poll;return {id:r.id}}
  if(a==="poll_close"){await env.DB.prepare("UPDATE polls SET closed=1 WHERE id=?").bind(p.id|0).run();delete topCache.poll;return {}}
  if(a==="poll_del"){await env.DB.prepare("DELETE FROM polls WHERE id=?").bind(p.id|0).run();await env.DB.prepare("DELETE FROM poll_votes WHERE poll=?").bind(p.id|0).run();delete topCache.poll;return {}}
  fail("Неизвестное действие")}

/* 14.11: большое обновление — видео в канал и в бота + промокод ОБНОВА (25 ⭐ + 15 прокруток, 3 дня, только тем, кто открыл 10+ карточек) */
const UPV={id:"upd_1411",at:Date.UTC(2026,10,14,18,5),until:Date.UTC(2026,10,15,20,0),video:"assets/update-1411.mp4",code:"ОБНОВА",codeUntil:Date.UTC(2026,10,17,20,59),btn:"⚔️ Открыть игру",
 text:"🔥 БОЛЬШОЕ ОБНОВЛЕНИЕ «ВОИНОВ ЭПОХ»!\n\n💎 Гемы стихий — выбивай в кузне и вставляй в карты, до +22% к силе\n🌙 Карта дня — каждый вечер новый воин всего в 2 экземплярах. Сегодня: 💀 Кощей и 🧹 Баба Яга в ступе!\n🗺 Война кланов за земли — каждый день 20:00–22:00\n🐉 Драконы в прокрутах + рынок драконов\n📊 Опросы в чате, 🔄 обмен с доплатой и новый главный экран\n\n🎁 ПОДАРОК ВСЕМ: промокод ОБНОВА\n⭐ 25 звёзд + 🎴 15 прокруток\n(Ещё → Промокод · действует 3 дня)\n\n👉 @VoinyEpohBot"};
/* второе видео: новые воины — только в канал */
const UPV2={id:"newwar_1411",at:Date.UTC(2026,10,14,18,15),until:Date.UTC(2026,10,15,20,0),video:"assets/new-warriors-1411.mp4",
 text:"⚔️ НОВЫЕ ВОИНЫ УЖЕ В ИГРЕ!\n\n12 новых карточек в прокрутах: Ганнибал, Жанна д’Арк, громовержец Перун, Тевтонский рыцарь, Мамлюк, Казак и другие 🔥\n\n🌙 Карты дня — только сегодня до 00:00:\n💀 Кощей — 2000 ⭐\n🧹 Баба Яга в ступе (номер 777777) — 2500 ⭐\nВсего по 2 экземпляра! Купи за звёзды или выбей в Особом прокруте 🎰\n\n🎁 Промокод ОБНОВА: ⭐ 25 + 🎴 15 прокруток\n\n👉 @VoinyEpohBot"};
async function up2Tick(env){const now=Date.now();if(now<UPV2.at||now>UPV2.until||!env.BOT_TOKEN||env.DEV==="1"&&!env.NOTIFY_TEST)return;
  const k="blast:"+UPV2.id,st=(await kvGet(env,k))||{ch:0,chn:0,cht:0};if(st.ch||st.chn>=20||now-st.cht<30e3)return;st.chn++;st.cht=now;await kvSet(env,k,st);const kb={inline_keyboard:[[{text:"⚔️ Открыть игру",url:"https://t.me/VoinyEpohBot"}]]};
  let r=await tgApi(env,"sendVideo",{chat_id:CHANNEL,video:"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+UPV2.video+"?t="+st.chn,caption:UPV2.text,reply_markup:kb,supports_streaming:true});
  if(!r.ok)r=await tgApi(env,"sendVideo",{chat_id:CHANNEL,video:PAGE+UPV2.video+"?t="+st.chn,caption:UPV2.text,reply_markup:kb,supports_streaming:true});
  if(r.ok){st.ch=1;await kvSet(env,k,st)}else console.error("upv2",st.chn,r.description)}
let upBusy=false;async function upTick(env){const now=Date.now();if(now>UPV.codeUntil)return;
  if(!(await cached("upcode",60e3,()=>kvGet(env,"upcode")))){await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off,x2,st) VALUES(?,15,0,0,?,?,0,0,25)").bind(UPV.code,UPV.codeUntil,now).run();await kvSet(env,"upcode",{t:now});delete topCache.upcode}
  if(upBusy||now<UPV.at||now>UPV.until||!env.BOT_TOKEN||env.DEV==="1"&&!env.NOTIFY_TEST)return;upBusy=true;
  try{const k="blast:"+UPV.id,st=(await kvGet(env,k))||{ch:0,chn:0,cht:0,after:0,done:0,n:0,fid:null};if(st.done&&st.ch)return;const kb={inline_keyboard:[[{text:UPV.btn,url:"https://t.me/VoinyEpohBot"}]]};
    if(!st.ch&&st.chn<20&&now-st.cht>30e3){st.chn++;st.cht=now;await kvSet(env,k,st);
      let r=await tgApi(env,"sendVideo",{chat_id:CHANNEL,video:"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+UPV.video+"?t="+st.chn,caption:UPV.text,reply_markup:kb,supports_streaming:true});
      if(!r.ok)r=await tgApi(env,"sendVideo",{chat_id:CHANNEL,video:PAGE+UPV.video+"?t="+st.chn,caption:UPV.text,reply_markup:kb,supports_streaming:true});
      if(r.ok){st.ch=1;st.fid=r.result&&r.result.video?r.result.video.file_id:null;await kvSet(env,k,st)}else console.error("upv chan",st.chn,r.description)}
    if(st.done||!st.fid)return;
    const us=(await env.DB.prepare("SELECT id FROM users WHERE pm=1 AND banned=0 AND id>? ORDER BY id LIMIT 25").bind(st.after).all()).results;
    for(const u of us){try{const r=await tgApi(env,"sendVideo",{chat_id:u.id,video:st.fid,caption:UPV.text,reply_markup:{inline_keyboard:[[{text:UPV.btn,web_app:{url:PAGE}}]]}});if(r.ok)st.n++;else if(r.error_code===403||r.error_code===400)await env.DB.prepare("UPDATE users SET pm=0 WHERE id=?").bind(u.id).run()}catch(e){}st.after=u.id}
    if(us.length<25){st.done=1;for(const a of ADMINS)await notify(env,a,"✅ Видео обновления ушло "+st.n+" игрокам, пост в канале вышел.","⚔️ Открыть")}
    await kvSet(env,k,st)}catch(e){console.error("upv",e)}finally{upBusy=false}}
/* в понедельник награды топ-3 кланам прошлой недели */
let clanWBusy=false;
async function clanWeekTick(env){if(clanWBusy)return;const now=Date.now(),prev=mskWeek(now-7*864e5);if(now-(Date.parse(mskWeek(now)+"T00:00:00Z")-TZ)>12*3600e3)return;
  clanWBusy=true;try{if(await kvGet(env,"clanw:"+prev))return;await kvSet(env,"clanw:"+prev,1);
    const top=(await env.DB.prepare("SELECT clan,total FROM clan_boss WHERE week=? AND total>0 ORDER BY total DESC LIMIT 3").bind(prev).all()).results;
    for(let i=0;i<top.length;i++){const C=await env.DB.prepare("SELECT name FROM clans WHERE id=?").bind(top[i].clan).first();if(!C)continue;
      for(const m of await clanMembers(env,top[i].clan)){await env.DB.prepare("UPDATE users SET gift_spins=gift_spins+? WHERE id=?").bind(CLAN.week[i],m.id).run();
        await notify(env,m.id,["🥇","🥈","🥉"][i]+" Клан «"+C.name+"» — "+(i+1)+" место за неделю! Каждому участнику +"+CLAN.week[i]+" прокруток.","⚔️ Клан",PAGE+"?clan=1")}}}finally{clanWBusy=false}}
/* удержание: +3 прокрутки за включённые напоминания; сундук возвращения на следующий день после регистрации, бот зовёт за ним с 12:00 до 21:00 */
const PM_BONUS=5, CB={sp:5,cash:300};
let cbBusy=false;
async function cbTick(env){if(cbBusy||!env.BOT_TOKEN||env.DEV==="1"&&!env.NOTIFY_TEST)return;const now=Date.now(),h=new Date(now+TZ).getUTCHours();if(h<12||h>=21)return;
  cbBusy=true;try{const d0=dayNum(now)*864e5-TZ,y0=d0-864e5;
    const us=(await env.DB.prepare("SELECT id FROM users WHERE pm=1 AND cb_claim=0 AND cb_note=0 AND created>=? AND created<? LIMIT 25").bind(y0,d0).all()).results;
    for(const u of us){await env.DB.prepare("UPDATE users SET cb_note=1 WHERE id=?").bind(u.id).run();
      await notify(env,u.id,"🎁 Твой сундук готов!\n\nВчера ты начал собирать воинов — а сегодня тебя ждёт подарок: "+CB.sp+" прокруток и "+CB.cash+" 🪙.\n\nЗаходи и забирай, пока не остыл 🔥","🎁 Забрать сундук")}}finally{cbBusy=false}}
/* ---------- разовая рассылка о большом обновлении 24.10: пост в канал + всем в бота (окно 20:30–22:50 по Минску, если не успели — завтра 9:30–12:00) ---------- */
const TERMS_V=1;
const UPD={id:"upd0311map",cut:Date.UTC(2026,10,3,6,0),win:[[Date.UTC(2026,10,3,7,0),Date.UTC(2026,10,3,11,0)]],photo:"assets/post-map.jpg?v=1",btn:"🗺 Открыть карту мира",link:"?map=1",
 chan:"🗺 КРУПНОЕ ОБНОВЛЕНИЕ: КАРТА МИРА!\n\n50 земель от Рима до Киото — захватывай их своими воинами ⚔️\n\n🏰 Твои земли приносят монеты и руны каждый час\n🐉 Дракон помогает в бою — чем он сильнее, тем больше бонус\n🏛 Воин своей эпохи защищает «родную землю» сильнее\n🌱 Окраины открыты всем, 👑 Сердце мира — только для сильнейших\n🚩 Флаг со своим фото и статуи над твоими землями\n🎖 Пропуск завоевателя с наградами каждый месяц\n\n🥚 И главное: ДРАКОН ТЕПЕРЬ У ВСЕХ — яйцо разбивается сразу, без друзей и историй! А ещё с ним можно играть в мячик и исполнять его желания.\n\nКарта только открылась — все земли свободны. Успей занять свою первым 🔥\n\n👉 @VoinyEpohBot",
 dm:"🗺 КРУПНОЕ ОБНОВЛЕНИЕ: КАРТА МИРА!\n\n50 земель — захватывай их своими воинами ⚔️\n🏰 Земли приносят монеты и руны каждый час\n🐉 Твой дракон помогает в бою\n🚩 Флаги со своим фото и статуи над землями\n\n🥚 А ещё дракон теперь у всех — яйцо разбивается сразу!\n\nВсе земли пока свободны — займи свою первым 🔥"};
/* ---------- разовое сообщение в игре (раздел «Сообщения», от администрации) — без рассылки в бота ---------- */
const DMB={id:"rfslots0911",from:Date.UTC(2026,10,9,4,50),to:Date.UTC(2026,10,10,21,0),where:"created<"+Date.UTC(2026,10,8,5,0),
  text:"🎰 В КАЗИНО НОВЫЕ СЛОТЫ — ВЫИГРЫВАЙ ЗВЁЗДЫ!\n\n🎁 Реф-кейс и 🪙 Плинко — в них выпадают ⭐ звёзды, NFT-подарки и сундуки. Джекпот — 500 ⭐!\n\n🎁 Тебе уже начислена 1 бесплатная прокрутка — заходи и забирай приз.\n\n👥 Новые прокрутки — за друзей: 1 приглашённый друг, который начал играть = 1 прокрутка.\n\nКазино → «🎁 Реф-кейс»"};
async function dmBlast(env){const now=Date.now();if(now<DMB.from||now>DMB.to)return;if(await cached("dmb"+DMB.id,60e3,()=>kvGet(env,"dmb:"+DMB.id)))return;
  await kvSet(env,"dmb:"+DMB.id,{t:now});delete topCache["dmb"+DMB.id];const a=ADMINS[0];
  const r=await env.DB.prepare("INSERT INTO dm(a,b,text,t,adm) SELECT ?,id,?,?,1 FROM users WHERE id<>? AND "+DMB.where).bind(a,DMB.text,now,a).run();
  await kvSet(env,"dmb:"+DMB.id,{t:now,n:(r.meta&&r.meta.changes)||0})}
/* разовое мягкое сообщение тем, кто уже донатил: в Сокровищнице новинки. По 40 человек за заход, ID по порядку */
const DONB={id:"don1",text:"⭐ Привет! Спасибо, что поддерживаешь «Воинов Эпох» — это правда помогает игре расти ❤️\n\nПока тебя не было, в Сокровищнице появилось кое-что новое для тех, кто любит выделяться… 👀 Загляни во вкладку «Понт» — думаю, тебе понравится."};
async function donBlast(env){if(!env.BOT_TOKEN&&!env.NOTIFY_TEST)return 0;const k="donb:"+DONB.id,st=(await kvGet(env,k))||{last:0,n:0};if(st.done)return 0;
  const L=(await env.DB.prepare("SELECT DISTINCT p.uid FROM payments p JOIN users u ON u.id=p.uid WHERE p.status='done' AND p.uid>? AND u.pm=1 ORDER BY p.uid LIMIT 40").bind(st.last).all()).results;
  if(!L.length){await kvSet(env,k,Object.assign(st,{done:1}));return 0}let sent=0;
  for(const r of L){st.last=r.uid;if(isAdmin(env,r.uid))continue;if(await notify(env,r.uid,DONB.text,"👑 Посмотреть",PAGE+"?shop=flex"))sent++}
  st.n+=sent;await kvSet(env,k,st);return sent}
/* разовый пост в канал: акция «3 друга → VIP» (06.11). Уходит один раз в первом тике после обновления */
const CHPOST={id:"vip3_0611b",from:Date.UTC(2026,10,6,13,0),to:Date.UTC(2026,10,6,21,0),photo:"assets/post-vip3.jpg?v=1",btn:"👑 Забрать VIP",
  text:"👑 ХОЧЕШЬ ВЫДЕЛЯТЬСЯ? ТОГДА ЧИТАЙ.\n\nВ «Воины Эпох» уже сотни новых игроков. Все крутят карты, все в топах, все в чате…\nНо одних замечают сразу, а других — никогда.\n\nРазница — в короне у ника 👑\n\n🔥 ЗАПУСКАЕМ АКЦИЮ: ПРИГЛАСИ 3 ДРУЗЕЙ — ПОЛУЧИ VIP-СТАТУС\n\nС VIP ты:\n👑 с короной у ника — в топах, в чате, в бою. Все видят, кто тут главный\n🎴 крутишь 16 карт вместо 10 — пока другие ждут, ты уже собираешь мифики\n📦 держишь 360 карт в коллекции — есть чем похвастаться\n\nПока остальные просто играют — ты играешь с понтом 😎\n\nКак забрать:\n1️⃣ Игра → «Друзья» → копируешь свою ссылку\n2️⃣ Кидаешь трём друзьям\n3️⃣ Они открывают первые карточки — и корона твоя. Сама. Автоматически.\n\n⏳ Акция не навсегда. Выключим — и VIP снова только за звёзды.\n\n👉 t.me/VoinyEpohBot\n\nБудь тем, на кого смотрят. А не тем, кто смотрит 👑"};
async function chPostOnce(env){if(!env.BOT_TOKEN||env.DEV==="1")return;const now=Date.now();if(now<CHPOST.from||now>=CHPOST.to)return;const k="chpost:"+CHPOST.id;
  const st=(await cached("chp"+CHPOST.id,20e3,()=>kvGet(env,k)))||{n:0,t:0};if(st.ok||st.n>=40||now-st.t<30e3)return;
  st.n++;st.t=now;await kvSet(env,k,st);delete topCache["chp"+CHPOST.id];
  /* картинку берём с raw.githubusercontent — она доступна сразу после push, а GitHub Pages обновляется с задержкой */
  const kb={inline_keyboard:[[{text:CHPOST.btn,url:"https://t.me/VoinyEpohBot"}]]};
  let r=await tgApi(env,"sendPhoto",{chat_id:CHANNEL,photo:"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+CHPOST.photo.split("?")[0]+"?t="+st.n,caption:CHPOST.text.slice(0,1024),reply_markup:kb});
  if(!r.ok)r=await tgApi(env,"sendPhoto",{chat_id:CHANNEL,photo:PAGE+CHPOST.photo+"&t="+st.n,caption:CHPOST.text.slice(0,1024),reply_markup:kb});
  if(!r.ok&&st.n>=6)r=await tgApi(env,"sendMessage",{chat_id:CHANNEL,text:CHPOST.text,reply_markup:kb});   // совсем без картинки — лишь бы пост вышел
  if(r.ok){st.ok=1;await kvSet(env,k,st);delete topCache["chp"+CHPOST.id]}else console.error("chpost",st.n,r.description)}
/* ⭐ акция 06.11: промокод ВОИН200 — +200 ⭐ сверху к любому пополнению, до 23:59 МСК. Включается сам, пост в канал + рассылка в бота */
const P200={code:"ВОИН200",bon:200,until:Date.UTC(2026,10,6,20,59,59),id:"p200_0611",photo:"assets/post-promo200.jpg",btn:"⭐ Пополнить баланс",link:"?shop=flex",
  chan:"⭐ ТОЛЬКО СЕГОДНЯ: +200 ЗВЁЗД В ПОДАРОК!\n\nПополни игровой баланс на любую сумму — и получи сверху ещё 200 ⭐ бесплатно.\n\n🎟 Промокод: ВОИН200\nДействует до 23:59 — потом всё 🔥\n\n👉 @VoinyEpohBot",
  dm:"⭐ Воин, сегодня подарок!\n\nПополняешь игровой баланс на любую сумму — получаешь +200 ⭐ сверху бесплатно.\n\n🎟 Вводи промокод ВОИН200 в «Ещё → Промокод», потом пополняй баланс в «Донат и понт».\n⏳ Только до 23:59!"};
let p200Busy=false;
/* 🔥 Большое обновление 2.0: пост с фото в канал + рассылка в бота. Включается флагом on:true (после согласования с Владом) */
const BLAST2={id:"upd2_0711",on:true,photo:"assets/post-update2.jpg",btn:"🎁 Забрать подарок",link:"?upd=1",
  chan:"🔥 БОЛЬШОЕ ОБНОВЛЕНИЕ — ВОИНЫ ЭПОХ 2.0!\n\n👑 Империя — каждая карта теперь воин твоей армии. Расти от Племени до Легенды эпох и собирай дань каждый день\n🚀 Ракетка онлайн — один полёт на всех, забери до взрыва\n🐉 Земля драконов и 🤝 Земли союзов — новые земли для захвата\n💎 Алмазная серия — 51 редчайшая карта + 11 новых героев\n🏛 Зал славы, 💣 Сапёр, джекпот, музыка, темы и аватарки\n\n🎁 Всем подарок — 5 прокруток! Заходи и забирай 👇\n👉 @VoinyEpohBot",
  dm:"🔥 Воин, вышло БОЛЬШОЕ обновление!\n\n👑 Твоя Империя, 🚀 ракетка онлайн, 🐉 Земля драконов, 🤝 захват земель вдвоём, 💎 алмазные карты и ещё куча всего.\n\n🎁 Тебя ждёт подарок — 5 прокруток. Заходи забрать!"};
let b2Busy=false;
/* 🎟 анонс Билетной гонки: в 08:00 пост с фото в канал + рассылка в бота */
const BLAST_TK={id:"tk1115_ann",on:true,at:Date.UTC(2026,10,15,5,0),until:Date.UTC(2026,10,15,17,0),photo:"assets/post-tk2.jpg",btn:"🎟 Участвовать",link:"?tk=1",
  chan:"🎟 БИЛЕТНАЯ ГОНКА — СТАРТ!\n\nСегодня с 08:00 до 22:00 собирай билеты за ДЕЙСТВИЯ:\n🎴 прокрутки · ⚔️ бои и покорение · 🏆 доигранные рейтинговые бои\n🏰 война армий · 🗺 атака на карте · 🎰 казино · 👑 дань Империи\n\nКто к 22:00 соберёт больше всех — забирает приз:\n🥇 300 ⭐ + 👑 Корона Эпох\n🥈 200 ⭐ + 🪶 Перо феникса\n🥉 100 ⭐ + 🐉 Дракончик\n\nЗвёзды — на игровой баланс, подарки — NFT в игре. Таблица лидеров — прямо в игре 👇\n👉 @VoinyEpohBot",
  dm:"🎟 Воин, стартовала БИЛЕТНАЯ ГОНКА!\n\nСегодня до 22:00 за прокрутки, бои, рейтинг, войну армий и казино ты получаешь билеты. Топ-3 забирают 300/200/100 ⭐ + NFT-подарки 🏆\n\nЗаходи — гонка уже идёт!"};
/* 22.11: новые правила гонки; каждое сообщение отправляется один раз, только в своё временное окно. */
const TK_POST="🎟 БИЛЕТНАЯ ГОНКА — СЕГОДНЯ ДО 22:00!\n\nСобирай билеты за игру: ⚔️ обычные бои, 🏆 завершённый рейтинг, 🔥 Покорение, 🐉 дракона, 🏕 лагерь, 📅 ежедневный подарок и походы.\n\n👥 +10 билетов за нового друга, который пришёл по твоей ссылке, открыл 15 карт и вступил в канал и чат. До 10 друзей.\n\n🥇 300 ⭐ + Мифический сундук\n🥈 200 ⭐ + Сундук Империи\n🥉 100 ⭐ + Легендарный сундук\n\nЗвёзды — на игровой баланс; сундуки — в призы. Победит топ-3 по билетам. Прокрутки, покупки и казино билетов не дают. Все способы и лимиты смотри в игре: Крутить → Билетная гонка или Ещё → Билетная гонка.\n\n👉 @VoinyEpohBot";
const TK_HOW="⏱ +1 купон за каждые 3 минуты в игре\n⚔️ Обычные и 🏆 рейтинговые бои\n🏰 Башня и 🛡 поединки рыцаря (бесплатные попытки)\n🐉 Дракон, лагерь, покорение, походы, подарок дня\n👥 +10 за каждого подтверждённого друга\n\nЛимитов нет, но после первых часов купоны идут медленнее — выгоднее играть оба дня и по-разному. За звёзды и покупки купонов НЕТ — победу не купить.",
 TK_PR="🥇 300 ⭐ + Мифический сундук\n🥈 200 ⭐ + Сундук Империи\n🥉 100 ⭐ + Легендарный сундук";
const TK_MEDIA=[
 {id:"tk1128_start",at:Date.UTC(2026,10,28,5,10),until:Date.UTC(2026,10,28,8,0),photo:"event-assets/tk-2026-11-28-start.jpg",btn:"🎟 Правила и мои купоны",link:"?tk=1",
  chan:"🎟 СТАРТ! ГОНКА КУПОНОВ — 2 ДНЯ\n\n28–29 ноября, до 22:00 воскресенья по Минску. Играй — получай купоны. Топ-3 забирают призы:\n\n"+TK_PR+"\n\n"+TK_HOW+"\n\nВсе правила — в игре: кнопка «📖 Правила» в гонке 👇",
  dm:"🎟 Стартовала Гонка купонов — 2 дня!\n\n28–29.11 до 22:00 по Минску. Купоны за бои, Башню, рыцаря, дракона, друзей и даже за каждые 3 минуты в игре. За звёзды купонов нет — победу не купить.\n\n🥇 300 ⭐ · 🥈 200 ⭐ · 🥉 100 ⭐ + сундуки"},
 {id:"tk1128_day",at:Date.UTC(2026,10,28,12,0),until:Date.UTC(2026,10,28,14,0),photo:"event-assets/tk-2026-11-28-day.jpg",btn:"🎟 Моё место",link:"?tk=1",
  chan:"⚔️ ГОНКА КУПОНОВ В РАЗГАРЕ!\n\nТаблица уже меняется каждые минуты. Совет: не фарми одно — у каждого действия своя полная цена в день, а потом купоны идут медленнее. Бои + Башня + рыцарь + дракон = быстрее всего.\n\n"+TK_PR+"\n\nФиниш завтра в 22:00 по Минску 👇"},
 {id:"tk1128_night",at:Date.UTC(2026,10,28,18,30),until:Date.UTC(2026,10,28,20,30),photo:"event-assets/tk-2026-11-28-night.jpg",btn:"🎟 Моё место",link:"?tk=1",
  chan:"🌙 ПЕРВЫЙ ДЕНЬ ГОНКИ ПОЧТИ ПОЗАДИ\n\nВ 00:00 по Минску все дневные счётчики обнулятся — завтра каждое действие снова даёт полную цену. Кто отстал — завтра можно догнать!\n\nНе забудь сегодня: 2 бесплатных забега в Башне и 10 поединков рыцаря — это до 50 купонов 🎟"},
 {id:"tk1129_last",at:Date.UTC(2026,10,29,6,0),until:Date.UTC(2026,10,29,9,0),photo:"event-assets/tk-2026-11-29-last.jpg",btn:"🎟 Моё место",link:"?tk=1",
  chan:"⏰ ПОСЛЕДНИЙ ДЕНЬ ГОНКИ КУПОНОВ!\n\nСчётчики обновились — всё снова по полной цене. Финиш сегодня в 22:00 по Минску.\n\n"+TK_PR+"\n\nПроверь своё место в таблице 👇",
  dm:"⏰ Последний день Гонки купонов! Счётчики обновились — всё снова по полной цене. Финиш сегодня в 22:00 по Минску. Проверь своё место 👇"},
 {id:"tk1129_mid",at:Date.UTC(2026,10,29,12,0),until:Date.UTC(2026,10,29,14,0),photo:"event-assets/tk-2026-11-29-mid.jpg",btn:"🎟 Моё место",link:"?tk=1",
  chan:"🔥 ДО ФИНИША ГОНКИ 7 ЧАСОВ!\n\nМеста в топе ещё не решены — один вечер боёв, Башни и рыцаря может поднять на несколько строк вверх.\n\n"+TK_PR+"\n\n⏰ Финиш в 22:00 по Минску 👇"},
 {id:"tk1129_final",at:Date.UTC(2026,10,29,17,0),until:Date.UTC(2026,10,29,18,30),photo:"event-assets/tk-2026-11-29-final.jpg",btn:"🎟 Последний рывок",link:"?tk=1",
  chan:"🚨 2 ЧАСА ДО ФИНИША ГОНКИ КУПОНОВ!\n\nВ 22:00 по Минску таблица замрёт, и призы уйдут топ-3 автоматически.\n\n"+TK_PR+"\n\nПоследний рывок 👇",
  dm:"🚨 2 часа до финиша Гонки купонов! В 22:00 по Минску призы уйдут топ-3 автоматически. Последний рывок 👇"}];

let tkMediaBusy=false;
/* 🏆 Конкурс профилей №2: 30.11 09:00 — 02.12 22:00 МСК.
   Условия: аватарка «Воины Эпох» (есть генератор в игре) + @VoinyEpohBot в имени или «О себе».
   Бот сам проверяет имя/описание; аватарку у победителей смотрит админ перед выдачей призов. */
const PROFILE_CONTEST={
  start:Date.UTC(2026,10,30,6),end:Date.UTC(2026,11,2,19),
  prefix:"profile-contest:20261130:",prizes:[[700,0],[300,0],[200,0]]
};
const profileContestRules=`1️⃣ Открой игру → «🏆 Конкурс аватарок» → впиши свой ник и нажми «Сгенерировать» — бот пришлёт тебе аватарку «Воины Эпох» с твоим ником.
2️⃣ Поставь её на аватарку в Telegram.
3️⃣ Добавь @VoinyEpohBot в имя или в «О себе».
4️⃣ Вернись в игру и нажми «Проверить профиль» — бот сам всё проверит.

Победителей выберем случайно среди подтверждённых заявок, перед выдачей проверим аватарку. Приём до среды, 2 декабря, 22:00 МСК.`;
const profileContestPrizes=`🥇 700 ⭐
🥈 300 ⭐
🥉 200 ⭐
Звёзды — на игровой баланс.`;
const profileContestSlots=[[30,9,"🏆 СТАРТ! КОНКУРС АВАТАРОК НА 1200 ⭐",1],[30,14,"🎨 СДЕЛАЙ АВАТАРКУ С НИКОМ — 1200 ⭐ НА КОНУ",0],[30,20,"🏆 КОНКУРС АВАТАРОК ИДЁТ",0],
  [31,9,"🏆 КОНКУРС АВАТАРОК: ЕЩЁ 2 ДНЯ",0],[31,15,"🎨 УЖЕ ПОСТАВИЛ АВАТАРКУ ВОИНОВ?",0],[32,9,"⏳ ПОСЛЕДНИЙ ДЕНЬ КОНКУРСА АВАТАРОК",1],[32,20,"🚨 ПОСЛЕДНИЕ 2 ЧАСА — 1200 ⭐",1]].map(([d,h,head,dm])=>({
  id:"profilecontest2-"+d+"-"+h,at:Date.UTC(2026,10,d,h-3),until:Date.UTC(2026,10,d,(h===20?22:h+5)-3),
  photo:"event-assets/avatar-contest-2026-11-30.jpg",btn:"🎨 Сделать аватарку",link:"?profilecontest=1",url:"https://t.me/VoinyEpohBot?startapp=profilecontest",
  chan:head+`

`+profileContestRules+`

`+profileContestPrizes,
  dm:dm?head+`

`+profileContestRules+`

`+profileContestPrizes:""}));
let profileContestBusy=false;
async function profileContestTick(env){
  const now=Date.now(),slot=profileContestSlots.find(s=>now>=s.at&&now<s.until);
  if(!slot||profileContestBusy)return;
  profileContestBusy=true;
  try{await blastRun(env,slot)}finally{profileContestBusy=false}
}
const PC_MENTION=/(?<![A-Za-z0-9_])@?VoinyEpohBot(?![A-Za-z0-9_])/i;
async function pcProfile(env,uid){const chat=await tgApi(env,"getChat",{chat_id:uid});
  if(!chat?.ok||chat.result?.type!=="private"||chat.result.id!==uid)return {err:/chat not found|bot was blocked|forbidden/i.test(chat?.description||"")?"start":"tg"};
  const P=chat.result;return {ok:PC_MENTION.test([P.first_name,P.last_name].filter(Boolean).join(" "))||PC_MENTION.test(P.bio||""),photo:!!P.photo}}
async function pcPickOne(env,C,skip){
  const rows=(await env.DB.prepare("SELECT v,COALESCE(u.nick,u.name) AS nick FROM kv JOIN users u ON u.id=json_extract(v,'$.uid') WHERE k LIKE ? AND json_extract(v,'$.verifiedAt') BETWEEN ? AND ? ORDER BY RANDOM() LIMIT 40")
    .bind(C.prefix+"entry:%",C.start,C.end-1).all()).results;
  for(const {v,nick} of rows){const x=JSON.parse(v);if(skip.has(x.uid))continue;skip.add(x.uid);
    const pr=await pcProfile(env,x.uid);if(env.DEV!=="1"&&!pr.ok)continue;   // убрал отметку после заявки — не участвует
    return {uid:x.uid,name:nick||x.name}}
  return null}
async function pcShowAdmin(env,w,place){
  const cap="🏆 Кандидат на "+place+" место: "+w.name+" (id "+w.uid+")\nПроверь аватарку «Воины Эпох» и нажми в игре «Выдать призы» или «Перевыбрать "+place+"».";
  const ph=await tgApi(env,"getUserProfilePhotos",{user_id:w.uid,limit:1});
  for(const a of ADMINS){const f=ph?.ok&&ph.result.photos[0];
    if(f)await tgApi(env,"sendPhoto",{chat_id:a,photo:f[f.length-1].file_id,caption:cap});
    else await tgApi(env,"sendMessage",{chat_id:a,text:cap+"\n⚠️ Аватарки нет или она скрыта."})}}
async function profileContestApi(env,me,a,p){
  const C=PROFILE_CONTEST,now=Date.now(),key=C.prefix+"entry:"+me.id,resultKey=C.prefix+"result",pendKey=C.prefix+"pending";
  const admin=isAdmin(env,me.id);
  if(a==="profile_contest_join"){
    if(now<C.start||now>=C.end)fail(now<C.start?"Приём заявок начнётся 30 ноября в 9:00 МСК":"Приём заявок закрыт");
    const existing=await kvGet(env,key);
    if(!existing?.verifiedAt){
      const pr=await pcProfile(env,me.id);
      if(pr.err==="start")fail("Открой чат @VoinyEpohBot, нажми «Старт» и повтори проверку в игре");
      if(pr.err)fail("Telegram сейчас не отдал профиль. Попробуй ещё раз чуть позже");
      if(!pr.ok)fail("Бот не видит @VoinyEpohBot в имени или «О себе». Проверь написание и попробуй снова. Если «О себе» скрыто настройками приватности — добавь отметку в имя");
      if(!pr.photo)fail("У тебя нет аватарки (или она скрыта). Сгенерируй аватарку «Воины Эпох» выше, поставь её и проверь снова");
      const verifiedAt=Date.now();
      if(verifiedAt>=C.end)fail("Приём заявок закрыт");
      const entry={uid:me.id,name:String(me.name||"Игрок").slice(0,80),status:"approved",verifiedAt};
      await env.DB.prepare("INSERT INTO kv(k,v) SELECT ?,? WHERE EXISTS (SELECT 1 FROM users WHERE id=?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
        .bind(key,JSON.stringify(entry),me.id).run();
    }
  }else if(a==="profile_contest_draw"||a==="profile_contest_reroll"||a==="profile_contest_award"){
    if(!admin)fail("Нет доступа");
    if(now<C.end)fail("Розыгрыш доступен после 22:00 МСК 2 декабря");
    if(await kvGet(env,resultKey))fail("Призы уже выданы");
    let pend=await kvGet(env,pendKey);
    if(a==="profile_contest_draw"){
      if(pend)fail("Кандидаты уже выбраны — проверь их аватарки в чате бота");
      const skip=new Set(),list=[];
      for(let i=0;i<C.prizes.length;i++){const w=await pcPickOne(env,C,skip);if(!w)break;list.push(w)}
      pend={list,skip:[...skip]};await kvSet(env,pendKey,pend);
      for(let i=0;i<list.length;i++)await pcShowAdmin(env,list[i],i+1);
    }else if(a==="profile_contest_reroll"){
      if(!pend)fail("Сначала выбери кандидатов");
      const i=Math.max(0,Math.min(pend.list.length-1,(+p.place||1)-1)),skip=new Set(pend.skip);
      const w=await pcPickOne(env,C,skip);if(!w)fail("Больше нет подходящих заявок");
      pend.list[i]=w;pend.skip=[...skip];await kvSet(env,pendKey,pend);await pcShowAdmin(env,w,i+1);
    }else{
      if(!pend||!pend.list.length)fail("Сначала выбери кандидатов");
      const winners=pend.list.map((w,i)=>({uid:w.uid,name:w.name,stars:C.prizes[i][0],cash:C.prizes[i][1]}));
      const q=[env.DB.prepare("INSERT INTO kv(k,v) VALUES(?,?)").bind(resultKey,JSON.stringify(winners))];
      for(const w of winners){
        q.push(env.DB.prepare("UPDATE users SET star_bal=star_bal+?,cash=cash+? WHERE id=?").bind(w.stars,w.cash,w.uid));
        q.push(env.DB.prepare("INSERT INTO star_grants(uid,amt,note,t,by) VALUES(?,?,?,?,?)").bind(w.uid,w.stars,"Конкурс аватарок",now,me.id));
      }
      try{await env.DB.batch(q)}catch(e){if(!await kvGet(env,resultKey))throw e}
      for(let i=0;i<winners.length;i++)await notify(env,winners[i].uid,"🏆 Ты выиграл "+(i+1)+" место в конкурсе аватарок! +"+winners[i].stars+" ⭐ уже на твоём игровом балансе.","⚔️ Открыть игру");
    }
  }
  const entry=await kvGet(env,key),winners=await kvGet(env,resultKey),pend=admin?await kvGet(env,pendKey):null;
  const total=await env.DB.prepare("SELECT COUNT(*) AS n FROM kv JOIN users u ON u.id=json_extract(v,'$.uid') WHERE k LIKE ? AND json_extract(v,'$.verifiedAt') BETWEEN ? AND ?")
    .bind(C.prefix+"entry:%",C.start,C.end-1).first();
  return {start:C.start,end:C.end,now,participants:total.n,status:entry?.verifiedAt?"approved":null,winners,prizes:C.prizes,admin,pending:pend&&pend.list};
}
/* 🎨 генератор аватарок: картинку рисует игра, сервер отправляет её игроку в чат бота (фото + файл без сжатия) */
async function pcAvatarSend(env,me,p){
  const m=/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(String(p.img||""));if(!m)fail("Картинка не получилась — попробуй ещё раз");
  const buf=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));if(buf.length<5e3||buf.length>2.5e6)fail("Картинка не получилась — попробуй ещё раз");
  const rk="pcava:"+me.id,last=+(await kvGet(env,rk))||0;if(Date.now()-last<8000)fail("Подожди пару секунд и попробуй снова");await kvSet(env,rk,Date.now());
  if(env.DEV==="1"&&!env.NOTIFY_TEST)return {sent:1};
  const nick=String(p.nick||"").slice(0,24),send=async(method,field,name,extra)=>{const fd=new FormData();fd.append("chat_id",String(me.id));
    fd.append(field,new Blob([buf],{type:"image/"+m[1]}),name);for(const [k,v] of Object.entries(extra||{}))fd.append(k,v);
    try{return await (await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/"+method,{method:"POST",body:fd,signal:AbortSignal.timeout(30000)})).json()}catch(e){return {ok:false,description:"network"}}};
  const cap="🎨 Твоя аватарка «Воины Эпох»"+(nick?" — "+nick:"")+"\n\nКак поставить: нажми на картинку → ⋯ → «Сохранить», потом Настройки → Изменить профиль → Выбрать фото.\nНе забудь добавить @VoinyEpohBot в имя или «О себе» и нажать в игре «Проверить профиль» 🏆";
  const r=await send("sendPhoto","photo","voiny-epoh-avatar.jpg",{caption:cap});
  if(!r.ok){if(/chat not found|blocked|forbidden/i.test(r.description||""))fail("Открой чат @VoinyEpohBot, нажми «Старт» и попробуй снова");fail("Telegram не принял картинку — попробуй ещё раз")}
  await send("sendDocument","document","voiny-epoh-avatar."+(m[1]==="png"?"png":"jpg"),{caption:"📎 То же без сжатия — для лучшего качества"});
  return {sent:1}}
async function tkMediaTick(env){const now=Date.now();if(tkMediaBusy||now<TK_OLD.start||now>=TK_OLD.end||!env.BOT_TOKEN||env.DEV==="1")return;
 tkMediaBusy=true;try{for(const W of TK_MEDIA){if(now<W.at||now>=W.until)continue;await blastRun(env,W);
  await recruitSend(env,W.id+":chat",env.CHAT||CHAT,W.chan,"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+W.photo);
 }}finally{tkMediaBusy=false}}
/* 🎰 анонс лотереи: 15.11 в 08:05 — пост в канал + рассылка */
const BLAST_LOT={id:"lot1115_ann",on:true,at:Date.UTC(2026,10,15,5,5),until:Date.UTC(2026,10,15,17,0),photo:"assets/post-lot.jpg",btn:"🎰 Купить билет",link:"?lot=1",
  chan:"🎰 БЕСПРОИГРЫШНАЯ ЛОТЕРЕЯ — КАЖДЫЙ ДЕНЬ!\n\n🎟 Билет — 29 ⭐ (до 15 билетов на игрока)\n💰 Все звёзды за билеты дня идут в БАНК\n🏆 В 22:00 весь банк забирает ОДИН случайный билет — даже если у тебя всего один!\n🎁 Остальные НЕ проигрывают: каждый получает сундуки на сумму своих билетов\n\nЧем больше билетов у тебя — тем выше шанс. Банк растёт весь день ⏳\nКаждый день 08:00–22:00\n👉 @VoinyEpohBot",
  dm:"🎰 Новое: беспроигрышная лотерея!\n\nБилет 29 ⭐, весь банк дня в 22:00 забирает один случайный билет. Не выиграл — получаешь сундуки на сумму билетов 🎁\n\nКаждый день 08:00–22:00."};
let blotBusy=false;async function blastLotTick(env){const now=Date.now();if(blotBusy)return;blotBusy=true;
  try{if(BLAST_LOT.on&&now>=BLAST_LOT.at&&now<=BLAST_LOT.until)await blastRun(env,BLAST_LOT);
    for(const W of LTW){if(now<W.at||now>W.until)continue;if(!W.chan){const D=lotDay(now),R=await lotRows(env,D),tot=R.reduce((x,r)=>x+r.n,0),top=(await tkTop(env))[0];
        const live="💰 Банк лотереи сейчас: "+(tot*LOT.price)+" ⭐ ("+tot+" 🎟)\n🎟 Лидер гонки: "+(top?(top.name||"Игрок")+" — "+top.n+" билетов":"пока никого — стань первым!");
        W.chan=W.head+"\n\n"+live+"\n\n"+W.body+"\n👉 @VoinyEpohBot";W.dm=W.head+"\n\n"+live+"\n\n"+W.body}
      await blastRun(env,W)}}
  finally{blotBusy=false}}
/* 🔔 напоминания 15.11: 10:00, 14:00, 18:00, 21:00 по Минску — канал + бот, с живым банком и лидером гонки */
const LTW=[
 {id:"ltw1115_10",at:Date.UTC(2026,10,15,7,0),until:Date.UTC(2026,10,15,9,0),photo:"assets/post-lot.jpg",btn:"🎰 Купить билет",link:"?lot=1",
  head:"🔥 ГОНКА И ЛОТЕРЕЯ В РАЗГАРЕ!",body:"🎟 Билетная гонка: крути карты, сражайся, доигрывай рейтинговые бои — топ-3 заберут 300/200/100 ⭐ + NFT\n🎰 Лотерея: билет 29 ⭐, весь банк в 22:00 — одному билету, остальным сундуки. Без проигрыша!"},
 {id:"ltw1115_14",at:Date.UTC(2026,10,15,11,0),until:Date.UTC(2026,10,15,13,0),photo:"assets/post-tk2.jpg",btn:"🎟 Участвовать",link:"?tk=1",
  head:"⏳ ПОЛОВИНА ДНЯ ПОЗАДИ!",body:"До финиша гонки и розыгрыша лотереи — 8 часов. Ещё не поздно ворваться в топ и взять билет 🎟\n🎰 Банк растёт с каждым билетом — а не выиграешь, получишь сундуки."},
 {id:"ltw1115_18",at:Date.UTC(2026,10,15,15,0),until:Date.UTC(2026,10,15,17,0),photo:"assets/post-lot.jpg",btn:"🎰 Купить билет",link:"?lot=1",
  head:"⚡ 4 ЧАСА ДО ФИНИША!",body:"Вечер — самое время для рывка в Билетной гонке ⚔️\n🎰 Лотерея: до 15 билетов по 29 ⭐ — чем больше билетов, тем выше шанс забрать весь банк."},
 {id:"ltw1115_21",at:Date.UTC(2026,10,15,18,0),until:Date.UTC(2026,10,15,18,55),photo:"assets/post-lot.jpg",btn:"🎰 Успеть сейчас",link:"?lot=1",
  head:"🚨 ПОСЛЕДНИЙ ЧАС!",body:"В 22:00 — финиш Билетной гонки и розыгрыш банка лотереи. Успей купить билет и набрать билеты в гонке — дальше будет поздно! ⏰"}];

/* ---------- 🎬 «Звезда Эпох»: конкурс видео 08.11 22:00 – 11.11 22:00 (Минск). Победителей выбирает админ после проверки ---------- */
const VC={id:"vc1",off:1,start:Date.UTC(2026,10,8,19,0),end:Date.UTC(2026,10,11,19,0),gifts:["crown","egg","feather","ring","hourglass","dragon","horn","lamp"]};
const VC_OK=u=>/^https:\/\/([a-z0-9-]+\.)*(tiktok\.com|youtube\.com|youtu\.be|instagram\.com)(\/[^\s]*)?$/i.test(u)&&u.length<=300;
async function vcApi(env,me,a,p){const now=Date.now(),adm=isAdmin(env,me.id),on=!VC.off&&now>=VC.start&&now<VC.end;
  const pub=async()=>{const r=await env.DB.prepare("SELECT acc,vids,t FROM vc_part WHERE uid=?").bind(me.id).first();const n=(await env.DB.prepare("SELECT COUNT(*) AS n FROM vc_part").first()).n;
    const o={start:VC.start,end:VC.end,on:on?1:0,n,my:r?{acc:r.acc,vids:JSON.parse(r.vids||"[]")}:null,win:(await kvGet(env,"vc_win"))||null};
    if(adm)o.adm=(await env.DB.prepare("SELECT v.uid,v.acc,v.vids,v.t,COALESCE(u.nick,u.name) AS name FROM vc_part v JOIN users u ON u.id=v.uid ORDER BY v.t").all()).results.map(x=>({uid:x.uid,name:x.name,acc:x.acc,vids:JSON.parse(x.vids||"[]"),t:x.t}));
    return o};
  if(a==="vc_get")return pub();
  if(a==="vc_join"){if(VC.off)fail("Конкурс перенесён — следи за новостями в канале");if(now<VC.start)fail("Конкурс начнётся 08.11 в 22:00");if(now>=VC.end)fail("Конкурс завершён — итоги после проверки");
    const acc=String(p.acc||"").trim();if(!VC_OK(acc))fail("Вставь ссылку на свой аккаунт в TikTok, YouTube или Instagram (начинается с https://)");
    const vids=(Array.isArray(p.vids)?p.vids:[]).map(x=>String(x||"").trim()).filter(Boolean).slice(0,10);for(const v of vids)if(!VC_OK(v))fail("Ссылка на видео должна быть из TikTok, YouTube или Instagram: "+v.slice(0,60));
    await env.DB.prepare("INSERT INTO vc_part(uid,acc,vids,t,upd) VALUES(?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET acc=excluded.acc,vids=excluded.vids,upd=excluded.upd").bind(me.id,acc,JSON.stringify(vids),now,now).run();
    const res=await pub();res.ok1=1;return res}
  if(!adm)fail("Нет доступа");
  if(a==="vc_win"){if(await kvGet(env,"vc_win"))fail("Награды уже выданы");const U=(p.u||[]).map(uidOf);if(U.length!==3||U.some(x=>!x)||new Set(U).size!==3)fail("Укажи 3 разных ID победителей");
    const log=[];for(let i=0;i<3;i++){const uid=U[i],u=await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name FROM users WHERE id=?").bind(uid).first();if(!u)fail("Нет игрока с ID "+uid);}
    for(let i=0;i<3;i++){const uid=U[i],u=await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name FROM users WHERE id=?").bind(uid).first(),me2={id:uid,name:u.name||"Игрок"},got=[];
      try{await doAction(env,me2,"grant",{item:"mythic",pid:"vc1:"+uid},{grant:true});got.push("Мифический сундук")}catch(e){got.push("⚠️ сундук: "+e.message)}
      if(i<2){let g=null;for(const k of VC.gifts){try{g=await giftMint(env,uid,k,"prize")}catch(e){}if(g)break}got.push(g?"NFT-подарок":"⚠️ NFT-подарки закончились")}
      if(i===0){try{await doAction(env,me2,"title_grant",{k:"vstar"},{grant:true});got.push("статус «Звезда Эпох»")}catch(e){got.push("⚠️ статус: "+e.message)}}
      const st=i===0?300:i===2?100:0;if(st){await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(st,uid).run();got.push(st+" ⭐")}
      await notify(env,uid,["🥇","🥈","🥉"][i]+" Ты — "+(i+1)+" место в конкурсе «Звезда Эпох»! Твоё видео собрало больше всех просмотров 🎬\n\nВ игре уже: "+got.join(", ")+".\nСекретный приз и денежную часть приза ("+["100","70","40"][i]+" $) администратор передаст тебе лично — жди сообщение 🎁","🎁 Открыть игру");
      log.push({uid,name:u.name,got})}
    await kvSet(env,"vc_win",log);try{await hypeAdd(env,0,"🎬 Итоги «Звезды Эпох»: "+log.map((x,i)=>["🥇","🥈","🥉"][i]+" "+x.name).join(" · "),1)}catch(e){}return pub()}
  fail("Неизвестное действие")}
const VC_PR="__PR__",VC_PRT="🥇 100 $ (Мифический сундук + NFT-подарок в игре + статус «Звезда Эпох» + 300⭐ + секретный приз)\n🥈 70 $ (Мифический сундук + NFT-подарок в игре + секретный приз)\n🥉 40 $ (Мифический сундук + 100⭐ + секретный подарок)";
const VC_B=[
 {id:"vc1_start",at:Date.UTC(2026,10,8,19,15),btn:"🎬 Участвовать",
  chan:"🎬 ОГРОМНЫЙ КОНКУРС НА 210 $ — «ЗВЕЗДА ЭПОХ»!\n\nСнимай видео про «Воины Эпох» → выкладывай в TikTok / YouTube / Instagram → собирай просмотры → забирай призы!\n\n"+VC_PR+"\n\n📌 Как участвовать: выложи видео → в игре нажми «🎬 Звезда Эпох», отправь ссылку на свой аккаунт и нажми «Участвовать».\nВидео — сколько угодно, засчитаем твоё лучшее по просмотрам и комментариям.\n⏳ До среды 11.11, 22:00 (Минск)\n⛔ Накрутка запрещена — дисквалификация.\n👉 @VoinyEpohBot",
  dm:"🎬 Воин, стартовал ОГРОМНЫЙ КОНКУРС НА 210 $ — «ЗВЕЗДА ЭПОХ»!\n\nСними видео про «Воины Эпох» и выложи в TikTok, YouTube или Instagram. Чьё видео наберёт больше всех просмотров — тот и победил!\n\n"+VC_PR+"\n\n📌 Видео — сколько хочешь, засчитаем лучшее.\n👉 В игре: «🎬 Звезда Эпох» → ссылка на аккаунт → «Участвовать»\n⏳ До среды 11.11, 22:00\n⛔ Накрутка запрещена — дисквалификация"},
 {id:"vc1_09a",at:Date.UTC(2026,10,9,5,0),btn:"🎬 Участвовать",chan:"🎬 Доброе утро, воин! Идёт ОГРОМНЫЙ КОНКУРС НА 210 $ — «Звезда Эпох».\nСними видео про «Воины Эпох» и выложи в TikTok, YouTube или Instagram — самое просматриваемое забирает 100 $!\n\n"+VC_PR+"\n\n👉 @VoinyEpohBot",dm:"🎬 Доброе утро, воин! Идёт ОГРОМНЫЙ КОНКУРС НА 210 $ — «Звезда Эпох».\nСними видео про «Воины Эпох» и выложи в TikTok, YouTube или Instagram — самое просматриваемое забирает 100 $!\n\n"+VC_PR},
 {id:"vc1_09b",at:Date.UTC(2026,10,9,9,0),btn:"🎬 Участвовать",chan:"🔥 Видео с редким дропом, битвой или своей коллекцией — лучший шанс на 100 $. Конкурс «Звезда Эпох» идёт до среды 22:00 🎬\n\n"+VC_PR+"\n\n👉 @VoinyEpohBot",dm:"🔥 Видео с редким дропом, битвой или своей коллекцией — лучший шанс на 100 $. Конкурс «Звезда Эпох» идёт до среды 22:00 🎬\n\n"+VC_PR},
 {id:"vc1_09c",at:Date.UTC(2026,10,9,14,0),btn:"🎬 Участвовать",chan:"🎬 Уже снял видео для «Звезды Эпох»? Не забудь нажать «Участвовать» в игре и отправить ссылку на аккаунт! Без заявки видео не засчитаем.\n\n"+VC_PR+"\n\n👉 @VoinyEpohBot",dm:"🎬 Уже снял видео для «Звезды Эпох»? Не забудь нажать «Участвовать» в игре и отправить ссылку на аккаунт! Без заявки видео не засчитаем.\n\n"+VC_PR},
 {id:"vc1_09d",at:Date.UTC(2026,10,9,19,0),btn:"🎬 Участвовать",chan:"🌙 Вечер — самое время для просмотров! Выложи видео про «Воины Эпох» сегодня — до конца конкурса на 210 $ ещё 2 дня 🎬\n\n"+VC_PR+"\n\n👉 @VoinyEpohBot",dm:"🌙 Вечер — самое время для просмотров! Выложи видео про «Воины Эпох» сегодня — до конца конкурса на 210 $ ещё 2 дня 🎬\n\n"+VC_PR},
 {id:"vc1_10a",at:Date.UTC(2026,10,10,5,0),btn:"🎬 Участвовать",chan:"⏳ Осталось 1,5 дня конкурса «Звезда Эпох»! Видео набирают просмотры не сразу — выкладывай сегодня, чтобы успеть к 100 $ 🎬\n\n"+VC_PR+"\n\n👉 @VoinyEpohBot",dm:"⏳ Осталось 1,5 дня конкурса «Звезда Эпох»! Видео набирают просмотры не сразу — выкладывай сегодня, чтобы успеть к 100 $ 🎬\n\n"+VC_PR},
 {id:"vc1_10b",at:Date.UTC(2026,10,10,9,0),btn:"🎬 Участвовать",chan:"🎬 Видео можно выкладывать сколько угодно — засчитаем твоё лучшее. Ещё одно видео = ещё один шанс на 100 $!\n\n"+VC_PR+"\n\n👉 @VoinyEpohBot",dm:"🎬 Видео можно выкладывать сколько угодно — засчитаем твоё лучшее. Ещё одно видео = ещё один шанс на 100 $!\n\n"+VC_PR},
 {id:"vc1_10c",at:Date.UTC(2026,10,10,14,0),btn:"🎬 Участвовать",chan:"🔥 Конкурс на 210 $ в разгаре! Сними, как открываешь сундук или выбиваешь редкую карту — такие видео смотрят лучше всего 🎬\n\n"+VC_PR+"\n\n👉 @VoinyEpohBot",dm:"🔥 Конкурс на 210 $ в разгаре! Сними, как открываешь сундук или выбиваешь редкую карту — такие видео смотрят лучше всего 🎬\n\n"+VC_PR},
 {id:"vc1_10d",at:Date.UTC(2026,10,10,19,0),btn:"🎬 Участвовать",chan:"⏰ Остался всего 1 день конкурса «Звезда Эпох»! Выкладывай видео и жми «Участвовать» в игре 🎬\n\n"+VC_PR+"\n\n👉 @VoinyEpohBot",dm:"⏰ Остался всего 1 день конкурса «Звезда Эпох»! Выкладывай видео и жми «Участвовать» в игре 🎬\n\n"+VC_PR},
 {id:"vc1_11a",at:Date.UTC(2026,10,11,5,0),btn:"🎬 Участвовать",chan:"⏰ ПОСЛЕДНИЙ ДЕНЬ! Конкурс «Звезда Эпох» на 210 $ заканчивается сегодня в 22:00. Успей выложить видео и нажать «Участвовать»!\n\n"+VC_PR+"\n\n👉 @VoinyEpohBot",dm:"⏰ ПОСЛЕДНИЙ ДЕНЬ! Конкурс «Звезда Эпох» на 210 $ заканчивается сегодня в 22:00. Успей выложить видео и нажать «Участвовать»!\n\n"+VC_PR},
 {id:"vc1_11b",at:Date.UTC(2026,10,11,9,0),btn:"🎬 Участвовать",chan:"🎬 Последний день конкурса на 210 $! До финала 10 часов — ещё можно снять видео и собрать просмотры.\n\n"+VC_PR+"\n\n👉 @VoinyEpohBot",dm:"🎬 Последний день конкурса на 210 $! До финала 10 часов — ещё можно снять видео и собрать просмотры.\n\n"+VC_PR},
 {id:"vc1_11c",at:Date.UTC(2026,10,11,14,0),btn:"🎬 Участвовать",chan:"🚨 5 часов до конца конкурса «Звезда Эпох»! Делись своими видео с друзьями — каждый просмотр на счету 🎬\n\n"+VC_PR+"\n\n👉 @VoinyEpohBot",dm:"🚨 5 часов до конца конкурса «Звезда Эпох»! Делись своими видео с друзьями — каждый просмотр на счету 🎬\n\n"+VC_PR},
 {id:"vc1_11d",at:Date.UTC(2026,10,11,18,0),btn:"🎬 Участвовать",chan:"🚨 ОСТАЛСЯ 1 ЧАС! В 22:00 конкурс «Звезда Эпох» на 210 $ завершается. Последний шанс отправить заявку в игре 🎬\n\n"+VC_PR+"\n\n👉 @VoinyEpohBot",dm:"🚨 ОСТАЛСЯ 1 ЧАС! В 22:00 конкурс «Звезда Эпох» на 210 $ завершается. Последний шанс отправить заявку в игре 🎬\n\n"+VC_PR}
].map(b=>Object.assign(b,{on:true,until:b.at+3*36e5,photo:"assets/post-vc.jpg",link:"?vc=1",chan:b.chan.split(VC_PR).join(VC_PRT),dm:b.dm.split(VC_PR).join(VC_PRT)}));
let vcBusy=false;
/* 🎬 конкурс перенесён (11.11): участникам 20 прокруток + 2 прокрутки Реф-кейса + 50 ⭐ и извинения — один раз */
async function vcCancel(env){if(!VC.off||await kvGet(env,"vc_cancel"))return;await kvSet(env,"vc_cancel",{t:Date.now()});const L=(await env.DB.prepare("SELECT v.uid,u.name FROM vc_part v JOIN users u ON u.id=v.uid").all()).results;let n=0;
  for(const r of L){try{if(await kvGet(env,"vcc:"+r.uid))continue;await kvSet(env,"vcc:"+r.uid,1);
    await doAction(env,{id:r.uid,name:r.name||"Игрок"},"tour_prize",{sp:20},{tour:1});
    await kvSet(env,"rfx:"+r.uid,((await kvGet(env,"rfx:"+r.uid))||0)+2);
    await env.DB.prepare("UPDATE users SET star_bal=star_bal+50 WHERE id=?").bind(r.uid).run();
    await notify(env,r.uid,"🙏 Приносим извинения: конкурс «Звезда Эпох» переносим, так как участников оказалось очень мало.\n\nСпасибо, что участвовал! В качестве компенсации ты уже получил:\n🎴 +20 прокруток карточек\n🎁 +2 прокрутки в Реф-кейсе (Казино)\n⭐ +50 звёзд на баланс\n\nО новом конкурсе сообщим в канале — твоё видео ещё пригодится 🎬","🎁 Открыть игру");n++}catch(e){console.error("vcc",r.uid,e&&e.message)}}
  for(const a of ADMINS)await notify(env,a,"✅ Конкурс перенесён: компенсация выдана "+n+" участникам","⚔️ Открыть")}
async function vcBlastTick(env){const now=Date.now();if(vcBusy||VC.off)return;const B=VC_B.find(b=>now>=b.at&&now<b.until);if(!B)return;vcBusy=true;try{await blastRun(env,B)}finally{vcBusy=false}}

/* ⭐ ВОИН300: 2 часа с момента запуска (после voiny-update). Пополнение от 150 ⭐ → +300 ⭐ сверху и NFT-подарок за 100 ⭐ */
const P300={code:"ВОИН300",bon:300,bmin:150,dur:2*36e5,last:Date.UTC(2026,10,9,2,0),id:"p300_0811",photo:"assets/post-p300.jpg",btn:"⭐ Пополнить баланс",link:"?shop=flex",gifts:["feather","ring","hourglass","wheel","trident","mask"]};
let p300Busy=false;
async function p300Tick(env){const now=Date.now();let K=await cached("p300k",30e3,()=>kvGet(env,"p300"));
  if(!K){if(now>P300.last)return;K={start:now,until:now+P300.dur};await kvSet(env,"p300",K);delete topCache.p300k;
    await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin) VALUES(?,0,0,0,?,?,0,0,?,?)").bind(P300.code,K.until,now,P300.bon,P300.bmin).run()}
  /* в базе уже был старый ВОИН300 — перезаписываем его новыми условиями, старые активации сбрасываем, чтобы новый код мог ввести каждый */
  if(!K.fix&&now<K.until){await env.DB.prepare("INSERT INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin) VALUES(?,0,0,0,?,?,0,0,?,?) ON CONFLICT(code) DO UPDATE SET sp=0,cash=0,mx=0,until=excluded.until,off=0,x2=0,bon=excluded.bon,bmin=excluded.bmin").bind(P300.code,K.until,now,P300.bon,P300.bmin).run();
    await env.DB.prepare("DELETE FROM promo_uses WHERE code=? AND (t IS NULL OR t<?)").bind(P300.code,now).run();K.fix=1;await kvSet(env,"p300",K);delete topCache.p300k}
  if(now>=K.until||p300Busy)return;p300Busy=true;
  try{const d=new Date(K.until+TZ),hm=String(d.getUTCHours()).padStart(2,"0")+":"+String(d.getUTCMinutes()).padStart(2,"0");
    const B=Object.assign({},P300,{on:true,
      chan:"⭐ ПРОМОКОД НА +300 ЗВЁЗД!\n\nПополни игровой баланс от 150 ⭐ — и получи сверху ещё 300 ⭐ + NFT-подарок в игре стоимостью 100 ⭐ 🎁\n\n🎟 Промокод: ВОИН300\n⏳ Действует всего 2 часа — до "+hm+" (Минск)\n\n👉 @VoinyEpohBot",
      dm:"⭐ Воин, промокод на +300 звёзд!\n\nПополняешь игровой баланс от 150 ⭐ — получаешь сверху +300 ⭐ и NFT-подарок в игре стоимостью 100 ⭐ 🎁\n\n🎟 Вводи ВОИН300 в «Ещё → Промокод», потом пополняй баланс в «Донат и понт».\n⏳ Только 2 часа — до "+hm+"!"});
    await blastRun(env,B)}finally{p300Busy=false}}
/* 🎰 рассылка 09.11 11:11 (Минск): новые слоты в казино */
const CAS_B={id:"cas0911",at:Date.UTC(2026,10,9,8,11),until:Date.UTC(2026,10,9,11,0),on:true,photo:"assets/post-cas.jpg",btn:"🎰 Открыть казино",link:"?cas=rc",
 chan:"🎰 В КАЗИНО НОВЫЕ СЛОТЫ — ЛУТАЙ ЗВЁЗДЫ!\n\n🎁 Реф-кейс и 🪙 Плинко: внутри ⭐ звёзды, NFT-подарки, сундуки и бонусы к пополнению.\n💥 Джекпот — 500 ⭐!\n\n🎟 Каждый игрок уже получил 1 бесплатную прокрутку — заходи и забирай приз.\n👥 Новые прокрутки — за друзей: позвал друга, он начал играть — крути ещё раз.\n\n👉 @VoinyEpohBot → Казино",
 dm:"🎰 Воин, в казино новые слоты — лутай звёзды!\n\n🎁 Реф-кейс и 🪙 Плинко: ⭐ звёзды, NFT-подарки, сундуки и бонусы к пополнению. Джекпот — 500 ⭐!\n\n🎟 Тебе уже начислена 1 бесплатная прокрутка — заходи и забирай приз.\n👥 Новые прокрутки — за приглашённых друзей."};
/* 🎉 10.11 сразу после обновления: нас 2000+ — промокод ВОИН2000 на 10 прокруток всем + подарочная прокрутка в Реф-кейсе */
const K2000={id:"u2000",at:Date.UTC(2026,10,9,21,0),until:Date.UTC(2026,10,10,6,0),on:true,photo:"assets/post-2000.jpg",btn:"🎁 Забрать подарки",link:"?cas=rc",code:"ВОИН2000",codeUntil:Date.UTC(2026,10,13,21,0),
 chan:"🎉 НАС УЖЕ 2000+ ВОИНОВ!\n\nСпасибо, что играете в «Воинов Эпох» ❤️ В честь этого — подарки всем:\n\n🎟 Промокод ВОИН2000 — 10 бесплатных прокруток карточек\n🎁 +1 подарочная прокрутка в 🎁 Реф-кейсе (Казино) — забирай звёзды!\n\n⏳ Промокод действует до 13.11 включительно\n👉 @VoinyEpohBot → Ещё → Промокод",
 dm:"🎉 Воин, нас уже 2000+! Спасибо, что ты с нами ❤️\n\nПодарки в честь праздника:\n🎟 Промокод ВОИН2000 — 10 бесплатных прокруток (Ещё → Промокод)\n🎁 +1 подарочная прокрутка в Реф-кейсе — открой Казино и забирай звёзды!\n\n⏳ Промокод действует до 13.11 включительно."};
/* ⭐ 10.11 17:20 (Минск): промокод ПЛЮС300 — пополни от 250 ⭐ и получи +300 ⭐ в подарок, до 23:59 */
const P250={id:"p250_1011",at:Date.UTC(2026,10,10,14,15),until:Date.UTC(2026,10,10,20,59),on:true,photo:"assets/post-p250.jpg",btn:"⭐ Пополнить баланс",link:"?shop=flex",code:"ПЛЮС300",
 chan:"⭐ АКЦИЯ ТОЛЬКО СЕГОДНЯ!\n\nПополни баланс от 250 ⭐ — и получи +300 ⭐ В ПОДАРОК 🎁\n\n🎟 Промокод: ПЛЮС300\n1) @VoinyEpohBot → Ещё → Промокод → ПЛЮС300\n2) Пополни баланс от 250 ⭐\n3) +300 ⭐ сразу на баланс\n\n⏳ До 23:59 сегодня (по Минску)",
 dm:"⭐ Акция только сегодня!\n\nПополни баланс от 250 ⭐ — получи +300 ⭐ в подарок 🎁\n\n🎟 Промокод ПЛЮС300: Ещё → Промокод, потом пополнение от 250 ⭐.\n⏳ До 23:59 по Минску."};
/* ⭐ 11.11 (Минск): промокод ПОДАРОК150 — пополни от 150 ⭐ и получи +150 ⭐ и 30 прокруток, до 23:59. Только рассылка в бота */
const P150={id:"p150_1111",at:Date.UTC(2026,10,11,13,30),until:Date.UTC(2026,10,11,20,59),on:true,photo:"assets/post-p150.jpg",btn:"⭐ Пополнить баланс",link:"?shop=flex",code:"ПОДАРОК150",sp:30,
 dm:"⭐ Акция только сегодня!\n\nПополни баланс от 150 ⭐ — и получи В ПОДАРОК:\n⭐ +150 звёзд на баланс\n🎴 +30 прокруток карточек\n\n🎟 Промокод: ПОДАРОК150\n1) Ещё → Промокод → ПОДАРОК150\n2) Пополни баланс от 150 ⭐\n3) Подарки придут сразу\n\n⏳ До 23:59 по Минску."};
/* 🎥 промокоды стримеров: ЖЕНЯ — 5000 💰 + 30 прокруток + 20 ⭐; донаты активировавших отслеживаются (уведомление админу + promo_track) */
const TRACK=["VISION","ЖЕНЯ","ЭПОХА"],TRK_MX={"ЭПОХА":0},TRK_UNTIL={"ЭПОХА":Date.UTC(2026,10,13,19,0)};/* ЭПОХА — для всех, 24 часа: до 13.11 22:00 Минск */let trkOk=0;
async function trackSeed(env){if(trkOk)return;trkOk=1;for(const c of TRACK)await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off,x2,st) VALUES(?,30,5000,?,0,?,0,0,20)").bind(c,TRK_MX[c]||0,Date.now()).run();for(const c in TRK_MX)await env.DB.prepare("UPDATE promo SET mx=?,until=? WHERE code=?").bind(TRK_MX[c],TRK_UNTIL[c]||0,c).run()}
async function trackSum(env,code){return (await env.DB.prepare("SELECT COUNT(DISTINCT u.uid) AS users,(SELECT COUNT(*) FROM promo_uses WHERE code=?) AS acts,COALESCE(SUM(p.stars),0) AS stars,COUNT(p.id) AS pays FROM promo_uses u LEFT JOIN payments p ON p.uid=u.uid AND p.status='done' AND p.paid>=u.t AND p.stars>0 WHERE u.code=?").bind(code,code).first())||{}}
async function trackDon(env,P){if(!(P.stars>0))return;for(const code of TRACK){const u=await env.DB.prepare("SELECT t FROM promo_uses WHERE code=? AND uid=?").bind(code,P.uid).first();if(!u||P.created<u.t)continue;
  const S=await trackSum(env,code),nm=await env.DB.prepare("SELECT name FROM users WHERE id=?").bind(P.uid).first();
  for(const a of ADMINS)await notify(env,a,"💰 Донат по промокоду «"+code+"»: "+P.stars+" ⭐ от "+((nm&&nm.name)||"игрока")+"\n\nВсего по «"+code+"»: "+S.stars+" ⭐ ("+S.pays+" платежей), активировали: "+S.acts,"⚔️ Открыть")}}
/* 👥 акция 12.11 до 23:59 (Минск): пригласи 3 друзей (засчитанных, как в реф-кейсе) — 30 прокруток + VIP на 7 дней. Проверка раз в минуту, рассылка в бота и канал */
const F3={id:"f3_1211",start:Date.UTC(2026,10,12,10,30),at:Date.UTC(2026,10,12,10,35),until:Date.UTC(2026,10,12,20,59),need:3,sp:30,vipD:7,on:true,photo:"assets/post-f3.jpg",btn:"👥 Пригласить друзей",link:"?ref=1",chan:"@voinyepoh",
 dm:"👥 АКЦИЯ: ПРИГЛАСИ 3 ДРУЗЕЙ!\n\nПриведи 3 друзей в «Воины Эпох» СЕГОДНЯ — и получи:\n🎴 +30 прокруток\n👑 VIP на 7 дней\n\nКак: Казино → 🎁 Реф-кейс → «📨 Позвать друга». Друг засчитывается, когда откроет 10 карточек, подпишется на канал и придумает ник.\n\nНаграда придёт автоматически ⚡ ⏳ Только сегодня, до 23:59 по Минску!"};
/* 14.11–21.11: акция ДЛЯ НОВИЧКОВ (реклама). Новый игрок пригласил 2 друзей → VIP 7 дней + 50 ⭐ на баланс.
   Друг засчитывается, как в F3: новый, открыл RF.op карточек, подписан на канал, придумал ник — защита от накрутки */
const N2={start:Date.UTC(2026,10,14,17,0),until:Date.UTC(2026,10,21,20,59),need:2,vipD:7,stars:50};
const N2_OK="u.created>=? AND COALESCE(json_extract(u.state,'$.nOp'),0)>=? AND COALESCE(json_extract(u.state,'$.subGot2'),0)=1 AND COALESCE(u.nick,'')<>''";
async function n2Count(env,uid){return ((await env.DB.prepare("SELECT COUNT(*) AS n FROM users u WHERE u.ref=? AND "+N2_OK).bind(uid,N2.start,RF.op).first())||{}).n||0}
let n2T=0;async function n2Tick(env){const now=Date.now();if(now<N2.start||now>N2.until+36e5||now-n2T<60e3)return;n2T=now;
  const L=(await env.DB.prepare("SELECT u.ref AS uid,COUNT(*) AS n FROM users u JOIN users r ON r.id=u.ref WHERE r.created>=? AND u.ref IS NOT NULL AND "+N2_OK+" GROUP BY u.ref HAVING n>=?").bind(N2.start,N2.start,RF.op,N2.need).all()).results;
  for(const r of L){if(await kvGet(env,"n2:"+r.uid))continue;await kvSet(env,"n2:"+r.uid,{t:now,n:r.n});
    await env.DB.prepare("UPDATE users SET vip_until=MAX(vip_until,?)+?,star_bal=star_bal+? WHERE id=?").bind(now,N2.vipD*864e5,N2.stars,r.uid).run();
    try{await notify(env,r.uid,"🎉 Ты пригласил 2 друзей — подарок новичка твой!\n\n👑 VIP на 7 дней\n⭐ +50 звёзд на игровой баланс\n\nСпасибо, что зовёшь друзей в «Воины Эпох»! ⚔️","⚔️ Открыть игру")}catch(e){}}}
/* рассылка в бота и канал каждые 3 часа до конца дня */
const F3B=[[10,35],[13,35],[16,35],[19,35]].map(([h,m],i)=>({...F3,chan:F3.dm+"\n\n👉 @VoinyEpohBot",id:"f3_1211"+(i?"_"+i:""),at:Date.UTC(2026,10,12,h,m)}));
async function f3Count(env,uid){return ((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE ref=? AND created>=? AND COALESCE(json_extract(state,'$.nOp'),0)>=? AND COALESCE(json_extract(state,'$.subGot2'),0)=1 AND COALESCE(nick,'')<>''").bind(uid,F3.start,RF.op).first())||{}).n||0}
let f3Busy=false,f3T=0;async function f3Tick(env){const now=Date.now();if(f3Busy||now<F3.start||now>F3.until+36e5)return;f3Busy=true;
  try{for(const B of F3B)if(now>=B.at&&now<B.at+2*36e5)await blastRun(env,B);if(now-f3T<60e3)return;f3T=now;
   const L=(await env.DB.prepare("SELECT ref AS uid,COUNT(*) AS n FROM users WHERE ref IS NOT NULL AND created>=? AND COALESCE(json_extract(state,'$.nOp'),0)>=? AND COALESCE(json_extract(state,'$.subGot2'),0)=1 AND COALESCE(nick,'')<>'' GROUP BY ref HAVING n>=?").bind(F3.start,RF.op,F3.need).all()).results;
   for(const r of L){if(await kvGet(env,"f3:"+r.uid))continue;await kvSet(env,"f3:"+r.uid,{t:now,n:r.n});const u=await env.DB.prepare("SELECT name FROM users WHERE id=?").bind(r.uid).first();if(!u)continue;
    try{await doAction(env,{id:r.uid,name:u.name||"Игрок"},"tour_prize",{sp:F3.sp},{tour:1})}catch(e){}
    await env.DB.prepare("UPDATE users SET vip_until=MAX(vip_until,?)+? WHERE id=?").bind(now,F3.vipD*864e5,r.uid).run();
    await notify(env,r.uid,"🎉 Ты пригласил 3 друзей — акция выполнена!\n\n🎴 +30 прокруток\n👑 VIP на 7 дней\n\nСпасибо, что зовёшь друзей в «Воины Эпох»! ⚔️","🎴 Открыть игру")}}
  finally{f3Busy=false}}
/* 🟡 12.11: Колобок «Ошибка печати» — продажа только сегодня. Рассылка в бота + канал: сразу и напоминание в 19:00 (Минск) */
const KOLTXT="🟡 НОВИНКА ТОЛЬКО НА ОДИН ДЕНЬ!\n\nКолобок — «Ошибка печати» 🔥\nАнимированная карточка: катится, подмигивает и убегает от всех 😏\n\n⭐ 1700 звёзд · Сокровищница\n⏳ Продаётся ТОЛЬКО СЕГОДНЯ до 23:59 по Минску\n\nПотом пропадёт — и неизвестно, вернётся ли.";
const KOLB=[{id:"kolo_1211",at:Date.UTC(2026,10,12,11,45)},{id:"kolo_1211b",at:Date.UTC(2026,10,12,16,0),pre:"⏰ ОСТАЛОСЬ 5 ЧАСОВ!\n\n"}].map(b=>({...b,until:Date.UTC(2026,10,12,20,0),on:true,photo:"assets/post-kolo.jpg",btn:"🟡 Купить Колобка",link:"?shop=chest",dm:(b.pre||"")+KOLTXT,chan:(b.pre||"")+KOLTXT+"\n\n👉 @VoinyEpohBot"}));
/* 14.11: пост в канал об акции для новичков (только канал, без рассылки в бота) */
const N2P={id:"n2_post",at:Date.UTC(2026,10,14,17,0),until:Date.UTC(2026,10,15,20,0),on:true,photo:"assets/post-n2.jpg",btn:"⚔️ Играть",link:"",dm:"",chan:"🎁 НОВИЧКАМ — VIP И 50 ЗВЁЗД В ПОДАРОК!\n\n⚔️ «Воины Эпох» — крути карточки легендарных воинов, собирай коллекцию, сражайся и выбивай редкие «ошибки печати»!\n\nТолько для новых игроков:\n1️⃣ Заходи в игру 👉 @VoinyEpohBot\n2️⃣ Позови 2 друзей по своей ссылке\n3️⃣ Получи 👑 VIP на 7 дней + ⭐ 50 звёзд\n\nНаграда приходит автоматически ⚡\n⏳ Акция до 21 ноября\n\n👉 @VoinyEpohBot"};
/* 14.11 21:40: Дракула + задания — пост в канал и рассылка в бота */
const DRB={id:"drak_1411",at:Date.UTC(2026,10,14,18,38),until:Date.UTC(2026,10,14,23,0),on:true,photo:"assets/post-drakula.jpg",btn:"🧛 Выбить Дракулу",link:"",
 dm:"🧛 ДРАКУЛА УЖЕ В ИГРЕ!\n\nНовая карта дня — «Ошибка печати», всего 2 экземпляра:\n⭐ один за 3000 звёзд\n🎰 второй можно ВЫБИТЬ в Особом прокруте\n\n🎯 Появились задания за Особые прокруты — 11 штук: тапай в лагере, открывай карты, крути колесо, бей босса клана… За каждое +1 прокрут!\n\n🧹 А ещё в прокруте ждёт Баба Яга в ступе — она одна на всех. Шанс растёт к ночи: с 01:30 — 100%, кто первый прокрутит!\n\n⏳ Только до 02:00. Пробуй выбить! 👇",
 chan:"🧛 ДРАКУЛА УЖЕ В ИГРЕ!\n\nНовая карта дня — «Ошибка печати», всего 2 экземпляра:\n⭐ один за 3000 звёзд\n🎰 второй можно ВЫБИТЬ в Особом прокруте\n\n🎯 Появились задания за Особые прокруты — 11 штук: тапай в лагере, открывай карты, крути колесо, бей босса клана… За каждое +1 прокрут!\n\n🧹 Баба Яга в ступе — одна на всех, только из прокрута. Шанс растёт к ночи: с 01:30 — 100%!\n\n⏳ Только до 02:00 → @VoinyEpohBot"};
/* 14.11 ~22:00: финальный пост в канал (идёт реклама канала) — только канал */
const FINP={id:"final_1411",at:Date.UTC(2026,10,14,18,58),until:Date.UTC(2026,10,15,20,0),on:true,photo:"assets/post-final-1411.jpg",btn:"⚔️ Играть",link:"",dm:"",
 chan:"⚔️ ВОИНЫ ЭПОХ — КРУТИ КАРТЫ ЛЕГЕНДАРНЫХ ВОИНОВ!\n\nИгра прямо в Telegram: открывай карточки воинов всех эпох, собирай коллекцию, сражайся и выбивай редкие «ошибки печати» 🔥\n\n🆕 Сегодня большое обновление:\n💎 Гемы стихий — до +22% к силе карты\n🌙 Карты дня: 💀 Кощей, 🧛 Дракула и 🧹 Баба Яга в ступе — только до 02:00!\n🎰 Особые прокруты за задания — выбей карту дня\n🗺 Война кланов за земли · 🐉 драконы · 🔄 обмен и рынок\n\n🎁 ПРОМОКОД: ОБНОВА\n⭐ 25 звёзд + 🎴 15 прокруток\n(Ещё → Промокод, нужно открыть 10 карточек · до 17.11)\n\n👥 Новичкам: позови 2 друзей — VIP на 7 дней + 50 ⭐\n\n👉 @VoinyEpohBot"};
const EPB={id:"epoha_post",at:Date.UTC(2026,10,12,19,0),until:Date.UTC(2026,10,12,21,0),on:true,photo:"assets/post-pervym.jpg",btn:"⚔️ Играть",link:"",dm:"",
 chan:"🔥 ЗАЛЕТАЙ ПЕРВЫМ — ПОКА ЭТО ЕЩЁ НЕ У ВСЕХ\n\n⚔️ «Воины Эпох» — игра в Telegram, которая растёт каждый день. Уже 2300+ воинов, и это только начало.\n\n😎 Хочешь по-настоящему понтануться перед друзьями?\n• у каждой карточки своя редкость и своя отделка — они на вес золота\n• «Ошибки печати» в одном экземпляре на весь мир\n• номер в топе, твой ник на карточке и VIP-корона\n\n🏆 Те, кто зашёл первым, уже собирают самые редкие карточки. Через месяц такие будут стоить в разы дороже.\n\n🎁 Промокод ЭПОХА — только 24 часа!\n💰 5 000 монет + 🎴 30 прокруток + ⭐ 20 звёзд\n\n👉 @VoinyEpohBot\nПока ты читаешь — кто-то забирает карточку, которая одна в мире."};
/* 14–15.11: промокод ПЛЮС250 — пополни от 200 ⭐, получи +250 ⭐; пост в канал + рассылка в бота с фото */
const PL250={id:"pl250_1411",at:Date.UTC(2026,10,14,20,0),until:Date.UTC(2026,10,15,20,59),on:true,photo:"assets/post-plus250.jpg",btn:"⭐ Пополнить баланс",link:"?shop=flex",code:"ПЛЮС250",
 chan:"⭐ АКЦИЯ НА ВЫХОДНЫЕ!\n\nПополни баланс от 200 ⭐ — и получи +250 ⭐ В ПОДАРОК 🎁\n\n🎟 Промокод: ПЛЮС250\n1) @VoinyEpohBot → Ещё → Промокод → ПЛЮС250\n2) Пополни баланс от 200 ⭐\n3) +250 ⭐ сразу на баланс\n\n⏳ До 15 ноября, 23:59 (по Минску)\n\n👉 @VoinyEpohBot",
 dm:"⭐ Акция на выходные!\n\nПополни баланс от 200 ⭐ — получи +250 ⭐ в подарок 🎁\n\n🎟 Промокод ПЛЮС250: Ещё → Промокод, потом пополнение от 200 ⭐.\n⏳ До 15 ноября, 23:59 по Минску."};
let pl250Ok=0;async function pl250Tick(env){const now=Date.now();if(now<PL250.at||now>PL250.until)return;
  if(!pl250Ok){await env.DB.prepare("INSERT INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin) VALUES(?,0,0,0,?,?,0,0,250,200) ON CONFLICT(code) DO UPDATE SET sp=0,cash=0,mx=0,until=excluded.until,off=0,x2=0,bon=250,bmin=200").bind(PL250.code,PL250.until,now).run();pl250Ok=1}
  await blastRun(env,PL250)}
/* 15.11: промокод ВОСКРЕСЕНЬЕ — 20 прокруток + 5000 🪙, первые 30 (только открывшим 10+ карт) + пост и рассылка с напоминанием о лотерее */
const SUN={id:"sun_1511",at:Date.UTC(2026,10,15,9,55),until:Date.UTC(2026,10,15,13,0),code:"ВОСКРЕСЕНЬЕ",codeUntil:Date.UTC(2026,10,15,20,59),photo:"assets/post-sun.jpg",btn:"🎁 Забрать промокод",link:"",
 chan:"☀️ ВОСКРЕСНЫЙ ПРОМОКОД!\n\n🎟 ВОСКРЕСЕНЬЕ\n🎴 20 прокруток + 🪙 5 000 монет\n⚡ Только ПЕРВЫЕ 30 — кто быстрее!\n\n@VoinyEpohBot → Ещё → Промокод → ВОСКРЕСЕНЬЕ\n(нужно открыть хотя бы 10 карточек)\n\n🎰 И не забудь: в игре идёт беспроигрышная ЛОТЕРЕЯ на звёзды — весь банк в 22:00 забирает один билет, остальным сундуки!\n👉 @VoinyEpohBot",
 dm:"☀️ Воскресный промокод: ВОСКРЕСЕНЬЕ\n🎴 20 прокруток + 🪙 5 000 монет — только первым 30!\n\nЕщё → Промокод → ВОСКРЕСЕНЬЕ\n\n🎰 А ещё сегодня беспроигрышная лотерея на звёзды: банк в 22:00 забирает один билет, остальным — сундуки."};
/* 15.11 вечер: промокод ВЕЧЕРНИЙ — 30 прокруток всем; новичкам (зарег. с 17:00 Минск) ещё +35 ⭐; пригласившему такого новичка +20 ⭐ (до 10 друзей). Нужно 10+ открытых карт */
const EVE={id:"eve_1511",at:Date.UTC(2026,10,15,14,55),until:Date.UTC(2026,10,15,18,0),code:"ВЕЧЕРНИЙ",codeUntil:Date.UTC(2026,10,16,20,59),newFrom:Date.UTC(2026,10,15,14,0),newSt:35,refSt:20,refMax:10,photo:"assets/post-eve.jpg",btn:"🎁 Забрать промокод",link:"",
 chan:"🌙 ВЕЧЕРНИЙ ПРОМОКОД!\n\n🎟 ВЕЧЕРНИЙ\n🎴 30 прокруток — каждому, кто введёт!\n🆕 Новичкам: 30 прокруток + 35 ⭐\n👥 Позови друга — когда он введёт ВЕЧЕРНИЙ, тебе +20 ⭐ в подарок!\n\n@VoinyEpohBot → Ещё → Промокод → ВЕЧЕРНИЙ\n(нужно открыть хотя бы 10 карточек · действует до 23:59 завтра)\n👉 @VoinyEpohBot",
 dm:"🌙 Вечерний промокод: ВЕЧЕРНИЙ\n🎴 30 прокруток — каждому!\n🆕 Новичкам ещё +35 ⭐\n👥 Позови друга по своей ссылке — когда он введёт ВЕЧЕРНИЙ, тебе +20 ⭐\n\nЕщё → Промокод → ВЕЧЕРНИЙ"};
async function eveBonus(env,me){const u=await env.DB.prepare("SELECT created,ref FROM users WHERE id=?").bind(me.id).first();if(!u||(u.created||0)<EVE.newFrom)return 0;
  await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(EVE.newSt,me.id).run();
  if(u.ref&&u.ref!==me.id){const k="everef:"+u.ref,c=(await kvGet(env,k))||{n:0};if(c.n<EVE.refMax){c.n++;await kvSet(env,k,c);await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(EVE.refSt,u.ref).run();
    try{await notify(env,u.ref,"🎉 Твой друг "+(await nameOf(env,me.id))+" ввёл промокод ВЕЧЕРНИЙ — тебе +"+EVE.refSt+" ⭐ в подарок! ("+c.n+"/"+EVE.refMax+")","⚔️ Играть")}catch(e){}}}
  return EVE.newSt}
/* 15.11 21:00: голосование «Делаем Карту дня?» — пост с фото в канал + рассылка в бота + опрос в канале + закреп в чате игры */
const CDV={id:"cdv_1511",at:Date.UTC(2026,10,15,17,55),until:Date.UTC(2026,10,15,21,0),photo:"assets/post-cardday.jpg",btn:"⚔️ Голосовать в игре",link:"",
 chan:"🃏 ДЕЛАЕМ «КАРТУ ДНЯ»?\n\nРешаете вы! Голосуйте в опросе ниже 👇\nили пишите «да» / «нет» в чате игры 💬\n\n👉 @VoinyEpohBot",
 dm:"🃏 Делаем в игре «Карту дня»?\n\nРешаете вы! Напиши «да» или «нет» в чате игры 💬 (Ещё → Чат)\nили проголосуй в опросе в нашем канале @voinyepoh"};
/* 15.11 карты дня Наполеон + Банда: пост с фото в канал + рассылка в бота */
const DCB={id:"dcb_1511",at:Date.UTC(2026,10,15,18,25),until:Date.UTC(2026,10,15,21,30),photo:"assets/post-dc1511.jpg",btn:"🎰 Забрать карту дня",link:"",
 chan:"❗ КАРТЫ ДНЯ — ОШИБКА ПЕЧАТИ!\n\n🎩 НАПОЛЕОН — пушка стреляет, ядро летит прямо по карточке\n⭐ 2500 или выбей в Особом прокруте\n\n💀 БАНДА — Баба Яга, Кощей и Дракула вместе (Дракула кусается!)\n⭐ 3500 · самая редкая, шанс 0,1%\n\nВсего по 2 штуки каждой: одну покупает самый быстрый, вторую выбивают.\n⏰ Только сегодня до 01:00 · шанс постоянный весь вечер — ждать конца бесполезно!\n\n👉 @VoinyEpohBot",
 dm:"❗ Карты дня — Ошибка печати, только до 01:00!\n\n🎩 Наполеон — ⭐ 2500 или выбей в Особом прокруте\n💀 Банда (Баба Яга + Кощей + Дракула) — ⭐ 3500, шанс 0,1%\n\nВсего по 2 штуки. Шанс одинаковый весь вечер — не жди, крути сейчас!"};
/* 16.11 — 25 огоньков набрали: выкладываем промокод в канал и в бот */
const PRB={id:"prb_1611",at:Date.UTC(2026,10,16,11,10),until:Date.UTC(2026,10,16,15,0),photo:"assets/post-akt1.jpg",btn:"🎁 Ввести промокод",link:"",
 chan:"🔥 ВЫ СДЕЛАЛИ ЭТО — 25 ОГОНЬКОВ!\n\nДержите обещанный промокод:\n\n🎟 ОГОНЬ25\n\n🎴 20 прокруток + 💰 15 000 монет + ⭐ 5 звёзд\n\n⚡ Только для первых 100 игроков — кто быстрее!\nВводи: в игре «Ещё → Промокод»\n\n👉 @VoinyEpohBot",
 dm:"🔥 Канал набрал 25 огоньков — вот обещанный промокод!\n\n🎟 ОГОНЬ25\n🎴 20 прокруток + 💰 15 000 монет + ⭐ 5 звёзд\n\n⚡ Только первые 100 игроков! Вводи в игре: «Ещё → Промокод»"};
/* 16.11 посты на актив в канал: 11:30 — «25 реакций = промокод», 17:30 — викторина (quiz-опрос) + призыв голосовать за серии */
const AKT=[{id:"akt1_1611",at:Date.UTC(2026,10,16,8,30),photo:"assets/post-akt1.jpg",promo:{code:"ОГОНЬ25",sp:20,cash:15000,st:5,mx:100,until:Date.UTC(2026,10,17,20,59)},
  text:"🔥 ДАВАЙ ПРОВЕРИМ, СКОЛЬКО НАС!\n\nНаберём 25 реакций под этим постом — и я выложу секретный промокод:\n🎴 20 прокруток + 💰 15 000 монет + ⭐ 5 звёзд\n\nКод будет для первых 100 игроков — так что не проспи!\nСтавь 🔥 👇"},
 {id:"akt2_1611",at:Date.UTC(2026,10,16,14,30),photo:"assets/post-akt2.jpg",
  text:"🧠 ВИКТОРИНА ДЛЯ НАСТОЯЩИХ ВОИНОВ\n\nСколько стоит билет в беспроигрышной лотерее? Отвечай в опросе ниже 👇 и ставь 🔥, если угадал!\n\n🗳 А ещё голосуй в игре за новые серии: «Танк штурмует замок», «200 солдат» и «Алёша Попович». Как решит большинство — так и снимем!\n\n👉 @VoinyEpohBot",
  poll:{question:"🎟 Сколько стоит билет в беспроигрышной лотерее?",options:[{text:"15 ⭐"},{text:"25 ⭐"},{text:"29 ⭐"},{text:"50 ⭐"}],type:"quiz",correct_option_id:2,explanation:"29 ⭐ — банк забирает один, а у остальных утешительные сундуки!"}}];
async function aktTick(env){const now=Date.now();for(const P of AKT){if(now<P.at||now>P.at+2*36e5)continue;const f=(await kvGet(env,P.id))||{};
  if(P.promo&&!f.pr){await env.DB.prepare("INSERT INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin,st) VALUES(?,?,?,?,?,?,0,0,0,0,?) ON CONFLICT(code) DO NOTHING").bind(P.promo.code,P.promo.sp,P.promo.cash,P.promo.mx,P.promo.until,now,P.promo.st||0).run();f.pr=1;await kvSet(env,P.id,f)}
  if(!env.BOT_TOKEN||env.DEV==="1"&&!env.NOTIFY_TEST)continue;
  if(!f.ph&&(f.n||0)<10){f.n=(f.n||0)+1;await kvSet(env,P.id,f);const r=await tgApi(env,"sendPhoto",{chat_id:CHANNEL,photo:PAGE+P.photo,caption:P.text,reply_markup:{inline_keyboard:[[{text:"⚔️ Играть",url:"https://t.me/VoinyEpohBot"}]]}});
    if(r&&r.ok){f.ph=1;await kvSet(env,P.id,f);if(P.promo)for(const a of ADMINS)try{await notify(env,a,"🔥 Пост «25 реакций» вышел в канале. Промокод уже создан: "+P.promo.code+" ("+P.promo.sp+" прокруток + "+P.promo.cash+" монет + "+(P.promo.st||0)+" ⭐, первые "+P.promo.mx+"). Как наберётся 25 реакций — выложи его в канал.","⚔️ Открыть")}catch(e){}}else console.error("akt photo",r&&r.description)}
  if(f.ph&&P.poll&&!f.pl&&(f.pn||0)<10){f.pn=(f.pn||0)+1;await kvSet(env,P.id,f);const r=await tgApi(env,"sendPoll",Object.assign({chat_id:CHANNEL,is_anonymous:true},P.poll));if(r&&r.ok){f.pl=1;await kvSet(env,P.id,f)}else console.error("akt poll",r&&r.description)}}}
async function cdvTick(env){{const n=Date.now();if(n>=DCB.at&&n<DCB.until)await blastRun(env,DCB);if(n>=PRB.at&&n<PRB.until){const P=AKT[0].promo;await env.DB.prepare("INSERT INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin,st) VALUES(?,?,?,?,?,?,0,0,0,0,?) ON CONFLICT(code) DO NOTHING").bind(P.code,P.sp,P.cash,P.mx,P.until,n,P.st||0).run();await blastRun(env,PRB)}}const now=Date.now();if(now<CDV.at||now>CDV.until)return;
  const f=(await kvGet(env,"cdv_1511"))||{};
  if(!f.pin){await kvSet(env,"chat_pin",{id:0,name:"Администрация",text:"🃏 Делаем «Карту дня»? Пишите в чат «да» или «нет» — решаете вы!",t:now,until:CDV.until});delete topCache.chatpin;f.pin=1;await kvSet(env,"cdv_1511",f)}
  await blastRun(env,CDV);
  const b=(await kvGet(env,"blast:"+CDV.id))||{};
  if(b.ch&&!f.poll&&(f.pn||0)<10&&env.BOT_TOKEN&&!(env.DEV==="1"&&!env.NOTIFY_TEST)){f.pn=(f.pn||0)+1;await kvSet(env,"cdv_1511",f);
    const r=await tgApi(env,"sendPoll",{chat_id:CHANNEL,question:"🃏 Делаем «Карту дня» в Воинах Эпох?",options:[{text:"👍 Да, делаем!"},{text:"🔥 Да, и побыстрее!"},{text:"👎 Нет, не надо"}],is_anonymous:true});
    if(r.ok){f.poll=1;await kvSet(env,"cdv_1511",f)}else console.error("cdv poll",r.description)}}
let eveOk=0;async function eveTick(env){const now=Date.now();if(now<EVE.at||now>EVE.until)return;
  if(!eveOk){await env.DB.prepare("INSERT INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin) VALUES(?,30,0,0,?,?,0,0,0,0) ON CONFLICT(code) DO NOTHING").bind(EVE.code,EVE.codeUntil,now).run();eveOk=1}
  await blastRun(env,EVE)}
let sunOk=0;async function sunTick(env){const now=Date.now();if(now<SUN.at||now>SUN.until)return;
  if(!sunOk){await env.DB.prepare("INSERT INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin) VALUES(?,20,5000,30,?,?,0,0,0,0) ON CONFLICT(code) DO NOTHING").bind(SUN.code,SUN.codeUntil,now).run();sunOk=1}
  await blastRun(env,SUN)}
async function koloTick(env){const n=Date.now();try{await funSeed(env)}catch(e){console.error("fun",e)}try{await sunTick(env)}catch(e){console.error("sun",e)}try{await eveTick(env)}catch(e){console.error("eve",e)}try{await cdvTick(env)}catch(e){console.error("cdv",e)}try{await aktTick(env)}catch(e){console.error("akt",e)}try{await cwwTick(env)}catch(e){console.error("cww",e)}try{await towerTick(env)}catch(e){console.error("tower",e)}try{await towerReminderTick(env)}catch(e){console.error("tower reminder",e)}try{await folWeekTick(env)}catch(e){console.error("folwk",e)}try{await pl250Tick(env)}catch(e){console.error("pl250",e)}if(n>=FINP.at&&n<FINP.until)await blastRun(env,FINP);if(n>=DRB.at&&n<DRB.until)await blastRun(env,DRB);if(n>=N2P.at&&n<N2P.until)await blastRun(env,N2P);if(n>=EPB.at&&n<EPB.until)await blastRun(env,EPB);const now=Date.now();for(const B of KOLB)if(now>=B.at&&now<B.until)await blastRun(env,B)}
/* 🌙 НОЧНИК (13.11): +200 ⭐ к пополнению от 150 ⭐ — только первым 10 пополнившим (BCAP), потом промокод выключается */
/* 🎉 17.11 развлекательные коды: 2 поста «30 реакций → промокод» (код публикует админ) + охота: код спрятан во вкладке игры, первые 10 */
const FUN=[{code:"РЕАКЦИЯ",sp:10,cash:3000,mx:50},{code:"ОГОНЁК30",sp:30,cash:3000,mx:50}],FUN_UNTIL=Date.UTC(2026,10,17,20,59);
/* 18.11: охота за свитком 18:00–22:00 (Минск), код СВИТОК, первые 10; и пост реакций в 12:00 с кодом ЖАРА30 */
const HUNT={code:"СВИТОК",sp:30,cash:10000,mx:10,sec:"album",at:Date.UTC(2026,10,18,15,0),until:Date.UTC(2026,10,18,19,0)};
const HUNT2={code:"СВИТОК28",sp:30,cash:10000,mx:10,sec:"top",at:Date.UTC(2026,10,28,10,0),until:Date.UTC(2026,10,28,14,0)};
const FUN2=[{...HUNT2},{code:"ЖАРА30",sp:30,cash:3000,mx:50,until:Date.UTC(2026,10,18,20,59)},{...HUNT},{code:"ОГОНЬ40",sp:40,cash:0,mx:15,until:Date.UTC(2026,10,19,20,59)}];
let funOk=0;async function funSeed(env){if(funOk)return;funOk=1;const now=Date.now();
  for(const F of [...FUN.map(x=>({...x,until:FUN_UNTIL})),...FUN2])if(now<F.until)await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin) VALUES(?,?,?,?,?,?,0,0,0,0)").bind(promoKey(F.code),F.sp,F.cash,F.mx,F.until,now).run()}
async function huntNow(env){const now=Date.now(),H=[HUNT,HUNT2].find(x=>now>=x.at&&now<x.until);if(!H)return null;await funSeed(env);
  const n=await cached("huntn:"+H.code,10e3,async()=>(((await env.DB.prepare("SELECT COUNT(*) AS n FROM promo_uses WHERE code=?").bind(promoKey(H.code)).first())||{}).n||0));
  return n>=H.mx?{gone:1}:{code:H.code,sec:H.sec,left:H.mx-n}}
const BCAP={"НОЧНИК":10};let nochOk=0;async function nochSeed(env){if(nochOk)return;nochOk=1;await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin) VALUES('НОЧНИК',0,0,0,?,?,0,0,200,150)").bind(Date.UTC(2026,10,13,20,59),Date.now()).run()}
/* 📅 удержание: через ~20–30 ч после регистрации, если игрок не вернулся, — напоминание с подарком (+5 прокруток), один раз */
let d2T=0;async function d2Tick(env){const now=Date.now();if(now-d2T<5*60e3)return;d2T=now;const h=new Date(now+TZ).getUTCHours();if(h<10||h>21)return;
  const L=(await env.DB.prepare("SELECT id FROM users WHERE pm=1 AND banned=0 AND back=0 AND seen>0 AND d2n=0 AND created BETWEEN ? AND ? LIMIT 40").bind(now-30*36e5,now-20*36e5).all()).results;
  for(const r of L){const u=await env.DB.prepare("UPDATE users SET d2n=1,gift_spins=gift_spins+5 WHERE id=? AND d2n=0").bind(r.id).run();if(u.meta.changes!==1)continue;
    await notify(env,r.id,"⚔️ Воин, твои бесплатные прокрутки уже готовы!\n\n🎁 А ещё подарок за второй день: +5 прокруток — забери, пока не пропали.\n\nЗаходи — может, сегодня выпадет легенда 🔥","🎴 Крутить")}}
let p150Busy=false;async function p150Tick(env){const now=Date.now();if(p150Busy||now<P150.at||now>P150.until)return;p150Busy=true;
  try{await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin) VALUES(?,0,0,0,?,?,0,0,150,150)").bind(P150.code,P150.until,now).run();await blastRun(env,P150)}finally{p150Busy=false}}
let p250Busy=false;async function p250Tick(env){const now=Date.now();if(p250Busy||now<P250.at||now>P250.until)return;p250Busy=true;
  try{await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin) VALUES(?,0,0,0,?,?,0,0,300,250)").bind(P250.code,P250.until,now).run();await blastRun(env,P250)}finally{p250Busy=false}}
let k2Busy=false;async function k2000Tick(env){const now=Date.now();if(k2Busy||now<K2000.at||now>K2000.until)return;k2Busy=true;
  try{await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin,st,gift,chest) VALUES(?,10,0,0,?,?,0,0,0,0,0,0,NULL)").bind(K2000.code,K2000.codeUntil,now).run();await blastRun(env,K2000)}finally{k2Busy=false}}
let casBusy=false;async function casBlastTick(env){const now=Date.now();if(casBusy||now<CAS_B.at||now>CAS_B.until)return;casBusy=true;try{await blastRun(env,CAS_B)}finally{casBusy=false}}
let btkBusy=false;
/* 🔥 17.11 вечер: пост «30 огоньков = промокод» в канал + в бота; бот сам считает реакции и на 30 выкладывает код ОГОНЁК30 */
const FIRE30={id:"fire30_1711",on:false,photo:"assets/post-fire30.jpg",btn:"🔥 Поставить огонёк",url:"https://t.me/voinyepoh",
  chan:"🔥 30 ОГОНЬКОВ = ПРОМОКОД!\n\nНаберём 30 реакций под этим постом — и бот сам выложит сюда промокод на 🎴 10 прокруток + 💰 3 000 монет\n\nЖми 🔥 👇 Считаем!",
  dm:"🔥 Воин, в канале раздача!\n\nНаберём 30 огоньков под постом — и там сразу появится промокод на 🎴 10 прокруток + 💰 3 000 монет. Первые 50 активаций!\n\nЖми кнопку и ставь 🔥 👇"};
const DCANN={id:"dc_ann_1811",on:true,photo:"assets/post-dc1811.jpg",btn:"🌙 Открыть игру",
  chan:"🌙 СЕГОДНЯ ВЕЧЕРОМ — 3 КАРТЫ ДНЯ!\n\n👁 ОДИН — Всеотец богов. Карта ОДНА на всю игру\n🦊 ЛОКИ — бог обмана. Тоже ОДНА на всю игру\n💀 БАНДА — Баба Яга, Кощей и Дракула\n\n⭐ Один — 3200 · Локи — 2500 · Банда — 2500 звёзд\n🎰 Или испытай удачу в Особом прокруте — но шанс мизерный 😈\n\n⏰ Сегодня с 18:00 до 23:30. Вчера карты никто не забрал — второй шанс!\n\n👉 @VoinyEpohBot"};
const DCLIVE={id:"dc_live_1811",on:true,photo:"assets/post-dc1811.jpg",btn:"🌙 Забрать карту дня",link:"",
  chan:"🔥 3 КАРТЫ ДНЯ УЖЕ В ИГРЕ!\n\n👁 ОДИН — одна на всю игру\n🦊 ЛОКИ — одна на всю игру\n💀 БАНДА — Яга, Кощей и Дракула\n\n⭐ Один — 3200 · Локи — 2500 · Банда — 2500 звёзд\n🎰 Или лови шанс в Особом прокруте\n\n⏰ Только сегодня до 23:30!\n\n👉 @VoinyEpohBot",
  dm:"🔥 3 карты дня вышли!\n\n👁 Один и 🦊 Локи — по ОДНОЙ на всю игру\n💀 Банда — Яга, Кощей и Дракула\n\n⭐ 3200 / 2500 / 2500 звёзд\n⏰ Только сегодня до 23:30. Кто первый — того и карта 👇"};
let dclBusy=false;async function dcLiveTick(env){if(!DCLIVE.on||dclBusy||Date.now()<Date.UTC(2026,10,18,15,0)||Date.now()>Date.UTC(2026,10,18,20,30))return;dclBusy=true;try{await blastRun(env,DCLIVE)}finally{dclBusy=false}}
let dcaBusy=false;async function dcAnnTick(env){if(!DCANN.on||dcaBusy||Date.now()<Date.UTC(2026,10,18,12,50)||Date.now()>Date.UTC(2026,10,18,15,0))return;dcaBusy=true;try{await blastRun(env,DCANN)}finally{dcaBusy=false}}
const REACT2={id:"react_1811",on:true,at:Date.UTC(2026,10,18,9,0),code:"ЖАРА30",photo:"assets/post-react30.jpg",photoK:"assets/post-react30k.jpg",btn:"🔥 Поставить огонёк",url:"https://t.me/voinyepoh",
  chan:"🔥 30 ОГОНЬКОВ = ПРОМОКОД НА 30 ПРОКРУТОК!\n\nНаберём 30 реакций под этим постом — и бот сам выложит сюда промокод на 🎴 30 прокруток + 💰 3 000 монет\n\nЖми 🔥 👇 Считаем!",
  dm:"🔥 Воин, в канале раздача!\n\nНаберём 30 огоньков под постом — и там сразу появится промокод на 🎴 30 прокруток + 💰 3 000 монет. Первые 50 активаций!\n\nЖми кнопку и ставь 🔥 👇"};
/* 18.11 ~19:30: 40 реакций → ОГОНЬ40 (40 прокруток, первые 15) */
const REACT3={id:"react_1811b",on:true,at:Date.UTC(2026,10,18,16,25),code:"ОГОНЬ40",goal:40,sp:40,cash:0,mx:15,photo:"assets/post-react40.jpg",photoK:"assets/post-react40k.jpg",anim:"assets/post-react40.mp4",animK:"assets/post-react40k.mp4",btn:"🔥 Поставить огонёк",url:"https://t.me/voinyepoh",
  chan:"🔥 40 РЕАКЦИЙ = ПРОМОКОД НА 40 ПРОКРУТОК!\n\nНаберём 40 реакций под этим постом — и бот сам выложит сюда промокод на 🎴 40 прокруток.\n\n⚠️ Сработает только у первых 15 — следите за постом!\n\nЖми реакцию 👇 Считаем!",
  dm:"🔥 Воин, в канале раздача!\n\nНаберём 40 реакций под постом — и там сразу появится промокод на 🎴 40 прокруток. Только первые 15 активаций!\n\nЖми кнопку и ставь реакцию 👇"};
const TOWER_REACT={id:"tower-react-20261125",on:true,at:Date.UTC(2026,10,25,7,30),until:Date.UTC(2026,10,25,20,59),
  code:"БАШНЯ30",codeUntil:Date.UTC(2026,10,25,20,59),goal:30,sp:30,cash:0,mx:20,
  photo:"event-assets/reactions-2026-11-25.png",photoK:"event-assets/reactions-2026-11-25.png",
  btn:"🔥 Поставить реакцию",url:"https://t.me/voinyepoh",
  chan:"🔥 30 РЕАКЦИЙ = 30 ПРОКРУТОК!\n\nСоберём 30 реакций под этим постом — и бот сам выложит здесь промокод на 🎴 30 прокруток.\n\n⚡ Промокод сработает только у первых 20 человек.\n\nЖми реакцию 👇 Считаем!"};
const KNP1={id:"kn_upd_0800",at:Date.UTC(2026,10,26,5,0),photo:"assets/post-knight.png",btn:"⚔️ Мой рыцарь",link:"?kn=knight",
 chan:"⚔️ БОЛЬШОЕ ОБНОВЛЕНИЕ: РЫЦАРЬ ЭПОХ!\n\nУ каждого теперь свой рыцарь:\n🔨 Кузня — доспехи с номерами и тиражами\n🛒 Рынок и обмен доспехами\n🏛 Витрина-сцена с твоими картами\n🤺 Поединки, честь и побратимы\n🏴 Рейд ордена кланом\n\nКлючи кузни — бесплатно за прокрутки карт 🎴\n\n👉 @VoinyEpohBot",
 dm:"⚔️ В игре появился твой Рыцарь! Кузня доспехов, поединки, витрина и рейды. Ключи — бесплатно за прокрутки 👇"};
const KNP2=Object.assign({},KNP1,{id:"kn_upd_1400",at:Date.UTC(2026,10,26,11,0),dm:""});
const KN_REACT={id:"kn-react-1126",on:true,at:Date.UTC(2026,10,26,7,0),until:Date.UTC(2026,10,26,20,59),code:"РЫЦАРЬ30",codeUntil:Date.UTC(2026,10,26,20,59),goal:30,sp:30,cash:0,mx:0,
 photo:"assets/post-knight.png",photoK:"assets/post-knight.png",btn:"🔥 Поставить реакцию",url:"https://t.me/voinyepoh",
 chan:"🔥 30 РЕАКЦИЙ = 30 ПРОКРУТОК + 🔑 КЛЮЧ КУЗНИ!\n\nСоберём 30 реакций — бот сам выложит промокод.\n\nЖми реакцию 👇"};
/* 28.11: два поста «реакции → промокод» (11:00 и 17:00 Минск) */
const R28A={id:"react-1128a",on:true,at:Date.UTC(2026,10,28,8,0),until:Date.UTC(2026,10,28,13,59),code:"АРЕНА30",codeUntil:Date.UTC(2026,10,28,20,59),goal:30,sp:30,cash:0,mx:0,
 photo:"event-assets/react-2026-11-28a.jpg",photoK:"event-assets/react-2026-11-28a-code.jpg",btn:"🔥 Поставить реакцию",url:"https://t.me/voinyepoh",
 chan:"🔥 30 РЕАКЦИЙ = 30 ПРОКРУТОК!\n\nСоберём 30 реакций под этим постом — бот сам выложит промокод на 30 прокруток 🎴\n\nПромокод будет действовать до 23:59 по Минску. Жми реакцию 👇"};
const R28B={id:"react-1128b",on:true,at:Date.UTC(2026,10,28,14,0),until:Date.UTC(2026,10,28,20,59),code:"СУББОТА40",codeUntil:Date.UTC(2026,10,28,20,59),goal:40,sp:40,cash:0,mx:0,
 photo:"event-assets/react-2026-11-28b.jpg",photoK:"event-assets/react-2026-11-28b-code.jpg",btn:"❄️ Поставить реакцию",url:"https://t.me/voinyepoh",
 chan:"❄️ 40 РЕАКЦИЙ = 40 ПРОКРУТОК!\n\nВечерний заход: соберём 40 реакций — бот сразу ответит промокодом на 40 прокруток 🎴\n\nКод действует до 23:59 по Минску. Прокрутки пригодятся перед Ареной ⚔️\n\nЖми реакцию 👇"};
/* 28.11 18:00 — пост «Карта дня: Аид» (до 23:59 по Минску) */
const DCAID={id:"dc_aid_2811",at:Date.UTC(2026,10,28,15,0),photo:"event-assets/daycard-aid-2026-11-28.jpg",btn:"💀 Забрать Аида",link:"",
 chan:"💀 КАРТА ДНЯ — АИД!\n\nВладыка подземного царства вернулся. В прошлый раз его так никто и не забрал — сегодня второй шанс.\n\n🃏 Мифическая «Ошибка печати» с номером из шестёрок: 666 667\n⚔️ Атака 560 · 🛡 570 · 🔥 580\n\n⭐ Купить за 4111 звёзд — 1 экземпляр\n🎰 Или лови шанс в Особом прокруте\n\n⏰ Только сегодня с 18:00 до 23:59 по Минску!\n\n👉 @VoinyEpohBot",
 dm:"💀 Карта дня — Аид!\n\nМифическая «Ошибка печати» с номером 666 667. Купить за 4111 ⭐ или поймать в Особом прокруте.\n\n⏰ Только сегодня до 23:59 по Минску 👇"};
const ARP1={id:"arn_1126_16",at:Date.UTC(2026,10,26,13,0),photo:"assets/post-knight.png",btn:"🏟 Записаться на Арену",link:"",
 chan:"🏟 СЕГОДНЯ В 20:30 — АРЕНА!\n\nЗапись уже открыта — жми «Участвую» заранее, мест 30!\n\n👉 @VoinyEpohBot",dm:"🏟 Сегодня в 20:30 Арена! Запишись заранее — мест 30 👇"};
const ARP2=Object.assign({},ARP1,{id:"arn_1126_20",at:Date.UTC(2026,10,26,17,0),chan:"⏰ Через 30 минут АРЕНА!\n\nЕщё не записался? Жми «Участвую» прямо сейчас 👇\n\n👉 @VoinyEpohBot",dm:"⏰ Через 30 минут Арена! Успей записаться 👇"});
/* 29.11: викторины — ответ на вопрос и есть промокод (первые N), пост «Аид вернулся» в 18:00 */
const QZ_TXT=(n,q,h,mx)=>"🧠 ВИКТОРИНА №"+n+"\n\n"+q+"\n💡 Подсказка: "+h+"\n\n🔑 Ответ — это и есть промокод! Вводи его в игре: ☰ Ещё → 🎟 Промокод.\n🎴 20 прокруток + 💰 5 000 монет — первым "+mx+", кто ответит верно.\n\nКод работает до 23:59 по Минску. Время пошло ⏳ 👉 @VoinyEpohBot";
const QZ29=[
 {id:"qz29_1",on:true,at:Date.UTC(2026,10,29,8,30),code:"ФЕРМОПИЛЫ",mx:50,photo:"event-assets/quiz-2026-11-29-1.jpg",btn:"🎟 Ввести ответ",url:"https://t.me/VoinyEpohBot?startapp=promo",
  chan:QZ_TXT(1,"Как называется ущелье, где 300 спартанцев держали огромную армию Ксеркса?","одно слово, 480 год до н.э.",50),
  dm:"🧠 Викторина в канале!\n\nКак называется ущелье, где 300 спартанцев держали армию Ксеркса?\n\nОтвет — это промокод на 🎴 20 прокруток + 💰 5 000. Только первые 50! Вводи в игре 👇"},
 {id:"qz29_2",on:true,at:Date.UTC(2026,10,29,10,30),code:"ВАЛЬХАЛЛА",mx:50,photo:"event-assets/quiz-2026-11-29-2.jpg",btn:"🎟 Ввести ответ",url:"https://t.me/VoinyEpohBot?startapp=promo",
  chan:QZ_TXT(2,"Куда, по легендам, попадают павшие в бою викинги?","чертог Одина, одно слово",50),
  dm:"🧠 Викторина №2!\n\nКуда, по легендам, попадают павшие в бою викинги?\n\nОтвет — промокод на 🎴 20 прокруток + 💰 5 000 для первых 50 👇"},
 {id:"qz29_3",on:true,at:Date.UTC(2026,10,29,14,0),code:"ДВУЗУБЕЦ",mx:50,photo:"event-assets/quiz-2026-11-29-3.jpg",btn:"🎟 Ввести ответ",url:"https://t.me/VoinyEpohBot?startapp=promo",
  chan:QZ_TXT(3,"Как называется оружие Аида — копьё с двумя зубцами?","в 18:00 Аид вернётся картой дня 💀",50)},
 {id:"qz29_4",on:true,at:Date.UTC(2026,10,29,18,15),code:"КОЛИЗЕЙ",mx:30,photo:"event-assets/quiz-2026-11-29-4.jpg",btn:"🎟 Ввести ответ",url:"https://t.me/VoinyEpohBot?startapp=promo",
  chan:QZ_TXT(4,"Где в Древнем Риме сражались гладиаторы? Самая знаменитая арена мира.","одно слово, стоит в Риме до сих пор",30)}];
const QZ_UNTIL=Date.UTC(2026,10,29,20,59);
const DCAID2={id:"dc_aid_2911",at:Date.UTC(2026,10,29,15,0),photo:"event-assets/daycard-aid-2026-11-29.jpg",btn:"💀 Забрать Аида",link:"",
 chan:"💀 АИД ВЕРНУЛСЯ — КАРТА ДНЯ!\n\nВладыка подземного царства снова в игре. Его до сих пор никто не забрал — может, сегодня повезёт именно тебе?\n\n🃏 Мифическая «Ошибка печати» с номером из шестёрок\n⚔️ Атака 560 · 🛡 570 · 🔥 580\n\n⭐ Купить за 4111 звёзд — 1 экземпляр\n🎰 Или лови шанс в Особом прокруте — их дают за задания карты дня\n\n⏰ Только сегодня с 18:00 до 23:59 по Минску!\n\n👉 @VoinyEpohBot",
 dm:"💀 Аид вернулся — карта дня!\n\nМифическая «Ошибка печати» с номером из шестёрок. Купить за 4111 ⭐ или поймать в Особом прокруте.\n\n⏰ Сегодня с 18:00 до 23:59 по Минску 👇"};
async function qz29Tick(env){const now=Date.now();
  for(const Q of QZ29){if(!Q.on||now<Q.at||now>Q.at+3*36e5)continue;
    await env.DB.prepare("INSERT INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin,st) VALUES(?,20,5000,?,?,?,0,0,0,0,0) ON CONFLICT(code) DO NOTHING").bind(promoKey(Q.code),Q.mx,QZ_UNTIL,now).run();
    await blastRun(env,Q)}
  if(now>=DCAID2.at&&now<DCAID2.at+3*36e5)await blastRun(env,DCAID2)}
/* 29.11 22:05 Минск — большой пост о зимнем обновлении (канал + личка в боте) */
const WBGO={id:"wb_start_2911",at:WB_START,photo:"event-assets/winter-launch-now.jpg",photoOnly:true,btn:"❄️ В бой",url:"https://t.me/VoinyEpohBot?startapp=wb",
 chan:"❄️ ЗИМНЯЯ БИТВА ЭПОХ НАЧАЛАСЬ!\n\nСнежинки уже капают за каждую прокрутку, бой, Башню, рыцаря и дракона. Впереди 31 ступень с наградами. На последней — мифическая Снегурочка!\n\n🎅 С этой минуты в каждой прокрутке может выпасть Дед Мороз — «Ошибка печати» 1 из 1.\n\n🟡 30 новых золотых героев уже в Малом и Королевском сундуках. ⚔️ В кланах — новый «Раскол эпох». 🎁 Зимние наборы ждут в Сокровищнице.\n\nПравила — кнопка «📖 Правила» в игре 👉 @VoinyEpohBot"};
async function upd29Tick(env){const now=Date.now();if(now>=WBGO.at&&tkLive(now,WBE))await blastRun(env,WBGO)}
const R30_REACTIONS=[
 {id:"react-1203-crown",on:true,at:Date.UTC(2026,11,3,11,0),until:Date.UTC(2026,11,3,18,0),code:"КОРОНА40",
  codeUntil:Date.UTC(2026,11,3,21),goal:30,mx:30,sp:40,cash:0,photo:"assets/b3/banner.jpg",
  btn:"⚔️ Открыть игру",chan:"🔥 30 РЕАКЦИЙ — И ДАРИМ 40 ПРОКРУТОК!\n\nЖми реакцию под этим постом. Как только их станет 30, бот сам ответит сюда промокодом.\n\n🎁 Первые 30 игроков, которые введут код, получат по 40 прокруток — как раз хватит, чтобы усилить отряд для «Битвы Трёх» и побороться за Корону 👑\n\nКод вводится в игре: «Ещё → Промокод», до полуночи по Минску.\n\n👉 @VoinyEpohBot"},
 {id:"react-1130-snow",on:true,at:Date.UTC(2026,10,30,13,30),until:Date.UTC(2026,10,30,17),code:"СНЕГ30",
  codeUntil:Date.UTC(2026,10,30,21),goal:15,mx:20,sp:30,cash:0,photo:"event-assets/winter-launch-now.jpg",
  btn:"❄️ Открыть игру",chan:"❄️ СОБЕРЁМ 15 РЕАКЦИЙ?\n\nКак только под этим постом наберётся 15 реакций, бот выложит промокод на 30 прокруток. Успеют первые 20 игроков, которые введут код.\n\nЖми реакцию и следи за ответом под постом!"},
 {id:"react-1130-rift",on:true,at:Date.UTC(2026,10,30,18,15),until:Date.UTC(2026,10,30,21),code:"ПОХОД30",
  codeUntil:Date.UTC(2026,10,30,21),goal:25,mx:20,sp:30,cash:0,st:50,photo:"event-assets/reactions-2026-11-30-evening.jpg",
  btn:"⚔️ Открыть игру",chan:"🔥 25 РЕАКЦИЙ — И ВЫКЛАДЫВАЕМ ПРОМОКОД!\n\nЖми реакцию под этим постом. Как только их станет 25, бот ответит сюда с кодом.\n\nПервые 20 игроков, которые введут его, получат по 30 прокруток и 50 ⭐ на игровой баланс.\n\nКод вводится в «Ещё → Промокод» до полуночи по Минску. 👉 @VoinyEpohBot",
  dm:"🔥 Сегодня в канале «Воинов Эпох» можно забрать 30 прокруток и 50 ⭐ на игровой баланс!\n\nПоставь реакцию под вечерним постом в @voinyepoh. На 25 реакциях бот откроет код для первых 20 игроков.\n\nВводи в игре: «Ещё → Промокод»."}
];
const RETURN30={start:Date.UTC(2026,10,30,9,30),sendUntil:Date.UTC(2026,10,30,21),until:Date.UTC(2026,11,1,9,30),code:"СНОВАВСТРОЮ100",
  snapshot:"return-1130:ready",prefix:"return-1130:target:",delivery:"return-1130:dm:"};
let return30Busy=false,return30Next=0;
async function return30Tick(env){
 const R=RETURN30,now=Date.now();
 if(!env.BOT_TOKEN||env.DEV==="1"||return30Busy||now<R.start||now>=R.sendUntil||now<return30Next)return;
 return30Busy=true;
 try{
  if(!await kvGet(env,R.snapshot))await env.DB.batch([
   env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) SELECT ?||id,? FROM users WHERE pm=1 AND banned=0 AND seen>0 AND seen<? AND NOT EXISTS(SELECT 1 FROM kv WHERE k=?)")
    .bind(R.prefix,JSON.stringify(now),now-2*864e5,R.snapshot),
   env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(R.snapshot,JSON.stringify(now))
  ]);
  const key=birthdayKey("recruit:"+R.delivery);
  const rows=(await env.DB.prepare("SELECT u.id FROM kv k JOIN users u ON u.id=CAST(substr(k.k,?) AS INTEGER) LEFT JOIN kv d ON d.k=?||u.id "+
    "WHERE k.k>=? AND k.k<? AND u.pm=1 AND u.banned=0 AND COALESCE(json_extract(d.v,'$.mid'),0)=0 AND COALESCE(json_extract(d.v,'$.terminal'),0)=0 "+
    "AND COALESCE(json_extract(d.v,'$.nextTry'),0)<=? AND COALESCE(json_extract(d.v,'$.lockedUntil'),0)<=? ORDER BY u.id LIMIT 15")
    .bind(R.prefix.length+1,key,R.prefix,"return-1130:target;",now,now).all()).results;
  if(!rows.length){return30Next=now+60000;return}
  for(const row of rows)await recruitSend(env,R.delivery+row.id,row.id,
    "⚔️ Давно не виделись! В «Воинах Эпох» уже идёт Зимняя битва. Зайди в игру и введи промокод "+R.code+
    " в «Ещё → Промокод». Получишь 100 ⭐ на игровой баланс. Код действует до 1 декабря, 12:30 по Минску, один раз на аккаунт.");
 }finally{return30Busy=false}
}
/* 🔁 01.12: возвращаем тех, кто не заходил 2+ дня — промокод ЯВЕРНУЛСЯ: 50 прокруток + 100 ⭐ (только тем, кому пришло личное сообщение) */
const RETURN2={start:Date.UTC(2026,11,1,7,0),sendUntil:Date.UTC(2026,11,1,18,0),until:Date.UTC(2026,11,2,21,0),code:"ЯВЕРНУЛСЯ",sp:50,st:100,
  snapshot:"return-1201:ready",prefix:"return-1201:target:",delivery:"return-1201:dm:"};
let return2Busy=false,return2Next=0;
async function return2Tick(env){
 const R=RETURN2,now=Date.now();
 if(!env.BOT_TOKEN||env.DEV==="1"||return2Busy||now<R.start||now>=R.sendUntil||now<return2Next)return;
 return2Busy=true;
 try{
  if(!await kvGet(env,R.snapshot))await env.DB.batch([
   env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) SELECT ?||id,? FROM users WHERE pm=1 AND banned=0 AND seen>0 AND seen<? AND NOT EXISTS(SELECT 1 FROM kv WHERE k=?)")
    .bind(R.prefix,JSON.stringify(now),now-2*864e5,R.snapshot),
   env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(R.snapshot,JSON.stringify(now))
  ]);
  const key=birthdayKey("recruit:"+R.delivery);
  const rows=(await env.DB.prepare("SELECT u.id FROM kv k JOIN users u ON u.id=CAST(substr(k.k,?) AS INTEGER) LEFT JOIN kv d ON d.k=?||u.id "+
    "WHERE k.k>=? AND k.k<? AND u.pm=1 AND u.banned=0 AND COALESCE(json_extract(d.v,'$.mid'),0)=0 AND COALESCE(json_extract(d.v,'$.terminal'),0)=0 "+
    "AND COALESCE(json_extract(d.v,'$.nextTry'),0)<=? AND COALESCE(json_extract(d.v,'$.lockedUntil'),0)<=? ORDER BY u.id LIMIT 15")
    .bind(R.prefix.length+1,key,R.prefix,"return-1201:target;",now,now).all()).results;
  if(!rows.length){return2Next=now+60000;return}
  for(const row of rows)await recruitSend(env,R.delivery+row.id,row.id,
    "⚔️ Воин, тебя не было пару дней — а армия ждёт!\n\nЗаходи в «Воины Эпох» и введи промокод ЯВЕРНУЛСЯ в «Ещё → Промокод»:\n\n🎴 50 прокруток карточек\n⭐ 100 звёзд на игровой баланс\n\nКод твой личный — работает только для тех, кому пришло это сообщение. Действует до 2 декабря, 24:00 по Минску.",
    "https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/event-assets/d1201-return.jpg");
 }finally{return2Busy=false}
}
async function return2Claim(env,me,now){
 const R=RETURN2;
 if(now<R.start)fail("Промокод заработает 1 декабря в 10:00 по Минску");
 if(now>=R.until)fail("Срок промокода закончился");
 const delivery=birthdayKey("recruit:"+R.delivery+me.id);
 const [claim]=await env.DB.batch([
   env.DB.prepare("INSERT OR IGNORE INTO promo_uses(code,uid,t) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM kv WHERE k=?) "+
     "AND EXISTS(SELECT 1 FROM kv WHERE k=? AND json_extract(v,'$.mid')>0)")
     .bind(R.code,me.id,now,R.prefix+me.id,delivery),
   env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=? AND changes()=1").bind(R.st,me.id)
 ]);
 if(!claim.meta.changes){
  if(await env.DB.prepare("SELECT 1 FROM promo_uses WHERE code=? AND uid=?").bind(R.code,me.id).first())fail("Ты уже активировал этот промокод");
  fail("Этот промокод — для тех, кто не заходил 2+ дня и получил личное сообщение от бота");
 }
 await doAction(env,me,"tour_prize",{sp:R.sp,cash:0},{tour:1});
 return {code:R.code,st:R.st,sp:R.sp,cash:0};
}
/* 🎟 02.12 реклама «Ошибка печати»: промокод ОШИБКА — 15 прокруток + 50 ⭐ на игровой баланс, первые 300, до 05.12 23:59 Минск */
const ADERR={code:"ОШИБКА",start:Date.UTC(2026,11,2,0,0),until:Date.UTC(2026,11,5,20,59),sp:15,st:50,mx:300};
async function adErrClaim(env,me,now){const R=ADERR;
 if(now<R.start)fail("Такого промокода нет. Проверь, как он написан");
 if(now>=R.until)fail("Срок промокода закончился");
 const [claim]=await env.DB.batch([
   env.DB.prepare("INSERT OR IGNORE INTO promo_uses(code,uid,t) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM promo_uses WHERE code=?)<?").bind(R.code,me.id,now,R.code,R.mx),
   env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=? AND changes()=1").bind(R.st,me.id)]);
 if(!claim.meta.changes){
  if(await env.DB.prepare("SELECT 1 FROM promo_uses WHERE code=? AND uid=?").bind(R.code,me.id).first())fail("Ты уже активировал этот промокод");
  fail("Промокод закончился — все 300 уже забрали");
 }
 await doAction(env,me,"tour_prize",{sp:R.sp,cash:0},{tour:1});
 return {code:R.code,st:R.st,sp:R.sp,cash:0};
}
/* 🎉 01.12 — развлекательный день в канале и чате (время по Минску) */
const D1201=[
 {id:"d1201-09",h:9,to:["ch","chat"],photo:"d1201-winter.jpg",text:"❄️ ПЕРВЫЙ ДЕНЬ ЗИМЫ, ВОИНЫ!\n\nВопрос на утро: кто из воинов переживёт зиму легче всех?\n\n🔥 — Викинг: он с ней родился\n❤️ — Спартанец: без плаща, на характере\n👍 — Самурай: дисциплина сильнее мороза\n\nГолосуй реакцией 👇 Вечером посмотрим, кто победил"},
 {id:"d1201-11",h:11,to:["ch","chat"],photo:"d1201-riddle1.jpg",text:"🧩 УГАДАЙ ГЕРОЯ ПО ЭМОДЗИ\n\n🔨⚡🐐🐐\n\n🎟 Отгадка — это промокод! Введи имя героя в игре: «Ещё → Промокод».\nПервые 50 угадавших получат 10 прокруток 🎴\n\nКод работает до 15:00 по Минску — потом покажем ответ"},
 {id:"d1201-13",h:13,to:["ch","chat"],photo:"d1201-meme.jpg",text:"😅 Когда 3 дня не заходил в игру, а потом всё-таки открыл…\n\nКто не заходил 2+ дня — загляните в личку @VoinyEpohBot: бот оставил вам подарок 🎁\n\nОстальные — не расслабляемся: колода сама себя не соберёт ⚔️"},
 {id:"d1201-15",h:15,to:["ch","chat"],photo:"d1201-riddle2.jpg",text:"✅ ОТВЕТ: ТОР! Молот Мьёльнир, молнии и два козла, которые тащили его колесницу 🐐🐐 Код ТОР больше не действует.\n\nНовая загадка — сложнее:\n\n🐺🍼👶👶🏛\n\n🎟 Отгадка — снова промокод: впиши имена обоих героев в «Ещё → Промокод».\nПервые 50 угадавших получат 10 прокруток 🎴\n\nКод работает до 19:00 по Минску"},
 {id:"d1201-17",h:17,to:["ch","chat"],photo:"d1201-battle.jpg",text:"⚔️ БИТВА ВЕЧЕРА\n\nАхиллес против Миямото Мусаси. Один на один, без армий.\n\n🔥 — Ахиллес: почти неуязвимый герой Трои\n❤️ — Мусаси: 60 дуэлей и ни одного поражения\n\nКто победит? Голосуй реакцией и спорь в чате 👇"},
 {id:"d1201-19",h:19,to:["ch","chat"],photo:"d1201-answer2.jpg",text:"✅ ОТВЕТ: РОМУЛ И РЕМ! Братьев-близнецов вскормила волчица, а Ромул потом основал Рим 🏛 Код больше не действует — спасибо всем, кто угадал!\n\nОба брата есть в игре — собери пару в альбом 🎴\n\n🎨 И напоминаем: конкурс аватарок идёт до завтра, 22:00. На кону 700, 300 и 200 ⭐"},
 {id:"d1201-21",h:21,to:["chat"],photo:"d1201-night.jpg",text:"🌙 ВОПРОС НА НОЧЬ\n\nМожно попасть в одну эпоху на 1 день. Куда?\n\n🏛 Древний Рим\n🛶 Викинги\n🏯 Япония самураев\n🐎 Степь Чингисхана\n\nПиши в чат 👇 Спокойной ночи, воины ⚔️"}
].map(P=>({...P,at:Date.UTC(2026,11,1,P.h-3,0)}));
const D1201_CODES=[{code:"ТОР",from:Date.UTC(2026,11,1,8,0),until:Date.UTC(2026,11,1,12,0),sp:10,mx:50},{code:"РОМУЛИРЕМ",from:Date.UTC(2026,11,1,12,0),until:Date.UTC(2026,11,1,16,0),sp:10,mx:50}];
async function d1201Code(env,code,now){const R=D1201_CODES.find(x=>x.code===code);if(!R)return;
 if(now<R.from)fail("Такого промокода нет. Проверь, как он написан");
 await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off) VALUES(?,?,0,?,?,?,0)").bind(R.code,R.sp,R.mx,R.until,now).run()}
/* 📒 разово: пересчитать «разных воинов» для топа — теперь считаются все карты альбома (драконы и Забытые Эпохи тоже) */
let albumFixDone=false;
async function albumFixTick(env){if(albumFixDone)return;albumFixDone=true;
 const r=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES('album-fix:20261201','1')").run();if(!r.meta.changes)return;
 await env.DB.prepare("UPDATE users SET album=(SELECT COUNT(DISTINCT h) FROM cards WHERE owner=users.id AND h IN ("+ALBUM.join(",")+")) WHERE EXISTS(SELECT 1 FROM cards WHERE owner=users.id)").run()}
/* 🎉 02.12 — «Чья тень?» (09:00) и «Битва эпох» (13:00 опрос в чате, 19:00 ответ + личный промокод угадавшим). Время по Минску */
const D1202_IMG="https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/event-assets/";
const D1202={
 shadow:{at:Date.UTC(2026,11,2,6,0),photo:"d1202-shadow.jpg",text:"🌑 ЧЬЯ ЭТО ТЕНЬ?\n\nЭтот воин есть в игре. Узнаёшь его по силуэту?\n\n1️⃣ Анубис\n2️⃣ Минотавр\n3️⃣ Цербер\n4️⃣ Берсерк\n\n🎟 Ответ — это промокод! Введи имя воина в игре: «Ещё → Промокод».\nПервые 50 угадавших получат 10 прокруток 🎴\n\n👉 @VoinyEpohBot"},
 battle:{at:Date.UTC(2026,11,2,10,0),photo:"d1202-battle.jpg",
  chan:"⚔️ БИТВА ЭПОХ\n\nСпартанец против Самурая. Один на один, без армий.\n\nКто победит? Голосуй в опросе в нашем чате 👇\n\n⏰ В 19:00 по Минску покажем правильный ответ — по силе карт в игре.\n🎟 Кто угадает, тому бот пришлёт личный промокод на 15 прокруток!",
  chat:"⚔️ БИТВА ЭПОХ\n\nСпартанец против Самурая. Один на один, без армий.\n\nГолосуй в опросе ниже 👇\n\n⏰ В 19:00 по Минску — правильный ответ (по силе карт в игре).\n🎟 Кто угадает, тому бот пришлёт личный промокод на 15 прокруток! Чтобы он пришёл, у тебя должен быть запущен @VoinyEpohBot."},
 result:{at:Date.UTC(2026,11,2,16,0),photo:"d1202-result.jpg",
  text:"✅ ОТВЕТ: ПОБЕДИЛ СПАРТАНЕЦ!\n\nПо характеристикам карт в игре: 🛡 Спартанец — 23, ⚔️ Самурай — 22. Победа в одно очко! Щит и строй оказались чуть сильнее катаны.\n\n🎟 Все, кто выбрал Спартанца в опросе, уже получили личный промокод от бота. Проверь личку @VoinyEpohBot!"}
};
const D1202_POLL={question:"⚔️ Кто победит: Спартанец или Самурай?",options:[{text:"🛡 Спартанец"},{text:"⚔️ Самурай"}],right:0};
const D1202_CODES=[{code:"АНУБИС",from:Date.UTC(2026,11,2,6,0),until:Date.UTC(2026,11,2,21,0),sp:10,mx:50},{code:"СПАРТА",from:Date.UTC(2026,11,2,16,0),until:Date.UTC(2026,11,3,21,0),sp:15,mx:0,win:1}];
async function d1202Code(env,me,code,now){const R=D1202_CODES.find(x=>x.code===code);if(!R)return;
 if(now<R.from)fail("Такого промокода нет. Проверь, как он написан");
 if(R.win){const v=await kvGet(env,"be1202v:"+me.id);if(!v||v.o!==D1202_POLL.right)fail("Этот промокод — только для тех, кто угадал в опросе «Битва эпох» в чате")}
 await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off) VALUES(?,?,0,?,?,?,0)").bind(R.code,R.sp,R.mx,R.until,now).run()}
async function d1202PollAnswer(env,pa){const P=await kvGet(env,"be1202:poll");if(!P||pa.poll_id!==P.pid||!pa.user)return;
 if(Date.now()>=D1202.result.at)return;const uid=pa.user.id;
 if(!pa.option_ids||!pa.option_ids.length){await env.DB.prepare("DELETE FROM kv WHERE k=?").bind("be1202v:"+uid).run();return}
 await kvSet(env,"be1202v:"+uid,{o:pa.option_ids[0],t:Date.now()})}
let d1202Busy=0;
async function d1202Tick(env){
 if(!env.BOT_TOKEN||env.DEV==="1"||d1202Busy)return;const now=Date.now();d1202Busy=1;
 try{
  const ch=env.CHANNEL||CHANNEL,chat=env.CHAT||CHAT,S=D1202.shadow,B=D1202.battle,R=D1202.result;
  if(now>=S.at&&now<S.at+3*36e5){await recruitSend(env,"d1202-09:ch",ch,S.text,D1202_IMG+S.photo);await recruitSend(env,"d1202-09:chat",chat,S.text,D1202_IMG+S.photo)}
  if(now>=B.at&&now<B.at+3*36e5){
   /* в чат — картинка и неанонимный опрос от бота (так видно, кто за кого) */
   if(await recruitSend(env,"d1202-13:chat",chat,B.chat,D1202_IMG+B.photo)){
    let P=await kvGet(env,"be1202:poll");
    if(!P||(!P.pid&&(P.n||0)<5&&now-(P.t||0)>60e3)){
     const lock=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES('be1202:lock',?)").bind(String(now)).run();
     if(lock.meta.changes||(P&&!P.pid)){
      P={n:((P&&P.n)||0)+1,t:now};await kvSet(env,"be1202:poll",P);
      const r=await tgApi(env,"sendPoll",{chat_id:chat,question:D1202_POLL.question,options:D1202_POLL.options,is_anonymous:false});
      if(r&&r.ok&&r.result&&r.result.poll){P.pid=r.result.poll.id;P.mid=r.result.message_id;P.chat=r.result.chat.id;P.user=r.result.chat.username||"";await kvSet(env,"be1202:poll",P)}}}
   }
   /* в канал — картинка со ссылкой на опрос в чате */
   const P=await kvGet(env,"be1202:poll");
   if(P&&P.mid)await d1202ChanBattle(env,ch,"https://t.me/"+String(CHAT).replace("@","")+"/"+P.mid);
  }
  /* ❄️ 12:35 — выход Новогодней серии №1 */
  {const at=Date.UTC(2026,11,2,9,35);if(now>=at&&now<at+3*36e5){const t="❄️ НОВОГОДНЯЯ СЕРИЯ №1 — УЖЕ В ИГРЕ!\n\n22 новых воина зимних легенд разных эпох:\n\n🎴 13 воинов прямо в прокрутках — от редких до мифических: Карачун, Борей, Юки-онна, Метелица, Крампус, Ярл Йоля, Ледовый богатырь и другие\n\n🧩 9 новых СОСТАВНЫХ — собираются из двух половинок: Повелитель Зимы, Слейпнир Йоля, Скади, Ульр, Марена, Шаман Северного Сияния, Вождь мамонтов, Всадник Дикой охоты, Волчий князь Зимы\nПоловинки выпадают в прокрутках и в Королевском сундуке.\n\n✨ У каждого — своя «Ошибка печати» 1 из 1. Кто соберёт первым?\n\n🎄 В магазине — Новогодний сундук: воин серии и половинка составного на выбор, без случайностей.\n\n👉 @VoinyEpohBot";
   await recruitSend(env,"ny26-release:ch",ch,t,D1202_IMG+"ny-series-2026-12-02.jpg");await recruitSend(env,"ny26-release:chat",chat,t,D1202_IMG+"ny-series-2026-12-02.jpg")}}
  if(now>=R.at&&now<R.at+3*36e5){
   const P=await kvGet(env,"be1202:poll");
   if(P&&P.mid&&!(await kvGet(env,"be1202:stop"))){await kvSet(env,"be1202:stop",{t:now});try{await tgApi(env,"stopPoll",{chat_id:P.chat||chat,message_id:P.mid})}catch(e){}}
   await recruitSend(env,"d1202-19:ch",ch,R.text,D1202_IMG+R.photo);await recruitSend(env,"d1202-19:chat",chat,R.text,D1202_IMG+R.photo);
   /* личные промокоды угадавшим — по 25 за тик */
   const W=(await env.DB.prepare("SELECT k FROM kv WHERE k>='be1202v:' AND k<'be1202v;' AND json_extract(v,'$.o')=? AND k NOT IN (SELECT substr(k,10) FROM kv WHERE k>='be1202dm:' AND k<'be1202dm;') LIMIT 25").bind(D1202_POLL.right).all()).results;
   for(const w of W){const uid=Number(w.k.slice(8));await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind("be1202dm:"+w.k,String(now)).run();
    try{await notify(env,uid,"🎉 Ты угадал в «Битве эпох» — победил Спартанец!\n\n🎟 Твой личный промокод: СПАРТА\n15 прокруток 🎴\n\nВведи его в игре: «Ещё → Промокод». Действует до 04.12 00:00 по Минску.")}catch(e){}}
  }
 }finally{d1202Busy=0}
}
async function d1202ChanBattle(env,ch,link){
 const key="d1202-13:ch";if(await kvGet(env,key))return;
 const lock=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(key+":lock",String(Date.now())).run();if(!lock.meta.changes)return;
 const r=await tgApi(env,"sendPhoto",{chat_id:ch,photo:D1202_IMG+D1202.battle.photo,caption:D1202.battle.chan,reply_markup:{inline_keyboard:[[{text:"🗳 Голосовать в чате",url:link}],[{text:"⚔️ Открыть игру",url:"https://t.me/VoinyEpohBot"}]]}});
 if(r&&r.ok)await kvSet(env,key,{mid:r.result.message_id});else await env.DB.prepare("DELETE FROM kv WHERE k=?").bind(key+":lock").run()}
/* 🤝 02.12 «ДЕНЬ СОЮЗНИКОВ» (08:00–23:59 по Минску)
   Сбор войска: новые игроки по приглашениям (аккаунт создан в окне, ≥10 открытий). Ступени 15/25/50/100 → звёзды топ-3 пригласивших.
   Казна эпох: все покупки за ⭐ за день. 5 000 / 15 000 / 30 000 → подарок КАЖДОМУ игроку (забрать до 03.12 24:00). */
const ALLY={id:"ally1202",start:Date.UTC(2026,11,2,5,0),end:Date.UTC(2026,11,2,20,59),claimUntil:Date.UTC(2026,11,3,21,0),op:10,
 steps:[{n:15,pr:[500,200,100]},{n:25,pr:[700,300,200]},{n:50,pr:[1100,500,300]},{n:100,pr:[1500,700,500]}],
 kz:[{n:5000,sp:40,st:20,cs:0,cb:0},{n:15000,sp:60,st:40,cs:2,cb:15},{n:30000,sp:70,st:50,cs:4,cb:30}]};
async function allyTotals(env){return cached("ally",env.TEST==="1"?0:5e3,async()=>{
 const T=(await env.DB.prepare("SELECT u.ref AS uid,COALESCE(i.nick,i.name) AS name,COUNT(*) AS n,MIN(u.created) AS t FROM users u JOIN users i ON i.id=u.ref WHERE u.ref IS NOT NULL AND u.ref<>u.id AND u.created>=? AND u.created<? AND COALESCE(json_extract(u.state,'$.nOp'),0)>=? GROUP BY u.ref ORDER BY n DESC,t ASC LIMIT 10").bind(ALLY.start,ALLY.end,ALLY.op).all()).results;
 const tot=((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE ref IS NOT NULL AND ref<>id AND created>=? AND created<? AND COALESCE(json_extract(state,'$.nOp'),0)>=?").bind(ALLY.start,ALLY.end,ALLY.op).first())||{}).n||0;
 const sum=((await env.DB.prepare("SELECT COALESCE(SUM(stars),0) AS s FROM payments WHERE status IN ('paid','done') AND COALESCE(charge,'')<>'bal' AND paid>=? AND paid<?").bind(ALLY.start,ALLY.end).first())||{}).s||0;
 return {tot,sum,top:T}})}
const allyStep=tot=>{let S=null;for(const x of ALLY.steps)if(tot>=x.n)S=x;return S};
async function allyApi(env,me,a,p){const now=Date.now();
 if(now<ALLY.start-6*36e5||now>=ALLY.claimUntil)fail("День союзников сейчас не идёт");
 if(a==="ally_claim"){const k=p.k|0,K=ALLY.kz[k];if(!K)fail("Нет такого подарка");if(now<ALLY.start)fail("Ещё не началось");
  const T=await allyTotals(env);if(T.sum<K.n)fail("Казна ещё не набрала "+K.n.toLocaleString("ru")+" ⭐");
  const u=await env.DB.prepare("SELECT created,COALESCE(json_extract(state,'$.nOp'),0) AS op FROM users WHERE id=?").bind(me.id).first();
  if(!u||u.created>=ALLY.end)fail("Подарок казны — для тех, кто играл в День союзников");
  if(u.op<ALLY.op)fail("Сначала открой "+ALLY.op+" карт — и подарок твой");
  const g=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(ALLY.id+":c"+k+":"+me.id,String(now)).run();if(!g.meta.changes)fail("Этот подарок ты уже забрал");
  await doAction(env,me,"tour_prize",{sp:K.sp,cash:0},{tour:1});
  await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(K.st,me.id).run();
  if(K.cs){const c=(await kvGet(env,"rfcap:"+me.id))||{n:0,b:0};c.n+=K.cs;c.b+=K.cb;await kvSet(env,"rfcap:"+me.id,c)}
  const r=await allyApi(env,me,"ally_get",{});r.got={sp:K.sp,st:K.st,cs:K.cs};return r}
 const T=await allyTotals(env);
 const my=(await env.DB.prepare("SELECT SUM(CASE WHEN COALESCE(json_extract(state,'$.nOp'),0)>=? THEN 1 ELSE 0 END) AS ok,COUNT(*) AS all_ FROM users WHERE ref=? AND id<>ref AND created>=? AND created<?").bind(ALLY.op,me.id,ALLY.start,ALLY.end).first())||{};
 const got=[];for(let k=0;k<ALLY.kz.length;k++)got.push(await kvGet(env,ALLY.id+":c"+k+":"+me.id)?1:0);
 return {start:ALLY.start,end:ALLY.end,claimUntil:ALLY.claimUntil,op:ALLY.op,steps:ALLY.steps,kz:ALLY.kz.map(x=>({n:x.n,sp:x.sp,st:x.st,cs:x.cs})),
  tot:T.tot,sum:T.sum,top:T.top.slice(0,5).map(x=>({name:x.name,n:x.n,me:x.uid===me.id?1:0})),my:{ok:my.ok||0,pend:(my.all_||0)-(my.ok||0)},got,uid:me.id}}
/* итоги: звёзды топ-3 пригласивших по достигнутой ступени (через 10 минут после конца — новички успевают докрутить) */
let allyBusy=0;
async function allyTick(env){const now=Date.now();if(allyBusy||now<ALLY.end+10*60e3||now>=ALLY.end+3*864e5)return;allyBusy=1;
 try{if(await kvGet(env,ALLY.id+":paid"))return;
  const lock=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(ALLY.id+":paylock",String(now)).run();if(!lock.meta.changes)return;
  delete topCache.ally;const T=await allyTotals(env),S=allyStep(T.tot),W=[];
  if(S)for(let i=0;i<3&&i<T.top.length;i++){const w=T.top[i],st=S.pr[i];
   await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(st,w.uid).run();W.push({uid:w.uid,name:w.name,n:w.n,st});
   try{await notify(env,w.uid,["🥇","🥈","🥉"][i]+" Ты на "+(i+1)+" месте в «Сборе войска»!\n\nТы привёл "+w.n+" новых воинов.\n⭐ "+st+" звёзд уже на твоём игровом балансе. Спасибо, союзник!")}catch(e){}}
  await kvSet(env,ALLY.id+":paid",{t:now,tot:T.tot,sum:T.sum,step:S?S.n:0,W});
  if(env.BOT_TOKEN&&env.DEV!=="1"){const kz=ALLY.kz.filter(x=>T.sum>=x.n).length;
   const txt="🤝 ИТОГИ ДНЯ СОЮЗНИКОВ\n\n👥 Сбор войска: пришло "+T.tot+" новых воинов"+(S?" — ступень "+S.n+" взята!":"")+"\n"+(W.length?W.map((w,i)=>["🥇","🥈","🥉"][i]+" "+w.name+" — "+w.n+" друзей · "+w.st+" ⭐").join("\n"):"До первой ступени не хватило совсем чуть-чуть.")+
    "\n\n💰 Казна эпох: "+T.sum.toLocaleString("ru")+" ⭐ — "+(kz?"открыто подарков: "+kz+" из 3. Забирай свои в игре до 03.12 23:59!":"подарки не открылись.")+"\n\nСпасибо всем союзникам ❤️\n👉 @VoinyEpohBot";
   await recruitSend(env,ALLY.id+":res:ch",env.CHANNEL||CHANNEL,txt,"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/event-assets/ally-2026-12-02.jpg");
}
 }finally{allyBusy=0}}
/* 4 поста за день — в канал и в личку бота всем: 08:00 старт, 12:00, 17:00, 22:00 (живые цифры) */
const ALLY_IMG="event-assets/ally-2026-12-02.jpg",ALLY_URL="https://t.me/VoinyEpohBot?startapp=ally";
const ALLY_START_CH="🤝 ДЕНЬ СОЮЗНИКОВ — ТОЛЬКО СЕГОДНЯ, 08:00–23:59 ПО МИНСКУ!\n\n👥 СБОР ВОЙСКА\nЗови друзей в игру. Друг засчитывается, когда откроет 10 карт.\nОбщие ступени: 15 · 25 · 50 · 100 новых воинов. Чем выше ступень — тем больше звёзд топ-3 пригласившим:\n🥇 до 1500 ⭐ · 🥈 до 700 ⭐ · 🥉 до 500 ⭐\n\n💰 КАЗНА ЭПОХ\nВсе покупки за ⭐ сегодня идут в общую казну. Набрали ступень — подарок открывается КАЖДОМУ игроку:\n• 5 000 ⭐ → 40 прокруток + 20 ⭐\n• 15 000 ⭐ → 60 прокруток + 40 ⭐ + 2 крутки в Реф-кейсе\n• 30 000 ⭐ → 70 прокруток + 50 ⭐ + 4 крутки в Реф-кейсе\n\nЖми кнопку 👇";
const ALLY_START_DM="🤝 Воин, сегодня ДЕНЬ СОЮЗНИКОВ — до 23:59 по Минску!\n\n👥 Зови друзей — топ-3 пригласивших получат до 1500 ⭐.\n💰 Все покупки за день наполняют общую казну — и на 5 000 / 15 000 / 30 000 ⭐ подарки открываются КАЖДОМУ игроку: прокрутки, звёзды и крутки в Реф-кейсе.\n\nЗаходи 👇";
function allyProgress(T,last){const nx=ALLY.steps.find(x=>T.tot<x.n),kx=ALLY.kz.find(x=>T.sum<x.n),kz=ALLY.kz.filter(x=>T.sum>=x.n).length;
 return "👥 Сбор войска: "+T.tot+" новых воинов"+(nx?" — до ступени "+nx.n+" осталось "+(nx.n-T.tot):" — взяты ВСЕ ступени!")+"\n"+(T.top.length?T.top.slice(0,3).map((w,i)=>["🥇","🥈","🥉"][i]+" "+w.name+" — "+w.n).join("\n")+"\n":"")+
  "\n💰 Казна эпох: "+T.sum.toLocaleString("ru")+" ⭐"+(kx?" — до "+(kz?"следующего ":"")+"подарка всем осталось "+(kx.n-T.sum).toLocaleString("ru")+" ⭐":" — ВСЕ подарки открыты!")+(kz?"\n🎁 Открыто подарков: "+kz+" из 3 — забирай в игре!":"")}
async function allyPostsTick(env){const now=Date.now();if(!env.BOT_TOKEN||env.DEV==="1")return;
 const P=[{id:"0800",at:ALLY.start},{id:"1200",at:Date.UTC(2026,11,2,9,0)},{id:"1700",at:Date.UTC(2026,11,2,14,0)},{id:"2200",at:Date.UTC(2026,11,2,19,0)}];
 for(const X of P){if(now<X.at||now>=X.at+2*36e5)continue;
  let chan,dm;
  if(X.id==="0800"){chan=ALLY_START_CH;dm=ALLY_START_DM}
  else{const sv=await kvGet(env,"ally1202-txt:"+X.id);let txt=sv&&sv.txt;
   if(!txt){const T=await allyTotals(env),head=X.id==="1200"?"🤝 ДЕНЬ СОЮЗНИКОВ: ПОЛДЕНЬ — ЧТО НАБРАЛИ\n\n":X.id==="1700"?"🤝 ДЕНЬ СОЮЗНИКОВ: ДО КОНЦА 7 ЧАСОВ\n\n":"⏰ ДЕНЬ СОЮЗНИКОВ: ОСТАЛОСЬ 2 ЧАСА!\n\n";
    txt=head+allyProgress(T)+"\n\n"+(X.id==="2200"?"Последний шанс позвать друзей и докинуть в казну — до 23:59 по Минску 👇":"Зови друзей и забирай открытые подарки в игре 👇");
    await kvSet(env,"ally1202-txt:"+X.id,{txt})}
   chan=dm=txt}
  await blastRun(env,{id:"ally1202-"+X.id,at:X.at,window:2*36e5,photo:ALLY_IMG,btn:"🤝 Открыть День союзников",url:ALLY_URL,chan,dm})}}
async function d1201Tick(env){
 if(!env.BOT_TOKEN||env.DEV==="1")return;const now=Date.now();
 for(const P of D1201){if(now<P.at||now>=P.at+3*36e5)continue;
  for(const d of P.to)await recruitSend(env,P.id+":"+d,d==="ch"?(env.CHANNEL||CHANNEL):(env.CHAT||CHAT),P.text,"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/event-assets/"+P.photo)}
}
async function return30Claim(env,me,now){
 const R=RETURN30;
 if(now<R.start||now>=R.until)fail("Срок промокода закончился");
 const delivery=birthdayKey("recruit:"+R.delivery+me.id);
 const [claim]=await env.DB.batch([
   env.DB.prepare("INSERT OR IGNORE INTO promo_uses(code,uid,t) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM kv WHERE k=?) "+
     "AND EXISTS(SELECT 1 FROM kv WHERE k=? AND json_extract(v,'$.mid')>0)")
     .bind(R.code,me.id,now,R.prefix+me.id,delivery),
   env.DB.prepare("UPDATE users SET star_bal=star_bal+100 WHERE id=? AND changes()=1").bind(me.id)
 ]);
 if(!claim.meta.changes){
  if(await env.DB.prepare("SELECT 1 FROM promo_uses WHERE code=? AND uid=?").bind(R.code,me.id).first())fail("Ты уже активировал этот промокод");
  fail("Этот промокод доступен игрокам, которые получили приглашение от бота");
 }
 return {code:R.code,st:100,sp:0,cash:0};
}
async function return30Stats(env){
 const R=RETURN30;
 return env.DB.prepare("SELECT COUNT(*) AS eligible,COUNT(d.k) AS delivered,"+
   "COALESCE(SUM(CASE WHEN u.seen>=json_extract(d.v,'$.at') THEN 1 ELSE 0 END),0) AS returned,COUNT(c.uid) AS activated "+
   "FROM kv k JOIN users u ON u.id=CAST(substr(k.k,?) AS INTEGER) "+
   "LEFT JOIN kv d ON d.k=?||u.id AND json_extract(d.v,'$.mid')>0 "+
   "LEFT JOIN promo_uses c ON c.uid=u.id AND c.code=? WHERE k.k>=? AND k.k<?")
   .bind(R.prefix.length+1,birthdayKey("recruit:"+R.delivery),R.code,R.prefix,"return-1130:target;").first();
}

const WINTER_GIFT_DM={
 id:"winter-gift-20261201",code:"СНЕГОПАД30",at:Date.UTC(2026,11,1,16,38),until:Date.UTC(2026,11,1,21),
 btn:"🎟 Ввести промокод",url:"https://t.me/VoinyEpohBot?startapp=promo",
 dm:"🎁 Подарок в «Воинах Эпох»!\n\nВведи промокод СНЕГОПАД30 и забери 20 ⭐ на игровой баланс и 30 прокруток.\n\nВ игре открой «Ещё → Промокод». Забрать подарок можно сегодня до 23:59 по Минску, один раз на аккаунт."
};
async function winterGiftDmTick(env,now){
 const C=WINTER_GIFT_DM;
 if(now<C.at||now>=C.until||!env.BOT_TOKEN||(env.DEV==="1"&&!env.NOTIFY_TEST))return;
 await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off,x2,st) VALUES(?,30,0,0,?,?,0,0,20)")
   .bind(C.code,C.until,now).run();
 await blastRun(env,C);
}
let kn26Busy=false;async function kn26Tick(env){if(kn26Busy)return;kn26Busy=true;const now=Date.now();
 try{for(const B of [KNP1,KNP2,ARP1,ARP2])if(now>=B.at&&now<B.at+3*36e5)await blastRun(env,B);
  for(const R of [KN_REACT,R28A,R28B,...R30_REACTIONS])if(R.on&&now>=R.at&&now<R.until){await blastRun(env,R);const st=await kvGet(env,"blast:"+R.id);if(st&&st.mid&&(st.rc||0)>=R.goal&&st.rev!==1)await reactionCodePost(env,R,st)}
  await winterGiftDmTick(env,now);if(now>=HUNT2.at&&now<HUNT2.until)await blastRun(env,HUNTP2);if(now>=DCAID.at&&now<DCAID.at+3*36e5)await blastRun(env,DCAID);await qz29Tick(env);await upd29Tick(env);return30Tick(env).catch(e=>console.error("return 1130",e));return2Tick(env).catch(e=>console.error("return 1201",e));d1201Tick(env).catch(e=>console.error("d1201",e));d1202Tick(env).catch(e=>console.error("d1202",e));pcResultTick(env).catch(e=>console.error("pcres",e));sqTick(env).catch(e=>console.error("sq",e));b3Tick(env).catch(e=>console.error("b3",e));allyTick(env).catch(e=>console.error("ally",e));allyPostsTick(env).catch(e=>console.error("allyp",e));albumFixTick(env).catch(e=>console.error("album fix",e));dedTick(env).catch(e=>console.error("dm",e))}finally{kn26Busy=false}}
let towerReactBusy=false;
async function towerReactTick(env){
  const now=Date.now();
  if(!TOWER_REACT.on||towerReactBusy||now<TOWER_REACT.at||now>TOWER_REACT.until)return;
  towerReactBusy=true;
  try{
    await blastRun(env,TOWER_REACT);
    const st=await kvGet(env,"blast:"+TOWER_REACT.id);
    if(st&&st.mid&&(st.rc||0)>=TOWER_REACT.goal&&st.rev!==1)await reactionCodePost(env,TOWER_REACT,st);
  }finally{towerReactBusy=false}
}
const REACT4={id:"react_241124_1030",on:true,at:Date.UTC(2026,10,24,7,30),until:Date.UTC(2026,10,24,20,59),
  code:"ЭПОХИ40",codeUntil:Date.UTC(2026,10,24,20,59),goal:40,sp:40,cash:0,mx:0,
  photo:"event-assets/card-farm-2026-11-24.png",photoK:"event-assets/card-farm-2026-11-24.png",
  btn:"🔥 Поставить реакцию",url:"https://t.me/voinyepoh",
  chan:"🔥 40 РЕАКЦИЙ = 40 ПРОКРУТОК!\n\nСоберём 40 реакций под этим постом сегодня — бот сразу ответит промокодом на 40 прокруток 🎴\n\nПромокод действует до 23:59 по Минску. Жми реакцию 👇",
  dm:"🔥 В канале сейчас акция!\n\nСоберём 40 реакций под постом — бот сразу выложит промокод на 40 прокруток 🎴\n\nЗайди в канал и поставь реакцию 👇"};
const HUNTP={id:"hunt_1811",on:true,at:HUNT.at,photo:"assets/post-hunt.jpg",btn:"📜 Искать свиток",link:"",
  chan:"📜 ОХОТА ЗА СВИТКОМ!\n\nПрямо сейчас в одной из вкладок игры спрятан светящийся свиток 📜 Внутри — промокод на 🎴 30 прокруток + 💰 10 000 монет.\n\n⚠️ Сработает только у первых 10, кто найдёт и введёт!\n\nПодсказка: ищи там, где собирают эпохи 👀\n\nВремя пошло ⏳ 👉 @VoinyEpohBot",
  dm:"📜 Охота за свитком началась!\n\nВ одной из вкладок игры спрятан светящийся свиток с промокодом на 🎴 30 прокруток + 💰 10 000 монет. Сработает только у первых 10!\n\nПодсказка: ищи там, где собирают эпохи 👀"};
const HUNTP2={id:"hunt_2811",on:true,at:HUNT2.at,photo:"event-assets/hunt-2026-11-28.jpg",btn:"📜 Искать свиток",link:"",
  chan:"📜 ОХОТА ЗА СВИТКОМ — СНОВА!\n\nПрямо сейчас в одной из вкладок игры спрятан светящийся свиток 📜 Внутри — промокод на 🎴 30 прокруток + 💰 10 000 монет.\n\n⚠️ Сработает только у первых 10, кто найдёт и введёт!\n\nПодсказка: ищи там, где меряются силой лучшие 🏆\n\nСвиток исчезнет в 17:00 по Минску ⏳ 👉 @VoinyEpohBot",
  dm:"📜 Охота за свитком!\n\nВ одной из вкладок игры спрятан свиток с промокодом на 🎴 30 прокруток + 💰 10 000 монет. Только первые 10!\n\nПодсказка: ищи там, где меряются силой лучшие 🏆"};
const ERRP={id:"err15_1811",on:false,at:Date.UTC(2026,10,18,10,0),photo:"assets/post-err15.jpg",btn:"🎰 Испытать удачу",link:"",
  chan:"🖨 В ИГРЕ 15 НОВЫХ ОШИБОК ПЕЧАТИ!\n\nТипография снова ошиблась — и теперь из прокрута могут выпасть карточки с новым браком:\n\n🟡 Золотой брак — весь воин золотой (×1300 к цене!)\n⚪ Негатив — цвета наоборот (×1100)\n🔵 Синий брак · 🟢 Кислотная · 🌈 Сдвиг цвета\n🟣 Пятно краски · 👥 Двойной оттиск · 🪞 Зеркальная\n…и ещё 7 видов!\n\n💎 Каждая — 1 из 1 у своего воина. Самых дорогих на весь мир всего 3–4 штуки.\n\nУспей поймать первым 👉 @VoinyEpohBot",
  dm:"🖨 В игре 15 новых ошибок печати!\n\nЗолотой брак, Негатив, Кислотная, Пятно краски и ещё 11 видов. Каждая — 1 из 1, самые дорогие дают до ×1300 к цене карты.\n\nКрути — может, первая выпадет тебе 👇"};
/* 📣 18.11 09:00 — пост «Большое обновление» в канал, бота и чат */
const UPD18={id:"upd_1811",on:true,at:Date.UTC(2026,10,18,6,0),photo:"assets/post-upd1118.jpg",btn:"🏰 Построить замок",link:"",
  chan:"🔥 БОЛЬШОЕ ОБНОВЛЕНИЕ «ВОИНОВ ЭПОХ»!\n\n🏰 СВОЙ ЗАМОК — Карты → Замок. 10 уровней: каждый даёт место в коллекции и доход монет каждый день. От Шалаша до Легенды Эпох!\n\n🖨 15 НОВЫХ ОШИБОК ПЕЧАТИ — Негатив, Золотой брак, Кислотная, Пятно краски… Каждая — 1 из 1, до ×1300 к цене карты\n✨ Обычную «Ошибку печати» можно улучшить до «Золотого брака» (30 млн, шанс 50%)\n\n📋 ЗАКАЗЫ НА РЫНКЕ — «куплю такую карту»: есть она у тебя — продай в один клик\n💰 ЗАРПЛАТА ЗА ВХОД — до 3 000 🪙 каждый день, а задания дня теперь дают монеты\n⚔️ До 10 000 🪙 за победу в бою редкими картами\n💎 Гемы сильнее (до +35%) и работают во всех боях\n\n👉 @VoinyEpohBot",
  dm:"🔥 Большое обновление!\n\n🏰 Свой замок — место в коллекции и доход монет каждый день\n🖨 15 новых ошибок печати — до ×1300 к цене\n📋 Заказы на рынке\n💰 Зарплата за вход — до 3 000 🪙 в день\n⚔️ До 10 000 🪙 за победу\n\nЗаходи — строй замок первым 👇"};
/* 18.11 20:30 (Минск): пополни от 200 ⭐ — +200 ⭐ в подарок, код ВЕЧЕР200 до 23:59; пост в канал, бот и чат */
const P200N={id:"p200n_1811",on:true,at:Date.UTC(2026,10,18,17,30),until:Date.UTC(2026,10,18,20,59),photo:"assets/post-p200n.jpg",btn:"⭐ Пополнить баланс",link:"?shop=flex",code:"ВЕЧЕР200",
 chan:"⭐ ВЕЧЕРНИЙ ПОДАРОК — ТОЛЬКО СЕГОДНЯ!\n\nПополни баланс от 200 ⭐ — и получи ещё +200 ⭐ В ПОДАРОК. Это ×2 к пополнению!\n\n🎟 Промокод: ВЕЧЕР200\n1) Ещё → Промокод → ВЕЧЕР200\n2) Пополни баланс от 200 ⭐\n3) +200 ⭐ придут сразу\n\n🏰 Звёзды — на новые сундуки: строителя, архитектора, казну, золотой…\n\n⏳ До 23:59 по Минску.",
 dm:"⭐ Вечерний подарок — только сегодня!\n\nПополни баланс от 200 ⭐ — получи ещё +200 ⭐ в подарок (×2).\n\n🎟 Промокод: ВЕЧЕР200\n1) Ещё → Промокод → ВЕЧЕР200\n2) Пополни от 200 ⭐\n3) Подарок придёт сразу\n\n⏳ До 23:59 по Минску."};
let p2nBusy=false;async function p200nTick(env){const now=Date.now();if(!P200N.on||p2nBusy||now<P200N.at||now>P200N.until)return;p2nBusy=true;
  try{await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin) VALUES(?,0,0,0,?,?,0,0,200,200)").bind(P200N.code,P200N.until,now).run();await blastRun(env,P200N);
    if(!(await kvGet(env,"p200nchat"))){await kvSet(env,"p200nchat",1);const r=await tgApi(env,"sendPhoto",{chat_id:CHAT,photo:"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+P200N.photo,caption:P200N.chan,reply_markup:{inline_keyboard:[[{text:"⭐ Забрать подарок",url:"https://t.me/VoinyEpohBot"}]]}});if(!r.ok)console.error("p200n chat",r.description)}}finally{p2nBusy=false}}
/* 🛒 недооформленный заказ: открыл счёт и не оплатил — через 40 мин личное сообщение с бонусом «+N ⭐ сверху» к пополнению баланса (сутки, раз в 7 дней) */
const ABN={on:true,wait:40*6e4,win:3*36e5,cool:7*864e5,ttl:864e5,code:"ДОЖИМ"};
function abnBon(s){const pct=s>=500?20:15;return Math.max(10,Math.min(400,Math.round(s*pct/100)))}
let abnBusy=false,mapFixK=0;   /* mapfix: раз в 10 мин освобождаем карточки, «охраняющие» регион, которого у них уже нет */
async function abnTick(env){if(!ABN.on||abnBusy)return;abnBusy=true;try{const now=Date.now();
  const L=(await env.DB.prepare("SELECT p.uid,MAX(p.stars) AS s FROM payments p WHERE p.status='new' AND p.created BETWEEN ? AND ? AND p.item NOT IN ('support','game_gift') AND p.stars>0 AND NOT EXISTS(SELECT 1 FROM payments q WHERE q.uid=p.uid AND q.status IN ('paid','done') AND q.created>=p.created-6e4) GROUP BY p.uid LIMIT 25").bind(now-ABN.win,now-ABN.wait).all()).results;
  for(const r of L){const k="abn:"+r.uid,last=(await kvGet(env,k))||0;if(now-last<ABN.cool)continue;await kvSet(env,k,now);
    const bmin=Math.max(25,r.s),bon=abnBon(bmin),until=now+ABN.ttl;
    await env.DB.prepare("INSERT OR REPLACE INTO promo_uses(code,uid,t,x2,x2d,bon,bon_until,bmin) VALUES(?,?,?,0,0,?,?,?)").bind(ABN.code,r.uid,now,bon,until,bmin).run();
    await notify(env,r.uid,"🛒 Мы заметили — ты не дооформил заказ.\n\nНичего страшного! Держи личный бонус: пополни баланс от "+bmin+" ⭐ в течение 24 часов — и получи ещё +"+bon+" ⭐ СВЕРХУ 🎁\n\nБонус уже привязан к тебе, промокод не нужен. С баланса можно купить любой сундук: при оплате выбирай «Оплатить с баланса».","⭐ Пополнить с бонусом",PAGE+"?shop=flex")}
  }finally{abnBusy=false}}
/* 18.11: правила конкурса упрощены (только @VoinyEpohBot в нике или «О себе», без истории и Instagram) и продлён до 19.11 22:00 — пост в канал, бот и чат сразу после выкатки */
const ST3X={id:"st3x_1811",on:true,at:Date.UTC(2026,10,18,12,0),until:Date.UTC(2026,10,19,18,0),photo:"assets/post-st3x.jpg",btn:"📸 Участвовать",link:"?chal=1",
 chan:"📢 ПРАВИЛА КОНКУРСА ИЗМЕНЕНЫ — И ОН ПРОДЛЁН ДО ЗАВТРА!\n\nМногие писали, что не могут выложить историю в Telegram. Сделали проще:\n\n✅ Достаточно вписать @VoinyEpohBot в свой ник ИЛИ в «О себе» в Telegram\n❌ Историю выкладывать НЕ нужно\n❌ Instagram НЕ нужен — только Telegram\n\nКак участвовать:\n1️⃣ Настройки → Изменить профиль → впиши @VoinyEpohBot в имя или «О себе»\n2️⃣ Открой игру → блок «📸 Конкурс» на главной → «Я участвую»\n\n🏆 Призы:\n🥇 Мифический сундук + Большой сундук гемов (≈ $20)\n🥈 250 ⭐ на игровой баланс\n🥉 150 ⭐ на игровой баланс\n\n⏳ Продлили до 19.11 в 22:00 по Минску. Уже участвуешь — ничего делать не нужно 🍀\n\n👉 @VoinyEpohBot",
 dm:"📢 Правила конкурса изменены — и он продлён до завтра 22:00!\n\nИсторию выкладывать больше НЕ нужно, Instagram не нужен.\n✅ Просто впиши @VoinyEpohBot в свой ник или в «О себе» в Telegram и нажми «Я участвую» в игре.\n\n🏆 🥇 Мифический сундук + сундук гемов · 🥈 250 ⭐ · 🥉 150 ⭐\n⏳ До 19.11 22:00 по Минску."};
let s3xBusy=false;async function st3xTick(env){const now=Date.now();if(!ST3X.on||s3xBusy||now<ST3X.at||now>ST3X.until)return;s3xBusy=true;
  try{await blastRun(env,ST3X);if(!(await kvGet(env,"st3xchat"))){await kvSet(env,"st3xchat",1);const r=await tgApi(env,"sendPhoto",{chat_id:CHAT,photo:"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+ST3X.photo,caption:ST3X.chan,reply_markup:{inline_keyboard:[[{text:"📸 Участвовать",url:"https://t.me/VoinyEpohBot"}]]}});if(!r.ok)console.error("st3x chat",r.description)}}finally{s3xBusy=false}}
/* 18.11 ремонт: рассылка st3x упала на фото (ещё не было на GitHub) → Telegram вернул 400 и notify снял pm у ~1000 игроков. Возвращаем: pm=0 → 2, досылаем им пост; кто реально заблокировал — снова 0 */
let pmfBusy=false;async function pmFixTick(env){if(pmfBusy||!env.BOT_TOKEN||env.DEV==="1"&&!env.NOTIFY_TEST)return;const k="pmfix1811",st=(await kvGet(env,k))||{};if(st.done)return;pmfBusy=true;
  try{if(!st.init){const r=await env.DB.prepare("UPDATE users SET pm=2 WHERE pm=0").run();st.init=1;st.all=(r.meta&&r.meta.changes)||0;st.n=0;await kvSet(env,k,st)}
    const us=(await env.DB.prepare("SELECT id FROM users WHERE pm=2 ORDER BY id LIMIT 25").all()).results;
    for(const u of us){if(await notify(env,u.id,ST3X.dm,ST3X.btn,PAGE+ST3X.link,"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+ST3X.photo))st.n++;await env.DB.prepare("UPDATE users SET pm=1 WHERE id=? AND pm=2").bind(u.id).run()}
    if(us.length<25){st.done=1;const c=await env.DB.prepare("SELECT SUM(pm=1) AS n FROM users").first();for(const a of ADMINS)await notify(env,a,"🔧 Починил рассылки: пост о конкурсе дослан ещё "+st.n+" игрокам (проверено "+st.all+"). Сейчас доступны в боте: "+((c&&c.n)||0)+".","⚔️ Открыть")}
    await kvSet(env,k,st)}catch(e){console.error("pmfix",e)}finally{pmfBusy=false}}
let u18Busy=false;async function upd18Tick(env){const now=Date.now();if(!UPD18.on||u18Busy||now<UPD18.at||now>UPD18.at+8*36e5)return;u18Busy=true;
  try{await blastRun(env,UPD18);const k=await kvGet(env,"upd18chat");if(!k){await kvSet(env,"upd18chat",1);
    const r=await tgApi(env,"sendPhoto",{chat_id:CHAT,photo:"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+UPD18.photo,caption:UPD18.chan.slice(0,1020),reply_markup:{inline_keyboard:[[{text:"🏰 Играть",url:"https://t.me/VoinyEpohBot"}]]}});if(!r.ok)console.error("upd18 chat",r.description)}}finally{u18Busy=false}}
let erBusy=false;
let r3Busy=false,r2Busy=false,hpBusy=false;async function fun18Tick(env){const now=Date.now();
  if(ERRP.on&&!erBusy&&now>=ERRP.at&&now<ERRP.at+5*36e5){erBusy=true;try{await blastRun(env,ERRP)}finally{erBusy=false}}
  if(REACT2.on&&!r2Busy&&now>=REACT2.at&&now<REACT2.at+6*36e5){r2Busy=true;try{await blastRun(env,REACT2)}finally{r2Busy=false}}
  if(REACT3.on&&!r3Busy&&now>=REACT3.at&&now<REACT3.at+6*36e5){r3Busy=true;try{await blastRun(env,REACT3)}finally{r3Busy=false}}
  if(HUNTP.on&&!hpBusy&&now>=HUNTP.at&&now<HUNT.until){hpBusy=true;try{await blastRun(env,HUNTP)}finally{hpBusy=false}}}
let r4Busy=false;
async function react4Tick(env){
  const now=Date.now();if(!REACT4.on||r4Busy||now<REACT4.at||now>=REACT4.until)return;
  r4Busy=true;
  try{
    await blastRun(env,REACT4);
    const st=await kvGet(env,"blast:"+REACT4.id);
    if(st&&st.mid&&(st.rc||0)>=REACT4.goal&&st.rev!==1)await reactionCodePost(env,REACT4,st);
  }finally{r4Busy=false}
}

async function reactionCodePost(env,B,st){
  const G=B.goal||30,SP=B.sp||30,CA=B.cash==null?3000:B.cash,ST=B.st||0,MX=B.mx==null?50:B.mx,code=B.code||"ОГОНЁК30",k="blast:"+B.id,now=Date.now();
  if(!st||!st.mid||(st.rc||0)<G||st.rev===1)return false;
  const released="react_release:"+B.id,lock="react_sending:"+B.id;
  if(await kvGet(env,released)){st.rev=1;await kvSet(env,k,st);return false}
  /* Atomic lock prevents two simultaneous reaction updates publishing the code twice. */
  const lockValue=now;
  let claim=await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(lock,JSON.stringify(lockValue)).run();
  if(!claim.meta||claim.meta.changes!==1){
    const old=await kvGet(env,lock);
    if(!old||now-old<30000)return false;
    claim=await env.DB.prepare("UPDATE kv SET v=? WHERE k=? AND v=?")
      .bind(JSON.stringify(lockValue),lock,JSON.stringify(old)).run();
    if(!claim.meta||claim.meta.changes!==1)return false;
  }
  st.rev=lockValue;await kvSet(env,k,st);
  await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off,x2,bon,bmin,st) VALUES(?,?,?,?,?,?,0,0,0,0,?)")
    .bind(promoKey(code),SP,CA,MX,B.codeUntil||now+864e5,now,ST).run();
  const cap="🎉 "+G+" РЕАКЦИЙ ЕСТЬ — ДЕРЖИТЕ!\n\n🎟 Промокод: "+code+"\n🎴 "+SP+" прокруток"+
    (CA?" + 💰 "+CA.toLocaleString("ru")+" монет":"")+(ST?" + "+ST+" ⭐ на игровой баланс":"")+
    (MX?"\n\n⚠️ Только первые "+MX+" активаций — бегом! 🏃":"\n\nАктивируй сегодня до 23:59 по Минску.")+
    "\n\nВводи в игре: ☰ Ещё → 🎟 Промокод.",
    kb={inline_keyboard:[[{text:"⚔️ Ввести промокод",url:"https://t.me/VoinyEpohBot"}]]};
  let r=B.animK?await tgApi(env,"sendAnimation",{chat_id:CHANNEL,animation:"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+B.animK,caption:cap,reply_markup:kb,reply_parameters:{message_id:st.mid,allow_sending_without_reply:true}}):{ok:false};
  if(!r.ok)r=await tgApi(env,"sendPhoto",{chat_id:CHANNEL,photo:"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+(B.photoK||B.photo||"assets/post-fire30k.jpg"),caption:cap,reply_markup:kb,reply_parameters:{message_id:st.mid,allow_sending_without_reply:true}});
  if(!r.ok)r=await tgApi(env,"sendMessage",{chat_id:CHANNEL,text:cap,reply_markup:kb,reply_parameters:{message_id:st.mid,allow_sending_without_reply:true}});
  if(r.ok){await kvSet(env,released,1);st.rev=1}
  else{await env.DB.prepare("DELETE FROM kv WHERE k=? AND v=?").bind(lock,JSON.stringify(lockValue)).run();st.rev=0}
  await kvSet(env,k,st);
  if(r.ok)for(const a of ADMINS)await notify(env,a,"🔥 Под постом "+G+" реакций — бот выложил промокод "+code+" в канал.","⚔️ Открыть");
  else if(!st.failNotified){st.failNotified=1;await kvSet(env,k,st);for(const a of ADMINS)await notify(env,a,"🔥 "+G+" реакций набралось, но бот не смог выложить код в канал: "+(r.description||"")+"\nБот повторит попытку. Промокод: "+code,"⚔️ Открыть")}
  return !!r.ok;
}

async function fire30React(env,R){
  if(!R||!R.chat||String(R.chat.username||"").toLowerCase()!==CHANNEL.slice(1))return;
  const now=Date.now();
  const active=[TOWER_REACT,REACT4,REACT3,REACT2,FIRE30].concat(KN_REACT,R28A,R28B,R30_REACTIONS)
    .filter(C=>C.on&&C.at!=null&&now>=C.at&&now<(C.until||C.at+6*36e5));
  let B,st,k;
  for(const C of active){
    const key="blast:"+C.id,value=await kvGet(env,key);
    if(value?.mid===R.message_id){B=C;st=value;k=key;break}
  }
  if(!B||st.rev===1)return;
  const G=B.goal||30;
  const n=(R.reactions||[]).reduce((a,x)=>a+(x.total_count||0),0);
  if(!st.reactionNotified){for(const a of ADMINS)await notify(env,a,"👀 Бот видит реакции под постом: "+n+" / "+G+". Код выложу сам на "+G+".","⚔️ Открыть");st.reactionNotified=1}
  st.rc=n;await kvSet(env,k,st);
  if(n>=G)await reactionCodePost(env,B,st);
}
async function blast2Tick(env){if(!BLAST2.on||b2Busy)return;b2Busy=true;try{await blastRun(env,BLAST2)}finally{b2Busy=false}}
/* 🏆 итоги конкурса аватарок: как только админ выдал призы — пост в канал и чат + сообщение всем игрокам (один раз) */
let pcResBusy=0;
async function pcResultTick(env){const C=PROFILE_CONTEST,now=Date.now();if(pcResBusy||now<C.end||now>=C.end+3*864e5||!env.BOT_TOKEN||env.DEV==="1"&&!env.NOTIFY_TEST)return;
 const W=await kvGet(env,C.prefix+"result");if(!W||!W.length)return;pcResBusy=1;
 try{let T=await kvGet(env,C.prefix+"post");
  if(!T){const med=["🥇","🥈","🥉"],L=[];
   for(let i=0;i<W.length;i++){const u=await env.DB.prepare("SELECT COALESCE(nick,name) AS n FROM users WHERE id=?").bind(W[i].uid).first();L.push(med[i]+" "+((u&&u.n)||W[i].name||"Игрок")+" — "+W[i].stars+" ⭐")}
   const body="🏆 ИТОГИ КОНКУРСА АВАТАРОК!\n\n"+L.join("\n")+"\n\nПоздравляем победителей — звёзды уже на игровом балансе! 🎉\n\nСпасибо всем, кто поставил аватарку «Воины Эпох» — вы лучшие ❤️ Следующий конкурс уже скоро, следи за каналом!";
   T={chan:body+"\n\n👉 @VoinyEpohBot",dm:body};await kvSet(env,C.prefix+"post",T)}
  const img="event-assets/avatar-contest-results-2026-12-02.jpg";
  await blastRun(env,{id:"pc-res-20261202",chan:T.chan,dm:T.dm,photo:img,btn:"⚔️ Открыть игру",url:"https://t.me/VoinyEpohBot"});
  await recruitSend(env,"pc-res-20261202:chat",env.CHAT||CHAT,T.chan,"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+img);
 }finally{pcResBusy=0}}
async function blastRun(env,BLAST2){const channel=env.CHANNEL||CHANNEL;if(!env.BOT_TOKEN||env.DEV==="1"&&!env.NOTIFY_TEST)return;const now=Date.now();
  try{const k="blast:"+BLAST2.id,st=(await kvGet(env,k))||{ch:0,chn:0,cht:0,after:0,done:0,n:0};if(!BLAST2.chan)st.ch=1;if(!BLAST2.dm)st.done=1;if(st.done&&st.ch)return;
    if(!st.ch&&st.chn<20&&now-st.cht>30e3){st.chn++;st.cht=now;await kvSet(env,k,st);const kb={inline_keyboard:[[{text:BLAST2.btn,url:BLAST2.url||"https://t.me/VoinyEpohBot"}]]};
      let r=await (BLAST2.anim?tgApi(env,"sendAnimation",{chat_id:channel,animation:"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+BLAST2.anim+"?t="+st.chn,caption:BLAST2.chan,reply_markup:kb}):tgApi(env,"sendPhoto",{chat_id:channel,photo:"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+BLAST2.photo+"?t="+st.chn,caption:BLAST2.chan,reply_markup:kb}));
      if(!r.ok)r=await tgApi(env,"sendPhoto",{chat_id:channel,photo:PAGE+BLAST2.photo+"?t="+st.chn,caption:BLAST2.chan,reply_markup:kb});
      if(!r.ok&&st.chn>=6&&!BLAST2.photoOnly)r=await tgApi(env,"sendMessage",{chat_id:channel,text:BLAST2.chan,reply_markup:kb});
      if(r.ok){st.ch=1;st.mid=r.result&&r.result.message_id;await kvSet(env,k,st)}else console.error("blast2 chan",st.chn,r.description)}
    if(st.done)return;const photo=BLAST2.photo?"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+BLAST2.photo:null;
    const us=(await env.DB.prepare("SELECT id FROM users WHERE pm=1 AND id>? ORDER BY id LIMIT 25").bind(st.after).all()).results;
    for(const u of us){if(await notify(env,u.id,BLAST2.dm,BLAST2.btn,BLAST2.url||PAGE+BLAST2.link,photo))st.n++;st.after=u.id}
    if(us.length<25){st.done=1;for(const a of ADMINS)await notify(env,a,"✅ Рассылка «"+BLAST2.id+"» ушла "+st.n+" игрокам"+(BLAST2.chan?(st.ch?", пост в канале вышел":", пост в канал пока не вышел — пробую ещё"):"")+".","⚔️ Открыть")}
    await kvSet(env,k,st)}catch(e){console.error("blast",BLAST2.id,e)}}
async function p200Tick(env){const now=Date.now();if(now>=P200.until)return;if(!(await cached("p200c",60e3,()=>kvGet(env,"p200code")))){
    await env.DB.prepare("INSERT OR IGNORE INTO promo(code,sp,cash,mx,until,created,off,x2,bon) VALUES(?,0,0,0,?,?,0,0,?)").bind(P200.code,P200.until,now,P200.bon).run();await kvSet(env,"p200code",{t:now});delete topCache.p200c}
  if(p200Busy||!env.BOT_TOKEN||env.DEV==="1"&&!env.NOTIFY_TEST)return;p200Busy=true;
  try{const k="blast:"+P200.id,st=(await kvGet(env,k))||{ch:0,chn:0,cht:0,after:0,done:0,n:0};if(st.done&&st.ch)return;
    if(!st.ch&&st.chn<20&&now-st.cht>30e3){st.chn++;st.cht=now;await kvSet(env,k,st);const kb={inline_keyboard:[[{text:P200.btn,url:"https://t.me/VoinyEpohBot"}]]};
      let r=await tgApi(env,"sendPhoto",{chat_id:CHANNEL,photo:"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+P200.photo+"?t="+st.chn,caption:P200.chan,reply_markup:kb});
      if(!r.ok)r=await tgApi(env,"sendPhoto",{chat_id:CHANNEL,photo:PAGE+P200.photo+"?t="+st.chn,caption:P200.chan,reply_markup:kb});
      if(!r.ok&&st.chn>=6)r=await tgApi(env,"sendMessage",{chat_id:CHANNEL,text:P200.chan,reply_markup:kb});
      if(r.ok){st.ch=1;await kvSet(env,k,st)}else console.error("p200 chan",st.chn,r.description)}
    if(st.done)return;
    const us=(await env.DB.prepare("SELECT id FROM users WHERE pm=1 AND id>? ORDER BY id LIMIT 25").bind(st.after).all()).results;
    for(const u of us){if(await notify(env,u.id,P200.dm,P200.btn,PAGE+P200.link))st.n++;st.after=u.id}
    if(us.length<25){st.done=1;for(const a of ADMINS)await notify(env,a,"✅ Промокод ВОИН200 включён. Рассылка: "+st.n+" игрокам в бота"+(st.ch?", пост в канале вышел":", пост в канал пока не вышел — пробую ещё")+".","⚔️ Открыть")}
    await kvSet(env,k,st)}finally{p200Busy=false}}
let updBusy=false;
async function updBlast(env){if(updBusy||!env.BOT_TOKEN||env.DEV==="1"&&!env.NOTIFY_TEST)return;const now=Date.now();if(!UPD.win.some(([a,b])=>now>=a&&now<b))return;
  updBusy=true;try{const st=(await kvGet(env,"blast:"+UPD.id))||{ch:0,after:0,done:0,n:0};if(st.done&&st.ch)return;
    if(!st.ch&&UPD.noChan){st.ch=1;await kvSet(env,"blast:"+UPD.id,st)}
    if(!st.ch){st.ch=1;await kvSet(env,"blast:"+UPD.id,st);try{await tgApi(env,"sendPhoto",{chat_id:CHANNEL,photo:PAGE+UPD.photo,caption:UPD.chan,reply_markup:{inline_keyboard:[[{text:"⚔️ Играть",url:"https://t.me/VoinyEpohBot"}]]}})}catch(e){}}
    if(st.done)return;
    const us=(await env.DB.prepare("SELECT id FROM users WHERE pm=1 AND id>? AND created<?"+(UPD.where||"")+" ORDER BY id LIMIT 25").bind(st.after,UPD.cut||9e15).all()).results;   // только тем, кто уже в игре
    for(const u of us){if(await notify(env,u.id,UPD.dm,UPD.btn||"🎁 Смотреть обновление",PAGE+(UPD.link||"?shop=1"),PAGE+UPD.photo))st.n++;st.after=u.id}
    if(us.length<25){st.done=1;for(const a of ADMINS)await notify(env,a,"✅ Рассылка «"+UPD.id+"»: "+st.n+" игрокам в бота.","⚔️ Открыть")}
    await kvSet(env,"blast:"+UPD.id,st)}finally{updBusy=false}}
async function lotBlast(env){if(blastBusy)return;const now=Date.now();if(now<BLAST.at||now>BLAST.at+3*3600e3)return;
  const C=await chalCfg(env);if(!C||!C.lot||C.id!==BLAST.chal||now>=C.end)return;
  blastBusy=true;try{const st=(await kvGet(env,"blast:"+BLAST.id))||{ch:0,after:0,done:0,n:0};if(st.done&&st.ch)return;
    const rows=await chalBoard(env,C),text=blastText(C,rows);
    if(!st.ch){st.ch=1;await kvSet(env,"blast:"+BLAST.id,st);await chanSend(env,C,{text:text+"\n\n👉 @VoinyEpohBot"})}
    if(st.done)return;
    const us=(await env.DB.prepare("SELECT id FROM users WHERE pm=1 AND id>? ORDER BY id LIMIT 25").bind(st.after).all()).results;
    for(const u of us){if(await notify(env,u.id,text,"🎟 Пригласить друзей"))st.n++;st.after=u.id}
    if(us.length<25){st.done=1;for(const a of ADMINS)await notify(env,a,"✅ Рассылка 17:00 о розыгрыше: в канал и "+st.n+" игрокам.","⚔️ Открыть")}
    await kvSet(env,"blast:"+BLAST.id,st)}finally{blastBusy=false}}
/* ---------- герои дня: больше всех боёв, сделок на рынке и тапов. Награда — в полночь по Минску ---------- */
const DTOP={fight:{n:"Больше всех боёв",ic:"⚔️",u:"боёв"},trade:{n:"Больше всех сделок на рынке",ic:"🛒",u:"сделок"},tap:{n:"Больше всех тапов в лагере",ic:"🎯",u:"тапов"}},DTOP_PRIZE=[10,5,3],DTOP_MIN_PRICE=5;
const dtopLast=new Map();
async function dtopAdd(env,k,uid,n){if(!n||isAdmin(env,uid))return;
  if(k==="fight"){const t=dtopLast.get(uid)||0;if(Date.now()-t<4000)return;dtopLast.set(uid,Date.now())}   // бой засчитывается не чаще раза в 4 секунды
  try{await env.DB.prepare("INSERT INTO dtop(day,k,uid,n) VALUES(?,?,?,?) ON CONFLICT(day,k,uid) DO UPDATE SET n=n+excluded.n").bind(dayOf(Date.now()),k,uid,n).run()}catch(e){}}
async function dtopRows(env,day,k,lim){return (await env.DB.prepare("SELECT d.uid,d.n,COALESCE(u.nick,u.name) AS name FROM dtop d LEFT JOIN users u ON u.id=d.uid WHERE d.day=? AND d.k=? ORDER BY d.n DESC,d.uid LIMIT ?").bind(day,k,lim).all()).results}
async function dtopGet(env,me){const day=dayOf(Date.now()),now=Date.now(),left=(Math.floor((now+TZ)/864e5)+1)*864e5-TZ-now;
  const tops=await cached("dtop"+day,10e3,async()=>{const o={};for(const k in DTOP)o[k]=(await dtopRows(env,day,k,5)).map(r=>({uid:r.uid,name:r.name||"Игрок",n:r.n}));return o});
  const mine={};for(const r of (await env.DB.prepare("SELECT k,n FROM dtop WHERE day=? AND uid=?").bind(day,me.id).all()).results)mine[r.k]=r.n;
  return {left,prize:DTOP_PRIZE,cats:Object.keys(DTOP).map(k=>({k,n:DTOP[k].n,ic:DTOP[k].ic,u:DTOP[k].u,top:tops[k],me:mine[k]||0}))}}
async function dtopTick(env){const y=dayOf(Date.now()-864e5);if(((await kvGet(env,"dtop_paid"))||"")>=y)return;
  await kvSet(env,"dtop_paid",y);
  for(const k in DTOP){const rows=await dtopRows(env,y,k,3);
    for(let i=0;i<rows.length;i++){await env.DB.prepare("UPDATE users SET gift_spins=gift_spins+? WHERE id=?").bind(DTOP_PRIZE[i],rows[i].uid).run();
      await notify(env,rows[i].uid,MEDAL[i]+" Ты "+(i+1)+"-й в рейтинге «"+DTOP[k].n+"» за вчера: "+rows[i].n+" "+DTOP[k].u+"!\n\nДержи подарок: +"+DTOP_PRIZE[i]+" прокруток 🎁 Сегодня новая гонка — защищай место!","🎴 Забрать")}}}
async function resendWinners(env){if(await cached("rsw",60e3,()=>kvGet(env,"resend_win_v1")))return;
  const res=await kvGet(env,"chal_res:2026-10-22");if(!res){return}
  const rows=(res.rows||[]).slice(0,3),P=["$20","$10","$7"];await kvSet(env,"resend_win_v1",{t:Date.now(),n:rows.length});delete topCache.rsw;
  for(let k=0;k<rows.length;k++)await notify(env,rows[k].uid,"✏️ Поправка: в прошлом сообщении мы ошиблись в нике поддержки.\n\n"+MEDAL[k]+" Ты занял "+(k+1)+" место в челлендже: "+frN(rows[k].n)+"! Твой приз — подарок Telegram на "+P[k]+" или звёзды на ту же сумму.\n\nНапиши нам: @voinyepohbotadmn — что выбираешь, и пришли свой ID: "+rows[k].uid,"⚔️ Играть");
  for(const a of ADMINS)await notify(env,a,"✅ Победителям повторно отправлено сообщение с @voinyepohbotadmn: "+rows.map((r,k)=>(k+1)+". "+r.name+" (id "+r.uid+")").join(", "),"⚔️ Открыть")}
/* ---------- маршрутизация ---------- */
/* Викторина первого месяца. Ответы проверяются только сервером. */
const BQ_END=Date.UTC(2026,10,20,19),BQ_ID="birthday-quiz-2026-11-20";
const BQ_BANK=[
 ["Где работает игра «Воины Эпох»?",["В Telegram","Только на игровой приставке","Только по электронной почте","В SMS"]],
 ["Что игрок собирает в коллекции?",["Карточки воинов","Почтовые марки","Автомобили","Футбольные мячи"]],
 ["Кто из этих персонажей — маг?",["Мерлин","Тамплиер","Леонид","Ричард I"]],
 ["Кто из этих персонажей — король?",["Король Артур","Анубис","Перун","Ахиллес"]],
 ["Какой герой связан с Древним Египтом?",["Анубис","Мерлин","Тамплиер","Сигурд"]],
 ["Какой герой связан со Спартой?",["Леонид","Король Артур","Анубис","Юлий Цезарь"]],
 ["Кто из этих воинов связан с Древним Римом?",["Юлий Цезарь","Тамплиер","Мерлин","Александр Невский"]],
 ["Кто из героев связан с Древней Грецией?",["Ахиллес","Анубис","Ричард I","Александр Невский"]],
 ["Кто из этих персонажей — славянский бог?",["Перун","Анубис","Мерлин","Юлий Цезарь"]],
 ["Как называется объединение игроков в игре?",["Клан","Кабинет министров","Киностудия","Редакция"]],
 ["Что показывает уникальный серийный номер карты?",["Номер конкретного экземпляра","Пароль от Telegram","Телефон владельца","Возраст игрока"]],
 ["Что означает тираж карты «1 из 1»?",["Есть один экземпляр такой карты","Карта есть у каждого","Карта обычная без ограничений","На ней один уровень"]],
 ["Что нужно тратить для обычного открытия карточек?",["Прокрутки","Голоса в опросе","Личные сообщения","Реакции в чате"]],
 ["Сколько характеристик указано у карточки воина?",["Пять","Две","Семь","Десять"]],
 ["Какая из характеристик есть у воинов?",["Атака","Расход топлива","Объём багажника","Почтовый индекс"]],
 ["Какая из характеристик есть у воинов?",["Броня","Заряд телефона","Рейтинг водителя","Длина сообщения"]],
 ["Что можно делать с карточками на рынке?",["Продавать другим игрокам","Менять пароль Telegram","Включать интернет","Редактировать правила игры"]],
 ["Что значит выставить карточку на рынок?",["Предложить её другим игрокам за монеты","Удалить аккаунт","Открыть новую карточку","Проголосовать за героя"]],
 ["Как называется отделка карточки с праздничным дефектом?",["Праздничный брак","Зимняя резина","Служебная записка","Новая батарея"]],
 ["Какой праздник проходит 20 ноября?",["Первый месяц игры","Десятилетие игры","Новый год","Первый день лета"]],
 ["Сколько прокруток дают за вход в день рождения?",["15","1","100","500"]],
 ["Сколько общих открытий нужно для праздничного сундука?",["5 000","50","500","50 000"]],
 ["Сколько праздничных карт разыгрывают за день?",["14","3","30","100"]],
 ["Когда начинается выпуск праздничных карт по Минску?",["В 08:00","В 03:00","В 12:00","В 23:00"]],
 ["Когда заканчиваются часовые розыгрыши карт по Минску?",["В 22:00","В 12:00","В 18:00","В 06:00"]],
 ["Что участвует в часовом розыгрыше праздничной карты?",["Успешные обычные открытия этого часа","Количество сообщений","Возраст телефона","Длина ника"]],
 ["Когда можно забрать общий сундук, если цель выполнена?",["С 20:00 по Минску","С 04:00 по Минску","Только через неделю","Только первого января"]],
 ["Что, кроме прокруток, есть в общем праздничном сундуке?",["Титул и две бесплатные попытки в казино","Новый телефон","Подписка на интернет","Смена Telegram-ника"]],
 ["Какой титул входит в общий праздничный сундук?",["С нами с первого месяца","Император всех телефонов","Капитан интернета","Мастер сообщений"]],
 ["За кого можно проголосовать в праздничном выборе короны?",["За Тамплиера, Мерлина или Артура","Только за администратора","Только за себя","За марку телефона"]]
];
function bqShuffle(items){const a=items.slice();for(let i=a.length-1;i>0;i--){const word=new Uint32Array(1),range=i+1,limit=0x100000000-0x100000000%range;do{crypto.getRandomValues(word)}while(word[0]>=limit);const j=word[0]%range;[a[i],a[j]]=[a[j],a[i]]}return a}
async function birthdayQuizSummary(env,uid){
 const now=Date.now();if(now<BIRTHDAY.start||now>BQ_END+864e5)return null;
 const row=await env.DB.prepare("SELECT started,deadline,score,done,paid FROM birthday_quiz WHERE event=? AND uid=?").bind(BQ_ID,uid).first();
 return {end:BQ_END,now,started:row?.started||0,deadline:row?.deadline||0,done:row?!!row.done||now>=row.deadline:false,paid:row?.paid||0,score:row&&(row.done||now>=row.deadline)?row.score:null};
}
async function birthdayQuizView(env,uid){
 const now=Date.now(),r=await env.DB.prepare("SELECT * FROM birthday_quiz WHERE event=? AND uid=?").bind(BQ_ID,uid).first();
 if(!r)return {now,end:BQ_END,started:0};
 const done=!!r.done||now>=r.deadline,answers=JSON.parse(r.answers),items=JSON.parse(r.items),item=items[answers.length];
 let question=null;if(!done&&item){const Q=BQ_BANK[item.q];question={text:Q[0],options:item.o.map(i=>Q[1][i])}}
 return {now,end:BQ_END,started:r.started,deadline:r.deadline,done,index:answers.length,score:done?r.score:null,paid:r.paid,question};
}
async function birthdayQuizApi(env,me,a,p){
 const now=Date.now();if(now<BIRTHDAY.start)fail("Викторина откроется в 08:00 по Минску");
 if(a==="quiz_start"){
  if(now>=BQ_END)fail("Викторина завершена");
  await loadUser(env,me);
  const items=bqShuffle(BQ_BANK.map((_,i)=>i)).slice(0,10).map(q=>({q,o:bqShuffle([0,1,2,3])}));
  await env.DB.prepare("INSERT OR IGNORE INTO birthday_quiz(event,uid,started,deadline,items) VALUES(?,?,?,?,?)").bind(BQ_ID,me.id,now,Math.min(now+120000,BQ_END),JSON.stringify(items)).run();
 }else if(a==="quiz_answer"){
  const r=await env.DB.prepare("SELECT * FROM birthday_quiz WHERE event=? AND uid=?").bind(BQ_ID,me.id).first();if(!r)fail("Сначала начни викторину");
  const answers=JSON.parse(r.answers),items=JSON.parse(r.items),i=p.index,opt=p.option;
  if(!Number.isInteger(i)||!Number.isInteger(opt)||opt<0||opt>3)fail("Выбери ответ");
  if(i<answers.length){if(answers[i]!==opt)fail("Ответ уже принят");return birthdayQuizView(env,me.id)}
  if(r.done||now>=r.deadline)return birthdayQuizView(env,me.id);
  if(i!==answers.length||!items[i])fail("Обнови текущий вопрос");
  const score=r.score+(items[i].o[opt]===0?1:0);answers.push(opt);
  await env.DB.prepare("UPDATE birthday_quiz SET answers=?,score=?,done=? WHERE event=? AND uid=? AND answers=? AND done=0 AND deadline>?")
   .bind(JSON.stringify(answers),score,answers.length===10?1:0,BQ_ID,me.id,r.answers,now).run();
 }else if(a!=="quiz_get")fail("Неизвестное действие викторины");
 if(now>=BQ_END)await birthdayQuizTick(env);
 return birthdayQuizView(env,me.id);
}
async function birthdayQuizTick(env){
 const now=Date.now();if(now<BIRTHDAY.start)return;
 if(now<BQ_END){await env.DB.prepare("UPDATE birthday_quiz SET done=1 WHERE event=? AND done=0 AND deadline<=?").bind(BQ_ID,now).run();return}
 if(await cached("bq-paid",60000,()=>kvGet(env,"bq-paid:"+BQ_ID)))return;
 const best="(SELECT MAX(q.score) FROM birthday_quiz q JOIN users u ON u.id=q.uid WHERE q.event=? AND u.banned=0)";
 await env.DB.batch([
  env.DB.prepare("UPDATE birthday_quiz SET done=1 WHERE event=? AND done=0").bind(BQ_ID),
  env.DB.prepare("UPDATE users SET gift_spins=gift_spins+30 WHERE banned=0 AND id IN (SELECT uid FROM birthday_quiz WHERE event=? AND paid=0 AND score>0 AND score="+best+")").bind(BQ_ID,BQ_ID),
  env.DB.prepare("UPDATE birthday_quiz SET paid=30 WHERE event=? AND paid=0 AND score>0 AND score="+best+" AND uid IN (SELECT id FROM users WHERE banned=0)").bind(BQ_ID,BQ_ID)
 ]);
 await kvSet(env,"bq-paid:"+BQ_ID,1);
}

/* Призыв Эпох: новые друзья, 15 открытий и действующие подписки. */
const RECRUIT={id:"recruit-2026-11-20",end:Date.UTC(2026,10,20,21),need:15,prizes:[100,75,50]};
async function recruitCfg(env){return cached("recruit-cfg",60000,async()=>{
 const key="recruit-cfg:"+RECRUIT.id,initial={start:Date.now(),end:RECRUIT.end};
 await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(key,JSON.stringify(initial)).run();
 return await kvGet(env,key);
})}
async function communityMembership(env,uid){
 const check=async chat=>{try{const r=await tgApi(env,"getChatMember",{chat_id:chat,user_id:uid});if(!r.ok)return {known:false,member:false};const m=r.result||{};return {known:true,member:["member","administrator","creator"].includes(m.status)||(m.status==="restricted"&&!!m.is_member)}}catch(e){return {known:false,member:false}}};
 const [channel,chat]=await Promise.all([check(env.CHANNEL||CHANNEL),check(env.CHAT||CHAT)]);
 return {channel:channel.member,chat:chat.member,known:channel.known&&chat.known,channelKnown:channel.known,chatKnown:chat.known};
}
async function communityCheck(env,me){
 const proof=me.dev?{channel:true,chat:true,known:true,channelKnown:true,chatKnown:true}:await communityMembership(env,me.id);
 const result=await doAction(env,me,"community_reward",{},{communityProof:proof});
 try{await tkFriend(env,me.id,proof)}catch(e){console.error("tk friend check",e&&e.message)}
 return {...proof,reward:result.res.reward,error:proof.known?"":"Telegram пока не подтвердил проверку. Нажми ещё раз через несколько секунд."};
}
async function recruitRanks(env){return (await env.DB.prepare(`SELECT e.inviter AS uid,COALESCE(i.nick,i.name,'Воин') AS name,COUNT(*) AS n,MAX(e.qualified_at) AS reached
 FROM recruit_entries e JOIN users u ON u.id=e.uid JOIN users i ON i.id=e.inviter
 WHERE e.event=? AND e.qualified=1 AND u.banned=0 AND i.banned=0
 GROUP BY e.inviter ORDER BY n DESC,reached ASC,e.inviter ASC`).bind(RECRUIT.id).all()).results}
async function recruitSummary(env,uid){
 const C=await recruitCfg(env),now=Date.now();if(C.start>=C.end||now>C.end+864e5)return null;
 const ranks=await cached("recruit-ranks",5000,()=>recruitRanks(env));const me=ranks.find(r=>r.uid===uid),place=ranks.findIndex(r=>r.uid===uid)+1;
 const paid=await kvGet(env,"recruit-paid:"+RECRUIT.id);
 return {start:C.start,end:C.end,now,phase:now<C.end?"on":paid?"done":"checking",n:me?.n||0,place,prizes:RECRUIT.prizes};
}
async function recruitView(env,uid){
 const summary=await recruitSummary(env,uid);if(!summary)return {phase:"off"};
 const ranks=await recruitRanks(env),C=await recruitCfg(env);
 const friends=(await env.DB.prepare(`SELECT u.id,COALESCE(u.nick,u.name,'Воин') AS name,COALESCE(json_extract(u.state,'$.nOp'),0) AS opened,
 COALESCE(e.qualified,0) AS qualified,COALESCE(e.reason,'open') AS reason,e.checked_at
 FROM users u LEFT JOIN recruit_entries e ON e.event=? AND e.uid=u.id
 WHERE u.ref=? AND u.created>=? AND u.created<? AND u.id<>? AND u.banned=0 ORDER BY u.created DESC LIMIT 100`)
 .bind(RECRUIT.id,uid,C.start,C.end,uid).all()).results;
 const awards=(await env.DB.prepare("SELECT place,uid,n,spins,paid FROM recruit_awards WHERE event=? ORDER BY place").bind(RECRUIT.id).all()).results;
 return {...summary,top:ranks.slice(0,10),friends,awards,need:15,link:"https://t.me/"+(env.BOT_USERNAME||"VoinyEpohBot")+"?start=r_"+uid};
}
let recruitBusy=false;
const REF20={id:"ref20_20261130",start:Date.UTC(2026,10,30,18,50),end:Date.UTC(2026,10,30,21)};
const REF30={
 id:"ref30_20261202",start:Date.UTC(2026,11,2,15,40),sendEnd:Date.UTC(2026,11,2,17,40),end:Date.UTC(2026,11,2,21),stars:30,
 photo:"event-assets/refer-30-2026-12-02.jpg"
};
const refCampaignAt=now=>[REF30,REF20].find(R=>now>=R.start&&now<R.end);
const ref20AwardKey=(R,uid)=>R.id+":award:"+uid;
const REF30_TEXT="⚡ 30 ⭐ ЗА КАЖДОГО ДРУГА!\n\n1 друг = 30 ⭐ на игровой баланс. 10 друзей = 300 ⭐. Всё в ваших руках!\n\nДо 23:59 по Минску друг должен впервые зайти по твоей личной ссылке, открыть 15 обычных карт, подписаться на @voinyepoh и вступить в @voinyepohchat. Звёзды начислим автоматически.\n\nОткрой игру и поделись личной ссылкой из раздела «Друзья».";

async function ref20Award(env,uid,known=null,R=REF20){
 const now=Date.now();if(now<R.start||now>=R.end)return;
 const u=await env.DB.prepare(`SELECT u.ref FROM users u JOIN users i ON i.id=u.ref
   WHERE u.id=? AND u.id<>i.id AND u.src=? AND u.banned=0 AND i.banned=0
   AND COALESCE(json_extract(u.state,'$.nOp'),0)>=15 AND NOT EXISTS(SELECT 1 FROM kv WHERE k=?)`)
  .bind(uid,R.id,ref20AwardKey(R,uid)).first();
 if(!u)return;
 const proof=known||await communityMembership(env,uid);
 if(!proof.known||!proof.channel||!proof.chat||Date.now()>=R.end)return;
 await env.DB.batch([
  env.DB.prepare(`INSERT OR IGNORE INTO kv(k,v) SELECT ?,? WHERE EXISTS(
   SELECT 1 FROM users u JOIN users i ON i.id=u.ref WHERE u.id=? AND i.id=? AND u.banned=0 AND i.banned=0)`)
   .bind(ref20AwardKey(R,uid),JSON.stringify({inviter:u.ref,stars:R.stars||20,at:Date.now()}),uid,u.ref),
  env.DB.prepare("UPDATE users SET star_bal=COALESCE(star_bal,0)+? WHERE id=? AND changes()=1").bind(R.stars||20,u.ref)
 ]);
}
let ref20CheckBusy=false,ref20SendBusy=false,ref20SendNext=0;
async function ref20CheckTick(env){
 const now=Date.now(),R=refCampaignAt(now);
 if(!R||ref20CheckBusy||!env.BOT_TOKEN||env.DEV==="1"||now<R.start||now>=R.end)return;
 ref20CheckBusy=true;
 try{
  const rows=(await env.DB.prepare(`SELECT u.id FROM users u JOIN users i ON i.id=u.ref
    LEFT JOIN kv retry ON retry.k=?||u.id LEFT JOIN kv award ON award.k=?||u.id
    WHERE u.created>=? AND u.created<? AND u.src=? AND u.banned=0 AND i.banned=0 AND u.id<>i.id AND json_extract(u.state,'$.nOp')>=15
    AND award.k IS NULL AND COALESCE(CAST(retry.v AS INTEGER),0)<=?
    ORDER BY CAST(retry.v AS INTEGER),u.id LIMIT 12`)
   .bind(R.id+":retry:",R.id+":award:",R.start,R.end,R.id,now).all()).results;
  await Promise.all(rows.map(async u=>{
   await kvSet(env,R.id+":retry:"+u.id,now+30000);
   await ref20Award(env,u.id,null,R);
  }));
 }finally{ref20CheckBusy=false}
}
async function ref20SendTick(env){
 const now=Date.now(),R=refCampaignAt(now);
 if(!R||ref20SendBusy||!env.BOT_TOKEN||env.DEV==="1"||now<R.start||now>=(R.sendEnd||R.end)||now<ref20SendNext)return;
 ref20SendBusy=true;
 try{
  const photo=R.photo?"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/"+R.photo:false;
  if(R===REF30)await recruitSend(env,R.id+":channel",env.CHANNEL||CHANNEL,REF30_TEXT,photo);
  const cursor=R.id+":cursor",after=await kvGet(env,cursor)||0;
  const rows=(await env.DB.prepare("SELECT id FROM users WHERE pm=1 AND banned=0 AND id>? AND created<? ORDER BY id LIMIT 25").bind(after,R.start).all()).results;
  for(const u of rows){
   if(Date.now()>=(R.sendEnd||R.end))break;
   const link="https://t.me/"+(env.BOT_USERNAME||"VoinyEpohBot")+"?startapp="+(R===REF30?"r_":"r20_")+u.id;
   const msg=R===REF30?REF30_TEXT.split("\n\nОткрой игру")[0]+"\n\nТвоя личная ссылка 👇\n"+link:"⚡ Только сегодня до 23:59 по Минску!\n\nПригласи друга в «Воины Эпох» и получи 20 ⭐ на игровой баланс за каждого, кто выполнит условия.\n\nДруг должен впервые зайти в игру по твоей ссылке, открыть 15 обычных карт (можно пачкой), подписаться на @voinyepoh и вступить в @voinyepohchat до конца акции.\n\nТвоя личная ссылка — отправь её друзьям 👇\n"+link;
   if(!await recruitSend(env,R.id+":dm:"+u.id,u.id,msg,photo)){ref20SendNext=Date.now()+30000;break}
   await kvSet(env,cursor,u.id);
  }
  if(rows.length===0)ref20SendNext=now+60000;
 }finally{ref20SendBusy=false}
}
async function recruitTick(env){
 if(recruitBusy)return;recruitBusy=true;
 try{
  const C=await recruitCfg(env),now=Date.now();if(C.start>=C.end)return;
  if(await cached("recruit-paid",60000,()=>kvGet(env,"recruit-paid:"+RECRUIT.id)))return;
  const final=now>=C.end;
  const rows=(await env.DB.prepare(`SELECT e.* FROM recruit_entries e JOIN users u ON u.id=e.uid JOIN users i ON i.id=e.inviter
   WHERE e.event=? AND u.banned=0 AND i.banned=0 AND e.retry_at<=? AND e.checked_at<?
   ORDER BY e.checked_at ASC,e.opened_at ASC,e.uid ASC LIMIT 3`)
   .bind(RECRUIT.id,now,final?C.end:now-300000).all()).results;
  for(const e of rows){
   const proof=await communityMembership(env,e.uid),at=Date.now();
   if(!proof.known){await env.DB.prepare("UPDATE recruit_entries SET reason='error',retry_at=? WHERE event=? AND uid=? AND checked_at<?").bind(at+30000,RECRUIT.id,e.uid,final?C.end:at).run();continue}
   const qualified=proof.channel&&proof.chat&&(!final||(e.qualified===1&&e.qualified_at<C.end))?1:0,reason=qualified?"ok":proof.channel&&proof.chat?"late":!proof.channel&&!proof.chat?"both":!proof.channel?"channel":"chat";
   await env.DB.prepare(`UPDATE recruit_entries SET qualified=?,qualified_at=CASE WHEN ?=1 AND qualified=0 THEN ? ELSE qualified_at END,checked_at=?,reason=?,retry_at=0
    WHERE event=? AND uid=? AND checked_at<?`).bind(qualified,qualified,at,at,reason,RECRUIT.id,e.uid,final?C.end:at).run();
   delete topCache["recruit-ranks"];
  }
  if(!final)return;
  const pending=await env.DB.prepare(`SELECT COUNT(*) AS n FROM recruit_entries e JOIN users u ON u.id=e.uid JOIN users i ON i.id=e.inviter
   WHERE e.event=? AND u.banned=0 AND i.banned=0 AND e.checked_at<?`).bind(RECRUIT.id,C.end).first();
  if(pending.n)return;
  const winners=(await recruitRanks(env)).slice(0,3),stm=[];
  winners.forEach((w,index)=>stm.push(env.DB.prepare("INSERT OR IGNORE INTO recruit_awards(event,place,uid,n,spins) VALUES(?,?,?,?,?)").bind(RECRUIT.id,index+1,w.uid,w.n,RECRUIT.prizes[index])));
  stm.push(env.DB.prepare(`UPDATE users SET gift_spins=gift_spins+(SELECT SUM(a.spins) FROM recruit_awards a WHERE a.event=? AND a.uid=users.id AND a.paid=0)
   WHERE id IN (SELECT uid FROM recruit_awards WHERE event=? AND paid=0)`).bind(RECRUIT.id,RECRUIT.id));
  stm.push(env.DB.prepare("UPDATE recruit_awards SET paid=1 WHERE event=? AND paid=0").bind(RECRUIT.id));
  stm.push(env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind("recruit-paid:"+RECRUIT.id,JSON.stringify({at:Date.now()})));
  await env.DB.batch(stm);
 }finally{recruitBusy=false}
}
const recruitText="👥 ПРИЗЫВ ЭПОХ — КОНКУРС ДО КОНЦА ДНЯ!\n\nПриглашай новых друзей по своей ссылке из игры. Топ-3 получат 100 / 75 / 50 прокруток.\n\nДруг засчитывается после выполнения всех условий.\n• новый аккаунт пришёл по твоей ссылке после запуска конкурса;\n• открыл не менее 15 обычных карт (массовое открытие тоже считается);\n• вступил в @voinyepohchat и подписался на @voinyepoh;\n• выполнил условия до 23:59 по Минску.\n\nПодписки проверяет бот. Сохрани их до подведения итогов. В конце проверим ещё раз. Один друг засчитывается одному пригласившему. При равном числе друзей выше тот, кто раньше достиг результата.\n\nПлашка «Призыв Эпох» на главном экране — там твоя ссылка, зачтённые друзья и таблица лидеров. Итоги и призы автоматически после закрытия и проверки подписок.";
async function recruitSend(env,id,chat,text,photo=false,button=birthdayButton){
 const key=birthdayKey("recruit:"+id),now=Date.now(),raw=await env.DB.prepare("SELECT v FROM kv WHERE k=?").bind(key).first();let old={};try{old=JSON.parse(raw?.v||"{}")}catch(e){}
 if(old.mid||old.terminal)return true;
 if((old.nextTry||0)>now||(old.lockedUntil||0)>now||(old.pending&&now-(old.at||0)<90000))return false;
 const token=crypto.randomUUID(),state={pending:true,at:now,lockedUntil:now+90000,token,attempts:(old.attempts||0)+1,chat};const locked=JSON.stringify(state);
 const lease=raw?await env.DB.prepare("UPDATE kv SET v=? WHERE k=? AND v=?").bind(locked,key,raw.v).run():await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(key,locked).run();
 if(lease.meta.changes!==1)return false;
 const body=photo?{chat_id:chat,photo:typeof photo==="string"?photo:"https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/assets/recruit-contest.jpg",caption:text,reply_markup:button}:{chat_id:chat,text,reply_markup:button};
 let r;try{r=await tgApi(env,photo?"sendPhoto":"sendMessage",body)}catch(e){r={ok:false,description:"network"}}
 let result;
 if(r.ok&&r.result?.message_id)result={...state,pending:false,lockedUntil:0,mid:r.result.message_id,chat:r.result.chat?.id||chat};
 else{const terminal=typeof chat==="number"&&chat>0&&(r.error_code===403||(r.error_code===400&&/chat not found|user is deactivated/i.test(r.description||"")));
  result={...state,pending:false,lockedUntil:0,nextTry:now+Math.max(30,r.parameters?.retry_after||0)*1000,terminal,error:String(r.description||"Telegram не подтвердил отправку").slice(0,250)};
  if(terminal)await env.DB.prepare("UPDATE users SET pm=0 WHERE id=?").bind(chat).run();
 }
 await env.DB.prepare("UPDATE kv SET v=? WHERE k=? AND v=?").bind(JSON.stringify(result),key,locked).run();
 return !!(result.mid||result.terminal);
}
async function recruitDelivery(env){
 const prefix=birthdayKey("recruit:"),{results}=await env.DB.prepare("SELECT k,v FROM kv WHERE k LIKE ?").bind(prefix+"%").all();
 let sent=0,waiting=0,skipped=0;const errors=[];for(const row of results){let r;try{r=JSON.parse(row.v)}catch(e){continue}if(row.k.includes(":dm:")){if(r.mid)sent++;else if(r.terminal)skipped++;else waiting++}if(r.error&&!r.mid&&!r.terminal&&!errors.includes(r.error))errors.push(r.error)}
 const status=id=>{const row=results.find(x=>x.k===prefix+id);if(!row)return "ожидает отправки";try{const r=JSON.parse(row.v);return r.mid?"отправлено":r.error||"ожидает повторной отправки"}catch(e){return "ожидает проверки"}};
 return {sent,waiting,skipped,channel:status("launch:channel:photo"),chat:status("launch:chat"),errors:errors.slice(0,3),enabled:!!env.BOT_TOKEN&&env.DEV!=="1",reason:!env.BOT_TOKEN?"Не задан BOT_TOKEN":env.DEV==="1"?"На сервере включён DEV=1":""};
}

let recruitMediaBusy=false;
async function recruitComms(env){
 if(recruitMediaBusy||!env.BOT_TOKEN||env.DEV==="1")return;const C=await recruitCfg(env),now=Date.now();if(now<C.start||now>=C.end||C.start>=C.end)return;
 recruitMediaBusy=true;
 try{
  const waves=[{id:"launch",at:C.start,until:C.end,text:recruitText},
   {id:"2030",at:Date.UTC(2026,10,20,17,30),until:Date.UTC(2026,10,20,18),text:"⏳ До конца конкурса приглашений осталось 3,5 часа!\n\n"+recruitText},
   {id:"2300",at:Date.UTC(2026,10,20,20),until:Date.UTC(2026,10,20,20,30),text:"🔥 Последний час «Призыва Эпох»! Успей пригласить друзей и проверить выполнение условий.\n\n"+recruitText}];
  for(const W of waves){if(W.at<C.start||now<W.at||now>=W.until)continue;
   await recruitSend(env,W.id+":channel"+(W.id==="launch"?":photo":""),env.CHANNEL||CHANNEL,W.text,W.id==="launch");
   await recruitSend(env,W.id+":chat",env.CHAT||CHAT,W.text);
   const prefix=birthdayKey("recruit:"+W.id+":dm:"),retry=(await env.DB.prepare("SELECT k FROM kv WHERE k LIKE ? AND json_extract(v,'$.mid') IS NULL AND COALESCE(json_extract(v,'$.terminal'),0)=0 AND COALESCE(json_extract(v,'$.nextTry'),0)<=? AND COALESCE(json_extract(v,'$.lockedUntil'),0)<=? ORDER BY k LIMIT 10").bind(prefix+"%",now,now).all()).results;
   for(const row of retry){const uid=Number(row.k.slice(prefix.length));if(!Number.isSafeInteger(uid)||uid<=0)continue;
    const allowed=await env.DB.prepare("SELECT 1 FROM users WHERE id=? AND pm=1 AND banned=0").bind(uid).first();
    if(allowed)await recruitSend(env,W.id+":dm:"+uid,uid,W.text);else{const value=await kvGet(env,row.k)||{};if(!value.mid)await kvSet(env,row.k,{...value,terminal:true,error:"Уведомления выключены"})}
   }
   const key="recruit-dm-v2:"+RECRUIT.id+":"+W.id,state=await kvGet(env,key)||{after:0,done:false};if(state.done)continue;
   const {results}=await env.DB.prepare("SELECT id FROM users WHERE pm=1 AND banned=0 AND id>? ORDER BY id LIMIT 15").bind(state.after).all();
   for(const u of results){await recruitSend(env,W.id+":dm:"+u.id,u.id,W.text);state.after=u.id;await kvSet(env,key,state)}
   if(results.length<15){state.done=true;await kvSet(env,key,state)}
  }
 }finally{recruitMediaBusy=false}
}

const riftReleaseText="🧩 СТРАЖИ РАЗЛОМА — НОВЫЕ ПОЛОВИНКИ!\n\n15 новых составных воинов в стиле «Воинов Эпох». Собери левую и правую половинки одного героя — получишь целую карту.\n\n✨ Общий шанс серии — до 0,05% на обычное открытие (примерно 1 на 2000). Гарантированные открытия и уже выпавшие особые награды не заменяются. Массовые открытия участвуют по каждой карте.\n\n◧ Левая — 90%, ◨ правая — 10% среди половинок обычных открытий, пока есть тираж. По 50 обычных правых на героя на весь мир, плюс уникальные ошибки печати. В Сундуке Разлома — 3 части, правая 1% на каждую. Купить целого Стража напрямую нельзя.\n\n💰 Базовая оценка без бонусов: левая 36–60 тыс., правая 180–300 тыс., целая 600 тыс.–1 млн монет. Красивый номер и другие бонусы повышают оценку; цену сделки выбирают игроки.\n\nСмотри Сокровищница → Составные. Половинки можно обменивать и продавать. Кто первым соберёт Стража?";
async function riftReleaseTick(env){
 if(!env.BOT_TOKEN||env.DEV==="1"||await kvGet(env,"rift-release-20261120"))return;
 const base="https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/assets/";
 const channel=await recruitSend(env,"rift-release-20261120:channel",env.CHANNEL||CHANNEL,riftReleaseText,base+"rift-release.jpg");
 const chat=await recruitSend(env,"rift-release-20261120:chat",env.CHAT||CHAT,riftReleaseText,base+"rift-release.jpg");
 if(channel&&chat)await kvSet(env,"rift-release-20261120",{at:Date.now()});
}

const relicReleaseText="✨ ЗАБЫТЫЕ ЭПОХИ УЖЕ В ИГРЕ!\n\n10 совершенно новых мегаредких героев.\n\nХроностраж · Пепельный Кузнец · Судья Бездны · Нулевая Императрица · Жрица Затмения · Астромант · Обсидиановый Хан · Стеклянный Адмирал · Безликий Летописец · Звёздный Ловчий.\n\nОбщий шанс серии — 0,001% на обычное открытие, примерно 1 на 100 000. Шанс каждого героя — 0,0001%, примерно 1 на миллион. В массовом открытии участвует каждая карточка отдельно. Каждое открытие — независимый розыгрыш.\n\nРедкий бонус из этой серии теперь есть и в карточных сундуках — обычные награды сохраняются.\n\nСмотри всех героев в игре — Энциклопедия → Особые карты → Забытые Эпохи. Кто первым пополнит коллекцию?";
async function relicReleasePhoto(env,kind,chat,photo){
 const id="relic-release:"+kind,artKey="relic-image-art2:"+kind,state=await kvGet(env,artKey);
 if(state?.done)return true;if(state?.nextTry>Date.now())return false;
 const previous=await kvGet(env,birthdayKey("recruit:"+id));let sent=false,error="";
 if(previous?.mid){
  let result;try{result=await tgApi(env,"editMessageMedia",{chat_id:chat,message_id:previous.mid,media:{type:"photo",media:photo,caption:relicReleaseText},reply_markup:birthdayButton})}catch(e){result={ok:false,description:"network"}}
  sent=result.ok||/message is not modified/i.test(result.description||"");error=result.description||"Telegram не подтвердил обновление картинки";
  if(!sent&&result.error_code===400&&/message to edit not found|message can't be edited/i.test(error))sent=await recruitSend(env,id+":art2",chat,relicReleaseText,photo);
  if(!sent){await kvSet(env,artKey,{nextTry:Date.now()+Math.max(30,result.parameters?.retry_after||0)*1000,error});return false}
 }else sent=await recruitSend(env,id,chat,relicReleaseText,photo);
 if(sent)await kvSet(env,artKey,{done:true});return sent;
}
async function relicReleaseTick(env){
 if(!env.BOT_TOKEN||env.DEV==="1"||await cached("relic-release-art2",60000,()=>kvGet(env,"relic-release-20261120-art2")))return;
 const base="https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/assets/";
 const channel=await relicReleasePhoto(env,"channel",env.CHANNEL||CHANNEL,base+"relics-channel.jpg");
 const chat=await relicReleasePhoto(env,"chat",env.CHAT||CHAT,base+"relics-chat.jpg");
 if(channel&&chat)await kvSet(env,"relic-release-20261120-art2",1);
}
const SON_RELEASE_TEXT="⚔️ КАРТА ДНЯ: СЫН СЁГУНА!\n\nДо 01:00 по Минску доступны 2 анимированные «Ошибки печати»: одна за 3311 ⭐ (№ 111112), вторая — только из Особого прокрута, с отдельным красивым номером. Покупка не закрывает шанс выбить вторую карту.\n\n🎴 Оценка каждой — 1 311 111 🪙\n🎰 Шанс в Особом прокруте до 00:00 — 0,3%. С 00:00 до 01:00 первый Особый прокрут гарантированно выбьет вторую карту, если её ещё не выбили.\n\nПосле 01:00 событие завершится.\n\n👉 @VoinyEpohBot";
const ZEUS_DAY_MAIL={
  id:"zeus-day-20261123-dm",
  at:Date.UTC(2026,10,23,14,30),until:Date.UTC(2026,10,23,20,30),
  photo:"assets/day-zeus.jpg",btn:"⚡ Открыть карту дня",
  url:"https://t.me/VoinyEpohBot?startapp=dayzeus",
  dm:`⚡ КАРТА ДНЯ — ЗЕВС!

Сегодня, 23 ноября, с 17:30 до 23:30 по Минску в «Воинах Эпох» доступен Зевс — мифическая «Ошибка печати» с анимированной молнией. Оценка карты — 9 999 999 монет.

🔥 Всего два экземпляра. Один можно купить за 3999 ⭐, второй — выбить в Особом прокруте. Покупка первого экземпляра не влияет на выпадение второго.

🎁 Если до 23:30 Зевса никто не выбьет, разыграем второй экземпляр. В розыгрыш попадут игроки, которые сделали 21 или больше зачтённых Особых прокрутов. Если никто не достигнет порога, участвуют все, кто сделал хотя бы один зачтённый Особый прокрут. У каждого участника розыгрыша равный шанс.

Учитываются прокруты с момента включения розыгрыша. Карта автоматически появится в коллекции победителя, а бот пришлёт сообщение.

👉 @VoinyEpohBot → «Карта дня»`
};
let zeusDayMailBusy=false;
async function zeusDayMailTick(env){
  const now=Date.now();
  if(zeusDayMailBusy||now<ZEUS_DAY_MAIL.at||now>=ZEUS_DAY_MAIL.until)return;
  zeusDayMailBusy=true;
  try{await blastRun(env,ZEUS_DAY_MAIL)}finally{zeusDayMailBusy=false}
}
const ZEUS_ENTRY_PREFIX="zeus-day-20261123:spin:";
const HADES_RAFFLE={
  start:Date.UTC(2026,10,29,21),expires:Date.UTC(2026,10,30,2),length:600000,
  key:"hades-20261129:raffle-start",draw:"hades-20261129:raffle-draw",award:"hades-20261129:raffle-award",entries:"hades-20261129:entry:"
};
let hadesTickBusy=false,hadesTickDone=false;
async function hadesRaffleRound(env,now){
  const R=HADES_RAFFLE;
  if(now<R.start)return null;
  const round=await kvGet(env,R.key);
  if(round||now>=R.expires)return round;
  await xhLoad(env,1);
  const h=DAY_SLOTS.find(id=>dayEdition(id)===HADES_DAY);
  if(h==null)return null;
  const won=await env.DB.prepare("SELECT 1 FROM cards WHERE h=? AND how='dspin' AND created>=? AND created<? LIMIT 1")
    .bind(h,Date.UTC(2026,10,29,15),R.start).first();
  const claimed=await kvGet(env,"dc:claimed:"+h+":dspin");
  const roundData=won||claimed?.t>=Date.UTC(2026,10,29,15)&&claimed.t<R.start ? {skipped:true} : {h,end:now+R.length};
  await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(R.key,JSON.stringify(roundData)).run();
  return kvGet(env,R.key);
}
async function hadesRaffleApi(env,me,action,p){
  const R=HADES_RAFFLE,now=Date.now(),round=await hadesRaffleRound(env,now);
  if(action==="hades_join"){
    if(!round?.end||now>=round.end)fail("Приём заявок завершён");
    const user=await env.DB.prepare("SELECT nick,nick_key,banned FROM users WHERE id=?").bind(me.id).first();
    const nick=String(p.nick||"").trim().replace(/^@/,"").replace(/\s+/g,"_");
    if(!user?.nick||user.banned||!nick||nickKey(nick)!==user.nick_key)fail("Введи свой текущий ник в игре");
    await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(R.entries+me.id,JSON.stringify({nick:user.nick,at:now})).run();
  }
  if(!round?.end)return {now};
  const [entry,award,draw]=await Promise.all([kvGet(env,R.entries+me.id),kvGet(env,R.award),kvGet(env,R.draw)]);
  return {now,end:round.end,joined:!!entry,winner:award?.nick||null,empty:!!draw&&!draw.uid};
}
async function hadesRaffleTick(env){
  if(hadesTickBusy||hadesTickDone||Date.now()<HADES_RAFFLE.start)return;
  hadesTickBusy=true;
  try{
    const now=Date.now(),R=HADES_RAFFLE,round=await hadesRaffleRound(env,now);
    if(!round?.end){if(round?.skipped||now>=R.expires)hadesTickDone=true;return}
    const notifyOn=!!env.BOT_TOKEN&&env.DEV!=="1";
    if(now<round.end){
      if(!notifyOn)return;
      const end=new Intl.DateTimeFormat("ru-RU",{timeZone:"Europe/Minsk",hour:"2-digit",minute:"2-digit",second:"2-digit"}).format(round.end);
      const msg="🔥 Разыгрываем одного Аида — «Ошибка печати»!\n\nОткрой игру, найди плашку «Розыгрыш Аида» и введи свой игровой ник до "+end+" по Минску. Один аккаунт — одна заявка. Победителя определит игра сразу после закрытия приёма.";
      await Promise.all([recruitSend(env,R.key+":channel",env.CHANNEL||CHANNEL,msg),recruitSend(env,R.key+":chat",env.CHAT||CHAT,msg)]);
      return;
    }
    let draw=await kvGet(env,R.draw);
    if(!draw){
      const picked=await env.DB.prepare("SELECT u.id,u.nick FROM kv k JOIN users u ON u.id=CAST(substr(k.k,?) AS INTEGER) WHERE k.k LIKE ? AND u.banned=0 AND json_extract(k.v,'$.at')<? ORDER BY RANDOM() LIMIT 1")
        .bind(R.entries.length+1,R.entries+"%",round.end).first();
      await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(R.draw,JSON.stringify(picked||{uid:0})).run();
      draw=await kvGet(env,R.draw);
    }
    if(!draw?.id){hadesTickDone=true;return}
    let award=await kvGet(env,R.award);
    if(!award){
      try{await doAction(env,{id:draw.id,name:draw.nick},"hades_raffle",{h:round.h},{hadesRaffle:true})}
      catch(e){if(!await kvGet(env,R.award))throw e}
      award=await kvGet(env,R.award);
    }
    if(!award)return;
    if(!notifyOn){hadesTickDone=true;return}
    const result="🔥 Аид достаётся игроку "+award.nick+"! Карта «Ошибка печати» №"+award.sn+" уже в коллекции победителя.";
    const sent=await Promise.all([recruitSend(env,R.draw+":channel",env.CHANNEL||CHANNEL,result),recruitSend(env,R.draw+":chat",env.CHAT||CHAT,result)]);
    hadesTickDone=sent.every(Boolean);
  }finally{hadesTickBusy=false}
}

let zeusRaffleBusy=false;
async function zeusRaffleTick(env){
  if(zeusRaffleBusy||Date.now()<ZEUS_DAY.end+5000)return;
  zeusRaffleBusy=true;
  try{
    if(await kvGet(env,"zeus-day-20261123:raffle-done"))return;
    await xhLoad(env,1);
    const h=DAY_SLOTS.find(id=>dayEdition(id)===ZEUS_DAY);
    if(h==null)return;
    const claimKey="dc:claimed:"+h+":dspin";
    let claim=await kvGet(env,claimKey);
    if(!claim){
      const existing=await env.DB.prepare("SELECT 1 FROM cards WHERE h=? AND how='dspin' LIMIT 1").bind(h).first();
      if(existing){await kvSet(env,"zeus-day-20261123:raffle-done",{natural:true});return}
      const eligible=(await env.DB.prepare(
        "SELECT u.id,COALESCE(u.nick,u.name,'Игрок') AS name,CAST(k.v AS INTEGER) AS spins FROM kv k JOIN users u ON u.id=CAST(substr(k.k,?) AS INTEGER) WHERE k.k LIKE ? AND u.banned=0 AND CAST(k.v AS INTEGER)>0"
      ).bind(ZEUS_ENTRY_PREFIX.length+1,ZEUS_ENTRY_PREFIX+"%").all()).results;
      if(!eligible.length){await kvSet(env,"zeus-day-20261123:raffle-done",{entrants:0});return}
      const qualified=eligible.filter(x=>x.spins>20),pool=qualified.length?qualified:eligible;
      const random=new Uint32Array(1),limit=Math.floor(2**32/pool.length)*pool.length;
      do{crypto.getRandomValues(random)}while(random[0]>=limit);
      const winner=pool[random[0]%pool.length];
      try{await doAction(env,winner,"zeus_raffle",{h},{zeusRaffle:true})}
      catch(e){if(!await kvGet(env,claimKey))throw e}
      claim=await kvGet(env,claimKey);
      if(!claim)return;
    }
    if(claim.raffle){
      if(!env.BOT_TOKEN||env.DEV==="1")return;
      const sent=await recruitSend(env,"zeus-day-20261123:winner",claim.uid,
        "⚡ Ты выиграл Зевса в резервном розыгрыше карты дня! Ошибка печати №"+claim.sn+" уже в твоей коллекции.");
      if(!sent)return;
    }
    await kvSet(env,"zeus-day-20261123:raffle-done",{uid:claim.uid,raffle:!!claim.raffle});
  }finally{zeusRaffleBusy=false}
}
async function sonReleaseTick(env){const now=Date.now(),at=Date.UTC(2026,10,22,18),until=Date.UTC(2026,10,22,22);
 if(!env.BOT_TOKEN||env.DEV==="1"||now<at||now>=until)return;
 const chan=env.CHANNEL||CHANNEL,photo="https://raw.githubusercontent.com/prostovladon-prog/kruti-kvartiru-/main/assets/day-son-shogun.jpg?v=2";
 if(!(await recruitSend(env,"son-shogun-20261122:channel",chan,SON_RELEASE_TEXT,photo)))return;
 if(await kvGet(env,"son-shogun-20261122:corrected"))return;
 const sent=await kvGet(env,birthdayKey("recruit:son-shogun-20261122:channel"));if(!sent?.mid)return;
 let r=await tgApi(env,"editMessageMedia",{chat_id:chan,message_id:sent.mid,media:{type:"photo",media:photo,caption:SON_RELEASE_TEXT},reply_markup:birthdayButton});
 if(!r?.ok&&/message is not modified/i.test(r?.description||""))r={ok:true};
 if(!r?.ok){await tgApi(env,"editMessageCaption",{chat_id:chan,message_id:sent.mid,caption:SON_RELEASE_TEXT,reply_markup:birthdayButton});
   if(await recruitSend(env,"son-shogun-20261122:correction",chan,SON_RELEASE_TEXT,photo))r={ok:true}}
 if(r?.ok)await kvSet(env,"son-shogun-20261122:corrected",1);
}

export default {
  async tick(env){await ensureSchema(env);if(await maintenance(env))return;fpBlast(env).catch(e=>console.error("forbidden print blast",e));gateTick(env).catch(e=>console.error("gate tick",e));sealPay(env).catch(e=>console.error("seal prizes",e));sealPosts(env).catch(e=>console.error("seal posts",e));huntTick(env).catch(e=>console.error("ice hunt",e));smithTick(env).catch(e=>console.error("smith tick",e));ref20CheckTick(env).catch(e=>console.error("ref20 check",e));ref20SendTick(env).catch(e=>console.error("ref20 send",e));hadesRaffleTick(env).catch(e=>console.error("hades raffle",e));epochRiftPostTick(env).catch(e=>console.error("epoch rift post",e));epochRiftRaceTick(env).catch(e=>console.error("epoch rift race",e));try{await evAnnounce(env)}catch(e){console.error('evpost',e)}try{await towerLaunchTick(env)}catch(e){console.error('tower launch',e)}try{await friendContestPostsTick(env)}catch(e){console.error('friend contest posts',e)}try{await arnTick(env)}catch(e){console.error('arena',e)}try{await arnPostsTick(env)}catch(e){console.error('arena posts',e)}try{await towerReactTick(env)}catch(e){console.error('tower reactions',e)}try{await evRewardTick(env)}catch(e){console.error('evreward',e)}try{await evSettle(env)}catch(e){console.error('evsettle',e)}try{await comebackTick(env)}catch(e){console.error("comeback",e)}try{await riftReleaseTick(env)}catch(e){console.error("rift release",e)}try{await relicReleaseTick(env)}catch(e){console.error("relic release",e)}try{await sonReleaseTick(env)}catch(e){console.error("son release",e)}try{await recruitComms(env)}catch(e){console.error("recruit media",e)}try{await recruitTick(env)}catch(e){console.error("recruit",e)}try{await birthdayQuizTick(env)}catch(e){console.error("birthday quiz",e)}try{await birthdayPrintTick(env)}catch(e){console.error("birthday prints",e)}try{await birthdayMediaTick(env)}catch(e){console.error("birthday media",e)}try{await admGrants(env)}catch(e){console.error("grants",e)}try{await catSnFix(env)}catch(e){console.error("catsn",e)}try{await blast2Tick(env)}catch(e){console.error("blast2",e)}/* fire30Tick was removed; reaction updates are handled by fire30React. */try{await dcAnnTick(env)}catch(e){console.error("dca",e)}try{await dcLiveTick(env)}catch(e){console.error("dcl",e)}try{await fun18Tick(env)}catch(e){console.error("f18",e)}try{await react4Tick(env)}catch(e){console.error("react4",e)}try{await upd18Tick(env)}catch(e){console.error("u18",e)}try{await p200nTick(env)}catch(e){console.error("p2n",e)}try{await abnTick(env)}catch(e){console.error("abn",e)}try{if(!(await kvGet(env,"drfix1811"))){await kvSet(env,"drfix1811",1);const L=(await env.DB.prepare("SELECT id,stats FROM cards WHERE h=104").all()).results;const M=[1,.86,.86,.72,.79];for(const c of L){const st=JSON.parse(c.stats).map((v,i)=>Math.round(v*M[i]));await env.DB.prepare("UPDATE cards SET stats=? WHERE id=?").bind(JSON.stringify(st),c.id).run()}console.log("drfix: Дракула ослаблен",L.length)}}catch(e){console.error("drfix",e)}try{const k=Math.floor(Date.now()/6e5);if(k!==mapFixK){mapFixK=k;const r=await env.DB.prepare("UPDATE cards SET away=0,dest=NULL WHERE dest LIKE 'map:%' AND NOT EXISTS(SELECT 1 FROM map_reg r WHERE r.card=cards.id)").run();if(r.meta&&r.meta.changes)console.log("mapfix: освобождено карточек",r.meta.changes)}}catch(e){console.error("mapfix",e)}try{await st3xTick(env)}catch(e){console.error("st3x",e)}try{await pmFixTick(env)}catch(e){console.error("pmfix",e)}try{await vcBlastTick(env)}catch(e){console.error("vcb",e)}try{await vcCancel(env)}catch(e){console.error("vcc",e)}try{await casBlastTick(env)}catch(e){console.error("casb",e)}try{await k2000Tick(env)}catch(e){console.error("k2000",e)}try{await p250Tick(env)}catch(e){console.error("p250",e)}try{await p150Tick(env)}catch(e){console.error("p150",e)}try{await trackSeed(env)}catch(e){console.error("trk",e)}try{await nochSeed(env)}catch(e){console.error("noch",e)}try{await banOnce(env)}catch(e){console.error("ban",e)}try{await d2Tick(env)}catch(e){console.error("d2",e)}try{await f3Tick(env)}catch(e){console.error("f3",e)}try{await koloTick(env)}catch(e){console.error("kolo",e)}try{await pollSeed(env)}catch(e){console.error("pollseed",e)}try{await upTick(env)}catch(e){console.error("upv",e)}try{await up2Tick(env)}catch(e){console.error("upv2",e)}try{await n2Tick(env)}catch(e){console.error("n2",e)}try{await kotNerf(env)}catch(e){console.error("kot",e)}try{await cwTick(env)}catch(e){console.error("cw",e)}try{await p300Tick(env)}catch(e){console.error("p300",e)}try{await ftAuto(env)}catch(e){console.error("ftauto",e)}try{await profileContestTick(env)}catch(e){console.error("profile contest",e)}try{await tkFinish(env,TK_OLD);await tkFinish(env,WBE)}catch(e){console.error("tkfin",e)}try{await lotTick(env)}catch(e){console.error("lot",e)}try{await blastLotTick(env)}catch(e){console.error("blot",e)}try{await chPostOnce(env)}catch(e){console.error("chpost",e)}try{await p200Tick(env)}catch(e){console.error("p200",e)}try{await dgaWeekTick(env)}catch(e){console.error("dgaw",e)}try{await kingTick(env)}catch(e){console.error("king",e)}try{await ref3Tick(env)}catch(e){console.error("ref3",e)}try{await dmBlast(env)}catch(e){console.error("dmb",e)}await tourTick(env);try{await chalTick(env)}catch(e){console.error("chal",e)}try{await fixTsar(env)}catch(e){console.error("fix",e)}try{await resendWinners(env)}catch(e){console.error("rsw",e)}try{await payTick(env)}catch(e){console.error("pay",e)}try{await lotBlast(env)}catch(e){console.error("blast",e)}try{await updBlast(env)}catch(e){console.error("upd",e)}try{await cbTick(env)}catch(e){console.error("cb",e)}try{await clanWeekTick(env)}catch(e){console.error("clanw",e)}try{await dtopTick(env)}catch(e){console.error("dtop",e)}try{await rkFix202612(env).then(()=>rkSeasonTick(env)).catch(e=>console.error("rkseason",e));rkTick(env);await rkSeasonTick(env)}catch(e){console.error("rk",e)}try{await aucTick(env)}catch(e){console.error("auc",e)}try{await ttkTick(env)}catch(e){console.error("ttk",e)}try{await kn26Tick(env)}catch(e){console.error("kn26",e)}try{await knHonorWeekTick(env)}catch(e){console.error("knhon",e)}try{await keeperFixTick(env)}catch(e){console.error("keeperfix",e)}},
  async scheduled(event,env,ctx){ctx.waitUntil(reminders(env).catch(e=>console.error("reminders",e)))},
  async fetch(req,env){try{const resp=await handle(req,env);try{await tkAfter(req,env,resp)}catch(e){console.error("tk",e)}return resp}catch(e){console.error("fatal "+String(e&&e.stack||e).replace(/data:text\/javascript;base64,[A-Za-z0-9+\/=]+/g,"worker.js").slice(0,700));return J({ok:false,err:"Сервер перегружен, попробуй через минуту"},503)}}
};

/* ---------- пост в канал ровно в 08:00 (первый час после старта) ---------- */
const EV_POST = {
  img: "event-assets/card-farm-2026-11-24.png",
  text:
    "🏛 ПОКОЛЕНИЕ ЭПОХ — большой ивент\n\n" +
    "24 ноября в 08:00 Эпохи треснули. Три недели, три акта: строим Врата, ведём караван, закрываем Разлом.\n\n" +
    "⚔️ Фарм карт снова доступен: если живой соперник не нашёлся, выйдет бот с воином близкой редкости. Победа — его карта, если есть место; поражение — твоя карта сгорает. Для поиска живых игроков включи ставки.\n\n" +
    "⚒ Стройка — сегменты Огня, Льда, Бури и Яда. Вклад монетами и осколками.\n" +
    "🗺 Поход — 12 узлов, общий урон, кворум 5 игроков.\n" +
    "🐉 Дракон везёт караван и бьёт по узлам.\n" +
    "💠 Гемы решают стихию узла: совпал — ×1.4 урона.\n" +
    "🛡 Клан растит силу, одиночки идут «Вольным знаменем».\n\n" +
    "За каждую веху — сундук. На 12-м узле — Сундук Империи.\n" +
    "Донат не ускоряет сезон: дневные лимиты и потолок клана.\n\n" +
    "👉 @VoinyEpohBot"
};
/* Одноразовый анонс Башни: пост с постером в канал и paced DM активным пользователям. */
const TOWER_LAUNCH={
  id:"tower-launch-20261125",
  on:true,
  at:Date.UTC(2026,10,25,5),          // 25.11.2026, 08:00 Minsk
  window:2*36e5,                      // если сервер обновят с опозданием — стартовать до 10:00
  photo:"event-assets/tower-launch-2026-11-25.png",
  btn:"🏰 Открыть Башню",
  url:PAGE+"?tower=1",
  chan:"🏰 БАШНЯ ИСПЫТАНИЙ ОТКРЫТА!\n\nСобери отряд из 3 настоящих карт и пройди 5 этажей. Каждый день — 2 бесплатных забега; VIP/Пропуск даёт третий.\n\n🛡 Карты не теряются. 🎴 Прокрутки не тратятся. 💠 Монет в Башне нет — только осколки, прокрутки, опыт и печати.\n\nНа 5-м этаже — печати и шанс получить карту. 6 печатей можно обменять на легендарного «Хранителя Башни».\n\n🏆 По воскресеньям топ-6 сражается в живом турнире. Победитель получает уникальную карту «Ошибка печати».\n\nЗайди в игру → «Ещё» → «Башня». Полные правила и ответы — внутри режима.\n\n⚔️ Башня ждёт!",
  dm:"🏰 Башня испытаний открыта!\n\nСобери отряд из 3 настоящих карт и пройди 5 этажей. У тебя 2 бесплатных забега каждый день (3 с VIP/Пропуском). Карты не теряются, прокрутки не тратятся.\n\nПо воскресеньям — живой турнир топ-6, зрители и уникальная карта чемпиона.\n\nОткрой «Ещё» → «Башня» — правила и ответы уже внутри."
};
let towerLaunchBusy=false;
async function towerLaunchTick(env){
  const now=Date.now();if(!TOWER_LAUNCH.on||towerLaunchBusy||now<TOWER_LAUNCH.at)return;
  const current=await kvGet(env,"blast:"+TOWER_LAUNCH.id);
  if(!current&&now>TOWER_LAUNCH.at+TOWER_LAUNCH.window)return;
  if(current&&current.done&&current.ch)return;
  towerLaunchBusy=true;try{await blastRun(env,TOWER_LAUNCH)}finally{towerLaunchBusy=false}
}
async function evAnnounce(env) {
  const now = Date.now();
  if (now < EV.start || now > EV.start + 36e5) return;      // шлём только в первый час
  if (await kvGet(env, "ev_posted:" + EV.id)) return;
  const tryAt = (await kvGet(env, "ev_post_try")) || 0;     // не чаще одной попытки в минуту
  if (now - tryAt < 60e3) return;
  await kvSet(env, "ev_post_try", now);
  try {
    const ok = await chanSend(env, { chan: CHANNEL }, { text: EV_POST.text, photo: 1 }, EV_POST.img);
    if (ok) await kvSet(env, "ev_posted:" + EV.id, 1);
  } catch (e) { console.error("evpost", e); }
}

function epochRiftVote(votes, options) {
  const counts = Array(options).fill(0);
  for (const vote of Object.values(votes)) counts[vote]++;
  return {counts, winner: counts.indexOf(Math.max(...counts))};
}

function epochRiftFinalUntil(run) {
  return Math.min(run.finalAt + EPOCH_RIFT.dayMs, run.start + EPOCH_RIFT.days * EPOCH_RIFT.dayMs);
}

function epochRiftPhase(run, now) {
  if (!run) return "signup";
  if (now < run.start + EPOCH_RIFT.dayMs) return "route";
  if (run.finished) return "done";
  if (run.finalAt && now >= epochRiftFinalUntil(run) && !epochRiftVote(run.finalVotes, 2).winner) return "done";
  if (now >= run.start + EPOCH_RIFT.days * EPOCH_RIFT.dayMs) return "ended";
  if (run.finalAt && now < epochRiftFinalUntil(run)) return "final";
  return now < run.next ? "wait" : "work";
}

const ER_QUICK = 10;                  // столько голосов — и поход стартует сразу, без ожидания суток
const ER_INV = {stage:2, need:3};      // на «Переправе» клан должен привести 3 новых игроков
async function epochRiftRefs(env, run) {
  if (!run?.roster?.length) return 0;
  const r = await env.DB.prepare("SELECT COALESCE(SUM(refs),0) AS n FROM users WHERE id IN (" + run.roster.map(() => "?").join(",") + ")").bind(...run.roster).first();
  return +(r?.n || 0);
}
function epochRiftAdvance(run, now, period) {
  run.stageAt = {...run.stageAt};
  if (run.stage === 6) { run.finished = now; run.stageAt[7] = now; return; }
  run.stage++;
  run.stageAt[run.stage] = now;
  run.tasks = [0,0,0];
  run.next = run.start + (period + 1) * EPOCH_RIFT.dayMs;
  if (run.stage === 6) run.finalAt = now;
}

function epochRiftGoals(run) {
  // Команда — не меньше 40% состава, чтобы малым числом голосов не облегчить поход.
  // На человека 3 очка за задание на 1-м этапе и +0,4 за каждый следующий: каждый участник тратит большую часть дневных попыток.
  const team = Math.max(1, Object.keys(run.votes).length, Math.ceil((run.roster?.length || 0) * 0.4));
  const base = Math.ceil(team * (3 + run.stage * 0.4));
  return run.stage >= 3 && run.stage <= 5 ? [base+1,base+2,base+3] : [base,base,base];
}


/* 🏆 Гонка кланов «Раскола эпох»: кто дальше прошёл. Честная гонка — призы только кланам без платной помощи. */
const ER_RACE = {
  id:"er-race-1",
  mid:Date.UTC(2026,11,6,17,0),     // 06.12 20:00 Минск — промежуточная таблица в канал
  end:Date.UTC(2026,11,13,19,0),    // 13.12 22:00 Минск — итоги и призы
  prizes:[["legend","royal"],["royal"],["warrior","small"]]
};
function epochRiftScore(run) {
  if (run.finished) return 7;
  const goals = epochRiftGoals(run), sum = goals.reduce((a, b) => a + b, 0) || 1;
  return run.stage + Math.min(.99, run.tasks.reduce((a, b, i) => a + Math.min(b, goals[i]), 0) / sum);
}
let erTopCache = null;
async function epochRiftTop(env, fresh) {
  const now = Date.now();
  if (!fresh && erTopCache && now - erTopCache.t < 60000) return erTopCache.list;
  const rows = (await env.DB.prepare("SELECT k,v FROM kv WHERE k>=? AND k<?").bind("epoch-rift:run:1:", "epoch-rift:run:1;").all()).results || [];
  const list = [];
  for (const r of rows) {
    let run; try { run = JSON.parse(r.v); } catch (e) { continue; }
    if (!run?.go && now < run.start + EPOCH_RIFT.dayMs) continue;     // ещё выбирают путь
    if (run.start > ER_RACE.end) continue;
    const clan = +r.k.split(":").pop();
    const score = epochRiftScore(run);
    const at = run.finished || run.stageAt?.[run.stage] || run.go || run.start + EPOCH_RIFT.dayMs;
    list.push({clan, score, at, stage:run.stage, finished:!!run.finished, assisted:!!run.assisted,
      route:epochRiftVote(run.votes, 3).winner, team:run.roster.length, run});
  }
  list.sort((a, b) => b.score - a.score || a.at - b.at || a.clan - b.clan);
  if (list.length) {
    const ids = list.slice(0, 60).map(x => x.clan);
    const names = (await env.DB.prepare("SELECT id,name FROM clans WHERE id IN (" + ids.map(() => "?").join(",") + ")").bind(...ids).all()).results || [];
    for (const x of list) x.name = names.find(n => n.id === x.clan)?.name || "Клан №" + x.clan;
  }
  erTopCache = {t:now, list};
  return list;
}
async function epochRiftTopView(env, clan) {
  const list = await epochRiftTop(env), out = x => ({clan:x.clan, name:x.name, stage:x.stage, finished:x.finished, score:Math.floor(x.score * 100) / 100,
    pct:Math.round((x.score - Math.floor(x.score)) * 100), assisted:x.assisted, route:x.route, team:x.team, me:x.clan === clan});
  const i = list.findIndex(x => x.clan === clan);
  let fair = 0; const fairPlace = {}; for (const x of list) if (!x.assisted) fairPlace[x.clan] = ++fair;
  return {list:list.slice(0, 20).map(x => ({...out(x), place:fairPlace[x.clan] || 0})), mine:i >= 0 ? {...out(list[i]), pos:i + 1, place:fairPlace[clan] || 0} : null,
    total:list.length, end:ER_RACE.end, mid:ER_RACE.mid, prizes:ER_RACE.prizes.map(a => a.map(k => SHOP[k].n)), min:EPOCH_RIFT.minimum};
}
async function kvClaim(env, k) {
  const r = await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(k, JSON.stringify({t:Date.now()})).run();
  return r.meta.changes === 1;
}
const ER_STAGE_IC = ["🔭","🎒","🌉","🚩","💎","🐉","👑","🏁"];
function epochRiftTopText(list, n) {
  return list.slice(0, n).map((x, i) => (["🥇","🥈","🥉"][i] || (i + 1) + ".") + " «" + x.name + "» — " +
    (x.finished ? "🏁 поход пройден" : ER_STAGE_IC[x.stage] + " " + EPOCH_RIFT.stages[x.stage])).join("\n");
}
async function epochRiftRaceTick(env) {
  const now = Date.now();
  if (now < ER_RACE.mid) return;
  const ch = env.CHANNEL || CHANNEL;
  if (now < ER_RACE.mid + 6 * 36e5 && await kvClaim(env, ER_RACE.id + ":mid")) {
    const fair = (await epochRiftTop(env, true)).filter(x => !x.assisted);
    if (fair.length) await tgApi(env, "sendPhoto", {chat_id:ch, photo:PAGE + "event-assets/epoch-rift-first.png?v=1",
      caption:"🏆 ГОНКА КЛАНОВ · РАСКОЛ ЭПОХ\n\nНеделя до финиша! Вот кто сейчас впереди:\n\n" + epochRiftTopText(fair, 5) +
        "\n\n13 декабря в 22:00 по Минску лучшие три клана получат сундуки — каждому участнику с вкладом от " + EPOCH_RIFT.minimum + " очков.\n🥇 Легендарный + Королевский · 🥈 Королевский · 🥉 Сундук воина + Малый\n\nВсё решают задания и подкрепление 👉 @VoinyEpohBot",
      reply_markup:{inline_keyboard:[[{text:"⚔️ В поход",url:"https://t.me/VoinyEpohBot?startapp=rift"}]]}});
  }
  if (now < ER_RACE.end || !(await kvClaim(env, ER_RACE.id + ":end"))) return;
  const fair = (await epochRiftTop(env, true)).filter(x => !x.assisted && x.score > 0);
  for (let i = 0; i < Math.min(3, fair.length); i++) {
    const x = fair[i];
    for (const uid of x.run.roster) {
      if ((x.run.players[uid]?.total || 0) < EPOCH_RIFT.minimum) continue;
      for (const item of ER_RACE.prizes[i]) {
        try { await doAction(env, {id:uid}, "prize_add", {item, pid:ER_RACE.id + ":" + item + ":" + uid, src:"Гонка кланов · Раскол эпох"}, {grant:true}); } catch (e) { console.error("er race prize", e?.message); }
      }
      notify(env, uid, "🏆 Гонка кланов «Раскола эпох» завершена! Твой клан «" + x.name + "» — " + (i + 1) + " место. Сундуки уже в призах 🎁", "🎁 Забрать", "https://t.me/VoinyEpohBot?startapp").catch(() => {});
    }
  }
  if (fair.length) await tgApi(env, "sendPhoto", {chat_id:ch, photo:PAGE + "event-assets/epoch-rift-first.png?v=1",
    caption:"🏁 ИТОГИ ГОНКИ КЛАНОВ · РАСКОЛ ЭПОХ\n\n" + epochRiftTopText(fair, 10) + "\n\nПризы выданы всем участникам трёх лучших кланов с вкладом от " + EPOCH_RIFT.minimum + " очков. Спасибо всем, кто шёл в поход! ⚔️\n\n👉 @VoinyEpohBot",
    reply_markup:{inline_keyboard:[[{text:"⚔️ Открыть игру",url:"https://t.me/VoinyEpohBot?startapp"}]]}});
}

let epochRiftPostBusy = false;
let epochRiftPostAfter = 0;

async function epochRiftPostTick(env) {
  const now = Date.now();
  if (!env.BOT_TOKEN || env.DEV === "1" || epochRiftPostBusy || now < epochRiftPostAfter) return;
  epochRiftPostBusy = true;
  epochRiftPostAfter = now + 60000;
  try {
    const row = await env.DB.prepare(
      "SELECT k,v FROM kv WHERE k>=? AND k<? AND json_extract(v,'$.next')<=? ORDER BY json_extract(v,'$.next'),k LIMIT 1"
    ).bind("epoch-rift:post:1:", "epoch-rift:post:1;", now).first();
    if (!row) return;
    const post = JSON.parse(row.v);
    const lease = JSON.stringify({...post, next:now + 120000});
    const leased = await env.DB.prepare("UPDATE kv SET v=? WHERE k=? AND v=?").bind(lease, row.k, row.v).run();
    if (!leased.meta.changes) return;
    const route = EPOCH_RIFT.routes[post.route];
    const name = (await env.DB.prepare("SELECT name FROM clans WHERE id=?").bind(post.clan).first())?.name || "Клан №" + post.clan;
    const job = (EPOCH_RIFT.stageJobs[post.stage] || route.jobs)[post.job];
    const response = await tgApi(env, "sendPhoto", {
      chat_id:env.CHANNEL || CHANNEL,
      photo:PAGE + "event-assets/epoch-rift-first.png?v=1",
      caption:"🏆 РАСКОЛ ЭПОХ\n\nКлан «" + name + "» первым закрыл задание «" + job + "»!\n" +
        "Маршрут — " + route.name + "\nЭтап — " + EPOCH_RIFT.stages[post.stage],
      reply_markup:{inline_keyboard:[[{text:"⚔️ Открыть игру",url:"https://t.me/VoinyEpohBot?startapp"}]]}
    });
    if (response.ok) epochRiftPostAfter = now + 20 * 60000;   // не чаще одного поста в 20 минут
    const attempts = (post.attempts || 0) + 1;
    const value = response.ok ? {...post,next:null,message:response.result?.message_id} :
      {...post,attempts,next:now + Math.max(60000 * Math.min(30, 2 ** Math.min(attempts, 5)), (+response.parameters?.retry_after || 0) * 1000)};
    await env.DB.prepare("UPDATE kv SET v=? WHERE k=? AND v=?").bind(JSON.stringify(value), row.k, lease).run();
  } finally {
    epochRiftPostBusy = false;
  }
}

function epochRiftEarned(run, player) {
  const total = player?.total || 0, stages = player?.stages || 0;
  return {
    personal:total >= EPOCH_RIFT.minimum,
    stage2:run?.stage >= 2 && !!(stages & (1 << 1)),
    stage4:run?.stage >= 4 && !!(stages & (1 << 3)),
    clan:total >= EPOCH_RIFT.minimum && !!run?.finalAt,
    elite:total >= EPOCH_RIFT.minimum && !!run?.finished && !!player?.elite
  };
}

function epochRiftLocks(run) {
  if (run.stage < 3 || run.stage > 5) return [false,false,false];
  const goals = epochRiftGoals(run);
  return [false,run.tasks[0] < Math.ceil(goals[0] / 2),run.tasks[1] < Math.ceil(goals[1] / 2)];
}

function epochRiftOfferScope(run, offer, now, job) {
  if (!run) return null;
  const phase = epochRiftPhase(run, now);
  const period = Math.floor((now - run.start) / EPOCH_RIFT.dayMs);
  if (offer.kind === "cache") {
    return !run.cache && run.stage >= 3 && period < EPOCH_RIFT.days && phase !== "ended" ? {stage:null,period:null,job:null} : null;
  }
  if (phase !== "work" || run.stage > 5 || run.aids?.[run.stage]) return null;
  const goals = epochRiftGoals(run), locks = epochRiftLocks(run);
  const target = offer.kind === "assault" ? job ?? run.tasks.findIndex((n,i) => !locks[i] && n < goals[i]) : null;
  if (target !== null && (![0,1,2].includes(target) || locks[target] || run.tasks[target] >= goals[target])) return null;
  return {stage:run.stage,period:offer.kind === "convoy" ? period : null,job:target};
}

async function epochRiftSponsorItem(env, uid, p, except) {
  const offer = EPOCH_RIFT.sponsor.find(x => x.id === p.offer);
  if (!offer) fail("Такой помощи нет");
  const clan = (await env.DB.prepare("SELECT clan FROM users WHERE id=?").bind(uid).first())?.clan;
  const run = clan && await kvGet(env,"epoch-rift:run:1:" + clan);
  const scope = epochRiftOfferScope(run,offer,Date.now(),except ? p.job : undefined);
  if (!run?.roster.includes(uid) || !scope || (except && (p.clan !== clan || p.stage !== scope.stage || p.period !== scope.period || p.job !== scope.job))) {
    fail("Условия похода изменились. Обнови экран и открой новый счёт");
  }
  const route = EPOCH_RIFT.routes[epochRiftVote(run.votes,3).winner];
  const objective = scope.job === null ? "" : " Задание: " + (EPOCH_RIFT.stageJobs[run.stage] || route.jobs)[scope.job] + ".";
  return {item:"er_sponsor",title:offer.name,stars:offer.stars,desc:offer.desc + objective,data:{offer:offer.id,clan,...scope}};
}

async function epochRiftPayApply(env, P) {
  const data = JSON.parse(P.p);
  if (P.status === "er_refund") {
    if (!/^sim/.test(P.charge || "")) {
      const result = await tgApi(env,"refundStarPayment",{user_id:P.uid,telegram_payment_charge_id:P.charge});
      if (!result.ok && !/CHARGE_ALREADY_REFUNDED/i.test(result.description || "")) throw Error("Telegram не подтвердил возврат клановой помощи");
    }
    await env.DB.prepare("UPDATE payments SET status='refund',res=? WHERE id=? AND status='er_refund'")
      .bind(JSON.stringify({err:"Условия похода изменились"}),P.id).run();
    return;
  }
  const offer = EPOCH_RIFT.sponsor.find(x => x.id === data.offer);
  const key = "epoch-rift:run:1:" + data.clan;
  const row = await env.DB.prepare("SELECT v FROM kv WHERE k=?").bind(key).first();
  const run = row && JSON.parse(row.v);
  const scope = offer && epochRiftOfferScope(run,offer,Date.now(),data.job);
  const aid = {id:offer?.id,uid:P.uid,period:data.period,job:data.job};
  if (!scope || !run.roster.includes(P.uid) || scope.stage !== data.stage || scope.period !== data.period || scope.job !== data.job) {
    const change = await env.DB.prepare("UPDATE payments SET status='er_refund' WHERE id=? AND status='paid'").bind(P.id).run();
    if (change.meta.changes) await epochRiftPayApply(env,{...P,status:"er_refund"});
    return;
  }
  if (offer.kind === "cache") {
    const goal = Math.max(3, Math.ceil(Object.keys(run.votes).length * (offer.power === 2 ? 4 : 3)));
    run.cache = {...aid,goal,tasks:[0,0,0]};
  } else {
    (run.aids ||= {})[run.stage] = aid;
    run.assisted = true;
  }
  const [written] = await env.DB.batch([
    env.DB.prepare("UPDATE kv SET v=? WHERE k=? AND v=? AND EXISTS(SELECT 1 FROM payments WHERE id=? AND status='paid') AND EXISTS(SELECT 1 FROM users WHERE id=? AND clan=?)")
      .bind(JSON.stringify(run),key,row.v,P.id,P.uid,data.clan),
    env.DB.prepare("UPDATE payments SET status='done',res=? WHERE id=? AND status='paid' AND changes()=1")
      .bind(JSON.stringify({name:offer.name}),P.id)
  ]);
  if (!written.meta.changes) {
    const current = await env.DB.prepare("SELECT status FROM payments WHERE id=?").bind(P.id).first();
    if (current?.status === "paid") {
      const member = await env.DB.prepare("SELECT clan FROM users WHERE id=?").bind(P.uid).first();
      if (member?.clan !== data.clan) {
        const changed = await env.DB.prepare("UPDATE payments SET status='er_refund' WHERE id=? AND status='paid'").bind(P.id).run();
        if (changed.meta.changes) await epochRiftPayApply(env,{...P,status:"er_refund"});
      } else throw Error("Клановый поход обновлён, оплата будет обработана повторно");
    }
  }
  delete topCache.donors;
}

async function epochRiftSponsorView(env, uid, clan) {
  const run = clan && await kvGet(env,"epoch-rift:run:1:" + clan);
  const now = Date.now();
  const offers = run?.roster.includes(uid) ? EPOCH_RIFT.sponsor
    .filter(offer => epochRiftOfferScope(run,offer,now)).map(offer => offer.id) : [];
  const leaders = clan ? (await env.DB.prepare(
    "SELECT COALESCE(u.nick,u.name) AS name,SUM(p.stars) AS stars FROM payments p JOIN users u ON u.id=p.uid " +
    "WHERE p.item='er_sponsor' AND p.status='done' AND json_extract(p.p,'$.clan')=? GROUP BY p.uid ORDER BY stars DESC,p.uid LIMIT 5"
  ).bind(clan).all()).results : [];
  return {offers,leaders};
}

async function epochRiftApi(env, me, action, p) {
  const now = Date.now(), dayMs = EPOCH_RIFT.dayMs;
  const clan = (await env.DB.prepare("SELECT clan FROM users WHERE id=?").bind(me.id).first())?.clan;
  if (!clan) {
    if (action === "er_state") return {phase:"noclan"};
    fail("Вступи в клан, чтобы участвовать");
  }
  const key = "epoch-rift:run:1:" + clan;
  const enrollment = "epoch-rift:member:1:" + me.id;
  const row = await env.DB.prepare("SELECT v FROM kv WHERE k=?").bind(key).first();
  const run = row ? JSON.parse(row.v) : null;
  const phase = epochRiftPhase(run, now);
  const members = (await env.DB.prepare("SELECT id,COALESCE(nick,name) AS name FROM users WHERE clan=? ORDER BY id").bind(clan).all()).results;
  const player = run?.players[me.id];
  const otherClan = await kvGet(env, enrollment);
  const eligible = (!run || run.roster.includes(me.id)) && (!otherClan || otherClan === clan);
  const period = run ? Math.floor((now - run.start) / dayMs) : 0;
  const used = player?.period === period ? player.used : 0;
  const total = player?.total || 0;
  const earned = epochRiftEarned(run, player);
  const aid = run?.aids?.[run.stage];
  const aidOffer = EPOCH_RIFT.sponsor.find(offer => offer.id === aid?.id);
  const limit = EPOCH_RIFT.actions + (aidOffer?.kind === "convoy" && aid.period === period ? aidOffer.power : 0);
  const cache = run?.cache;
  const cacheUsed = player?.cachePeriod === period ? player.cacheUsed : 0;
  const cacheActive = cache && !cache.done && period < EPOCH_RIFT.days;
  const refsNow = run && (run.stage === ER_INV.stage - 1 || run.stage === ER_INV.stage) ? await epochRiftRefs(env, run) : 0;
  const invHave = run && run.stage === ER_INV.stage ? Math.max(0, refsNow - (run.invBase ?? refsNow)) : 0;
  const tasksDone = !!run && run.tasks.every((n, i) => n >= epochRiftGoals(run)[i]);

  if (action === "er_state") {
    const knight = await env.DB.prepare("SELECT pow,look FROM kn_users WHERE uid=?").bind(me.id).first();
    const prizes = player?.prizes || {};
    const helper = aid ? await nameOf(env,aid.uid) : "";
    const keeper = cache ? await nameOf(env,cache.uid) : "";
    const leader = run?.finalAt && !run.assisted ? await env.DB.prepare(
      "SELECT k FROM kv WHERE k >= ? AND k < ? AND json_extract(v,'$.finalAt') IS NOT NULL AND COALESCE(json_extract(v,'$.assisted'),0)=0 ORDER BY json_extract(v,'$.finalAt'),k LIMIT 1"
    ).bind("epoch-rift:run:1:", "epoch-rift:run:1;").first() : null;
    return {
      phase, eligible, now, finished:!!run?.finished, pioneer:leader?.k === key, stage:run?.stage || 0, period, used, total,
      limit, locks:run ? epochRiftLocks(run) : [], assisted:!!run?.assisted,
      aid:aid ? {name:aidOffer.name,helper,job:aid.job,kind:aidOffer.kind,
        available:phase === "work" && aidOffer.kind === "assault" && !player?.assaulted?.[run.stage] &&
          (aid.used || 0) < Math.ceil(epochRiftGoals(run)[aid.job] / 4) &&
          run.tasks[aid.job] < epochRiftGoals(run)[aid.job]} : null,
      cache:cache ? {goal:cache.goal,tasks:cache.tasks,done:!!cache.done,keeper,used:cacheUsed,
        active:!!cacheActive,claim:!!cache.done && !!player?.cachePoints && !prizes.cache} : null,
      gate:run && run.stage === ER_INV.stage && !run.finalAt ? {need:ER_INV.need, have:Math.min(ER_INV.need, invHave), tasksDone} : null,
      quick:{need:Math.max(1, Math.min(ER_QUICK, run ? run.roster.length : members.length)), have:run ? Object.keys(run.votes).length : 0},
      pow:knight?.pow || 0, tasks:run?.tasks || [0,0,0], goals:run ? epochRiftGoals(run) : [],
      route:run ? epochRiftVote(run.votes, 3) : null, vote:run?.votes[me.id] ?? -1,
      final:run ? epochRiftVote(run.finalVotes, 2) : null, finalVote:run?.finalVotes[me.id] ?? -1,
      until:run ? (phase === "route" ? run.start + dayMs : phase === "final" ? epochRiftFinalUntil(run) : phase === "wait" ? run.next : run.start + EPOCH_RIFT.days * dayMs) : null,
      members:members.map(member => ({name:member.name, me:member.id === me.id, total:run?.players[member.id]?.total || 0, eligible:!run || run.roster.includes(member.id)})),
      claim:Object.fromEntries(Object.entries(earned).map(([kind, available]) => [kind, available && !prizes[kind]])),
      prizes
    };
  }

  if (!eligible) fail("Ты не записан в состав этого похода");
  if (action === "er_claim") {
    const kind = p.kind;
    const item = kind === "cache" && cache?.done && player?.cachePoints ?
      (cache.id === "seal" ? "er_cache_royal" : "er_cache") : earned[kind] ? EPOCH_RIFT.prizes[kind] : null;
    if (!item) fail("Награда пока недоступна");
    if (!player.prizes?.[kind]) {
      await doAction(env, me, "prize_add", {
        item, pid:kind === "cache" ? "er-cache:1" : "epoch-rift:1:" + kind + ":" + me.id, src:"Раскол эпох"
      }, {grant:true});
      player.prizes = {...player.prizes, [kind]:true};
      // Если параллельно приняли другой вклад, повторная заявка безопасна благодаря pid.
      await env.DB.prepare("UPDATE kv SET v=? WHERE k=? AND v=?").bind(JSON.stringify(run), key, row.v).run();
    }
    return {ok:1};
  }

  let next = run, post, started = false;
  if (action === "er_vote") {
    if (phase !== "signup" && phase !== "route") fail("Голосование завершено");
    if (![0,1,2].includes(p.choice)) fail("Выбери маршрут");
    next ||= {start:now, roster:members.map(x => x.id), votes:{}, finalVotes:{}, players:{}, stage:0, tasks:[0,0,0], next:0};
    next.votes[me.id] = p.choice;
    const cnt = Object.keys(next.votes).length;
    if (!next.go && (cnt >= ER_QUICK || cnt >= next.roster.length)) {
      next.go = now;
      next.start = now - dayMs;            // сутки голосования «прошли» — сразу первый этап
      started = true;
    }
  } else if (action === "er_gate") {
    if (phase !== "work" || run.stage !== ER_INV.stage || !tasksDone) fail("Сначала закройте задания этапа");
    if (invHave < ER_INV.need) fail("Нужно ещё " + (ER_INV.need - invHave) + " новых воина в игре");
    epochRiftAdvance(run, now, period);
  } else if (action === "er_final") {
    if (phase !== "final" || total < 1) fail("Голосуют участники, которые помогали в походе");
    if (![0,1].includes(p.choice)) fail("Выбери решение");
    run.finalVotes[me.id] = p.choice;
  } else if (action === "er_cache") {
    if (!cacheActive || p.period !== period || p.used !== cacheUsed || cacheUsed >= 3) fail("Попытки тайника изменились. Обнови экран");
    const job = p.job;
    if (![0,1,2].includes(job) || cache.tasks[job] >= cache.goal) fail("Задание тайника уже закрыто");
    const knight = await env.DB.prepare("SELECT pow,look FROM kn_users WHERE uid=?").bind(me.id).first();
    if (!knight || knight.pow <= 0) fail("Открой рыцаря и надень экипировку");
    const look = JSON.parse(knight.look || "[]");
    const [a,b] = EPOCH_RIFT.parts[job];
    const points = Math.min(cache.goal - cache.tasks[job],1 + Number(!!look[a] && !!look[b]));
    cache.tasks[job] += points;
    cache.done = cache.tasks.every(n => n >= cache.goal);
    run.players[me.id] = {...player,cachePeriod:period,cacheUsed:cacheUsed+1,cachePoints:(player?.cachePoints || 0) + points};
  } else if (action === "er_work") {
    if (phase !== "work" || p.stage !== run.stage || p.period !== period || p.used !== used) fail("Поход изменился. Обнови экран");
    const assault = p.mode === "assault";
    if (!assault && used >= limit) fail("Попытки на этот день закончились");
    const job = p.job;
    if (![0,1,2].includes(job)) fail("Выбери задание");
    const goals = epochRiftGoals(run);
    if (run.tasks[job] >= goals[job]) fail("Задание уже выполнено");
    if (epochRiftLocks(run)[job]) fail("Сначала продвинь предыдущее задание до половины");
    const remainingAid = assault ? Math.ceil(goals[job] / 4) - (aid?.used || 0) : 0;
    if (assault && (aidOffer?.kind !== "assault" || aid.job !== job || player?.assaulted?.[run.stage] || remainingAid <= 0)) {
      fail("Штурм недоступен или уже выполнен");
    }
    const knight = await env.DB.prepare("SELECT pow,look FROM kn_users WHERE uid=?").bind(me.id).first();
    if (!knight || knight.pow <= 0) fail("Открой рыцаря и надень экипировку");
    const look = JSON.parse(knight.look || "[]");
    const [a,b] = EPOCH_RIFT.parts[job];
    const gain = 1 + Number(knight.pow >= 180) + Number(Boolean(look[a] && look[b]));
    const points = Math.min(assault ? Math.min(aidOffer.power,remainingAid) : gain, goals[job] - run.tasks[job]);
    if (assault) aid.used = (aid.used || 0) + points;
    run.tasks[job] += points;
    run.players[me.id] = {...player, period, used:used + Number(!assault), total:total + points,
      assaulted:assault ? {...player?.assaulted,[run.stage]:true} : player?.assaulted,
      stages:(player?.stages || 0) | 1 << run.stage, elite:(player?.elite || 0) + (run.stage === 6 ? points : 0)};
    if (!run.assisted && run.tasks[job] === goals[job]) post = {clan, stage:run.stage, job, route:epochRiftVote(run.votes, 3).winner, next:now};
    if (run.stage === ER_INV.stage && run.invBase == null) run.invBase = refsNow;
    if (run.tasks.every((n, i) => n >= goals[i])) {
      // На «Переправе» этап закрывается только когда клан привёл подкрепление
      if (!(run.stage === ER_INV.stage && invHave < ER_INV.need)) {
        epochRiftAdvance(run, now, period);
        if (run.stage === ER_INV.stage) run.invBase = refsNow;
      }
    }
  } else fail("Неизвестное действие");

  await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) SELECT ?,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND clan=?)")
    .bind(enrollment, JSON.stringify(clan), me.id, clan).run();
  if (await kvGet(env, enrollment) !== clan) fail("Ты записан в другой клановый поход");
  const write = row
    ? env.DB.prepare("UPDATE kv SET v=? WHERE k=? AND v=? AND EXISTS(SELECT 1 FROM users WHERE id=? AND clan=?)")
        .bind(JSON.stringify(next), key, row.v, me.id, clan)
    : env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) SELECT ?,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND clan=?)")
        .bind(key, JSON.stringify(next), me.id, clan);
  let result;
  if (post) {
    // Задание первого этапа зависит от маршрута. Остальные задания общие для всех.
    const postKey = "epoch-rift:post:1:" + post.stage + ":" + (post.stage === 0 ? post.route + ":" : "") + post.job;
    [result] = await env.DB.batch([write, env.DB.prepare(
      "INSERT OR IGNORE INTO kv(k,v) SELECT ?,? WHERE changes()=1"
    ).bind(postKey, JSON.stringify(post))]);
  } else result = await write.run();
  if (result.meta.changes !== 1) fail("Соклановец только что обновил поход. Обнови экран и повтори");
  if (action === "er_work") try { await tkAct(env, me.id, "er_work", p.mode === "assault" ? 1 : WBE.act.er_work, "er:" + me.id + ":" + run.stage + ":" + period + ":" + used + ":" + p.mode, now); } catch (e) {}
  if (started) {
    const route = EPOCH_RIFT.routes[epochRiftVote(next.votes, 3).winner];
    const who = await nameOf(env, me.id);
    for (const uid of next.roster) if (uid !== me.id)
      notify(env, uid, "⚔️ Раскол эпох: клан выбрал путь — " + route.icon + " " + route.name + "!\n\n" + who + " отдал решающий голос. Поход начался — первые задания уже открыты, выполняй их рыцарем вместе с кланом.", "⚔️ В поход", "https://t.me/VoinyEpohBot?startapp=rift").catch(() => {});
  }
  return {ok:1};
}

/* ================= ИВЕНТ «ПОКОЛЕНИЕ ЭПОХ» ================= */
let EV_DB = false;
async function evEnsure(env) {
  if (EV_DB) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS ev_seg(season TEXT,key TEXT,seg INT,points INT NOT NULL DEFAULT 0,given INT NOT NULL DEFAULT 0,day INT NOT NULL DEFAULT 0,PRIMARY KEY(season,key,seg))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS ev_seg_contrib(season TEXT,key TEXT,seg INT,uid INT,points INT NOT NULL DEFAULT 0,PRIMARY KEY(season,key,seg,uid))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS ev_contrib(season TEXT,uid INT,day INT,used INT NOT NULL DEFAULT 0,stars_used INT NOT NULL DEFAULT 0,coins_used INT NOT NULL DEFAULT 0,shards_used INT NOT NULL DEFAULT 0,PRIMARY KEY(season,uid,day))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS ev_node(season TEXT,key TEXT,n INT,hp INT NOT NULL,dmg INT NOT NULL DEFAULT 0,closed INT NOT NULL DEFAULT 0,PRIMARY KEY(season,key,n))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS ev_hit(season TEXT,key TEXT,n INT,uid INT,day INT,dmg INT NOT NULL DEFAULT 0,PRIMARY KEY(season,key,n,uid,day))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS ev_shop(season TEXT,uid INT,item TEXT,qty INT NOT NULL DEFAULT 0,day INT NOT NULL DEFAULT 0,bought INT NOT NULL DEFAULT 0,PRIMARY KEY(season,uid,item))"),
  ]);
  for (const q of ["ALTER TABLE ev_contrib ADD COLUMN coins_used INT NOT NULL DEFAULT 0",
                   "ALTER TABLE ev_contrib ADD COLUMN shards_used INT NOT NULL DEFAULT 0"]) {
    try { await env.DB.prepare(q).run(); } catch (e) {}
  }
  EV_DB = true;
}

const evKey = (u, me) => (u && u.clan ? "c" + u.clan : "u" + me.id);
const evIsOpen = (now, admin) => admin || (now >= EV.start && now < EV.end);
const evNeed = (clan, seg) => (clan ? EV.segments : EV_SOLO.segments)[seg];
const evNodeHp = (clan, n) => Math.round((clan ? EV.nodes : EV_SOLO.nodes)[n - 1]);

async function evPass(env, season, me, clan) {
  try {
    const own = await env.DB.prepare("SELECT bought FROM ev_shop WHERE season=? AND uid=? AND item='pass'").bind(season, me.id).first();
    if (own && own.bought) return true;
    if (clan) {
      const cp = await kvGet(env, "evcpass:" + season + ":" + clan);
      if (cp) return true;
    }
  } catch (e) {}
  return false;
}

async function evBuildDone(env, season, key, clan) {
  const rows = (await env.DB.prepare("SELECT seg,points FROM ev_seg WHERE season=? AND key=?").bind(season, key).all()).results || [];
  const active = clan ? await evActive(env, clan) : 1;
  const needs = clan ? EV.segments.map(x => Math.round(x * evScale(active))) : EV_SOLO.segments;
  return needs.every((need, i) => {
    const row = rows.find(x => x.seg === i);
    return !!row && row.points >= need;
  });
}

async function evState(env, me) {
  await evEnsure(env);
  const season = EV.id, now = Date.now(), day = mskDay(now);
  const { u } = await loadUser(env, me);
  const clan = (u && u.clan) || 0;
  const key = evKey(u, me);
  const admin = isAdmin(env, me.id);
  const open = evIsOpen(now, admin && now < EV.start);   // админ может тестировать до старта

  const segs = (await env.DB.prepare("SELECT seg,points,given,day FROM ev_seg WHERE season=? AND key=?").bind(season, key).all()).results || [];
  const nodes = (await env.DB.prepare("SELECT n,hp,dmg,closed FROM ev_node WHERE season=? AND key=?").bind(season, key).all()).results || [];
  const contrib = (await env.DB.prepare("SELECT used,stars_used FROM ev_contrib WHERE season=? AND uid=? AND day=?").bind(season, me.id, day).first()) || { used: 0, stars_used: 0 };
  const hasPass = await evPass(env, season, me, clan);

  const active = await evActive(env, clan);
  const scale = clan ? evScale(active) : 1;
  const segBase = clan ? EV.segments.map(x => Math.round(x * scale)) : EV_SOLO.segments;
  const clanCap = clan ? evClanCap(active) : EV.playerCap;
  const segOut = segBase.map((need, i) => {
    const r = segs.find(s => s.seg === i) || { points: 0, given: 0, day: 0 };
    return { i, need, points: r.points, done: r.points >= need };
  });
  const buildDone = segOut.every(s => s.done);

  const nodeOut = (clan ? EV.nodes : EV_SOLO.nodes).map((hp, i) => {
    const n = i + 1, r = nodes.find(x => x.n === n) || { dmg: 0, closed: 0 };
    return { n, hp: Math.round(hp), dmg: r.dmg | 0, closed: !!r.closed, reward: evNodeReward(n) };
  });

  let clanName = null, clanMembers = 0, kvorumCount = 0, topContrib = [], todayGiven = 0;
  let segmentMembers;
  if (clan) {
    const rows = (await env.DB.prepare(
      "SELECT u.id,COALESCE(u.nick,u.name,'Игрок') AS name,c.seg,c.points " +
      "FROM users u LEFT JOIN ev_seg_contrib c ON c.season=? AND c.key=? AND c.uid=u.id " +
      "WHERE u.clan=? ORDER BY name COLLATE NOCASE,u.id"
    ).bind(season, key, clan).all()).results;
    const members = new Map();
    for (const row of rows) {
      if (!members.has(row.id)) members.set(row.id, { name: row.name, points: segOut.map(() => 0) });
      if (row.seg != null && segOut[row.seg]) members.get(row.id).points[row.seg] = row.points;
    }
    segmentMembers = [...members.values()];
    try {
      const C = await env.DB.prepare("SELECT name,(SELECT COUNT(*) FROM users WHERE clan=clans.id) AS n FROM clans WHERE id=?").bind(clan).first();
      if (C) { clanName = C.name; clanMembers = C.n || 0; }
      kvorumCount = ((await env.DB.prepare(
        "SELECT COUNT(DISTINCT h.uid) AS n FROM ev_hit h JOIN users x ON x.id=h.uid " +
        "WHERE h.season=? AND h.key=? AND h.day=? AND x.created<=? AND (SELECT COUNT(*) FROM cards c WHERE c.owner=x.id)>=?")
        .bind(season, key, day, now - EV.kvorumAge * 864e5, EV.kvorumCards).first()) || {}).n || 0;
      topContrib = ((await env.DB.prepare(
        "SELECT COALESCE(u.nick,u.name) AS name,c.used FROM ev_contrib c JOIN users u ON u.id=c.uid " +
        "WHERE c.season=? AND c.day=? AND u.clan=? AND c.used>0 ORDER BY c.used DESC LIMIT 5")
        .bind(season, day, clan).all()).results || []);
    } catch (e) {}
  }
  const cseg = await evCurrentSeg(env, season, key, clan);
  const csrow = await env.DB.prepare("SELECT given,day FROM ev_seg WHERE season=? AND key=? AND seg=?").bind(season, key, cseg).first();
  todayGiven = csrow && csrow.day === day ? csrow.given : 0;

  const claim = (await env.DB.prepare("SELECT k FROM kv WHERE k LIKE ?").bind("evc:" + season + ":" + key + ":%:" + me.id).all()).results || [];
  const claimed = new Set(claim.map(r => +String(r.k).split(":")[3]));
  let stateClaims = [];
  try { stateClaims = (JSON.parse((u && u.state) || "{}").evClaims || []).map(Number); } catch (e) {}
  const namedRows = (await env.DB.prepare("SELECT k,v FROM kv WHERE k LIKE ? ORDER BY k LIMIT 100")
    .bind("evnamed:" + season + ":%").all()).results || [];
  const namedGates = namedRows.map(r => {
    let name = "Игрок";
    try { name = JSON.parse(r.v); } catch (e) {}
    return { uid: +String(r.k).split(":").pop(), name: String(name || "Игрок") };
  });

  return {
    season, start: EV.start, end: EV.end, open, admin, clan, solo: !clan,
    act: !buildDone ? 1 : (nodes.filter(n => n.closed).length < 8 ? 2 : 3),
    buildDone,
    segs: segOut, nodes: nodeOut,
    me: { used: contrib.used | 0, starsUsed: contrib.stars_used | 0, cap: evPlayerCap(hasPass), hasPass },
    claimable: nodeOut.filter(n => n.closed && n.reward && !claimed.has(n.n) && !stateClaims.includes(n.n)).map(n => n.n),
    shop: EV.shop, starBal: (u && u.star_bal) || 0,
    kvorum: clan ? EV.kvorum : 1,
    clanCap, clanActive: active, clanName, clanMembers, kvorumCount, topContrib, segmentMembers,
    topClans: await evTop(env, season),
    namedGates,
    prizes: { seg: EV_PRIZES.seg.text, done: EV_PRIZES.done.text, top1: EV_PRIZES.top1.text, top2: EV_PRIZES.top2.text, top3: EV_PRIZES.top3.text },
    todayGiven,
    cash: (u && u.cash) || 0,
    shards: (() => { try { const g = (JSON.parse((u && u.state) || "{}").gsh) || {}; return (g.f || 0) + (g.w || 0) + (g.e || 0) + (g.a || 0); } catch (e) { return 0; } })(),
  };
}

/** Положить очки в текущий сегмент (клановый или личный). */
async function evAddPoints(env, season, key, seg, points, day, isClan, uid = 0, requireFull = false, capOverride = null) {
  if (points <= 0) return 0;
  const act = isClan ? await evActive(env, +String(key).slice(1)) : 1;
  const cap = capOverride == null ? (isClan ? evClanCap(act) : EV.playerCap) : capOverride;
  let row = null, add = 0, total = 0;
  /* CAS: concurrent clan contributions cannot read the same remainder and exceed the cap. */
  for (let attempt = 0; attempt < 8; attempt++) {
    row = await env.DB.prepare("SELECT points,given,day FROM ev_seg WHERE season=? AND key=? AND seg=?").bind(season, key, seg).first();
    const oldGiven = row && row.day === day ? row.given : 0;
    add = Math.min(points, Math.max(0, cap - oldGiven));
    if (add <= 0) return 0;
    if (requireFull && add < points) return 0;
    let r;
    if (!row) {
      r = await env.DB.prepare(
        "INSERT OR IGNORE INTO ev_seg(season,key,seg,points,given,day) VALUES(?,?,?,?,?,?)"
      ).bind(season, key, seg, add, add, day).run();
    } else {
      r = await env.DB.prepare(
        "UPDATE ev_seg SET points=points+?,given=?,day=? WHERE season=? AND key=? AND seg=? AND day=? AND given=? AND points=?"
      ).bind(add, row.day === day ? oldGiven + add : add, day, season, key, seg, row.day, row.given, row.points).run();
    }
    if (r.meta && r.meta.changes === 1) {
      total = (row && row.points || 0) + add;
      break;
    }
    add = 0;
  }
  if (add <= 0) throw new Error("Не удалось безопасно записать вклад — повтори попытку");
  if (uid) {
    await env.DB.prepare(
      "INSERT INTO ev_seg_contrib(season,key,seg,uid,points) VALUES(?,?,?,?,?) " +
      "ON CONFLICT(season,key,seg,uid) DO UPDATE SET points=points+excluded.points"
    ).bind(season, key, seg, uid, add).run();
  }

  try { await evProcessSegment(env, season, key, seg, isClan, act); }
  catch (e) { console.error("evsegment reward", e); }
  return add;
}

async function evContrib(env, me, p) {
  await evEnsure(env);
  const season = EV.id, now = Date.now(), day = mskDay(now);
  const admin = isAdmin(env, me.id);
  if (!evIsOpen(now, admin && now < EV.start)) fail("Ивент ещё не открыт");
  const { u } = await loadUser(env, me);
  const clan = (u && u.clan) || 0, key = evKey(u, me);
  const coinsIn = Math.max(0, Math.floor(+p.coins || 0));
  const shardsIn = Math.max(0, Math.floor(+p.shards || 0));
  if (!coinsIn && !shardsIn) fail("Укажи, сколько монет и осколков внести");

  const st = JSON.parse((u && u.state) || "{}");
  const H = st.gsh || {};
  const haveShards = (H.f || 0) + (H.w || 0) + (H.e || 0) + (H.a || 0);

  const c = (await env.DB.prepare("SELECT used,coins_used,shards_used FROM ev_contrib WHERE season=? AND uid=? AND day=?")
    .bind(season, me.id, day).first()) || {};
  const used = c.used || 0, cnUsed = c.coins_used || 0, shUsed = c.shards_used || 0;
  const hasPass = await evPass(env, season, me, clan);
  const cap = evPlayerCap(hasPass);
  if (used >= cap) fail("Дневной лимит вклада исчерпан — возвращайся завтра");

  const coinLeft = Math.max(0, EV.srcCap.coins - cnUsed);
  const shardLeft = Math.max(0, EV.srcCap.shards - shUsed);
  if (!coinLeft && !shardLeft) fail("Дневные лимиты по источникам исчерпаны");

  const useCoins = Math.min(coinsIn, Math.floor(u.cash || 0), coinLeft * EV.coinsPer);
  const useShards = Math.min(shardsIn, haveShards, Math.floor(shardLeft / EV.shardsPer));
  const pts = evPoints(useCoins, useShards);
  const coinPts = Math.min(pts.coins, coinLeft);
  const shardPts = Math.min(pts.shards, shardLeft);
  if (!coinPts && !shardPts) fail("Недостаточно ресурсов");

  const segIdx = await evCurrentSeg(env, season, key, clan);
  const row = await env.DB.prepare("SELECT given,day FROM ev_seg WHERE season=? AND key=? AND seg=?").bind(season, key, segIdx).first();
  const given = row && row.day === day ? row.given : 0;
  const clanCap = clan ? evClanCap(await evActive(env, clan)) : EV.clanCap;
  const segmentCap = clan ? clanCap : evPlayerCap(hasPass);
  const accepted = evAccept(coinPts + shardPts, used, given, false, 0, hasPass, clanCap);
  if (accepted <= 0) fail("Дневной лимит вклада исчерпан — возвращайся завтра");

  const accCoin = Math.min(coinPts, accepted);
  const accShard = Math.min(shardPts, Math.floor(Math.max(0, accepted - accCoin) / EV.shardsPer) * EV.shardsPer);
  const coinsSpent = accCoin * EV.coinsPer;
  const shardsSpent = Math.floor(accShard / EV.shardsPer);

  const originalH = Object.assign({}, H);
  const taken = { f: 0, w: 0, e: 0, a: 0 };
  let left = shardsSpent;
  for (const k of ["f", "w", "e", "a"]) {
    if (left <= 0) break;
    const take = Math.min(H[k] || 0, left); H[k] = (H[k] || 0) - take; taken[k] = take; left -= take;
  }
  st.gsh = H;

  const paid = await env.DB.prepare("UPDATE users SET cash=cash-?,state=?,ver=ver+1 WHERE id=? AND ver=? AND cash>=?")
    .bind(coinsSpent, JSON.stringify(st), me.id, u.ver, coinsSpent).run();
  if (!paid.meta || !paid.meta.changes) fail("Не удалось списать ресурсы — обнови игру и попробуй ещё раз");

  const add = await evAddPoints(env, season, key, segIdx, accCoin + accShard, day, !!clan, me.id, true, segmentCap);
  if (!add) {
    st.gsh = originalH;
    await env.DB.prepare("UPDATE users SET cash=cash+?,state=?,ver=ver+1 WHERE id=?")
      .bind(coinsSpent, JSON.stringify(st), me.id).run();
    fail("Лимит клана на этот сегмент исчерпан");
  }
  const actualCoin = Math.min(accCoin, add);
  const actualShard = Math.min(accShard, Math.max(0, add - actualCoin));
  const actualCoinsSpent = actualCoin * EV.coinsPer;
  const actualShardsSpent = Math.floor(actualShard / EV.shardsPer);
  if (actualShard < shardsSpent) {
    let refund = shardsSpent - actualShardsSpent;
    for (const k of ["a", "e", "w", "f"]) {
      const give = Math.min(taken[k], refund);
      H[k] = (H[k] || 0) + give;
      refund -= give;
    }
    st.gsh = H;
  }
  if (actualCoinsSpent < coinsSpent || actualShard < shardsSpent) {
    await env.DB.prepare(
      "UPDATE users SET cash=cash+?,state=?,ver=ver+1 WHERE id=?"
    ).bind(coinsSpent - actualCoinsSpent, JSON.stringify(st), me.id).run();
  }

  /* новичок впервые внёс вклад — клану бонусные очки */
  if (clan && u && u.ref && u.ref !== me.id && u.created >= EV.start && u.created < EV.end) {
    try {
      const inviter = await env.DB.prepare("SELECT clan FROM users WHERE id=?").bind(u.ref).first();
      if (!inviter || inviter.clan !== clan) throw new Error("Пригласивший не в этом клане");
      const fk = "evfc:" + season + ":" + me.id;
      if (!(await kvGet(env, fk))) {
        const segNow = await evCurrentSeg(env, season, key, clan);
        const bonus = await evAddPoints(env, season, key, segNow, EV_RECRUIT_BONUS, day, true);
        if (bonus) {
          await kvSet(env, fk, 1);
          try { await notify(env, u.ref, "🤝 Твой новый друг вступил в клан и внёс вклад — клану +" + bonus + " очков!", "🏛 Открыть", null); } catch (e) {}
        }
      }
    } catch (e) {}
  }

  /* награды наставнику: за первый вклад друга и за его 10 000 вклада */
  if (u && u.ref && u.ref !== me.id && u.created >= EV.start && u.created < EV.end) {
    try {
      const ref = +u.ref;
      const fk = "evref:" + season + ":" + me.id;
      if (!(await kvGet(env, fk))) {
        await doAction(env, { id: ref, name: "Наставник" }, "grant", { item: "small", pid: "evref:" + season + ":" + me.id }, { grant: true });
        await kvSet(env, fk, 1);
        try { await notify(env, ref, "🤝 Твой новый друг начал участвовать в «Поколении Эпох» — тебе Малый сундук!", "🏛 Открыть", null); } catch (e) {}
      }
      const tot = ((((await env.DB.prepare("SELECT SUM(used) AS s FROM ev_contrib WHERE season=? AND uid=?").bind(season, me.id).first()) || {}).s) || 0) + add;
      if (tot >= 10000) {
        const mk = "evref10:" + season + ":" + me.id;
        if (!(await kvGet(env, mk))) {
          await doAction(env, { id: ref, name: "Наставник" }, "grant", { item: "legend", pid: "evref10:" + season + ":" + me.id }, { grant: true });
          await kvSet(env, mk, 1);
          try { await notify(env, ref, "🏆 Твой друг внёс 10 000 очков в «Поколении Эпох» — тебе Легендарный сундук!", "🏛 Открыть", null); } catch (e) {}
        }
      }
    } catch (e) { console.error("evref", e); }
  }

  await env.DB.prepare("INSERT INTO ev_contrib(season,uid,day,used,coins_used,shards_used) VALUES(?,?,?,?,?,?) " +
    "ON CONFLICT(season,uid,day) DO UPDATE SET used=used+excluded.used,coins_used=coins_used+excluded.coins_used," +
    "shards_used=shards_used+excluded.shards_used")
    .bind(season, me.id, day, add, actualCoin, actualShard).run();

  return { added: add, coinsSpent: actualCoinsSpent, shardsSpent: actualShardsSpent, left: cap - used - add, seg: segIdx };
}

async function evCurrentSeg(env, season, key, clan) {
  const act = clan ? await evActive(env, clan) : 1;
  const need = clan ? EV.segments.map(x => Math.round(x * evScale(act))) : EV_SOLO.segments;
  const rows = (await env.DB.prepare("SELECT seg,points FROM ev_seg WHERE season=? AND key=?").bind(season, key).all()).results || [];
  for (let i = 0; i < need.length; i++) {
    const r = rows.find(x => x.seg === i);
    if (!r || r.points < need[i]) return i;
  }
  return need.length - 1;
}

async function evHit(env, me, p) {
  await evEnsure(env);
  const season = EV.id, now = Date.now(), day = mskDay(now);
  const admin = isAdmin(env, me.id);
  if (!evIsOpen(now, admin && now < EV.start)) fail("Ивент ещё не открыт");
  const n = Math.floor(+p.n || 0);
  if (!(n >= 1 && n <= EV.nodes.length)) fail("Нет такого узла");
  const { u, cards } = await loadUser(env, me);
  const clan = (u && u.clan) || 0, key = evKey(u, me);
  if (!admin && !(await evBuildDone(env, season, key, clan))) fail("Сначала завершите все 4 сегмента Стройки");
  const closedRows = (await env.DB.prepare("SELECT n FROM ev_node WHERE season=? AND key=? AND closed=1").bind(season, key).all()).results || [];
  const closedNodes = new Set(closedRows.map(row => row.n));
  const nodes = clan ? EV.nodes : EV_SOLO.nodes;
  const nextIndex = nodes.findIndex((_, i) => !closedNodes.has(i + 1));
  if (nextIndex < 0) fail("Все узлы закрыты");
  const expectedNode = nextIndex + 1;
  if (n !== expectedNode) fail("Сначала закройте узел " + expectedNode);
  const ids = Array.isArray(p.cards) ? p.cards.slice(0, 3) : [];
  if (!ids.length) fail("Выбери отряд");
  const pick = cards.filter(c => ids.includes(c.id) && !c.away && !c.list_price && !c.room_id);
  if (!pick.length) fail("Эти карты заняты или не твои");
  const effs = pick.map(c => eff(c, 0));

  let hp = evNodeHp(!!clan, n);
  const node = await env.DB.prepare("SELECT hp,dmg,closed FROM ev_node WHERE season=? AND key=? AND n=?").bind(season, key, n).first();
  if (node) hp = node.hp;
  if (node && node.closed) fail("Узел уже закрыт");

  const hit = await env.DB.prepare("SELECT dmg FROM ev_hit WHERE season=? AND key=? AND n=? AND uid=? AND day=?").bind(season, key, n, me.id, day).first();
  const dealt = (hit && hit.dmg) || 0;

  let dragon = 0;
  try { dragon = Math.min(EV.dragonMax, dgBonus(JSON.parse((u.state) || "{}")) || 0); } catch (e) {}
  let dmg = evNodeDamage(effs, hp, dealt, dragon, false);

  // кворум: без 5 разных игроков клан бьёт вполсилы
  let kv = 1;
  if (clan) {
    kv = ((await env.DB.prepare("SELECT COUNT(DISTINCT h.uid) AS n FROM ev_hit h JOIN users x ON x.id=h.uid " +
      "WHERE h.season=? AND h.key=? AND h.day=? AND x.created<=? AND (SELECT COUNT(*) FROM cards c WHERE c.owner=x.id)>=?")
      .bind(season, key, day, now - EV.kvorumAge * 864e5, EV.kvorumCards).first()) || {}).n || 0;
    if (kv < EV.kvorum) dmg = Math.floor(dmg * 0.5);
  }
  if (dmg <= 0) fail("Лимит урона на сегодня исчерпан");

  const total = Math.min(hp, (node ? node.dmg : 0) + dmg);
  const closed = total >= hp ? 1 : 0;
  await env.DB.batch([
    env.DB.prepare("INSERT INTO ev_node(season,key,n,hp,dmg,closed) VALUES(?,?,?,?,?,?) " +
      "ON CONFLICT(season,key,n) DO UPDATE SET dmg=dmg+excluded.dmg,closed=MAX(closed,excluded.closed)")
      .bind(season, key, n, hp, dmg, closed),
    env.DB.prepare("INSERT INTO ev_hit(season,key,n,uid,day,dmg) VALUES(?,?,?,?,?,?) " +
      "ON CONFLICT(season,key,n,uid,day) DO UPDATE SET dmg=dmg+excluded.dmg")
      .bind(season, key, n, me.id, day, dmg),
  ]);
  return { dmg, total, hp, closed: !!closed, kvorum: clan ? kv : 1, half: clan && kv < EV.kvorum };
}

async function evClaim(env, me, p) {
  await evEnsure(env);
  const season = EV.id, now = Date.now();
  const admin = isAdmin(env, me.id);
  if (!evIsOpen(now, admin && now < EV.start)) fail("Ивент ещё не открыт");
  const n = Math.floor(+p.n || 0);
  if (!(n >= 1 && n <= EV.nodes.length)) fail("Нет такого узла");
  let { u } = await loadUser(env, me);
  const clan = (u && u.clan) || 0, key = evKey(u, me);
  const node = await env.DB.prepare("SELECT closed FROM ev_node WHERE season=? AND key=? AND n=?").bind(season, key, n).first();
  if (!node || !node.closed) fail("Узел ещё не закрыт");
  const reward = evNodeReward(n);
  if (!reward) fail("За этот узел награды нет");

  const ck = "evc:" + season + ":" + key + ":" + n + ":" + me.id;
  let currentState = {};
  try { currentState = JSON.parse((u && u.state) || "{}"); } catch (e) {}
  const currentClaims = Array.isArray(currentState.evClaims) ? currentState.evClaims.map(Number) : [];
  if (await kvGet(env, ck) || currentClaims.includes(n))
    fail("Награда уже получена");

  const k = clan ? 1 : EV_SOLO.rewardK;
  let cash = 0, sp = 0, chest = null;
  const rnd = Math.random();
  if (reward === "chest") { cash = Math.round(20000 * k); sp = Math.max(1, Math.round(3 * k)); }
  else if (reward === "epic") {
    cash = Math.round(60000 * k); sp = Math.max(1, Math.round(6 * k));
    if (rnd < EV.rewards.cardChance * k) chest = "general";
  } else {
    cash = Math.round(100000 * k); sp = Math.max(1, Math.round(10 * k));
    if (k === 1 || rnd < 0.5) chest = "empire";
  }
  /* Сначала выдаём сундук с идемпотентным pid, затем одной CAS-записью — монеты,
     прокрутки и отметку. Повтор после сетевого сбоя не дублирует награду. */
  let chestRes = null;
  if (chest) chestRes = (await doAction(env, me, "grant", { item: chest, pid: "ev:" + season + ":" + key + ":" + n }, { grant: true })).res;
  ({ u } = await loadUser(env, me));
  const st = JSON.parse((u && u.state) || "{}");
  st.evClaims = Array.isArray(st.evClaims) ? st.evClaims.map(Number) : [];
  if (st.evClaims.includes(n)) fail("Награда уже получена");
  st.spins = (st.spins || 0) + sp;
  st.evClaims.push(n);
  const saved = await env.DB.prepare("UPDATE users SET cash=cash+?,state=?,ver=ver+1 WHERE id=? AND ver=?")
    .bind(cash, JSON.stringify(st), me.id, u.ver).run();
  if (!saved.meta || saved.meta.changes !== 1) fail("Состояние изменилось. Нажми «Забрать» ещё раз");
  try { await kvSet(env, ck, 1); } catch (e) {}
  return { reward, cash, sp, chest, n, loot: chestRes ? lootDetails(chestRes) : "" };
}

async function evShop(env, me, p) {
  await evEnsure(env);
  const season = EV.id, now = Date.now(), day = mskDay(now);
  const item = String(p.item || "");
  const { u } = await loadUser(env, me);
  const clan = (u && u.clan) || 0, key = evKey(u, me);
  const admin = isAdmin(env, me.id);
  if (!evIsOpen(now, admin && now < EV.start)) fail("Ивент ещё не открыт");
  const stars = (u && u.star_bal) || 0;

  const pay = async (amount) => {
    const r = await env.DB.prepare("UPDATE users SET star_bal=star_bal-? WHERE id=? AND star_bal>=?").bind(amount, me.id, amount).run();
    if (!r.meta || !r.meta.changes) fail("Недостаточно звёзд");
  };
  const row = async (it) => (await env.DB.prepare("SELECT qty,day,bought FROM ev_shop WHERE season=? AND uid=? AND item=?").bind(season, me.id, it).first()) || { qty: 0, day: 0, bought: 0 };
  const mark = (it, qty, bought) => env.DB.prepare(
    "INSERT INTO ev_shop(season,uid,item,qty,day,bought) VALUES(?,?,?,?,?,?) " +
    "ON CONFLICT(season,uid,item) DO UPDATE SET qty=CASE WHEN ev_shop.day=? THEN ev_shop.qty+excluded.qty ELSE excluded.qty END," +
    "day=excluded.day,bought=MAX(ev_shop.bought,excluded.bought)"
  ).bind(season, me.id, it, qty, day, bought, day);

  if (item === "pass") {
    const r = await row("pass");
    if (r.bought) fail("Пасс уже куплен");
    if (stars < EV.shop.pass) fail("Недостаточно звёзд");
    await pay(EV.shop.pass); await mark("pass", 1, 1).run();
    return { item, stars: EV.shop.pass, bonus: EV.passBonus };
  }
  if (item === "clanpass") {
    if (!clan) fail("Сначала вступи в клан");
    const cp = await kvGet(env, "evcpass:" + season + ":" + clan);
    if (cp) fail("Клан уже купил пасс");
    if (stars < EV.shop.clanPass) fail("Недостаточно звёзд");
    await pay(EV.shop.clanPass);
    await kvSet(env, "evcpass:" + season + ":" + clan, me.id);
    try {
      const cn = await env.DB.prepare("SELECT name FROM clans WHERE id=?").bind(clan).first();
      await chanSend(env, { chan: CHANNEL }, { text: "🛡 Клан «" + ((cn && cn.name) || "Клан") + "» купил «Знамя клана»!\n\nВсем участникам доступен увеличенный дневной лимит вклада на весь сезон.\n\n👉 @VoinyEpohBot" });
    } catch (e) {}
    try {
      const mem = (await env.DB.prepare("SELECT id FROM users WHERE clan=? AND id<>? LIMIT 40").bind(clan, me.id).all()).results || [];
      const nm = me.nick || me.name || "Игрок";
      for (const m of mem) await notify(env, m.id, "🎫 " + nm + " купил «Знамя клана» — пасс ивента действует для всего клана!", "🏛 Открыть", null);
    } catch (e) {}
    return { item, stars: EV.shop.clanPass };
  }
  if (item === "chest") {
    const r = await row("chest");
    const bought = r.day === day ? r.qty : 0;
    if (bought >= EV.shop.chestDay) fail("Больше двух сундуков в день нельзя");
    const c = await env.DB.prepare("SELECT used,stars_used FROM ev_contrib WHERE season=? AND uid=? AND day=?").bind(season, me.id, day).first() || { used: 0, stars_used: 0 };
    if ((c.stars_used || 0) + EV.shop.chestPoints > EV.starCap) fail("Дневной звёздный лимит исчерпан");
    const hasPass = await evPass(env, season, me, clan);
    if ((c.used || 0) + EV.shop.chestPoints > evPlayerCap(hasPass)) fail("Дневной лимит личного вклада исчерпан");
    const seg = await evCurrentSeg(env, season, key, clan);
    const sg = await env.DB.prepare("SELECT given,day FROM ev_seg WHERE season=? AND key=? AND seg=?").bind(season, key, seg).first();
    const given = sg && sg.day === day ? sg.given : 0;
    const clanCap = clan ? evClanCap(await evActive(env, clan)) : EV.clanCap;
    const segmentCap = clan ? clanCap : evPlayerCap(hasPass);
    if (evAccept(EV.shop.chestPoints, c.used || 0, given, true, c.stars_used || 0, hasPass, clanCap) !== EV.shop.chestPoints)
      fail("Дневной лимит вклада клана или игрока исчерпан");
    if (stars < EV.shop.chest) fail("Недостаточно звёзд");
    await pay(EV.shop.chest);
    const add = await evAddPoints(env, season, key, seg, EV.shop.chestPoints, day, !!clan, me.id, true, segmentCap);
    if (add !== EV.shop.chestPoints) {
      await env.DB.prepare("UPDATE users SET star_bal=star_bal+? WHERE id=?").bind(EV.shop.chest, me.id).run();
      fail("Лимит клана на сегмент исчерпан — звёзды возвращены");
    }
    await env.DB.batch([
      mark("chest", 1, 0),
      env.DB.prepare("INSERT INTO ev_contrib(season,uid,day,used,stars_used) VALUES(?,?,?,?,?) " +
        "ON CONFLICT(season,uid,day) DO UPDATE SET used=used+excluded.used,stars_used=stars_used+excluded.stars_used")
        .bind(season, me.id, day, add, EV.shop.chestPoints),
    ]);
    return { item, stars: EV.shop.chest, points: add };
  }
  if (item === "card" || item === "named") {
    const price = item === "card" ? EV.shop.card : EV.shop.named;
    const r = await row(item);
    if (r.bought) fail("Уже куплено");
    if (stars < price) fail("Недостаточно звёзд");
    await pay(price); await mark(item, 1, 1).run();
    if (item === "card") { try { await doAction(env, me, "grant", { item: "empire", pid: "evcard:" + season }, { grant: true }); } catch (e) {} }
    else { try { await kvSet(env, "evnamed:" + season + ":" + me.id, me.nick || me.name || "Игрок"); } catch (e) {} }
    return { item, stars: price };
  }
  fail("Нет такого товара");
}




/* ---- гонка кланов и призы за первенство ---- */

/* выплата топ-3 кланам в конце сезона (один раз) */
async function evSettle(env) {
  const season = EV.id, now = Date.now();
  if (now < EV.end) return;
  if (await kvGet(env, "evsettle:" + season)) return;
  const top = await evTop(env, season);
  const items = ["mythic", "legend", "royal"];
  let allOk = true;
  for (let i = 0; i < Math.min(3, top.length); i++) {
    const t = top[i];
    const key = "c" + t.id;
    const rows = ((await env.DB.prepare(
      "SELECT DISTINCT uid FROM ev_seg_contrib WHERE season=? AND key=? AND points>0")
      .bind(season, key).all()).results || []);
    let clanOk = true;
    for (const r of rows) {
      try {
        const pid = "evsettle:" + season + ":" + t.id + ":" + r.uid;
        const g = await doAction(env, { id: r.uid, name: "Игрок" }, "grant", { item: items[i], pid }, { grant: true });
        const lootKey = "loot:" + pid, notifyKey = lootKey + ":notify";
        const details = await kvGet(env, lootKey) || lootDetails(g.res);
        await kvSet(env, lootKey, details);
        if (!(await kvGet(env, notifyKey))) {
          const label = i === 0 ? "Мифический" : i === 1 ? "Легендарный" : "Королевский";
          try { await notify(env, r.uid, "🏆 Награда сезона «Поколение Эпох» — клан «" + t.name + "» занял " + (i + 1) +
            " место.\n\n" + label + " сундук открыт. Что выпало:\n" + details, "🏛 Открыть ивент", PAGE + "?conq=1"); } catch (e) {}
          await kvSet(env, notifyKey, 1);
        }
      } catch (e) { clanOk = false; console.error("evsettle grant", t.id, r.uid, e); }
    }
    if (!clanOk || !rows.length) { allOk = false; continue; }
    await kvSet(env, "evsettle:paid:" + season + ":" + t.id, 1);
    try {
      await evPostOnce(env, "evsettle:post:" + season + ":" + t.id,
        (i === 0 ? "👑" : i === 1 ? "🥈" : "🥉") + " «Поколение Эпох» завершено!\n\n" +
        "Место " + (i + 1) + " — клан «" + t.name + "» (" + fmtNum(t.points) + " очков).\n" +
        "Каждый участник, внёсший вклад в клан, получил " + (i === 0 ? "Мифический" : i === 1 ? "Легендарный" : "Королевский") + " сундук.");
    } catch (e) { allOk = false; console.error("evsettle post", t.id, e); }
  }
  if (allOk) await kvSet(env, "evsettle:" + season, 1);
}
const fmtNum = n => (n || 0).toLocaleString("ru-RU").replace(/\u00a0/g, " ");

const EV_PRIZES = {
  seg:  { item: "legend",  text: "Легендарный сундук" },
  done: { item: "mythic",  text: "Мифический сундук" },
  top1: { item: "mythic",  text: "Мифический сундук" },
  top2: { item: "legend",  text: "Легендарный сундук" },
  top3: { item: "royal",   text: "Королевский сундук" },
};
const EV_RECRUIT_BONUS = 300;   // клану за первого нового участника, внёсшего вклад

async function evTop(env, season) {
  try {
    const rows = ((await env.DB.prepare(
      "SELECT s.key AS key, SUM(s.points) AS pts FROM ev_seg s WHERE s.season=? AND s.key LIKE 'c%' GROUP BY s.key ORDER BY pts DESC LIMIT 5")
      .bind(season).all()).results || []);
    const out = [];
    for (const r of rows) {
      const cid = +String(r.key).slice(1);
      const c = await env.DB.prepare("SELECT name,(SELECT COUNT(*) FROM users WHERE clan=?) AS n FROM clans WHERE id=?").bind(cid, cid).first();
      out.push({ id: cid, name: (c && c.name) || "Клан", n: (c && c.n) || 0, points: r.pts | 0 });
    }
    return out;
  } catch (e) { return []; }
}

/* Первенство захватывается атомарно; повторный вызов того же клана безопасен. */
async function evFirst(env, season, milestone, clan) {
  const k = "evfirst:" + season + ":" + milestone;
  await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").bind(k, JSON.stringify(clan)).run();
  return +(await kvGet(env, k) || 0) === +clan;
}

/* Сверка завершения всех сегментов по текущей норме клана. */
async function evClanDone(env, season, clan, active = null) {
  const nActive = active == null ? await evActive(env, clan) : active;
  const rows = (await env.DB.prepare("SELECT seg,points FROM ev_seg WHERE season=? AND key=?").bind(season, "c" + clan).all()).results || [];
  return EV.segments.every((base, i) => {
    const row = rows.find(x => x.seg === i);
    return !!row && row.points >= Math.round(base * evScale(nActive));
  });
}

async function evPostOnce(env, key, text) {
  if (await kvGet(env, key)) return;
  await chanSend(env, { chan: CHANNEL }, { text });
  await kvSet(env, key, 1);
}

async function evProcessSegment(env, season, key, seg, isClan, active = 1) {
  const row = await env.DB.prepare("SELECT points FROM ev_seg WHERE season=? AND key=? AND seg=?").bind(season, key, seg).first();
  const need = isClan ? Math.round(EV.segments[seg] * evScale(active)) : EV_SOLO.segments[seg];
  if (!row || row.points < need) return false;

  const ordinary = "evseg:" + season + ":" + key + ":" + seg;
  if (!(await kvGet(env, ordinary))) {
    if (await evSegReward(env, season, key, seg, isClan))
      await kvSet(env, ordinary, 1);
  }

  if (!isClan) return true;
  const clan = +String(key).slice(1);
  const c = await env.DB.prepare("SELECT name FROM clans WHERE id=?").bind(clan).first();
  const name = (c && c.name) || "Клан";
  const firstSeg = "evfirst:" + season + ":seg" + seg;
  if (await evFirst(env, season, "seg" + seg, clan)) {
    if (await evClanGift(env, season, clan, seg, EV_PRIZES.seg.item, firstSeg, EV_PRIZES.seg.text)) {
      await evPostOnce(env, firstSeg + ":post",
        "🏆 ПЕРВЫЙ КЛАН — «" + name + "»\n\nЗакрыл сегмент " + (seg + 1) +
        " из 4 в «Поколении Эпох» раньше всех!\nКаждый участник, внёсший вклад в этот сегмент, получил " +
        EV_PRIZES.seg.text + ".\n\nКто следующий? 👉 @VoinyEpohBot");
    }
  }
  if (await evClanDone(env, season, clan, active) && await evFirst(env, season, "done", clan)) {
    if (await evClanGift(env, season, clan, null, EV_PRIZES.done.item, "evfirst:" + season + ":done", EV_PRIZES.done.text)) {
      await evPostOnce(env, "evfirst:" + season + ":done:post",
        "👑 ПЕРВЫМИ ЗАКРЫЛИ ВСЕ ВРАТА — клан «" + name + "»!\n\nКаждый участник, внёсший вклад в стройку, получил " +
        EV_PRIZES.done.text + ". 👉 @VoinyEpohBot");
    }
  }
  return true;
}

/* Сундук за сегмент — всем, кто действительно вносил очки именно в него. */
async function evSegReward(env, season, key, seg, isClan) {
  let ids = [];
  if (isClan) {
    ids = ((await env.DB.prepare(
      "SELECT uid FROM ev_seg_contrib WHERE season=? AND key=? AND seg=? AND points>0")
      .bind(season, key, seg).all()).results || []).map(r => r.uid);
  } else ids = [+String(key).slice(1)];
  let ok = true;
  for (const uid of ids) {
    try {
      const pid = "evseg:" + season + ":" + key + ":" + seg + ":" + uid;
      const g = await doAction(env, { id: uid, name: "Игрок" }, "grant",
        { item: "small", pid }, { grant: true });
      const nk = "evseg-notify:" + season + ":" + key + ":" + seg + ":" + uid;
      if (!(await kvGet(env, nk))) {
        const details = await kvGet(env, "loot:" + pid) || lootDetails(g.res);
        await kvSet(env, "loot:" + pid, details);
        await notify(env, uid, "🎁 Сегмент «" + (seg + 1) + "/4» закрыт!\n\nСодержимое Малого сундука:\n" +
          details, "🏛 Открыть ивент", PAGE + "?conq=1");
        await kvSet(env, nk, 1);
      }
    } catch (e) { ok = false; console.error("evseg grant", uid, e); }
  }
  return ok && ids.length > 0;
}

/* Награда клана выдаётся участникам именно по журналу вклада; попытки идемпотентны. */
async function evClanGift(env, season, clan, seg, item, pid, label) {
  const key = "c" + clan;
  const rows = seg == null
    ? (await env.DB.prepare("SELECT DISTINCT uid FROM ev_seg_contrib WHERE season=? AND key=? AND points>0").bind(season, key).all()).results || []
    : (await env.DB.prepare("SELECT DISTINCT uid FROM ev_seg_contrib WHERE season=? AND key=? AND seg=? AND points>0").bind(season, key, seg).all()).results || [];
  let ok = true;
  for (const r of rows) {
    try {
      const grantPid = pid + ":" + r.uid;
      const g = await doAction(env, { id: r.uid, name: "Игрок" }, "grant", { item, pid: grantPid }, { grant: true });
      const nk = pid + ":notify:" + r.uid, detailKey = "loot:" + grantPid;
      if (!(await kvGet(env, nk))) {
        const details = await kvGet(env, detailKey) || lootDetails(g.res);
        await kvSet(env, detailKey, details);
        try { await notify(env, r.uid, "🏆 Твой клан первым достиг рубежа в «Поколении Эпох»!\n\n" +
          label + "\nСодержимое:\n" + details, "🏛 Открыть ивент", PAGE + "?conq=1"); } catch (e) {}
        await kvSet(env, nk, 1);
      }
    } catch (e) { ok = false; console.error("evclan grant", r.uid, e); }
  }
  return ok && rows.length > 0;
}

/* Повторно обрабатываем закрытые сегменты после временной ошибки выдачи награды. */
let evRewardTickRunning = false;
async function evRewardTick(env) {
  if (evRewardTickRunning) return;
  evRewardTickRunning = true;
  try {
    await evEnsure(env);
    const season = EV.id;
    const now = Date.now();
    const rows = (await env.DB.prepare(
      "SELECT s.key,s.seg,s.points,ordinary.v AS ordinary " +
      "FROM ev_seg s LEFT JOIN kv ordinary ON ordinary.k='evseg:'||s.season||':'||s.key||':'||s.seg " +
      "WHERE s.season=? ORDER BY s.key,s.seg"
    ).bind(season).all()).results || [];
    const clanActivity = new Map((await env.DB.prepare(
      "SELECT clan,COUNT(*) AS n FROM users WHERE clan>0 AND seen>=? GROUP BY clan"
    ).bind(now - 3 * 864e5).all()).results.map(r => [r.clan, r.n]));
    const prefix = "evfirst:" + season + ":";
    const milestones = [...EV.segments.map((_, i) => "seg" + i), "done"];
    const status = new Map();
    for (const milestone of milestones) {
      const winner = +(await kvGet(env, prefix + milestone) || 0);
      const posted = winner && await kvGet(env, prefix + milestone + ":post");
      status.set(milestone, { winner, posted });
    }
    const needsMilestone = (milestone, clan) => {
      const { winner, posted } = status.get(milestone);
      return !winner || (winner === clan && !posted);
    };
    const qualified = new Map();
    for (const r of rows) {
      if (!r.key.startsWith("c")) continue;
      const clan = +r.key.slice(1);
      const active = clanActivity.get(clan) || 1;
      if (r.points < Math.round(EV.segments[r.seg] * evScale(active))) continue;
      if (r.seg < 0 || r.seg >= EV.segments.length) continue;
      if (!qualified.has(clan)) qualified.set(clan, new Set());
      qualified.get(clan).add(r.seg);
    }
    let sliceStarted = Date.now();
    for (const r of rows) {
      if (Date.now() - sliceStarted >= 15) {
        await new Promise(resolve => setTimeout(resolve, 0));
        sliceStarted = Date.now();
      }
      const isClan = r.key.startsWith("c");
      const clan = isClan ? +r.key.slice(1) : 0;
      const active = clanActivity.get(clan) || 1;
      const segments = qualified.get(clan);
      const ordinaryDone = r.ordinary === "1";
      if (isClan) {
        if (!segments?.has(r.seg)) continue;
        const retrySegment = needsMilestone("seg" + r.seg, clan);
        const retryDone = segments.size === EV.segments.length && needsMilestone("done", clan);
        if (ordinaryDone && !retrySegment && !retryDone) continue;
      } else if (ordinaryDone || r.points < EV_SOLO.segments[r.seg]) {
        continue;
      }
      try { await evProcessSegment(env, season, r.key, r.seg, isClan, active); }
      catch (e) { console.error("evreward retry", r.key, r.seg, e); }
    }
  } finally {
    evRewardTickRunning = false;
  }
}

/* сколько человек в клане реально играли за последние 3 дня */
async function evActive(env, clan) {
  if (!clan) return 1;
  try {
    const n = ((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE clan=? AND seen>=?")
      .bind(clan, Date.now() - 3 * 864e5).first()) || {}).n || 0;
    return Math.max(1, n);
  } catch (e) { return 1; }
}
/* множитель нормы: 10 активных = базовая норма, 30 = ×3, 5 = ×0,6 */
const evScale = active => Math.min(3, Math.max(0.6, active / 10));
/* дневной потолок клана на сегмент: 600 на активного (10 → 6000) */
const evClanCap = active => Math.round(1500 * active);

/* админ-инструменты для проверки ивента: только isAdmin */
async function evAdmin(env, me, p) {
  if (!isAdmin(env, me.id)) fail("Нет доступа");
  await evEnsure(env);
  const season = EV.id, now = Date.now(), day = mskDay(now);
  const { u } = await loadUser(env, me);
  const clan = (u && u.clan) || 0, key = evKey(u, me);
  const op = String(p.op || "");
  if (op === "points") {
    const seg = await evCurrentSeg(env, season, key, clan);
    const add = Math.max(0, Math.floor(+p.n || 5000));
    await env.DB.prepare("INSERT INTO ev_seg(season,key,seg,points,given,day) VALUES(?,?,?,?,0,?) " +
      "ON CONFLICT(season,key,seg) DO UPDATE SET points=points+excluded.points")
      .bind(season, key, seg, add, day).run();
    return { op, seg, add };
  }
  if (op === "close") {
    const n = Math.max(1, Math.min(EV.nodes.length, Math.floor(+p.n || 1)));
    const hp = evNodeHp(!!clan, n);
    await env.DB.prepare("INSERT INTO ev_node(season,key,n,hp,dmg,closed) VALUES(?,?,?,?,?,1) " +
      "ON CONFLICT(season,key,n) DO UPDATE SET dmg=excluded.hp,closed=1")
      .bind(season, key, n, hp, hp).run();
    return { op, n };
  }
  if (op === "reset") {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM ev_seg WHERE season=?").bind(season),
      env.DB.prepare("DELETE FROM ev_seg_contrib WHERE season=?").bind(season),
      env.DB.prepare("DELETE FROM ev_node WHERE season=?").bind(season),
      env.DB.prepare("DELETE FROM ev_hit WHERE season=?").bind(season),
      env.DB.prepare("DELETE FROM ev_contrib WHERE season=?").bind(season),
      env.DB.prepare("DELETE FROM ev_shop WHERE season=?").bind(season),
      env.DB.prepare("DELETE FROM kv WHERE k LIKE ?").bind("evseg:" + season + ":%"),
      env.DB.prepare("DELETE FROM kv WHERE k LIKE ?").bind("evfirst:" + season + ":%"),
      env.DB.prepare("DELETE FROM kv WHERE k=? OR k LIKE ? OR k LIKE ?")
        .bind("evsettle:" + season, "evsettle:paid:" + season + ":%", "evsettle:post:" + season + ":%"),
    ]);
    return { op };
  }
  fail("Нет такой операции");
}

/* =============== /ИВЕНТ =============== */

/* ===================== ⚔️ РЫЦАРЬ (этап 1): кузня, части с номерами, надеть, сталь, переплавка, топ =====================
   Карты не затрагиваются: отдельные таблицы kn_users и kn_items. Ключи только бесплатные. */
const knRnd=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
const knPub=r=>({id:r.id,set:r.set_id,slot:r.slot,forge:r.forge,no:r.no,q:r.q,v:r.v,sh:r.sh||0,lp:r.list_price==null?null:r.list_price});
async function knInsert(env,uid,x,strict){for(let f=x.forge;f>=(strict?x.forge:0);f--){const cap=KN_FORGE[f].cap;
  for(let t=0;t<6;t++){let no;
   if(cap){const used=new Set((await env.DB.prepare("SELECT no FROM kn_items WHERE set_id=? AND slot=? AND forge=?").bind(x.set,x.slot,f).all()).results.map(r=>r.no));no=0;for(let i=1;i<=cap;i++)if(!used.has(i)){no=i;break}if(!no)break}
   else no=(((await env.DB.prepare("SELECT MAX(no) AS m FROM kn_items WHERE set_id=? AND slot=? AND forge=0").bind(x.set,x.slot).first())||{}).m|0)+1+t;
   const it={set:x.set,slot:x.slot,forge:f,no,q:x.q};it.v=knValue(it);
   try{const r=await env.DB.prepare("INSERT INTO kn_items(owner,set_id,slot,forge,no,q,v,created) VALUES(?,?,?,?,?,?,?,?)").bind(uid,it.set,it.slot,f,no,it.q,it.v,Date.now()).run();
    it.id=r.meta.last_row_id||(await env.DB.prepare("SELECT id FROM kn_items WHERE set_id=? AND slot=? AND forge=? AND no=?").bind(it.set,it.slot,f,no).first()).id;return it}catch(e){if(!/UNIQUE/i.test(String(e&&e.message)))throw e}}}
 if(strict)fail("Тираж ковки «"+KN_FORGE[x.forge].k+"» для этой части закончился");fail("Кузня перегружена, попробуй ещё раз")}
async function knUser(env,uid){const now=Date.now();let u=await env.DB.prepare("SELECT * FROM kn_users WHERE uid=?").bind(uid).first();
 if(!u){const ins=await env.DB.prepare("INSERT OR IGNORE INTO kn_users(uid,keys,kt,created) VALUES(?,?,?,?)").bind(uid,KN_KEYS.start,now,now).run();
  if(ins.meta.changes===1){const eq={};for(let sl=0;sl<6;sl++){const it=await knInsert(env,uid,{set:"bronze",slot:sl,forge:0,q:80});eq[sl]=it.id}
   const P=knPower(KN_SLOTS.map((_,sl)=>({set:"bronze",slot:sl,forge:0,q:80})));
   await env.DB.prepare("UPDATE kn_users SET eq=?,look=?,pow=? WHERE uid=?").bind(JSON.stringify(eq),JSON.stringify(Array(6).fill("bronze")),P.pow,uid).run()}
  u=await env.DB.prepare("SELECT * FROM kn_users WHERE uid=?").bind(uid).first()}
 if(!Number.isInteger(u.keys)||!Number.isInteger(u.sp)){
  u=await env.DB.prepare("UPDATE kn_users SET keys=CAST(keys+0.000001 AS INTEGER),sp=CAST(sp AS INTEGER) WHERE uid=? RETURNING *").bind(uid).first()}
 if(u.keys<KN_KEYS.stock){const n=Math.floor((now-u.kt)/KN_KEYS.refill);if(n>0){const add=Math.min(n,KN_KEYS.stock-u.keys),kt=u.keys+add>=KN_KEYS.stock?now:u.kt+add*KN_KEYS.refill;
   const r=await env.DB.prepare("UPDATE kn_users SET keys=keys+?,kt=? WHERE uid=? AND kt=?").bind(add,kt,uid,u.kt).run();if(r.meta.changes){u.keys+=add;u.kt=kt}}}
 else if(now-u.kt>KN_KEYS.refill){await env.DB.prepare("UPDATE kn_users SET kt=? WHERE uid=?").bind(now,uid).run();u.kt=now}
 u.eq=JSON.parse(u.eq||"{}");return u}
async function knItems(env,uid){return (await env.DB.prepare("SELECT * FROM kn_items WHERE owner=? ORDER BY forge DESC,v DESC LIMIT 600").bind(uid).all()).results.map(knPub)}
async function knRecalc(env,uid,eq){const ids=Object.values(eq).filter(Boolean);const rows=ids.length?(await env.DB.prepare("SELECT * FROM kn_items WHERE owner=? AND id IN ("+ids.map(()=>"?").join(",")+")").bind(uid,...ids).all()).results.map(knPub):[];
 const by={};rows.forEach(r=>by[r.id]=r);const clean={},look=[],parts=[];for(let sl=0;sl<6;sl++){const it=by[eq[sl]];if(it&&it.slot===sl){clean[sl]=it.id;parts.push(it);look[sl]=it.set}else look[sl]=null}
 const P=knPower(parts);await env.DB.prepare("UPDATE kn_users SET eq=?,look=?,pow=? WHERE uid=?").bind(JSON.stringify(clean),JSON.stringify(look),P.pow,uid).run();return {eq:clean,pow:P.pow}}
async function knHour(env){return cached("knhour",15e3,async()=>{const h=await kvGet(env,"kn_hour");return h&&h.until>Date.now()?h.until:0})}
async function knView(env,uid,extra){const u=await knUser(env,uid),items=await knItems(env,uid),now=Date.now();
 const eqd=await knRecalc(env,uid,u.eq);
 return Object.assign({keys:u.keys,next:u.keys<KN_KEYS.stock?u.kt+KN_KEYS.refill:0,steel:u.steel,pe:u.pe,pm:u.pm,sp:u.sp%KN_KEYS.perSpins,eq:eqd.eq,pow:eqd.pow,rank:knRank(eqd.pow),items,forged:u.forged,engr:u.engr||"",smith:knSmithWeek(now),
  week:knWeekSet(now),night:knNight(now)?1:0,hour:await knHour(env),now,ak:await knAk(env,uid),hon:u.hon|0},extra||{})}
const knRareTxt=it=>{const S=KN_SETS[it.set],F=KN_FORGE[it.forge];if(it.forge>=3)return (it.forge===4?"💥 выковал ОШИБКУ КОВКИ":"🔱 выковал ЗОЛОТУЮ часть")+" · "+KN_SLOT_N[it.slot]+" «"+S.n+"» №"+it.no+(F.cap?"/"+F.cap:"");
 if(S.r===4)return "🦁 выковал ЛЕГЕНДАРНУЮ часть · "+KN_SLOT_N[it.slot]+" «"+S.n+"»";if(it.q>=99)return "⭐ выковал идеальную часть "+it.q+"% · "+KN_SLOT_N[it.slot]+" «"+S.n+"»";return ""};
/* ключи за прокрутки карт: каждые 10 прокруток +1, редкая карта +1 сверху. Карты при этом не меняются */
async function knOnSpins(env,uid,res){const cards=res&&(res.cards||(res.card?[res.card]:[]))||[];const n=cards.length;if(!n)return 0;
 const rare=cards.filter(c=>{const H=HEROES[c.h];return (H&&H[2]>=3)||c.f>=2}).length;
 const sp="CAST(sp AS INTEGER)", step=KN_KEYS.perSpins;
 const q="UPDATE kn_users SET keys=CAST(keys+0.000001 AS INTEGER)+("+sp+"+CAST(? AS INTEGER))/"+step+"-"+sp+"/"+step+"+?,sp="+sp+"+CAST(? AS INTEGER) WHERE uid=?";
 let r=await env.DB.prepare(q).bind(n,rare,n,uid).run();if(!r.meta.changes){await knUser(env,uid);r=await env.DB.prepare(q).bind(n,rare,n,uid).run()}
 return rare}
/* ⚔️ этап 4: поединки, честь, провиант, побратимы, подвиги, рейд ордена */
const knWk=now=>Math.floor((now+3*3600e3+3*864e5)/6048e5);
async function knDay(env,uid,day){await env.DB.prepare("UPDATE kn_users SET dd=?,dn=0,dx=0 WHERE uid=? AND (dd IS NULL OR dd<>?)").bind(day,uid,day).run()}
async function knAk(env,uid){const r={};(await env.DB.prepare("SELECT set_id,n FROM kn_ak WHERE uid=? AND n>0").bind(uid).all()).results.forEach(x=>r[x.set_id]=x.n);return r}
async function knAkAdd(env,uid,set,n){await env.DB.prepare("INSERT INTO kn_ak(uid,set_id,n) VALUES(?,?,?) ON CONFLICT(uid,set_id) DO UPDATE SET n=n+excluded.n").bind(uid,set,n).run()}
async function knHonor(env,uid,h,now){if(h<=0)return;const wk=knWk(now);await env.DB.prepare("UPDATE kn_users SET hon=hon+?,hw=CASE WHEN hwk=? THEN hw+? ELSE ? END,hwk=? WHERE uid=?").bind(h,wk,h,h,wk,uid).run()}
const knNm=async(env,uid)=>{const r=await env.DB.prepare("SELECT COALESCE(nick,name) AS n FROM users WHERE id=?").bind(uid).first();return (r&&r.n)||"Игрок"};
async function knDuelView(env,uid,extra){const now=Date.now(),day=mskDay(now);const u=await knUser(env,uid);await knDay(env,uid,day);
 const k=await env.DB.prepare("SELECT * FROM kn_users WHERE uid=?").bind(uid).first(),wk=knWk(now);
 let opp=(await env.DB.prepare("SELECT k.uid,k.pow,k.look,k.hon,COALESCE(u.nick,u.name) AS name FROM kn_users k JOIN users u ON u.id=k.uid WHERE k.uid<>? AND k.pow BETWEEN ? AND ? ORDER BY RANDOM() LIMIT 5").bind(uid,Math.floor(k.pow*.7),Math.ceil(k.pow*1.35)).all()).results;
 if(opp.length<3)opp=(await env.DB.prepare("SELECT k.uid,k.pow,k.look,k.hon,COALESCE(u.nick,u.name) AS name FROM kn_users k JOIN users u ON u.id=k.uid WHERE k.uid<>? AND k.pow>0 ORDER BY ABS(k.pow-?) LIMIT 5").bind(uid,k.pow).all()).results;
 const used={};(await env.DB.prepare("SELECT b,COUNT(*) n FROM kn_duels WHERE a=? AND day=? GROUP BY b").bind(uid,day).all()).results.forEach(r=>used[r.b]=r.n);
 const log=(await env.DB.prepare("SELECT d.*,ua.nick AS an,ua.name AS an2,ub.nick AS bn,ub.name AS bn2 FROM kn_duels d LEFT JOIN users ua ON ua.id=d.a LEFT JOIN users ub ON ub.id=d.b WHERE d.a=? OR d.b=? ORDER BY d.id DESC LIMIT 12").bind(uid,uid).all()).results
  .map(d=>({me:d.a===uid?"a":"b",who:d.a===uid?(d.bn||d.bn2||"Игрок"):(d.an||d.an2||"Игрок"),uid:d.a===uid?d.b:d.a,win:d.a===uid?!!d.win:!d.win,h:d.a===uid?d.ha:d.hb,combo:!!d.combo,t:d.t}));
 let bro=null,brq=null;if(k.bro){const b=await env.DB.prepare("SELECT dd,dn FROM kn_users WHERE uid=?").bind(k.bro).first();bro={uid:k.bro,name:await knNm(env,k.bro),today:!!(b&&b.dd===day&&b.dn>0)}}if(k.brq)brq={uid:k.brq,name:await knNm(env,k.brq)};
 const dx=Math.min(k.dx,KN_DUEL.foodMax),free=Math.max(0,KN_DUEL.free+dx-k.dn);
 return Object.assign({pow:k.pow,hon:k.hon,hw:k.hwk===wk?k.hw:0,title:knHonorT(k.hon),dn:k.dn,free,left:Math.max(0,KN_DUEL.max-k.dn),dx,price:KN_DUEL.price,tac:knMoves(JSON.parse(k.tac||"null")),
  fsLeft:k.fd===day?Math.max(0,KN_DUEL.foodSend-k.fs):KN_DUEL.foodSend,bro,brq,ak:await knAk(env,uid),
  opp:opp.map(o=>({uid:o.uid,name:o.name||"Игрок",pow:o.pow,hon:o.hon,title:knHonorT(o.hon),look:JSON.parse(o.look||"[]"),left:KN_DUEL.perOpp-(used[o.uid]|0)})),log},extra||{})}
async function knFeats(env,uid){const now=Date.now(),u=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(uid).first();let st={};try{st=JSON.parse(u&&u.state||"{}")}catch(e){}
 const M={};const wk=weekKey(now);
 M.boss=st.boss&&st.boss.w===wk?[wk,st.boss.dmg|0]:[wk,0];
 M.tower=st.tower&&st.tower.wk!=null?["t"+st.tower.wk,st.tower.wBest|0]:["-",0];
 M.arena=["life",st.totalWins|0];
 M.eras=["life",Object.values(st.eras||{}).filter(Boolean).length];
 const ch=await env.DB.prepare("SELECT week,n FROM clan_hits WHERE uid=? ORDER BY week DESC LIMIT 1").bind(uid).first();M.clan=ch?["c"+ch.week,ch.n|0]:["-",0];
 let ev=null;try{ev=await env.DB.prepare("SELECT season,SUM(used) AS s FROM ev_contrib WHERE uid=? GROUP BY season ORDER BY season DESC LIMIT 1").bind(uid).first()}catch(e){}M.event=ev?["e"+ev.season,ev.s|0]:["-",0];
 const got={};(await env.DB.prepare("SELECT id,per,tier FROM kn_feat WHERE uid=?").bind(uid).all()).results.forEach(r=>{(got[r.id+"|"+r.per]=got[r.id+"|"+r.per]||new Set()).add(r.tier)});
 return KN_FEATS.map(F=>{const [per,val]=M[F.id],reach=F.steps.filter(x=>val>=x).length,g=got[F.id+"|"+per]||new Set();let ready=0;for(let t=1;t<=reach;t++)if(!g.has(t))ready++;
  const next=F.steps.find(x=>val<x);return {id:F.id,set:F.set,n:F.n,u:F.u,val,next:next||null,ready,per,reach,week:per!=="life"}})}
async function knRaidState(env,uid,me){const now=Date.now(),wk=knWk(now),day=mskDay(now);const U=await env.DB.prepare("SELECT clan FROM users WHERE id=?").bind(uid).first();const clan=U&&U.clan|0;if(!clan)return {noclan:1};
 const C=await env.DB.prepare("SELECT id,name,owner,deputy FROM clans WHERE id=?").bind(clan).first();if(!C)return {noclan:1};
 const kn=(await env.DB.prepare("SELECT k.uid,k.pow,COALESCE(u.nick,u.name) AS name FROM users u JOIN kn_users k ON k.uid=u.id WHERE u.clan=? AND k.pow>0 ORDER BY k.pow DESC").bind(clan).all()).results;
 const base={clan,cname:C.name,lead:C.owner===uid||C.deputy===uid,knights:kn.length,need:KN_RAID.min,cpow:kn.reduce((a,b)=>a+b.pow,0)};
 if(kn.length<KN_RAID.min)return Object.assign(base,{locked:1});
 let R=await env.DB.prepare("SELECT * FROM kn_raid WHERE clan=? AND wk=?").bind(clan,wk).first();
 if(!R){const hp=Math.max(5000,kn.slice(0,10).reduce((a,b)=>a+b.pow,0)*KN_RAID.hpX);await env.DB.prepare("INSERT OR IGNORE INTO kn_raid(clan,wk,hp) VALUES(?,?,?)").bind(clan,wk,hp).run();R=await env.DB.prepare("SELECT * FROM kn_raid WHERE clan=? AND wk=?").bind(clan,wk).first()}
 const hits=(await env.DB.prepare("SELECT h.uid,SUM(h.dmg) AS d,COALESCE(u.nick,u.name) AS name FROM kn_raid_hit h JOIN users u ON u.id=h.uid WHERE h.clan=? AND h.wk=? GROUP BY h.uid ORDER BY d DESC LIMIT 15").bind(clan,wk).all()).results;
 const mine=await env.DB.prepare("SELECT dmg FROM kn_raid_hit WHERE clan=? AND wk=? AND uid=? AND day=?").bind(clan,wk,uid,day).first();
 return Object.assign(base,{hp:R.hp,dmg:Math.min(R.dmg,R.hp),killed:!!R.killed,hitToday:!!mine,hits:hits.map(h=>({uid:h.uid,name:h.name||"Игрок",d:h.d}))})}
/* 28.11 — разово: Хранитель Башни для ZZ_RUSLAN4IK_ZZ (купил за печати и не нашёл карту). Есть карта — подсказываем, какая; нет — выдаём */
async function keeperFixTick(env){const key="fix_keeper:zz_ruslan4ik_zz";if(await kvGet(env,key))return;
  const u=await env.DB.prepare("SELECT id,nick FROM users WHERE lower(nick)=?").bind("zz_ruslan4ik_zz").first();if(!u){await kvSet(env,key,{t:Date.now(),miss:1});return}
  let c=await env.DB.prepare("SELECT h,sn FROM cards WHERE owner=? AND how='tower_keeper' ORDER BY id DESC LIMIT 1").bind(u.id).first(),gave=0;
  if(!c){const r=await doAction(env,{id:u.id,name:u.nick||"Игрок"},"tower_grant",{kind:"tower_keeper"},{grant:true});const k=r&&(r.res||r).card;if(k){c={h:k.h,sn:k.sn};gave=1}}
  await kvSet(env,key,{t:Date.now(),uid:u.id,gave,h:c&&c.h});
  if(c){const nm=(HEROES[c.h]||[])[0]||"легендарный воин";
    try{await notify(env,u.id,(gave?"🛡 Хранитель Башни выдан!\n\n":"🛡 Твой Хранитель Башни уже в коллекции!\n\n")+"За печати Башни даётся легендарная карта. Твоя — «"+nm+"» (№ "+c.sn+").\n\nОткрой игру → «Карты» — она там. Спасибо, что покорял Башню! 🏰")}catch(e){console.error("keeperfix",e)}}}
async function knHonorWeekTick(env){const now=Date.now(),prev=knWk(now)-1,key="kn_honor_wk:"+prev;if(await kvGet(env,key))return;
 const top=(await env.DB.prepare("SELECT uid,hw FROM kn_users WHERE hwk=? AND hw>0 ORDER BY hw DESC LIMIT 10").bind(prev).all()).results;await kvSet(env,key,{t:now,n:top.length});
 for(let i=0;i<top.length;i++){const [k,st]=KN_HONOR_TOP[i],x=top[i];try{if(k)await knAkAdd(env,x.uid,"glad",k);await env.DB.prepare("UPDATE kn_users SET steel=steel+? WHERE uid=?").bind(st,x.uid).run();
  await notify(env,x.uid,"⚔️ Поединки рыцарей: "+(i+1)+" место по чести за неделю!\n\n"+(k?"+"+k+" 🗝 ключ «Гладиатор» · ":"")+"+"+st+" ⚙️ стали","⚔️ Рыцарь",PAGE+"?kn=duel")}catch(e){console.error("kn honor",x.uid,e&&e.message)}}}

/* ---------- 🏆 КОНКУРС TIKTOK 27.11 07:00 – 28.11 22:00 (МСК = Минск) ----------
   Условия: @VoinyEpohBot в нике/«О себе» + скрин топ-карты в комментарии под видео + «Я участвую» с ником TikTok.
   🥇 по лайкам в TikTok — выбирает админ ником TikTok, дальше автоматически: мифическая карта с ником победителя, рамка «Легенда».
   🥈 сет доспехов рыцаря «Знаменосец», 🥉 титул и рамка «Легенда» — бот разыгрывает сам в 22:00 среди проверенных участников. */
const TTK={start:Date.UTC(2026,10,27,4,0),end:Date.UTC(2026,10,28,19,0),p:"ttk1:"};
const TTK_RX=/(?<![A-Za-z0-9_])@VoinyEpohBot(?![A-Za-z0-9_])/i;
const TTK_POST_TXT={
 "27-5":["🏆 СТАРТ КОНКУРСА! ГЛАВНЫЙ ПРИЗ — ИМЕННАЯ КАРТА 1/1","В игре появится карта с ТВОИМ ником. Одна на всю игру — её не выбить и не купить."],
 "27-11":["🔥 КОНКУРС ИДЁТ — УЖЕ {n} УЧАСТНИКОВ","Покажи свою самую сильную карту — и забери именную карту 1/1."],
 "27-17":["🌙 ВЕЧЕР — САМОЕ ВРЕМЯ ПОКАЗАТЬ КОЛОДУ","Лайкай комментарии друзей — главный приз берёт скрин с наибольшим числом лайков."],
 "28-5":["⏰ ПОСЛЕДНИЙ ДЕНЬ КОНКУРСА!","Итоги сегодня в 22:00 по МСК. Успей оставить скрин своей карты."],
 "28-11":["⏳ ДО ИТОГОВ 8 ЧАСОВ","Уже {n} участников. Чей комментарий наберёт больше всех лайков — тот получит именную карту."],
 "28-17":["🚨 ПОСЛЕДНИЕ 2 ЧАСА!","В 22:00 закрываем приём. Не забудь нажать «Я участвую» в игре — без этого приз не выдать."]};
const TTK_POSTS=[27,28].flatMap(d=>[5,11,17].map(h=>({id:"ttk1-"+d+"-"+h,k:d+"-"+h,at:Date.UTC(2026,10,d,h,0),until:Date.UTC(2026,10,d,h+2,0),dm:h!==11})));
async function ttkCount(env){return ((await env.DB.prepare("SELECT COUNT(*) AS n FROM kv WHERE k LIKE ?").bind(TTK.p+"e:%").first())||{}).n||0}
async function ttkEntries(env){return (await env.DB.prepare("SELECT k,v FROM kv WHERE k LIKE ?").bind(TTK.p+"e:%").all()).results.map(r=>JSON.parse(r.v))}
async function ttkProfileOk(env,uid){if(env.DEV==="1")return true;const r=await tgApi(env,"getChat",{chat_id:uid});if(!r||!r.ok)return false;const P=r.result||{};
  return TTK_RX.test([P.first_name,P.last_name].filter(Boolean).join(" "))||TTK_RX.test(P.bio||"")}
async function ttkGive(env,uid,place){const u=await env.DB.prepare("SELECT id,name,nick FROM users WHERE id=?").bind(uid).first();if(!u)return null;const who={id:u.id,name:u.nick||u.name||"Игрок"};
  if(place===1){await doAction(env,who,"ttk_prize",{card:1},{grant:true});
    const e=await kvGet(env,TTK.p+"e:"+uid),nick="@"+String((e&&(e.tg||e.tt))||u.nick||u.name||"Легенда").replace(/^@/,"").slice(0,22);
    await env.DB.prepare("UPDATE cards SET nick=? WHERE owner=? AND how='ttk_named' AND nick IS NULL").bind(nick,uid).run();
    try{await notify(env,uid,"🏆 ТЫ ПОБЕДИЛ В КОНКУРСЕ!\n\nТвой комментарий собрал больше всех лайков. В твоей коллекции — ИМЕННАЯ КАРТА 1/1 с подписью «"+nick+"» и рамкой «Легенда». Она одна на всю игру. Поздравляем!","🃏 Смотреть карту",PAGE)}catch(e){}}
  else if(place===2){await knUser(env,uid);for(let sl=0;sl<6;sl++)await knInsert(env,uid,{set:"flag",slot:sl,forge:0,q:95});
    try{await notify(env,uid,"🥈 Ты выиграл 2-е место в конкурсе!\n\nВ арсенале твоего рыцаря — полный сет доспехов «Знаменосец». Его нет ни в кузне, ни у Оружейника.","⚔️ Надеть сет",PAGE+"?kn=ars")}catch(e){}}
  else{await doAction(env,who,"ttk_prize",{title:1},{grant:true});
    try{await notify(env,uid,"🥉 Ты выиграл 3-е место в конкурсе!\n\nТебе выдан титул «Легенда» 🌟 и рамка «Легенда» для любой карты.","🌟 Посмотреть",PAGE)}catch(e){}}
  return {uid,name:who.name}}
let ttkBusy=false;
async function ttkTick(env){const now=Date.now();if(ttkBusy||now<TTK.start-36e5||now>TTK.end+864e5)return;ttkBusy=true;
 try{
  /* напоминание админу вставить ссылку на видео */
  if(now>=TTK.start-36e5&&!(await kvGet(env,TTK.p+"url"))&&!(await kvGet(env,TTK.p+"urlwarn"))){await kvSet(env,TTK.p+"urlwarn",1);for(const a of ADMINS)try{await notify(env,a,"🎬 Конкурс TikTok стартует в 07:00 МСК. Вставь ссылку на видео: игра → главный экран → блок «Конкурс в TikTok» → поле для админа.","🏆 Открыть",PAGE+"?ttk=1")}catch(e){}}
  for(const P of TTK_POSTS){if(now<P.at||now>=P.until)continue;const T=TTK_POST_TXT[P.k],url=await kvGet(env,TTK.p+"url"),n=await ttkCount(env);
   const how="Как участвовать:\n1️⃣ Впиши @VoinyEpohBot в ник или «О себе» в Telegram\n2️⃣ Сделай скриншот своей самой сильной карты\n3️⃣ Оставь его в комментарии под нашим видео в TikTok"+(url?":\n"+url:" (ссылка — в игре)")+"\n4️⃣ Нажми «Я участвую» в игре и укажи ник TikTok";
   const prizes="🥇 Именная карта 1/1 с твоим ником — по лайкам на комментарии\n🥈 Сет доспехов рыцаря «Знаменосец»\n🥉 Титул и рамка «Легенда»\nУчастие бесплатное · итоги 28.11 в 22:00 МСК";
   const B={id:P.id,photo:P.k.startsWith("28-")?"assets/post-ttk-"+P.k+".jpg":"assets/post-ttk.jpg",btn:"🏆 Участвовать",link:"?ttk=1",chan:T[0].replace("{n}",n)+"\n\n"+T[1].replace("{n}",n)+"\n\n"+how+"\n\n"+prizes+"\n\n👉 @VoinyEpohBot",
     dm:P.dm?T[0].replace("{n}",n)+"\n\n"+T[1].replace("{n}",n)+"\n\n"+prizes:""};
   await blastRun(env,B)}
  /* 22:00 28.11 — бот сам разыгрывает 2-е и 3-е места среди проверенных */
  if(now>=TTK.end&&!(await kvGet(env,TTK.p+"auto"))){await kvSet(env,TTK.p+"auto",{t:now,run:1});
   const L=await ttkEntries(env),res=(await kvGet(env,TTK.p+"res"))||{};const used=new Set([res.w1&&res.w1.uid].filter(Boolean));const got=[];
   for(let i=L.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[L[i],L[j]]=[L[j],L[i]]}
   for(const e of L){if(got.length>=2)break;if(used.has(e.uid))continue;let ok=false;try{ok=await ttkProfileOk(env,e.uid)}catch(x){}if(ok){got.push(e.uid);used.add(e.uid)}}
   if(got[0])res.w2=await ttkGive(env,got[0],2);if(got[1])res.w3=await ttkGive(env,got[1],3);
   await kvSet(env,TTK.p+"res",res);await kvSet(env,TTK.p+"auto",{t:now,done:1,n:L.length});
   for(const a of ADMINS)try{await notify(env,a,"🏆 Конкурс TikTok закрыт. Участников: "+L.length+"\n🥈 "+(res.w2?res.w2.name:"—")+"\n🥉 "+(res.w3?res.w3.name:"—")+"\n\nВыбери 🥇 по лайкам: игра → блок конкурса → впиши ник TikTok победителя.","🏆 Открыть",PAGE+"?ttk=1")}catch(e){}}
 }finally{ttkBusy=false}}
async function ttkApi(env,me,a,p){const now=Date.now(),adm=isAdmin(env,me.id),ek=TTK.p+"e:"+me.id;
 if(a==="ttk_join"){if(now<TTK.start)fail("Конкурс начнётся 27.11 в 07:00 по МСК");if(now>=TTK.end)fail("Приём заявок закрыт");
  const tt=String(p.tt||"").trim().replace(/^@/,""),tg=String(p.tg||"").trim().replace(/^@/,"");
  if(!/^[A-Za-z0-9_.]{2,24}$/.test(tt))fail("Укажи свой ник в TikTok — латиницей, как в профиле");
  if(tg&&!/^[A-Za-z0-9_]{4,32}$/.test(tg))fail("Ник в Telegram — латиницей, без пробелов");
  if(!(await ttkProfileOk(env,me.id)))fail("Бот не видит @VoinyEpohBot в твоём имени или «О себе». Впиши, сохрани и нажми снова. Если «О себе» скрыто — впиши в имя");
  const busy=(await ttkEntries(env)).find(e=>e.uid!==me.id&&String(e.tt).toLowerCase()===tt.toLowerCase());if(busy)fail("Этот ник TikTok уже указал другой игрок");
  await env.DB.prepare("INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(ek,JSON.stringify({uid:me.id,name:String(me.name||"Игрок").slice(0,60),tt,tg,t:now})).run()}
 if(a==="ttk_url"){if(!adm)fail("Нет доступа");const u=String(p.url||"").trim();if(u&&!/^https:\/\/([a-z]+\.)?tiktok\.com\/\S+$/i.test(u))fail("Нужна ссылка вида https://www.tiktok.com/… или https://vm.tiktok.com/…");await kvSet(env,TTK.p+"url",u)}
 if(a==="ttk_first"){if(!adm)fail("Нет доступа");if(now<TTK.end)fail("Победителя выбираем после 22:00 28.11");const res=(await kvGet(env,TTK.p+"res"))||{};if(res.w1)fail("1-е место уже выдано: "+res.w1.name);
  const tt=String(p.tt||"").trim().replace(/^@/,"").toLowerCase(),e=(await ttkEntries(env)).find(x=>String(x.tt).toLowerCase()===tt);if(!e)fail("Среди участников нет ника TikTok @"+tt);
  if((res.w2&&res.w2.uid===e.uid)||(res.w3&&res.w3.uid===e.uid))fail("Этот игрок уже получил 2-е или 3-е место");
  const g=await kvGet(env,TTK.p+"w1lock");if(g)fail("Выдача уже идёт");await kvSet(env,TTK.p+"w1lock",now);
  try{res.w1=await ttkGive(env,e.uid,1);res.w1.tt=e.tt;await kvSet(env,TTK.p+"res",res)}catch(x){await env.DB.prepare("DELETE FROM kv WHERE k=?").bind(TTK.p+"w1lock").run();throw x}}
 const me_=await kvGet(env,ek),res=await kvGet(env,TTK.p+"res");
 const out={start:TTK.start,end:TTK.end,now,url:(await kvGet(env,TTK.p+"url"))||"",n:await ttkCount(env),me:me_?{tt:me_.tt,tg:me_.tg}:null,
  res:res?{w1:res.w1?res.w1.name:null,w2:res.w2?res.w2.name:null,w3:res.w3?res.w3.name:null}:null,admin:adm};
 if(adm)out.list=(await ttkEntries(env)).sort((x,y)=>y.t-x.t).slice(0,300).map(e=>({uid:e.uid,name:e.name,tt:e.tt,tg:e.tg}));
 return out}
async function knApi(env,me,a,p){const uid=me.id,now=Date.now();
 if(a==="kn_get")return knView(env,uid);
 if(a==="kn_forge"){const n=p.n===10?10:1;await knUser(env,uid);
  const r=await env.DB.prepare("UPDATE kn_users SET keys=keys-? WHERE uid=? AND keys>=?").bind(n,uid,n).run();if(!r.meta.changes)fail("Не хватает ключей 🔑");
  const u=await env.DB.prepare("SELECT pe,pm FROM kn_users WHERE uid=?").bind(uid).first();let pe=u.pe,pm=u.pm;const hour=!!(await knHour(env)),got=[];
  for(let i=0;i<n;i++){const x=knRoll(knRnd,{now,pe,pm,hour});const it=await knInsert(env,uid,x);const R=KN_SETS[it.set].r;pe=R>=2?0:pe+1;pm=R>=3?0:pm+1;it.pity=x.pity;got.push(it);
   const t=knRareTxt(it);if(t)await hypeAdd(env,uid,t,it.forge>=3||R===4)}
  await env.DB.prepare("UPDATE kn_users SET pe=?,pm=?,forged=forged+? WHERE uid=?").bind(pe,pm,n,uid).run();
  return knView(env,uid,{got})}
 if(a==="kn_equip"){const u=await knUser(env,uid);const it=await env.DB.prepare("SELECT * FROM kn_items WHERE id=? AND owner=?").bind(p.id|0,uid).first();if(!it)fail("Этой части у тебя нет");if(it.list_price!=null)fail("Часть выставлена на рынок — сначала сними лот");
  u.eq[it.slot]=it.id;await knRecalc(env,uid,u.eq);return knView(env,uid)}
 if(a==="kn_equip_set"){const u=await knUser(env,uid);const best=(await env.DB.prepare("SELECT * FROM kn_items WHERE owner=? AND set_id=? AND list_price IS NULL ORDER BY slot,forge DESC,q DESC").bind(uid,String(p.set||"")).all()).results;
  if(!best.length)fail("Этого сета у тебя нет");const seen=new Set();for(const it of best)if(!seen.has(it.slot)){seen.add(it.slot);u.eq[it.slot]=it.id}await knRecalc(env,uid,u.eq);return knView(env,uid)}
 if(a==="kn_scrap"){const u=await knUser(env,uid);const ids=[...new Set((Array.isArray(p.ids)?p.ids:[]).map(x=>x|0))].slice(0,100);if(!ids.length)fail("Выбери части");
  const worn=new Set(Object.values(u.eq));if(ids.some(i=>worn.has(i)))fail("Надетую часть сначала сними — надень вместо неё другую");
  const rows=(await env.DB.prepare("SELECT * FROM kn_items WHERE owner=? AND id IN ("+ids.map(()=>"?").join(",")+")").bind(uid,...ids).all()).results;if(rows.length!==ids.length)fail("Некоторых частей у тебя уже нет");
  if(rows.some(r=>r.forge===4))fail("«Ошибку ковки» разобрать нельзя — она одна на всю игру");if(rows.some(r=>r.list_price!=null))fail("Сначала сними части с рынка");
  const steel=rows.reduce((a,r)=>a+KN_RAR[KN_SETS[r.set_id]?KN_SETS[r.set_id].r:0].steel*(1+2*r.forge),0);
  const d=await env.DB.prepare("DELETE FROM kn_items WHERE owner=? AND id IN ("+ids.map(()=>"?").join(",")+")").bind(uid,...ids).run();if(d.meta.changes!==ids.length)fail("Попробуй ещё раз");
  await env.DB.prepare("UPDATE kn_users SET steel=steel+? WHERE uid=?").bind(steel,uid).run();return knView(env,uid,{steelGot:steel})}
 if(a==="kn_craft"){const S=KN_SETS[p.set],sl=p.slot|0;if(!S||S.src!=="forge"||!S.r&&S.r!==0||sl<0||sl>5)fail("Нет такой части");const cost=KN_RAR[S.r].craft;if(!cost)fail("Легендарные части не куются из стали — только выпадают");
  await knUser(env,uid);const r=await env.DB.prepare("UPDATE kn_users SET steel=steel-? WHERE uid=? AND steel>=?").bind(cost,uid,cost).run();if(!r.meta.changes)fail("Нужно "+cost+" стали 🔩");
  const it=await knInsert(env,uid,{set:p.set,slot:sl,forge:0,q:Math.min(98,70+Math.round(30*(knRnd()+knRnd()+knRnd())/3))});return knView(env,uid,{got:[it]})}
 if(a==="kn_merge"){const u=await knUser(env,uid);const ids=[...new Set((Array.isArray(p.ids)?p.ids:[]).map(x=>x|0))];if(ids.length!==KN_MERGE)fail("Нужно ровно 3 одинаковые части");
  const worn=new Set(Object.values(u.eq));if(ids.some(i=>worn.has(i)))fail("Надетую часть сначала сними");
  const rows=(await env.DB.prepare("SELECT * FROM kn_items WHERE owner=? AND id IN (?,?,?)").bind(uid,...ids).all()).results;if(rows.length!==3)fail("Некоторых частей у тебя уже нет");if(rows.some(r=>r.list_price!=null))fail("Сначала сними части с рынка");
  const a0=rows[0];if(rows.some(r=>r.set_id!==a0.set_id||r.slot!==a0.slot||r.forge!==a0.forge))fail("Части должны быть одного сета, слота и ковки");if(a0.forge>=4)fail("Выше «Ошибки ковки» ничего нет");
  const nf=a0.forge+1,cap=KN_FORGE[nf].cap;if(cap){const c=(await env.DB.prepare("SELECT COUNT(*) AS n FROM kn_items WHERE set_id=? AND slot=? AND forge=?").bind(a0.set_id,a0.slot,nf).first()).n;if(c>=cap)fail("Тираж ковки «"+KN_FORGE[nf].k+"» для этой части закончился")}
  const q=Math.round(rows.reduce((a,r)=>a+r.q,0)/3);const it=await knInsert(env,uid,{set:a0.set_id,slot:a0.slot,forge:nf,q},true);
  const d=await env.DB.prepare("DELETE FROM kn_items WHERE owner=? AND id IN (?,?,?)").bind(uid,...ids).run();if(d.meta.changes!==3){await env.DB.prepare("DELETE FROM kn_items WHERE id=?").bind(it.id).run();fail("Попробуй ещё раз")}const t=knRareTxt(it);if(t)await hypeAdd(env,uid,t,it.forge>=3);
  return knView(env,uid,{got:[it],merged:1})}

 /* ---------- этап 2: торговля ---------- */
 const free=async(id,need)=>{const u=await knUser(env,uid);const it=await env.DB.prepare("SELECT * FROM kn_items WHERE id=? AND owner=?").bind(id|0,uid).first();if(!it)fail("Этой части у тебя нет");
  if(Object.values(u.eq).includes(it.id))fail("Надетую часть сначала сними — надень вместо неё другую");if(need!=="listed"&&it.list_price!=null)fail("Часть выставлена на рынок — сначала сними лот");return {u,it}};
 const canTransfer=async()=>{const r=await env.DB.prepare("SELECT u.created,k.forged FROM users u LEFT JOIN kn_users k ON k.uid=u.id WHERE u.id=?").bind(uid).first();
  if(!r||Date.now()-(r.created||Date.now())<KN_TRADE.ageDays*864e5)fail("Передавать части можно с аккаунта старше "+KN_TRADE.ageDays+" дней");if((r.forged|0)<KN_TRADE.minForged)fail("Сначала выкуй в кузне "+KN_TRADE.minForged+" частей");};
 const capOf=it=>Math.max(1000,Math.round(knValue(it)*KN_TRADE.capX));
 const itemOf=r=>({set:r.set_id,slot:r.slot,forge:r.forge,no:r.no,q:r.q,sh:r.sh||0});
 const tell=(to,txt)=>notify(env,to,txt).catch(()=>{});
 if(a==="kn_list"){await canTransfer();const {it}=await free(p.id);const price=Math.round(+p.price||0),cap=capOf(itemOf(it));if(!(price>=1))fail("Укажи цену");if(price>cap)fail("Слишком дорого: потолок для этой части "+cap.toLocaleString("ru")+" 🪙");
  const vip=((await env.DB.prepare("SELECT vip_until FROM users WHERE id=?").bind(uid).first())||{}).vip_until>now;const n=(await env.DB.prepare("SELECT COUNT(*) AS n FROM kn_items WHERE owner=? AND list_price IS NOT NULL").bind(uid).first()).n;
  if(n>=(vip?KN_TRADE.lotsVip:KN_TRADE.lots))fail("Максимум "+(vip?KN_TRADE.lotsVip:KN_TRADE.lots)+" лотов одновременно");
  await env.DB.prepare("UPDATE kn_items SET list_price=?,listed_at=? WHERE id=? AND owner=? AND list_price IS NULL").bind(price,now,it.id,uid).run();return knView(env,uid)}
 if(a==="kn_unlist"){await env.DB.prepare("UPDATE kn_items SET list_price=NULL,listed_at=NULL WHERE id=? AND owner=?").bind(p.id|0,uid).run();return knView(env,uid)}
 if(a==="kn_market"){const W=["list_price IS NOT NULL"],B=[];if(p.slot!=null&&p.slot>=0){W.push("slot=?");B.push(p.slot|0)}if(p.forge!=null&&p.forge>=0){W.push("forge=?");B.push(p.forge|0)}if(p.set&&KN_SETS[p.set]){W.push("set_id=?");B.push(p.set)}
  const ord=p.sort==="cheap"?"list_price ASC":p.sort==="rare"?"forge DESC,list_price DESC":"listed_at DESC";
  const lots=(await env.DB.prepare("SELECT i.*,COALESCE(u.nick,u.name) AS name FROM kn_items i JOIN users u ON u.id=i.owner WHERE "+W.join(" AND ")+" ORDER BY "+ord+" LIMIT 60").bind(...B).all()).results.map(r=>Object.assign(knPub(r),{uid:r.owner,name:r.name||"Игрок",mine:r.owner===uid?1:0}));
  const orders=(await env.DB.prepare("SELECT o.*,COALESCE(u.nick,u.name) AS name FROM kn_orders o JOIN users u ON u.id=o.uid ORDER BY o.price DESC LIMIT 40").all()).results.map(o=>({id:o.id,uid:o.uid,name:o.name||"Игрок",set:o.set_id,slot:o.slot,forge:o.forge,price:o.price,mine:o.uid===uid?1:0}));
  const big=await cached("knbig",60e3,async()=>(await env.DB.prepare("SELECT * FROM kn_sales WHERE t>? ORDER BY price DESC LIMIT 1").bind(now-7*864e5).first()));
  return {lots,orders,big,smith:knSmithWeek(now)}}
 if(a==="kn_buy"){const it=await env.DB.prepare("SELECT * FROM kn_items WHERE id=? AND list_price IS NOT NULL").bind(p.id|0).first();if(!it)fail("Этот лот уже купили или сняли");if(it.owner===uid)fail("Это твой лот");
  if(Math.abs(it.list_price-(+p.price||0))>.001)fail("Продавец изменил цену, обнови рынок");await knUser(env,uid);
  const price=it.list_price,seller=it.owner;const take=await env.DB.prepare("UPDATE kn_items SET owner=?,list_price=NULL,listed_at=NULL WHERE id=? AND owner=? AND list_price=?").bind(uid,it.id,seller,price).run();if(take.meta.changes!==1)fail("Этот лот уже купили");
  const pay=await env.DB.prepare("UPDATE users SET cash=cash-? WHERE id=? AND cash>=?").bind(price,uid,price).run();
  if(pay.meta.changes!==1){await env.DB.prepare("UPDATE kn_items SET owner=?,list_price=?,listed_at=? WHERE id=? AND owner=?").bind(seller,price,now,it.id,uid).run();fail("Не хватает монет")}
  const got=Math.round(price*(1-KN_TRADE.fee));await env.DB.batch([env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=?").bind(got,seller),
   env.DB.prepare("INSERT INTO kn_sales(item,set_id,slot,forge,no,seller,buyer,price,how,t) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(it.id,it.set_id,it.slot,it.forge,it.no,seller,uid,price,"market",now)]);
  await tell(seller,"💰 Твою часть «"+KN_SETS[it.set_id].n+"» ("+KN_SLOT_N[it.slot]+") купили за "+Math.round(price).toLocaleString("ru")+" 🪙. Тебе +"+got.toLocaleString("ru")+" 🪙 (комиссия "+Math.round(KN_TRADE.fee*100)+"%)");
  delete topCache.knbig;return knView(env,uid,{bought:knPub(Object.assign(it,{owner:uid,list_price:null}))})}
 if(a==="kn_sell"){const ids=[...new Set((Array.isArray(p.ids)?p.ids:[p.id]).map(x=>x|0))].filter(Boolean).slice(0,50);if(!ids.length)fail("Выбери части");let sum=0;
  for(const id of ids){const {it}=await free(id);sum+=knQuickValue({...itemOf(it),v:it.v})}
  const idList=ids.map(()=>"?").join(",");
  const eligible="owner=? AND list_price IS NULL AND id IN ("+idList+") AND NOT EXISTS("+
    "SELECT 1 FROM kn_users k,json_each(k.eq) e WHERE k.uid=? AND e.value=kn_items.id)";
  const [removed,credited]=await env.DB.batch([
    env.DB.prepare("DELETE FROM kn_items WHERE "+eligible+" AND (SELECT COUNT(*) FROM kn_items WHERE "+eligible+")=?")
      .bind(uid,...ids,uid,uid,...ids,uid,ids.length),
    env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=? AND changes()=?").bind(sum,uid,ids.length)
  ]);
  if(removed.meta.changes!==ids.length||credited.meta.changes!==1)fail("Состав продажи изменился. Обнови арсенал");
  return knView(env,uid,{sold:sum})}
 if(a==="kn_ord_add"){const S=KN_SETS[p.set],sl=p.slot|0,f=p.forge|0,price=Math.round(+p.price||0);if(!S||sl<0||sl>5||f<0||f>4)fail("Нет такой части");if(!(price>=100))fail("Минимальная цена заказа 100 🪙");
  if(price>capOf({set:p.set,slot:sl,forge:f,no:2,q:100}))fail("Слишком дорого для этой части");
  const n=(await env.DB.prepare("SELECT COUNT(*) AS n FROM kn_orders WHERE uid=?").bind(uid).first()).n;if(n>=KN_TRADE.orders)fail("Максимум "+KN_TRADE.orders+" заказов");
  const pay=await env.DB.prepare("UPDATE users SET cash=cash-? WHERE id=? AND cash>=?").bind(price,uid,price).run();if(pay.meta.changes!==1)fail("Не хватает монет");
  await env.DB.prepare("INSERT INTO kn_orders(uid,set_id,slot,forge,price,created) VALUES(?,?,?,?,?,?)").bind(uid,p.set,sl,f,price,now).run();return {ok:1}}
 if(a==="kn_ord_cancel"){const o=await env.DB.prepare("SELECT * FROM kn_orders WHERE id=? AND uid=?").bind(p.id|0,uid).first();if(!o)fail("Заказа уже нет");
  const d=await env.DB.prepare("DELETE FROM kn_orders WHERE id=? AND uid=?").bind(o.id,uid).run();if(d.meta.changes===1)await env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=?").bind(o.price,uid).run();return {ok:1}}
 if(a==="kn_ord_fill"){const o=await env.DB.prepare("SELECT * FROM kn_orders WHERE id=?").bind(p.order|0).first();if(!o)fail("Заказ уже выполнен или отменён");if(o.uid===uid)fail("Это твой заказ");await canTransfer();
  const {it}=await free(p.id);if(it.set_id!==o.set_id||it.slot!==o.slot||it.forge!==o.forge)fail("Эта часть не подходит под заказ");
  const d=await env.DB.prepare("DELETE FROM kn_orders WHERE id=?").bind(o.id).run();if(d.meta.changes!==1)fail("Заказ уже выполнен");
  const mv=await env.DB.prepare("UPDATE kn_items SET owner=? WHERE id=? AND owner=? AND list_price IS NULL").bind(o.uid,it.id,uid).run();
  if(mv.meta.changes!==1){await env.DB.prepare("INSERT INTO kn_orders(id,uid,set_id,slot,forge,price,created) VALUES(?,?,?,?,?,?,?)").bind(o.id,o.uid,o.set_id,o.slot,o.forge,o.price,o.created).run();fail("Попробуй ещё раз")}
  const got=Math.round(o.price*(1-KN_TRADE.fee));await env.DB.batch([env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=?").bind(got,uid),
   env.DB.prepare("INSERT INTO kn_sales(item,set_id,slot,forge,no,seller,buyer,price,how,t) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(it.id,it.set_id,it.slot,it.forge,it.no,uid,o.uid,o.price,"order",now)]);
  await tell(o.uid,"📦 Твой заказ выполнен: «"+KN_SETS[it.set_id].n+"» ("+KN_SLOT_N[it.slot]+") №"+it.no+" уже в твоём арсенале");return knView(env,uid,{sold:got})}
 if(a==="kn_gift"){await canTransfer();let to=Math.floor(+p.to||0);if(!to&&p.nick){const r=await env.DB.prepare("SELECT id FROM users WHERE nick_key=?").bind(nickKey(String(p.nick).trim().replace(/^@/,""))).first();if(!r)fail("Игрок с таким ником не найден");to=r.id}
  if(!to||to===uid)fail("Кому подарить?");if(!(await env.DB.prepare("SELECT 1 FROM users WHERE id=?").bind(to).first()))fail("Игрок не найден");
  const {u,it}=await free(p.id);const day=mskDay(now);const gn=u.gd===day?u.gn:0;if(gn>=KN_TRADE.giftsDay)fail("Сегодня уже подарено "+KN_TRADE.giftsDay+" частей — завтра ещё");
  await knUser(env,to);const mv=await env.DB.prepare("UPDATE kn_items SET owner=? WHERE id=? AND owner=? AND list_price IS NULL").bind(to,it.id,uid).run();if(mv.meta.changes!==1)fail("Попробуй ещё раз");
  await env.DB.batch([env.DB.prepare("UPDATE kn_users SET gd=?,gn=? WHERE uid=?").bind(day,gn+1,uid),env.DB.prepare("INSERT INTO kn_sales(item,set_id,slot,forge,no,seller,buyer,price,how,t) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(it.id,it.set_id,it.slot,it.forge,it.no,uid,to,0,"gift",now)]);
  await tell(to,"🎁 "+(await nameOf(env,uid))+" подарил тебе часть доспеха: «"+KN_SETS[it.set_id].n+"» ("+KN_SLOT_N[it.slot]+") №"+it.no+". Загляни во вкладку «Рыцарь»!");return knView(env,uid)}
 if(a==="kn_inv"){const who=Math.floor(+p.uid||0);const u2=await env.DB.prepare("SELECT k.*,COALESCE(u.nick,u.name) AS name FROM kn_users k JOIN users u ON u.id=k.uid WHERE k.uid=?").bind(who).first();if(!u2)fail("У этого игрока ещё нет рыцаря");
  const eq=JSON.parse(u2.eq||"{}"),worn=new Set(Object.values(eq));const items=(await env.DB.prepare("SELECT * FROM kn_items WHERE owner=? ORDER BY forge DESC,v DESC LIMIT 200").bind(who).all()).results.map(r=>Object.assign(knPub(r),{worn:worn.has(r.id)?1:0}));
  return {uid:who,name:u2.name||"Игрок",pow:u2.pow,rank:knRank(u2.pow),look:JSON.parse(u2.look||"[]"),engr:u2.engr||"",items}}
 if(a==="kn_trade_offer"){await canTransfer();const to=Math.floor(+p.to||0);if(!to||to===uid)fail("С кем меняемся?");const extra=Math.round(+p.extra||0);
  const mine=p.mine?(await free(p.mine)).it:null;const th=p.theirs?await env.DB.prepare("SELECT * FROM kn_items WHERE id=? AND owner=?").bind(p.theirs|0,to).first():null;if(p.theirs&&!th)fail("Этой части у игрока уже нет");
  if(!mine&&!th)fail("Выбери, что меняем");if(!th&&extra<=0)fail("Укажи, что хочешь за свою часть");if(extra>0){const c=await env.DB.prepare("SELECT cash FROM users WHERE id=?").bind(uid).first();if(!c||c.cash<extra)fail("Не хватает монет на доплату")}
  const n=(await env.DB.prepare("SELECT COUNT(*) AS n FROM kn_trades WHERE a=? AND st=0").bind(uid).first()).n;if(n>=10)fail("Не больше 10 открытых предложений");
  await env.DB.prepare("INSERT INTO kn_trades(a,b,ai,bi,extra,st,t) VALUES(?,?,?,?,?,0,?)").bind(uid,to,mine?mine.id:null,th?th.id:null,extra,now).run();
  await tell(to,"🔄 "+(await nameOf(env,uid))+" предлагает обмен частями доспеха. Открой «Рыцарь» → «Рынок» → «Обмены»");return {ok:1}}
 if(a==="kn_trades"){const rows=(await env.DB.prepare("SELECT t.*,COALESCE(ua.nick,ua.name) AS an,COALESCE(ub.nick,ub.name) AS bn FROM kn_trades t JOIN users ua ON ua.id=t.a JOIN users ub ON ub.id=t.b WHERE (t.a=? OR t.b=?) AND t.st=0 ORDER BY t.id DESC LIMIT 30").bind(uid,uid).all()).results;
  const ids=[...new Set(rows.flatMap(r=>[r.ai,r.bi]).filter(Boolean))];const its=ids.length?(await env.DB.prepare("SELECT * FROM kn_items WHERE id IN ("+ids.map(()=>"?").join(",")+")").bind(...ids).all()).results:[];const by={};its.forEach(r=>by[r.id]=knPub(r));
  return {items:rows.map(r=>({id:r.id,a:r.a,b:r.b,an:r.an,bn:r.bn,ai:r.ai?by[r.ai]||null:null,bi:r.bi?by[r.bi]||null:null,extra:r.extra,in:r.b===uid?1:0}))}}
 if(a==="kn_trade_answer"){const t=await env.DB.prepare("SELECT * FROM kn_trades WHERE id=? AND st=0").bind(p.id|0).first();if(!t)fail("Предложение уже закрыто");
  if(!p.ok){if(t.a!==uid&&t.b!==uid)fail("Это не твоё предложение");await env.DB.prepare("UPDATE kn_trades SET st=? WHERE id=? AND st=0").bind(t.a===uid?3:2,t.id).run();if(t.b===uid)await tell(t.a,"🔄 Твоё предложение обмена отклонили");return {ok:1}}
  if(t.b!==uid)fail("Принять может только тот, кому предложили");await canTransfer();
  const chk=async(id,own)=>{if(!id)return null;const it=await env.DB.prepare("SELECT * FROM kn_items WHERE id=? AND owner=? AND list_price IS NULL").bind(id,own).first();if(!it)fail("Одной из частей уже нет или она на рынке");
   const k=await env.DB.prepare("SELECT eq FROM kn_users WHERE uid=?").bind(own).first();if(Object.values(JSON.parse((k&&k.eq)||"{}")).includes(id))fail("Одна из частей сейчас надета — её надо снять");return it};
  const ai=await chk(t.ai,t.a),bi=await chk(t.bi,t.b);
  const close=await env.DB.prepare("UPDATE kn_trades SET st=1 WHERE id=? AND st=0").bind(t.id).run();if(close.meta.changes!==1)fail("Предложение уже закрыто");
  if(t.extra>0){const pay=await env.DB.prepare("UPDATE users SET cash=cash-? WHERE id=? AND cash>=?").bind(t.extra,t.a,t.extra).run();if(pay.meta.changes!==1){await env.DB.prepare("UPDATE kn_trades SET st=2 WHERE id=?").bind(t.id).run();fail("У предложившего не хватает монет на доплату")}}
  if(t.extra<0){const pay=await env.DB.prepare("UPDATE users SET cash=cash-? WHERE id=? AND cash>=?").bind(-t.extra,uid,-t.extra).run();if(pay.meta.changes!==1){await env.DB.prepare("UPDATE kn_trades SET st=0 WHERE id=?").bind(t.id).run();fail("Не хватает монет на доплату")}}
  const B=[];if(ai)B.push(env.DB.prepare("UPDATE kn_items SET owner=? WHERE id=? AND owner=?").bind(t.b,ai.id,t.a));if(bi)B.push(env.DB.prepare("UPDATE kn_items SET owner=? WHERE id=? AND owner=?").bind(t.a,bi.id,t.b));
  if(t.extra>0)B.push(env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=?").bind(t.extra,t.b));if(t.extra<0)B.push(env.DB.prepare("UPDATE users SET cash=cash+? WHERE id=?").bind(-t.extra,t.a));
  for(const x of [ai,bi])if(x)B.push(env.DB.prepare("INSERT INTO kn_sales(item,set_id,slot,forge,no,seller,buyer,price,how,t) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(x.id,x.set_id,x.slot,x.forge,x.no,x.owner,x.owner===t.a?t.b:t.a,Math.abs(t.extra),"trade",now));
  await env.DB.batch(B);await tell(t.a,"🔄 Обмен состоялся! Загляни в арсенал рыцаря");return knView(env,uid,{traded:1})}
 if(a==="kn_smith_buy"){const set=String(p.set||""),sl=p.slot|0;if(!knSmithWeek(now).includes(set))fail("Этого сета сейчас нет у Оружейника");if(sl<0||sl>5)fail("Нет такой части");await knUser(env,uid);
  const price=knSmithPrice(set,sl);const pay=await env.DB.prepare("UPDATE users SET cash=cash-? WHERE id=? AND cash>=?").bind(price,uid,price).run();if(pay.meta.changes!==1)fail("Не хватает монет: нужно "+price.toLocaleString("ru")+" 🪙");
  const it=await knInsert(env,uid,{set,slot:sl,forge:0,q:Math.min(98,75+Math.round(23*(knRnd()+knRnd())/2))});return knView(env,uid,{got:[it]})}
 if(a==="kn_sharpen"){const it=await env.DB.prepare("SELECT * FROM kn_items WHERE id=? AND owner=?").bind(p.id|0,uid).first();if(!it)fail("Этой части у тебя нет");if((it.sh|0)>=KN_SHARP.max)fail("Заточена до максимума +"+KN_SHARP.max);
  const cost=knSharpCost(it.sh|0);const pay=await env.DB.prepare("UPDATE users SET cash=cash-? WHERE id=? AND cash>=?").bind(cost,uid,cost).run();if(pay.meta.changes!==1)fail("Не хватает монет: нужно "+cost.toLocaleString("ru")+" 🪙");
  const nx=Object.assign(itemOf(it),{sh:(it.sh|0)+1});await env.DB.prepare("UPDATE kn_items SET sh=?,v=? WHERE id=? AND owner=? AND sh=?").bind(nx.sh,knValue(nx),it.id,uid,it.sh|0).run();
  const u=await knUser(env,uid);await knRecalc(env,uid,u.eq);return knView(env,uid,{sharp:nx.sh})}
 if(a==="kn_engrave"){const txt=String(p.text||"").replace(/\s+/g," ").trim().slice(0,14);if(txt.length<2)fail("Надпись от 2 до 14 символов");if(/https?:|t\.me|@/i.test(txt))fail("Без ссылок");await knUser(env,uid);
  const pay=await env.DB.prepare("UPDATE users SET cash=cash-? WHERE id=? AND cash>=?").bind(KN_ENGR,uid,KN_ENGR).run();if(pay.meta.changes!==1)fail("Не хватает монет: нужно "+KN_ENGR.toLocaleString("ru")+" 🪙");
  await env.DB.prepare("UPDATE kn_users SET engr=? WHERE uid=?").bind(txt,uid).run();return knView(env,uid)}

 /* ---------- этап 3: витрина, косметика, уважение, Аллея героев ---------- */
 const cosOf=async who=>(await env.DB.prepare("SELECT k,from_uid FROM kn_cos WHERE uid=?").bind(who).all()).results;
 const showOf=async who=>(await env.DB.prepare("SELECT * FROM kn_show WHERE uid=?").bind(who).first())||{uid:who,cards:"[]",bg:null,fx:null,ga:null,gw:null,plate:null,ent:0,resp:0};
 if(a==="kn_show_get"){const who=Math.floor(+p.uid||0)||uid;const ku=await env.DB.prepare("SELECT k.*,COALESCE(u.nick,u.name) AS name,u.state AS st FROM kn_users k JOIN users u ON u.id=k.uid WHERE k.uid=?").bind(who).first();
  const sh=await showOf(who);let ids=[];try{ids=JSON.parse(sh.cards||"[]").map(x=>x|0).slice(0,KN_WALL)}catch(e){}
  let cards=ids.length?(await env.DB.prepare("SELECT * FROM cards WHERE owner=? AND id IN ("+ids.map(()=>"?").join(",")+")").bind(who,...ids).all()).results:[];
  if(!ids.length)cards=(await env.DB.prepare("SELECT * FROM cards WHERE owner=? ORDER BY v DESC LIMIT 3").bind(who).all()).results;
  cards=cards.sort((x,y)=>(ids.indexOf(x.id)+1||99)-(ids.indexOf(y.id)+1||99)).map(r=>pub(rowToCard(r)));
  const today=mskDay(now),me2=uid!==who?!!(await env.DB.prepare("SELECT 1 FROM kn_resp WHERE day=? AND a=? AND b=?").bind(today,uid,who).first()):true;
  const cos=await cosOf(who),gifts=cos.filter(c=>c.from_uid);let gnames={};for(const g of gifts.slice(0,10))gnames[g.k]=await nameOf(env,g.from_uid);
  let dg=false;try{dg=!!JSON.parse((ku&&ku.st)||"{}").dg}catch(e){}
  return {uid:who,name:ku?ku.name:await nameOf(env,who),has:!!ku,look:ku?JSON.parse(ku.look||"[]"):[],engr:ku?ku.engr||"":"",pow:ku?ku.pow:0,rank:knRank(ku?ku.pow:0),
   set:{bg:sh.bg,fx:sh.fx,ga:sh.ga?JSON.parse(sh.ga):null,gw:sh.gw?JSON.parse(sh.gw):null,plate:sh.plate,ent:sh.ent?1:0},cards,wall:ids,resp:sh.resp|0,resped:me2,dg,cos:who===uid?cos.map(c=>c.k):undefined,gifts:gnames}}
 if(a==="kn_show_set"){await knUser(env,uid);const have=new Set((await cosOf(uid)).map(c=>c.k)),own=(kind,v)=>!v||Object.keys(KN_COS).some(k=>KN_COS[k].kind===kind&&KN_COS[k].v===v&&have.has(k));
  const sh=await showOf(uid);const nx={cards:sh.cards,bg:sh.bg,fx:sh.fx,ga:sh.ga,gw:sh.gw,plate:sh.plate,ent:sh.ent};
  if(p.cards){const ids=[...new Set(p.cards.map(x=>x|0))].slice(0,KN_WALL);if(ids.length){const n=(await env.DB.prepare("SELECT COUNT(*) AS n FROM cards WHERE owner=? AND id IN ("+ids.map(()=>"?").join(",")+")").bind(uid,...ids).first()).n;if(n!==ids.length)fail("Некоторых карт у тебя уже нет")}nx.cards=JSON.stringify(ids)}
  for(const [f,kind] of [["bg","bg"],["fx","fx"],["plate","plate"]])if(f in p){const v=p[f]||null;if(!own(kind,v))fail("Это ещё не куплено");nx[f]=v}
  for(const f of ["ga","gw"])if(f in p){const g=p[f];if(!g||g.t==="none")nx[f]=null;else{if(!own("gr",g.t))fail("Это граффити ещё не куплено");nx[f]=JSON.stringify({t:g.t,c:KN_GCOLS.includes(g.c)?g.c:KN_GCOLS[0]})}}
  if("ent" in p){if(p.ent&&!own("ent","royal"))fail("Это ещё не куплено");nx.ent=p.ent?1:0}
  await env.DB.prepare("INSERT INTO kn_show(uid,cards,bg,fx,ga,gw,plate,ent) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET cards=excluded.cards,bg=excluded.bg,fx=excluded.fx,ga=excluded.ga,gw=excluded.gw,plate=excluded.plate,ent=excluded.ent").bind(uid,nx.cards||"[]",nx.bg,nx.fx,nx.ga,nx.gw,nx.plate,nx.ent|0).run();
  return {ok:1}}
 if(a==="kn_respect"){const who=Math.floor(+p.uid||0);if(!who||who===uid)fail("Себе уважение не дают 🙂");const r=await env.DB.prepare("INSERT OR IGNORE INTO kn_resp(day,a,b) VALUES(?,?,?)").bind(mskDay(now),uid,who).run();
  if(r.meta.changes!==1)fail("Сегодня ты уже выразил уважение этому рыцарю");await env.DB.prepare("INSERT INTO kn_show(uid,cards,resp) VALUES(?,'[]',1) ON CONFLICT(uid) DO UPDATE SET resp=resp+1").bind(who).run();
  if(Math.random()<.02)await env.DB.prepare("DELETE FROM kn_resp WHERE day<?").bind(mskDay(now-3*864e5)).run();return {resp:((await showOf(who)).resp)|0}}
 if(a==="kn_alley")return cached("knalley",20e3,async()=>{const st=(await env.DB.prepare("SELECT s.uid,s.until,k.look,COALESCE(u.nick,u.name) AS name FROM kn_statues s JOIN users u ON u.id=s.uid LEFT JOIN kn_users k ON k.uid=s.uid WHERE s.until>? ORDER BY s.id DESC LIMIT ?").bind(Date.now(),KN_STATUES).all()).results.map(r=>({uid:r.uid,name:r.name||"Игрок",look:JSON.parse(r.look||"[]"),until:r.until}));
  const fw=await kvGet(env,"kn_fw");return {statues:st,fw:fw&&fw.until>Date.now()?fw:null}});
 /* ---------- этап 4 ---------- */
 if(a==="kn_duel_get")return knDuelView(env,uid);
 if(a==="kn_tactic"){const m=knMoves(p.moves);if(!m)fail("Выбери 3 хода");await knUser(env,uid);await env.DB.prepare("UPDATE kn_users SET tac=? WHERE uid=?").bind(JSON.stringify(m),uid).run();return knDuelView(env,uid,{saved:1})}
 if(a==="kn_duel"){const m=knMoves(p.moves),opp=Math.floor(+p.uid||0),day=mskDay(now);if(!m)fail("Выбери 3 хода");if(!opp||opp===uid)fail("Нет такого соперника");
  await knUser(env,uid);await knDay(env,uid,day);const B=await env.DB.prepare("SELECT * FROM kn_users WHERE uid=?").bind(opp).first();if(!B||B.pow<=0)fail("Этот рыцарь ещё не вышел на поле");
  const n=(await env.DB.prepare("SELECT COUNT(*) n FROM kn_duels WHERE a=? AND b=? AND day=?").bind(uid,opp,day).first()).n;if(n>=KN_DUEL.perOpp)fail("С этим рыцарем сегодня уже "+KN_DUEL.perOpp+" поединка — выбери другого");
  const A=await env.DB.prepare("SELECT * FROM kn_users WHERE uid=?").bind(uid).first();if(A.dn>=KN_DUEL.max)fail("На сегодня поединков хватит: "+KN_DUEL.max+" в день");
  const paid=A.dn>=KN_DUEL.free+Math.min(A.dx,KN_DUEL.foodMax);
  const r0=await env.DB.prepare("UPDATE kn_users SET dn=dn+1 WHERE uid=? AND dd=? AND dn=?").bind(uid,day,A.dn).run();if(!r0.meta.changes)fail("Секунду, рыцарь ещё переводит дух");
  if(paid){const pay=await env.DB.prepare("UPDATE users SET cash=cash-? WHERE id=? AND cash>=?").bind(KN_DUEL.price,uid,KN_DUEL.price).run();if(pay.meta.changes!==1){await env.DB.prepare("UPDATE kn_users SET dn=dn-1 WHERE uid=? AND dn>0").bind(uid).run();fail("Бесплатные поединки кончились, а на платный не хватает: "+KN_DUEL.price.toLocaleString("ru")+" 🪙")}}
  const mb=knMoves(JSON.parse(B.tac||"null"))||[0,1,2].map(()=>"sdc"[Math.floor(knRnd()*3)]);
  const R=knDuel(knRnd,A.pow,B.pow,m,mb);let h=R.win?KN_DUEL.win+(B.pow>A.pow*1.1?KN_DUEL.upset:0):KN_DUEL.lose;if(R.win&&R.combo)h*=KN_DUEL.combo;
  let broB=false;if(A.bro){const b=await env.DB.prepare("SELECT dd,dn,bro FROM kn_users WHERE uid=?").bind(A.bro).first();broB=!!(b&&b.bro===uid&&b.dd===day&&b.dn>0);if(broB)h*=KN_DUEL.bro}
  h=Math.round(h);const hb=R.win?0:KN_DUEL.def;await knHonor(env,uid,h,now);if(hb)await knHonor(env,opp,hb,now);if(R.win)await env.DB.prepare("UPDATE kn_users SET steel=steel+2 WHERE uid=?").bind(uid).run();
  await env.DB.batch([
   env.DB.prepare("INSERT INTO kn_duels(a,b,win,ha,hb,combo,day,t,r) VALUES(?,?,?,?,?,?,?,?,?)").bind(uid,opp,R.win?1:0,h,hb,R.combo?1:0,day,now,JSON.stringify(R.rounds)),
   ...(R.win?[...sealMarks(env,uid,now,"kn",{opp}),...gateWinSql(env,uid,now,"kn",opp)]:[])
  ]);
  if((A.dn|0)<KN_DUEL.free)try{await tkAct(env,uid,"kn_duel",TK_OLD.act.kn_duel,"kn:"+uid+":"+day+":"+(A.dn|0),now)}catch(e){}
  if(R.win&&R.combo&&B.pow>A.pow*1.3)try{await hypeAdd(env,uid,"⚔️ разгадал защиту рыцаря «"+(await knNm(env,opp))+"» и победил сильнейшего!",false)}catch(e){}
  return knDuelView(env,uid,{res:{win:R.win,rounds:R.rounds,combo:R.combo,h,paid,bro:broB,steel:R.win?2:0,name:await knNm(env,opp),look:JSON.parse(B.look||"[]"),mlook:JSON.parse(A.look||"[]"),pow:B.pow,mpow:A.pow}})}
 if(a==="kn_food"){const to=Math.floor(+p.uid||0),day=mskDay(now);if(!to||to===uid)fail("Кому отправить провиант?");const T=await env.DB.prepare("SELECT uid FROM kn_users WHERE uid=?").bind(to).first();if(!T)fail("У этого игрока ещё нет рыцаря");await knUser(env,uid);
  const ins=await env.DB.prepare("INSERT OR IGNORE INTO kn_food(day,a,b) VALUES(?,?,?)").bind(day,uid,to).run();if(!ins.meta.changes)fail("Сегодня ты уже отправлял ему провиант");
  const lim=await env.DB.prepare("UPDATE kn_users SET fs=CASE WHEN fd=? THEN fs+1 ELSE 1 END,fd=? WHERE uid=? AND (fd IS NULL OR fd<>? OR fs<?)").bind(day,day,uid,day,KN_DUEL.foodSend).run();
  if(!lim.meta.changes){await env.DB.prepare("DELETE FROM kn_food WHERE day=? AND a=? AND b=?").bind(day,uid,to).run();fail("Провиант на сегодня кончился: "+KN_DUEL.foodSend+" в день")}
  await knDay(env,to,day);await env.DB.prepare("UPDATE kn_users SET dx=MIN(dx+1,?) WHERE uid=?").bind(KN_DUEL.foodMax,to).run();
  try{await notify(env,to,"🍖 "+(await knNm(env,uid))+" прислал провиант твоему рыцарю: +1 бесплатный поединок сегодня!","⚔️ В бой",PAGE+"?kn=duel")}catch(e){}
  return knDuelView(env,uid,{sent:1})}
 if(a==="kn_bro_ask"){const to=Math.floor(+p.uid||0);if(!to||to===uid)fail("Выбери побратима");const A=await knUser(env,uid);if(A.bro)fail("У тебя уже есть побратим");
  const T=await env.DB.prepare("SELECT bro FROM kn_users WHERE uid=?").bind(to).first();if(!T)fail("У этого игрока ещё нет рыцаря");if(T.bro)fail("У него уже есть побратим");
  await env.DB.prepare("UPDATE kn_users SET brq=? WHERE uid=? AND bro=0").bind(uid,to).run();try{await notify(env,to,"🤝 "+(await knNm(env,uid))+" зовёт тебя в побратимы! Вместе — +20% чести в поединках, когда оба бьётесь в один день.","🤝 Ответить",PAGE+"?kn=duel")}catch(e){}
  return {ok:1}}
 if(a==="kn_bro_ok"){const A=await knUser(env,uid),x=A.brq|0;if(!x)fail("Приглашений нет");if(A.bro)fail("У тебя уже есть побратим");
  const r1=await env.DB.prepare("UPDATE kn_users SET bro=?,brq=0 WHERE uid=? AND bro=0").bind(x,uid).run();if(!r1.meta.changes)fail("Попробуй ещё раз");
  const r2=await env.DB.prepare("UPDATE kn_users SET bro=?,brq=0 WHERE uid=? AND bro=0").bind(uid,x).run();if(!r2.meta.changes){await env.DB.prepare("UPDATE kn_users SET bro=0 WHERE uid=?").bind(uid).run();fail("Он уже нашёл другого побратима")}
  try{await notify(env,x,"🤝 "+(await knNm(env,uid))+" принял братство! Теперь вы побратимы.","⚔️ Рыцарь",PAGE+"?kn=duel")}catch(e){}return knDuelView(env,uid)}
 if(a==="kn_bro_no"){await env.DB.prepare("UPDATE kn_users SET brq=0 WHERE uid=?").bind(uid).run();return knDuelView(env,uid)}
 if(a==="kn_bro_leave"){const A=await knUser(env,uid);if(!A.bro)fail("Побратима нет");await env.DB.prepare("UPDATE kn_users SET bro=0 WHERE uid=? AND bro=?").bind(A.bro,uid).run();await env.DB.prepare("UPDATE kn_users SET bro=0 WHERE uid=?").bind(uid).run();return knDuelView(env,uid)}
 if(a==="kn_feats"){await knUser(env,uid);return {feats:await knFeats(env,uid),ak:await knAk(env,uid)}}
 if(a==="kn_feat_claim"){await knUser(env,uid);const F=(await knFeats(env,uid)).find(f=>f.id===p.id);if(!F)fail("Нет такого подвига");if(!F.ready)fail("Награда за этот подвиг уже получена");let n=0;
  for(let t=1;t<=F.reach;t++){const r=await env.DB.prepare("INSERT OR IGNORE INTO kn_feat(uid,id,per,tier) VALUES(?,?,?,?)").bind(uid,F.id,F.per,t).run();if(r.meta.changes)n++}
  if(n)await knAkAdd(env,uid,F.set,n);return {got:n,set:F.set,feats:await knFeats(env,uid),ak:await knAk(env,uid)}}
 if(a==="kn_award_open"){const set=String(p.set||"");if(!KN_SETS[set]||KN_SETS[set].src!=="award")fail("Нет такого наградного сета");await knUser(env,uid);
  const r=await env.DB.prepare("UPDATE kn_ak SET n=n-1 WHERE uid=? AND set_id=? AND n>=1").bind(uid,set).run();if(!r.meta.changes)fail("Нет ключа «"+KN_SETS[set].n+"» — его дают за подвиги");
  let it;try{it=await knInsert(env,uid,knAwardRoll(knRnd,set))}catch(e){await knAkAdd(env,uid,set,1);throw e}
  try{const t=knRareTxt(it);await hypeAdd(env,uid,t||("🏅 получил наградную часть «"+KN_SETS[set].n+"»"),it.forge>=3)}catch(e){}
  return knView(env,uid,{got:[it],ak:await knAk(env,uid)})}
 if(a==="kn_raid_get"){await knUser(env,uid);return knRaidState(env,uid)}
 if(a==="kn_raid_hit"){const k=await knUser(env,uid);const S0=await knRaidState(env,uid);if(S0.noclan)fail("Рейд ордена — для клана. Вступи в клан на доске набора");if(S0.locked)fail("Нужно "+KN_RAID.min+" рыцарей в клане, сейчас "+S0.knights);if(S0.killed)fail("Чёрный рыцарь этой недели уже повержен");
  const k2=await env.DB.prepare("SELECT pow FROM kn_users WHERE uid=?").bind(uid).first();if(!k2.pow)fail("Сначала надень доспех");const wk=knWk(now),day=mskDay(now),dmg=Math.round(k2.pow*(.9+.2*knRnd()));
  const ins=await env.DB.prepare("INSERT OR IGNORE INTO kn_raid_hit(clan,wk,uid,day,dmg) VALUES(?,?,?,?,?)").bind(S0.clan,wk,uid,day,dmg).run();if(!ins.meta.changes)fail("Сегодня ты уже бил — приходи завтра");
  const up=await env.DB.prepare("UPDATE kn_raid SET dmg=dmg+? WHERE clan=? AND wk=? AND killed=0").bind(dmg,S0.clan,wk).run();if(!up.meta.changes){await env.DB.prepare("DELETE FROM kn_raid_hit WHERE clan=? AND wk=? AND uid=? AND day=?").bind(S0.clan,wk,uid,day).run();fail("Чёрный рыцарь этой недели уже повержен")}
  let kill=false;const kr=await env.DB.prepare("UPDATE kn_raid SET killed=1 WHERE clan=? AND wk=? AND killed=0 AND dmg>=hp").bind(S0.clan,wk).run();
  if(kr.meta.changes){kill=true;const L=(await env.DB.prepare("SELECT DISTINCT uid FROM kn_raid_hit WHERE clan=? AND wk=?").bind(S0.clan,wk).all()).results;
   for(const x of L){try{await knAkAdd(env,x.uid,"banner",1);await env.DB.prepare("UPDATE kn_users SET steel=steel+? WHERE uid=?").bind(KN_RAID.steel,x.uid).run();if(x.uid!==uid)await notify(env,x.uid,"🏴 Орден «"+S0.cname+"» поверг Чёрного рыцаря! Тебе: 🗝 ключ «Знамя ордена» и +"+KN_RAID.steel+" ⚙️ стали.","⚔️ Рыцарь",PAGE+"?kn=duel")}catch(e){}}
   try{await hypeAdd(env,uid,"🏴 добил Чёрного рыцаря — орден «"+S0.cname+"» празднует!",true)}catch(e){}}
  return Object.assign(await knRaidState(env,uid),{hit:dmg,kill})}
 if(a==="kn_board_get"){const L=(await env.DB.prepare("SELECT b.clan,b.min,b.txt,b.t,c.name,(SELECT COUNT(*) FROM users WHERE clan=b.clan) AS mem,(SELECT COUNT(*) FROM users u JOIN kn_users k ON k.uid=u.id WHERE u.clan=b.clan AND k.pow>0) AS kn,(SELECT COALESCE(SUM(k.pow),0) FROM users u JOIN kn_users k ON k.uid=u.id WHERE u.clan=b.clan) AS cp FROM kn_board b JOIN clans c ON c.id=b.clan WHERE b.t>? ORDER BY b.t DESC LIMIT 30").bind(now-7*864e5).all()).results;
  const k=await knUser(env,uid),U=await env.DB.prepare("SELECT clan FROM users WHERE id=?").bind(uid).first();let lead=false,mine=null;if(U&&U.clan){const C=await env.DB.prepare("SELECT owner,deputy FROM clans WHERE id=?").bind(U.clan).first();lead=!!(C&&(C.owner===uid||C.deputy===uid));mine=L.find(x=>x.clan===U.clan)||null}
  return {list:L.map(x=>({clan:x.clan,name:x.name,min:x.min,txt:x.txt||"",mem:x.mem,kn:x.kn,cp:x.cp,max:CLAN.max})),inClan:!!(U&&U.clan),lead,mine,pow:k.pow||0}}
 if(a==="kn_board_set"){const U=await env.DB.prepare("SELECT clan FROM users WHERE id=?").bind(uid).first();if(!U||!U.clan)fail("Ты не в клане");const C=await env.DB.prepare("SELECT owner,deputy FROM clans WHERE id=?").bind(U.clan).first();if(!C||(C.owner!==uid&&C.deputy!==uid))fail("Объявление дают глава и правая рука");
  if(p.off){await env.DB.prepare("DELETE FROM kn_board WHERE clan=?").bind(U.clan).run();return {ok:1}}
  const txt=String(p.txt||"").replace(/\s+/g," ").trim().slice(0,80);if(/https?:|t\.me|@/i.test(txt))fail("Без ссылок");const min=Math.max(0,Math.min(1000,Math.floor(+p.min||0)));
  await env.DB.prepare("INSERT INTO kn_board(clan,min,txt,t) VALUES(?,?,?,?) ON CONFLICT(clan) DO UPDATE SET min=excluded.min,txt=excluded.txt,t=excluded.t").bind(U.clan,min,txt,now).run();return {ok:1}}
 if(a==="kn_top"&&p.kind==="honor"){const wk=knWk(now);const items=await cached("knhon",60e3,async()=>(await env.DB.prepare("SELECT k.uid,k.hw,k.hon,k.look,COALESCE(u.nick,u.name) AS name FROM kn_users k JOIN users u ON u.id=k.uid WHERE k.hwk=? AND k.hw>0 ORDER BY k.hw DESC LIMIT 50").bind(wk).all()).results.map(r=>({uid:r.uid,name:r.name||"Игрок",pow:r.hw,rank:"⚜️ "+knHonorT(r.hon),look:JSON.parse(r.look||"[]")})));
  return {items,me:{}}}
 if(a==="kn_top"&&p.kind==="clan"){const items=await cached("knclan",60e3,async()=>(await env.DB.prepare("SELECT u.clan,c.name,SUM(k.pow) AS p,COUNT(*) AS n FROM kn_users k JOIN users u ON u.id=k.uid JOIN clans c ON c.id=u.clan WHERE u.clan>0 AND k.pow>0 GROUP BY u.clan ORDER BY p DESC LIMIT 30").all()).results.map(r=>({clan:r.clan,name:r.name,pow:r.p,rank:r.n+" рыцарей",look:[]})));
  return {items,me:{}}}
 if(a==="kn_top"&&p.kind==="resp"){const items=await cached("knresp",60e3,async()=>(await env.DB.prepare("SELECT s.uid,s.resp,k.look,k.pow,COALESCE(u.nick,u.name) AS name FROM kn_show s JOIN users u ON u.id=s.uid LEFT JOIN kn_users k ON k.uid=s.uid WHERE s.resp>0 ORDER BY s.resp DESC LIMIT 50").all()).results.map(r=>({uid:r.uid,name:r.name||"Игрок",pow:r.resp,rank:"👍 уважение",look:JSON.parse(r.look||"[]")})));
  const mr=(await showOf(uid)).resp|0;return {items,me:{pow:mr,place:mr?(await env.DB.prepare("SELECT COUNT(*)+1 AS n FROM kn_show WHERE resp>?").bind(mr).first()).n:null}}}
 if(a==="kn_top"){const items=await cached("kntop",60e3,async()=>(await env.DB.prepare("SELECT k.uid,k.pow,k.look,COALESCE(u.nick,u.name) AS name,u.vip_until AS vu FROM kn_users k JOIN users u ON u.id=k.uid WHERE k.pow>0 ORDER BY k.pow DESC LIMIT 50").all()).results
   .map(r=>({uid:r.uid,name:r.name||"Игрок",pow:r.pow,rank:knRank(r.pow),look:JSON.parse(r.look||"[]"),vip:(r.vu||0)>Date.now()?1:0})));
  const me2=await env.DB.prepare("SELECT pow FROM kn_users WHERE uid=?").bind(uid).first(),pw=me2?me2.pow:0;
  const place=pw?(await env.DB.prepare("SELECT COUNT(*)+1 AS n FROM kn_users WHERE pow>?").bind(pw).first()).n:null;return {items,me:{pow:pw,place}}}
 if(a==="kn_feed")return {items:await cached("knfeed",20e3,async()=>(await env.DB.prepare("SELECT i.*,COALESCE(u.nick,u.name) AS name FROM kn_items i JOIN users u ON u.id=i.owner WHERE i.forge>=2 OR i.q>=99 ORDER BY i.id DESC LIMIT 20").all()).results.map(r=>Object.assign(knPub(r),{uid:r.owner,name:r.name||"Игрок",t:r.created})))};
 if(a==="kn_admin"){if(!isAdmin(env,uid))fail("Нет доступа");if(p.op==="hour"){const until=now+Math.max(10,Math.min(240,p.min|0||60))*6e4;await kvSet(env,"kn_hour",{until});delete topCache.knhour;return {until}}
  if(p.op==="keys"){await knUser(env,uid);await env.DB.prepare("UPDATE kn_users SET keys=keys+? WHERE uid=?").bind(Math.max(0,Math.min(1000,p.n|0)),uid).run();return knView(env,uid)}fail("Нет такой операции")}
 fail("Неизвестное действие")}
/* =============== /РЫЦАРЬ =============== */

async function handle(req,env){{
    if(req.method==="OPTIONS")return new Response(null,{headers:CORS});
    const url=new URL(req.url);
    if(req.method==="GET"&&url.pathname==="/setup"){await ensureSchema(env);return setup(env,url.origin)}
    if(req.method==="GET"&&url.pathname.startsWith("/mp/")){await ensureSchema(env);const r=await env.DB.prepare("SELECT img FROM map_photo WHERE uid=? AND st=1").bind(Math.floor(+url.pathname.slice(4).replace(/\D/g,""))||0).first();
      if(!r)return new Response("",{status:404,headers:CORS});const m=/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(r.img||"");if(!m)return new Response("",{status:404,headers:CORS});
      return new Response(Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0)),{headers:{...CORS,"Content-Type":m[1],"Cache-Control":"public, max-age=600"}})}
    if(req.method==="GET"&&url.pathname.startsWith("/go/")){await ensureSchema(env);return adGo(env,req,decodeURIComponent(url.pathname.slice(4)))}
    if(req.method==="GET"&&url.pathname==="/remind"&&env.DEV==="1")return J(await reminders(env));   // только для проверки
    if(req.method==="GET"&&url.pathname==="/export"){await ensureSchema(env);if(req.headers.get("X-Export-Key")!==await exportKey(env))return J({ok:false,err:"нет доступа"},403);return exportChunk(env,url)}
    if(req.method==="GET")return J({ok:true,game:"Воины Эпох",server:"работает"});
    if(url.pathname==="/tg"){   // сообщения боту от Telegram
      if(req.headers.get("X-Telegram-Bot-Api-Secret-Token")!==await hookSecret(env))return new Response("no",{status:403});
      await ensureSchema(env);try{await onUpdate(env,await req.json())}catch(e){console.error("bot",e)}return new Response("ok")}
    let me=null;
    await ensureSchema(env);
    if(await maintenance(env))return J({ok:false,err:"Технические работы: игра переезжает на новый сервер. Вернёмся через несколько минут ⚔️"});
    if(env.DEV==="1"&&req.headers.get("X-Dev-User"))me={id:+req.headers.get("X-Dev-User")||1,name:"Тестер "+req.headers.get("X-Dev-User"),start:req.headers.get("X-Dev-Start")||"",dev:1};
    else me=await checkInit(req.headers.get("X-Init-Data"),env.BOT_TOKEN);
    if(!me)return J({ok:false,err:"Открой игру через бота в Telegram"},401);
    let body;try{body=await req.json()}catch(e){return J({ok:false,err:"Плохой запрос"},400)}
    const a=String(body.a||""),p=body.p||{};
    if(a==="open"||a==="open_multi")CLREQ.set(req,{uid:me.id,n:a==="open"?1:Math.max(1,Math.min(50,+p.n||1))});

    if(/^b3_(get|cr|setup|rep|find|attack)$/.test(a)){try{const res=await b3Api(env,me,a,p);return J(a==="b3_attack"?{ok:true,res,S:await stateFor(env,me)}:{ok:true,res})}catch(e){if(e instanceof GameError)return J({ok:false,err:e.message});throw e}}
    if(a==="sq_get"){try{return J({ok:true,res:await sqApi(env,me)})}catch(e){if(e instanceof GameError)return J({ok:false,err:e.message});throw e}}
    if(a==="ally_get"||a==="ally_claim"){try{return J({ok:true,res:await allyApi(env,me,a,p)})}catch(e){if(e instanceof GameError)return J({ok:false,err:e.message});throw e}}
    if(/^ded_(state|wish|gift)$/.test(a)){try{return J({ok:true,res:await dedApi(env,me,a,p)})}catch(e){if(e instanceof GameError)return J({ok:false,err:e.message});throw e}}
    if(a==="pc_avatar"){try{return J({ok:true,res:await pcAvatarSend(env,me,p)})}catch(e){if(e instanceof GameError)return J({ok:false,err:e.message});throw e}}
    if(/^profile_contest_(get|join|draw|reroll|award)$/.test(a)){
      try{return J({ok:true,res:await profileContestApi(env,me,a,p)})}
      catch(e){if(e instanceof GameError)return J({ok:false,err:e.message});throw e}
    }
    if(a==="tk_ping"){return J({ok:true,res:await tkPing(env,me,p)})}
    if(a==="lot_get")return J({ok:true,res:await lotGet(env,me)});
    if(/^fol_(info|claim|feed|top)$/.test(a))try{return J({ok:true,res:await folApi(env,me,a,p),S:a==="fol_claim"?await stateFor(env,me):undefined})}catch(e){if(e instanceof GameError)return J({ok:false,err:e.message});throw e}
    if(a==="pair_list"||a==="pair_claim"||a==="cw_get")try{if(a==="pair_list")return J({ok:true,res:await pairList(env,me)});if(a==="pair_claim")return J({ok:true,res:await pairClaim(env,me,p),S:await stateFor(env,me)});return J({ok:true,res:await cwGet(env,me)})}catch(e){if(e instanceof GameError)return J({ok:false,err:e.message});throw e}
    /* 💥 ловец вылетов: клиент присылает «что было перед падением» и JS-ошибки */
    /* 👥 друзья */
    if(/^fr_(list|add|del)$/.test(a)){const now=Date.now();
      if(a==="fr_add"){let fid=Math.floor(+p.uid||0);if(!fid&&p.nick){const r=await env.DB.prepare("SELECT id FROM users WHERE nick_key=?").bind(nickKey(String(p.nick).trim().replace(/^@/,"").replace(/\s+/g,"_"))).first();if(!r)fail("Игрок с таким ником не найден");fid=r.id}
        if(!fid||fid===me.id)fail("Нельзя добавить самого себя");const ex=await env.DB.prepare("SELECT id,COALESCE(nick,name) AS n FROM users WHERE id=?").bind(fid).first();if(!ex)fail("Игрок не найден");
        const cnt=await env.DB.prepare("SELECT COUNT(*) AS n FROM friends WHERE uid=?").bind(me.id).first();if(cnt.n>=100)fail("В друзьях максимум 100 игроков");
        const r=await env.DB.prepare("INSERT OR IGNORE INTO friends(uid,fid,t) VALUES(?,?,?)").bind(me.id,fid,now).run();
        if(r.meta.changes===1){const back=await env.DB.prepare("SELECT 1 FROM friends WHERE uid=? AND fid=?").bind(fid,me.id).first();/* без сообщения в бот — игрок увидит уведомление в самой игре */}
        return J({ok:true,res:{added:ex.n}})}
      if(a==="fr_del"){await env.DB.prepare("DELETE FROM friends WHERE uid=? AND fid=?").bind(me.id,Math.floor(+p.uid||0)).run();return J({ok:true,res:{}})}
      const L=(await env.DB.prepare("SELECT f.fid AS uid,COALESCE(u.nick,u.name) AS name,u.seen,u.vip_until AS vu,u.clan,(SELECT 1 FROM friends b WHERE b.uid=f.fid AND b.fid=f.uid) AS mut,(SELECT COUNT(DISTINCT h) FROM cards WHERE owner=f.fid) AS have FROM friends f JOIN users u ON u.id=f.fid WHERE f.uid=? ORDER BY u.seen DESC LIMIT 100").bind(me.id).all()).results;
      const inc=(await env.DB.prepare("SELECT f.uid,COALESCE(u.nick,u.name) AS name FROM friends f JOIN users u ON u.id=f.uid WHERE f.fid=? AND NOT EXISTS (SELECT 1 FROM friends b WHERE b.uid=f.fid AND b.fid=f.uid) ORDER BY f.t DESC LIMIT 20").bind(me.id).all()).results;
      return J({ok:true,res:{list:L.map(x=>({uid:x.uid,name:x.name||"Игрок",seen:x.seen||0,vip:(x.vu||0)>now?1:0,mut:x.mut?1:0,have:x.have||0})),inc,now}})}
    if(a==="crash_rep"){const k=String(p.kind||"crash").slice(0,10),d=JSON.stringify(p.d||{}).slice(0,2500);const last=await env.DB.prepare("SELECT COUNT(*) AS n FROM crash_log WHERE uid=? AND t>?").bind(me.id,Date.now()-36e5).first();
      if(!last||last.n<20){await env.DB.prepare("INSERT INTO crash_log(uid,t,kind,data) VALUES(?,?,?,?)").bind(me.id,Date.now(),k,d).run();if(Math.random()<.02)await env.DB.prepare("DELETE FROM crash_log WHERE id<(SELECT MAX(id)-3000 FROM crash_log)").run()}return J({ok:true,res:{}})}
    if(a==="crash_list"){if(!isAdmin(env,me.id))fail("Нет доступа");const R=(await env.DB.prepare("SELECT c.id,c.uid,c.t,c.kind,c.data,COALESCE(u.nick,u.name) AS name FROM crash_log c LEFT JOIN users u ON u.id=c.uid ORDER BY c.id DESC LIMIT 150").all()).results;
      const day=await env.DB.prepare("SELECT kind,COUNT(*) AS n,COUNT(DISTINCT uid) AS u FROM crash_log WHERE t>? GROUP BY kind").bind(Date.now()-864e5).all();return J({ok:true,res:{items:R,day:day.results}})}
    await trackSrc(env,me);
    try{
      if(a==="community_check"){const res=await communityCheck(env,me);return J({ok:true,res,S:await stateFor(env,me)})}
      if(["hunt_get","hunt_profile","hunt_rune","hunt_claim","hunt_enter"].includes(a))return J({ok:true,res:await huntAction(env,me,a,p)});
      if(a==="seal_get"||a==="seal_answer")return J({ok:true,res:await (a==="seal_get"?sealState(env,me.id):sealAnswer(env,me.id,p))});
      if(a==="recruit_get")return J({ok:true,res:await recruitView(env,me.id)});
      if(a==="community_reward")fail("Неизвестное действие");
      if(a==="open"||a==="open_multi"){const {u}=await loadUser(env,me),st=JSON.parse(u.state||"{}");if(!(st.subGot2&&st.chatGot)){
        const proof=me.dev?{known:true,channel:true,chat:true}:await cached("open-community:"+me.id,10000,()=>communityMembership(env,me.id));
        if(!((st.subGot2||proof.channel)&&(st.chatGot||proof.chat)))fail("Сначала подтверди подписки на канал и чат кнопкой «Проверить обе подписки»");
        await doAction(env,me,"community_reward",{},{communityProof:proof});
      }}
      if(a==="market")return J({ok:true,res:await market(env,me),S:await stateFor(env,me)});
      if(a==="ord_list"||a==="ord_add"||a==="ord_cancel"||a==="ord_fill"){const res=await ({ord_list:ordList,ord_add:ordAdd,ord_cancel:ordCancel,ord_fill:ordFill})[a](env,me,p);return J({ok:true,res,S:await stateFor(env,me)})}
      if(a==="list"||a==="unlist"||a==="buy"){const res=await (a==="list"?list:a==="unlist"?unlist:buy)(env,me,p);const S=await stateFor(env,me);fixIds(res,S.cards);return J({ok:true,res,S})}
      if(a==="profile")return J({ok:true,res:await profile(env,p,me),S:await stateFor(env,me)});
      if(a==="card")return J({ok:true,res:await cardInfo(env,p),S:await stateFor(env,me)});
      if(a==="fduel"){const o=await cardInfo(env,{id:p.oppId});if(o.owner===me.id)fail("Это твоя же карточка");
        if(o&&o.card&&o.owner)try{const ou=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(o.owner).first();const g=(JSON.parse((ou&&ou.state)||"{}").gsock||{})[o.card.id];if(g&&g.length)o.card.gm=g}catch(e){}   // гемы защищающейся карточки тоже работают
        const r=await doAction(env,me,"fduel",{myId:p.myId,myStat:p.myStat,oppStat:p.oppStat,key:"c"+o.card.id,opp:o.card},{oppUid:o.owner});
        await logFight(env,me,p.myId,o,r.res);if(r.res.first)await dtopAdd(env,"fight",me.id,1);return J({ok:true,...r})}
      if(a==="duel"){
        if(p.mode!=null&&p.mode!==0&&p.mode!==1&&typeof p.mode!=="boolean")fail("Неверный режим боя");
        const cardMode=p.recovery==null&&(p.mode===1||p.mode===true);
        let liveStake=cardMode;
        if(cardMode){
          const mu=await env.DB.prepare("SELECT stake FROM users WHERE id=?").bind(me.id).first();
          liveStake=!!(mu&&mu.stake);
        }
        /* Бот остаётся доступен для фарма карт. Реальных соперников ищем только
           если игрок включил ставки; отсутствие живого соперника не отменяет бой. */
        const o=p.recovery!=null?await recoveryOpponent(env,me,p.recovery):
          cardMode&&!liveStake?null:await pickOpponent(env,me,p,liveStake);
        if(o&&o.card)try{const ou=await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(o.owner).first();const g=(JSON.parse((ou&&ou.state)||"{}").gsock||{})[o.card.id];if(g&&g.length)o.card.gm=g}catch(e){}
        const r=await doAction(env,me,"duel",{...p,mode:cardMode},o?{oppCard:o.card,oppName:o.name,oppUid:o.owner,recovery:o.recovery}:null);
        if(o&&!o.recovery)await logFight(env,me,p.id,o,r.res,liveStake);await dtopAdd(env,"fight",me.id,1);return J({ok:true,...r})}
      if(a==="pm_on"){await env.DB.prepare("UPDATE users SET pm=1 WHERE id=?").bind(me.id).run();
        const b=await env.DB.prepare("UPDATE users SET pm_bonus=1,gift_spins=gift_spins+? WHERE id=? AND pm_bonus=0").bind(PM_BONUS,me.id).run();
        return J({ok:true,res:{bonus:b.meta.changes===1?PM_BONUS:0},S:await stateFor(env,me)})}
      if(a==="cb_claim"){const u=await env.DB.prepare("SELECT created,cb_claim FROM users WHERE id=?").bind(me.id).first();if(!u||u.cb_claim)fail("Сундук уже забран");
        if(dayNum(Date.now())<=dayNum(u.created||Date.now()))fail("Сундук откроется завтра — заходи!");
        const r=await env.DB.prepare("UPDATE users SET cb_claim=1,gift_spins=gift_spins+?,cash=cash+? WHERE id=? AND cb_claim=0").bind(CB.sp,CB.cash,me.id).run();if(r.meta.changes!==1)fail("Сундук уже забран");
        return J({ok:true,res:CB,S:await stateFor(env,me)})}
      if(a==="stake_set"){await env.DB.prepare("UPDATE users SET stake=? WHERE id=?").bind(p.on?1:0,me.id).run();return J({ok:true,res:{on:!!p.on},S:await stateFor(env,me)})}
      if(a==="chat_get")return J({ok:true,res:await chatGet(env,p)});
      if(a==="chat_send")return J({ok:true,res:await chatSend(env,me,p)});
      if(a==="chat_del"||a==="chat_mute"||a==="chat_pin"||a==="chat_unpin")return J({ok:true,res:await chatAdmin(env,me,a,p)});
      if(a==="nick"){const res=await setNick(env,me,p);return J({ok:true,res,S:await stateFor(env,me)})}
      if(a==="top")return J({ok:true,...await top(env,me,p)});
      if(a==="sub_check"){const r=await subCheck(env,me);return J({ok:true,...r})}
      if(a==="chat_check"){const r=await chatCheck(env,me);return J({ok:true,...r})}
      if(a==="ad_bonus"){const r=await adBonus(env,me);return J({ok:true,...(r.none?{res:{none:1}}:r)})}
      if(a==="sub_reward"||a==="pvp_result"||a==="tour_prize"||a==="grant"||a==="season_prize"||a==="trader_take"||a==="trader_give"||a==="auc_win"||a==="cas_comp")fail("Неизвестное действие");
      if(a==="shop")return J({ok:true,res:await shopInfo(env,me)});
      if(a==="fp_get")return J({ok:true,res:await fpState(env)});
      if(a==="invoice")return J({ok:true,res:await invoice(env,me,p)});
      if(a==="pay_bal"){if(p.item==="bal"||p.item==="support"||p.item==="game_gift"||p.item==="er_sponsor")fail("Это можно оплатить только звёздами Telegram");const I=await payItem(env,me.id,p),now=Date.now();
        if(fpProduct(I.item)){
          if(!fpLive(now))fail("Витрина закрылась");
          const pack=FP_PRODUCTS[I.item],receipt=JSON.stringify({...I.data,request:crypto.randomUUID()});
          const rs=await env.DB.batch([
            env.DB.prepare(`UPDATE users SET star_bal=star_bal-? WHERE id=? AND star_bal>=?
              AND (SELECT COUNT(*) FROM payments WHERE item=? AND ${FP_HOLD})<?`)
              .bind(I.stars,me.id,I.stars,I.item,now-PAY_HOLD,pack.run),
            env.DB.prepare(`INSERT INTO payments(uid,item,p,stars,status,month,created,charge,paid)
              SELECT ?,?,?,?,'paid',?,?,'bal',? WHERE changes()=1`)
              .bind(me.id,I.item,receipt,I.stars,monthOf(now),now,now),
            env.DB.prepare("SELECT id FROM payments WHERE uid=? AND item=? AND p=?").bind(me.id,I.item,receipt)
          ]);
          const row=rs[2].results[0];
          if(!row)fail("Недостаточно звёзд на балансе или тираж уже зарезервирован");
          await payApply(env,row.id);
          return J({ok:true,res:await payStatus(env,me,{pid:row.id}),S:await stateFor(env,me)});
        }
        const r=await env.DB.prepare("UPDATE users SET star_bal=star_bal-? WHERE id=? AND star_bal>=?").bind(I.stars,me.id,I.stars).run();
        if(r.meta.changes!==1){const u=await env.DB.prepare("SELECT star_bal FROM users WHERE id=?").bind(me.id).first();fail("На игровом балансе "+((u&&u.star_bal)||0)+" ⭐, а нужно "+I.stars+" ⭐")}
        const row=await env.DB.prepare("INSERT INTO payments(uid,item,p,stars,status,month,created,charge,paid) VALUES(?,?,?,?,'paid',?,?,'bal',?) RETURNING id").bind(me.id,I.item,JSON.stringify(I.data||{}),I.stars,monthOf(now),now,now).first();
        await payApply(env,row.id);return J({ok:true,res:await payStatus(env,me,{pid:row.id}),S:await stateFor(env,me)})}
      if(a==="pay_status")return J({ok:true,res:await payStatus(env,me,p),S:await stateFor(env,me)});
      if(a==="pay_sim"){if(env.PAY_SIM!=="1")fail("Неизвестное действие");const P=await env.DB.prepare("SELECT * FROM payments WHERE id=? AND uid=?").bind(p.pid|0,me.id).first();if(!P)fail("Нет такого счёта");
        await paidUpdate(env,me.id,{currency:"XTR",total_amount:P.stars,invoice_payload:"p"+P.id,telegram_payment_charge_id:"sim"+P.id});return J({ok:true,res:await payStatus(env,me,p),S:await stateFor(env,me)})}
      if(a==="whole_left")return J({ok:true,res:await wholeLeft(env)});
      if(a==="relic_left")return J({ok:true,res:await relicLeft(env)});
      if(a==="ep_free")return J({ok:true,res:await epFree(env,String(p.item||""))});
      if(a==="dtop")return J({ok:true,res:await dtopGet(env,me)});
      if(a==="dg_top")return J({ok:true,res:await dgTop(env,me)});
      if(/^poll_(list|vote|create|close|del)$/.test(a))return J({ok:true,res:await pollApi(env,me,a,p)});
      if(a==="gate_state"||a==="gate_choose")return J({ok:true,res:await (a==="gate_state"?gateState(env,me.id):gateChoose(env,me.id,p.mode))});
      if(/^dc_(state|set|stop|smith_state|smith_gift)$/.test(a))return J({ok:true,res:await dcApi(env,me,a,p)});
      if(/^ad_(list|create|hide|refs|wipe|who)$/.test(a))return J({ok:true,res:await adApi(env,me,a,p,url.origin)});
      if(/^dm_(list|get|send|block|report)$/.test(a))return J({ok:true,res:await dmApi(env,me,a,p)});
      if(/^dga_(info|fight)$/.test(a))return J({ok:true,res:await dgaApi(env,me,a,p),S:await stateFor(env,me)});
      if(a==="dg_looks")return J({ok:true,res:await dgLooks(env,p.uids)});
      if(/^st_(find|give|log)$/.test(a))return J({ok:true,res:await starApi(env,me,a,p)});
      if(a==="dg_view")return J({ok:true,res:await dgViewOf(env,Math.floor(+p.uid||0))});
      if(a==="dg_grant")fail("Неизвестное действие");
      if(a==="trader")return J({ok:true,res:await traderInfo(env,me)});
      if(a==="auc")return J({ok:true,res:aucView(await aucCur(env),me)});
      if(a==="auc_bid"){const res=await aucBid(env,me,p);return J({ok:true,res,S:await stateFor(env,me)})}
      if(a==="trader_buy"||a==="trader_sell"){const r=await (a==="trader_buy"?traderBuy:traderSell)(env,me,p);return J({ok:true,...r})}
      if(/^rk_/.test(a)){const res=await rkApi(env,me,a,p);return J({ok:true,res,S:(a==="rk_get"&&res.phase==="done")||a==="rk_find"?await stateFor(env,me):undefined})}
      if(a==="terms_ok"){const v=Math.max(1,Math.min(TERMS_V,p.v|0));await env.DB.prepare("UPDATE users SET terms_v=MAX(terms_v,?),terms_at=? WHERE id=?").bind(v,Date.now(),me.id).run();return J({ok:true,res:{v},S:await stateFor(env,me)})}
      if(a==="pl_find"||a==="cm_get"||a==="cm_send")return J({ok:true,res:await socApi(env,me,a,p)});if(a.startsWith("king_"))return J({ok:true,res:await kingApi(env,me,a,p)});if(a==="adm_newbies"){if(!isAdmin(env,me.id))fail("Нет доступа");const D=864e5,off=Math.max(-30,Math.min(0,p.day|0)),d0=Math.floor((Date.now()+3*3600e3)/D)*D-3*3600e3+off*D;
        const rows=(await env.DB.prepare("SELECT id,nick FROM users WHERE created>=? AND created<? ORDER BY created").bind(d0,d0+D).all()).results,best=[];
        for(const r of rows){if(!r.nick)continue;const c=await env.DB.prepare("SELECT h,f,v FROM cards WHERE owner=? ORDER BY v DESC LIMIT 1").bind(r.id).first();best.push({nick:r.nick,hero:c?HEROES[c.h][0]:"",tier:c?HT[HEROES[c.h][2]].k:"",fin:c&&c.f?FIN[c.f].k:"",v:c?Math.round(c.v):0})}
        return J({ok:true,res:{day:new Date(d0+3*3600e3).toISOString().slice(0,10),total:rows.length,nicks:best.map(b=>b.nick),best}})}
      if(/^quiz_/.test(a))fail("Викторина удалена из игры");
      if(/^tr_/.test(a)){const res=await tradeApi(env,me,a,p);return J({ok:true,res,S:a==="tr_list"||a==="tr_cards"?undefined:await stateFor(env,me)})}
      if(/^clan_/.test(a)){const res=await clanApi(env,me,a,p);return J({ok:true,res,S:a==="clan_info"?undefined:await stateFor(env,me)})}
      if(/^live_/.test(a))return J({ok:true,res:await liveApi(env,me,a,p)});if(/^ref3_/.test(a))return J({ok:true,res:await ref3Api(env,me,a,p)});if(/^rs_/.test(a))return J({ok:true,res:await rsApi(env,me,a,p)});if(a==="adm_dash"){if(!isAdmin(env,me.id))fail("Нет доступа");return J({ok:true,res:await admDash(env)})}if(/^rf_/.test(a))return J({ok:true,res:await rfApi(env,me,a,p)});if(a==="cat_info")return J({ok:true,res:await catInfo(env)});if(/^vc_/.test(a))return J({ok:true,res:await vcApi(env,me,a,p)});if(/^ft_/.test(a))return J({ok:true,res:await ftApi(env,me,a,p)});if(/^vt_/.test(a)){const res=await voteApi(env,me,a,p);return J({ok:true,res,S:res&&res.hit?await stateFor(env,me):undefined})}if(/^rd_/.test(a)){const res=await riddleApi(env,me,a,p);return J({ok:true,res,S:res&&res.hit?await stateFor(env,me):undefined})}if(a==="comeback_spin"){const r=await doAction(env,me,a,p);return J({ok:true,...r})}if(a==="promo_use"||a==="promo_x2"||/^pcode_/.test(a)){const res=await promoApi(env,me,a,p);return J({ok:true,res,S:a==="promo_use"?await stateFor(env,me):undefined})}
      if(a==="roc_state"||a==="roc_bet"||a==="roc_out"){const res=await rocApi(env,me,a,p);return J({ok:true,res,S:a==="roc_state"?undefined:await stateFor(env,me)})}
      if(/^war_/.test(a)){const res=await warApi(env,me,a,p);return J({ok:true,res,S:a==="war_attack"?await stateFor(env,me):undefined})}
      if(/^al_/.test(a))return J({ok:true,res:await alApi(env,me,a,p)});
      if(/^map_|^mph_/.test(a)){const res=await mapApi(env,me,a,p);return J({ok:true,res,S:a==="map_get"||a==="mph_list"||a==="map_stats"?undefined:await stateFor(env,me)})}
      if(/^gift_/.test(a)){const res=await giftApi(env,me,a,p);return J({ok:true,res,S:a==="gift_top"?undefined:await stateFor(env,me)})}
      if(a==="cas_case"){const r=await doAction(env,me,a,p,{giftLeft:await giftLeft(env)});
        if(r.res.gift){const g=await giftMint(env,me.id,r.res.gift,"case");
          if(g){r.res.g=g;await hypeAdd(env,me.id,"🎁 достал подарок «"+((GIFTS[r.res.gift]||{}).n||"редкий")+"» из кейса")}else{await doAction(env,me,"cas_comp",{},{grant:true});r.res={r:CASE.sold,sold:r.res.gift,i:r.res.i,dg:r.res.dg}}
          r.S=await stateFor(env,me)}
        await casLog(env,me.id,"case",CASE.price,r.res.r||0,r.res.g||null);return J({ok:true,...r})}
      if(a==="cas_feed")return J({ok:true,res:await casFeed(env)});
      if(a==="hype")return J({ok:true,res:await hypeList(env)});
      if(a==="cas_info"){const st=JSON.parse(((await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(me.id).first())||{}).state||"{}");const jp=await jpGet(env);return J({ok:true,res:{jp:jp.v,jw:jp.w||null,cb:await cbInfo(env,me.id,st)}})}
      if(a==="cas_cb"){const st=JSON.parse(((await env.DB.prepare("SELECT state FROM users WHERE id=?").bind(me.id).first())||{}).state||"{}");const c=await cbInfo(env,me.id,st);if(c.taken)fail("Кешбэк за вчера уже забран");if(c.amt<1)fail("Вчера ты не был в минусе — кешбэка нет");
        const r=await doAction(env,me,"cas_cbset",{d:mskDayOf(Date.now()),runes:c.amt},{grant:true});return J({ok:true,res:{got:c.amt},S:r.S||await stateFor(env,me)})}
      if(a==="promo_track"){if(!isAdmin(env,me.id))fail("Нет доступа");const out={};for(const c of TRACK)out[c]=await trackSum(env,c);return J({ok:true,res:out})}
      if(a==="cas_stats"){if(!isAdmin(env,me.id))fail("Нет доступа");return J({ok:true,res:await casStats(env)})}
      if(a==="camp_top")return J({ok:true,res:await campTop(env,me,p.per==="w"?"w":"d")});
      if(a==="chal_get")return J({ok:true,res:await birthdayView(env,me,Date.now())||await chalGet(env,me)});
      if(birthdayActions.has(a)){
        if(!birthdayLive(Date.now()))fail("Праздник сейчас не идёт");
        const r=await doAction(env,me,a,p);
        r.res.event=await birthdayView(env,me,Date.now());
        return J({ok:true,...r});
      }
      if(/^tt_/.test(a))return J({ok:true,res:await ttApi(env,me,a,p)});
      if(a==="story_join")return J({ok:true,res:await storyJoin(env,me,p)});
      if(/^story_(res|ok|no)$/.test(a))return J({ok:true,res:await storyAdmin(env,me,a,p)});
      if(a==="chal_set"){if(!isAdmin(env,me.id))fail("Нет доступа");await kvSet(env,"chal",p.cfg||null);delete topCache.chalcfg;delete topCache.chalb;return J({ok:true,res:{}})}
      if(/^tour_/.test(a)){const res=await tourApi(env,me,a,p);return J({ok:true,res,S:a==="tour_get"?undefined:await stateFor(env,me)})}
      if(/^(arena_list|room_)/.test(a)){const res=await arena(env,me,a,p);const S=/^room_(create|join|cancel)$/.test(a)||(res&&res.phase==="done")?await stateFor(env,me):undefined;return J({ok:true,res,S})}
      if(a==="luck_set"&&!isAdmin(env,me.id))fail("Нет доступа");
      if(a==="promo_set"){if(!isAdmin(env,me.id))fail("Нет доступа");const h=Math.max(0,Math.min(72,+p.hours||0)),need=Math.max(1,Math.min(50,+p.need||2)),now=Date.now();
        await kvSet(env,"promo",h?{start:now,end:now+h*36e5,need}:{start:0,end:0,need});delete topCache.promo;return J({ok:true,res:{},S:await stateFor(env,me)})}
      if(a==="broadcast"){if(!isAdmin(env,me.id))fail("Нет доступа");const text=String(p.text||"").trim().slice(0,1500);if(!text)fail("Пустой текст");
        // не больше 40 сообщений за запрос (лимит Cloudflare), игра присылает следующие порции сама
        const rows=(await env.DB.prepare("SELECT id FROM users WHERE pm=1 AND id>? ORDER BY id LIMIT 40").bind(+p.after||0).all()).results;let sent=0;
        const photo=/^https:\/\/[^\s]{5,400}$/.test(String(p.photo||""))?String(p.photo):null;   // картинка к рассылке (подпись до 1024 символов)
        if(photo&&text.length>1024)fail("С картинкой текст должен быть не длиннее 1024 символов");
        for(const r of rows)if(await notify(env,r.id,text,"⚔️ Играть",null,photo))sent++;
        const total=((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE pm=1").first())||{}).n||0;
        return J({ok:true,res:{sent,last:rows.length?rows[rows.length-1].id:null,done:rows.length<40,total}})}
      if(a==="src_users"){if(!isAdmin(env,me.id))fail("Нет доступа");const code=String(p.code||"").toLowerCase().slice(0,32);
        const rows=(await env.DB.prepare(STREAK_SQL+" SELECT u.id,COALESCE(u.nick,u.name) AS name,u.created,u.seen,u.album,COALESCE(r.mx,0) AS mx,COALESCE(r.cur,0) AS cur,(SELECT COUNT(*) FROM user_days x WHERE x.uid=u.id) AS days FROM users u LEFT JOIN best r ON r.uid=u.id WHERE u.src=?2 ORDER BY r.mx DESC,u.created DESC LIMIT 300").bind(dayNum(Date.now()),code).all()).results;
        return J({ok:true,res:{code,rows}})}
      if(a==="stats"){if(!isAdmin(env,me.id))fail("Нет доступа");const R=await adminStats(env);try{R.adNow=await adNow(env)}catch(e){console.error("adNow",e)}return J({ok:true,res:R,S:await stateFor(env,me)})}
      if(a==="sync")return J({ok:true,res:{},S:await stateFor(env,me)});
      if(a==="hades_state"||a==="hades_join")return J({ok:true,res:await hadesRaffleApi(env,me,a,p)});
      if(a==="wb_claim"){const r=await wbClaim(env,me,p);return J({ok:true,res:r,S:await stateFor(env,me)})}
      if(a==="er_top"){const u=await env.DB.prepare("SELECT clan FROM users WHERE id=?").bind(me.id).first();return J({ok:true,res:await epochRiftTopView(env,u?.clan||0)})}
      if(a==="er_sponsor_view"){
        const clan = (await env.DB.prepare("SELECT clan FROM users WHERE id=?").bind(me.id).first())?.clan;
        return J({ok:true,res:await epochRiftSponsorView(env,me.id,clan)});
      }
      if(/^er_(state|vote|work|cache|final|claim|gate)$/.test(a))return J({ok:true,res:await epochRiftApi(env,me,a,p),S:a==="er_claim"?await stateFor(env,me):undefined});
      if(a==="ev_state")return J({ok:true,res:await evState(env,me),S:await stateFor(env,me)});
      if(a==="ev_contrib"){const r=await evContrib(env,me,p);return J({ok:true,res:r,S:await stateFor(env,me)})}
      if(a==="ev_hit"){const r=await evHit(env,me,p);return J({ok:true,res:r,S:await stateFor(env,me)})}
      if(a==="ev_claim"){const r=await evClaim(env,me,p);return J({ok:true,res:r,S:await stateFor(env,me)})}
      if(a==="ev_shop"){const r=await evShop(env,me,p);return J({ok:true,res:r,S:await stateFor(env,me)})}
      if(a==="ev_admin"){const r=await evAdmin(env,me,p);return J({ok:true,res:r,S:await stateFor(env,me)})}
      if(a==="tower_top"){const r=await towerTop(env,me);return J({ok:true,res:r})}
      if(a==="tower_admin_tick"){if(!isAdmin(env,me.id))fail("Нет доступа");await towerTick(env,true);return J({ok:true,res:{ok:1}})}
      if(a==="tower_tour_get"){const r=await towerTourGet(env,me);return J({ok:true,res:r})}
      if(a==="tower_tour_ready"){const r=await towerTourReady(env,me);return J({ok:true,res:r,S:await stateFor(env,me)})}
      if(a==="tower_arena_get"){const r=await arnGet(env,me);return J({ok:true,res:r})}
      if(a==="tower_arena_roster")return J({ok:true,res:await arnRoster(env,me)});
      if(a==="tower_arena_join"){const r=await arnJoin(env,me,p);try{await tkAct(env,me.id,"arena",WBE.act.arena,"arena:"+ARN.id,Date.now())}catch(e){}return J({ok:true,res:r})}
      if(a==="tower_arena_pick"){const r=await arnPick(env,me,p);return J({ok:true,res:r,S:await stateFor(env,me)})}
      if(/^ttk_/.test(a))return J({ok:true,res:await ttkApi(env,me,a,p)});
    if(/^kn_/.test(a)){const res=await knApi(env,me,a,p);return J({ok:true,res,S:/^kn_(buy|sell|ord_|trade_answer|smith_buy|sharpen|engrave|duel$)/.test(a)?await stateFor(env,me):undefined})}
      if(!ACTIONS[a])fail("Неизвестное действие");
      if(a==="unl_claim"){const u=await env.DB.prepare("SELECT created FROM users WHERE id=?").bind(me.id).first();if(!u||(u.created||0)<UNLOCK_FROM)fail("Подарки за открытие разделов — только для новичков")}
      if(a==="title_buy"||a==="title_set"){const r=await doAction(env,me,a,p);await env.DB.prepare("UPDATE users SET title=? WHERE id=?").bind(r.res.k||null,me.id).run();delete topCache.nfx;r.S=await stateFor(env,me);return J({ok:true,...r})}
      const r=await doAction(env,me,a,p);if(a==="camp_tap"&&r.res&&r.res.n)await dtopAdd(env,"tap",me.id,r.res.n);
      if((a==="open"||a==="open_multi")&&r.res)try{r.res.knKey=await knOnSpins(env,me.id,r.res)}catch(e){console.error("kn spins",e&&e.message)}
      if(a==="open_multi"&&r.res&&r.res.cards&&r.res.cards.some(c=>c.h===THOR||c.h===DEDM))r.res.card=r.res.cards.find(c=>c.h===THOR||c.h===DEDM);
      if((a==="open"||a==="open_multi")&&r.res&&r.res.card&&r.res.card.h===DEDM){try{const nm=await nameOf(env,me.id);
        for(const ad of ADMINS)await notify(env,ad,"🎅🎅🎅 ДЕД МОРОЗ ВЫБИТ! Игрок "+nm+" (id "+me.id+") выбил Деда Мороза — ошибку печати, 1 из 1!","⚔️ Открыть");
        await blastRun(env,{id:"dm_drop_2026",at:Date.now(),photo:"event-assets/dm-found-2026.jpg",btn:"❄️ Открыть игру",url:"https://t.me/VoinyEpohBot?startapp=wb",
          chan:"🎅 ДЕД МОРОЗ ВЫБИТ!\n\n"+nm+" выбил ДЕДА МОРОЗА — «Ошибку печати», единственную карточку на всю игру! Шанс был 1 на миллион.\n\nПоздравляем! А Зимняя Битва Эпох продолжается ❄️\n\n👉 @VoinyEpohBot"})}catch(e){console.error("dedmoroz",e)}}
      if((a==="open"||a==="open_multi")&&r.res&&r.res.card&&r.res.card.h===THOR){try{const nm=await nameOf(env,me.id);
        for(const ad of ADMINS)await notify(env,ad,"⚡⚡⚡ ТОР ВЫБИТ! Игрок "+nm+" (id "+me.id+") выбил Тора — ошибку печати, 1 из 1!\n\nВыдай обещанный приз: VIP навсегда и NFT-подарок.","⚔️ Открыть");
        await chanSend(env,{chan:CHANNEL},{text:"⚡ ЛЕГЕНДА ВЫБИТА!\n\n"+nm+" выбил ТОРА — ошибку печати, единственную карточку на всю игру. Шанс был 1 на миллион!\n\n👉 @VoinyEpohBot"})}catch(e){console.error("thor",e)}}
      try{if(r.res){if(/^open|chest|wheel|_open/.test(a))for(const c of hypeCards(r.res)){const F=FIN[c.f],H=HEROES[c.h];if(!F||!H)continue;const myth=H[2]>=4;if(!(c.f===3||c.f===4||F.dia||myth))continue;
          await hypeAdd(env,me.id,(F.dia?"💎 выбил АЛМАЗНУЮ ОШИБКУ":c.f===4?"🔥 выбил ОШИБКУ ПЕЧАТИ":c.f===3?"✨ выбил ЗОЛОТУЮ":"🟠 выбил мифического")+" · "+H[0]+(c.no?" #"+c.no:""),F.dia||c.f===4)}
        if(a==="cas_slot"&&r.res.m>=20)await hypeAdd(env,me.id,"🎰 сорвал ×"+r.res.m+" в слотах · +"+r.res.win.toLocaleString("ru")+" 💠");
        if(a==="cas_rk"&&r.res.win&&r.res.at>=10)await hypeAdd(env,me.id,"🚀 забрал ракетку на ×"+r.res.at+" · +"+r.res.win.toLocaleString("ru")+" 💠");
        if(a==="cas_case"&&r.res.g)await hypeAdd(env,me.id,"🎁 достал подарок из кейса");}}catch(e){}
      if(a==="cas_slot"||a==="cas_rk_go"||a==="cas_hl_go"||a==="cas_mn_go")await jpAdd(env,Math.floor(+p.bet||0));
      if(a==="cas_slot"&&r.res.m>=50){const J0=await jpGet(env),won=J0.v;await kvSet(env,"jp",{v:JP.seed,w:{name:me.nick||me.name||"Игрок",v:won,t:Date.now()}});await doAction(env,me,"map_grant",{runes:won},{grant:true});r.res.jp=won;r.S=await stateFor(env,me);
        await hypeAdd(env,me.id,"💎💎💎 СОРВАЛ ДЖЕКПОТ · +"+won.toLocaleString("ru")+" 💠",1)}
      if(a==="cas_mn"&&r.res.win&&r.res.m>=10)await hypeAdd(env,me.id,"💣 прошёл Сапёра на ×"+r.res.m+" · +"+r.res.win.toLocaleString("ru")+" 💠");
      if(a==="cas_mn_take"&&r.res.m>=10)await hypeAdd(env,me.id,"💣 забрал в Сапёре ×"+r.res.m+" · +"+r.res.win.toLocaleString("ru")+" 💠");
      if(a==="cas_mn_go")await casLog(env,me.id,"mn",Math.floor(+p.bet||0),0);else if((a==="cas_mn"||a==="cas_mn_take")&&r.res.win)await casLog(env,me.id,"mn",0,r.res.win,null,r.res.m);
      if(a==="cas_rk_go")await casLog(env,me.id,"rk",Math.floor(+p.bet||0),0);
      else if(a==="cas_rk"&&r.res&&r.res.end&&r.res.win)await casLog(env,me.id,"rk",0,r.res.win,null,r.res.at);
      if(a==="cas_slot")await casLog(env,me.id,"slot",Math.floor(+p.bet||0),r.res.win||0,null,r.res.m);
      else if(a==="cas_hl_go")await casLog(env,me.id,"hl",Math.floor(+p.bet||0),0);
      else if(a==="cas_hl_take")await casLog(env,me.id,"hl",0,r.res.win||0);
      return J({ok:true,...r});
    }catch(e){
      if(e instanceof GameError)return J({ok:false,err:e.message});
      const em=String(e&&e.stack||e).replace(/data:text\/javascript;base64,[A-Za-z0-9+\/=]+/g,"worker.js").slice(0,700);console.error("API500 ["+a+"] uid="+(me&&me.id)+" "+em);
      return J({ok:false,err:isAdmin(env,me&&me.id)?"Ошибка сервера ["+a+"]: "+String(e&&e.message||e).slice(0,140):"Ошибка сервера"},500);
    }
  }
}
