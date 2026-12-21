/* ❄️🏰 «Осада Ледяной Цитадели» (21.12 19:00 → 31.12 22:00 по Минску).
   Вкладка «Бой → 🏰 Осада», слайд в карусели событий, startapp=siege. Сервер: sg_get / sg_scout / sg_vote / sg_hit. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const F=n=>String(Math.round(n||0)).replace(/\B(?=(\d{3})+(?!\d))/g," ");
const M=(d,h=0)=>Date.UTC(2026,11,d,h)-3*36e5;
const T0=M(21,19),T1=M(31,22);
const left=ms=>{ms=Math.max(0,ms);const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3);return d?d+" д "+h+" ч":h?h+" ч "+m+" мин":m?m+" мин "+s+" с":s+" с"};
const hm=t=>new Date(t+3*36e5).toISOString().slice(11,16),dm=t=>{const d=new Date(t+3*36e5);return d.getUTCDate()+"."+String(d.getUTCMonth()+1).padStart(2,"0")};
let R=null,busy=false,lastLoad=0,timer=null,showRules=false;

const css=`
#siege{padding:0 12px 20px;color:#eaf6ff}
.sg-hd{display:flex;align-items:center;gap:10px;margin:6px 0 10px}
.sg-hd h2{margin:0;font-size:21px;font-family:var(--display,inherit);letter-spacing:.02em;color:#fff;text-shadow:0 2px 0 #0b1a4a}
.sg-hd small{display:block;font-size:12px;font-weight:800;color:#bfe6ff}
.sg-hd .sg-q{margin-left:auto;flex:none;border:2px solid #9fd8ff;background:#0f2a6a;color:#fff;border-radius:12px;padding:7px 10px;font:inherit;font-weight:900;font-size:12px}
.sg-card{background:linear-gradient(180deg,rgba(18,40,110,.96),rgba(10,20,64,.96));border:2px solid #9fd8ff;border-radius:18px;padding:12px;margin:0 0 12px;box-shadow:0 6px 18px rgba(0,0,0,.3)}
.sg-card.gold{border-color:#ffd23f}
.sg-card h3{margin:0 0 8px;font-size:16px;color:#fff;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}
.sg-card h3 em{margin-left:auto;font-style:normal;font-size:12px;color:#ffe9a8;font-weight:800}
.sg-card p{margin:6px 0;font-size:13px;line-height:1.4;color:#d7ecff}
.sg-svg{display:block;width:100%;height:auto;border-radius:16px;border:2px solid #9fd8ff;background:#0a1640;margin-bottom:12px}
.sg-bar{height:14px;border-radius:8px;background:rgba(255,255,255,.12);overflow:hidden;margin:6px 0 4px;position:relative}
.sg-bar i{display:block;height:100%;background:linear-gradient(90deg,#7fd6ff,#ffffff);border-radius:8px;transition:width .6s}
.sg-bar.gold i{background:linear-gradient(90deg,#ffb92e,#ffe680)}
.sg-bar.red i{background:linear-gradient(90deg,#ff4d6d,#ffb38a)}
.sg-row{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:800;color:#cfe8ff}
.sg-btn{display:block;width:100%;border:2.5px solid #ffd23f;border-radius:16px;padding:13px;font:inherit;font-weight:900;font-size:16px;color:#2a1200;background:linear-gradient(180deg,#ffe066,#ffb21e);box-shadow:0 4px 0 #8a4a00;margin-top:8px}
.sg-btn:disabled{filter:grayscale(.7);opacity:.6}
.sg-btn.ice{color:#fff;background:linear-gradient(180deg,#4aa8ff,#1a4ad0);border-color:#bfe6ff;box-shadow:0 4px 0 #0a1a5a}
.sg-btn:active{transform:translateY(3px);box-shadow:0 1px 0 #8a4a00}
.sg-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin:8px 0}
.sg-cell{aspect-ratio:1;border-radius:12px;border:2px solid #6fb8ff;background:linear-gradient(180deg,#d9f1ff,#8cc8ff);font:inherit;font-size:22px;display:grid;place-items:center;color:#0a1a4a;box-shadow:inset 0 -4px 0 rgba(0,40,120,.25)}
.sg-cell b{font-size:10px;display:block;font-weight:900;line-height:1}
.sg-cell.r0{background:linear-gradient(180deg,#5a6a9a,#2a3460);color:#cfe0ff;border-color:#3a4a80}
.sg-cell.r1{background:linear-gradient(180deg,#ffb36b,#ff6a2a);color:#fff;border-color:#ffd23f}
.sg-cell.r2{background:linear-gradient(180deg,#ffe066,#ff9a1a);border-color:#fff;color:#2a1200;animation:sgPulse 1s ease-in-out infinite alternate}
.sg-cell.me{outline:2px solid #fff;outline-offset:1px}
@keyframes sgPulse{to{box-shadow:0 0 18px #ffd23f}}
.sg-tac{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:6px}
.sg-tac button{border:2px solid #6fb8ff;border-radius:14px;background:rgba(255,255,255,.06);color:#fff;font:inherit;padding:8px 4px;display:grid;justify-items:center;gap:2px;text-align:center}
.sg-tac button i{font-style:normal;font-size:24px}
.sg-tac button b{font-size:13px}
.sg-tac button small{font-size:10px;line-height:1.2;color:#cfe8ff}
.sg-tac button u{text-decoration:none;font-size:11px;font-weight:900;color:#ffe9a8}
.sg-tac button.on{border-color:#ffd23f;background:linear-gradient(180deg,rgba(255,210,63,.3),rgba(255,140,0,.15))}
.sg-tac button.win{box-shadow:0 0 0 2px #ffd23f,0 0 14px rgba(255,210,63,.5)}
.sg-parts{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
.sg-part{border-radius:14px;padding:8px 6px;text-align:center;background:rgba(255,255,255,.06);border:1.5px solid rgba(159,216,255,.35);font-size:11px;color:#cfe8ff}
.sg-part i{display:block;font-style:normal;font-size:22px}
.sg-part b{display:block;font-size:12.5px;color:#fff}
.sg-part.now{border-color:#ffd23f;background:rgba(255,210,63,.12)}
.sg-part.done{border-color:#5dff8f;background:rgba(40,200,110,.15)}
.sg-list{list-style:none;margin:0;padding:0}
.sg-list li{display:flex;gap:8px;align-items:center;padding:6px 2px;border-top:1px solid rgba(255,255,255,.08);font-size:13px}
.sg-list li:first-child{border-top:0}
.sg-list li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sg-list li b{color:#ffe9a8}
.sg-list li.me{background:rgba(255,210,63,.12);border-radius:8px}
.sg-prep{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px}
.sg-prep li{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.06);border:1.5px solid rgba(159,216,255,.3)}
.sg-prep li small{font-size:11px;color:#cfe8ff;line-height:1.25}
.sg-prep li.lock{opacity:.6}
.sg-prep li.ok{border-color:#5dff8f;background:rgba(40,200,110,.15)}
.sg-prep li>i{font-style:normal;font-size:20px;width:24px;text-align:center}
.sg-prep li>span{flex:1;min-width:0;display:grid;gap:4px}
.sg-prep li b{font-size:13px;color:#fff}
.sg-prep li u{display:block;height:6px;border-radius:4px;background:rgba(255,255,255,.14);overflow:hidden}
.sg-prep li s{display:block;height:100%;background:linear-gradient(90deg,#7fd6ff,#fff);border-radius:4px}
.sg-prep li.ok s{background:linear-gradient(90deg,#3ddc84,#b8ffd0)}
.sg-prep li>em{font-style:normal;font-size:12px;font-weight:900;color:#ffe9a8;white-space:nowrap}
.sg-trk{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-top:6px}
.sg-trk div{border-radius:10px;padding:6px 3px;text-align:center;font-size:10px;line-height:1.2;background:rgba(255,255,255,.06);border:1.5px solid rgba(159,216,255,.3)}
.sg-trk div b{display:block;font-size:12px;color:#fff}
.sg-trk div.got{border-color:#5dff8f;background:rgba(40,200,110,.18)}
.sg-ban{display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:14px;background:linear-gradient(90deg,#1e9a52,#3ddc84);color:#fff;font-weight:900;font-size:13px;margin-bottom:12px;border:2px solid #b8ffd0}
.sg-ban.warn{background:linear-gradient(90deg,#c41d2e,#ff6a3a);border-color:#ffd0c0}
.sg-ban button{margin-left:auto;flex:none;border:2px solid #fff;border-radius:10px;background:rgba(0,0,0,.2);color:#fff;font:inherit;font-weight:900;padding:6px 10px}
.sg-rules h4{margin:14px 0 6px;font-size:15px;color:#ffe9a8}
.sg-rules p,.sg-rules li{font-size:13.5px;line-height:1.5;color:#e2f1ff}
.sg-rules ul{margin:4px 0;padding-left:18px}
.sg-t{width:100%;border-collapse:separate;border-spacing:0;margin:6px 0;font-size:13px;border:1.5px solid rgba(159,216,255,.35);border-radius:12px;overflow:hidden}
.sg-t th{background:rgba(127,214,255,.18);color:#fff;text-align:left;padding:7px 9px;font-size:12px}
.sg-t td{padding:7px 9px;border-top:1px solid rgba(255,255,255,.08);color:#e2f1ff;vertical-align:top}
.sg-t tr:nth-child(odd) td{background:rgba(255,255,255,.03)}
.sg-rulesbtn{display:block;width:100%;margin:0 0 12px;border:2px solid #ffd23f;border-radius:14px;background:linear-gradient(180deg,#1e3a9a,#12226a);color:#fff;font:inherit;font-weight:900;font-size:15px;padding:12px}
.sg-rules ol{margin:6px 0 0;padding-left:18px;font-size:12.5px;line-height:1.45;color:#d7ecff}
.sg-rules li{margin-bottom:5px}
.sg-big{font-size:28px;font-weight:900;color:#fff;font-family:var(--display,inherit)}
#sg-slide{background:linear-gradient(90deg,#123a9a,#4aa8ff)!important;color:#fff}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

/* ---------- рисованная цитадель ---------- */
function citadel(o){
  const pr=o.prog||[],cur=o.cur,ph=o.phase;
  const S=i=>{const p=pr[i]||{},pct=p.hp?Math.min(1,p.dmg/p.hp):0;return {broke:!!p.broke,pct,now:i===cur&&ph==="siege"&&!p.broke}};
  const L=i=>S(i).broke?"url(#cBrL)":"url(#cIceL)",Rr=i=>S(i).broke?"url(#cBrR)":"url(#cIceR)",ROOF=i=>S(i).broke?"#4a5680":"url(#cRoof)";
  const glow=i=>S(i).now?' filter="url(#cGlow)"':"";
  const crack=(i,list)=>{const s=S(i);if(s.broke)return "";const n=Math.min(list.length,Math.floor(s.pct*list.length+.001));return list.slice(0,n).map(d=>`<path d="${d}" stroke="#123070" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".8"/>`).join("")};
  const rubble=(i,x,y,w)=>S(i).broke?`<g>${[0,1,2,3,4].map(k=>`<path d="M${x+k*w/5} ${y} l${w/10} -${6+k%3*3} l${w/10} ${6+k%3*3}Z" fill="${k%2?"#7f93c4":"#a9bce6"}"/>`).join("")}<circle cx="${x+w/2}" cy="${y-14}" r="6" fill="#c9d6f0" opacity=".5"><animate attributeName="cy" values="${y-10};${y-30}" dur="3s" repeatCount="indefinite"/><animate attributeName="opacity" values=".6;0" dur="3s" repeatCount="indefinite"/></circle></g>`:"";
  const flag=(i,x,y)=>S(i).broke?`<g transform="translate(${x},${y})"><rect x="-1" y="-26" width="2.4" height="28" fill="#ffd23f"/><path d="M1.4 -26 Q10 -28 19 -23 Q10 -19 1.4 -16Z" fill="#ff3b5c"><animate attributeName="d" values="M1.4 -26 Q10 -28 19 -23 Q10 -19 1.4 -16Z;M1.4 -26 Q10 -23 19 -24 Q10 -16 1.4 -16Z;M1.4 -26 Q10 -28 19 -23 Q10 -19 1.4 -16Z" dur="1.6s" repeatCount="indefinite"/></path></g>`:"";
  const target=i=>"";
  const win=(x,y,w,h,i)=>S(i).broke?`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w/2}" fill="#1a2040"/>`:`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w/2}" fill="url(#cWin)"><animate attributeName="opacity" values="1;.75;1" dur="${2.5+((x*7)%10)/5}s" repeatCount="indefinite"/></rect>`;
  const block=(i,x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w*0.55}" height="${h}" fill="${L(i)}"/><rect x="${x+w*0.55}" y="${y}" width="${w*0.45}" height="${h}" fill="${Rr(i)}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#e9f8ff" stroke-width="1.2" opacity=".9"/>`;
  const merlons=(i,x,y,n,step,w)=>[...Array(n)].map((_,k)=>`<rect x="${x+k*step}" y="${y}" width="${w}" height="8" rx="1.5" fill="${k%2?Rr(i):L(i)}" stroke="#e9f8ff" stroke-width=".8"/>`).join("")+(S(i).broke?"":`<path d="M${x-2} ${y+1} q${n*step/2} -5 ${n*step} 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>`);
  const icicles=(i,x,y,n,step)=>S(i).broke?"":[...Array(n)].map((_,k)=>`<path d="M${x+k*step} ${y} l2 ${5+(k*5)%7} l2 -${5+(k*5)%7}Z" fill="#e6f7ff" opacity=".9"/>`).join("");
  const king=ph==="king"||ph==="end";const kd=king&&o.king&&o.king.broke;
  const flakes=[...Array(22)].map((_,k)=>{const x=(k*53)%360,d=6+(k*7)%9,r=k%3?1.1:1.8,del=-(k*1.3)%9;return `<circle cx="${x}" cy="-5" r="${r}" fill="#fff" opacity=".85"><animateTransform attributeName="transform" type="translate" values="0 0;${k%2?8:-8} 250" dur="${d}s" begin="${del}s" repeatCount="indefinite"/></circle>`}).join("");
  return `<svg class="sg-svg" viewBox="0 0 360 240" role="img" aria-label="Ледяная цитадель">
  <defs>
   <linearGradient id="cSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050a26"/><stop offset=".55" stop-color="#132c78"/><stop offset="1" stop-color="#2f5fc4"/></linearGradient>
   <linearGradient id="cAur" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3dffb0" stop-opacity="0"/><stop offset=".3" stop-color="#3dffb0" stop-opacity=".55"/><stop offset=".65" stop-color="#7a6bff" stop-opacity=".45"/><stop offset="1" stop-color="#7a6bff" stop-opacity="0"/></linearGradient>
   <linearGradient id="cIceL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#cdeeff"/><stop offset="1" stop-color="#86c6f5"/></linearGradient>
   <linearGradient id="cIceR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe4ff"/><stop offset=".5" stop-color="#86bff0"/><stop offset="1" stop-color="#4f8fd8"/></linearGradient>
   <linearGradient id="cBrL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fa2cc"/><stop offset="1" stop-color="#4c5d8e"/></linearGradient>
   <linearGradient id="cBrR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f82b0"/><stop offset="1" stop-color="#36456f"/></linearGradient>
   <linearGradient id="cRoof" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9f8ff"/><stop offset=".5" stop-color="#9fd4ff"/><stop offset=".51" stop-color="#5aa0ea"/><stop offset="1" stop-color="#3a7cd0"/></linearGradient>
   <radialGradient id="cWin"><stop offset="0" stop-color="#e6fbff"/><stop offset=".6" stop-color="#5fd8ff"/><stop offset="1" stop-color="#1a7ad0"/></radialGradient>
   <linearGradient id="cIceW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd8ff"/><stop offset="1" stop-color="#2a5ab0"/></linearGradient>
   <linearGradient id="cWood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3a1e"/><stop offset=".5" stop-color="#8a5a30"/><stop offset="1" stop-color="#4a2e14"/></linearGradient>
   <linearGradient id="cGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#ffb21e"/></linearGradient>
   <radialGradient id="cMoon"><stop offset="0" stop-color="#fffbe6"/><stop offset=".6" stop-color="#fff2c0"/><stop offset="1" stop-color="#fff2c0" stop-opacity="0"/></radialGradient>
   <filter id="cGlow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="3"/><feFlood flood-color="#ffd23f"/><feComposite operator="in" in2="SourceAlpha"/><feGaussianBlur stdDeviation="2.5" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
   <filter id="cBlur"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <rect width="360" height="240" fill="url(#cSky)"/>
  <g filter="url(#cBlur)" opacity=".9"><path d="M-20 60 Q90 10 190 50 T380 30 L380 62 Q280 80 190 76 T-20 92Z" fill="url(#cAur)"><animate attributeName="opacity" values=".55;1;.55" dur="7s" repeatCount="indefinite"/></path></g>
  ${[[24,18],[70,34],[120,12],[160,30],[236,16],[268,44],[340,22],[200,8],[48,64],[330,70],[100,52]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3?.9:1.5}" fill="#fff"><animate attributeName="opacity" values=".2;1;.2" dur="${2+i%4}s" repeatCount="indefinite"/></circle>`).join("")}
  <circle cx="306" cy="40" r="30" fill="url(#cMoon)" opacity=".6"/><circle cx="306" cy="40" r="13" fill="#fffbe6"/><circle cx="311" cy="36" r="11.5" fill="#15307c" opacity=".55"/>
  <path d="M0 150 L40 112 L70 132 L112 96 L150 128 L186 104 L226 130 L262 98 L300 124 L336 104 L360 118 L360 170 L0 170Z" fill="#203f96" opacity=".75"/>
  <path d="M40 112 l8 8 l6 -3 l-4 -5Z M112 96 l9 9 l7 -4 l-6 -5Z M262 98 l9 9 l6 -4 l-5 -5Z" fill="#e6f4ff" opacity=".8"/>
  <path d="M0 160 L60 136 L110 150 L170 130 L230 152 L290 134 L360 148 L360 176 L0 176Z" fill="#2c55b8" opacity=".8"/>
  <!-- 5 тронный зал -->
  <g${glow(5)}>${block(5,146,60,68,56)}
   <path d="M140 63 Q180 16 220 63Z" fill="${ROOF(5)}" stroke="#e9f8ff" stroke-width="1.2"/>
   ${S(5).broke?"":`<path d="M180 30 L176.5 19 L180 9 L183.5 19Z" fill="#e6fbff" stroke="#9fd8ff"/><path d="M170 30 l5 -7 l5 5 l5 -5 l5 7Z" fill="url(#cGold)"/>`}
   ${win(170,78,20,30,5)}${win(153,80,8,14,5)}${win(199,80,8,14,5)}${icicles(5,148,116,10,7)}
   ${crack(5,["M152 66 l7 12 l-4 9","M206 70 l-6 11 l5 8","M162 104 l11 5","M196 100 l-9 8"])}${rubble(5,150,116,60)}</g>
  <!-- 4 двор -->
  <g${glow(4)}>${block(4,104,100,152,34)}${merlons(4,106,92,10,15.4,9)}
   ${win(122,108,7,12,4)}${win(144,108,7,12,4)}${win(209,108,7,12,4)}${win(231,108,7,12,4)}${icicles(4,108,134,22,7)}
   ${crack(4,["M116 104 l6 12 l-3 10","M244 106 l-7 10","M150 128 l12 -4","M216 124 l-9 6"])}${rubble(4,104,134,152)}</g>
  <!-- 3 башни -->
  <g${glow(3)}>${[52,276].map(x=>`${block(3,x,70,32,98)}<path d="M${x-6} 73 L${x+16} 26 L${x+38} 73Z" fill="${ROOF(3)}" stroke="#e9f8ff" stroke-width="1.2"/>${S(3).broke?"":`<path d="M${x+16} 26 v-12" stroke="#e9f8ff" stroke-width="1.6"/><path d="M${x+16.8} 14 q7 2 12 0 q-5 4 -12 5Z" fill="#3aa0ff"><animate attributeName="d" values="M${x+16.8} 14 q7 2 12 0 q-5 4 -12 5Z;M${x+16.8} 14 q7 -2 12 1 q-5 3 -12 4Z;M${x+16.8} 14 q7 2 12 0 q-5 4 -12 5Z" dur="1.8s" repeatCount="indefinite"/></path>`}${win(x+11,88,10,18,3)}${win(x+11,120,10,14,3)}`).join("")}
   ${crack(3,["M60 92 l8 14 l-5 12","M296 98 l-6 12 l4 10","M64 140 l10 8","M286 144 l-8 6"])}${rubble(3,50,168,36)}${rubble(3,274,168,36)}</g>
  <!-- 1 стена -->
  <g${glow(1)}>${block(1,40,134,280,44)}${merlons(1,42,126,14,20,12)}
   ${S(1).broke?"":[60,90,120,236,266,296].map(x=>`<path d="M${x} 150 l3 -6 l3 6Z" fill="#e6f7ff" opacity=".7"/>`).join("")}${icicles(1,44,178,40,7)}
   ${crack(1,["M70 140 l10 16 l-6 14","M290 140 l-9 14 l6 12","M110 166 l14 -6","M250 164 l-12 -6"])}${rubble(1,40,178,120)}${rubble(1,200,178,120)}</g>
  <!-- 2 ворота -->
  <g${glow(2)}><path d="M154 178 L154 152 Q180 124 206 152 L206 178Z" fill="${S(2).broke?"#141a36":"url(#cWood)"}" stroke="#e6f7ff" stroke-width="3"/>
   ${S(2).broke?rubble(2,150,178,60):`<path d="M154 160 H206 M154 170 H206" stroke="#2a3a5a" stroke-width="2.2"/><path d="M180 136 V178" stroke="#2a1608" stroke-width="1.6"/><circle cx="174" cy="163" r="2.2" fill="url(#cGold)"/><circle cx="186" cy="163" r="2.2" fill="url(#cGold)"/>
   <circle cx="146" cy="150" r="3.5" fill="#7fe6ff"><animate attributeName="r" values="3;4.5;3" dur="1.4s" repeatCount="indefinite"/></circle><circle cx="214" cy="150" r="3.5" fill="#7fe6ff"><animate attributeName="r" values="4.5;3;4.5" dur="1.4s" repeatCount="indefinite"/></circle>`}
   ${crack(2,["M160 156 l8 10","M200 156 l-8 10","M166 172 l16 -4","M176 146 l4 10"])}</g>
  <!-- 0 ров -->
  <g${glow(0)}><path d="M0 182 Q90 174 180 182 T360 182 L360 240 L0 240Z" fill="${S(0).broke?"#d9efff":"url(#cIceW)"}"/>
   ${S(0).broke?`<path d="M146 180 h68 v8 h-68Z" fill="url(#cWood)" stroke="#ffd23f" stroke-width="1"/><path d="M150 180 v8 M160 180 v8 M170 180 v8 M180 180 v8 M190 180 v8 M200 180 v8 M210 180 v8" stroke="#3a240e" stroke-width="1"/>`:`<path d="M14 200 q14 -5 28 0 t28 0 M110 214 q14 -5 28 0 t28 0 M232 202 q14 -5 28 0 t28 0 M300 222 q10 -4 20 0" stroke="#e6f7ff" stroke-width="1.6" fill="none" opacity=".7"><animate attributeName="opacity" values=".4;.9;.4" dur="3s" repeatCount="indefinite"/></path><path d="M30 228 l30 -6 M250 232 l40 -8" stroke="#fff" stroke-width="1" opacity=".5"/>`}
   ${crack(0,["M40 196 l20 6","M300 206 l-20 4","M150 220 l24 -4","M220 194 l18 8"])}</g>
  ${flag(0,216,182)}${flag(1,50,126)}${flag(2,207,152)}${flag(3,84,26)}${flag(4,250,92)}${flag(5,214,60)}
  ${king?`<g transform="translate(180,${kd?44:36})" opacity="${kd?.45:1}"><circle r="18" fill="#e6f7ff" stroke="#9fd8ff" stroke-width="2"/><path d="M-13 -13 L-7 -25 L0 -15 L7 -25 L13 -13Z" fill="url(#cGold)"/><circle cx="-6" cy="-2" r="2.6" fill="#0a1a4a"/><circle cx="6" cy="-2" r="2.6" fill="#0a1a4a"/><path d="M-7 ${kd?9:7} Q0 ${kd?3:4} 7 ${kd?9:7}" stroke="#0a1a4a" stroke-width="2" fill="none"/>${kd?"":`<circle r="22" fill="none" stroke="#7fe6ff" stroke-width="1.5" opacity=".6"><animate attributeName="r" values="20;28;20" dur="2s" repeatCount="indefinite"/><animate attributeName="opacity" values=".6;0;.6" dur="2s" repeatCount="indefinite"/></circle>`}</g>`:""}
  ${flakes}
  </svg>`}

/* ---------- блоки ---------- */
function rules(o){const P=o.parts,tb=(h,rows)=>`<table class="sg-t"><tr>${h.map(x=>`<th>${x}</th>`).join("")}</tr>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join("")}</tr>`).join("")}</table>`;
 return `<div class="sg-card sg-rules" id="sg-rules"><h3>📜 Полные правила осады</h3>
 <h4>🏰 Что это</h4><p>Клановое событие с 21 по 31 декабря. Весь клан вместе штурмует Ледяную Цитадель по частям. Урон наносится <b>обычной игрой</b> — ничего особого делать не нужно, просто играй. Карты не выдаются и механика карт не меняется — награды: монеты, звёзды, сундуки и титул.</p>
 <h4>📅 Расписание (время Минска)</h4>${tb(["Когда","Что происходит"],[["21.12, 19:00–24:00","🔭 Разведка и 🛠 подготовка к штурму"],...P.map(p=>[dm(p.from)+(p.to-p.from>864e5?"–"+dm(p.to-1):""),p.ic+" Штурм: <b>"+E(p.n)+"</b>"]),["31.12, 20:00–22:00","👑 Ледяной король"]])}
 <h4>🔭 Разведка (только 21.12 вечером)</h4><p>У каждого игрока <b>3 попытки</b>. Нажми на кирпич у стены: «❄️ холодно» — далеко, «🔥 тепло» — слабое место совсем рядом, «💥 здесь!» — нашли. Все разведки клана видны всем его участникам — договаривайтесь в чате клана. Нашли слабое место — <b>+10% ко всему урону клана</b> на всю осаду. За 3 разведки — <b>${F(50000)} 🪙</b> каждому.</p>
 <h4>🛠 Подготовка к штурму (только 21.12, 19:00–24:00)</h4><p>5 <b>общих целей на весь клан</b>: прокрутки, время в игре, обычные бои, тапы в лагере, поединки рыцаря. Счёт идёт с 19:00 — всё, что сделано днём, не считается, у всех кланов равный старт.</p>
 <ul><li>Цель = норма × число активных игроков клана (заходили за 3 дня; от 3 до 30). Маленькому клану — маленькая цель.</li><li>Вклад одного игрока засчитывается максимум как <b>2 нормы</b> — один не закроет за всех.</li><li>Закрыли цель — каждому, кто внёс хотя бы ¼ нормы: <b>${F(30000)} 🪙</b>, а клану <b>8% урона по рву</b> (все 5 — 40% форы).</li><li>Закрыли все 5 — ещё <b>15 ⭐</b> каждому, кто помог хотя бы в 3 целях.</li><li>Ты засчитываешься в клан, за который начал вносить вклад.</li></ul>
 <h4>⚔️ Как наносится урон (с 22.12 00:00)</h4>${tb(["Действие","Урон"],[["🎴 Прокрутка","1 за карту"],["⚔️ Обычный бой","2–3 за бой (не чаще раза в 20 с)"],["🏆 Рейтинговый бой","5 за доигранный бой"],["🏕 Лагерь","1 за каждые 100 тапов"],["🛡 Поединок рыцаря","3 за бесплатный поединок"],["🏰 Башня","3 за этаж в бесплатных забегах"],["⏱ Время в игре","1 за 3 минуты активной игры"]])}
 <p>Чтобы всё было честно: после большого объёма за день урон за одно и то же действие идёт ½, затем ¼. Лимит — <b>${o.cfg.dayCap} урона в день</b> на игрока. Урон пересчитывается раз в 30 секунд.</p>
 <h4>🗳 Тактика</h4><p>Перед каждой частью клан голосует (до 2:00 ночи после её открытия). Выбранная тактика даёт <b>×2 урона</b>:</p>${tb(["Тактика","×2 за"],o.tac.map(t=>[t.ic+" "+E(t.n),E(t.d.replace(/^×2 урона за /,""))]))}
 <p>Побеждает тактика с большинством голосов; при равенстве — та, за которую проголосовали раньше. Менять голос можно до закрытия голосования.</p>
 <h4>🧱 Прочность частей</h4><p>Прочность части зависит от числа активных игроков клана: ${"130"} за каждого (от 3 до 30 человек) в день штурма. Части на 2 дня — вдвое прочнее. Поэтому клан из 5 человек может взять стену так же, как клан из 30.</p>
 <h4>🎁 Награды за части</h4>${tb(["Часть","Каждому, кто внёс от "+o.cfg.minPart+" урона"],P.map(p=>[p.ic+" "+E(p.n),E(p.prize)]))}
 <ul><li>Награда приходит <b>сразу</b>, как только клан взял часть, и тем, кто присоединится к ней позже в тот же день.</li><li>Не добили часть до конца срока — монеты дадут <b>по проценту</b> пробитого, а следующая часть всё равно откроется. Ничего не сгорает.</li><li><b>Вся цитадель взята</b> (все 6 частей) — каждому участнику клана, внёсшему от 50 урона: <b>${E(o.full)}</b>.</li></ul>
 <h4>🎯 Личный путь</h4>${tb(["Твой урон","Награда"],o.track.map(t=>[F(t.n),E(t.prize)]))}
 <h4>👑 Ледяной король — 31.12, 20:00–22:00</h4><p>У каждого игрока <b>10 ударов</b>, не чаще раза в 20 секунд. Сила удара: 25 + бонус за твой урон в осаде (до +25). Клан бьёт короля вместе.</p>
 <ul><li>Каждому, кто ударил хотя бы раз: <b>${E(o.kingPrize.hit)}</b>.</li><li>Клан победил короля — каждому ударившему ещё <b>${E(o.kingPrize.kill)}</b>.</li><li>Топ-3 клана по всему урону осады: <b>${o.kingPrize.top.join(" / ")} ⭐</b> каждому участнику (от 50 урона).</li></ul>
 <h4>❓ Частые вопросы</h4><ul><li><b>Я без клана?</b> Копится личный путь, а разведка — только для тебя. Вступи в клан, чтобы получать награды за части.</li><li><b>Перешёл в другой клан?</b> Урон за день остаётся тому клану, за который ты начал бить в этот день.</li><li><b>Где награды?</b> Монеты и звёзды — сразу на балансе, сундуки — в «Призах». Обо всём придёт сообщение в боте.</li><li><b>Не успел сегодня?</b> Каждый день — новая часть, всё можно наверстать.</li></ul></div>`}
