/* ❓ 20.12: Тайные герои — силуэты и намёки, у открытых — имя первооткрывателя и условие. Кнопка в «Ещё». */
(function(){
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const online=()=>typeof ONLINE!=="undefined"&&ONLINE;
function draw(R){const m=document.getElementById("modal"),sh=document.getElementById("msheet");if(!m||!sh)return;m.hidden=false;const found=R.list.filter(x=>x.name).length;
  let h='<div class="box sec"><h3>❓ Тайные герои</h3><p class="sec-p">Где-то в мире Эпох спрятаны герои, которых нет в прокрутках. Каждый открывается особым условием — первый, кто его выполнит, получит героя в «Ошибке печати» 1 из 1, а его имя останется здесь навсегда. Всего тайных героев пять.</p><p class="sec-p">Открыто: <b>'+found+' из 5</b></p><div class="sec-g">';
  for(const x of R.list)h+=x.name?'<div class="sec-c open"><i>'+esc(HEROES[x.h][0])+'</i><small>Первооткрыватель: <b>'+esc(x.name)+'</b><br>'+new Date(x.t+3*36e5).toISOString().slice(0,10).split("-").reverse().join(".")+'</small><em>'+esc(x.c)+'</em></div>':'<div class="sec-c"><i>❔</i><em>«'+esc(x.hint)+'»</em>'+(x.vh?'<small>✍️ Влад: '+esc(x.vh)+'</small>':'')+'</div>';
  h+='<div class="sec-c"><i>❔</i><em>…</em></div></div><button type="button" class="ghost" id="sec-x">Закрыть</button></div>';sh.innerHTML=h;
  document.getElementById("sec-x").onclick=()=>{try{closeModal()}catch(e){m.hidden=true}}}
async function open(){if(!online())return;try{if(typeof menuClose==="function")menuClose()}catch(e){}const r=await act("sec_get");if(r)draw(r)}
window.secOpen=open;
{const mg=window.menuGo;if(typeof mg==="function")window.menuGo=menuGo=function(k){if(k!=="sec")return mg.apply(this,arguments);open()}}
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{const box=document.querySelector("#drw .drw-b");if(online()&&box&&!box.querySelector("[data-go=sec]")){const b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.go="sec";b.style.background="linear-gradient(135deg,#2a1a4a,#08040f)";b.innerHTML='<i>❓</i><span><b>Тайные герои</b><small>Кто первым откроет — получит 1 из 1</small></span><em>›</em>';box.appendChild(b)}}catch(e){}return x}}
try{const q=new URLSearchParams(location.search).get("startapp")||(window.Telegram&&Telegram.WebApp&&Telegram.WebApp.initDataUnsafe&&Telegram.WebApp.initDataUnsafe.start_param)||"";if(q==="secret"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||document.getElementById("boot"))return;clearInterval(tm);open()},500)}}catch(e){}
})();
