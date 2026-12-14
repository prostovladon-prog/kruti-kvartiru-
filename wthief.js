/* 🦹 13.12: способность карты «Вор Воинов Эпох» — раз в месяц украсть 1-е место в «Великом призыве» и любую карту у игрока */
(function(){
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const dd=ms=>Math.ceil(ms/864e5)+" дн.";
function sheet(h){const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="box nickbox wtbox">'+h+'<button type="button" class="ghost" onclick="closeModal()">Закрыть</button></div>';return sh}
function open(){const W=S&&S.wthief;if(!W){toast("Способность есть только у владельца карты «Вор Воинов Эпох»");return}
  const sh=sheet('<h3>🦹 Сила Вора Воинов Эпох</h3><p class="cln">Раз в месяц каждая кража. О каждой краже узнает весь чат 😈</p>'+
   '<div class="wt-b"><b>🏆 Украсть 1-е место в конкурсе</b><small>'+(W.top?'Снова можно через '+dd(W.top):W.inv?(W.inv.taken?'В «Великом призыве» '+W.inv.dl+' первое место уже украдено':'Сейчас идёт «Великий призыв» '+W.inv.dl+' — встанешь на 1-е место, остальные сдвинутся'):'Сработает, когда идёт «Великий призыв»')+'</small>'+
   '<button type="button" class="buy" data-wt="top"'+(W.top||!W.inv||W.inv.taken?' disabled':'')+'>Украсть первое место</button></div>'+
   '<div class="wt-b"><b>🃏 Украсть любую карту на 7 дней</b><small>'+(W.card?'Снова можно через '+dd(W.card):'Напиши ник игрока и выбери карту. Неделю она у тебя (продать или передать нельзя), потом вернётся хозяину. Раз в месяц; у одного игрока — только один раз; половинки воинов красть нельзя. Жертва получает 300 ⭐ утешения')+'</small>'+
   (W.card?'':'<div class="wt-f"><input id="wt-n" placeholder="Ник игрока" maxlength="32"><button type="button" class="buy" data-wt="look">Найти</button></div><div id="wt-l"></div>')+'</div>');
  sh.onclick=async e=>{const b=e.target.closest("[data-wt],[data-wtc]");if(!b||b.disabled)return;
    if(b.dataset.wt==="top"){if(!confirm("Украсть первое место в «Великом призыве»? Следующий раз — через месяц."))return;b.disabled=true;const r=await act("wt_top",{});if(r){hapN&&hapN("success");toast("🏆 Ты на первом месте!");open()}else b.disabled=false;return}
    if(b.dataset.wt==="look"){const nk=$("wt-n").value.trim();if(!nk)return;b.disabled=true;const r=await act("wt_look",{nick:nk});b.disabled=false;if(!r)return;
      $("wt-l").innerHTML='<p class="cln">Коллекция <b>'+esc(r.n)+'</b> — тапни карту, чтобы украсть:</p><div class="wt-g">'+r.cards.map(c=>'<button type="button" class="wt-c" data-wtc="'+c.id+'" data-u="'+r.uid+'">'+miniSlot(c)+'</button>').join("")+'</div>'+(r.cards.length?'':'<p class="cln">Нечего украсть: карты выставлены на рынок, в бою или защищены.</p>');return}
    if(b.dataset.wtc){if(!confirm("Украсть эту карту на 7 дней? Следующая кража — через месяц."))return;const r=await act("wt_steal",{uid:+b.dataset.u,cid:+b.dataset.wtc});if(r){hapN&&hapN("success");try{burst(2)}catch(x){}toast("🦹 Карта твоя на 7 дней!");closeModal();try{renderAll()}catch(x){}}}}}
window.wthiefOpen=open;
function tile(){const box=$("drw-body")||document.querySelector(".drw-t");if(!box||!S||!S.wthief||document.querySelector("[data-wthief]"))return;
  const b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.wthief="1";b.style.background="linear-gradient(135deg,#54318b,#1a0a3a)";b.innerHTML="🦹 <b>Сила Вора Воинов Эпох</b> — украсть место или карту";b.onclick=()=>{try{menuClose()}catch(e){}open()};
  const first=document.querySelector(".drw-g");if(first)first.before(b)}
setInterval(tile,1500);
})();