function subTxt(o){const now=o.now;let sub="";
 if(o.phase==="soon")sub="Разведка через "+left(o.scout-now);else if(o.phase==="scout")sub="Разведка · штурм через "+left(o.start-now);
 else if(o.phase==="siege"){const P=o.parts[o.cur];sub=P.ic+" «"+P.n+"» · до "+dm(P.to)+" "+hm(P.to)+" ("+left(P.to-now)+")"}
 else if(o.phase==="wait")sub="Ледяной король через "+left(o.king-now);else if(o.phase==="king")sub="Бой с королём · ещё "+left(o.kingEnd-now);else sub="Осада завершена";return sub}
function head(o){const sub=subTxt(o);
 return `<div class="sg-hd"><div><h2>🏰 Осада Ледяной Цитадели</h2><small id="sg-sub">${E(sub)}</small></div><button type="button" class="sg-q" data-sg="rules">📜 Правила</button></div>`}
function noClan(o){return o.clan?"":`<div class="sg-ban warn">⚔️ Осаду ведут кланы. Без клана копится только личный путь.<button type="button" data-sg="clan">В клан</button></div>`}
function scoutCard(o){const n=o.sc.n,max=o.cfg.scoutN,C=new Map(o.sc.cells.map(x=>[x.c,x])),lab=["❄️","🔥","💥"],tl=["холодно","тепло","здесь!"];
 return `<div class="sg-card gold"><h3>🔭 Разведка<em>${n}/${max} у тебя</em></h3>
 <p>Выбери место у стены. ${o.clan?"Твой клан видит все разведки.":"Без клана — разведка только для тебя."} ${o.bonus?"<b style='color:#5dff8f'>Слабое место найдено — клану +10% урона на всю осаду!</b>":""}</p>
 <div class="sg-grid">${[...Array(o.cfg.cells)].map((_,i)=>{const c=C.get(i);return c?`<div class="sg-cell r${c.r}${c.me?" me":""}" aria-label="${tl[c.r]}">${lab[c.r]}<b>${tl[c.r]}</b></div>`:`<button type="button" class="sg-cell" data-sg="sc" data-c="${i}" ${n>=max||o.phase!=="scout"?"disabled":""} aria-label="Разведать место ${i+1}">🧱</button>`}).join("")}</div>
 ${n>=max?`<p>✅ Все разведки сделаны${o.clan?"":""} — 50 000 🪙 у тебя. Штурм в полночь!</p>`:`<p>За 3 разведки — <b>50 000 🪙</b>.</p>`}</div>`}
