# -*- coding: utf-8 -*-
"""Ostrzeżenia w okolicy osoby z pokazu: dane na żywo z publicznych API (IMGW-PIB, GIOŚ) + symulowane przerwy w dostawach.

Źródła (publiczne, bez klucza):
  IMGW-PIB  https://danepubliczne.imgw.pl/api/data/warningsmeteo   ostrzeżenia meteorologiczne (kody TERYT powiatów)
  IMGW-PIB  https://danepubliczne.imgw.pl/api/data/warningshydro   ostrzeżenia hydrologiczne, w tym susza (województwa, zlewnie)
  IMGW-PIB  https://danepubliczne.imgw.pl/api/data/hydro           stany wód na wodowskazach (współrzędne, progi ostrzegawczy/alarmowy)
  GIOŚ      https://api.gios.gov.pl/pjp-api/v1/rest/station/findAll  stacje pomiaru jakości powietrza
  GIOŚ      https://api.gios.gov.pl/pjp-api/v1/rest/aqindex/getIndex/{id}  indeks jakości powietrza
  Wody Polskie https://wody.isok.gov.pl/wss/INSPIRE/INSPIRE_NZ_HY_MZPMRP_WMS  obszary zagrożenia powodziowego (GetFeatureInfo dla adresu)
SYMULOWANE (symulacja=True, wyraźnie oznaczone): alarm przeciwlotniczy, sabotaż, drony, lokalizacje schronów, wezbranie rzeki,
przerwy w dostawie prądu i wody. Nie pochodzą z żadnego systemu rządowego. Ostrzeżeń o suszy nie pokazujemy.
"""
import json, math, random, time, threading, urllib.request
from datetime import datetime, timedelta

UA = {'User-Agent': 'mobywatel-demo/1.0 (prototyp)', 'Accept': '*/*'}   # GIOŚ zwraca application/ld+json i odrzuca Accept: application/json (406)
_cache, _lock = {}, threading.Lock()

# Miejsce zamieszkania osób z pokazu (miasta z osoby.js). TERYT: kod powiatu (miasta na prawach powiatu).
MIEJSCA = {
    'marta':  dict(miasto='Warszawa', powiat='m. st. Warszawa', teryt='1465', woj='mazowieckie', lat=52.2297, lon=21.0122),
    'jan':    dict(miasto='Kraków',   powiat='m. Kraków',       teryt='1261', woj='małopolskie', lat=50.0614, lon=19.9366),
    'ewa':    dict(miasto='Lublin',   powiat='m. Lublin',       teryt='0663', woj='lubelskie',   lat=51.2348, lon=22.5225),   # ul. Filaretów, Rury (LSM)
    'kacper': dict(miasto='Gdańsk',   powiat='m. Gdańsk',       teryt='2261', woj='pomorskie',   lat=54.4065, lon=18.6050),   # ul. Obrońców Wybrzeża, Przymorze Wielkie
}
URL = dict(
    meteo='https://danepubliczne.imgw.pl/api/data/warningsmeteo',
    hydroW='https://danepubliczne.imgw.pl/api/data/warningshydro',
    hydro='https://danepubliczne.imgw.pl/api/data/hydro',
    gstacje='https://api.gios.gov.pl/pjp-api/v1/rest/station/findAll?size=500',
    gindeks='https://api.gios.gov.pl/pjp-api/v1/rest/aqindex/getIndex/%d',
)
PROMIEN_HYDRO, PROMIEN_POWIETRZE = 25.0, 12.0   # km od miejsca zamieszkania
KAT_POW = ['Bardzo dobry', 'Dobry', 'Umiarkowany', 'Dostateczny', 'Zły', 'Bardzo zły']


def pobierz(url, ttl):
    """JSON z adresu, z pamięcią podręczną na ttl sekund. Po błędzie zwraca starą kopię, jeśli jest."""
    now = time.time()
    with _lock:
        c = _cache.get(url)
        if c and now - c[0] < ttl: return c[1]
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
            d = json.loads(r.read().decode('utf-8'))
        with _lock: _cache[url] = (now, d)
        return d
    except Exception:
        if c: return c[1]
        raise


def km(a, b, c, d):
    p = math.pi / 180
    x = math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(x))


