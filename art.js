/* 🎨 Новое оформление (картинки из assets/art) — включается ПОЭТАПНО.
   ART_ON — какие этапы включены. Откат этапа: убрать номер из ART_ON и запушить (или ?noart=1 — выключить у себя).
   Этап включается только когда ВСЕ его картинки загрузились; если хоть одна не загрузилась — остаются старые смайлы.
   Главную картинку карты (крутилку) не трогаем. */
(function(){
"use strict";
const ART_ON=[1,2,3];
const V="1",P="assets/art/";
let off=false;try{off=/[?&]noart=1/.test(location.search)||localStorage.getItem("we-noart")==="1";if(/[?&]noart=0/.test(location.search))localStorage.removeItem("we-noart");else if(/[?&]noart=1/.test(location.search))localStorage.setItem("we-noart","1")}catch(e){}
if(off)return;
const url=n=>P+n+".png?v="+V;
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
`,run(S){const fix=()=>document.querySelectorAll(".subnav button[data-sub]:not([data-art])").forEach(b=>{const k=S.map[b.dataset.sub];if(!k)return;const t=b.textContent.replace(/^[^\p{L}\p{N}]+/u,"").trim();b.dataset.art=k;b.textContent="";const i=document.createElement("i");i.className="art-si";i.style.backgroundImage="url("+url(k)+")";const sp=document.createElement("span");sp.className="art-st";sp.textContent=t;b.append(i,sp)});fix();new MutationObserver(fix).observe(document.body,{childList:true,subtree:true})}}};
const st=document.createElement("style");st.id="art-css";document.head.appendChild(st);
const load=n=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth>0);i.onerror=()=>r(false);i.src=url(n)});
for(const k of ART_ON){const S=STAGES[k];if(!S)continue;
 Promise.all(S.img.map(load)).then(ok=>{if(ok.every(Boolean)){st.textContent+=S.css;document.documentElement.classList.add("art"+k);if(S.run)try{S.run(S)}catch(e){console.warn("art run",k,e)}}else console.warn("art: этап "+k+" выключен — не загрузились картинки")})}
window.ART_STAGES=ART_ON;
})();
