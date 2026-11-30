/* ---------- Doradca urzędowy z Bielikiem (DODANE) ----------
   Ikona w nagłówku -> rozmowa z polskim modelem Bielik (lokalnie przez Ollamę).
   Serwer (/api/doradca, serwer/doradca.py) dokłada do pytania: dane wybranej osoby, karty usług gov.pl i najbliższe urzędy
   z OpenStreetMap, a odpowiedź przesyła strumieniowo (NDJSON: meta, tok…, koniec). */
(function(){
 const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const HIST=[];let BUSY=false;

 const SUGG=[
  rodz('Kończy mi się ważność dowodu. Co mam zrobić i gdzie złożyć wniosek?','Kończy mi się ważność dowodu. Co mam zrobić i gdzie złożyć wniosek?'),
  'Planujemy dziecko. Jakie sprawy trzeba załatwić po porodzie i do kiedy?',
  'Gdzie najbliżej wyrobię paszport i co muszę przygotować?',
  'Przeprowadzam się. Co muszę zgłosić i w jakim terminie?',
  rodz('Kupiłam używane auto. Jak i do kiedy je zarejestrować?','Kupiłem używane auto. Jak i do kiedy je zarejestrować?')
 ];

 /* przycisk w nagłówku */
 const btn=document.createElement('button');btn.className='ico';btn.id='doradcaBtn';btn.setAttribute('aria-label','Doradca urzędowy (Bielik)');
 btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-4.2 3.3v-3.3H6.5a2 2 0 0 1-2-2z"/><path d="M9 9.5h6M9 12.5h4"/></svg><span class="bb">AI</span>';
 ($('#alertBtn')||$('#qrBtn')).before(btn);
 btn.onclick=otworz;

 const sh=document.createElement('div');sh.className='sheet';sh.id='doradca';sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.dataset.t='0';
 app.append(sh);

 function otworz(){
  if(typeof closeHist==='function')closeHist();
  if(!sh.innerHTML)szkielet();
  sh.classList.add('on');sprawdzStatus();
  setTimeout(()=>{const i=$('#drIn');if(i)i.focus()},450);
 }
 function zamknij(){sh.classList.remove('on')}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sh.classList.contains('on'))zamknij()});

 function szkielet(){
  const top=getComputedStyle($('.status')).display!=='none'?50:6;
  sh.innerHTML=`<div style="height:${top}px;flex:none"></div>
   <div class="nav"><button class="back" id="drClose">${svg('back')}Wróć</button><b>Doradca urzędowy</b><span style="justify-self:end"><button class="back" id="drNew" style="font-size:15px">Nowa</button></span></div>
   <div class="body" id="drBody">
    <div class="dr-intro"><div class="dr-who"><span class="dr-logo">B</span><span><b>Bielik</b><small>polski otwarty model językowy</small></span></div>
     <p>Zapytaj, co, gdzie i do kiedy załatwić w urzędzie.</p>
     <div class="dr-sugg">${SUGG.map(s=>`<button>${E(s)}</button>`).join('')}</div>
     <div id="drStatus"></div>
     <p class="dr-note">Odpowiedzi tworzy AI i mogą zawierać błędy.</p></div>
    <div class="dr-msgs" id="drMsgs"></div>
   </div>
   <form class="dr-foot" id="drForm" autocomplete="off"><div class="dr-bar"><input id="drIn" placeholder="Zapytaj o sprawę urzędową…" enterkeyhint="send" aria-label="Pytanie do Doradcy"><button type="submit" aria-label="Wyślij"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 18.5v-13M6.5 11 12 5.5l5.5 5.5"/></svg></button></div></form>`;
  $('#drClose').onclick=zamknij;
  $('#drNew').onclick=()=>{if(BUSY)return;HIST.length=0;$('#drMsgs').innerHTML='';$('#drIn').focus()};
  sh.querySelectorAll('.dr-sugg button').forEach(b=>b.onclick=()=>zapytaj(b.textContent));
  $('#drForm').onsubmit=e=>{e.preventDefault();const t=$('#drIn').value.trim();if(t){$('#drIn').value='';zapytaj(t)}};
 }

 async function sprawdzStatus(){
  const box=$('#drStatus');if(!box)return;
  try{
   const s=await (await fetch('/api/doradca/status',{cache:'no-store'})).json();
   box.innerHTML=!s.ollama?`<div class="dr-err">Doradca jest chwilowo niedostępny: brak połączenia z modelem Bielik (serwer Ollama).</div>`
    :!s.model?`<div class="dr-err">Na serwerze Ollama brakuje modelu Bielik. Pobierz go poleceniem:<br><code>ollama pull ${E(s.nazwa)}</code></div>`:'';
  }catch(e){box.innerHTML=`<div class="dr-err">Serwer nie zna Doradcy (stara wersja). Zamknij okno start.bat i uruchom je ponownie.</div>`}
 }

 /* prosty markdown z linkami w treści:
    [n]            -> odnośnik do karty gov.pl z jej tytułem (przy powtórzeniu w tym samym akapicie: sam numer)
    nazwa/adres urzędu z listy -> link do mapy OpenStreetMap
    https://…      -> klikalny adres
    Zwraca html i to, które źródła/urzędy pojawiły się w tekście (reszta trafia do „Zobacz też”). */
 const LN=(href,html,cls,title)=>`<a class="${cls}" href="${E(href)}" target="_blank" rel="noopener"${title?` title="${E(title)}"`:''}>${html}</a>`;
 function md(t,meta){
  const zr=(meta&&meta.zrodla)||[],ur=(meta&&meta.urzedy)||[],uzyteZ=new Set(),uzyteU=new Set();
  const nazwy={};ur.forEach(u=>nazwy[u.nazwa]=(nazwy[u.nazwa]||0)+1);
  const lines=E(t.replace(/\[[A-ZĄĆĘŁŃÓŚŹŻ ]{4,}\]/g,'')).split('\n');let out='',lista=null;
  const wTekscie=new Set();   // pełny tytuł źródła tylko przy pierwszym przypisie w wiadomości, dalej sam numer
  function inl(s){
   const ph=[];const wstaw=h=>{ph.push(h);return '\u0000'+(ph.length-1)+'\u0000'};
   s=s.replace(/https?:\/\/[^\s<)\]]+[^\s<)\].,;:]/g,u=>wstaw(LN(u.replace(/&amp;/g,'&'),u.replace(/^https?:\/\/(www\.)?/,''),'dr-ln')));
   // urzędy: najpierw adres (ulica i numer), potem nazwa, jeśli jest jednoznaczna; każdy urząd linkujemy raz
   ur.forEach((u,i)=>{
    const ulica=(u.adres||'').split(',')[0].trim(),kand=[ulica.length>4?ulica:null,nazwy[u.nazwa]===1?u.nazwa:null].filter(Boolean);
    for(const k of kand){const ke=E(k),p=s.indexOf(ke);if(p<0)continue;
     uzyteU.add(i);s=s.slice(0,p)+wstaw(LN(u.mapa,'📍 '+ke,'dr-ln',(u.nazwa+', '+u.adres)+' – pokaż na mapie'))+s.slice(p+ke.length)}
   });
   s=s.replace(/\s?\[(\d)\](?!\()/g,(m,n)=>{const z=zr.find(x=>x.n==n);if(!z)return m;uzyteZ.add(z.n);
    if(wTekscie.has(n))return wstaw(`<sup>${LN(z.url,n,'dr-sup',z.tytul)}</sup>`);
    wTekscie.add(n);return ' '+wstaw(LN(z.url,'↗ '+E(z.tytul),'dr-cite','gov.pl: '+z.tytul))});
   s=s.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/^#{1,4}\s*(.+)$/,'<b>$1</b>');
   return s.replace(/\u0000(\d+)\u0000/g,(m,k)=>ph[+k]);
  }
  const zamk=()=>{if(lista){out+=`</${lista}>`;lista=null}};
  for(const l of lines){
   const ul=l.match(/^\s*[-*•]\s+(.*)/),ol=l.match(/^\s*\d+[.)]\s+(.*)/);
   if(ul||ol){const t2=ul?'ul':'ol';if(lista!==t2){zamk();out+=`<${t2}>`;lista=t2}out+=`<li>${inl((ul||ol)[1])}</li>`;continue}
   zamk();if(l.trim())out+=`<p>${inl(l)}</p>`;
  }
  zamk();return {html:out,uzyteZ,uzyteU};
 }
 /* po zakończeniu: urzędy i źródła, których model nie wspomniał, dopisane w treści jako „Zobacz też” */
 function zobaczTez(meta,wynik){
  const u=(meta.urzedy||[]).filter((x,i)=>!wynik.uzyteU.has(i)),z=(meta.zrodla||[]).filter(x=>!wynik.uzyteZ.has(x.n));
  if(!u.length&&!z.length)return '';
  return `<p class="dr-see"><b>Zobacz też:</b> `+[
   ...u.map(x=>LN(x.mapa,'📍 '+E(x.nazwa)+(x.adres?', '+E(x.adres.split(',')[0]):''),'dr-ln',x.opis+' · '+String(x.km).replace('.',',')+' km – pokaż na mapie')+(x.uwaga?` <small>(${E(x.uwaga)})</small>`:'')),
   ...z.map(x=>LN(x.url,'↗ '+E(x.tytul),'dr-cite','gov.pl'+(x.aktualizacja?', aktualizacja '+x.aktualizacja:'')))
  ].join(' ')+'</p>';
 }

 function przewin(){const b=$('#drBody');requestAnimationFrame(()=>b.scrollTo({top:b.scrollHeight,behavior:'smooth'}))}

 async function zapytaj(t){
  if(BUSY)return;BUSY=true;
  const send=sh.querySelector('.dr-bar button');send.disabled=true;
  const box=$('#drMsgs');
  box.insertAdjacentHTML('beforeend',`<div class="dr-u">${E(t)}</div>`);
  const a=document.createElement('div');a.className='dr-a';
  a.innerHTML=`<div class="hd"><span class="dr-logo">B</span>Bielik<time></time></div><div class="dr-wait"><i></i><span>Szukam odpowiedzi…</span></div>`;
  box.append(a);przewin();
  HIST.push({role:'user',content:t});
  const t0=Date.now(),zegar=setInterval(()=>{a.querySelector('time').textContent=Math.round((Date.now()-t0)/1000)+' s'},1000);
  let txt='',meta=null,blad=null,koniec=null;
  const wait=a.querySelector('.dr-wait');
  try{
   const r=await fetch('/api/doradca',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({osoba:OS.id,messages:HIST.slice(-8)})});
   if(!r.ok)throw new Error(r.status===404?'Serwer nie zna Doradcy (stara wersja): uruchom ponownie start.bat.':'HTTP '+r.status);
   const rd=r.body.getReader(),dec=new TextDecoder();let buf='';
   const txtEl=document.createElement('div');txtEl.className='dr-txt';
   for(;;){
    const {value,done}=await rd.read();if(done)break;
    buf+=dec.decode(value,{stream:true});let i;
    while((i=buf.indexOf('\n'))>=0){
     const line=buf.slice(0,i);buf=buf.slice(i+1);if(!line.trim())continue;
     const j=JSON.parse(line);
     if(j.t==='meta'){meta=j;wait.querySelector('span').textContent='Piszę odpowiedź…'}
     else if(j.t==='tok'){if(!txt)a.insertBefore(txtEl,wait);txt+=j.x;txtEl.innerHTML=md(txt,meta).html;przewin()}
     else if(j.t==='blad')blad=j.x;
     else if(j.t==='koniec')koniec=j;
    }
   }
  }catch(e){blad=e.message}
  clearInterval(zegar);wait.remove();
  if(blad)a.insertAdjacentHTML('beforeend',`<div class="dr-txt"><div class="dr-err" style="margin:0">${E(blad)}</div></div>`);
  if(txt)HIST.push({role:'assistant',content:txt});else HIST.pop();
  if(meta&&txt){   // ostateczny wygląd: linki w treści + „Zobacz też” dla niewspomnianych urzędów i źródeł
   const el=a.querySelector('.dr-txt'),w=md(txt,meta);
   el.innerHTML=w.html+(meta.poza_zakresem?'':zobaczTez(meta,w));
  }
  if(koniec)a.insertAdjacentHTML('beforeend',`<div class="dr-meta">Bielik · ${Math.round(koniec.ms/1000)} s</div>`);
  przewin();BUSY=false;send.disabled=false;
 }
})();