def liczba(x):
    try: return float(x)
    except (TypeError, ValueError): return None


def aktualne(do):
    if not do: return True
    try: return datetime.strptime(do[:19], '%Y-%m-%d %H:%M:%S') >= datetime.now()
    except ValueError: return True


def meteo(m):
    out = []
    for w in pobierz(URL['meteo'], 300):
        if m['teryt'] not in (w.get('teryt') or []) or not aktualne(w.get('obowiazuje_do')): continue
        out.append(dict(id='m' + str(w.get('id')), kat='pogoda', tytul=w.get('nazwa_zdarzenia'), stopien=int(liczba(w.get('stopien')) or 0) or None,
                        od=w.get('obowiazuje_od'), do=w.get('obowiazuje_do'), prawd=w.get('prawdopodobienstwo'),
                        tresc=w.get('tresc'), komentarz=None if (w.get('komentarz') or '').strip() in ('', 'Brak.') else w.get('komentarz'),
                        obszar='powiat ' + m['powiat'], zrodlo='IMGW-PIB, ' + (w.get('biuro') or ''), opublikowano=w.get('opublikowano'), url=URL['meteo']))
    return out


def hydro_ostrzezenia(m):
    out = []
    for w in pobierz(URL['hydroW'], 300):
        obszary = [o for o in (w.get('obszary') or []) if (o.get('wojewodztwo') or '').lower() == m['woj']]
        if not obszary or not aktualne(w.get('data_do')): continue
        zd = w.get('zdarzenie') or 'Ostrzeżenie hydrologiczne'
        if 'susz' in zd.lower(): continue   # ostrzeżeń o suszy nie pokazujemy (decyzja użytkownika)
        st = int(liczba(w.get('stopień', w.get('stopien'))) or 0)
        out.append(dict(id='h' + str(w.get('numer')) + (w.get('data_od') or ''), kat='powodz', tytul=zd,
                        stopien=st if st > 0 else None, od=w.get('data_od'), do=None if (w.get('data_do') or '').startswith('9999') else w.get('data_do'),
                        prawd=w.get('prawdopodobienstwo'), tresc=w.get('przebieg'), komentarz=w.get('komentarz'),
                        obszar='; '.join(o.get('opis') or '' for o in obszary), zrodlo='IMGW-PIB, ' + (w.get('biuro') or ''),
                        opublikowano=w.get('opublikowano'), url=URL['hydroW'], nr=w.get('numer')))
    return out


def wodowskazy(m):
    stacje = []
    for s in pobierz(URL['hydro'], 600):
        la, lo = liczba(s.get('lat')), liczba(s.get('lon'))
        if la is None or lo is None: continue
        d = km(m['lat'], m['lon'], la, lo)
        if d > PROMIEN_HYDRO: continue
        stan, ostrz, alarm = liczba(s.get('stan_wody')), liczba(s.get('stan_ostrzegawczy')), liczba(s.get('stan_alarmowy'))
        poziom = 'brak danych' if stan is None else 'alarmowy' if alarm and stan >= alarm else 'ostrzegawczy' if ostrz and stan >= ostrz else 'normalny'
        stacje.append(dict(nazwa=s.get('stacja'), rzeka=s.get('rzeka'), lat=la, lon=lo, km=round(d, 1), stan=stan, ostrz=ostrz, alarm=alarm,
                           pomiar=s.get('stan_wody_data_pomiaru'), poziom=poziom))
    stacje.sort(key=lambda x: x['km'])
    alerty = [dict(id='w' + s['nazwa'], kat='powodz', tytul='Przekroczony stan %s: %s (%s)' % (s['poziom'], s['rzeka'] or '', s['nazwa']),
                   stopien=3 if s['poziom'] == 'alarmowy' else 2, od=s['pomiar'], do=None,
                   tresc='Stan wody %d cm przy stanie ostrzegawczym %s cm i alarmowym %s cm. Wodowskaz %s km od Twojego adresu.' % (s['stan'], int(s['ostrz']) if s['ostrz'] else '–', int(s['alarm']) if s['alarm'] else '–', str(s['km']).replace('.', ',')),
                   obszar='rzeka ' + (s['rzeka'] or ''), zrodlo='IMGW-PIB, pomiary hydrologiczne', opublikowano=s['pomiar'], url=URL['hydro'])
              for s in stacje if s['poziom'] in ('ostrzegawczy', 'alarmowy')]
    return stacje[:12], alerty


