/* ---------- Modyfikacje względem oryginalnego projektu mobywatel-ai ----------
   Każda nowa funkcja = nowy wpis na górze listy. Pola:
   data      'RRRR-MM-DD'
   status    'gotowe' | 'w toku' | 'planowane'
   tytul     krótka nazwa zmiany
   opis      jedno zdanie: na czym polega zmiana
   korzysci  2–3 krótkie punkty: co daje użytkownikowi
   test      kroki: jak to sprawdzić w aplikacji
   zrodla    (opcjonalnie) publiczne źródła danych: [['nazwa','adres'], ...] */
window.ZMIANY=[
 {data:'2026-11-29',status:'gotowe',tytul:'Głosowanie w budżecie obywatelskim',
  opis:'Mieszkaniec może zagłosować w mObywatelu na projekty budżetu obywatelskiego ze swojej dzielnicy i z całego miasta. W wersji prototypowej samo głosowanie jest symulacją, ze względu na brak dostępu do miejskich i rządowych systemów: głos nie trafia do urzędu.',
  korzysci:[
   'Nie trzeba szukać strony budżetu obywatelskiego swojego miasta: aplikacja sama pokazuje projekty z dzielnicy, w której mieszkasz, na podstawie adresu z mObywatela.',
   'Nie trzeba wypełniać karty ani wpisywać PESEL i adresu: tożsamość potwierdza Face ID, a dane są już w aplikacji.',
   'Karta do głosowania działa tak jak w danym mieście: w Warszawie wybierasz do 5 projektów na trzech poziomach, w Krakowie układasz projekty w kolejności (3, 2 i 1 punkt), w Lublinie masz po 2 głosy w czterech kategoriach, a w Gdańsku rozdzielasz punkty.',
   'Po oddaniu głosu od razu widać wyniki: ile głosów dostał każdy projekt i które wygrały, razem z Twoim głosem.'
  ],
  test:[
   'Na ekranie głównym stuknij niebieski baner „Zagłosuj na projekty”.',
   'Wybierz projekty w zakładkach, stuknij „Oddaj głos” i potwierdź Face ID.',
   'Sprawdź wyniki. Inne osoby testowe mają inny system głosowania, a w Warszawie można zmienić dzielnicę.'
  ],
  zrodla:[['Warszawa: budżet obywatelski na rok 2027','https://bo.um.warszawa.pl'],['Kraków: Budżet Obywatelski 2026','https://www.budzet.krakow.pl'],
          ['Lublin: XIII edycja (BO 2027), wyniki','https://decyduje.lublin.eu/pl/budzet-obywatelski-l/xii-edycja-copy-5/wyniki/'],['Gdańsk: Budżet Obywatelski 2027','https://www.gdansk.pl/budzet-obywatelski'],
          ['Zasady Warszawy: „Głosowanie 3 × 5” (Warszawa 19115)','https://warszawa19115.pl/-/bud%C5%BCet-obywatelski-na-2026-r.'],
          ['Zasady Warszawy: głosowanie w wybranej dzielnicy (uchwała XI/218/2019)','https://warszawa19115.pl/documents/20184/3210884/UCHWA%C5%81A+Rady+m.st.+Warszawy+z+11+kwietnia+2019+roku+%28ze+zmianami+z+23+kwietnia+2020+roku%29.pdf/e3fec83f-73a2-4410-85b1-424935e47671'],
          ['Zasady Krakowa: karta do głosowania BO 2026 (BIP)','https://www.bip.krakow.pl/zarzadzenia/2026/1115/X19UUF9fOTIyNjQ=/zalacznik_nr_2_karta_do_glosowania-2.pdf'],
          ['Zasady Lublina: 8 głosów w 4 kategoriach (RMF24)','https://www.rmf24.pl/regiony/lublin/news-budzet-obywatelski-lublina-na-nowych-zasadach-ruszylo-glosow,nIdn,1018882'],
          ['Zasady Gdańska: punkty w BO i Zielonym BO (gdansk.pl)','https://www.gdansk.pl/wiadomosci/Budzet-Obywatelski-2027-Ktore-projekty-zwyciezyly-w-glosowaniu,a,319317']]},
 {data:'2026-11-29',status:'gotowe',tytul:'Doradca urzędowy z polskim modelem Bielik',
  opis:'Asystent AI oparty na polskim modelu językowym Bielik, który odpowiada na pytania o sprawy urzędowe: co załatwić, gdzie i do kiedy.',
  korzysci:[
   'Można pytać własnymi słowami, jak w rozmowie. Asystent w oryginalnej aplikacji rozumiał tylko kilkanaście z góry przygotowanych tematów.',
   'Doradca zna dokumenty i terminy użytkownika, więc sam przypomina np. o kończącym się dowodzie i mówi, ile dni zostało.',
   'Wskazuje najbliższy urząd, w którym można załatwić sprawę, z adresem i linkiem do mapy.',
   'Do każdej odpowiedzi dodaje link do karty usługi na gov.pl. Na pytania niezwiązane z urzędami grzecznie odmawia.'
  ],
  test:[
   'Stuknij ikonę dymku z napisem „AI” w nagłówku.',
   'Wybierz podpowiedź albo zapytaj np. „Kończy mi się dowód, co mam zrobić?”.',
   'Zapytaj o coś spoza urzędów (np. przepis na ciasto): doradca odmówi.'
  ],
  zrodla:[['Model Bielik 11B v3.1 (SpeakLeash)','https://ollama.com/SpeakLeash/bielik-11b-v3.1-instruct'],
          ['Karty usług gov.pl','https://www.gov.pl/web/gov/uslugi-dla-obywatela'],
          ['Adresy urzędów: OpenStreetMap (Nominatim)','https://nominatim.openstreetmap.org']]},
 {data:'2026-11-29',status:'gotowe',tytul:'Ostrzeżenia w okolicy z mapą',
  opis:'Ekran z mapą i listą zagrożeń w okolicy miejsca zamieszkania. Ostrzeżenia pogodowe, powodziowe i o jakości powietrza pochodzą z IMGW, GIOŚ i Wód Polskich. W wersji prototypowej alarmy, sabotaże, schrony i przerwy w dostawie prądu lub wody są symulacją (oznaczoną na każdej karcie), ze względu na brak dostępu do takich danych rządowych.',
  korzysci:[
   'Wszystkie ostrzeżenia dotyczące Twojej okolicy są w jednym miejscu, zamiast na kilku różnych stronach instytucji.',
   'Na mapie widać obszary, które mogą zostać zalane przy powodzi, a aplikacja od razu mówi, czy Twój adres leży w takim obszarze.',
   'Przy alarmie aplikacja od razu pokazuje na mapie najbliższy schron i odległość do niego.',
   'Liczba ostrzeżeń jest widoczna na ikonie w nagłówku, więc nie trzeba niczego sprawdzać samemu.'
  ],
  test:[
   'Stuknij ikonę trójkąta z licznikiem w nagłówku.',
   'Filtruj po rodzaju zagrożenia i stuknij kartę, żeby zobaczyć miejsce na mapie.',
   '„Zresetuj symulację” w tym panelu losuje nowy zestaw zdarzeń symulowanych.'
  ],
  zrodla:[['IMGW-PIB: ostrzeżenia meteorologiczne','https://danepubliczne.imgw.pl/api/data/warningsmeteo'],
          ['IMGW-PIB: ostrzeżenia hydrologiczne','https://danepubliczne.imgw.pl/api/data/warningshydro'],
          ['IMGW-PIB: stany wód na wodowskazach','https://danepubliczne.imgw.pl/api/data/hydro'],
          ['GIOŚ: stacje pomiarowe','https://api.gios.gov.pl/pjp-api/v1/rest/station/findAll'],
          ['GIOŚ: indeks jakości powietrza','https://api.gios.gov.pl/pjp-api/v1/rest/aqindex/getIndex/{id}'],
          ['Wody Polskie (ISOK): obszary zagrożenia powodziowego','https://wody.isok.gov.pl/wss/INSPIRE/INSPIRE_NZ_HY_MZPMRP_WMS'],
          ['Podkład mapy: OpenStreetMap','https://www.openstreetmap.org/copyright']]}
];
