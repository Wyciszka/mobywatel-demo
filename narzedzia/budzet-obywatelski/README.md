# Odświeżanie danych budżetu obywatelskiego

Skrypty pobierają **prawdziwe projekty** z oficjalnych serwisów miast i budują plik `mockup/budzet-dane.js`.
Zapisywane są tylko fakty: tytuł, koszt, liczba głosów, wynik i adres strony projektu. Opisy projektów zostają na stronach miast.
Ostatnie pobranie: 29.11.2026.

| Miasto | Źródło | Skrypt | Co pobiera |
|---|---|---|---|
| Warszawa | https://bo.um.warszawa.pl (edycja na rok 2027) | `waw_zbierz.py waw.json` | projekty lokalne (obszar Stary Mokotów), dzielnicowe Mokotowa i ogólnomiejskie: koszt, wynik, liczba głosów i poparcie (z tabeli wyników) |
| Kraków | https://www.budzet.krakow.pl (BO 2026) | `krk_zbierz.py krk.json` | Dzielnica XIII Podgórze i ogólnomiejskie: numer, koszt, status |
| Lublin | https://decyduje.lublin.eu (XIII edycja) | `lub_zbierz.py lub-dom.html lub.json` | Śródmieście i ogólnomiejskie: kod, liczba głosów, wynik |
| Gdańsk | https://www.gdansk.pl/budzet-obywatelski | `gda_zbierz.py` + `gda_koszty.py` | zwycięskie projekty Wrzeszcza (BO i Zielony BO) i ogólnomiejskie, koszt |

## Kolejność (Python 3, bez dodatkowych bibliotek)

```
python waw_zbierz.py waw.json
python waw_dzielnice.py waw-dz.json
python krk_zbierz.py krk.json
rem Lublin: wyniki są wczytywane skryptem strony, więc najpierw zapis wyrenderowanej strony przez Edge:
"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --virtual-time-budget=15000 --dump-dom https://decyduje.lublin.eu/pl/budzet-obywatelski-l/xii-edycja-copy-5/wyniki/ > lub-dom.html
python lub_zbierz.py lub-dom.html lub.json
python pobierz_html.py "https://www.gdansk.pl/budzet-obywatelski/Budzet-Obywatelski,a,319466" x gda-bo27.html 0
python pobierz_html.py "https://www.gdansk.pl/budzet-obywatelski/Zielony-Budzet-Obywatelski,a,319467" x gda-zbo27.html 0
python gda_zbierz.py gda-bo27.html gda.json
python gda_zbierz.py gda-zbo27.html gda-zbo.json
python gda_koszty.py gda.json gda-zbo.json gda-full.json
python generuj.py ..\..\mockup\budzet-dane.js
```

Przy nowej edycji trzeba zaktualizować adresy (rok edycji, numer procesu w Warszawie, ścieżkę edycji w Lublinie, adresy podstron w Gdańsku)
oraz opisy edycji w `generuj.py` (słownik `MIEJSCA`). Serwisy miast mogą zmienić układ stron, wtedy wzorce w skryptach trzeba poprawić.