def powietrze(m):
    j = pobierz(URL['gstacje'], 86400)
    lista = next((v for k, v in j.items() if isinstance(v, list)), [])
    blisko = []
    for s in lista:
        la, lo = liczba(s.get('WGS84 φ N')), liczba(s.get('WGS84 λ E'))
        if la is None or lo is None: continue
        d = km(m['lat'], m['lon'], la, lo)
        if d <= PROMIEN_POWIETRZE: blisko.append((d, s, la, lo))
    blisko.sort(key=lambda x: x[0])
    stacje = []
    for d, s, la, lo in blisko[:5]:
        try: a = pobierz(URL['gindeks'] % s['Identyfikator stacji'], 900).get('AqIndex') or {}
        except Exception: a = {}
        w = liczba(a.get('Wartość indeksu'))
        skladniki = {}
        for p in ('PM10', 'PM2.5', 'NO2', 'O3', 'SO2'):
            kat = a.get('Nazwa kategorii indeksu dla wskażnika ' + p) or a.get('Nazwa kategorii indeksu dla wskaźnika ' + p)   # GIOŚ ma literówkę „wskażnika”
            if kat: skladniki[p] = kat
        stacje.append(dict(nazwa=s.get('Nazwa stacji'), ulica=s.get('Ulica'), lat=la, lon=lo, km=round(d, 1),
                           indeks=int(w) if w is not None and w >= 0 else None, kategoria=a.get('Nazwa kategorii indeksu'),
                           krytyczne=a.get('Kod zanieczyszczenia krytycznego'), skladniki=skladniki, czas=a.get('Data wykonania obliczeń indeksu')))
    alerty = []
    zle = [s for s in stacje if s['indeks'] is not None and s['indeks'] >= 3]
    if zle:
        n = max(zle, key=lambda s: s['indeks'])
        alerty.append(dict(id='p' + str(n['nazwa']), kat='powietrze', tytul='Jakość powietrza: %s' % (n['kategoria'] or '').lower(),
                           stopien={3: 1, 4: 2, 5: 3}[n['indeks']], od=n['czas'], do=None,
                           tresc='Stacja %s (%s km od Ciebie): indeks %s. %s' % (n['nazwa'], str(n['km']).replace('.', ','), (n['kategoria'] or '').lower(),
                                 'Ogranicz aktywność na zewnątrz, zwłaszcza dzieci, seniorzy i osoby z chorobami serca lub płuc.' if n['indeks'] >= 4 else 'Osoby wrażliwe powinny ograniczyć długie przebywanie na zewnątrz.'),
                           obszar=m['miasto'], zrodlo='GIOŚ, indeks jakości powietrza', opublikowano=n['czas'], url=URL['gindeks'] % 0))
    return stacje, alerty


ISOK_WMS = 'https://wody.isok.gov.pl/wss/INSPIRE/INSPIRE_NZ_HY_MZPMRP_WMS'


def adres_powodz(m):
    """Czy adres leży w obszarze zagrożenia powodziowego (Wody Polskie, mapy zagrożenia powodziowego, zapytanie GetFeatureInfo w punkcie)."""
    x = m['lon'] * 20037508.34 / 180
    y = math.log(math.tan((90 + m['lat']) * math.pi / 360)) * 6378137
    url = (ISOK_WMS + '?SERVICE=WMS&REQUEST=GetFeatureInfo&VERSION=1.1.1&LAYERS=NZ.Fluvial&QUERY_LAYERS=NZ.Fluvial&STYLES='
           '&SRS=EPSG:3857&WIDTH=101&HEIGHT=101&X=50&Y=50&FEATURE_COUNT=10&INFO_FORMAT=text/plain&BBOX=%f,%f,%f,%f' % (x - 300, y - 300, x + 300, y + 300))
    with _lock:
        c = _cache.get(url)
    if c and time.time() - c[0] < 86400: return c[1]
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25) as r:
        txt = r.read().decode('utf-8', 'replace')
    scen = sorted({l.split('=', 1)[1].strip() for l in txt.splitlines() if l.strip().startswith('loo_qualitativelikelihood')})
    wynik = dict(w_strefie=bool(scen), scenariusze=scen, zrodlo='Wody Polskie, mapy zagrożenia powodziowego (ISOK)')
    with _lock: _cache[url] = (time.time(), wynik)
    return wynik


