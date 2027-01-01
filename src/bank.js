// Questions for the badges. Hungarian counties: what is only there. English | Hungarian
const H=t=>t.trim().split('\n').map(l=>l.split('|').map(s=>s.trim()))
// Checked by place on 2027-01-01. Somoskő is not in it: castle and basalt columns lie in Slovakia
// id, p famous place, n nature, g geology, [other counties it also touches]
export const HUN=H(`
Baranya|p|Early Christian tombs of Pécs|Pécsi ókeresztény sírkamrák
Baranya|p|Zsolnay Quarter|Zsolnay-negyed
Baranya|p|Siklós Castle|Siklósi vár
Baranya|n|Hungarian crocus on Szársomlyó hill|Magyar kikerics a Szársomlyón
Baranya|n|Banat peony of the Mecsek|Bánáti bazsarózsa a Mecsekben
Baranya|g|Abaliget Cave|Abaligeti-barlang
Baranya|g|Black coal of Komló|Komlói feketekőszén
BorsodAbaujZ|p|Diósgyőr Castle|Diósgyőri vár
BorsodAbaujZ|p|Boldogkő Castle|Boldogkő vára
BorsodAbaujZ|p|Rákóczi Castle of Sárospatak|Sárospataki Rákóczi-vár
BorsodAbaujZ|n|Bodrogzug wetland at Tokaj|Tokaji Bodrogzug
BorsodAbaujZ|n|Torna golden drop, a flower of the karst|Tornai vértő, a karszt virága
BorsodAbaujZ|g|Baradla dripstone cave|Baradla-barlang
BorsodAbaujZ|g|Tokaj hill, an old volcano|Tokaji-hegy, egy régi vulkán
BorsodAbaujZ|g|Ape fossils of Rudabánya|Rudabányai ősmajomleletek
3160|p|Chain Bridge|Lánchíd
3160|p|Fisherman's Bastion|Halászbástya
3160|p|Heroes' Square|Hősök tere
3160|n|Margaret Island|Margit-sziget
3160|n|Sas-hegy nature reserve|Sas-hegyi természetvédelmi terület
3160|g|Pál-völgyi Cave|Pál-völgyi-barlang
3160|g|Hot springs of Gellért Hill|Gellért-hegyi hőforrások
BacsKiskun|p|Cifrapalota, Kecskemét|Kecskeméti Cifrapalota
BacsKiskun|p|Kalocsa Cathedral|Kalocsai főszékesegyház
BacsKiskun|n|Juniper forest of Bugac|Bugaci ősborókás
BacsKiskun|n|Lake Kolon at Izsák|Izsáki Kolon-tó
BacsKiskun|g|Moving sand dunes of Fülöpháza|Fülöpházi buckavidék
BacsKiskun|g|Lake Szelid, an old Danube bed|Szelidi-tó, egy régi Duna-meder
Bekes|p|Gyula Castle|Gyulai vár
Bekes|p|Wenckheim Palace, Szabadkígyós|Szabadkígyósi Wenckheim-kastély
Bekes|n|Szarvas Arboretum|Szarvasi Arborétum
Bekes|n|Great bustard reserve of Dévaványa|Dévaványai túzokrezervátum
Bekes|g|White salt lake of Kardoskút|Kardoskúti Fehér-tó, sziksós tó
CsongradCsan|p|Votive Church of Szeged|Szegedi dóm
CsongradCsan|p|Ópusztaszer Heritage Park|Ópusztaszeri Emlékpark
CsongradCsan|n|Cranes on Lake Fehér near Szeged|Darvak a szegedi Fehér-tónál
CsongradCsan|n|Tisza oxbow of Mártély|Mártélyi Holt-Tisza
CsongradCsan|g|Oil and gas field of Algyő|Algyői olaj- és gázmező
CsongradCsan|g|The lowest point of Hungary, at Gyálarét|Magyarország legmélyebb pontja, Gyálarét
Fejer|p|Bory Castle|Bory-vár
Fejer|p|Brunszvik Palace, Martonvásár|Martonvásári Brunszvik-kastély
Fejer|p|Roman town of Gorsium|Gorsium római város
Fejer|n|Lake Velence|Velencei-tó
Fejer|n|Alcsút Arboretum|Alcsúti Arborétum
Fejer|g|Granite boulders of Pákozd|Pákozdi ingókövek, gránit
Fejer|g|Bauxite mine of Gánt|Gánti bauxitbánya
GyorMosonSop|p|Fire Tower of Sopron|Soproni Tűztorony
GyorMosonSop|p|Esterházy Palace, Fertőd|Fertődi Esterházy-kastély
GyorMosonSop|p|Pannonhalma Archabbey|Pannonhalmi Főapátság
GyorMosonSop|n|Lake Fertő|Fertő tó
GyorMosonSop|n|Danube branches of Szigetköz|Szigetközi Duna-ágak
GyorMosonSop|g|Limestone quarry of Fertőrákos|Fertőrákosi kőfejtő
GyorMosonSop|g|Brennbergbánya, the first coal mine of Hungary|Brennbergbánya, az első magyar szénbánya
HajduBihar|p|Great Church of Debrecen|Debreceni Nagytemplom
HajduBihar|p|Nine-arch Bridge|Kilenclyukú híd
HajduBihar|n|Hortobágy puszta|Hortobágyi puszta
HajduBihar|n|Great Forest of Debrecen|Debreceni Nagyerdő
HajduBihar|g|Hot water well of Hajdúszoboszló|Hajdúszoboszlói hévízkút
Heves|p|Eger Castle|Egri vár
Heves|p|Eger Minaret|Egri minaret
Heves|p|Sirok Castle|Siroki vár
Heves|n|Szalajka valley|Szalajka-völgy
Heves|n|Lipizzaner horses of Szilvásvárad|Szilvásváradi lipicai lovak
Heves|g|Salt hill of Egerszalók|Egerszalóki sódomb
Heves|g|Copper ore of Recsk|Recski rézérc
Heves|g|Kékes|Kékes
JaszNagykunS|p|Lehel's Horn, Jászberény|Lehel kürtje, Jászberény
JaszNagykunS|p|Tiszavirág Bridge, Szolnok|Szolnoki Tiszavirág híd
JaszNagykunS|p|Windmill of Karcag|Karcagi szélmalom
JaszNagykunS|n|Tiszakürt Arboretum|Tiszakürti Arborétum
JaszNagykunS|g|Hot spring of Cserkeszőlő|Cserkeszőlői hévíz
KomaromEszte|p|Esztergom Basilica|Esztergomi bazilika
KomaromEszte|p|Tata Castle|Tatai vár
KomaromEszte|p|Fort Monostor, Komárom|Komáromi Monostori erőd
KomaromEszte|n|Wild geese on the Old Lake of Tata|Vadludak a tatai Öreg-tavon
KomaromEszte|n|Agostyán Arboretum|Agostyáni Arborétum
KomaromEszte|g|Early human site of Vértesszőlős|Vértesszőlősi előember-telep
KomaromEszte|g|Red limestone of Tardos|Tardosi vörös mészkő
Nograd|p|Hollókő, the old village|Hollókő ófalu
Nograd|p|Salgó Castle|Salgó vára
Nograd|n|Wetlands of the Ipoly valley|Ipoly menti vizes élőhelyek
Nograd|g|Fossil footprints of Ipolytarnóc|Ipolytarnóci őslábnyomok
Nograd|g|Páris Creek gorge, Nógrádszakál|Nógrádszakáli Páris-patak szurdoka
Pest|p|Royal Palace of Gödöllő|Gödöllői királyi kastély
Pest|p|Visegrád Citadel|Visegrádi fellegvár
Pest|p|Open Air Museum, Szentendre|Szentendrei Skanzen
Pest|n|Botanical Garden of Vácrátót|Vácrátóti botanikus kert
Pest|n|Bog forest of Ócsa|Ócsai láperdő
Pest|g|Old volcanoes of the Danube Bend|Dunakanyari régi vulkánok
Pest|g|Naszály limestone hill, Vác|Váci Naszály, mészkőhegy
Somogy|p|Water Tower of Siófok|Siófoki víztorony
Somogy|p|Abbey ruins of Somogyvár|Somogyvári apátsági romok
Somogy|n|Dark sky park of Zselic|Zselici csillagoségbolt-park
Somogy|n|Lake Baláta, a bog lake|Baláta-tó, egy láptó
Somogy|g|Basalt hill of Fonyód|Fonyódi bazalthegy
SzabolcsSzat|p|Boat-shaped grave posts of Szatmárcseke|Szatmárcsekei csónakos fejfák
SzabolcsSzat|p|Painted church of Tákos|Tákosi festett templom
SzabolcsSzat|n|Bátorliget bog|Bátorligeti ősláp
SzabolcsSzat|n|Bockerek forest|Bockereki-erdő
SzabolcsSzat|g|Sand hills of the Nyírség|Nyírségi homokbuckák
SzabolcsSzat|g|Kaszonyi hill, volcanic rock on the plain|Kaszonyi-hegy, vulkáni kőzet a síkságon
Tolna|p|Ozora Castle|Ozorai vár
Tolna|p|Simontornya Castle|Simontornyai vár
Tolna|n|Fallow deer of Gyulaj|Gyulaji dámszarvasok
Tolna|n|Floodplain forest of Gemenc|Gemenci ártéri erdő|BacsKiskun
Tolna|g|Loess wall of Paks|Paksi löszfal
Vas|p|Jurisics Castle, Kőszeg|Kőszegi Jurisics-vár
Vas|p|Church of Ják|Jáki templom
Vas|n|Őrség National Park|Őrségi Nemzeti Park
Vas|n|Rhododendrons of Jeli Arboretum|Jeli Arborétum rododendronjai
Vas|g|Ság hill, an opened volcano|Ság hegy, egy feltárt vulkán
Veszprem|p|Tihany Abbey|Tihanyi apátság
Veszprem|p|Sümeg Castle|Sümegi vár
Veszprem|p|Castle Hill of Veszprém|Veszprémi vár
Veszprem|n|Zirc Arboretum|Zirci Arborétum
Veszprem|n|Ground squirrels of Tihany|Tihanyi ürgék
Veszprem|n|Yew forest of Szentgál|Szentgáli tiszafás
Veszprem|g|Basalt columns of Hegyestű|Hegyestű bazaltoszlopai
Veszprem|g|Lake Cave of Tapolca|Tapolcai-tavasbarlang
Veszprem|g|Geyser cones of Tihany|Tihanyi gejzírkúpok
Veszprem|g|Manganese ore of Úrkút|Úrkúti mangánérc
Zala|p|Festetics Palace, Keszthely|Keszthelyi Festetics-kastély
Zala|p|Göcsej Village Museum|Göcseji Falumúzeum
Zala|n|Little Balaton|Kis-Balaton|Somogy
Zala|n|Buffalo reserve of Kápolnapuszta|Kápolnapusztai bivalyrezervátum
Zala|g|Lake Hévíz, the thermal lake|Hévízi-tó, a termáltó
Zala|g|Oil wells of Bázakerettye|Bázakerettyei olajkutak`).map(([c,k,en,hu,also])=>({c:'HUN.'+c,k,en,hu,also:also?'HUN.'+also:''}))
// What the rock under an area tells. r: which rock of quiz.js, 0 volcanic, 1 granite, 2 metamorphic, 3 limestone, 4 sandstone, 5 mudstone. {a} is the area. The right answer comes first
export const ROCKQ=`
0|Volcanic rock lies under {a}. What do we call melted rock when it flows out of a volcano?|Vulkáni kőzet van a talaj alatt itt: {a}. Hogy hívják az olvadt kőzetet, amikor kifolyik a vulkánból?|Lava|Láva|Magnet|Mágnes|Marble|Márvány|Gravel|Kavics|Inside the Earth it is called magma, outside lava.|A Föld belsejében magma a neve, kint láva.
1|Rock like granite lies under {a}. Where did it cool down?|Gránithoz hasonló kőzet van a talaj alatt itt: {a}. Hol hűlt ki?|Slowly, deep in the Earth|Lassan, mélyen a Földben|Fast, in the sea|Gyorsan, a tengerben|In the air|A levegőben|Under ice|Jég alatt|Slow cooling makes big crystals you can see.|A lassú hűléstől lesznek szabad szemmel is látható kristályok.
2|The rock under {a} was changed. What did that?|A kőzet átalakult itt a mélyben: {a}. Mi alakította át?|Heat and pressure|Hő és nyomás|Rain|Az eső|Wind|A szél|Tree roots|A fák gyökere|Rocks changed like this are called metamorphic.|Az ilyen átalakult kőzet neve metamorf.
3|Limestone or a similar rock lies under {a}. What was mostly here when it formed?|Mészkő vagy hasonló kőzet van a talaj alatt itt: {a}. Mi volt itt többnyire, amikor keletkezett?|A sea|Tenger|A volcano|Vulkán|A desert|Sivatag|A glacier|Gleccser|Limestone is made mostly of shells and skeletons of sea animals.|A mészkő főleg tengeri állatok héjából és vázából lett.
3|Limestone or a similar rock lies under {a}. What can water make in it over time?|Mészkő vagy hasonló kőzet van a talaj alatt itt: {a}. Mit készíthet benne idővel a víz?|Caves|Barlangot|Lava|Lávát|Diamonds|Gyémántot|Coal|Kőszenet|Water dissolves limestone and leaves it again, drop by drop.|A víz feloldja a mészkövet, és cseppenként lerakja.
4|Sandstone lies under {a}. What was it before?|Homokkő van a talaj alatt itt: {a}. Mi volt régen?|Loose sand|Laza homok|Lava|Láva|Wood|Fa|Shells only|Csak kagylóhéj|Layers above pressed the sand to stone.|A fölé rakódó rétegek kővé préselték a homokot.
5|Rock made of mud lies under {a}. Where did the mud settle?|Iszapból lett kőzet van a talaj alatt itt: {a}. Hol ülepedett le az iszap?|At the bottom of calm water|Nyugodt víz fenekén|On a mountain top|Hegycsúcson|In a volcano|Vulkánban|In the clouds|A felhőkben|Such layers often hold fossils.|Az ilyen rétegekben gyakran van kövület.`.trim().split('\n').map(l=>{const p=l.split('|').map(s=>s.trim());return{r:+p[0],q:[p[1],p[2]],o:[0,1,2,3].map(i=>[p[3+i*2],p[4+i*2]]),why:[p[11],p[12]]}})