function prepCard(o){const P=o.prep;if(!P||!P.tasks)return "";const n=P.tasks.filter(t=>t.done).length;
 if(!o.clan)return `<div class="sg-card gold"><h3>🛠 Подготовка к штурму</h3><p>5 общих заданий для всего клана до полуночи. Вступи в клан, чтобы помогать и получать награды.</p></div>`;
 return `<div class="sg-card gold"><h3>🛠 Подготовка к штурму<em>${n}/${P.tasks.length} · до 00:00</em></h3>
 <p>Цели <b>общие на весь клан</b>, до полуночи. Цель рассчитана на ${P.act} активных игроков, а вклад одного игрока засчитывается максимум как ${P.capN} доли — тянуть должны все вместе.</p>
 <p>Закрыли задание — каждому, кто внёс хотя бы ¼ доли: <b>+${F(P.cash)} 🪙</b>, а клану <b>${Math.round(P.moat*100)}% урона по рву</b>. Все 5 — ещё <b>${E(P.all)}</b> тем, кто помог в ${P.allMin} заданиях.</p>
 <ul class="sg-prep">${P.tasks.map(t=>{const pct=t.need?Math.min(100,t.have/t.need*100):0;
  if(!t.open)return `<li class="lock"><i>🔒</i><span><b>${E(t.n)}</b><small>откроется в ${hm(t.at)}</small></span><em>${hm(t.at)}</em></li>`;
  return `<li class="${t.done?"ok":""}"><i>${t.done?"✅":t.ic}</i><span><b>${E(t.n)}</b><u><s style="width:${t.done?100:pct}%"></s></u><small>клан: ${F(t.have)} / ${F(t.need)} ${E(t.u)} · ты: ${F(t.mine)}${t.mine>=t.cap?" (максимум)":""}${t.mine<t.min?" · нужно от "+F(t.min)+" для награды":" ✓"}</small></span><em>${t.done?"готово":Math.floor(pct)+"%"}</em></li>`}).join("")}</ul>
 ${P.clanDmg?`<p>🎯 Клан уже заготовил <b>${F(P.clanDmg)}</b> урона — в полночь он ударит по рву.</p>`:""}<p style="opacity:.75">Счёт с 19:00, обновляется раз в 30 секунд. Награды приходят сами.</p></div>`}
