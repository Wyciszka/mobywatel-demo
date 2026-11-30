"""Warszawa, budżet obywatelski na rok 2027: projekty dzielnicowe i lokalne WSZYSTKICH dzielnic z tabeli wyników (bo.um.warszawa.pl).
W Warszawie głosuje się na projekty dzielnicowe i lokalne w wybranej dzielnicy (nie musi to być dzielnica zamieszkania),
dlatego aplikacja potrzebuje list dla każdej dzielnicy i każdego obszaru lokalnego.
Z każdego wiersza tabeli: tytuł, dzielnica, obszar lokalny, numer, koszt, poparcie %, liczba głosów, status.
Użycie: python waw_dzielnice.py waw-dz.json"""
import re, sys, json, time, html as H, urllib.request
UA = {'User-Agent': 'Mozilla/5.0 (prototyp mobywatel-demo)', 'Accept-Language': 'pl'}
BASE = 'https://bo.um.warszawa.pl'
WIERSZ = re.compile(r'(?s)<tr>\s*<td class="text-left title-column">\s*<a class="card__link" href="/processes/na-rok-2027/f/14/projects/(\d+)">\s*(.*?)\s*</a>'
                    r'\s*<div class="scope-and-number">(.*?)</div>.*?budget-value">([^<]*)</td>\s*<td class="text-center text-bold">\s*([\d.,]+)%\s*<br>\s*(\d+)\s*</td>'
                    r'\s*<td class="text-center status-column">([^<]*)</td>')

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read().decode('utf-8', 'replace')

def wiersze(scope_type):
    out, strona = [], 1
    while True:
        s = get(BASE + '/results?filter%5Bedition_year%5D%5B%5D=2027&filter%5Bscope_type%5D%5B%5D=' + scope_type + '&per_page=50&page=%d' % strona)
        nowe = WIERSZ.findall(s)
        if not nowe or (out and nowe[0][0] == out[-len(nowe)][0] if len(out) >= len(nowe) else False): break
        ids = {o[0] for o in out}
        nowe = [n for n in nowe if n[0] not in ids]
        if not nowe: break
        out += nowe; strona += 1; time.sleep(0.3)
    print(scope_type, 'wierszy:', len(out), file=sys.stderr)
    return out

def projekt(w):
    pid, tyt, zakres, koszt, proc, gl, status = w
    sp = [H.unescape(x).strip() for x in re.findall(r'<span[^>]*>([^<]*)</span>', zakres)]
    return dict(id=pid, tytul=re.sub(r'\s+', ' ', H.unescape(tyt)).strip(), poziom=sp[0] if sp else '', dzielnica=sp[1] if len(sp) > 1 else '',
                obszar=sp[2] if len(sp) > 3 else '', nr=sp[-1] if sp else '', koszt=H.unescape(koszt).strip(),
                poparcie=float(proc.replace(',', '.')), glosy=int(gl), wynik='wybrany' if status.strip().startswith('Wybrany') else 'niewybrany',
                url=BASE + '/processes/na-rok-2027/f/14/projects/' + pid)

dz = {}
for w in wiersze('1'):            # poziom dzielnicowy
    p = projekt(w); dz.setdefault(p['dzielnica'], dict(dz=[], obszary={}))['dz'].append(p)
for w in wiersze('5'):            # poziom lokalny (obszary w dzielnicach)
    p = projekt(w); dz.setdefault(p['dzielnica'], dict(dz=[], obszary={}))['obszary'].setdefault(p['obszar'], []).append(p)
json.dump(dz, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for n, v in sorted(dz.items()):
    print('%-22s dzielnicowe %3d | obszary: %s' % (n, len(v['dz']), ', '.join('%s (%d)' % (k, len(x)) for k, x in v['obszary'].items())))
