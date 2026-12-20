/* 🌟 20.12: Вознесение карт (кнопка в меню карты, ступени на лице карты) и 🔥 Горнило (массовая разборка карт в Эссенцию эпохи).
   Правила — ASC, canAsc, ascMax, essOf, canMelt в rules.js; действия card_asc и ess_melt. */
(function(){
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fm=n=>Number(n||0).toLocaleString("ru");
const R=n=>ASC.roman[n]||"";
/* --- ступень на лице карты --- */
if(typeof fillFace==="function"){const ff=fillFace;fillFace=function(root,c){ff.apply(this,arguments);try{const a=c&&c.asc|0;
  for(let i=1;i<=10;i++)root.classList.remove("asc"+i);root.querySelectorAll(".asc-b,.asc-sig").forEach(e=>e.remove());if(!a)return;
  root.classList.add("asc"+a);const b=document.createElement("div");b.className="asc-b";b.textContent="🌟 "+R(a);root.appendChild(b);
  if(a>=5&&c.asb){const s=document.createElement("div");s.className="asc-sig";s.textContent="Выковано "+c.asb;root.appendChild(s)}
  if(a>=10){const t=root.querySelector(".top b");if(t)t.textContent=ascTitle(c)}}catch(e){}}}
/* --- кнопка «Вознести» в меню карты --- */
function ascInfo(c){const k=(c.asc|0)+1,era=HEROES[c.h][1],have=((S.ess&&S.ess[era])||0)+(S.essU||0);
  const cp=S.cards.filter(x=>x.h===c.h&&x.id!==c.id&&x.f<=2&&!x.safe&&!x.away&&!x.listed&&!(x.pr|0)&&!(x.asc|0)).length;
  return {k,era,have,cp,need:ASC.copies[k-1],ess:ASC.ess[k-1],gold:ASC.gold[k-1]}}
if(typeof cardMenu==="function"){const cm=cardMenu;cardMenu=function(c){cm.apply(this,arguments);try{
  if(!c||!S.cards.some(x=>x.id===c.id)||!canAsc(c))return;const x=document.getElementById("cm-x");if(!x)return;
  const b=document.createElement("button");b.type="button";b.className="ghost cm-asc";const a=c.asc|0;
  if((c.pr|0)<PRES.max){b.disabled=true;b.textContent="🌟 Вознесение — после "+PRES.max+"-го сброса ("+(c.pr|0)+"/"+PRES.max+")"}
  else if(a>=ascMax(c)){b.disabled=true;b.textContent="🌟 Ступень "+R(a)+" — "+(c.f===4?"высшая":"предел обычной карты (выше — только «Ошибка печати»)")}
  else{const I=ascInfo(c);b.textContent="🌟 Вознести до "+R(I.k);b.onclick=()=>ascOpen(c)}
  x.parentNode.insertBefore(b,x)}catch(e){}}}
function ascOpen(c){const m=document.getElementById("modal"),sh=document.getElementById("msheet");const I=ascInfo(c),ok1=I.cp>=I.need,ok2=I.have>=I.ess,ok3=S.cash>=I.gold;m.hidden=false;
  sh.innerHTML='<div class="box asc-box"><h3>🌟 Вознесение «'+esc(HEROES[c.h][0])+'»</h3><p class="asc-p">Ступень <b>'+R(c.asc|0||0)+' → '+R(I.k)+'</b>: +3% силы, +8% к оценке.'+(I.k===1?" На карте появится светящаяся рамка.":I.k===3?" Фон карты начнёт переливаться.":I.k===5?" На карте появится подпись «Выковано "+esc(S.nick||S.name||"")+"».":I.k===10?" Герой получит титул «"+esc(HEROES[c.h][0]+" "+ASC.epi[c.h%ASC.epi.length])+"».":"")+'</p>'+
  '<ul class="asc-l"><li class="'+(ok1?"ok":"")+'">🃏 Копии героя: '+I.cp+' / '+I.need+'<small>обычные, блестящие и голограммы без сбросов и замка — сначала уходят самые простые</small></li><li class="'+(ok2?"ok":"")+'">🔥 Эссенция «'+esc(I.era)+'»: '+fm(I.have)+' / '+fm(I.ess)+'</li><li class="'+(ok3?"ok":"")+'">🪙 Золото: '+fm(Math.floor(S.cash))+' / '+fm(I.gold)+'</li></ul>'+
  '<button type="button" class="craftbtn" id="asc-go"'+(ok1&&ok2&&ok3?"":" disabled")+'>🌟 Вознести</button>'+(ok2?"":'<button type="button" class="ghost" id="asc-forge">🔥 В Горнило за Эссенцией</button><button type="button" class="ghost" id="asc-buy">⭐ Эссенция Эпох ×300 — 99 ⭐</button>')+'<button type="button" class="ghost" id="asc-x">Закрыть</button></div>';
  document.getElementById("asc-x").onclick=()=>{try{closeModal()}catch(e){m.hidden=true}};
  const fg=document.getElementById("asc-forge");if(fg)fg.onclick=()=>forgeOpen(I.era);const ab=document.getElementById("asc-buy");if(ab)ab.onclick=()=>{try{buyItem({item:"ess300"})}catch(e){}};
  document.getElementById("asc-go").onclick=async()=>{if(!confirm("Вознести «"+HEROES[c.h][0]+"» до ступени "+R(I.k)+"?\n\nУйдут "+I.need+" копий героя, "+I.ess+" Эссенции и "+fm(I.gold)+" 🪙."))return;
    const r=await act("card_asc",{id:c.id});if(r){try{closeModal()}catch(e){}try{renderAll()}catch(e){}toast("🌟 Ступень "+R(r.asc)+"!"+(r.title?" Титул: «"+r.title+"»":""))}}}
/* --- 🔥 Горнило --- */
let F={r:-1,f:-1,era:"",sel:new Set()};
function forgeOpen(era){F={r:-1,f:-1,era:era||"",sel:new Set()};try{if(typeof menuClose==="function")menuClose()}catch(e){}forgeDraw()}
function forgeList(){return S.cards.filter(c=>canMelt(c)&&essOf(c)>0&&(F.r<0||HEROES[c.h][2]===F.r)&&(F.f<0||c.f===F.f)&&(!F.era||HEROES[c.h][1]===F.era)).sort((a,b)=>HEROES[a.h][1].localeCompare(HEROES[b.h][1])||a.h-b.h||a.f-b.f)}
function forgeDraw(){const m=document.getElementById("modal"),sh=document.getElementById("msheet");if(!m||!sh)return;m.hidden=false;
  const L=forgeList(),eras=[...new Set(S.cards.filter(c=>canMelt(c)).map(c=>HEROES[c.h][1]))].sort();let sum=0;for(const c of S.cards)if(F.sel.has(c.id))sum+=essOf(c);
  const E=Object.entries(S.ess||{}).filter(([k,v])=>v>0).sort((a,b)=>b[1]-a[1]);if(S.essU)E.unshift(["✨ Универсальная",S.essU]);
  let h='<div class="box frg"><h3>🔥 Горнило</h3><p class="asc-p">Лишние карты переплавляются в <b>Эссенцию эпохи</b> героя (1–50 за карту по редкости и отделке). Эссенция нужна для 🌟 Вознесения. «Ошибки печати», карты дня, «Первый Оттиск», эксклюзивы и карты под 🔒 замком переплавить нельзя.</p>';
  h+='<div class="frg-ess">'+(E.length?E.slice(0,12).map(([k,v])=>'<span>'+esc(k)+': <b>'+fm(v)+'</b></span>').join(""):'<span>Эссенции пока нет</span>')+'</div>';
  h+='<div class="frg-f"><select id="frg-r"><option value="-1">Любая редкость</option>'+HT.map((t,i)=>'<option value="'+i+'"'+(F.r===i?" selected":"")+'>'+t.k+'</option>').join("")+'</select><select id="frg-fn"><option value="-1">Любая отделка</option>'+[0,1,2,3].map(i=>'<option value="'+i+'"'+(F.f===i?" selected":"")+'>'+FIN[i].k+'</option>').join("")+'</select><select id="frg-e"><option value="">Все эпохи</option>'+eras.map(e=>'<option'+(F.era===e?" selected":"")+'>'+esc(e)+'</option>').join("")+'</select></div>';
  h+='<div class="frg-b"><button type="button" class="ghost" id="frg-dup">Выбрать повторы (оставить по одной)</button><button type="button" class="ghost" id="frg-none">Снять выбор</button></div>';
  h+='<div class="frg-l">'+(L.length?L.map(c=>'<label class="frg-i'+(F.sel.has(c.id)?" on":"")+(c.f===3?" gold":"")+'"><input type="checkbox" data-id="'+c.id+'"'+(F.sel.has(c.id)?" checked":"")+'><span>'+esc(HEROES[c.h][0])+'<small>'+FIN[c.f].k+' · '+esc(HEROES[c.h][1])+'</small></span><b>+'+essOf(c)+'</b></label>').join(""):'<p class="asc-p">Подходящих карт нет</p>')+'</div>';
  h+='<button type="button" class="craftbtn" id="frg-go"'+(F.sel.size?"":" disabled")+'>🔥 Переплавить '+F.sel.size+' карт → +'+fm(sum)+' Эссенции</button><button type="button" class="ghost" id="frg-x">Закрыть</button></div>';sh.innerHTML=h;
  const $$=id=>document.getElementById(id);
  $$("frg-r").onchange=e=>{F.r=+e.target.value;forgeDraw()};$$("frg-fn").onchange=e=>{F.f=+e.target.value;forgeDraw()};$$("frg-e").onchange=e=>{F.era=e.target.value;forgeDraw()};
  $$("frg-x").onclick=()=>{try{closeModal()}catch(e){m.hidden=true}};$$("frg-none").onclick=()=>{F.sel.clear();forgeDraw()};
  $$("frg-dup").onclick=()=>{F.sel.clear();const seen=new Set();for(const c of forgeList().slice().sort((a,b)=>b.f-a.f||(b.stars||0)-(a.stars||0))){const k=c.h;if(seen.has(k)&&c.f<=2&&!(c.pr|0))F.sel.add(c.id);else seen.add(k)}forgeDraw()};
  sh.querySelectorAll(".frg-i input").forEach(i=>i.onchange=()=>{const id=+i.dataset.id||i.dataset.id;if(i.checked)F.sel.add(id);else F.sel.delete(id);forgeDraw()});
  $$("frg-go").onclick=async()=>{const ids=[...F.sel],gold=S.cards.filter(c=>F.sel.has(c.id)&&c.f===3).length;
    if(!confirm("Переплавить "+ids.length+" карт в "+fm(sum)+" Эссенции?\n\nКарты исчезнут навсегда."+(gold?"\n\n⚠️ Среди них "+gold+" ЗОЛОТЫХ карт!":"")))return;if(gold&&!confirm("Точно переплавить "+gold+" золотых карт? Их не вернуть."))return;
    const r=await act("ess_melt",{ids});if(r){F.sel.clear();try{renderAll()}catch(e){}toast("🔥 +"+fm(r.n)+" Эссенции");forgeDraw()}}}
window.forgeOpen=forgeOpen;
{const mg=window.menuGo;if(typeof mg==="function")window.menuGo=menuGo=function(k){if(k!=="forge")return mg.apply(this,arguments);forgeOpen()}}
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{const box=document.querySelector("#drw .drw-b");if(box&&!box.querySelector("[data-go=forge]")&&(typeof S!=="undefined"&&S)&&S.cards){const b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.go="forge";b.style.background="linear-gradient(135deg,#b3401a,#4a1206)";b.innerHTML='<i>🔥</i><span><b>Горнило</b><small>Лишние карты → Эссенция для 🌟 Вознесения</small></span><em>›</em>';box.appendChild(b)}}catch(e){}return x}}
})();
