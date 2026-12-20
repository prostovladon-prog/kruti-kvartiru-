/* 🎨 20.12: собственные портреты 16 героев новых эпох («Пепельный легион», «Эпоха открытий») — нарисованы целиком,
   в отдельном стиле, чтобы не повторять черты прежних героев. Подключаются через DETAILED[имя] (как «Сын сёгуна»). */
(function(){
if(typeof DETAILED==="undefined")return;
const K="#120a18";   // контур
const S=(d,f,w,extra)=>`<path d="${d}" fill="${f}" stroke="${K}" stroke-width="${w||3}" stroke-linejoin="round" stroke-linecap="round"${extra||""}/>`;
const L=(d,c,w,o)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w||2}" stroke-linecap="round" stroke-linejoin="round"${o!=null?` opacity="${o}"`:""}/>`;
/* ---------- ФОНЫ ---------- */
function bgAsh(u){let e="";for(let i=0;i<14;i++){const x=(i*53)%196+2,y=40+(i*37)%150,r=1.2+(i%3)*.7,d=(3+i%4)+"s";e+=`<circle cx="${x}" cy="${y}" r="${r}" fill="#ffb347"><animate attributeName="cy" values="${y};${y-70}" dur="${d}" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="${d}" repeatCount="indefinite"/></circle>`}
  return `<defs><linearGradient id="ab${u}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1a0606"/><stop offset=".55" stop-color="#5a1208"/><stop offset="1" stop-color="#ff6a1a"/></linearGradient>
   <radialGradient id="ag${u}" cx=".5" cy=".95" r=".7"><stop stop-color="#ffb347" stop-opacity=".85"/><stop offset="1" stop-color="#ff3b1a" stop-opacity="0"/></radialGradient></defs>
   <rect width="200" height="200" fill="url(#ab${u})"/><rect width="200" height="200" fill="url(#ag${u})"/>
   <g fill="#2a0a06" opacity=".9"><path d="M0 150 L18 128 L30 140 L44 112 L60 138 L72 126 L84 150 V200 H0Z"/><path d="M118 150 L132 120 L146 136 L160 104 L176 132 L190 118 L200 132 V200 H118Z"/></g>
   <g fill="#3a1a14" opacity=".55"><ellipse cx="40" cy="40" rx="50" ry="14"><animate attributeName="cx" values="30;60;30" dur="14s" repeatCount="indefinite"/></ellipse><ellipse cx="160" cy="62" rx="44" ry="11"><animate attributeName="cx" values="170;140;170" dur="11s" repeatCount="indefinite"/></ellipse></g>${e}`}
function bgSea(u){return `<defs><linearGradient id="sb${u}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1b2a5a"/><stop offset=".5" stop-color="#e07a4a"/><stop offset=".62" stop-color="#ffd27a"/><stop offset=".63" stop-color="#1f5f86"/><stop offset="1" stop-color="#0b2f4a"/></linearGradient></defs>
   <rect width="200" height="200" fill="url(#sb${u})"/><circle cx="150" cy="118" r="22" fill="#fff0b0" opacity=".9"/>
   <g fill="none" stroke="#ffe6a8" stroke-width="1.2" opacity=".45" transform="translate(36 52)"><circle r="26"/><circle r="17"/><path d="M0 -32 L4 -4 L32 0 L4 4 L0 32 L-4 4 L-32 0 L-4 -4Z" fill="#ffe6a8" fill-opacity=".25"/><animateTransform attributeName="transform" type="rotate" values="0 36 52;360 36 52" dur="60s" repeatCount="indefinite" additive="sum"/></g>
   <g stroke="#bfe6ff" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"><path d="M0 140 Q10 136 20 140 T40 140 T60 140"><animateTransform attributeName="transform" type="translate" values="0 0;8 0;0 0" dur="5s" repeatCount="indefinite"/></path><path d="M130 150 Q140 146 150 150 T170 150 T190 150"><animateTransform attributeName="transform" type="translate" values="0 0;-8 0;0 0" dur="6s" repeatCount="indefinite"/></path></g>
   <g transform="translate(160 96)" stroke="${K}" stroke-width="1.5"><path d="M-10 18 L10 18 L7 24 L-7 24Z" fill="#4a2a14"/><path d="M0 -6 L0 18" stroke-width="1.5"/><path d="M1 -4 L12 14 L1 14Z" fill="#fff4dc"/><path d="M-1 -2 L-9 14 L-1 14Z" fill="#fff4dc"/></g>`}
/* ---------- ТЕЛО и ГОЛОВА ---------- */
const bodyPlate=(c1,c2)=>S("M42 205 Q44 160 68 146 Q100 136 132 146 Q156 160 158 205Z",c1)+L("M70 160 Q100 172 130 160 M64 180 Q100 194 136 180",c2,3);
const bodyCoat=(c1,c2,btn)=>S("M40 205 Q42 158 70 145 L100 160 L130 145 Q158 158 160 205Z",c1)+S("M84 150 L100 205 L116 150 L100 160Z",c2,2.5)+(btn?`<g fill="${btn}" stroke="${K}" stroke-width="1.5"><circle cx="100" cy="175" r="3"/><circle cx="100" cy="188" r="3"/></g>`:"");
const neck=sk=>S("M88 124 L88 148 L112 148 L112 124Z",sk,2.5);
/* пепельные: угловатая голова, трещины-угли, глаза-щели */
function ashHead(sk,eye,jaw){const h=jaw?"M70 92 L76 64 L100 54 L124 64 L130 92 L122 120 L100 132 L78 120Z":"M72 90 L78 62 L100 56 L122 62 L128 90 L118 122 L100 128 L82 122Z";
  return S(h,sk)+L("M84 104 L90 112 L86 120 M116 74 L110 84 L118 92",'#ff7a2a',2,.9)+
   `<g><path d="M80 88 L96 92 L80 96Z M120 88 L104 92 L120 96Z" fill="${eye}" stroke="${K}" stroke-width="1.5"/><animate attributeName="opacity" values="1;.55;1" dur="2.4s" repeatCount="indefinite"/></g>`+
   `<circle cx="88" cy="92" r="9" fill="${eye}" opacity=".25"/><circle cx="112" cy="92" r="9" fill="${eye}" opacity=".25"/>`+L("M90 112 L110 112",K,2.5)}
/* открыватели: овальное лицо, нос, глаза с бликом */
function discHead(sk,o){o=o||{};const eyeC=o.eye||"#3a5a8a";
  return S("M74 88 Q74 58 100 56 Q126 58 126 88 Q126 120 100 130 Q74 120 74 88Z",sk)+
   S("M72 92 Q66 90 66 98 Q68 106 76 104Z M128 92 Q134 90 134 98 Q132 106 124 104Z",sk,2.5)+
   `<g stroke="${K}" stroke-width="1.6"><ellipse cx="89" cy="92" rx="6" ry="5" fill="#fff"/><ellipse cx="111" cy="92" rx="6" ry="5" fill="#fff"/><circle cx="90" cy="93" r="3.2" fill="${eyeC}"/><circle cx="112" cy="93" r="3.2" fill="${eyeC}"/></g><circle cx="91" cy="91.5" r="1.1" fill="#fff"/><circle cx="113" cy="91.5" r="1.1" fill="#fff"/>`+
   L(o.brow||"M82 83 Q89 79 96 83 M104 83 Q111 79 118 83",o.bc||"#3a2414",2.6)+
   L("M100 94 Q97 104 99 108 Q102 109 104 107",K,2)+
   (o.smile?L("M91 116 Q100 122 109 116",K,2.4):L("M92 117 Q100 119 108 117",K,2.4))+
   (o.blush?`<ellipse cx="82" cy="106" rx="5" ry="3" fill="#ff8a8a" opacity=".45"/><ellipse cx="118" cy="106" rx="5" ry="3" fill="#ff8a8a" opacity=".45"/>`:"")}
const wrap=(bg,body,u,cls)=>`<svg viewBox="0 0 200 200" class="pt nh ${cls||""}" aria-hidden="true">${bg}<g>${body}</g></svg>`;
const D={};
/* ===================== 👹 ПЕПЕЛЬНЫЙ ЛЕГИОН ===================== */
D["Пепельный пехотинец"]=u=>wrap(bgAsh(u),
  S("M128 60 L136 200",'#5a4a42',4)+S("M131 40 L141 66 L128 64Z",'#c8c0b8')+bodyPlate('#4a3a36','#ff7a2a')+neck('#8a8480')+ashHead('#9a948e','#ff5a1a')+
  S("M66 84 Q70 48 100 46 Q130 48 134 84 L124 80 Q100 70 76 80Z",'#3a2e2a')+S("M96 46 L100 30 L104 46Z",'#ff5a1a',2)+L("M76 80 L124 80",'#1a0e0a',3),u);
D["Искромёт"]=u=>wrap(bgAsh(u),
  bodyCoat('#5a2a1a','#3a1a10')+neck('#8a8480')+ashHead('#a39c96','#ffd23a')+
  S("M70 70 Q100 40 130 70 L124 76 Q100 62 76 76Z",'#2a1a14')+L("M74 74 L126 74",'#ff7a2a',3)+
  `<g transform="translate(150 70)">${S("M-14 0 L14 0 L10 26 L-10 26Z",'#3a2a22')}${S("M-8 -6 Q0 -20 8 -6 Q0 2 -8 -6Z",'#ffb347',2)}<circle r="5" cy="-8" fill="#fff4b0"><animate attributeName="r" values="4;7;4" dur="1.2s" repeatCount="indefinite"/></circle></g>`+S("M140 96 L150 84",'#8a8480',6),u);
D["Жрица золы"]=u=>wrap(bgAsh(u),
  S("M58 205 Q62 150 100 140 Q138 150 142 205Z",'#2a0a12')+L("M80 160 L100 205 L120 160",'#ff7a2a',2.5)+neck('#b0a8a0')+
  S("M64 100 Q60 60 100 50 Q140 60 136 100 L136 160 L122 150 L120 96 Q100 80 80 96 L78 150 L64 160Z",'#1a1010')+ashHead('#bdb5ad','#ff9a3a')+
  S("M74 64 L84 44 L94 60 L100 38 L106 60 L116 44 L126 64 Q100 56 74 64Z",'#c8a040',2.5)+`<circle cx="100" cy="58" r="4" fill="#ff3b1a" stroke="${K}" stroke-width="1.5"/>`+
  S("M152 60 L152 200",'#3a2a22',4)+`<g transform="translate(152 52)"><circle r="10" fill="#ff6a1a" stroke="${K}" stroke-width="2"/><circle r="5" fill="#fff0a0"><animate attributeName="r" values="4;7;4" dur="2s" repeatCount="indefinite"/></circle></g>`,u);
D["Огненный гончий"]=u=>wrap(bgAsh(u),
  bodyCoat('#3a2a26','#1a1010')+neck('#8a8480')+ashHead('#8f8983','#ff3b1a',1)+
  S("M66 80 L58 40 L84 66 Z M134 80 L142 40 L116 66Z",'#2a1a16')+S("M70 76 Q100 50 130 76 Q100 66 70 76Z",'#2a1a16')+
  L("M60 96 L50 92 M60 104 L48 106 M140 96 L150 92 M140 104 L152 106",'#ff7a2a',2)+
  S("M146 120 L176 92 L172 120 L182 116 L160 150Z",'#c8c0b8')+S("M140 150 L160 124",'#4a3a32',6),u);
D["Тёмный знаменосец"]=u=>wrap(bgAsh(u),
  S("M150 20 L150 200",'#2a1a14',4)+`<path d="M152 24 L192 30 L182 46 L192 62 L152 58Z" fill="#7a0a0a" stroke="${K}" stroke-width="2.5"><animate attributeName="d" values="M152 24 L192 30 L182 46 L192 62 L152 58Z;M152 24 L190 34 L184 48 L190 64 L152 58Z;M152 24 L192 30 L182 46 L192 62 L152 58Z" dur="2.6s" repeatCount="indefinite"/></path><path d="M168 36 l4 8 8 1 -6 6 2 8 -8 -4 -8 4 2 -8 -6 -6 8 -1Z" fill="#ff7a2a" stroke="${K}" stroke-width="1"/>`+
  bodyPlate('#2a2226','#ff5a1a')+neck('#8a8480')+ashHead('#9a948e','#ff7a2a')+
  S("M68 86 L72 52 L100 42 L128 52 L132 86 L120 82 L118 62 L100 56 L82 62 L80 82Z",'#1a1418')+S("M84 46 L80 24 L92 42 M116 46 L120 24 L108 42",'#1a1418',2.5),u);
D["Пепельный рыцарь"]=u=>wrap(bgAsh(u),
  S("M150 40 L160 150",'#c8c0b8',7)+S("M142 150 L172 146",'#4a3a32',5)+bodyPlate('#3a2e2a','#ff7a2a')+
  S("M68 120 Q66 60 100 52 Q134 60 132 120 L118 128 L82 128Z",'#4a4040')+`<path d="M78 90 L122 90 L122 98 L78 98Z" fill="#1a0a06" stroke="${K}" stroke-width="2"/><path d="M82 94 L118 94" stroke="#ff7a1a" stroke-width="3"><animate attributeName="stroke-opacity" values="1;.4;1" dur="1.8s" repeatCount="indefinite"/></path>`+
  L("M100 54 L100 88 M84 106 L90 120 M116 106 L110 120",'#ff7a2a',2)+S("M92 52 Q100 30 108 52",'#ff5a1a',2.5)+
  S("M36 130 L64 124 L66 170 L50 182 L34 170Z",'#2a2226')+`<circle cx="50" cy="150" r="7" fill="#ff5a1a" stroke="${K}" stroke-width="2"/>`,u);
D["Генерал Пепла"]=u=>wrap(bgAsh(u),
  S("M44 140 Q20 170 14 205 L60 205Z M156 140 Q180 170 186 205 L140 205Z",'#5a0808')+bodyPlate('#2a1a1a','#ffb347')+
  S("M60 150 L44 138 L52 160Z M140 150 L156 138 L148 160Z",'#c8a040',2.5)+neck('#7a746e')+ashHead('#8a847e','#ffb347',1)+
  S("M70 84 L66 56 L84 64 L100 44 L116 64 L134 56 L130 84 L118 74 L100 70 L82 74Z",'#c8a040',2.5)+
  S("M72 64 Q50 46 46 22 Q62 40 80 58Z M128 64 Q150 46 154 22 Q138 40 120 58Z",'#2a1a14')+
  S("M84 116 Q100 140 116 116 Q100 126 84 116Z",'#2a1a14',2)+S("M150 70 Q170 110 158 160 L150 160 Q160 112 142 74Z",'#d8d0c8',2.5),u);
D["Повелитель Пепла"]=u=>wrap(bgAsh(u),
  `<circle cx="100" cy="88" r="70" fill="#ff3b1a" opacity=".22"><animate attributeName="r" values="62;76;62" dur="3s" repeatCount="indefinite"/></circle>`+
  S("M30 205 Q40 140 100 128 Q160 140 170 205Z",'#1a0406')+L("M60 170 Q100 150 140 170",'#ff5a1a',3)+
  S("M156 30 L156 200",'#1a1014',4)+S("M146 34 L156 10 L166 34 L160 30 L156 46 L152 30Z",'#ff5a1a',2)+
  neck('#6a6460')+ashHead('#7a7470','#fff0a0',1)+
  S("M66 74 L60 30 L78 56 L88 24 L100 52 L112 24 L122 56 L140 30 L134 74 Q100 62 66 74Z",'#1a0a0a',3)+
  `<g fill="#ff5a1a" stroke="${K}" stroke-width="1.5"><circle cx="60" cy="30" r="3"/><circle cx="88" cy="24" r="3"/><circle cx="112" cy="24" r="3"/><circle cx="140" cy="30" r="3"/></g>`+
  L("M80 120 L86 128 L92 120 L100 130 L108 120 L114 128 L120 120",'#ff7a2a',2),u);
/* ===================== 🧭 ЭПОХА ОТКРЫТИЙ ===================== */
D["Юнга"]=u=>wrap(bgSea(u),
  bodyCoat('#f4f0e6','#2a4a8a')+L("M48 168 L152 168 M46 182 L154 182",'#2a4a8a',4)+neck('#f2c8a0')+discHead('#f2c8a0',{smile:1,blush:1,eye:'#2a6aa8'})+
  S("M72 80 Q74 56 100 54 Q126 56 128 80 Q112 70 100 74 Q86 70 72 80Z",'#c84a3a')+S("M126 72 L142 66 L134 82Z",'#c84a3a',2.5)+
  S("M150 120 Q166 130 160 150 Q150 170 136 160",'#f4e2b4',2.5)+L("M140 128 Q156 134 152 150",'#8a6a3a',2),u);
D["Картограф"]=u=>wrap(bgSea(u),
  bodyCoat('#5a3a24','#3a2416',"#d8b060")+neck('#e8bc94')+discHead('#e8bc94',{eye:'#4a3a2a',brow:"M82 84 Q89 82 96 84 M104 84 Q111 82 118 84"})+
  `<g fill="none" stroke="${K}" stroke-width="2"><circle cx="89" cy="92" r="9"/><circle cx="111" cy="92" r="9"/><path d="M98 92 L102 92"/></g>`+
  S("M84 118 Q100 136 116 118 Q100 126 84 118Z",'#a8a8a8',2)+S("M76 72 Q80 52 100 52 Q120 52 124 72 Q100 64 76 72Z",'#6a6a6a')+
  S("M30 140 L80 132 L84 176 L34 184Z",'#f4e2b4',2.5)+L("M40 150 Q52 144 62 156 T78 150 M42 168 L54 160 L66 170",'#8a5a2a',1.8)+
  S("M146 118 L170 84 L174 88 L150 122Z",'#f4f0e6',2)+S("M168 82 L178 72 L178 86Z",'#2a4a8a',1.5),u);
D["Марко Поло"]=u=>wrap(bgSea(u),
  bodyCoat('#8a1a2a','#c8a040',"#c8a040")+neck('#eebf96')+discHead('#eebf96',{eye:'#5a3a1a',smile:1})+
  S("M80 116 Q100 140 120 116 Q110 126 100 126 Q90 126 80 116Z",'#5a3a1a',2)+
  S("M68 78 Q70 50 100 46 Q130 50 132 78 Q118 70 100 70 Q82 70 68 78Z",'#2a5a8a')+S("M66 78 Q100 92 134 78 L132 86 Q100 98 68 86Z",'#c8a040',2.5)+`<circle cx="100" cy="50" r="5" fill="#c8102e" stroke="${K}" stroke-width="1.5"/>`+
  S("M140 130 L176 120 L178 136 L142 146Z",'#f4e2b4',2.5)+`<g fill="#c8102e" stroke="${K}" stroke-width="1.5"><circle cx="142" cy="138" r="5"/><circle cx="177" cy="128" r="5"/></g>`,u);
D["Афанасий Никитин"]=u=>wrap(bgSea(u),
  bodyCoat('#2a5a3a','#1a3a24',"#d8b060")+L("M70 190 Q100 200 130 190",'#d8b060',3)+neck('#ecc09a')+discHead('#ecc09a',{eye:'#3a5a3a'})+
  S("M76 108 Q76 146 100 150 Q124 146 124 108 Q112 122 100 122 Q88 122 76 108Z",'#8a6a3a')+L("M90 128 L92 142 M100 130 L100 146 M110 128 L108 142",'#5a3a1a',1.5)+
  S("M70 74 Q70 40 100 36 Q130 40 130 74 Z",'#c8102e')+S("M64 80 Q66 64 100 64 Q134 64 136 80 Q134 92 100 90 Q66 92 64 80Z",'#7a5a3a')+L("M72 74 Q100 82 128 74",'#5a3a1a',2,.7)+
  S("M150 60 L156 200",'#5a3a22',4)+S("M146 56 Q156 44 166 56 Q156 64 146 56Z",'#d8b060',2),u);
D["Эрик Рыжий"]=u=>wrap(bgSea(u),
  S("M36 205 Q40 150 70 142 L100 156 L130 142 Q160 150 164 205Z",'#6a4a2a')+S("M50 150 Q60 136 72 146 Q84 136 96 148 Q108 136 120 148 Q132 136 144 148 Q152 140 156 152 L150 160 L50 160Z",'#d8c8a8',2.5)+
  neck('#f0c4a0')+discHead('#f0c4a0',{eye:'#2a7aa8',bc:"#c4501a",brow:"M80 82 L96 86 M104 86 L120 82"})+
  S("M72 100 Q70 140 86 160 L94 146 L100 166 L106 146 L114 160 Q130 140 128 100 Q118 118 100 118 Q82 118 72 100Z",'#d8541a')+
  L("M88 120 Q90 140 86 152 M112 120 Q110 140 114 152",'#8a2a0a',2)+S("M72 86 Q66 52 100 48 Q134 52 128 86 Q122 62 100 60 Q78 62 72 86Z",'#d8541a')+
  S("M38 120 L60 112 L64 170 L42 176Z",'#c43a1a')+`<circle cx="51" cy="144" r="6" fill="#d8b060" stroke="${K}" stroke-width="2"/>`,u);
D["Васко да Гама"]=u=>wrap(bgSea(u),
  bodyCoat('#1a3a8a','#c8a040',"#c8a040")+S("M84 146 Q100 160 116 146 L112 156 Q100 166 88 156Z",'#f4f0e6',2)+neck('#e8b890')+discHead('#e8b890',{eye:'#3a2a1a'})+
  S("M78 110 Q78 144 100 152 Q122 144 122 110 Q112 124 100 124 Q88 124 78 110Z",'#2a1a0e')+L("M84 108 Q100 102 116 108",'#2a1a0e',4)+
  S("M58 78 Q100 60 142 78 L134 84 Q100 72 66 84Z",'#1a1a2a')+S("M76 78 Q80 44 100 42 Q120 44 124 78Z",'#1a1a2a')+L("M78 72 L122 72",'#c8a040',3)+
  `<path d="M120 50 Q150 26 162 48 Q146 40 126 58Z" fill="#f4f0e6" stroke="${K}" stroke-width="2"/>`+
  S("M150 150 L180 120 L184 124 L154 154Z",'#c8c0b8',2)+S("M144 154 L156 142",'#c8a040',5),u);
D["Фернан Магеллан"]=u=>wrap(bgSea(u),
  S("M40 205 Q44 158 70 146 Q100 138 130 146 Q156 158 160 205Z",'#c8c8d0')+L("M62 166 Q100 178 138 166 M58 186 Q100 198 142 186",'#7a7a8a',3)+
  S("M44 144 L64 140 L60 170 L42 168Z M156 144 L136 140 L140 170 L158 168Z",'#9a9aa8',2.5)+neck('#e4b48c')+discHead('#e4b48c',{eye:'#2a4a6a',brow:"M82 84 L96 82 M104 82 L118 84"})+
  S("M80 110 Q82 138 100 146 Q118 138 120 110 Q110 122 100 122 Q90 122 80 110Z",'#3a2a1a')+
  S("M60 80 Q66 52 100 48 Q134 52 140 80 Q100 70 60 80Z",'#d8d8e0')+S("M56 82 Q100 66 144 82 L148 86 Q100 74 52 86Z",'#b8b8c4',2.5)+S("M96 48 Q100 22 120 28 Q104 34 104 48Z",'#d8d8e0',2.5)+
  S("M140 112 L184 98 L186 108 L142 122Z",'#c8a040',2.5)+`<ellipse cx="185" cy="103" rx="3" ry="6" fill="#7ad7ff" stroke="${K}" stroke-width="1.5"/>`,u);
D["Христофор Колумб"]=u=>wrap(bgSea(u),
  `<circle cx="100" cy="86" r="64" fill="#ffd23a" opacity=".2"><animate attributeName="r" values="58;70;58" dur="3.4s" repeatCount="indefinite"/></circle>`+
  S("M34 205 Q38 152 70 142 L100 158 L130 142 Q162 152 166 205Z",'#8a1a1a')+S("M86 150 L100 205 L114 150 L100 160Z",'#c8a040',2.5)+L("M50 170 Q60 160 70 172 M150 170 Q140 160 130 172",'#c8a040',3)+
  neck('#f0c8a2')+discHead('#f0c8a2',{eye:'#2a5a8a',smile:1})+
  S("M70 88 Q66 64 74 56 Q86 72 84 96 Z M130 88 Q134 64 126 56 Q114 72 116 96Z",'#e8e0d0')+
  S("M54 72 Q100 30 146 72 Q128 62 100 64 Q72 62 54 72Z",'#2a1a3a')+S("M54 72 Q100 80 146 72 Q140 82 100 84 Q60 82 54 72Z",'#2a1a3a',2.5)+L("M62 74 Q100 82 138 74",'#c8a040',2.5)+
  `<path d="M88 44 L100 30 L112 44" fill="none" stroke="#c8a040" stroke-width="3"/>`+
  S("M24 60 L24 200",'#5a3a22',4)+`<path d="M26 64 L60 70 L54 84 L60 98 L26 94Z" fill="#f4f0e6" stroke="${K}" stroke-width="2.5"/><path d="M36 74 L48 86 M48 74 L36 86" stroke="#2a6a2a" stroke-width="3"/>`+
  `<g transform="translate(158 140)"><circle r="16" fill="#c8a040" stroke="${K}" stroke-width="2.5"/><circle r="11" fill="#f4e2b4" stroke="${K}" stroke-width="1.5"/><path d="M0 -9 L3 0 L0 9 L-3 0Z" fill="#c8102e"><animateTransform attributeName="transform" type="rotate" values="0;25;-15;0" dur="4s" repeatCount="indefinite"/></path></g>`,u);
for(const k in D)DETAILED[k]=D[k];
})();
