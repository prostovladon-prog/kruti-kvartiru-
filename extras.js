/* 16.12.2026: Бестиарий драконов, Тайные достижения, Путь воина (30 глав). */
(function(){
const nf=n=>typeof fmtN==="function"?fmtN(n):String(n);
const FN=["обычная","блестящая","голограмма","золотая"];
function sheet(h,onclick){const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="xr-root">'+h+'</div><button type="button" class="ghost" id="xr-x">Закрыть</button>';$("xr-x").onclick=()=>closeModal();sh.querySelector(".xr-root").onclick=onclick}
/* 📖 Бестиарий */
function bestHTML(){const L=HEROES.map((H,i)=>i).filter(i=>HEROES[i][4]&&HEROES[i][4].dgc),got=S.dgBest||[];
  return '<div class="box"><h3>📖 Бестиарий драконов</h3><p class="cln">Собери карту дракона во всех 4 отделках — получишь 200 чешуи и 10 прокруток. На твоего дракона коллекция не влияет.</p>'+L.map(h=>{const fs=new Set(S.cards.filter(c=>c.h===h).map(c=>c.f)),n=[0,1,2,3].filter(f=>fs.has(f)).length,done=got.includes(h);
    return '<div class="cit-r"><span class="cit-ic">🐲</span><div><b>'+HEROES[h][0]+' · '+n+'/4</b><small>'+[0,1,2,3].map(f=>(fs.has(f)?"✅ ":"▫️ ")+FN[f]).join(" · ")+'</small></div>'+(done?'<small>получено</small>':'<button type="button" class="mini2" data-best="'+h+'"'+(n<4?' disabled':'')+'>🎁</button>')+'</div>'}).join("")+'</div>'}
function bestOpen(){sheet(bestHTML(),async e=>{const b=e.target.closest("[data-best]");if(!b||b.disabled)return;b.disabled=true;const r=await act("dg_best",{h:+b.dataset.best});if(r){sfx.fanfare&&sfx.fanfare();toast("📖 +10 🎴"+(r.sh?" и +"+r.sh+" чешуи":""))}bestOpen()})}
/* 🕵 Тайные достижения */
function hachHTML(){const got=S.hach||[];return '<div class="box"><h3>🕵 Тайные достижения</h3><p class="cln">Условия скрыты — только подсказки. Найди их сам.</p>'+HACH.map(A=>{const g=got.includes(A.k),ok=!g&&A.ok(S,S.cards);
  return '<div class="cit-r"><span class="cit-ic">'+(g?"🏅":ok?"✨":"❔")+'</span><div><b>'+(g||ok?A.n:"???")+'</b><small>'+(g||ok?A.d:"💭 "+A.h)+' · +'+A.sp+' 🎴'+(A.cash?" · +"+nf(A.cash)+" 🪙":"")+'</small></div>'+(ok?'<button type="button" class="craftbtn" data-ha="'+A.k+'">Забрать</button>':'')+'</div>'}).join("")+'</div>'}
function hachOpen(){sheet(hachHTML(),async e=>{const b=e.target.closest("[data-ha]");if(!b)return;b.disabled=true;const r=await act("hach_claim",{k:b.dataset.ha});if(r){sfx.fanfare&&sfx.fanfare();toast("🏅 Тайное достижение! +"+r.sp+" 🎴")}hachOpen()})}
/* 🗡 Путь воина */
function pwHTML(){const P=S.pw||{s:NOW(),n:0},day=Math.floor((NOW()-P.s)/864e5)+1,i=P.n;
  return '<div class="box"><h3>🗡 Путь воина — '+Math.min(i,PW.length)+' / '+PW.length+'</h3><p class="cln">30 глав, по одной в день. Каждая знакомит с частью игры и заканчивается сундуком. Финал — гарантия эпика.</p>'+
   PW.map((C,k)=>k<i?'<div class="pw-r done">✅ '+(k+1)+'. '+C.t+'</div>':k===i?'<div class="pw-r cur"><b>'+(k+1)+'. '+C.t+'</b><small>Награда: +'+C.sp+' 🎴'+(C.cash?" · +"+nf(C.cash)+" 🪙":"")+(C.guar?" · 💎 гарантия эпика":"")+'</small>'+(k+1>day?'<small>Откроется завтра</small>':'<button type="button" class="craftbtn" data-pw="1"'+(C.ok&&!C.ok(S,S.cards)?' disabled':'')+'>'+(C.ok&&!C.ok(S,S.cards)?"Сначала выполни":"🎁 Забрать сундук главы")+'</button>')+'</div>':k<i+4?'<div class="pw-r">🔒 '+(k+1)+'. '+C.t+'</div>':'').join("")+'</div>'}
function pwOpen(){sheet(pwHTML(),async e=>{const b=e.target.closest("[data-pw]");if(!b||b.disabled)return;b.disabled=true;const r=await act("pw_claim");if(r){sfx.fanfare&&sfx.fanfare();toast("🗡 Глава "+(r.i+1)+" пройдена! +"+r.sp+" 🎴")}pwOpen()})}
window.bestOpen=bestOpen;window.hachOpen=hachOpen;window.pwOpen=pwOpen;
try{if(typeof MENU_GROUPS!=="undefined"){MENU_GROUPS[0][1].unshift({k:"pw",ic:"🗡",n:"Путь воина",c:["#c8ffd8","#1a7a4a"]});MENU_GROUPS[1][1].push({k:"best",ic:"📖",n:"Бестиарий драконов",c:["#ffb07a","#7a1a0a"]},{k:"hach",ic:"🕵",n:"Тайные достижения",c:["#d0c8ff","#2a1a6a"]})}}catch(e){}
if(typeof menuGo==="function"){const _mg=menuGo;menuGo=function(k){const f={pw:pwOpen,best:bestOpen,hach:hachOpen}[k];if(f){try{menuClose()}catch(e){}return f()}return _mg.apply(this,arguments)}}
})();