function tacCard(o){if(!o.clan||o.votePart==null||o.votePart<0)return "";const P=o.parts[o.votePart],V=o.votes||{},win=o.tacNow||o.tacLead;
 return `<div class="sg-card"><h3>🗳 Тактика на «${E(P.n)}»<em>${o.voteOpen?"голосование до "+dm(P.from)+" "+hm(P.from+2*36e5):"выбрано"}</em></h3>
 <div class="sg-tac">${o.tac.map(t=>`<button type="button" data-sg="vote" data-t="${t.k}" class="${o.myVote===t.k?"on":""} ${win===t.k?"win":""}" ${o.voteOpen?"":"disabled"}><i>${t.ic}</i><b>${t.n}</b><small>${E(t.d)}</small><u>голосов: ${V[t.k]||0}</u></button>`).join("")}</div>
 ${o.tacNow?`<p>Действует: <b>${E(o.tac.find(t=>t.k===o.tacNow).n)}</b> — ${E(o.tac.find(t=>t.k===o.tacNow).d)}.</p>`:""}</div>`}
function siegeCard(o){if(!o.clan||o.cur<0)return "";const P=o.parts[o.cur],g=o.prog[o.cur],pct=g.hp?Math.min(100,g.dmg/g.hp*100):0;
 return `<div class="sg-card gold"><h3>${P.ic} ${E(P.n)}<em>${g.broke?"✅ ВЗЯТО":Math.floor(pct)+"%"}</em></h3>
 <div class="sg-bar ${g.broke?"gold":""}"><i style="width:${g.broke?100:pct}%"></i></div>
 <div class="sg-row"><span>Клан «${E(o.clanName)}»: ${F(g.dmg)} / ${F(g.hp)}</span><span>${o.bonus?"🔭 +10%":""}</span></div>
 <p>${g.broke?"Часть взята! Награда уже у всех, кто внёс от "+o.cfg.minPart+" урона. Можно продолжать — урон идёт в топ кланов.":"Награда за взятие: "+E(P.prize)}</p></div>`}
