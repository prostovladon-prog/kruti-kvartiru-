/* 🗂 21.12: компактное меню «Все разделы». Ничего не удаляет из игры — только раскладывает по местам:
   «Сейчас идёт» (плашки по 2 в ряд) → Избранное → Сражения → Коллекция → Донат → Сообщество → Помощь → Настройки → Админ.
   Новые разделы-баннеры становятся плитками в своих группах. Группы сворачиваются (запоминается).
   Убраны: «Нам 2 месяца», Голосование. Подключается последним в index.html — оборачивает уже готовый menuOpen. */
(function(){
const G=[
 ["fight","⚔️ Сражения",["dga","dun","pw","today","tower","wboss","conq","b3","duel","lg","xpd","wheel","camp","quest","dcard","top","hof"]],
 ["coll","🗂 Коллекция",["shop","trade","craft","copy","forge","dyn","sec","hach","ach","gems","enc","best","odds","find"]],
 ["don","⭐ Донат",["dws","gold","don","topup","pass","luck","promo"]],
 ["soc","💬 Сообщество",["cit","clan","friends","chat","dm","dedm","sdlive"]],
 ["help","❓ Помощь",["tut","teach","r2m","towerrules","upd"]],
 ["set","⚙️ Настройки",["prof","theme","fs","home","live"]],
 ["adm","👑 Админ",["admin","stars","ads"]]];
const DROP=new Set(["bday","votes","vote","pos18"]);           // убрано по просьбе админа
const DUPBAN=new Set(["gems","sdlive"]);                        // баннеры-дубли плиток
const TILE={forge:["🔥","Горнило","#ffb07a","#a8300a"],dyn:["👑","Династия","#ffe066","#8a5a0a"],sec:["❔","Тайные герои","#c8a8ff","#2a0a4a"],
 lg:["🏆","Ранговая лига","#ffd27a","#5a2a9a"],xpd:["🧭","Экспедиции","#9ff7d6","#1a6a7a"],r2m:["📖","Правила обновления","#a8d8ff","#1e4a8a"],
 towerrules:["🏰","Правила Башни","#ff9ad5","#7a1ab0"],admin:["👑","Админка","#b8ffcf","#1e7a4a"],stars:["⭐","Звёзды игрокам","#ffe9a8","#b06a00"],ads:["📈","Реклама","#c8f0ff","#1a6a9a"]};
const KEY="we-mg";let fold={set:1};try{const v=JSON.parse(localStorage.getItem(KEY)||"null");if(v)fold=v}catch(e){}
const css=document.createElement("style");css.textContent=`
#drw .drw-b.m2 .drw-g{display:flex;align-items:center;gap:6px;margin:14px 2px 6px;cursor:pointer;user-select:none}
#drw .drw-b.m2 .drw-g .m2c{margin-left:auto;font-size:13px;opacity:.7;transition:transform .2s}
#drw .drw-b.m2 .drw-g.fold .m2c{transform:rotate(-90deg)}
#drw .drw-b.m2 .m2-fav .drw-g{cursor:default}
#drw .drw-b.m2 .drw-t{gap:6px;grid-template-columns:repeat(4,minmax(0,1fr))}
#drw .drw-b.m2 .drw-i{padding:7px 2px 6px;gap:2px;border-radius:14px;font-size:10.5px;min-height:0;line-height:1.15}
#drw .drw-b.m2 .drw-i i{font-size:21px}
#drw .drw-b.m2 .drw-i span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-align:center;padding:0 2px;overflow-wrap:anywhere;hyphens:auto}
#drw .drw-b.m2 .m2-set .drw-t{grid-template-columns:repeat(5,minmax(0,1fr))}
#drw .drw-b.m2 .m2-set .drw-i{padding:6px 1px 5px;font-size:9.5px}#drw .drw-b.m2 .m2-set .drw-i i{font-size:18px}
#drw .drw-b.m2 .m2-now{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#drw .drw-b.m2 .m2-now .drw-ban{margin:0;padding:7px 8px;gap:6px;border-radius:14px;min-width:0;align-items:center}
#drw .drw-b.m2 .m2-now .drw-ban i{font-size:20px;flex:0 0 auto}
#drw .drw-b.m2 .m2-now .drw-ban span{min-width:0;display:flex;flex-direction:column}
#drw .drw-b.m2 .m2-now .drw-ban b{font-size:12px;line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#drw .drw-b.m2 .m2-now .drw-ban small{font-size:10px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
#drw .drw-b.m2 .m2-now .drw-ban em{display:none}
#drw .drw-b.m2 .m2-now .drw-ban:nth-child(odd):last-child{grid-column:1/-1}
#drw .drw-b.m2 .m2-hid{display:none}
#drw .drw-b.m2 .m2-gb.fold>.drw-t{display:none}`;
document.head.appendChild(css);
const keyOf=el=>{if(el.dataset.go)return el.dataset.go;const t=el.textContent||"";if(/Зимняя Битва/.test(t))return "wb";if(/2 месяца/.test(t))return "bday";return ""};
const shortT=t=>String(t||"").replace(/^Сейчас идёт:\s*/,"").replace(/^Сейчас идёт\s*/,"");
function favGet(){try{return JSON.parse(localStorage.getItem("we-fav")||"[]")}catch(e){return []}}
function favToggle(k){let F=favGet();F=F.includes(k)?F.filter(x=>x!==k):[...F,k].slice(-12);try{localStorage.setItem("we-fav",JSON.stringify(F))}catch(e){}}
function tileFor(k,orig){const T=TILE[k],b=document.createElement("button");b.type="button";b.className="drw-i";b.dataset.m2=k;
  const ic=T?T[0]:((orig.querySelector("i")||{}).textContent||"•"),nm=T?T[1]:((orig.querySelector("b")||{}).textContent||k);
  b.style.cssText="--a:"+(T?T[2]:"#c8d0ff")+";--b:"+(T?T[3]:"#3a4a9a");b.innerHTML="<i></i><span></span>";b.querySelector("i").textContent=ic;b.querySelector("span").textContent=nm;
  b.onclick=e=>{e.stopPropagation();if(window.FAVE){favToggle(k);return menuOpen()}orig.click()};return b}
function organize(){const box=document.querySelector("#drw .drw-b");if(!box||box.dataset.m2busy)return;box.dataset.m2busy=1;try{
  box.classList.add("m2");
  let hid=box.querySelector(":scope > .m2-hid");if(!hid){hid=document.createElement("div");hid.className="m2-hid"}
  const tiles=new Map(),bans=[],now=[];

  box.querySelectorAll(":scope .drw-ban").forEach(el=>{if(el.closest(".m2-hid"))return;bans.push(el)});
  const favNodes=[];{const old=box.querySelector(":scope > .m2-fav");if(old)favNodes.push(...old.children)}{let started=false;[...box.children].forEach(x=>{if(x.classList&&x.classList.contains("drw-g")&&/Избранное/.test(x.textContent)){started=true;favNodes.push(x);return}
    if(started){if(x.classList&&x.classList.contains("drw-g"))started=false;else if(x.classList&&(x.classList.contains("drw-t")||x.classList.contains("drw-fh")))favNodes.push(x);else started=false}})}
  /* плитки разделов — кроме тех, что лежат в «Избранном» (иначе избранные уезжали в группы и «Избранное» пустело) */
  box.querySelectorAll(".drw-i[data-go],.drw-i[data-m2]").forEach(el=>{if(el.closest(".m2-fav")||favNodes.some(n=>n.contains(el)))return;const k=el.dataset.go||el.dataset.m2;if(k==="favedit")return;if(!tiles.has(k))tiles.set(k,el)});
  /* баннеры: в «Сейчас идёт», в плитки, в скрытые */
  for(const b of bans){const k=keyOf(b);if(DROP.has(k)||DUPBAN.has(k)){hid.appendChild(b);continue}
    if(G.some(g=>g[2].includes(k))){hid.appendChild(b);if(!tiles.has(k))tiles.set(k,tileFor(k,b));continue}
    now.push(b)}
  /* собираем заново */
  const out=document.createDocumentFragment();
  if(now.length){const g=document.createElement("div");g.className="drw-g";g.style.cursor="default";g.textContent="🔥 Сейчас идёт";out.appendChild(g);const w=document.createElement("div");w.className="m2-now";now.forEach(b=>{const s=b.querySelector("b");if(s)s.textContent=shortT(s.textContent);w.appendChild(b)});out.appendChild(w)}
  if(favNodes.length){const f=document.createElement("div");f.className="m2-fav";favNodes.forEach(n=>f.appendChild(n));out.appendChild(f)}
  const used=new Set();
  for(const [id,name,keys] of G){const list=keys.filter(k=>tiles.has(k)&&!DROP.has(k));if(id==="adm"&&!(typeof S!=="undefined"&&S&&S.admin))continue;
    if(!list.length)continue;const gb=document.createElement("div");gb.className="m2-gb m2-"+id+(fold[id]?" fold":"");
    const h=document.createElement("div");h.className="drw-g"+(fold[id]?" fold":"");h.innerHTML="<span></span><span class=\"m2c\">▾</span>";h.firstChild.textContent=name;
    h.onclick=()=>{fold[id]=fold[id]?0:1;gb.classList.toggle("fold",!!fold[id]);h.classList.toggle("fold",!!fold[id]);try{localStorage.setItem(KEY,JSON.stringify(fold))}catch(e){}};
    const t=document.createElement("div");t.className="drw-t";list.forEach(k=>{t.appendChild(tiles.get(k));used.add(k)});gb.appendChild(h);gb.appendChild(t);out.appendChild(gb)}
  /* всё, что не попало в схему (новые разделы в будущем), — в «Сражения» или отдельной группой «Ещё» */
  const rest=[...tiles.keys()].filter(k=>!used.has(k)&&!DROP.has(k));if(rest.length){const gb=document.createElement("div");gb.className="m2-gb m2-rest";gb.innerHTML='<div class="drw-g">✨ Ещё</div>';const t=document.createElement("div");t.className="drw-t";rest.forEach(k=>t.appendChild(tiles.get(k)));gb.appendChild(t);out.appendChild(gb)}
  [...box.childNodes].forEach(n=>{if(n!==hid)hid.appendChild(n)});box.appendChild(out);box.appendChild(hid);
  /* избранное: разделы-плитки из баннеров (Горнило, Правила…) тоже можно закреплять */
  const F=favGet(),fav=box.querySelector(":scope > .m2-fav");
  if(fav){let ft=fav.querySelector(".drw-t");const have=new Set([...fav.querySelectorAll(".drw-i")].map(x=>x.dataset.go||x.dataset.m2));
   F.forEach(k=>{if(have.has(k))return;const src=box.querySelector('.m2-gb .drw-i[data-m2="'+k+'"]');if(!src)return;if(!ft){ft=document.createElement("div");ft.className="drw-t";const hint=fav.querySelector(".drw-fh:not(.m2-keep)");if(hint&&!window.FAVE)hint.remove();fav.appendChild(ft)}
    const c=src.cloneNode(true);c.onclick=e=>{e.stopPropagation();src.click()};ft.appendChild(c)})}
  if(window.FAVE)box.querySelectorAll(".m2-gb .drw-i").forEach(el=>el.classList.toggle("fav",F.includes(el.dataset.go||el.dataset.m2)));
}catch(e){console.error("menu2",e)}finally{delete box.dataset.m2busy}}
window.m2organize=organize;
/* избранное должно срабатывать раньше всех обработчиков разделов (иначе в режиме «Настроить» открывался раздел) */
if(typeof menuGo==="function"){const _g=menuGo;window.menuGo=menuGo=function(k){if(k==="favedit"){window.FAVE=!window.FAVE;return menuOpen()}
 if(window.FAVE&&k&&$("drw")&&$("drw").classList.contains("on")){favToggle(k);return menuOpen()}return _g.apply(this,arguments)}}
/* старые плитки «Голосование» и «День рождения» больше не нужны */
try{if(typeof MENU_GROUPS!=="undefined")MENU_GROUPS.forEach(g=>{g[1]=g[1].filter(it=>!DROP.has(it.k))})}catch(e){}
const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{organize()}catch(e){}return x};
})();
