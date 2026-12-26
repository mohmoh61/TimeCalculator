/* weather where today's flight is going (Open-Meteo); only the airport position is sent */
const PLACES={};
/* code latitude longitude, minutes of flight from Cairo (approximate) */
`CAI 30.12 31.41 0,HBE 30.92 29.70 45,ASW 23.96 32.82 85,LXR 25.67 32.71 70,HRG 27.18 33.80 65,SSH 27.98 34.39 65,RMF 25.56 34.58 75,SPX 30.11 30.89 40,
LHR 51.47 -0.45 310,LGW 51.15 -0.19 305,MAN 53.35 -2.28 330,DUB 53.43 -6.25 350,CDG 49.01 2.55 275,ORY 48.72 2.38 275,NCE 43.66 7.22 235,
FRA 50.04 8.56 260,MUC 48.35 11.79 235,BER 52.37 13.50 250,DUS 51.29 6.77 275,AMS 52.31 4.76 285,BRU 50.90 4.48 275,ZRH 47.46 8.55 240,GVA 46.24 6.11 245,VIE 48.11 16.57 210,
FCO 41.80 12.25 210,MXP 45.63 8.72 235,VCE 45.51 12.35 210,MAD 40.47 -3.56 300,BCN 41.30 2.08 255,CPH 55.62 12.65 270,ARN 59.65 17.92 300,BUD 47.44 19.26 200,WAW 52.17 20.97 225,PRG 50.10 14.26 225,BEG 44.82 20.31 170,
ATH 37.94 23.94 120,LCA 34.88 33.62 80,IST 41.28 28.73 135,SAW 40.90 29.31 130,SVO 55.97 37.41 260,DME 55.41 37.91 255,VKO 55.60 37.27 255,
BEY 33.82 35.49 80,AMM 31.72 35.99 80,DAM 33.41 36.52 90,BGW 33.26 44.23 130,BSR 30.55 47.66 160,EBL 36.24 43.96 135,NJF 31.99 44.40 135,
KWI 29.23 47.97 150,RUH 24.96 46.70 150,JED 21.68 39.16 125,DMM 26.47 49.80 160,MED 24.55 39.70 100,TIF 21.48 40.54 125,TUU 28.37 36.62 80,AHB 18.24 42.66 160,GIZ 16.90 42.59 175,ELQ 26.30 43.77 125,
DOH 25.27 51.61 180,BAH 26.27 50.63 165,DXB 25.25 55.36 210,AUH 24.43 54.65 215,SHJ 25.33 55.52 210,MCT 23.59 58.28 250,
BOM 19.09 72.87 345,DEL 28.56 77.10 390,BKK 13.69 100.75 540,PEK 40.08 116.58 600,PKX 39.51 116.41 600,PVG 31.14 121.81 660,CAN 23.39 113.30 600,HGH 30.23 120.43 650,SZX 22.64 113.81 600,HKG 22.31 113.92 615,NRT 35.77 140.39 735,HND 35.55 139.78 735,ICN 37.46 126.44 690,
KRT 15.59 32.55 140,PZU 19.43 37.23 110,JUB 4.87 31.60 225,ADD 8.98 38.80 210,ASM 15.29 38.91 165,JIB 11.55 43.16 220,MGQ 2.01 45.30 330,NBO -1.32 36.93 290,EBB 0.04 32.44 270,KGL -1.97 30.14 300,BJM -3.32 29.32 320,DAR -6.88 39.20 350,FIH -4.39 15.44 335,
LOS 6.58 3.32 325,ABV 9.01 7.26 290,KAN 12.05 8.52 260,ACC 5.61 -0.17 350,ABJ 5.26 -3.93 370,DLA 4.01 9.72 310,NSI 3.72 11.55 300,NDJ 12.13 15.03 215,JNB -26.13 28.24 480,
TIP 32.66 13.16 180,MJI 32.89 13.28 180,BEN 32.10 20.27 110,TUN 36.85 10.23 195,ALG 36.69 3.22 240,CMN 33.37 -7.59 330,
JFK 40.64 -73.78 715,EWR 40.69 -74.17 720,IAD 38.95 -77.46 735,BOS 42.36 -71.01 690,ORD 41.97 -87.91 780,YYZ 43.68 -79.63 735,YUL 45.47 -73.74 690`
.split(/,\s*/).forEach(s=>{const[c,lat,lon,min]=s.split(' ');PLACES[c]={lat,lon,min:+min}});

const sky=c=>c===0?'\u2600\uFE0F':c<3?'\u{1F324}\uFE0F':c===3?'\u2601\uFE0F':c<50?'\u{1F32B}\uFE0F':c<70||(c>=80&&c<85)?'\u{1F327}\uFE0F':c<90?'\u2744\uFE0F':'\u26C8\uFE0F';
const timeIn=(ms,zone)=>new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(ms);
// a Cairo date and time as a moment, wherever the phone is
function cairoMoment(date,time){
  const guess=Date.parse(date+'T'+time+':00Z');
  if(!guess)return 0;
  const p={};
  new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
    .formatToParts(guess).forEach(x=>p[x.type]=x.value);
  return 2*guess-Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
}
const tried={};
const saved=code=>{try{return JSON.parse(localStorage.getItem('wx_'+code))}catch(e){return null}};
async function fetchWeather(code){
  if(Date.now()-(tried[code]||0)<5*60000)return;
  tried[code]=Date.now();
  try{
    const{lat,lon}=PLACES[code];
    const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&hourly=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timeformat=unixtime&timezone=auto&forecast_days=3`);
    if(!r.ok)return;
    const d=await r.json();
    if(!d.current||!d.hourly||!d.daily)return;
    localStorage.setItem('wx_'+code,JSON.stringify({at:Date.now(),current:d.current,hourly:d.hourly,daily:d.daily}));
    showToday();
  }catch(e){/* no internet: keep what was saved */}
}
// the saved weather for a city; asks for a newer one when it is more than 30 minutes old
function weatherOf(code){
  if(!PLACES[code])return null;
  const w=saved(code),age=w?Date.now()-w.at:Infinity;
  if(age>30*60000)fetchWeather(code);
  return age>24*3600000?null:w;
}
// now, then today's highest and lowest
function weatherNow(code){
  const w=weatherOf(code);if(!w)return'';
  const now=Date.now()/1000,day=w.daily.time.findIndex(t=>now>=t&&now<t+86400);
  const lines=[];
  if(Date.now()-w.at<3*3600000)lines.push(`${sky(w.current.weather_code)} ${Math.round(w.current.temperature_2m)}\u00B0`);
  if(day>=0)lines.push(`\u2191${Math.round(w.daily.temperature_2m_max[day])}\u00B0 \u2193${Math.round(w.daily.temperature_2m_min[day])}\u00B0`);
  return lines.map(l=>`<em>${l}</em>`).join('');
}
// the forecast for a moment still to come, such as landing
function weatherAt(code,moment){
  const w=moment>Date.now()&&weatherOf(code);if(!w)return'';
  const i=w.hourly.time.findIndex(t=>moment/1000>=t&&moment/1000<t+3600);
  return i<0?'':`${sky(w.hourly.weather_code[i])} ${Math.round(w.hourly.temperature_2m[i])}\u00B0`;
}
