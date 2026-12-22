/* 💎 Алмазные пары: разовое окно-анонс для всех игроков + переход startapp=diac во вкладку «Алмазные» */
(function(){
const KEY="we-diac1";
const seen=()=>{try{return !!localStorage.getItem(KEY)}catch(e){return true}};
const mark=()=>{try{localStorage.setItem(KEY,"1")}catch(e){}};
function go(){try{closeModal()}catch(e){}try{openGold("dws")}catch(e){}}
function show(){const m=$("modal"),sh=$("msheet");m.hidden=false;
  const H=[254,264,279].filter(h=>HEROES[h]&&typeof DIAC!=="undefined"&&DIAC[h]);
  const cards=H.map(h=>'<div class="dca-c">'+miniSlot(Object.assign(demoOne(h,DIA_F),{part:0,sn:"000001"}))+'</div>').join("");
  sh.innerHTML='<div class="box nickbox dca"><div class="kg-rays"></div><h3>💎 30 АЛМАЗНЫХ ПАР</h3><p class="cln">Новое в игре — реальный шанс ворваться в топ</p>'+
   '<div class="dca-row">'+cards+'</div>'+
   '<ul class="dca-l"><li>◧◨ На каждого из 30 золотых составных воинов в мире всего <b>одна левая</b> и <b>одна правая</b> алмазная половинка</li>'+
   '<li>👑 Собрал пару — у тебя <b>единственная в мире</b> карта</li>'+
   '<li>💰 В полной закалке она стоит <b>до 34–56 млн 🪙</b> — это сразу верх топа</li>'+
   '<li>🎁 Ищи в половинках <b>бесплатных сундуков из «Призов»</b>: конкурсы, испытания, война кланов, награды</li>'+
   '<li>🎲 Шанс честный и открытый: левая — 1 из 5 000 половинок, правая — 1 из 15 000</li>'+
   '<li>🏪 Не хочешь ждать удачи? В <b>Алмазной мастерской</b> (Донат → 🏪 Мастерская) левая половинка на выбор — от 1 999 ⭐, целая пара — 5 999 ⭐</li></ul>'+
   '<button type="button" class="craftbtn" id="dca-go">💎 Смотреть все 30 пар</button><button type="button" class="ghost" id="dca-x">Понятно</button></div>';
  $("dca-go").onclick=()=>{mark();go()};$("dca-x").onclick=()=>{mark();closeModal()};
  try{sfx.reveal&&sfx.reveal(3);hapN("success")}catch(e){}}
window.diacShow=show;
/* 🏪 Алмазная мастерская: покупка левой половинки на выбор или целой пары */
function buyDlg(item,h){const D=DIAC[h],full=item==="diacf",st=full?DIAC_FULL:diacLP(h),m=$("modal"),sh=$("msheet");m.hidden=false;
  const c=Object.assign(demoOne(h,DIA_F),{part:full?0:1,sn:"000001"});
  sh.innerHTML='<div class="box nickbox dca"><h3>'+(full?"👑 Целая алмазная пара":"◧ Левая алмазная половинка")+'</h3><p class="cln">'+escH(HEROES[h][0])+' · «'+escH(D.n)+'» · 1 из 1 на весь мир</p><div class="dca-row"><div class="dca-c" style="width:46%">'+miniSlot(c)+'</div></div>'+
   '<ul class="dca-l">'+(full?'<li>Собранная карта сразу у тебя: оценка '+(Math.round(D.base/1e5)/10)+' млн 🪙, в полной закалке до '+Math.round(D.cap/1e6)+' млн</li><li>Купить целую можно <b>не больше двух раз</b></li><li>С баланса — только <b>пополненными</b> звёздами (промо, призовые и подаренные не подходят)</li>':'<li>Левая половинка — твоя навсегда, оценка '+(Math.round(D.base*.15/1e4)/100)+' млн 🪙</li><li>Правую можно найти в бесплатных сундуках из «Призов» или купить у того, кто найдёт</li>')+'</ul>'+
   '<button type="button" class="buy" id="db-tg">⭐ '+st+' — оплатить в Telegram</button><button type="button" class="linkbtn" id="db-bal">С игрового баланса ('+fmtBal()+' ⭐)</button><button type="button" class="ghost" id="db-x">Отмена</button></div>';
  $("db-x").onclick=closeModal;$("db-tg").onclick=()=>{closeModal();buyItem({item,h})};
  $("db-bal").onclick=async()=>{const b=$("db-bal");b.disabled=true;const r=await act("pay_bal",{item,h});if(!r){b.disabled=false;return}closeModal();try{payShow(r)}catch(e){}try{loadGold()}catch(e){}}}
function fmtBal(){try{return (S.starBal||0).toLocaleString("ru-RU")}catch(e){return "0"}}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-dbuy]");if(!b)return;e.preventDefault();e.stopPropagation();const [item,h]=b.dataset.dbuy.split(":");buyDlg(item,+h)},true);
function ready(){return typeof S!=="undefined"&&S&&!$("boot")&&$("modal").hidden&&!$("tut")&&!$("nks")&&!document.querySelector(".wrev,.onb-hl")&&!(S.prz&&S.prz.length)}
const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
if(q==="diac"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);mark();go()},500)}
else{let n=0;const tm=setInterval(()=>{if(++n>120||seen()){clearInterval(tm);return}clearInterval(tm)},5000)}   /* 22.12: само на старте не открывается, окно есть в Сокровищнице и по ссылке */
})();
