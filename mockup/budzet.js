/* ---------- Budżet obywatelski: prawdziwe projekty, głosowanie próbne według zasad miasta, wyniki (DODANE) ----------
   Otwierane z banera na ekranie głównym, z listy „Do załatwienia” albo z czatu („budżet obywatelski”, „zagłosować”).
   Projekty z oficjalnych serwisów miast (budzet-dane.js), dobrane do miejsca zamieszkania osoby.
   Każde miasto głosuje inaczej (pule w budzet-dane.js):
     wybor   - zaznaczasz do `max` projektów (Warszawa 3 × 5, Lublin 4 × 2)
     ranking - układasz projekty w kolejności, pierwszy dostaje `max` punktów (Kraków 3-2-1)
     punkty  - rozdzielasz `max` punktów, także wszystkie na jeden projekt (Gdańsk)
   Dwa etapy: 1) karta do głosowania (wyniki ukryte), 2) po oddaniu głosu: wyniki z serwisu miasta.
   Głosowanie w tych edycjach się zakończyło, więc głos jest PRÓBNY: zapisuje się tylko w tej przeglądarce i nie zmienia wyników. */
(function(){
 const B=window.BUDZET;if(!B||!B.miejsca[OS.id])return;
 const M=B.miejsca[OS.id],PULE=B.pule[OS.id],KEY='mobBO-proba-'+OS.id;
 const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const pl=(n,a,b,c)=>n===1?a:n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?b:c;
 const odm=n=>pl(n,'projekt','projekty','projektów');
 const wybr=n=>pl(n,'wybrany','wybrane','wybranych');
 const pkt=n=>n+' '+pl(n,'punkt','punkty','punktów');
 const glosow=n=>n.toLocaleString('pl-PL')+' '+pl(n,'głos','głosy','głosów');
 const PULA=k=>PULE.find(p=>p.k===k);
 /* Warszawa: głosuje się w wybranej dzielnicy, więc w danych są wszystkie dzielnice i obszary lokalne.
    Adres strony i opis statusu tych projektów odtwarzamy z numeru i wyniku (mniejszy plik danych). */
 const WYBOR_DZ=M.dzielnicaTryb==='wybor'&&M.dzielnice;
 const uzupelnij=x=>{if(!x.u)x.u='https://bo.um.warszawa.pl/processes/na-rok-2027/f/14/projects/'+x.id.slice(1);if(!x.s)x.s=x.w?'Wybrany w głosowaniu':'Niewybrany w głosowaniu';return x};
 const WSZYSTKIE=PULE.flatMap(p=>p.lista).concat(WYBOR_DZ?M.dzielnice.flatMap(d=>d.dz.concat(...d.obszary.map(o=>o.lista))).map(uzupelnij):[]);
 const proj=id=>WSZYSTKIE.find(p=>p.id===id);
 const MAMY_GLOSY=WSZYSTKIE.some(p=>p.g!=null);
 let DZ=WYBOR_DZ?M.domyslnaDz:null,OB=WYBOR_DZ?M.domyslnyObszar:null;
 function ustawDz(dz,ob){
  if(!WYBOR_DZ)return;
  const D=M.dzielnice.find(d=>d.n===dz)||M.dzielnice.find(d=>d.n===M.domyslnaDz);DZ=D.n;
  const O=D.obszary.find(o=>o.n===ob)||D.obszary[0];OB=O?O.n:null;
  const pd=PULA('dz'),pl_=PULA('lok');
  pd.lista=D.dz;pd.nazwa='Projekty dzielnicowe: '+D.n;
  pl_.lista=O?O.lista:[];pl_.nazwa=O?'Projekty lokalne: '+O.n:'Projekty lokalne: w dzielnicy '+D.n+' nie wyznaczono obszarów lokalnych';
 }

 /* głos: {pule:{klucz:{idProjektu:wartość}}}; wartość = 1 (wybór), punkty rankingu albo liczba punktów */
 let GLOS=null;try{GLOS=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
 if(GLOS&&(!GLOS.pule||!PULE.every(p=>GLOS.pule[p.k])||Object.values(GLOS.pule).some(o=>Object.keys(o).some(id=>!proj(id)))))GLOS=null; // starszy format albo nieaktualne dane
 const kopia=()=>Object.fromEntries(PULE.map(p=>[p.k,Object.assign({},GLOS?GLOS.pule[p.k]:{})]));
 const dzGlosu=()=>{if(WYBOR_DZ)ustawDz(GLOS&&GLOS.dz||M.domyslnaDz,GLOS&&GLOS.dz?GLOS.ob:M.domyslnyObszar)};
 dzGlosu();
 let WYB=kopia(),TAB=PULE[0].k,FILTR='all',TRYB=GLOS?'wyniki':'karta',SWIEZY=false;
 const zapisz=()=>{try{GLOS?localStorage.setItem(KEY,JSON.stringify(GLOS)):localStorage.removeItem(KEY)}catch(e){}banRysuj()};

 /* liczenie w puli */
 const uzyte=p=>{const v=Object.values(WYB[p.k]);return p.typ==='punkty'?v.reduce((a,b)=>a+b,0):v.length};
 const wolneRangi=p=>{const zaj=new Set(Object.values(WYB[p.k]));const r=[];for(let i=p.max;i>=1;i--)if(!zaj.has(i))r.push(i);return r};
 const stanPuli=p=>p.typ==='punkty'?`${uzyte(p)}/${p.max} pkt`:`${uzyte(p)}/${p.max}`;
 const lacznie=()=>PULE.reduce((a,p)=>a+Object.keys(WYB[p.k]).length,0);
 const brakMin=()=>PULE.filter(p=>p.min&&Object.keys(WYB[p.k]).length<p.min);
 const regula=p=>p.typ==='wybor'?`Wybierz do ${p.max} ${pl(p.max,'projektu','projektów','projektów')}. Każdy dostaje 1 głos.`
  :p.typ==='ranking'?`Wybierz do ${p.max} projektów w kolejności: pierwszy dostaje ${p.max} pkt, drugi ${p.max-1} pkt, trzeci 1 pkt.${p.min?' Wymagany co najmniej '+p.min+' projekt.':''}`
  :p.max>1?`Rozdziel ${pkt(p.max)}: możesz dać wszystkie jednemu projektowi albo podzielić je między kilka.`:`Przyznaj 1 punkt jednemu projektowi.`;
 const wartoscTxt=(p,v)=>p.typ==='wybor'?'Twój głos':'Twoje '+pkt(v);

 const sh=document.createElement('div');sh.className='sheet';sh.id='budzet';sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.dataset.t='0';
 app.append(sh);
 function otworz(){
  if(typeof closeTodo==='function')closeTodo();
  TRYB=GLOS?'wyniki':'karta';dzGlosu();WYB=kopia();TAB=PULE[0].k;FILTR='all';SWIEZY=false;
  rysuj();sh.classList.add('on');$('#boBody').scrollTop=0;
 }
 function zamknij(){sh.classList.remove('on')}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sh.classList.contains('on'))zamknij()});

 const statusH=p=>p.w===true?`<span class="bo-res ok">${svg('check')}${E(p.s||'Wybrany')}</span>`:p.w===false?`<span class="bo-res no">${E(p.s||'Niewybrany')}</span>`:'';
 const meta=p=>[p.x,p.k].filter(Boolean).map(E).join(' · ');
 const link=p=>`<a class="bo-more" href="${E(p.u)}" target="_blank" rel="noopener">${p.u===M.zrodlo.url?'Wyniki w serwisie miasta ›':'Strona projektu ›'}</a>`;
 const alfabet=L=>[...L].sort((a,b)=>a.t.localeCompare(b.t,'pl'));
 const ranking=L=>[...L].sort((a,b)=>(b.g??-1)-(a.g??-1)||(b.w===true)-(a.w===true));

 function head(){return `
    <div class="bo-head">
     <div class="bo-where"><span>📍</span><div><small>Miejsce zamieszkania</small><b>${E(M.miasto)}, ${E(M.dzielnica)}</b><em>${E(M.adres)}</em></div></div>
     <div class="bo-facts bo-facts2"><span><small>Edycja</small><b>${E(M.edycja)}</b></span><span><small>Głosowanie</small><b>${E(M.glosowanie)}</b></span></div>
    </div>`}
 /* dzielnica, w której się głosuje: w Warszawie do wyboru, w innych miastach z adresu */
 function dzielnicaBox(){
  if(WYBOR_DZ){
   const D=M.dzielnice.find(d=>d.n===DZ);
   return `<div class="bo-dz"><div class="bo-dzh"><b>Dzielnica, w której głosujesz</b>${DZ===M.domyslnaDz&&OB===M.domyslnyObszar?'<span class="bo-dztag">Twój adres</span>':''}</div>
    <label><small>Dzielnica</small><select id="boDzSel">${M.dzielnice.map(d=>`<option ${d.n===DZ?'selected':''}>${E(d.n)}</option>`).join('')}</select></label>
    ${D.obszary.length?`<label><small>Obszar lokalny</small><select id="boObSel">${D.obszary.map(o=>`<option ${o.n===OB?'selected':''}>${E(o.n)}</option>`).join('')}</select></label>`:`<p class="bo-dzbrak">Brak obszarów lokalnych w tej dzielnicy.</p>`}</div>`;
  }
  return `<div class="bo-dz"><div class="bo-dzh"><b>Dzielnica: ${E(M.dzielnicaNazwa||M.dzielnica)}</b><span class="bo-dztag">🔒 z adresu zamieszkania</span></div></div>`;
 }
 const tabs=licz=>`<div class="bo-tabs n${PULE.length}">${PULE.map(p=>`<button data-k="${p.k}" class="${p.k===TAB?'on':''}">${E(p.krotko)}<small>${licz(p)}</small></button>`).join('')}</div>`;

 /* ---- etap 1: karta do głosowania ---- */
 function kontrolka(p,x){
  const v=WYB[p.k][x.id];
  if(p.typ==='wybor'){const pelne=!v&&uzyte(p)>=p.max;return `<button class="bo-pick ${v?'on':''}" data-a="tog" ${pelne?'data-pelne="1"':''} aria-pressed="${!!v}">${v?svg('check')+'Twój głos':'Zagłosuj'}</button>`}
  if(p.typ==='ranking'){
   if(v)return `<span class="bo-rank">${v} pkt</span><button class="bo-pick on" data-a="tog">${svg('check')}Usuń z kolejności</button>`;
   const r=wolneRangi(p);return `<button class="bo-pick" data-a="tog" ${r.length?'':'data-pelne="1"'}>${r.length?'Wybierz · '+r[0]+' pkt':'Komplet'}</button>`;
  }
  if(p.max===1){const pelne=!v&&uzyte(p)>=1;return `<button class="bo-pick ${v?'on':''}" data-a="tog" ${pelne?'data-pelne="1"':''}>${v?svg('check')+'Twój 1 punkt':'Przyznaj 1 punkt'}</button>`}
  return `<div class="bo-step"><button data-a="minus" ${v?'':'disabled'} aria-label="Odejmij punkt">−</button><b>${pkt(v||0)}</b><button data-a="plus" ${uzyte(p)<p.max?'':'disabled'} aria-label="Dodaj punkt">+</button></div>`;
 }
 function karta(){
  const p=PULA(TAB),L=alfabet(p.lista),n=lacznie(),bm=brakMin();
  const kolejnosc=p.typ==='ranking'?`<div class="bo-kol"><b>Twoja kolejność</b>${Array.from({length:p.max},(_,i)=>p.max-i).map(r=>{const id=Object.keys(WYB[p.k]).find(i=>WYB[p.k][i]===r);return `<div class="${id?'on':''}"><span>${r} pkt</span>${id?E(proj(id).t):'<em>wolne miejsce</em>'}</div>`}).join('')}</div>`:'';
  return `<div class="body" id="boBody">${head()}
    <div class="bo-zasady"><div class="bo-zh"><span>Jak głosować</span><small>${E(M.system)}</small></div><p>${E(M.zasady)}</p></div>
    ${dzielnicaBox()}
    ${tabs(stanPuli)}
    <div class="bo-pulah"><b>${E(p.nazwa)}</b><p>${regula(p)}</p></div>
    ${kolejnosc}
    <div class="bo-list">${L.map(x=>{const v=WYB[p.k][x.id];return `
     <div class="bo-card ${v?'on':''}" data-id="${E(x.id)}">
      <b class="bo-t">${E(x.t)}</b>
      ${meta(x)?`<small class="bo-m">${meta(x)}</small>`:''}
      <div class="bo-row2"><span class="bo-ctl">${kontrolka(p,x)}</span>${link(x)}</div></div>`}).join('')||'<p class="bo-pula">Brak projektów w tej puli.</p>'}</div>
    <button class="bo-link bo-skip" id="boPodglad">Zobacz wyniki</button>
   </div>
   <div class="bo-foot">
    <div class="bo-stan n${PULE.length}">${PULE.map(q=>`<span class="${uzyte(q)?'on':''} ${q.min&&Object.keys(WYB[q.k]).length<q.min?'brak':''}">${E(q.krotko)} <b>${stanPuli(q)}</b></span>`).join('')}</div>
    <button class="bo-btn" id="boGlos" ${n&&!bm.length?'':'disabled'}>${!n?'Wybierz co najmniej 1 projekt':bm.length?'Brakuje głosu: '+bm.map(q=>q.krotko).join(', '):'Oddaj głos · '+n+' '+odm(n)}</button>
    ${GLOS?'<button class="bo-link" id="boAnuluj">Anuluj zmianę głosu</button>':''}
   </div>`;
 }

 /* ---- etap 2: wyniki ---- */
 function wyniki(){
  const p=PULA(TAB),moje=GLOS?GLOS.pule[p.k]:{};
  /* głos próbny doliczony do prawdziwej liczby głosów: +1 dla każdego wybranego projektu (w Warszawie i Lublinie każdy
     wybrany projekt dostaje 1 głos). Poparcie % przeliczane z oszacowanej liczby głosujących w puli (+1 osoba). */
  const glosowal=GLOS&&Object.keys(moje).length?1:0;
  const wz=p.lista.find(x=>x.pp>0&&x.g>0),N=wz?Math.round(wz.g/wz.pp*100):null;
  const L=ranking(p.lista.map(x=>{if(x.g==null)return x;const plus=moje[x.id]?1:0,g=x.g+plus;
   return Object.assign({},x,{g,plus,pp:x.pp!=null&&N?Math.round(g/(N+glosowal)*10000)/100:x.pp})}));
  const wyb=L.filter(x=>x.w===true).length,max=Math.max(1,...L.map(x=>x.g||0));
  const lista=L.filter(x=>FILTR==='all'||(FILTR==='tak'&&x.w===true)||(FILTR==='moje'&&moje[x.id]));
  const ileMoich=Object.keys(moje).length;
  return `<div class="body" id="boBody">
    ${GLOS?`<div class="bo-done ${SWIEZY?'swiezy':''}"><div class="bo-ok">${svg('check')}<div><b>Głos oddany</b><small>${E(GLOS.kiedy)} · ${E(GLOS.nr)}</small></div></div></div>`:''}
    <h3 class="bo-h">Wyniki głosowania</h3>
    ${dzielnicaBox()}
    ${tabs(q=>q.lista.length+' '+odm(q.lista.length))}
    <p class="bo-pula">${E(p.nazwa)} · ${M.tylkoWyb?`${wyb} ${odm(wyb)} ${wybr(wyb)} do realizacji`:`${wyb} z ${L.length} ${wybr(wyb)} do realizacji`}</p>
    <div class="bo-filtr">${[['all','Wszystkie',L.length],...(M.tylkoWyb?[]:[['tak','Wybrane',wyb]]),...(GLOS?[['moje','Twoje głosy',ileMoich]]:[])].map(([k,n,c])=>`<button data-f="${k}" class="${k===FILTR?'on':''}">${n} <small>${c}</small></button>`).join('')}</div>
    <div class="bo-list">${lista.map(x=>{const i=L.indexOf(x)+1,mj=moje[x.id];return `
     <div class="bo-card bo-wyn ${mj?'moj':''} ${x.w===true?'wyg':''}">
      <div class="bo-wtop">${x.g!=null?`<span class="bo-nr">${i}</span>`:''}<div><b class="bo-t">${E(x.t)}</b>${meta(x)?`<small class="bo-m">${meta(x)}</small>`:''}</div></div>
      ${x.g!=null?`<div class="bo-bar"><i style="width:${Math.max(2,(x.pp!=null?x.pp:x.g/max*100)).toFixed(1)}%"></i></div>
       <div class="bo-liczby"><b>${glosow(x.g)}${x.plus?' <em class="bo-plus">w tym Twój +1</em>':''}</b>${x.pp!=null?`<span>${x.pp.toLocaleString('pl-PL')}% głosujących</span>`:''}</div>`:''}
      <div class="bo-row2">${statusH(x)}${mj?`<span class="bo-moj">${wartoscTxt(p,mj)}</span>`:''}${link(x)}</div></div>`}).join('')||'<p class="bo-pula">Brak projektów w tym widoku.</p>'}</div>
   </div>
   <div class="bo-foot"><button class="bo-btn ${GLOS?'ghost':''}" id="boZmien">${GLOS?'Zmień głos':'Zagłosuj'}</button></div>`;
 }

 function rysuj(){
  const top=getComputedStyle($('.status')).display!=='none'?50:6;
  sh.innerHTML=`<div style="height:${top}px;flex:none"></div>
   <div class="nav"><button class="back" id="boClose">${svg('back')}Wróć</button><b>Budżet obywatelski</b><span></span></div>
   ${TRYB==='karta'?karta():wyniki()}`;
  $('#boClose').onclick=zamknij;
  const doList=()=>{const t=$('.bo-tabs');if(t)$('#boBody').scrollTop=t.offsetTop-10};
  sh.querySelectorAll('.bo-tabs button').forEach(b=>b.onclick=()=>{TAB=b.dataset.k;FILTR='all';rysuj();doList()});
  sh.querySelectorAll('.bo-filtr button').forEach(b=>b.onclick=()=>{FILTR=b.dataset.f;rysuj();doList()});
  sh.querySelectorAll('.bo-ctl button').forEach(b=>b.onclick=()=>{
   const p=PULA(TAB),id=b.closest('.bo-card').dataset.id,W=WYB[p.k],a=b.dataset.a;
   if(b.dataset.pelne){komunikat(p.typ==='ranking'?'Masz już komplet '+p.max+' projektów w tej puli. Usuń któryś z kolejności, żeby wybrać inny.':'W tej puli możesz '+(p.typ==='punkty'?'przyznać najwyżej '+pkt(p.max):'wybrać najwyżej '+p.max+' '+pl(p.max,'projekt','projekty','projektów'))+'. Odznacz inny projekt, żeby wybrać ten.');return}
   if(a==='plus'){W[id]=(W[id]||0)+1}
   else if(a==='minus'){W[id]--;if(!W[id])delete W[id]}
   else if(W[id])delete W[id];
   else W[id]=p.typ==='ranking'?wolneRangi(p)[0]:1;
   if(p.typ!=='punkty'&&a==='tog'&&W[id]&&uzyte(p)===p.max){const nast=PULE.find(q=>!uzyte(q));if(nast)komunikat('Komplet w puli „'+p.krotko+'”. Przejdź do zakładki „'+nast.krotko+'”, żeby zagłosować dalej.')}
   const st=$('#boBody').scrollTop;rysuj();$('#boBody').scrollTop=st;
  });
  const zmienDz=(dz,ob)=>{
   const mialem=TRYB==='karta'&&(Object.keys(WYB.lok||{}).length+Object.keys(WYB.dz||{}).length);
   ustawDz(dz,ob);if(TRYB==='karta'){WYB.lok={};WYB.dz={}}
   if(TAB==='m')TAB='dz';FILTR='all';const st=$('#boBody').scrollTop;rysuj();$('#boBody').scrollTop=st;
   if(mialem)komunikat('Zmieniono dzielnicę: wybory w projektach lokalnych i dzielnicowych zostały wyczyszczone.');
  };
  const sd=$('#boDzSel');if(sd)sd.onchange=()=>zmienDz(sd.value,null);
  const so=$('#boObSel');if(so)so.onchange=()=>{zmienDz(DZ,so.value);TAB='lok';rysuj()};
  const g=$('#boGlos');if(g)g.onclick=potwierdz;
  const pg=$('#boPodglad');if(pg)pg.onclick=()=>{TRYB='wyniki';FILTR='all';rysuj();$('#boBody').scrollTop=0};
  const z=$('#boZmien');if(z)z.onclick=()=>{TRYB='karta';dzGlosu();WYB=kopia();TAB=PULE[0].k;rysuj();doList()};
  const a=$('#boAnuluj');if(a)a.onclick=()=>{TRYB='wyniki';dzGlosu();WYB=kopia();rysuj();$('#boBody').scrollTop=0};
 }
 function komunikat(t){let x=sh.querySelector('.bo-toast');if(!x){x=document.createElement('div');x.className='bo-toast';sh.append(x)}x.textContent=t;x.classList.add('on');clearTimeout(x._t);x._t=setTimeout(()=>x.classList.remove('on'),3400)}

 function potwierdz(){
  const lista=p=>Object.entries(WYB[p.k]).sort((a,b)=>b[1]-a[1]).map(([id,v])=>`<li><span>${E(proj(id).t)}</span>${p.typ==='wybor'?'':`<em>${pkt(v)}</em>`}</li>`).join('')||'<li class="pusto">nie wybrano</li>';
  const ov=document.createElement('div');ov.className='bo-ov';
  ov.innerHTML=`<div class="bo-sheet"><div class="grab"></div><h3>Sprawdź swój głos</h3>
   <p class="bo-gdzie">Głosujesz w dzielnicy: <b>${E(WYBOR_DZ?DZ:(M.dzielnicaNazwa||M.dzielnica))}</b>${WYBOR_DZ&&OB?', obszar lokalny: <b>'+E(OB)+'</b>':''}</p>
   ${PULE.map(p=>`<h4>${E(p.krotko)} · ${stanPuli(p)}</h4><ul>${lista(p)}</ul>`).join('')}
   <div class="bo-row"><button class="bo-btn ghost" id="boWroc">Wróć</button><button class="bo-btn" id="boOk">Potwierdź Face ID</button></div></div>`;
  sh.append(ov);requestAnimationFrame(()=>ov.classList.add('on'));
  const zamk=()=>{ov.classList.remove('on');setTimeout(()=>ov.remove(),300)};
  ov.querySelector('#boWroc').onclick=zamk;ov.onclick=e=>{if(e.target===ov)zamk()};
  ov.querySelector('#boOk').onclick=async()=>{
   ov.querySelector('#boOk').disabled=true;
   await faceid();
   const d=new Date();
   GLOS={pule:kopiaWyb(),dz:DZ,ob:OB,nr:'nr BO-'+String(Math.floor(100000+Math.random()*900000)),
    kiedy:d.toLocaleDateString('pl-PL')+', '+d.toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'})};
   zapisz();zamk();TRYB='wyniki';TAB=(PULE.find(p=>Object.keys(WYB[p.k]).length)||PULE[0]).k;FILTR='all';SWIEZY=true;rysuj();$('#boBody').scrollTop=0;
  };
 }
 const kopiaWyb=()=>Object.fromEntries(PULE.map(p=>[p.k,Object.assign({},WYB[p.k])]));

 /* baner na ekranie głównym, nad listą „Do załatwienia”: najbardziej widoczne wejście do budżetu */
 const ban=document.createElement('button');ban.className='bo-ban';ban.type='button';
 function banRysuj(){
  ban.setAttribute('aria-label','Budżet obywatelski '+M.miasto+': zagłosuj i zobacz wyniki');
  ban.innerHTML=`<span class="bo-ban-ic">🗳️</span><span class="bo-ban-tx"><small>Budżet obywatelski · ${E(M.dzielnica)}</small><b>${GLOS?'Głos oddany ✓':'Zagłosuj na projekty'}</b><em>${E(M.miasto)} · ${E(M.system)}</em></span><span class="bo-ban-go">${GLOS?'Wyniki':'Głosuj'}</span>`;
 }
 banRysuj();ban.onclick=()=>{if(app.classList.contains('chatting'))return;otworz()};
 const tl=$('#tiles');if(tl){tl.prepend(ban);if(typeof layout==='function')layout()}

 /* wejście z listy „Do załatwienia” (S.bo) i z czatu w trybie skryptowym */
 S.bo=async()=>{
  await say(`Otwieram budżet obywatelski: ${E(M.miasto)}, ${E(M.dzielnica)}.`);
  setTimeout(otworz,400);
 };
 const _route=route;
 route=function(t){
  if(!pending&&/bud[zż]et\w* obywatel|zag[lł]osowa|g[lł]osowani\w* (na|w) projekt/i.test(t))return S.bo();
  return _route(t);
 };
 window.otworzBudzet=otworz;
})();
