/* ===================== 🐉 ДРАКОН: клиент =====================
   До вылупления игрок видит только «Тайное яйцо»: что внутри и зачем — не говорим.
   Дракон нарисован слоями (хвост, крылья, тело) — анимируются только transform у слоёв, поэтому телефон не греется. */
const DG_SCI='<i class="ci ci-s" aria-label="чешуя"></i>';
let dgSub="gear",dgPend=0,dgBusy=false,dgFlushT=0,dgTopD=null,dgKey="",dgHearts=0,dgUid=0;
const DG_INK="#0d1030";
const dgOf=()=>S&&S.dg||null;
const dgFmt=n=>fmtN(n||0);
const dgBr=D=>DG_BREED[D.b]||DG_BREED[0];
/* ---------- рисунок дракона ---------- */
/* цвет глаз у каждой породы */
const DG_BACKDROPS={
 native:["Логово дракона",null],
 snow:["Снежный перевал",["#151b49","#67c5e9","#d4f3ff"]],
 fire:["Огненная крепость",["#290e32","#ff682d","#ffe193"]],
 night:["Башни под луной",["#100e30","#5f48be","#a7a8f9"]]
};
const dgBgKey=()=>"voiny:dragon-bg:"+(S?.uid||"local");
let dgBgChoice=null;
function dgBgGet(){
 const key=dgBgKey();
 if(dgBgChoice?.key===key)return dgBgChoice.value;
 let value="native";
 try{const saved=localStorage.getItem(key);if(Object.hasOwn(DG_BACKDROPS,saved))value=saved}catch(e){}
 dgBgChoice={key,value};
 return value;
}
function dgBgArt(id){
 const C=DG_BACKDROPS[id][1];
 if(!C)return "";
 return `<svg viewBox="0 0 300 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <path fill="${C[0]}" d="M0 0h300v260H0z"/>
 <circle fill="${C[2]}" cx="221" cy="65" r="36" opacity=".93"/>
 <path fill="${C[1]}" d="M0 153 32 90l33 45 45-72 59 75 37-33 60 42 34-49v162H0z" opacity=".64"/>
 <path fill="${C[2]}" d="m15 124 17-34 19 26-17-5-7 10zm72-25 23-36 33 42-31-12-16 10zm99 25 20-19 31 22-22-7-10 7z" opacity=".56"/>
 <path fill="${C[0]}" d="M0 191l19-12 13-37 17 42 22-6 15 13 45-4 29-9 43 10 18-12 24 9 15-45 20 41 20-4v83H0z"/>
 ${id==="snow"?'<path d="M0 194l26-12 44 2 34-14 54 8 38-5 28 9 35-7 41 6v28H0z" fill="#c5f0ff" opacity=".52"/><path d="M21 182l15-43 15 41zm228 0 13-46 15 43z" fill="#091a33"/>':id==="fire"?'<path d="M0 191V97h23v17h18V83h16v31h17V97h22v96zm223 0v-64h20v12h14v-26h16v26h12v-12h15v66z" fill="#2d1029"/><path d="M0 211l47-6 27 11 44-11 53 16 37-15 51 9 41-12" stroke="#ff8850" fill="none" stroke-width="3"/>':'<path d="M0 195v-58h21v-27l14-27 14 27v27h25v58zm208 0v-48h19v-38l17-31 17 31v38h39v48z" fill="#100e30"/><path d="M33 120v14m211-14v14m27 24v11" stroke="#ffda9b" stroke-width="3"/>'}
 <path fill="${C[1]}" d="M0 210q70-27 150-17t150-3v70H0z" opacity=".26"/>
 <path fill="none" stroke="${C[2]}" stroke-width="2" stroke-linecap="round" opacity=".65" d="M22 37h4m52 17h5m57-18h5m-21 75h5m142 12h4m15-74h4M45 215l26-4m166 16 29-6"/>
 </svg>`;
}
function dgBgHTML(){
 const on=dgBgGet();
 return '<div class="dgbg-grid">'+Object.entries(DG_BACKDROPS).map(([id,[name]])=>
  '<button type="button" class="dgbg-option" data-dgbg="'+id+'" aria-pressed="'+(id===on)+'"><span>'+dgBgArt(id)+'</span><b>'+name+'</b></button>').join("")+'</div>';
}
const DG_EYE={fire:["#fff3a0","#ff9f0a","#a34a00"],ice:["#d8f6ff","#3fb8ff","#0a4a9a"],swamp:["#eaffb0","#7fd23a","#2a6a10"],storm:["#f0e8ff","#b59bff","#4a2aa8"],shadow:["#ffd0ec","#ff4fa8","#7a0a4a"],gold:["#d8fbff","#2fc8ff","#0a5a9a"],star:["#fff0fa","#ff7ad9","#7a1a8a"]};
/* рисунок дракона. Слои: сияние, хвост, крылья, тело, голова — каждый можно анимировать отдельно.
   Стадии 0–2 милые (круглые глаза, щёчки), 3–4 серьёзные (брови, зрачки-щели, лапы упёрты в землю), 5–6 опасные (горящие глаза, оскал, шипы, шрам) */
/* вид дракона: облик (скин) заменяет цвета, путь эволюции подкрашивает породу */
function dgMix(a,b,t){const A=parseInt(a.slice(1),16),Bn=parseInt(b.slice(1),16),m=(x,y)=>Math.round(x+(y-x)*t);return "#"+[m(A>>16,Bn>>16),m(A>>8&255,Bn>>8&255),m(A&255,Bn&255)].map(v=>v.toString(16).padStart(2,"0")).join("")}
function dgLook(D){const B=dgBr(D),K=D.skin&&DG_SKIN[D.skin];if(K)return {...B,c:K.c,k:K.eye||B.k,acc:K.acc};
  const E=D.evo&&DG_EVO[D.evo];if(E)return {...B,c:[dgMix(B.c[0],E.c,.45),dgMix(B.c[1],E.c,.2),dgMix(B.c[2],E.c,.35)],k:D.evo==="storm"?"storm":D.evo,acc:null};return {...B,acc:null}}
