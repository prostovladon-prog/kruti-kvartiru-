/* 🎨 Генератор аватарок «Воины Эпох»: ник + герой + цвет → картинка 1024×1024.
   Рисуется прямо в игре (canvas), сервер только пересылает готовую картинку игроку в чат бота. */
(function(){
const AVA_HEROES=[["Спартанец",19],["Викинг",11],["Сёгун",30],["Самурай",20],["Ниндзя",21],["Рыцарь",12],["Гладиатор",22],["Берсерк",26],["Богатырь",14],["Леонид",59],["Миямото Мусаси",242],["Чингисхан",149],["Король Артур",76],["Тор",41],["Зевс",43],["Аид",67],["Посейдон",66],["Мерлин",31],["Геракл",44],["Феникс",33],["Дракон",32],["Рагнар Лодброк",243],["Робин Гуд",86],["Аполлон",72]];
const AVA_THEMES=[
  {id:"gold",n:"Золото",a:"#ffd23a",b:"#ff8a1a",d:"#3a1a06",bg:"#1a0c04",glow:"#ffb02a"},
  {id:"ice",n:"Лёд",a:"#bff3ff",b:"#2a9aff",d:"#06223a",bg:"#030c18",glow:"#5ad8ff"},
  {id:"fire",n:"Пламя",a:"#ffb08a",b:"#ff2a3a",d:"#3a0608",bg:"#160304",glow:"#ff4a3a"},
  {id:"void",n:"Бездна",a:"#e6c8ff",b:"#8a3aff",d:"#22083a",bg:"#0c0418",glow:"#b46aff"},
  {id:"jade",n:"Нефрит",a:"#c8ffe0",b:"#14b870",d:"#06301e",bg:"#02120a",glow:"#2ad08a"}];
let st={h:AVA_HEROES[0][1],th:0,nick:"",ready:false,busy:false,url:""};
const heroIdx=([n,i])=>{try{const k=HEROES.findIndex(x=>x[0]===n);return k>=0?k:i}catch(e){return i}};
function svgXml(svg){try{const d=new DOMParser().parseFromString("<!doctype html><body>"+svg,"text/html"),el=d.querySelector("svg");if(el){el.setAttribute("xmlns","http://www.w3.org/2000/svg");return new XMLSerializer().serializeToString(el)}}catch(e){}return svg}
function svgImg(svg){return new Promise(res=>{let s=svgXml(svg);if(!/xmlns=/.test(s))s=s.replace("<svg",'<svg xmlns="http://www.w3.org/2000/svg"');
  s=s.replace(/<svg([^>]*?)>/,(m,a)=>/width=/.test(a)?m:'<svg'+a+' width="800" height="800">');
  const img=new Image();img.onload=()=>res(img);img.onerror=()=>res(null);img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s)})}
function fitFont(ctx,txt,max,start,fam){let s=start;do{ctx.font="900 "+s+"px "+fam;if(ctx.measureText(txt).width<=max)break;s-=2}while(s>18);return s}
async function avaDraw(cv,o){const W=1024,c=cv.getContext("2d"),T=AVA_THEMES[o.th]||AVA_THEMES[0],cx=512,cy=470,R=318;cv.width=W;cv.height=W;
  try{await Promise.race([document.fonts.load('900 60px "Rubik Mono One"'),new Promise(r=>setTimeout(r,1500))])}catch(e){}
  const FAM='"Rubik Mono One","Rubik",system-ui,sans-serif';
  // фон
  let g=c.createRadialGradient(cx,cy,40,cx,cy,760);g.addColorStop(0,T.d);g.addColorStop(.55,T.bg);g.addColorStop(1,"#000");c.fillStyle=g;c.fillRect(0,0,W,W);
  // лучи
  c.save();c.translate(cx,cy);for(let i=0;i<28;i++){c.rotate(Math.PI*2/28);c.beginPath();c.moveTo(0,0);c.lineTo(900,-60);c.lineTo(900,60);c.closePath();
    const rg=c.createLinearGradient(0,0,900,0);rg.addColorStop(0,T.glow+"55");rg.addColorStop(1,T.glow+"00");c.fillStyle=rg;c.globalAlpha=i%2?.55:.25;c.fill()}c.restore();c.globalAlpha=1;
  // искры
  let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;for(let i=0;i<90;i++){const x=rnd()*W,y=rnd()*W,r=rnd()*3+.6;c.fillStyle=i%3?T.a:"#fff";c.globalAlpha=.25+rnd()*.6;c.beginPath();c.arc(x,y,r,0,7);c.fill()}c.globalAlpha=1;
  // свечение за медальоном
  g=c.createRadialGradient(cx,cy,R*.6,cx,cy,R*1.5);g.addColorStop(0,T.glow+"aa");g.addColorStop(1,T.glow+"00");c.fillStyle=g;c.beginPath();c.arc(cx,cy,R*1.5,0,7);c.fill();
  // медальон с героем
  c.save();c.beginPath();c.arc(cx,cy,R,0,7);c.clip();g=c.createRadialGradient(cx,cy-60,20,cx,cy,R);g.addColorStop(0,T.a);g.addColorStop(.5,T.b);g.addColorStop(1,T.d);c.fillStyle=g;c.fillRect(cx-R,cy-R,R*2,R*2);
  let svg="";try{svg=portrait(o.h,null,0)}catch(e){}
  const img=svg?await svgImg(svg):null;if(img)c.drawImage(img,cx-R*1.02,cy-R*1.0,R*2.04,R*2.04);
  g=c.createLinearGradient(0,cy+R*.3,0,cy+R);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,.55)");c.fillStyle=g;c.fillRect(cx-R,cy-R,R*2,R*2);c.restore();
  // кольца
  const ring=(r,w,cols)=>{const lg=c.createLinearGradient(cx-r,cy-r,cx+r,cy+r);cols.forEach((k,i)=>lg.addColorStop(i/(cols.length-1),k));c.strokeStyle=lg;c.lineWidth=w;c.beginPath();c.arc(cx,cy,r,0,7);c.stroke()};
  ring(R+26,34,["#fff6c8",T.a,T.b,"#3a1a00",T.a,"#fff6c8"]);ring(R+6,6,["#000","#000"]);ring(R+46,4,[T.a,"#fff",T.a]);
  c.save();c.translate(cx,cy);for(let i=0;i<24;i++){c.rotate(Math.PI*2/24);c.fillStyle=i%6?"rgba(0,0,0,.45)":"#fff";c.beginPath();c.arc(R+26,0,i%6?4:7,0,7);c.fill()}c.restore();
  for(const a of [-Math.PI/2,Math.PI,0]){const x=cx+Math.cos(a)*(R+26),y=cy+Math.sin(a)*(R+26);c.save();c.translate(x,y);c.rotate(Math.PI/4);
    const gg=c.createLinearGradient(-22,-22,22,22);gg.addColorStop(0,"#fff");gg.addColorStop(.5,T.b);gg.addColorStop(1,T.d);c.fillStyle=gg;c.shadowColor=T.glow;c.shadowBlur=20;c.fillRect(-22,-22,44,44);c.restore()}
  // табличка «ВОИНЫ ЭПОХ»
  c.save();c.font="900 40px "+FAM;const tw=c.measureText("ВОИНЫ ЭПОХ").width+70,ty=104;c.shadowColor="rgba(0,0,0,.6)";c.shadowBlur=18;
  const pg=c.createLinearGradient(0,ty-34,0,ty+34);pg.addColorStop(0,"#2a1606");pg.addColorStop(1,"#120802");c.fillStyle=pg;
  c.beginPath();c.roundRect?c.roundRect(cx-tw/2,ty-36,tw,72,36):c.rect(cx-tw/2,ty-36,tw,72);c.fill();c.shadowBlur=0;c.lineWidth=4;c.strokeStyle=T.a;c.stroke();
  const tg2=c.createLinearGradient(0,ty-20,0,ty+20);tg2.addColorStop(0,"#fffbe0");tg2.addColorStop(.5,T.a);tg2.addColorStop(1,T.b);c.fillStyle=tg2;c.textAlign="center";c.textBaseline="middle";c.fillText("ВОИНЫ ЭПОХ",cx,ty+2);c.restore();
  // лента с ником
  const nick=(o.nick||"ВОИН").toUpperCase(),ry=cy+R+40,rw=720,rh=128;c.save();c.shadowColor="rgba(0,0,0,.7)";c.shadowBlur=30;c.shadowOffsetY=10;
  const tail=(s)=>{c.beginPath();c.moveTo(cx+s*rw/2-s*10,ry-rh/2+22);c.lineTo(cx+s*(rw/2+90),ry-rh/2+22);c.lineTo(cx+s*(rw/2+50),ry+12);c.lineTo(cx+s*(rw/2+90),ry+rh/2+22);c.lineTo(cx+s*rw/2-s*10,ry+rh/2+22);c.closePath();c.fillStyle=T.d;c.fill()};
  tail(-1);tail(1);c.shadowBlur=0;
  const rg2=c.createLinearGradient(0,ry-rh/2,0,ry+rh/2);rg2.addColorStop(0,"#fff6c8");rg2.addColorStop(.18,T.a);rg2.addColorStop(.55,T.b);rg2.addColorStop(1,T.d);c.fillStyle=rg2;
  c.beginPath();c.moveTo(cx-rw/2,ry-rh/2);c.quadraticCurveTo(cx,ry-rh/2-26,cx+rw/2,ry-rh/2);c.lineTo(cx+rw/2,ry+rh/2);c.quadraticCurveTo(cx,ry+rh/2-26,cx-rw/2,ry+rh/2);c.closePath();c.fill();
  c.lineWidth=5;c.strokeStyle="rgba(255,255,255,.55)";c.stroke();c.restore();
  c.save();const fs=fitFont(c,nick,rw-90,84,FAM);c.font="900 "+fs+"px "+FAM;c.textAlign="center";c.textBaseline="middle";c.lineWidth=Math.max(6,fs*.14);c.strokeStyle=T.d;c.lineJoin="round";c.strokeText(nick,cx,ry-6);
  c.fillStyle="#fff";c.shadowColor=T.glow;c.shadowBlur=14;c.fillText(nick,cx,ry-6);c.restore();
  // юзернейм бота
  c.save();c.font="700 34px Rubik,system-ui,sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillStyle=T.a;c.shadowColor="#000";c.shadowBlur=10;c.fillText("@VoinyEpohBot",cx,ry+rh/2+58);c.restore();
}
function shEsc(t){return String(t||"").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]))}
window.avaGenOpen=function(){
  const m=$("modal"),sh=$("msheet");m.hidden=false;
  if(!st.nick){try{st.nick=(S&&(S.nick||S.name))||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.user&&tg.initDataUnsafe.user.first_name)||""}catch(e){}}
  st.nick=String(st.nick).slice(0,18);
  sh.innerHTML='<div class="box nickbox tkbox avagen"><small class="tk-k">КОНКУРС АВАТАРОК</small><h3>🎨 Генератор аватарки</h3>'+
   '<label class="ag-l">Твой ник</label><input id="ag-nick" maxlength="18" placeholder="Например: Воин Света" value="'+shEsc(st.nick)+'">'+
   '<label class="ag-l">Герой</label><div class="ag-heroes">'+AVA_HEROES.map(x=>{const h=heroIdx(x);let p="";try{p=portrait(h,null,1)}catch(e){}return '<button type="button" data-h="'+h+'" class="'+(h===st.h?"on":"")+'" title="'+shEsc(x[0])+'">'+p+'</button>'}).join("")+'</div>'+
   '<label class="ag-l">Цвет</label><div class="ag-th">'+AVA_THEMES.map((T,i)=>'<button type="button" data-t="'+i+'" class="'+(i===st.th?"on":"")+'" style="background:linear-gradient(135deg,'+T.a+','+T.b+')" title="'+T.n+'"></button>').join("")+'</div>'+
   '<button type="button" class="craftbtn" id="ag-go">✨ Сгенерировать</button>'+
   '<div class="ag-prev" id="ag-prev"><canvas id="ag-cv" width="1024" height="1024"></canvas><div class="ag-ph" id="ag-ph">Впиши ник и нажми «Сгенерировать»</div></div>'+
   '<button type="button" class="craftbtn ag-send" id="ag-send" hidden>📩 Получить аватарку в чат бота</button>'+
   '<p class="cln" id="ag-hint">Бот пришлёт картинку тебе в личку. Сохрани её и поставь на аватарку Telegram.</p>'+
   '<button type="button" class="ghost" id="ag-back">← К конкурсу</button></div>';
  const cv=$("ag-cv"),go=$("ag-go"),send=$("ag-send");
  $("ag-nick").oninput=e=>{st.nick=e.target.value;st.ready=false;send.hidden=true};
  sh.querySelectorAll("[data-h]").forEach(b=>b.onclick=()=>{st.h=+b.dataset.h;sh.querySelectorAll("[data-h]").forEach(x=>x.classList.toggle("on",x===b));if(st.ready)render()});
  sh.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{st.th=+b.dataset.t;sh.querySelectorAll("[data-t]").forEach(x=>x.classList.toggle("on",x===b));if(st.ready)render()});
  async function render(){if(st.busy)return;st.busy=true;go.disabled=true;try{await avaDraw(cv,{h:st.h,th:st.th,nick:st.nick.trim()});st.ready=true;$("ag-ph").hidden=true;
    const pv=$("ag-prev");pv.classList.remove("pop");void pv.offsetWidth;pv.classList.add("pop");send.hidden=false;try{tg.HapticFeedback.notificationOccurred("success")}catch(e){}}
    finally{st.busy=false;go.disabled=false}}
  go.onclick=()=>{if(!st.nick.trim()){toast("Впиши свой ник");$("ag-nick").focus();return}render()};
  send.onclick=async()=>{if(!st.ready)return;send.disabled=true;send.textContent="⏳ Отправляю…";
    try{const img=cv.toDataURL("image/jpeg",.92),r=await act("pc_avatar",{img,nick:st.nick.trim()},40000);
      if(r&&r.sent){send.textContent="✅ Отправлено — смотри чат с ботом";$("ag-hint").innerHTML="Открой чат <b>@VoinyEpohBot</b>, сохрани картинку и поставь на аватарку. Потом добавь @VoinyEpohBot в имя или «О себе» и нажми «Проверить профиль».";
        setTimeout(()=>{send.disabled=false;send.textContent="📩 Отправить ещё раз"},9000)}else{send.disabled=false;send.textContent="📩 Получить аватарку в чат бота"}}
    catch(e){send.disabled=false;send.textContent="📩 Получить аватарку в чат бота"}};
  $("ag-back").onclick=()=>{if(typeof profileContestOpen==="function")profileContestOpen();else closeModal()};
  if(st.ready&&st.nick.trim())render();
};
window.avaDraw=avaDraw;
})();
