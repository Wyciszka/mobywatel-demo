"""Lublin, Budżet Obywatelski 2027 (XIII edycja, decyduje.lublin.eu): wyniki z wyrenderowanej strony.
Wpis: Tytuł | KOD | Dzielnica | Liczba głosów: N | Wybrany/Niewybrany do realizacji."""
import re, sys, json, html as H
from collections import Counter
s = open(sys.argv[1], encoding='utf-8').read()
t = re.sub(r'(?s)<(script|style|svg)[^>]*>.*?</\1>', ' ', s)
t = re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' | ', t)))
t = re.sub(r'(\s*\|\s*)+', ' | ', t)
wpisy = [dict(tytul=m.group(1).strip(), kod=m.group(2), dzielnica=m.group(3).strip(), glosy=int(m.group(4)), wybrany=m.group(5) == 'Wybrany')
         for m in re.finditer(r'\| ([^|]{4,220}) \| ([A-Z]{1,4}-\d{1,3}) \| ([^|]{2,60}?) \| Liczba głosów: (\d+) \| (Wybrany|Niewybrany) do realizacji', t)]
print('wpisów:', len(wpisy), '| prefiksy kodów:', Counter(w['kod'].split('-')[0] for w in wpisy))
print('dzielnice przy kodach innych niż DI:', Counter(w['dzielnica'] for w in wpisy if not w['kod'].startswith('DI')).most_common(8))
DZ = sys.argv[3] if len(sys.argv) > 3 else 'Rury'   # dzielnica zamieszkania osoby testowej
dz = sorted([w for w in wpisy if w['dzielnica'] == DZ and w['kod'][:2] in ('DI', 'DK')], key=lambda w: -w['glosy'])
ogm = sorted([w for w in wpisy if w['kod'][:2] in ('OI', 'ON')], key=lambda w: -w['glosy'])
print(DZ + ':', len(dz)); [print('  %-5s %5d %-10s %s' % (w['kod'], w['glosy'], 'WYBRANY' if w['wybrany'] else '-', w['tytul'][:90])) for w in dz]
print('Ogólnomiejskie:', len(ogm))
json.dump(dict(nazwa=DZ, dzielnica=dz, inne=ogm), open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
