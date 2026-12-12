/* 📠 Копировальня (06.12.2026): Чернильные ключи → копия «Ошибки печати» на выбор (один раз), Сундук Копииста с половинкой «Ледяного царства» */
(function(){
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let busy=false;
async function copyOpen(){if(typeof ONLINE!=="undefined"&&!ONLINE){toast("Открой игру через Telegram");return}if(busy)return;busy=true;let L;try{L=await act("copy_info",{},15000)}finally{busy=false}if(!L)return;
  const m=$("modal"),sh=$("msheet"),ink=S.ink||0,need=INKEY.need,used=!!S.inkUsed,dayDone=S.inkD===today(Date.now());
  let h='<div class="box nickbox cpybox"><small class="tk-k">📠 КОПИРОВАЛЬНЯ</small><h3>✒️ Чернильные ключи: '+ink+' / '+need+'</h3>'+
   '<div class="cpy-bar"><i style="width:'+Math.min(100,ink/need*100)+'%"></i></div>'+
   '<p class="cln">Собери '+need+' ключей и обменяй их на <b>копию «Ошибки печати»</b> любого воина серии. Обмен — <b>один раз</b> на игрока.</p>'+
   '<div class="cpy-ways"><div>🎁 Ключ дня<small>раз в сутки</small><button type="button" class="mini2" id="cpy-day"'+(dayDone?' disabled':'')+'>'+(dayDone?'✅ Забран':'Забрать')+'</button></div>'+
   '<div>⚔️ Первая победа дня<small>в «Битве Трёх»</small><button type="button" class="mini2" id="cpy-b3">Играть</button></div>'+
   '<div>🧊 Сундук Копииста<small>'+SHOP.copyc.stars+' ⭐ · +1 ключ</small><button type="button" class="mini2" id="cpy-buy">Открыть</button></div></div>';
  if(used){
    const exchanged=S.inkExchangeDay===mskDay(Date.now());
    h+='<p class="cln">После получения копии можно обменять '+INKEY.exchange+' ключей на '+INKEY.exchangeSpins+' прокруток раз в день.</p><button type="button" id="cpy-exchange" class="mini2"'+(ink<INKEY.exchange||exchanged?" disabled":"")+'>'+(exchanged?"Обмен на сегодня использован":"Обменять ключи")+'</button>';
  }
  h+='<div class="cpy-h">'+(used?'✅ Обмен уже использован':'📠 Выбери копию')+'</div><div class="whg">'+L.map(x=>'<button type="button" class="whp cpy-pick'+(x.left?'':' out')+'" data-h="'+x.h+'"'+(used||ink<need||!x.left?' disabled':'')+'>'+'<span class="cpy-pt">'+portrait(x.h,null,1)+'</span>'+'<small>'+esc(HEROES[x.h][0])+'<br>осталось '+x.left+' из '+x.run+'</small></button>').join("")+'</div>';
  h+='<button type="button" class="ghost" id="cpy-x">Закрыть</button></div>';
  sh.innerHTML=h;m.hidden=false;if(typeof hydrate==="function")hydrate(sh);$("cpy-x").onclick=closeModal;
  $("cpy-day").onclick=async()=>{const r=await act("ink_daily",{});if(r){toast("✒️ +1 Чернильный ключ");copyOpen()}};
  $("cpy-b3").onclick=()=>{closeModal();if(typeof b3Open==="function")b3Open()};
  $("cpy-buy").onclick=()=>copyPick();
  const exchange=$("cpy-exchange");
  if(exchange)exchange.onclick=async()=>{
    exchange.disabled=true;
    try{const r=await act("ink_exchange",{});if(r){toast("🎴 +"+r.sp+" прокруток");await copyOpen()}}
    finally{exchange.disabled=false}
  };
  sh.querySelectorAll(".cpy-pick").forEach(b=>b.onclick=async()=>{const x=+b.dataset.h;if(!confirm("Обменять "+need+" ключей на копию «Ошибки печати» — "+HEROES[x][0]+"?\n\nОбмен можно сделать только один раз."))return;
    const r=await act("ink_copy",{h:x});if(r&&r.card){closeModal();try{openCardView(r.card,{mine:1})}catch(e){toast("📠 Копия у тебя в коллекции!")}}})}
function copyPick(){const m=$("modal"),sh=$("msheet");m.hidden=false;
  const L=ICE27_COMP.map(x=>'<button type="button" class="whp" data-h="'+x+'">'+'<span class="cpy-pt">'+portrait(x,null,1)+'</span>'+'<small>'+esc(HEROES[x][0])+'</small></button>').join("");
  sh.innerHTML='<div class="box nickbox tkbox whbox"><small class="tk-k">'+SHOP.copyc.stars+' ⭐ · СУНДУК КОПИИСТА</small><h3>🧊 Выбери воина «Ледяного царства»</h3><p class="cln">Получишь его <b>левую половинку</b>, '+SHOP.copyc.sp+' прокруток и 1 Чернильный ключ. Правые половинки выпадают в прокрутках и сундуках составных.</p><div class="whg">'+L+'</div><button type="button" class="ghost" id="wh-x">Отмена</button></div>';
  if(typeof hydrate==="function")hydrate(sh);$("wh-x").onclick=closeModal;
  sh.querySelectorAll(".whp").forEach(b=>b.onclick=()=>{const x=+b.dataset.h;if(!confirm("Купить Сундук Копииста за "+SHOP.copyc.stars+" ⭐?\n\n🧊 левая половинка: "+HEROES[x][0]+"\n🎴 "+SHOP.copyc.sp+" прокруток\n✒️ 1 Чернильный ключ"))return;closeModal();buyItem({item:"copyc",c:x})})}
window.copyOpen=copyOpen;window.copyPick=copyPick;
{const _b=buyItem;buyItem=function(p){if(p&&p.item==="copyc"&&p.c==null)return copyPick();return _b.apply(this,arguments)}}
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="copy"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);copyOpen()},500)}}
})();