function meCard(o){const d=o.me.day,cap=o.cfg.dayCap,t=o.me.total;
 return `<div class="sg-card"><h3>⚔️ Твой урон<em>всего ${F(t)}</em></h3><div class="sg-bar"><i style="width:${Math.min(100,d/cap*100)}%"></i></div>
 <div class="sg-row"><span>Сегодня: ${F(d)} / ${cap}</span><span>обновляется раз в 30 с</span></div>
 <p>Крути карточки, дерись, тапай в лагере, проводи поединки рыцаря — всё это бьёт по стенам.</p>
 <div class="sg-trk">${o.track.map(x=>`<div class="${t>=x.n?"got":""}"><b>${x.n}</b>${E(x.prize)}</div>`).join("")}</div></div>`}
function partsCard(o){return `<div class="sg-card"><h3>🗺 Путь к трону</h3><div class="sg-parts">${o.parts.map((P,i)=>{const g=o.prog?o.prog[i]:null,done=g&&g.broke,now=i===o.cur;
 return `<div class="sg-part ${done?"done":now?"now":""}"><i>${done?"✅":P.ic}</i><b>${E(P.n)}</b>${dm(P.from)}${P.to-P.from>864e5?"–"+dm(P.to-1):""}${g&&g.hp&&!done?"<br>"+Math.min(99,Math.floor(g.dmg/g.hp*100))+"%":""}</div>`}).join("")}</div>
 <p>Взять все 6 частей — <b>${E(o.full)}</b> каждому участнику клана.</p></div>`}
