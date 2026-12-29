// Where the pictures of the ground come from. Used by the ground (sat.js) and by the worker that puts up houses and trees
export const EOX={id:'e',u:'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg',max:14,gain:1}
export const PHOTO={
  Austria:{u:'https://mapsneu.wien.gv.at/basemap/bmaporthofoto30cm/normal/google3857/{z}/{y}/{x}.jpeg',max:19,by:'basemap.at',link:'https://basemap.at'},
  Switzerland:{u:'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg',max:19,by:'swisstopo',link:'https://www.swisstopo.admin.ch'},
  France:{u:'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/jpeg&TILEMATRIX={z}&TILECOL={x}&TILEROW={y}',max:19,by:'IGN-F / Géoplateforme',link:'https://geoservices.ign.fr'},
  Netherlands:{u:'https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/{z}/{x}/{y}.jpeg',max:19,by:'PDOK / Beeldmateriaal.nl',link:'https://www.pdok.nl'},
  Spain:{u:'https://www.ign.es/wmts/pnoa-ma?service=WMTS&request=GetTile&version=1.0.0&layer=OI.OrthoimageCoverage&style=default&format=image/jpeg&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y}&tilecol={x}',max:19,by:'PNOA, IGN España',link:'https://pnoa.ign.es'},
  'United States of America':{u:'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}',max:16,by:'USGS',link:'https://www.usgs.gov'},
  Czechia:{u:'https://ags.cuzk.cz/arcgis1/rest/services/ORTOFOTO_WM/MapServer/tile/{z}/{y}/{x}',max:19,by:'ČÚZK',link:'https://geoportal.cuzk.cz'},
  Slovenia:{u:'https://ipi.eprostor.gov.si/wms-si-gurs-dts/wms?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=SI.GURS.ZPDZ:DOF025&STYLES=&SRS=EPSG:3857&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg&BBOX={bbox}',max:18,by:'GURS',link:'https://www.e-prostor.gov.si'},
  Taiwan:{u:'https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/{z}/{y}/{x}',max:18,by:'NLSC Taiwan',link:'https://maps.nlsc.gov.tw'},
  Japan:{u:'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',max:18,by:'GSI Japan',link:'https://maps.gsi.go.jp/development/ichiran.html'}}
// some states and cities give their own: south, west, north, east
export const LOCAL=[
  {id:'by',b:[47.27,8.98,50.56,13.84],c:'Germany',u:'https://wmtsod1.bayernwolke.de/wmts/by_dop/smerc/{z}/{x}/{y}',max:18,by:'Bayerische Vermessungsverwaltung',link:'https://geodaten.bayern.de'},
  {id:'be',b:[52.34,13.09,52.67,13.76],c:'Germany',u:'https://gdi.berlin.de/services/wms/truedop_2024?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=truedop_2024&STYLES=&SRS=EPSG:3857&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg&BBOX={bbox}',max:19,by:'Geoportal Berlin',link:'https://gdi.berlin.de'},
  {id:'vl',b:[50.68,2.54,51.51,5.92],c:'Belgium',u:'https://geo.api.vlaanderen.be/OMWRGBMRVL/wms?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=Ortho&STYLES=&SRS=EPSG:3857&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg&BBOX={bbox}',max:19,by:'Digitaal Vlaanderen',link:'https://www.vlaanderen.be/digitaal-vlaanderen'}].map(o=>({...o,gain:.62}))
for(const k in PHOTO)Object.assign(PHOTO[k],{id:k,gain:.62})
export const fill=(s,z,x,y)=>{const w=40075016.686/2**z;return s.u.replace('{z}',z).replace('{x}',x).replace('{y}',y).replace('{bbox}',()=>[x*w-20037508.343,20037508.343-(y+1)*w,(x+1)*w-20037508.343,20037508.343-y*w].join(','))}
const lonAt=(x,z)=>x/2**z*360-180,latAt=(y,z)=>Math.atan(Math.sinh(Math.PI*(1-2*y/2**z)))*57.29578
// the air photo for a tile that lies completely in country c, or null
export const photoOf=(c,z,x,y)=>{if(PHOTO[c])return PHOTO[c];const N=latAt(y,z),So=latAt(y+1,z),We=lonAt(x,z),E=lonAt(x+1,z);return LOCAL.find(o=>o.c===c&&So>o.b[0]&&We>o.b[1]&&N<o.b[2]&&E<o.b[3])||null}