function dgParts(D,o){o=o||{};const u="dg"+(++dgUid),s=dgStage(dgLvS(D)),B=dgLook(D),[c0r,c1,c2r]=B.c,EY=DG_EYE[B.k]||DG_EYE.fire;
  const c0=s<=2?c0r:shade(c0r,-.07*(s-2)),c2=s<=2?c2r:shade(c2r,-.08*(s-2)),cute=s<=2,fierce=s>=3,deadly=s>=5;
  const st=`stroke="${DG_INK}" stroke-linejoin="round" stroke-linecap="round"`;
  const E={};dgEq(D).forEach(it=>E[it.s]=it);const sb=dgSetBonus(dgEq(D));
  const gc=it=>it?dgSetOf(it.t).c:null,rc=it=>it?DG_R[it.r].c:null,f=n=>(+n).toFixed(1);
  const armorMark=(item,x,y,r=8)=>{
    const set=dgSetOf(item.t).k;
    const symbol={fire:"M0 -6 4 0 0 5 -4 0Z",ice:"M0 -6V6M-5 -3l10 6m0-6-10 6",storm:"M2 -6 -4 1H0l-2 5 6-8H1Z",shadow:"M3 -5A5 5 0 1 0 3 5Q-1 0 3-5Z",gold:"M-5 3 -5-3 -2 0 0-4 2 0 5-3 5 3Z",olymp:"M0 -5 4 -2 3 4 -3 4 -4-2Z"}[set]||"M0 -5 4 0 0 5 -4 0Z";
    return `<g transform="translate(${x} ${y}) scale(${r/8})"><circle r="8" fill="${shade(gc(item),-.62)}" stroke="${shade(gc(item),.58)}" stroke-width="1.7"/><path d="${symbol}" fill="${set==="ice"?"none":rc(item)}" stroke="${shade(gc(item),.82)}" stroke-width="1.1" stroke-linejoin="round"/></g>`;
  };
  const k=[.82,.83,.84,.84,.83,.82,.82][s],hS=[1.3,1.18,1.06,.98,.93,.92,.92][s],lift=[0,4,8,10,11,11,11][s],wS=[.5,.66,.82,.96,1.06,1.14,1.2][s],hL=[0,.45,.65,.85,1,1.12,1.2][s];
  const G=(x,y)=>[150+(x-150)*k,150+(y-150)*k],P=(x,y)=>{const [X,Y]=G(x,y);return [+(X/3).toFixed(2),+(Y/2.6).toFixed(2)]};
  const by=124-lift*.4,hy=96-lift,HP=(lx,ly)=>P(150+lx*hS,hy+ly*hS);
  const rg=(id,a,b,c,d,cx,cy)=>`<radialGradient id="${id}" cx="${cx||.32}" cy="${cy||.26}" r=".9"><stop offset="0" stop-color="${a}"/><stop offset=".35" stop-color="${b}"/><stop offset=".75" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></radialGradient>`;
  const defs=rg("b"+u,shade(c0,.5),shade(c0,.14),c0,shade(c0,-.5))+rg("l"+u,shade(c1,.65),shade(c1,.25),c1,shade(c1,-.3),.42,.25)+rg("w"+u,shade(c1,.35),shade(c0,.15),shade(c0,-.05),shade(c0,-.4),.3,.2)+
    `<radialGradient id="e${u}" cx=".45" cy=".38" r=".7"><stop offset="0" stop-color="${deadly?"#fff":EY[0]}"/><stop offset=".45" stop-color="${EY[1]}"/><stop offset="1" stop-color="${EY[2]}"/></radialGradient>`+
    `<radialGradient id="k${u}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fffaf0"/><stop offset=".6" stop-color="${B.k==="gold"?"#ffe08a":B.k==="shadow"?"#cdb8ec":"#f3e2c4"}"/><stop offset="1" stop-color="${B.k==="shadow"?"#6a5a8a":"#a8865a"}"/></radialGradient>`+
    `<filter id="s${u}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter><filter id="q${u}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>`+
    (E.head?rg("h"+u,shade(gc(E.head),.55),shade(gc(E.head),.15),gc(E.head),shade(gc(E.head),-.5)):"")+(E.body?rg("a"+u,shade(gc(E.body),.55),shade(gc(E.body),.15),gc(E.body),shade(gc(E.body),-.5)):"");
  const wrap=inner=>`<svg viewBox="0 0 300 260" aria-hidden="true"><defs>${defs}</defs><g transform="translate(150 150) scale(${k}) translate(-150 -150)" stroke-width="3.4">${inner}</g></svg>`;
  const gloss=(x,y,rx,ry,op)=>`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${op||.5}" filter="url(#s${u})"/>`;
  const ao=(d,op)=>`<path d="${d}" fill="#000" opacity="${op||.3}" filter="url(#s${u})"/>`;
  /* сияние */
  let aura="";if(deadly||sb.n>=5){const ac=sb.n>=5?dgSetOf(sb.k).c:(s>=6?"#ff3b1a":c1);let r="";for(let i=0;i<18;i++){const a=i/18*Math.PI*2;r+=`M${f(150+Math.cos(a-.07)*72)} ${f(132+Math.sin(a-.07)*72)} L${f(150+Math.cos(a)*(i%2?110:130))} ${f(132+Math.sin(a)*(i%2?110:130))} L${f(150+Math.cos(a+.07)*72)} ${f(132+Math.sin(a+.07)*72)}Z `}
    aura=`<svg viewBox="0 0 300 260" aria-hidden="true"><defs><radialGradient id="g${u}"><stop offset="0" stop-color="${ac}" stop-opacity=".85"/><stop offset="1" stop-color="${ac}" stop-opacity="0"/></radialGradient></defs><circle cx="150" cy="132" r="124" fill="url(#g${u})"/><path d="${r}" fill="${ac}" opacity=".32"/></svg>`}
  /* хвост */
  const tl=`M184 214 C222 224 252 210 250 182 C248 160 266 148 280 156`;
  let tail=`<path d="${tl}" fill="none" stroke="${DG_INK}" stroke-width="${fierce?24:20}"/><path d="${tl}" fill="none" stroke="url(#b${u})" stroke-width="${fierce?17:13}"/><path d="M196 220 C222 226 242 214 244 192" fill="none" stroke="#fff" stroke-width="3" opacity=".4"/>`;
  tail+=fierce?`<path d="M281 157 L262 140 L280 128 L288 112 L296 132 L312 140 Z" fill="${c2}" ${st} stroke-width="3"/><path d="M272 138 L282 130" stroke="#fff" stroke-width="2" opacity=".4"/>`:`<path d="M281 157 C265 146 268 128 281 132 C283 120 302 119 301 134 C300 147 291 153 281 157 Z" fill="${c2}" ${st} stroke-width="3"/><path d="M276 136 Q279 130 284 133" fill="none" stroke="#fff" stroke-width="2.4" opacity=".5"/>`;
  if(s>=2)tail+=[[226,214],[248,196],[256,168]].map(([x,y])=>`<path d="M${x} ${y-8} l-2 -${fierce?14:10} l${fierce?11:9} ${fierce?7:5} Z" fill="${c2}" ${st} stroke-width="2.3"/>`).join("");
  /* крыло */
  const wing=sd=>{const gw=E.wings,sx=150+sd*30,mem=gw?gc(gw):null;
    const Pw=fierce?`M0 0 C8 -30 30 -62 64 -86 L66 -70 C70 -62 78 -58 90 -60 L84 -48 C82 -38 88 -32 100 -30 L90 -18 C86 -6 88 4 96 14 L80 10 C58 6 32 12 8 26 Z`:`M0 0 C8 -30 30 -62 64 -84 C60 -66 70 -56 86 -58 C76 -44 82 -30 96 -28 C84 -14 84 2 90 12 C62 6 32 12 8 26 Z`;
    return `<g transform="translate(${sx} 152) scale(${sd*wS} ${wS})"><path d="${Pw}" fill="url(#w${u})" ${st}/>${mem?`<path d="${Pw}" fill="${mem}" opacity=".42"/>`:""}<path d="M14 18 C34 2 42 -14 48 -40 C60 -30 74 -16 88 6 C60 2 34 8 14 18 Z" fill="#000" opacity=".12"/>
      <path d="M8 26 C30 4 40 -12 46 -40 M46 -40 C60 -46 72 -52 86 -58 M46 -40 C66 -36 82 -32 96 -28 M46 -40 C62 -18 76 -2 90 12" fill="none" stroke="${shade(c0,-.3)}" stroke-width="${fierce?3.4:2.6}"/>
      <path d="M0 0 C8 -30 30 -62 64 -84" fill="none" stroke="${DG_INK}" stroke-width="${gw?10:9}" stroke-linecap="round"/><path d="M0 0 C8 -30 30 -62 64 -84" fill="none" stroke="${gw?gc(gw):c0}" stroke-width="${gw?6:5}" stroke-linecap="round"/><path d="M4 -8 C12 -34 30 -58 58 -78" fill="none" stroke="#fff" stroke-width="1.8" opacity=".5"/>
      ${gw?`<path d="M7 -5Q21-51 59-77L54-62Q30-45 21-12Z" fill="${shade(mem,-.37)}" ${st} stroke-width="2.1"/>${armorMark(gw,29,-39,7)}`:""}
      ${fierce?`<path d="M46 -40 l-6 -12 l12 6 Z M64 -84 l2 -14 l8 10 Z" fill="${gw?rc(gw):"#fff3dc"}" ${st} stroke-width="2.2"/>`:`<circle cx="64" cy="-84" r="${gw?5:4}" fill="${gw?rc(gw):"#fff4dc"}" ${st} stroke-width="2.4"/>`}</g>`};
  /* когти */
  const clawC=E.claws?gc(E.claws):null,cl=(x,y,big)=>[-1,0,1].map(i=>big?`<path d="M${f(x+i*8-3)} ${f(y-2)} q1 9 -3 13 q8 -2 9 -13 Z" fill="${clawC||"url(#k"+u+")"}" ${st} stroke-width="2"/>`:`<path d="M${f(x+i*7-3)} ${f(y)} q3 7 6 0 Z" fill="${clawC||"#fff7e6"}" ${st} stroke-width="2"/>`).join("");
  /* тело */
  let b="";
  b+=`<ellipse cx="150" cy="238" rx="${fierce?84:70}" ry="9" fill="#000" opacity=".3" filter="url(#s${u})"/>`;
  b+=[-1,1].map(sd=>`<ellipse cx="${150+sd*(fierce?52:48)}" cy="212" rx="${fierce?31:28}" ry="${fierce?26:24}" fill="url(#b${u})" ${st}/>${gloss(150+sd*(fierce?52:48)-8,200,12,6,.45)}`).join("");
  const bw=fierce?62:56;b+=`<path d="M150 ${f(by)} C${150+bw-10} ${f(by)} ${150+bw+8} 190 ${150+bw} 222 Q150 244 ${150-bw} 222 C${150-bw-8} 190 ${150-bw+10} ${f(by)} 150 ${f(by)} Z" fill="url(#b${u})" ${st}/>`;
  b+=`<path d="M${150+bw-6} ${f(by+30)} C${150+bw+4} 180 ${150+bw+2} 206 ${150+bw-6} 220" fill="none" stroke="#fff" stroke-width="3" opacity=".3"/>`;
  b+=`<path d="M150 ${f(by+20)} C178 ${f(by+20)} 190 182 184 218 Q150 232 116 218 C110 182 122 ${f(by+20)} 150 ${f(by+20)} Z" fill="url(#l${u})" ${st} stroke-width="2.6"/>`;
  b+=[0,1,2,3].map(i=>{const y=by+38+i*15,w=30-Math.abs(i-1.5)*3;return `<path d="M${f(150-w)} ${f(y)} Q150 ${f(y+7)} ${f(150+w)} ${f(y)}" fill="none" stroke="${shade(c1,-.35)}" stroke-width="2.4"/>`}).join("");
  b+=gloss(138,by+42,12,18,.45);
  if(deadly)b+=`<path d="M128 ${f(by+48)} L146 ${f(by+70)} M134 ${f(by+46)} L150 ${f(by+66)}" stroke="${shade(c1,.6)}" stroke-width="3" opacity=".9"/>`;
  b+=ao(`M110 ${f(by+14)} Q150 ${f(by+40)} 190 ${f(by+14)} Q150 ${f(by+26)} 110 ${f(by+14)} Z`,.4);
  b+=[-1,1].map(sd=>`<ellipse cx="${150+sd*44}" cy="232" rx="${fierce?23:20}" ry="10" fill="url(#b${u})" ${st}/>`+cl(150+sd*44,238,fierce)).join("");
  if(fierce)b+=[-1,1].map(sd=>`<path d="M${150+sd*(bw-8)} ${f(by+8)} l${sd*4} -16 l${sd*10} 12 Z M${150+sd*(bw-20)} ${f(by+2)} l${sd*2} -12 l${sd*8} 9 Z" fill="${c2}" ${st} stroke-width="2.4"/>`).join("");
  if(E.body)b+=`<path d="M150 ${f(by+16)} C182 ${f(by+16)} 194 176 188 206 Q150 220 112 206 C106 176 118 ${f(by+16)} 150 ${f(by+16)} Z" fill="url(#a${u})" ${st}/><path d="M118 ${f(by+40)} Q150 ${f(by+50)} 182 ${f(by+40)} M114 ${f(by+60)} Q150 ${f(by+70)} 186 ${f(by+60)}" fill="none" stroke="${rc(E.body)}" stroke-width="3"/>${[-24,0,24].map(x=>`<circle cx="${150+x}" cy="${f(by+30+Math.abs(x)*.2)}" r="3.4" fill="${rc(E.body)}" ${st} stroke-width="1.6"/>`).join("")}${gloss(136,by+30,14,7,.55)}`;
  if(E.body)b+=`<path d="M117 ${f(by+43)}l10 7 23 5 23-5 10-7M121 ${f(by+62)}l29 10 29-10" fill="none" stroke="${shade(gc(E.body),.55)}" stroke-width="2"/>`+armorMark(E.body,150,by+48,12);
  /* передние лапы: малыш держит их на животике, взрослый упирается в землю */
  if(!fierce)b+=[-1,1].map(sd=>`<path d="M${150+sd*40} ${f(by+30)} C${150+sd*46} ${f(by+56)} ${150+sd*34} ${f(by+74)} ${150+sd*16} ${f(by+76)} C${150+sd*10} ${f(by+68)} ${150+sd*18} ${f(by+60)} ${150+sd*24} ${f(by+52)} Z" fill="url(#b${u})" ${st}/><ellipse cx="${150+sd*15}" cy="${f(by+76)}" rx="10" ry="8" fill="url(#b${u})" ${st}/>${gloss(150+sd*15-3,by+73,4,2.5,.6)}`+cl(150+sd*15,by+82,0)).join("");
  else b+=[-1,1].map(sd=>ao(`M${150+sd*22} ${f(by+40)} C${150+sd*20} 190 ${150+sd*18} 214 ${150+sd*18} 226 L${150+sd*30} 226 Z`,.35)+`<path d="M${150+sd*54} ${f(by+16)} C${150+sd*62} ${f(by+46)} ${150+sd*50} 196 ${150+sd*44} 226 L${150+sd*16} 226 C${150+sd*18} 204 ${150+sd*22} ${f(by+54)} ${150+sd*28} ${f(by+26)} Z" fill="url(#b${u})" ${st}/><path d="M${150+sd*30} ${f(by+60)} Q${150+sd*40} ${f(by+66)} ${150+sd*50} ${f(by+58)}" fill="none" stroke="${shade(c0,-.35)}" stroke-width="2.4"/><path d="M${150+sd*50} ${f(by+28)} C${150+sd*56} ${f(by+56)} ${150+sd*48} 196 ${150+sd*42} 220" fill="none" stroke="#fff" stroke-width="2.6" opacity=".35"/><ellipse cx="${150+sd*30}" cy="230" rx="19" ry="9.5" fill="url(#b${u})" ${st}/>${gloss(150+sd*30-6,226,7,3,.5)}`+cl(150+sd*30,236,1)).join("");
  if(E.claws)b+=[-1,1].map(sd=>fierce?`<path d="M${150+sd*12} 212 h${sd*20}" stroke="${DG_INK}" stroke-width="9" stroke-linecap="round"/><path d="M${150+sd*12} 212 h${sd*20}" stroke="${gc(E.claws)}" stroke-width="5" stroke-linecap="round"/>`:`<path d="M${150+sd*30} ${f(by+60)} l${sd*14} 6" stroke="${DG_INK}" stroke-width="8" stroke-linecap="round"/><path d="M${150+sd*30} ${f(by+60)} l${sd*14} 6" stroke="${gc(E.claws)}" stroke-width="4.5" stroke-linecap="round"/>`).join("");
  if(E.claws)b+=[-1,1].map(sd=>armorMark(E.claws,fierce?150+sd*25:150+sd*35,fierce?212:by+62,5)).join("");
  /* шея */
  b+=`<path d="M124 ${f(by+14)} Q128 ${f(hy+22)} 136 ${f(hy+26)} L164 ${f(hy+26)} Q172 ${f(hy+22)} 176 ${f(by+14)} Z" fill="url(#b${u})" ${st}/><path d="M138 ${f(by+14)} Q140 ${f(hy+32)} 146 ${f(hy+30)} L154 ${f(hy+30)} Q160 ${f(hy+32)} 162 ${f(by+14)} Z" fill="url(#l${u})" opacity=".9"/>`;
  if(E.amul)b+=`<path d="M132 ${f(hy+40)} Q150 ${f(hy+58)} 168 ${f(hy+40)}" fill="none" stroke="${DG_INK}" stroke-width="5"/><path d="M132 ${f(hy+40)} Q150 ${f(hy+58)} 168 ${f(hy+40)}" fill="none" stroke="#e8b33a" stroke-width="2.6"/>`+(E.amul.r>=3?`<circle cx="150" cy="${f(hy+56)}" r="15" fill="${rc(E.amul)}" opacity=".45" filter="url(#s${u})"/>`:"")+`<path d="M150 ${f(hy+46)} l9 10 l-9 12 l-9 -12 Z" fill="${rc(E.amul)}" ${st} stroke-width="2.4"/><circle cx="147" cy="${f(hy+54)}" r="2.4" fill="#fff"/>`;
  if(E.amul)b+=armorMark(E.amul,150,hy+56,7);
  /* голова (вокруг 0,0) */
  let h="";const hornF=`url(#k${u})`;
  h+=ao(`M-40 30 Q0 62 40 30 Q0 50 -40 30 Z`,.0);
  h+=[-1,1].map(sd=>`<g transform="scale(${sd} 1)"><path d="${fierce?"M40 -6 L66 -22 L76 -14 L92 -30 L86 -6 L74 4 L46 12 Z":"M40 -6 C62 -20 78 -16 88 -26 C84 -6 72 8 46 12 Z"}" fill="url(#w${u})" ${st} stroke-width="2.8"/><path d="M46 4 L76 -14 M46 -2 L70 -18" stroke="${shade(c0,-.25)}" stroke-width="2"/></g>`).join("");
  if(s===0)h+=[-1,1].map(sd=>`<path d="M${sd*14} -40 Q${sd*22} -58 ${sd*31} -39 Z" fill="${hornF}" ${st} stroke-width="2.6"/>`).join("");
  else h+=[-1,1].map(sd=>`<g transform="scale(${sd} 1)"><path d="M14 -36 C${f(16+10*hL)} ${f(-52-10*hL)} ${f(36+16*hL)} ${f(-62-14*hL)} ${f(54+24*hL)} ${f(-62-20*hL)} C${f(44+12*hL)} ${f(-52-10*hL)} 40 -44 34 -32 Z" fill="${hornF}" ${st} stroke-width="2.8"/>${[.25,.45,.65].map(t=>`<path d="M${f(18+t*(36+20*hL))} ${f(-40-t*(22+16*hL))} l${f(5+t*3)} 3" stroke="#7a5a3a" stroke-width="1.8" opacity=".6"/>`).join("")}${deadly?`<path d="M30 -38 C40 -58 56 -70 70 -74" fill="none" stroke="#fff" stroke-width="2" opacity=".5"/>`:""}</g>`).join("");
  if(s>=4)h+=[-1,1].map(sd=>`<path d="M${sd*42} -18 l${sd*20} -8 l${sd*-12} 15 Z M${sd*46} 4 l${sd*16} 2 l${sd*-14} 8 Z" fill="${hornF}" ${st} stroke-width="2.3"/>`).join("");
  h+=`<path d="${fierce?"M0 -46 C36 -46 56 -24 54 2 C52 22 38 34 0 36 C-38 34 -52 22 -54 2 C-56 -24 -36 -46 0 -46 Z":"M0 -46 C34 -46 54 -22 52 4 C50 26 30 38 0 38 C-30 38 -50 26 -52 4 C-54 -22 -34 -46 0 -46 Z"}" fill="url(#b${u})" ${st}/>`;
  h+=`<path d="M-38-21q9-8 19-6m38 0q10-2 19 6M-43 11l8 4m-7 4 8 3m77-11-8 4m7 4-8 3" fill="none" stroke="${shade(c0,.48)}" opacity=".68" stroke-width="${fierce?2.6:1.8}" stroke-linecap="round"/>`;
  h+=gloss(-22,-30,16,9,.55)+`<path d="M44 -12 C50 0 48 14 40 24" fill="none" stroke="#fff" stroke-width="2.6" opacity=".3"/>`;
  if(s>=2&&!E.head)h+=(deadly?[-24,-12,0,12,24]:[-14,0,14]).map(x=>`<path d="M${x-5} ${-44+Math.abs(x)*.12} L${x} ${-(fierce?62:56)+Math.abs(x)*.3} L${x+5} ${-44+Math.abs(x)*.12} Z" fill="${c2}" ${st} stroke-width="2.2"/>`).join("");
  /* морда */
  const mz=fierce?`M0 4 C30 4 46 14 44 32 C42 50 22 60 0 60 C-22 60 -42 50 -44 32 C-46 14 -30 4 0 4 Z`:`M0 6 C28 6 42 16 40 30 C38 44 20 52 0 52 C-20 52 -38 44 -40 30 C-42 16 -28 6 0 6 Z`;
  h+=ao(fierce?`M-34 8 Q0 -4 34 8 Q0 2 -34 8 Z`:`M-30 10 Q0 0 30 10 Q0 4 -30 10 Z`,.35)+`<path d="${mz}" fill="url(#l${u})" ${st} stroke-width="3"/>`+gloss(-12,14,12,5,.6);
  h+=fierce?`<path d="M-14 22 q5 -6 10 0 M4 22 q5 -6 10 0" fill="none" ${st} stroke-width="3"/><ellipse cx="-9" cy="23" rx="2.6" ry="1.6" fill="${DG_INK}"/><ellipse cx="9" cy="23" rx="2.6" ry="1.6" fill="${DG_INK}"/>`:`<path d="M-11 24 q4 -5 8 0 M3 24 q4 -5 8 0" fill="none" ${st} stroke-width="2.6"/>`;
  if(cute)h+=`<path d="M-13 38 Q-6 45 0 39 Q6 45 13 38" fill="none" ${st} stroke-width="2.8"/><path d="M5 40.5 l2.5 6 l2.5 -5 Z" fill="#fff" ${st} stroke-width="1.6"/>`;
  else if(!deadly)h+=`<path d="M-24 40 Q0 50 24 40" fill="none" ${st} stroke-width="3"/><path d="M-16 42 l3 9 l4 -8 M12 42 l4 8 l3 -9" fill="#fff" ${st} stroke-width="1.8"/>`;
  else h+=`<path d="M-28 38 Q0 32 28 38 Q22 54 0 56 Q-22 54 -28 38 Z" fill="#3a0610" ${st} stroke-width="3"/><path d="M-6 50 Q0 46 6 50" fill="none" stroke="#c8344a" stroke-width="4"/><path d="M-24 39 l4 10 l4 -8 M-12 37 l3 8 l3 -8 M6 37 l3 8 l3 -8 M18 38 l4 8 l3 -9" fill="#fff" ${st} stroke-width="1.6"/><path d="M-18 54 l3 -7 l3 6 M12 54 l3 -6 l3 7" fill="#fff" ${st} stroke-width="1.6"/>`;
  if(s<=1)h+=`<ellipse cx="-33" cy="20" rx="9" ry="5.5" fill="#ff7a9a" opacity=".55" filter="url(#s${u})"/><ellipse cx="33" cy="20" rx="9" ry="5.5" fill="#ff7a9a" opacity=".55" filter="url(#s${u})"/>`;
  if(E.head)h+=`<path d="M-48 -10 C-44 -44 -20 -54 0 -54 C20 -54 44 -44 48 -10 C30 -24 -30 -24 -48 -10 Z" fill="url(#h${u})" ${st}/><path d="M-46 -12 C-28 -26 28 -26 46 -12" fill="none" stroke="${rc(E.head)}" stroke-width="3"/>`+(E.head.r>=3?`<path d="M-7 -52 L0 -74 L7 -52 Z" fill="${rc(E.head)}" ${st} stroke-width="2.4"/>`:"")+(E.head.r>=5?`<ellipse cx="0" cy="-70" rx="26" ry="6" fill="none" stroke="#ffd60a" stroke-width="3.5"/>`:"")+gloss(-18,-40,14,5,.7);
  else if(s>=5)h+=`<path d="M-20 -44 L-22 -66 L-10 -54 L0 -72 L10 -54 L22 -66 L20 -44 Q0 -50 -20 -44 Z" fill="#ffd60a" ${st} stroke-width="2.6"/><circle cx="0" cy="-52" r="3.6" fill="#ff2e63"/>${gloss(-8,-58,6,3,.8)}`;
  /* глаза */
  const glowC=s>=6?"#ff3b1a":EY[1];
  const eye=sd=>{const x=sd*21,y=-6;
    if(cute)return `<ellipse cx="${x}" cy="${y}" rx="17" ry="19" fill="#fff" ${st} stroke-width="2.6"/><circle cx="${x+sd*1.2}" cy="${y+1}" r="14.5" fill="url(#e${u})"/><circle cx="${x+sd*1.2}" cy="${y+1}" r="14.5" fill="none" stroke="${EY[2]}" stroke-width="1.6"/><circle cx="${x+sd*1.2}" cy="${y+2}" r="7.4" fill="${DG_INK}"/><circle cx="${x+sd*1.2+4.5}" cy="${y-4.5}" r="4.8" fill="#fff"/><circle cx="${x+sd*1.2-4.5}" cy="${y+7}" r="2.2" fill="#fff" opacity=".9"/><path d="M${x+sd*1.2+5} ${y+6} l1 2.4 l2.4 1 l-2.4 1 l-1 2.4 l-1 -2.4 l-2.4 -1 l2.4 -1 Z" fill="#fff" opacity=".85"/><path d="M${x-sd*16.5} ${y-7} Q${x} ${y-27} ${x+sd*17} ${y-7}" fill="none" ${st} stroke-width="3"/><path d="M${x+sd*15.5} ${y-8} q${sd*5} -1 ${sd*7} -6 M${x+sd*11} ${y-16} q${sd*3} -2 ${sd*4} -7" fill="none" ${st} stroke-width="2.2"/>`;
    const ry=deadly?11:13,lidIn=deadly?2:-3;
    return (s>=4?`<ellipse cx="${x}" cy="${y}" rx="18" ry="14" fill="${glowC}" opacity=".7" filter="url(#q${u})"/>`:"")+
     `<path d="M${x-sd*15} ${y+lidIn} Q${x-sd*2} ${y-ry-2} ${x+sd*15} ${y-ry+3} Q${x+sd*16} ${y+8} ${x} ${y+ry-1} Q${x-sd*13} ${y+8} ${x-sd*15} ${y+lidIn} Z" fill="${deadly?"url(#e"+u+")":"#fff"}" ${st} stroke-width="2.6"/>`+
     (deadly?"":`<circle cx="${x+sd*1}" cy="${y+1}" r="10.5" fill="url(#e${u})"/>`)+`<ellipse cx="${x+sd*1}" cy="${y+1}" rx="${s>=4?2.4:3.4}" ry="${deadly?9:8}" fill="${DG_INK}"/><circle cx="${x+sd*1+4}" cy="${y-3}" r="${deadly?2.2:3}" fill="#fff"/>`+
     `<path d="M${x-sd*19} ${y+lidIn+(deadly?1:3)} L${x+sd*17} ${y-ry-(deadly?6:3)} L${x+sd*20} ${y-ry-(deadly?12:8)} L${x-sd*20} ${y+lidIn-(deadly?8:5)} Z" fill="${c2}" ${st} stroke-width="2.6"/>`+
     (deadly&&sd<0?`<path d="M${x-8} ${y-20} L${x+6} ${y+16}" stroke="${shade(c1,.6)}" stroke-width="3" opacity=".9"/>`:"")};
  h+=`<g class="dg-eyes">${eye(-1)}${eye(1)}</g>`;
  if(E.head)h+=armorMark(E.head,0,-33,8);
  const head=`<g transform="translate(150 ${f(hy)}) scale(${hS})">${h}</g>`;
  const pts={nose:[HP(-9,22),HP(9,22)],mouth:HP(0,fierce?46:42),neck:P(150,hy+34*hS),eyes:[HP(-21,-6),HP(21,-6)],top:HP(0,-50),hw:hS,glow:s>=5?glowC:null,s,acc:B.acc,evo:D.evo||null};
  if(o.mini)return `<svg viewBox="0 0 300 260" aria-hidden="true"><defs>${defs}${aura?`<radialGradient id="g${u}"><stop offset="0" stop-color="${sb.n>=5?dgSetOf(sb.k).c:(s>=6?"#ff3b1a":c1)}" stop-opacity=".75"/><stop offset="1" stop-color="${c1}" stop-opacity="0"/></radialGradient>`:""}</defs>${aura?`<circle cx="150" cy="132" r="112" fill="url(#g${u})"/>`:""}<g transform="translate(150 150) scale(${k}) translate(-150 -150)" stroke-width="3.4">${tail}${wing(-1)}${wing(1)}${b}${head}</g></svg>`;
  return {aura,tail:wrap(tail),wL:wrap(wing(-1)),wR:wrap(wing(1)),body:wrap(b),head:wrap(head),pts}}
function dgMini(D){return dgParts(D,{mini:1})}
const DG_ACC={
 pumpkin:`<svg viewBox="0 0 100 90"><path d="M50 4 L60 2 L56 16 Z" fill="#3a6a1a" stroke="#0d1030" stroke-width="3"/><ellipse cx="50" cy="52" rx="44" ry="34" fill="#ff7a12" stroke="#0d1030" stroke-width="4"/><path d="M30 22 Q22 52 30 82 M70 22 Q78 52 70 82 M50 18 L50 86" fill="none" stroke="#c84a00" stroke-width="3"/><path d="M28 42 L40 34 L42 48 Z M72 42 L60 34 L58 48 Z" fill="#ffe14a" stroke="#0d1030" stroke-width="2.5"/><path d="M30 60 L38 66 L44 60 L50 68 L56 60 L62 66 L70 60 Q50 80 30 60 Z" fill="#ffe14a" stroke="#0d1030" stroke-width="2.5"/><ellipse cx="34" cy="34" rx="8" ry="4" fill="#fff" opacity=".5"/></svg>`,
 crystal:`<svg viewBox="0 0 100 80"><path d="M20 78 L28 30 L36 78 Z" fill="#bff0ff" stroke="#0d1030" stroke-width="3"/><path d="M38 78 L50 4 L62 78 Z" fill="#e8fbff" stroke="#0d1030" stroke-width="3"/><path d="M64 78 L72 34 L80 78 Z" fill="#9fe6ff" stroke="#0d1030" stroke-width="3"/><path d="M50 10 L50 70" stroke="#fff" stroke-width="3" opacity=".8"/></svg>`,
 horns:`<svg viewBox="0 0 120 70"><path d="M30 68 Q8 40 20 4 Q30 40 46 60 Z" fill="#ff4fd8" stroke="#0d1030" stroke-width="3.5"/><path d="M90 68 Q112 40 100 4 Q90 40 74 60 Z" fill="#ff4fd8" stroke="#0d1030" stroke-width="3.5"/><path d="M22 14 Q26 36 38 54 M98 14 Q94 36 82 54" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/></svg>`,
 crown:`<svg viewBox="0 0 120 80"><path d="M14 72 L8 22 L36 48 L60 8 L84 48 L112 22 L106 72 Z" fill="#ffd23f" stroke="#0d1030" stroke-width="4" stroke-linejoin="round"/><circle cx="60" cy="50" r="8" fill="#ff2e63" stroke="#0d1030" stroke-width="3"/><circle cx="34" cy="60" r="5" fill="#2f9bff" stroke="#0d1030" stroke-width="2.5"/><circle cx="86" cy="60" r="5" fill="#34c759" stroke="#0d1030" stroke-width="2.5"/><path d="M24 40 L32 50" stroke="#fff" stroke-width="3" opacity=".7"/></svg>`};
/* сцена: слои + живые эффекты (дым из ноздрей, искры, горящие глаза) — только transform и opacity */
function dgStageHTML(D){const P=dgParts(D),T=P.pts,pc=a=>`left:${a[0]}%;top:${a[1]}%`;let fx="";
  if(T.s>=2)fx+=T.nose.map((n,i)=>`<i class="dgsm" style="${pc(n)};animation-delay:${i*1.3}s"></i>`).join("");
  if(T.s>=5)for(let i=0;i<7;i++)fx+=`<i class="dgem" style="left:${12+i*12}%;animation-delay:${-(i*.7).toFixed(1)}s;--dx:${(i%2?1:-1)*(8+i*3)}px"></i>`;
  if(T.glow)fx+=T.eyes.map(e=>`<i class="dgeg" style="${pc(e)};--gc:${T.glow}"></i>`).join("");
  if(T.evo==="fire")for(let i=0;i<5;i++)fx+=`<i class="dgem evf" style="left:${20+i*15}%;animation-delay:${-(i*.6).toFixed(1)}s;--dx:${(i%2?1:-1)*(6+i*3)}px"></i>`;
  if(T.evo==="ice")for(let i=0;i<6;i++)fx+=`<i class="dgsnow" style="left:${8+i*16}%;animation-delay:${-(i*.9).toFixed(1)}s">❄</i>`;
  if(T.evo==="storm")fx+=`<i class="dgbolt" style="left:16%">⚡</i><i class="dgbolt b2" style="left:78%">⚡</i>`;
  if(T.acc)fx+=`<div class="dgacc a-${T.acc}" style="${pc(T.top)};--hw:${T.hw}">${DG_ACC[T.acc]||""}</div>`;
  const gs=(D.sock||[]).filter(Boolean),gc=gs.map(g=>DG_GEM[g.replace(/\d$/,"")].c),gt=gs.reduce((m,g)=>Math.max(m,+g.slice(-1)),0);
  const gem=gs.length?`<div class="dggl t${gt}" style="--g1:${gc[0]};--g2:${gc[1]||gc[0]};--g3:${gc[2]||gc[0]}"></div>`:"",gemIc=gs.length?`<i class="dggi" style="left:${T.neck[0]}%;top:${T.neck[1]+6}%">${dgGemSVG(gs[0],22)}</i>`+Array.from({length:3+gt*2},(_,i)=>`<i class="dgsp" style="left:${10+((i*37)%80)}%;top:${15+((i*53)%60)}%;animation-delay:${-(i*.45).toFixed(2)}s;--sc:${gc[i%gc.length]}"></i>`).join(""):"";
  return `<div class="dgf s${T.s}${gs.length?" gem":""}" data-mouth="${T.mouth.join(",")}">${gem}${gemIc}${P.aura?`<div class="dgl dga">${P.aura}</div>`:""}<div class="dgl dgt">${P.tail}</div><div class="dgl dgwl">${P.wL}</div><div class="dgl dgwr">${P.wR}</div><div class="dgl dgb">${P.body}</div><div class="dgl dghd" style="transform-origin:${T.neck[0]}% ${T.neck[1]}%">${P.head}<div class="dgfx">${fx}</div></div></div>`}
/* огонь по тапу: детёныш пыхтит облачком, взрослый выдыхает пламя */
function dgBreath(){const f=document.querySelector("#dg-stage .dgf");if(!f)return;const m=(f.dataset.mouth||"50,50").split(",").map(Number),s=+(f.className.match(/s(\d)/)||[0,0])[1];
  const e=document.createElement("i");e.className=s>=3?"dgfire":"dgpuff";e.style.left=m[0]+"%";e.style.top=m[1]+"%";f.querySelector(".dghd").appendChild(e);setTimeout(()=>e.remove(),s>=3?900:1100)}
/* ---------- иконки снаряжения ---------- */
function dgItemArt(it){
 const set=DG_SET.find(x=>x.k===it.t),slot=DG_SLOT.find(x=>x.k===it.s);
 if(!set||!slot)return dgItemSVG(it);
 return '<img class="dg-item-art" src="assets/dragon/equipment/'+set.k+'/'+slot.k+'.webp" alt="" loading="lazy" decoding="async">';
}
function dgItemSVG(it){const c=dgSetOf(it.t).c,r=DG_R[it.r].c,id="di"+(++dgUid),st=`stroke="${DG_INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const sh={head:`<path d="M10 40 Q10 14 32 12 Q54 14 54 40 Q44 34 32 34 Q20 34 10 40 Z" fill="url(#${id})" ${st}/><path d="M24 14 L32 2 L40 14 Z" fill="${r}" ${st}/><path d="M12 38 Q32 28 52 38" fill="none" stroke="${r}" stroke-width="3"/>`,
   body:`<path d="M14 14 Q32 6 50 14 L48 44 Q32 58 16 44 Z" fill="url(#${id})" ${st}/><path d="M18 26 Q32 20 46 26 M19 36 Q32 30 45 36" fill="none" stroke="${r}" stroke-width="3"/><circle cx="32" cy="46" r="3" fill="${r}"/>`,
   wings:`<path d="M54 50 L40 18 L14 6 Q14 20 4 24 Q12 32 4 42 Q16 44 16 54 Q30 50 40 58 Z" fill="url(#${id})" ${st}/><path d="M54 50 L40 18 L14 6" fill="none" stroke="${r}" stroke-width="4"/>`,
   claws:`<path d="M12 50 Q14 22 22 10 Q24 30 20 50 Z M28 52 Q30 20 38 6 Q40 30 36 52 Z M44 50 Q46 24 54 14 Q54 32 52 50 Z" fill="url(#${id})" ${st}/><path d="M8 52 H58" stroke="${r}" stroke-width="5" stroke-linecap="round"/>`,
   amul:`<path d="M14 8 Q32 34 50 8" fill="none" stroke="#e8b33a" stroke-width="4"/><path d="M32 22 L46 38 L32 58 L18 38 Z" fill="url(#${id})" ${st}/><path d="M32 30 L39 38 L32 48 L25 38 Z" fill="${r}"/><circle cx="29" cy="34" r="2.4" fill="#fff"/>`}[it.s]||"";
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(c,.35)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${shade(c,-.45)}"/></linearGradient></defs>${sh}</svg>`}
function dgItemTile(it,o){o=o||{};const D=dgOf(),on=D&&D.eq&&D.eq[it.s]===it.id;return `<button type="button" class="dgi r${it.r}${on?" on":""}${o.sel?" sel":""}" data-it="${it.id}" style="--rc:${DG_R[it.r].c}">${dgItemArt(it)}${it.lv?`<em>+${it.lv}</em>`:""}${on?'<i class="dgi-on">✓</i>':""}<small>${dgFmt(dgItemPow(it))}</small></button>`}
/* ---------- тайное яйцо ---------- */
function dgEggSVG(fr){const cr=["M100 18 L94 44 L108 60 L96 84 L104 98","M34 128 L58 132 L54 150 L78 160 L74 176","M166 112 L144 124 L152 142 L128 152 L134 168"];
  return `<svg viewBox="0 0 200 240" aria-hidden="true"><defs><radialGradient id="dgeg" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#6a4ac0"/><stop offset=".55" stop-color="#2a1a5a"/><stop offset="1" stop-color="#0d0828"/></radialGradient></defs>
   <path d="M100 14 C150 14 178 96 178 148 C178 200 142 228 100 228 C58 228 22 200 22 148 C22 96 50 14 100 14 Z" fill="url(#dgeg)" stroke="${DG_INK}" stroke-width="5"/>
   <g fill="#7a5ad8" opacity=".55"><ellipse cx="64" cy="96" rx="12" ry="16"/><ellipse cx="136" cy="74" rx="9" ry="12"/><ellipse cx="128" cy="186" rx="14" ry="11"/><ellipse cx="70" cy="190" rx="8" ry="10"/><ellipse cx="150" cy="140" rx="7" ry="9"/></g>
   <g fill="none" stroke="#7cf7ff" stroke-width="2.4" opacity=".75"><path d="M94 120 l6 -10 l6 10 l-6 10 Z"/><path d="M58 150 q8 -8 16 0"/><path d="M128 100 l8 0 l-4 8 Z"/><circle cx="104" cy="168" r="6"/></g>
   ${cr.map((d,i)=>i<fr?`<path d="${d}" fill="none" stroke="#ffb84d" stroke-width="7" opacity=".55"/><path d="${d}" fill="none" stroke="#fff6c8" stroke-width="3"/>`:"").join("")}
   <ellipse cx="70" cy="70" rx="16" ry="26" fill="#fff" opacity=".18" transform="rotate(-20 70 70)"/></svg>`}
function dgFr(){return Math.min(DG.fr,(S&&S.dgFr)||0)}
function dgEggHTML(){const fr=dgFr(),ready=fr>=DG.fr||(S&&S.admin)||!!(S&&S.dgStory);
  return `<div class="dge${ready?" ready":""}"><div class="dge-st"><div class="dge-glow"></div><div class="dge-egg">${dgEggSVG(ready?3:fr)}</div><i class="dge-q q1">?</i><i class="dge-q q2">?</i><i class="dge-q q3">?</i></div>
   <h2>Тайное яйцо</h2><p class="dge-lore">${ready?"Оно треснуло и дрожит… Внутри кто-то ждёт тебя. Разбей скорлупу!":"Его нашли в руинах древнего храма. Внутри что-то дышит и греется… Говорят, тот, кто разбудит яйцо, получит силу, которая <b>перевернёт всю игру</b>."}</p>
   ${DG.fr?`<div class="dge-prog"><div class="dge-ph"><b>Тепло друзей</b><span>${fr} из ${DG.fr}</span></div><div class="dge-sl">${[0,1,2].map(i=>`<div class="${i<fr?"on":""}"><i>${i<fr?"🔥":"❔"}</i><small>${i<fr?"друг согрел":"ждёт друга"}</small></div>`).join("")}</div>
    <small>Яйцо просыпается только от тепла друзей. Пригласи ${DG.fr} новых друзей по своей ссылке — друг считается, если пришёл после появления яйца (с 28 октября) и сделал ${DG.frSpins} прокруток.</small></div>`:""}
   <button type="button" class="craftbtn dge-go" id="dge-go">${ready?"🔨 Разбить скорлупу!":"👥 Позвать друзей"}</button>
   ${ready?"":`<div class="dge-or"><span>или</span></div><div class="dge-sty"><b>📸 Выложи историю — и яйцо треснет сразу!</b><small>История с игрой в Telegram или Instagram со ссылкой на бота. Не удаляй её 24 часа.</small>
    <div class="dge-sb">${tg&&tg.shareToStory?'<button type="button" class="craftbtn" id="dgs-tg">📲 Выложить в Telegram</button>':''}<button type="button" class="mini2" id="dgs-dl">⬇️ Фото для Instagram</button></div>
    <div class="dge-sl2"><code id="dgs-link"></code><button type="button" class="mini2" id="dgs-cp">Копировать ссылку</button></div>
    <input id="dgs-tgn" placeholder="Твой ник в Telegram (если там)" maxlength="40"><input id="dgs-ign" placeholder="Твой ник в Instagram (если там)" maxlength="60">
    <button type="button" class="craftbtn dgs-ok" id="dgs-ok">✅ Я выложил историю</button></div>`}
   <div class="dge-tz"><div><i>⚔️</i><b>???</b><small>изменит твои бои</small></div><div><i>🎴</i><b>???</b><small>каждый день</small></div><div><i>👑</i><b>???</b><small>чем будут хвастаться</small></div><div><i>🌱</i><b>???</b><small>растёт вместе с тобой</small></div></div></div>`}
/* ---------- главный экран дракона ---------- */
function dgInfo(D){const now=NOW(),s=dgStage(dgLvS(D)),sat=dgSat(D,now),pw=dgPower(D),bon=dgBonus(S,now),g=DG_STAGE[s].gift;dgDay(D,now);
  return {s,sat,pw,bon,g,giftOk:g>0&&!D.gift&&sat>=DG.hungry,nestOk:!D.nest&&D.fd>=1&&(D.tp||0)>=DG.nestTaps,hungry:sat<DG.hungry,cur:dgCum(D.lv),next:dgCum(D.lv+1)}}
function dgTile(){if(!S)return null;const D=dgOf();if(!D){const fr=dgFr(),r=fr>=DG.fr||!!S.dgStory;return {ic:"🥚",n:"Тайное яйцо",s:r?"оно треснуло! загляни":"разбуди его: "+fr+"/"+DG.fr+" друзей",dot:r?1:0,c:["#2a1a5a","#7a5ad8"],cls:"egg"}}
  const I=dgInfo(D);return {ic:"🐉",n:D.name||dgBr(D).n+" дракон",s:I.hungry?"🍖 голоден — покорми!":I.giftOk?"🎁 принёс "+I.g+" 🎴":I.nestOk?"🪺 в гнезде чешуя":"ур. "+D.lv+" · мощь "+dgFmt(I.pw),dot:I.hungry||I.giftOk||I.nestOk?1:0,c:[dgBr(D).c[2],dgBr(D).c[0]]}}
function dgNav(){const D=dgOf(),i=$("tab-dragon-i"),t=$("tab-dragon-t"),d=$("dg-dot");if(!i)return;i.textContent=D?"🐉":"🥚";t.textContent="Дракон";const T=dgTile();if(d)d.hidden=!(T&&T.dot)}
function renderDragon(){const R=$("dg-root");if(!R||!S)return;dgNav();if($("sec-dragon").hidden)return;const D=dgOf();
  if(!D){const k="egg"+dgFr()+(S.admin?1:0)+(S.dgStory?1:0);if(dgKey!==k){dgKey=k;R.innerHTML=dgEggHTML();$("dge-go").onclick=dgEggGo;dgStoryBind();try{dgEggEnhance()}catch(e){console.error(e)}}return}
  const I=dgInfo(D),B=dgLook(D),kk="dg"+D.b+"_"+(D.skin||"")+(D.evo||"")+(D.sock||[]).join(",")+"_"+I.s+"_"+JSON.stringify(D.eq||{})+"_"+dgEq(D).map(x=>x.lv).join(",");
  if(dgKey!==kk||!$("dg-stage")){dgKey=kk;R.innerHTML=`<div class="dgm" style="--c0:${B.c[0]};--c1:${B.c[1]};--c2:${B.c[2]}">
    <div class="dgh"><div class="dgh-l"><button type="button" class="dgn" id="dg-name"></button><span class="dgst" id="dg-st"></span></div><div class="dgh-p"><small>мощь</small><b id="dg-pow"></b></div></div>
    <div class="dglv"><b id="dg-lv"></b><div class="dgbar"><i id="dg-xp"></i></div><small id="dg-xpt"></small></div>
    <div class="dgstage" id="dg-stage"><div class="dgbg" id="dg-bg">${dgBgArt(dgBgGet())}</div>${dgStageHTML(D)}<div class="dghs" id="dg-hs"></div><div class="dgtip" id="dg-tip">Погладь меня! 💜</div><div class="dgmood" id="dg-mood"></div><div class="dgzz" id="dg-zz">Z<i>z</i><b>z</b></div><div class="dgaway" id="dg-away"></div></div><div id="dg-morn"></div><div class="dgexp" id="dg-exp"></div>
    <div class="dgsat"><div><span>🍖 Сытость</span><b id="dg-satn"></b></div><div class="dgbar sat"><i id="dg-sat"></i></div><div><span>💜 Ласка сегодня</span><b id="dg-tp"></b></div></div>
    <div class="dgact"><button type="button" id="dg-feed"><i>🍖</i><b>Покормить</b><small id="dg-feed-t"></small></button><button type="button" id="dg-gift"><i>🎁</i><b>Дар дракона</b><small id="dg-gift-t"></small></button><button type="button" id="dg-nest"><i>🪺</i><b>Гнездо</b><small id="dg-nest-t"></small></button></div>
    <div class="dgbuff" id="dg-buff"></div>
    <div id="dg-evo"></div><div class="dgseg six" id="dg-seg"><button type="button" data-d="arena">⚔️ Арена</button><button type="button" data-d="gear">🛡 Вещи</button><button type="button" data-d="gem">💎 Гемы</button><button type="button" data-d="skin">🎨 Облики</button><button type="button" data-d="bg">🏞 Фоны</button><button type="button" data-d="breeds">🐉 Породы</button><button type="button" data-d="chest">🎁 Сундуки</button><button type="button" data-d="mkt">🛒 Рынок</button><button type="button" data-d="top">🏆 Топ</button><button type="button" data-d="how">📜 Рост</button></div>
    <div id="dg-sub"></div>
    <button type="button" class="craftbtn dgbrag" id="dg-brag">📣 Похвастаться драконом</button></div>`;
    $("dg-stage").onclick=dgPet;$("dg-name").onclick=dgRename;$("dg-feed").onclick=dgFeedSheet;$("dg-gift").onclick=dgGift;$("dg-nest").onclick=dgNest;$("dg-brag").onclick=dgBrag;
    $("dg-seg").onclick=e=>{const b=e.target.closest("[data-d]");if(!b)return;dgSub=b.dataset.d;dgSubDraw();hap("light")};
    $("dg-sub").onclick=dgSubClick;dgSubDraw();dgEvoDraw()}
  dgUpd(D,I)}
function dgUpd(D,I){I=I||dgInfo(D);const B=dgBr(D);
  $("dg-name").textContent=(D.name||"Назови дракона")+" ✏️";$("dg-st").innerHTML=DG_STAGE[I.s].n+' · <span style="color:'+DG_R[B.r].c+'">'+B.n+'</span> <em>'+DG_BR_R[B.r]+'</em>';
  $("dg-pow").textContent=dgFmt(I.pw);$("dg-lv").textContent=D.lv>=DG.max?"Ур. "+DG.max+" · МАКС":"Ур. "+D.lv;
  const pc=D.lv>=DG.max?1:(D.xp-I.cur)/Math.max(1,I.next-I.cur);$("dg-xp").style.transform="scaleX("+Math.max(0,Math.min(1,pc))+")";
  $("dg-xpt").textContent=D.lv>=DG.max?dgFmt(D.xp)+" опыта":dgFmt(D.xp-I.cur)+" / "+dgFmt(I.next-I.cur)+" опыта";
  $("dg-satn").textContent=Math.round(I.sat)+"%";$("dg-sat").style.transform="scaleX("+(I.sat/100)+")";$("dg-sat").parentNode.classList.toggle("low",I.hungry);
  $("dg-tp").textContent=Math.min(DG.tapCap,(D.tp||0)+dgPend)+" / "+DG.tapCap;
  $("dg-feed-t").textContent=(D.fd||0)+" / "+DG.feedMax+" сегодня";$("dg-feed").classList.toggle("hot",I.hungry);
  $("dg-gift-t").textContent=I.g?(D.gift?"завтра снова":"+"+I.g+" 🎴"):"с 10 уровня";$("dg-gift").classList.toggle("hot",I.giftOk);$("dg-gift").classList.toggle("off",!I.g||!!D.gift);
  $("dg-nest-t").textContent=D.nest?"завтра снова":I.nestOk?"чешуя ждёт!":"корм + "+DG.nestTaps+" 💜";$("dg-nest").classList.toggle("hot",I.nestOk);$("dg-nest").classList.toggle("off",!!D.nest);
  $("dg-buff").innerHTML='<div><i>⚔️</i><span>+'+Math.round(I.bon*1000)/10+'%</span><small>сила в боях и завоевании</small></div><div><i>🛡</i><span>+'+dgFmt(Math.round(I.pw*.4*(I.hungry?.5:1)))+'</span><small>урона клан-боссу</small></div><div><i>🎴</i><span>+'+I.g+'</span><small>прокруток в день</small></div>'+(I.hungry?'<p class="dgwarn">Дракон голоден: вся сила в 2 раза меньше. Покорми его!</p>':'');
  try{dgLive(D,I)}catch(e){console.error(e)}
  document.querySelectorAll("#dg-seg [data-d]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.d===dgSub))}
/* ---------- ласка: тапы копятся и уходят на сервер пачкой ---------- */
function dgPet(e){const D=dgOf();if(!D)return;if(dgAway(D,NOW())){toast("Дракон в походе 🧭 — погладишь, когда вернётся");return}if((D.tp||0)+dgPend>=DG.tapCap){toast("Дракон довольно мурчит — на сегодня ласки хватит 💜");return}
  dgPend++;hap("light");const st=$("dg-stage"),f=st.querySelector(".dgf");if(f){f.classList.remove("hop");void f.offsetWidth;f.classList.add("hop")}if(dgPend%4===1)dgBreath();
  if(dgHearts<6){dgHearts++;const r=st.getBoundingClientRect(),h=document.createElement("span");h.className="dgh1";h.textContent=Math.random()<.3?"✨":"💜";h.style.left=((e&&e.clientX?e.clientX-r.left:r.width/2)-10)+"px";h.style.top=((e&&e.clientY?e.clientY-r.top:r.height/2)-14)+"px";h.style.setProperty("--dx",(Math.random()*40-20)+"px");$("dg-hs").appendChild(h);setTimeout(()=>{h.remove();dgHearts--},900)}
  try{sfx.tick(Math.random()<.5)}catch(x){}$("dg-tp").textContent=Math.min(DG.tapCap,(D.tp||0)+dgPend)+" / "+DG.tapCap;
  clearTimeout(dgFlushT);dgFlushT=setTimeout(dgFlush,1100)}
async function dgFlush(){if(dgBusy||dgPend<1)return;dgBusy=true;const n=dgPend;dgPend=0;const r=await act("dg_tap",{n});dgBusy=false;if(r&&r.xp){const D=dgOf();if(D)dgUpd(D)}if(dgPend)dgFlushT=setTimeout(dgFlush,600)}
/* ---------- кормление, дар, гнездо ---------- */
function dgFeedSheet(){const D=dgOf();if(!D)return;const m=$("modal"),sh=$("msheet"),V=campView();m.hidden=false;
  const row=(k,price,can)=>{const F=DG_FOOD[k];return `<button type="button" class="dgfd" data-f="${k}"${can?"":" disabled"}><i>${F.ic}</i><span><b>${F.n}</b><small>+${F.sat}% сытости · +${dgFmt(F.xp)} опыта</small></span><em>${price}</em></button>`};
  sh.innerHTML='<div class="box nickbox dgfeed"><h3>🍖 Покормить дракона</h3><p>Сытый дракон сильнее и быстрее растёт. Кормить можно '+DG.feedMax+' раз в день (сегодня: '+(D.fd||0)+').</p>'+
   row("meat",dgFmt(DG_FOOD.meat.runes)+" 💠",V.runes>=DG_FOOD.meat.runes)+row("fish",fmtC(DG_FOOD.fish.cash),S.cash>=DG_FOOD.fish.cash)+row("apple",(D.ap||0)+" шт.",(D.ap||0)>0)+
   '<button type="button" class="linkbtn" id="dgf-ap">🍏 Купить 3 золотых яблока · ⭐ '+DG_SHOP.apple.stars+'</button><button type="button" class="ghost" id="dgf-x">Закрыть</button></div>';
  sh.querySelectorAll("[data-f]").forEach(b=>b.onclick=async()=>{b.disabled=true;const r=await act("dg_feed",{k:b.dataset.f});if(!r){b.disabled=false;return}closeModal();sfx.coin();hapN("success");toast(DG_FOOD[b.dataset.f].ic+" Ням! +"+dgFmt(r.xp)+" опыта · сытость "+r.sat+"%");renderAll()});
  $("dgf-ap").onclick=()=>{closeModal();buyItem({item:"dg",k:"apple"})};$("dgf-x").onclick=closeModal}
async function dgGift(){const D=dgOf();if(!D)return;const I=dgInfo(D);if(!I.g){toast("Дракон начнёт приносить прокрутки с 10 уровня (Юный дракон)");return}if(D.gift){toast("Дар уже получен. Завтра дракон принесёт снова");return}
  const r=await act("dg_gift");if(!r)return;sfx.fanfare();hapN("success");dgFly("🎴 +"+r.sp);toast("🐉 Дракон принёс "+r.sp+" прокрутк"+(r.sp===1?"у":r.sp<5?"и":"")+"!");renderAll()}
async function dgNest(){const D=dgOf();if(!D)return;if(D.nest){toast("Гнездо уже собрано. Завтра там снова будет чешуя");return}
  const r=await act("dg_nest");if(!r)return;sfx.coin();hapN("success");dgFly(DG_SCI+" +"+r.sh);toast("🪺 В гнезде "+r.sh+" чешуи! На неё открываются сундуки со снаряжением");renderAll()}
function dgFly(t){const st=$("dg-stage");if(!st)return;const h=document.createElement("span");h.className="dgfly";h.innerHTML=t;st.appendChild(h);setTimeout(()=>h.remove(),1400)}
/* ---------- вкладки: снаряжение, сундуки, топ, рост ---------- */
let dgInvSort="r";
/* 15.12: рынок вещей дракона и сброс уровня */
let dgmD=null;async function dgmLoad(){const r=await act("dgm_get");if(r){dgmD=r;if(dgSub==="mkt")dgSubDraw()}}
function dgmHTML(D){if(!ONLINE)return '<p class="cln">Рынок работает в игре через Telegram</p>';if(!dgmD){dgmLoad();return '<p class="cln">Загружаю рынок…</p>'}
  const L=dgmD.lots||[],mine=L.filter(x=>x.mine),other=L.filter(x=>!x.mine);
  const row=x=>'<div class="dgm-r"><div class="dgm-i">'+dgItemTile(Object.assign({},x.item,{id:-1}))+'</div><div class="dgm-t"><b style="color:'+DG_R[x.item.r].c+'">'+dgItemName(x.item)+(x.item.lv?' +'+x.item.lv:'')+'</b><small>'+DG_R[x.item.r].n+' · мощь '+dgFmt(dgItemPow(x.item))+' · '+(x.mine?'твой лот':dgEsc(x.name))+'</small></div>'+
    (x.mine?'<button type="button" class="mini2" data-mcan="'+x.id+'">Снять</button>':'<button type="button" class="craftbtn" data-mbuy="'+x.id+'"'+((S.cash||0)<x.price?' disabled':'')+'>'+fmtN(x.price)+' 🪙</button>')+'</div>';
  const SW=dgmD.swaps||[],swIn=SW.filter(x=>!x.mine),swOut=SW.filter(x=>x.mine);
  const swHTML=(swIn.length?'<h4>🔄 Тебе предлагают обмен</h4>'+swIn.map(x=>'<div class="dgm-r"><div class="dgm-i">'+dgItemTile(Object.assign({},x.item,{id:-1}))+'</div><div class="dgm-t"><b style="color:'+DG_R[x.item.r].c+'">'+dgItemName(x.item)+'</b><small>от '+dgEsc(x.from)+' · выбери свою вещь в ответ</small></div><button type="button" class="mini2" data-swok="'+x.id+'">Ответить</button><button type="button" class="mini2" data-swno="'+x.id+'">✕</button></div>').join(""):'')+
    (swOut.length?'<h4>🔄 Мои предложения</h4>'+swOut.map(x=>'<div class="dgm-r"><div class="dgm-t"><b>'+dgItemName(x.item)+'</b><small>для '+dgEsc(x.to)+' · ждёт ответа</small></div><button type="button" class="mini2" data-swno="'+x.id+'">Отменить</button></div>').join(""):'');
  return swHTML+'<p class="cln">Продавай, покупай, дари и меняйся вещами дракона. Выставить вещь — открой её в «Вещах». Комиссия рынка 8%, до 5 лотов.</p>'+(mine.length?'<h4>Мои лоты</h4>'+mine.map(row).join(""):'')+'<h4>На продаже</h4>'+(other.length?other.map(row).join(""):'<p class="cln">Пока пусто — стань первым продавцом!</p>')+'<button type="button" class="mini2" data-mref="1">🔄 Обновить</button>'}
const dgEsc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function dgRitHTML(D){const m=new Date(NOW()+3*36e5).toISOString().slice(0,7),done=D.ritM===m,r0=(DG_BREED[D.b]||{}).r|0;
  return '<div class="dgrb"><b>🔮 Ритуал перерождения за игровые ресурсы</b><small>Раз в месяц · '+DG_RIT.sh+' чешуи + '+fmtN(DG_RIT.cash)+' 🪙 · порода не хуже текущей · шанс на более редкую: <b>'+(r0>=4?'уже мифическая':Math.round(dgRitUp(D)*100)+'%')+'</b> (каждая неудача +10%). Уровень, вещи и гемы остаются.</small>'+(done?'<small>✅ В этом месяце уже был</small>':'<button type="button" class="craftbtn" data-rit="1">🔮 Провести ритуал</button>')+'</div>'}
function dgRbHTML(D){const rb=D.rb|0;if(rb>=DG_RB.max)return '<div class="dgrb"><b>🔁 Сбросов: '+rb+' из '+DG_RB.max+'</b> · +'+rb*DG_RB.add+' уровней силы навсегда</div>';
  return '<div class="dgrb"><b>🔁 Сброс уровня'+(rb?' · сбросов '+rb+' из '+DG_RB.max:'')+'</b><small>На '+DG_RB.need+' уровне дракона можно сбросить уровень до 1 и качать заново. Вещи, гемы, порода и облик остаются, а сила навсегда +'+DG_RB.add+' уровней за каждый сброс'+(rb?' (сейчас +'+rb*DG_RB.add+')':'')+'.</small>'+((D.lv|0)>=DG_RB.need?'<button type="button" class="craftbtn" data-dgrb="1">🔁 Сбросить уровень</button>':'')+'</div>'}
function dgSubDraw(){const el=$("dg-sub"),D=dgOf();if(!el||!D)return;document.querySelectorAll("#dg-seg [data-d]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.d===dgSub));
  if(dgSub==="mkt"){el.innerHTML=dgmHTML(D);return}
  if(dgSub==="gear"){const eq=dgEq(D),sb=dgSetBonus(eq),inv=(D.inv||[]).slice().sort((a,b)=>dgInvSort==="r"?(b.r-a.r||b.lv-a.lv||dgItemPow(b)-dgItemPow(a)):(a.s<b.s?-1:a.s>b.s?1:b.r-a.r));
    const low=inv.filter(it=>it.r<=1&&!Object.values(D.eq||{}).includes(it.id));
    el.innerHTML=dgRbHTML(D)+dgRitHTML(D)+'<div class="dgrb"><b>✨ Осколки редких вещей: '+(D.shd|0)+' / '+DG_SHD+'</b><small>Королевский сундук — 1, Звёздный — 2, Божественный — 5. '+DG_SHD+' осколков = мифическая вещь любого слота и комплекта на выбор.</small>'+((D.shd|0)>=DG_SHD?'<button type="button" class="craftbtn" data-shd="1">✨ Собрать мифическую вещь</button>':'')+'</div><div class="dgslots">'+DG_SLOT.map(S2=>{const it=eq.find(x=>x.s===S2.k);return '<div class="dgsl">'+(it?dgItemTile(it):'<div class="dgi empty"><i>'+S2.ic+'</i></div>')+'<small>'+S2.n+'</small></div>'}).join("")+'</div>'+
     '<div class="dgset'+(sb.b?" on":"")+'">'+(sb.k?dgSetOf(sb.k).ic+' Комплект '+dgSetOf(sb.k).n+': <b>'+sb.n+'/5</b> · '+(sb.n>=5?'<b>+25% мощи и сияние!</b>':sb.n>=3?'<b>+10% мощи</b> (5/5 — +25% и сияние)':'3 предмета — +10%, 5 — +25% и сияние'):'Надень 3 предмета одного комплекта — +10% мощи, 5 — +25% и сияние')+'</div>'+
     '<div class="dginvh"><b>Сумка '+inv.length+'/'+DG.invMax+'</b><span>'+DG_SCI+' '+dgFmt(D.sh||0)+'</span><button type="button" class="mini2" data-sort="1">'+(dgInvSort==="r"?"по редкости":"по слоту")+'</button></div>'+
     (inv.length?'<div class="dginv">'+inv.map(it=>dgItemTile(it)).join("")+'</div>':'')+'<button type="button" class="craftbtn dggo" data-goch="1">🎁 Где взять вещи? Открыть сундуки'+((D.sh||0)>=DG_CHEST.nest.sh?' · хватает '+DG_SCI+' на сундук!':'')+'</button>'+
     (low.length?'<button type="button" class="craftbtn ghost dgdis" data-disall="1">♻️ Разобрать обычные и редкие ('+low.length+') → '+DG_SCI+' '+dgFmt(low.reduce((a,it)=>a+Math.round(DG_R[it.r].dis*(1+.5*(it.lv||0))),0))+'</button>':'')}
  else if(dgSub==="chest"){const ch=k=>{const K=DG_CHEST[k];const can=K.sh?(D.sh||0)>=K.sh:1;return '<div class="dgch '+k+'"><div class="dgch-i">'+chestSVG("dg_"+k,78)+'</div><div><h4>'+K.n+'</h4><p>'+K.p.map((p,r)=>p?'<span style="color:'+DG_R[r].c+'">'+DG_R[r].n+' '+(DG_R[r].one?"1 к "+DG_R[r].one.toLocaleString("ru"):String(Math.round(p*100)/100).replace(".",",")+"%")+'</span>':"").filter(Boolean).join(" · ")+(K.bonus?' · <b>+'+K.bonus+' '+DG_SCI+'</b>':'')+'</p><button type="button" class="buy" data-ch="'+k+'"'+(can?"":" disabled")+'>'+(K.sh?DG_SCI+" "+K.sh:"⭐ "+K.stars)+'</button></div></div>'};
    el.innerHTML='<div class="dgshb">'+DG_SCI+' Чешуя: <b>'+dgFmt(D.sh||0)+'</b><small>гнездо каждый день, победы в боях (+'+DG.winSh+'), завоевание (+'+DG.conqSh+'), разбор снаряжения. А в таверне иногда выпадают вещи и яблоки 🍏</small></div>'+ch("nest")+ch("royal")+'<div class="ghd">⭐ Сокровища за звёзды</div>'+ch("star")+ch("div")+
     '<div class="dgch apple"><div class="dgch-i big">🍏</div><div><h4>'+DG_SHOP.apple.n+'</h4><p>Каждое: +2 500 опыта и полная сытость. У тебя: '+(D.ap||0)+'</p><button type="button" class="buy" data-shop="apple">⭐ '+DG_SHOP.apple.stars+'</button></div></div>'+
     '<div class="dgch reborn"><div class="dgch-i big">🔮</div><div><h4>'+DG_SHOP.reborn.n+'</h4><p>Дракон перерождается в новую породу — только редкая или выше: '+DG_REB_P.map((p,r)=>p?DG_BR_R[r].toLowerCase()+" "+p+"%":"").filter(Boolean).join(", ")+'. Уровень и снаряжение остаются.</p><button type="button" class="buy" data-shop="reborn">⭐ '+DG_SHOP.reborn.stars+'</button></div></div>'}
  else if(dgSub==="skin"){el.innerHTML=dgSkinHTML()}
  else if(dgSub==="bg"){el.innerHTML=dgBgHTML()}
  else if(dgSub==="breeds"){
    el.innerHTML='<div class="dg-breed-gallery">'+DG_BREED.map(b=>
      '<figure><img src="assets/dragon/dragons/'+b.k+'.webp" alt="" loading="lazy" decoding="async"><figcaption>'+b.n+'</figcaption></figure>').join("")+'</div>';
  }
  else if(dgSub==="gem"){el.innerHTML=dgGemHTML()}
  else if(dgSub==="arena"&&ONLINE&&!window.DGA_OLD){el.innerHTML='<button type="button" class="ar-ent" data-aropen="1"><img src="assets/dragon/dragons/fire.webp" alt="" width="64" height="64" loading="lazy"><span><b>Арена драконов</b><small>Бои по ходам, лиги и сундук недели</small></span><u>Войти</u></button>'}
  else if(dgSub==="arena"){el.innerHTML='<div id="dga-root">'+(dgaD?dgaHTML():'<p class="cln">Загружаю арену…</p>')+'</div>';dgaLoad()}
  else if(dgSub==="top"){el.innerHTML='<div class="dgtop" id="dg-top">'+(dgTopD?dgTopHTML():'<p class="cln">Загружаю…</p>')+'</div>';if(ONLINE)act("dg_top").then(r=>{if(!r)return;dgTopD=r;const t=$("dg-top");if(t&&dgSub==="top"){t.innerHTML=dgTopHTML();hydrateDgTop()}});else{dgTopD={list:[{uid:S.uid,name:S.name,pow:dgPower(D),lv:D.lv,b:D.b,dn:D.name,me:1,eq:[]}],place:1,total:1};el.querySelector("#dg-top").innerHTML=dgTopHTML()}}
  else{el.innerHTML='<div class="dghow"><h4>Стадии</h4>'+DG_STAGE.map((T,i)=>'<div class="dgstg'+(dgStage(dgLvS(D))>=i?" on":"")+'"><b>'+T.n+'</b><span>с '+T.lv+' ур.</span><em>'+(T.gift?"🎴 +"+T.gift+" в день":"—")+'</em></div>').join("")+
    '<h4>Откуда опыт</h4><ul><li>💜 Ласка: +1 за каждое касание (до '+DG.tapCap+' в день)</li><li>🍖 Кормление: +60 (до '+DG.feedMax+' раз в день), 🍏 золотое яблоко: +2 500</li><li>⚔️ Победа в бою: +'+DG.winXp+' и +'+DG.winSh+' '+DG_SCI+' (до '+DG.winCap+' побед в день)</li><li>🗺 Новая точка завоевания: +'+DG.conqXp+' и +'+DG.conqSh+' '+DG_SCI+'</li><li>✅ Задание дня: +'+DG.taskXp+'</li><li>🎴 Каждая прокрутка: +'+DG.spinXp+'</li><li>🎲 Таверна: с маленьким шансом выпадает вещь для дракона или золотое яблоко</li></ul>'+
    '<h4>Что даёт дракон</h4><ul><li>⚔️ Сила в боях и завоевании: до +20% (растёт с мощью)</li><li>🛡 Бьёт кланового босса вместе с тобой</li><li>🎴 С 10 уровня каждый день приносит прокрутки</li><li>👑 Порода, снаряжение и сияние — видно в топе драконов</li></ul><p class="cln">Голодный дракон (сытость ниже '+DG.hungry+'%) отдаёт только половину силы и опыта. Сытость падает на '+DG.satH+'% в час.</p></div>'}}
function dgTopHTML(){const T=dgTopD;if(!T||!T.list.length)return '<p class="cln">Пока ни у кого нет дракона. Ты можешь стать первым!</p>';
  return (T.place?'<div class="dgtme">Твоё место: <b>'+T.place+'</b> из '+T.total+'</div>':'')+T.list.map((r,i)=>'<button type="button" class="dgtr'+(r.me?" me":"")+'" data-view="'+r.uid+'"><b class="pl">'+(i<3?["🥇","🥈","🥉"][i]:i+1)+'</b><span class="dgtm" data-mini="'+i+'"></span><span class="nm"><b>'+escH(r.dn||DG_BREED[r.b].n+" дракон")+'</b><small>'+escH(r.name)+' · ур. '+r.lv+' · <i style="color:'+DG_R[DG_BREED[r.b].r].c+'">'+DG_BREED[r.b].n+'</i></small></span><em>'+dgFmt(r.pow)+'</em></button>').join("")}
function hydrateDgTop(){const T=dgTopD;if(!T)return;document.querySelectorAll("#dg-top [data-mini]").forEach(e=>{const i=+e.dataset.mini;if(i>14){e.textContent="🐉";return}const r=T.list[i];const D={b:r.b,lv:r.lv,skin:r.skin||null,evo:r.evo||null,inv:(r.eq||[]).map((x,j)=>({id:j+1,s:x.s,r:x.r,t:x.t,lv:0})),eq:{}};D.inv.forEach(x=>D.eq[x.s]=x.id);e.innerHTML=dgMini(D)})}
async function dgSubClick(e){const D=dgOf();if(!D)return;const t=e.target.closest("button");if(!t||t.disabled)return;
  if(t.dataset.sort){dgInvSort=dgInvSort==="r"?"s":"r";dgSubDraw();return}
  if(t.dataset.mref){dgmD=null;dgSubDraw();return}
  if(t.dataset.rit){if(!confirm("Провести ритуал за "+DG_RIT.sh+" чешуи и "+fmtN(DG_RIT.cash)+" 🪙? Порода сменится на не хуже текущей."))return;t.disabled=true;const r=await act("dg_ritual");if(r){sfx.fanfare&&sfx.fanfare();toast(r.up?"🔮 УСПЕХ! Новая порода — "+DG_BR_R[DG_BREED[r.b].r].toLowerCase()+": "+DG_BREED[r.b].n:"🔮 Новая порода: "+DG_BREED[r.b].n+". В следующий раз шанс выше");updCash()}dgKey="";renderAll();return}
  if(t.dataset.shd){const m=$("modal"),sh=$("msheet");m.hidden=false;const sets=DG_SET.filter(dgReg);let sS=DG_SLOT[0].k,sT=sets[0].k;
    const dr=()=>{sh.innerHTML='<div class="box"><h3>✨ Мифическая вещь на выбор</h3><p class="cln">Слот:</p><div class="cs-seg">'+DG_SLOT.map(x=>'<button type="button" data-ss="'+x.k+'" aria-pressed="'+(x.k===sS)+'">'+x.ic+' '+x.n+'</button>').join("")+'</div><p class="cln">Комплект:</p><div class="cs-seg">'+sets.map(x=>'<button type="button" data-st="'+x.k+'" aria-pressed="'+(x.k===sT)+'">'+x.ic+' '+x.n+'</button>').join("")+'</div><button type="button" class="craftbtn" id="shd-go">✨ Собрать за '+DG_SHD+' осколков</button><button type="button" class="ghost" id="shd-x">Отмена</button></div>';
      sh.onclick=async e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.ss){sS=b.dataset.ss;dr()}else if(b.dataset.st){sT=b.dataset.st;dr()}else if(b.id==="shd-x"){sh.onclick=null;closeModal()}else if(b.id==="shd-go"){b.disabled=true;const r=await act("dg_shard",{s:sS,t:sT});sh.onclick=null;closeModal();if(r){sfx.fanfare&&sfx.fanfare();toast("✨ Мифическая вещь собрана!")}dgKey="";renderAll()}}};dr();return}
  if(t.dataset.swno){t.disabled=true;const r=await act("dgm_swap_no",{sw:+t.dataset.swno});if(r)toast("Вещь вернулась владельцу");dgmD=null;dgKey="";renderAll();return}
  if(t.dataset.swok){const eqs=new Set(Object.values(D.eq||{})),L=(D.inv||[]).filter(it=>!eqs.has(it.id));if(!L.length){toast("В сумке нет свободных вещей для обмена");return}
    const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="box"><h3>Что отдашь в обмен?</h3><div class="dginv">'+L.map(it=>dgItemTile(it)).join("")+'</div><button type="button" class="ghost" id="sw-x">Отмена</button></div>';
    $("sw-x").onclick=()=>closeModal();const sw=+t.dataset.swok;sh.querySelector(".dginv").onclick=async e=>{const b=e.target.closest("[data-it]");if(!b)return;const r=await act("dgm_swap_ok",{sw,id:+b.dataset.it});closeModal();if(r){sfx.fanfare&&sfx.fanfare();toast("🔄 Обмен состоялся!")}dgmD=null;dgKey="";renderAll()};return}
  if(t.dataset.mbuy||t.dataset.mcan){t.disabled=true;const r=await act(t.dataset.mbuy?"dgm_buy":"dgm_cancel",{lot:+(t.dataset.mbuy||t.dataset.mcan)});if(r){sfx.coin();toast(t.dataset.mbuy?"🐉 Вещь уже в сумке дракона!":"Лот снят — вещь вернулась в сумку");updCash()}dgmD=null;dgKey="";renderAll();return}
  if(t.dataset.dgrb){if(!confirm("Сбросить уровень дракона до 1? Вещи, гемы, порода и облик останутся, сила навсегда +"+DG_RB.add+" уровней."))return;t.disabled=true;const r=await act("dg_reset");if(r){sfx.fanfare();toast("🔁 Дракон начинает путь заново! Сила: уровень "+r.lvE);dgKey="";renderAll()}else t.disabled=false;return}
  if(t.dataset.goch){dgSub="chest";dgSubDraw();const g=$("dg-seg");if(g)g.scrollIntoView({behavior:"smooth",block:"start"});return}
  if(t.dataset.it)return dgItemSheet(+t.dataset.it);
  if(t.dataset.disall){const eqs=new Set(Object.values(D.eq||{})),ids=(D.inv||[]).filter(it=>it.r<=1&&!eqs.has(it.id)).map(it=>it.id);if(!ids.length)return;t.disabled=true;const r=await act("dg_dis",{ids});if(!r){t.disabled=false;return}sfx.coin();toast("♻️ Разобрано "+r.n+" → +"+r.sh+" чешуи");dgKey="";renderAll();return}
  if(t.dataset.ch){const k=t.dataset.ch,K=DG_CHEST[k];if(K.stars)return buyItem({item:"dg",k});t.disabled=true;const r=await act("dg_open",{k});if(!r){t.disabled=false;return}dgReveal(r.item,K.n,k);dgKey="";renderAll();return}
  if(t.dataset.shop)return buyItem({item:"dg",k:t.dataset.shop});
  if(t.dataset.view)return dgViewSheet(+t.dataset.view);
  if(Object.hasOwn(DG_BACKDROPS,t.dataset.dgbg)){
    const id=t.dataset.dgbg,key=dgBgKey();dgBgChoice={key,value:id};
    try{localStorage.setItem(key,id)}catch(e){}
    const bg=$("dg-bg");if(bg)bg.innerHTML=dgBgArt(id);
    dgSubDraw();return;
  }
  if(t.dataset.skbuy)return buyItem({item:"dgskin",k:t.dataset.skbuy});
  if(t.dataset.gsock!==undefined){const i=+t.dataset.gsock,cur=(D.sock||[])[i];if(cur){t.disabled=true;const r=await act("dg_gem_set",{i,g:null});if(r){toast("Гем вынут и лежит в шкатулке");dgKey="";renderAll()}else t.disabled=false}else toast("Выбери гем ниже — он встанет сюда");return}
  if(t.dataset.gput){const g=t.dataset.gput,n=dgSockN(D),so=D.sock||[];let i=-1;for(let k=0;k<n;k++)if(!so[k]){i=k;break}if(i<0)i=0;t.disabled=true;const r=await act("dg_gem_set",{i,g});if(r){sfx.reveal&&sfx.reveal(1);hapN("success");toast("💎 "+dgGemName(g)+" вставлен — дракон засиял!");dgKey="";renderAll();setTimeout(()=>{const st=$("dg-stage");if(st)st.scrollIntoView({block:"center",behavior:"smooth"})},150)}else t.disabled=false;return}
  if(t.dataset.gmerge){t.disabled=true;const r=await act("dg_gem_merge",{g:t.dataset.gmerge});if(r){sfx.fanfare&&sfx.fanfare();burst(2);toast("✨ Получен "+dgGemName(r.g)+"!");dgSubDraw()}else t.disabled=false;return}
  if(t.dataset.skon!==undefined){t.disabled=true;const r=await act("dg_skin",{k:t.dataset.skon||null});if(r){hapN("success");toast(r.skin?DG_SKIN[r.skin].ic+" Облик «"+DG_SKIN[r.skin].n+"» надет":"Облик снят — дракон в родном цвете");dgKey="";renderAll()}else t.disabled=false;return}
  if(t.dataset.dga)return dgaPre(+t.dataset.dga);
  if(t.dataset.dgarf){dgaD=null;dgSubDraw();return}}
function dgItemSheet(id){const D=dgOf(),it=D&&(D.inv||[]).find(x=>x.id===id);if(!it)return;const m=$("modal"),sh=$("msheet"),on=D.eq&&D.eq[it.s]===it.id,cost=dgUpCost(it);m.hidden=false;
  sh.innerHTML='<div class="box nickbox dgis" style="--rc:'+DG_R[it.r].c+'"><div class="dgis-i r'+it.r+'">'+dgItemArt(it)+'</div><h3>'+dgItemName(it)+(it.lv?' +'+it.lv:'')+'</h3><p class="dgis-r"><b style="color:'+DG_R[it.r].c+'">'+DG_R[it.r].n+'</b> · '+dgSetOf(it.t).ic+' комплект '+dgSetOf(it.t).n+' · '+dgSlotOf(it.s).n+'</p><div class="dgis-p">Мощь <b>'+dgFmt(dgItemPow(it))+'</b>'+(it.lv<DG.upMax?' → '+dgFmt(dgItemPow(Object.assign({},it,{lv:it.lv+1}))):'')+'</div>'+
   '<button type="button" class="craftbtn" id="dgis-eq">'+(on?"Снять":"Надеть")+'</button>'+(it.lv<DG.upMax?'<button type="button" class="craftbtn" id="dgis-up"'+((D.sh||0)<cost?" disabled":"")+'>⬆️ Улучшить до +'+(it.lv+1)+' · '+DG_SCI+' '+dgFmt(cost)+'</button>':'<p class="cln">Улучшено до максимума</p>')+
   (on?'':'<div class="dgm-b"><button type="button" class="mini2" id="dgis-sell">🛒 На рынок</button><button type="button" class="mini2" id="dgis-gift">🎁 Подарить</button><button type="button" class="mini2" id="dgis-swap">🔄 Обменять</button></div>'+(it.r>=DG_TOP?"":'<button type="button" class="craftbtn ghost" id="dgis-dis">♻️ Разобрать → '+DG_SCI+' '+dgFmt(Math.round(DG_R[it.r].dis*(1+.5*(it.lv||0))))+'</button>'))+'<button type="button" class="ghost" id="dgis-x">Закрыть</button></div>';
  $("dgis-eq").onclick=async()=>{const r=await act("dg_equip",{id});if(!r)return;hap("medium");closeModal();dgKey="";renderAll();toast((on?"Снято":"Надето")+" · мощь "+dgFmt(r.pow))};
  if($("dgis-up"))$("dgis-up").onclick=async()=>{const r=await act("dg_up",{id});if(!r)return;sfx.coin();hapN("success");dgKey="";renderAll();dgItemSheet(id)};
  if($("dgis-sell"))$("dgis-sell").onclick=async()=>{if(!ONLINE){toast("Рынок работает в игре через Telegram");return}const v=prompt("Цена в золоте 🪙 (комиссия рынка 8%)","");if(v==null)return;const price=Math.floor(+String(v).replace(/\s/g,"")||0);if(price<100){toast("Цена от 100 🪙");return}
    const r=await act("dgm_list",{id,price});if(!r)return;closeModal();toast("🛒 Вещь выставлена за "+fmtN(price)+" 🪙");dgmD=null;dgKey="";renderAll()};
  if($("dgis-swap"))$("dgis-swap").onclick=async()=>{if(!ONLINE){toast("Обмен работает в игре через Telegram");return}const n=prompt("Ник игрока, которому предложить обмен (он выберет вещь в ответ)","");if(!n||!n.trim())return;
    const r=await act("dgm_swap",{id,nick:n.trim()});if(!r)return;closeModal();toast("🔄 Предложение отправлено — вещь ждёт ответа");dgmD=null;dgKey="";renderAll()};
  if($("dgis-gift"))$("dgis-gift").onclick=async()=>{if(!ONLINE){toast("Подарки работают в игре через Telegram");return}const n=prompt("Ник игрока, которому подарить вещь","");if(!n||!n.trim())return;
    const r=await act("dgm_gift",{id,nick:n.trim()});if(!r)return;closeModal();sfx.fanfare&&sfx.fanfare();toast("🎁 Вещь подарена: "+(r.to||n));dgKey="";renderAll()};
  if($("dgis-dis"))$("dgis-dis").onclick=async()=>{const r=await act("dg_dis",{ids:[id]});if(!r)return;closeModal();sfx.coin();toast("♻️ +"+r.sh+" чешуи");dgKey="";renderAll()};
  $("dgis-x").onclick=closeModal}
function dgReveal(it,title,k){const m=$("modal"),sh=$("msheet");m.hidden=false;
  sh.innerHTML='<div class="box nickbox dgrev"><small>'+escH(title)+'</small><div class="dgrev-ch">'+chestSVG("dg_"+(k||"nest"),150)+'</div><p class="cln">Открываем…</p></div>';hap("heavy");try{sfx.rumble(1);setTimeout(()=>sfx.rumble(3),300)}catch(e){}
  setTimeout(()=>{if($("modal").hidden)return;try{it.r>=3?sfx.fanfare():sfx.reveal(it.r)}catch(e){}hapN("success");dgRevealItem(it,title)},950)}
function dgRevealItem(it,title){const sh=$("msheet");
  sh.innerHTML='<div class="box nickbox dgrev r'+it.r+'" style="--rc:'+DG_R[it.r].c+'"><small>'+escH(title)+'</small><div class="dgrev-w">'+(it.r>=3?'<i class="dgrev-rays"></i>':'')+'<div class="dgrev-i">'+dgItemArt(it)+'</div></div><h3>'+dgItemName(it)+'</h3><p><b style="color:'+DG_R[it.r].c+'">'+DG_R[it.r].n+'</b> · мощь '+dgFmt(dgItemPow(it))+'</p><button type="button" class="craftbtn" id="dgr-eq">Надеть</button><button type="button" class="ghost" id="dgr-x">В сумку</button></div>';
  $("dgr-eq").onclick=async()=>{const r=await act("dg_equip",{id:it.id});closeModal();if(r){dgKey="";renderAll();toast("Надето · мощь "+dgFmt(r.pow))}};$("dgr-x").onclick=closeModal}
async function dgViewSheet(uid){const r=await act("dg_view",{uid});if(!r)return;const V=r.dg,m=$("modal"),sh=$("msheet");m.hidden=false;const D={b:V.b,lv:V.lv,inv:V.eq.map((x,j)=>({id:j+1,s:x.s,r:x.r,t:x.t,lv:x.lv})),eq:{}};D.inv.forEach(x=>D.eq[x.s]=x.id);const B=DG_BREED[V.b];
  sh.innerHTML='<div class="box nickbox dgview" style="--c0:'+B.c[0]+';--c1:'+B.c[1]+'"><h3>'+escH(V.name||B.n+" дракон")+'</h3><p>'+escH(r.name)+' · '+DG_STAGE[V.stage].n+' · ур. '+V.lv+'</p><div class="dgview-a">'+dgMini(D)+'</div><p><span style="color:'+DG_R[B.r].c+'">'+B.n+' ('+DG_BR_R[B.r].toLowerCase()+')</span> · мощь <b>'+dgFmt(V.pow)+'</b></p><div class="dgview-eq">'+D.inv.map(it=>'<span class="dgi r'+it.r+'" style="--rc:'+DG_R[it.r].c+'">'+dgItemArt(it)+(it.lv?'<em>+'+it.lv+'</em>':'')+'</span>').join("")+'</div><button type="button" class="ghost" id="dgv-x">Закрыть</button></div>';$("dgv-x").onclick=closeModal}
function dgRename(){const D=dgOf();if(!D)return;dgNameSheet(D.name||"","Как зовут твоего дракона?")}
function dgNameSheet(v,title){const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="box nickbox"><h3>'+title+'</h3><input type="text" id="dgn-i" maxlength="'+DG.nameMax+'" placeholder="Например, Искра" value="'+escH(v)+'"><button type="button" class="craftbtn" id="dgn-ok">Сохранить</button><button type="button" class="ghost" id="dgn-x">Позже</button></div>';
  $("dgn-ok").onclick=async()=>{const r=await act("dg_name",{name:$("dgn-i").value});if(!r)return;closeModal();dgKey="";renderAll();toast("🐉 Теперь его зовут "+r.name+"!")};$("dgn-x").onclick=closeModal;setTimeout(()=>{try{$("dgn-i").focus()}catch(e){}},200)}
function dgBrag(){const D=dgOf();if(!D)return;const B=dgBr(D);if(!ONLINE){toast("Поделиться можно в игре через бота");return}
  sendLink("🐉 Мой дракон «"+(D.name||B.n)+"» — "+DG_STAGE[dgStage(dgLvS(D))].n.toLowerCase()+" "+D.lv+" уровня, порода "+B.n.toLowerCase()+" ("+DG_BR_R[B.r].toLowerCase()+"), мощь "+dgFmt(dgPower(D))+"! А у тебя есть дракон? Залетай в «Воины Эпох»",linkFor("r_"+S.uid))}
/* ---------- яйцо: позвать друзей или разбить ---------- */
function dgStoryBind(){if(!$("dgs-ok"))return;const link=ONLINE?"https://t.me/VoinyEpohBot?startapp=r_"+S.uid:"https://t.me/VoinyEpohBot",url=location.origin+location.pathname.replace(/[^/]*$/,"")+"assets/story-contest.jpg?v=2";
  $("dgs-link").textContent=link;
  $("dgs-cp").onclick=()=>{try{navigator.clipboard.writeText(link);toast("Ссылка скопирована — вставь её в стикер «Ссылка»")}catch(e){toast(link)}};
  if($("dgs-tg"))$("dgs-tg").onclick=()=>{const p={text:"Разбудил дракона в «Воинах Эпох» 🐉 Залетай: @VoinyEpohBot"};try{tg.shareToStory(url,Object.assign({},p,{widget_link:{url:link,name:"Играть"}}))}catch(e){try{tg.shareToStory(url,p)}catch(x){toast("Не получилось — скачай фото и выложи вручную")}}};
  $("dgs-dl").onclick=()=>{try{if(tg&&tg.downloadFile){tg.downloadFile({url,file_name:"voiny-epoh-story.jpg"});return}}catch(e){}try{tg&&tg.openLink?tg.openLink(url):open(url)}catch(e){open(url)}};
  $("dgs-ok").onclick=async()=>{const r=await act("dg_story",{tg:$("dgs-tgn").value,ig:$("dgs-ign").value});if(r){try{if(typeof chData!=="undefined"&&chData&&chData.story&&chData.phase==="on"&&!chData.me)act("story_join",{tg:r.tg,ig:r.ig}).then(()=>{try{loadChal()}catch(e){}})}catch(e){}sfx.reveal&&sfx.reveal(2);hapN("success");toast("🔥 Яйцо треснуло! Разбей скорлупу");dgKey="";renderAll();try{renderDragon()}catch(e){}setTimeout(()=>{const g=$("dge-go");if(g)g.scrollIntoView({block:"center",behavior:"smooth"})},300)}}}
async function dgEggGo(){const fr=dgFr();if(fr<DG.fr&&!S.admin&&!S.dgStory){if(!ONLINE){toast("Приглашения работают в игре через бота");return}sendLink("Помоги разбудить моё тайное яйцо в «Воинах Эпох»! 🥚 Заходи по ссылке и крути карточки воинов",linkFor("r_"+S.uid));return}
  const egg=document.querySelector(".dge");if(!egg||egg.classList.contains("hatch"))return;egg.classList.add("hatch");try{for(let i=0;i<6;i++)setTimeout(()=>sfx.rumble(i),i*260)}catch(e){}hap("heavy");
  const r=await act("dg_hatch");if(!r){egg.classList.remove("hatch");return}
  setTimeout(()=>{const fl=document.createElement("div");fl.className="dgflash";document.body.appendChild(fl);setTimeout(()=>fl.remove(),1100);try{sfx.fanfare()}catch(e){}hapN("success")},1500);
  setTimeout(()=>{dgKey="";renderAll();dgHatchReveal()},1900)}
function dgHatchReveal(){const D=dgOf();if(!D)return;const B=dgBr(D),m=$("modal"),sh=$("msheet");m.hidden=false;
  sh.innerHTML='<div class="box nickbox dghatch r'+B.r+'" style="--c0:'+B.c[0]+';--c1:'+B.c[1]+';--rc:'+DG_R[B.r].c+'"><small>ИЗ ЯЙЦА ПОЯВИЛСЯ…</small><div class="dghatch-a">'+dgMini(D)+'</div><h3>ДРАКОН!</h3><p class="dgbreed">Порода: <b>'+B.n+'</b> · <em>'+DG_BR_R[B.r]+'</em> (шанс '+String(DG_BR_P[B.r]).replace(".",",")+'%)</p>'+
   '<ul class="dghatch-l"><li>⚔️ Даёт силу в боях и завоевании</li><li>🎴 Подрастёт — будет каждый день приносить прокрутки</li><li>🛡 Бьёт кланового босса вместе с тобой</li><li>👑 Одень его в снаряжение — и попади в топ драконов</li></ul>'+
   '<input type="text" id="dgn-i" maxlength="'+DG.nameMax+'" placeholder="Дай ему имя"><button type="button" class="craftbtn" id="dgn-ok">Назвать</button></div>';
  $("dgn-ok").onclick=async()=>{const v=$("dgn-i").value.trim();if(v.length<2){toast("Имя — хотя бы 2 буквы");return}const r=await act("dg_name",{name:v});if(!r)return;closeModal();dgKey="";renderAll();toast("🐉 "+r.name+" ждёт ласки и еды!")}}
/* ---------- события: новый уровень, бой, покупки ---------- */
function dgLvUp(e){if(e.stage){const T=DG_STAGE[e.stage];setTimeout(()=>{try{sfx.fanfare()}catch(x){}toast("🐉 Дракон вырос: теперь он «"+T.n+"»!"+(T.gift?" Каждый день приносит "+T.gift+" 🎴":""))},400)}else setTimeout(()=>toast("🐉 Дракон достиг "+e.lv+" уровня!"),300)}
{const _act=act;act=async function(n,p){const r=await _act(n,p);try{if(r&&r.events)r.events.forEach(e=>{if(e.t==="dglv")dgLvUp(e)});
  if(r&&n==="duel"&&r.dg)setTimeout(()=>toast("🐉 Дракон рад победе: +"+r.dg.xp+" опыта, +"+r.dg.sh+" чешуи"),2600);
  if(r&&n==="conq_fight"&&r.reward&&r.reward.dgxp)setTimeout(()=>toast("🐉 +"+r.reward.dgxp+" опыта и +"+r.reward.dgsh+" чешуи дракону"),2600)}catch(x){}return r}}
{const _ps=payShow;payShow=function(r){if(r&&r.status==="done"&&r.item==="dg"){renderAll();const R=r.res||{};if(R.item){dgKey="";dgReveal(R.item,DG_CHEST[R.k]?DG_CHEST[R.k].n:"Сокровище",R.k)}else if(R.k==="apple"){sfx.coin();toast("🍏 Золотые яблоки у дракона: "+R.ap+" шт.")}else if(R.k==="reborn"){dgKey="";sfx.fanfare();burst(3);toast("🔮 Дракон переродился: "+DG_BREED[R.b].n.toLowerCase()+" ("+DG_BR_R[DG_BREED[R.b].r].toLowerCase()+")!");renderAll()}return}return _ps(r)}}
CHEST_COL.dg_nest=["#c9e86b","#3a5a14","#8fd03a"];CHEST_COL.dg_royal=["#ffd27a","#7a2a08","#ff9f0a"];CHEST_COL.dg_star=["#b9a2ff","#2a1a6a","#7a5aff"];CHEST_COL.dg_div=["#ffb0c8","#8a0a3a","#ff2e63"];
{const _ra=renderAll;renderAll=function(){_ra.apply(this,arguments);try{renderDragon()}catch(e){console.error(e)}}}
setInterval(()=>{try{const D=dgOf();if(D&&!$("sec-dragon").hidden&&$("dg-stage"))dgUpd(D);dgNav()}catch(e){}},15000);
/* моргание: раз в несколько секунд, без постоянной анимации */
setInterval(()=>{const e=document.querySelector("#dg-stage .dghd");if(!e||document.hidden)return;e.classList.add("blink");setTimeout(()=>e.classList.remove("blink"),180)},4200);
try{dgNav()}catch(e){}
/* ссылка из бота: ?dragon=1 — сразу к яйцу или дракону */
{const q=new URLSearchParams(location.search);if(q.get("dragon")){const t=setInterval(()=>{if(!S)return;clearInterval(t);setTimeout(()=>{try{closeModal()}catch(e){}setTab("dragon")},700)},300)}}
/* ---------- казино: выпала вещь для дракона или яблоко ---------- */
{const _a2=act;act=async function(n,p){const r=await _a2(n,p);try{if(r&&r.dg&&/^cas_/.test(n)){const g=r.dg,dl=n==="cas_case"?4200:n==="cas_slot"?2600:900;
  setTimeout(()=>{try{sfx.fanfare()}catch(e){}hapN("success");if(g.item)toast("🐉 Удача в таверне! Выпало "+DG_R[g.item.r].n.toLowerCase()+" «"+dgItemName(g.item)+"» — уже в сумке дракона");else if(g.ap)toast("🍏 Удача в таверне! Золотое яблоко для дракона");else if(g.sh)toast("🐉 Выпала вещь для дракона, но сумка полная — +"+g.sh+" чешуи");dgKey=""},dl)}}catch(e){}return r}}
/* ---------- статистика (только админ): всё про дракона ---------- */
Object.assign(ITEM_N,{dg:"🐉 Дракон",twins:"♊ Сундук Близнецов",slots:"📦 Место для карточек"});
{const _ds=drawStatsX;drawStatsX=function(){_ds.apply(this,arguments);try{const R=stData&&stData.x,b=$("st-body");if(!R||!R.dg||!b)return;const g=R.dg,old=$("st-dg");if(old)old.remove();
  const tile=(v,l,sub)=>`<div class="stt"><b class="num">${v}</b><span>${l}</span>${sub?`<small>${sub}</small>`:""}</div>`,row=(a,i,v)=>`<div class="str"><span>${a}</span><i>${i}</i><b>${v}</b></div>`;
  const PN={star:"Звёздный сундук",div:"Божественный сундук",apple:"Золотые яблоки",reborn:"Перерождение"},A=g.act,an={dg_hatch:"🥚 Вылупили",dg_tap:"💜 Ласка (пачки касаний)",dg_feed:"🍖 Кормлений",dg_nest:"🪺 Гнездо",dg_gift:"🎴 Дар прокруток",dg_open:"🎁 Сундуков за чешую",dg_equip:"🛡 Надели/сняли",dg_up:"⬆️ Улучшений",dg_dis:"♻️ Разборов",dg_name:"✏️ Имён"};
  const ps=(g.pay||[]).reduce((a,x)=>a+x.s,0);
  const el=document.createElement("div");el.id="st-dg";el.className="stx";
  el.innerHTML=`<h4>🐉 Дракон</h4><div class="stgrid">
   ${tile(fmtN(g.n),"драконов вылупилось","сегодня "+g.today+" · за 7 дней "+g.week)}
   ${tile(fmtN(g.egg.ready),"яиц готовы, но не разбиты","3+ живых друга: "+g.egg.f3+" · 2 друга: "+g.egg.f2+" · 1 друг: "+g.egg.f1)}
   ${tile(g.n?(g.lv/g.n).toFixed(1):"0","средний уровень","максимум "+g.maxLv+" · средняя мощь "+fmtN(g.n?g.pow/g.n:0)+" · рекорд "+fmtN(g.maxPow))}
   ${tile(fmtN(ps)+" ⭐","потрачено на дракона",(g.pay||[]).map(x=>(PN[x.k]||x.k)+": "+x.n+" шт. / "+fmtN(x.s)+" ⭐"+(x.t?" (сегодня "+x.t+")":"")).join(" · ")||"покупок пока нет")}
   ${tile(fmtN(g.hungry),"голодных сейчас","с именем: "+g.named+" из "+g.n)}
   ${tile(fmtN(g.casG+g.casA),"выпало в таверне","вещей "+g.casG+" · яблок "+g.casA)}
   ${tile(fmtN(g.items.reduce((a,b)=>a+b,0)),"вещей у драконов","надето "+g.eq+" · улучшений +"+g.up+" · из таверны "+g.casItems)}
   ${tile(fmtN(g.set5),"полных комплектов 5/5","3–4 из комплекта: "+g.set3)}
   ${tile(fmtN(g.sh)+" "+DG_SCI,"чешуи на руках","яблок на руках "+g.ap)}</div>
   <div class="stl"><b>Породы</b>${DG_BREED.map((B,i)=>row(B.n,DG_BR_R[B.r].toLowerCase(),g.br[i]||0)).join("")}</div>
   <div class="stl"><b>Стадии</b>${DG_STAGE.map((T,i)=>row(T.n,"с "+T.lv+" ур.",g.stg[i]||0)).join("")}</div>
   <div class="stl"><b>Снаряжение по редкости</b>${DG_R.map((Rr,i)=>row(Rr.n,"",g.items[i]||0)).join("")}</div>
   <div class="stl"><b>Действия: сегодня / 7 дней</b>${Object.keys(an).map(k=>row(an[k],"за 7 дней "+((A[k]||{}).w||0),(A[k]||{}).t||0)).join("")}</div>
   <div class="stl"><b>Топ драконов</b>${(g.top||[]).map((t,i)=>row((i+1)+". "+escH(t.name),escH(t.dn||DG_BREED[t.b].n)+" · ур. "+t.lv,fmtN(t.pow))).join("")||"<p class=cln>Пока нет</p>"}</div>
   <h4>🃏 Новые карточки и место</h4><div class="stgrid">
   ${tile(fmtN(g.newCards),"героев древности в игре","Ахиллес, Леонид и другие")}
   ${tile(g.twins+" / 16","Близнецов разобрано","карточек по 2 на мир")}
   ${tile(fmtN((g.caps&&g.caps.c)||0),"расширили место за монеты","куплено +10 за ⭐: "+((g.caps&&g.caps.s)||0)+" раз")}</div>`;
  b.appendChild(el)}catch(e){console.error(e)}}}
/* чешуя в шапке рядом с монетами и рунами — у кого есть дракон */
function dgCash(){const w=$("cash-sw");if(!w||!S)return;const D=dgOf();w.hidden=!D;if(D){$("cash-s").textContent=fmtK(D.sh||0);w.title="Чешуя дракона: "+fmtN(D.sh||0)}}
{const _uc=updCash;updCash=function(){_uc.apply(this,arguments);try{dgCash()}catch(e){}}}
$("cash-sw").onclick=e=>{e.stopPropagation();dgSub="chest";dgKey="";setTab("dragon")};
try{dgCash()}catch(e){}

/* объявление в игре: дракон теперь за историю — один раз тем, у кого нет дракона */
function dgAnn(){return;try{if(!S||!ONLINE||S.dg||S.dgStory||NOW()>Date.UTC(2026,10,7,21)||!$("modal").hidden||document.querySelector(".onb,#onb,.terms,.wsheet"))return;if(typeof isPathNewbie==="function"&&isPathNewbie())return;
  if(localStorage.getItem("we-dgann1"))return;localStorage.setItem("we-dgann1","1")}catch(e){return}
  const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="box nickbox newsb"><h3>🐉 Дракон — за историю!</h3><img src="assets/post-dgstory.jpg?v=1" alt="" style="width:100%;border-radius:14px;border:3px solid var(--ink);margin:4px 0 8px"><p>Тайное яйцо теперь можно разбудить <b>без друзей</b>: выложи историю с игрой в Telegram или Instagram, нажми «Я выложил» — и яйцо треснет сразу. Внутри твой собственный дракон!</p><button type="button" class="craftbtn" id="dga-go">🥚 Разбудить дракона</button><button type="button" class="ghost" id="dga-x">Позже</button></div>';
  $("dga-go").onclick=()=>{closeModal();setTab("dragon")};$("dga-x").onclick=closeModal}
setTimeout(()=>{const t=setInterval(()=>{if(!S)return;dgAnn();let f=null;try{f=localStorage.getItem("we-dgann1")}catch(e){f=1}if(f||S.dg)clearInterval(t)},4000)},6000);

/* ===================== 🧬 эволюция ===================== */
function dgEvoDraw(){const el=$("dg-evo"),D=dgOf();if(!el||!D)return;
  if(D.evo){const E=DG_EVO[D.evo];el.innerHTML='<div class="dgevo-on" style="--ec:'+E.c+'">'+E.ic+' Путь «'+E.n+'»: <b>'+E.d+'</b> <button type="button" class="mini2" id="dgevo-re">🔄 Сменить</button></div>';
    $("dgevo-re").onclick=async()=>{const ks=Object.keys(DG_EVO).filter(k=>k!==D.evo);const v=prompt("Сменить стихию за "+DG_EVO_RE.sh+" чешуи и "+fmtN(DG_EVO_RE.cash)+" 🪙 (раз в 7 дней). Напиши: "+ks.map(k=>DG_EVO[k].n).join(" или "),"");if(!v)return;const k=ks.find(k=>DG_EVO[k].n.toLowerCase()===v.trim().toLowerCase());if(!k){toast("Напиши название стихии");return}
      const r=await act("dg_evo_re",{k});if(r){sfx.fanfare&&sfx.fanfare();toast(DG_EVO[k].ic+" Стихия сменена: "+DG_EVO[k].n);updCash();dgKey="";renderAll()}};return}
  if(D.lv<DG_EVO_LV){el.innerHTML='<div class="dgevo-lock">🧬 С '+DG_EVO_LV+' уровня дракон выберет путь эволюции: 🔥 Пламя, ❄️ Лёд или ⚡ Буря</div>';return}
  el.innerHTML='<button type="button" class="dgevo-go" id="dgevo-go">🧬 Дракон готов к эволюции! Выбери путь</button>';$("dgevo-go").onclick=dgEvoSheet}
function dgEvoSheet(){const D=dgOf();if(!D)return;const m=$("modal"),sh=$("msheet");m.hidden=false;
  sh.innerHTML='<div class="box nickbox dgevo"><h3>🧬 Путь эволюции</h3><p class="cln">Выбирается один раз. Дракон изменит цвет и получит силу стихии. На арене: ❄️ Лёд сильнее 🔥 Пламени, 🔥 Пламя сильнее ⚡ Бури, ⚡ Буря сильнее ❄️ Льда.</p><div class="dgevo-l">'+
   Object.keys(DG_EVO).map(k=>{const E=DG_EVO[k];return '<button type="button" class="dgevo-c" data-evo="'+k+'" style="--ec:'+E.c+'"><span class="dgevo-m">'+dgMini(Object.assign({},D,{evo:k,skin:null}))+'</span><b>'+E.ic+' '+E.n+'</b><small>'+E.d+'</small></button>'}).join("")+'</div><button type="button" class="ghost" id="dgevo-x">Подумаю</button></div>';
  $("dgevo-x").onclick=closeModal;sh.querySelector(".dgevo-l").onclick=async e=>{const b=e.target.closest("[data-evo]");if(!b)return;b.disabled=true;const r=await act("dg_evo",{k:b.dataset.evo});if(!r){b.disabled=false;return}
    closeModal();sfx.fanfare&&sfx.fanfare();burst(3);hapN("success");toast(DG_EVO[r.evo].ic+" Эволюция! Путь «"+DG_EVO[r.evo].n+"» выбран");dgKey="";renderAll()}}
/* ===================== 🎨 облики ===================== */
function dgSetShopHTML(){
  const D=dgOf();
  return '<div class="ghd">🐉 Сеты снаряжения дракона</div><p class="gnote">Пять предметов уровня 0 с гарантированной редкостью. Бонус к мощи: +10% за три надетые части, +25% за пять. Один комплект каждого вида на игрока.</p>'+
    Object.entries(DG_SET_DEALS).map(([key,pack])=>{
      const inv=DG_SLOT.map(({k},i)=>({id:i+1,s:k,t:pack.set,r:pack.rarity,lv:0}));
      const skin=pack.skin||D?.skin||null;
      const preview={b:D?.b??6,lv:D?.lv??40,evo:D?.evo,skin,inv,eq:Object.fromEntries(inv.map(it=>[it.s,it.id]))};
      const bonus=inv.reduce((total,it)=>total+dgItemPow(it),0);
      const bought=(D?.paidSets||[]).includes(key);
      const disabled=bought||!D||(D.inv||[]).length+inv.length>DG.invMax;
      const reason=bought?"Уже куплен":!D?"Сначала получи дракона":disabled?"Освободи 5 мест в инвентаре":null;
      const color=dgSetOf(pack.set).c;
      return '<div class="epbox"><div class="ep-h">'+pack.icon+' '+pack.name+'</div>'+
        '<div class="dgview-a" style="margin:0 auto;--c0:#151025;--c1:'+color+'">'+dgMini(preview)+'</div>'+
        '<div class="dgview-eq">'+inv.map(it=>'<span class="dgi r'+it.r+'" style="--rc:'+DG_R[it.r].c+'" title="'+dgItemName(it)+'">'+dgItemArt(it)+'</span>').join("")+'</div>'+
        '<p class="gnote">'+DG_R[pack.rarity].n+' снаряжение · '+inv.map(it=>dgSlotOf(it.s).n.toLowerCase()).join(", ")+'. <b>+'+fmtN(bonus)+' мощи от предметов</b> до бонуса сета.'+
        (pack.skin?' Включён облик «'+DG_SKIN[pack.skin].n+'».':'')+'</p>'+
        '<button type="button" class="buy" data-dgset="'+key+'"'+(disabled?' disabled':'')+'>'+(reason||'Купить · '+fmtN(pack.stars)+' ⭐')+'</button></div>';
    }).join("");
}
function dgSkinHTML(){const D=dgOf(),own=D.skins||[],now=NOW();
  return '<div class="dgsk-l">'+Object.keys(DG_SKIN).map(k=>{const K=DG_SKIN[k],has=own.includes(k),on=D.skin===k,gone=K.until&&now>K.until&&!has;if(gone||(!has&&!K.stars))return "";
    return '<button type="button" class="dgsk'+(on?" on":"")+(K.until?" lim":"")+'" '+(has?'data-skon="'+(on?"":k)+'"':'data-skbuy="'+k+'"')+'><span class="dgsk-m">'+dgMini(Object.assign({},D,{skin:k}))+'<i class="dgsk-a">'+(DG_ACC[K.acc]||"")+'</i></span><div><h4>'+K.ic+' '+K.n+'</h4><p>'+K.d+(K.until&&!has?'<br><b class="dgsk-t">⏳ осталось '+tleft(Math.max(0,K.until-now)).replace(/:\d\d$/,"")+'</b>':'')+'</p>'+
     '<em class="dgsk-b'+(has?" own":"")+'">'+(has?(on?"✅ Надет · снять":"Надеть"):"⭐ "+K.stars+" · купить")+'</em></div></button>'}).join("")+'</div><p class="cln">Облик меняет только внешний вид и остаётся навсегда. Его видно в топе, на арене и рядом с твоим ником.</p>'}
/* ===================== ⚔️ арена драконов ===================== */
let dgaD=null,dgaBusy=false;
const DG_EL={fire:"🔥",ice:"❄️",storm:"⚡"};
function dgaMiniOf(o){return dgMini({b:o.b|0,lv:o.lv||1,skin:o.skin||null,evo:o.evo||null,inv:[],eq:{}})}
async function dgaLoad(){if(!ONLINE){const r=$("dga-root");if(r)r.innerHTML='<p class="cln">Арена работает в игре через Telegram</p>';return}if(dgaBusy)return;dgaBusy=true;const r=await act("dga_info");dgaBusy=false;if(!r)return;dgaD=r;const el=$("dga-root");if(el&&dgSub==="arena")el.innerHTML=dgaHTML()}
function dgaHTML(){const A=dgaD,me=dgEl(dgOf());
  const adv=o=>o.el&&me?(DGA_BEAT[me]===o.el?'<i class="dga-adv up">твоя стихия сильнее +20%</i>':DGA_BEAT[o.el]===me?'<i class="dga-adv dn">его стихия сильнее</i>':''):'';
  return '<div class="dga-h"><div><small>рейтинг недели</small><b>'+A.r+'</b></div><div><small>место</small><b>'+(A.place||"—")+'</b></div><div><small>бои сегодня</small><b>'+A.left+'</b></div></div>'+
   '<div class="dga-pr">🏆 Топ-3 недели получат <b>'+A.prize.map((p,i)=>["🥇","🥈","🥉"][i]+" "+p+" ⭐").join(" · ")+'</b> · итоги через '+tleft(A.wkLeft).replace(/:\d\d$/,"")+'</div>'+
   (me?'<div class="dga-el">Твоя стихия: '+DG_EL[me]+' · ❄️ бьёт 🔥 · 🔥 бьёт ⚡ · ⚡ бьёт ❄️</div>':'<div class="dga-el">Стихии нет — выбери путь эволюции с '+DG_EVO_LV+' уровня, чтобы получать +20% против слабой стихии</div>')+
   '<h4 class="dga-t">Выбери соперника — нажми на дракона</h4>'+(A.opp.length?A.opp.map(o=>'<button type="button" class="dga-o" data-dga="'+o.uid+'"'+(A.left>0?"":" disabled")+'><span class="dga-m">'+dgaMiniOf(o)+'</span><span class="dga-oi"><b>'+escH(o.dn||DG_BREED[o.b].n+" дракон")+' '+(o.el?DG_EL[o.el]:"")+'</b><small>'+(o.wild?'🌿 дикий дракон · ур. '+o.lv:escH(o.name)+' · ур. '+o.lv+' · ⭐ '+o.r)+'</small><small>мощь <b>'+dgFmt(o.pow)+'</b> · шанс '+dgaChance(A.pow,o.pow,me,o.el)+'%</small>'+adv(o)+'</span><em class="dga-go">⚔️<br>В бой</em></button>').join(""):'<p class="cln">Пока нет соперников — драконы есть у немногих. Загляни позже!</p>')+
   '<button type="button" class="ghost dga-rf" data-dgarf="1">🔄 Других соперников</button>'+
   (A.left>0?'':'<p class="cln">Бои на сегодня закончились. Завтра — новые'+(S.vipUntil>NOW()?'':' (с VIP — на 3 боя больше)')+'!</p>')+
   '<h4 class="dga-t">Топ недели</h4>'+(A.top.length?A.top.map((r,i)=>'<div class="dga-tr'+(r.uid===S.uid?" me":"")+'"><b>'+(i<3?["🥇","🥈","🥉"][i]:i+1)+'</b><span>'+escH(r.name)+'</span><small>'+r.w+'–'+r.l+'</small><em>'+r.r+'</em></div>').join(""):'<p class="cln">На этой неделе боёв ещё не было — стань первым!</p>')+
   (A.hist.length?'<h4 class="dga-t">Последние бои</h4>'+A.hist.map(h=>'<div class="dga-hi '+(h.win?"w":"l")+'">'+(h.att?"⚔️ Ты напал на":"🛡 На тебя напал")+' '+escH(h.who||"игрок")+' — '+(h.win?"победа":"поражение")+' <b>'+(h.d>0?"+":"")+h.d+'</b></div>').join(""):'')}
function dgaChance(pa,pb,ea,eb){const ka=ea&&DGA_BEAT[ea]===eb?DGA.adv:1,kb=eb&&DGA_BEAT[eb]===ea?DGA.adv:1,x=pa*ka,y=pb*kb;if(!x&&!y)return 50;const q=Math.pow(x,4)/(Math.pow(x,4)+Math.pow(y,4));return Math.max(3,Math.min(97,Math.round(q*100)))}
let dgaTac="rush";
function dgaPre(uid){const D=dgOf(),A=dgaD;if(!D||!A)return;const o=A.opp.find(x=>x.uid===uid);if(!o)return;if(A.left<=0){toast("Бои на сегодня закончились — завтра новые!");return}hap("light");const me=dgEl(D);
  const m=$("modal"),sh=$("msheet");m.hidden=false;
  const draw=()=>{sh.innerHTML='<div class="box dgab pre"><div class="dgab-v"><div class="dgab-s me"><span>'+dgMini(D)+'</span><b>Твой дракон '+(me?DG_EL[me]:"")+'</b><small>мощь '+dgFmt(A.pow)+'</small></div><div class="dgab-vs">VS</div><div class="dgab-s op"><span>'+dgaMiniOf(o)+'</span><b>'+escH(o.dn||o.name)+' '+(o.el?DG_EL[o.el]:"")+'</b><small>мощь '+dgFmt(o.pow)+'</small></div></div>'+
    '<div class="dgab-ch">Шанс победы: <b>'+dgaChance(A.pow,o.pow,me,o.el)+'%</b>'+(me&&o.el&&DGA_BEAT[me]===o.el?' · 🔥 твоя стихия сильнее':me&&o.el&&DGA_BEAT[o.el]===me?' · ⚠️ его стихия сильнее':'')+'</div>'+
    '<h4 class="dga-t">Выбери тактику</h4><div class="dgab-tac">'+Object.keys(DGA_TAC).map(k=>'<button type="button" class="'+(dgaTac===k?"on":"")+'" data-tac="'+k+'"><i>'+DGA_TAC[k].ic+'</i><b>'+DGA_TAC[k].n+'</b><small>'+DGA_TAC[k].d+'</small></button>').join("")+'</div><p class="cln">Соперник выберет тактику тайно. Угадал — +15% силы. 💥 бьёт 🌀, 🌀 бьёт 🛡, 🛡 бьёт 💥</p>'+
    '<button type="button" class="craftbtn dgab-go" id="dgab-go">⚔️ Атаковать!</button><button type="button" class="ghost" id="dgab-x">Назад</button></div>';
    sh.querySelector(".dgab-tac").onclick=e=>{const b=e.target.closest("[data-tac]");if(!b)return;dgaTac=b.dataset.tac;hap("light");draw()};
    $("dgab-x").onclick=closeModal;$("dgab-go").onclick=()=>dgaFight(uid,o)};draw()}
async function dgaFight(uid,o){const D=dgOf();if(!D)return;const g=$("dgab-go");if(g){g.disabled=true;g.textContent="⚔️ Бой начинается…"}
  const r=await act("dga_fight",{uid,tac:dgaTac});if(!r){if(g){g.disabled=false;g.textContent="⚔️ Атаковать!"}return}
  const m=$("modal"),sh=$("msheet");m.hidden=false;const op=r.opp,T=DGA_TAC;
  sh.innerHTML='<div class="box dgab"><div class="dgab-v"><div class="dgab-s me" id="ab-me"><span>'+dgMini(D)+'</span><b>Ты</b><div class="dgab-hp"><i id="hp-a" style="width:100%"></i></div><small>'+T[r.ta].ic+' '+T[r.ta].n+'</small></div><div class="dgab-vs">VS</div><div class="dgab-s op" id="ab-op"><span>'+dgaMiniOf(op)+'</span><b>'+escH(op.name)+'</b><div class="dgab-hp"><i id="hp-b" style="width:100%"></i></div><small id="ab-tb">🤫 тактика скрыта</small></div></div>'+
    '<div class="dgab-log" id="ab-log"></div><div class="dgab-res" id="ab-res" hidden></div></div>';
  const log=$("ab-log"),add=h=>{const d=document.createElement("div");d.innerHTML=h;log.appendChild(d)};let ha=100,hb=100;const n=r.rounds.length,dmg=[[],[]];
  r.rounds.forEach((x,i)=>{const aw=x[0]>=x[1];if(aw)dmg[1].push(i);else dmg[0].push(i)});
  const per=[dmg[0].length?100/Math.max(2,dmg[0].length):0,dmg[1].length?100/Math.max(2,dmg[1].length):0];
  const wait=ms=>new Promise(z=>setTimeout(z,ms));
  await wait(500);$("ab-tb").textContent=T[r.tb].ic+" "+T[r.tb].n;add('<p class="dgab-tl">'+(r.tw>0?"🎯 Ты угадал тактику! +15% силы":r.tw<0?"😬 Соперник переиграл тактикой: у него +15%":"🤝 Тактики равны")+(r.ela?" · 🔥 стихия +20% тебе":r.elb?" · ⚠️ стихия +20% сопернику":"")+'</p>');
  for(let i=0;i<n;i++){await wait(900);const x=r.rounds[i],aw=x[0]>=x[1],att=$(aw?"ab-me":"ab-op"),def=$(aw?"ab-op":"ab-me");
    if(!att||!def)return;att.classList.remove("hit");void att.offsetWidth;att.classList.add("lunge");def.classList.add("hit");setTimeout(()=>{att.classList.remove("lunge");def.classList.remove("hit")},500);
    const f=document.createElement("i");f.className="dgab-fire "+(aw?"ltr":"rtl");f.textContent="🔥";log.parentNode.appendChild(f);setTimeout(()=>f.remove(),700);
    const crit=Math.abs(x[0]-x[1])>Math.max(x[0],x[1])*.35;
    if(aw){hb=Math.max(i===n-1&&r.win?0:1,hb-per[1]*(crit?1.2:1));$("hp-b").style.width=hb+"%"}else{ha=Math.max(i===n-1&&!r.win?0:1,ha-per[0]*(crit?1.2:1));$("hp-a").style.width=ha+"%"}
    try{aw?sfx.coin():hap("medium")}catch(e){}
    add('<p class="'+(aw?"w":"l")+'">Раунд '+(i+1)+': '+(aw?"твой дракон":"соперник")+' бьёт'+(crit?" <b>КРИТ!</b>":"")+' — <b>'+dgFmt(x[0])+'</b> : <b>'+dgFmt(x[1])+'</b></p>')}
  if(r.win)$("hp-b").style.width="0%";else $("hp-a").style.width="0%";
  await wait(700);const R=$("ab-res");if(!R)return;R.hidden=false;R.className="dgab-res show "+(r.win?"w":"l");
  R.innerHTML='<h3>'+(r.win?"🏆 ПОБЕДА!":"💥 Поражение")+'</h3><p>Рейтинг: <b>'+(r.dA>0?"+":"")+r.dA+'</b> → '+r.r+' · '+DG_SCI+' +'+r.sh+' · опыт +'+r.xp+'</p><p class="cln">Боёв сегодня осталось: '+r.left+'</p><button type="button" class="craftbtn" id="dgab-ok">'+(r.left>0?"⚔️ Ещё бой":"Готово")+'</button>';
  try{if(r.win){sfx.fanfare&&sfx.fanfare();burst(2);hapN("success")}else hapN("error")}catch(e){}
  $("dgab-ok").onclick=()=>{closeModal();dgaD=null;dgKey="";renderAll();dgSub="arena";setTimeout(()=>{dgSubDraw();const g=$("dg-seg");if(g)g.scrollIntoView({block:"start"})},80)}}
/* ===================== 🐉 дракон рядом с ником (чат, топы) и на главной ===================== */
const dgLookCache={},dgSvgCache={};let dgLookQ=new Set(),dgLookT=0;
function dgNickSvg(L){const k=L.join("|");if(!dgSvgCache[k])dgSvgCache[k]=dgMini({b:L[0],lv:L[1]||1,skin:L[2]||null,evo:L[3]||null,inv:[],eq:{}});return dgSvgCache[k]}
function dgNickFill(){document.querySelectorAll(".nkdg[data-dgu]:not([data-f])").forEach(e=>{const u=+e.dataset.dgu,L=dgLookCache[u];if(L===undefined){dgLookQ.add(u);return}e.dataset.f="1";if(L){e.innerHTML=dgNickSvg(L);e.title="Дракон игрока"}else e.remove()});
  if(dgLookQ.size&&!dgLookT&&ONLINE)dgLookT=setTimeout(async()=>{const ids=[...dgLookQ].slice(0,100);ids.forEach(i=>dgLookQ.delete(i));let r=null;try{r=await act("dg_looks",{uids:ids})}catch(e){}dgLookT=0;ids.forEach(i=>dgLookCache[i]=r&&r[i]?r[i]:null);dgNickFill()},250)}
{const _fx=fxName;fxName=function(el,prefix,name,uid){_fx(el,prefix,name,uid);try{if(uid>0&&ONLINE&&el&&!el.querySelector(".nkdg")){const s=document.createElement("span");s.className="nkdg";s.dataset.dgu=uid;el.appendChild(s);setTimeout(dgNickFill,0)}}catch(e){}}}
setInterval(()=>{try{dgNickFill()}catch(e){}},1500);
/* летающий дракончик на главной: тап — к дракону */
function dgFlyMain(){const D=dgOf();let f=$("dgfly");const sec=$("sec-spin");if(!D){try{dgEggFly()}catch(e){}if(f)f.hidden=true;return}{const ef=$("eggfly");if(ef)ef.hidden=true}if(!sec||sec.hidden||dgAway(D,NOW())||!$("modal").hidden||document.querySelector(".onb,#onb")){if(f)f.hidden=true;return}
  const k=[D.b,D.lv,D.skin||"",D.evo||""].join("|");if(!f){f=document.createElement("button");f.type="button";f.id="dgfly";f.className="dgmf";f.setAttribute("aria-label","Мой дракон");document.body.appendChild(f);f.onclick=()=>{hap("light");setTab("dragon")}}
  f.hidden=false;if(f.dataset.k!==k){f.dataset.k=k;f.innerHTML='<span>'+dgNickSvg([D.b,D.lv,D.skin||null,D.evo||null])+'</span><em class="dgfb" hidden></em>'}
  const now=NOW();if(!f._t||now-f._t>14e3){f._t=now;const b=f.querySelector(".dgfb");if(b&&Math.random()<.6){b.textContent=dgSay(D,dgInfo(D),1);b.hidden=false;setTimeout(()=>{b.hidden=true},4500)}}}
{const _ra7=renderAll;renderAll=function(){_ra7();try{dgFlyMain()}catch(e){}}}
setInterval(()=>{try{dgFlyMain()}catch(e){}},3000);

/* ===================== 💬 настроение, речь, сон и утро ===================== */
const mskH=()=>new Date(NOW()+3*3600e3).getUTCHours();
const dgWakeU=()=>{try{return +localStorage.getItem("we-dgwake")||0}catch(e){return 0}};
const dgSleeping=()=>{const h=mskH();return (h>=23||h<7)&&NOW()>dgWakeU()};
function dgMood(D,I){if(dgAway(D,NOW()))return {ic:"🧭",n:"в походе",k:"away"};if(dgSleeping())return {ic:"😴",n:"спит",k:"sleep"};
  if(I.hungry)return {ic:"😫",n:"голодный",k:"hungry"};const tp=(D.tp||0)+dgPend;
  if(I.sat>=60&&tp>=50)return {ic:"🥰",n:"счастлив",k:"happy"};if(I.sat>=40&&(tp>=10||(D.fd||0)>0))return {ic:"😊",n:"доволен",k:"ok"};return {ic:"🥺",n:"скучает",k:"sad"}}
function dgSay(D,I,short){const nm=S&&S.nick?S.nick:"хозяин",M=dgMood(D,I),pick=a=>a[Math.floor(Math.random()*a.length)],h=mskH();
  if(M.k==="away")return pick(["Я в походе, скоро вернусь с добычей! 🎒","Нашёл сундук… кажется 👀"]);
  if(M.k==="sleep")return pick(["Zzz… приходи утром ☀️","Мне снятся легендарные карточки… 💤","Тссс, я сплю 😴"]);
  if(M.k==="hungry")return pick([nm+", я голодный! 🍖","Покорми меня, пожалуйста… 🥺","Живот урчит громче грома ⛈"]);
  if(D.exp&&!dgAway(D,NOW()))return pick(["Я вернулся! Забирай добычу 🎒","Смотри, что я принёс! ✨"]);
  if(h>=7&&h<12&&D.morn!==today(NOW()))return pick(["Доброе утро, "+nm+"! ☀️","Ура, ты проснулся! ☀️"]);
  if(M.k==="sad")return pick(["Погладь меня, "+nm+"… 💜","Я скучал по тебе!","Поиграешь со мной? 🥺"]);
  const L=["Ты лучший, "+nm+"! 💜","Пойдём на арену? ⚔️","Хочу в поход за гемами 💎","Я стану самым сильным драконом!","Сегодня выпадет легенда, я чувствую 🔮","Мур-р-р… 🐉"];
  if(!(D.sock||[]).some(Boolean))L.push("Хочу блестящий гем 💎");if((S.dgA&&S.dgA.d===today(NOW())?S.dgA.n:0)<DGA.day)L.push("На арене ждут соперники ⚔️");
  return pick(L)}
let dgSayT=0,dgSayLast="";
function dgLive(D,I){const M=dgMood(D,I),mo=$("dg-mood");if(mo)mo.innerHTML=M.ic+" "+M.n;
  const st=$("dg-stage");if(st){st.classList.toggle("sleep",M.k==="sleep");st.classList.toggle("away",M.k==="away")}
  const aw=$("dg-away");if(aw){const E=D.exp&&DG_EXP.find(x=>x.k===D.exp.k);aw.innerHTML=M.k==="away"&&E?'<i>'+E.ic+'</i><b>В походе: '+E.n+'</b><small>вернётся через '+tleft(Math.max(0,D.exp.end-NOW()))+'</small>':""}
  const tip=$("dg-tip");if(tip&&(NOW()-dgSayT>8000||!dgSayLast)){dgSayT=NOW();dgSayLast=dgSay(D,I);tip.textContent=dgSayLast;tip.classList.remove("pop");void tip.offsetWidth;tip.classList.add("pop")}
  /* утро */
  const mn=$("dg-morn"),h=mskH();if(mn){const ok=h>=7&&h<12&&D.morn!==today(NOW())&&!dgAway(D,NOW());mn.innerHTML=ok?'<button type="button" class="dgmorn" id="dgmorn-go">☀️ Доброе утро! Поздоровайся с драконом: +200 опыта и 🎴</button>':"";if(ok)$("dgmorn-go").onclick=async()=>{const r=await act("dg_morning");if(r){sfx.coin();hapN("success");burst(1);toast("☀️ Дракон рад тебя видеть! +"+r.xp+" опыта и +1 🎴");dgSayLast="";renderAll()}}}
  /* походы */
  const ex=$("dg-exp");if(ex){let h2="",k="";const now=NOW();
    if(D.exp&&now>=D.exp.end){k="done";h2='<button type="button" class="dgexp-done" id="dgexp-end">🎒 Дракон вернулся! Забрать добычу</button>'}
    else if(D.exp){const E=DG_EXP.find(x=>x.k===D.exp.k)||DG_EXP[0],pc=Math.min(1,(now-D.exp.at)/(D.exp.end-D.exp.at));k="away"+Math.floor(now/1000);h2='<div class="dgexp-on"><b>'+E.ic+' Поход: '+E.n+'</b><div class="dgbar"><i style="transform:scaleX('+pc+')"></i></div><small>вернётся через '+tleft(D.exp.end-now)+(S.pm?" · бот напишет, когда вернётся":"")+'</small><div class="dgm-b"><button type="button" class="mini2" id="dgexp-back">↩️ Вернуть сейчас</button><button type="button" class="mini2" id="dgexp-fast"'+(D.fastD===today(now)?' disabled':'')+'>⚡ Завершить · '+fmtN(DG_FAST*E.h)+' 🪙</button></div></div>'}
    else{k="pick"+(I.hungry?1:0);h2='<div class="dgexp-h">🧭 Отправь дракона в поход за добычей</div><div class="dgexp-l">'+DG_EXP.map(E=>'<button type="button" data-exp="'+E.k+'"><i>'+E.ic+'</i><b>'+E.n+'</b><small>'+E.h+' ч · '+DG_SCI+' '+E.sh[0]+'–'+E.sh[1]+(E.gem>=.3?' · 💎 '+Math.round(E.gem*100)+'%':' · 💎 шанс')+(E.item?' · вещи':'')+(E.sp?' · +'+E.sp+'🎴':'')+'</small></button>').join("")+'</div>'+(I.hungry?'<p class="dgwarn">Голодный дракон в поход не пойдёт — сначала покорми</p>':'')}
    if(ex.dataset.k!==k){ex.dataset.k=k;ex.innerHTML=h2;
      const bb=$("dgexp-back");if(bb)bb.onclick=async()=>{if(!confirm("Вернуть дракона сейчас? Получишь чешую и опыт за прошедшее время, но без вещей и гемов."))return;bb.disabled=true;const r=await act("dg_exp_back");if(!r){bb.disabled=false;return}dgLootSheet(r);dgKey="";renderAll()};
      const fb=$("dgexp-fast");if(fb)fb.onclick=async()=>{fb.disabled=true;const r=await act("dg_exp_fast");if(!r){fb.disabled=false;return}updCash();dgLootSheet(r);dgKey="";renderAll()};
      const eb=$("dgexp-end");if(eb)eb.onclick=async()=>{eb.disabled=true;const r=await act("dg_exp_end");if(!r){eb.disabled=false;return}dgLootSheet(r);dgKey="";renderAll()};
      ex.querySelectorAll("[data-exp]").forEach(b=>b.onclick=async()=>{b.disabled=true;const r=await act("dg_exp",{k:b.dataset.exp});if(!r){b.disabled=false;return}hap("medium");const E=DG_EXP.find(x=>x.k===b.dataset.exp);toast(E.ic+" Дракон ушёл в поход «"+E.n+"». Вернётся через "+E.h+" ч");if(!S.pm)setTimeout(()=>{try{askPm()}catch(e){}},1500);dgKey="";renderAll()})}
    else if(k.startsWith("away")){const sm=ex.querySelector("small"),bar=ex.querySelector(".dgbar i");if(sm&&D.exp)sm.textContent="вернётся через "+tleft(D.exp.end-now)+(S.pm?" · бот напишет, когда вернётся":"");if(bar&&D.exp)bar.style.transform="scaleX("+Math.min(1,(now-D.exp.at)/(D.exp.end-D.exp.at))+")"}}}
setInterval(()=>{try{const D=dgOf();if(D&&$("dg-stage")&&!$("sec-dragon").hidden)dgLive(D,dgInfo(D))}catch(e){}},1000);
function dgLootSheet(r){const m=$("modal"),sh=$("msheet"),E=DG_EXP.find(x=>x.k===r.k)||DG_EXP[0];m.hidden=false;
  sh.innerHTML='<div class="box nickbox dgloot"><h3>🎒 Добыча из похода «'+E.n+'»</h3><div class="dgloot-l"><div>'+DG_SCI+'<b>+'+r.sh+'</b><small>чешуи</small></div><div>⭐<b>+'+r.xp+'</b><small>опыта</small></div>'+(r.sp?'<div>🎴<b>+'+r.sp+'</b><small>прокрутки</small></div>':'')+(r.apple?'<div>🍏<b>+1</b><small>яблоко</small></div>':'')+
   r.gems.map(g=>'<div class="gm">'+dgGemSVG(g,40)+'<b>'+dgGemName(g)+'</b><small>гем!</small></div>').join("")+(r.item?'<div class="it">'+dgItemTile(r.item,{static:1})+'<small>'+DG_R[r.item.r].n.toLowerCase()+' вещь</small></div>':'')+'</div>'+
   (r.gems.length?'<p class="cln">Вставь гем в дракона во вкладке «💎 Гемы» — он засияет!</p>':'')+'<button type="button" class="craftbtn" id="dgloot-ok">'+(r.gems.length?"💎 К гемам":"Отлично!")+'</button></div>';
  try{sfx.fanfare&&sfx.fanfare();burst(r.gems.length?3:1);hapN("success")}catch(e){}
  $("dgloot-ok").onclick=()=>{closeModal();if(r.gems.length){dgSub="gem";dgSubDraw();setTimeout(()=>{const g=$("dg-seg");if(g)g.scrollIntoView({block:"start",behavior:"smooth"})},80)}}}
/* ===================== 💎 гемы ===================== */
function dgGemName(g){const m=/^([a-z]+)(\d)$/.exec(g)||[0,"ruby",1];return DG_GEM[m[1]].n+" "+DG_GEM_G[m[2]-1]}
function dgGemSVG(g,sz){const m=/^([a-z]+)(\d)$/.exec(g)||[0,"ruby","1"],c=DG_GEM[m[1]].c,t=+m[2],id="gm"+(++dgUid);
  return `<svg viewBox="0 0 40 40" width="${sz}" height="${sz}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(c,.6)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${shade(c,-.45)}"/></linearGradient></defs>${t>=2?`<circle cx="20" cy="21" r="18" fill="${c}" opacity="${t>=3?.35:.2}"/>`:""}<path d="M8 15 L14 7 L26 7 L32 15 L20 34 Z" fill="url(#${id})" stroke="#0d1030" stroke-width="2.4" stroke-linejoin="round"/><path d="M8 15 L32 15 M14 7 L17 15 L20 34 L23 15 L26 7" fill="none" stroke="#fff" stroke-width="1.2" opacity=".55"/><path d="M15 9 L18 9 L16 13 Z" fill="#fff" opacity=".9"/>${t>=3?`<path d="M33 4 l1.5 3 3 1.5 -3 1.5 -1.5 3 -1.5 -3 -3 -1.5 3 -1.5 Z" fill="#fff"/>`:""}</svg>`}
function dgGemHTML(){const D=dgOf(),n=dgSockN(D),so=D.sock||[],G=D.gems||{},keys=Object.keys(G).filter(k=>G[k]>0).sort((a,b)=>(+b.slice(-1))-(+a.slice(-1))||a.localeCompare(b));
  const lockLv=i=>i===1?DG_STAGE[2].lv:DG_STAGE[4].lv;
  let h='<div class="dggem-s">'+[0,1,2].map(i=>i<n?'<button type="button" class="dgsock'+(so[i]?" on":"")+'" data-gsock="'+i+'" style="--gc:'+(so[i]?DG_GEM[so[i].replace(/\d$/,"")].c:"#fff3")+'">'+(so[i]?dgGemSVG(so[i],44)+'<small>'+dgGemName(so[i])+'<br>+'+Math.round(DG_GEM[so[i].replace(/\d$/,"")].b[+so[i].slice(-1)-1]*100)+'% '+DG_GEM[so[i].replace(/\d$/,"")].d+'</small><em>вынуть</em>':'<i>＋</i><small>свободно</small>')+'</button>':'<div class="dgsock lock"><i>🔒</i><small>с '+lockLv(i)+' ур.</small></div>').join("")+'</div>';
  h+='<div class="dggem-h"><b>Шкатулка гемов</b><small>нажми на гем — он встанет в свободное гнездо</small></div>';
  h+=keys.length?'<div class="dggem-l">'+keys.map(g=>{const k=g.replace(/\d$/,""),t=+g.slice(-1);return '<div class="dggem"><button type="button" data-gput="'+g+'">'+dgGemSVG(g,42)+'<b>'+dgGemName(g)+'</b><small>+'+Math.round(DG_GEM[k].b[t-1]*100)+'% '+DG_GEM[k].d+'</small><u>×'+G[g]+'</u></button>'+(t<3&&G[g]>=DG_GEM_MERGE?'<button type="button" class="dggem-m" data-gmerge="'+g+'">✨ 3 → '+DG_GEM[k].n+' '+DG_GEM_G[t]+'</button>':(t<3?'<small class="dggem-n">'+G[g]+'/'+DG_GEM_MERGE+' до улучшения</small>':''))+'</div>'}).join("")+'</div>':'<p class="cln">Гемов пока нет. Их приносят походы (чем дольше, тем чаще), победы на арене и королевский сундук.</p>';
  h+='<div class="dghow"><h4>Гемы</h4><ul>'+Object.keys(DG_GEM).map(k=>'<li><span style="color:'+DG_GEM[k].c+'">◆</span> <b>'+DG_GEM[k].n+'</b>: +'+DG_GEM[k].b.map(x=>Math.round(x*100)).join("/")+'% '+DG_GEM[k].d+'</li>').join("")+'</ul><p class="cln">3 одинаковых гема сливаются в гем следующего уровня (I → II → III). Гнёзд для гемов: 1, с '+DG_STAGE[2].lv+' уровня — 2, с '+DG_STAGE[4].lv+' — 3. Чем сильнее гем, тем ярче сияет дракон.</p></div>';
  return h}

/* ===================== 🥚 яйцо само просит: «одна история в Telegram — и я вылуплюсь» ===================== */
const EGG_SAY=n=>["Выпусти меня! 🥺","Разбей скорлупу — я уже готов! 🔨","Мне тут темно и тесно… помоги, "+n+"! 🥚","Один тап — и мы встретимся! 🐉","Другие драконы уже летают… а я жду тебя 😢"];
function dgEggEnhance(){const st=document.querySelector(".dge-st"),sty=document.querySelector(".dge-sty"),prog=document.querySelector(".dge-prog"),or=document.querySelector(".dge-or");if(!st)return;
  if(sty&&prog&&DG.fr){const h=document.createElement("div");h.className="dge-hero";h.innerHTML='<b>📲 Всего 1 история в Telegram — и дракон твой!</b><small>Яйцо треснет сразу. Друзей звать не обязательно.</small>';prog.parentNode.insertBefore(h,prog);prog.parentNode.insertBefore(sty,prog);if(or){or.querySelector("span").textContent="или позови друзей";prog.parentNode.insertBefore(or,prog)}
    const tgb=$("dgs-tg");if(tgb){tgb.classList.add("dge-big");tgb.textContent="📲 Выложить историю в Telegram"}}
  let b=st.querySelector(".dge-say");if(!b){b=document.createElement("div");b.className="dge-say";st.appendChild(b)}
  const nm=S&&S.nick?S.nick:"друг",L=EGG_SAY(nm);let i=0;const show=()=>{if(!document.body.contains(b))return clearInterval(tm);b.textContent=L[i++%L.length];b.classList.remove("pop");void b.offsetWidth;b.classList.add("pop")};show();const tm=setInterval(show,4500)}
function dgEggFly(){let f=$("eggfly");const sec=$("sec-spin");const off=!S||!ONLINE||S.dg||S.dgStory||!sec||sec.hidden||!$("modal").hidden||document.querySelector(".onb,#onb")||(typeof isPathNewbie==="function"&&isPathNewbie());
  if(off){if(f)f.hidden=true;return}
  if(!f){f=document.createElement("button");f.type="button";f.id="eggfly";f.className="dgmf eggf";f.setAttribute("aria-label","Тайное яйцо");document.body.appendChild(f);f.innerHTML='<span>'+dgEggSVG(2)+'</span><em class="dgfb"></em>';
    f.onclick=()=>{hap("light");setTab("dragon");setTimeout(()=>{const t=$("dge-go");if(t)t.scrollIntoView({block:"center",behavior:"smooth"})},400)}}
  f.hidden=false;const now=NOW();if(!f._t||now-f._t>10e3){f._t=now;const b=f.querySelector(".dgfb"),L=EGG_SAY(S.nick||"друг");b.textContent=L[Math.floor(Math.random()*L.length)];b.hidden=false;setTimeout(()=>{b.hidden=true},5000)}}
setInterval(()=>{try{if(!dgOf())dgEggFly()}catch(e){}},2500);
/* ---------- 🎾 игра с драконом и ⏰ разбудить ночью ---------- */
function dgPlayBar(){const D=dgOf(),stg=$("dg-stage");let b=$("dgplay");if(!D||!stg||$("sec-dragon").hidden){return}
  if(!b){b=document.createElement("div");b.id="dgplay";b.className="dgplay";stg.after(b);
    b.onclick=e=>{const t=e.target.closest("[data-dp]");if(!t)return;hap("light");if(t.dataset.dp==="wake")dgWake();else dgGame()}}
  const d=today(NOW()),n=D.pl&&D.pl.d===d?D.pl.n:0,left=DG_PLAY-n,sleep=dgSleeping(),away=dgAway(D,NOW());
  const k=[left,sleep,away].join();if(b.dataset.k===k)return;b.dataset.k=k;
  b.innerHTML=away?"":sleep?'<button type="button" class="dgpb wake" data-dp="wake">⏰ Разбудить дракона<small>ночью он спит, но ради тебя проснётся</small></button>':
    '<button type="button" class="dgpb" data-dp="play"'+(left<=0?" disabled":"")+'>🎾 Поиграть с драконом<small>'+(left>0?"лови мячики — опыт и чешуя · осталось "+left+" из "+DG_PLAY:"на сегодня наигрался — приходи завтра")+'</small></button>'}
function dgWake(){try{localStorage.setItem("we-dgwake",NOW()+2*3600e3)}catch(e){}const st=$("dg-stage");if(st){st.classList.remove("sleep");st.classList.add("dgwk");setTimeout(()=>st.classList.remove("dgwk"),1400)}
  try{sfx.reveal(2)}catch(e){}hapN("success");const tip=$("dg-tip");if(tip){tip.textContent=["*зевает* Ммм… ладно, поиграем! 🥱","Ты чего не спишь? 😄 Ну давай!","Я проснулся! Что будем делать? 🐉"][Math.floor(Math.random()*3)];tip.classList.remove("pop");void tip.offsetWidth;tip.classList.add("pop")}
  dgKey="";renderAll()}
let dgGameOn=false;
function dgGame(){if(dgGameOn)return;const st=$("dg-stage");if(!st)return;dgGameOn=true;st.scrollIntoView({block:"center",behavior:"smooth"});
  const o=document.createElement("div");o.className="dggame";o.innerHTML='<div class="dgg-h"><b id="dgg-n">0</b> / 8 🎾</div><div class="dgg-c" id="dgg-c">3</div>';st.appendChild(o);
  let hits=0,i=0,ball=null;const N=8,cnt=$("dgg-c");
  const step=()=>{if(ball)ball.remove();if(i>=N)return end();i++;ball=document.createElement("button");ball.type="button";ball.className="dgball";ball.textContent=["🎾","🍎","⚽","🔥"][i%4];
    ball.style.left=(10+Math.random()*70)+"%";ball.style.top=(12+Math.random()*60)+"%";o.appendChild(ball);
    ball.onpointerdown=ev=>{ev.stopPropagation();hits++;$("dgg-n").textContent=hits;try{sfx.coin()}catch(e){}hap("light");const b=ball;b.classList.add("got");ball=null;
      const hd=st.querySelector(".dghd")||st;st.classList.remove("dgjump");void st.offsetWidth;st.classList.add("dgjump");setTimeout(()=>b.remove(),300);clearTimeout(tm);tm=setTimeout(step,280)};
    tm=setTimeout(step,Math.max(650,1100-i*55))};
  let tm=null,c=3;cnt.textContent=c;const cd=setInterval(()=>{c--;if(c>0){cnt.textContent=c;try{sfx.rumble(1)}catch(e){}}else{clearInterval(cd);cnt.remove();step()}},600);
  async function end(){const r=await act("dg_play",{hits});o.innerHTML='<div class="dgg-end"><b>'+(hits>=7?"🏆 Супер!":hits>=4?"👍 Неплохо!":"😅 Ещё разок?")+'</b><span>'+hits+' из 8 пойманы</span>'+(r?'<em>+'+r.xp+' опыта · +'+r.sh+' 🪶 чешуи</em>':'')+'</div>';
    if(r){try{sfx.fanfare()}catch(e){}burst(hits>=6?3:1);hapN("success")}setTimeout(()=>{o.remove();dgGameOn=false;dgKey="";renderAll()},2200)}}
setInterval(()=>{try{dgPlayBar()}catch(e){}},1500);
{const _ra=renderAll;renderAll=function(){_ra.apply(this,arguments);try{dgPlayBar()}catch(e){}}}
/* ---------- 💭 желания дракона на сегодня ---------- */
function dgWishBar(){const D=dgOf(),pb=$("dgplay");let b=$("dgwish");if(!D||!pb||$("sec-dragon").hidden)return;
  if(!b){b=document.createElement("div");b.id="dgwish";b.className="dgwish";pb.after(b);
    b.onclick=async e=>{const t=e.target.closest("[data-wk]");if(!t)return;t.disabled=true;hap("light");const r=await act("dg_wish",{k:t.dataset.wk});
      if(r){try{sfx.coin()}catch(x){}hapN("success");burst(r.all?3:1);toast(DG_WISH[r.k].ic+" Желание исполнено! +"+r.xp+" опыта · +"+r.sh+" 🪶"+(r.all?" · все три: +"+r.all.sp+" 🎴":""));b.dataset.k="";renderAll()}else t.disabled=false}}
  const W=dgWishes(D,NOW()),k=JSON.stringify(W);if(b.dataset.k===k)return;b.dataset.k=k;
  b.innerHTML='<div class="dgw-h"><b>💭 Желания дракона</b><small>'+W.got.length+' из 3'+(W.all?' · бонус получен ✅':' · все три — +'+DG_WISH_ALL.sp+' 🎴')+'</small></div>'+W.l.map(x=>{const Q=DG_WISH[x],p=Math.min(Q.need,W.p[x]||0),done=W.got.includes(x),ok=p>=Q.need;
    return '<div class="dgw'+(done?" done":ok?" ok":"")+'"><i>'+Q.ic+'</i><span><b>'+Q.n+'</b><u><s style="width:'+(p/Q.need*100)+'%"></s></u></span>'+(done?'<em>✅</em>':ok?'<button type="button" class="mini2" data-wk="'+x+'">Забрать</button>':'<em>'+p+'/'+Q.need+'</em>')+'</div>'}).join("")}
setInterval(()=>{try{dgWishBar()}catch(e){}},1500);
{const _ra=renderAll;renderAll=function(){_ra.apply(this,arguments);try{dgWishBar()}catch(e){}}}
/* ===================== 🐉 Земля драконов на карте мира: логова держат только драконы ===================== */
const DGL_R=31;
const DGL_CELLS=hexIsland(MAP_DG.length,DGL_R,195,246).map((p,k)=>({...p,id:MAP_DG[k]}));
function dgLandSVG(){const R=DGL_R,regs={};(MD.regs||[]).forEach(r=>regs[r.id]=r);const me=S.uid,col=u=>u===me?"#ffd23f":`hsl(${(u*2654435761>>>0)%360},85%,60%)`,lk=!MD.dgp;
  let h=`<defs><radialGradient id="dls" cx=".5" cy=".55" r=".75"><stop offset="0" stop-color="#5a1206"/><stop offset=".55" stop-color="#2a0806"/><stop offset="1" stop-color="#0c0204"/></radialGradient>
   <radialGradient id="dlg"><stop offset="0" stop-color="#ff7a1a" stop-opacity=".75"/><stop offset="1" stop-color="#ff3a00" stop-opacity="0"/></radialGradient>
   <linearGradient id="dlh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b2a1c"/><stop offset="1" stop-color="#2e0f0c"/></linearGradient>
   <linearGradient id="dlt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf4a"/><stop offset="1" stop-color="#a8460a"/></linearGradient>
   <linearGradient id="dll" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb02e"/><stop offset=".5" stop-color="#ff4d00"/><stop offset="1" stop-color="#ffb02e"/></linearGradient>
   <filter id="dlb"><feGaussianBlur stdDeviation="3"/></filter><clipPath id="dlfc"><path d="M0 0 h18 l-5 6 l5 6 h-18z"/></clipPath></defs>
   <rect width="390" height="470" fill="url(#dls)"/>
   <g class="dl-lava" fill="none" stroke="url(#dll)" stroke-linecap="round"><path d="M-10 420 C 60 390, 90 450, 160 425 S 280 400, 400 440" stroke-width="7" opacity=".7"/><path d="M-10 60 C 70 90, 120 30, 210 60 S 330 90, 400 50" stroke-width="5" opacity=".55"/></g>
   <ellipse cx="195" cy="250" rx="185" ry="170" fill="url(#dlg)" opacity=".45" class="dl-pulse"/>
   <g class="dl-smoke" fill="#2a1a1a" opacity=".55" filter="url(#dlb)"><circle cx="40" cy="120" r="26"/><circle cx="350" cy="330" r="30"/><circle cx="330" cy="110" r="18"/><circle cx="60" cy="350" r="22"/></g>
   <text x="18" y="452" font-size="26">🌋</text><text x="342" y="452" font-size="24">🌋</text><text x="330" y="44" font-size="20" class="dl-fly">🐉</text><text x="22" y="40" font-size="16" class="dl-fly b">🐲</text>`;
  DGL_CELLS.forEach(p=>{h+=`<polygon points="${hexP(p.x,p.y+5,R+6)}" fill="#120404" opacity=".85"/><polygon points="${hexP(p.x,p.y+3,R+4)}" fill="#ff5a14" opacity=".35" filter="url(#dlb)"/>`});
  let fl="";
  DGL_CELLS.forEach(p=>{const i=p.id,o=regs[i],M=MAP_R[i],thr=i===DGL_THRONE,mine=o&&o.owner===me;
    h+=`<g data-rg="${i}" style="cursor:pointer"><polygon points="${hexP(p.x,p.y,R-1)}" fill="url(#${thr?"dlt":"dlh"})" stroke="${o&&o.owner?col(o.owner):"#ff9a5a"}" stroke-opacity="${o&&o.owner?1:.55}" stroke-width="${o&&o.owner?3.5:1.4}" opacity="${lk?.72:1}"/>
     <polygon points="${hexP(p.x,p.y-1,R-7)}" fill="none" stroke="#ffd9a8" stroke-opacity=".2"/>${i===mapSel?`<polygon points="${hexP(p.x,p.y,R+2)}" fill="none" stroke="#fff" stroke-width="4"/>`:""}
     <text x="${p.x}" y="${p.y+4}" font-size="${thr?22:16}" text-anchor="middle">${o&&o.owner?"🐉":M[1]}</text>
     <text x="${p.x}" y="${p.y+17}" font-size="6" font-weight="900" fill="#fff" stroke="#2a0604" stroke-width="2.2" paint-order="stroke" text-anchor="middle">${M[0].length>12?M[0].split(" ")[0]:M[0]}</text>
     ${o&&o.dg?`<text x="${p.x}" y="${p.y-12}" font-size="6" font-weight="900" fill="#ffd23f" stroke="#2a0604" stroke-width="2" paint-order="stroke" text-anchor="middle">⚡${fmtN(o.dg.pow)}</text>`:""}
     ${lk?`<text x="${p.x}" y="${p.y-9}" font-size="9" text-anchor="middle">🔒</text>`:""}${o&&o.shield?`<text x="${p.x-17}" y="${p.y-6}" font-size="8">🛡</text>`:""}<polygon points="${hexP(p.x,p.y,R)}" fill="transparent"/></g>`;
    if(o&&o.owner){const C=MFC[o.flag]||MFC[""],nm=mine?"🐉 ТЫ":String(o.oname||"?").slice(0,8),w=Math.max(26,nm.length*5+8);
      fl+=`<g pointer-events="none"><line x1="${p.x+11}" y1="${p.y-27}" x2="${p.x+11}" y2="${p.y-12}" stroke="#2a1608" stroke-width="2"/><g transform="translate(${p.x+12},${p.y-27})">${o.flag==="photo"&&o.ph?`<image href="${API_URL.replace(/\/$/,"")}/mp/${o.owner}" width="18" height="12" preserveAspectRatio="xMidYMid slice" clip-path="url(#dlfc)"/>`:`<path d="M0 0 h18 l-5 6 l5 6 h-18z" fill="${C[0]}"/><path d="M0 0 h9 v12 h-9z" fill="${C[1]}" opacity=".6"/>`}<path d="M0 0 h18 l-5 6 l5 6 h-18z" fill="none" stroke="#fff" stroke-width=".8"/></g>
       <rect x="${p.x-22}" y="${p.y-35}" width="${w}" height="10" rx="5.5" fill="${mine?"#ffd23f":"rgba(30,4,2,.88)"}"/><text x="${p.x-22+w/2}" y="${p.y-27.6}" font-size="6.2" font-weight="900" fill="${mine?"#3a0a00":"#fff"}" text-anchor="middle">${escH(nm)}</text></g>`}});
  const t=DGL_CELLS[0];h+=`<g pointer-events="none"><circle cx="${t.x+15}" cy="${t.y-13}" r="7" fill="#3a1600" stroke="#ffd23f" stroke-width="1.5"/><text x="${t.x+15}" y="${t.y-10}" font-size="8" text-anchor="middle">👑</text></g>`;
  return h+fl}
let mapDgTac="rush";
function mapDgSheet(i){const r=(MD.regs||[]).find(x=>x.id===i)||{id:i},M=MAP_R[i],I=mapInc(i),m=$("modal"),sh=$("msheet"),mine=r.owner===S.uid,D=dgOf(),P=MD.dgp,thr=i===DGL_THRONE;m.hidden=false;
  const myLair=(MD.regs||[]).find(x=>x.owner===S.uid&&MAP_Z(x.id)===3);
  let body=`<div class="ms-h"><b>${M[1]} ${M[0]}</b><em style="background:${MAP.zc[3]}">🐉 ${MAP.zn[3]} · +${fmtN(I.c)} 🪙/ч${thr?" · 👑 ×"+MAP.dthr:""}</em></div>`;
  if(!D||!P)body+=`<p class="ms-lock">🥚 Сюда пускают только с драконом. Выведи своего дракона — и он сможет захватить логово!</p><button type="button" class="craftbtn" id="mdg-egg">🐉 К дракону</button>`;
  else if(mine)body+=`<p class="ms-sub">Твой дракон охраняет логово уже ${tleft(NOW()-r.since)}${r.shield?" · 🛡 щит ещё "+tleft(r.shield-NOW()):""} · отбито атак: ${r.def_n||0}</p><div class="mdg-v one"><div class="mdg-s me"><span>${dgMini(D)}</span><b>${escH(D.name||"Твой дракон")}</b><small>мощь ${dgFmt(P.pow)}</small></div></div>
    <p class="ms-note">Логово приносит +${fmtN(I.c)} 🪙 и +${fmtN(I.r)} 💠 в час. Сила хранителя — это сила твоего дракона: качай его, и логово будет держаться крепче.</p><div class="ms-b"><button type="button" class="ghost" id="ms-leave">Покинуть логово</button></div>`;
  else{const op=r.dg,fat=Math.min(MAP.dfatMax,MAP.dfat*(r.def_n||0)),pb=op?Math.round(op.pow*(1-fat)):Math.round(P.pow*.87),ch=dgaChance(P.pow,pb,P.el,op?op.el:null);
    body+=`<p class="ms-sub">${r.owner?"Хозяин логова: <b>"+escH(r.oname||"?")+"</b>"+(r.shield?" · 🛡 щит ещё "+tleft(r.shield-NOW()):"")+(r.def_n?" · хранитель устал ×"+r.def_n:""):"Логово свободно, но его сторожит 🌿 дикий дракон. Победи — и логово твоё (атака не тратится)"}</p>
    <div class="mdg-v"><div class="mdg-s me"><span>${dgMini(D)}</span><b>Твой ${P.el?DG_EL[P.el]:""}</b><small>мощь ${dgFmt(P.pow)}</small></div><div class="dgab-vs">VS</div>
     <div class="mdg-s op"><span>${op?dgaMiniOf(op):'<i class="mdg-wild">🐲</i>'}</span><b>${op?escH(op.dn||r.oname||"Дракон")+" "+(op.el?DG_EL[op.el]:""):"Дикий дракон"}</b><small>мощь ${op?"":"~"}${dgFmt(pb)}${fat?" (−"+Math.round(fat*100)+"%)":""}</small></div></div>
    <div class="dgab-ch">Шанс победы: <b>${ch}%</b></div>
    <div class="dgab-tac">${Object.keys(DGA_TAC).map(k=>`<button type="button" class="${mapDgTac===k?"on":""}" data-tac="${k}"><i>${DGA_TAC[k].ic}</i><b>${DGA_TAC[k].n}</b><small>${DGA_TAC[k].d}</small></button>`).join("")}</div>
    <button type="button" class="ms-go" id="ms-go"${r.shield||myLair?" disabled":""}>${myLair?"Твой дракон уже держит «"+MAP_R[myLair.id][0]+"»":r.owner?"🔥 Напасть на логово":"🐉 Изгнать дикого дракона"}</button>
    <p class="ms-note">${r.owner?"Тратит 1 атаку (сегодня: "+Math.max(0,MD.att.left)+"). Победишь — логово твоё и щит на 3 ч.":"Один дракон держит одно логово."} Твой дракон никуда не уходит — он продолжает биться на арене и расти.</p>`}
  sh.innerHTML='<div class="box nickbox mapsh mdg">'+body+'<button type="button" class="ghost" id="ms-x">Закрыть</button></div>';$("ms-x").onclick=closeModal;
  sh.onclick=e=>{const b=e.target.closest("[data-tac]");if(b){mapDgTac=b.dataset.tac;hap("light");mapDgSheet(i)}};
  const eg=$("mdg-egg");if(eg)eg.onclick=()=>{closeModal();const o=$("mapscr");if(o)o.remove();setTab("dragon")};
  const go=$("ms-go");if(go)go.onclick=async()=>{go.disabled=true;const res=await act("map_attack",{rid:i,tac:mapDgTac});if(!res){go.disabled=false;return}mapDgFight(res,i)};
  const lv=$("ms-leave");if(lv)lv.onclick=async()=>{if(await act("map_leave",{rid:i})){toast("🐉 Дракон вернулся домой");closeModal();await mapLoad();mapDraw()}}}
async function mapDgFight(r,i){const D=dgOf(),M=MAP_R[i],T=DGA_TAC,m=$("modal"),sh=$("msheet");m.hidden=false;const op=r.opp;
  sh.innerHTML='<div class="box dgab mdgf"><div class="mdgf-h"><small>🔥 БИТВА ЗА ЛОГОВО</small><b>'+M[1]+' '+M[0]+'</b></div><div class="dgab-v"><div class="dgab-s me" id="ab-me"><span>'+dgMini(D)+'</span><b>Ты</b><div class="dgab-hp"><i id="hp-a" style="width:100%"></i></div><small>'+T[r.ta].ic+' '+T[r.ta].n+'</small></div><div class="dgab-vs">VS</div><div class="dgab-s op" id="ab-op"><span>'+(r.wild?'<i class="mdg-wild">🐲</i>':dgaMiniOf(op))+'</span><b>'+escH(op.name)+'</b><div class="dgab-hp"><i id="hp-b" style="width:100%"></i></div><small id="ab-tb">🤫 тактика скрыта</small></div></div>'+
    '<div class="dgab-log" id="ab-log"></div><div class="dgab-res" id="ab-res" hidden></div></div>';
  const log=$("ab-log"),add=x=>{const d=document.createElement("div");d.innerHTML=x;log.appendChild(d)},wait=ms=>new Promise(z=>setTimeout(z,ms)),n=r.rounds.length;let ha=100,hb=100;
  try{sfx.rumble(2)}catch(e){}await wait(600);$("ab-tb").textContent=T[r.tb].ic+" "+T[r.tb].n;add('<p class="dgab-tl">'+(r.tw>0?"🎯 Ты угадал тактику! +15% силы":r.tw<0?"😬 Соперник переиграл тактикой: у него +15%":"🤝 Тактики равны")+(r.ela?" · 🔥 стихия +20% тебе":r.elb?" · ⚠️ стихия +20% сопернику":"")+'</p>');
  for(let k=0;k<n;k++){await wait(950);const x=r.rounds[k],aw=x[0]>=x[1],att=$(aw?"ab-me":"ab-op"),def=$(aw?"ab-op":"ab-me");if(!att||!def)return;
    att.classList.add("lunge");def.classList.add("hit");setTimeout(()=>{att.classList.remove("lunge");def.classList.remove("hit")},500);
    const f=document.createElement("i");f.className="dgab-fire "+(aw?"ltr":"rtl");f.textContent="🔥";log.parentNode.appendChild(f);setTimeout(()=>f.remove(),700);
    if(aw){hb=Math.max(1,hb-50);$("hp-b").style.width=hb+"%"}else{ha=Math.max(1,ha-50);$("hp-a").style.width=ha+"%"}try{aw?sfx.clash():hap("medium")}catch(e){}
    add('<p class="'+(aw?"w":"l")+'">Раунд '+(k+1)+': '+(aw?"твой дракон":"соперник")+' бьёт — <b>'+dgFmt(x[0])+'</b> : <b>'+dgFmt(x[1])+'</b></p>')}
  if(r.won)$("hp-b").style.width="0%";else $("hp-a").style.width="0%";await wait(700);const R=$("ab-res");if(!R)return;R.hidden=false;R.className="dgab-res show "+(r.won?"w":"l");
  R.innerHTML='<h3>'+(r.won?"🐉 ЛОГОВО ТВОЁ!":"💥 Хранитель выстоял")+'</h3><p>'+(r.won?M[0]+" под твоим флагом · 🛡 щит на 3 ч · доход +"+fmtN(mapInc(i).c)+" 🪙/ч":"Поменяй тактику или прокачай дракона — и возвращайся")+'</p><button type="button" class="craftbtn" id="dgab-ok">'+(r.won?"🗺 На карту":"🔥 Ещё раз")+'</button>';
  try{if(r.won){sfx.fanfare();burst(4);hapN("success")}else{sfx.lose();hapN("error")}}catch(e){}
  $("dgab-ok").onclick=async()=>{closeModal();await mapLoad();mapDraw();if(!r.won){mapSel=i;mapDgSheet(i)}}}

/* рамка аватара и герб — на плашке, в топах и в войне */
{const _ah=avaHTML;avaHTML=function(h,cls,avf){const f=avf===undefined?((S&&S.avfOn)||""):avf;return _ah(h,(cls||"")+(f&&!/avf-/.test(cls||"")?" avf-"+f:""))}}
{const _tr=topRow;topRow=function(it,i,kind){const d=_tr.apply(this,arguments);if(kind==="emp"||kind==="glory"){const e=d.querySelector(".e");if(e&&it.ava!=null&&HEROES[it.ava])e.innerHTML=avaHTML(it.ava,"",it.avf||"");const b=d.querySelector("b");if(b&&it.crest)b.insertAdjacentText("afterbegin",it.crest+" ")}return d}}