SYM_ZRODLO = 'SYMULACJA: zdarzenie wymyślone na potrzeby pokazu, nie pochodzi z żadnego systemu ani strony rządowej'


# Pula symulowanych scenariuszy. Przy każdym resecie symulacji (nowe ziarno losowania) wybierany jest inny zestaw,
# w innym miejscu w okolicy i o innej porze. (kat, stopień, tytuł, treść, obszar, promień w m albo None = całe miasto, czas trwania w godz.)
SCENARIUSZE = [
    ('alarm', 3, 'Alarm przeciwlotniczy',
     'Ogłoszono alarm o zagrożeniu atakiem z powietrza dla miasta {miasto}. Natychmiast udaj się do najbliższego schronu lub miejsca doraźnego schronienia (lista i mapa poniżej). '
     'Jeśli nie zdążysz: zejdź do piwnicy albo pomieszczenia bez okien, z dala od szyb. Zabierz dokumenty, telefon, wodę i leki. Czekaj na odwołanie alarmu.', 'całe miasto {miasto}', None, 1),
    ('alarm', 3, 'Zagrożenie atakiem rakietowym',
     'Systemy obrony powietrznej wykryły obiekty zmierzające w kierunku województwa. Udaj się do schronu albo do pomieszczenia bez okien w środkowej części budynku. '
     'Nie wychodź na balkony i nie filmuj nieba. Słuchaj komunikatów w radiu i w aplikacji.', 'całe miasto {miasto}', None, 1),
    ('alarm', 2, 'Skażenie chemiczne po uszkodzeniu cysterny',
     'Na terenie zakładu przemysłowego uszkodzono cysternę z amoniakiem; nie wyklucza się celowego działania. Zamknij okna i drzwi, wyłącz wentylację i klimatyzację. '
     'Jeśli poczujesz drażniący zapach, oddychaj przez mokrą tkaninę i przejdź na wyższe piętro.', '{miasto}, strefa przemysłowa', 1200, 6),
    ('sabotaz', 2, 'Podejrzenie sabotażu na linii kolejowej',
     'Służby badają uszkodzenie urządzeń sterowania ruchem kolejowym, które mogło być celowym działaniem na zlecenie obcych służb. Teren jest zamknięty, pociągi kursują z opóźnieniami. '
     'Nie zbliżaj się do torowiska. Jeśli widzisz osoby fotografujące infrastrukturę krytyczną albo pozostawione przedmioty, zgłoś to pod numer 112.', '{miasto}, linia kolejowa', 600, 10),
    ('sabotaz', 1, 'Niezidentyfikowany dron nad zakładem wodociągowym',
     'Wojsko i policja sprawdzają doniesienia o dronie nad ujęciem wody. Woda w kranach jest bezpieczna. Nie próbuj samodzielnie zestrzeliwać ani przechwytywać dronów, zgłaszaj je pod 112.',
     '{miasto}, ujęcie wody', 500, 3),
    ('sabotaz', 2, 'Podpalenie stacji transformatorowej',
     'Policja i ABW prowadzą czynności po pożarze stacji transformatorowej; ślady wskazują na podpalenie. Możliwe chwilowe przerwy w dostawie prądu w okolicy. '
     'Osoby, które widziały kogoś przy stacji w nocy, proszone są o kontakt pod numerem 112.', '{miasto}, stacja transformatorowa', 400, 12),
    ('sabotaz', 2, 'Podejrzany pakunek: ewakuacja dworca',
     'Na dworcu pozostawiono pakunek bez właściciela. Pirotechnicy sprawdzają przedmiot, budynek i perony są ewakuowane. Omijaj ten rejon, autobusy kursują objazdami.',
     '{miasto}, dworzec', 350, 3),
    ('sabotaz', 1, 'Zakłócenia sygnału GPS',
     'W rejonie miasta odnotowano zakłócenia sygnału nawigacji satelitarnej, prawdopodobnie celowe. Nawigacja w telefonie i w samochodzie może pokazywać błędne położenie. '
     'Nie wpływa to na działanie telefonów ani numeru alarmowego 112.', 'całe miasto {miasto}', None, 8),
    ('sabotaz', 2, 'Cyberatak na system ciepłowniczy',
     'Miejskie przedsiębiorstwo ciepłownicze potwierdziło atak na systemy sterowania. Dostawy ciepła mogą być ograniczone przez kilka godzin. '
     'Uważaj na SMS-y i e-maile podszywające się pod dostawcę ciepła: nie klikaj w linki i nie podawaj danych.', '{miasto}, sieć ciepłownicza', 900, 8),
    ('prad', None, 'Planowana przerwa w dostawie prądu',
     'Prace na sieci niskiego napięcia. Przerwa obejmie kilka ulic w pobliżu Twojego adresu.', '{miasto}, okolice Twojego adresu', 450, 6),
    ('prad', 1, 'Awaria sieci energetycznej',
     'Awaria linii średniego napięcia. Brak prądu w części dzielnicy, ekipy pracują na miejscu. Nie otwieraj niepotrzebnie lodówki i zamrażarki; sygnalizacja świetlna może nie działać.',
     '{miasto}, część dzielnicy', 700, 4),
    ('woda', None, 'Awaria wodociągu: brak wody',
     'Usuwanie awarii magistrali. Beczkowóz z wodą pitną stoi przy najbliższej szkole podstawowej.', '{miasto}, okolice Twojego adresu', 350, 5),
    ('woda', 2, 'Woda niezdatna do picia',
     'Badania wykazały bakterie w wodzie w części sieci. Do odwołania nie pij wody z kranu bez przegotowania. Woda butelkowana jest wydawana w punktach wskazanych przez gminę.',
     '{miasto}, część sieci wodociągowej', 800, 48),
]


