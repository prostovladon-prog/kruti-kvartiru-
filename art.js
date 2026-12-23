/* 🎨 Новое оформление (картинки из assets/art) — включается ПОЭТАПНО.
   ART_ON — какие этапы включены. Откат этапа: убрать номер из ART_ON и запушить (или ?noart=1 — выключить у себя).
   Этап включается только когда ВСЕ его картинки загрузились; если хоть одна не загрузилась — остаются старые смайлы.
   Главную картинку карты (крутилку) не трогаем. */
(function(){
"use strict";
const ART_ON=[1,2,3,4];
const V="1",P="assets/art/";
let off=false;try{off=/[?&]noart=1/.test(location.search)||localStorage.getItem("we-noart")==="1";if(/[?&]noart=0/.test(location.search))localStorage.removeItem("we-noart");else if(/[?&]noart=1/.test(location.search))localStorage.setItem("we-noart","1")}catch(e){}
if(off)return;
/* 23.12: все иконки лежат в одном файле pack.json и держатся прямо в памяти: раньше каждая качалась отдельно, и меню «Ещё» открывалось с пустыми плитками.
   Сохраняем их и в телефоне, со второго входа сеть не нужна. Нет файла — работаем по-старому, отдельными картинками. Собирает tools/art_pack.py */
const PACK_V="d40a7825",PK="we-artp";let PACK={};
const url=n=>PACK[n]?"data:image/webp;base64,"+PACK[n]:P+n+".png?v="+V;
const getPack=async()=>{try{const x=localStorage.getItem(PK);if(x&&x.startsWith(PACK_V+"|"))return JSON.parse(x.slice(PACK_V.length+1))}catch(e){}
 try{const r=await fetch(P+"pack.json?v="+PACK_V);if(!r.ok)return {};const x=await r.text(),o=JSON.parse(x);try{localStorage.setItem(PK,PACK_V+"|"+x)}catch(e){}return o}catch(e){return {}}};
const start=()=>{
const STAGES={
 /* Этап 1 — шапка: +3, помощь, чат, звук, монета, руна, звезда в «Донат» */
 1:{img:["ui_bonus","ui_help","ui_chat","ui_sound_on","ui_sound_off","cur_coin","cur_rune","cur_star"],css:`
.art1 #topup,.art1 #help-go,.art1 #chat-go,.art1 #snd{font-size:0!important;color:transparent!important;width:38px;height:38px;padding:0!important;background:var(--paper,#fff8e6) center/30px no-repeat!important}
.art1 #topup{background-image:url(${url("ui_bonus")})!important}
.art1 #help-go{background-image:url(${url("ui_help")})!important}
.art1 #chat-go{background-image:url(${url("ui_chat")})!important}
.art1 #snd{background-image:url(${url("ui_sound_on")})!important}
.art1 #snd[aria-pressed="false"]{background-image:url(${url("ui_sound_off")})!important}
.art1 #chat-go #chat-dot{font-size:initial}
.art1 .ci-c{width:20px!important;height:20px!important;background:url(${url("cur_coin")}) center/contain no-repeat!important;border:0!important;box-shadow:none!important;color:transparent!important;font-size:0!important;filter:none!important}
.art1 .ci-c>*{display:none!important}
.art1 .ci-r{width:19px!important;height:19px!important;margin:0 1px!important;transform:none!important;border:0!important;border-radius:0!important;background:url(${url("cur_rune")}) center/contain no-repeat!important;box-shadow:none!important}
.art1 #don-go>i{font-size:0!important;display:inline-block;width:18px;height:18px;vertical-align:-3px;margin-right:3px;background:url(${url("cur_star")}) center/contain no-repeat}
`},
 /* Этап 2 — меню ⚡: плитки быстрых разделов и строка чата */
 2:{img:["q_village", "q_important", "q_quests", "q_wheel", "q_pass", "q_egg", "q_dragon", "q_camp", "q_auction", "q_worldmap", "q_treasury", "q_snowmaiden", "q_nut", "q_chat"],css:`
.art2 #h2sh [data-art]{font-size:0!important;color:transparent!important;display:inline-block;width:40px;height:40px;flex:0 0 40px;background:center/contain no-repeat;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
.art2 #h2sh .h2ch [data-art]{width:34px;height:34px;flex-basis:34px;font-style:normal}
${["q_village", "q_important", "q_quests", "q_wheel", "q_pass", "q_egg", "q_dragon", "q_camp", "q_auction", "q_worldmap", "q_treasury", "q_snowmaiden", "q_nut", "q_chat"].map(k=>`.art2 #h2sh [data-art="${k}"]{background-image:url(${url(k)})}`).join("\n")}
`},
 /* Этап 3 — подвкладки (Карты · Бой · Профиль) */
 3:{img:["sub_mycards", "sub_album", "sub_castle", "sub_craft", "sub_duel", "menu_citadel", "sub_conquest", "q_camp", "sub_profile", "menu_pass", "sub_top"],map:{"col": "sub_mycards", "album": "sub_album", "castle": "sub_castle", "craft": "sub_craft", "duel": "sub_duel", "siege": "menu_citadel", "conq": "sub_conquest", "camp": "q_camp", "prof": "sub_profile", "pass": "menu_pass", "top": "sub_top"},css:`
.art3 .subnav button{display:flex;align-items:center;justify-content:center;gap:4px}
.art3 .subnav .art-si{flex:0 0 auto;width:22px;height:22px;background:center/contain no-repeat;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))}
.art3 .subnav .art-st{min-width:0;overflow:hidden;text-overflow:ellipsis}
@media (max-width:370px){.art3 .subnav .art-si{width:19px;height:19px}}
`,run(S){const fix=()=>document.querySelectorAll(".subnav button[data-sub]:not([data-art])").forEach(b=>{const k=S.map[b.dataset.sub];if(!k)return;const t=b.textContent.replace(/^[^\p{L}\p{N}]+/u,"").trim();b.dataset.art=k;b.textContent="";const i=document.createElement("i");i.className="art-si";i.style.backgroundImage="url("+url(k)+")";const sp=document.createElement("span");sp.className="art-st";sp.textContent=t;b.append(i,sp)});fix();new MutationObserver(fix).observe(document.body,{childList:true,subtree:true})}},
 /* Этап 4 — меню «Все разделы» */
 4:{img:["menu_ach", "menu_arena", "menu_battle3", "menu_bestiary", "menu_camp_tavern", "menu_chat", "menu_citadel", "menu_conquest", "menu_copy", "menu_craft", "menu_daycard", "menu_diamondshop", "menu_donate", "menu_dungeon", "menu_encyclopedia", "menu_expedition", "menu_findplayer", "menu_forge", "menu_friends", "menu_fullscreen", "menu_gems", "menu_halloffame", "menu_homeicon", "menu_howtoplay", "menu_luck", "menu_market", "menu_messages", "menu_odds", "menu_pass", "menu_profile", "menu_promo", "menu_quests", "menu_rules", "menu_sage", "menu_santa", "menu_secret_ach", "menu_theme", "menu_today", "menu_top", "menu_topup", "menu_tower", "menu_tower_rules", "menu_trades", "menu_treasury", "menu_update", "menu_warpath", "menu_wheel", "menu_worldboss"],map:{"dga": "q_dragon", "dun": "menu_dungeon", "pw": "menu_warpath", "today": "menu_today", "tower": "menu_tower", "wboss": "menu_worldboss", "conq": "menu_conquest", "b3": "menu_battle3", "duel": "menu_arena", "xpd": "menu_expedition", "wheel": "menu_wheel", "camp": "menu_camp_tavern", "quest": "menu_quests", "dcard": "menu_daycard", "top": "menu_top", "hof": "menu_halloffame", "shop": "menu_market", "trade": "menu_trades", "craft": "menu_craft", "copy": "menu_copy", "forge": "menu_forge", "hach": "menu_secret_ach", "ach": "menu_ach", "gems": "menu_gems", "enc": "menu_encyclopedia", "best": "menu_bestiary", "odds": "menu_odds", "find": "menu_findplayer", "dws": "menu_diamondshop", "gold": "menu_treasury", "don": "menu_donate", "topup": "menu_topup", "luck": "menu_luck", "promo": "menu_promo", "cit": "menu_citadel", "friends": "menu_friends", "chat": "menu_chat", "dm": "menu_messages", "dedm": "menu_santa", "tut": "menu_howtoplay", "teach": "menu_sage", "r2m": "menu_rules", "towerrules": "menu_tower_rules", "upd": "menu_update", "prof": "menu_profile", "theme": "menu_theme", "fs": "menu_fullscreen", "home": "menu_homeicon", "lg": "menu_top", "dyn": "menu_halloffame", "stars": "menu_donate", "pass": "menu_pass"},css:`
.art4 .drw-i i[data-art]{font-size:0!important;color:transparent!important;text-shadow:none!important;display:block;width:34px;height:34px;margin:0 auto;background:center/contain no-repeat;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))!important}
@media (max-width:370px){.art4 .drw-i i[data-art]{width:30px;height:30px}}
`,run(S){const fix=()=>document.querySelectorAll(".drw-i").forEach(b=>{const k=S.map[b.dataset.go||b.dataset.m2||""],i=b.querySelector("i");if(!k||!i||i.dataset.art===k)return;i.dataset.art=k;i.style.backgroundImage="url("+url(k)+")"});fix();if(typeof menuOpen==="function"){const mo=menuOpen;window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{fix()}catch(e){}return x}}new MutationObserver(fix).observe(document.body,{childList:true,subtree:true})}},
 /* Этап 5 — рамки кнопок и плашек (пока только ПРЕВЬЮ: видит админ или ?art=5) */
 5:{img:["fr_btn_gold","fr_btn_cream","fr_btn_red","fr_pl_blue","fr_pl_navy","fr_pl_green","fr_pl_purple","fr_pl_red"],css:(()=>{
 const B=(n,w)=>`border-style:solid!important;border-color:transparent!important;border-width:0!important;border-image:url(${url(n)}) 56 80 fill / ${w} stretch!important;background:none!important;box-shadow:none!important;border-radius:0!important`;
 const L=(n,w)=>`border-style:solid!important;border-color:transparent!important;border-width:0!important;border-image:url(${url(n)}) 70 96 fill / ${w} stretch!important;background:none!important;box-shadow:none!important;border-radius:0!important;filter:none!important;opacity:1!important`;
 return `
.art5 #sec-spin #open{${B("fr_btn_gold","26px 36px")};color:#3a1a00!important;text-shadow:0 1px 0 rgba(255,255,255,.5)}
.art5 #sec-spin #sell{${B("fr_btn_cream","24px 34px")};color:#4a2400!important}
.art5 #sec-spin .multi button{${L("fr_pl_blue","22px 30px")};color:#fff!important;text-shadow:0 2px 0 rgba(0,0,0,.45)!important}
.art5 #sec-spin .multi .x10{${B("fr_btn_red","24px 34px")}}
.art5 #sec-spin .multi button:active,.art5 #sec-spin #open:active{transform:translateY(2px)}
.art5 #h2brag #share{${B("fr_btn_cream","18px 26px")};color:#3a1a00!important;padding:14px 26px!important;min-height:48px;font-size:13px!important}
.art5 #h2brag .lk-badge{${L("fr_pl_green","18px 24px")};color:#fff!important;padding:12px 22px!important;min-height:48px;box-sizing:border-box}
.art5 #sec-spin #ev-car .ev-tr>*{${L("fr_pl_purple","20px 28px")};color:#fff!important;padding:8px 30px!important}
.art5 #sec-spin #ev-car .ev-tr>.wbs-bar{border-image-source:url(${url("fr_pl_red")})!important}
.art5 #sec-spin #ev-car .ev-tr>#sg-slide{border-image-source:url(${url("fr_pl_blue")})!important}
.art5 #sec-spin .nmrow{${L("fr_pl_navy","22px 30px")};padding:12px 16px!important}
.art5 #hhbar{${L("fr_pl_green","22px 30px")};color:#fff!important;padding:10px 26px!important}
.art5 #sec-spin .h2w{${L("fr_pl_blue","22px 30px")};padding:10px 22px!important}
`})()}};
const st=document.createElement("style");st.id="art-css";document.head.appendChild(st);
const load=n=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth>0);i.onerror=()=>r(false);i.src=url(n)});
for(const k of ART_ON){const S=STAGES[k];if(!S)continue;
 Promise.all(S.img.map(load)).then(ok=>{if(ok.every(Boolean)){st.textContent+=S.css;document.documentElement.classList.add("art"+k);if(S.run)try{S.run(S)}catch(e){console.warn("art run",k,e)}}else console.warn("art: этап "+k+" выключен — не загрузились картинки")})}
window.ART_STAGES=ART_ON;
/* превью следующих этапов: только для админа (или ?art=N у себя) — игроки не видят */
const ART_PREVIEW=[];const want=new Set(((location.search.match(/[?&]art=([\d,]+)/)||[])[1]||"").split(",").filter(Boolean).map(Number));
const prev=k=>{const S2=STAGES[k];if(!S2||ART_ON.includes(k))return;Promise.all(S2.img.map(load)).then(ok=>{if(ok.every(Boolean)){st.textContent+=S2.css;document.documentElement.classList.add("art"+k);if(S2.run)try{S2.run(S2)}catch(e){}}})};
want.forEach(prev);
{const t=setInterval(()=>{if(typeof S==="undefined"||!S)return;clearInterval(t);if(S.admin)ART_PREVIEW.forEach(k=>{if(!want.has(k))prev(k)})},1000)}
};
getPack().then(o=>{PACK=o||{};start()});
})();