function kingCard(o){if(o.phase!=="king"&&o.phase!=="wait"&&o.phase!=="end")return "";const K=o.king||{};
 if(o.phase==="wait")return `<div class="sg-card gold"><h3>👑 Ледяной король</h3><p>Выйдет 31.12 в 20:00 по Минску — через <b>${left(o.king-o.now)}</b>. У каждого будет 10 ударов. Каждому, кто ударит: ${E(o.kingPrize.hit)}.</p></div>`;
 const pct=K.hp?Math.min(100,(K.cdmg||0)/K.hp*100):0,cd=Math.max(0,(K.last||0)+o.cfg.cd-SN()),left10=o.cfg.hits-(K.hits||0);
 return `<div class="sg-card gold"><h3>👑 Ледяной король<em>${K.broke?"ПОВЕРЖЕН":Math.floor(100-pct)+"% льда"}</em></h3>
 ${o.clan?`<div class="sg-bar red"><i style="width:${100-pct}%"></i></div><div class="sg-row"><span>Клан нанёс ${F(K.cdmg||0)} / ${F(K.hp||0)}</span><span>ты: ${F(K.dmg||0)}</span></div>`:""}
 ${o.phase==="king"?`<button type="button" class="sg-btn" data-sg="hit" id="sg-hit" ${!o.clan||left10<=0||cd>0?"disabled":""}>${left10<=0?"Все удары сделаны ✅":cd>0?"Следующий удар через "+Math.ceil(cd/1000)+" с":"⚔️ Ударить ("+left10+" из "+o.cfg.hits+")"}</button>`:"<p>Бой окончен. Все награды начислены.</p>"}</div>`}