def symulacje(m, wodowskazy, ziarno=0):
    """Zdarzenia wymyślone na potrzeby pokazu (brak publicznych danych albo dane niejawne). Każde ma symulacja=True.
    Zestaw, miejsca i pory zależą od ziarna (zmienia się przy resecie symulacji); schrony są stałe."""
    rnd = random.Random('%s-%s' % (m['miasto'], ziarno))
    teraz = datetime.now().replace(second=0, microsecond=0)
    f = lambda d: d.strftime('%Y-%m-%d %H:%M:%S')
    sym = lambda **k: dict(dict(stopien=None, symulacja=True, zrodlo=SYM_ZRODLO, obszar=m['miasto']), **k)
    # losowanie z wyrównaniem kategorii: alarm (60%), 1–2 zdarzenia bezpieczeństwa, prąd (60%), woda (60%)
    K = lambda k: [s for s in SCENARIUSZE if s[0] == k]
    wybor = ([rnd.choice(K('alarm'))] if rnd.random() < 0.6 else []) + rnd.sample(K('sabotaz'), 1 if rnd.random() < 0.6 else 2)
    if rnd.random() < 0.6: wybor.append(rnd.choice(K('prad')))
    if rnd.random() < 0.6: wybor.append(rnd.choice(K('woda')))
    while len(wybor) < 3:   # co najmniej 3 zdarzenia, żeby pokaz nie był pusty
        wybor.append(rnd.choice([s for s in SCENARIUSZE if s not in wybor and s[0] != 'alarm']))
    out = []
    for i, (kat, st, tyt, tresc, obszar, promien, godz) in enumerate(wybor):
        start = teraz - timedelta(minutes=rnd.randint(3, 180))
        if kat == 'prad' and st is None:    # planowana przerwa: jutro
            start = (teraz + timedelta(days=1)).replace(hour=rnd.choice([7, 8, 9, 10]), minute=0)
        a = sym(id='s%d-%s' % (i, kat), kat=kat, stopien=st, tytul=tyt, tresc=tresc.format(miasto=m['miasto']),
                obszar=obszar.format(miasto=m['miasto']), od=f(start), do=f(start + timedelta(hours=godz)))
        if kat == 'alarm' and promien is None: a['schrony'] = True
        if promien:
            kat_r, odl = rnd.uniform(0, 2 * math.pi), rnd.uniform(0.004, 0.018)
            a.update(lat=round(m['lat'] + odl * math.sin(kat_r), 5), lon=round(m['lon'] + odl * 1.6 * math.cos(kat_r), 5), promien=promien)
        out.append(a)
    rz = next((s for s in wodowskazy if (s.get('rzeka') or '').strip('- ') and s.get('alarm')), None)
    if rz and rnd.random() < 0.5:   # symulowane wezbranie na prawdziwej najbliższej rzece; na mapie prawdziwe obszary zagrożenia z ISOK
        out.insert(1 if out and out[0]['kat'] == 'alarm' else 0, sym(id='s-powodz', kat='powodz', stopien=rnd.choice([2, 3]), tytul='Wezbranie na rzece %s' % rz['rzeka'],
            od=f(teraz - timedelta(hours=rnd.randint(1, 6))), do=f(teraz + timedelta(days=2)),
            tresc='W ciągu 24 godzin stan wody na wodowskazie %s może przekroczyć stan alarmowy (%d cm). Obszary, które mogą zostać zalane, są obrysowane na mapie '
                  '(prawdziwe mapy zagrożenia powodziowego Wód Polskich, widoczne po przybliżeniu). Przenieś cenne rzeczy wyżej i przygotuj plecak ewakuacyjny.' % (rz['nazwa'], rz['alarm']),
            obszar='rzeka %s, wodowskaz %s' % (rz['rzeka'], rz['nazwa']), lat=rz['lat'], lon=rz['lon'], strefy=True))
    return out


