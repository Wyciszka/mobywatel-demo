/* ---------- Dopasowanie „telefonu” i panelu do wysokości okna (DODANE) ----------
   Na komputerze telefon ma stałe 390 × 844 px. Gdy okno przeglądarki jest niższe, telefon i panel obok
   są proporcjonalnie zmniejszane (CSS zoom), żeby mieściły się w całości. Na telefonie (≤520 px) bez zmian. */
(function(){
 const app=document.getElementById('app'),H=844,MARGINES=32;
 function dopasuj(){
  const panel=document.querySelector('.spanel');
  const z=innerWidth<=520?1:Math.min(1,(innerHeight-MARGINES)/H);
  const v=z<1?String(Math.round(z*1000)/1000):'';
  app.style.zoom=v;if(panel)panel.style.zoom=v;
  if(typeof layout==='function')layout();
 }
 dopasuj();addEventListener('resize',dopasuj);
})();
