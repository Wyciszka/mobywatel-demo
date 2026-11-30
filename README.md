# mObywatel: prototyp z nowymi funkcjami

Prototyp aplikacji w stylu mObywatela, zbudowany na projekcie open source **mobywatel-ai** (licencja MIT, © 2026 Janusz Cieszyński)
i rozszerzony o nowe funkcje: ostrzeżenia w okolicy z mapą, doradcę urzędowego na polskim modelu Bielik
oraz głosowanie w budżecie obywatelskim.

Funkcje dodane lub zmienione względem oryginału są oznaczone w tym pliku jako **[NOWE]** albo **[ZMIENIONE]**.

> **Ważne.** To prototyp. Osoby, numery PESEL, dokumenty, pojazdy i płatności są fikcyjne. Aplikacja nie jest usługą
> administracji publicznej ani oficjalną aplikacją mObywatel i nie łączy się z rejestrami państwowymi.
> Tam, gdzie nie ma dostępu do danych rządowych, działa **symulacja**, wyraźnie oznaczona w aplikacji.

---

## Spis treści

1. [Jak wygląda aplikacja](#jak-wygląda-aplikacja)
2. [Funkcje z oryginalnego projektu](#funkcje-z-oryginalnego-projektu)
3. [Modyfikacje](#modyfikacje)
4. [Osoby testowe](#osoby-testowe)
5. [Struktura plików](#struktura-plików)
6. [Uruchomienie lokalne](#uruchomienie-lokalne)
7. [Wdrożenie na Cloudflare](#wdrożenie-na-cloudflare)
8. [Ustawienia](#ustawienia-zmienne-środowiskowe)
9. [Źródła danych](#źródła-danych)
10. [Bezpieczeństwo](#bezpieczeństwo)
11. [Licencja](#licencja)

---

## Jak wygląda aplikacja

Na komputerze aplikacja wyświetla się jako telefon na środku strony, a obok niego jest **panel pokazu**:
wybór osoby testowej, lista modyfikacji z instrukcją testowania i przycisk resetu symulacji.
Na telefonie (ekran do 520 px szerokości) aplikacja zajmuje cały ekran, a panel jest ukryty.

Adresy: `/aplikacja` (aplikacja), `/komputer` (ekran „komputera” do przekazywania danych znakiem mObywatela).

---

## Funkcje z oryginalnego projektu

Działają tak samo jak w mobywatel-ai:

- **Portfel dokumentów**: mDowód, mPrawo jazdy, Karta Dużej Rodziny, pojazdy, legitymacja (zależnie od osoby).
- **Asystent** zamiast menu: rozmowa tekstem albo głosem, sprawdzanie danych w fikcyjnych rejestrach,
  załatwianie spraw z potwierdzeniem na karcie.
  - **Tryb skryptowy** (bez kluczy API): kilkanaście gotowych scenariuszy uruchamianych słowami kluczowymi.
  - **Tryb AI** (z kluczem OpenAI, Anthropic albo API zgodnym z OpenAI): asystent z kilkudziesięcioma narzędziami.
- **Lista „Do załatwienia”** z przypomnieniami o terminach.
- **Znak mObywatela**: przekazanie danych na ekran „komputera” po zeskanowaniu kodu.
- **Głos** (rozpoznawanie i synteza mowy przez OpenAI lub ElevenLabs) i **15 języków interfejsu**.
- **Baza wiedzy** z kart usług gov.pl (`serwer/wiedza/`), przeszukiwana lokalnie.

---

## Modyfikacje

### 1. [NOWE] Panel pokazu obok telefonu

- **Krok 1:** wybór jednej z 4 osób testowych (aplikacja przeładowuje się z jej danymi).
- **Krok 2:** lista modyfikacji: na czym polegają, co dają i jak je przetestować (treść w `mockup/zmiany.js`).
- **„Zresetuj symulację”**: kasuje oddane głosy w budżecie obywatelskim i losuje nowy zestaw symulowanych zagrożeń.
- **[ZMIENIONE]** Osoby testowe usunięto z rozwijanego menu „Dokumenty”, bo wybiera się je w panelu.

Pliki: `mockup/panel.js`, `mockup/panel.css`, `mockup/zmiany.js`.

### 2. [NOWE] Ostrzeżenia w okolicy z mapą

Ikona trójkąta w nagłówku (z licznikiem) otwiera mapę i listę zagrożeń wokół adresu osoby.

| Co | Skąd |
|---|---|
| Ostrzeżenia meteorologiczne i hydrologiczne dla powiatu | IMGW-PIB (API danych publicznych) |
| Stany rzek na wodowskazach do 25 km | IMGW-PIB |
| Jakość powietrza na stacjach do 12 km | GIOŚ (API PJP) |
| Obszary zagrożenia powodziowego na mapie i sprawdzenie adresu | Wody Polskie, ISOK (WMS) |
| Alarmy przeciwlotnicze i rakietowe, skażenie, sabotaż, drony, cyberataki, przerwy w dostawie prądu i wody, schrony | **SYMULACJA** |

- W wersji prototypowej zdarzenia z ostatniego wiersza są **symulacją** ze względu na brak dostępu do takich danych rządowych.
  Każda taka karta ma pasek „SYMULACJA”, a symulację można wyłączyć przełącznikiem.
- Zestaw symulowanych zdarzeń jest losowany z puli 13 scenariuszy (z wyrównaniem kategorii) i zmienia się po resecie
  w panelu pokazu. Schrony zostają w tych samych miejscach.
- Filtrowanie po rodzaju zagrożenia; stuknięcie karty pokazuje miejsce na mapie, a przy alarmie najbliższy schron.

Pliki: `serwer/alerty.py` (endpoint `GET /api/alerty?osoba=…&seed=…`), `mockup/alerty.js`, `mockup/alerty.css`.
Mapa: Leaflet 1.9.4 i podkład OpenStreetMap.

### 3. [NOWE] Doradca urzędowy z modelem Bielik

Ikona dymku z napisem „AI” w nagłówku otwiera rozmowę z doradcą opartym na **Bieliku**,
polskim otwartym modelu językowym (SpeakLeash, 11B v3.1), uruchamianym przez **Ollamę**.

- Odpowiada na pytania o sprawy urzędowe zadane własnymi słowami: co, gdzie i do kiedy załatwić.
  Asystent w oryginale bez klucza API rozumiał tylko gotowe scenariusze.
- Opiera się na kartach usług gov.pl (wyszukiwanie BM25 w `serwer/wiedza/`) i na danych osoby
  (sam liczy dni do końca ważności dokumentów i terminów).
- Wskazuje najbliższe urzędy (USC, wydział komunikacji, paszporty, urząd skarbowy, ZUS) z adresem
  i linkiem do mapy (OpenStreetMap, Nominatim; wyniki zapisywane w `serwer/doradca_urzedy.json`).
- Linki do kart gov.pl i urzędów są wstawiane wprost w treść odpowiedzi.
- **Tylko sprawy urzędowe**: osobny klasyfikator odrzuca pytania spoza tego zakresu.
- Odpowiedź pojawia się na bieżąco (strumieniowo).

Pliki: `serwer/doradca.py` (endpointy `GET /api/doradca/status`, `POST /api/doradca`), `mockup/doradca.js`, `mockup/doradca.css`.

### 4. [NOWE] Głosowanie w budżecie obywatelskim

Niebieski baner na ekranie głównym (i sprawa na liście „Do załatwienia”) otwiera budżet obywatelski
miasta i dzielnicy, w której mieszka osoba.

- **Projekty z oficjalnych serwisów** Warszawy, Krakowa, Lublina i Gdańska (tytuły, koszty, wyniki, liczba głosów),
  zapisane jako stan z 29.11.2026.
- **Karta do głosowania według zasad danego miasta:**

  | Miasto | Zasady | W aplikacji |
  |---|---|---|
  | Warszawa | „3 × 5”: do 5 projektów lokalnych, 5 dzielnicowych i 5 miejskich | wybór dowolnej dzielnicy i obszaru lokalnego (wszystkie 18 dzielnic) |
  | Kraków | 3 projekty dzielnicowe i 3 ogólnomiejskie w kolejności 3, 2 i 1 punkt; co najmniej 1 w każdej puli | dzielnica z adresu, zablokowana |
  | Lublin | do 8 głosów: po 2 w czterech kategoriach (dzielnicowe inwestycyjne i kulturalne, ogólnomiejskie inwestycyjne i nieinwestycyjne) | dzielnica z adresu |
  | Gdańsk | 5 punktów na projekty dzielnicowe (dowolnie rozdzielane), 1 na ogólnomiejski, w Zielonym BO po 1 | dzielnica z adresu |

- Potwierdzenie Face ID zamiast wpisywania PESEL i adresu.
- **Wyniki po oddaniu głosu**: ranking, liczba głosów i poparcie (Warszawa, Lublin) z doliczonym głosem użytkownika.
  Kraków i Gdańsk nie publikują liczby punktów przy projektach, więc pokazywany jest status.
- W wersji prototypowej **samo głosowanie jest symulacją** ze względu na brak dostępu do miejskich i rządowych systemów:
  głos zapisuje się tylko w przeglądarce i nie trafia do urzędu. Reset w panelu pokazu kasuje głosy.
- Ograniczenia danych: w Gdańsku miasto publikuje już tylko projekty zwycięskie.

Pliki: `mockup/budzet.js`, `mockup/budzet.css`, `mockup/budzet-dane.js` (generowany),
skrypty pobierające w `narzedzia/budzet-obywatelski/` (instrukcja odświeżania w ich `README.md`).

### 5. [NOWE] Dopasowanie do wielkości okna

Gdy okno przeglądarki jest niższe niż telefon (844 px), telefon i panel są proporcjonalnie zmniejszane,
żeby mieściły się w całości. Plik: `mockup/skala.js`.

### 6. [ZMIENIONE] Dane osób testowych

Adresy Ewy (Lublin) i Kacpra (Gdańsk) przeniesiono do dzielnic z większą liczbą projektów budżetu obywatelskiego
(Rury i Przymorze Wielkie). Zmiana objęła `mockup/osoby.js`, `serwer/persony.py`, słowniki `serwer/i18n/`
i współrzędne w `serwer/alerty.py`.

---

## Osoby testowe

| Osoba | Miasto, dzielnica | Adres | System głosowania BO |
|---|---|---|---|
| Marta Kowalska, 35 lat, mama trójki dzieci | Warszawa, Mokotów (obszar Stary Mokotów) | ul. Kwiatowa 12 | 3 × 5 |
| Jan Wiśniewski, 43 lata, własna firma | Kraków, Dzielnica XIII Podgórze | ul. Wielicka 28 | ranking 3-2-1 |
| Ewa Nowak, 57 lat, nauczycielka | Lublin, Rury | ul. Filaretów 20 | 8 głosów w 4 kategoriach |
| Kacper Zieliński, 20 lat, student | Gdańsk, Przymorze Wielkie | ul. Obrońców Wybrzeża 4 | 8 punktów |

Wszystkie dane osób są fikcyjne.

---

## Struktura plików

```
mobywatel-demo/
├─ mockup/                 front aplikacji (HTML, CSS, JS, grafiki)
│  ├─ index.html           [ZMIENIONE] dołączone nowe moduły
│  ├─ panel.* zmiany.js    [NOWE] panel pokazu i lista modyfikacji
│  ├─ alerty.*             [NOWE] ostrzeżenia z mapą
│  ├─ doradca.*            [NOWE] doradca z Bielikiem
│  ├─ budzet.* budzet-dane.js  [NOWE] budżet obywatelski
│  ├─ skala.js             [NOWE] dopasowanie do okna
│  ├─ osoby.js             [ZMIENIONE] adresy osób testowych
│  └─ (pozostałe pliki z oryginału)
├─ serwer/                 serwer HTTP w Pythonie (biblioteka standardowa, bez pip install)
│  ├─ server.py            [ZMIENIONE] endpointy /api/alerty i /api/doradca
│  ├─ alerty.py            [NOWE]
│  ├─ doradca.py           [NOWE]
│  ├─ doradca_urzedy.json  [NOWE] pamięć podręczna adresów urzędów (tworzona automatycznie)
│  ├─ persony.py, i18n/    [ZMIENIONE] adresy osób testowych
│  └─ wiedza/, glosariusz/, agent.py, …  z oryginału
├─ narzedzia/budzet-obywatelski/  [NOWE] skrypty pobierające dane BO z serwisów miast
├─ cloudflare/worker.js    [NOWE] Worker dla Cloudflare Containers
├─ wrangler.jsonc, package.json   [NOWE] konfiguracja wdrożenia na Cloudflare
├─ Dockerfile, docker-compose.yml, .env.example   z oryginału (.env.example uzupełniony o Bielika)
├─ start.bat               [NOWE] uruchomienie na Windows
└─ LICENSE                 licencja MIT oryginału
```

---

## Uruchomienie lokalne

Wymagania: Python 3.9+ (bez dodatkowych bibliotek). Dla doradcy: [Ollama](https://ollama.com) i model Bielik
(ok. 6,7 GB; najlepiej karta graficzna z 8 GB VRAM).

```bash
ollama pull SpeakLeash/bielik-11b-v3.1-instruct:Q4_K_M   # tylko dla doradcy
cp .env.example .env                                      # opcjonalnie: klucze API dla trybu AI asystenta
python3 serwer/server.py                                  # Windows: start.bat
```

Aplikacja: http://127.0.0.1:8790/aplikacja

Bez kluczy API działa wszystko poza trybem AI oryginalnego asystenta i głosem: ostrzeżenia, budżet obywatelski
i doradca (gdy działa Ollama).

Docker: `docker compose up --build` (Ollama z komputera jest wtedy pod `http://host.docker.internal:11434`,
ustaw to w `.env` jako `OLLAMA_URL`).

---

## Wdrożenie na Cloudflare

Aplikacja to serwer w Pythonie z odpowiedziami strumieniowymi i bazą wiedzy (~65 MB), więc na Cloudflare działa
w **Cloudflare Containers**: Worker (`cloudflare/worker.js`) przyjmuje ruch i przekazuje go do kontenera
zbudowanego z `Dockerfile`.

### Wymagania

- konto Cloudflare z planem **Workers Paid** (Containers są dostępne tylko w nim),
- **Node.js 18+** i **Docker** (uruchomiony) na komputerze, z którego wdrażasz: wrangler buduje obraz lokalnie
  i wysyła go do rejestru Cloudflare.

### Kroki

```bash
npm install
npx wrangler login

# sekrety (każdy opcjonalny; podaj tylko te, których używasz)
npx wrangler secret put DOSTEP_HASLO          # hasło do strony (zalecane, patrz „Bezpieczeństwo”)
npx wrangler secret put OLLAMA_URL            # adres Ollamy z Bielikiem, np. https://bielik.twojadomena.pl
npx wrangler secret put OLLAMA_ACCESS_ID      # service token Cloudflare Access (jeśli Ollama jest za Access)
npx wrangler secret put OLLAMA_ACCESS_SECRET
npx wrangler secret put OPENAI_API_KEY        # tryb AI asystenta z oryginału i głos

npx wrangler deploy
```

Po wdrożeniu aplikacja jest pod `https://mobywatel-demo.<twoja-subdomena>.workers.dev/aplikacja`
(własną domenę dodasz w panelu Cloudflare: Workers → mobywatel-demo → Settings → Domains & Routes).
Pierwsze uruchomienie kontenera trwa kilkanaście sekund, po 20 minutach bez ruchu kontener jest usypiany.

### Bielik w chmurze

Bielik 11B do płynnej pracy potrzebuje karty graficznej, a kontener aplikacji jest mały (CPU), więc doradca łączy się
z zewnętrznym serwerem Ollama przez `OLLAMA_URL`:

1. Uruchom Ollamę z modelem Bielik na maszynie z GPU (własny komputer albo serwer z kartą graficzną).
2. Wystaw ją tunelem Cloudflare: `cloudflared tunnel --url http://127.0.0.1:11434`
   (na stałe: nazwany tunel z własną subdomeną).
3. Zabezpiecz subdomenę w Cloudflare Zero Trust (Access → aplikacja → reguła „Service Auth”)
   i podaj service token jako `OLLAMA_ACCESS_ID` i `OLLAMA_ACCESS_SECRET`.
   Bez tego każdy mógłby korzystać z Twojej Ollamy.

Bez `OLLAMA_URL` cała aplikacja działa, a doradca pokazuje komunikat o niedostępności modelu.

### Prostsza alternatywa: tunel z własnego komputera

Jeśli wystarczy, że aplikacja działa, gdy włączony jest Twój komputer, nie potrzeba Containers ani planu płatnego:
uruchom `start.bat`, a potem `cloudflared tunnel --url http://127.0.0.1:8790`. Dostaniesz publiczny adres
`https://….trycloudflare.com` (do pokazu; na stałe: nazwany tunel i Cloudflare Access).

---

## Ustawienia (zmienne środowiskowe)

| Zmienna | Domyślnie | Opis |
|---|---|---|
| `HOST`, `PORT` | `127.0.0.1`, `8790` | adres i port serwera (w Dockerze `0.0.0.0`) |
| `OLLAMA_URL` **[NOWE]** | `http://127.0.0.1:11434` | serwer Ollama z Bielikiem (doradca) |
| `BIELIK_MODEL` **[NOWE]** | `SpeakLeash/bielik-11b-v3.1-instruct:Q4_K_M` | model doradcy |
| `BIELIK_CTX` **[NOWE]** | `6144` | okno kontekstu modelu |
| `OLLAMA_ACCESS_ID`, `OLLAMA_ACCESS_SECRET` **[NOWE]** | | service token Cloudflare Access do Ollamy za tunelem |
| `DOSTEP_HASLO` **[NOWE]** | | tylko Cloudflare: hasło do strony (HTTP Basic, dowolny użytkownik) |
| `OPENAI_API_KEY` | | tryb AI asystenta, głos, tłumaczenie rozmowy |
| `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY`, `MODEL_API_KEY` | | inni dostawcy asystenta i głosu |
| `PROVIDER` | `openai` | dostawca asystenta: `openai`, `anthropic` albo `zgodny` |
| `OPENAI_MODEL`, `MODEL`, `OPENAI_BASE_URL` | | model i adres API asystenta |
| `STT_MODEL`, `TTS_MODEL`, `TTS_VOICE`, `EL_*` | | modele mowy |
| `AGENT_LOG` | `serwer/agent.log` | dziennik asystenta |

Szczegóły ustawień asystenta z oryginału (dostawcy, modele zgodne z OpenAI, ograniczenia) opisuje
README projektu mobywatel-ai.

---

## Źródła danych

| Funkcja | Źródło |
|---|---|
| Ostrzeżenia meteo i hydro, stany wód | IMGW-PIB: https://danepubliczne.imgw.pl/api/data/warningsmeteo, `/warningshydro`, `/hydro` |
| Jakość powietrza | GIOŚ: https://api.gios.gov.pl/pjp-api/v1/rest/station/findAll, `/aqindex/getIndex/{id}` |
| Obszary zagrożenia powodziowego | Wody Polskie (ISOK): https://wody.isok.gov.pl/wss/INSPIRE/INSPIRE_NZ_HY_MZPMRP_WMS |
| Mapa, adresy urzędów | OpenStreetMap, Nominatim: https://nominatim.openstreetmap.org |
| Doradca | Bielik 11B v3.1 (SpeakLeash): https://ollama.com/SpeakLeash/bielik-11b-v3.1-instruct; karty usług gov.pl |
| BO Warszawa | https://bo.um.warszawa.pl; zasady: https://warszawa19115.pl/-/bud%C5%BCet-obywatelski-na-2026-r. i uchwała Rady m.st. Warszawy nr XI/218/2019 |
| BO Kraków | https://www.budzet.krakow.pl; zasady: karta do głosowania BO 2026, https://www.bip.krakow.pl/zarzadzenia/2026/1115/X19UUF9fOTIyNjQ=/zalacznik_nr_2_karta_do_glosowania-2.pdf |
| BO Lublin | https://decyduje.lublin.eu; zasady: https://www.rmf24.pl/regiony/lublin/news-budzet-obywatelski-lublina-na-nowych-zasadach-ruszylo-glosow,nIdn,1018882 |
| BO Gdańsk | https://www.gdansk.pl/budzet-obywatelski; zasady: https://www.gdansk.pl/wiadomosci/Budzet-Obywatelski-2027-Ktore-projekty-zwyciezyly-w-glosowaniu,a,319317 |

---

## Bezpieczeństwo

- Serwer nie ma logowania ani limitów. Po wystawieniu do internetu każdy może korzystać z podpiętych kluczy API
  i z serwera Bielika. Na Cloudflare ustaw `DOSTEP_HASLO` albo zabezpiecz adres przez Cloudflare Access.
- Klucze trzymaj w `.env` (lokalnie) albo w sekretach Workera (`wrangler secret put`), nigdy w repozytorium
  (`.env` i `.dev.vars` są w `.gitignore`).
- Serwer zapisuje dziennik rozmów z asystentem (`serwer/agent.log`). Głosy w budżecie obywatelskim zostają w przeglądarce.

---

## Licencja

Kod oryginalnego projektu mobywatel-ai i kod modyfikacji jest udostępniony na licencji MIT (plik `LICENSE`,
© 2026 Janusz Cieszyński). Przy rozpowszechnianiu zachowaj informację o autorze i treść licencji.

Licencja MIT nie obejmuje:

- godła Rzeczypospolitej Polskiej, nazwy, logo i oznaczeń mObywatela ani wyglądu dokumentów
  (m.in. `mockup/assets/icon-mobywatel.svg`, `card-*`, `strip-*`, `mdowod-ekran.png`); są w prototypie wyłącznie
  w celach pokazowych;
- zdjęć osób z pokazu (`mockup/assets/foto-*.jpg`);
- opisów usług w `serwer/wiedza/` z serwisu gov.pl;
- danych budżetów obywatelskich i ostrzeżeń, które należą do ich wydawców (wykaz w „Źródła danych”).