function membersCard(o){if(!o.clan||!o.members||!o.members.length)return "";return `<div class="sg-card"><h3>🛡 Клан «${E(o.clanName)}»</h3><ul class="sg-list">${o.members.map((m,i)=>`<li class="${m.me?"me":""}">${i+1}.<span>${E(m.name)}</span><b>${F(m.s)}</b></li>`).join("")}</ul></div>`}
function topCard(o){if(!o.top||!o.top.length)return "";return `<div class="sg-card"><h3>🏆 Топ кланов осады</h3><ul class="sg-list">${o.top.map((c,i)=>`<li class="${c.me?"me":""}">${["🥇","🥈","🥉"][i]||(i+1)+"."}<span>${E(c.name)}</span><b>${F(c.s)}</b></li>`).join("")}</ul><p>После короля топ-3: ${o.kingPrize.top.join(" / ")} ⭐ каждому участнику.</p></div>`}

function draw(){const box=$("siege");if(!box||!R)return;const o=R;
 let h=head(o)+citadel(o)+`<button type="button" class="sg-rulesbtn" data-sg="rules">📜 Полные правила осады ↓</button>`+noClan(o);
 if(o.phase==="soon")h+=`<div class="sg-card gold"><h3>🔭 Скоро разведка</h3><p>Начало в <b>19:00</b> по Минску — через <b class="sg-big">${left(o.scout-o.now)}</b></p><p>Урон начнёт считаться с 22.12 00:00 — у всех равный старт.</p></div>`;
 else if(o.phase==="scout")h+=prepCard(o)+scoutCard(o)+tacCard(o)+partsCard(o);
 else if(o.phase==="siege")h+=siegeCard(o)+tacCard(o)+meCard(o)+partsCard(o)+membersCard(o)+topCard(o);
 else h+=kingCard(o)+partsCard(o)+membersCard(o)+topCard(o)+meCard(o);
 h+=rules(o);box.innerHTML=h}
