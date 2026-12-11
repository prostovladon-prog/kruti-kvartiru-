(()=>{
const themes={
 lava:["lava","fire","#ff9552","Огненная цитадель"],ice:["ice","ice","#79ecff","Ледяная империя"],sky:["court","storm","#b6caff","Олимп"],drake:["citadel","star","#77ffdc","Драконья крепость"],shade:["b3","shadow","#ec9aff","Царство Аида"],gold:["throne","gold","#ffda68","Империя богов"],dynasty:["throne","star","#ffe789","Божественная династия"]};
const esc=v=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const arr=s=>(s||"").split(","),has=(s,k)=>arr(s).some(x=>x===k||x==="dynasty"),theme=s=>arr(s).find(k=>Object.hasOwn(themes,k)),el=id=>document.getElementById(id);
const style=document.createElement("style");style.textContent=`
#houseView{position:fixed;inset:0;z-index:2147483001;background:radial-gradient(ellipse at top,#302056,#090d23 60%);color:white;overflow-y:auto;overscroll-behavior:contain;padding:max(98px,calc(var(--tg-content-safe-area-inset-top,0px) + var(--tg-safe-area-inset-top,0px) + 8px)) 12px 110px;box-sizing:border-box;font:15px/1.45 Arial,sans-serif}
#houseView article{max-width:510px;margin:auto;overflow-wrap:anywhere}
#houseView nav{display:flex;gap:6px;justify-content:space-between;align-items:center;margin-bottom:10px}
#houseView button,.houseBtn{font:800 14px/1.2 Arial;color:#f6f6ff;background:#222749;border:1px solid #545784;padding:12px 10px;border-radius:13px;cursor:pointer}
#houseView .hot,.houseBtn{background:linear-gradient(#ffe674,#ffbc12);color:#22162f;border-color:#ffea91}
.houseBtn{width:100%;margin:6px 0 12px}.houseBtn b{font-size:16px}
#houseView button:disabled{opacity:.48}
#houseView section,#houseView details{padding:13px;background:#12182f;border:1px solid #343958;border-radius:17px;margin:10px 0}
#houseView summary,#houseView strong{font-weight:900;color:#ffda63}
#houseView .hgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0}
#houseView .hgrid button{position:relative;text-align:left;min-height:90px;overflow:hidden;background-size:cover;background-position:center;box-shadow:inset 0 -62px 44px -15px #070a20}
#houseView .hgrid b{display:block;text-shadow:0 1px 4px #000;margin:18px 0 5px}
#houseView .hgrid .chosen{outline:2px solid #ffd355;outline-offset:-2px}
#houseView .hgrid small{color:#ffdd76}
#houseView .hrow{display:flex;gap:6px;justify-content:space-between;flex-wrap:wrap;margin:8px 0}
#houseView progress{width:100%;accent-color:#ffcb28}
#houseView .wide{width:100%;margin:5px 0}
#houseView input{background:#090c22;color:white;border:1px solid #606689;border-radius:10px;padding:10px;width:100%;box-sizing:border-box;font-size:16px}
.hscene{isolation:isolate;position:relative;display:block;overflow:hidden;box-sizing:border-box;border:2px solid var(--hc1);border-radius:20px;background-size:cover;background-position:center 42%;color:white;min-height:170px;text-align:left;padding:16px 12px;box-shadow:inset 0 0 25px #050615;margin:7px 0}
.hscene:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,#080a24 0%,transparent 74%),linear-gradient(90deg,#09071eba,transparent 82%)}
.hscene img{position:absolute;right:-7%;bottom:-9%;width:63%;height:118%;object-fit:contain;z-index:-1;filter:drop-shadow(0 0 12px var(--hc1));animation:hfloat 5s ease-in-out infinite}
.hscene b,.hscene small{display:block;max-width:68%;text-shadow:0 2px 5px #09091a;overflow-wrap:anywhere}
.hscene b{font:1000 24px/1.08 Arial;margin:8px 0}.hscene small{font:bold 12px/1.3 Arial;color:var(--hc1);letter-spacing:.6px}
.hscene i,.hseal{display:inline-grid;place-items:center;font:bold 23px Georgia;background:linear-gradient(135deg,#fff6b1,#e89824);color:#33163c;clip-path:polygon(0 0,50% 12%,100% 0,95% 73%,50% 100%,5% 73%);width:42px;height:46px}
.hscene em{position:absolute;left:var(--x);bottom:0;width:4px;height:4px;border-radius:50%;background:var(--hc1);box-shadow:0 0 8px var(--hc1);animation:hrise 4s linear infinite;animation-delay:var(--d);pointer-events:none}
.hshine{animation:hshine 2.6s ease-in-out infinite}.hglow{color:#ffdc76!important;text-shadow:0 0 7px #b24709,0 1px 2px black}
.hrank{background-size:cover!important;background-position:center!important;border-radius:12px;padding:6px!important;cursor:pointer;color:white}.hrank .clnm{color:var(--hc1)!important;text-shadow:0 1px 4px #000}
.hportrait{border:2px solid #ffcb55!important;box-shadow:0 0 9px #ffc23466!important;border-radius:12px}
html.hcards #sec-album .slot.have,html.hcards #col .tl2{outline:2px solid #ffcf45;outline-offset:1px;box-shadow:0 0 12px #ffb10088}
html.hwin .result.win{animation:hshine 1s ease-in-out 3}html.hwin .result.win:before{content:"⚜ "}
html.hdragon #dg-stage .dgf{filter:sepia(1) saturate(2.7) drop-shadow(0 0 12px #ffbd2c)}
@keyframes hshine{50%{filter:drop-shadow(0 0 6px #ffd44a) brightness(1.18)}}
@keyframes hfloat{50%{transform:translateY(-5px)}}@keyframes hrise{0%{transform:translateY(0);opacity:0}30%{opacity:1}100%{transform:translateY(-180px);opacity:0}}
@media(prefers-reduced-motion:reduce){.hscene img,.hscene em,.hshine,html.hwin .result.win{animation:none}}
`;document.head.append(style);
const bg=t=>t[0]==="b3"?"assets/b3/bg.jpg":"assets/kn/bg_"+t[0]+".webp";
function scene(name,k,sub){
 const t=themes[k]||themes.gold;
 return '<div class="hscene" style="--hc1:'+t[2]+';background-image:url('+bg(t)+')"><img alt="" src="assets/dragon/dragons/'+t[1]+'.webp"><i class="hshine">'+esc(Array.from(name)[0])+'</i><b>'+esc(name)+'</b><small>'+esc(sub||t[3])+'</small>'+Array.from({length:14},(_,i)=>'<em style="--x:'+((i*43)%100)+'%;--d:-'+i*.28+'s"></em>').join("")+'</div>';
}
const goods={color:"Золотое название в списке кланов и в шапке.",crest:"Переливающийся герб с буквой названия.",frame:"Золотая рамка участников в составе и профилях.",glow:"Свечение имён в списке участников и общем чате.",cards:"Золотая окантовка карт в своей коллекции.",win:"Сияющий знак победы в поединке.",cape:"Императорский плащ за рыцарем.",dragon:"Золотой облик и сияние дракона.",dynasty:"Особая резиденция и все восемь эффектов, пока она активна. Отдельные покупки не уменьшают цену."};
const icons={color:"🎨",crest:"🛡",frame:"🏅",glow:"✨",cards:"🎴",win:"🏆",cape:"👑",dragon:"🐉"};
let data,selected,locked=false;
async function openHouse(clan){
 if(locked)return;
 locked=true;try{data=await act("hall_get",{clan})}finally{locked=false}
 if(!data)return;
 selected=data.owned.find(x=>x.active&&themes[x.item])?.item||"lava";
 el("houseView")?.remove();
 const box=document.createElement("div");box.id="houseView";box.setAttribute("role","dialog");box.setAttribute("aria-label","Оформление клана");document.body.append(box);box.onclick=handle;draw();
}
window.openHouse=openHouse;
function draw(note=""){
 const d=data,b=el("houseView"),I=d.items.find(x=>x.id===selected),own=d.owned.find(x=>x.item===selected),fund=d.funds.filter(x=>x.item===selected),sum=fund.reduce((n,x)=>n+x.n,0),left=I.price-sum,my=fund.find(x=>x.uid===S.uid)?.n||0;
 const row=x=>'<div class="hrow"><span>'+esc(x.name)+'</span><strong>'+x.n+' ⭐</strong></div>';
 const patrons=d.funds.filter(x=>x.status===1),tot=new Map();
 for(const x of patrons)tot.set(x.uid,{name:x.name,n:(tot.get(x.uid)?.n||0)+x.n});
 const leaders=[...tot.values()].sort((a,b)=>b.n-a.n);
 const wall=leaders.length?'<section><strong>🏛 Покровители клана</strong><p>🏆 Почётное место · '+esc(leaders[0].name)+'</p>'+leaders.map(row).join("")+'</section>':"";
 const h=d.owned.find(x=>x.active&&themes[x.item])?.item;
 let out='<article><nav><button data-back>← Назад</button><strong>'+(d.mine?'Баланс · '+d.bal+' ⭐':'Резиденция')+'</strong><button data-refresh>↻</button></nav>';
 if(!d.mine){b.innerHTML=out+(h?scene(d.name,h):'<h2>'+esc(d.name)+'</h2>')+wall+'<section>Участники · '+d.members.length+'<p>'+d.members.map(esc).join(' · ')+'</p></section></article>';return}
 const demo=I.hall?scene(d.name,I.id):'<section style="text-align:center"><div style="font-size:42px">'+icons[I.id]+'</div><strong>'+esc(I.name)+'</strong><p>'+esc(goods[I.id])+'</p></section>';
 out+=demo+'<section><strong>'+esc(I.name)+' · '+I.price+' ⭐</strong>'+(I.id==="dynasty"?'<p>'+goods.dynasty+'</p>':'')+(note?'<p>'+esc(note)+'</p>':'');
 if(h==="dynasty"&&!I.hall&&!own)out+="<p>Уже включено в активную династию. Отдельная покупка сохранит эффект при смене резиденции.</p>";
 if(own)out+='<p>'+(own.active?'✓ Используется':'✓ Куплено навсегда')+'</p>'+(d.leader?'<button class="wide hot" data-equip>'+(own.active?'Снять':'Применить')+'</button>':'Выбирает глава клана');
 else{
 out+='<div class="hrow"><span>Собрано '+sum+' ⭐</span><b>Осталось '+left+' ⭐</b></div><progress max="'+I.price+'" value="'+sum+'"></progress><p>Постоянно для всего клана. Только оформление, без прибавки к силе.</p><div class="hrow">'+[100,500,1000].filter(n=>n<left).map(n=>'<button data-fill="'+n+'">'+n+' ⭐</button>').join("")+'<button data-fill="'+left+'">Остаток</button></div><input id="hallAmount" type="number" inputmode="numeric" min="1" max="'+left+'" placeholder="Сумма в звёздах"><button class="wide hot" data-pay>Внести с игрового баланса</button>'+(my?'<button class="wide" data-refund>Вернуть мой взнос · '+my+' ⭐</button>':'')+'<small>До завершения сбора взнос можно вернуть. При выходе он вернётся автоматически. Последний взнос сразу открывает оформление. После этого возврата нет, покупка остаётся у клана даже после ухода покупателя. При роспуске клана оформление исчезнет.</small>';
 }
 out+=fund.map(row).join("")+'</section>';
 for(const mode of [true,false]){
 out+='<b>'+(mode?'🏰 Резиденции':'⚜ Для участников')+'</b><div class="hgrid">';
 for(const x of d.items.filter(x=>x.hall===mode)){
 const o=d.owned.find(y=>y.item===x.id),t=themes[x.id],paid=d.funds.filter(y=>y.item===x.id).reduce((n,y)=>n+y.n,0);
 out+='<button data-sel="'+x.id+'" class="'+(selected===x.id?'chosen':'')+'" '+(t?'style="background-image:linear-gradient(#080a2722,#080a27cc),url('+bg(t)+')"':'')+'><b>'+(icons[x.id]||'')+' '+esc(x.name)+'</b><small>'+(o?o.active?'✓ Активно':'✓ Куплено':(paid?paid+' / ':'')+x.price+' ⭐')+'</small></button>';
 }out+='</div>';
 }
 b.innerHTML=out+wall+'<button data-back class="wide">← Вернуться в клан</button></article>';b.scrollTop=0;
}
async function handle(e){
 const btn=e.target.closest("button");if(!btn||locked)return;
 const a=btn.dataset,d=data,I=d.items.find(x=>x.id===selected),own=d.owned.find(x=>x.item===selected),fund=d.funds.filter(x=>x.item===selected),left=I.price-fund.reduce((n,x)=>n+x.n,0);
 if("back" in a){el("houseView").remove();return}
 if(a.sel){selected=a.sel;draw();return}
 if(a.fill){el("hallAmount").value=a.fill;return}
 const p={clan:d.clan,item:selected};let action="hall_get";
 if("pay" in a){
 p.n=Number(el("hallAmount").value);
 if(!Number.isSafeInteger(p.n)||p.n<1||p.n>left||p.n>d.bal){alert("Проверь сумму, остаток сбора и баланс звёзд.");return}
 if(!confirm("Внести "+p.n+" ⭐ из игрового баланса в «"+I.name+"» для клана «"+d.name+"»? После завершения сбора вернуть взнос нельзя."))return;
 p.req=crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");action="hall_give";
 }else if("refund" in a){p.n=fund.find(x=>x.uid===S.uid)?.n;if(!confirm("Вернуть "+p.n+" ⭐ на игровой баланс?"))return;action="hall_refund"}
 else if("equip" in a){p.on=!own.active;action="hall_equip"}
 locked=true;btn.disabled=true;
 try{
 const r=await act(action,p);
 if(!r){btn.disabled=false;alert("Не удалось подтвердить действие. Обнови сбор кнопкой ↻ и проверь баланс перед повтором.");if(action!=="hall_get")btn.disabled=true;return}
 data=r;S.starBal=r.bal;
 if(r.mine){S.hall=r.owned.filter(x=>x.active).map(x=>x.item).join(",");sync();if(action!=="hall_get"){renderAll();await loadClan()}}
 draw(action==="hall_give"?"✓ Взнос принят":action==="hall_refund"?"✓ Звёзды возвращены":"");
 }finally{locked=false}
}
function sync(){
 if(typeof S==="undefined"||!S)return;
 for(const k of ["dragon","cards","win"])document.documentElement.classList.toggle("h"+k,has(S.hall,k));
}
window.hallHas=has;
const oldRender=renderAll;renderAll=function(){const r=oldRender.apply(this,arguments);sync();return r};
const oldClan=drawClan;drawClan=function(){
 const result=oldClan.apply(this,arguments);
 const root=el("clan-body");if(!root||!clData||el("sec-clan").hidden)return result;
 const C=clData.clan;
 if(C){
 const h=root.querySelector(".clhead"),k=theme(C.hall);
 if(h&&!el("hentry")){
 const entry=document.createElement("div");entry.id="hentry";
 entry.innerHTML=(k?scene(C.name,k):"")+'<button type="button" class="houseBtn"><b>🏰 Оформление клана</b> · Посмотреть</button>';
 entry.onclick=e=>{e.stopPropagation();openHouse(C.id)};h.before(entry);
 if(has(C.hall,"color"))h.querySelector(".clnm0")?.classList.add("hglow");
 if(has(C.hall,"crest"))h.querySelector(".clem")?.classList.add("hshine");
 root.querySelectorAll(".clmem .clnm").forEach(n=>{if(has(C.hall,"glow"))n.classList.add("hglow");if(has(C.hall,"frame"))n.classList.add("hportrait")});
 }}
 root.querySelectorAll(".cltop .clnm").forEach((n,i)=>{
 const c=clData.top[i];if(!c)return;
 const t=themes[theme(c.hall)],row=n.closest(".clr");
 if(t){row.classList.add("hrank");row.style.setProperty("--hc1",t[2]);row.style.backgroundImage="linear-gradient(90deg,#0a0926cc,#0a09269c),url("+bg(t)+")"}
 if(has(c.hall,"color"))n.classList.add("hglow");
 if(has(c.hall,"crest")){n.classList.add("hshine");n.prepend("⚜ ")}
 n.style.cursor="pointer";n.setAttribute("role","button");n.tabIndex=0;
 n.onclick=e=>{e.stopPropagation();openHouse(c.id)};n.onkeydown=e=>{if(e.key==="Enter")n.click()};
 });
 return result;
};
const oldShow=openShowcase;openShowcase=function(F){
 const r=oldShow.apply(this,arguments),h=F?.house,who=el("msheet")?.querySelector(".who");
 if(h&&who){
 const k=theme(h.hall);
 if(has(h.hall,"frame")||h.patron)who.classList.add("hportrait");
 const b=document.createElement("button");b.className="houseBtn";b.textContent=(h.patron?"👑 Покровитель клана · ":"🏰 ")+h.name;b.onclick=()=>openHouse(h.id);
 who.after(b);if(k)b.insertAdjacentHTML("beforebegin",scene(h.name,k));
 }return r;
};
})();
