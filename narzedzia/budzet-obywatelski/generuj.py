"""Buduje mockup/budzet-dane.js z danych pobranych z oficjalnych serwisów budżetów obywatelskich (stan na dzień pobrania).
Każde miasto ma własny system głosowania, zapisany jako lista pul (karta do głosowania):
  typ 'wybor'   - zaznaczasz do `max` projektów (Warszawa 3 × 5, Lublin 4 × 2)
  typ 'ranking' - układasz `max` projektów w kolejności, pierwszy dostaje `max` punktów, ostatni 1 (Kraków 3-2-1)
  typ 'punkty'  - rozdzielasz `max` punktów między projekty, także wszystkie na jeden (Gdańsk)
  min           - minimalna liczba projektów w puli, bez której głos jest nieważny (Kraków: co najmniej 1 w każdej puli)."""
import json, sys, os, re
D = os.path.dirname(os.path.abspath(__file__))
L = lambda f: json.load(open(os.path.join(D, f), encoding='utf-8'))
waw, krk, lub, gda = L('waw.json'), L('krk.json'), L('lub.json'), L('gda-full.json')
wawdz = L('waw-dz.json')   # wszystkie dzielnice i obszary lokalne Warszawy (waw_dzielnice.py)

def p(id, t, u, k=None, g=None, w=None, s=None, x=None, pp=None):
    return {k_: v for k_, v in dict(id=id, t=t, u=u, k=k, g=g, pp=pp, w=w, s=s, x=x).items() if v is not None}
def pula(k, nazwa, krotko, typ, mx, lista, mn=0):
    return dict(k=k, nazwa=nazwa, krotko=krotko, typ=typ, max=mx, min=mn, lista=lista)

LUB_URL = 'https://decyduje.lublin.eu/pl/budzet-obywatelski-l/xii-edycja-copy-5/wyniki/'
WAW_URL = 'https://bo.um.warszawa.pl/results?filter%5Bedition_year%5D%5B%5D=2027'
wyb1 = lambda L, f: sorted(L, key=lambda x: not f(x))  # wybrane pierwsze, potem kolejność serwisu

# Warszawa, „Głosowanie 3 × 5”: do 5 projektów lokalnych (obszar zamieszkania), 5 dzielnicowych i 5 miejskich
ww = lambda x: x['wynik'] == 'wybrany'
wp = lambda x: p('w' + x['id'], x['tytul'], x['url'], k=x['koszt'], g=x.get('glosy'), pp=x.get('poparcie'), w=ww(x), s='Wybrany w głosowaniu' if ww(x) else 'Niewybrany w głosowaniu')
# W Warszawie projekty dzielnicowe i lokalne wybiera się „w wybranej dzielnicy” (uchwała Rady m.st. Warszawy, § 37),
# więc dane obejmują wszystkie dzielnice i obszary; listy pul 'lok' i 'dz' aplikacja podmienia po wyborze dzielnicy.
WDOM, WOBSZ = 'Mokotów', 'Obszar 2: Stary Mokotów'
obsz_nazwa = lambda o: re.sub(r'^Obszar \d+:\s*', '', o)
# bez adresu strony (u) i opisu statusu (s): aplikacja odtwarza je z numeru projektu i wyniku, żeby plik był mniejszy
wk = lambda x: {k: v for k, v in wp(x).items() if k not in ('u', 's')}
WDZ = [dict(n=n, dz=[wk(x) for x in wyb1(v['dz'], ww)],
            obszary=[dict(n=obsz_nazwa(o), lista=[wk(x) for x in wyb1(v['obszary'][o], ww)]) for o in sorted(v['obszary'], key=lambda o: int(re.search(r'\d+', o).group()))])
       for n, v in sorted(wawdz.items(), key=lambda kv: kv[0].replace('Ś', 'Sz').replace('Ż', 'Zz').replace('Ł', 'Lz'))]
W = [pula('lok', 'Projekty lokalne: ' + obsz_nazwa(WOBSZ), 'Lokalne', 'wybor', 5, [wp(x) for x in wyb1(wawdz[WDOM]['obszary'][WOBSZ], ww)]),
     pula('dz', 'Projekty dzielnicowe: ' + WDOM, 'Dzielnicowe', 'wybor', 5, [wp(x) for x in wyb1(wawdz[WDOM]['dz'], ww)]),
     pula('m', 'Projekty miejskie: cała Warszawa', 'Miejskie', 'wybor', 5, [wp(x) for x in wyb1(waw['miasto'], ww)])]

