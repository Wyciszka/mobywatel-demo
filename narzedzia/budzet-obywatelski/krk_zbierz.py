"""Kraków, Budżet Obywatelski 2026 (budzet.krakow.pl): Dzielnica XIII Podgórze + projekty ogólnomiejskie.
Z kart na liście: numer, kwota, status realizacji (tak jak podaje serwis), tytuł, adres strony projektu."""
import re, sys, json, html as H, urllib.request
UA = {'User-Agent': 'Mozilla/5.0 (prototyp mobywatel-demo)', 'Accept-Language': 'pl'}
BASE = 'https://www.budzet.krakow.pl'

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read().decode('utf-8', 'replace')

def karty(url):
    s = get(url)
    txt = lambda x: re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' ', x))).strip()
    out = []
    for blok in re.split(r'<div id="project\d+"', s)[1:]:
        g = lambda kl: (re.search(r'class="%s"[^>]*>(.*?)</div>' % kl, blok, re.S) or [None, ''])[1]
        nr = re.search(r'class="ribbon">\s*<span[^>]*>(\d+)</span>', blok)
        link = re.search(r'href="(/projekty2026/\d+-[^"]+)"', blok)
        if not link: continue
        tyt = txt(g('projTit'))
        if tyt.isupper(): tyt = tyt.capitalize()   # część tytułów jest pisana wersalikami
        out.append(dict(nr=nr.group(1) if nr else '', koszt=txt(g('projPrice')).replace(',00 PLN', ' zł'), status=txt(g('projaccepted')),
                        tytul=tyt, url=BASE + link.group(1)))
    return out

wynik = {'dzielnica': karty(BASE + '/projekty2026/dzielnica/13'), 'miasto': karty(BASE + '/projekty2026/miasto')}
json.dump(wynik, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for k, v in wynik.items():
    print('==', k, len(v), 'statusy:', {s: sum(1 for p in v if p['status'] == s) for s in set(p['status'] for p in v)})
    for p in v[:40]: print('  %-4s %-14s %-28s %s' % (p['nr'], p['koszt'], p['status'], p['tytul'][:80]))