async function load(force){if(typeof ONLINE!=="undefined"&&!ONLINE){const b=$("siege");if(b&&!b.innerHTML)b.innerHTML='<div class="sg-card"><h3>🏰 Осада Ледяной Цитадели</h3><p>Осада работает в игре через Telegram — @VoinyEpohBot</p></div>';return}if(busy)return;if(!force&&Date.now()-lastLoad<8e3)return;busy=true;try{const r=await act("sg_get");if(r){r.off=r.now-Date.now();R=r;lastLoad=Date.now();draw();slide()}}catch(e){}finally{busy=false}}
function open(){if(typeof setTab==="function")setTab("siege")}
window.openSiege=open;window.__sgView=d=>{d.off=d.off||0;R=d;draw()};const SN=()=>Date.now()+(R&&R.off||0);

document.addEventListener("click",async e=>{const b=e.target.closest("[data-sg]");if(!b||!b.closest("#siege"))return;const k=b.dataset.sg;
 try{if(typeof hap==="function")hap("light")}catch(x){}
 if(k==="rules"){const r=$("sg-rules");if(r)r.scrollIntoView({behavior:"smooth",block:"start"});return}
 if(k==="clan"){try{goSub("clan")}catch(x){}return}
 if(k==="sc"){b.disabled=true;try{const r=await act("sg_scout",{c:+b.dataset.c});if(r){toast(r.res===2?(r.found?"💥 Слабое место найдено! Клану +10% урона":"💥 Здесь!"):r.res===1?"🔥 Тепло — слабое место рядом":"❄️ Холодно");if(r.paid)setTimeout(()=>toast("🎁 +50 000 🪙 за разведку"),1200);if(r.res===2)try{burst(2)}catch(x){}}}catch(x){}load(true);return}
 if(k==="vote"){try{const r=await act("sg_vote",{t:b.dataset.t});if(r)toast("🗳 Голос принят")}catch(x){}load(true);return}
 if(k==="hit"){b.disabled=true;try{const r=await act("sg_hit");if(r){toast((r.killed?"👑💥 Король повержен! ":"⚔️ ")+"-"+r.dmg+" льда");try{sfx.coin()}catch(x){}if(r.killed)try{burst(3)}catch(x){}}}catch(x){}load(true);return}});

/* ---------- вкладка и обновление ---------- */
if(typeof setTab==="function"){const _st=setTab;setTab=function(t){const r=_st.apply(this,arguments);if(t==="siege"){draw();load(true)}return r}}
setInterval(()=>{const s=$("sec-siege");if(s&&!s.hidden){if(R){R.now=SN();const sub=$("sg-sub");if(sub){const t=subTxt(R);if(sub.textContent!==t)sub.textContent=t}
  const h=$("sg-hit");if(h&&R.king){const K=R.king,cd=Math.max(0,(K.last||0)+R.cfg.cd-SN()),l=R.cfg.hits-(K.hits||0);const t=l<=0?"Все удары сделаны ✅":cd>0?"Следующий удар через "+Math.ceil(cd/1000)+" с":"⚔️ Ударить ("+l+" из "+R.cfg.hits+")";if(h.textContent!==t){h.textContent=t;h.disabled=!R.clan||l<=0||cd>0}}
  if(R.phase==="soon"&&R.now>=R.scout||R.phase==="scout"&&R.now>=R.start||R.phase==="wait"&&R.now>=R.king||R.phase==="king"&&R.now>=R.kingEnd)load(true)}load()}else if(Date.now()-lastLoad>6e4)load()},1000);

/* ---------- слайд в карусели событий на главной ---------- */
function slide(){const now=Date.now();if(now<T0-12*36e5||now>T1+6*36e5)return;const sp=$("sec-spin");if(!sp)return;let b=$("sg-slide");
 if(!b){try{if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("sg-slide"))EVENT_BARS.unshift("sg-slide")}catch(e){}
  b=document.createElement("button");b.type="button";b.id="sg-slide";b.className="lot-bar";b.onclick=open;sp.appendChild(b);if(typeof evCar==="function")evCar()}
 const o=R;let t="Осада Ледяной Цитадели",s="клановое событие до 31.12";
 if(o){if(o.phase==="soon")t="🔭 Разведка в 19:00";else if(o.phase==="scout")t="🔭 Разведка — найди слабое место";else if(o.phase==="siege"&&o.prog&&o.cur>=0){const g=o.prog[o.cur];t=o.parts[o.cur].n+": "+(g.broke?"взято ✅":Math.floor(Math.min(1,g.dmg/Math.max(1,g.hp))*100)+"%")}else if(o.phase==="wait")t="👑 Король в 20:00";else if(o.phase==="king")t="👑 Бей Ледяного короля!";}
 const html='<i aria-hidden="true">🏰</i><span><b>'+E(t)+'</b><small>'+E(s)+'</small></span><em aria-hidden="true">›</em>';if(b.innerHTML!==html)b.innerHTML=html}
setInterval(()=>{try{if(typeof S!=="undefined"&&S&&typeof ONLINE!=="undefined"&&ONLINE)slide()}catch(e){}},3000);

/* ---------- startapp=siege ---------- */
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(window.Telegram&&Telegram.WebApp&&Telegram.WebApp.initDataUnsafe&&Telegram.WebApp.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="siege"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);open()},500)}}
})();