# Kraków: 3 projekty dzielnicowe i 3 ogólnomiejskie w kolejności 3-2-1 pkt; co najmniej 1 w każdej puli
kp = lambda x: x['status'] == 'Przyjęty do realizacji'
kq = lambda x, pre: p(pre + x['nr'], x['tytul'], x['url'], k=x['koszt'], w=True if kp(x) else None, s=x['status'] or None, x='nr ' + x['nr'])
K = [pula('dz', 'Zadania dzielnicowe: Dzielnica XIII Podgórze', 'Dzielnica XIII', 'ranking', 3, [kq(x, 'kd') for x in wyb1(krk['dzielnica'], kp)], 1),
     pula('m', 'Zadania ogólnomiejskie: cały Kraków', 'Ogólnomiejskie', 'ranking', 3, [kq(x, 'km') for x in wyb1(krk['miasto'], kp)], 1)]

# Lublin, XIII edycja: do 8 głosów, po 2 w czterech kategoriach (DI, DK, OI, ON)
def lq(x, dz=False):
    return p('l' + x['kod'], x['tytul'], LUB_URL, g=x['glosy'], w=x['wybrany'], s='Wybrany do realizacji' if x['wybrany'] else 'Niewybrany do realizacji',
             x=x['kod'] + ('' if dz or not x['dzielnica'] else ', ' + x['dzielnica']))
lk = lambda src, pre, dz=False: [lq(x, dz) for x in sorted([y for y in src if y['kod'].startswith(pre + '-')], key=lambda y: (not y['wybrany'], -y['glosy']))]
LDZ = lub['nazwa']   # dzielnica zamieszkania (lub_zbierz.py, domyślnie Rury)
U = [pula('di', 'Dzielnicowe inwestycyjne: ' + LDZ, 'Dzielnica: inwestycje', 'wybor', 2, lk(lub['dzielnica'], 'DI', True)),
     pula('dk', 'Dzielnicowe kulturalne: ' + LDZ, 'Dzielnica: kultura', 'wybor', 2, lk(lub['dzielnica'], 'DK', True)),
     pula('oi', 'Ogólnomiejskie inwestycyjne', 'Miasto: inwestycje', 'wybor', 2, lk(lub['inne'], 'OI')),
     pula('on', 'Ogólnomiejskie nieinwestycyjne', 'Miasto: nieinwestycyjne', 'wybor', 2, lk(lub['inne'], 'ON'))]

# Gdańsk, BO 2027: BO 5 pkt na projekty dzielnicowe (dowolnie) + 1 pkt na ogólnomiejski; Zielony BO 1 + 1 pkt.
# Dzielnica według adresu (ul. Obrońców Wybrzeża 4): Przymorze Wielkie. Serwis miasta publikuje już tylko zwycięskie projekty.
GDZ = 'Przymorze Wielkie'
gq = lambda i, x: p('g%d' % i, x['tytul'], x['url'], k=x.get('koszt'), w=True, s='Wybrany do realizacji')
gd = [(i, x) for i, x in enumerate(gda['dzielnica']) if x['dzielnica'] == GDZ]
gm = [(100 + i, x) for i, x in enumerate(gda['ogolnomiejskie'])]
G = [pula('bod', 'Budżet Obywatelski: projekty dzielnicowe, ' + GDZ, 'BO: dzielnica', 'punkty', 5, [gq(i, x) for i, x in gd if x['pula'] == 'BO']),
     pula('bom', 'Budżet Obywatelski: projekty ogólnomiejskie', 'BO: miasto', 'punkty', 1, [gq(i, x) for i, x in gm if x['pula'] == 'BO']),
     pula('zbd', 'Zielony Budżet Obywatelski: projekty dzielnicowe, ' + GDZ, 'Zielony BO: dzielnica', 'punkty', 1, [gq(i, x) for i, x in gd if x['pula'] != 'BO']),
     pula('zbm', 'Zielony Budżet Obywatelski: projekty ogólnomiejskie', 'Zielony BO: miasto', 'punkty', 1, [gq(i, x) for i, x in gm if x['pula'] != 'BO'])]

