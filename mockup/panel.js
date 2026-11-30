/* ---------- Panel pokazu po prawej stronie telefonu ----------
   Krok 1: wybór osoby testowej (przeładowuje aplikację z ?osoba=…).
   Krok 2: plansza z modyfikacjami względem oryginału (lista w zmiany.js). */
(function(){
 const KEY='mobPanelKrok';
 const get=()=>{try{return sessionStorage.getItem(KEY)}catch(e){return null}};
 const set=v=>{try{v?sessionStorage.setItem(KEY,v):sessionStorage.removeItem(KEY)}catch(e){}};
 const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const STATUS={'gotowe':'ok','w toku':'run','planowane':'plan'};

 const panel=document.createElement('aside');panel.className='spanel';panel.setAttribute('aria-label','Panel pokazu');panel.dataset.t='0';
 document.body.append(panel);document.body.classList.add('z-panelem');

 function krokOsoby(){
  panel.innerHTML=`<div class="sp-step">Krok 1 z 2</div><h1>Wybierz osobę testową</h1>
   <p class="sp-sub">Aplikacja pokaże dokumenty, sprawy i podpowiedzi tej osoby. Wszystkie dane są fikcyjne.</p>
   <div class="sp-people">${Object.values(OSOBY).map(o=>`
    <button data-o="${o.id}" class="${o.id===OS.id&&get()?'on':''}">
     <span class="sp-av" style="background-image:url(assets/foto-${o.id}.jpg)"></span>
     <span class="sp-tx"><b>${E(o.imie)} ${E(o.nazwisko)}</b><small>${E(o.opis)}</small>
      <em>${o.docs.length} dokumenty · ${o.tiles.length} sprawy do załatwienia</em></span>
     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9.5 6 6 6-6 6"/></svg>
    </button>`).join('')}</div>`;
  panel.querySelectorAll('.sp-people button').forEach(b=>b.onclick=()=>{
   set('zmiany');
   if(b.dataset.o===OS.id)krokZmiany();else zmienOsobe(b.dataset.o);   // inna osoba: aplikacja przeładuje się z nowymi danymi
  });
 }

 function krokZmiany(){
  const Z=window.ZMIANY||[];
  panel.innerHTML=`<div class="sp-step sp-row"><span>Krok 2 z 2</span><button class="sp-change" id="spZmien">‹ Zmień osobę</button></div>
   <div class="sp-who"><span class="sp-av" style="background-image:url(assets/foto-${OS.id}.jpg)"></span>
    <span class="sp-tx"><b>${E(OS.imie)} ${E(OS.nazwisko)}</b><small>${E(OS.opis)}</small></span></div>
   <h1>Modyfikacje względem oryginału</h1>
   <p class="sp-sub">Bazą jest projekt <b>mobywatel-ai</b> (licencja MIT). Poniżej nowe funkcje dodane w tej wersji.</p>
   <ol class="sp-changes">${Z.map((z,i)=>`
    <li class="${STATUS[z.status]||'plan'}">
     <b>${E(z.tytul)}</b><p>${E(z.opis)}</p>
     ${(z.korzysci||[]).length?`<h4 class="sp-h">Co daje</h4><ul class="sp-pts">${z.korzysci.map(p=>`<li>${E(p)}</li>`).join('')}</ul>`:''}
     ${(z.test||[]).length?`<h4 class="sp-h">Jak przetestować</h4><ol class="sp-pts sp-test">${z.test.map(p=>`<li>${E(p)}</li>`).join('')}</ol>`:''}
     ${(z.punkty||[]).length?`<ul class="sp-pts">${z.punkty.map(p=>`<li>${E(p)}</li>`).join('')}</ul>`:''}
     ${(z.porownanie||[]).length?`<div class="sp-cmp">${z.porownanie.map(([k,v],i)=>`<div class="${i?'now':'was'}"><span>${E(k)}</span>${E(v)}</div>`).join('')}</div>`:''}
     ${(z.zrodla||[]).length?`<details><summary>Źródła danych (${z.zrodla.length})</summary><ul>${z.zrodla.map(([n,u])=>`<li>${E(n)}<br><span>${E(u)}</span></li>`).join('')}</ul></details>`:''}
    </li>`).join('')}</ol>
   <p class="sp-note">Tryb: ${typeof AGENT!=='undefined'&&AGENT?'asystent AI':'scenariusze ze skryptu (bez klucza API)'}.</p>`;
  panel.querySelector('#spZmien').onclick=()=>{set(null);krokOsoby()};
 }

 /* reset symulacji: czyści głosy próbne w budżecie obywatelskim (wszystkich osób) i losuje nowy zestaw symulowanych zagrożeń.
    Prawdziwe dane (IMGW, GIOŚ, Wody Polskie) i schrony się nie zmieniają. */
 const reset=document.createElement('button');reset.className='sp-reset';reset.type='button';
 reset.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v3.8h3.8"/></svg><span><b>Zresetuj symulację</b><small>Nowe zagrożenia na mapie, głosowanie od nowa</small></span>';
 reset.onclick=()=>{
  if(!confirm('Zresetować symulację?\n\n• głosy próbne w budżecie obywatelskim zostaną usunięte (dla wszystkich osób),\n• pojawi się nowy, losowy zestaw symulowanych zagrożeń.\n\nSchrony i prawdziwe dane zostają bez zmian.'))return;
  try{
   Object.keys(localStorage).filter(k=>k.startsWith('mobBO-proba-')).forEach(k=>localStorage.removeItem(k));
   let z;do{z=String(Math.floor(Math.random()*1e9))}while(z===localStorage.getItem('mobSymZiarno'));
   localStorage.setItem('mobSymZiarno',z);
   localStorage.removeItem('mobAlertySym');   // symulowane zdarzenia znów włączone
  }catch(e){}
  location.reload();
 };
 const _osoby=krokOsoby,_zmiany=krokZmiany;
 krokOsoby=function(){_osoby();panel.append(reset)};
 krokZmiany=function(){_zmiany();panel.querySelector('.sp-who').after(reset)};

 if(get()==='zmiany')krokZmiany();else krokOsoby();
 // tryb (AI / skrypt) jest znany dopiero po sprawdzeniu /api/health
 setTimeout(()=>{if(get()==='zmiany')krokZmiany()},1500);
})();
