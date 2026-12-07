/* 💎 Алмазные пары: разовое окно-анонс для всех игроков + переход startapp=diac во вкладку «Алмазные» */
(function(){
const KEY="we-diac1";
const seen=()=>{try{return !!localStorage.getItem(KEY)}catch(e){return true}};
const mark=()=>{try{localStorage.setItem(KEY,"1")}catch(e){}};
function go(){try{closeModal()}catch(e){}try{openGold("dia")}catch(e){}}
function show(){const m=$("modal"),sh=$("msheet");m.hidden=false;
  const H=[254,264,279].filter(h=>HEROES[h]&&typeof DIAC!=="undefined"&&DIAC[h]);
  const cards=H.map(h=>'<div class="dca-c">'+miniSlot(Object.assign(demoOne(h,DIA_F),{part:0,sn:"000001"}))+'</div>').join("");
  sh.innerHTML='<div class="box nickbox dca"><div class="kg-rays"></div><h3>💎 30 АЛМАЗНЫХ ПАР</h3><p class="cln">Новое в игре — реальный шанс ворваться в топ</p>'+
   '<div class="dca-row">'+cards+'</div>'+
   '<ul class="dca-l"><li>◧◨ На каждого из 30 золотых составных воинов в мире всего <b>одна левая</b> и <b>одна правая</b> алмазная половинка</li>'+
   '<li>👑 Собрал пару — у тебя <b>единственная в мире</b> карта</li>'+
   '<li>💰 В полной закалке она стоит <b>до 34–56 млн 🪙</b> — это сразу верх топа</li>'+
   '<li>🎁 Ищи в половинках <b>бесплатных сундуков из «Призов»</b>: конкурсы, испытания, война кланов, награды</li>'+
   '<li>🎲 Шанс честный и открытый: левая — 1 из 5 000 половинок, правая — 1 из 15 000</li></ul>'+
   '<button type="button" class="craftbtn" id="dca-go">💎 Смотреть все 30 пар</button><button type="button" class="ghost" id="dca-x">Понятно</button></div>';
  $("dca-go").onclick=()=>{mark();go()};$("dca-x").onclick=()=>{mark();closeModal()};
  try{sfx.reveal&&sfx.reveal(3);hapN("success")}catch(e){}}
window.diacShow=show;
function ready(){return typeof S!=="undefined"&&S&&!$("boot")&&$("modal").hidden&&!$("tut")&&!$("nks")&&!document.querySelector(".wrev,.onb-hl")&&!(S.prz&&S.prz.length)}
const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
if(q==="diac"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);mark();go()},500)}
else{let n=0;const tm=setInterval(()=>{if(++n>120||seen()){clearInterval(tm);return}try{if(ready()&&(S.nOp||0)>=5){clearInterval(tm);show()}}catch(e){}},5000)}
})();