MIEJSCA = {
 'marta': dict(miasto='Warszawa', miastoMsc='Warszawie', dzielnica='Mokotów', obszar='Stary Mokotów', adres='ul. Kwiatowa 12',
   edycja='13. edycja, budżet na rok 2027', glosowanie='1–15 czerwca 2026', wyniki='ogłoszone 1 lipca 2026',
   glosy='Liczba głosów i poparcie (odsetek głosujących, którzy wybrali projekt) z tabeli wyników serwisu miasta.',
   system='Głosowanie 3 × 5',
   zasady='Głosujesz na trzech poziomach: do 5 projektów lokalnych (w obszarze lokalnym), do 5 dzielnicowych (w wybranej dzielnicy) i do 5 miejskich. Każdy wybrany projekt dostaje 1 głos. Nie musisz wykorzystać wszystkich głosów.',
   zasadyZrodlo=dict(nazwa='Warszawa 19115: budżet obywatelski', url='https://warszawa19115.pl/-/bud%C5%BCet-obywatelski-na-2026-r.'),
   dzielnicaTryb='wybor', dzielnice=WDZ, domyslnaDz=WDOM, domyslnyObszar=obsz_nazwa(WOBSZ),
   dzielnicaInfo='W Warszawie głosujesz na projekty dzielnicowe i lokalne w wybranej przez siebie dzielnicy, nie musi to być dzielnica zamieszkania. Na start ustawiona jest dzielnica z Twojego adresu.',
   dzielnicaZrodlo=dict(nazwa='Uchwała Rady m.st. Warszawy nr XI/218/2019, § 37', url='https://warszawa19115.pl/documents/20184/3210884/UCHWA%C5%81A+Rady+m.st.+Warszawy+z+11+kwietnia+2019+roku+%28ze+zmianami+z+23+kwietnia+2020+roku%29.pdf/e3fec83f-73a2-4410-85b1-424935e47671'),
   zrodlo=dict(nazwa='bo.um.warszawa.pl', url=WAW_URL)),
 'jan': dict(miasto='Kraków', miastoMsc='Krakowie', dzielnica='Podgórze', adres='ul. Wielicka 28',
   edycja='Budżet Obywatelski 2026', glosowanie='11–28 września 2026', wyniki='ogłoszone po głosowaniu', glosy=None,
   system='Ranking punktowy 3-2-1',
   zasady='Głosujesz na 6 projektów: 3 w dzielnicy zamieszkania i 3 ogólnomiejskie. W każdej puli układasz je w kolejności: pierwszy dostaje 3 punkty, drugi 2, trzeci 1. Głos jest ważny, jeśli wybierzesz co najmniej jeden projekt dzielnicowy i jeden ogólnomiejski.',
   zasadyZrodlo=dict(nazwa='BIP Kraków: karta do głosowania BO 2026', url='https://www.bip.krakow.pl/zarzadzenia/2026/1115/X19UUF9fOTIyNjQ=/zalacznik_nr_2_karta_do_glosowania-2.pdf'),
   dzielnicaTryb='adres', dzielnicaNazwa='Dzielnica XIII Podgórze',
   dzielnicaInfo='W Krakowie na karcie wpisuje się numer dzielnicy zgodny z adresem zamieszkania, więc nie można jej zmienić. mObywatel podstawia ją z Twojego adresu.',
   dzielnicaZrodlo=dict(nazwa='BIP Kraków: karta do głosowania BO 2026', url='https://www.bip.krakow.pl/zarzadzenia/2026/1115/X19UUF9fOTIyNjQ=/zalacznik_nr_2_karta_do_glosowania-2.pdf'),
   zrodlo=dict(nazwa='budzet.krakow.pl', url='https://www.budzet.krakow.pl/projekty2026/dzielnica/13')),
 'ewa': dict(miasto='Lublin', miastoMsc='Lublinie', dzielnica='Rury', adres='ul. Filaretów 20',
   edycja='XIII edycja, Budżet Obywatelski 2027', glosowanie='23 września – 8 października 2026', wyniki='opublikowane na portalu miasta',
   glosy='Liczba głosów z wyników opublikowanych przez miasto.',
   system='8 głosów w 4 kategoriach',
   zasady='Masz do 8 głosów, po 2 w każdej kategorii: projekty dzielnicowe inwestycyjne, dzielnicowe kulturalne (nowość tej edycji), ogólnomiejskie inwestycyjne i ogólnomiejskie nieinwestycyjne. Nie musisz wykorzystać wszystkich głosów.',
   zasadyZrodlo=dict(nazwa='RMF24: budżet obywatelski Lublina na nowych zasadach', url='https://www.rmf24.pl/regiony/lublin/news-budzet-obywatelski-lublina-na-nowych-zasadach-ruszylo-glosow,nIdn,1018882'),
   dzielnicaTryb='adres', dzielnicaNazwa='Rury',
   dzielnicaInfo='Dzielnica ustalona z adresu zamieszkania. W tym prototypie nie potwierdziliśmy w regulaminie Lublina, czy można głosować na projekty innej dzielnicy, więc wyboru nie ma.',
   zrodlo=dict(nazwa='decyduje.lublin.eu', url=LUB_URL)),
 'kacper': dict(miasto='Gdańsk', miastoMsc='Gdańsku', dzielnica=GDZ, adres='ul. Obrońców Wybrzeża 4',
   edycja='14. edycja, Budżet Obywatelski 2027', glosowanie='7–21 września 2026', wyniki='123 projekty wybrane do realizacji, głosowało 34 475 osób',
   glosy=None, tylkoWyb=True,
   dzielnicaTryb='adres', dzielnicaNazwa=GDZ,
   dzielnicaInfo='Dzielnica ustalona z adresu zamieszkania. W tym prototypie nie potwierdziliśmy w regulaminie Gdańska, czy można głosować na projekty innej dzielnicy, więc wyboru nie ma.',
   system='8 punktów do rozdzielenia',
   zasady='Rozdzielasz 8 punktów. W Budżecie Obywatelskim 5 punktów na projekty dzielnicowe (możesz dać wszystkie jednemu projektowi albo je rozdzielić) i 1 punkt na projekt ogólnomiejski. W Zielonym Budżecie Obywatelskim po 1 punkcie na projekt dzielnicowy i ogólnomiejski.',
   zasadyZrodlo=dict(nazwa='gdansk.pl: Budżet Obywatelski 2027, wyniki i zasady', url='https://www.gdansk.pl/wiadomosci/Budzet-Obywatelski-2027-Ktore-projekty-zwyciezyly-w-glosowaniu,a,319317'),
   brak='Platforma do głosowania jest już wyłączona, a miasto publikuje tylko projekty zwycięskie, dlatego na karcie są wyłącznie one (w głosowaniu było 331 projektów).',
   zrodlo=dict(nazwa='gdansk.pl', url='https://www.gdansk.pl/budzet-obywatelski/Budzet-Obywatelski,a,319466'),
   uwaga='Jesteś zameldowany w Elblągu, ale w budżecie obywatelskim głosują mieszkańcy miasta, więc liczy się Gdańsk, w którym mieszkasz.'),
}
DANE = dict(pobrano='29.11.2026', miejsca=MIEJSCA, pule=dict(marta=W, jan=K, ewa=U, kacper=G))

