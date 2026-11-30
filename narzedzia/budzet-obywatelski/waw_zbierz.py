"""Warszawa, budżet obywatelski na rok 2027 (bo.um.warszawa.pl, platforma Decidim): projekty dzielnicowe Mokotowa + ogólnomiejskie.
Zapisuje JSON: tytuł, poziom, koszt, kategoria, wynik głosowania, adres strony projektu."""
import re, sys, json, time, html as H, urllib.request
UA = {'User-Agent': 'Mozilla/5.0 (prototyp mobywatel-demo)', 'Accept-Language': 'pl'}
BASE = 'https://bo.um.warszawa.pl'

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read().decode('utf-8', 'replace')

def tekst(s):
    t = re.sub(r'(?s)<(script|style|svg)[^>]*>.*?</\1>', ' ', s)
    t = re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' | ', t)))
    t = re.sub(r'(\s*\|\s*)+', ' | ', t)
    k = t.find('Zapisz ustawienia')
    return t[k:] if k > 0 else t

GLOSY = {}  # id projektu -> (liczba głosów, poparcie w %), z tabeli wyników („Poparcie / Głosy”)
WIERSZ = re.compile(r'(?s)<tr>\s*<td class="text-left title-column">\s*<a class="card__link" href="/processes/na-rok-2027/f/14/projects/(\d+)".*?'
                    r'budget-value">.*?</td>\s*<td class="text-center text-bold">\s*([\d.,]+)%\s*<br>\s*(\d+)\s*</td>')

def lista(filtr, strony=30):
    ids = []
    for p in range(1, strony + 1):
        s = get(BASE + '/results?filter%5Bedition_year%5D%5B%5D=2027' + filtr + '&per_page=50&page=%d' % p)
        for pid, proc, gl in WIERSZ.findall(s):
            GLOSY[pid] = (int(gl), float(proc.replace(',', '.')))
        nowe = [x for x in dict.fromkeys(re.findall(r'/processes/na-rok-2027/f/14/projects/(\d+)"', s)) if x not in ids]
        if not nowe: break
        ids += nowe
    return ids

def projekt(pid):
    url = BASE + '/processes/na-rok-2027/f/14/projects/' + pid
    s = get(url); t = tekst(s)
    tytul = H.unescape(re.search(r'<title>(.*?) - Budżet', s, re.S).group(1)).strip()
    pole = lambda nazwa: (re.search(re.escape(nazwa) + r' \| ([^|]+) \|', t) or [None, None])[1]
    wynik = 'wybrany' if 'Wybrany w głosowaniu' in t[:4000] and 'Niewybrany w głosowaniu' not in t[:4000] else 'niewybrany' if 'Niewybrany w głosowaniu' in t[:4000] else None
    koszt = pole('Koszt projektu:')
    return dict(id=pid, tytul=tytul, poziom=(pole('Poziom projektu:') or '').strip(), koszt=(koszt or '').strip(),
                kategoria=(pole('Kategoria:') or '').strip(), wynik=wynik, url=url)

out = {}
# poziomy głosowania „3 × 5”: lokalny (obszar Stary Mokotów, id 35), dzielnicowy (Mokotów, id 5), miejski
for klucz, filtr in [('lokalny', '&filter%5Bscope_type%5D%5B%5D=5&filter%5Bscope_id%5D%5B%5D=35'),
                     ('dzielnica', '&filter%5Bscope_type%5D%5B%5D=1&filter%5Bscope_id%5D%5B%5D=5'),
                     ('miasto', '&filter%5Bscope_type%5D%5B%5D=2')]:
    ids = lista(filtr)
    print(klucz, 'projektów na liście:', len(ids), file=sys.stderr)
    out[klucz] = []
    for pid in ids:  # komplet: wszystkie projekty dopuszczone do głosowania
        try:
            x = projekt(pid)
            if pid in GLOSY: x['glosy'], x['poparcie'] = GLOSY[pid]
            out[klucz].append(x); time.sleep(0.3)
        except Exception as e: print('  błąd', pid, e, file=sys.stderr)
    print(klucz, 'z liczbą głosów:', sum(1 for x in out[klucz] if 'glosy' in x), file=sys.stderr)
json.dump(out, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for k, v in out.items():
    print('==', k, len(v), 'wybranych:', sum(1 for p in v if p['wynik'] == 'wybrany'))
    for p in v[:40]: print('  %-10s %-12s %-14s %s' % (p['wynik'], p['poziom'], p['koszt'], p['tytul'][:80]))
