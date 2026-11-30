"""Pobiera stronę i wypisuje jej tekst (bez skryptów) oraz linki pasujące do wzorca. Użycie: html.py URL [wzorzec_linku] [plik_zapisu]"""
import re, sys, html as H, urllib.request
UA = {'User-Agent': 'Mozilla/5.0 (prototyp mobywatel-demo)', 'Accept-Language': 'pl'}
url = sys.argv[1]
with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
    s = r.read().decode('utf-8', 'replace')
if len(sys.argv) > 3: open(sys.argv[3], 'w', encoding='utf-8').write(s)
wz = sys.argv[2] if len(sys.argv) > 2 else None
if wz:
    seen = []
    for m in re.finditer(r'<a[^>]+href="([^"]*%s[^"]*)"[^>]*>(.*?)</a>' % wz, s, re.S):
        t = re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' ', m.group(2)))).strip()
        if (m.group(1), t) not in seen: seen.append((m.group(1), t))
    print('LINKI (%d):' % len(seen))
    for u, t in seen[:60]: print('  ', u, '|', t[:110])
txt = re.sub(r'(?s)<(script|style|svg)[^>]*>.*?</\1>', ' ', s)
txt = re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' | ', txt)))
txt = re.sub(r'(\s*\|\s*)+', ' | ', txt)
print('TEKST (%d znaków):' % len(txt)); print(txt[:int(sys.argv[4]) if len(sys.argv) > 4 else 3000])
