/* 📐 Компактный верх главного экрана (вариант A, 02.12.2026):
   все баннеры акций — в одной карусели, «Деревня», LIVE и «Сейчас важно» — одной строкой из трёх кнопок */
(function(){
const open={live:false,now:false};
function cxDraw(){const sp=$("sec-spin");if(!sp||typeof S==="undefined"||!S)return;
  try{for(const id of ["ded-slide","ally-slide"])if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes(id))EVENT_BARS.unshift(id)}catch(e){}
  try{if(typeof evCar==="function")evCar()}catch(e){}
  let R=$("cx-row");
  if(!R){R=document.createElement("div");R.id="cx-row";R.className="cx-row";
    R.innerHTML='<button type="button" class="cx-chip" data-k="vil"></button><button type="button" class="cx-chip" data-k="live">🔥 LIVE</button><button type="button" class="cx-chip" data-k="now"></button>';
    R.onclick=e=>{const b=e.target.closest(".cx-chip");if(!b)return;try{hap&&hap("light")}catch(x){}const k=b.dataset.k;
      if(k==="vil"){const v=$("emp-bar");if(v)v.click();return}
      open[k]=!open[k];cxDraw();
      if(k==="now"&&open.now){const n=$("now-strip");const t=n&&n.querySelector("button,.nows-h,[data-open]");if(t&&!n.classList.contains("open"))try{t.click()}catch(x){}}}}
  const car=$("ev-car"),anchor=car&&car.parentNode===sp?car:null;
  if(anchor){if(anchor.nextElementSibling!==R)anchor.after(R)}else if(sp.firstElementChild!==R)sp.prepend(R);
  const vb=$("emp-bar"),hy=$("hype"),ns=$("now-strip");
  const lv=vb?(vb.textContent.match(/ур\.\s*(\d+)/)||[])[1]:null;
  const vc=R.querySelector('[data-k="vil"]');vc.hidden=!vb;vc.innerHTML="🏘 "+(lv?"Деревня "+lv:"Деревня");
  let n=0;try{n=typeof nowItems==="function"?nowItems().length:0}catch(e){}
  const nc=R.querySelector('[data-k="now"]');nc.hidden=!ns;nc.innerHTML="❗ Важно"+(n?" <b>"+n+"</b>":"");nc.classList.toggle("on",open.now);
  const lc=R.querySelector('[data-k="live"]');lc.hidden=!hy;lc.classList.toggle("on",open.live);
  if(vb)vb.classList.add("cx-hide");
  /* LIVE живёт в своей обёртке: evCar() двигает карусель за #hype, только если #hype — прямой ребёнок экрана, из-за этого строка прыгала */
  let W=$("cx-live");if(!W){W=document.createElement("div");W.id="cx-live"}
  if(R.nextElementSibling!==W)R.after(W);
  if(hy&&hy.parentNode!==W)W.appendChild(hy);
  W.classList.toggle("cx-hide",!open.live||!hy);
  if(ns){ns.classList.toggle("cx-hide",!open.now);if(open.now&&W.nextElementSibling!==ns)W.after(ns)}
}
window.cxDraw=cxDraw;
setInterval(cxDraw,1000);
})();
