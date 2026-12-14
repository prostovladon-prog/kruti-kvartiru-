/* 🔎 15.12.2026: Охота за сундуками — 5 сундуков спрятаны во вкладках (S.ch15.spots), каждый +5 🎴, все 5 — +50 🎴 и +30 ⭐ */
(function(){
const POS={spin:[78,34],col:[12,58],top:[84,22],quest:[10,40],castle:[80,62]};
let busy=false;
function tick(){const C=typeof S!=="undefined"&&S&&S.ch15;document.querySelectorAll(".ch15-x").forEach(b=>{const k=b.dataset.k;if(!C||Date.now()<C.from||Date.now()>=C.to||C.got.includes(k))b.remove()});
  if(!C||Date.now()<C.from||Date.now()>=C.to)return;
  for(const k of C.spots){if(C.got.includes(k))continue;const sec=$("sec-"+k);if(!sec||sec.hidden||sec.querySelector(".ch15-x"))continue;
    const b=document.createElement("button");b.type="button";b.className="ch15-x";b.dataset.k=k;b.innerHTML="🎁";b.setAttribute("aria-label","Сундук");
    const [x,y]=POS[k]||[80,40];b.style.left=x+"%";b.style.top=y+"%";if(getComputedStyle(sec).position==="static")sec.style.position="relative";
    b.onclick=async()=>{if(busy)return;busy=true;const r=await act("ch15_get",{k});busy=false;if(!r)return;b.remove();try{hapN("success");sfx.coin()}catch(e){}
      toast(r.all?"🏆 Все 5 сундуков! +50 прокруток и +30 ⭐":"🎁 Сундук "+r.n+" из 5: +5 прокруток");try{renderAll()}catch(e){}};
    sec.appendChild(b)}}
setInterval(()=>{try{tick()}catch(e){}},1500);
/* диплинк startapp=chest15 — открыть прокрутку */
try{const q=new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||"";if(q==="chest15")setTimeout(()=>{try{toast("🔎 5 сундуков спрятаны во вкладках: Прокрутка, Коллекция, Топ, Задания, Замок")}catch(e){}},4000)}catch(e){}
})();
