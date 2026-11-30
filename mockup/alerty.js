/* ---------- Ostrzeżenia w okolicy (DODANE) ----------
   Przycisk w nagłówku z liczbą ostrzeżeń -> ekran z mapą i listą.
   Dane: /api/alerty?osoba=… (serwer/alerty.py).
   PRAWDZIWE: ostrzeżenia IMGW (pogoda, powódź), stany rzek IMGW, jakość powietrza GIOŚ, obszary zagrożenia powodziowego Wód Polskich.
   SYMULACJA (wyraźnie oznaczona): alarm przeciwlotniczy, sabotaż, drony, schrony, wezbranie rzeki, przerwy w dostawie prądu i wody.
   Mapa: Leaflet + OpenStreetMap, warstwa WMS Wód Polskich (ISOK) widoczna od przybliżenia 14. */
(function(){
 const LEAFLET='https://unpkg.com/leaflet@1.9.4/dist/';
 const ISOK_WMS='https://wody.isok.gov.pl/wss/INSPIRE/INSPIRE_NZ_HY_MZPMRP_WMS',ISOK_ZOOM=14;
 const KAT={alarm:['🚨','Alarm'],sabotaz:['🕵','Bezpieczeństwo'],powodz:['🌊','Powódź'],pogoda:['⛈','Pogoda'],powietrze:['🌫','Powietrze'],prad:['⚡','Prąd'],woda:['🚰','Woda']};
 const KOL_POW=['#2e9e4f','#8cc63f','#e6c700','#f08a24','#d6332a','#8e1b4f'];   // indeks GIOŚ 0–5
 const KOL_HYDRO={normalny:'#2d6fd6',ostrzegawczy:'#f08a24',alarmowy:'#d6332a','brak danych':'#9aa1ad'};
 const KOL_SYM={alarm:'#d6332a',sabotaz:'#7a3fc4',powodz:'#2d6fd6',prad:'#e0a000',woda:'#2aa0c8'};
 const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const DNI=['niedz.','pon.','wt.','śr.','czw.','pt.','sob.'];
 function fmt(s){if(!s)return '';const d=new Date(String(s).replace(' ','T'));if(isNaN(d))return s;
  return DNI[d.getDay()]+' '+String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+', '+d.toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'})}
 const okres=a=>a.do?fmt(a.od)+' – '+fmt(a.do):a.od?'od '+fmt(a.od):'';
 const kmS=k=>String(k).replace('.',',')+' km';

 let DANE=null,T=0,FILTR='wszystkie',MAPA=null,ISOK=null,SYM=true;
 try{SYM=localStorage.getItem('mobAlertySym')!=='0'}catch(e){}
 const widoczne=()=>(DANE&&DANE.alerty||[]).filter(a=>SYM||!a.symulacja);

 /* przycisk w nagłówku */
 const btn=document.createElement('button');btn.className='ico';btn.id='alertBtn';btn.setAttribute('aria-label','Ostrzeżenia w okolicy');
 btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.5 3 19.5h18z"/><path d="M12 10v4M12 17h.01"/></svg><span class="abadge" hidden></span>';
 $('#qrBtn').before(btn);
 btn.onclick=otworz;

 /* ekran */
 const sh=document.createElement('div');sh.className='sheet';sh.id='alerty';sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.dataset.t='0';
 app.append(sh);

 async function pobierz(sila){
  if(DANE&&!sila&&Date.now()-T<5*60e3)return DANE;
  /* ziarno symulacji: stałe do czasu resetu w panelu pokazu, wtedy losowany jest nowy zestaw zdarzeń */
  let ziarno='1';try{ziarno=localStorage.getItem('mobSymZiarno')||'';if(!ziarno){ziarno=String(Date.now()%1e9);localStorage.setItem('mobSymZiarno',ziarno)}}catch(e){}
  const r=await fetch('/api/alerty?osoba='+encodeURIComponent(OS.id)+'&seed='+encodeURIComponent(ziarno),{cache:'no-store'});
  if(!r.ok)throw new Error('HTTP '+r.status);
  DANE=await r.json();T=Date.now();odznaka();return DANE;
 }
 function odznaka(){
  const b=btn.querySelector('.abadge'),A=widoczne(),n=A.length,max=Math.max(0,...A.map(a=>a.stopien||0));
  b.hidden=!n;b.textContent=n;b.classList.toggle('lo',max<2);
  btn.setAttribute('aria-label','Ostrzeżenia w okolicy: '+n);
 }

 function szkielet(){
  const top=getComputedStyle($('.status')).display!=='none'?50:6;
  sh.innerHTML=`<div style="height:${top}px;flex:none"></div><div class="nav"><button class="back" id="aclose">${svg('back')}Wróć</button><b>Ostrzeżenia</b><span></span></div>
   <div class="body" id="abody"><div class="al-load"><i></i>Sprawdzam ostrzeżenia w Twojej okolicy…</div></div>`;
  $('#aclose').onclick=zamknij;
 }
 async function otworz(){
  if(typeof closeHist==='function')closeHist();
  szkielet();sh.classList.add('on');
  try{await pobierz(false);rysuj()}
  catch(e){$('#abody').innerHTML=`<div class="al-err">Nie udało się pobrać ostrzeżeń (${E(e.message)}). ${/404/.test(e.message)
   ?'Serwer działa w starej wersji, bez ostrzeżeń: zamknij okno start.bat i uruchom je ponownie.'
   :'Sprawdź połączenie z internetem i spróbuj ponownie.'}</div>`}
 }
 function zamknij(){sh.classList.remove('on')}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sh.classList.contains('on'))zamknij()});

 function karta(a){
  const [ic,nk]=KAT[a.kat]||['⚠','Ostrzeżenie'],s=a.stopien;
  return `<div class="al-card ${s?'s'+s:''} k-${a.kat} ${a.symulacja?'sym':''}" data-id="${E(a.id)}">
   ${a.symulacja?'<div class="al-symbar">SYMULACJA</div>':''}
   <div class="hd"><span class="ic">${ic}</span><span class="tt"><b>${E(a.tytul)}</b><small>${E(okres(a))}</small>
    <span>${s?`<span class="al-tag s${s}">${s}. stopień</span>`:''}${a.prawd?`<span class="al-tag">prawdopodobieństwo ${E(a.prawd)}%</span>`:''}<span class="al-tag">${nk}</span></span></span></div>
   ${a.tresc?`<div class="tx cut">${E(a.tresc)}</div>`:''}
   ${a.schrony?'<div class="al-act">Pokaż najbliższy schron na mapie ›</div>':a.strefy?'<div class="al-act">Pokaż obszary zagrożenia na mapie ›</div>':a.lat?'<div class="al-act">Pokaż na mapie ›</div>':''}
   <div class="src">${a.obszar?E(a.obszar):''}${a.symulacja?'':(a.obszar?'<br>':'')+'Źródło: '+E(a.zrodlo)+(a.opublikowano?', '+E(fmt(a.opublikowano)):'')}</div></div>`;
 }

 function rysuj(){
  const d=DANE,m=d.miejsce,A=widoczne(),ap=d.adres_powodz;
  const kat=Object.keys(KAT).filter(k=>A.some(a=>a.kat===k));
  if(FILTR!=='wszystkie'&&!kat.includes(FILTR))FILTR='wszystkie';
  const lista=A.filter(a=>FILTR==='wszystkie'||a.kat===FILTR)
   .sort((x,y)=>(y.stopien||0)-(x.stopien||0)||(x.symulacja?1:0)-(y.symulacja?1:0));
  const realne=(d.alerty||[]).filter(a=>!a.symulacja).length;
  $('#abody').innerHTML=`
   <div class="al-where">📍<span><b>${E(m.miasto)}</b>, powiat ${E(m.powiat)}</span><span class="sp"></span><button id="aodsw">Odśwież</button></div>
   <label class="al-symsw"><span><b>Zdarzenia symulowane</b></span>
    <span class="switch"><input type="checkbox" id="asym" ${SYM?'checked':''}><i></i></span></label>
   <div class="al-map" id="amap"><div class="al-zoomhint" id="azh" hidden><span>Przybliż mapę, aby zobaczyć obszary zagrożenia powodziowego</span><button id="azgo">Pokaż przy rzece</button></div></div>
   <label class="al-layer"><input type="checkbox" id="aisok" checked> Obszary zagrożenia powodziowego</label>
   <div class="al-legend"><span><i style="background:var(--red)"></i>Twój adres</span><span><i style="background:${KOL_HYDRO.normalny}"></i>wodowskaz</span><span><i style="background:${KOL_POW[1]}"></i>stacja powietrza</span>${SYM?'<span><i class="sq">S</i>schron (symulacja)</span><span><i style="background:#9aa1ad"></i>zdarzenie (symulacja)</span>':''}</div>
   ${ap?`<div class="al-flood ${ap.w_strefie?'in':''}">🌊 ${ap.w_strefie?`<b>Twój adres leży w obszarze zagrożenia powodziowego</b>${E(ap.scenariusze.join('; '))}`:'<b>Twój adres nie leży w obszarze zagrożenia powodziowego</b>'}</div>`:''}
   <div class="al-chips">${['wszystkie',...kat].map(k=>`<button data-k="${k}" class="${k===FILTR?'on':''}">${k==='wszystkie'?'Wszystkie':KAT[k][1]}<small>${k==='wszystkie'?A.length:A.filter(a=>a.kat===k).length}</small></button>`).join('')}</div>
   ${(d.bledy||[]).length?`<div class="al-err">Część danych jest niedostępna: ${E(d.bledy.join('; '))}</div>`:''}
   ${realne?'':'<div class="al-empty"><b>Brak ostrzeżeń pogodowych i hydrologicznych</b>Pogoda, stany rzek i jakość powietrza są w normie.</div>'}
   <div id="alist">${lista.map(karta).join('')}</div>
   ${SYM?`<div class="al-h">Najbliższe schrony i miejsca schronienia <span class="al-tag sym">SYMULACJA</span></div>
   <div class="al-tab">${(d.schrony||[]).map((s,i)=>`<div class="r al-sch" data-i="${i}"><i class="al-dot sq">S</i><span>${E(s.nazwa)}<small>${E(s.opis)}</small></span><b>${kmS(s.km)}</b></div>`).join('')}</div>`:''}
   <div class="al-h">Jakość powietrza w okolicy</div>
   <div class="al-tab">${(d.powietrze||[]).map(s=>`<div class="r"><i class="al-dot" style="background:${s.indeks!=null?KOL_POW[s.indeks]:'#c9ced8'}"></i><span>${E(s.nazwa)}<small>${kmS(s.km)}${Object.keys(s.skladniki||{}).length?' · '+Object.entries(s.skladniki).map(([k,v])=>k+': '+v.toLowerCase()).join(', '):''}</small></span><b>${E(s.kategoria||'brak indeksu')}</b></div>`).join('')||'<div class="r"><span>Brak stacji w promieniu 12 km</span></div>'}</div>
   <div class="al-h">Stany rzek na najbliższych wodowskazach</div>
   <div class="al-tab">${(d.wodowskazy||[]).slice(0,6).map(s=>`<div class="r"><i class="al-dot" style="background:${KOL_HYDRO[s.poziom]}"></i><span>${E(s.rzeka||'')} – ${E(s.nazwa)}<small>${kmS(s.km)} · progi: ostrz. ${s.ostrz!=null?s.ostrz:'–'} cm, alarm. ${s.alarm!=null?s.alarm:'–'} cm</small></span><b>${s.stan!=null?s.stan+' cm':'–'}<br><small style="font-weight:500;color:${KOL_HYDRO[s.poziom]}">${E(s.poziom)}</small></b></div>`).join('')||'<div class="r"><span>Brak wodowskazów w promieniu 25 km</span></div>'}</div>
   <p class="al-src">Stan na ${E(fmt(d.czas))} · IMGW-PIB, GIOŚ, Wody Polskie, © OpenStreetMap</p>`;
  $('#aodsw').onclick=async()=>{$('#aodsw').textContent='…';try{await pobierz(true)}catch(e){}rysuj()};
  $('#asym').onchange=e=>{SYM=e.target.checked;try{localStorage.setItem('mobAlertySym',SYM?'1':'0')}catch(x){}odznaka();rysuj()};
  sh.querySelectorAll('.al-chips button').forEach(b=>b.onclick=()=>{FILTR=b.dataset.k;rysuj()});
  sh.querySelectorAll('.al-card').forEach(c=>c.onclick=()=>{const t=c.querySelector('.tx');if(t)t.classList.toggle('cut');const a=A.find(x=>x.id===c.dataset.id);if(a)pokaz(a)});
  sh.querySelectorAll('.al-sch').forEach(r=>r.onclick=()=>{const s=d.schrony[+r.dataset.i];doMapy(s.lat,s.lon,16)});
  mapa();
 }
 function doMapy(lat,lon,z){if(!MAPA)return;MAPA.setView([lat,lon],z);$('#amap').scrollIntoView({behavior:'smooth',block:'center'})}
 function pokaz(a){
  if(a.schrony&&DANE.schrony&&DANE.schrony.length){const s=DANE.schrony[0];doMapy(s.lat,s.lon,16);return}
  if(a.strefy){const cb=$('#aisok');if(cb&&!cb.checked){cb.checked=true;cb.onchange()}doMapy(a.lat,a.lon,ISOK_ZOOM);return}
  if(a.lat)doMapy(a.lat,a.lon,15);
 }

 /* ---------- mapa ---------- */
 let leafletP=null;
 function leaflet(){
  if(window.L)return Promise.resolve();
  if(!leafletP)leafletP=new Promise((ok,err)=>{
   const l=document.createElement('link');l.rel='stylesheet';l.href=LEAFLET+'leaflet.css';document.head.append(l);
   const s=document.createElement('script');s.src=LEAFLET+'leaflet.js';s.onload=ok;s.onerror=()=>err(new Error('nie wczytano biblioteki mapy'));document.head.append(s);
  });
  return leafletP;
 }
 async function mapa(){
  const box=$('#amap');
  try{await leaflet()}catch(e){box.innerHTML=`<div class="al-load">Mapa niedostępna: ${E(e.message)}</div>`;return}
  if(MAPA){MAPA.remove();MAPA=null}
  const d=DANE,m=d.miejsce;
  MAPA=L.map(box,{zoomControl:true,attributionControl:true}).setView([m.lat,m.lon],12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(MAPA);
  // usługa Wód Polskich rysuje strefy dopiero przy dużej skali, więc warstwa działa od przybliżenia ISOK_ZOOM
  ISOK=L.tileLayer.wms(ISOK_WMS,{layers:'NZ.Fluvial',format:'image/png',transparent:true,opacity:.6,minZoom:ISOK_ZOOM,attribution:'Wody Polskie (ISOK)'});
  const cb=$('#aisok');cb.onchange=()=>{cb.checked?ISOK.addTo(MAPA):MAPA.removeLayer(ISOK);podpowiedz()};
  if(cb.checked)ISOK.addTo(MAPA);
  const rzeka=(d.wodowskazy||[]).find(s=>(s.rzeka||'').replace(/[-\s]/g,''));
  $('#azgo').onclick=e=>{e.stopPropagation();const c=rzeka||m;MAPA.setView([c.lat,c.lon],ISOK_ZOOM)};
  function podpowiedz(){$('#azh').hidden=!(cb.checked&&MAPA.getZoom()<ISOK_ZOOM)}
  MAPA.on('zoomend',podpowiedz);
  const W=L.layerGroup().addTo(MAPA),pk=[[m.lat,m.lon]];
  L.marker([m.lat,m.lon],{icon:L.divIcon({className:'',html:'<div class="al-pin"></div>',iconSize:[18,18],iconAnchor:[9,9]})}).addTo(W).bindPopup('<b>'+E(OS.imie+' '+OS.nazwisko)+'</b><br>'+E(m.miasto)+' (adres przybliżony)');
  (d.wodowskazy||[]).forEach(s=>{pk.push([s.lat,s.lon]);
   L.circleMarker([s.lat,s.lon],{radius:7,color:'#fff',weight:2,fillColor:KOL_HYDRO[s.poziom],fillOpacity:1}).addTo(W)
    .bindPopup(`<b>${E(s.rzeka||'')} – ${E(s.nazwa)}</b><br>Stan: ${s.stan!=null?s.stan+' cm':'brak'} (${E(s.poziom)})<br>Ostrzegawczy ${s.ostrz??'–'} cm, alarmowy ${s.alarm??'–'} cm<br><small>IMGW-PIB, ${E(fmt(s.pomiar))}</small>`)});
  (d.powietrze||[]).forEach(s=>{pk.push([s.lat,s.lon]);
   L.circleMarker([s.lat,s.lon],{radius:7,color:'#fff',weight:2,fillColor:s.indeks!=null?KOL_POW[s.indeks]:'#c9ced8',fillOpacity:1}).addTo(W)
    .bindPopup(`<b>${E(s.nazwa)}</b><br>Indeks: ${E(s.kategoria||'brak')}<br><small>GIOŚ, ${E(fmt(s.czas))}</small>`)});
  if(SYM){
   (d.schrony||[]).forEach(s=>L.marker([s.lat,s.lon],{icon:L.divIcon({className:'',html:'<div class="al-sq">S</div>',iconSize:[20,20],iconAnchor:[10,10]})}).addTo(W)
    .bindPopup(`<b>${E(s.nazwa)}</b><br>${E(s.opis)}<br>${kmS(s.km)} od Ciebie<br><small><b>SYMULACJA</b></small>`));
   widoczne().filter(a=>a.lat&&a.symulacja&&a.kat!=='powodz').forEach(a=>{const k=KOL_SYM[a.kat]||'#5d6470';
    L.circle([a.lat,a.lon],{radius:a.promien||400,color:k,weight:2,dashArray:'6 5',fillColor:k,fillOpacity:.18}).addTo(W)
     .bindPopup(`<b>${(KAT[a.kat]||['⚠'])[0]} ${E(a.tytul)}</b><br>${E(okres(a))}<br><small><b>SYMULACJA</b></small>`)});
  }
  setTimeout(()=>{MAPA.invalidateSize();if(pk.length>1)MAPA.fitBounds(pk,{padding:[18,18],maxZoom:13});podpowiedz()},350);
 }

 /* zmiana osoby przeładowuje aplikację, więc wystarczy pobrać dane raz przy starcie (dla licznika w nagłówku) */
 pobierz(false).catch(()=>{});
})();