js = '''/* ---------- Budżet obywatelski: dane (DODANE) ----------
   PRAWDZIWE projekty z oficjalnych serwisów budżetów obywatelskich, pobrane %s:
     Warszawa  bo.um.warszawa.pl (edycja na rok 2027)      Kraków  budzet.krakow.pl (BO 2026)
     Lublin    decyduje.lublin.eu (XIII edycja, BO 2027)  Gdańsk  gdansk.pl (BO 2027 i Zielony BO 2027)
   Każde miasto ma własny system głosowania (pule: typ wybor / ranking / punkty, max, min), zgodny z zasadami danej edycji.
   Zapisane są tylko fakty: tytuł, koszt, liczba głosów, wynik i adres strony projektu (opisy są na stronach miast).
   Głosowanie w tych edycjach już się zakończyło, więc w aplikacji można oddać jedynie GŁOS PRÓBNY (nigdzie nie jest wysyłany).
   Plik wygenerowany skryptem; pola projektu: t tytuł, k koszt, g głosy, pp poparcie %%, w wybrany (true/false, brak = serwis nie podaje), s status, u adres, x dopisek.
   Ten plik ładuje się PRZED core.js, bo dopisuje sprawę do listy „Do załatwienia” (OS.tiles). */
window.BUDZET=%s;
(function(){
 if(typeof OS==='undefined'||!BUDZET.miejsca[OS.id])return;
 const m=BUDZET.miejsca[OS.id];
 OS.tiles.splice(1,0,{i:'check',h:'Budżet obywatelski '+m.miasto,d:'Zagłosuj na projekty',k:'bo',
  s:m.edycja+' · '+m.system,q:'Pokaż budżet obywatelski w mojej dzielnicy'});
})();
''' % (DANE['pobrano'], json.dumps(DANE, ensure_ascii=False, indent=None, separators=(',', ':')))
open(sys.argv[1], 'w', encoding='utf-8').write(js)
for o, v in DANE['pule'].items(): print(o, ' | '.join('%s %s max %d: %d proj.' % (x['k'], x['typ'], x['max'], len(x['lista'])) for x in v))
print('zapisano', sys.argv[1], len(js), 'B')