SCHRONY = [(0.0042, 0.0031, 'Schron S-1', 'schron, 300 miejsc'), (-0.0061, 0.0083, 'Parking podziemny P-2', 'miejsce doraźnego schronienia, 800 miejsc'),
           (0.0093, -0.0071, 'Przejście podziemne PP-3', 'miejsce doraźnego schronienia, 400 miejsc'), (-0.0034, -0.0102, 'Piwnice szkoły nr 4', 'miejsce doraźnego schronienia, 150 miejsc'),
           (0.0150, 0.0120, 'Schron S-5', 'schron, 500 miejsc')]


def schrony(m):
    """Lokalizacje schronów: SYMULACJA (fikcyjne punkty wokół adresu, nie prawdziwe obiekty)."""
    out = [dict(nazwa=n, opis=o, lat=m['lat'] + a, lon=m['lon'] + b, symulacja=True) for a, b, n, o in SCHRONY]
    for s in out: s['km'] = round(km(m['lat'], m['lon'], s['lat'], s['lon']), 1)
    return sorted(out, key=lambda s: s['km'])


def zbierz(osoba, ziarno=0):
    m = MIEJSCA.get(osoba) or MIEJSCA['marta']
    wynik = dict(miejsce=dict(m, osoba=osoba), alerty=[], wodowskazy=[], powietrze=[], bledy=[], czas=datetime.now().strftime('%Y-%m-%d %H:%M:%S'))
    def proba(nazwa, fn):
        try: return fn()
        except Exception as e:
            wynik['bledy'].append('%s: %s' % (nazwa, str(e)[:160])); return None
    r = proba('IMGW ostrzeżenia meteo', lambda: meteo(m));             wynik['alerty'] += r or []
    r = proba('IMGW ostrzeżenia hydro', lambda: hydro_ostrzezenia(m));  wynik['alerty'] += r or []
    r = proba('IMGW wodowskazy', lambda: wodowskazy(m))
    if r: wynik['wodowskazy'], a = r; wynik['alerty'] += a
    r = proba('GIOŚ jakość powietrza', lambda: powietrze(m))
    if r: wynik['powietrze'], a = r; wynik['alerty'] += a
    wynik['adres_powodz'] = proba('Wody Polskie: strefy zagrożenia powodziowego', lambda: adres_powodz(m))
    wynik['alerty'] += symulacje(m, wynik['wodowskazy'], ziarno)
    wynik['schrony'] = schrony(m)
    return wynik
