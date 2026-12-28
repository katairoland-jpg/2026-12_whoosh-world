// Questions for the badges. Hungarian counties: what is only there. English | Hungarian
const H=t=>t.trim().split('\n').map(l=>l.split('|').map(s=>s.trim()))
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
Nograd|g|Basalt columns of Somoskő|Somoskői bazaltorgonák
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
// general questions: kind, level, question en|hu, right en|hu, wrong en|hu ..., why en|hu
export const BANK=`
g|0|Which rock comes out of a volcano?|Melyik kőzet jön ki a vulkánból?|Basalt|Bazalt|Limestone|Mészkő|Coal|Kőszén|Clay|Agyag|Basalt is lava that has cooled down.|A bazalt kihűlt láva.
g|0|What are most fossils found in?|Miben van a legtöbb kövület?|Layers of old mud and sand|Régi iszap- és homokrétegekben|Fresh lava|Friss lávában|Ice cubes|Jégkockában|Tree bark|Fakéregben|Mud covers the animal, then turns to stone.|Az iszap betakarja az állatot, aztán kővé válik.
g|0|How do you call melted rock when it flows out of a volcano?|Hogy hívják az olvadt kőzetet, amikor kifolyik a vulkánból?|Lava|Láva|Magnet|Mágnes|Marble|Márvány|Gravel|Kavics|Inside the Earth it is called magma, outside lava.|A Föld belsejében magma a neve, kint láva.
g|0|What makes a cave with dripstones?|Mi készíti a cseppkőbarlangot?|Water|A víz|Wind|A szél|Moles|A vakondok|The Moon|A Hold|Water dissolves limestone and leaves it again, drop by drop.|A víz feloldja a mészkövet, és cseppenként lerakja.
g|0|What is sand mostly made of?|Miből van leginkább a homok?|Tiny pieces of rock|Apró kődarabokból|Salt|Sóból|Dust from space|Űrporból|Dry leaves|Száraz levélből|Most sand grains are quartz.|A legtöbb homokszem kvarc.
g|0|Which one is the hardest?|Melyik a legkeményebb?|Diamond|Gyémánt|Gold|Arany|Chalk|Kréta|Glass|Üveg|Only a diamond can scratch another diamond.|Gyémántot csak gyémánt karcol.
g|1|What is limestone made of?|Miből lett a mészkő?|Shells and skeletons of sea animals|Tengeri állatok héjából és vázából|Cooled lava|Kihűlt lávából|Pressed wood|Összenyomott fából|Desert dust|Sivatagi porból|Where there is limestone, there was mostly a sea.|Ahol mészkő van, ott többnyire tenger volt.
g|1|Coal was once...|A kőszén egykor ez volt:|plants in a swamp|mocsári növény|sea water|tengervíz|lava|láva|animal bones|állatcsont|Dead plants were buried and pressed for millions of years.|Az elhalt növényeket évmilliókig nyomta a föld.
g|1|What happens when two continents push against each other?|Mi történik, ha két kontinens egymásnak nyomódik?|Mountains rise|Hegyek emelkednek|The sea freezes|Befagy a tenger|Rivers flow uphill|A folyók felfelé folynak|Nothing|Semmi|India pushed into Asia, that is how the Himalayas rose.|India Ázsiának ütközött, így emelkedett ki a Himalája.
g|1|Marble is limestone that was...|A márvány olyan mészkő, amelyet|heated and pressed deep in the Earth|a mélyben hő és nyomás alakított át|washed by rain|eső mosott|polished by wind|szél csiszolt|frozen|megfagyasztott|Rocks changed like this are called metamorphic.|Az ilyen átalakult kőzet neve metamorf.
g|1|What do you measure with the Richter or the magnitude scale?|Mit mérnek a Richter- vagy magnitúdóskálával?|Earthquakes|Földrengést|Volcanoes|Vulkánt|Wind|Szelet|Rock hardness|Keménységet|One step more means about 32 times more energy.|Eggyel nagyobb érték kb. 32-szer több energia.
g|1|What is loess?|Mi a lösz?|Dust the wind dropped in the ice age|Jégkorszaki, szél hordta por|A kind of lava|Egyfajta láva|A salt|Egy só|Sea shells|Tengeri kagyló|It makes some of the best soils, also in Hungary.|A legjobb talajok egy része ebből lett, Magyarországon is.
g|2|About how old is the Earth?|Kb. mennyi idős a Föld?|4.5 billion years|4,5 milliárd év|450 million years|450 millió év|45 million years|45 millió év|14 billion years|14 milliárd év|The oldest known mineral grains are about 4.4 billion years old.|A legrégibb ismert ásványszemcsék kb. 4,4 milliárd évesek.
g|2|When did the big dinosaurs die out?|Mikor haltak ki a nagy dinoszauruszok?|66 million years ago|66 millió éve|6 million years ago|6 millió éve|250 million years ago|250 millió éve|2 million years ago|2 millió éve|An asteroid hit what is now Mexico.|Egy kisbolygó csapódott be a mai Mexikó területén.
g|2|Which rock is igneous and cooled slowly in the deep?|Melyik magmás kőzet hűlt ki lassan a mélyben?|Granite|Gránit|Basalt|Bazalt|Sandstone|Homokkő|Slate|Pala|Slow cooling makes big crystals you can see.|A lassú hűléstől lesznek szabad szemmel is látható kristályok.
g|2|In which order did they come, the oldest first?|Mi a helyes sorrend, a legrégebbivel kezdve?|Triassic, Jurassic, Cretaceous|Triász, jura, kréta|Jurassic, Triassic, Cretaceous|Jura, triász, kréta|Cretaceous, Jurassic, Triassic|Kréta, jura, triász|Jurassic, Cretaceous, Triassic|Jura, kréta, triász|Together they are the Mesozoic, the age of dinosaurs.|Együtt ez a mezozoikum, a dinoszauruszok kora.
g|2|Where is the Earth's crust the thinnest?|Hol a legvékonyabb a földkéreg?|Under the oceans|Az óceánok alatt|Under high mountains|A magas hegyek alatt|At the poles|A sarkokon|Under deserts|A sivatagok alatt|About 7 km there, up to 70 km under the Himalayas.|Ott kb. 7 km, a Himalája alatt akár 70 km.
n|0|What do plants need to make their food?|Mi kell a növénynek, hogy elkészítse az ételét?|Sunlight, water and air|Napfény, víz és levegő|Meat|Hús|Darkness|Sötétség|Salt|Só|It is called photosynthesis.|Ezt hívják fotoszintézisnek.
n|0|Which one is a mammal?|Melyik emlős?|Dolphin|Delfin|Shark|Cápa|Penguin|Pingvin|Frog|Béka|Dolphins breathe air and drink milk when they are small.|A delfin levegőt vesz, és kicsiként tejet szopik.
n|0|What does a caterpillar turn into?|Mi lesz a hernyóból?|A butterfly or a moth|Lepke|A beetle|Bogár|A worm|Giliszta|A bee|Méh|In between it is a pupa.|Közben báb.
n|0|Why do many birds fly south in autumn?|Miért repül sok madár délre ősszel?|There is little food in winter|Télen kevés az élelem|They are afraid of Christmas|Félnek a karácsonytól|To lay eggs in the snow|Hóba tojni|They follow the Moon|A Holdat követik|A stork from Hungary flies to Africa, about 10,000 km.|A magyar gólya Afrikáig repül, kb. 10 000 km-t.
n|0|Which tree keeps its green needles in winter?|Melyik fa tartja meg télen a zöld tűit?|Spruce|Lucfenyő|Oak|Tölgy|Beech|Bükk|Birch|Nyír|Needles lose little water, so they can stay.|A tű kevés vizet veszít, ezért maradhat.
n|1|What do bees do for plants?|Mit tesznek a méhek a növényekért?|They carry pollen|Hordják a virágport|They water them|Öntözik őket|They keep them warm|Melegítik őket|They cut the grass|Lenyírják a füvet|A big part of our fruit depends on it.|A gyümölcseink nagy része ezen múlik.
n|1|Which animal lays eggs and gives milk?|Melyik állat tojik és szoptat is?|Platypus|Kacsacsőrű emlős|Bat|Denevér|Koala|Koala|Seal|Fóka|Only the platypus and the echidnas do both.|Csak a kacsacsőrű emlős és a hangyászsünök ilyenek.
n|1|What kind of animal is a spider?|Milyen állat a pók?|An arachnid, with eight legs|Pókszabású, nyolc lábbal|An insect|Rovar|A crab|Rák|A worm|Féreg|Insects have six legs.|A rovaroknak hat lábuk van.
n|1|Where are the most kinds of plants and animals?|Hol él a legtöbb növény- és állatfaj?|In tropical rainforests|A trópusi esőerdőkben|In deserts|A sivatagokban|At the poles|A sarkvidéken|On high peaks|A magas csúcsokon|Half of all land species may live there.|Talán a szárazföldi fajok fele ott él.
n|1|Why do leaves turn yellow in autumn?|Miért sárgul meg ősszel a levél?|The green pigment breaks down|Lebomlik a zöld festék|They get sunburnt|Leégnek a napon|The tree dies|Meghal a fa|They fill with water|Megtelnek vízzel|The yellow was there all the time, under the green.|A sárga végig ott volt, a zöld alatt.
n|2|What is a species found in only one place called?|Hogy hívják a csak egy helyen élő fajt?|Endemic|Endemikus|Invasive|Inváziós|Nocturnal|Éjszakai|Extinct|Kihalt|Islands like Madagascar are full of them.|Az olyan szigetek, mint Madagaszkár, tele vannak ilyenekkel.
n|2|Lichen is a team of a fungus and...|A zuzmó egy gomba és egy másik élőlény társulása. Melyiké?|an alga|alga|a moss|moha|a virus|vírus|an insect|rovar|The alga makes the food, the fungus gives shelter.|Az alga készíti az ételt, a gomba védelmet ad.
n|2|Which living things make most of the oxygen in the sea?|Mi termeli a tenger oxigénjének nagy részét?|Tiny plankton|Apró planktonok|Whales|Bálnák|Corals|Korallok|Sea grass|Tengerifű|About half of the oxygen made on Earth comes from the oceans.|A Földön termelődő oxigénnek kb. a fele az óceánokból jön.
n|2|What is the closest living relative of birds?|Mi a madarak legközelebbi ma élő rokona?|Crocodiles|Krokodil|Bats|Denevér|Turtles|Teknős|Lizards|Gyík|Birds are dinosaurs, and crocodiles are their nearest living cousins.|A madarak dinoszauruszok, és ma a krokodilok a legközelebbi rokonaik.`.trim().split('\n').map(l=>{const p=l.split('|').map(s=>s.trim());return{k:p[0],lv:+p[1],q:[p[2],p[3]],o:[0,1,2,3].map(i=>[p[4+i*2],p[5+i*2]]),why:[p[12],p[13]]}})
