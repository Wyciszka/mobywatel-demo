"""Dopisuje „Szacunkowy koszt” ze stron projektów gdańskich (BO i Zielony BO 2027)."""
import re, sys, json, time, html as H, urllib.request
UA = {'User-Agent': 'Mozilla/5.0 (prototyp mobywatel-demo)', 'Accept-Language': 'pl'}
out = {}
for plik, pula in ((sys.argv[1], 'BO'), (sys.argv[2], 'Zielony BO')):
    d = json.load(open(plik, encoding='utf-8'))
    for klucz in ('dzielnica', 'ogolnomiejskie'):
        for p in d[klucz]:
            try:
                with urllib.request.urlopen(urllib.request.Request(p['url'], headers=UA), timeout=40) as r: s = r.read().decode('utf-8', 'replace')
                t = re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' | ', s)))
                k = re.search(r'Szacunkowy koszt: \|\s*([\d\s,]+)\s*zł', t)
                p['koszt'] = (k.group(1).strip() + ' zł') if k else None
            except Exception as e: p['koszt'] = None; print('błąd', p['url'], e)
            p['pula'] = pula
            out.setdefault(klucz, []).append(p); time.sleep(0.3)
            print(pula, '|', p.get('dzielnica', 'ogólnomiejski'), '|', p['koszt'], '|', p['tytul'][:70])
json.dump(out, open(sys.argv[3], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
