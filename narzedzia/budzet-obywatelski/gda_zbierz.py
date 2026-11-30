"""Gdańsk, Budżet Obywatelski 2027 (gdansk.pl): zwycięskie projekty wskazanej dzielnicy (domyślnie Przymorze Wielkie) + ogólnomiejskie.
Użycie: python gda_zbierz.py strona.html wynik.json [Dzielnica]
Wejście: zapisany HTML strony „Budżet Obywatelski” edycji 2027. Lista ma postać „Dzielnica - Tytuł” (opcjonalnie z linkiem)."""
import re, sys, json, html as H
s = open(sys.argv[1], encoding='utf-8').read()
body = re.sub(r'(?s)<(script|style|svg)[^>]*>.*?</\1>', ' ', s)
# pozycje listy: <li> albo <p>; zachowujemy link, jeśli jest
poz = []
for m in re.finditer(r'<(li|p)\b[^>]*>(.*?)</\1>', body, re.S):
    inner = m.group(2)
    a = re.search(r'href="([^"]+)"', inner)
    t = re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' ', inner))).strip()
    if ' - ' in t and len(t) < 260: poz.append((t, a.group(1) if a else None))
# nagłówki sekcji (np. ogólnomiejskie), żeby wiedzieć, gdzie zaczyna się która lista
naglowki = [(m.start(), re.sub(r'<[^>]+>', '', H.unescape(m.group(2))).strip()) for m in re.finditer(r'<(h\d|strong|b)\b[^>]*>(.*?)</\1>', body, re.S)]
print('NAGŁÓWKI:', [n for _, n in naglowki if len(n) < 90][:30])
DZ = sys.argv[3] if len(sys.argv) > 3 else 'Przymorze Wielkie'   # dzielnica zamieszkania osoby testowej
dz = [dict(dzielnica=t.split(' - ', 1)[0].strip(), tytul=t.split(' - ', 1)[1].strip(), url=u) for t, u in poz if t.split(' - ', 1)[0].strip() == DZ]
ogm = [dict(tytul=t.split(' - ', 1)[1].strip() if t.lower().startswith(('ogólnomiej', 'ogolnomiej')) else t, url=u, surowe=t) for t, u in poz if 'gólnomiej' in t.split(' - ', 1)[0]]
print('pozycji łącznie:', len(poz), '|', DZ + ':', len(dz), '| ogólnomiejskie (z prefiksem):', len(ogm))
for p in dz: print('  D:', p['tytul'], '|', p['url'])
for p in ogm: print('  O:', p['surowe'], '|', p['url'])
json.dump(dict(dzielnica=dz, ogolnomiejskie=ogm), open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
